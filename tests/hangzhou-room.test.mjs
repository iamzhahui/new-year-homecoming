import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { handleHangzhouRoom } from "../app/api/hangzhou-room/store.mjs";
import { requestHangzhouRoom, createHangzhouRoomCode, syncThreePoolsPlay } from "../app/hangzhou-room.mjs";
import { initHangzhouPlay, applyHangzhouAction } from "../app/hangzhou-play.mjs";

const migration = readFileSync(new URL("../drizzle/0001_hangzhou_rooms.sql", import.meta.url), "utf8");
const oldMigration = readFileSync(new URL("../drizzle/0000_many_nehzno.sql", import.meta.url), "utf8");
const fixture = () => {
  // Executes the actual route SQL over SQLite, with the API shape of D1.
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(oldMigration);
  sqlite.exec(migration);
  const db = {
    prepare(sql) {
      return {bind(...values) {
        // D1 positional ?1 is rewritten into equivalent Node SQLite named $1 for binding.
        const stmt = sqlite.prepare(sql.replace(/\?(\d+)/g, "$$$1"));
        const args = Object.fromEntries(values.map((v, i) => [String(i + 1), v]));
        return {
          async first() { return stmt.get(args); },
          async run() { return {meta: {changes: stmt.run(args).changes}}; },
        };
      }};
    }
  };
  const endpoint = "https://spring.test/api/hangzhou-room";
  const fetch = async (url, opts) => handleHangzhouRoom(new Request(url, opts), db);
  const send = (code, member, action, revision) => requestHangzhouRoom({code, member, action, revision}, {endpoint, fetch});
  return {sqlite, endpoint, db, send};
};

test("separate real participants, role restrictions, shared progress, duplicate prevention, and local capture", async () => {
  const {sqlite, send} = fixture();
  const code = createHangzhouRoomCode(), row = createHangzhouRoomCode(), lamp = createHangzhouRoomCode(), stranger = createHangzhouRoomCode();
  sqlite.prepare("INSERT INTO trips VALUES(?, ?, ?)").run(code, 641, 12345);
  let r = await send(code, row, "join");
  assert.deepEqual([r.snapshot.role, r.snapshot.participants], ["row", 1]);
  assert.equal((await send(code, row, "row", r.snapshot.revision)).error, "waiting_for_partner");
  const pair = await send(code, lamp, "join");
  assert.deepEqual([pair.snapshot.role, pair.snapshot.participants], ["lamp", 2]);
  assert.equal((await send(code, stranger, "join")).error, "room_full");
  assert.equal((await send(code, stranger, "poll")).error, "not_joined");
  assert.equal((await send(code, lamp, "row", pair.snapshot.revision)).error, "wrong_role");
  assert.equal((await send(code, lamp, "lamp", pair.snapshot.revision)).error, "reach_viewing_water");
  const parallel = await Promise.all([send(code, row, "row", pair.snapshot.revision), send(code, row, "row", pair.snapshot.revision)]);
  const ok = parallel.find(x => x.error === null);
  const stale = parallel.find(x => x.error === "stale_revision");
  assert.ok(ok && stale);
  assert.equal(ok.snapshot.strokes, 1);
  assert.equal(stale.snapshot.strokes, 1);
  r = await send(code, row, "row", ok.snapshot.revision);
  r = await send(code, row, "row", r.snapshot.revision);
  r = await send(code, lamp, "lamp", r.snapshot.revision);
  assert.ok(r.snapshot.complete);
  assert.equal((await send(code, row, "poll")).snapshot.lamp, true);
  assert.equal((await send(code, lamp, "lamp", r.snapshot.revision)).error, "already_lit");
  assert.doesNotMatch(JSON.stringify(r.snapshot), new RegExp(lamp + "|" + row), "participant credentials never leave the API");
  const local = syncThreePoolsPlay(initHangzhouPlay("three-pools"), r.snapshot);
  assert.equal(local.stage, 4);
  assert.equal(applyHangzhouAction(applyHangzhouAction(local, "lens:1"), "capture").complete, true);
  assert.equal(sqlite.prepare("SELECT bits FROM trips WHERE code = ?").get(code).bits, 641, "legacy room table untouched");
});

test("role switch and reset require both participants; leave does not contaminate another room", async () => {
  const {send} = fixture();
  const code = createHangzhouRoomCode(), p1 = createHangzhouMemberForTest(), p2 = createHangzhouMemberForTest();
  const code2 = createHangzhouRoomCode();
  await send(code, p1, "join");
  const joined = await send(code, p2, "join");
  const one = await send(code, p1, "swap", joined.snapshot.revision);
  assert.equal(one.snapshot.swapRequestedByMe, true);
  assert.equal(one.snapshot.role, "row");
  assert.equal((await send(code, p1, "swap", one.snapshot.revision)).error, "awaiting_confirmation");
  const two = await send(code, p2, "swap", one.snapshot.revision);
  assert.equal(two.snapshot.role, "row");
  assert.equal((await send(code, p1, "poll")).snapshot.role, "lamp");
  const live = await send(code, p2, "row", two.snapshot.revision);
  const reset1 = await send(code, p1, "reset", live.snapshot.revision);
  assert.equal(reset1.snapshot.strokes, 1);
  const reset2 = await send(code, p2, "reset", reset1.snapshot.revision);
  assert.equal(reset2.snapshot.strokes, 0);
  const left = await send(code, p1, "leave", reset2.snapshot.revision);
  assert.equal(left.snapshot.role, null);
  assert.equal(left.snapshot.participants, 1);
  const other = await send(code2, p1, "join");
  assert.equal(other.snapshot.participants, 1);
  assert.equal(other.snapshot.strokes, 0);
  assert.equal((await send(code, p2, "poll")).snapshot.role, "row");
});
function createHangzhouMemberForTest() { return createHangzhouRoomCode(); }

test("cross-origin, invalid input and well-formed missing rooms are distinguished", async () => {
  const {db, endpoint, send} = fixture();
  const code = createHangzhouRoomCode(), guest = createHangzhouRoomCode();
  const wrongOrigin = await handleHangzhouRoom(new Request(endpoint, {method:"POST", headers:{origin:"https://else.test"}}), db);
  assert.equal(wrongOrigin.status, 403);
  assert.equal((await send("x", guest, "join")).error, "invalid_request");
  assert.equal((await send(code, guest, "poll")).error, "missing_room");
});

test("dragon room boards 2–4 distinct sailors and advances only after all occupied roles contribute",async()=>{
  const {send}=fixture(), code="d-"+createHangzhouRoomCode();
  const people=Array.from({length:5},createHangzhouRoomCode);
  const alone=(await send(code,people[0],"join")).snapshot;
  assert.equal(alone.mode,"dragon");
  assert.equal((await send(code,people[0],"paddle",alone.revision)).error,"waiting_for_partner");
  for (let p=1;p<4;p++) assert.equal((await send(code,people[p],"join")).snapshot.role,p+1);
  assert.equal((await send(code,people[4],"join")).error,"dragon_full");
  for(let leg=0;leg<3;leg++){
    let next=(await send(code,people[0],"poll")).snapshot;
    assert.equal(next.leg,leg);
    for(let i=0;i<4;i++){
      const r=await send(code,people[i],"paddle",next.revision);
      assert.equal(r.error,null);next=r.snapshot;
      assert.equal(next.leg,leg+Number(i===3));
      if(i<3)assert.equal((await send(code,people[i],"paddle",next.revision)).error,"awaiting_confirmation");
    }
  }
  const final=(await send(code,people[3],"poll")).snapshot;
  assert.deepEqual([final.leg,final.complete,final.readyCount],[3,true,0]);
  assert.equal((await send(code.replace(/^d-/,""),people[4],"poll")).error,"missing_room");
});
