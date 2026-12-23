import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseHangzhouRoomRequest,
  stepHangzhouRoom,
  hangzhouRoomSnapshot,
  newHangzhouRoom,
} from "../app/hangzhou-room-state.mjs";
import { syncThreePoolsPlay } from "../app/hangzhou-room.mjs";
import { initHangzhouPlay } from "../app/hangzhou-play.mjs";
import { readFile } from "node:fs/promises";
import { stepDragon, newDragon, dragonSnapshot } from "../app/hangzhou-dragon.mjs";

const row = "a".repeat(32),
  lamp = "b".repeat(32),
  code = "c".repeat(32);
const design = { silk: 1, fringe: 2, wish: 1 };
test("Both seats share course, hanging silk, framing and docking without sharing profile data", () => {
  let room = newHangzhouRoom();
  function act(member, action, params = {}) {
    const input = parseHangzhouRoomRequest({
      member,
      action,
      code,
      revision: room.revision,
      ...params,
    });
    assert.ok(input);
    const outcome = stepHangzhouRoom(room, input);
    room = outcome.state;
    return outcome.error;
  }
  assert.equal(act(row, "join"), null);
  assert.equal(act(lamp, "join"), null);
  assert.equal(act(lamp, "port"), "wrong_role");
  assert.equal(act(row, "port"), null);
  assert.equal(room.course, -1);
  assert.equal(act(row, "moor"), "reach_viewing_water");
  for (let i = 0; i < 3; i++) assert.equal(act(row, "row"), null);
  assert.equal(act(row, "starboard"), "already_rowed");
  assert.equal(act(row, "lamp", { design }), "wrong_role");
  assert.equal(act(lamp, "lamp", { design: { ...design, label: "custom" } }), null);
  assert.equal(act(lamp, "frame"), null);
  assert.equal(act(lamp, "moor"), "wrong_role");
  assert.equal(act(row, "moor"), null);
  for (const member of [lamp, row]) {
    const snapshot = hangzhouRoomSnapshot(room, { member, code });
    assert.deepEqual(snapshot.design, design);
    assert.equal(snapshot.course, -1);
    assert.equal(snapshot.moored, true);
    const play = syncThreePoolsPlay(initHangzhouPlay("three-pools"), snapshot);
    assert.equal(play.view.lens, 1);
    assert.equal(play.view.moored, true);
    assert.equal(play.complete, false);
  }
  const guest = hangzhouRoomSnapshot(room, { member: "d".repeat(32), code });
  assert.equal(guest.design, undefined);
  assert.equal(guest.moored, false);
  assert.equal(guest.framed, false);
  assert.equal(act(lamp, "reset"), null);
  assert.equal(act(row, "reset"), null);
  assert.equal(room.design, null);
  assert.equal(room.course, 0);
  assert.equal(room.moored, false);
  assert.equal(room.framed, false);
});
test("Overlapping exits release only the two actual seats and tolerate repeated departure", () => {
  for (const [initial, step] of [
    [newHangzhouRoom(), stepHangzhouRoom],
    [newDragon(), stepDragon],
  ]) {
    let state = initial;
    for (const member of [lamp, row]) state = step(state, { member, action: "join" }).state;
    const revision = state.revision;
    for (const member of [lamp, row, lamp]) {
      const result = step(state, { member, revision, action: "leave" });
      assert.equal(result.error, null);
      state = result.state;
    }
    assert.equal(Object.values(state.seats).filter(Boolean).length, 0);
    assert.equal(state.revision, revision + 2);
  }
});
test("Boat seat flags follow the occupant, even with a gap in the middle", () => {
  const crew = [row, lamp, "d".repeat(32), "e".repeat(32)];
  let state = newDragon();
  function act(member, action) {
    const transition = stepDragon(state, { member, action, revision: state.revision });
    assert.equal(transition.error, null);
    state = transition.state;
    return dragonSnapshot(state, { code: "d-" + code, member: row });
  }
  for (const member of crew) act(member, "join");
  const all = act(lamp, "paddle");
  assert.deepEqual([all.occupied, all.prepared], [15, 2]);
  const missing = act(lamp, "leave");
  assert.deepEqual([missing.occupied, missing.prepared, missing.participants], [13, 0, 3]);
  assert.deepEqual(act(crew[3], "paddle").prepared, 8);
  const stranger = dragonSnapshot(state, { code: "d-" + code, member: "f".repeat(32) });
  assert.equal(stranger.occupied | stranger.prepared, 0);
  for (const member of crew) assert.equal(JSON.stringify(all).includes(member), false);
  assert.equal(act(lamp, "join").occupied, 15);
});
test("Dragon crew glTF has independent seats, paddles and drumsticks at valid pivots", async () => {
  const glb = await readFile(
    new URL("../public/hangzhou/three-pools/dragon-boat.glb", import.meta.url),
  );
  assert.ok(glb.length < 25 * 1024 ** 2);
  assert.equal(glb.readUInt32LE(8), glb.length);
  const { nodes, meshes } = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  const parent = (name) => nodes.find((n) => n.children?.some((i) => nodes[i].name === name))?.name;
  for (let i = 1; i <= 4; i++) {
    assert.equal(parent("Jacket" + i), "Crew" + i);
    if (i > 1) assert.equal(parent("Oar" + i), "Jacket" + i);
  }
  assert.equal(parent("Stick1"), "Jacket1");
  assert.equal(parent("Stick2"), "Jacket1");
  assert.ok(meshes.length <= 28);
});
test("Reject invalid colours and wish indexes but allow older clients without a design", () => {
  const input = { member: lamp, code, action: "lamp", revision: 7 };
  assert.ok(parseHangzhouRoomRequest(input));
  assert.equal(parseHangzhouRoomRequest({ ...input, design: { ...design, wish: "福" } }), null);
  assert.equal(parseHangzhouRoomRequest({ ...input, design: { ...design, silk: 3 } }), null);
  assert.deepEqual(
    parseHangzhouRoomRequest({ ...input, design: { ...design, name: "not public" } }).design,
    design,
  );
});
