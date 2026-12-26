import * as T from "three";
import { rig, playStrings, groundFeet } from "./lake-pose.mjs";
import { dist, walkField } from "./lake-route.mjs";
import { lawns } from "./lake-layout.mjs";
// The two audiences stand on different sides of the lake. Frame the
// complete moving troupe from the local roadside, including narrow screens.
export function stageView(lawn, aspect) {
  const inset = T.MathUtils.smoothstep(aspect, 0.5, 1.6);
  const horizontal = aspect * Math.tan((walkField(aspect, lawn.acts[1], "dance") * Math.PI) / 360);
  const [x, z] = lawn.mark(1, 0, Math.max(6.85, 0.92 + 6.54 / horizontal));
  return { x, z, yaw: lawn.yaw, tilt: -0.064 - 0.022 * inset };
}
export const concertVolume = (p) =>
  Math.max(
    ...lawns.map(
      ({ acts }) =>
        1 - T.MathUtils.smoothstep(Math.min(dist(p, acts[0]), dist(p, acts[1])), 3.3, 16.5),
    ),
  );

// A pair of silk streamers. Constrain the length of each segment, with drag,
// gravity, a delayed sideways wave and an anchored edge at the moving wrist.
function silk(scene, hand, sign, color) {
  const count = 43,
    spans = 13,
    shape = new T.BufferGeometry(),
    faces = [],
    colors = [];
  const pos = new T.BufferAttribute(new Float32Array(count * 4 * 3), 3);
  pos.setUsage(T.DynamicDrawUsage);
  const gold = new T.Color(0xffd581),
    tint = new T.Color(color),
    tip = new T.Color(0xffebcf);
  const points = [],
    before = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    if (i < spans) {
      points.push(new T.Vector3());
      before.push(new T.Vector3());
    }
    for (let j = 0; j < 4; j++) {
      const col =
        j === 1 || j === 2
          ? tint
              .clone()
              .lerp(tip, t * t * 0.87 + (j === 1 ? 0.105 : 0))
              .multiplyScalar(0.94 + 0.075 * Math.cos(19 * t))
          : gold;
      colors.push(col.r, col.g, col.b);
      const k = i * 4 + j;
      if (j && i) faces.push(k - 5, k - 1, k, k - 5, k, k - 4);
    }
  }
  shape.setIndex(faces);
  shape.setAttribute("position", pos);
  shape.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const mesh = new T.Mesh(shape, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const v = new T.Vector3(),
    width = new T.Vector3(),
    tangent = new T.Vector3(),
    prevWidth = new T.Vector3();
  const curve = new T.CatmullRomCurve3(points);
  const q = new T.Vector3(),
    ahead = new T.Vector3(),
    behind = new T.Vector3();
  const edges = [-1, -0.913, 0.913, 1];
  let previous = -1;
  return (active, t, yaw, still) => {
    mesh.visible = active;
    if (!active) return;
    const dt = Math.min(0.044, Math.max(0.001, t - previous)),
      reset = previous < 0 || t - previous > 0.2 || still;
    previous = t;
    hand.localToWorld(points[0].set(0, -0.069, 0));
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (let i = 1; i < spans; i++) {
      const q = points[i],
        r = points[i - 1],
        u = i / (spans - 1);
      const wave = 2.9 * t - 6.3 * u + sign * 0.56;
      if (reset) {
        q.copy(r);
        q.x += c * sign * 0.174 - s * 0.08;
        q.z -= s * sign * 0.174 + c * 0.08;
        q.y += 0.116 * Math.sin(wave) - 0.016;
        before[i].copy(q);
      } else {
        v.copy(q)
          .sub(before[i])
          .multiplyScalar(Math.exp(-dt * 4.2));
        before[i].copy(q);
        const lateral = sign * (3.62 + 3.4 * Math.sin(wave));
        v.x += (lateral * c - 1.7 * s) * dt * dt;
        v.y += (5.3 * Math.cos(wave) - 2.1) * dt * dt;
        v.z += (-lateral * s - 1.7 * c) * dt * dt;
        q.add(v);
      }
      q.sub(r).setLength(0.211).add(r);
      q.y = Math.max(0.907, q.y);
    }
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      curve.getPoint(u, q);
      curve.getPoint(Math.min(1, u + 0.012), ahead);
      curve.getPoint(Math.max(0, u - 0.012), behind);
      tangent.subVectors(ahead, behind).normalize();
      const twist = 0.69 * Math.sin(t * 2.45 - u * 7.5);
      width
        .set(s + 0.34 * c * twist, twist, c - 0.34 * s * twist)
        .cross(tangent)
        .normalize();
      // Maintain a continuous face as the hands turn through an arc.
      if (i && width.dot(prevWidth) < 0) width.negate();
      if (i) width.lerp(prevWidth, 0.36).normalize();
      prevWidth.copy(width);
      const w = 0.027 + 0.083 * Math.sin(Math.PI * u * 0.91);
      for (let j = 0; j < 4; j++) {
        v.copy(q).addScaledVector(width, w * edges[j]);
        pos.setXYZ(i * 4 + j, v.x, v.y, v.z);
      }
    }
    pos.needsUpdate = true;
  };
}
function dance(scene, add, lawn, i, contact) {
  const k = i - 1;
  const body = add("Dancer", lawn.acts[1], 0.78, lawn.yaw, i === 1 ? 1.025 : 0.965);
  const pose = rig(body, "Dancer");
  const silks = pose.arms.map(({ hand, sign }) =>
    silk(scene, hand, sign, [0x4dc4bc, 0xff5863, 0xff9966][i]),
  );
  const legs = ["L", "R"].map((s) => body.getObjectByName("DancerLeg" + s));
  const knees = ["L", "R"].map((s) => body.getObjectByName("DancerKnee" + s));
  return (active, t, still, solo, dir, age) => {
    body.visible = active;
    const a = still ? 0.73 + i * 0.6 : t * 1.47 + k * 0.73;
    if (active) {
      // The lead answers first, then the two outer silk sleeves follow.
      const time = age - 0.081 * Math.abs(k);
      const lift = still
        ? +(time >= 0 && time < 0.75)
        : T.MathUtils.smoothstep(time, 0, 0.22) * (1 - T.MathUtils.smoothstep(time, 0.32, 0.87));
      const side = dir === "Left" ? -lift : dir === "Right" ? lift : 0;
      const vertical = dir === "Up" ? lift : dir === "Down" ? -lift : 0;
      const u = k * 3.55 + 1.32 * Math.sin(a * 0.62) + 0.47 * side,
        v = (k === 0 ? 0.61 : -0.38) + 1.04 * Math.cos(a * 0.97);
      const [x, z] = lawn.mark(1, u, v);
      body.position.set(x, 0.771, z);
      body.rotation.y = lawn.yaw + 0.61 * Math.sin(a) + 0.18 * Math.sin(a * 0.6) + 0.41 * side;
      pose.torso.rotation.set(
        0.09 * Math.cos(a) - 0.14 * vertical,
        0.15 * Math.sin(a * 0.9),
        0.19 * Math.sin(a * 1.2) - 0.22 * side,
      );
      pose.head.rotation.set(0.066, 0.19 * Math.sin(a * 1.73), -0.11 * Math.sin(a));
      pose.arms.forEach(({ sign, reach, hand }, j) => {
        const tilt =
          (0.96 * Math.sin(a * 1.61 + sign * 1.42) + (solo ? 0.2 : 0)) * (1 - lift) +
          0.36 +
          0.92 * vertical +
          0.86 * side * sign;
        reach(
          sign * (0.44 * Math.cos(tilt) + 0.046),
          0.52 * Math.sin(tilt),
          0.135 + 0.102 * Math.cos(a + sign),
          0.27,
        );
        hand.rotation.set(0.22 * Math.sin(a * 1.8 + sign), sign * 0.33, sign * 0.41);
        knees[j].rotation.x = -0.44 * Math.max(0, sign * Math.cos(a * 2.25));
        legs[j].rotation.set(sign * 0.32 * Math.sin(a * 2.25), 0, sign * 0.21 * Math.sin(a * 1.48));
      });
      pose.hem(legs, knees);
      body.position.y += groundFeet(legs, knees, body.scale.y);
      contact(body, 0.771, 1.14, 0.88);
    }
    for (const wave of silks) wave(active, t, lawn.yaw, still);
  };
}

// The same front edge of the instrument drives both light and tap targets.
const keyHeight = 1.438,
  spacing = 0.58;
export function keyAt(lawn, ray) {
  const center = lawn.mark(0, 0, 0.218);
  const base = new T.Vector3(center[0], keyHeight, center[1]);
  const normal = new T.Vector3(Math.sin(lawn.yaw), 0, Math.cos(lawn.yaw));
  const plane = new T.Plane().setFromNormalAndCoplanarPoint(normal, base);
  const point = ray.intersectPlane(plane, new T.Vector3());
  if (!point || Math.abs(point.y - keyHeight) > 0.218 || ray.direction.dot(normal) > -0.12)
    return -1;
  point.sub(base);
  const cell = Math.round((point.x * normal.z - point.z * normal.x) / spacing);
  return Math.abs(cell) <= 1 ? cell + 1 : -1;
}
function zheng(add, lawn, scene, labels, contact) {
  const body = add("ZhengPlayer", lawn.mark(0, 0, -0.43), 0.805, lawn.yaw);
  const instrument = add("Zither", lawn.acts[0], 0.805, lawn.yaw);
  instrument.scale.y = 0.778;
  const pose = rig(body, "ZhengPlayer");
  const keys = ["宫", "角", "徵"].map((syllable, i) => {
    const badge = document.createElement("canvas");
    badge.width = badge.height = 128;
    const pen = badge.getContext("2d");
    pen.fillStyle = "#945236";
    pen.fillRect(0, 0, 128, 128);
    pen.strokeStyle = pen.fillStyle = "#ffe6ac";
    pen.lineWidth = 6;
    pen.beginPath();
    pen.arc(64, 64, 58, 0, Math.PI * 2);
    pen.stroke();
    pen.font = "bold 77px STKaiti,KaiTi,serif";
    pen.textAlign = "center";
    pen.fillText(syllable, 64, 91);
    const texture = new T.CanvasTexture(badge);
    texture.colorSpace = T.SRGBColorSpace;
    labels.push(texture);
    const key = new T.Mesh(
      new T.CircleGeometry(0.105, 28),
      new T.MeshBasicMaterial({ map: texture }),
    );
    const [x, z] = lawn.mark(0, spacing * (i - 1), 0.231);
    key.rotation.y = lawn.yaw;
    key.position.set(x, keyHeight, z);
    scene.add(key);
    return key;
  });
  return (active, t, still, note, elapsed) => {
    body.visible = instrument.visible = active;
    keys.forEach((key, i) => {
      key.visible = active;
      if (!active) return;
      const lit = note === i && elapsed < 0.52;
      key.material.color.setScalar(lit ? 3.5 : 0.83);
      key.scale.setScalar(still || !lit ? 1 : 1 + 0.28 * Math.sin((elapsed / 0.52) * Math.PI));
    });
    if (!active) return;
    const a = still ? 0 : t;
    playStrings(pose, a);
    contact(body, 0.806, 1.14, 0.89);
    contact(instrument, 0.806, 2.6, 0.89);
  };
}

export function showGround({ scene, add, solid, round, labels, still, contact }, lawn) {
  const { yaw, acts, mark, lights, origin } = lawn;
  const wood = 0x703126,
    gold = 0xd8a048;
  function box(q, y, w, h, d, color, shape) {
    solid(q[0], y, q[1], w, h, d, color, yaw, shape);
  }
  const concert = zheng(add, lawn, scene, labels, contact);
  const troupe = [0, 1, 2].map((i) => dance(scene, add, lawn, i, contact));
  // A single low inlaid rug beneath the strings and a separate writing desk.
  for (const i of [0, 3]) {
    for (let j = -4; j <= 4; j++)
      box(mark(i, 0, j * 0.22), 0.785, 2.88, 0.038, 0.215, j % 2 ? 0x893b2c : 0x8e4328);
    for (const s of [-1, 1]) {
      box(mark(i, s * 1.32), 0.812, 0.024, 0.009, 1.86, gold);
      box(mark(i, 0, s * 0.92), 0.812, 2.65, 0.009, 0.022, gold);
    }
  }
  const lanterns = lights.map((q) => {
    // The lower wooden cap of SilkLamp sits 424 mm below its origin.
    // Mount it in a socket that also encloses the hanging tassel.
    box(q, 0.78, 0.189, 0.124, 0.189, 0x827a67, round);
    box(q, 0.863, 0.146, 0.05, 0.146, 0xb2a389, round);
    box(q, 1.211, 0.105, 0.66, 0.105, wood, round);
    box(q, 0.922, 0.111, 0.035, 0.111, gold, round);
    box(q, 1.539, 0.133, 0.063, 0.133, gold, round);
    box(q, 1.596, 0.107, 0.073, 0.107, wood, round);
    box(q, 1.614, 0.124, 0.021, 0.124, gold, round);
    return add("SilkLamp", q, 1.86, yaw, 0.565);
  });
  const writer = add("Scholar", mark(3, 0, -0.61), 0.806, yaw);
  const author = rig(writer, "Scholar");
  author.prop.visible = false;
  const assistant = add("Grandpa", mark(2, 0.94, -0.4), 0.775, yaw - 0.55);
  const marshal = rig(assistant, "Grandpa");
  box(acts[3], 1.629, 2.46, 0.11, 0.81, wood);
  for (const x of [-1, 1])
    for (const z of [-0.3, 0.3]) box(mark(3, x, z), 1.21, 0.095, 0.83, 0.095, wood);
  const paper = document.createElement("canvas");
  paper.width = 1024;
  paper.height = 320;
  const ctx = paper.getContext("2d"),
    ink = new T.CanvasTexture(paper);
  ink.colorSpace = T.SRGBColorSpace;
  labels.push(ink);
  const sheets = new T.Mesh(
    new T.PlaneGeometry(2.36, 0.736),
    new T.MeshBasicMaterial({ map: ink }),
  );
  sheets.rotation.set(-Math.PI / 2, yaw, 0, "YXZ");
  sheets.position.set(acts[3][0], 1.692, acts[3][1]);
  scene.add(sheets);
  const brush = new T.Mesh(
    new T.CylinderGeometry(0.012, 0.005, 0.33, 12),
    new T.MeshStandardMaterial({ color: 0x26201b }),
  );
  brush.rotation.z = -0.168;
  scene.add(brush);
  // Rest the bundles in a lacquer tray, with varied tops but a common base.
  box(acts[2], 0.793, 0.37, 0.054, 0.251, wood, round);
  box(acts[2], 0.821, 0.351, 0.012, 0.234, gold, round);
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 22);
    const q = mark(2, 0.287 * Math.sin(a) * r, 0.174 * Math.cos(a) * r);
    const h = 0.212 + 0.143 * (1 - r) + 0.03 * (i % 3);
    box(q, 0.825 + h / 2, 0.039, h, 0.039, 0xc71c1c, round);
    box(q, 0.795 + h, 0.04, 0.019, 0.04, gold, round);
  }
  const sparks = new T.Group();
  scene.add(sparks);
  sparks.position.set(acts[2][0], 1, acts[2][1]);
  const flake = new T.PlaneGeometry(0.042, 0.074);
  const confetti = [0xffcb25, 0xff4826, 0xffefa2].map(
    (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
  );
  for (let j = 0; j < 76; j++) sparks.add(new T.Mesh(flake, confetti[j % 3]));
  let letters = -1;
  return (p, t, age, selected, versePieces, note, gesture) => {
    const active = dist(p, origin) < 51;
    const limit = active && dist(p, origin) < 31;
    concert(active, t, still, note, age("pluck"));
    for (const dancer of troupe)
      dancer(
        active,
        still ? 0 : t,
        still,
        selected && age("dance") < 6,
        gesture,
        selected ? age("sweep") : Infinity,
      );
    brush.visible = sheets.visible = writer.visible = assistant.visible = active;
    sparks.visible = active && selected && !still && age("crackle") < 2.58;
    if (!limit) return;
    for (const lamp of lanterns) contact(lamp, 0.77, 0.87, 0.87);
    contact(sparks, 0.77, 1.29, 0.99);
    contact(assistant, 0.77);
    contact(sheets, 0.805, 3.06, 1.39);
    const a = still ? 0 : t;
    const n =
      versePieces != null
        ? 5 + versePieces
        : selected && age("ink") < 3.6 && !still
          ? Math.min(10, Math.floor(age("ink") / 0.24) + 1)
          : 10;
    if (n !== letters) {
      letters = n;
      ctx.fillStyle = "#ad2018";
      ctx.fillRect(0, 0, 1024, 320);
      ctx.font = "bold 128px STKaiti,KaiTi,serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe0a2";
      ctx.strokeStyle = "#dfa763";
      ctx.lineWidth = 4;
      for (let j = 0; j < 2; j++) ctx.strokeRect(6, j * 160 + 6, 1012, 148);
      [..."一湖春水绿两岸桃花红"]
        .slice(0, n)
        .forEach((c, i) => ctx.fillText(c, 105 + (i % 5) * 202, 126 + 160 * Math.floor(i / 5)));
      ink.needsUpdate = true;
    }
    const offset = (((n - 1) % 5) - 2) * 0.46;
    const [x, z] = mark(3, offset + 0.04 * Math.cos(a * 24), n > 5 ? 0.12 : -0.12);
    brush.position.set(x, 1.864 + 0.015 * Math.sin(a * 24), z);
    const [u, v] = mark(3, offset + 0.18, -0.49);
    writer.position.set(u, 0.805, v);
    author.torso.rotation.x = 0.32;
    author.head.rotation.x = 0.26;
    contact(writer, 0.805);
    author.arms[0].reach(0.015, -0.26, n > 5 ? 0.48 : 0.31);
    author.arms[1].reach(0.06, -0.36, 0.37);
    marshal.arms[0].reach(-0.12, -0.19, 0.4);
    marshal.arms[1].reach(0.09, 0.22 + 0.1 * Math.sin(a * 3.1), 0.36);
    marshal.head.rotation.y = 0.17 * Math.cos(a);
    if (sparks.visible)
      sparks.children.forEach((bit, i) => {
        const k = (age("crackle") * 2 + i * 0.41) % 1;
        bit.position.set(Math.sin(i) * k * 1.12, 4.8 * k * (1 - k), Math.cos(i) * k * 0.78);
        bit.rotation.set(i, k * 7, t * 9 + i);
      });
  };
}
