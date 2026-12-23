import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { newYearStops } from "../app/new-year-stops.mjs";
for (const { id } of newYearStops.slice(1))
  test(id + " asset and walkable destinations", () => {
    const dir = "public/places/" + id + "/";
    const z = JSON.parse(readFileSync(dir + "walk.json")).zones[0];
    const packed = readFileSync(dir + z.model);
    assert.ok(packed.length <= 25 * 1024 ** 2);
    const glb = gunzipSync(packed);
    assert.equal(glb.toString("ascii", 0, 4), "glTF");
    assert.equal(glb.readUInt32LE(8), glb.length);
    const [a, b, c, d] = z.bounds;
    const free = (x, y) =>
      x > a &&
      x < c &&
      y > b &&
      y < d &&
      !z.blocks.some(
        ([l, m, n, o]) =>
          x > l - 0.19 && x < n + 0.19 && y > m - 0.19 && y < o + 0.19,
      );
    const todo = [z.spawn],
      seen = new Set();
    for (const [x, y] of todo) {
      const key = x + "," + y;
      if (seen.has(key) || !free(x, y)) continue;
      seen.add(key);
      todo.push([x + 0.5, y], [x - 0.5, y], [x, y + 0.5], [x, y - 0.5]);
    }
    for (const {
      name,
      pos: [x, y],
    } of z.spots) {
      assert.ok(free(x, y), name + " overlaps collision");
      assert.ok(
        seen.has(Math.round(x * 2) / 2 + "," + Math.round(y * 2) / 2),
        name + " unreachable",
      );
    }
  });
