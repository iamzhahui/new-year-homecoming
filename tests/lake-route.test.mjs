import { travelHeading } from "../app/lake-route.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  walkable,
  navigable,
  landing,
  ports,
  steer,
  lap,
  project,
  atRoute,
  height,
  dist,
  locations,
  bridges,
} from "../app/lake-route.mjs";
import { HANGZHOU_SCENES } from "../app/hangzhou-play.mjs";
test("West Lake has a complete continuous loop with six Su bridges and Broken Bridge", () => {
  assert.equal(bridges.length, 7);
  assert.equal(locations.length, HANGZHOU_SCENES.length);
  for (const [i, p] of locations.entries()) {
    assert.ok(walkable(p));
    assert.equal(project(p).d < 3.43, i !== 6);
  }
  for (let t = 0; t < lap; t += 0.25) {
    const a = atRoute(t),
      b = atRoute(t + 0.25);
    assert.ok(walkable(a) && !navigable(a));
    assert.ok(dist(a, b) < 0.251);
    assert.ok(Math.abs(height(a) - height(b)) < 0.11);
  }
});
test("four docks have distinct shore and lake access, all sailing paths avoid the island", () => {
  for (let i = 0; i < 4; i++) {
    assert.ok(walkable(ports[i]) && !navigable(ports[i]));
    assert.ok(!walkable(landing(i)) && navigable(landing(i)));
    for (let j = 0; j < 4; j++)
      if (i !== j) {
        let p = landing(i),
          d = landing(j);
        for (let k = 0; k < 1500 && dist(p, d) > 1; k++) {
          let target = steer(p, d);
          p = p.map((x, l) => x + (0.37 * (target[l] - x)) / dist(p, target));
          assert.ok(navigable(p));
        }
        assert.ok(dist(p, d) <= 1);
      }
  }
});
test("compressed lake kit includes every moving joint and all modular assets", () => {
  const packed = readFileSync("public/hangzhou/lake-kit.bin");
  assert.ok(packed.length < 25 * 1024 ** 2);
  const b = gunzipSync(packed),
    json = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
  const names = new Set(json.nodes.map((x) => x.name));
  for (const n of [
    "Skiff",
    "Pavilion",
    "StoneBridge",
    "BellHall",
    "Plum",
    "Willow",
    "Pagoda",
    "Beacon",
    "Dock",
    "MoonStupa",
  ])
    assert.ok(names.has(n), n);
  for (const p of ["Scholar", "Tea", "Lantern"])
    for (const suffix of ["", "LegL", "LegR", "ArmL", "ArmR"])
      assert.ok(names.has(p + suffix));
  assert.equal(readFileSync("public/oar.wav").toString("ascii", 0, 4), "RIFF");
});
test("NPC faces the direction of travel on both sides of the causeway", () => {
  for (const step of [-0.32, 0.32])
    for (let v = 0; v < lap; v += 0.75) {
      const a = atRoute(v),
        b = atRoute(v + step),
        angle = travelHeading(a, b);
      const dot =
        (b[0] - a[0]) * Math.sin(angle) + (b[1] - a[1]) * Math.cos(angle);
      assert.ok(dot > 0 && Math.abs(dot - dist(a, b)) < 0.00001);
    }
});
