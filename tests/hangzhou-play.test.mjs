import test from "node:test";
import assert from "node:assert/strict";
import {
  HANGZHOU_SCENES, HANGZHOU_SEALS_KEY, initHangzhouPlay, hangzhouControls,
  applyHangzhouAction, hangzhouSealIds, recordHangzhouSeal,
} from "../app/hangzhou-play.mjs";

const runs = new Map(Object.entries({
  "broken-bridge": ["walk", "walk", "lens:1", "capture"],
  "autumn-moon": ["walk", "focus:1", "capture"],
  "su-causeway": ["walk", "walk", "walk"],
  "lotus-garden": ["stem", "leaf", "petal"],
  "twin-peaks": ["lens:1", "wait", "capture"],
  "fish-harbor": ["walk", "fish:1", "print"],
  "three-pools": ["row", "row", "row", "lamp", "lens:1", "capture"],
  "leifeng": ["walk", "walk", "lens:1", "capture"],
  "evening-bell": ["listen", "settle", {id: "wish", value: " 新年平安 "}],
  "willow-shore": ["listen", "side:right", "collect"],
}));
const play = (id, actions, context) => actions.reduce(applyHangzhouAction, initHangzhouPlay(id, context));

test("ten scenes are distinct, with canonical order and separately persisted seals", () => {
  assert.equal(HANGZHOU_SCENES.length, 10);
  assert.deepEqual(HANGZHOU_SCENES.map(s => s.id), [...runs.keys()]);
  assert.equal(new Set(HANGZHOU_SCENES.map(s => s.title)).size, 10);
  assert.equal(HANGZHOU_SEALS_KEY, "west-lake-ten-seals-v1");
});

for (const [id, moves] of runs) {
  test(id + " reachable using only its visible controls; rewards exactly one seal", () => {
    let state = initHangzhouPlay(id);
    for (const [n, act] of moves.entries()) {
      const prev = state;
      const oldView = structuredClone(state.view);
      assert.ok(hangzhouControls(state).some(x => x.id === (act?.id ?? act)));
      state = applyHangzhouAction(state, act);
      assert.deepEqual(prev.view, oldView, "pure transitions");
      assert.notEqual(state.feedback, "");
      assert.equal(state.complete, n === moves.length - 1);
    }
    assert.ok(state.reward);
    assert.deepEqual(recordHangzhouSeal([], state), [id]);
    assert.deepEqual(recordHangzhouSeal([id], state), [id]);
    assert.ok(hangzhouControls(state).some(a => a.id === "reset"));
    assert.equal(applyHangzhouAction(state, "reset").complete, false);
  });
}

test("wrong settings and premature inputs do not award seals", () => {
  for (const [id, actions] of Object.entries({
    "broken-bridge": ["walk", "walk", "lens:2", "capture"],
    "autumn-moon": ["walk", "focus:2", "capture"],
    "su-causeway": ["walk", "walk", "capture"],
    "lotus-garden": ["petal", "leaf", "stem", "petal"],
    "twin-peaks": ["lens:1", "capture"],
    "fish-harbor": ["walk", "fish:0", "print"],
    "three-pools": ["row", "lamp", "row", "row", "capture"],
    "leifeng": ["walk", "walk", "lens:2", "capture"],
    "evening-bell": ["listen", {id: "wish", value:"好"}, "settle", {id: "wish", value:" "}],
    "willow-shore": ["listen", "side:left", "collect"],
  })) {
    const state = play(id, actions);
    assert.equal(state.complete, false, id);
    assert.deepEqual(recordHangzhouSeal([], state), [], id);
  }
});

test("season/lighting and access needs change framing prompts without blocking progress", () => {
  assert.match(play("broken-bridge", runs.get("broken-bridge"), {snow: false}).feedback, /无雪/);
  assert.match(play("broken-bridge", runs.get("broken-bridge"), {snow: true}).feedback, /雪痕/);
  assert.match(play("autumn-moon", runs.get("autumn-moon"), {phase: "夜"}).feedback, /月影/);
  assert.match(play("autumn-moon", runs.get("autumn-moon"), {phase: "昼"}).feedback, /山影/);
  const quiet = play("willow-shore", ["listen"], {findSide: "left"});
  assert.match(quiet.feedback, /静音提示.*左/);
  assert.equal(quiet.view.audioCue, "left");
  assert.equal(play("willow-shore", ["listen", "side:left", "collect"], {findSide: "left"}).complete, true);
});

test("wish is gated on listen and settle, sanitized and not serialized as a seal", () => {
  const waiting = play("evening-bell", ["listen", "settle"]);
  assert.equal(waiting.complete, false);
  assert.equal(applyHangzhouAction(waiting, {id:"wish", value:"吉".repeat(71)}).complete, false);
  const done = applyHangzhouAction(waiting, {id:"wish", value:"  平安  "});
  assert.equal(done.view.wish, "平安");
  assert.deepEqual(recordHangzhouSeal([], done), ["evening-bell"]);
  assert.equal(Object.hasOwn(applyHangzhouAction(done, "reset").view, "wish"), false);
});

test("stored ids are sanitized, deduplicated, ordered and isolated from legacy bits", () => {
  assert.deepEqual(hangzhouSealIds("bad data"), []);
  assert.deepEqual(hangzhouSealIds(15), []);
  assert.deepEqual(hangzhouSealIds('["leifeng","jj-city","broken-bridge","leifeng",2]'), ["broken-bridge","leifeng"]);
  assert.throws(() => initHangzhouPlay("unknown"), /Unknown Hangzhou scene/);
});
