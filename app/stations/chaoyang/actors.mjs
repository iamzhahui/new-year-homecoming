import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, ease, mix } from "./district.mjs";

// Original festival visitors and articulated, two-colour paper cut-outs.
// No team costume, character, makeup or adjustable face paint.
const ink = 0x322631, ivory = 0xffdfae, red = 0xbe3621, gold = 0xefad48;
const paper = 0x891f1d, edge = 0xf0ae58, shadow = 0x4d1820;
const dark = 0x242e3b, skin = 0xe7a579;
const Y = new T.Vector3(0, 1, 0);

function pieces(build) {
  const parts = [];
  function add(geometry, shade, x, y, z, w, h, d, roll = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.scale(w, h, d);
    g.rotateZ(roll);
    g.translate(x, y, z);
    g.deleteAttribute("uv");
    const colour = new T.Color(shade);
    const values = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < values.length; i += 3) colour.toArray(values, i);
    g.setAttribute("color", new T.BufferAttribute(values, 3));
    parts.push(g);
  }
  const ell = (...a) => add(new T.SphereGeometry(1, 10, 7), ...a);
  const tube = (c, x, y, z, radius, h, top = 1, roll = 0, depth = 1) =>
    add(new T.CylinderGeometry(top, 1, 1, 10), c, x, y, z, radius, h, radius * depth, roll);
  const block = (...a) => add(new T.BoxGeometry(1, 1, 1), ...a);
  build({ ell, tube, block });
  const merged = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return merged;
}

function visitor(jacket, cap, bun) {
  return pieces(({ tube, ell, block }) => {
    tube(jacket, 0, .3, 0, .238, .59, .86, 0, .75);
    ell(jacket, 0, .52, 0, .243, .14, .17);
    tube(dark, 0, .04, 0, .241, .044, 1, 0, .77);
    ell(skin, 0, .827, .027, .192, .233, .176);
    ell(ink, 0, .945, -.01, .211, .159, .196);
    ell(ink, 0, .85, -.079, .198, .208, .113);
    if (bun) {
      ell(ink, .035, 1.038, -.108, .117, .109, .115);
      tube(red, .035, 1.008, -.108, .106, .035);
      ell(gold, .127, 1.048, -.082, .036, .028, .03);
    } else if (cap) {
      ell(cap, 0, 1.001, -.026, .221, .13, .202);
      tube(ivory, 0, .99, -.024, .222, .059, 1, 0, .946);
      ell(cap, 0, 1.15, -.029, .059, .059, .059);
    }
    tube(cap || 0xe3b769, 0, .626, 0, .186, .118, .91, 0, .94);
    block(cap || 0xe3b769, .087, .489, .182, .07, .242, .024, .17);
    for (const sign of [-1, 1]) {
      ell(skin, sign * .18, .812, 0, .039, .051, .036);
      ell(ink, sign * .074, .83, .19, .016, .026, .012);
      ell(0xcf6d52, sign * .102, .777, .172, .031, .014, .011);
      block(ink, sign * .071, .879, .192, .06, .012, .009, sign * -.12);
      block(0x893c2c, sign * .015, .751, .196, .033, .009, .006, sign * .28);
    }
    for (let j = 0; j < 3; j++) {
      block(gold, 0, .192 + j * .109, .172, .072, .014, .011);
      ell(gold, 0, .192 + j * .109, .183, .012, .014, .008);
    }
  });
}

function cutout() {
  return pieces(({ tube, ell, block }) => {
    // Concentric gold cut lines, a flat silhouette and a pair of round staves.
    tube(paper, 0, .29, 0, .26, .55, .82, 0, .52);
    ell(paper, 0, .514, 0, .292, .111, .125);
    tube(shadow, 0, .105, 0, .267, .108, .963, 0, .54);
    for (const z of [.04, .18, .552]) tube(edge, 0, z, 0, .267 - z * .056, .018, 1, 0, .56);
    ell(shadow, 0, .771, .008, .163, .21, .098);
    ell(paper, 0, .883, -.023, .19, .123, .113);
    tube(edge, 0, .877, 0, .192, .033, 1, 0, .61);
    for (let i = -1; i < 2; i++) ell(paper, i * .101, 1.008 - .039 * Math.abs(i), 0, .058, .064, .052);
    for (const j of [-1, 1]) {
      block(edge, .136 * j, .424, .099, .016, .31, .013, -.47 * j);
      block(edge, .136 * j, .424, -.099, .016, .31, .013, -.47 * j);
    }
    block(edge, 0, .34, .136, .126, .126, .012, Math.PI / 4);
    block(paper, 0, .34, .145, .087, .087, .014, Math.PI / 4);
    block(paper, -.24, .047, -.07, .392, .074, .042, .48);
  });
}

function batch(scene, geo, capacity, material) {
  const mesh = new T.InstancedMesh(geo, material, capacity);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return mesh;
}

const characters = [
  [red, 0x863922, false], [0x237171, null, true],
  [0xcb8032, 0x792636, false], [0x83373e, null, true],
  [0x344a67, 0xb23e20, false], [0xd75837, null, true],
];
export const hosts = {
  square: [7.69, -10.36, 0], turn: [-6.38, -39.86, 0],
  drum: [-16.68, -15.32, 2], card: [57.7, -27.9, 3],
  tea: [-18.17, -3.22, 3], gong: [-16.11, -31.87, 2],
  terrace: [21.91, -18.03, 1], finale: [96.3, -59.74, 1],
};

function shadeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#391d1acd"); g.addColorStop(.53, "#32181a66");
  g.addColorStop(1, "#231a1700");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}

export function troupe(scene, route) {
  const fabric = new T.MeshLambertMaterial({ vertexColors: true });
  const colour = new T.MeshLambertMaterial();
  const cut = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x43120a, emissiveIntensity: .32 });
  const people = characters.map(([jacket, cap, bun]) => batch(scene, visitor(jacket, cap, bun), 64, fabric));
  const heroes = batch(scene, cutout(), 16, cut);
  const joint = batch(scene, new T.SphereGeometry(1, 7, 5), 420, colour);
  const part = batch(scene, new T.CylinderGeometry(.88, 1, 1, 8), 860, colour);
  const shade = batch(scene, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 106,
    new T.MeshBasicMaterial({ map: shadeTexture(), transparent: true, opacity: .64, depthWrite: false }));
  const batches = [...people, heroes, joint, part, shade];
  const tint = new T.Color(), v = new T.Vector3(), q = new T.Quaternion(), matrix = new T.Matrix4();
  const mid = new T.Vector3(), size = new T.Vector3(), up = new T.Vector3();
  const rot = new T.Quaternion(), facing = new T.Quaternion();
  const identity = new T.Quaternion();
  function place(mesh, centre, orientation, sx, sy, sz, c) {
    matrix.compose(centre, orientation, size.set(sx, sy, sz));
    mesh.setMatrixAt(mesh.count, matrix);
    if (c !== undefined) mesh.setColorAt(mesh.count, tint.setHex(c));
    mesh.count++;
  }
  function rod(a, b, r, c) {
    v.subVectors(b, a);
    const length = v.length();
    q.setFromUnitVectors(Y, v.normalize());
    mid.addVectors(a, b).multiplyScalar(.5);
    place(part, mid, q, r, length + .018, r, c);
  }
  const pointPool = Array.from({ length: 40 }, () => new T.Vector3());
  let cursor;
  function person(x, y, yaw, who, t, scale, pose = "rest", stride = 0) {
    cursor = 0;
    const isPaper = who < 0;
    const wave = pose === "wave", beat = pose === "beat", stroll = pose === "walk";
    facing.setFromAxisAngle(Y, Math.PI - yaw);
    const height = scale * (isPaper ? 1.07 : .94);
    const base = isPaper ? .804 + .073 * Math.abs(Math.sin(t)) : .803 + Math.sin(t) * .009;
    const jacket = isPaper ? paper : characters[who][0];
    const pants = isPaper ? shadow : dark;
    function pt(dx, h, dz) {
      const p = pointPool[cursor++].set(dx, h, dz).multiplyScalar(height).applyQuaternion(facing);
      p.x += x; p.y += .086; p.z -= y;
      return p;
    }
    place(shade, pt(0, -.007, 0), identity, 1.36 * height, 1, .86 * height);
    rot.copy(facing).multiply(q.setFromAxisAngle(up.set(0, 0, 1), isPaper ? .118 * Math.sin(t) : .021 * Math.cos(t)));
    place(isPaper ? heroes : people[who], pt(0, base, 0), rot, height, height, height);
    for (const sign of [-1, 1]) {
      const f = t + (sign < 0 ? Math.PI : 0);
      const lift = Math.max(0, Math.sin(f)) * (stroll ? .24 : 1);
      const foot = pt(sign * (isPaper ? .282 : .151), .073 + .241 * lift * stride,
        .047 + stride * .275 * Math.cos(f));
      const knee = pt(sign * (isPaper ? .272 : .142), base * .53 + .148 * lift * stride,
        isPaper ? .21 + .165 * lift : stroll ? .118 + .133 * Math.cos(f) : .061);
      rod(pt(sign * .136, base + .04, 0), knee, .121 * height, pants);
      rod(knee, foot, .083 * height, pants);
      place(joint, knee, facing, .111 * height, .111 * height, .11 * height, pants);
      place(joint, foot, facing, .099 * height, .074 * height, .175 * height, isPaper ? paper : ink);
      const shoulder = pt(sign * .203, base + .492, 0);
      let elbow, hand;
      if (isPaper) {
        const strike = Math.pow(.5 + .5 * Math.cos(t * 2), 2);
        const reach = .52 - .42 * strike;
        const swing = .46 - .29 * Math.sin(t) + .05 * sign;
        elbow = pt(sign * (.46 - .11 * strike), base + .28, .181);
        hand = pt(sign * reach, base + swing, .445);
        const tip = pt(sign * (reach - .092 - .024 * strike), base + swing + .42, .561);
        rod(pt(sign * (reach + .025), base + swing - .093, .412), tip, .032 * height, edge);
      } else if (wave && sign > 0) {
        elbow = pt(.472, base + .656, .069);
        hand = pt(.506 + .133 * Math.sin(t * 3), base + 1.021, .137);
      } else if (beat) {
        elbow = pt(sign * .34, base + .257, .191);
        hand = pt(sign * .233, base + .31 + .218 * Math.sin(f), .493);
        rod(hand, pt(sign * .14, base + .49 + .399 * Math.sin(f), .84), .027, 0x94321d);
      } else if (stroll) {
        elbow = pt(sign * .262, base + .19, -.082 * Math.cos(f));
        hand = pt(sign * .233, base - .027, .07 - .16 * Math.cos(f));
      } else {
        elbow = pt(sign * .294, base + .164, .047);
        hand = pt(sign * .249, base - .071, .174);
      }
      rod(shoulder, elbow, .105 * height, jacket);
      rod(elbow, hand, .083 * height, jacket);
      place(joint, elbow, facing, .098 * height, .09 * height, .098 * height, jacket);
      place(joint, hand, facing, .069 * height, .086 * height, .078 * height, isPaper ? gold : skin);
    }
  }

  const audience = [];
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const y = -1.3 - j * 3.6;
      if (j !== 3 && j !== 5 && j !== 7 && !(side > 0 && j === 4))
        audience.push([side * 4.89, y, -side * Math.PI / 2]);
    }
    for (let j = 0; j < 18; j++)
      audience.push([4 + j * 4.87, -45 + side * 4.8, side > 0 ? Math.PI : 0]);
    for (let j = 0; j < 8; j++) audience.push([93 + 8.07 * side, -62 - 2.29 * j, -side * Math.PI / 2]);
  }
  return function animate({ camera, time, lead, motion, playing, pose, photo, guest }) {
    const ex = camera.position.x, ey = -camera.position.z;
    const max = motion ? 44 : 37;
    const dir = -camera.rotation.y;
    const right = Math.sin(dir), ahead = Math.cos(dir);
    const cone = Math.cos(Math.atan(Math.tan(camera.fov * Math.PI / 360)*camera.aspect) + .24 + Math.abs(camera.rotation.x) * .37);
    const outside = (x, y, d) => d < .85 || d > max ||
      ((x-ex)*right + (y-ey)*ahead < d*cone - 1.2);
    const timeScale = motion ? time : 0;
    batches.forEach(b => { b.count = 0; });
    for (const [id, [x, y, who]] of Object.entries(hosts)) {
      const d = Math.hypot(ex - x, ey - y);
      if (outside(x, y, d) || photo) continue;
      person(x, y, Math.atan2(ex - x, ey - y), who, timeScale * 2.2, 1,
        playing === id ? "beat" : d < 6 ? "wave" : "rest");
    }
    audience.forEach(([x, y, yaw], i) => {
      const d = Math.hypot(x - ex, y - ey);
      if (outside(x, y, d) || (photo && d < 10) || (lead !== null && d < 2.6) ||
          (lead === null && i % 3 === 1)) return;
      person(x, y, yaw + .17 * Math.sin(i), i % 6, timeScale * 1.94 + i,
        .89 + .12 * (i * 1.618 % 1), i % 4 === 1 ? "wave" : "rest");
    });
    if (lead === null && !photo) {
      // A pair of neighbours and a child-sized visitor stroll between
      // the shops. They leave the centre of the parade lane free.
      for (let i = 0; i < 3; i++) {
        const walk = (timeScale * (i ? 1.18 : 1.03) + (i ? 47 : 0)) % (i ? 95 : 41);
        const along = i ? 47.5 - Math.abs(walk - 47.5) : 20.5 - Math.abs(walk - 20.5);
        const x = i ? 38.9 + along : -3.25;
        const y = i ? -42.08 - .83 * (i-1) : -34.04 + along;
        const d = Math.hypot(x-ex, y-ey);
        if (outside(x,y,d)) continue;
        const heading = i ? (walk < 47.5 ? Math.PI/2 : -Math.PI/2) : (walk < 20.5 ? 0 : Math.PI);
        person(x, y, heading, [4,5,0][i], timeScale * 6.16 + i, i === 2 ? .71 : .95, "walk", .93);
      }
    }
    if (lead !== null) {
      const turn = route.lengths[3];
      // The two files turn outwards and flank the visitors for the portrait.
      const finish = ease(clamp((lead - route.total + 5) / 5, 0, 1));
      for (let row = 0; row < 6; row++) {
        const m = lead - row * 2.19;
        if (m < 0) continue;
        const [x, y] = route.at(m);
        if (Math.hypot(ex - x, ey - y) > 58) continue;
        const yaw = route.heading(m);
        for (const side of [-1, 1]) {
          const distance = Math.abs(m - turn);
          const open = clamp(1 - distance / 8, 0, 1);
          const spread = mix(mix(1.13, 1.73, open), 4.98 - row * .12, finish) + .19 * Math.sin(row + pose);
          const xx = x + side * Math.cos(yaw) * spread, yy = y - side * Math.sin(yaw) * spread;
          if (Math.hypot(ex - xx, ey - yy) < .81) continue;
          person(xx, yy, yaw - side * open * .49 + finish * (Math.PI + side * .28), -1,
            pose + .053 * row, 1, "dance", .94);
        }
      }
    }
    if (photo) {
      const [x, y, yaw] = photo;
      for (const s of [-1, 1]) person(x + .462 * s * Math.cos(yaw), y - .462 * s * Math.sin(yaw),
        yaw, s > 0 ? 0 : guest ? 4 : 1, timeScale + s, 1, "wave");
    }
    if (guest && !photo) {
      const [x, y, yaw] = guest;
      const d = Math.hypot(ex - x, ey - y);
      if (!outside(x, y, d)) person(x, y, d < 4 ? Math.atan2(ex - x, ey - y) : yaw,
        4, timeScale * 1.9, .98, d < 6 ? "wave" : "rest");
    }
    batches.forEach(b => {
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    });
  };
}
