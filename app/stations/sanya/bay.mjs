import * as T from 'three';
import { mainland, islandEdge, TAU, random, lerp, smooth, dockAt } from './atlas.mjs';
import { pier, kiosk, railing, umbrella } from './village.mjs';
import { mesh, group } from './props.mjs';

export function hills(art, seed = 77) {
  // Three receding ridges, with the coast fading away to open water in
  // the south-east. They use a single draw call even on the reduced mesh.
  const vertices = [],
    colors = [],
    indices = [];
  const n = art.low ? 165 : 285;
  for (let layer = 0; layer < 3; layer++) {
    const hue = new T.Color([0x235e56, 0x347474, 0x5a8793][layer]);
    const rng = random(seed + layer);
    const phase = rng() * TAU;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = lerp(1.59 - layer * 0.06, 5.92, t);
      const radial = 97 + layer * 29 + 7 * Math.sin(a * 6 + phase);
      const open = smooth(0, 0.075, t) * (1 - smooth(0.89, 1, t));
      const scale =
        0.74 +
        0.23 * Math.sin(a * 4.13 + phase) +
        0.13 * Math.sin(a * 11.04) +
        0.073 * Math.sin(a * 19.06 + phase) +
        rng() * 0.036;
      const h = (11 + 9 * layer) * scale * open - 0.51;
      for (let j = 0; j < 4; j++) {
        const radius = radial + [0, 7, 16, 26][j] + rng() * 3.21;
        const y = j === 0 ? -2 : h * ([0, 0.24, 0.66, 1][j] + 0.06 * rng());
        const index = vertices.length / 3;
        vertices.push(Math.sin(a) * radius, y, Math.cos(a) * radius);
        hue
          .clone()
          .multiplyScalar(0.65 + 0.12 * j + rng() * 0.2)
          .toArray(colors, 3 * index);
        if (i > 0 && j > 0) indices.push(index - 5, index - 4, index, index - 5, index, index - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const range = mesh(
    art.root,
    geo,
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true, flatShading: true })
  );
  range.castShadow = range.receiveShadow = false;
  return range;
}

function cove(art) {
  const { plant, beam, box, sign, block, garland, lantern, ball, height, instance } = art;
  const rng = random(12345);
  pier(art, -203, -182, 0, 4.9);
  kiosk(art, -209.1, -10, '椰奶清补凉');
  kiosk(art, -210.25, 11, '海风邮局', 'post');
  for (const s of [-1, 1]) {
    const z = s * 3.65;
    plant('CoconutPalm', -199.8, z, 1.16, -s * 0.83);
    plant('CoconutPalm', -203.8, 4.47 * s, 0.89, -s * 0.38);
    plant('BeachHibiscus', -199.6, z, 0.99);
    plant('BeachHibiscus', -199.1, z + s * 1.17, 1.16);
    beam(0x79412a, [-198, 0.61, z], [-198, 6.1, z], 0.091);
    const end = -198.3;
    for (let i = 0; i < 4; i++) {
      const x = end - i * 0.51;
      box(0xaf6e42, x, 1.24, z, 0.45, 0.74, 0.56);
      for (let j = 0; j < 3; j++) {
        ball(
          j === 0 ? 0xa9ac31 : 0xbcc454,
          x - 0.15 + j * 0.122,
          1.61 + rng() * 0.1,
          z + rng() * 0.18,
          0.134,
          0.182,
          0.163
        );
      }
    }
    block(-199, z, 2.08, 0.76);
    for (let j = 0; j < 5; j++) {
      const x = -214 + j * 1.61;
      plant('BeachHibiscus', x, z * 1.42, 0.79);
    }
  }
  garland([-198, 6, -3.65], [-198, 6, 3.65], 4, 1);
  for (let z = -42; z < 43; z += 3.8) {
    const x = mainland(z);
    if (Math.abs(z) > 6 && Math.abs(z - 21) > 5 && Math.abs(z + 14) > 2) {
      plant('CoconutPalm', x - 2.36, z, 0.82 + rng() * 0.43, rng() - 0.5);
      if (Math.abs(z + 25) > 3) plant('BeachHibiscus', x - 2.78, z + 0.5, 0.84);
    }
    for (let i = 0; i < 3; i++) {
      const back = -215 - i * 3.2 + rng() * 1.5;
      plant(
        i === 1 ? 'FarPalm' : 'SeaAlmond',
        back,
        z + rng() * 1.41,
        0.83 + rng() * 0.93,
        rng() * TAU,
        i < 2
      );
    }
    if (Math.abs(z) > 17) plant('FarPalm', -211.96, z, 1.37, rng() * TAU);
  }
  for (const z of [-25, 28]) {
    const x = z < 0 ? -206 : -208;
    sign(z < 0 ? '水世界' : '天涯海角', x, 3.33, z + Math.sign(z) * 2.78, 3, 0.78, z < 0 ? 0 : Math.PI);
    for (const s of [-1, 1]) {
      beam(
        0x7b4a24,
        [x + s * 1.26, 0.8, z + Math.sign(z) * 2.78],
        [x + s * 1.26, 3.64, z + Math.sign(z) * 2.78],
        0.09
      );
      block(x + s * 1.26, z + Math.sign(z) * 2.78, 0.21, 0.21);
    }
    // An open electric shuttle, parked just behind the stop.
    const q = x - 3.53;
    box(0x0b8988, q, 1.4, z, 1.96, 0.41, 4.73);
    box(0xffefc8, q, 3.12, z, 2.1, 0.22, 5.16);
    block(q, z, 2.1, 5.13, 2.5);
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        instance('pole', 0x15283b, q + s * 0.95, 1.23, z + k * 1.6, 0.401, 0.238, 0.401, 0, 0, Math.PI / 2);
        instance('pole', 0xffdfb5, q + s * 1.06, 1.23, z + k * 1.6, 0.19, 0.052, 0.19, 0, 0, Math.PI / 2);
        beam(0x185c5b, [q + s * 0.93, 1.54, z + k * 2.24], [q + s * 0.93, 3.12, z + k * 2.24], 0.05);
      }
    for (let i = -1; i < 2; i++) {
      box(0xf8b151, q, 1.79, z + i * 1.44, 1.8, 0.22, 0.54);
      box(0xfde5ad, q, 2.11, z + i * 1.44 + 0.32, 1.79, 0.78, 0.136);
    }
  }
  for (const [x, z, bright] of [
    [-199.85, 16.7, true],
    [-200, -13.15, false],
    [-200, 25, false],
  ])
    umbrella(art, x, z, bright);
  for (let i = 0; i < 6; i++) {
    const z = -21 + i * 8;
    const y = height(-203, z);
    beam(0x7b4932, [-203, y, z], [-203, y + 3.4, z], 0.059);
    block(-203, z, 0.14, 0.14);
    lantern(-203, y + 3.4, z, 0.263);
    if (i % 2) sign(i === 1 ? '清补凉' : i === 3 ? '邮局' : '椰影海岸', -203, 2.67, z, 0.91, 0.39, 1.44);
  }
}

function trail(art, points, width) {
  const rng = random(219);
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [c, d] = points[i];
    const angle = Math.atan2(d - b, c - a);
    const length = Math.hypot(c - a, d - b);
    const n = Math.ceil(length / 0.51);
    for (let j = 0; j < n; j++) {
      const x = lerp(a, c, j / n),
        z = lerp(b, d, j / n),
        y = art.height(x, z);
      const dx = art.height(x + 0.35, z) - art.height(x - 0.35, z);
      const dz = art.height(x, z + 0.35) - art.height(x, z - 0.35);
      const tilt = Math.atan2(dx * Math.cos(angle) + dz * Math.sin(angle), 0.7);
      const slope = Math.atan2(dx * Math.sin(angle) - dz * Math.cos(angle), 0.7);
      art.box(
        rng() < 0.4 ? 0xb68557 : 0xd6a572,
        x,
        y + 0.03,
        z,
        length / n + 0.016,
        0.107,
        width + rng() * 0.09,
        -angle,
        slope,
        tilt
      );
    }
  }
}

function island(art) {
  const { plant, sign, block, beam, lantern, instance, box, ball, height } = art;
  const rng = random(321);
  pier(art, -6, 16, -8, 4.6);
  pier(art, 1, 14, 4, 2.8, true);
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      beam(0xe5d8a6, [3 + s * 1.38, 1, 4 + k * 1.25], [3 + s * 1.38, 4.15, 4 + k * 1.25], 0.11);
      lantern(3 + s * 1.37, 3.67, 4 + k * 1.23, 0.19);
    }
  instance('cone', 0xb84428, 3, 4.9, 4, 2.97, 1.67, 2.97);
  ball(0xffcd52, 3, 5.79, 4, 0.145, 0.22, 0.145);
  sign('情人桥', 4.48, 4, 4, 1.54, 0.5, Math.PI / 2);
  trail(
    art,
    [
      [15, -8],
      [18, -5],
      [19, 1],
      [23, 8],
      [30, 10],
      [36, 11],
      [42, 12],
      [48, 11],
    ],
    1.55
  );
  trail(
    art,
    [
      [19, -6],
      [21, -12],
      [28, -15],
      [36, -15],
      [44, -14],
    ],
    1.31
  );
  trail(
    art,
    [
      [24, 8],
      [24, 14],
    ],
    1.31
  );
  const forkX = 17.7,
    forkZ = -6.45,
    forkY = height(forkX, forkZ);
  beam(0x77432b, [forkX, forkY, forkZ], [forkX, forkY + 3.1, forkZ], 0.083);
  block(forkX, forkZ, 0.16, 0.16);
  sign('← 白沙滩 · 玩海', forkX - 0.13, forkY + 2.67, forkZ, 2.66, 0.52, -1.57);
  sign('观日岩 · 潜水 →', forkX - 0.13, forkY + 2.04, forkZ, 2.66, 0.52, -1.57, '#954023');
  lantern(forkX, forkY + 3.17, forkZ, 0.206);
  for (let i = 0; i < 88; i++) {
    const x = 20 + rng() * 32,
      z = -12 + rng() * 19;
    if (x < 23 || islandEdge(x, z) < 6) continue;
    const tree = rng() > 0.33;
    const size = 0.75 + rng() * 1.34,
      facing = rng() * TAU;
    if (x < 39 || z < 3) plant(tree ? 'SeaAlmond' : 'FarPalm', x, z, size, facing);
    if (i % 3 === 0) plant('BeachHibiscus', x + 0.46, z, 1.11);
  }
  for (let a = 0; a < TAU; a += 0.182) {
    const x = 32 + 20 * Math.cos(a),
      z = -2 + 17 * Math.sin(a);
    if (islandEdge(x, z) < 3 || dockAt(x, z) || (z > 6 && x > 23 && x < 49)) continue;
    plant('CoconutPalm', x, z, 0.94 + rng() * 0.46, -a);
    if (rng() > 0.4) plant('BeachHibiscus', x + 0.84, z - 0.41, 0.75);
  }
  for (const [x, z] of [
    [15, -12],
    [12, -3],
    [15, 1.6],
    [18, 8.1],
    [21, 12],
    [31, 13],
    [42, 9],
    [47, 7],
    [35, -17],
  ]) {
    plant('CoconutPalm', x, z, 1.08 + rng() * 0.54, rng() * TAU);
    plant('BeachHibiscus', x - 0.26, z, 0.96);
  }
  for (let i = 0; i < 44; i++) {
    const a = -0.28 + i * 0.037;
    const x = 32 + 27 * Math.cos(a),
      z = -2 + 23.7 * Math.sin(a);
    if (islandEdge(x, z) > 2.2) continue;
    const scale = 0.88 + rng() * 1.78;
    instance(
      'pebble',
      i % 3 ? 0x8a7563 : 0xb49072,
      x,
      height(x, z) - 0.7,
      z,
      scale,
      scale * 1.4,
      scale * 0.8,
      a,
      0.83 * rng(),
      rng() * 0.8
    );
  }
  // Turtle-shaped granite outcrop below the south-east viewpoint.
  const rock = 0x866653;
  for (const [x, y, z, w, h, d] of [
    [59, 0.22, 16, 4.2, 2.6, 3.16],
    [62.7, 0.79, 16, 1.92, 0.89, 0.94],
    [64, 1.27, 15.95, 1.21, 0.91, 0.98],
    [59.8, 0.32, 12.94, 1.15, 0.83, 2.02],
    [59, 0.36, 19.14, 1.18, 0.77, 2.09],
    [54.6, 0.47, 16, 1.14, 0.87, 0.71],
  ]) {
    const east = 70.7 + 0.8525 * (x - 59) + 0.5227 * (z - 16);
    const south = 19.05 - 0.5227 * (x - 59) + 0.8525 * (z - 16);
    instance('pebble', rock, east, y, south, w, h, d, 0.61, 0.08, 0.13);
    instance(
      'pebble',
      0xab8d73,
      east - 0.11,
      y + h * 0.4,
      south,
      w * 0.78,
      h * 0.68,
      d * 0.76,
      0.78,
      0.27,
      -0.14
    );
  }
  const ridge = [
    [46, 14.2],
    [48.3, 13.6],
    [50.3, 12.25],
    [51.6, 10.3],
    [52.9, 8.3],
  ];
  for (let i = 1; i < ridge.length; i++) {
    const p = ridge[i - 1],
      q = ridge[i];
    railing(art, [p[0], height(...p), p[1]], [q[0], height(...q), q[1]], 1, 0.89, 0x7e5544);
  }
  const marker = height(45.6, 13.3);
  sign('观日岩', 45.48, marker + 1.4, 13.23, 1.52, 0.51, -2.1);
  beam(0x814d33, [45.6, marker, 13.3], [45.6, marker + 1.54, 13.3], 0.074);
  block(45.6, 13.3, 0.19, 0.19);
  for (const [x, z, title] of [
    [20, -18, '摩托艇'],
    [33, -22, '海天飞舞'],
    [47, -18, '动力冲浪'],
    [24, 14, '珊瑚潜水'],
  ]) {
    const s = z < 0 ? 1 : -1;
    const xx = x + (x === 24 ? 3.06 : 2.85 * s),
      zz = z + (x === 24 ? -0.58 : 0.52 * s),
      y = height(xx, zz);
    for (const k of [-1, 1]) {
      beam(0x8b4a26, [xx + k * 0.83, y, zz], [xx + k * 0.83, y + 2.28, zz], 0.05);
      block(xx + k * 0.83, zz, 0.1, 0.1);
      lantern(xx + 0.81 * k, y + 1.29, zz, 0.163);
    }
    sign(title, xx, y + 2.09, zz, 2.12, 0.59, z < 0 ? 0 : Math.PI);
    box(0xb16c38, xx, y + 0.29, zz, 0.81, 0.61, 0.86);
    if (x === 33 || x === 47)
      art.instance('Board', 0xffffff, xx, y + 1.25, zz + 0.42, 1, 1, 1, 0, -1.51, 0.3);
    if (x === 24)
      for (const k of [-1, 1]) {
        instance('pole', 0x146e7b, x - 2 + k * 0.24, y + 0.65, z, 0.213, 1.33, 0.213);
        ball(0xd7f0ec, x - 2 + k * 0.24, y + 1.33, z, 0.214, 0.19, 0.214);
      }
  }
  umbrella(art, 26, -19, true, 0.81);
  umbrella(art, 39, -18, false, 0.84);
  umbrella(art, 16, 6.68, false, 0.84);
}

export function flock(root) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        -0.9, 0.27, -0.05, -0.42, 0.11, 0.15, -0.43, 0.07, -0.13, -0.43, 0.07, -0.13, -0.42, 0.11, 0.15, 0,
        -0.036, 0.09, 0, -0.036, 0.09, 0, -0.018, -0.23, -0.43, 0.07, -0.13,
      ],
      3
    )
  );
  const birds = [];
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0xfaf6df });
  for (let i = 0; i < 7; i++) {
    const body = group(root),
      left = mesh(body, geometry, mat),
      right = mesh(body, geometry, mat);
    right.scale.x = -1;
    left.castShadow = right.castShadow = false;
    birds.push({ body, left, right });
  }
  return (time) =>
    birds.forEach(({ body, left, right }, i) => {
      const p = time * 0.118 + i * 0.133;
      body.position.set(
        Math.cos(p) * 33,
        11 + Math.sin(0.53 * time + i) * 1.4 + i * 0.37,
        Math.sin(p) * 21 - i * 1.61
      );
      body.rotation.y = Math.PI - p;
      left.rotation.z = Math.sin(time * 4.75 + i) * 0.32 - 0.14;
      right.rotation.z = -left.rotation.z;
    });
}

export function buildBay(art) {
  const ridge = hills(art);
  ridge.scale.x = 2.1;
  ridge.position.x = -80;
  waterfront(art);
  cove(art);
  island(art);
  const birds = flock(art.root);
  const boat = art.moving('Ferry'),
    waterbike = art.moving('Waterbike', 20, 0.05, -27);
  waterbike.rotation.y = 1.26;
  const board = art.moving('Board', 46, 0.13, -26.5);
  for (let i = 0; i < 18; i++) {
    const a = (TAU * i) / 18;
    const x = 28 + 45 * Math.cos(a),
      z = 36 * Math.sin(a);
    if ((z > -21 && x > 38) || (x < 10 && z > -11)) continue;
    art.instance('pole', 0xff7041, x, 0.08, z, 0.23, 0.56, 0.23);
    art.instance('pole', 0xfff4d3, x, 0.24, z, 0.232, 0.12, 0.232);
  }
  return {
    boat,
    update(t, focus, mode) {
      birds(t);
      if (mode !== 'ferry') {
        const islandSide = focus.x > -11;
        boat.position.set(
          islandSide ? -3.3 : -187,
          0.08 + 0.061 * Math.sin(t * 1.42),
          islandSide ? -2.88 : 5.3
        );
        boat.rotation.set(0.014 * Math.cos(0.75 * t), islandSide ? -1.57 : 1.57, 0.017 * Math.sin(t));
      }
      waterbike.position.y = 0.04 + 0.08 * Math.sin(t * 1.72);
      waterbike.rotation.z = 0.06 * Math.cos(1.4 * t);
      board.position.y = 0.071 + 0.081 * Math.cos(t * 1.62);
    },
  };
}

// Arc-length sampling gives the longer trip a full loop off the south beach.
// Straight approach sections keep the entire hull clear of all three piers.
const southernLoop = new T.CatmullRomCurve3(
  [
    [-187, 5.3],
    [-175, 5.3],
    [-150, 14],
    [-122, 43],
    [-88, 51],
    [-48, 38],
    [-28, 11],
    [-16, -1],
    [-9, -2.88],
    [-3.3, -2.88],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
  false,
  'centripetal'
);

export function sailing(t, reverse, long) {
  const p = reverse ? 1 - t : t;
  if (long) {
    const { x, z } = southernLoop.getPointAt(p);
    const dir = southernLoop.getTangentAt(p);
    return { x, z, facing: Math.atan2(dir.x, dir.z) + (reverse ? Math.PI : 0) };
  }
  const route = (q) => lerp(5.3, -2.88, smooth(0.27, 0.69, q));
  return {
    x: lerp(-187, -3.3, p),
    z: route(p),
    facing: Math.atan2(0.3674, route(p + 0.001) - route(p - 0.001)) + (reverse ? Math.PI : 0),
  };
}

// Two curving spits beyond the public beach frame the open shipping lane.
function waterfront({ box, beam, instance, prop, lantern, low }) {
  const rng = random(75);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const x = -208 + i * 7;
      const z = side * ((side === 1 ? 78 : 54) + Math.sin(i * 0.25) * 6 + 0.84 * i);
      instance('egg', 0xe1bd80, x, -2.3, z, 14, 3.43, 13);
      instance('egg', 0x326e41, x, -2, z, 12, 3.54, 10);
      for (let j = 0; j < 4; j++)
        prop('FarPalm', x + rng() * 6, 0.54, z - side * (6 + rng() * 4), 0.7 + rng() * 0.7, rng() * TAU);
      if (i % 2 || i > 17 || (side > 0 && i > 6)) continue;
      const levels = i === 14 ? 24 : 5 + Math.floor(rng() * 11);
      for (let k = 0; k < levels; k++) {
        const y = 1.35 + k * 1.29,
          cx = x + 2 * Math.sin(k * 0.16),
          w = 9.7 - 2 * (k / levels) ** 2;
        box(0x245470, cx, y, z, w, 1.3, 5.7);
        box(0xffecc9, cx, y + 0.61, z, w + 1, 0.14, 6.4);
        for (let j = -3; j <= 3; j++) {
          if (rng() < 0.48)
            instance('box', 0xffb354, cx + (j * w) / 8, y, z - side * 2.86, 0.73, 0.71, 0.08, 0, 0, 0, true);
          if (!low) box(0xccac8a, cx + ((j + 0.45) * w) / 8, y, z - side * 2.94, 0.073, 1.21, 0.31);
        }
      }
    }
    for (let j = 0; j < 4; j++) {
      const x = -180 + j * 39 + rng() * 9,
        z = side * (18 + rng() * 16) + (side === 1 && j >= 1 ? 60 : 0);
      prop('Regatta', x, 0, z, 0.65 + rng() * 0.91, rng() * 2.2);
    }
    for (let j = 0; j < 6; j++) {
      const x = -160 + j * 25,
        z = side * (13 + Math.sin(j) * 2);
      instance('pole', 0x1e5354, x, 0.25, z, 0.33, 1.02, 0.33);
      beam(0xf5c367, [x, 0.5, z], [x, 1.7, z], 0.05);
      lantern(x, 1.76, z, 0.21);
    }
  }
}
