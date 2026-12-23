import * as T from 'three';
import { clamp, TAU, smooth, lerp } from './atlas.mjs';
import { group, mesh } from './props.mjs';
import { traveler } from './people.mjs';
import { pairControls, race } from './racing.mjs';

const from = (x, y, z) => new T.Vector3(x, y, z);
const firstLine = {
  drop: '按下开舱，三秒后直降|Open the hatch for a three-second count',
  funnel: '浮筏靠近亮边时压弯|Lean as the raft reaches each lit rim',
  river: '左右划向三道金色灯影|Paddle into the three lantern trails',
  wave: '白浪到脚边时起跳|Jump as the foam reaches you',
  splash: '踩亮左右两只水阀|Step on both water valves',
  shark: '看到鲨鱼从头顶游过时拍照|Photograph a shark above the tunnel',
};

function sharkSchool(root) {
  const fishes = [];
  const paint = new T.MeshPhongMaterial({ color: 0x306578 });
  for (let i = 0; i < 3; i++) {
    const g = group(root);
    mesh(g, new T.SphereGeometry(1, 20, 10).scale(1.94, 0.38, 0.48), paint);
    mesh(g, new T.ConeGeometry(0.45, 1.61, 12).rotateZ(Math.PI / 2), paint, -1.36, 0, 0);
    for (const s of [-1, 1]) {
      mesh(g, new T.ConeGeometry(0.3, 1.09, 5).rotateZ(s * 0.38), paint, -2.13, s * 0.42, 0);
      mesh(g, new T.ConeGeometry(0.34, 1.2, 5).rotateX(s * 1.78), paint, 0.14, -0.15, s * 0.73);
    }
    mesh(g, new T.ConeGeometry(0.38, 0.88, 6).rotateZ(0.33), paint, -0.09, 0.59, 0);
    g.scale.setScalar(0.61);
    fishes.push(g);
  }
  return (p) =>
    fishes.forEach((g, i) => {
      const dx = p - (0.21 + i * 0.29);
      const s = i === 1 ? -1 : 1;
      g.position.set(
        -8 + s * dx * 19,
        6.81 + Math.sin(p * TAU + i) * 0.24,
        -31 + (0.21 + i * 0.29) * 15 + 1.34
      );
      g.rotation.y = (s < 0 ? Math.PI : 0) + Math.sin(p * TAU * 3) * 0.11;
    });
}

// A missed timing window changes the keepsake and score, never access to
// the next activity. The game clock stops with the pause sheet.
export function ride(context) {
  const { actor, art, world, root, cam, focus, start, options, audio, update, kit, shot } = context;
  const id = start.id,
    assist = options.assist,
    steady = options.steady || assist;
  if (id === 'race') return race(context);
  const { drop, riverAt } = world.set;
  let elapsed = 0,
    progress = 0,
    points = 0,
    offset = 0,
    started = id !== 'drop',
    status = '',
    previous = '';
  let splashAt = 0,
    jumped = -1,
    ending = 0,
    hitShark = false,
    picture;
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
  if (predators) actor.body.visible = false;
  const sharkVisible = () => [0.21, 0.5, 0.79].some((t) => Math.abs(progress - t) < 0.056);
  const white = new T.MeshBasicMaterial({ color: 0xfffbd2 });
  const lit = new T.MeshBasicMaterial({ color: 0xffc329 });
  const water = new T.MeshBasicMaterial({ color: 0x82f7fd, transparent: true, opacity: 0.7 });
  const poles = [],
    markers = [],
    gate = [];
  const waves = id === 'wave' ? mesh(root, new T.BoxGeometry(15, 0.13, 0.37), white, 0, 0.96, 0) : null;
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
        opacity: 0.85,
      });
      poles.push(mesh(root, new T.CylinderGeometry(0.136, 0.224, 1, 9), mat, 24.3 + j * 0.86, 4.5, 15.4));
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
  if (id === 'funnel')
    for (const s of [-1, 1]) {
      const arc = mesh(root, new T.TorusGeometry(6.54, 0.14, 8, 24, 0.87), lit, 8, 8.76, -19.01);
      arc.rotation.z = s === 1 ? -0.9 : Math.PI + 0.07;
      gate.push(arc);
    }
  const spray = [];
  if (id === 'drop' || id === 'wave') {
    const base = new T.SphereGeometry(0.078, 5, 4);
    for (let i = 0; i < 37; i++) spray.push(mesh(root, base, i % 3 ? white : water));
  }
  const point = from(0, 0, 0),
    aim = from(0, 0, 0);
  const location = (path, p) => path.getPointAt(clamp(p));
  const ticks = { drop: 6, river: 33, shark: 19, funnel: 16, wave: 16, splash: 0 };
  const title = {
    drop: '落水一瞬|A perfect splash',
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
    if (id === 'drop') {
      if (!started) {
        started = true;
        elapsed = -3;
        audio.cue('boat');
        return;
      }
      if (progress > 0.77 && !points) {
        score(0);
        audio.cue('snap');
        picture = shot();
      }
    } else if (id === 'funnel' || id === 'wave') {
      const i = beats();
      if (id === 'wave') jumped = elapsed;
      if (id === 'funnel' && i >= 0 && i < 6 && Math.abs(elapsed - 1.63 - i * 2.65) < 0.56) score(i);
      if (id === 'wave' && i > 0 && Math.abs(elapsed - i * 3.1) < 0.48) score(i);
    } else if (id === 'shark') {
      if (sharkVisible()) {
        hitShark = true;
        score(0);
        audio.cue('snap');
      } else audio.cue('miss');
    }
  }
  function publish() {
    const action = {
      wave: '起跳|Jump',
      drop: started ? '抓拍|Shoot' : '开舱|Open hatch',
      shark: '拍剪影|Capture',
      funnel: '压弯|Lean',
    }[id];
    const key = status + points + Math.floor(progress * 80) + started + pair?.status + pair?.seats;
    if (key === previous) return;
    previous = key;
    const i = beats();
    const lit =
      id === 'funnel' && i >= 0 && i < 6 && !checked.has(i) && Math.abs(elapsed - 1.63 - i * 2.65) < 0.56;
    update({
      title: start.name,
      hint: pair ? '双人漂筏 · 亮哪边就按哪边|Raft together. Tap the lit side.' : firstLine[id],
      pair: pair?.buttons('压弯|Lean', lit && i % 2 === 1, lit && i % 2 === 0),
      action: pair ? null : action,
      progress,
      status: pair?.status || status,
      stick: ['river', 'splash'].includes(id),
    });
  }
  publish();
  actor.shade.visible = false;
  return {
    key: pair?.key,
    action(side) {
      if (ending) return;
      if (pair) pair.tap(side);
      else hit();
      previous = '';
      publish();
    },
    frame(dt, t, input) {
      if (started && !ending && (!pair || pair.advance(dt))) elapsed += dt;
      const ts = Math.max(0, elapsed);
      progress = clamp(ts / (ticks[id] || 1));
      const p = progress;
      let forward = from(0, 0, 1);
      const sat = tube || id === 'drop';
      let stand = 0;
      status = String(points);
      if (id === 'drop') {
        const q = smooth(0, 1, p);
        point.copy(location(drop, q));
        forward.copy(drop.getTangentAt(q));
        status = !started
          ? '等你开舱|Ready when you are'
          : elapsed < 0
            ? String(Math.ceil(-elapsed))
            : points
              ? '拍到了|Captured'
              : p > 0.77
                ? '现在抓拍！|Shoot now!'
                : '冲向水面|Down we go';
        if (steady) {
          cam.position.set(point.x - 23, 13, 6);
          aim.set(point.x, 10, -6);
        } else {
          cam.position.copy(point).add(from(2.21, 3.29, 4.51));
          aim.copy(point).y += 0.36;
        }
        if (p > 0.93) splashAt = ts;
      } else if (id === 'shark') {
        point.set(-8, 1.43, -31 + p * 15);
        predators(p);
        cam.position.copy(point).add(from(0, 1.27, 0.39));
        aim.copy(point).add(from(0, 4.12, 1.61));
        status = hitShark
          ? '已收进图鉴|Recorded'
          : sharkVisible()
            ? '抬头！|Look up!'
            : '静静漂一会儿|Drift quietly';
        if (assist && !hitShark && Math.abs(p - 0.21) < 0.004) hit();
        if (hitShark) {
          points = 1;
          ending = 1;
        }
      } else if (id === 'river') {
        const next = targets.findIndex((v) => p < v + 0.012);
        const target = [1.16, -1.12, 1.04][next] || 0;
        offset = assist
          ? lerp(offset, target, clamp(dt * 3))
          : clamp(offset + input.x * dt * 3.1, -1.46, 1.46);
        point.copy(riverAt(p, offset));
        forward
          .copy(riverAt(p + 0.01, offset))
          .sub(point)
          .normalize();
        if (next >= 0 && Math.abs(p - targets[next]) < 0.014 && Math.abs(offset - target) < 0.68)
          score(next);
        markers.forEach((m, i) => {
          m.visible = !checked.has(i) && p < targets[i] + 0.014;
        });
        cam.position.copy(riverAt(p - 0.022, offset * 0.54)).y += steady ? 5.3 : 3.04;
        aim.copy(riverAt(p + 0.016, offset * 0.6)).y += 0.48;
        status = points + ' / 3　' + (next < 0 ? '' : target > 0 ? '←' : '→');
      } else if (id === 'funnel') {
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
        if (assist && inRange) score(i);
        cam.position.set(8, 9.1, steady ? -4 : -7.5 - p * 4);
        aim.set(8, 6.4, -21);
        if (!steady) aim.x += Math.sin(arc) * 2.23;
      } else if (id === 'wave') {
        const u = (ts % 3.1) / 3.1;
        const before = ts >= 2.64 && Math.abs(ts - Math.round(ts / 3.1) * 3.1) < 0.47;
        if (assist && before && !checked.has(beats())) hit();
        waves.position.z = u * 18.5 - 10;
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
      actor.body.position.copy(point).y += sat ? (tube ? 0.07 : -0.28) : 0;
      actor.body.rotation.y = Math.atan2(forward.x, forward.z);
      if (raft) raft.position.copy(point);
      if (partner) {
        actor.body.position.x -= 0.435;
        partner.body.position.copy(actor.body.position).x += 0.87;
        partner.body.rotation.y = actor.body.rotation.y;
        partner.pose(t + 0.83, 0, 'sit');
      }
      spray.forEach((part, i) => {
        const r = (ts - splashAt) * 2 + (i % 5) * 0.041,
          a = i * 2.4;
        part.visible = splashAt > 0 && r < 1.45;
        if (part.visible)
          part.position.set(
            point.x + Math.sin(a) * (0.67 + r),
            point.y + Math.abs(Math.sin(a * 8 + r)) * 1.36,
            point.z + Math.cos(a)
          );
      });
      cam.lookAt(aim);
      focus.copy(point);
      if (id === 'drop' && assist && p > 0.939 && !points) hit();
      publish();
      if (progress >= 1 || ending > 0) {
        ending += dt;
        if (ending > (id === 'shark' ? 1 : 1.5)) {
          const earned = points > 0 || id === 'drop' || id === 'river';
          const details = {
            funnel: pair ? '一起压过 ' + points + ' 道浪弯。|' + points + ' bends together.' : null,
            drop: points
              ? '抓到落水浪花了！|You caught the splash!'
              : '直降成功。下次落水前再按一下快门。|Drop complete. Try the shutter before splashdown.',
            shark: hitShark
              ? '一道剪影从头顶掠过。|A shadow passes overhead.'
              : '错过了剪影，再漂一次吧。|Missed the silhouette. Try another drift.',
          };
          this.result = {
            title: title[id],
            score: points,
            earned,
            photo: picture,
            duo: !!partner,
            found: hitShark ? ['shark'] : [],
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
