import * as T from "three";
import { staticArt, meshIn } from "./art.mjs";
import { shadow, threads, horseColours } from "./figures.mjs";
import { ground, distance, byId, onBridge, boxes, buildings, insideBox } from "./valley.mjs";
import { glows } from "./weather.mjs";
import { advancePost, pose, deliveries, depart, drawbar, giveParcel, newPost, sample, total } from "./post.mjs";
import { turn } from "./journey.mjs";

const timber = 0x804630,
  birch = 0xd9a86b,
  scarlet = 0xb62d1d,
  brass = 0xeab742;
function carriage(root, kit) {
  const group = new T.Group();
  root.add(group);
  const s = staticArt(group, kit);
  const { rail, shape } = s;
  const box = (c, ...rest) => shape("box", c, ...rest);
  for (const side of [-1, 1]) {
    const x = 0.63 * side;
    // Bent runners, braces, sides, and shafts ending at the horse's collar.
    box(timber, x, 0.089, -0.22, 0.13, 0.119, 2.08);
    box(0x394554, x, 0.028, -0.22, 0.122, 0.033, 2.05);
    let last = [x, 0.086, 0.79];
    for (let i = 1; i <= 9; i++) {
      const a = i * 0.205;
      const p = [x, 0.086 + 0.39 * (1 - Math.cos(a)), 0.79 + 0.46 * Math.sin(a)];
      rail(timber, last, p, 0.066);
      last = p;
    }
    for (const z of [-0.96, 0.012, 0.705]) {
      rail(birch, [x, 0.091, z], [x, 0.459, z + 0.164], 0.06);
      rail(timber, [x, 0.43, z], [x, 0.88, z], 0.048);
      shape("sphere", brass, x, 0.91, z, 0.07, 0.07, 0.07);
    }
    box(scarlet, x, 0.627, -0.135, 0.073, 0.275, 1.768);
    for (const y of [0.53, 0.73, 0.87]) box(birch, x, y, -0.135, 0.087, 0.033, 1.84);
    rail(birch, [x, 0.44, 0.5], [x, 0.957, 3.68], 0.046);
    rail(0x653e33, [x, 0.908, 3.25], [x, 1.084, 3.26], 0.062);
    rail(0x472717, [x, 1.079, 3.26], [side * 0.31, 1.38, 3.26], 0.035);
    rail(0x483433, [side * 0.3, 1.03, 0.4], [side * 0.28, 1.79, 4.365], 0.014);
    rail(timber, [x, 0.74, -0.938], [x, 1.37, -0.938], 0.033);
    s.place("Silk", x, -0.938, 0, 0.54, 1.29);
  }
  for (let i = 0; i < 9; i++) box(i % 2 ? birch : 0xb8804b, 0, 0.397, -1.067 + i * 0.239, 1.46, 0.081, 0.226);
  box(timber, 0, 0.571, 0.045, 1.26, 0.307, 0.719);
  box(0x7f331e, 0, 0.684, -0.99, 1.31, 0.55, 0.08);
  box(birch, 0, 0.95, -0.99, 1.41, 0.066, 0.105);
  for (const x of [-0.42, 0, 0.42]) {
    const z = -1.041;
    for (const k of [-1, 1])
      for (const dir of [-1, 1]) rail(brass, [x + k * 0.123, 0.674, z], [x, 0.674 + dir * 0.124, z], 0.017);
    shape("sphere", 0xffedbc, x, 0.675, z, 0.044, 0.044, 0.02);
  }
  s.finish();
  const fabric = new T.MeshLambertMaterial({ color: scarlet });
  meshIn(group, new T.BoxGeometry(1.159, 0.094, 0.717), fabric, 0, 0.752, 0.047);
  const parcels = [0x3c878b, 0x943c33, 0x9c5931].map((colour, i) => {
    const gift = new T.Group(),
      pack = staticArt(gift, kit);
    gift.position.set(0.37 * (i - 1), 0.828, -0.693);
    pack.shape("box", colour, 0, 0, 0, 0.34, 0.42, 0.439);
    pack.shape("box", brass, 0, 0, 0, 0.06, 0.432, 0.446);
    pack.shape("box", brass, 0, 0, 0, 0.344, 0.432, 0.05);
    pack.shape("sphere", brass, 0, 0.24, 0, 0.073, 0.061, 0.058);
    pack.finish();
    group.add(gift);
    return gift;
  });
  shadow(group, 1.55);
  const shade = shadow(group, 1.43);
  shade.position.z = drawbar;
  shade.scale.set(0.83, 1.94, 1);
  const glow = glows(
    group,
    [
      [-0.63, 1.287, -0.94],
      [0.63, 1.287, -0.94],
    ],
    1.64,
    0xff9b42,
  );
  group.traverse((o) => {
    o.castShadow = false;
  });
  group.visible = false;
  return { group, fabric, glow, parcels };
}

// Expose the two grooves behind the runners as the sleigh advances.
// Bridges are timber; the tracks stop at each bank and resume on snow.
function grooves(root) {
  const coords = [],
    idx = [],
    count = [];
  const spacing = 0.21;
  for (let i = 0; i * spacing <= total; i++) {
    const d = i * spacing,
      p = sample(d),
      ahead = sample(d + 0.1);
    const a = Math.atan2(ahead[0] - p[0], ahead[1] - p[1]);
    const emit = i > 0 && !onBridge(...p) && !onBridge(...sample(d - spacing));
    for (const side of [-1, 1]) {
      const base = coords.length / 3;
      for (const w of [-0.048, 0.048]) {
        const x = p[0] + Math.cos(a) * (side * 0.63 + w),
          z = p[1] - Math.sin(a) * (side * 0.63 + w);
        coords.push(x, ground(x, z) + 0.019, z);
      }
      if (emit) idx.push(base - 4, base - 3, base, base - 3, base + 1, base);
    }
    count.push(idx.length);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  geo.setIndex(idx);
  geo.setDrawRange(0, 0);
  meshIn(
    root,
    geo,
    new T.MeshBasicMaterial({
      color: 0x66849e,
      depthWrite: false,
      transparent: true,
      opacity: 0.42,
      side: T.DoubleSide,
    }),
    0,
    0,
    0,
    false,
  );
  return (d) => geo.setDrawRange(0, count[Math.max(0, Math.floor((d - drawbar - 0.93) / spacing))]);
}

function doorstepLights(root, kit) {
  return deliveries.map(({ place }) => {
    const [x, z] = byId[place].pos,
      h = ground(x, z);
    const group = new T.Group(),
      s = staticArt(group, kit);
    group.position.set(x, h, z - 3.13);
    const glow = [];
    for (let i = -3; i <= 3; i++) {
      const y = 4.41 + i * i * 0.042;
      if (i !== 3)
        s.rail(timber, [i * 0.815, y + 0.21, 0], [(i + 1) * 0.815, 4.62 + (i + 1) * (i + 1) * 0.042, 0], 0.022);
      if (Math.abs(i) === 3) s.rail(timber, [i * 0.815, -0.07, 0], [i * 0.815, y + 0.28, 0], 0.052);
      s.place("Silk", i * 0.815, 0, 0, 0.54, y);
      glow.push([i * 0.815, y, 0.13]);
    }
    s.finish();
    const halo = glows(group, glow, 1.8, 0xffb43c);
    group.visible = false;
    root.add(group);
    return { group, halo, place };
  });
}
export function sleigh(root, kit, player, audio) {
  const cart = carriage(root, kit),
    lights = doorstepLights(root, kit);
  let expose;
  const arm = player.body.getObjectByName("ArmR");
  const aim = new T.Vector3(),
    look = new T.Vector3(),
    eye = new T.Vector3(),
    to = new T.Vector3();
  let run,
    report,
    previous = "",
    first = true,
    bellAt = 0,
    orbit = 0,
    glance = 0;
  function start(horse, notify) {
    expose ??= grooves(root);
    report = notify;
    run = newPost();
    previous = "";
    first = true;
    orbit = glance = 0;
    bellAt = run.d + 4;
    player.hair.set(horseColours[horse.index][1]);
    player.saddle.set(threads[horse.blanket][1]);
    cart.fabric.color.set(threads[horse.blanket][1]);
    cart.group.visible = true;
    audio.cue("bell");
  }
  function stop() {
    run = report = null;
    cart.group.visible = false;
    player.horse.position.set(0, 0, 0);
    player.horse.rotation.y = 0;
    player.body.position.set(0, 0, 0);
  }
  function action(kind, value) {
    if (!run) return;
    switch (kind) {
      case "fast":
        run.swift = !run.swift;
        break;
      case "pause":
        run.paused = !run.paused;
        break;
      case "offer":
        if (!giveParcel(run, value)) audio.cue("snow");
        else audio.cue(run.phase === "finish" ? "win" : "bell");
        break;
      case "depart":
        depart(run);
        break;
      case "view":
        orbit = value;
        break;
      case "ring":
        audio.cue("bell");
        break;
    }
  }
  function advance(dt, j) {
    if (!run) return;
    advancePost(run, dt);
    expose(run.d);
    const p = pose(run.d);
    j.pos = p.cart;
    j.heading = j.yaw = Math.PI - p.yaw;
    j.moving = run.paused ? 0 : run.speed;
    if (run.d > bellAt) {
      audio.cue("bell");
      bellAt = run.d + 16;
    }
    const remain = Math.ceil(deliveries[run.index].metre - run.d);
    const key = [run.index, run.phase, remain, run.swift, run.paused, run.wrong, orbit].join("-");
    if (key !== previous) {
      previous = key;
      report({ ...run, deliveries: [...run.deliveries], remain, orbit });
    }
    return p;
  }
  function frame(cam, dt, t, p, saved, still, pov) {
    for (const { place, group, halo } of lights) {
      group.visible = saved?.includes(place) || !!run?.deliveries.includes(place);
      halo.opacity = 0.57 + (still ? 0 : 0.07 * Math.sin(t * 2));
    }
    if (!run) return;
    const { cart: pos, horse, yaw, horseYaw } = p;
    const [x, z] = pos,
      y = ground(x, z),
      h = ground(...horse);
    const span = distance(pos, horse);
    cart.group.position.set(x, y, z);
    cart.group.rotation.y = yaw;
    cart.glow.opacity = 0.63;
    cart.parcels.forEach((gift, i) => (gift.visible = i >= run.deliveries.length));
    player.group.visible = true;
    player.horse.position.z = span;
    player.horse.position.y += h - y;
    player.horse.rotation.y = turn(yaw, horseYaw);
    player.body.position.set(0, 0.042, 0.147);
    player.body.rotation.x = -0.047;
    if (run.phase === "thanks" || run.phase === "finish") {
      arm.rotation.x = -2.14;
      arm.rotation.z = 0.25 + (still ? 0 : 0.17 * Math.sin(t * 7.6));
    }
    const moving = run.phase === "ride";
    glance += (orbit - glance) * (still ? 1 : 1 - Math.exp(-dt * 7.4));
    if (moving) pov?.drive(cart.group, glance);
    const mobile = cam.aspect < 0.8;
    // Follow from behind on the trail. At the stoop, frame the host and doorway.
    const angle = yaw + orbit;
    const zoom = moving ? 1 : Math.min(1, cam.aspect / (run.index === 2 ? 0.624 : 0.665));
    if (Math.abs(cam.zoom - zoom) > 0.001) {
      cam.zoom += (zoom - cam.zoom) * (1 - Math.exp(-dt * 5.9));
      cam.updateProjectionMatrix();
    }
    let gap = mobile ? 5.46 : 6.93;
    if (moving) {
      for (let r = 1.5; r <= gap; r += 0.24) {
        const u = x - Math.sin(angle) * r,
          v = z - Math.cos(angle) * r;
        if (boxes.some((b, i) => i < buildings.length && insideBox(u, v, b, 0.93))) {
          gap = Math.max(1.35, r - 0.35);
          break;
        }
      }
      to.set(x - Math.sin(angle) * gap, y + 3.09, z - Math.cos(angle) * gap);
      look.set(x + Math.sin(angle) * 2.6, y + 1.21, z + Math.cos(angle) * 2.6);
    } else {
      const [a, b] = byId[deliveries[run.index].place].pos;
      const [dx, dz, aimX] = [
        [1.84, 11.82, 0.52],
        [-3.03, 10.36, -0.65],
        [6.69, 3.55, -0.42],
      ][run.index];
      const radius = mobile ? 1 : 0.84;
      to.set(a + dx * radius, y + (mobile ? 4.13 : 3.45), b + dz * radius);
      look.set(
        a + aimX + (mobile ? 0 : 1.38),
        y + (mobile ? 0.21 : 1.35),
        b - 1.14 - (!mobile && run.index === 2 ? 1.47 : 0),
      );
    }
    const blend = first ? 1 : 1 - Math.exp(-dt * (moving ? 6.1 : 4.7));
    eye.lerp(to, blend);
    aim.lerp(look, blend);
    cam.position.copy(eye);
    cam.lookAt(aim);
    first = false;
  }
  return {
    start,
    stop,
    action,
    advance,
    frame,
    get active() {
      return !!run;
    },
    get moving() {
      return run?.phase === "ride" && !run.paused;
    },
  };
}
