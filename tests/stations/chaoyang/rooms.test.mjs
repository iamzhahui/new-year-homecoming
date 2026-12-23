import test from "node:test";
import assert from "node:assert/strict";
import { handleDuet } from "../../../app/stations/chaoyang/duet/store.mjs";
import { localRooms } from "../../../scripts/stations/chaoyang/local-rooms.mjs";
import { PHRASES } from "../../../app/stations/chaoyang/score.mjs";

const A = "1".repeat(32), B = "2".repeat(32), C = "3".repeat(32);
const room = "a".repeat(32);
const origin = "http://127.0.0.1:5317";
const position = [3, -21.5, .2];

function pair(t) {
  let now = 100;
  const db = localRooms();
  t.after(() => db.close());
  async function call(player, action, options = {}, expected = 200) {
    const request = new Request(origin + "/stations/chaoyang/duet", {
      method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ room, player, action, phrase: 0, position, round: 1, ...options }),
    });
    const response = await handleDuet(request, db, () => now);
    const data = await response.json();
    assert.equal(response.status, expected, JSON.stringify(data));
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    for (const id of [A, B, C]) assert.ok(!JSON.stringify(data).includes(id), "seat ids stay private");
    return data;
  }
  return { call, wait: ms => { now += ms; } };
}

test("chaoyang duet · join, move, recover same seat, reject a third guest and release a seat", async t => {
  const { call } = pair(t);
  const host = await call(A, "create");
  assert.equal(host.role, 1);
  assert.equal(host.partner, null);
  const noPartner = await call(A, "tap", { role: 1, index: 0 });
  assert.equal(noPartner.index, 0);
  const guest = await call(B, "join");
  assert.equal(guest.role, 2);
  assert.deepEqual(guest.partner, position);
  const next = [93, -58, -3.14];
  await call(A, "sync", { position: next });
  assert.deepEqual((await call(B, "join")).partner, next);
  assert.equal((await call(C, "join", {}, 409)).problem, "full");
  await call(C, "sync", {}, 403);
  const swap = await call(A, "swap", { role: 1 });
  assert.equal(swap.role, 2);
  assert.equal((await call(A, "swap", { role: 1 })).role, 2);
  await call(A, "leave");
  assert.equal((await call(B, "sync")).partner, null);
  assert.equal((await call(C, "join")).role, 2);
  await call(A, "tap", { index: 0, role: 1 }, 403);
});

test("chaoyang duet · simultaneous actions, retries, small progression and consensual replay", async t => {
  const { call } = pair(t);
  const phrase = 2;
  await call(A, "create", { phrase });
  await call(B, "join");
  const tap = (role, index, round = 1) => call(role === 1 ? A : B, "tap", { role, index, round });
  await tap(1, 0);
  assert.equal((await tap(1, 0)).index, 0);
  assert.equal((await call(A, "swap", { role: 1 })).role, 1);
  assert.equal((await tap(2, 0)).index, 1);
  assert.equal((await tap(1, 1)).index, 1);
  for (let i = 1; i < 8; i++) {
    const note = PHRASES[phrase].notes[i];
    const parts = [1, 2].filter(n => note & n);
    await Promise.all(parts.map(part => tap(part, i)));
    assert.equal((await tap(parts[0], i)).index, i + 1);
  }
  const result = await call(A, "sync");
  assert.deepEqual(result.hits, PHRASES[phrase].notes);
  assert.equal((await call(A, "again")).index, 8);
  assert.equal((await call(A, "again")).index, 8);
  const newTake = await call(B, "again");
  assert.equal(newTake.role, 1);
  assert.equal(newTake.round, 2);
  assert.equal(newTake.index, 0);
  assert.equal((await call(B, "tap", { role: 1, index: 0, round: 1 })).hits[0], 0);
});

test("chaoyang duet · short interruptions preserve a take, old invitations expire", async t => {
  const { call, wait } = pair(t);
  await call(A, "create");
  await call(B, "join");
  await call(A, "tap", { role: 1, index: 0 });
  wait(26000);
  assert.equal((await call(A, "sync")).partner, null);
  await call(C, "join", {}, 409);
  assert.equal((await call(B, "join")).index, 1);
  wait(121000);
  await call(A, "sync");
  assert.equal((await call(C, "join")).index, 0);
  await call(B, "sync", {}, 403);
  wait(1800001);
  assert.equal((await call(A, "sync", {}, 404)).problem, "expired");
  await call(B, "join", {}, 404);
});

test("chaoyang duet · reject out-of-range inputs and keep the database optional", async t => {
  const { call } = pair(t);
  await call(A, "create", { phrase: 7 }, 400);
  await call(A, "create", { position: [22,500,0] }, 400);
  await call(A, "create", { room: "invalid" }, 400);
  const req = new Request(origin, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ room }) });
  assert.equal((await handleDuet(req, null)).status, 503);
});

test("chaoyang duet · use complementary card choices and exchange camera parameters only", async t => {
  const { call } = pair(t);
  await call(A, "create");
  await call(B, "join");
  await call(A, "share", { scene: "card", pick: 2 });
  const invited = await call(B, "sync");
  assert.equal(invited.wanted,"card");
  assert.deepEqual(invited.shared.card,[2,null]);
  await call(B, "share", { scene: "card", pick: 0 });
  const shared = await call(A, "sync");
  assert.deepEqual(shared.shared.card,[2,0]);
  assert.equal((await call(B, "sync")).wanted,null);
  const pose = { zoom: 1.2, angle: 0, view: 0, pan: .1, tilt: -.12 };
  const pose2 = { ...pose, angle: 1 };
  await call(A, "share", { scene:"terrace", pick:{ ...pose, photo: "not transmitted" } });
  const photo = await call(B, "share", { scene:"terrace", pick: pose2 });
  assert.deepEqual(photo.shared.terrace, [pose,pose2]);
  await call(A, "share", { scene: "terrace", pick:{...pose, pan:10} },400);
  await call(B, "share", { scene: "card", pick:"free text" },400);
  await call(A, "share", { scene: "unknown", pick: pose },400);
  await call(A, "leave");
  assert.deepEqual((await call(C, "join")).shared,{});
});

test("chaoyang duet · the last strike reaches both seats even if one friend leaves immediately", async t => {
  const { call, wait } = pair(t);
  await call(A, "create");
  await call(B, "join");
  for (const [index, mask] of PHRASES[0].notes.entries()) {
    for (const role of [1,2]) if (mask & role)
      await call(role === 1 ? A : B, "tap", {role,index});
  }
  await call(B, "leave");
  assert.deepEqual((await call(A,"sync")).receipt,{round:1, phrase:0});
  wait(1200000);
  await call(A, "sync");
  wait(600001);
  await call(A, "sync", {}, 404);
});
