import { bowWave } from './spray.mjs';
import { plunge } from './capsule.mjs';
import * as T from 'three';
import { clamp, TAU, lerp, smooth } from './atlas.mjs';
import { group, mesh } from './props.mjs';
import { sculpt, traveler } from './people.mjs';
import { pairControls, race } from './racing.mjs';

const from = (x, y, z) => new T.Vector3(x, y, z);
const firstLine = {
  funnel: '浮筏靠近亮边时压弯|Lean as the raft reaches each lit rim',
  river: '左右划向三道金色灯影|Paddle into the three lantern trails',
  wave: '白浪到脚边时起跳|Jump as the foam reaches you',
  splash: '踩亮左右两只水阀|Step on both water valves',
  shark: '看到鲨鱼从头顶游过时拍照|Photograph a shark above the tunnel',
};

const passes = [0.21, 0.5, 0.79];
// A fusiform body with countershading and swept pectoral fins reads in
// silhouette even when the rider looks straight up through the tunnel.
function reefShark() {
  const g = new T.Group();
  g.name = 'reef-shark';
  const sections = [
    [-1.78, 0.022],
    [-1.59, 0.094],
    [-1.42, 0.104],
    [-1.12, 0.171],
    [-0.72, 0.268],
    [-0.33, 0.347],
    [0.19, 0.412],
    [0.56, 0.408],
    [0.91, 0.369],
    [1.16, 0.318],
    [1.44, 0.235],
    [1.66, 0.16],
    [1.79, 0.081],
    [1.83, 0],
  ];
  const body = new T.LatheGeometry(
    sections.map(([x, r]) => new T.Vector2(r, x)),
    36
  )
    .rotateZ(-Math.PI / 2)
    .scale(1, 0.87, 1.07);
  const pos = body.attributes.position,
    colors = [],
    top = new T.Color(0x092b46),
    belly = new T.Color(0x729cae);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    top
      .clone()
      .lerp(belly, 1 - smooth(-0.18, -0.066, y + 0.025 * Math.sin(6 * x)))
      .toArray(colors, i * 3);
    pos.setY(i, y - 0.075 * smooth(1.21, 1.83, x) + 0.012 * Math.sin(x * 4 + z));
  }
  body.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  body.computeVertexNormals();
  mesh(g, body, new T.MeshPhongMaterial({ vertexColors: true, shininess: 33 }));
  const finMat = new T.MeshPhongMaterial({ color: 0x103348, shininess: 18, side: T.DoubleSide });
  function fin(parent, pts, z, angle) {
    const outline = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
    const geo = new T.ExtrudeGeometry(outline, {
      depth: 0.024,
      bevelSegments: 3,
      bevelThickness: 0.019,
      bevelSize: 0.013,
      bevelOffset: 0,
    });
    mesh(parent, geo.translate(0, 0, -0.012).rotateX(angle), finMat, 0, 0, z);
  }
  fin(
    g,
    [
      [0.21, 0.23],
      [-0.04, 0.69],
      [-0.33, 0.93],
      [-0.29, 0.59],
      [-0.43, 0.34],
      [-0.62, 0.24],
    ],
    0,
    0
  );
  fin(
    g,
    [
      [-1.02, 0.1],
      [-1.28, 0.32],
      [-1.27, 0.16],
      [-1.41, 0.08],
    ],
    0,
    0
  );
  const details = sculpt(g, new T.MeshPhongMaterial({ vertexColors: true, shininess: 60 }));
  for (const side of [-1, 1]) {
    fin(
      g,
      [
        [0.57, 0.03],
        [0.19, 0.65],
        [-0.45, 1.18],
        [-0.35, 0.65],
        [-0.18, 0.19],
        [0.05, 0.025],
      ],
      0.218 * side,
      side * 1.85
    );
    fin(
      g,
      [
        [-0.59, 0],
        [-1, 0.34],
        [-0.92, 0.093],
        [-1.03, 0],
      ],
      0.143 * side,
      side * 2.09
    );
    details.oval(0x031321, 1.312, -0.024, side * 0.294, 0.054, 0.045, 0.031);
    details.oval(0x91dfff, 1.326, -0.025, side * 0.324, 0.016, 0.015, 0.005);
    for (let k = 0; k < 5; k++)
      details.oval(
        0x0d2d42,
        0.58 + k * 0.067,
        -0.046,
        side * (0.423 - 0.007 * k),
        0.012,
        0.124 - k * 0.01,
        0.013,
        0,
        0,
        -0.15
      );
  }
  const lip = new T.QuadraticBezierCurve3(
    from(1.14, -0.206, -0.226),
    from(1.69, -0.34, 0),
    from(1.14, -0.206, 0.226)
  );
  mesh(g, new T.TubeGeometry(lip, 24, 0.012, 7, false), finMat);
  details.finish();
  const tail = group(g, -1.56, 0, 0);
  tail.name = 'caudal-fin';
  fin(
    tail,
    [
      [0.07, 0.081],
      [-0.58, 0.82],
      [-0.78, 0.91],
      [-0.68, 0.68],
      [-0.66, 0.62],
      [-0.37, 0.039],
      [-0.56, -0.52],
      [-0.397, -0.438],
      [0.07, -0.071],
    ],
    0,
    0
  );
  return g;
}
function sharkSchool(root) {
  const model = reefShark();
  const fishes = [model, model.clone(), model.clone()];
  const tails = fishes.map((g) => g.getObjectByName('caudal-fin'));
  root.add(...fishes);
  return (p, aspect) => {
    let closest;
    fishes.forEach((g, i) => {
      tails[i].rotation.y = Math.sin(p * TAU * 19 + i) * 0.42;
      const dx = p - passes[i];
      const size = 0.86 * clamp(aspect / 0.86, 0.4, 1);
      g.scale.setScalar(size);
      if (Math.abs(dx) < 0.135) closest = { g, dx };
      const s = i === 1 ? -1 : 1;
      g.position.set(-8 + s * dx * 19, 6.81 + Math.sin(p * TAU + i) * 0.24, -31 + passes[i] * 12.8 + 2.47);
      g.rotation.set(
        s * (0.22 + 0.07 * Math.sin(p * TAU * 2)),
        (s < 0 ? Math.PI : 0) + Math.sin(p * TAU * 3) * 0.108,
        Math.sin(p * TAU * 3 + i) * 0.055,
        'YXZ'
      );
    });
    return closest;
  };
}

// A missed timing window changes the keepsake and score, never access to
// the next activity. The game clock stops with the pause sheet.
export function ride(context) {
  const { actor, art, world, root, cam, focus, start, options, audio, update, kit } = context;
  const id = start.id,
    assist = options.assist,
    steady = options.steady;
  if (id === 'race') return race(context);
  if (id === 'drop') return plunge(context);
  const first = !options.steady && !options.duo;
  const { riverAt } = world.set;
  const entryTime = first && id === 'funnel' ? 2.5 : 0;
  let elapsed = -entryTime,
    progress = 0,
    points = 0,
    offset = 0,
    status = '',
    previous = '';
  let splashAt = 0,
    jumped = -1,
    ending = 0,
    hitShark = false,
    sharkFrame,
    inFrame = false;
  const checked = new Set(),
    targets = [0.18, 0.46, 0.728];
  const tube = ['river', 'funnel', 'shark'].includes(id);
  const raft = tube
    ? mesh(root, kit.Float, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    : null;
  const partner = id === 'funnel' && options.duo ? traveler(root, art, 3) : null;
  const pair = partner
    ? pairControls((side) => {
        if (ending > 0) return;
        if (side === (beats() % 2 ? 0 : 1)) hit();
        else audio.cue('miss');
      })
    : null;
  if (partner) {
    partner.shade.visible = false;
    raft.scale.x = 1.48;
  }
  const predators = id === 'shark' ? sharkSchool(root) : null;
  if (predators || first) actor.body.visible = false;
  // Test the body and tail against the current lens, including portrait crops.
  const probe = new T.Vector3();
  function framed({ g, dx }) {
    if (Math.abs(dx) > 0.056) return false;
    cam.updateMatrixWorld();
    for (const x of [-2.36, 0, 1.88]) {
      probe.set(x, 0, 0).applyQuaternion(g.quaternion).multiplyScalar(g.scale.x).add(g.position).project(cam);
      if (probe.z < -1 || probe.z > 1 || Math.abs(probe.x) > 0.98 || Math.abs(probe.y) > 0.82) return false;
    }
    return true;
  }
  const lit = new T.MeshBasicMaterial({ color: 0xffc329 });
  const poles = [],
    markers = [],
    gate = [];
  const waves =
    id === 'wave'
      ? mesh(
          root,
          new T.PlaneGeometry(15.6, 2.9, 72, 20).rotateX(-Math.PI / 2),
          new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 100 }),
          0,
          0.8,
          0
        )
      : null;
  if (waves) {
    const pos = waves.geometry.attributes.position,
      cols = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i);
      const crest = Math.exp(-((z + 0.16 * Math.cos(x * 2)) ** 2) * 4);
      pos.setY(i, crest * (0.4 + 0.046 * Math.sin(13 * x + z * 5)) - 0.2 * z * z);
      new T.Color(0x079cb4)
        .lerp(new T.Color(0xf2ffff), clamp(crest * 1.6 - 0.49 + 0.11 * Math.sin(x * 18)))
        .toArray(cols, i * 3);
    }
    waves.geometry.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    waves.geometry.computeVertexNormals();
  }
  const valves = [];
  if (id === 'splash') {
    for (let i = 0; i < 2; i++)
      valves.push(
        mesh(
          root,
          new T.CylinderGeometry(0.54, 0.54, 0.123, 20),
          new T.MeshLambertMaterial({ color: 0xf77839 }),
          24.2 + i * 4.4,
          0.66,
          17.6
        )
      );
    for (let j = 0; j < 6; j++) {
      const mat = new T.MeshBasicMaterial({
        color: [0xff3042, 0xff9913, 0xfde644, 0x62dc64, 0x36dbff, 0x3577c4][j],
        transparent: true,
        opacity: 0.64,
        side: T.DoubleSide,
        depthWrite: false,
      });
      poles.push(
        mesh(root, new T.CylinderGeometry(0.115, 0.241, 1, 24, 18, true), mat, 24.3 + j * 0.86, 4.5, 15.4)
      );
    }
  }
  if (id === 'river')
    targets.forEach((t, i) => {
      const p = riverAt(t, [1.16, -1.12, 1.04][i]);
      const ring = mesh(root, new T.TorusGeometry(0.83, 0.071, 8, 32), lit);
      ring.position.copy(p).y += 1.09;
      const tangent = riverAt(t + 0.01).sub(riverAt(t));
      ring.lookAt(p.clone().add(tangent));
      markers.push(ring);
    });
  if (id === 'shark') {
    for (let i = 0; i < 32; i++) {
      const fish = mesh(
        root,
        kit.Silverjack,
        new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide }),
        -8 + 2.69 * Math.sin(i * 2.4),
        8 + 0.53 * Math.cos(i),
        -30 + (i % 12) * 1.19
      );
      fish.scale.setScalar(0.45 + (i % 4) * 0.1);
    }
  }
  if (id === 'funnel')
    for (const s of [-1, 1]) {
      const arc = mesh(root, new T.TorusGeometry(6.54, 0.14, 8, 24, 0.87), lit, 8, 8.76, -19.01);
      arc.rotation.z = s === 1 ? -0.9 : Math.PI + 0.07;
      gate.push(arc);
    }
  const spray = id === 'wave' ? bowWave(root, art.low, 37) : null;
  const point = from(0, 0, 0),
    aim = from(0, 0, 0);
  const ticks = { river: 33, shark: 19, funnel: 16, wave: 16, splash: 0 };
  const title = {
    river: '沿河灯影|Lantern trail',
    shark: '鲨鱼隧道|Shark tunnel',
    funnel: '旋风漂筏|Tornado raft',
    wave: '浪尖节拍|Wave rhythm',
    splash: '六色水幕|Rainbow spray',
  };
  const beats = () =>
    id === 'wave' ? Math.round(elapsed / 3.1) : id === 'funnel' ? Math.round((elapsed - 1.63) / 2.65) : -1;
  function score(i) {
    if (i < 0 || checked.has(i) || ending > 0) return;
    checked.add(i);
    points++;
    audio.cue('hit');
    splashAt = elapsed;
  }
  function hit() {
    if (id === 'funnel' || id === 'wave') {
      const i = beats();
      if (id === 'wave') jumped = elapsed;
      if (id === 'funnel' && i >= 0 && i < 6 && Math.abs(elapsed - 1.63 - i * 2.65) < 0.56) score(i);
      if (id === 'wave' && i > 0 && Math.abs(elapsed - i * 3.1) < 0.48) score(i);
    } else if (id === 'shark') {
      if (hitShark) return;
      if (inFrame) {
        // Keep the shutter frame, never the last frame at the open end of the tank.
        sharkFrame = context.shot(1060, 0.87);
        hitShark = true;
        score(0);
        audio.cue('snap');
      } else audio.cue('miss');
    }
  }
  function publish() {
    const action = {
      wave: '起跳|Jump',
      shark: '拍剪影|Capture',
      funnel: '压弯|Lean',
    }[id];
    const key = status + points + Math.floor(progress * 80) + pair?.status + pair?.seats;
    if (key === previous) return;
    previous = key;
    const i = beats();
    const lit =
      id === 'funnel' && i >= 0 && i < 6 && !checked.has(i) && Math.abs(elapsed - 1.63 - i * 2.65) < 0.56;
    update({
      title: start.name,
      hint: hitShark
        ? '可以继续漂流，或收好离开|Keep drifting or leave with your photo'
        : pair
          ? '双人漂筏 · 亮哪边就按哪边|Raft together. Tap the lit side.'
          : firstLine[id],
      pair: pair?.buttons('压弯|Lean', lit && i % 2 === 1, lit && i % 2 === 0),
      action: pair ? null : hitShark ? '收好离开|Keep & leave' : action,
      lit: id === 'shark' && inFrame && !hitShark,
      thumbnail: sharkFrame,
      progress,
      status: pair?.status || status,
      stick: ['river', 'splash'].includes(id),
    });
  }
  publish();
  actor.shade.visible = false;
  return {
    key: pair?.key,
    dispose() {
      if (id === 'funnel') world.set.horn.chute.visible = true;
    },
    saved() {
      return hitShark
        ? {
            title: title.shark,
            score: 1,
            earned: true,
            photo: sharkFrame,
            found: ['shark'],
            detail: '一道剪影从头顶掠过。|A shadow passes overhead.',
          }
        : null;
    },
    action(side) {
      if (hitShark) {
        this.result = this.saved();
        return;
      }
      if (ending) return;
      if (pair) pair.tap(side);
      else hit();
      previous = '';
      publish();
    },
    frame(dt, t, input) {
      if (!ending && (!pair || pair.advance(dt))) elapsed += dt;
      const ts = Math.max(0, elapsed);
      progress = clamp(ts / (ticks[id] || 1));
      const p = progress;
      let forward = from(0, 0, 1);
      const sat = tube;
      let stand = 0;
      status = String(points);
      if (id === 'shark') {
        point.set(-8, 1.43, -31 + p * 12.8);
        const near = predators(p, cam.aspect);
        cam.position.copy(point).add(from(0, 1.27, 0.39));
        aim.copy(point).add(from(0, 4.55, 2.48));
        if (near) {
          const track = 1 - smooth(0.046, 0.135, Math.abs(near.dx));
          aim.lerp(near.g.position, track * (cam.aspect < 1 ? 0.97 : 0.68));
        }
        cam.lookAt(aim);
        inFrame = !!near && framed(near);
        if (assist && !hitShark && inFrame && p >= passes[0]) hit();
        status = hitShark
          ? '已收进图鉴|Recorded'
          : inFrame
            ? '现在拍！|Shoot now!'
            : '静静漂一会儿|Drift quietly';
      } else if (id === 'river') {
        const next = targets.findIndex((v) => p < v + 0.012);
        const target = [1.16, -1.12, 1.04][next] || 0;
        offset = assist
          ? lerp(offset, target, clamp(dt * 3))
          : clamp(offset - input.x * dt * 3.1, -1.46, 1.46);
        point.copy(riverAt(p, offset));
        forward
          .copy(riverAt(p + 0.01, offset))
          .sub(point)
          .normalize();
        if (next >= 0 && Math.abs(p - targets[next]) < 0.014 && Math.abs(offset - target) < 0.68) score(next);
        markers.forEach((m, i) => {
          m.visible = !checked.has(i) && p < targets[i] + 0.014;
        });
        cam.position.copy(riverAt(p - 0.022, offset * 0.54)).y += steady ? 5.3 : 3.04;
        aim.copy(riverAt(p + 0.016, offset * 0.6)).y += 0.48;
        status = points + ' / 3　' + (next < 0 ? '' : target > 0 ? '←' : '→');
      } else if (id === 'funnel') {
        const { entry, chute } = world.set.horn;
        chute.visible = first;
        const a = (ts * Math.PI) / 2.65 - (1.63 * Math.PI) / 2.65;
        const arc = Math.cos(a) * (1.21 - 0.24 * p);
        const r = 6.37 - p * 3.96;
        point.set(8 + r * Math.sin(arc), 8.76 - r * Math.cos(arc), -18.09 - p * 8.47);
        const i = beats(),
          inRange = i >= 0 && i < 6 && !checked.has(i) && Math.abs(ts - 1.63 - i * 2.65) < 0.56;
        status = inRange
          ? i % 2
            ? '左边压弯|Lean left'
            : '右边压弯|Lean right'
          : '随筏摆动|Swing with the raft';
        gate.forEach((g, k) => {
          g.visible = inRange && k === (i % 2 ? 0 : 1);
        });
        if (elapsed < 0) {
          const u = 1 + elapsed / entryTime;
          point.copy(entry.getPointAt(0.16 * u + 0.84 * u * u));
          status = '俯冲入弯|Dropping in';
        }
        if (assist && inRange) score(i);
        cam.position.set(8, 9.1, steady ? -4 : -7.5 - p * 4);
        aim.set(8, 6.4, -21);
        if (!steady) aim.x += Math.sin(arc) * 2.23;
      } else if (id === 'wave') {
        const u = ((ts + 0.4) % 3.1) / 3.1;
        const before = ts >= 2.64 && Math.abs(ts - Math.round(ts / 3.1) * 3.1) < 0.47;
        if (assist && before && !checked.has(beats())) hit();
        waves.position.z = u * 20.4 - 9.91;
        status = before ? '跳！|Jump!' : points + ' / 5';
        stand = jumped > 0 && ts - jumped < 0.78 ? 0.89 * Math.sin(((ts - jumped) / 0.78) * Math.PI) : 0;
        point.set(0, 0.74 + stand, 7.86);
        forward.z = -1;
        cam.position.set(3.7, 4.2, 13.24);
        aim.set(0, 1.1, 5.96);
      } else {
        offset = clamp(offset + (assist ? (checked.has(0) ? 1 : -1) : input.x) * dt * 4.15, -2.62, 2.62);
        point.set(26.4 + offset, 0.69, 17.6);
        forward.z = -1;
        for (let i = 0; i < 2; i++)
          if (Math.abs(point.x - valves[i].position.x) < 0.61) {
            score(i);
            valves[i].material.color.setHex(0x1be9e4);
          }
        poles.forEach((m, i) => {
          const h = checked.has(i < 3 ? 0 : 1) ? 4 + 0.18 * Math.sin(t * 6 + i) : 0.13;
          const pos = m.geometry.attributes.position;
          for (let k = 0; k < pos.count; k++) {
            const f = 0.5 - pos.getY(k),
              a = ((k % 25) * TAU) / 24;
            const r = 0.114 + f * (0.16 + 0.052 * Math.sin(f * 29 - t * 10 + i + a * 5));
            pos.setX(k, r * Math.sin(a) + f * 0.07 * Math.sin(f * 13 - t * 4 + i));
            pos.setZ(k, r * Math.cos(a) + f * 0.21);
          }
          pos.needsUpdate = true;
          m.scale.y = h;
          m.position.y = 4.44 - h * 0.5;
        });
        progress = points / 2;
        status =
          points === 2
            ? '彩虹出来了|Rainbow!'
            : !checked.has(0)
              ? '← 左水阀|← Left valve'
              : '右水阀 →|Right valve →';
        cam.position.set(26.4, 4.11, cam.aspect < 1 ? 27 : 23.5);
        aim.set(26.4, 2.26, 16.86);
      }
      actor.pose(t, id === 'splash' ? Math.abs(input.x) : 0, sat ? 'sit' : 'balance');
      actor.body.position.copy(point).y += sat ? 0.07 : 0;
      actor.body.rotation.y = Math.atan2(forward.x, forward.z);
      if (raft) raft.position.copy(point);
      if (partner) {
        actor.body.position.x -= 0.435;
        partner.body.position.copy(actor.body.position).x += 0.87;
        partner.body.rotation.y = actor.body.rotation.y;
        partner.pose(t + 0.83, 0, 'sit');
      }
      if (spray) {
        const age = splashAt ? ts - splashAt : 2;
        spray(age, smooth(0, 0.14, age) * (1 - smooth(0.27, 1.04, age)), 0, 0.78, 6.94);
      }
      if (first) {
        if (id === 'river') {
          cam.position.copy(point).y += 0.85;
          aim.copy(riverAt(p + 0.025, offset * 0.8)).y += 0.48;
        } else if (id === 'wave') {
          cam.position.copy(point).y += 1.24;
          aim.set(0, 0.52, 2.3);
        } else if (id === 'splash') {
          cam.position.copy(point).y += 1.15;
          cam.position.z += 0.39;
          const lookUp = points === 2 ? clamp((ts - splashAt) * 1.7) : 0;
          cam.position.z += lookUp * 1.9;
          aim.set(26.4, 1.14 + 1.4 * lookUp, 15.4);
        } else if (id === 'funnel') {
          cam.position.copy(point).y += 0.87;
          const arc = ((ts - 1.63) * Math.PI) / 2.65;
          aim.set(8 + Math.cos(arc + 0.79) * 2.24, 7.6, point.z - 4.8);
          if (elapsed < 0) {
            const u = 1 + elapsed / entryTime;
            const q = 0.16 * u + 0.84 * u * u;
            cam.position.y -= 0.61 * (1 - u);
            aim.lerp(
              world.set.horn.entry.getPointAt(Math.min(1, q + 0.14)).add(from(0, 0.24, 0)),
              clamp((1 - q) * 7)
            );
          }
          gate.forEach((g) => {
            g.position.z = point.z - 1.42;
            g.scale.setScalar((5.9 - p * 3.96) / 6.54);
          });
        }
      }
      cam.lookAt(aim);
      focus.copy(point);
      publish();
      if (progress >= 1 || ending > 0) {
        ending += dt;
        if (ending > (id === 'shark' ? 1 : 1.5)) {
          const earned = points > 0 || id === 'river';
          const details = {
            funnel: pair ? '一起压过 ' + points + ' 道浪弯。|' + points + ' bends together.' : null,
            shark: '错过了剪影，再漂一次吧。|Missed the silhouette. Try another drift.',
          };
          this.result = this.saved() || {
            title: title[id],
            score: points,
            earned,
            duo: !!partner,
            found: [],
            detail:
              details[id] ||
              (earned
                ? '合拍 ' + points + ' 次|' + points + ' hits'
                : '这次没跟上，换辅助体验试试。|Try another run with assistance.'),
          };
        }
      }
    },
  };
}
