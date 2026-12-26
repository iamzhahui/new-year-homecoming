import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  activeIndex,
  advance,
  balance,
  chapters,
  dayKey,
  inTime,
  ledger,
  purchase,
  replay,
  ribbons,
  shows,
  sweepDirection,
  todayTask,
} from "../app/lake-quests.mjs";
import { lamps, radius, newRun, bearing, row, earned } from "../app/lake-regatta.mjs";
import { guidedPath } from "../app/lake-guides.mjs";
import {
  landing,
  blossoms,
  cruises,
  yieldCourse,
  dragonCourse,
  dist,
  height,
  moorings,
  navigable,
  pierGap,
  project,
  shoals,
  stops,
  stupas,
  walkable,
  walkField,
} from "../app/lake-route.mjs";
import { distance, reedClear, westLines } from "../app/lake-west.mjs";
import {
  lawns,
  pavilions,
  bench,
  guoPlums,
  guoRocks,
  teaBaskets,
  shoreRocks,
  westLamps,
  bellLights,
} from "../app/lake-layout.mjs";
import { concertVolume, keyAt, stageView } from "../app/lake-stage.mjs";
import { displayView, fireworks } from "../app/lake-fireworks.js";
import { lakeLife } from "../app/lake-terrain.js";
import { library } from "../app/lake-instances.js";
import { feeding } from "../app/lake-pond.js";
import { rig, courtesy, groundFeet, kittenPose, playStrings } from "../app/lake-pose.mjs";
import { decodeLibrary } from "../app/lake-library.mjs";

test("Silk phrases can be traced in a single stroke without triggering camera jitter", () => {
  assert.equal(sweepDirection(5, 8, 30), null);
  const drag = { Up: [13, -52], Down: [-8, 51], Right: [40, -9], Left: [-37, 3] };
  for (const phrase of ribbons) {
    assert.ok(phrase.every((dir, i) => dir !== phrase[i - 1]));
    assert.deepEqual(
      phrase.map((dir) => sweepDirection(...drag[dir], 30)),
      phrase,
    );
  }
});
test("Both roadside audiences see the full dance on a narrow phone and desktop", () => {
  for (const lawn of lawns)
    for (const aspect of [360 / 860, 390 / 844, 0.73, 1, 1.33, 1.78, 2.3]) {
      const { x, z, yaw, tilt } = stageView(lawn, aspect);
      const camera = new T.PerspectiveCamera(
        walkField(aspect, [x, z], "dance"),
        aspect,
        0.075,
        500,
      );
      camera.position.set(x, 2.38, z);
      camera.rotation.set(tilt, yaw, 0, "YXZ");
      camera.updateMatrixWorld();
      for (const k of [-1, 1])
        for (const y of [0.78, 3.06]) {
          const [u, v] = lawn.mark(1, k * 5.8, 0.66);
          const clip = new T.Vector3(u, y, v).project(camera);
          assert.ok(
            Math.abs(clip.x) < 0.98 && Math.abs(clip.y) < 0.53,
            JSON.stringify({ aspect, clip }),
          );
        }
    }
});
const day = "2027-02-05";
const save = (log) => ledger(JSON.stringify(log));
const send = (log, kind, value) => advance(log, { kind, value }, day);
const hit = (log, kind, value) => send(log, kind, value).next;

test("A clue chain needs the correct host, recipes, colors, distinct throws, music and tower order", () => {
  let log = ledger();
  assert.equal(log.step, 0);
  assert.equal(hit(log, "bell", 3), log);
  assert.equal(hit(log, "cat", 3).step, 0);
  log = hit(log, "cat", 0);
  assert.equal(send(log, "greet", 19).issue, "host");
  log = hit(log, "greet", 27);
  assert.equal(send(log, "tea", { cup: 1, pastry: 1 }).issue, "tea");
  log = hit(log, "tea", { cup: 0, pastry: 1 });
  assert.equal(send(log, "lamp", { silk: 2, fringe: 1, wish: 1 }).issue, "lamp");
  log = hit(log, "lamp", { silk: 2, fringe: 1, wish: 2 });
  assert.equal(log.step, 4);
  assert.equal(purchase(log, "jade"), log);
  assert.deepEqual(balance(log), { coins: 46, xp: 135, level: 2, seals: 0 });
  assert.equal(send(log, "lotus", 0).issue, "retry");
  const sequence = (kind, notes) => {
    const start = log.step;
    for (const value of notes) {
      assert.equal(log.step, start);
      log = save(hit(log, kind, value));
    }
    assert.equal(log.step, start + 1);
    assert.deepEqual(log.pieces, []);
  };
  sequence("lotus", [1, 0, 2]);
  log = save(hit(log, "feed", 2));
  assert.equal(send(log, "feed", 2).issue, "repeat");
  assert.equal(hit(log, "feed", 2), log);
  sequence("feed", [0, 1]);
  assert.equal(hit(log, "bell", 2), log);
  assert.deepEqual([0, 879, 880, 1980, 1981, 2200, 3080].map(inTime), [
    false,
    false,
    true,
    true,
    false,
    false,
    true,
  ]);
  log = hit(log, "bell", 3);
  assert.deepEqual(hit(hit(log, "score", 0), "score", 1).pieces, []);
  sequence("score", [0, 2, 1, 2]);
  sequence("verse", [3, 1, 4, 0, 2]);
  sequence("pools", [1, 0, 2]);
  assert.equal(log.step, chapters.length);
  const rewards = balance(log);
  log = save(replay(log, 7));
  assert.equal(activeIndex(log), 7);
  for (const note of [0, 2, 1, 2]) log = hit(log, "score", note);
  assert.equal(log.replay, null);
  assert.deepEqual(balance(log), rewards);
  let coins = rewards.coins;
  for (const { id, price } of shows) {
    coins -= price;
    log = save(purchase(purchase(log, id), id));
    assert.equal(log.selected, id);
    assert.equal(balance(log).coins, coins);
  }
  assert.ok(coins >= 0);
});

test("Old seals, repeated photos, corrupt storage and local midnight never double-pay", () => {
  const clean = ledger("bad json", ["cat1", "cat1", "view3", "cat9", "act2", "act4"]);
  assert.deepEqual(balance(clean), { coins: 12, xp: 30, level: 1, seals: 1 });
  assert.deepEqual(
    save({ ...clean, step: 11, pieces: [8], unlocked: ["jade"], selected: "jade" }),
    clean,
  );
  assert.equal(replay(clean, 2), clean);
  assert.equal(dayKey(Date.UTC(2027, 1, 5, 15, 59, 59)), day);
  const tomorrow = dayKey(Date.UTC(2027, 1, 5, 16));
  assert.equal(tomorrow, "2027-02-06");
  const daily = (log, date) => {
    const value = todayTask(date).stop;
    return advance(log, { kind: value > 9 ? "westPhoto" : "view", value }, date).next;
  };
  const earned = daily(clean, day);
  assert.deepEqual(save(daily(earned, day)), earned);
  assert.deepEqual(daily(earned, tomorrow).days, [day, tomorrow]);
  assert.deepEqual(hit(hit(clean, "act", 2), "cat", 1), clean);
});

test("All pairs of map, performance, cat and reunion routes keep to passable land or open water", () => {
  const trips = [
    ...stops.map((_, i) => [i]),
    [0, "ginger"],
    [6, "pools"],
    [1, "regatta"],
    ...[0, 11, 9, 5, 7, 6].map((j, i) => [j, "cat" + i]),
    ...[0, 1, 2, 3].map((i) => [9, "act" + i]),
  ];
  const ends = trips.map(([i, via]) => guidedPath([106, -95], false, i, via).steps.at(-1).p);
  for (const [n, origin] of ends.entries()) {
    for (const [j, [i, via]] of trips.entries()) {
      let here = origin,
        boat = ["pools", "regatta"].includes(trips[n][1]);
      const { steps } = guidedPath(here, boat, i, via);
      for (const step of steps) {
        if (step.board === undefined) {
          const count = Math.ceil(dist(here, step.p) / 0.1);
          let prev = height(here);
          for (let k = 1; k <= count; k++) {
            const q = here.map((x, b) => x + ((step.p[b] - x) * k) / count);
            if (!(boat ? navigable(q) : walkable(q)))
              assert.fail("blocked " + q + " from " + here + " to " + step.p);
            if (!boat) {
              const rise = height(q);
              if (Math.abs(prev - rise) > 0.3) assert.fail("height jump at " + q);
              prev = rise;
            }
          }
        } else boat = step.board;
        here = step.p;
      }
      assert.ok(dist(here, ends[j]) < 0.01);
    }
  }
});

test("Guo garden, benches, instrument, and reed boardwalk have separate footprints", () => {
  for (let x = -166.8; x < -149; x += 0.2) {
    for (let z = -39; z < -22; z += 0.2) assert.equal(height([x, z]), 0.78);
  }
  assert.equal(walkable([-168, -37]), false);
  assert.ok(height([-171, -44.5]) > 2.3);
  for (let i = 0; i < 6; i++) {
    assert.equal(walkable(pavilions[i]), true);
    assert.equal(walkable(bench(i, true)), false);
  }
  for (const lawn of lawns) {
    assert.equal(concertVolume(lawn.acts[0]), 1);
    for (const i of [0, 2, 3]) assert.equal(walkable(lawn.acts[i]), false);
  }
  assert.equal(concertVolume([106, -95]), 0);
  for (const q of [
    ...guoPlums,
    ...guoRocks,
    ...teaBaskets,
    ...shoreRocks,
    ...westLamps,
    ...bellLights,
    ...lawns.flatMap((l) => l.lights),
  ])
    assert.equal(walkable(q), false);
  for (const line of westLines)
    for (const [i, p] of line.entries())
      if (i > 0) {
        const q = line[i - 1];
        for (let j = 0; j <= 30; j++)
          assert.ok(
            !reedClear(
              p.map((v, k) => v + ((q[k] - v) * j) / 30),
              0.67,
            ),
          );
      }
  assert.ok(reedClear([-155, 42], 0.75));
});

const raceGap = (p) =>
  Math.min(...dragonCourse.slice(1).map((end, i) => distance(p, dragonCourse[i], end)));
test("Swept skiff at the pier and the full pleasure-boat loops clear the dragon course", () => {
  for (const dock of moorings) {
    assert.ok(pierGap(dock.berth, dock) > 3);
    assert.ok(navigable(dock.berth));
    assert.ok(raceGap(dock.berth) > 14);
    assert.ok(!navigable(dock.root));
  }
  for (const [x, z, u, v] of cruises)
    for (let i = 0; i < 720; i++) {
      const p = [x + u * Math.sin((i * Math.PI) / 360), z + v * Math.cos((i * Math.PI) / 360)];
      assert.ok(raceGap(p) > 18);
      assert.ok(project(p).d > 10);
      assert.ok(moorings.every((dock) => dist(p, dock.berth) > 18));
      if (x > -100) assert.ok(navigable(p));
      else
        for (const line of westLines)
          assert.ok(line.slice(1).every((q, k) => distance(p, q, line[k]) > 8));
    }
});

test("Pleasure boats yield to skiffs and return smoothly even if the player changes course", () => {
  for (const [x, z, rx, rz] of cruises.slice(0, 4)) {
    for (const dt of [1 / 60, 0.1]) {
      for (const speed of [9, 16]) {
        for (const change of [0, 0.57, -0.57]) {
          const pass = {};
          const lead = change ? 9 : 0;
          let last,
            furthest = 0;
          // A head-on encounter, and two turns across the line after the
          // boatman has already committed to one side.
          for (let t = -54 / speed; t < 90 / speed; t += dt) {
            const s = t * speed,
              after = Math.max(s + 17, 0);
            const skiff = {
              x: x + rx + lead + after * Math.sin(change),
              z: z - s + after * (1 - Math.cos(change)),
            };
            const target = [x + rx * Math.cos(0.057 * t), z + rz * Math.sin(0.057 * t)];
            const p = yieldCourse(pass, ...target, skiff, dt);
            furthest = Math.max(furthest, dist(p, target));
            assert.ok(dist(p, [skiff.x, skiff.z]) >= 9 - 1e-6);
            assert.ok(navigable(p));
            if (last) assert.ok(dist(p, last) < dt * 19, "tour jumped at a lane boundary");
            last = p;
          }
          assert.ok(furthest > 0 && furthest <= 14.001);
          assert.ok(Math.hypot(pass.dx, pass.dz) < 0.01);
        }
      }
    }
  }
});

test("Each of the three water targets and playable keys fits a phone in portrait", () => {
  const keys = [-0.58, 0, 0.58].map((u) => lawns[0].mark(0, u, 0.231));
  for (const aspect of [320 / 710, 390 / 844, 1216 / 704]) {
    for (const [index, via, id, marks, h] of [
      [3, undefined, "lotus", blossoms, 0.51],
      [5, undefined, "feed", shoals, 0],
      [6, "pools", "pools", stupas, 1.27],
      [9, "zheng", "score", keys, 1.438],
    ]) {
      const { steps, aim, tilt } = guidedPath([106, -95], false, index, via);
      const p = steps.at(-1).p;
      const camera = new T.PerspectiveCamera(walkField(aspect, p, id), aspect, 0.1, 450);
      const yaw = Math.atan2(aim[0] - p[0], p[1] - aim[1]);
      const seat = index === 6 ? (aspect < 0.85 ? 0.94 : 0.56) : 0;
      camera.position.set(
        p[0] - seat * Math.sin(yaw),
        seat ? 1.65 : height(p) + 1.61,
        p[1] + seat * Math.cos(yaw),
      );
      camera.rotation.set(tilt, -yaw, 0, "YXZ");
      camera.updateMatrixWorld(true);
      for (const [i, [x, z]] of marks.entries()) {
        const point = new T.Vector3(x, h, z).project(camera);
        assert.ok(
          Math.abs(point.x) < 0.95 && point.y > -0.42 && point.y < 0.51 && point.z < 1,
          id + " " + point.toArray(),
        );
        if (id === "score") {
          const ray = new T.Raycaster();
          ray.setFromCamera(point, camera);
          assert.equal(keyAt(lawns[0], ray.ray), i);
        }
      }
    }
  }
});

test("Fast throws keep three separate showers, food rings and responding schools", () => {
  const scene = new T.Scene();
  const food = feeding(scene, false);
  const camera = new T.PerspectiveCamera();
  camera.position.set(-146, 2.39, 81.34);
  const grains = scene.children.find((m) => m.isInstancedMesh);
  shoals.forEach((q, i) => food.scatter(camera, 1 + i * 0.075, q, i));
  food.frame(1.65, true, [0, 1, 2]);
  assert.equal(grains.count, 96);
  const schools = food.frame(3, false);
  assert.ok(schools.every((s, i) => s.amount > 0.98 && dist([s.aim.x, s.aim.z], shoals[i]) < 0.02));
  assert.ok(food.frame(9, false).every((s) => s.amount === 0));
  assert.equal(grains.visible, false);
  assert.ok(scene.children.every((m) => !m.visible));
});

test("Animated pleasure boats stay visible through a skiff crossing on the rendered fleet", async () => {
  const model = await decodeLibrary(readFileSync("public/hangzhou/lake-kit.bin"));
  const kit = (await new GLTFLoader().parseAsync(model, "")).scene;
  const lake = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const update = lakeLife(library(lake, kit, false).add);
  const boats = lake.children.filter((o) => o.name === "PaintedBoat");
  assert.equal(boats.length, cruises.length);
  // At five seconds the player's skiff crosses the centre of the first hull.
  const [x, z, rx, rz] = cruises[0];
  const skiff = new T.Vector3(x + rx * Math.cos(5 * 0.057), 0, z + rz * Math.sin(5 * 0.057));
  for (let i = 0; i <= 320; i++) {
    const t = i / 32;
    camera.position.set(skiff.x, 1.62, skiff.z + 9 * (5 - t));
    update(t, false, camera.position, null, camera, 1 / 32);
    assert.ok(boats[0].visible);
    assert.ok(
      Math.hypot(
        boats[0].position.x - camera.position.x,
        boats[0].position.z - camera.position.z,
      ) >= 8.999,
    );
    assert.ok(boats.every((b) => Number.isFinite(b.rotation.y)));
  }
  for (const [x, z] of dragonCourse) {
    camera.position.set(x, 3, z);
    update(13, true, null, camera.position, camera, 0.1);
    for (const b of boats) if (b.visible) assert.ok(b.position.distanceTo(camera.position) > 15);
  }
});

test("Real Blender pivots keep the bow, planted feet, cat roll and seated player in contact", async () => {
  const model = await decodeLibrary(readFileSync("public/hangzhou/lake-kit.bin"));
  const kit = (await new GLTFLoader().parseAsync(model, "")).scene;
  const bbox = (o) => new T.Box3().setFromObject(o, true);
  const center = (o) => bbox(o).getCenter(new T.Vector3());
  const tea = kit.getObjectByName("Tea"),
    pose = rig(tea, "Tea");
  courtesy(pose, 2.54, 0, false);
  tea.updateMatrixWorld(true);
  // Three includes invisible props in Box3. Measure the actual skin meshes.
  const [left, right] = pose.arms.map((a) => center(a.hand.children.find((c) => c.isMesh)));
  assert.ok(left.distanceTo(right) < 0.16);
  assert.ok(left.y > 1.04 && left.y < 1.55);
  assert.ok(pose.arms.every((a) => Math.abs(a.elbow.getWorldPosition(new T.Vector3()).x) > 0.15));
  assert.ok(pose.torso.rotation.x > 0.24 && pose.head.rotation.x > 0.08 && !pose.prop.visible);
  courtesy(pose, 0, 0, false);
  assert.equal(pose.torso.rotation.x, 0);
  assert.ok(pose.prop.visible);
  for (const name of ["Child", "Dancer", "Tea"]) {
    const body = kit.getObjectByName(name);
    const parts = (s) => ["L", "R"].map((c) => body.getObjectByName(name + s + c));
    const legs = parts("Leg"),
      knees = parts("Knee");
    const motion = rig(body, name);
    const garment = body.children.find((o) => o.isMesh && o.material.name === "Cloth");
    const robe = bbox(garment);
    for (const j of [0, 1]) {
      legs[j].rotation.x = j === 0 ? 0.39 : -0.39;
      knees[j].rotation.x = 0;
    }
    motion.hem(legs, knees);
    const open = bbox(garment);
    assert.ok(open.max.z > robe.max.z + 0.08 && open.min.z < robe.min.z - 0.08);
    assert.equal(open.max.y, robe.max.y);
    const copy = body.clone();
    const second = rig(copy, name);
    for (const part of legs) part.rotation.x = 0;
    second.hem(legs, knees);
    assert.ok(bbox(garment).max.z > robe.max.z + 0.08);
    motion.hem(legs, knees);
    assert.ok(Math.abs(bbox(garment).max.z - robe.max.z) < 1e-5);
    body.scale.setScalar(1.025);
    for (let i = 0; i < 30; i++) {
      for (let j = 0; j < 2; j++) {
        const sign = j ? 1 : -1;
        legs[j].rotation.set(sign * 0.32 * Math.sin(i), 0, sign * 0.21 * Math.sin(i * 0.71));
        knees[j].rotation.x = -0.44 * Math.max(0, sign * Math.cos(i));
      }
      body.position.y = groundFeet(legs, knees, body.scale.y, name === "Child");
      body.updateMatrixWorld(true);
      const low = Math.min(...knees.map((k) => bbox(k).min.y));
      assert.ok(Math.abs(low) < 0.008, name + " sole height " + low);
    }
  }
  for (const name of ["Ginger", "InkCat", "Calico"]) {
    const cat = kit.getObjectByName(name),
      roll = kittenPose(cat, name);
    cat.rotation.order = "YXZ";
    cat.rotation.y = 0.89;
    for (let i = 1; i <= 12; i++) {
      roll(i / 12, i / 4, i / 5, 0.78, false);
      assert.ok(Math.abs(bbox(cat).min.y - 0.78) < 0.006);
    }
    assert.ok(cat.rotation.z > 2.4 && cat.getObjectByName(name + "EyeL").scale.y < 0.38);
    roll(0, 0, 0, 0.78, false);
    assert.equal(cat.rotation.z, 0);
  }
  const player = kit.getObjectByName("ZhengPlayer"),
    musician = rig(player, "ZhengPlayer");
  player.position.z = -0.43;
  const contacts = [0, 0];
  for (let i = 0; i < 120; i++) {
    playStrings(musician, i / 18);
    player.updateMatrixWorld(true);
    for (const [j, { hand, sign }] of musician.arms.entries()) {
      const b = bbox(hand),
        { x, z } = b.getCenter(new T.Vector3()),
        bridge = (-z * 0.046) / 0.018;
      const string = 0.778 * (0.965 - (0.052 * Math.abs(x - bridge)) / (0.81 - bridge * sign));
      assert.ok((x - bridge) * sign > 0);
      assert.ok(b.min.y > string - 0.01 && b.min.y < string + 0.08);
      if (Math.abs(b.min.y - string) < 0.012) contacts[j]++;
    }
  }
  assert.ok(contacts.every((n) => n >= 10));
});

test("Five blessings uses swept rings, navigable manual legs and distance rather than frame time", () => {
  const first = guidedPath([106, -95], false, 1, "regatta");
  assert.equal(first.race, true);
  assert.deepEqual(first.steps.at(-1), { p: landing(0), pier: 0, board: true });
  assert.deepEqual(first.aim, lamps[0].p);
  const boatReturn = guidedPath(lamps.at(-1).p, true, 1, "regatta");
  // The first render after the last guide step still includes the approach.
  for (const path of [first, boatReturn]) {
    const start = row(newRun(), path.steps.at(-1).p);
    assert.equal(start.metres, 0);
    assert.equal(start.lit, 0);
  }
  for (const fps of [12, 30, 60, 120]) {
    let run = newRun(),
      p = landing(0);
    for (const [i, { p: q }] of lamps.entries()) {
      const yaw = Math.atan2(q[0] - p[0], p[1] - q[1]);
      assert.ok(bearing(run, p, yaw).aligned);
      assert.ok(!bearing(run, p, yaw + Math.PI).aligned);
      assert.ok(bearing(run, p, yaw + 0.6).angle < 0);
      for (let f = 0; f < fps * 5 && run.lit === i; f++) {
        const next = [p[0] + (9 / fps) * Math.sin(yaw), p[1] - (9 / fps) * Math.cos(yaw)];
        assert.ok(navigable(next));
        run = row(run, next);
        p = next;
      }
      assert.equal(run.lit, i + 1);
    }
    assert.ok(run.score <= 90 && run.score >= 86);
    assert.equal(earned(run.score).length, 3);
    assert.equal(row(run, landing(0)), run);
    assert.deepEqual(guidedPath(p, true, 1, "regatta").steps.at(-1).p, landing(0));
  }
  const [x, z] = lamps[0].p;
  const skim = (k) =>
    row({ ...newRun(), last: [x - 0.33, z + radius + k] }, [x + 0.33, z + radius + k]);
  assert.equal(skim(-0.001).lit, 1);
  assert.equal(skim(0.001).lit, 0);
  assert.equal(row({ ...newRun(), last: lamps[1].p }, lamps[2].p).lit, 0);
  const full = { ...newRun(), lit: 4, metres: 76 };
  const [a, b] = lamps.at(-1).p;
  const r = [a, b - radius - 3.8],
    s = [a, b - radius - 1.4],
    u = [a, b];
  full.last = r;
  assert.equal(row(full, u).score, 80);
  assert.equal(row(row(full, s), u).score, 80);
});
test("Only a newly earned paddle tier pays out, even after reloading or spending coins", () => {
  const begin = ledger();
  const score = (log, value) => advance(log, { kind: "regatta", value }).next;
  for (const value of [0, 1, -1, NaN, 94.2, "92", Infinity, null, {}]) {
    assert.equal(score(begin, value), begin);
    assert.equal(save({ ...begin, best: value }).best, null);
  }
  const bronze = score(begin, 124);
  assert.deepEqual(balance(bronze), { xp: 20, coins: 8, seals: 0, level: 1 });
  const silver = score(save(bronze), 112);
  assert.deepEqual(balance(silver), { xp: 35, coins: 14, seals: 0, level: 1 });
  assert.equal(score(silver, 113), silver);
  const gold = score(save(silver), 94);
  assert.deepEqual(balance(gold), { xp: 55, coins: 22, seals: 0, level: 1 });
  assert.deepEqual(balance(score(begin, 90)), balance(gold));
  const spent = purchase({ ...gold, step: 2 }, "peach");
  assert.equal(spent.selected, "peach");
  assert.deepEqual(balance(save(score(spent, 91))), balance(spent));
  assert.equal(save(score(spent, 91)).best, 91);
});

test("Firework launches stay in front of the boat and shore viewer, including on portrait screens", () => {
  for (const p of [
    [-30, 108],
    lamps.at(-1).p,
    [0, 0],
    [106, -95],
    [-171, -31],
    [37, 143],
    [137, 81],
  ]) {
    for (const aspect of [360 / 860, 390 / 844, 1.78]) {
      const view = displayView(p, aspect);
      const camera = new T.PerspectiveCamera(65, aspect, 0.1, 700);
      camera.position.set(p[0], 2, p[1]);
      camera.rotation.set(view.tilt, -Math.atan2(view.dx, -view.dz), 0, "YXZ");
      camera.updateMatrixWorld();
      const scene = new T.Scene();
      const show = fireworks(scene, true, null);
      for (let i = 0; i < 3; i++) {
        const elapsed = 1.4 * i + 1.6;
        show(103 + elapsed, false, view, () => {}, shows[1], camera.position, elapsed);
        const shell = scene.children[i];
        assert.ok(shell.visible);
        const point = shell.position.clone().project(camera);
        assert.ok(point.z < 1 && Math.abs(point.x) < 0.39 && Math.abs(point.y) < 0.35);
      }
    }
  }
});
