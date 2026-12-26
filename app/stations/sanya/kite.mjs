import * as T from 'three';
import { clamp, smooth, TAU, heading, lerp } from './atlas.mjs';
import { group, mesh, canvasMap } from './props.mjs';
import { sculpt } from './people.mjs';

const v = (...xyz) => new T.Vector3(...xyz);
const gilt = 0xffc04a,
  red = 0xd03821,
  dark = 0x38221a;
const paint = () => new T.MeshPhongMaterial({ vertexColors: true, shininess: 22 });

// A stitched ray with a cambered silk canopy and two independently
// fluttering streamers. The trailing edge narrows towards each wingtip.
function silkRay(root) {
  const ray = group(root);
  ray.name = 'sanya-kite';
  const fabric = canvasMap(768, 512, (c, w, h) => {
    c.fillStyle = '#cd301e';
    c.fillRect(0, 0, w, h);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(w / 2, 0);
      c.scale(side, 1);
      for (const [x, y, color] of [
        [0, 0, '#ffce62'],
        [7, 28, '#117d84'],
        [11, 78, '#062f48'],
        [20, 152, '#ffac39'],
        [23, 181, '#f5492a'],
      ]) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(14 + x, y);
        c.bezierCurveTo(92 + x, 139 + y, 254 + x, 41 + y, 399, 60 + y);
        c.lineTo(399, 540);
        c.lineTo(22 + x, 535);
        c.closePath();
        c.fill();
      }
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i % 2 ? '#fff3ae' : '#efab43';
        c.beginPath();
        c.arc(78 + i * 31, 154 + Math.sin(i * 0.43) * 23, 6.1 - i * 0.27, 0, TAU);
        c.fill();
      }
      for (const [r, color] of [
        [38, '#faac34'],
        [30, '#ffefbe'],
        [23, '#133845'],
        [12, '#08252e'],
      ]) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(67, 98, r, 0, TAU);
        c.fill();
      }
      c.strokeStyle = '#fef1a8';
      c.lineWidth = 5;
      for (let j = 0; j < 3; j++) {
        c.beginPath();
        c.moveTo(82, 350 + j * 39);
        c.bezierCurveTo(215, 413 + j * 39, 211, 180 + j * 41, 366, 242 + 42 * j);
        c.stroke();
      }
      c.restore();
    }
    c.fillStyle = '#ffcb67';
    c.fillRect(w / 2 - 5, 0, 10, h);
    c.fillRect(0, 0, w, 9);
    c.fillRect(0, h - 11, w, 11);
  });
  const geo = new T.PlaneGeometry(2.12, 1.33, 48, 20);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      r = Math.abs(x) / 1.06,
      s = geo.attributes.uv.getY(i);
    const lead = 0.17 + 0.54 * Math.exp(-r * 4.1) + 0.2 * Math.pow(r, 4);
    const hem = -0.7 + 0.71 * Math.sqrt(r) + 0.368 * r ** 6;
    p.setXYZ(
      i,
      x,
      lerp(hem, lead, s),
      0.064 * Math.cos(r * TAU * 1.6) - 0.091 * Math.sin(s * Math.PI) + 0.128 * r * r
    );
  }
  geo.computeVertexNormals();
  mesh(ray, geo, new T.MeshBasicMaterial({ map: fabric, side: T.DoubleSide }));
  const spine = sculpt(ray, paint());
  spine.roll(gilt, 0, 0.014, 0.066, 0.011, 0.011, 1.396);
  spine.oval(red, 0, -0.661, 0.066, 0.05, 0.083, 0.05);
  spine.oval(gilt, 0, 0.004, 0.09, 0.061, 0.061, 0.05);
  spine.finish();
  const streamers = [-1, 1].map((side) => {
    const shape = new T.PlaneGeometry(0.08, 1, 1, 30);
    const colors = [];
    for (let k = 0; k < shape.attributes.position.count; k++)
      new T.Color(Math.floor(k / 6) % 4 === 1 ? gilt : side === 1 ? red : 0x13a5a8).toArray(colors, k * 3);
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const silk = mesh(ray, shape, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }));
    silk.frustumCulled = false;
    return shape.attributes.position;
  });
  return {
    ray,
    flutter(t, drift) {
      streamers.forEach((attr, i) => {
        const side = i ? 1 : -1;
        for (let k = 0; k <= 30; k++) {
          const u = k / 30;
          const w = u * (0.155 * Math.sin(11 * u - 5 * t + side * 0.48) + 0.41 * side - drift * 0.55);
          const z = u * (0.31 + 0.09 * Math.cos(17 * u - t * 4));
          for (let j = 0; j < 2; j++)
            attr.setXYZ(k * 2 + j, side * 0.025 + w + (j - 0.5) * (0.068 - 0.028 * u), -0.634 - u * 1.15, z);
        }
        attr.needsUpdate = true;
      });
    },
  };
}

function windingReel(root) {
  const reel = group(root);
  reel.name = 'line-reel';
  const p = sculpt(reel, paint());
  const skin = 0xffbd8a;
  p.roll(0xb16a32, 0, 0, 0, 0.014, 0.014, 0.27, 0, 0, Math.PI / 2);
  p.oval(skin, 0.083, -0.069, 0.023, 0.051, 0.078, 0.048, 0.12, 0, 0.42);
  for (let f = 0; f < 4; f++) p.oval(skin, 0.059 + 0.02 * f, -0.009, 0.006, 0.012, 0.035, 0.023, -0.47);
  p.oval(skin, 0.043, -0.015, 0.031, 0.019, 0.038, 0.024, 0.38, 0, 0.69);
  p.roll(red, 0.137, -0.168, 0.049, 0.053, 0.065, 0.171, -0.23, 0, 0.47);
  p.roll(gilt, 0.111, -0.113, 0.036, 0.054, 0.055, 0.018, -0.23, 0, 0.47);
  p.finish();
  const spool = group(reel);
  const s = sculpt(spool, paint());
  for (let j = 0; j < 12; j++)
    s.roll(j % 2 ? 0xffd381 : 0xffb165, (j - 5.5) * 0.005, 0, 0, 0.034, 0.035, 0.005, 0, 0, Math.PI / 2);
  for (const side of [-1, 1]) {
    s.roll(dark, side * 0.034, 0, 0, 0.048, 0.048, 0.009, 0, 0, Math.PI / 2);
    s.roll(gilt, side * 0.04, 0, 0, 0.041, 0.039, 0.003, 0, 0, Math.PI / 2);
    s.roll(red, side * 0.044, 0, 0, 0.035, 0.035, 0.006, 0, 0, Math.PI / 2);
  }
  s.roll(0xbb5b27, -0.068, 0.023, 0, 0.011, 0.012, 0.058, 0, 0, Math.PI / 2);
  s.finish();
  return { reel, spool };
}

function breeze(root) {
  const eddy = group(root);
  eddy.name = 'updraft';
  const dots = sculpt(eddy, paint());
  for (let i = 0; i < 33; i++) {
    const a = (TAU * i) / 33;
    const r = i % 11 === 0 ? 0.061 : 0.028;
    dots.oval(i % 11 === 0 ? 0xffa024 : 0xffda62, Math.cos(a), Math.sin(a), 0, r, r * 1.88, 0.021, 0, 0, a);
  }
  dots.finish().material.emissive.setHex(0xaa4700);
  for (let i = 0; i < 3; i++) {
    const arc = mesh(
      eddy,
      new T.TorusGeometry(0.94, 0.023, 6, 57, 1.76),
      new T.MeshBasicMaterial({ color: 0xfff1b8 })
    );
    arc.rotation.z = (i * TAU) / 3;
  }
  return eddy;
}

// The spool and air currents occupy fixed positions in world space. Steering
// displaces the string's equilibrium point. The canopy lags each gust.
export function flyKite({ actor, cam, start, options, audio, update, focus, root, art, prefs }) {
  actor.body.visible = false;
  const field = group(root),
    { ray, flutter } = silkRay(field),
    { reel, spool } = windingReel(field),
    eddy = breeze(field);
  const coords = new T.Float32BufferAttribute(new Float32Array(33 * 3), 3);
  const line = new T.Line(
    new T.BufferGeometry().setAttribute('position', coords),
    new T.LineBasicMaterial({ color: 0xffedbb, transparent: true, opacity: 0.96 })
  );
  line.frustumCulled = false;
  field.add(line);
  const air = v(),
    desired = v(-0.07, 0.043, 0),
    pos = v(-0.07, 0.043, 0),
    velocity = v(),
    cursor = v();
  const stops = [
    [-0.53, 0.14],
    [0.04, 0.385],
    [0.51, 0.139],
  ];
  let score = 0,
    elapsed = 0,
    grip = 0,
    inside = 0,
    ending = 0,
    burst = 0,
    last = '',
    released = 0,
    held = false;
  function steer(x, y) {
    desired.set(clamp(x, -0.76, 0.76), clamp(y, -0.075, 0.53), 0);
  }
  function pull() {
    if (ending > 0 || grip > 0.1) return;
    grip = 0.92;
    audio.cue('gust');
  }
  return {
    phase: 'dusk',
    point(type, x, y) {
      if (type === 'up' || type === 'cancel') {
        held = false;
        return;
      }
      held = true;
      steer(x, y);
      return true;
    },
    action: pull,
    frame(dt, t, input) {
      elapsed += dt;
      const portrait = cam.aspect < 0.9;
      const back = Math.max(0, 4.27 / Math.max(0.25, cam.aspect) - 6.8);
      const yaw = heading(-6 - start.x, 10 - start.z) - (portrait ? 0.042 : 0.374);
      cam.position.set(start.x + back, art.height(start.x, start.z) + 2.07, start.z - back * 0.25);
      cam.rotation.set(portrait ? 0.224 : 0.14, -yaw, 0, 'YXZ');
      cam.updateMatrixWorld();
      field.position.copy(cam.position);
      field.quaternion.copy(cam.quaternion);
      focus.copy(cam.position);
      const half = Math.tan((cam.fov * Math.PI) / 360);
      grip = Math.max(0, grip - dt);
      const tension = Math.sin((Math.PI * grip) / 0.92);
      burst = Math.max(0, burst - dt);
      const zone = stops[Math.min(score, 2)];
      air.set(zone[0] + 0.05 * Math.sin(elapsed * 1.22), zone[1] + 0.05 * Math.cos(elapsed * 1.67), 0);
      if (options.assist || ending) steer(ending ? -0.18 : air.x, ending ? 0.327 : air.y);
      else if (!held) steer(desired.x + input.x * dt * 0.8, desired.y + input.y * dt * 0.72);
      const gust = Math.sin(t * 1.74) * 0.059 + Math.sin(t * 3.29) * 0.035;
      const catchup = 1 + tension * 1.82;
      velocity.x +=
        dt * (15 * catchup * (desired.x - pos.x) + gust * (prefs.still ? 0.2 : 1) - 6.2 * velocity.x);
      velocity.y +=
        dt * (16 * catchup * (desired.y - pos.y) + 1.06 * gust + 0.19 * tension - 6.61 * velocity.y);
      pos.addScaledVector(velocity, dt);
      const radius = portrait ? 0.098 : 0.147;
      const hit = Math.hypot((pos.x - air.x) * Math.min(cam.aspect, 1.58), pos.y - air.y) < radius;
      if (!ending && !burst) {
        inside = clamp(inside + dt * (hit ? 1.39 + 0.8 * tension : -2.2));
        if (inside === 1) {
          score++;
          audio.cue('hit');
          inside = 0;
          burst = 0.624;
          if (score === 3) ending = 0.001;
        }
      }
      const payout = 1.7 * score + smooth(0, 1.41, elapsed) * 2.23;
      released = lerp(released, payout, clamp(dt * 3.97));
      const distance = 3.9 + released - 0.32 * tension;
      const size = portrait ? 0.45 : 0.94;
      ray.position.set(pos.x * cam.aspect * half * distance, pos.y * half * distance, -distance);
      ray.scale.setScalar(size);
      ray.rotation.set(
        0.089 + 0.12 * tension + 0.032 * Math.sin(t * 4),
        -0.25 * velocity.x,
        clamp(-velocity.x * 0.46, -0.67, 0.67) + 0.09 * Math.sin(t * 1.94)
      );
      flutter(t, velocity.x);
      if (!burst) eddy.position.set(air.x * cam.aspect * half * 8.54, air.y * half * 8.54, -8.54);
      eddy.visible = (!burst && !ending) || burst > 0.15;
      eddy.rotation.z = t * 0.78;
      eddy.scale.setScalar(
        half * 8.54 * radius * (burst ? 1 + (1 - burst / 0.624) * 1.16 : 1 - 0.19 * inside)
      );
      reel.position.set(
        (0.33 + 0.21 * pos.x) * cam.aspect * half * 0.49,
        (-0.919 + 0.107 * tension) * half * 0.49,
        -0.49
      );
      reel.scale.setScalar(portrait ? 0.77 : 1);
      reel.rotation.set(-0.21, 0.7 + 0.21 * pos.x, 0.16 + 0.2 * tension);
      spool.rotation.x = -released * 2.11 + tension * 3;
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        cursor.lerpVectors(reel.position, ray.position, u);
        const drag = u * (1 - u) * (1 - 0.89 * tension);
        coords.setXYZ(i, cursor.x + drag * (0.22 + 0.35 * gust), cursor.y - drag * 0.41, cursor.z);
      }
      coords.needsUpdate = true;
      const text = ending
        ? '乘风而上！|All three currents!'
        : hit
          ? '稳住 · 收线更快|Steady · tug to climb'
          : score + ' / 3';
      const key = text + Math.floor(inside * 16);
      if (key !== last) {
        last = key;
        update({
          title: '天涯放纸鸢|Kites at the cape',
          hint: '拖动纸鸢，在金色风圈里停一会儿|Steer into a golden current and hold',
          status: text,
          progress: (score + inside) / 3,
          action: ending ? null : '收线|Tug',
          lit: hit && !ending,
          phase: 'dusk',
        });
      }
      if (ending) {
        ending += dt;
        if (ending > 1.64)
          this.result = {
            title: '天涯纸鸢|Kite over the cape',
            score,
            capture: false,
            detail: '接住三阵海风，纸鸢飞过天涯。|Your kite rode three sea breezes.',
          };
      }
    },
  };
}
