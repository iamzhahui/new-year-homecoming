import * as T from 'three';
import { clamp, lerp, TAU } from './atlas.mjs';
import { mesh, group, canvasMap } from './props.mjs';
import { dive } from './reef.mjs';

export function seaGame(context) {
  if (context.start.id === 'reef') return dive(context);
  if (context.start.id === 'fly') return calligraphy(context);
  return run(context);
}

const brass = 0xffb326,
  red = 0xed2d13;
const vec = (x, y, z) => new T.Vector3(x, y, z);
const waveBands = [0.235, 0.502, 0.771];
const gates = [0.094, 0.182, 0.34, 0.44, 0.61, 0.72, 0.853, 0.948];
export const lateral = (id, i, inner) =>
  id === 'jet'
    ? [0, 2.3, -2.5, 0.18, 2.6, -2.1, 2.18, 0][i]
    : (inner
        ? [-2.8, 2.5, -2.45, 2.1, -2.7, 2.4, -2.3, 1.62]
        : [-1.36, -2.1, -0.53, 1.38, 2.03, 0.45, -1.32, 0])[i];
export function courseAt(t, off = 0, inner = false) {
  const a = -2.04 + 2.94 * t;
  const r = 41.86 + off + (inner ? Math.sin(t * TAU * 2.4) * 2.93 - 2.69 : Math.cos(t * TAU * 1.8) * 1.86);
  return vec(32 + Math.cos(a) * r, 0, -2 + Math.sin(a) * r * 0.863);
}
function courseFrame(t, off, inner) {
  const spot = courseAt(t, off, inner),
    tangent = courseAt(t + 0.001, off, inner)
      .sub(spot)
      .normalize();
  return { spot, tangent, angle: Math.atan2(tangent.x, tangent.z) };
}

function ring(root, t, x, inner, jet, index) {
  const { spot, angle } = courseFrame(t, x, inner);
  const g = group(root, spot.x, 0.16, spot.z, angle);
  const gold = new T.MeshBasicMaterial({ color: brass });
  const ivory = new T.MeshLambertMaterial({ color: 0xfff7cf });
  const crimson = new T.MeshLambertMaterial({ color: red, emissive: 0x541500 });
  const hoop = new T.TorusGeometry(1.73, 0.066, 7, 42, Math.PI);
  mesh(g, hoop, gold, 0, 1.21, 0);
  for (const s of [-1, 1]) {
    mesh(g, new T.CylinderGeometry(0.25, 0.39, 0.61, 12), crimson, s * 1.73, 0.17, 0);
    mesh(g, new T.CylinderGeometry(0.054, 0.054, 1.33, 7), ivory, s * 1.73, 0.78, 0);
    mesh(g, new T.SphereGeometry(0.32, 11, 8), jet ? gold : crimson, s * 1.73, 1.6, 0).scale.y = 1.24;
    mesh(g, new T.CylinderGeometry(0.042, 0.087, 0.31, 7), gold, s * 1.73, 1.12, 0);
  }
  const sign = canvasMap(160, 160, (c) => {
    c.fillStyle = '#bf321c';
    c.beginPath();
    c.arc(80, 80, 78, 0, TAU);
    c.fill();
    c.fillStyle = '#fff1c0';
    c.font = 'bold 104px Georgia';
    c.textAlign = 'center';
    c.fillText(String(index + 1), 80, 113);
  });
  mesh(
    g,
    new T.PlaneGeometry(0.79, 0.79),
    new T.MeshBasicMaterial({ map: sign, transparent: true }),
    0,
    2.95,
    0
  ).rotation.y = Math.PI;
  return { g, gold };
}

function wakes(root, n = 56) {
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 4),
    new T.MeshBasicMaterial({ color: 0xddffff, transparent: true, opacity: 0.73 }),
    n
  );
  mesh.frustumCulled = false;
  root.add(mesh);
  const o = new T.Object3D();
  return (time, pos, angle, power) => {
    for (let i = 0; i < n; i++) {
      const age = (i / n + time * 1.25) % 1,
        s = i % 2 ? -1 : 1;
      const lateral = s * (0.32 + age * (1 + 0.75 * Math.sin(i))),
        back = 0.63 + age * (2 + power * 1.7);
      o.position.set(
        pos.x + Math.cos(angle) * lateral - Math.sin(angle) * back,
        0.08 + Math.sin(age * Math.PI) * (0.16 + 0.69 * power) * (i % 7) * 0.161,
        pos.z - Math.sin(angle) * lateral - Math.cos(angle) * back
      );
      o.scale.setScalar((1 - age) * 0.155 + 0.026);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

function run({ root, start, actor, kit, options, cam, focus, audio, update }) {
  const jet = start.id === 'jet',
    inner = !jet && options.choice === 1;
  const key = inner ? 'surf-in' : start.id,
    assist = options.assist;
  const geom = jet ? kit.Waterbike : kit.Board;
  const vehicle = mesh(root, geom, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  const best = options.ghost?.[key];
  const ghost =
    best?.length > 1
      ? mesh(
          root,
          geom,
          new T.MeshBasicMaterial({ color: 0xe2fffb, transparent: true, opacity: 0.28, depthWrite: false })
        )
      : null;
  const lines = gates.map((t, i) => ring(root, t, lateral(start.id, i, inner), inner, jet, i));
  const route = [];
  const spray = wakes(root);
  const breakers = [];
  if (jet)
    for (const t of waveBands) {
      const { spot, angle } = courseFrame(t, 0, inner);
      const line = group(root, spot.x, 0.08, spot.z, angle);
      for (let j = -9; j <= 9; j++) {
        const m = mesh(
          line,
          new T.SphereGeometry(1, 8, 6),
          new T.MeshLambertMaterial({ color: j % 2 ? 0xffecb1 : 0xee482e })
        );
        m.position.x = j * 0.58;
        m.scale.set(0.56, 0.203, 0.25);
      }
      breakers.push(line);
    }
  let elapsed = 0,
    speed = 0,
    flow = 0,
    side = 0,
    steer = 0,
    boost = 0,
    gate = 0,
    band = 0,
    dry = 3;
  let hits = 0,
    toast = '',
    encore = 0,
    finish = 0,
    last = '',
    streak = 0,
    bestStreak = 0;
  const hint = jet
    ? '左右绕标，红浪前减速|Steer and brake at red waves'
    : '左右追浪，穿过灯门|Steer through the lantern gates';
  function feedback(v, success) {
    toast = v;
    encore = 1.08;
    audio.cue(success ? 'hit' : 'miss');
  }
  function publish(s) {
    const k = s + Math.floor(flow * 100);
    if (k === last) return;
    last = k;
    const [a, b] = s.split('|');
    update({
      title: start.name,
      hint,
      progress: flow,
      status:
        hits +
        '/8　' +
        (jet ? '干信 ' + dry + '/3　' : '') +
        a +
        '|' +
        hits +
        '/8　' +
        (jet ? 'Dry ' + dry + '/3　' : '') +
        (b || a),
      action: jet ? '减速|Brake' : '借浪|Boost',
    });
  }
  actor.shade.visible = false;
  publish('准备|Ready');
  return {
    action() {
      boost = jet ? 1.36 : 1.52;
    },
    frame(dt, t, input) {
      if (flow < 1) elapsed += dt;
      boost = Math.max(0, boost - dt);
      encore -= dt;
      const waveAhead = jet && band < waveBands.length && waveBands[band] - flow < 0.061;
      const target = gate < gates.length ? lateral(start.id, gate, inner) : 0;
      const braking = jet && (input.press || boost > 0 || input.y < -0.35 || (assist && waveAhead));
      const pace = braking ? 0.011 : jet ? 0.049 : boost > 0 ? 0.061 : inner ? 0.036 : 0.044;
      speed = lerp(speed, pace, clamp(dt * 3.62));
      const drift = jet ? 0 : Math.sin(t * 2.49) * 0.52;
      steer = lerp(steer, assist ? clamp((side - target) * 0.9, -1, 1) : input.x, clamp(dt * 7.3));
      side = clamp(side + (drift - steer * 4.95) * dt, -4.78, 4.78);
      flow = clamp(flow + dt * speed);
      while (route.length <= flow * 180) route.push(Math.round(side * 100) / 100);
      if (gate < gates.length && flow >= gates[gate]) {
        const direct = Math.abs(side - target);
        if (direct < 1.46) {
          hits++;
          streak++;
          bestStreak = Math.max(streak, bestStreak);
          lines[gate].gold.color.setHex(0x87ffc8);
          feedback(direct < 0.52 ? '正中！|Perfect!' : '穿过了|Through!', true);
        } else {
          streak = 0;
          feedback('下一道！|Next gate!', false);
        }
        gate++;
      }
      if (jet && band < waveBands.length && flow >= waveBands[band]) {
        if (speed > 0.03) {
          dry--;
          feedback('年信溅湿了|Wet envelope', false);
        } else feedback('平稳越浪|Safe crossing', true);
        band++;
      }
      breakers.forEach((m, i) => (m.position.y = 0.15 + 0.081 * Math.sin(6 * t + i)));
      const { spot, tangent, angle } = courseFrame(flow, side, inner);
      const wave = Math.max(0, 1 - Math.min(...waveBands.map((a) => Math.abs(a - flow))) / 0.022);
      spot.y = 0.08 + 0.08 * Math.sin(t * 5.4) + (jet ? 0.37 * wave : 0.18 * wave + boost * 0.29);
      vehicle.position.copy(spot);
      vehicle.rotation.set(-wave * 0.082, angle, -steer * 0.186, 'YXZ');
      actor.body.position.copy(spot).y += jet ? 0.319 : 0.151;
      actor.body.rotation.set(0, angle + (jet ? 0 : 0.52), -steer * 0.22, 'YXZ');
      actor.pose(t, 0, jet ? 'jet' : 'balance', steer);
      if (ghost) {
        const at = best[Math.min(best.length - 1, Math.floor(flow * 180))];
        ghost.visible = Math.abs(side - at) > 0.61;
        ghost.position.copy(courseAt(flow, at, inner)).y = 0.11;
        ghost.rotation.y = angle;
      }
      spray(t, spot, angle, Math.min(1, 25 * speed));
      focus.copy(spot);
      focus.y += 0.84;
      const camDir = courseFrame(flow, 0, inner).tangent;
      if (!options.steady) {
        actor.body.visible = false;
        cam.position.copy(spot).addScaledVector(camDir, -0.37).y += jet ? 1.31 : 1.43;
        cam.lookAt(focus.clone().addScaledVector(tangent, 5.25));
      } else {
        cam.position.copy(spot).addScaledVector(camDir, cam.aspect < 1 ? -6.27 : -5.66);
        cam.position.y = 4.5;
        cam.lookAt(focus.clone().addScaledVector(tangent, 2.65));
      }
      const next =
        Math.abs(side - target) < 0.91 ? '保持|Hold' : side > target ? '→ 右|→ Right' : '← 左|← Left';
      publish(waveAhead ? '红浪 · 减速！|Brake now!' : encore > 0 ? toast : next);
      if (flow >= 1) {
        finish += dt;
        if (finish > 0.74) {
          const score =
            hits * 100 + (jet ? dry * 80 : bestStreak * 29) + Math.max(0, Math.round((33 - elapsed) * 4));
          this.result = {
            title: jet ? '年信送达|Mail delivered' : '灯门逐浪|Lantern run',
            score,
            track: key,
            ghost: route,
            detail: jet
              ? '穿过 ' +
                hits +
                ' 道浮标，' +
                dry +
                ' 封年信干爽送达。|' +
                hits +
                ' gates, ' +
                dry +
                ' dry envelopes delivered.'
              : '穿过 ' +
                hits +
                ' 道灯门，最长连过 ' +
                bestStreak +
                ' 道。|' +
                hits +
                ' gates, longest streak ' +
                bestStreak +
                '.',
          };
        }
      }
      return { x: spot.x - tangent.x, z: spot.z - tangent.z, speed: 1 };
    },
  };
}

function calligraphy({ root, actor, options, cam, focus, audio, update, start }) {
  const pad = group(root, 35, 0.18, -33);
  const board = mesh(pad, new T.BoxGeometry(0.83, 0.17, 0.49), new T.MeshLambertMaterial({ color: red }));
  const jets = [];
  for (const s of [-1, 1]) {
    jets.push(
      mesh(
        root,
        new T.CylinderGeometry(0.105, 0.27, 1, 9),
        new T.MeshBasicMaterial({ color: 0xd3ffff, transparent: true, opacity: 0.86 }),
        35 + s * 0.246,
        0,
        -33
      )
    );
  }
  const ring = mesh(
    root,
    new T.TorusGeometry(0.93, 0.081, 8, 42),
    new T.MeshBasicMaterial({ color: brass }),
    35,
    2,
    -33.4
  );
  // Reveal the left radical, the field and finally the top of the glyph.
  // The stencil stays legible before a pass. The image is the player's reward.
  function paint(c, earned) {
    c.clearRect(0, 0, 512, 512);
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 382px STKaiti,"Songti SC",serif';
    c.strokeStyle = '#fff1b6';
    c.lineWidth = 6;
    c.strokeText('福', 256, 270);
    c.fillStyle = '#b7372844';
    c.fillText('福', 256, 270);
    const blocks = [
      [0, 0, 223, 512],
      [223, 247, 290, 265],
      [223, 0, 290, 247],
    ];
    c.beginPath();
    for (let i = 0; i < earned; i++) c.rect(...blocks[i]);
    if (earned) {
      c.clip();
      c.strokeStyle = '#ffcb46';
      c.lineWidth = 11;
      c.strokeText('福', 256, 270);
      c.fillStyle = '#e73315';
      c.fillText('福', 256, 270);
    }
    c.restore();
  }
  const cloth = canvasMap(512, 512, (c) => paint(c, 0));
  mesh(
    root,
    new T.PlaneGeometry(8.5, 8.5),
    new T.MeshBasicMaterial({ map: cloth, transparent: true, depthWrite: false }),
    35,
    4.56,
    -34.46
  );
  const spray = wakes(root, 43);
  actor.shade.visible = false;
  let y = 1.15,
    level = 0,
    pressed = 0,
    held = 0,
    elapsed = 0,
    assist = options.assist,
    last = '';
  const steps = [
    [-2.28, 5.49],
    [1.4, 3.1],
    [1.32, 5.67],
  ];
  return {
    action(kind) {
      if (kind === 'assist') assist = true;
      else if (kind !== 'release') pressed = 0.38;
    },
    frame(dt, t, input) {
      const [dx, dy] = steps[Math.min(2, level)];
      const diff = dy - y;
      pressed = Math.max(0, pressed - dt);
      const climb =
        level >= 3
          ? -1
          : assist
            ? clamp(diff * 1.74, -1, 1)
            : input.press || pressed > 0
              ? 1
              : input.y || -0.49;
      y = clamp(y + climb * dt * 2.57, 0.87, 6.85);
      if (level < 3) pad.position.x = lerp(pad.position.x, 35 + dx, clamp(dt * 3.32));
      pad.position.y = y;
      board.rotation.z = 0.046 * Math.cos(t * 4);
      actor.body.position.copy(pad.position).y += 0.08;
      actor.body.rotation.y = 0;
      actor.pose(t, 0, 'balance', climb);
      ring.position.set(35 + dx, dy + 0.72, -33.4);
      jets.forEach((o, i) => {
        o.position.y = y * 0.5;
        o.position.x = pad.position.x + (i ? 0.23 : -0.23);
        o.scale.y = y;
      });
      spray(t, vec(pad.position.x, 0, -33.45), Math.PI, 0.51);
      if (level < 3) {
        const close = Math.abs(diff) < 0.86 && Math.abs(pad.position.x - 35 - dx) < 0.74;
        held = close ? held + dt : Math.max(0, held - dt);
        const key = (close ? 'hold' : diff > 0 ? 'up' : 'down') + level;
        if (last !== key) {
          last = key;
          update({
            title: start.name,
            hint: '按住升高，松开下降|Hold to rise, release to sink',
            action: '升高|Rise',
            secondary: '辅助|Assist',
            status: close ? '保持半秒|Hold steady' : diff > 0 ? '↑　上升|↑　Rise' : '↓　下降|↓　Descend',
            progress: level / 3,
            stick: false,
          });
        }
        if (held > 0.46) {
          level++;
          held = 0;
          audio.cue('hit');
          paint(cloth.image.getContext('2d'), level);
          cloth.needsUpdate = true;
          if (level === 3)
            update({
              title: start.name,
              hint: '水花写福|A splash of good fortune',
              status: '三段都点亮啦！|All three sections lit!',
              progress: 1,
              stick: false,
            });
        }
      } else {
        elapsed += dt;
        ring.visible = false;
        pad.position.x = lerp(pad.position.x, 39.31, clamp(dt * 10));
        actor.body.position.x = pad.position.x;
        jets.forEach((o, i) => {
          o.position.x = pad.position.x + (i ? 0.23 : -0.23);
        });
        if (elapsed > 2.13)
          this.result = {
            title: '水花写福|Spray blessing',
            score: 3,
            detail: '把海上的福字带回家。|A blessing from the sea.',
          };
      }
      cam.position.set(35, 4.98, cam.aspect < 1 ? -14.9 : -22.56);
      focus.set(35, 4, -33);
      cam.lookAt(focus);
    },
  };
}
