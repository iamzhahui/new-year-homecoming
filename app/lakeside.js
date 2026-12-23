import * as T from "three";
import { spans, atRoute, lap, bridges, dist, ports } from "./lake-route.mjs";
export function shores(scene, rand) {
  const rock = new T.IcosahedronGeometry(1, 0),
    leaf = new T.IcosahedronGeometry(1, 1);
  const clumps = [],
    stones = [],
    sticks = [];
  const dummy = new T.Object3D();
  function item(batch, x, y, z, w, h, d, color) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rand() * 0.28, rand() * 6, rand() * 0.28 - 0.14);
    dummy.updateMatrix();
    batch.push([
      dummy.matrix.clone(),
      new T.Color(color).multiplyScalar(0.67 + rand() * 0.45),
    ]);
  }
  function shrub(x, z, y, size) {
    for (let j = 0; j < 7; j++) {
      const r = (0.29 + rand() * 0.33) * size;
      item(
        clumps,
        x + (rand() - 0.5) * size,
        y + r * 0.45,
        z + (rand() - 0.5) * size,
        r,
        r * (0.71 + rand() * 0.69),
        r,
        [0x315f48, 0x556935, 0x809141, 0x3d654a][j % 4],
      );
    }
  }
  const grass = [];
  for (let i = 0; i < lap; i += 0.78) {
    if (
      bridges.some((b) => Math.abs(i - b) < 12.5) ||
      ports.some((p) => dist(p, atRoute(i)) < 6)
    )
      continue;
    for (const sign of [-1, 1]) {
      const [x, z] = atRoute(i, sign * 4.32);
      if (rand() < 0.26) shrub(x, z, 0.78, 0.66);
      for (let k = 0; k < 17; k++) {
        const u = x + rand() - 0.5,
          v = z + rand() - 0.5;
        grass.push(
          u,
          0.763,
          v,
          u + 0.035,
          0.763,
          v + 0.017,
          u + rand() * 0.22 - 0.11,
          0.81 + rand() * 0.31,
          v - 0.09,
        );
      }
      const [a, b] = atRoute(i, sign * 4.96);
      item(
        stones,
        a,
        0.17,
        b,
        0.39 + rand() * 0.42,
        0.28 + rand() * 0.38,
        0.54,
        rand() < 0.5 ? 0x847e6c : 0x575955,
      );
    }
  }
  for (const s of spans.slice(7)) {
    for (let k = 0; k < s.length; k += 1.7) {
      const [x, z] = s.point(k, -14 - rand() * 33);
      const h = 4 + rand() * 10;
      if (Math.hypot(x - 25, z - 144) < 30) continue;
      item(sticks, x, h * 0.3, z, 0.22, h * 0.36, 0.22, 0x4a382b);
      shrub(x, z, h * 0.61, h * 0.64);
    }
  }
  for (let i = 0; i < 750; i++) {
    const t = i * 2.4,
      d = 193 + rand() * 60;
    const x = Math.cos(t) * d,
      z = Math.sin(t) * d;
    shrub(x, z, 1, 5 + rand() * 15);
  }
  for (let i = 0; i < 110; i++) {
    const a = i * 2.4,
      r = 12 + rand() * 5;
    const x = -28 + Math.cos(a) * r,
      z = 61 + Math.sin(a) * r;
    if (Math.abs(x + 28) < 2.8) continue;
    shrub(x, z, 0.75, 0.9 + rand() * 1.8);
    item(
      stones,
      -28 + Math.cos(a) * 17,
      0.32,
      61 + Math.sin(a) * 17,
      0.88,
      0.65,
      0.74,
      0x767473,
    );
  }
  const blade = new T.BufferGeometry();
  blade.setAttribute("position", new T.Float32BufferAttribute(grass, 3));
  scene.add(
    new T.Mesh(
      blade,
      new T.MeshBasicMaterial({
        color: 0x8a9957,
        side: T.DoubleSide,
        fog: true,
      }),
    ),
  );
  for (const [geo, data] of [
    [leaf, clumps],
    [rock, stones],
    [new T.CylinderGeometry(1, 1, 2, 6), sticks],
  ]) {
    const m = new T.InstancedMesh(
      geo,
      new T.MeshLambertMaterial({ flatShading: false }),
      data.length,
    );
    data.forEach(([mat, col], i) => {
      m.setMatrixAt(i, mat);
      m.setColorAt(i, col);
    });
    m.receiveShadow = true;
    scene.add(m);
  }
}
