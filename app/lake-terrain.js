import * as T from "three";
import { island, dist, gardenPaths, stupas } from "./lake-route.mjs";

// Three wooded ridges. Their irregular crests, saddle and wooded flanks are
// sampled as continuous surfaces. The western ridge carries the two peaks.
export function mountains(scene, surf, atlas) {
  const count = 384,
    rows = 14,
    color = new T.Color();
  for (let layer = 0; layer < 3; layer++) {
    const xyz = [],
      faces = [],
      colors = [];
    const crest = (a) => {
      const west = Math.max(0, -Math.cos(a));
      const wave = (n) => Math.sin(a * n + 2.15 * layer + n);
      const range = 0.5 + 0.5 * Math.cos(a + 2.88);
      const treeLine = 2.1 * wave(37) + 0.94 * wave(71) + 0.73 * wave(157);
      const hill =
        14 + 12 * layer + (14 + 8 * layer) * range + 8 * wave(7) + 5 * wave(13) + 2.4 * wave(22);
      const z = Math.sin(a) * 263;
      return Math.max(
        5,
        (hill + treeLine) * (1 - 0.68 * Math.max(0, Math.cos(a))) +
          (layer === 0
            ? west ** 5 *
              (63 * Math.exp(-(((z - 62) / 34) ** 2)) + 57 * Math.exp(-(((z + 66) / 33) ** 2)))
            : 0),
      );
    };
    for (let i = 0; i <= count; i++)
      for (let k = 0; k <= rows; k++) {
        const a = (i * 2 * Math.PI) / count,
          t = k / rows;
        const r =
          187 +
          40 * Math.max(0, -Math.cos(a)) ** 6 +
          layer * 72 +
          t * 106 +
          11 * Math.cos(a * 8 + t) +
          5 * Math.cos(a * 17 + t * 3);
        const x = r * Math.cos(a),
          z = r * Math.sin(a);
        const h =
          crest(a + 0.021 * Math.sin(t * 8 + a * 12)) *
          Math.max(0, Math.sin(Math.PI * t ** 1.33)) ** 1.3;
        const noise =
          Math.sin(x * 0.46 + z * 0.11) +
          Math.cos(z * 0.72 - x * 0.41) +
          Math.sin(x * 1.9 - z * 0.84);
        xyz.push(x, h + Math.sin(t * Math.PI) * (1.8 * noise + 3) - 3, z);
        color
          .set([0x476c55, 0x466469, 0x526a77][layer])
          .multiplyScalar(0.86 + 0.19 * Math.cos(13 * a + 1.2 * t) + 0.076 * noise + 0.21 * t);
        colors.push(color.r, color.g, color.b);
        if (i && k) {
          const b = i * (rows + 1) + k;
          faces.push(b, b - 1, b - rows - 2, b, b - rows - 2, b - rows - 1);
        }
      }
    if (layer === 0) ridgeTrees(scene, xyz, rows, atlas);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    surf.apply(m, "mountain");
    scene.add(new T.Mesh(g, m));
  }
}

// Sample the actual triangles of the nearest ridge. This keeps the forest
// rooted even where the slope changes abruptly above the tea garden.
function ridgeTrees(scene, xyz, rows, atlas) {
  const plane = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const uv = plane.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.009 + uv.getX(i) * 0.48, 0.012 + uv.getY(i) * 0.457);
  const material = new T.MeshLambertMaterial({ map: atlas, side: T.DoubleSide, alphaTest: 0.61 });
  let seed = 1906;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees = new T.InstancedMesh(plane, material, 6600);
  const dummy = new T.Object3D(),
    color = new T.Color();
  let n = 0;
  for (let i = rows + 2; i < xyz.length / 3; i++) {
    if (i % (rows + 1) < 1 || i % (rows + 1) > 9) continue;
    const west = xyz[i * 3] < -112;
    const count = west ? 3 : 1;
    for (let pass = 0; pass < count; pass++) {
      const a = random(),
        b = random() * (1 - a),
        c = 1 - a - b;
      const value = (j) =>
        a * xyz[i * 3 + j] +
        b * xyz[(i - rows - 2) * 3 + j] +
        c * xyz[(i - (pass % 2 ? 1 : rows + 1)) * 3 + j];
      const x = value(0),
        y = value(1),
        z = value(2);
      if (y < 0.18 || n >= trees.instanceMatrix.count) continue;
      const height = 4.28 + random() * 5;
      dummy.position.set(x, y - 0.254 * height, z);
      dummy.rotation.y = Math.atan2(-x, -z) + random() * 0.74 - 0.37;
      dummy.scale.set(height * (0.94 + 0.47 * random()), height, 1);
      dummy.updateMatrix();
      trees.setMatrixAt(n, dummy.matrix);
      color.set([0x8ca981, 0xbabe85, 0x86aa93, 0x83a47d, 0xadb898][n % 5]);
      color.multiplyScalar(0.73 + random() * 0.48);
      trees.setColorAt(n++, color);
    }
  }
  trees.count = n;
  scene.add(trees);
}

// A physically placed layer in front of the west ridge. The optical density
// drops and the bank slides away when the player waits for a clear view.
export function ridgeMist(scene) {
  const fog = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { tm: { value: 0 }, clear: { value: 0 }, tint: { value: new T.Color() } },
    vertexShader: `varying vec2 coords;
      void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coords;
      uniform float tm,clear;
      uniform vec3 tint;
      float hash(vec2 p){return fract(sin(dot(p,vec2(89.17,47.24)))*1223.88);}
      float n(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
          mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
      }
      void main(){
        vec2 p=coords*vec2(9.,4.)+vec2(tm*.043+clear*1.54,0.);
        float w=n(p)*.62+n(p*2.89)*.26+n(p*5.4)*.12;
        float y=coords.y-.39+.116*sin(p.x*1.4)+.162*(.5-w)+.231*clear;
        float edge=smoothstep(0.,.11,coords.x)*(1.-smoothstep(.89,1.,coords.x));
        float mist=exp(-y*y*(22.+5.*w))*smoothstep(.19,.81,w)*edge;
        gl_FragColor=vec4(tint,mist*(.85-.76*clear));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(462, 94), fog);
  mesh.position.set(-219, 52, 0);
  mesh.rotation.y = Math.PI / 2;
  mesh.visible = false;
  scene.add(mesh);
  return (activity, t, dt, snap) => {
    mesh.visible = activity?.id === "twin-peaks";
    if (!mesh.visible) return;
    const u = fog.uniforms;
    u.tm.value = t;
    u.tint.value.copy(scene.fog.color).multiplyScalar(1.053);
    u.clear.value = activity.fog ? 0 : snap ? 1 : Math.min(1, u.clear.value + dt * 1.12);
  };
}

// The slower return loops stay clear of the docks, the three pagodas and
// the route to the island. The player's own skiff always has right of way.
export function lakeLife(add) {
  const tours = [
    [35, -45, 35, 18],
    [54, 42, 42, 21],
    [-62, -32, 20, 37],
    [-83, 68, 11, 27],
    [-132, -54, 13, 16],
  ].map(([x, z, rx, rz], i) => {
    const boat = add("PaintedBoat", [x, z], 0, 0, 0.88);
    return { boat, x, z, rx, rz, oar: boat.getObjectByName("Sweep"), offset: 1.31 * i };
  });
  const birds = Array.from({ length: 7 }, (_, i) => {
    const bird = add("Egret", [0, 0], 0, 0, 0.88 + (i % 3) * 0.12);
    return {
      bird,
      left: bird.getObjectByName("EgretWingL"),
      right: bird.getObjectByName("EgretWingR"),
    };
  });
  return (t, night, p, cam) => {
    for (const { boat, x, z, rx, rz, oar, offset } of tours) {
      const a = offset + t * 0.057;
      const u = x + rx * Math.cos(a),
        v = z + rz * Math.sin(a);
      const d = Math.hypot(u - p[0], v - p[1]);
      boat.visible = d > 6.5 && Math.hypot(u - cam.position.x, v - cam.position.z) < 154;
      if (!boat.visible) continue;
      boat.position.set(u, 0.014 * Math.sin(a * 38), v);
      boat.rotation.set(
        0.009 * Math.cos(a * 20),
        Math.atan2(rx * Math.sin(a), -rz * Math.cos(a)),
        0.018 * Math.sin(a * 24),
        "YXZ",
      );
      oar.rotation.y = 0.27 * Math.sin(t * 2.48 + offset);
      oar.rotation.x = 0.077 * Math.cos(t * 2.48 + offset);
    }
    for (const [i, { bird, left, right }] of birds.entries()) {
      const a = t * 0.071 + i * 0.032;
      const r = 92 + ((i + 1) % 3) * 2.7;
      bird.visible = !night;
      if (night) continue;
      if (i >= 5) {
        const turn = t * 0.6 + (i - 5) * 1.76;
        bird.position.set(
          -153.36 + 2.26 * Math.cos(turn),
          1.23 + 0.41 * Math.sin(turn * 0.7) + i * 0.37,
          44 + 2.64 * Math.sin(turn),
        );
        bird.rotation.y = Math.atan2(-2.26 * Math.sin(turn), 2.64 * Math.cos(turn));
      } else {
        bird.position.set(
          -4 + r * Math.cos(a),
          6.2 + 3.5 * Math.cos(a * 3) + 0.36 * i,
          4 + 0.817 * r * Math.sin(a),
        );
        bird.rotation.y = Math.atan2(-Math.sin(a), 0.817 * Math.cos(a));
      }
      const sweep =
        0.18 + Math.sin(t * 10.6 + i * 0.84) * (0.31 + 0.3 * Math.sin(t * 1.7 + i * 0.29));
      left.rotation.z = -sweep;
      right.rotation.z = sweep;
    }
  };
}
export function gardens({ add, solid, round, rand, scene, surf }) {
  const stone = 0x998b74,
    wood = 0x70412c,
    baluster = 0xa25237;
  function bar(a, b, y, w, h, color, extension = 0) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    solid(
      (a[0] + b[0]) / 2,
      y,
      (a[1] + b[1]) / 2,
      w,
      h,
      Math.hypot(dx, dz) + extension,
      color,
      Math.atan2(dx, dz),
    );
  }
  // The enclosing bank is hollow. Four ponds remain actual reflective water.
  const ring = new T.Shape();
  ring.absarc(0, 0, 17, 0, 2 * Math.PI, false);
  const hole = new T.Path();
  hole.absarc(0, 0, 12.82, 0, Math.PI * 2, true);
  ring.holes.push(hole);
  const rim = new T.ExtrudeGeometry(ring, {
    depth: 1.56,
    bevelSize: 0.063,
    bevelThickness: 0.042,
    bevelSegments: 2,
    curveSegments: 64,
  });
  rim.rotateX(-Math.PI / 2);
  const mat = new T.MeshStandardMaterial({ color: 0x868654, roughness: 0.89 });
  surf.apply(mat, "land");
  const bank = new T.Mesh(rim, mat);
  bank.position.set(island[0], -0.873, island[1]);
  bank.receiveShadow = true;
  scene.add(bank);
  for (let i = 0; i < 98; i++) {
    const arc = (idx, r) => [
      island[0] + Math.sin((idx * Math.PI) / 49) * r,
      island[1] + Math.cos((idx * Math.PI) / 49) * r,
    ];
    const a = arc(i, 15),
      b = arc(i + 1, 15);
    bar(a, b, 0.741, 2.44, 0.078, new T.Color(0xbfb29b).multiplyScalar(0.9 + rand() * 0.14), 0.061);
    for (const r of [12.94, 16.88]) {
      bar(arc(i, r), arc(i + 1, r), 0.11, 0.32, 1.16, stone, 0.025);
      bar(arc(i, r), arc(i + 1, r), 0.714, 0.43, 0.104, 0xaca791, 0.027);
    }
  }
  for (const [idx, path] of gardenPaths.entries()) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        len = dist(a, b);
      const dx = (b[0] - a[0]) / len,
        dz = (b[1] - a[1]) / len;
      const at = (v, x = 0) => [a[0] + v * dx + dz * x, a[1] + v * dz - dx * x];
      const n = Math.ceil(len / 0.26),
        d = len / n;
      bar(a, b, 0.56, 2.79, 0.24, wood, 0.19);
      for (let j = 0; j < n; j++)
        bar(
          at(j * d),
          at((j + 1) * d),
          0.719 + idx * 0.006,
          2.85,
          0.123,
          new T.Color(idx ? 0xbe9c76 : 0xb07950).multiplyScalar(0.8 + rand() * 0.33),
          -0.013,
        );
      const start = i === 1 ? 1.89 : dist(a, island) < 1 ? 2.25 : 0.44;
      const end =
        i === path.length - 1 ? len - 1.89 : dist(b, island) < 1 ? len - 2.25 : len - 0.44;
      for (const side of [-1, 1]) {
        for (const h of [0.91, 1.48])
          bar(at(start, side * 1.32), at(end, side * 1.32), h, 0.092, 0.083, baluster);
        const steps = Math.ceil((end - start) / 1.63);
        for (let j = 0; j <= steps; j++) {
          const v = start + (j * (end - start)) / steps;
          const [x, z] = at(v, side * 1.32);
          solid(x, 0.58, z, 0.136, 2.13, 0.136, wood);
          solid(x, 1.63, z, 0.18, 0.05, 0.18, 0xd5aa5e);
          if (j < steps)
            for (let k = 1; k < 5; k++) {
              const [u, w] = at(v + (k * (end - start)) / steps / 5, side * 1.32);
              solid(u, 1.17, w, 0.045, 0.56, 0.045, baluster);
            }
        }
      }
      if (i !== 1 && dist(a, island) > 1)
        solid(a[0], 0.353, a[1], 1.88, 0.881, 1.88, stone, 0, round);
    }
  }
  add("CrossPavilion", island);
  for (const [x, z, s] of [
    [-30.85, 48.6, 0.8],
    [-26.4, 54.2, 0.81],
    [-36.9, 52.6, 1.26],
    [-18.9, 67.4, 0.88],
    [-34.6, 68, 0.68],
    [-145, 73, 1.2],
    [-150.2, 77, 0.69],
    [-109, -89, 1.06],
    [-99, -93, 0.83],
  ]) {
    add(x % 2 ? "LakeRock0" : "LakeRock1", [x, z], -0.07, rand() * 5, s);
  }
  for (const a of [0.4, 0.77, 1.09, 1.88, 2.4, 3.84, 4.14, 4.94, 5.43, 5.86]) {
    add(
      a > 4.85 || a < 1.1 ? "Plum" : "Willow",
      [-28 + 16.45 * Math.sin(a), 61 + 16.45 * Math.cos(a)],
      0.73,
      a,
      0.8 + rand() * 0.37,
    );
  }
  // Clear sightlines along both axes, and from the south lookout to the lamps.
  for (const [x, z] of [
    [-31.8, 48.72],
    [-24.2, 48.72],
    [-31.6, 73.25],
    [-24.4, 73.25],
    [-41, 59],
    [-15, 59],
  ])
    add("Beacon", [x, z], 0.77, 0, 0.83);
  for (const p of stupas) add("MoonStupa", p, 0, 0, 1.22);

  // Flower Harbor overlooks a sheltered inlet outside Su Causeway.
  for (let i = 0; i < 24; i++) solid(-146, 0.69, 79.8 + i * 0.25, 8.55, 0.192, 0.243, 0x986446);
  for (let i = -4; i <= 4; i += 2) {
    solid(-146 + i, 0.54, 79.86, 0.165, 2.1, 0.165, wood);
    solid(-146 + i, 1.6, 79.86, 0.23, 0.085, 0.23, 0xcf9d4d);
  }
  for (const h of [0.966, 1.457]) solid(-146, h, 79.86, 8.2, 0.091, 0.077, baluster);

  solid(-146, -0.831, 77, 6.61, 0.42, 5.55, 0x49685c, 0, round);
  solid(-28, -0.831, 61, 13, 0.42, 13, 0x536651, 0, round);
  const fish = [];
  const pebble = new T.DodecahedronGeometry(1, 0);
  for (const [cx, cz, spread, scale] of [
    [-146, 77, 3.3, 1],
    [-34, 56, 2.08, 0.78],
    [-22, 66, 1.92, 0.87],
  ]) {
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        d = 0.82 + rand() * (spread + 0.93);
      solid(
        cx + Math.cos(a) * d,
        -0.63,
        cz + Math.sin(a) * d,
        0.135 + rand() * 0.4,
        0.14,
        0.12 + rand() * 0.32,
        [0x455c4e, 0x7c795f, 0x526054, 0x767f56][i % 4],
        a,
        pebble,
      );
    }
    for (let i = 0; i < 9; i++) {
      const r = spread * (0.28 + (i % 3) * 0.27),
        a = i * 2.4;
      const body = add(
        ["KoiWhite", "KoiBlack", "KoiGold"][Math.floor(i / 3)],
        [cx, cz],
        0,
        0,
        (0.72 + rand() * 0.29) * scale,
      );
      const tail = body.getObjectByName(body.name + "Tail");
      fish.push({ body, cx, cz, r, a, tail, v: 0.225 + rand() * 0.265 });
    }
  }
  return (cam, t, feed = 0) => {
    for (const { body, cx, cz, r: spread, a, v, tail } of fish) {
      const r = spread * (1 - 0.64 * feed);
      body.visible = Math.hypot(cx - cam.position.x, cz - cam.position.z) < 32;
      if (!body.visible) continue;
      const k = t * v + a;
      body.position.set(
        cx + r * Math.sin(k),
        -0.201 + 0.052 * Math.sin(t * 2 + a),
        cz + feed * 1.72 + r * 0.64 * Math.cos(k) + 0.37 * Math.cos(a),
      );
      body.rotation.y = Math.atan2(Math.cos(k), -0.64 * Math.sin(k)) + 0.078 * Math.sin(6 * t + a);
      tail.rotation.y = 0.38 * Math.sin(6 * t + a - 1.07);
    }
  };
}
