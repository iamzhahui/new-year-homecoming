import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { places, bridges, trails, byId, distance, ground, free, step, route,
  clearLine, through, rideStops, homeStops, river } from "../../../app/stations/hemu/valley.mjs";

test("the Hemu kit contains all scene pieces and articulated joints", () => {
  const bin = readFileSync(new URL("../../../public/places/hemu/valley.bin", import.meta.url));
  assert.ok(bin.length < 25*1024**2);
  const raw = gunzipSync(bin);
  assert.equal(raw.toString("ascii",0,4),"glTF");
  assert.equal(raw.length,raw.readUInt32LE(8));
  const g = JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
  const group = name => g.nodes.find(n => n.name === name);
  for (const name of ["Lodge","Shed","Hearth","Shuttle","Bridge","Fir","Spruce","Birch",
    "Walker","Head","ArmR","LegL","KneeL","Horse","HorseHead","Tail","ForeRKnee","HindLKnee"]) {
    assert.ok(group(name)?.children.length, name);
  }
  for (const node of g.nodes) if (node.mesh !== undefined) {
    const primitive = g.meshes[node.mesh].primitives[0];
    assert.ok(g.accessors[primitive.attributes.POSITION].count > 0);
    assert.equal(g.accessors[primitive.indices].count%3,0);
  }
});

function checkPath(path) {
  assert.ok(path.length);
  for (let i=1; i<path.length; i++) {
    const a=path[i-1], b=path[i];
    assert.ok(clearLine(a,b), JSON.stringify([a,b]));
    assert.ok(distance(step(a,b[0]-a[0],b[1]-a[1]), b) < .001);
  }
}

test("all roads are continuous, including long ride and east return", () => {
  for (const line of trails) checkPath(line);
  checkPath(through(byId.stable.pos,rideStops));
  checkPath(through(byId.haden.pos,homeStops));
  assert.ok(ground(...byId.haden.pos) - ground(...byId.stop.pos) >= 18);
});

test("walking directions link every landmark in either direction", () => {
  assert.equal(new Set(places.map(p=>p.id)).size, 12);
  for (const p of places) for (const q of places) {
    const path = route(p.pos,q.pos);
    checkPath(path);
    assert.deepEqual(path[0],p.pos);
    assert.deepEqual(path.at(-1),q.pos);
  }
});

test("water and rails stop walkers, including a long frame, decks stay open", () => {
  assert.equal(free(0,river(0)), false);
  assert.ok(step([0,9],0,-26)[1] > river(0)+5);
  for (const x of bridges) {
    const z = river(x);
    assert.equal(free(x,z),true);
    assert.ok(ground(x,z)>0);
    assert.ok(step([x,z],15,0)[0]<x+2.5);
    assert.ok(clearLine([x,z+9],[x,z-9]));
  }
});
