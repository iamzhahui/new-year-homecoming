import * as T from 'three';
import { TAU, random } from './atlas.mjs';
import { mesh } from './props.mjs';

export function railing(art, a, b, count, h = 0.95, color = 0x774532, rope = false) {
  const { beam, block, box } = art;
  let last;
  for (let i = 0; i <= count; i++) {
    const [x, y, z] = a.map((v, j) => v + ((b[j] - v) * i) / count);
    beam(color, [x, y - 0.18, z], [x, y + h, z], 0.083);
    box(0xf3c473, x, y + h, z, 0.185, 0.067, 0.185);
    if (last) {
      const [l, m, n] = last;
      for (const dy of [0.44, 0.89]) {
        const from = [l, m + h * dy, n],
          to = [x, y + h * dy, z];
        if (rope) {
          const mid = [(x + l) * 0.5, (m + y) * 0.5 + h * dy - 0.129, (z + n) * 0.5];
          beam(0xffd996, from, mid, 0.029);
          beam(0xffd996, mid, to, 0.029);
        } else beam(color, from, to, 0.045);
      }
      block((x + l) / 2, (z + n) / 2, Math.abs(l - x) + 0.08, Math.abs(z - n) + 0.08);
    }
    last = [x, y, z];
  }
}

export function pier(art, x1, x2, z, width, isBridge = false) {
  const { box, beam, lantern, garland, sign } = art;
  const rng = random(Math.abs(x1) + width * 5);
  const n = Math.round((x2 - x1) / 0.34),
    w = (x2 - x1) / n;
  const colors = isBridge
    ? [0xdbb06e, 0xe0af71, 0xcf935a]
    : [0xd78b4e, 0xd49659, 0xd69b5e, 0xc68553, 0xcd8d54];
  for (let i = 0; i < n; i++) {
    const x = x1 + (i + 0.5) * w;
    box(colors[Math.floor(rng() * colors.length)], x, 0.988, z, w - 0.012, 0.142, width + 0.034 * rng());
    if (art.low && i % 2 === 0) continue;
    for (const s of [-1, 1]) {
      box(0x7e533a, x, 1.061, z + s * (width * 0.5 - 0.3), 0.034, 0.006, 0.034);
      box(
        0xb67747,
        x + 0.089,
        1.06,
        z + s * (width * 0.22 + rng() * 0.28),
        0.013,
        0.005,
        0.32 + rng() * 0.74
      );
    }
  }
  for (const s of [-1, 1]) {
    const edge = z + s * (width / 2 - 0.1);
    const paint = isBridge ? 0xfbf5dd : 0x955134;
    box(paint, (x1 + x2) * 0.5, 0.744, edge, x2 - x1, 0.39, 0.21);
    for (let x = x1; x <= x2; x += 1.82) beam(0x533932, [x, -1.1, edge], [x, 0.84, edge], 0.16);
    let start = x1,
      end = x2;
    if (!isBridge) {
      if (x1 < -15) {
        start = x1 + 5.6;
        if (s === 1) end -= 9;
      } else {
        end = 10;
        if (s === 1) start += 8;
      }
    }
    railing(
      art,
      [start, 1.04, edge],
      [end, 1.04, edge],
      Math.max(2, Math.round((end - start) / 2)),
      0.93,
      paint,
      !isBridge
    );
    if (isBridge) {
      for (let i = 0; i < 5; i++) {
        const x = x1 + 1.22 + 2.66 * i;
        beam(paint, [x, 1, edge], [x, 3.75, edge], 0.07);
        if (i < 4) garland([x, 3.73, edge], [x + 2.66, 3.73, edge], 1, 0.8);
      }
    }
  }
  if (isBridge) {
    railing(art, [x1, 1, z - width / 2], [x1, 1, z + width / 2], 2, 0.93, 0xfff4d4);
    return;
  }
  const entry = x1 < -15 ? x1 + 11 : 7;
  for (const s of [-1, 1]) {
    const side = z + s * (width * 0.5 - 0.1);
    beam(0x703e2f, [entry, 0.9, side], [entry, 5.8, side], 0.144);
    for (let k = 0; k < 7; k++)
      beam(0xe8ba7b, [entry, 1.1 + k * 0.067, side], [entry, 1.145 + k * 0.067, side], 0.164);
    beam(0x964b2c, [entry, 3.8, side], [entry, 5.07, side - s * 1.23], 0.076);
    lantern(entry, 4.37, side - s * 0.43, 0.33);
  }
  box(0x86412d, entry, 5.13, z, 0.31, 0.27, width + 1.31);
  box(0xb24c26, entry, 5.46, z, 0.52, 0.18, width + 0.8);
  for (const s of [-1, 1])
    sign(x1 < -15 ? '蜈支洲岛' : '海棠湾', entry + s * 0.278, 5.12, z, 2.52, 0.74, (s * Math.PI) / 2);
}

export function kiosk(art, x, z, title, kind = 'fruit', facing = 1) {
  const { box, beam, ball, sign, lantern, block, instance, shade } = art;
  const rng = random(222);
  const y = art.height(x, z),
    wall = kind === 'post' ? 0x3d9b90 : kind === 'paper' ? 0xac4332 : 0xffcf7a;
  const gold = 0xffcd63,
    frame = 0x7a412d;
  const X = (dx) => x + dx * facing,
    Z = (dz) => z + dz * facing;
  box(0x744830, x, y - 0.11, z, 5.8, 0.31, 7.18);
  for (let j = 0; j < 24; j++)
    box(j % 3 === 0 ? 0xc28249 : 0xd0965e, x, y + 0.064, z + (j - 11.5) * 0.29, 5.8, 0.1, 0.284);
  box(wall, X(-2.72), y + 1.8, z, 0.16, 3.55, 6.97);
  block(X(-2.72), z, 0.2, 7, 3.58);
  for (const s of [-1, 1]) {
    box(wall, x, y + 0.59, Z(s * 3.4), 5.6, 1.25, 0.144);
    block(x, Z(s * 3.4), 5.65, 0.17, 1.3);
    for (let i = 0; i < 14; i++) {
      box(frame, X(i * 0.39 - 2.55), y + 2.1, Z(s * 3.43), 0.042, 1.83, 0.074);
    }
    for (const h of [1.24, 2.9, 3.57]) box(frame, x, y + h, Z(s * 3.4), 5.7, 0.112, 0.19);
    for (const j of [-1, 1]) {
      box(frame, X(j * 2.69), y + 1.86, Z(s * 3.37), 0.19, 3.8, 0.19);
      block(X(j * 2.69), Z(s * 3.37), 0.21, 0.21);
      box(gold, X(j * 2.69), y + 0.47, Z(s * 3.37), 0.216, 0.086, 0.216);
    }
    lantern(X(3.15), y + 2.97, Z(s * 2.56), 0.347);
    const angle = s * 0.43;
    box(0x974927, x, y + 4.28, z + s * 2.14, 7.38, 0.29, 4.86, 0, angle);
    for (let i = 0; i < 6; i++) {
      const off = 0.43 + i * 0.74;
      box(i % 2 ? 0xd39242 : 0xe7b454, x, y + 5.34 - off * 0.46, z + s * off, 7.62, 0.15, 0.94, 0, angle);
      for (let k = 0; k < 25; k++) {
        const edge = off + 0.31;
        box(
          0xb57b34,
          x - 3.61 + k * 0.302,
          y + 5.43 - edge * 0.46,
          z + s * edge,
          0.031,
          0.09,
          0.44 + rng() * 0.22,
          0,
          angle
        );
      }
    }
    for (let j = 0; j < 62; j++) {
      const len = 0.18 + rng() * 0.35;
      box(
        j % 2 === 0 ? 0xe2a456 : 0xc88339,
        x - 3.7 + j * 0.121,
        y + 3.29 - len * 0.5,
        z + s * 4.4,
        0.122,
        len,
        0.14,
        0,
        angle * 0.6
      );
    }
  }
  beam(frame, [x - 4, y + 5.43, z], [x + 4, y + 5.43, z], 0.144);
  sign(
    title,
    X(3.21),
    y + 3.68,
    z,
    3.17,
    0.79,
    facing * Math.PI * 0.5,
    kind === 'post' ? '#ad3132' : '#174e51'
  );
  sign('春', X(-2.6), y + 2.27, z, 1.2, 1.22, facing * Math.PI * 0.5, '#af2218');
  box(frame, X(-0.87), y + 0.59, z, 0.93, 0.99, 5);
  box(0xe6b46a, X(-0.87), y + 1.12, z, 1.18, 0.13, 5.24);
  block(X(-0.87), z, 1.17, 5.24, 1.2);
  for (let i = 0; i < 13; i++)
    box(i % 2 ? wall : frame, X(-0.39), y + 0.61, Z((i - 6) * 0.375), 0.03, 0.72, 0.3);
  for (let i = 0; i < 6; i++) {
    const az = Z(-2 + i * 0.8);
    if (kind === 'fruit') {
      instance('pole', 0xedefd0, X(-0.79), y + 1.25, az, 0.33, 0.14, 0.33);
      for (let j = 0; j < 13; j++) {
        const a = j * 2.4;
        ball(
          [0xa2362b, 0x83952d, 0xffdb79, 0xf0fff5, 0xd85f33, 0xfdf1d0][i],
          X(-0.79 + 0.203 * Math.cos(a)),
          y + 1.36 + rng() * 0.048,
          az + 0.21 * Math.sin(a),
          0.076,
          0.06,
          0.078
        );
      }
    } else {
      box(0xfeecb5, X(-0.79), y + 1.21, az, 0.59, 0.061, 0.33, 0, 0, rng() * 0.05);
      box(i % 2 ? 0xc21f28 : wall, X(-0.73), y + 1.257, az, 0.23, 0.031, 0.24);
    }
    if (i % 2 === 0) lantern(X(-1.94), y + 2.83, az, 0.19);
  }
  for (const s of [-1, 1]) {
    shade(X(3.28), y, Z(s * 3), 0.83);
    instance('pole', 0xc36a3e, X(3.28), y + 0.26, Z(s * 3), 0.42, 0.59, 0.42);
    art.prop('BeachHibiscus', X(3.28), y + 0.56, Z(s * 3), 0.69);
    block(X(3.28), Z(s * 3), 0.61, 0.6);
  }
}

export function umbrella(art, x, z, red = false, size = 1) {
  const y = art.height(x, z);
  art.shade(x, y, z, 1.92 * size);
  art.beam(0xb96c31, [x, y, z], [x, y + 2.7 * size, z], 0.048);
  art.block(x, z, 0.18, 0.18);
  const parts = [],
    colors = [],
    white = new T.Color(0xfff9da),
    stripe = new T.Color(red ? 0xef4224 : 0x00a7b0);
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16,
      b = (TAU * (i + 1)) / 16;
    const p = (t) => [x + 1.65 * size * Math.cos(t), y + 2.05 * size, z + 1.65 * size * Math.sin(t)];
    parts.push(x, y + 2.7 * size, z, ...p(b), ...p(a));
    parts.push(
      ...p(a),
      ...p(b),
      x + 1.67 * size * Math.cos((a + b) / 2),
      y + 1.87 * size,
      z + 1.67 * size * Math.sin((a + b) / 2)
    );
    for (let j = 0; j < 6; j++) colors.push(...(i % 2 ? white : stripe).toArray());
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(parts, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  mesh(art.root, g, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }));
  for (const s of [-1, 1]) {
    art.box(0xf7cc7d, x, y + 0.32, z + s * 1.12, 2, 0.135, 0.75);
    art.box(red ? 0xe35532 : 0x28afb7, x + 0.25, y + 0.408, z + s * 1.12, 1.5, 0.052, 0.65);
    art.box(0xfcde9b, x - 0.83, y + 0.67, z + s * 1.12, 0.88, 0.14, 0.75, 0, 0, -0.91);
    for (const k of [-1, 1]) art.box(0xaa764c, x + k * 0.64, y + 0.163, z + s * 1.12, 0.08, 0.336, 0.58);
    art.block(x, z + s * 1.12, 2, 0.72);
  }
}
