import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { loadKit, dispose } from "../../../app/stations/hemu/art.mjs";
import { walker } from "../../../app/stations/hemu/figures.mjs";
import { portraitPack, villageDogs, pack, playLane, playDog } from "../../../app/stations/hemu/dogs.mjs";
import { pasture, corral, searches, searchPath, feedLamb } from "../../../app/stations/hemu/flock.mjs";
import { newJourney, jump, advance, cancelGuide } from "../../../app/stations/hemu/journey.mjs";
import { clearLine, distance, random, free, onBridge } from "../../../app/stations/hemu/valley.mjs";
import { emptyBook, readBook } from "../../../app/stations/hemu/journal.mjs";
import { shellSite, sparkField, skyShow } from "../../../app/stations/hemu/fireworks.mjs";
import { snowToss } from "../../../app/stations/hemu/boughs.mjs";
import { grove } from "../../../app/stations/hemu/forest.mjs";
import { teaTable, cupOutcome, poured } from "../../../app/stations/hemu/table.mjs";
import { crust, baking } from "../../../app/stations/hemu/bakery.mjs";
import { weight, orderFilled, packing } from "../../../app/stations/hemu/baskets.mjs";
import { permutation } from "../../../app/stations/hemu/lanterns.mjs";
import { groom } from "../../../app/stations/hemu/stable.mjs";
import { meadow, rollGain } from "../../../app/stations/hemu/meadow.mjs";
import { leafPath, netCatches } from "../../../app/stations/hemu/riverside.mjs";
import { firstPerson } from "../../../app/stations/hemu/perspective.mjs";
import { snowFight } from "../../../app/stations/hemu/field.mjs";
import { sleigh } from "../../../app/stations/hemu/sleigh.mjs";
import { loadSession } from "../../../app/stations/hemu/ski-session.mjs";
import { startRun, launch, advanceRun } from "../../../app/stations/hemu/course.mjs";
import { skiPair } from "../../../app/stations/hemu/skis.mjs";

// Parse the actual runtime file. Only the fetch and canvas APIs are replaced.
// All transforms, local/world coordinates, time steps and tool meshes are real.
const asset = (name) => readFileSync(new URL("../../../public/places/hemu/" + name, import.meta.url));
const previousDocument = globalThis.document;
const progress = [];
let kit;
before(async () => {
  const file = asset("valley.bin"),
    fetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.equal(url, "/places/hemu/valley.bin?v=hemu-a7142ed");
    return new Response(file, { headers: { "content-length": String(file.length) } });
  };
  try {
    kit = await loadKit(new AbortController().signal, (v) => progress.push(v));
  } finally {
    globalThis.fetch = fetch;
  }
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, "canvas");
      return {
        getContext: () => ({
          createRadialGradient: () => ({ addColorStop() {} }),
          fillRect() {},
          strokeRect() {},
          beginPath() {},
          arc() {},
          fill() {},
          fillText() {},
        }),
      };
    },
  };
});
after(() => {
  if (previousDocument === undefined) delete globalThis.document;
  else globalThis.document = previousDocument;
  if (kit) dispose(kit.scene);
});
const camera = () => new T.PerspectiveCamera(58, 1.8, 0.046, 590);
function session() {
  const calls = [],
    events = [],
    sounds = [],
    targets = new Map();
  const deck = {
    width: 1000,
    height: 700,
    mark: (id, obj, label, extra) => targets.set(id, { obj, label, extra }),
    through: () => null,
    project: () => ({ x: 500, y: 350 }),
  };
  const ctx = {
    root: new T.Group(),
    kit,
    cam: camera(),
    state: {},
    book: emptyBook(),
    deck,
    tr: (s) => s.split("|")[0],
    audio: { cue: (s) => sounds.push(s) },
    hearth: { session: { view: "tea" } },
    action: (...e) => events.push(e),
    save: (...e) => calls.push(e),
    say: (cue) => {
      ctx.cue = cue;
    },
    targets,
    calls,
    events,
    sounds,
  };
  return ctx;
}
function frames(game, seconds) {
  for (let i = 0; i < Math.round(seconds * 60); i++) game.frame(1 / 60, i / 60, true);
}
function drag(game, name, over, x = 500, y = 350) {
  const e = { name, startX: 200, startY: 520, x: 200, y: 520, height: 700, width: 1000, distance: 0, tap: false };
  game.touch({ ...e, type: "start" });
  game.touch({ ...e, type: "move", over, x, y, distance: 360 });
  game.touch({ ...e, type: "end", over, x, y, distance: 360 });
}

test("cover, winter fixtures and all movable parts survive Blender export and streamed loading", () => {
  const img = asset("welcome.webp");
  assert.equal(img.toString("ascii", 0, 4), "RIFF");
  assert.equal(img.toString("ascii", 8, 12), "WEBP");
  assert.ok(img.length < 25 * 1024 ** 2);
  assert.ok(progress.includes(65) && progress.includes(69) && progress.at(-1) === 79);
  assert.deepEqual(
    progress,
    [...new Set(progress)].sort((a, b) => a - b),
  );
  for (const [group, names] of Object.entries({
    Shepherd: [
      "Snout",
      "EarL",
      "EarR",
      "Tongue",
      "Blink",
      "ChestLPaw",
      "ChestRPaw",
      "HaunchLPaw",
      "HaunchRPaw",
      "Plume",
    ],
    Lamb: ["LambHead", "LambEyes", "LambEarL", "LambEarR", "Wag", "Chime", "FrontL", "BackR"],
    Walker: ["Head", "Cap", "Eyes", "ArmL", "ArmR"],
    Hearth: ["Festoon", "InnFixtures"],
  }))
    for (const name of names) assert.ok(kit.parts[group].getObjectByName(name), name);
  for (const name of [
    "Mitten",
    "Teapot",
    "Bowl",
    "Seal",
    "Peel",
    "Loaf",
    "Jam",
    "Basket",
    "BakerCap",
    "Apron",
    "Lookout",
    "Outfitter",
    "BakeryShelves",
    "Counter",
    "Bakehouse",
    "ShuttleBobbin",
    "SheepBell",
    "Hay",
  ]) {
    assert.ok(
      kit.parts[name]?.children.some((c) => c.isMesh),
      name,
    );
  }
  for (const id of ["fur", "pine", "red"]) {
    const skis = skiPair(id);
    const box = new T.Box3().setFromObject(skis);
    assert.ok(box.max.z - box.min.z > 1 && box.getCenter(new T.Vector3()).toArray().every(Number.isFinite));
  }
});
test("forest switches the same rooted tree between close, middle and far batches", () => {
  const tree = new T.Group(),
    cam = camera();
  const { update } = grove(tree, kit, [[0, -7, "spruce", 1, 0.15, 0]]);
  for (const [z, low, level] of [
    [0, false, "Cedar"],
    [16, false, "CedarMid"],
    [16, true, "CedarMid"],
    [38, false, "Fir"],
    [0, true, "Cedar"],
  ]) {
    cam.position.z = z;
    update(cam, low);
    const visible = tree.children.filter((b) => b.visible);
    assert.equal(visible.length, 1);
    const batch = visible[0],
      matrix = new T.Matrix4();
    assert.equal(batch.geometry, kit.parts[level].children.find((o) => o.isMesh).geometry);
    batch.getMatrixAt(0, matrix);
    assert.deepEqual(new T.Vector3().setFromMatrixPosition(matrix).toArray(), [0, 0, -7]);
  }
});
test("a snowball strikes only a visible nearby tree and a fresh LOD batch recovers its exact rest pose", () => {
  const { root, cam, audio, sounds } = session(),
    player = walker(kit),
    dogs = villageDogs(root, kit);
  const trees = grove(root, kit);
  player.group.position.set(0, 0, 44);
  root.add(player.group);
  cam.position.set(1, 2.13, 50);
  cam.lookAt(0, 2, 44);
  trees.update(cam, false);
  const aim = new T.Vector3(-4.7, 4.3, 35.1);
  const pointer = new T.Raycaster(cam.position, aim.clone().sub(cam.position).normalize());
  const game = snowToss(root, { treeHit: trees.hit }, player, dogs, audio);
  const [ball, chunks, mist] = root.children.slice(-3);
  assert.equal(game.shoot(pointer, 1), false);
  assert.equal(trees.hit(pointer, new T.Vector3(24, 0, 44)), undefined);
  const actual = trees.hit(pointer, player.group.position);
  assert.ok(actual?.point.distanceTo(aim) < 3);
  assert.ok(game.shoot(pointer));
  const dog = dogs.dogs[0];
  let lifted = false,
    airborne = false,
    jumped = false,
    falling = false;
  const matrices = () =>
    root.children
      .filter((o) => o.name.startsWith("HemuGrove_") && o.visible)
      .map((batch) => Array.from(batch.instanceMatrix.array.slice(0, batch.count * 16)));
  const rest = matrices();
  let flex = false;
  for (let i = 0; i < 248; i++) {
    player.animate(1 / 60, i / 60, 0, false);
    player.group.rotation.y = Math.PI;
    dog.frame(1 / 60, i / 60, 0);
    game.frame(1 / 60, {});
    if (ball.visible && player.skeleton.ArmR.rotation.x < -2.63) lifted = true;
    if (ball.visible && ball.position.y > 2.5) airborne = true;
    if (dog.body.position.y > 0.15) jumped = true;
    if (chunks.visible && chunks.count > 20 && mist.visible) falling = true;
    if (chunks.visible && !flex) flex = JSON.stringify(matrices()) !== JSON.stringify(rest);
    if (i === 95) trees.update(cam, true);
    if (i === 108) trees.update(cam, false);
  }
  assert.ok(lifted && airborne && jumped && falling && flex);
  assert.deepEqual(sounds, ["throw", "bough"]);
  assert.deepEqual(matrices(), rest);
  assert.ok(!ball.visible && !chunks.visible && !mist.visible);
  assert.ok(game.shoot(pointer));
  game.frame(0.12, { still: true });
  assert.ok(!ball.visible && !chunks.visible && !mist.visible);
});

test("fireworks launch above the valley, debounce, mute, and disappear in daylight or still mode", () => {
  const { root, cam, state, sounds, audio } = session(),
    show = skyShow(root, audio);
  const sky = new T.Vector3(0.4, 0.31, 0.9).normalize();
  cam.position.set(0, 22, -51);
  for (const theta of [-2, 0.03, 2.5]) {
    const site = shellSite(cam.position, theta, 0.43);
    assert.ok(Math.abs(Math.hypot(site.x, site.z) - 93) < 1e-6);
    assert.ok(site.y > cam.position.y);
  }
  for (let style = 0; style < 4; style++) {
    const sparks = sparkField(style, 878, 100);
    assert.ok(sparks.every((p) => Number.isFinite(p.dx + p.dy + p.dz) && p.life > 1));
    assert.ok(sparks.some((p) => p.dy < 0) && sparks.some((p) => p.dy > 0.56));
  }
  const frame = (night = 1) => show.frame(cam, 0.04, night, state, 644);
  const points = root.children.find((o) => o.isPoints);
  state.fireworks = true;
  frame(0);
  assert.equal(show.touch(cam, sky), false);
  frame();
  assert.equal(show.touch(cam, new T.Vector3(1, -0.2, 0)), false);
  assert.ok(show.touch(cam, sky));
  assert.equal(show.touch(cam, sky), false);
  for (let i = 0; i < 38; i++) frame();
  assert.deepEqual(sounds, ["bloom"]);
  assert.ok(points.visible);
  const { drawRange, attributes } = points.geometry;
  assert.ok(drawRange.count > 130 && drawRange.count <= attributes.position.count);
  assert.ok(attributes.position.array.slice(0, 3 * drawRange.count).every(Number.isFinite));
  state.still = true;
  frame();
  assert.ok(!points.visible);
  assert.ok(!show.touch(cam, sky));
  state.still = false;
  state.low = state.mute = true;
  for (let i = 0; i < 43; i++) frame();
  assert.ok(points.visible);
  assert.deepEqual(sounds, ["bloom"]);
  state.fireworks = false;
  frame();
  assert.ok(!points.visible);
  state.fireworks = true;
  frame(0.39);
  assert.ok(!points.visible);
});

test("Haden portraits borrow dog poses, react to real ray hits and preserve the pack and companion", () => {
  const { root, audio, sounds } = session(),
    player = walker(kit);
  root.add(player.group);
  const dogs = villageDogs(root, kit),
    group = portraitPack(dogs, player, audio);
  dogs.follow(dogs.dogs[1]);
  const places = dogs.dogs.map((d) => [...d.pos]);
  function pose() {
    player.animate(1 / 60, 2, 0, false);
    player.group.rotation.y = Math.PI + 0.08;
    player.group.position.set(-2, 18.18, -51);
    group.frame(1 / 60, 2, [0, 1, 2], false, true);
    root.updateMatrixWorld(true);
  }
  function tap(part) {
    const from = new T.Vector3(-2, 22.08, -56.8);
    return group.touch(new T.Raycaster(from, part.getWorldPosition(new T.Vector3()).sub(from).normalize()));
  }
  pose();
  for (const dog of dogs.dogs) {
    assert.ok(tap(dog.p.Snout));
    assert.ok(dog.tail > 1);
  }
  assert.ok(tap(player.skeleton.Head));
  assert.deepEqual(sounds, ["woof", "woof", "woof", "bell"]);
  for (let i = 0; i < 26; i++) pose();
  assert.ok(player.skeleton.ArmL.rotation.z < -1.9);
  for (const dog of dogs.dogs) assert.ok(Math.abs(dog.p.Snout.rotation.z) > 0.32);
  group.reset();
  assert.deepEqual(
    dogs.dogs.map((d) => d.pos),
    places,
  );
  assert.equal(dogs.companion, 1);
  dogs.dogs.forEach((d, i) => {
    d.frame(1 / 60, 3, 0);
    assert.deepEqual([d.root.position.x, d.root.position.z], places[i]);
  });
});

test("each dog can be stroked, run a clear lane and return the ball", () => {
  const ctx = session();
  const dogs = villageDogs(ctx.root, kit);
  for (const [i, { home }] of pack.entries()) {
    const lane = playLane(home);
    assert.ok(lane.reach >= 3);
    for (const side of [-1, 0, 1]) assert.ok(clearLine(home, lane.vec(lane.reach * side * 0.13, -lane.reach)));
    const dog = dogs.dogs[i];
    const play = playDog({ ...ctx, dogs, mode: i });
    frames(play, 0.3);
    play.touch({ type: "start", name: "pet" });
    frames(play, 0.24);
    assert.ok(dog.p.Blink.scale.y < 0.15);
    assert.deepEqual(ctx.calls.at(-1), [null, { dogs: [i] }]);
    frames(play, 1.4);
    assert.equal(dog.p.Blink.scale.y, 1);
    drag(play, "ball", null, 210, 90);
    let max = 0;
    for (let n = 0; n < 360; n++) {
      play.frame(1 / 60, n / 60);
      assert.ok(free(...dog.pos));
      max = Math.max(distance(home, dog.pos), max);
    }
    assert.ok(max > 2);
    assert.ok(distance(home, dog.pos) < 0.14);
    play.command("friend");
    assert.equal(dogs.companion, i);
    play.dispose();
    dogs.jump();
    assert.equal(dogs.companion, undefined);
    assert.deepEqual(dog.pos, home);
  }
});

test("all three lambs reach their actual pen, including the crossing, pause and takeover", () => {
  const ctx = session();
  const dogs = villageDogs(ctx.root, kit);
  const field = pasture(ctx.root, kit, dogs, ctx.audio, ctx.action);
  for (const [i, search] of searches.entries()) {
    const path = searchPath(i);
    assert.deepEqual(path[0], pack[i].home);
    assert.deepEqual(path.at(-1), corral);
    for (let k = 1; k < path.length; k++) assert.ok(clearLine(path[k - 1], path[k]));
    const j = newJourney();
    jump(j, search.place);
    dogs.jump();
    field.begin(j, i);
    assert.equal(field.current, i);
    const dt = i === 1 ? 0.066 : 0.031;
    let bridge = false;
    const walk = () => {
      advance(j, dt, 0, 0, false, (ev) => assert.notEqual(ev, "blocked"));
      field.update(dt, 1, j, ctx.state, true);
      const dog = dogs.dogs[i];
      bridge ||= onBridge(...j.pos);
      assert.ok(free(...dog.pos));
    };
    field.home(j);
    assert.equal(field.status(j).back, false);
    for (let k = 0; k < 20; k++) walk();
    cancelGuide(j);
    const pos = [...dogs.dogs[i].pos];
    field.update(0.06, 2, j, { paused: true }, true);
    assert.deepEqual(dogs.dogs[i].pos, pos);
    assert.ok(field.go(j));
    for (let k = 0; k < 1500 && !field.ready; k++) walk();
    assert.equal(field.ready, true, search.name);
    assert.ok(distance(j.pos, search.lost) < 3.2);
    const aim = Math.atan2(search.lost[0] - j.pos[0], j.pos[1] - search.lost[1]);
    assert.ok(Math.cos(aim - j.yaw) > 0.99);
    j.yaw += 0.5;
    j.pitch = 0.09;
    walk();
    assert.equal(j.pitch, 0.09);
    assert.ok(Math.cos(aim - j.yaw) < 0.9);
    field.home(j);
    for (let k = 0; k < 1500 && field.status(j); k++) walk();
    assert.equal(field.status(j), null, search.name);
    assert.deepEqual(ctx.events.at(-1), ["returned", i]);
    if (i === 2) assert.ok(bridge);
    field.begin(j, i);
    field.end(j);
    assert.ok(!j.guided && !field.status(j));
  }
  assert.equal(ctx.events.length, 3);
});
test("the collar cannot go on before the lamb eats, and the bell is attached before departure", () => {
  const ctx = session(),
    game = feedLamb({ ...ctx, mode: 1 });
  frames(game, 0.34);
  game.command("backHome");
  assert.ok(!ctx.events.length);
  assert.ok(ctx.targets.has("grass") && !ctx.targets.has("bell"));
  drag(game, "grass", null, 1, 6);
  frames(game, 1.8);
  assert.equal(ctx.root.getObjectByName("Hay").visible, true);
  drag(game, "grass", "goal");
  frames(game, 1.72);
  assert.ok(!ctx.root.getObjectByName("Hay").visible && ctx.targets.has("bell"));
  assert.ok(!ctx.root.getObjectByName("Chime").visible);
  drag(game, "bell", "goal");
  frames(game, 0.63);
  assert.ok(ctx.root.getObjectByName("Chime").visible);
  game.command("backHome");
  assert.equal(ctx.events.length, 1);
});
test("invalid or outdated saves do not invent dogs or duplicate returned sheep", () => {
  const getItem = () =>
    JSON.stringify({ dogs: [2, 2, 4, true, "0", 1], lambs: [null, 2, 0, 2], done: ["inn", "sky"] });
  const book = readBook({ getItem });
  assert.deepEqual(book.dogs, [1, 2]);
  assert.deepEqual(book.lambs, [0, 2]);
  assert.deepEqual(book.done, ["inn"]);
  const legacy = readBook({ getItem: () => '{"tea":true}' });
  assert.deepEqual(legacy.dogs, []);
  assert.deepEqual(legacy.lambs, []);
  assert.ok(legacy.tea);
});

test("teapot tilts, left bowl survives an overflow on the right and both guests must drink", () => {
  assert.equal(poured(0.31, 0.8, 0), 0.31);
  assert.deepEqual([0.65, 0.66, 0.86, 0.956, 0.957].map(cupOutcome), ["low", "full", "full", "full", "spill"]);
  const ctx = session(),
    game = teaTable(ctx, ctx.action);
  game.reset();
  frames(game, 0.4);
  const { session: s } = ctx.hearth;
  const pour = (i, seconds) => {
    const e = { tap: true, name: "cup" + i, over: "cup" + i, x: 0, y: 0, width: 700 };
    game.touch({ ...e, type: "start" });
    frames(game, seconds);
    assert.ok(Math.abs(game.pot.rotation.z) > 0.6);
    game.touch({ ...e, type: "end" });
    frames(game, 0.5);
    assert.ok(Math.abs(game.pot.rotation.z) < 0.03);
  };
  pour(0, 0.88);
  assert.equal(ctx.cue.count, "0 / 2");
  pour(0, 1.32);
  assert.equal(ctx.cue.count, "1 / 2");
  pour(1, 3.3);
  assert.equal(ctx.cue.count, "1 / 2");
  assert.equal(s.view, "tea");
  pour(1, 1.93);
  assert.equal(s.view, "serve");
  drag(game, "cup1", "guest0");
  frames(game, 0.47);
  assert.ok(ctx.cue.count.startsWith("0 / 2"));
  drag(game, "cup1", "guest1");
  frames(game, 0.6);
  assert.ok(ctx.cue.count.startsWith("1 / 2"));
  assert.equal(ctx.events.length, 0);
  drag(game, "cup0", "guest0");
  frames(game, 1.12);
  assert.ok(s.drink.every((lift) => lift > 0.96));
  assert.ok(ctx.targets.get("cup0").obj.position.y > 1.17);
  assert.equal(ctx.events.length, 0);
  frames(game, 2);
  assert.deepEqual(ctx.events, [[{ tea: true }]]);
});
test("a press, a push and a timed pull bake one patterned loaf, with an early retry", () => {
  assert.deepEqual([0.49, 0.51, 0.8, 0.86, 0.91].map(crust), ["pale", "gold", "gold", "gold", "dark"]);
  const ctx = session(),
    game = baking(ctx);
  const peel = ctx.root.getObjectByName("Peel");
  frames(game, 0.4);
  drag(game, "seal2", "dough");
  frames(game, 1);
  drag(game, "peel", "mouth");
  frames(game, 2.1);
  assert.ok(peel.position.z < -0.7);
  drag(game, "peel", null, 500, 670);
  frames(game, 0.65);
  assert.deepEqual(ctx.calls, []);
  assert.ok(peel.position.z > -0.04);
  game.command("again");
  drag(game, "peel", "mouth");
  frames(game, 3.9);
  drag(game, "peel", null, 500, 670);
  frames(game, 0.9);
  assert.deepEqual(ctx.calls, [["oven", { bread: { shape: 2, shared: false } }]]);
});
test("three matching orders leave by hand, after rejecting excess weight and a wrong parcel", () => {
  const ctx = session(),
    game = packing(ctx);
  assert.equal(weight([0, 2]), 4);
  assert.equal(weight([1, 2]), 3);
  assert.ok(!orderFilled([0, 1], 1));
  assert.ok(orderFilled([3, 2], 1));
  const add = (i) => {
    drag(game, "supply" + i, "basket");
    frames(game, 0.24);
  };
  const give = () => {
    drag(game, "basket", "customer", 500, 150);
    frames(game, 0.56);
  };
  frames(game, 0.8);
  add(0);
  add(2);
  assert.ok(ctx.cue.count.includes("2/3"));
  add(3);
  give();
  assert.equal(ctx.calls.length, 0);
  assert.ok(ctx.cue.count.startsWith("1 /"));
  game.command("undo");
  game.command("undo");
  for (const [a, b] of [
    [1, 0],
    [2, 3],
    [2, 1],
  ]) {
    add(a);
    add(b);
    give();
    frames(game, 0.88);
    assert.ok(ctx.root.getObjectByName("Basket").position.x > 0.87);
    assert.equal(ctx.calls.length, 0);
    frames(game, 1.6);
  }
  assert.deepEqual(ctx.calls, [["hut"]]);
});
test("snow effort, drifting leaves and matching lanterns use distinct spatial rules", () => {
  assert.equal(rollGain(0, 345), 0);
  assert.ok(Math.abs(rollGain(390, 390) - rollGain(-760, 1600)) < Number.EPSILON);
  for (let i = 0; i < 3; i++) {
    const [x, z] = leafPath(4.85, i);
    assert.ok(x > leafPath(0, i)[0]);
    assert.ok(netCatches(z + 0.9, z));
    assert.ok(!netCatches(z - 0.97, z));
    assert.ok(!netCatches(leafPath(4.85, (i + 1) % 3)[1], z));
  }
  for (const r of [random(11), random(82), () => 0.99999]) {
    const a = permutation(r);
    assert.notDeepEqual(a, [0, 1, 2, 3]);
    assert.deepEqual(a.slice().sort(), [0, 1, 2, 3]);
  }
});

// Use the actual model positions to compute drag deltas for both orientations.
function fasten(ctx, game, name, target, finish = "end") {
  const { cam, deck, targets } = ctx;
  cam.updateMatrixWorld(true);
  deck.project = (o) => {
    const p = o.getWorldPosition(new T.Vector3()).project(cam);
    return { x: ((1 + p.x) * deck.width) / 2, y: ((1 - p.y) * deck.height) / 2 };
  };
  const a = deck.project(targets.get(name).obj),
    b = deck.project(targets.get(target).obj);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 26);
  const e = { name, startX: a.x, startY: a.y, tap: false };
  const move = { ...e, ...b };
  game.touch({ ...e, ...a, type: "start" });
  game.touch({ ...move, type: "move" });
  frames(game, 0.12);
  const end = deck.project(targets.get(name).obj);
  assert.ok(Math.hypot(end.x - a.x, end.y - a.y) > 20);
  game.touch({ ...move, type: finish });
  frames(game, 0.6);
}
test("a brushed horse waits for the leather strap to reach the buckle before riding", () => {
  const ctx = session();
  ctx.cam.aspect = 390 / 844;
  ctx.cam.fov = 69;
  Object.assign(ctx.deck, { width: 390, height: 844 });
  const game = groom({ ...ctx, ponies: [], mode: "ridgeRoute" });
  frames(game, 0.2);
  game.touch({ name: "pony1", type: "end", tap: true });
  frames(game, 1.41);
  for (let i = 0; i < 3; i++) game.touch({ type: "end", name: "mane", tap: true });
  frames(game, 1.3);
  game.command("dye1");
  fasten(ctx, game, "belt", "buckle", "cancel");
  assert.ok(!ctx.cue.actions.some(([k]) => k === "ride"));
  fasten(ctx, game, "belt", "buckle");
  assert.ok(ctx.cue.actions.some(([k]) => k === "ride"));
  game.command("ride");
  assert.deepEqual(ctx.events, [["ride", 1, 1]]);
});
test("both snowballs must be rolled and stacked; a cancelled scarf pull never saves a snowman", () => {
  const ctx = session();
  const game = meadow(ctx);
  frames(game, 0.2);
  game.touch({ type: "end", name: "build", tap: true });
  for (let round = 0; round < 2; round++) {
    for (const dx of [461, -461]) game.touch({ type: "move", dx });
    frames(game, 0.69);
  }
  game.touch({ type: "end", name: "small", tap: true });
  frames(game, 0.75);
  game.command("colour3");
  fasten(ctx, game, "fringe", "loop", "cancel");
  assert.equal(ctx.calls.length, 0);
  fasten(ctx, game, "fringe", "loop");
  assert.deepEqual(ctx.calls, [["snow", { snowman: { colour: 3, hat: 0 } }]]);
});

function viewScene() {
  const { root, cam, audio } = session();
  const player = walker(kit);
  root.add(player.group);
  const sight = firstPerson(root, kit, player, cam);
  return { scene: root, cam, audio, player, sight, kit, low: true };
}

test("eye level follows trail and saddle without borrowing the photo lens or hiding the horse", () => {
  const { player, cam, sight } = viewScene();
  const j = newJourney();
  cam.position.set(2, 11, 12);
  cam.zoom = 1.73;
  cam.updateProjectionMatrix();
  const projection = cam.projectionMatrix.clone();
  sight.roam(j, Math.PI / 2, 0, 3, 1 / 30, false);
  const foot = sight.camera.position.y;
  assert.ok(foot > 4.4 && foot < 4.8);
  assert.ok(sight.camera.getWorldDirection(new T.Vector3()).x > 0.97);
  assert.equal(player.group.visible, false);
  j.ride = { index: 1, blanket: 0 };
  player.animate(1 / 60, 1, 5, true);
  sight.reset();
  sight.roam(j, 0, 0, 3, 1 / 30, true);
  assert.ok(sight.camera.position.y > foot + 1);
  assert.ok(player.horse.visible && player.group.visible && !player.body.visible);
  sight.reset();
  assert.equal(sight.camera, cam);
  assert.ok(player.body.visible);
  assert.ok(cam.projectionMatrix.equals(projection));
  assert.deepEqual(cam.position.toArray(), [2, 11, 12]);
});

test("switching ski views while holding poles or brakes preserves the exact run and restores the finish shot", () => {
  for (const id of ["pine", "ribbon", "fur"]) {
    const view = viewScene();
    const { cam, sight, player } = view;
    const game = loadSession(view, id, true, null, () => {});
    const other = startRun(id, true);
    const keys = new Set();
    const dt = 1 / 18;
    for (let frame = 0; frame < 1100 && other.phase !== "finish"; frame++) {
      if (other.phase === "ready") {
        game.launch();
        launch(other);
      }
      const brake = other.phase === "ski" && other.clock > 1 && other.clock < 2;
      const pole = other.phase === "climb";
      game.hold("brake", brake);
      game.hold("pole", pole);
      const first = frame % 8 < 5 || other.d > 60;
      cam.aspect = frame % 3 ? 390 / 844 : 844 / 390;
      sight.reset();
      game.update(dt, frame * dt, keys, true, first ? sight : null);
      advanceRun(other, dt, { brake, pole });
      const eyes = first && game.run.phase !== "finish";
      assert.equal(sight.camera === cam, !eyes);
      assert.equal(player.body.visible, !eyes);
      assert.equal(sight.camera.aspect, cam.aspect);
      assert.equal(game.run.d, other.d);
      assert.equal(game.run.v, other.v);
      assert.equal(game.run.points, other.points);
      if (eyes) {
        const forward = sight.camera.getWorldDirection(new T.Vector3());
        assert.ok(pole && game.run.phase === "climb" ? forward.z > 0 : forward.z < 0);
        assert.ok(Math.abs(sight.camera.rotation.z) < 1e-6);
        if (frame === 0) {
          sight.camera.updateMatrixWorld();
          for (const x of [-0.184, 0.184]) {
            const tip = player.group.localToWorld(new T.Vector3(x, 0.04, 1.18)).project(sight.camera);
            assert.ok(Math.abs(tip.x) < 1 && tip.y > -1 && tip.y < -0.24);
          }
        }
      }
    }
    assert.equal(game.run.phase, "finish");
    assert.equal(game.run.points, game.run.gates.length);
    assert.deepEqual(game.run, other);
    game.stop();
  }
});

test("the sleigh camera looks both ways from a fixed seat and yields to the hand-off", () => {
  const { scene, player, cam, sight, audio } = viewScene();
  const game = sleigh(scene, kit, player, audio);
  const j = newJourney();
  let ride;
  game.start({ index: 0, blanket: 0 }, (r) => (ride = r));
  function step(first) {
    const pose = game.advance(0.05, j);
    sight.reset();
    player.animate(0.05, 0, j.moving, true, 0, false, true);
    game.frame(cam, 0.05, 0, pose, [], true, first ? sight : null);
    return sight.camera.getWorldDirection(new T.Vector3());
  }
  game.action("pause");
  const forward = step(true);
  const seat = sight.camera.position.clone();
  const d = ride.d;
  for (const direction of [-0.96, 0.96]) {
    game.action("view", direction);
    const side = step(true);
    assert.ok(forward.clone().cross(side).y * direction > 0.65);
    assert.ok(sight.camera.position.equals(seat));
    assert.equal(ride.d, d);
    assert.equal(player.body.visible, false);
  }
  step(false);
  assert.ok(player.body.visible);
  game.action("pause");
  for (let i = 0; i < 420 && ride.phase === "ride"; i++) step(true);
  assert.equal(ride.phase, "offer");
  assert.equal(sight.camera, cam);
  game.action("offer", "mittens");
  game.action("depart");
  step(true);
  assert.notEqual(sight.camera, cam);
  assert.equal(ride.index, 1);
  game.stop();
});

test("first-person snowball aim uses the rendered lens through duck, resize, a mid-flight switch and victory", () => {
  const { scene, player, cam, sight, audio } = viewScene();
  const game = snowFight(scene, kit, audio);
  let match,
    time = 0;
  function step(n, first = true) {
    for (let i = 0; i < n; i++) {
      time += 1 / 60;
      sight.reset();
      game.update(1 / 60, cam, player, (s) => (match = s), first ? sight : null, false);
      sight.camera.updateMatrixWorld();
    }
  }
  step(1);
  const y = sight.camera.position.y;
  game.dodge();
  step(16);
  assert.ok(match.duck && sight.camera.position.y < y - 0.7);
  step(49);
  for (const aspect of [390 / 844, 844 / 390, 320 / 568]) {
    cam.aspect = aspect;
    step(1);
    const hit = new T.Vector3(22, 1.19, 29 + 2.27 * Math.sin((time + 0.48) * 1.12)).project(sight.camera);
    assert.ok(Math.abs(hit.x) < 0.95 && Math.abs(hit.y) < 1);
    game.shoot(sight.camera, hit);
    step(11);
    step(31, false);
  }
  assert.deepEqual(match.score, [3, 0]);
  step(1);
  assert.equal(sight.camera, cam);
  assert.equal(player.body.visible, true);
});
