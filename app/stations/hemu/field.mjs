import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { meshIn, staticArt } from "./art.mjs";
import { shadow, threads, walker } from "./figures.mjs";
import { clamp, mix } from "./valley.mjs";

export function makeSnowman(root, kit) {
  const group = new T.Group();
  root.add(group);
  group.position.set(15.85, 0.02, 25.1);
  group.rotation.y = -0.31;
  const snow = new T.MeshLambertMaterial({ color: 0xf7fcff });
  const wool = new T.MeshLambertMaterial({ color: 0xbe3b30 });
  const black = new T.MeshLambertMaterial({ color: 0x233442 });
  const body = meshIn(group, new T.SphereGeometry(0.754, 28, 18), snow, 0, 0.606, 0);
  const head = meshIn(group, new T.SphereGeometry(0.51, 24, 16), snow, 0, 1.652, 0);
  const arms = new T.Group();
  group.add(arms);
  const branch = staticArt(arms, kit);
  for (const side of [-1, 1]) {
    branch.rail(0x643623, [side * 0.48, 0.81, 0], [side * 1.17, 1.37, 0.05], 0.036);
    branch.rail(0x643623, [side * 0.941, 1.186, 0.03], [side * 1.26, 1.178, 0.084], 0.022);
    meshIn(arms, new T.SphereGeometry(0.051, 10, 8), black, side * 0.16, 1.699, 0.48);
    branch.shape("sphere", 0xe6a693, side * 0.276, 1.594, 0.424, 0.088, 0.042, 0.02);
  }
  for (let i = -2; i <= 2; i++) {
    branch.shape("sphere", 0x253443, i * 0.064, 1.412 + 0.014 * i * i, 0.463, 0.026, 0.026, 0.026);
  }
  for (const y of [0.44, 0.72, 0.97])
    branch.shape("sphere", 0x203136, 0, y, 0.748 - Math.abs(0.64 - y) * 0.162, 0.054, 0.054, 0.054);
  branch.finish();
  const carrot = meshIn(
    arms,
    new T.ConeGeometry(0.082, 0.4, 10),
    new T.MeshLambertMaterial({ color: 0xff7831 }),
    0,
    1.572,
    0.672,
  );
  carrot.rotation.x = Math.PI / 2 - 0.082;
  const scarf = meshIn(arms, new T.TorusGeometry(0.452, 0.135, 10, 32), wool, 0, 1.283, 0);
  scarf.rotation.x = Math.PI / 2;
  meshIn(arms, new RoundedBoxGeometry(0.19, 0.589, 0.094, 3, 0.029), wool, 0.242, 1.016, 0.614).rotation.x =
    -0.37;
  const trim = new T.MeshLambertMaterial({ color: 0xffda88 });
  const embroidery = staticArt(arms, kit);
  for (const y of [1.219, 1.334]) {
    meshIn(arms, new T.TorusGeometry(0.579, 0.011, 5, 44), trim, 0, y, 0).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 17; i++) {
    const a = (Math.PI * 2 * i) / 17;
    embroidery.shape("sphere", 0xfff2b4, Math.sin(a) * 0.587, 1.279, Math.cos(a) * 0.587, 0.029, 0.029, 0.028);
  }
  for (let j = -2; j <= 2; j++) {
    embroidery.rail(
      0xffbe66,
      [0.242 + j * 0.033, 0.754, 0.729],
      [0.241 + j * 0.04, 0.64 + 0.02 * (j % 2), 0.769],
      0.013,
    );
  }
  for (const y of [0.779, 0.844])
    embroidery.shape("box", 0xffd28c, 0.242, y, 0.768 - (y - 0.779) * 0.355, 0.194, 0.029, 0.018);
  for (const side of [-1, 1]) {
    embroidery.shape("sphere", 0xfffbde, side * 0.148, 1.712, 0.529, 0.015, 0.016, 0.017);
  }
  embroidery.finish();
  // The longer wool tail swings across the shorter one, with its own tassels.
  const tail = new T.Group(),
    fringe = new T.Group(),
    loop = new T.Group(),
    knot = new T.Group();
  arms.add(tail, loop, knot);

  loop.position.set(0.221, 1.164, 0.635);
  knot.position.copy(loop.position);
  knot.position.z = 0.716;
  tail.add(fringe);
  fringe.position.set(0, -0.713, 0.058);
  function drape(pull = 1, fall = 1, clock = 0) {
    const resting = 0.478 + 0.059 * Math.sin(clock * 1.855);
    const wrap = (-1.368 + 0.077 * Math.cos(clock * 2.447)) * (1 - pull) + 1.278 * pull;
    tail.rotation.z = mix(wrap, resting, fall);
    tail.rotation.x = mix(-0.365 - 0.163 * Math.sin(pull * Math.PI), 0.069, fall);
    tail.position.set(
      mix(-0.09, 0.217, fall),
      mix(1.281, 1.184, fall),
      mix(0.592 + 0.23 * Math.sin(pull * Math.PI), 0.686, fall),
    );
    knot.scale.setScalar(0.04 + 0.96 * clamp((pull - 0.73) / 0.27, 0, 1));
  }
  drape();
  const panel = meshIn(tail, new RoundedBoxGeometry(0.214, 0.741, 0.086, 3, 0.035), wool, 0, -0.372, 0);
  panel.rotation.z = 0.012;
  for (const y of [-0.573, -0.674]) meshIn(tail, new T.BoxGeometry(0.213, 0.037, 0.014), trim, 0.004, y, 0.044);
  meshIn(knot, new T.SphereGeometry(0.141, 16, 10), wool, 0, 0, 0).scale.set(1, 0.84, 0.76);
  meshIn(knot, new T.TorusGeometry(0.09, 0.022, 7, 19), trim, 0, 0, 0.065);
  const fringes = staticArt(tail, kit);
  for (let k = -2; k <= 2; k++)
    fringes.rail(
      0xffd693,
      [k * 0.04, -0.734, 0.028],
      [k * 0.046, -0.833 - 0.021 * Math.cos(k * 2), 0.044],
      0.014,
    );
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    fringes.shape(
      "sphere",
      0xffebaf,
      0.058 * Math.sin(a),
      -0.401 + 0.058 * Math.cos(a),
      0.046,
      0.025,
      0.025,
      0.012,
    );
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 9; k++)
      fringes.shape("box", 0xf5b861, side * 0.078, -0.096 - k * 0.055, 0.044, 0.01, 0.033, 0.007);
  }
  fringes.finish();
  const hats = [];
  for (let i = 0; i < 2; i++) {
    const hat = new T.Group();
    hats.push(hat);
    arms.add(hat);
    hat.position.y = 1.981;
    meshIn(
      hat,
      new T.CylinderGeometry(i ? 0.37 : 0.42, i ? 0.411 : 0.47, 0.41, 24),
      i ? black : wool,
      0,
      0.127,
      0,
    );
    meshIn(hat, new T.CylinderGeometry(i ? 0.558 : 0.5, i ? 0.559 : 0.5, 0.093, 24), i ? black : wool);
    if (i) meshIn(hat, new T.CylinderGeometry(0.418, 0.424, 0.109, 24), wool, 0, 0.097, 0);
    else meshIn(hat, new T.SphereGeometry(0.125, 12, 9), snow, 0, 0.391, 0);
    const weave = staticArt(hat, kit);
    for (let k = 0; k < 26; k++) {
      const a = (k * Math.PI * 2) / 26;
      const radius = i ? 0.429 : 0.49;
      weave.shape(
        "sphere",
        0xf5cd8a,
        radius * Math.cos(a),
        i ? 0.093 : 0,
        radius * Math.sin(a),
        0.018,
        0.025,
        0.018,
      );
    }
    if (!i) {
      for (let j = 0; j < 12; j++) {
        const a = (Math.PI * j) / 6;
        weave.shape(
          "sphere",
          0xf2fbff,
          0.094 * Math.cos(a),
          0.408 + 0.044 * Math.sin(j * 2),
          0.094 * Math.sin(a),
          0.075,
          0.07,
          0.079,
        );
      }
      for (let k = 0; k < 24; k++) {
        const a = (k * Math.PI) / 12;
        weave.rail(
          0xffe7a8,
          [0.459 * Math.cos(a - 0.058), 0.11, 0.459 * Math.sin(a - 0.058)],
          [0.44 * Math.cos(a + 0.05), 0.212, 0.44 * Math.sin(a + 0.05)],
          0.013,
        );
      }
    } else {
      for (let k = 0; k < 3; k++)
        weave.shape(
          "sphere",
          0xdc4026,
          -0.208 + 0.055 * k,
          0.157 + 0.051 * Math.sin(k * 2),
          0.389,
          0.06,
          0.06,
          0.059,
        );
    }
    weave.finish();
    hat.rotation.z = i ? -0.14 : 0.11;
  }
  const footprint = shadow(group, 1.34);
  function dress(look) {
    wool.color.setHex(threads[look.colour]?.[1] || threads[0][1]);
    hats.forEach((h, i) => (h.visible = i === look.hat));
  }
  function show(look) {
    group.visible = !!look;
    if (look) dress(look);
  }
  return { group, body, head, arms, hats, tail, loop, fringe, drape, footprint, show, dress };
}

// A snowball flies to the vertical plane through the other player. Aim slightly
// ahead of a moving target. Snow cover is a short move, with no penalty for a miss.
export function snowFight(root, kit, audio) {
  const field = new T.Group();
  const rival = walker(kit, { parka: 0x58405e, wool: 0x357a73 });
  rival.group.scale.setScalar(0.91);
  rival.group.rotation.y = -Math.PI / 2;
  field.add(rival.group);
  root.add(field);
  const snow = new T.MeshLambertMaterial({ color: 0xffffff });
  const balls = Array.from({ length: 2 }, () => meshIn(field, new T.SphereGeometry(0.172, 12, 10), snow));
  const release = new T.Vector3();
  const barrier = meshIn(field, new T.SphereGeometry(1, 18, 14), snow, 14.85, 0.08, 29);
  barrier.scale.set(0.44, 0.741, 0.93);
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(1, 0, 0), -22);
  let time = 0,
    shots = [],
    score = [0, 0],
    duck = 0,
    throwAt = 3.6,
    playerUntil = 0,
    last = "";
  let status = "aim",
    hintTime = 0,
    hit = 0;
  function reset() {
    time = 0;
    shots = [];
    score = [0, 0];
    duck = 0;
    throwAt = 3.6;
    playerUntil = 0;
    status = "aim";
    hintTime = 0;
    hit = 0;
    last = "";
    field.visible = false;
    for (const b of balls) b.visible = false;
  }
  const opponent = (t) => 29 + 2.27 * Math.sin(t * 1.12);
  function toss(side, to, fromHand = false) {
    const from = side ? [22, 1.2, opponent(time)] : fromHand ? balls[0].position.toArray() : [14.1, 1.51, 29];
    shots.push({ side, to, from, born: time, duration: side ? 0.96 : 0.48 });
    audio.cue("throw");
  }
  function shoot(cam, point) {
    if (Math.max(...score) >= 3 || time < playerUntil || duck > 0) return;
    let z = opponent(time + 0.34),
      y = 1.15;
    if (point) {
      ray.setFromCamera(point, cam);
      const p = ray.ray.intersectPlane(plane, new T.Vector3());
      if (!p) return;
      z = clamp(p.z, 24, 34);
      y = clamp(p.y, 0.12, 3);
    }
    toss(0, [22, y, z], balls[0].visible);
    playerUntil = time + 0.62;
  }
  function dodge() {
    if (duck <= 0) duck = 0.99;
  }
  function update(dt, cam, player, report, pov, still) {
    field.visible = true;
    const ended = Math.max(...score) >= 3;
    if (!ended) time += dt;
    else {
      shots = [];
      balls.forEach((b) => (b.visible = false));
    }
    duck = Math.max(0, duck - dt);
    if (!ended && time >= throwAt) {
      throwAt = time + 4.58;
      toss(1, [14, 1.48, 29]);
    }
    const z = opponent(time);
    rival.group.position.set(22, 0, z);
    rival.animate(dt, time, Math.abs(Math.cos(time * 1.12)) * 1.87, false);
    rival.group.rotation.y = -Math.PI / 2 + 0.48 * Math.cos(time * 1.12);
    const windup = throwAt - time;
    if (ended) rival.body.getObjectByName("ArmR").rotation.z = 2.21;
    else if (windup < 0.91) rival.body.getObjectByName("ArmR").rotation.x = -(0.91 - windup) * 2.51;
    else if (windup > 4.16) rival.body.getObjectByName("ArmR").rotation.x = -(windup - 4.16) * 2.56;
    player.group.position.set(14, 0, 29);
    player.group.rotation.y = Math.PI / 2;
    player.group.visible = true;
    player.horse.visible = false;
    player.body.position.y = duck ? -0.79 : 0;
    player.body.rotation.x = duck ? 0.27 : 0.042;
    const arm = player.body.getObjectByName("ArmR");
    arm.rotation.x = ended ? -1.42 : time < playerUntil ? -(playerUntil - time) * 3.33 : 0;
    cam.position.set(9.235, 3.78, 29);
    cam.lookAt(22, 0.541, 29);
    if (cam.aspect < 0.8) {
      cam.position.set(8.5, 4.35, 29);
      cam.lookAt(22, 0.22, 29);
    }
    const remaining = Math.max(0, playerUntil - time);
    balls[0].visible = false;
    if (!ended && pov) {
      pov.fight(duck, remaining, still, release);
      if (!remaining && !duck) {
        balls[0].scale.setScalar(0.54);
        balls[0].position.copy(release);
        balls[0].visible = true;
      }
    }
    const incoming = throwAt - time < 1.14 || shots.some((s) => s.side);
    shots = shots.filter(({ side, to, from, born, duration }) => {
      const u = clamp((time - born) / duration, 0, 1),
        b = balls[side];
      b.position.set(
        mix(from[0], to[0], u),
        mix(from[1], to[1], u) + 4 * u * (1 - u) * (side ? 1.62 : 1.17),
        mix(from[2], to[2], u),
      );
      // A palm-sized ball at arm's length. Keep distant throws legible.
      b.scale.setScalar(pov ? 0.54 + 0.46 * clamp((b.position.x - 15) / 2.4, 0, 1) : 1);
      b.visible = u < 1;
      if (u < 1) return true;
      const landed = side ? !duck : Math.abs(z - to[2]) < 0.89 && to[1] < 2.19;
      if (landed) score[side]++;
      hit = side;
      hintTime = time + 0.75;
      status = landed ? "hit" : "miss";
      audio.cue(landed ? "bell" : "snow");
      return false;
    });
    const key = [...score, incoming, duck > 0, status, hintTime > time, hit].join(":");
    if (key !== last) {
      last = key;
      report({ score: [...score], incoming, duck: duck > 0, status: hintTime > time ? status : "aim", hit });
    }
  }
  reset();
  return { update, reset, shoot, dodge };
}
