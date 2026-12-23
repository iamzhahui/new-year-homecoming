import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceRun,
  launch,
  startRun,
  push,
  recover,
  courses,
  isBetter,
  runResult,
} from "../../../app/stations/hemu/course.mjs";
import { newJourney, advance, jump, mount } from "../../../app/stations/hemu/journey.mjs";
import { daylight, sunlight } from "../../../app/stations/hemu/solar.mjs";
import { readBook, updateBook, emptyBook } from "../../../app/stations/hemu/journal.mjs";
import { distance, byId } from "../../../app/stations/hemu/valley.mjs";

test("a guided ride earns its seal along the trail, a jump does not", () => {
  const j = newJourney();
  const events = [];
  const emit = (...args) => events.push(args);
  jump(j, "stable");
  mount(j, 2, 1, true);
  for (let i = 0; i < 1200 && j.guided; i++) advance(j, 0.03, 0, 0, false, emit);
  assert.equal(j.guided, false);
  assert.ok(distance(j.pos, byId.haden.pos) < 0.001);
  assert.deepEqual(
    events.map((e) => e[0]),
    ["ridge", "ride", "arrive"],
  );
  jump(j, "stable");
  mount(j, 0, 0, true);
  advance(j, 0.04, 1, 0, false, emit);
  assert.equal(j.guided, false);
  jump(j, "haden");
  advance(j, 0.04, 0, 0, false, emit);
  assert.equal(events.filter(([type]) => type === "ride").length, 1);
});
test("fur skis hold the slope. Only a pole push climbs, launch requires reaching the top", () => {
  const r = startRun("fur");
  launch(r);
  advanceRun(r, 3);
  assert.equal(r.phase, "climb");
  assert.equal(r.d, 69);
  push(r);
  advanceRun(r, 2);
  const stopped = r.d;
  assert.ok(stopped < 69);
  advanceRun(r, 3);
  assert.equal(r.d, stopped);
  advanceRun(r, 20, { pole: true });
  assert.equal(r.phase, "ready");
  assert.equal(r.d, 0);
});

test("each assisted line passes all gates even on a low frame budget", () => {
  for (const id of Object.keys(courses))
    for (const fps of [15, 29, 60]) {
      const r = startRun(id, true);
      if (id === "fur") advanceRun(r, 25, { pole: true });
      launch(r);
      for (let i = 0; i < fps * 50 && r.phase !== "finish"; i++) advanceRun(r, 1 / fps);
      assert.equal(r.phase, "finish");
      assert.equal(r.points, r.gates.length);
      assert.equal(r.bestCombo, r.points);
      assert.equal(r.trace.at(-1)[0], courses[id].length);
    }
});

test("braking, soft edge, recovery and saved line comparison", () => {
  const a = startRun("ribbon"),
    b = startRun("ribbon");
  launch(a);
  launch(b);
  advanceRun(a, 2, { brake: true });
  advanceRun(b, 2);
  assert.ok(a.d < b.d);
  advanceRun(a, 4, { steer: 1 });
  assert.equal(a.phase, "rest");
  const d = a.d;
  advanceRun(a, 5);
  assert.equal(a.d, d);
  recover(a);
  a.assist = true;
  advanceRun(a, 60);
  advanceRun(b, 60);
  assert.equal(b.phase, "finish");
  assert.ok(isBetter(runResult(a), runResult(b)));
  assert.ok(!isBetter(runResult(a), runResult(a)));
});

test("Hemu winter light uses the same instant across time zones, replay is explicit", () => {
  const now = new Date("2027-02-06T09:45:00+08:00");
  const { sunrise, sunset } = daylight(now);
  assert.ok(sunrise > 565 && sunrise < 580 && sunset > 1140 && sunset < 1170);
  assert.equal(sunlight("live", now).phase, "dawn");
  assert.deepEqual(sunlight("live", now), sunlight("live", new Date("2027-02-06T01:45:00Z")));
  for (const phase of ["dawn", "day", "dusk", "night"]) assert.equal(sunlight(phase, now).phase, phase);
});

test("two routes, a single local book and no duplicate rewards", () => {
  let b = emptyBook();
  b = updateBook(b, "haden", {}, "valley");
  b = updateBook(b, "haden", {}, "valley");
  b = updateBook(b, "stop", {}, "ski");
  assert.deepEqual(b.stamps, ["valley", "ski"]);
  assert.equal(new Set(b.done).size, 2);
  assert.deepEqual(readBook({ getItem: () => "broken json" }), emptyBook());
  assert.deepEqual(readBook({ getItem: () => JSON.stringify(b) }).stamps, b.stamps);
});

test("a damaged journal drops invalid fields without losing good memories", () => {
  const raw = {
    ...emptyBook(),
    horse: { index: -1, blanket: 2 },
    photo: { url: "bad", time: "12:05" },
    gift: { colour: 3, motif: 1 },
    best: {
      pine: { trace: "bad" },
      fur: {
        time: 2,
        points: 1,
        combo: 1,
        trace: [
          [0, 0],
          [69, 0],
        ],
      },
    },
    prints: [-2, 0, 2, 3, 2],
    stamps: ["valley", "elsewhere"],
    done: ["hut", "invalid"],
  };
  const saved = readBook({ getItem: () => JSON.stringify(raw) });
  assert.equal(saved.horse, null);
  assert.equal(saved.photo, null);
  assert.deepEqual(saved.gift, raw.gift);
  assert.deepEqual(saved.prints, [0, 2]);
  assert.deepEqual(saved.done, ["hut"]);
  assert.deepEqual(saved.stamps, ["valley"]);
  assert.deepEqual(Object.keys(saved.best), ["fur"]);
  assert.deepEqual(
    readBook({
      getItem() {
        throw Error("denied");
      },
    }),
    emptyBook(),
  );
});

test("the uphill fur track clears the flags before returning to the starting line", () => {
  const run = startRun("fur");
  for (let i = 0; i < 220 && run.phase === "climb"; i++) {
    advanceRun(run, 0.05, { pole: true });
    for (const gate of run.gates) if (Math.abs(run.d - gate.d) < 0.8) assert.ok(run.x < gate.x - 4.1);
  }
  assert.equal(run.phase, "ready");
  assert.ok(Math.abs(run.x) < 0.001);
});
