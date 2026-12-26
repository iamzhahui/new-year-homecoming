import * as T from "three";
import { glowTexture } from "./weather.mjs";
import { staticArt, surface, meshIn, sign } from "./art.mjs";
import { random, clamp, mix, smooth } from "./valley.mjs";
import { skiPair } from "./skis.mjs";
import { grove } from "./forest.mjs";
import { guest } from "./guests.mjs";
import { centre, courses, snowHeight, uphillLane } from "./course.mjs";

function base(id, offset, d) {
  const verge = Math.max(0, Math.abs(offset) - 11.2);
  return [centre(id, d) + offset, snowHeight(id, d) + verge * 0.24, -d];
}
// Anchor the grip in mitten space. Move the other end between powder
// contact and recovery, without stretching the pole as the shoulders swing.
function equipment(id) {
  const skis = skiPair(id),
    fur = id === "fur";
  const poles = (fur ? [1] : [-1, 1]).map((side) => {
    const pole = new T.Group(),
      s = staticArt(pole);
    skis.add(pole);
    s.rail(fur ? 0x96502a : 0x42566c, [0, 0.11, 0], [0, -1.37, 0], fur ? 0.035 : 0.019);
    s.rail(0x492828, [0, 0.127, 0], [0, -0.115, 0], 0.042);
    for (const h of [0.104, -0.103, -0.993])
      s.rail(0xebb559, [0, h + 0.022, 0], [0, h, 0], h < -0.5 ? 0.037 : 0.044);
    if (!fur) s.shape("sphere", 0xe5ac49, 0, -1.286, 0, 0.072, 0.023, 0.072);
    s.finish();
    return { side, pole };
  });
  const axis = new T.Vector3(0, -1, 0),
    aim = new T.Vector3(),
    raised = new T.Vector3();
  function plant(player, run, finish, t, grips) {
    const climb = run.phase === "climb";
    const pressure = climb ? Math.sin((run.brace / 0.34) * Math.PI) * 0.64 : 0;
    for (const { side, pole } of poles) {
      const hand = side === 1 ? player.skeleton.ArmL : player.skeleton.ArmR;
      if (climb) hand.rotation.x -= pressure;
      if (finish) hand.rotation.z -= side * finish * (1.46 + 0.148 * Math.sin(t * 6.68));
      const p = pole.position;
      if (grips) {
        p.copy(grips[side === 1 ? 1 : 0].position);
        p.x -= side * 0.034;
        p.y += 0.041;
        p.z -= 0.064;
      } else {
        p.set(-side * 0.122, -0.466, 0.08);
        hand.localToWorld(p);
        skis.worldToLocal(p);
      }
      const h = clamp(p.y - 0.057 + pressure * 0.24, 0.12, 1.351);
      aim.set(side * 0.19, -h, Math.sqrt(Math.max(0.01, 1.37 * 1.37 - 0.036 - h * h)));
      aim.lerp(raised.set(side * 0.21, -0.64, 0.736), finish);
      pole.quaternion.setFromUnitVectors(axis, aim.normalize());
    }
  }
  return { skis, plant };
}

function skiLift(group, s, id) {
  // Cars ride between real tower attachment points, not the terrain below.
  const stops = [];
  const c = courses[id];
  for (let i = -1; i <= 8; i++) {
    const [x, y, z] = base(id, 15, (i * c.length) / 7);
    s.rail(0x465366, [x, y - 1, z], [x, y + 8.73, z], 0.157);
    s.rail(0x395464, [x - 3.41, y + 8.41, z], [x + 1, y + 8.41, z], 0.108);
    s.rail(0x395464, [x - 2.472, y + 8.41, z], [x, y + 6.64, z], 0.091);
    const point = new T.Vector3(x - 3, y + 8.31, z);
    if (stops.length) s.rail(0x2b3743, point.toArray(), stops.at(-1).toArray(), 0.035);
    stops.push(point);
  }
  const cabin = new T.Group(),
    build = staticArt(cabin);
  build.rail(0x555259, [0, 0, 0], [0, -1.324, 0], 0.063);
  for (const side of [-1, 1]) {
    build.rail(0x393c46, [0, -0.515, 0], [side * 0.714, -1.362, 0], 0.048);
    for (const k of [-1, 1])
      build.rail(0xd8bd8f, [side * 0.898, -1.434, k * 0.748], [side * 0.846, -2.351, k * 0.69], 0.047);
  }
  build.shape("box", 0x243850, 0, -2.01, 0, 1.76, 1.19, 1.45);
  build.shape("box", 0x86b7c5, 0, -1.764, 0, 1.79, 0.06, 1.471);
  build.shape("box", 0xdd4025, 0, -1.432, 0, 2.01, 0.225, 1.76);
  build.shape("sphere", 0xf9f8ff, 0, -1.328, 0, 1.036, 0.152, 0.928);
  build.shape("box", 0xf7b66a, 0, -2.369, 0, 1.906, 0.094, 1.653, 0, true);
  build.shape("box", 0xc43425, 0, -2.704, 0, 1.905, 0.609, 1.646);
  build.shape("box", 0x2f3543, 0, -3.041, 0, 1.685, 0.122, 1.539);
  build.finish();
  const cars = Array.from({ length: 18 }, (_, i) => {
    const car = i ? cabin.clone() : cabin;
    group.add(car);
    return car;
  });
  return (t, z) => {
    for (let i = 0; i < cars.length; i++) {
      const k = (i * 0.5 + 9.31 - ((t * 0.09) % 9)) % 9,
        span = Math.floor(k);
      const car = cars[i];
      car.position.lerpVectors(stops[span], stops[span + 1], k - span);
      car.visible = Math.abs(z - car.position.z) < 135;
      car.rotation.z = Math.sin(t * 0.78 + i) * 0.027;
    }
  };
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
  const trees = [];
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
        trees.push([
          tx,
          tz,
          fur && i % 3 === 0 ? "birch" : "fir",
          0.636 + rnd() * 0.56,
          rnd() * Math.PI * 2,
          ty + (Math.abs(offset) - 12) * 0.2 - 0.73,
        ]);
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
    s.shape("box", 0x753f28, cx + side * 11.38, 3.57, cz, 0.44, 7.76, 0.45);
    s.place("Silk", cx + side * 9.45, cz, 0, 1.72, 5.41);
    s.place("Distant", cx + side * 11, cz - 18, 0.24 * side, 1, 0);
  }
  s.shape("box", 0x813726, cx, 7.14, cz, 23.7, 1.54, 0.49);
  for (const k of [-1, 1]) {
    s.shape("box", 0xd19951, cx, 7.14 + k * 0.641, cz, 23.72, 0.049, 0.523);
    for (let i = 4; i <= 10; i++) {
      const a = cx + k * (i + 0.48);
      for (const l of [-1, 1])
        for (const v of [-1, 1]) {
          const px = cz + l * 0.257;
          s.rail(0xfbd28b, [a - 0.32, 7.14, px], [a, 7.14 + v * 0.415, px], 0.038);
          s.rail(0xfbd28b, [a + 0.32, 7.14, px], [a, 7.14 + v * 0.415, px], 0.038);
        }
    }
  }
  sign(group, "禾木过大年", cx, 7.15, cz - 0.277, Math.PI, 6.47);
  sign(group, fur ? "雪坡终点" : "吉克普林 · 终点", cx, 7.15, cz + 0.26, 0, 6.47);
  const lift = fur ? null : skiLift(group, s, id);
  // A crown of lamps is visible from either side of the finish arch.
  for (let i = -9; i <= 9; i++) {
    const x = cx + i * 1.16;
    s.shape("sphere", i % 2 ? 0xffcd6a : 0xff7a3d, x, 6.29, cz, 0.118, 0.12, 0.12, 0, true);
    s.shape("sphere", 0xf2f7ff, x, 7.902, cz, 0.821, 0.167, 0.389);
  }
  s.finish();
  const { update: treesByCamera } = grove(group, kit, trees);
  const { skis, plant } = equipment(id);
  const friends = [-1, 1].map((k) => guest(group, kit, k < 0 ? 0 : 1));
  let victory = 0;
  const lantern = new T.PointLight(0xffde9a, 0, 5.18);
  group.add(skis, lantern);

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
  function update(cam, player, dt, t, still, pov, brake) {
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
    const finished = run.phase === "finish";
    if (finished) {
      victory = still ? 1.8 : Math.min(1.8, victory + dt);
    }
    const celebrate = smooth(0.09, 0.861, victory);
    const grips = !finished && pov?.ski(skis, run, turn, still, brake);
    plant(player, run, celebrate, still ? 0 : t, grips);
    const nextD = d + dir * 5.31;
    const camZ = z + dir * 6.12;
    const height = snowHeight(id, d - 6.12 * dir) + 3.23;
    cam.position.set(a - dir * diff * 5.5 - (still ? 0 : turn * 0.41), height, camZ);
    look.set(centre(id, nextD) + (dir < 0 ? uphillLane(nextD) : x * 0.66), snowHeight(id, nextD) + 0.553, -nextD);
    cam.lookAt(look);
    if (!still) cam.rotateZ(-turn * 0.049);
    lift?.(still ? 0 : t, z);
    if (finished) {
      // Settle beyond the arch before swinging around the winning skier.
      const k = smooth(0.015, 1.46, victory);
      const angle = k * Math.PI;
      const end = clamp(x, -7.8, 7.8);
      skis.position.set(cx + mix(x, end, k), h, z - 3.91 * k);
      skis.rotation.x *= 1 - k;
      skis.rotation.y *= 1 - k;
      player.group.quaternion.copy(skis.quaternion);
      player.group.rotateY(Math.PI);
      player.group.position.copy(skis.position);
      player.group.position.y += 0.161;
      const radius = mix(6.12, cam.aspect < 0.725 ? 7.65 : 4.72, k);
      const side = end > 0 ? -1 : 1;
      cam.position.set(
        skis.position.x + side * Math.sin(angle) * radius,
        mix(height, 1.654, k) + Math.sin(angle) * 0.82,
        skis.position.z + Math.cos(angle) * radius,
      );
      look.lerp(skis.position, k);
      look.y += 1.061 * k;
      cam.lookAt(look);
      lantern.position.copy(skis.position);
      lantern.position.y += 2.431;
      lantern.position.z -= 1.671;
      lantern.intensity = 5.14 * k;
    }
    friends.forEach((friend, i) => {
      const sign = i ? 1 : -1;
      friend.root.position.set(mix(cx + sign * 3.12, skis.position.x + sign * 1.571, celebrate), 0, cz - 3.416);
      friend.root.rotation.y = finished ? Math.PI + sign * 0.315 : sign * -0.861;
      if (z - cz < 44)
        friend.update(dt, still ? 0 : t, {
          wave: finished ? 1 : 0,
          walking: finished && celebrate < 1 ? 0.72 : 0,
        });
    });
    treesByCamera(pov?.camera ?? cam, low);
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
