import test from "node:test";
import assert from "node:assert/strict";
import {
  pose,
  initialDistance,
  deliveries,
  drawbar,
  advancePost,
  newPost,
  giveParcel,
  depart,
} from "../../../app/stations/hemu/post.mjs";
import { free, byId, distance, onBridge } from "../../../app/stations/hemu/valley.mjs";

test("the runners and shafts stay clear of trees, houses and rails through both bridge crossings", () => {
  const crossed = new Set();
  for (let d = initialDistance; d < deliveries.at(-1).metre; d += 0.095) {
    const {
      cart: [x, z],
      yaw,
      horse,
    } = pose(d);
    assert.ok(Math.abs(distance([x, z], horse) - drawbar) < 0.001);
    if (onBridge(x, z)) crossed.add(Math.sign(x));
    for (let i = -1.24; i <= 3.75; i += 0.18) {
      for (const w of [-0.73, 0, 0.73]) {
        const u = x + Math.sin(yaw) * i + Math.cos(yaw) * w;
        const v = z + Math.cos(yaw) * i - Math.sin(yaw) * w;
        assert.ok(free(u, v, 0.088), "obstacle at " + u + "," + v);
      }
    }
  }
  assert.equal(crossed.size, 2);
});

test("the sleigh stops at the right door, waits for a correct gift and never delivers twice", () => {
  const ride = newPost();
  ride.paused = true;
  advancePost(ride, 0.13);
  assert.equal(ride.d, initialDistance);
  assert.equal(giveParcel(ride, "mittens"), false);
  ride.paused = false;
  for (const task of deliveries) {
    for (let i = 0; i < 1000 && ride.phase === "ride"; i++) advancePost(ride, 1 / 23);
    assert.equal(ride.phase, "offer");
    assert.ok(distance(pose(ride.d).cart, byId[task.place].pos) < 0.77);
    assert.equal(giveParcel(ride, "other"), false);
    assert.equal(giveParcel(ride, task.answer), true);
    assert.equal(giveParcel(ride, task.answer), false);
    depart(ride);
    ride.swift = true;
  }
  assert.equal(ride.phase, "finish");
  assert.deepEqual(ride.deliveries, ["hut", "inn", "oven"]);
});
