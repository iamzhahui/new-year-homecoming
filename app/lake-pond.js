import * as T from "three";
import { lamps, radius } from "./lake-regatta.mjs";
import { dist, blossoms, shoals, lotusBank } from "./lake-route.mjs";

// Raised, pleated lotus leaves with a shallow bowl and radial veins.
// All the pads share this geometry, including the ones under the main stems.
function floatingLeaf() {
  const shape = new T.BufferGeometry(),
    xyz = [],
    faces = [],
    shades = [];
  const n = 60;
  for (let j = 0; j < 5; j++) {
    const u = j / 4;
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        vein = i % 5 === 0;
      const r = u * (1 + 0.043 * Math.sin(5 * a) + 0.024 * Math.cos(a * 9));
      const lift =
        u * u * (0.13 + 0.057 * Math.sin(a * 6) + 0.031 * Math.cos(a * 9)) + (vein ? 0.014 : 0);
      xyz.push(Math.sin(a) * r, lift, Math.cos(a) * r);
      const l = (vein ? 0.99 : 0.63) + u * 0.28 + 0.058 * Math.sin(a * 5);
      shades.push(vein ? 1.23 * l : l, l, vein ? 0.87 * l : l);
      if (!j) continue;
      const k = n * j + i,
        next = n * j + ((i + 1) % n);
      faces.push(k - n, k, next);
      if (j > 1) faces.push(k - n, next, next - n);
    }
  }
  shape.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  shape.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

// Tall leaves, scattered buds and quiet water around each playable flower.
// The three near flowers remain articulated. Distant clumps share draw calls.
export function lotusPond({ scene, add, still }) {
  const active = blossoms.map(([x, z], i) => {
    const angle = Math.atan2(lotusBank[0] - x, lotusBank[1] - z);
    const body = add(
      "LotusScreen",
      [x, z],
      [-0.171, -0.135, -0.158][i],
      angle + [0.34, -0.08, -0.44][i],
      [0.64, 0.727, 0.59][i],
    );
    const petals = body.getObjectByName("LotusPetal");
    petals.traverse((part) => {
      if (part.material?.name !== "Paper") return;
      part.material = part.material.clone();
      part.material.color.set([0xffe0ea, 0xfff9de, 0xfff6fa][i]);
      part.material.emissive.set([0x320417, 0x36210b, 0x260c14][i]);
    });
    const glow = [0xff5d94, 0xffd442, 0x25edd5][i];
    const halo = new T.Mesh(
      new T.RingGeometry(0.466, 0.518, 56),
      new T.MeshBasicMaterial({
        color: glow,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(x, 0.063, z);
    scene.add(halo);
    return { body, petals, halo, at: -10 };
  });
  const parent = new T.Group();
  scene.add(parent);
  const flower = add("LotusScreen", [0, 0], 0);
  scene.remove(flower);
  const matrices = [],
    temp = new T.Object3D();
  for (let i = 0; i < 31; i++) {
    const a = i * 2.39996,
      r = 1.6 + 0.255 * i;
    const x = -112.4 + r * Math.cos(a),
      z = -67.3 + 0.61 * r * Math.sin(a);
    if (dist([x, z], [-105, -87]) < 15.3 || blossoms.some((q) => dist(q, [x, z]) < 1.16)) continue;
    temp.position.set(x, -0.098, z);
    temp.rotation.y = a;
    const rFlower = 0.305 + 0.083 * (1 + Math.sin(i * 2.1));
    temp.scale.set(rFlower, rFlower * (0.89 + 0.38 * Math.sin(i * 1.31) ** 2), rFlower);
    temp.updateMatrix();
    matrices.push(temp.matrix.clone());
  }
  flower.updateMatrixWorld(true);
  flower.traverse((part) => {
    if (!part.isMesh) return;
    const m = new T.InstancedMesh(part.geometry, part.material, matrices.length);
    matrices.forEach((matrix, i) => m.setMatrixAt(i, matrix.clone().multiply(part.matrixWorld)));
    parent.add(m);
  });
  // Tiny independent pads connect groups, with gaps large enough for ripples.
  const roots = [
    ...matrices,
    ...blossoms.map(([x, z]) => new T.Matrix4().makeTranslation(x, 0, z)),
  ];
  const pads = new T.InstancedMesh(
    floatingLeaf(),
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
    roots.length * 3,
  );
  roots.forEach((m, i) => {
    for (let j = 0; j < 3; j++) {
      const a = 2.4 * (i + j * 3);
      temp.position.setFromMatrixPosition(m);
      const gap = i < matrices.length ? 0.6 : 0.891;
      temp.position.x += gap * Math.cos(a);
      temp.position.z += gap * Math.sin(a);
      temp.position.y = 0.023 + 0.011 * Math.cos(a);
      temp.rotation.set(0.04 * Math.cos(a), a, 0.02 * Math.sin(a));
      const r = 0.228 + 0.113 * Math.cos(a * 3.1);
      temp.scale.set(r, r, r * 0.912);
      temp.updateMatrix();
      pads.setMatrixAt(i * 3 + j, temp.matrix);
      pads.setColorAt(i * 3 + j, new T.Color([0x558e61, 0x719943, 0x427f57][j]));
    }
  });
  parent.add(pads);
  return {
    bloom(i, t) {
      active[i].at = t;
    },
    frame(cam, t, playing, done = []) {
      const d = Math.hypot(cam.position.x + 111, cam.position.z + 71);
      parent.visible = d < 39;
      active.forEach(({ body, petals, halo, at }, i) => {
        body.visible = d < 63;
        halo.visible = playing && d < 12 && !done.includes(i);
        if (!body.visible) return;
        const age = t - at;
        const bloom = still
          ? age < 6
            ? 1
            : 0.62
          : T.MathUtils.smoothstep(age, 0, 0.96) * (1 - T.MathUtils.smoothstep(age, 6, 9));
        const size = [0.82, 0.79, 0.69][i] + 0.31 * bloom;
        petals.scale.set(size, 1 - 0.19 * bloom, size);
        petals.rotation.x = [0.34, 0.19, 0.4][i] + 0.1 * bloom;
        petals.rotation.y = i * 0.47;
        body.rotation.z = still ? 0 : 0.045 * Math.sin(t * 1.2 + i * 2);
        halo.scale.setScalar(1 + bloom * 0.43);
      });
    },
  };
}

// Individual grains follow ballistic arcs. Once they touch the water the
// nearest school converges, mouths surface and the floating food disappears.
export function feeding(scene, still) {
  const grains = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.019, 1),
    new T.MeshStandardMaterial({ color: 0xfdd387, emissive: 0x5e2606 }),
    32 * shoals.length,
  );
  const cursor = new T.Object3D();
  grains.frustumCulled = false;
  grains.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(grains);
  const rings = Array.from({ length: 12 }, (_, i) => {
    const mesh = new T.Mesh(
      new T.RingGeometry(0.98, 1, 72),
      new T.MeshBasicMaterial({
        color: i < 3 ? 0xffdb91 : 0xedfcff,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    return mesh;
  });
  // Keep a trajectory and a ripple train for each school. Quick consecutive
  // throws must not cancel the food still in flight towards an earlier ring.
  const schools = shoals.map(([x, z], i) => {
    const target = rings[i];
    target.position.set(x, 0.064, z);
    target.scale.setScalar(0.65);
    target.material.opacity = 0.71;
    return { at: -20, amount: 0, start: new T.Vector3(), aim: new T.Vector3(x, 0, z) };
  });
  function scatter(camera, t, point, which) {
    const school = schools[which];
    school.at = t;
    school.start.set(0.21, -0.45, -0.83).applyQuaternion(camera.quaternion).add(camera.position);
    school.aim.set(point[0], 0.052, point[1]);
  }
  function frame(t, playing, done = []) {
    let count = 0;
    schools.forEach((school, index) => {
      const { aim, start } = school,
        dt = t - school.at;
      school.amount =
        (still ? 1 : T.MathUtils.smoothstep(dt, 0.39, 1.93)) *
        (1 - T.MathUtils.smoothstep(dt, 3.7, 7.4));
      rings[index].visible = playing && !done.includes(index);
      for (let j = 0; j < 3; j++) {
        const mesh = rings[3 + index * 3 + j];
        const age = dt - (still ? 0 : 0.44) - j * 0.27;
        mesh.visible = age >= 0 && age < 2.18;
        if (!mesh.visible) continue;
        mesh.position.copy(aim);
        mesh.scale.setScalar(still ? 0.54 + j * 0.12 : Math.max(0.001, age * 0.84));
        mesh.material.opacity = 0.77 * Math.max(0, 1 - age / 2.18);
      }
      if (dt < 0 || dt >= 4.2) return;
      for (let i = 0; i < 32; i++) {
        const a = i * 2.4,
          r = 0.16 + (0.51 * ((i * 7) % 31)) / 31;
        const v = still ? 1 : T.MathUtils.clamp((dt - i * 0.006) / (0.43 + 0.11 * r), 0, 1);
        cursor.position.lerpVectors(start, aim, v);
        cursor.position.x += Math.sin(a) * v * r;
        cursor.position.z += Math.cos(a) * v * r;
        cursor.position.y += v * (1 - v) * (1.98 + 2.8 * r);
        cursor.scale.setScalar(
          (v === 0 ? 0 : 1 - T.MathUtils.smoothstep(dt, 1.19 + i * 0.074, 1.46 + i * 0.082)) *
            (0.51 + r * 0.64) *
            (0.43 + 0.57 * v),
        );
        cursor.updateMatrix();
        grains.setMatrixAt(count++, cursor.matrix);
      }
    });
    grains.count = count;
    grains.visible = count > 0;
    if (count) grains.instanceMatrix.needsUpdate = true;
    return schools;
  }
  return { scatter, frame };
}

// A single candle guides the boat. It burns on a floating lotus rather than
// a post, so nothing solid remains in the channel after it is collected.
export function waterLight(scene, labels, halo, still) {
  const root = new T.Group(),
    flower = new T.Group();
  root.add(flower);
  root.visible = false;
  scene.add(root);
  function ring(r, w, color, opacity) {
    const m = new T.Mesh(
      new T.RingGeometry(r - w, r, 96),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        depthWrite: false,
        opacity,
        side: T.DoubleSide,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.059;
    root.add(m);
    return m;
  }
  const outer = ring(radius, 0.106, 0xffd76b, 0.95);
  const wave = ring(1, 0.034, 0xfff4d0, 0.65);
  const trace = ring(radius - 0.18, 0.04, 0xfffad2, 0.84);
  const petals = new T.InstancedMesh(
    new T.SphereGeometry(1, 14, 10),
    new T.MeshStandardMaterial({
      color: 0xffdfca,
      emissive: 0xbb3523,
      emissiveIntensity: 0.32,
      roughness: 0.55,
    }),
    24,
  );
  const part = new T.Object3D();
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 6 + (i < 12 ? 0 : Math.PI / 12),
      r = i < 12 ? 0.73 : 0.52;
    part.position.set(Math.sin(a) * r, i < 12 ? 0.135 : 0.25, Math.cos(a) * r);
    part.rotation.set(i < 12 ? -0.25 : -0.65, a, 0, "YXZ");
    part.scale.set(i < 12 ? 0.201 : 0.15, 0.065, i < 12 ? 0.449 : 0.32);
    part.updateMatrix();
    petals.setMatrixAt(i, part.matrix);
    petals.setColorAt(i, new T.Color(i < 12 ? 0xf96470 : 0xffdca8));
  }
  flower.add(petals);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  labels.push(map);
  const drum = new T.Mesh(
    new T.CylinderGeometry(0.519, 0.449, 1.04, 36, 1, true, -Math.PI, 2 * Math.PI),
    new T.MeshBasicMaterial({ map }),
  );
  drum.position.y = 0.83;
  flower.add(drum);
  // Three repeated calligraphy panels around the silk screen.
  map.wrapS = T.RepeatWrapping;
  map.repeat.x = 3;
  const metal = new T.MeshStandardMaterial({
    color: 0xefaa42,
    roughness: 0.37,
    metalness: 0.25,
    emissive: 0x6c330c,
  });
  for (const [y, r, h] of [
    [0.293, 0.508, 0.126],
    [1.37, 0.547, 0.097],
    [1.435, 0.35, 0.045],
  ]) {
    const rim = new T.Mesh(new T.CylinderGeometry(r, r, h, 36), metal);
    rim.position.y = y;
    flower.add(rim);
  }
  const flame = new T.Mesh(
    new T.SphereGeometry(0.096, 12, 10),
    new T.MeshBasicMaterial({ color: 0xfff1aa }),
  );
  flame.position.y = 1.59;
  flame.scale.y = 1.86;
  flower.add(flame);
  const glow = new T.Sprite(halo.clone());
  glow.scale.set(3.1, 3.1, 1);
  glow.position.y = 1.65;
  flower.add(glow);
  const glints = new T.InstancedMesh(
    new T.OctahedronGeometry(0.074),
    new T.MeshBasicMaterial({ color: 0xffde86 }),
    20,
  );
  root.add(glints);
  let which = -1,
    birth = 0;
  return function (t, run, p) {
    root.visible = !!run && !run.score;
    if (!root.visible) {
      which = -1;
      return;
    }
    const {
      word,
      p: [x, z],
    } = lamps[run.lit];
    if (which !== run.lit) {
      which = run.lit;
      birth = t;
      root.position.set(x, 0, z);
      const gradient = ctx.createRadialGradient(128, 128, 10, 128, 128, 174);
      gradient.addColorStop(0, "#fff2ac");
      gradient.addColorStop(0.68, "#ffc262");
      gradient.addColorStop(1, "#ee632c");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "#982917";
      ctx.lineWidth = 7;
      ctx.strokeRect(1, 14, 254, 228);
      ctx.font = "bold 157px STKaiti, KaiTi, serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillStyle = "#a32c1b";
      ctx.fillText(word[0], 128, 142);
      map.needsUpdate = true;
    }
    const age = still ? 1 : t - birth,
      phase = still ? 0.78 : (age * 0.54) % 1;
    drum.rotation.y = Math.atan2(p[0] - x, p[1] - z);
    flower.position.y = still ? 0 : 0.04 * Math.sin(t * 2.6);
    wave.scale.setScalar(1.08 + phase * (radius - 1.08));
    wave.material.opacity = (1 - phase) * 0.74;
    outer.material.opacity = still ? 0.93 : 0.87 + 0.12 * Math.sin(age * 3.5);
    trace.material.opacity = outer.material.opacity * 0.72;
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI * 0.1,
        h = (i * 0.317 + age * 0.44) % 1;
      part.position.set(Math.sin(a) * radius, 0.1 + 1.1 * h, Math.cos(a) * radius);
      part.scale.setScalar(0.9 * Math.sin(Math.PI * h));
      part.scale.y *= 1.85;
      part.rotation.set(0, a, 0);
      part.updateMatrix();
      glints.setMatrixAt(i, part.matrix);
    }
    glints.instanceMatrix.needsUpdate = true;
  };
}
