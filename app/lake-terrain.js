import { grove } from "./lake-grove.js";
import * as T from "three";
import { shoreRocks } from "./lake-layout.mjs";
import { island, dist, gardenPaths, stupas, cruises, yieldCourse } from "./lake-route.mjs";

// Three wooded ridges. Their irregular crests, saddle and wooded flanks are
// sampled as continuous surfaces. The western ridge carries the two peaks.
export function mountains(scene, surf) {
  const color = new T.Color(),
    moss = new T.Color(0x6c804e);
  for (let layer = 0; layer < 3; layer++) {
    const count = [848, 528, 400][layer],
      rows = [39, 26, 20][layer];
    const xyz = [],
      faces = [],
      colors = [];
    const crest = (a) => {
      const west = Math.max(0, -Math.cos(a));
      const wave = (n) => Math.sin(a * n + 2.15 * layer + n);
      const range = 0.5 + 0.5 * Math.cos(a + 2.88);
      const treeLine = 0.82 * wave(37) + 0.39 * wave(71) + 0.23 * wave(157);
      const hill =
        12 + 16 * layer + (12 + 8 * layer) * range + 7 * wave(7) + 4 * wave(13) + 1.8 * wave(22);
      const z = Math.sin(a) * 263;
      return Math.max(
        5,
        (hill + treeLine) * (1 - 0.68 * Math.max(0, Math.cos(a))) +
          (layer === 0
            ? west ** 5 *
              (42 * Math.exp(-(((z - 62) / 46) ** 2)) + 38 * Math.exp(-(((z + 66) / 43) ** 2)))
            : 0),
      );
    };
    for (let i = 0; i <= count; i++)
      for (let k = 0; k <= rows; k++) {
        const a = (i * 2 * Math.PI) / count,
          t = k / rows;
        const r =
          187 +
          44 * Math.max(0, -Math.cos(a)) ** 6 +
          layer * 81 +
          t * 148 +
          11 * Math.cos(a * 8 + t) +
          5 * Math.cos(a * 17 + t * 3);
        const x = r * Math.cos(a),
          z = r * Math.sin(a);
        const h =
          crest(a + 0.021 * Math.sin(t * 8 + a * 12)) *
          Math.max(0, Math.sin(Math.PI * t ** 1.33)) ** 1.3;
        const noise =
          Math.sin(x * 0.134 + z * 0.126) * Math.cos(x * 0.047 - z * 0.064) +
          0.44 * Math.cos(z * 0.31 - x * 0.17) +
          0.19 * Math.sin(x * 0.39 - z * 0.64) +
          (layer === 0 ? 0.21 : 0.11) *
            Math.sin(x * 0.83 + z * 0.61) *
            Math.cos(z * 0.96 - x * 0.74);
        xyz.push(x, h + Math.sin(t * Math.PI) * (2.8 * noise + 3) - 3, z);
        color
          .set([0x486e5b, 0x4b6b6d, 0x607d89][layer])
          .lerp(moss, layer === 0 ? 0.38 + 0.25 * noise : 0)
          .multiplyScalar(0.86 + 0.19 * Math.cos(13 * a + 1.2 * t) + 0.076 * noise + 0.21 * t);
        colors.push(color.r, color.g, color.b);
        if (i && k) {
          const b = i * (rows + 1) + k;
          faces.push(b, b - 1, b - rows - 2, b, b - rows - 2, b - rows - 1);
        }
      }
    if (layer === 0) ridgeTrees(scene, xyz, rows, surf);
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
function ridgeTrees(scene, xyz, rows, surf) {
  const trees = grove(scene, surf, false);
  let seed = 37521;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tones = [0x536d49, 0x607949, 0x426352, 0x486c4a, 0x6a7e4c];
  for (let i = rows + 2; i < xyz.length / 3; i++) {
    const row = i % (rows + 1);
    if (row === 0 || row > rows * 0.66) continue;
    const a = random(),
      b = random() * (1 - a);
    const at = (j) =>
      xyz[i * 3 + j] * a + xyz[(i - rows - 2) * 3 + j] * b + xyz[(i - 1) * 3 + j] * (1 - a - b);
    const x = at(0),
      y = at(1),
      z = at(2);
    // Damp ravines, open shoulders and rocky outcrops. The far ridges
    // carry their own muted green, without upright silhouettes on every face.
    const wet =
      Math.sin(x * 0.061 + z * 0.126) * Math.cos(z * 0.053 - x * 0.048) +
      0.36 * Math.sin(x * 0.19 - z * 0.12);
    const slope = Math.abs(xyz[i * 3 + 1] - xyz[(i - 1) * 3 + 1]);
    // Most of the green is continuous surface cover. Place individual
    // trees just above that cover on crests and in small sheltered groups.
    const ridge = T.MathUtils.smoothstep(row / rows, 0.48, 0.59);
    if (y < 0.06 || slope > 5.21 || random() > 0.116 + wet * 0.227 - 0.0016 * y + 0.28 * ridge)
      continue;
    const h = (2.78 + random() * 4.1) * (1 - 0.47 * T.MathUtils.smoothstep(y, 10, 55));
    trees.plant(
      x,
      y - 0.112 * h,
      z,
      h,
      tones[Math.floor(random() * tones.length)],
      random() * 6.28,
    );
  }
  trees.finish();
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
  const tours = cruises.map(([x, z, rx, rz], i) => {
    const boat = add("PaintedBoat", [x, z], 0, 0, 0.88);
    return {
      boat,
      x,
      z,
      rx,
      rz,
      pass: i === 4 ? null : {},
      oar: boat.getObjectByName("Sweep"),
      offset: 1.31 * i,
    };
  });
  const birds = Array.from({ length: 7 }, (_, i) => {
    const bird = add("Egret", [0, 0], 0, 0, 0.88 + (i % 3) * 0.12);
    return {
      bird,
      left: bird.getObjectByName("EgretWingL"),
      right: bird.getObjectByName("EgretWingR"),
    };
  });
  return (t, night, skiff, dragon, cam, frameStep) => {
    for (const { boat, x, z, rx, rz, oar, offset, pass } of tours) {
      const a = offset + t * 0.057;
      const px = x + rx * Math.cos(a),
        pz = z + rz * Math.sin(a);
      const [u, v] = pass ? yieldCourse(pass, px, pz, skiff, frameStep) : [px, pz];
      const gap = (hull) => (hull ? Math.hypot(u - hull.x, v - hull.z) : Infinity);
      boat.visible = gap(dragon) > 15 && gap(cam.position) < 154;
      if (!boat.visible) continue;
      const dt = t - boat.userData.last,
        dx = boat.position.x - u,
        dz = boat.position.z - v;
      boat.userData.last = t;
      const yaw = boat.rotation.y;
      let heading = Math.atan2(rx * Math.sin(a), -rz * Math.cos(a));
      if (dt > 0 && dt < 0.45) {
        const target = Math.hypot(dx, dz) > dt * 0.15 ? Math.atan2(dx, dz) : yaw;
        const turn = Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw));
        heading = yaw + T.MathUtils.clamp(turn * 2.3, -1.15, 1.15) * dt;
      }
      boat.position.set(u, 0.014 * Math.sin(a * 38), v);
      boat.rotation.set(0.009 * Math.cos(a * 20), heading, 0.018 * Math.sin(a * 24), "YXZ");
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
  ]) {
    add(x % 2 ? "LakeRock0" : "LakeRock1", [x, z], -0.07, rand() * 5, s);
  }
  for (const [x, z, k, yaw] of shoreRocks) add("LakeRock0", [x, z], -0.07, yaw, k);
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
    add("Beacon", [x, z], 0.727, 0, 0.83);
  for (const p of stupas) add("MoonStupa", p, 0, 0, 1.22);

  // Flower Harbor overlooks a sheltered inlet outside Su Causeway.
  for (let i = 0; i < 24; i++) solid(-146, 0.69, 79.8 + i * 0.25, 8.55, 0.192, 0.243, 0x986446);
  for (const i of [-4, -2.46, -1.13, 1.13, 2.46, 4]) {
    solid(-146 + i, 0.36, 79.86, 0.135, 1.86, 0.135, wood);
    solid(-146 + i, 1.31, 79.86, 0.17, 0.061, 0.17, 0xcf9d4d);
  }
  for (const h of [0.936, 1.22]) solid(-146, h, 79.86, 8.2, 0.091, 0.077, baluster);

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
      fish.push({ body, cx, cz, r, a, tail, school: i % 3, v: 0.225 + rand() * 0.265 });
    }
  }
  return (cam, t, schools) => {
    for (const { body, cx, cz, r, a, v, tail, school } of fish) {
      body.visible = Math.hypot(cx - cam.position.x, cz - cam.position.z) < 32;
      if (!body.visible) continue;
      const { amount, aim } = schools[school];
      const feed = cx === -146 ? amount : 0;
      const k = t * v + a;
      const x = cx + r * Math.sin(k),
        z = cz + r * 0.64 * Math.cos(k) + 0.37 * Math.cos(a);
      const arc = a + 0.31 * Math.sin(k),
        reach = 0.48 + 0.22 * (0.5 + 0.5 * Math.cos(a * 4));
      const u = aim.x + reach * Math.cos(arc),
        w = aim.z + reach * Math.sin(arc);
      body.position.set(
        T.MathUtils.lerp(x, u, feed),
        -0.201 + 0.052 * Math.sin(t * 2 + a) + feed * (0.13 + 0.037 * Math.cos(t * 6 + a)),
        T.MathUtils.lerp(z, w, feed),
      );
      const turn = Math.atan2(Math.cos(k), -0.64 * Math.sin(k));
      const angle = Math.atan2(aim.x - body.position.x, aim.z - body.position.z) - turn;
      body.rotation.y =
        turn +
        Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, feed * 2.4) +
        0.078 * Math.sin(6 * t + a);
      body.rotation.x = -feed * (0.21 + 0.12 * Math.cos(t * 6 + a));
      tail.rotation.y = 0.38 * Math.sin(6 * t + feed * 4 + a - 1.07);
    }
  };
}
