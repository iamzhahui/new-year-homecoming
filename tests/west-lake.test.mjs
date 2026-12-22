import { test } from "node:test";
import assert from "node:assert/strict";
import { WEST_MASK, WEST_STEPS, westSegment, westWarmth, canWestStep } from "../app/west-lake.mjs";
test("three strokes do not advance on a duplicate", () => {
 let bits=0;
 for (const [i, step] of WEST_STEPS.entries()) {
   assert.equal(westSegment(bits), i);
   assert.ok(canWestStep(bits,step));
   bits |= 1<<step;
   bits |= 1<<step;
   assert.equal(westSegment(bits),i+1);
 }
});
test("early second or third stroke waits; legacy route still reads old finish bit", () => {
 assert.equal(canWestStep(0,13),false);
 assert.equal(canWestStep(0,0),false);
 assert.equal(canWestStep(0,0,false),true);
});
test("lantern independent of rowing; replay preserves other city flags", () => {
 const bits=(1<<1)|(1<<12)|(1<<2)|(1<<11);
 assert.equal(westWarmth(bits),true);
 assert.equal(westSegment(bits),1);
 assert.equal(bits & ~WEST_MASK,(1<<2)|(1<<11));
});
