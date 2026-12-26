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
  sign(x1 < -15 ? '蜈支洲岛' : '海棠湾', entry - 0.278, 5.12, z, 2.52, 0.74, -Math.PI / 2);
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
      // Reserve fruit, stacked clay bowls and capped coconut-milk crocks
      // on the rear shelf. Leave room in front for the playable counter.
      const at = X(-0.94);
      shade(at, y + 1.177, az, 0.341);
      if (i === 1 || i === 4) {
        for (let k = 0; k < (i === 1 ? 4 : 3); k++) {
          instance('pole', 0xffefd4, at, y + 1.222 + k * 0.053, az, 0.212, 0.071, 0.212);
          instance('ring', 0x0c7576, at, y + 1.257 + k * 0.053, az, 0.202, 0.207, 0.055, 0, Math.PI / 2);
        }
      } else if (i === 2 || i === 3) {
        const glaze = i === 2 ? 0x2b8580 : 0xc85732;
        instance('pole', glaze, at, y + 1.36, az, 0.187, 0.326, 0.187);
        instance('pole', 0xffe8b6, at, y + 1.42, az, 0.192, 0.071, 0.192);
        ball(0x985628, at, y + 1.534, az, 0.193, 0.049, 0.193);
        ball(gold, at, y + 1.591, az, 0.047, 0.052, 0.047);
      } else {
        instance('pole', 0xa06232, at, y + 1.239, az, 0.315, 0.103, 0.315);
        for (let k = 0; k < 4; k++)
          instance(
            'ring',
            k % 2 ? 0xe4ab55 : 0xeec481,
            at,
            y + 1.219 + 0.028 * k,
            az,
            0.304,
            0.304,
            0.117,
            0,
            Math.PI / 2
          );
        for (let j = 0; j < 10; j++) {
          const a = j * 2.41;
          const r = j < 7 ? 0.201 : 0.08;
          const fx = at + r * Math.cos(a),
            fy = y + 1.333 + (j < 7 ? 0 : 0.138),
            fz = az + r * Math.sin(a);
          ball(i ? 0xff9824 : 0xb4c643, fx, fy, fz, 0.093, 0.1, 0.093);
          ball(0x35823e, fx + 0.025, fy + 0.097, fz, 0.061, 0.013, 0.029, a, 0.13);
        }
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

  // In chair space +X is the foot of the lounger. Use shore normals rounded
  // to the four axes so both the timber and its solid footprint turn together.
  const theta =
    art.scene === 'cape'
      ? -Math.PI / 2
      : art.scene === 'park'
        ? Math.PI / 2
        : x < 0
          ? 0
          : z < 0
            ? Math.PI / 2
            : Math.PI;
  const dx = Math.round(Math.cos(theta)),
    dz = -Math.round(Math.sin(theta));
  for (const s of [-1, 1]) {
    const cx = x - dz * s * 1.09 * size,
      cz = z + dx * s * 1.09 * size;
    const base = art.height(cx, cz);
    const plank = (color, u, h, w, b, d, tilt = 0) => {
      art.box(
        color,
        cx + dx * u * size,
        base + h * size,
        cz + dz * u * size,
        w * size,
        b * size,
        d * size,
        theta,
        0,
        tilt
      );
    };
    const fabric = red ? 0xdc5434 : 0x148997;
    plank(0xac693d, 0, 0.32, 2, 0.105, 0.76);
    plank(fabric, 0.22, 0.411, 1.55, 0.087, 0.694);
    for (let j = 0; j < 5; j++) plank(0xfbeacb, 0.69 + j * 0.061, 0.457, 0.022, 0.009, 0.685);
    plank(0xd49951, -0.786, 0.676, 0.91, 0.113, 0.76, -0.91);
    plank(fabric, -0.716, 0.731, 0.91, 0.072, 0.681, -0.91);
    plank(0xffedce, -0.847, 0.997, 0.226, 0.095, 0.588, -0.91);
    for (const k of [-1, 1]) plank(0x955836, k * 0.67, 0.15, 0.095, 0.33, 0.61);
    art.block(cx, cz, (dx ? 2.08 : 0.76) * size, (dx ? 0.76 : 2.08) * size);
    art.seats.push({ x: cx, y: base, z: cz, dx, dz, size });
  }
}
