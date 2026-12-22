import test from "node:test";
import assert from "node:assert/strict";
import { newYearStops } from "../app/new-year-stops.mjs";

test("the homepage keeps the confirmed nine distinct stops", () => {
  assert.deepEqual(newYearStops.map(({ id }) => id), ["hangzhou", "hongcun", "beijing", "hemu", "sanya", "harbin", "chaoyang", "chengdu", "guangzhou"]);
  for (const stop of newYearStops) for (const key of ["name","headline","status","feature"]) assert.equal(stop[key].split("|").length, 2);
});
test("old playable indices stay stable and unreleased routes have no fake entry", () => {
  assert.deepEqual(newYearStops.map(({ live }) => live), [0,1,2,3,null,5,null,null,null]);
  assert.doesNotMatch(newYearStops.find(x=>x.id==="sanya").headline, /后海|Houhai/);
});
