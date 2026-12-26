import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { group, mesh } from './props.mjs';
import { STOPS, REGIONS } from './atlas.mjs';

// Merge each rigid part independently so a walking character needs just six
// draw calls, including the embroidery, sandals, face and pack.
export function sculpt(parent, material) {
  const parts = [];
  function piece(g, color, x, y, z, rx = 0, ry = 0, rz = 0) {
    const positions = g.attributes.position;
    const tint = new T.Color(color),
      colors = [];
    for (let i = 0; i < positions.count; i++) colors.push(...tint.toArray());
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    parts.push(g);
  }
  return {
    lathe(c, profile, segments = 36) {
      piece(
        new T.LatheGeometry(
          profile.map(([x, y]) => new T.Vector2(x, y)),
          segments
        ),
        c,
        0,
        0,
        0
      );
    },
    box(c, x, y, z, w, h, d, rx, ry, rz) {
      piece(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
    },
    oval(c, x, y, z, a, b, d, rx, ry, rz) {
      piece(new T.SphereGeometry(1, 20, 14).scale(a, b, d), c, x, y, z, rx, ry, rz);
    },
    roll(c, x, y, z, a, b, h, rx, ry, rz) {
      piece(new T.CylinderGeometry(a, b, h, 24), c, x, y, z, rx, ry, rz);
    },
    loop(c, x, y, z, a, r, rx, ry, rz) {
      piece(new T.TorusGeometry(a, r, 5, 17), c, x, y, z, rx, ry, rz);
    },
    finish() {
      const geometry = mergeGeometries(parts);
      const o = mesh(parent, geometry, material);
      parts.forEach((g) => g.dispose());
      return o;
    },
  };
}
export function traveler(parent, art, style = 0, dining = false) {
  const body = group(parent);
  const root = group(body);
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const skin = style % 2 === 0 ? 0xffc291 : 0xe29b65,
    dark = 0x231c27,
    hair = style === 4 ? 0x6a5b55 : 0x292335;
  const shirt = [0xe83c22, 0x067c84, 0xee702c, 0x197eaa, 0xc44458, 0x265087][style];
  const gold = 0xffcb4c,
    shorts = 0x1b3c51,
    white = 0xfff5db;
  const coat = sculpt(root, mat);
  coat.roll(shirt, 0, 0.71, 0, 0.188, 0.25, 0.48);
  coat.oval(shirt, 0, 0.865, 0, 0.24, 0.158, 0.196);
  coat.roll(gold, 0, 0.493, 0, 0.252, 0.254, 0.04);
  coat.roll(skin, 0, 1.035, 0, 0.108, 0.109, 0.18);
  coat.roll(white, 0, 0.98, 0, 0.128, 0.188, 0.075);
  coat.loop(gold, 0, 1.01, 0, 0.126, 0.019, Math.PI / 2);
  coat.oval(shorts, 0, 0.454, 0, 0.242, 0.106, 0.19);
  for (const s of [-1, 1]) {
    coat.oval(white, s * 0.135, 0.789, -0.013, 0.031, 0.218, 0.222, 0, 0, s * 0.11);
    if (style)
      for (let i = 0; i < 3; i++) {
        coat.oval(
          0xffd779,
          s * (i === 1 ? 0.16 : 0.122),
          0.557 + i * 0.12,
          0.188,
          0.037,
          0.02,
          0.019,
          0,
          0,
          s * 0.77
        );
      }
  }
  for (let i = 0; i < 3; i++) coat.oval(gold, 0, 0.629 + i * 0.113, 0.228 - i * 0.013, 0.058, 0.013, 0.019);
  if (!style) {
    coat.oval(0xae481e, 0, 0.734, -0.215, 0.245, 0.241, 0.121);
    coat.oval(0xf8b345, 0, 0.735, -0.247, 0.234, 0.21, 0.121);
    coat.oval(white, 0, 0.837, -0.307, 0.186, 0.078, 0.061);
    coat.loop(0xc43921, 0, 0.714, -0.366, 0.083, 0.012);
    // curl horns and cream muzzle on a sheep-shaped backpack clasp
    for (const s of [-1, 1]) {
      coat.loop(white, 0.057 * s, 0.754, -0.377, 0.029, 0.012);
      coat.oval(dark, s * 0.021, 0.73, -0.402, 0.007, 0.01, 0.006);
    }
    coat.oval(white, 0, 0.717, -0.378, 0.045, 0.044, 0.019);
  }
  if (art.scene === 'park' && style) {
    // Stitched buoyancy vest, webbing, rescue whistle and shoulder reflectors.
    for (const s of [-1, 1]) {
      coat.oval(0xf95a29, s * 0.122, 0.762, 0.123, 0.116, 0.224, 0.124);
      coat.oval(0xffe38c, s * 0.147, 0.858, 0.232, 0.049, 0.065, 0.011);
      coat.oval(0xff5b23, s * 0.146, 0.761, -0.126, 0.108, 0.214, 0.115);
      for (const y of [0.615, 0.725]) coat.box(0x193b52, s * 0.108, y, 0.229, 0.216, 0.037, 0.032);
    }
    for (const y of [0.615, 0.725]) coat.box(0xf6c969, 0, y, 0.249, 0.081, 0.053, 0.023);
    coat.roll(0x153957, 0, 0.865, 0.239, 0.013, 0.013, 0.198, 0, 0, 0.36);
    coat.box(0xffde62, 0.045, 0.783, 0.265, 0.038, 0.086, 0.024);
  }
  coat.finish();
  const head = group(root, 0, 1.257, 0);
  const face = sculpt(head, mat);
  face.oval(skin, 0, 0.025, 0.012, 0.287, 0.282, 0.275);
  face.oval(hair, 0, 0.104, -0.052, 0.315, 0.306, 0.286);
  for (const s of [-1, 1]) {
    face.oval(skin, s * 0.277, 0.009, 0.036, 0.052, 0.073, 0.041);
    face.oval(0x422634, s * 0.107, 0.028, 0.266, 0.028, 0.052, 0.013);
    face.oval(white, s * 0.107 - 0.005, 0.048, 0.279, 0.009, 0.012, 0.005);
    face.oval(hair, s * 0.111, 0.118, 0.254, 0.052, 0.011, 0.013, 0, 0, -s * 0.11);
    face.oval(0xf48b72, s * 0.165, -0.04, 0.23, 0.047, 0.021, 0.019);
    face.oval(hair, s * 0.254, 0.151, 0.071, 0.046, 0.141, 0.132, 0, 0, s * 0.15);
    if (!style || style === 4) {
      face.oval(hair, s * 0.233, 0.243, -0.132, 0.139, 0.14, 0.135);
      face.loop(0xf13e20, s * 0.23, 0.221, -0.156, 0.131, 0.024, 1.14, 0, -s * 0.38);
      face.oval(gold, s * 0.305, 0.266, -0.222, 0.057, 0.055, 0.054);
      face.oval(0xfc3821, s * 0.245, 0.101, -0.262, 0.031, 0.165, 0.026, 0, 0, s * 0.21);
    }
  }
  for (let i = -2; i <= 2; i++)
    face.oval(
      hair,
      i * 0.089,
      0.228 - Math.abs(i) * 0.026,
      0.18 - 0.017 * i * i,
      0.082,
      0.092,
      0.083,
      0.1,
      0,
      i * 0.25 + 0.36
    );
  face.oval(0x9e4a33, 0, -0.087, 0.262, 0.039, 0.011, 0.008);
  if ([1, 2, 5].includes(style)) {
    face.roll(0xf2bb5e, 0, 0.28, 0, 0.211, 0.45, 0.074);
    face.roll(0xffd571, 0, 0.347, 0, 0.19, 0.293, 0.129);
    face.roll(shirt, 0, 0.321, 0, 0.283, 0.309, 0.052);
    face.loop(0xd08737, 0, 0.245, 0, 0.443, 0.016, Math.PI / 2);
  } else if (style === 3) {
    face.oval(0x01699a, 0, 0.218, 0, 0.32, 0.196, 0.325);
    for (const s of [-1, 1]) face.loop(white, s * 0.11, 0.033, 0.27, 0.09, 0.018);
    face.roll(gold, 0.24, 0.19, 0.16, 0.027, 0.027, 0.456, 0, 0, -0.16);
  }
  face.oval(skin, 0, -0.027, 0.28, 0.032, 0.029, 0.025);
  for (const s of [-1, 1]) {
    face.oval(0xffad90, s * 0.289, 0.014, 0.075, 0.025, 0.042, 0.014);
    for (let j = 0; j < 4; j++)
      face.oval(
        0xc67654,
        s * (0.134 + j * 0.012),
        -0.021 - 0.01 * (j % 2),
        0.252 - j * 0.009,
        0.004,
        0.004,
        0.003
      );
    for (let j = 0; j < 6; j++)
      face.oval(
        0x45303b,
        s * (0.071 + j * 0.03),
        0.227 - j * 0.011,
        0.205 - j * 0.008,
        0.008,
        0.074,
        0.013,
        0.18,
        0,
        s * 0.39
      );
  }
  face.finish();
  const arms = [],
    legs = [];
  for (const s of [-1, 1]) {
    const arm = group(root, s * 0.212, 0.905, 0),
      leg = group(root, s * 0.119, 0.465, 0);
    arms.push(arm);
    legs.push(leg);
    const sleeve = sculpt(arm, mat),
      shoe = sculpt(leg, mat);
    sleeve.oval(shirt, 0, -0.117, 0, 0.097, 0.165, 0.105);
    sleeve.roll(gold, 0, -0.23, 0, 0.086, 0.079, 0.042);
    sleeve.oval(skin, 0, -0.316, 0.008, 0.061, 0.128, 0.067);
    sleeve.oval(skin, 0, -0.399, 0.023, 0.072, 0.061, 0.066);
    for (let f = 0; f < 4; f++) {
      const x = s * (0.045 - 0.029 * f);
      sleeve.oval(skin, x, -0.441 + 0.006 * Math.abs(f - 1), 0.051, 0.018, 0.04, 0.038, -0.46);
    }
    sleeve.roll(style ? 0x25c6c9 : 0xffcf64, 0, -0.366, 0.02, 0.075, 0.075, 0.034);
    sleeve.oval(skin, -s * 0.061, -0.411, 0.079, 0.037, 0.05, 0.032);
    sleeve.finish();
    // A diner sits on the stool with knees bent under the table. Keep the
    // shoes down instead of rotating the whole leg as on a water slide.
    const knee = dining ? 0.274 : 0;
    shoe.roll(skin, 0, -0.214, knee, 0.082, 0.07, 0.316);
    if (dining) {
      shoe.oval(skin, 0, -0.07, knee, 0.083, 0.086, 0.092);
      shoe.roll(shorts, 0, -0.027, 0.12, 0.113, 0.102, 0.282, -1.36);
    } else shoe.roll(shorts, 0, -0.09, 0, 0.118, 0.105, 0.214);
    shoe.oval(white, 0, -0.389, knee + 0.043, 0.101, 0.078, 0.144);
    shoe.oval(0x214054, 0, -0.433, knee + 0.047, 0.105, 0.034, 0.153);
    shoe.oval(shirt, 0, -0.365, knee + 0.093, 0.103, 0.04, 0.049);
    shoe.finish();
  }
  const shade = mesh(body, new T.PlaneGeometry(1.08, 0.84).rotateX(-Math.PI / 2), art.shadow, 0, 0.034, 0);
  // Only stationary objects belong to the cached directional shadow map.
  body.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  shade.receiveShadow = false;
  function pose(time, stride = 0, mode = '', gesture = 0) {
    const wave = Math.sin(time * 2.5);
    root.position.y = Math.abs(Math.sin(time * 9)) * 0.063 * stride + 0.009 * wave;
    root.rotation.y = wave * 0.049 + Math.sin(time * 9) * stride * 0.11;
    root.rotation.x = mode === 'jet' ? 0.28 : 0;
    head.rotation.set(wave * 0.032, Math.sin(time * 1.5) * 0.1, 0);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        swing = s * Math.sin(time * 9) * stride;
      arms[i].rotation.set(swing * 0.58, 0.01, s * (0.21 + 0.055 * wave));
      legs[i].rotation.set(-swing * 0.75, 0, s * 0.04);
      if (mode === 'wave' && i) arms[i].rotation.z = 2.48 + 0.28 * Math.sin(time * 6);
      if (mode === 'sit' || mode === 'jet') {
        legs[i].rotation.x = -1.41;
        arms[i].rotation.x = mode === 'jet' ? -1.38 : -0.61;
      }
      if (dining) {
        arms[i].rotation.set(-1.17 - 0.14 * gesture + 0.035 * wave, -s * (0.06 + gesture * 0.16), s * 0.04);
        head.rotation.x = 0.056 + (gesture ? 0.12 * Math.sin(time * 5) : wave * 0.025);
      }
      if (mode === 'brace') {
        arms[i].rotation.set(-1.52 + s * 0.16 - 0.39 * gesture, 0, -s * (0.86 + 0.23 * gesture));
        legs[i].rotation.set(-0.18 * gesture, 0, s * 0.012);
      }
      if (mode === 'balance') {
        arms[i].rotation.z = s * (1.23 + gesture * 0.23 * s);
        legs[i].rotation.z = s * 0.33;
      }
    }
  }
  return { body, root, head, pose, shade };
}

// View from an occupied lounger. This body lives on the chair rather than
// following the camera, so the feet stay in place when the player looks around.
export function reclinedLegs(parent) {
  const body = group(parent);
  body.name = 'lounger-legs';
  const cloth = 0x253b55,
    skin = 0xe9a773,
    white = 0xfff2d3;
  const mat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 16 });
  const legs = sculpt(body, mat);
  const feet = [];
  for (const s of [-1, 1]) {
    const x = 0.13 * s;
    legs.oval(cloth, x, 0.561, -0.137, 0.121, 0.134, 0.398, -0.05);
    legs.roll(skin, x, 0.572, 0.377, 0.103, 0.067, 0.48, -Math.PI / 2 - 0.084);
    legs.oval(skin, x, 0.596, 0.181, 0.105, 0.105, 0.15, -0.07);
    legs.roll(cloth, x, 0.577, 0.085, 0.12, 0.121, 0.143, Math.PI / 2);
    legs.roll(0xf2b84d, x, 0.58, 0.152, 0.12, 0.121, 0.016, Math.PI / 2);
    const foot = group(body, x, 0.556, 0.602);
    const shoe = sculpt(foot, mat);
    shoe.oval(white, 0, 0.074, 0.035, 0.105, 0.164, 0.088);
    shoe.oval(0x122c41, 0, 0.075, 0.101, 0.106, 0.171, 0.034);
    shoe.oval(0xe04d27, 0, 0.086, -0.015, 0.106, 0.056, 0.049);
    shoe.oval(0xffc85f, 0, 0.134, -0.023, 0.1, 0.01, 0.028);
    shoe.oval(white, 0, 0.181, 0.009, 0.082, 0.066, 0.064);
    shoe.finish().castShadow = false;
    foot.rotation.z = -s * 0.114;
    feet.push(foot);
  }
  legs.finish().castShadow = false;
  body.visible = false;
  return {
    place(seat) {
      body.visible = !!seat;
      if (!seat) return;
      body.position.set(seat.x, seat.y, seat.z);
      body.scale.setScalar(seat.size);
      body.rotation.y = Math.atan2(seat.dx, seat.dz);
    },
    relax(t) {
      feet.forEach((foot, i) => (foot.rotation.x = 0.215 + 0.043 * Math.sin(t * 1.92 + i * 2.1)));
    },
  };
}

export function hosts(art) {
  const actors = [];
  for (const [i, p] of STOPS.entries()) {
    if (REGIONS[p.region].scene !== art.scene) continue;
    const offset = { pier: 0.43, drop: -1.24, race: 1.19, supper: -0.43 };
    const angle = p.yaw + (offset[p.id] ?? (i % 2 ? 0.82 : -0.82));
    const x = p.id === 'supper' ? 5.87 : p.x + Math.sin(angle) * 1.63,
      z = p.id === 'supper' ? -16.98 : p.z - Math.cos(angle) * 1.63;
    const style = { pier: 1, reef: 3, cooler: 4, paper: 4, rock: 2 }[p.id] || (i % 5) + 1;
    const actor = traveler(art.root, art, style);
    actor.body.position.set(x, art.height(x, z), z);
    actor.body.scale.setScalar(style === 4 ? 0.96 : 1.06);
    actor.body.rotation.y = -angle;
    actors.push({ actor, x, z, i, angle, id: p.id });
    art.block(x, z, 0.36, 0.36);
  }
  return (time, focus, activity) => {
    for (const { actor, x, z, i, angle, id: pId } of actors) {
      const dist = Math.hypot(focus.x - x, focus.z - z);
      actor.body.visible = activity !== pId && dist < (art.low ? 17 : 25);
      if (!actor.body.visible) continue;
      actor.body.rotation.y = dist < 4.8 ? Math.atan2(focus.x - x, focus.z - z) : -angle;
      actor.pose(time + i, 0, dist < 5 && (time + i) % 6 < 2 ? 'wave' : '');
    }
  };
}
