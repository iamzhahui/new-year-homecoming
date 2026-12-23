import * as T from "three";
import { spans, atRoute, lap, bridges, dist, ports } from "./lake-route.mjs";
export function shores(scene, rand) {
  const rock = new T.DodecahedronGeometry(1, 1);
  const vertices = rock.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const r =
      1 + 0.18 * Math.sin(x * 5 + z * 3) + 0.09 * Math.cos(z * 8 - y * 4);
    vertices.setXYZ(i, x * r, Math.min(0.73, y * r) + 0.15 * x, z * r);
  }
  rock.computeVertexNormals();
  const stones = [],
    sticks = [],
    plants = [[], [], [], []];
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
  function shrub(x, z, y, size, type = size > 3 ? 2 : rand() < 0.31 ? 1 : 0) {
    const count = size > 3 ? 2 : 3;
    const a = rand() * Math.PI;
    for (let j = 0; j < count; j++) {
      const w = size * (0.92 + rand() * 0.32);
      dummy.position.set(x, y - 0.04, z);
      dummy.rotation.set(0, a + (j * Math.PI) / count, 0);
      dummy.scale.set(w, w * (type === 1 ? 1.33 : 1), 1);
      dummy.updateMatrix();
      plants[type].push([
        dummy.matrix.clone(),
        new T.Color().setScalar(0.79 + rand() * 0.34),
      ]);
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
      if (rand() < 0.46) shrub(x, z, 0.78, 0.53 + rand() * 0.55);
      if (rand() < 0.21)
        shrub(...atRoute(i, sign * 5.04), -0.03, 0.86 + rand() * 0.6, 3);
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
      shrub(x, z, 0.45, h, 2);
    }
  }
  for (let i = 0; i < 320; i++) {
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
    if (i % 2 === 0) shrub(x, z, 0.72, 0.74 + rand() * 1.1);
    if (i % 3 === 0)
      shrub(-28 + Math.cos(a) * 17.2, 61 + Math.sin(a) * 17.2, -0.03, 1.4, 3);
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
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 17; j++) {
      const z = 48 + j * 1.48,
        x = -28 + sign * (3.4 + rand() * 3);
      if (Math.abs(z - 61) > 4) {
        shrub(x, z, 0.73, 0.63 + rand() * 0.88, j % 4 === 0 ? 1 : 0);
        item(
          stones,
          x + sign * 0.48,
          0.79,
          z + 0.43,
          0.69,
          0.26 + rand() * 0.29,
          0.51,
          0xa8a29a,
        );
      }
    }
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
  const groups = [
    [
      rock,
      stones,
      new T.MeshStandardMaterial({ color: 0xa8a197, roughness: 0.96 }),
    ],
  ];
  for (let i = 0; i < 4; i++) {
    const g = new T.PlaneGeometry(1, 1, 3, 4).translate(0, 0.5, 0);
    const uv = g.attributes.uv,
      pos = g.attributes.position;
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j),
        v = uv.getY(j);
      pos.setZ(j, 0.21 * (u - 0.5) ** 2 + 0.077 * Math.sin(v * 5));
      uv.setXY(
        j,
        0.009 + (i % 2) * 0.5 + u * 0.48,
        (i < 2 ? 0.535 : 0.012) + v * 0.457,
      );
    }
    groups.push([g, plants[i], foliage]);
  }
  for (const [geo, data, mat] of groups) {
    const m = new T.InstancedMesh(geo, mat, data.length);
    m.castShadow = true;
    data.forEach(([mat, col], i) => {
      m.setMatrixAt(i, mat);
      m.setColorAt(i, col);
    });
    m.receiveShadow = true;
    scene.add(m);
  }
  return atlas;
}
