import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { places, advance, readProgress, addCompletion, routePoints } from "../../../app/stations/chengdu/experience.mjs";
const zone = JSON.parse(readFileSync(new URL("../../../public/places/chengdu/walk.json", import.meta.url))).zones[0];

test("every destination has a distinct local experience and a valid approach", () => {
  assert.equal(places.length, 6);
  assert.deepEqual(zone.spots.map(p => p.id).sort(), places.map(p => p.id).sort());
  assert.equal(places.filter(p => p.kind === "rhythm").length, 1);
  const [a,b,c,d] = zone.bounds;
  const free = (x,y) => x>a && x<c && y>b && y<d &&
    !zone.blocks.some(([l,m,n,o]) => x>l-.19 && x<n+.19 && y>m-.19 && y<o+.19);
  const scale = 4, key = (x,y) => x + "," + y;
  const start = zone.spawn.slice(0,2).map(v => Math.round(v*scale));
  const queue = [start], seen = new Set([key(...start)]);
  for (let i=0;i<queue.length;i++) {
    const [x,y] = queue[i];
    for (const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) {
      const k=key(nx,ny);
      if (!seen.has(k) && free(nx/scale,ny/scale)) { seen.add(k); queue.push([nx,ny]); }
    }
  }
  for (const spot of routePoints(zone)) {
    assert.ok(free(...spot.pos), spot.title);
    assert.ok(queue.some(([x,y]) => Math.hypot(x/scale-spot.pos[0],y/scale-spot.pos[1]) < 1.75), spot.title);
    assert.ok(spot.npc);
  }
});

test("activities complete in order and reset on mistakes", () => {
  for (const place of places) {
    let step=0;
    for (const choice of place.steps) {
      const result=advance(place,step,choice);
      assert.ok(result.correct); step=result.step;
    }
    assert.equal(step,place.steps.length);
    assert.equal(advance(place,0,"错误").step,0);
  }
});
test("progress tolerates invalid storage and deduplicates", () => {
  assert.deepEqual(readProgress("{"),[]);
  assert.deepEqual(readProgress('["0","0","bad"]'),["0"]);
  assert.deepEqual(addCompletion(["0"],"0"),["0"]);
  assert.deepEqual(addCompletion(["0"],"bad"),["0"]);
});

test("Chengdu scenery builds and releases usable geometry", async () => {
  const { Scene } = await import("three");
  const { addChengduScenery } = await import("../../../app/stations/chengdu/scenery.mjs");
  const previous = globalThis.document;
  globalThis.document = { createElement() {
    return { getContext() { return { fillRect() {}, strokeRect() {}, fillText() {} }; } };
  } };
  try {
    const scene = new Scene();
    const scenery = addChengduScenery(scene);
    scenery.setNight(true);
    assert.ok(scenery.updates.length >= 5);
    scenery.updates.forEach(fn => fn(1));
    let meshes = 0;
    scene.traverse(o => {
      if (o.isMesh) {
        meshes++;
        assert.ok(o.geometry.attributes.position.count > 0);
      }
    });
    assert.ok(meshes > 0 && meshes < 100, "static geometry should be batched");
  } finally { globalThis.document = previous; }
});
