import * as T from "three";
import { spans, atRoute, lap, bridges, dist, ports } from "./lake-route.mjs";
export function shores(scene, rand) {
  const rock = new T.DodecahedronGeometry(1, 0);
  const vertices = rock.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const r = 1 + 0.18 * Math.sin(x * 5 + z * 3) + 0.09 * Math.cos(z * 8 - y * 4);
    vertices.setXYZ(i, x * r, Math.min(0.73, y * r) + 0.15 * x, z * r);
  }
  rock.computeVertexNormals();
  const stones = [],
    plants = [[], [], [], []];
  const dummy = new T.Object3D();
  function item(batch, x, y, z, w, h, d, color) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rand() * 0.28, rand() * 6, rand() * 0.28 - 0.14);
    dummy.updateMatrix();
    batch.push([dummy.matrix.clone(), new T.Color(color).multiplyScalar(0.67 + rand() * 0.45)]);
  }
  function shrub(x, z, y, size, type = size > 3 ? 2 : rand() < 0.31 ? 1 : 0) {
    const count = size > 3 ? 2 : 3;
    const a = rand() * Math.PI;
    for (let j = 0; j < count; j++) {
      const w = size * (0.92 + rand() * 0.32);
      dummy.position.set(x, y - 0.04, z);
      dummy.rotation.set(0, a + (j * Math.PI) / count, 0);
      dummy.scale.set(w, w * (type === 1 ? 1.33 : 1), 1);
      dummy.updateMatrix();
      plants[type].push([dummy.matrix.clone(), new T.Color().setScalar(0.79 + rand() * 0.34)]);
    }
  }
  const grass = [];
  for (let i = 0; i < lap; i += 0.78) {
    if (bridges.some((b) => Math.abs(i - b) < 12.5) || ports.some((p) => dist(p, atRoute(i)) < 6))
      continue;
    for (const sign of [-1, 1]) {
      const [x, z] = atRoute(i, sign * 4.32);
      if (z < -98 && x > -15 && x < 11) continue;
      if (rand() < 0.46) shrub(x, z, 0.78, 0.53 + rand() * 0.55);
      if (rand() < 0.21) shrub(...atRoute(i, sign * 5.04), -0.03, 0.86 + rand() * 0.6, 3);
      for (let k = 0; k < 17; k++) {
        const u = x + rand() - 0.5,
          v = z + rand() - 0.5;
        grass.push(
          u,
          0.763,
          v,
          u + 0.019,
          0.763,
          v + 0.017,
          u + rand() * 0.22 - 0.11,
          0.8 + rand() * 0.19,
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
      if (
        (x > 20 && x < 68 && z < 153) ||
        Math.hypot(x - 25, z - 144) < 30 ||
        Math.hypot(x, z - 151) < 19 ||
        Math.hypot(x - 137, z - 81) < 13 ||
        Math.hypot(x + 148, z - 94) < 16
      )
        continue;
      shrub(x, z, 0.45, h, 2);
    }
  }
  for (let i = 0; i < 320; i++) {
    const t = i * 2.4,
      d = 196 + 42 * Math.max(0, -Math.cos(t)) ** 6 + rand() * 41;
    const x = Math.cos(t) * d,
      z = Math.sin(t) * d;
    shrub(x, z, -0.76, 5 + rand() * 15);
  }
  for (let i = 0; i < 110; i++) {
    const a = i * 2.4,
      r = i % 2 ? 13.09 : 16.65;
    const x = -28 + Math.cos(a) * r,
      z = 61 + Math.sin(a) * r;
    if (Math.abs(x + 28) < 3 || Math.abs(z - 61) < 2.4) continue;
    if (i % 2) shrub(x, z, 0.73, 0.62 + rand() * 0.56);
    if (i % 2 === 0) shrub(x, z, 0.72, 0.74 + rand() * 1.1);
    if (i % 3 === 0) shrub(-28 + Math.cos(a) * 17.2, 61 + Math.sin(a) * 17.2, -0.03, 1.4, 3);
    item(stones, -28 + Math.cos(a) * 17, 0.32, 61 + Math.sin(a) * 17, 0.88, 0.65, 0.74, 0x767473);
  }
  for (let i = 0; i < 58; i++) {
    const a = rand() * Math.PI * 2;
    const r = 11.9 + rand() * 0.91;
    const x = -28 + Math.cos(a) * r,
      z = 61 + Math.sin(a) * r;
    if (Math.abs(x + 28) < 2.7 || Math.abs(z - 61) < 1.91) continue;
    shrub(x, z, -0.052, 0.76 + rand() * 0.77, 3);
    item(stones, x, 0.02, z, 0.68, 0.29 + rand() * 0.25, 0.52, 0x808372);
  }
  for (let i = 0; i < 40; i++) {
    const a = i * 0.145;
    shrub(-146 + Math.cos(a) * 5.1, 73.15 - Math.sin(a) * 1.58, -0.031, 1.23, 3);
    item(
      stones,
      -146 + Math.cos(a) * 5.47,
      0.02,
      72.65 - Math.sin(a) * 1.51,
      0.86,
      0.39 + rand() * 0.52,
      0.71,
      0x837c6a,
    );
  }
  const blade = new T.BufferGeometry();
  blade.setAttribute("position", new T.Float32BufferAttribute(grass, 3));
  blade.computeVertexNormals();
  scene.add(
    new T.Mesh(
      blade,
      new T.MeshLambertMaterial({
        color: 0x718049,
        side: T.DoubleSide,
        fog: true,
      }),
    ),
  );
  const atlas = new T.TextureLoader().load("/hangzhou/botanical.png");
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  const foliage = new T.MeshLambertMaterial({
    map: atlas,
    alphaTest: 0.55,
    side: T.DoubleSide,
  });
  foliage.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <map_fragment>",
      `
      #include <map_fragment>
      if(min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))>.31)discard;
      diffuseColor.rgb*=vec3(.81,.93,.73);
    `,
    );
  };
  const groups = [[rock, stones, new T.MeshStandardMaterial({ color: 0xa8a197, roughness: 0.96 })]];
  for (let i = 0; i < 4; i++) {
    const g = new T.PlaneGeometry(1, 1, 3, 4).translate(0, 0.5, 0);
    const uv = g.attributes.uv,
      pos = g.attributes.position;
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j),
        v = uv.getY(j);
      pos.setZ(j, 0.21 * (u - 0.5) ** 2 + 0.077 * Math.sin(v * 5));
      uv.setXY(j, 0.009 + (i % 2) * 0.5 + u * 0.48, (i < 2 ? 0.535 : 0.012) + v * 0.457);
    }
    groups.push([g, plants[i], foliage]);
  }
  for (const [geo, data, mat] of groups) {
    const tiles = new Map();
    for (const pair of data) {
      const { elements } = pair[0];
      const key = Math.floor(elements[12] / 76) + "/" + Math.floor(elements[14] / 76);
      if (!tiles.has(key)) tiles.set(key, []);
      tiles.get(key).push(pair);
    }
    for (const tile of tiles.values()) {
      const m = new T.InstancedMesh(geo, mat, tile.length);
      m.castShadow = true;
      tile.forEach(([matrix, col], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, col);
      });
      m.receiveShadow = true;
      scene.add(m);
    }
  }
  return atlas;
}
