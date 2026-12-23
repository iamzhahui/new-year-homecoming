import * as T from "three";
import { glowTexture } from "./weather.mjs";
import { staticArt, surface, meshIn, sign } from "./art.mjs";
import { random, clamp, mix } from "./valley.mjs";
import { centre, courses, snowHeight, uphillLane } from "./course.mjs";

function base(id, offset, d) {
  const verge = Math.max(0, Math.abs(offset) - 11.2);
  return [centre(id, d) + offset, snowHeight(id, d) + verge * 0.24, -d];
}
function deck(s, colour, x, y, z, ry) {
  s.shape("box", colour, x, y, z, 0.145, 0.064, 1.96, ry);
  s.rail(colour, [x, y, z - 0.93], [x, y + 0.116, z - 1.19], 0.064);
  s.shape("box", 0x303547, x, y + 0.048, z, 0.151, 0.069, 0.37);
}
function equipment(kit, fur) {
  const group = new T.Group();
  const s = staticArt(group, kit);
  for (const side of [-1, 1]) {
    const x = side * 0.193;
    deck(s, fur ? 0x9d6237 : 0x214563, x, 0.06, 0, 0);
    s.shape("box", fur ? 0x593225 : 0xe28645, x, 0.096, 0.67, 0.153, 0.012, 0.119);
    if (!fur || side > 0) {
      const top = [side * 0.51, 1.036, -0.41],
        tip = [side * 0.71, 0.088, 0.614];
      s.rail(fur ? 0x6e422c : 0x46526c, top, tip, fur ? 0.039 : 0.017);
      s.rail(0x4f3333, [side * 0.53, 1.141, -0.51], top, 0.038);
      if (!fur) s.shape("sphere", 0xe5ab54, ...tip, 0.07, 0.023, 0.07);
    }
  }
  s.finish();
  return group;
}

function pennant(group, s, x, y, z, c, side, low) {
  s.rail(0x6b4938, [x, y - 0.18, z], [x, y + 2.75, z], 0.048);
  s.shape("sphere", 0xffc563, x, y + 2.79, z, 0.089, 0.089, 0.089);
  s.shape("box", c, x + side * 0.441, y + 2.15, z, 0.91, 0.82, 0.046);
  s.shape("box", 0xfff2d1, x + side * 0.441, y + 2.44, z, 0.92, 0.057, 0.051);
  s.shape("box", 0xfff2d1, x + side * 0.441, y + 1.88, z, 0.92, 0.057, 0.051);
  s.shape("box", c, x, y + 0.56, z, 0.21, 1.12, 0.21);
  if (!low) s.place("Silk", x + side * 0.47, z, 0.05, 0.72, y + 1.3, false);
  const target = meshIn(
    group,
    new T.OctahedronGeometry(0.27),
    new T.MeshBasicMaterial({ color: 0xffefbd }),
    x + side * 0.441,
    y + 2.157,
    z + 0.053,
    false,
  );
  target.scale.z = 0.13;
  return target;
}

// Follow the run in world space. A second pair of tracks shows the best
// previous line, and the current tracks grow only behind the skis.
function traces(group, id, previous) {
  function strip(points, c, opacity, offset = 0) {
    const coords = new Float32Array(3 * 480);
    const g = new T.BufferGeometry();
    const attr = new T.BufferAttribute(coords, 3);
    g.setAttribute("position", attr);
    const path = new T.Line(g, new T.LineBasicMaterial({ color: c, transparent: true, opacity }));
    path.frustumCulled = false;
    group.add(path);
    let count = 0;
    function add(data) {
      while (count < data.length && count < 480) {
        const [d, x] = data[count];
        const [a, h, b] = base(id, x + offset, d);
        attr.setXYZ(count++, a, h + 0.076, b);
        attr.needsUpdate = true;
      }
      g.setDrawRange(0, count);
    }
    add(points);
    return add;
  }
  if (previous?.length) strip(previous, 0xe97b21, 0.82);
  const left = strip([], 0x4983a1, 0.69, -0.193);
  const right = strip([], 0x4983a1, 0.69, 0.193);
  return (trace) => {
    left(trace);
    right(trace);
  };
}

export function makePiste(kit, run, low, previous) {
  const group = new T.Group();
  const id = run.id,
    fur = id === "fur",
    c = courses[id];
  const rnd = random(7775);
  const s = staticArt(group, kit);
  const powder = new T.Color(0xe7f4fd),
    ridge = new T.Color(0x92bad6);
  const floor = surface(58, Math.floor(c.length) + 65, (u, v) => {
    const d = -20 + (c.length + 65) * (1 - v);
    const x = (u - 0.5) * 72;
    const [a, y, z] = base(id, x, d);
    const edge = Math.max(0, Math.abs(x) - 11.5);
    const glint = 0.018 * Math.cos(x * 4.3) + 0.042 * rnd();
    const stripe = Math.abs(x) > 10.9 && Math.abs(x) < 12.8 ? 0.62 : 0;
    return [
      a,
      y - 0.043 + edge * (0.23 + 0.19 * Math.sin(x * 0.41 + d * 0.19) + rnd() * 0.23),
      z,
      powder.clone().lerp(ridge, 0.02 + glint + stripe + edge * 0.004),
    ];
  });
  const surfaceMesh = meshIn(group, floor, new T.MeshLambertMaterial({ vertexColors: true }), 0, 0, 0, false);
  surfaceMesh.receiveShadow = true;
  const basin = meshIn(
    group,
    new T.PlaneGeometry(790, 500),
    new T.MeshLambertMaterial({ color: 0xc1d9e2 }),
    0,
    -1.86,
    -c.length,
    false,
  );
  basin.rotation.x = -Math.PI / 2;
  const lights = [];
  for (const gate of run.gates) {
    const colour = gate.x > 0 ? 0xbc3420 : 0x236575;
    const pair = [];
    for (const side of [-1, 1]) {
      const [x, y, z] = base(id, gate.x + side * c.space, gate.d);
      pair.push(pennant(group, s, x, y, z, colour, side, low));
    }
    lights.push(pair);
  }
  for (const side of [-1, 1]) {
    let last;
    for (let d = -13; d < c.length + 29; d += 4.7) {
      const [x, y, z] = base(id, side * 11.76, d);
      s.rail(0xb44d36, [x, y - 0.22, z], [x, y + 1, z], 0.076);
      s.rail(0xfceacd, [x, y + 0.62, z], [x, y + 0.93, z], 0.082);
      if (last) s.rail(0xd7603b, last, [x, y + 0.8, z], 0.024);
      last = [x, y + 0.8, z];
      for (let i = 0; i < (low ? 2 : 4); i++) {
        const offset = side * (13.5 + rnd() * 17);
        const [tx, ty, tz] = base(id, offset, d + rnd() * 4.7);
        s.place(
          fur && i % 3 === 0 ? "Birch" : i === 0 && !low ? "Spruce" : "Fir",
          tx,
          tz,
          rnd() * Math.PI * 2,
          0.58 + rnd() * 0.7,
          ty + (Math.abs(offset) - 12) * 0.2 - 0.72,
          i < 1,
        );
      }
      s.shape(
        "sphere",
        0xe5f0fc,
        x + side * 0.76,
        y + 0.18,
        z,
        0.8 + rnd(),
        0.33 + rnd() * 0.51,
        1.92,
        0,
        false,
        false,
      );
    }
  }
  const [cx, , cz] = base(id, 0, c.length);
  for (const side of [-1, 1]) {
    s.shape("box", 0x753f28, cx + side * 11.38, 2.57, cz, 0.44, 5.76, 0.45);
    s.place("Silk", cx + side * 9.45, cz, 0, 1.72, 3.41);
    s.place("Distant", cx + side * 11, cz - 18, 0.24 * side, 1, 0);
  }
  s.shape("box", 0x98432c, cx, 5.14, cz, 23.7, 1.54, 0.49);
  sign(group, fur ? "雪坡终点" : "吉克普林 · 终点", cx, 5.15, cz + 0.26, 0, 6.47);
  if (!fur) {
    // A suspended chair line follows the eastern edge of the resort.
    let last = null;
    for (let i = -1; i <= 7; i++) {
      const d = (i * c.length) / 7;
      const [x, y, z] = base(id, 15, d);
      s.rail(0x465366, [x, y - 1, z], [x, y + 8.7, z], 0.16);
      s.rail(0x395464, [x - 3.41, y + 8.41, z], [x + 1, y + 8.41, z], 0.11);
      const p = [x - 3, y + 8.31, z];
      if (last) {
        s.rail(0x2b3743, p, last, 0.033);
        for (const t of [0.31, 0.84]) {
          const [a, b, q] = p.map((v, i) => mix(v, last[i], t));
          s.rail(0x3c4040, [a, b, q], [a, b - 1.41, q], 0.05);
          s.shape("box", 0x234457, a, b - 2.15, q, 1.96, 1.62, 1.68);
          s.shape("box", 0xcd3927, a, b - 2.75, q, 2.02, 0.58, 1.74);
        }
      }
      last = p;
    }
  }
  s.finish();
  const skis = equipment(kit, fur);
  group.add(skis);
  const trace = traces(group, id, previous);
  const look = new T.Vector3();
  const powderCount = low ? 36 : 104,
    sprayBuffer = new Float32Array(powderCount * 3);
  const sprayG = new T.BufferGeometry();
  sprayG.setAttribute("position", new T.BufferAttribute(sprayBuffer, 3));
  const spray = new T.Points(
    sprayG,
    new T.PointsMaterial({
      color: 0xfffefa,
      size: 0.132,
      map: glowTexture(),
      depthWrite: false,
      transparent: true,
      opacity: 0.67,
    }),
  );
  spray.frustumCulled = false;
  group.add(spray);
  function update(cam, player, dt, t, still) {
    const dir = run.phase === "climb" ? -1 : 1;
    const { d, x, v, vx } = run;
    const [a, h, z] = base(id, x, d);
    const slope = Math.atan((snowHeight(id, d + 1) - snowHeight(id, d - 1)) * 0.5);
    const diff = centre(id, d + 1) - centre(id, d) + (dir < 0 ? uphillLane(d + 1) - uphillLane(d) : 0);
    const turn = clamp(vx / 8, -1, 1);
    skis.position.set(a, h, z);
    skis.rotation.set(
      slope * dir,
      dir > 0 ? -Math.atan(diff) - turn * 0.39 : Math.PI - Math.atan(diff),
      0,
      "YXZ",
    );
    player.group.visible = true;
    player.group.position.set(a, h + 0.161, z);
    player.group.quaternion.copy(skis.quaternion);
    player.group.rotateY(Math.PI);
    player.animate(dt, t, dir < 0 ? v : 0, false, turn, true);
    const nextD = d + dir * 5.31;
    const camZ = z + dir * 6.12;
    const height = snowHeight(id, d - 6.12 * dir) + 3.23;
    cam.position.set(a - dir * diff * 5.5 - (still ? 0 : turn * 0.41), height, camZ);
    look.set(centre(id, nextD) + (dir < 0 ? uphillLane(nextD) : x * 0.66), snowHeight(id, nextD) + 0.553, -nextD);
    cam.lookAt(look);
    if (!still) cam.rotateZ(-turn * 0.049);
    trace(run.trace);
    run.gates.forEach((gate, i) => {
      for (const lamp of lights[i])
        lamp.material.color.setHex(gate.hit === null ? 0xffefbd : gate.hit ? 0x66ed97 : 0x7c7e87);
    });
    spray.visible = !still && v > 2.3 && run.phase === "ski";
    if (spray.visible) {
      for (let i = 0; i < powderCount; i++) {
        const f = (t * (1.63 + (i % 5) * 0.1) + i * 0.119) % 1;
        const dx = (i % 2 ? 1 : -1) * (0.19 + f * (0.29 + (i % 7) * 0.081));
        const pz = f * dir * (0.77 + 0.137 * v);
        sprayBuffer[i * 3] = a + dx - f * vx * 0.144;
        sprayBuffer[i * 3 + 1] =
          snowHeight(id, d - pz) +
          0.096 +
          Math.sin(f * Math.PI) * (0.092 + 0.46 * Math.abs(turn)) * (0.42 + (i % 8) * 0.083);
        sprayBuffer[i * 3 + 2] = z + pz;
      }
      sprayG.attributes.position.needsUpdate = true;
    }
  }
  return { group, update };
}
