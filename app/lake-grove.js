import * as T from "three";

function leafTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  let seed = 1324;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Draw in foliage colours down to the very edge of the mask. No white matte
  // is introduced when WebGL filters the edge across several mip levels.
  function blade(x, y, theta, len, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(theta);
    ctx.scale(len, 0.32 * len);
    ctx.fillStyle = lit ? "#f2efcf" : "#9fae98";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(0.25, -0.82, 0.6, -0.75, 1, -0.21);
    ctx.quadraticCurveTo(0.41, 0.77, 0, 0);
    ctx.fill();
    ctx.fillStyle = lit ? "#c7d0b5" : "#798e82";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0.41, 0.77, 1, -0.21);
    ctx.lineTo(0.6, 0);
    ctx.fill();
    ctx.restore();
  }
  function twig(x, y, angle, length, level) {
    const sway = (rnd() - 0.5) * 0.32;
    const samples = [];
    ctx.strokeStyle = level === 2 ? "#966d48" : "#a59c73";
    ctx.lineWidth = level * 1.35 + 0.75;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 1; i <= 8; i++) {
      angle += sway * 0.25 + 0.12 * (rnd() - 0.5);
      x += (Math.cos(angle) * length) / 8;
      y += (Math.sin(angle) * length) / 8;
      samples.push([x, y, angle]);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const [u, v, dir] = samples[i],
        side = i % 2 ? 1 : -1;
      if (level && i < 7) {
        twig(u, v, dir + side * (0.63 + rnd() * 0.47), length * (0.5 - 0.042 * i), level - 1);
      }
      if (!level || i >= 6) {
        blade(u, v, dir + side * (0.45 + rnd() * 0.9), 18 + rnd() * 23, rnd() > 0.51);
        if (i > 5) blade(u, v, dir + (rnd() - 0.5), 17 + rnd() * 21, true);
      }
    }
  }
  twig(256, 512, -1.54, 410, 2);
  twig(256, 512, -2, 346, 2);
  twig(256, 512, -1.08, 326, 2);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// A trunk, crooked boughs and overlapping sprays of foliage. Side light and
// parallax come from the volumes themselves, including in the lake reflection.
function crown(seed) {
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const xyz = [],
    colors = [],
    faces = [];
  const tips = [],
    uv = [],
    normals = [],
    light = [],
    triangles = [];
  // Curled, outward facing leaf sprays with a sunlit edge and a shaded
  // underside. Each twig grows out of the bough instead of facing the lens.
  function twig(cx, cy, cz, theta, rise, w, length, brightness) {
    const start = tips.length / 3;
    const s = Math.sin(theta),
      c = Math.cos(theta),
      slant = 0.32 * (random() - 0.5);
    for (let j = 0; j <= 2; j++) {
      const f = j * 0.5;
      const forward = f * length;
      for (let k = -1; k <= 1; k++) {
        const across = k * w;
        tips.push(
          cx + forward * s + c * across,
          cy + rise * f + (1 - f) * 0.11 * f + across * slant - 0.014 * k * k,
          cz + forward * c - s * across,
        );
        const n = new T.Vector3(
          0.55 * s + k * 0.42 * c,
          0.81 - 0.16 * f,
          0.55 * c - k * 0.42 * s,
        ).normalize();
        normals.push(n.x, n.y, n.z);
        uv.push((k + 1) / 2, f);
        const strength = (0.74 + f * 0.7) * brightness;
        light.push(strength * 1.03, strength, strength * 0.85);
        const a = start + j * 3 + k + 1;
        if (j && k > -1) triangles.push(a - 4, a - 1, a, a - 4, a, a - 3);
      }
    }
  }
  const tint = new T.Color();
  const add = (x, y, z, c) => {
    xyz.push(x, y, z);
    colors.push(c.r, c.g, c.b);
  };
  function bough(a, b, r, s) {
    const start = xyz.length / 3;
    for (const [p, radius] of [
      [a, r],
      [b, s],
    ]) {
      for (let i = 0; i < 5; i++) {
        const theta = (i * 2 * Math.PI) / 5;
        add(
          p[0] + radius * Math.cos(theta),
          p[1],
          p[2] + radius * Math.sin(theta),
          tint.set(0xc88c70),
        );
      }
    }
    for (let i = 0; i < 5; i++) {
      const u = start + i,
        v = start + ((i + 1) % 5);
      faces.push(u, u + 5, v, v, u + 5, v + 5);
    }
  }
  const sprays = 9,
    sides = 9;
  const lean = random() * 0.15 - 0.075;
  const fork = [lean, 0.36, 0];
  bough([0, -0.19, 0], fork, 0.02, 0.014);
  bough([0, -0.012, 0], [lean * 0.35, 0.078, 0], 0.036, 0.019);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.256;
    bough(
      [Math.cos(a) * 0.065, -0.008, Math.sin(a) * 0.065],
      [lean * 0.35, 0.061, 0],
      0.012,
      0.009,
    );
  }
  for (let i = 0; i < sprays; i++) {
    const a = 2.4 * i + random() * 0.6,
      t = i / (sprays - 1);
    const r = (0.16 + random() * 0.15) * Math.sqrt(1 - t);
    const cx = lean + Math.cos(a) * r,
      cz = Math.sin(a) * r;
    const cy = 0.45 + 0.45 * t + 0.09 * random();
    const w = (0.185 + 0.105 * random()) * 0.96,
      h = 0.148 + random() * 0.128;
    const elbow = [
      lean + (cx - lean) * 0.65,
      0.36 + (cy - 0.36) * 0.46,
      cz * 0.61 + 0.03 * Math.sin(a * 9),
    ];
    bough(fork, elbow, 0.013, 0.008);
    bough(elbow, [cx, cy, cz], 0.008, 0.004);
    for (let k = 0; k < 14; k++) {
      const theta = a + 2.4 * k;
      const tier = k % 3;
      const offset = w * (tier === 2 ? 0.14 : 0.28);
      const sy = cy + h * (tier * 0.57 - 0.6);
      const len = w * (tier === 2 ? 0.75 : 1.04) * (0.76 + 0.41 * random());
      const direction = h * (tier * 0.92 - 0.56 + random() * 0.72);
      twig(
        cx + offset * Math.sin(theta),
        sy,
        cz + offset * Math.cos(theta),
        theta,
        direction,
        w * (0.42 + 0.3 * random()),
        len,
        (0.73 + 0.23 * tier) * (0.89 + 0.32 * random()),
      );
    }
    const start = xyz.length / 3;
    const value = 0.76 + 0.42 * random();
    for (let j = 0; j <= 4; j++) {
      const width = [0, 0.82, 1, 0.76, 0][j];
      for (let k = 0; k < sides; k++) {
        const u = (2 * Math.PI * k) / sides + j * 0.32;
        const l = width * w * 0.62 * (0.67 + 0.56 * random());
        const y = (j / 2 - 1) * h * 0.76 + (random() - 0.5) * width * h * 0.53;
        tint.set(j < 2 ? 0x799283 : 0xe0e3c1).multiplyScalar(value * (0.82 + 0.3 * random()));
        add(cx + l * Math.sin(u), cy + y, cz + l * Math.cos(u) * 0.86, tint);
        if (!j) continue;
        const b = start + j * sides + k,
          c = start + j * sides + ((k + 1) % sides);
        if (j > 1) faces.push(b - sides, c - sides, b);
        if (j < 4) faces.push(c - sides, c, b);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  const leaves = new T.BufferGeometry();
  leaves.setAttribute("position", new T.Float32BufferAttribute(tips, 3));
  leaves.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  leaves.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  leaves.setAttribute("color", new T.Float32BufferAttribute(light, 3));
  leaves.setIndex(triangles);
  return { g, leaves };
}

// On a ridge most trees occupy only a few pixels. Open trunks and layered
// limbs break up the skyline without stamping a whole front-facing tree on
// each triangle. The low branches angle up from a common stem.
function ridgePine(seed, style) {
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const xyz = [],
    rgb = [],
    indices = [];
  const lean = 0.14 * (random() - 0.5);
  function vertex(x, y, z, shade) {
    xyz.push(x + lean * y, y, z);
    rgb.push(shade, shade, shade * 0.92);
    return xyz.length / 3 - 1;
  }
  const sides = 5;
  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides;
    vertex(0.018 * Math.sin(a), -0.19, 0.018 * Math.cos(a), 0.38);
    vertex(0.007 * Math.sin(a), 0.86, 0.007 * Math.cos(a), 0.51);
    const j = 2 * i,
      k = 2 * ((i + 1) % sides);
    indices.push(j, k, j + 1, j + 1, k, k + 1);
  }
  const count = [14, 17, 15][style];
  const W = [0.235, 0.318, 0.22][style],
    base = [0.22, 0.296, 0.13][style],
    tip = [0.171, 0.142, 0.231][style];
  for (let j = 0; j < count; j++) {
    const t = j / count,
      a = j * 2.4 + random() * 0.59;
    const y = base + t * (0.92 - base) + 0.049 * random();
    const r = W * (0.75 + 0.5 * random()) * (1 - t) ** (style === 1 ? 0.39 : 0.72);
    const h = tip * (0.86 + random() * 0.37);
    const branch = (u, v, d, light) =>
      vertex(
        r * (u * Math.sin(a) + d * Math.cos(a)),
        y + v * h,
        r * (u * Math.cos(a) - d * Math.sin(a)),
        light,
      );
    const peak = branch(0.39, 1, 0, 1.26 + 0.33 * t);
    const stem = branch(-0.07, -0.16, 0, 0.38);
    const starts = xyz.length / 3;
    const span = 11;
    for (let i = 0; i < span; i++) {
      const angle = (i * Math.PI * 2) / span,
        f = 0.83 + 0.36 * random();
      const u = 0.39 + Math.cos(angle) * 0.68 * f;
      const v = 0.04 + (0.84 - u) * 0.37 + random() * 0.25;
      branch(
        u,
        v,
        Math.sin(angle) * f * (style === 2 ? 0.55 : 0.714),
        0.57 + 0.37 * v + 0.41 * t + 0.25 * random(),
      );
      const k = starts + i,
        l = starts + ((i + 1) % span);
      indices.push(peak, k, l, stem, l, k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return { g };
}

export function grove(scene, surf, near) {
  const groups = new Map(),
    sprays = [];
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  surf.apply(material, "canopy");
  const fringe = near
    ? new T.MeshLambertMaterial({
        map: leafTexture(),
        vertexColors: true,
        side: T.DoubleSide,
        alphaTest: 0.43,
      })
    : null;
  const obj = new T.Object3D();
  const geometries = [22047, 37447, 91453].map((seed, i) =>
    near ? crown(seed) : ridgePine(seed, i),
  );
  function plant(x, y, z, h, tone, spin) {
    const style = Math.abs(Math.round(spin * 33)) % 3;
    const cell = near ? 72 : 128;
    const key = [style, Math.floor(x / cell), Math.floor(z / cell)].join("/");
    if (!groups.has(key)) groups.set(key, { style, rows: [] });
    obj.position.set(x, y, z);
    obj.rotation.y = spin;
    const width = (0.92 + 0.21 * Math.sin(spin * 39)) * 1.18;
    obj.scale.set(h * width, h, h * width);
    obj.updateMatrix();
    groups.get(key).rows.push([obj.matrix.clone(), new T.Color(tone)]);
  }
  function finish() {
    for (const { style, rows } of groups.values()) {
      const { g, leaves } = geometries[style];
      const m = new T.InstancedMesh(g, material, rows.length);
      m.name = near ? "Shore grove" : "Hill grove";
      rows.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, color);
      });
      m.castShadow = m.receiveShadow = near;
      scene.add(m);
      if (near) {
        const tips = new T.InstancedMesh(leaves, fringe, rows.length);
        tips.name = "Leaf sprays";
        tips.instanceMatrix = m.instanceMatrix;
        tips.instanceColor = m.instanceColor;
        tips.receiveShadow = true;
        tips.computeBoundingSphere();
        sprays.push(tips);
        scene.add(tips);
      }
    }
    groups.clear();
  }
  function update(cam) {
    for (const m of sprays) {
      const { center, radius } = m.boundingSphere;
      m.visible = cam.position.distanceToSquared(center) < (radius + 68) ** 2;
    }
  }
  return { plant, finish, update };
}
