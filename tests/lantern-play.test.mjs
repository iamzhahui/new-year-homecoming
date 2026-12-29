import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lanternRoutes } from '../app/station-ui/lantern-trail.mjs';
import { lanternHint, lanternTitle, newLanternRound, playLantern } from '../app/station-ui/lantern-play.mjs';

const stops = Object.entries(lanternRoutes).flatMap(([city, ids]) =>
  ids.map((id, index) => ({ city, id, index, round: newLanternRound(city, id, index) })));
const rounds = kind => stops.filter(stop => stop.round.kind === kind).map(stop => stop.round);

function assertFinal(state) {
  assert.equal(state.won, true);
  assert.equal(playLantern(state, 0), state);
  assert.equal(lanternHint(state), state);
}

function solveWithHints(round) {
  let state = round;
  for (let move = 0; !state.won && move < 12; move++) {
    const hint = lanternHint(state);
    assert.ok(Number.isInteger(hint.hint));
    state = playLantern(hint, hint.hint);
  }
  assertFinal(state);
  return state;
}

test('Nine cities rotate three local games. Each stop has a stable board and bilingual title', () => {
  assert.equal(Object.keys(lanternRoutes).length, 9);
  const titles = new Set();
  for (const city of Object.keys(lanternRoutes)) {
    const cityStops = stops.filter(stop => stop.city === city);
    const kinds = cityStops.map(stop => stop.round.kind);
    assert.deepEqual(new Set(kinds.slice(0, 3)), new Set(['lights', 'pairs', 'trail']));
    assert.equal(new Set(cityStops.map(s => JSON.stringify(s.round.board))).size, cityStops.length, city);
    for (const { id, index, round } of cityStops) {
      assert.equal(round.kind, kinds[index % 3]);
      assert.equal(round.won, false);
      assert.deepEqual(newLanternRound(city, id, index), round);
      const zh = lanternTitle(city, id, false, index);
      const en = lanternTitle(city, id, true, index);
      assert.match(zh, /^[\u3400-\u9fff]+$/);
      assert.match(en, /^[a-z ]+$/i);
      titles.add(zh);
      for (const bad of [-1, round.board.length, null, 1.5, '1']) assert.equal(playLantern(round, bad), round);
    }
  }
  assert.equal(titles.size, 27);
});

test('Lighting one lamp flips itself and only orthogonal neighbours. Every switch pattern can recover', () => {
  for (const round of rounds('lights')) {
    assert.ok(round.board.includes(false));
    assert.ok(solveWithHints(round).board.every(Boolean));
  }
  const [initial] = rounds('lights');
  const states = new Map([[initial.board.join(), initial]]);
  for (const state of states.values()) {
    if (state.won) continue;
    for (let i = 0; i < 9; i++) {
      const next = playLantern(state, i);
      const expected = state.board.map((lit, j) => {
        const toggle = i === j || Math.abs(i - j) === 3 ||
          (Math.abs(i - j) === 1 && Math.floor(i / 3) === Math.floor(j / 3));
        return toggle ? !lit : lit;
      });
      assert.deepEqual(next.board, expected);
      assert.equal(next.won, expected.every(Boolean));
      if (!states.has(expected.join())) states.set(expected.join(), next);
    }
    assert.ok(solveWithHints(state).board.every(Boolean));
  }
  assert.equal(states.size, 512);
});

test('A miss stays visible until another card turns. Matched cards lock and only six pairs win', () => {
  for (const round of rounds('pairs')) {
    assert.equal(new Set(round.board).size, 6);
    assert.equal(lanternHint(round), round);
    const first = playLantern(round, 0);
    assert.equal(playLantern(first, 0), first);
    const other = round.board.findIndex(name => name !== round.board[0]);
    const miss = playLantern(first, other);
    assert.deepEqual(miss.open, [0, other]);
    assert.equal(miss.notice, 'miss');
    assert.equal(miss.matched.length, 0);
    let state = miss;
    for (const motif of new Set(round.board)) {
      const i = round.board.indexOf(motif), j = round.board.lastIndexOf(motif);
      assert.notEqual(i, j);
      state = playLantern(state, i);
      assert.deepEqual(state.open, [i]);
      state = playLantern(state, j);
      assert.equal(playLantern(state, j), state);
      assert.equal(state.won, state.matched.length === 12);
    }
    assertFinal(state);
  }
});

test('All trail solutions are accepted. Invalid moves, early finishes and dead ends are recoverable', () => {
  const seen = new Set();
  for (const round of rounds('trail')) {
    assert.equal(solveWithHints(round).trail.length, 12);
    if (round.solutions.length > 1) seen.add('alternate');
    for (const route of round.solutions) {
      assert.equal(route[0], round.board.indexOf('start'));
      assert.equal(route.at(-1), round.board.indexOf('end'));
      assert.ok(route.indexOf(round.board.indexOf('first')) < route.indexOf(round.board.indexOf('second')));
      let state = round;
      for (const tile of route.slice(1)) {
        for (let i = 0; i < 12; i++) {
          const attempt = playLantern(state, i);
          if (state.trail.includes(i)) {
            assert.deepEqual(attempt.trail, state.trail.slice(0, state.trail.indexOf(i) + 1));
            continue;
          }
          const prev = state.trail.at(-1);
          const distance = Math.abs(prev % 4 - i % 4) + Math.abs(Math.floor(prev / 4) - Math.floor(i / 4));
          if (distance !== 1) assert.equal(attempt.notice, 'near');
          if (['near', 'order', 'early'].includes(attempt.notice)) {
            assert.deepEqual(attempt.trail, state.trail);
            seen.add(attempt.notice);
          } else if (attempt.notice === 'stuck') {
            const hint = lanternHint(attempt);
            assert.equal(hint.notice, 'rewind');
            assert.equal(hint.hint, prev);
            assert.deepEqual(playLantern(hint, hint.hint).trail, state.trail);
            seen.add('stuck');
          }
        }
        state = playLantern(state, tile);
        assert.equal(state.won, state.trail.length === 12);
      }
      assertFinal(state);
    }
  }
  assert.deepEqual(seen, new Set(['alternate', 'near', 'early', 'order', 'stuck']));
});
