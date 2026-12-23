import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  height,
  pagoda,
  woodenPath,
  atRoute,
  dist,
  gardenPaths,
  lap,
  landing,
  navigable,
  ports,
  rim,
  shopAt,
  shops,
  stops,
  stupas,
  travelHeading,
  walkable,
} from "../app/lake-route.mjs";
import { westPath, westRise, westStops, guoWall } from "../app/lake-west.mjs";
import { bench, pavilions, venues } from "../app/lake-festival.js";
import { itinerary, promenade, move, sailTo } from "../app/lake-journey.mjs";
import { decodeLibrary } from "../app/lake-library.mjs";
import { readSouvenirs, validLamp } from "../app/lake-craft.mjs";

test("Compressed, browser-decoded and legacy browser loads produce the same Blender library", async () => {
  const file = readFileSync("public/hangzhou/lake-kit.bin");
  const raw = gunzipSync(file);
  for (const [input, decoder] of [
    [file, undefined],
    [file, null],
    [raw, null],
  ]) {
    const out = Buffer.from(await decodeLibrary(input, decoder));
    assert.ok(out.equals(raw));
  }
  await assert.rejects(() => decodeLibrary(raw.subarray(0, 48)), /Incomplete/);
  await assert.rejects(
    () => decodeLibrary(new TextEncoder().encode("<html>maintenance</html>")),
    /Incomplete/,
  );
  const model = JSON.parse(raw.toString("utf8", 20, 20 + raw.readUInt32LE(12)));
  const nodes = new Map(model.nodes.map((n) => [n.name, n]));
  for (const name of [
    "LakesideHouse",
    "SilkLamp",
    "SilkStock",
    "Teapot",
    "TeaService",
    "LakeRock0",
    "LakeRock1",
    "KoiBlack",
    "KoiWhite",
    "KoiGold",
    "CrossPavilion",
    "PlumFar",
    "WillowFar",
    "BellHallFar",
    "PagodaFar",
    "Reeds",
    "TeaRow",
    "TeaBasket",
    "MoonGate",
    "PaintedBoat",
    "Sweep",
    "Egret",
    "EgretWingL",
    "EgretWingR",
    "StoneBridgeFar",
    "ReedsFar",
    "FestivalSpanFar",
    "TeaRowFar",
    "KoiWhiteTail",
    "KoiBlackTail",
    "KoiGoldTail",
    "BridgeSnow",
    "LotusScreen",
    "LotusStem",
    "LotusLeaf",
    "LotusPetal",
    "GingerTail",
    "CalicoTail",
    "InkCatTail",
    "Zither",
    "Fan",
  ])
    assert.ok(nodes.has(name), name);
  for (const person of ["Scholar", "Tea", "Lantern", "Child", "Dancer", "Grandma", "Grandpa"])
    for (const side of ["L", "R"]) {
      const knee = nodes.get(person + "Knee" + side);
      const hip = nodes.get(person + "Leg" + side);
      assert.ok(hip.children.map((i) => model.nodes[i]).includes(knee));
      assert.ok(knee.translation[1] < 0);
    }
  for (const part of ["Shade", "Fringe"]) assert.ok(model.materials.some((m) => m.name === part));
});
test("Every landmark, island path, shop, west detour and boat can reach all 17 stops", () => {
  assert.equal(stops.length, 17);
  assert.equal(westStops.length, 5);
  const entries = [
    ...stops,
    ...venues,
    ...pavilions.map((_, i) => bench(i)),
    [39.7, 143.29],
    [0, 146.6],
    [-145.17, 80.44],
    [130, 75.17],
    ...rim.filter((_, i) => i % 4 === 0),
    ...gardenPaths.flat(),
    ...westPath,
    [-154, -25],
    [-105, -89],
    [-203, 10],
    [37, 139],
    [4, -105.8],
    [106, -95],
  ];
  const origins = [
    ...entries.map((p) => [p, false]),
    ...ports.map((_, i) => [landing(i), true]),
    [[-28, 100], true],
    [[34, 34], true],
  ];
  for (const [origin, initial] of origins)
    for (const [id, dest] of stops.entries()) {
      let p = origin,
        boat = initial;
      assert.ok((boat ? navigable : walkable)(p), String(origin));
      for (const step of itinerary(p, boat, id)) {
        if (step.board !== undefined) {
          assert.notEqual(boat, step.board);
          assert.ok(dist(p, boat ? landing(step.pier) : ports[step.pier]) < 0.6);
          boat = step.board;
        } else {
          const count = Math.ceil(dist(p, step.p) / 0.25);
          for (let i = 1; i < count; i++) {
            const q = p.map((v, k) => v + ((step.p[k] - v) * i) / count);
            if (!(boat ? navigable : walkable)(q))
              assert.fail(`${origin} to stop ${id} failed at ${q}`);
          }
        }
        p = step.p;
      }
      assert.equal(boat, false);
      assert.ok(dist(p, dest) < 0.6);
    }
});
test("Each Leifeng staircase connects the ground to the terrace without a shortcut through the walls", () => {
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    let p = [37 + dx * 16, 152 + dz * 16];
    for (let j = 0; j < 40; j++) {
      const q = move(p, -dx * 0.2, -dz * 0.2, false);
      assert.ok(height(q) >= height(p) && height(q) - height(p) < 0.19);
      p = q;
    }
    assert.ok(pagoda(p).terrace);
    assert.equal(height(p), 4.44);
    assert.ok(!walkable([37 + 6 * dx, 152 + 6 * dz]));
    const mid = [37 + 12 * dx, 152 + 12 * dz];
    const blocked = move(mid, dz * 5, dx * 5, false);
    assert.ok(dist(mid, blocked) < 1.7);
    assert.ok(!walkable([37 + 10 * dx + 3 * dz, 152 + 10 * dz + 3 * dx]));
  }
});
test("The Three Pools excursion rounds the island and ends within view of all three stupas", () => {
  let p = landing(3);
  for (const step of sailTo(p, [-30, 108])) {
    const n = Math.ceil(dist(p, step.p) / 0.1);
    for (let i = 0; i <= n; i++)
      assert.ok(navigable(p.map((v, j) => v + ((step.p[j] - v) * i) / n)));
    p = step.p;
  }
  assert.deepEqual(p, [-30, 108]);
  assert.ok(stupas.every((s) => dist(p, s) < 24));
});
test("Footsteps switch with the actual surface and the island footbridges", () => {
  for (const p of [[-28, 61], [-181, 15], [-157, 54], [-146, 83], stops[10]]) {
    assert.ok(walkable(p), String(p));
    assert.ok(woodenPath(p), String(p));
  }
  for (const p of [stops[0], [-28, 46], [-171, 2], stops[15]]) {
    assert.ok(walkable(p), String(p));
    assert.equal(woodenPath(p), false, String(p));
  }
});
test("Walking respects doors, tables, island ponds and western screens", () => {
  assert.ok(!walkable([-34, 56]));
  assert.ok(!walkable([-22, 66]));
  assert.ok(walkable([-28, 61]));
  for (const q of stupas) assert.ok(!navigable(q));
  assert.ok(walkable([guoWall, -32]));
  assert.ok(!walkable([guoWall, -30]));
  assert.ok(westRise([-171, 2]) > 1.5);
  assert.ok(!walkable([4, -104.5]));
  for (const [i, [x, z]] of shops.entries()) {
    assert.equal(shopAt(stops[10 + i]), i);
    assert.ok(walkable([x, z + 3.17]));
    assert.ok(!walkable([x + 2.7, z + 3.17]));
    const end = move([x + 2.7, -98], 0, -3.9, false);
    assert.ok(end[1] > z + 3.1);
    assert.ok(dist(move([x, -98], 0, -4.33, false), stops[10 + i]) < 0.001);
  }
});
test("Outer and inner walking lanes retain a continuous heading through every bend", () => {
  for (const side of [-2.69, 2.69])
    for (let v = 0; v < lap; v += 0.21) {
      const a = promenade(v, side),
        b = promenade(v + Math.sign(side) * 0.065, side);
      const angle = travelHeading(a, b);
      assert.ok(walkable(a) && dist(a, atRoute(v)) <= 2.7);
      assert.ok(dist(a, b) < 0.15);
      assert.ok((b[0] - a[0]) * Math.sin(angle) + (b[1] - a[1]) * Math.cos(angle) > 0);
    }
});

test("The exported actors step forward and turn to the player on greeting", async () => {
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const { Vector3, PerspectiveCamera, Scene } = await import("three");
  const { walkers } = await import("../app/lake-people.js");
  const { library } = await import("../app/lake-instances.js");
  const raw = await decodeLibrary(readFileSync("public/hangzhou/lake-kit.bin"));
  const kit = (await new GLTFLoader().parseAsync(raw, "")).scene;
  const people = [],
    api = {};
  const movePeople = walkers(
    (id) => {
      const body = kit.getObjectByName(id).clone();
      people.push(body);
      return body;
    },
    () => 0.5,
    api,
  );
  const cam = new PerspectiveCamera(65, 1, 0.07, 720);
  cam.position.set(79, 2.31, -95);
  const p = [87, -95];
  movePeople(cam, p, 0.05, 1, false, true);
  const starts = people.map((person) => person.position.clone());
  movePeople(cam, p, 0.05, 1.05, false, true);
  const forward = new Vector3(0, 0, 1);
  // Sample one walker per direction, not just the mathematical helper.
  for (const i of [0, 1]) {
    const model = people[i];
    assert.ok(model.visible);
    const delta = model.position.clone().sub(starts[i]);
    delta.y = 0;
    assert.ok(delta.length() > 0.01);
    assert.ok(forward.clone().applyQuaternion(model.quaternion).dot(delta.normalize()) > 0.99);
  }
  const previous = people[0].position.clone();
  api.greet(0);
  movePeople(cam, p, 0.05, 1.1, false, true);
  assert.equal(people[0].position.x, previous.x);
  const gaze = forward.clone().applyQuaternion(people[0].quaternion);
  const visitor = new Vector3(p[0] - previous.x, 0, p[1] - previous.z).normalize();
  assert.ok(gaze.dot(visitor) > 0.98);
  const scene = new Scene();
  const { add, prepare } = library(scene, kit, true);
  add("StoneBridge", [0, 0], 0.78);
  const cull = prepare();
  const shown = () => scene.children.filter((m) => m.visible).map((m) => m.name);
  for (const [distance, name] of [
    [10, "StoneBridge /"],
    [75, "StoneBridgeFar /"],
    [10, "StoneBridge /"],
  ]) {
    cam.position.set(0, 2.4, distance);
    cam.lookAt(0, 1, 0);
    cull(cam);
    assert.ok(shown().length > 0 && shown().every((s) => s.startsWith(name)), shown().join(","));
  }
  cam.position.z = 600;
  cull(cam);
  assert.equal(shown().length, 0);
});

test("The two keepsakes use bounded presets and ignore malformed local saves", () => {
  const lamp = { silk: 1, fringe: 2, wish: 3 },
    tea = { cup: 0, pastry: 2 };
  assert.deepEqual(readSouvenirs(JSON.stringify({ lamp, tea })), { lamp, tea });
  assert.deepEqual(readSouvenirs("{bad"), { lamp: null, tea: null });
  assert.equal(validLamp({ ...lamp, wish: 4 }), null);
  assert.equal(validLamp({ ...lamp, fringe: "1" }), null);
  assert.deepEqual(validLamp({ ...lamp, notes: "other" }), lamp);
});
