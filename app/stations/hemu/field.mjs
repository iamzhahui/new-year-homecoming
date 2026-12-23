import * as T from "three";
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
  meshIn(arms, new T.BoxGeometry(0.19, 0.589, 0.094), wool, 0.242, 1.016, 0.614).rotation.x = -0.37;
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
    hat.rotation.z = i ? -0.14 : 0.11;
  }
  shadow(group, 1.34);
  return (look, draft) => {
    group.visible = !!look || !!draft;
    if (!group.visible) return;
    const n = draft?.amount ?? 2;
    body.scale.setScalar(0.18 + Math.min(1, n) * 0.82);
    body.position.y = 0.606 * body.scale.y;
    head.visible = n > 1;
    head.scale.setScalar(Math.max(0.01, n - 1));
    head.position.y = 1.28 + head.scale.y * 0.372;
    arms.visible = n >= 2;
    wool.color.setHex(threads[(draft || look).colour]?.[1] || threads[0][1]);
    hats.forEach((h, i) => (h.visible = i === (draft || look).hat));
  };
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
  function toss(side, to) {
    const from = side ? [22, 1.2, opponent(time)] : [14.1, 1.51, 29];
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
    toss(0, [22, y, z]);
    playerUntil = time + 0.62;
  }
  function dodge() {
    if (duck <= 0) duck = 0.99;
  }
  function update(dt, cam, player, report) {
    field.visible = true;
    if (Math.max(...score) < 3) time += dt;
    duck = Math.max(0, duck - dt);
    if (time >= throwAt) {
      throwAt = time + 4.58;
      toss(1, [14, 1.48, 29]);
    }
    const z = opponent(time);
    rival.group.position.set(22, 0, z);
    rival.animate(dt, time, Math.abs(Math.cos(time * 1.12)) * 1.87, false);
    rival.group.rotation.y = -Math.PI / 2 + 0.48 * Math.cos(time * 1.12);
    player.group.position.set(14, 0, 29);
    player.group.rotation.y = Math.PI / 2;
    player.group.visible = true;
    player.body.position.y = duck ? -0.79 : 0;
    player.body.rotation.x = duck ? 0.27 : 0.042;
    const arm = player.body.getObjectByName("ArmR");
    arm.rotation.x = time < playerUntil ? -(playerUntil - time) * 3.33 : 0;
    cam.position.set(10.13, 3.9, 29);
    cam.lookAt(22, 0.541, 29);
    if (cam.aspect < 0.8) {
      cam.position.set(8.5, 4.35, 29);
      cam.lookAt(22, 0.22, 29);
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
