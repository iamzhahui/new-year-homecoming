import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  BY_ID,
  REGIONS,
  STOPS,
  canStand,
  footpath,
  shore,
  sunshine,
  transfers,
  dock,
  inside,
} from '../../../app/stations/sanya/atlas.mjs';
import { buildBay, sailing } from '../../../app/stations/sanya/bay.mjs';
import { buildCape, buildTown } from '../../../app/stations/sanya/west.mjs';
import { buildPark } from '../../../app/stations/sanya/park.mjs';
import { workshop, release } from '../../../app/stations/sanya/props.mjs';
import { hosts, traveler, reclinedLegs } from '../../../app/stations/sanya/people.mjs';
import { orderFor, taste, placeBowl, tableFor } from '../../../app/stations/sanya/kitchen.mjs';
import { createGame } from '../../../app/stations/sanya/games.mjs';
import { veranda } from '../../../app/stations/sanya/veranda.mjs';
import { JOURNEYS, destination, advance } from '../../../app/stations/sanya/journeys.mjs';
import { seaGame, courseAt } from '../../../app/stations/sanya/sea-games.mjs';
import { readJournal, record, persist, JOURNAL_KEY } from '../../../app/stations/sanya/journal.mjs';

// Scene assembly and steering use real Three objects and the Blender export.
// The sign and postcard paint surfaces are stubbed. Check lettering and export in a browser.
globalThis.document = {
  createElement(tag) {
    assert.equal(tag, 'canvas');
    return {
      getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
      toDataURL: () => photo,
    };
  },
};
const kit = {};
const packed = readFileSync(new URL('../../../public/places/sanya/bay-kit.bin', import.meta.url));
const glb = gunzipSync(packed);
const { scene: library } = await new GLTFLoader().parseAsync(
  glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length),
  ''
);
library.traverse((o) => {
  if (o.isMesh) kit[o.name] = o.geometry;
});
const keep = new Set(Object.values(kit));
const scenes = { bay: buildBay, park: buildPark, cape: buildCape, town: buildTown };
function build(name, low = true) {
  const scene = new T.Scene(),
    root = new T.Group();
  scene.add(root);
  const art = workshop(root, name, kit, low);
  const set = scenes[name](art);
  const tick = hosts(art);
  const actor = traveler(root, art);
  art.finish();
  return { name, scene, art, set, actor, tick, root };
}
test('the station kit is a complete GLB within the publishing limit', () => {
  assert.ok(packed.length < 25 * 1024 ** 2);
  assert.equal(glb.readUInt32LE(8), glb.length);
  for (const key of [
    'CoconutPalm',
    'SeaAlmond',
    'FarPalm',
    'BeachHibiscus',
    'Ferry',
    'Waterbike',
    'Float',
    'Board',
    'Acropora',
    'Montipora',
    'Silverjack',
    'Regatta',
  ]) {
    const { color, position } = kit[key].attributes;
    assert.equal(position.count, color.count);
  }
});
test('a return route exists from every transfer and no sport crosses dry land', () => {
  assert.equal(Object.keys(BY_ID).length, STOPS.length);
  for (const p of STOPS) assert.ok(REGIONS[p.region] && p.name.includes('|') && p.verb.includes('|'));
  for (const id in transfers) assert.ok(BY_ID[transfers[id]]);
  for (const inner of [true, false])
    for (let i = 0; i <= 500; i++) {
      const { x, z } = courseAt(i / 500, -4.78, inner);
      assert.ok(shore('bay', x, z) < -1.6, 'too close to land at ' + i);
    }
  for (const long of [false, true])
    for (let i = 0; i <= 80; i++) {
      const { x, z } = sailing(i / 80, false, long);
      const back = sailing(1 - i / 80, true, long);
      assert.ok(Math.hypot(x - back.x, z - back.z) < 1e-8);
      assert.ok(shore('bay', x, z) < -1.3);
    }
});
for (const name of Object.keys(scenes))
  test(name + ' has collision-free walks to every activity', () => {
    const { root, art } = build(name);
    const free = (x, z) => canStand(name, x, z, art.blocks);
    for (const p of STOPS.filter((q) => REGIONS[q.region].scene === name)) {
      const entry = BY_ID[REGIONS[p.region].home];
      assert.ok(free(p.x, p.z), p.id);
      const route = footpath(entry, p, free, art.blocks);
      assert.ok(route, p.id);
      let previous = entry;
      for (const to of route) {
        const n = Math.max(1, Math.ceil(Math.hypot(to.x - previous.x, to.z - previous.z) * 12));
        for (let i = 1; i <= n; i++) {
          const x = previous.x + ((to.x - previous.x) * i) / n,
            z = previous.z + ((to.z - previous.z) * i) / n;
          assert.ok(free(x, z), p.id + ' blocked at ' + x + ',' + z);
        }
        previous = to;
      }
      assert.equal(previous.id, p.id);
    }
    if (name === 'bay') assert.equal(footpath(BY_ID.pier, BY_ID.landing, free, art.blocks), null);
    release(root, keep);
  });
test('Sanya daylight follows the local day, and replay never changes the clock', () => {
  const t = Date.UTC(2027, 1, 5, 16, 8);
  assert.equal(sunshine(t).clock, '00:08');
  assert.equal(sunshine(t).night, 1);
  const dawn = sunshine(t, 'dawn');
  assert.ok(dawn.x > 0.8 && dawn.up > 0 && dawn.z > 0);
  assert.ok(sunshine(t, 'dusk').x < -0.8);
  assert.equal(sunshine(t, 'day').day, 1);
  assert.equal(sunshine(t).clock, '00:08');
});

const photo = 'data:image/jpeg;base64,AAAA';
const api = { step() {}, cue() {}, note() {} };
function startGame(world, id, options = {}) {
  const root = new T.Group();
  world.scene.add(root);
  const { scene, actor, art } = world;
  const cam = new T.PerspectiveCamera(options.aspect > 0.9 ? 55 : 65, options.aspect ?? 390 / 844, 0.04, 390);
  const focus = new T.Vector3();
  const event = {},
    cues = [];
  const context = {
    world,
    actor,
    art,
    root,
    scene,
    cam,
    focus,
    kit,
    start: BY_ID[id],
    phase: 'live',
    options: { assist: true, create: seaGame, relax: veranda, ghost: {}, ...options },
    prefs: { low: true },
    audio: {
      ...api,
      cue(name) {
        cues.push(name);
      },
    },
    shot: options.shot ?? (() => photo),
    update: (obj) => Object.assign(event, obj),
  };
  const game = createGame(context);
  function frame(i, step = 1 / 30, press = false) {
    game.frame(step, i * step, { x: 0, y: 0, press });
    for (const v of [...cam.position, ...cam.quaternion, ...actor.body.position])
      assert.ok(Number.isFinite(v), id);
  }
  function end() {
    game.dispose?.();
    release(root, keep);
    actor.body.visible = world.root.visible = true;
  }
  // Use the same projected locations a player sees. No direct writes to score
  // or internal game state when testing pointer interaction.
  const coords = (name, offset = new T.Vector3()) => {
    const o = typeof name === 'string' ? root.getObjectByName(name) : name;
    assert.ok(o, name);
    cam.updateMatrixWorld();
    const p = o.localToWorld(offset).project(cam);
    assert.ok(
      Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1,
      o.name + ' outside lens ' + p.toArray()
    );
    return [p.x, p.y];
  };
  return { frame, game, event, end, cam, cues, root, coords };
}

for (const [name, games] of Object.entries({
  bay: { rock: 1, veranda: 1, reef: 10, 'reef-photo': 4, jet: 1000, surf: 1000, 'surf-in': 1000, fly: 3 },
  park: { drop: 1, race: 3, shark: 1, river: 3, funnel: 6, wave: 5, splash: 2 },
  cape: { horizon: 1 },
}))
  test(name + ' activities can be played to their real finish in assisted mode', () => {
    const world = build(name);
    for (const [key, score] of Object.entries(games)) {
      const inner = key === 'surf-in' || key === 'reef-photo',
        id = inner ? key.split('-')[0] : key;
      const { game, frame, event, end } = startGame(world, id, inner ? { choice: 1 } : {});
      try {
        frame(0);
        if (id === 'drop') {
          assert.equal(event.progress, 0);
          assert.match(event.action, /开舱/);
          game.action();
        }
        if (['rock', 'veranda'].includes(id)) {
          game.action('assist');
          frame(1);
          game.action();
        }
        for (let i = 1; i <= 30 * 65 && !game.result; i++) frame(i);
        const result = game.result;
        assert.ok(result, id + ' never ended, last status ' + event.status);
        assert.notEqual(result.earned, false, id);
        assert.ok(result.score >= score, key + ' scored ' + result.score + ' ' + result.detail);
        if (['jet', 'surf'].includes(id)) {
          assert.equal(result.track, key);
          assert.equal(result.ghost.length, 181);
          assert.match(result.detail, /8 道/);
          if (id === 'jet') assert.match(result.detail, /3 封/);
        }
        if (key === 'reef') assert.deepEqual(result.reef, [6, 3, 1]);
        if (key === 'reef-photo') {
          assert.deepEqual(result.found, ['clown', 'antler', 'reefhouse', 'silver']);
          for (const k of result.found) assert.equal(result.photos[k], photo);
        }
        if (id === 'shark') assert.deepEqual(result.found, ['shark']);
      } finally {
        end();
      }
    }
    release(world.root, keep);
  });

test('missing the shark grants no discovery, retrying and shooting does', () => {
  const world = build('park');
  let b = readJournal(null);
  for (const retry of [false, true]) {
    let open = false,
      shutter = 0;
    const { game, frame, end, event } = startGame(world, 'shark', {
      assist: false,
      shot() {
        assert.ok(open);
        shutter++;
        return photo;
      },
    });
    for (let i = 0; i < 30 * 22 && !game.result; i++) {
      frame(i);
      if (i === (retry ? 119 : 5)) {
        open = true;
        game.action();
        open = false;
        assert.equal(event.thumbnail, retry ? photo : undefined);
        assert.equal(game.saved()?.photo, retry ? photo : undefined);
      }
    }
    assert.equal(game.result.earned, retry);
    assert.equal(shutter, Number(retry));
    assert.equal(game.result.photo, retry ? photo : undefined);
    b = record(b, { ...game.result, id: 'shark' });
    assert.equal(b.stamp, retry);
    assert.equal(b.fish.length, retry ? 1 : 0);
    end();
  }
  assert.equal(b.portraits.shark, photo);
  release(world.root, keep);
});

test('a quiet activity earns the stamp, only eight snapshots are kept, two surf routes save independently', () => {
  const db = new Map([['legacy-key', 'unchanged']]);
  const store = { getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v) };
  let b = readJournal(store);
  const log = (payload, when = 1) => {
    b = record(b, payload, when);
  };
  log({ id: 'pier' });
  assert.equal(b.stamp, false);
  log({ id: 'bridge', tune: [2, 4, 1, 0] });
  assert.equal(b.stamp, true);
  log({ id: 'paper', cut: [0, 5, 10] });
  log({ id: 'surf', score: 703, track: 'surf-in', ghost: [0, 1] });
  log({ id: 'surf', score: 355, track: 'surf', ghost: [0, -1] });
  log({ id: 'surf', score: 520, track: 'surf-in', ghost: [0, 4] });
  log({ id: 'reef', found: ['clown'], photos: { clown: photo } });
  for (let i = 0; i < 13; i++) log({ id: 'camera', photo }, i);
  log({ id: 'post', card: { ...b.photos[0], caption: 0, ink: 1 } });
  assert.equal(persist(store, JOURNAL_KEY, b), true);
  assert.equal(persist(null, JOURNAL_KEY, b), false);
  assert.equal(db.get('legacy-key'), 'unchanged');
  const r = readJournal(store);
  assert.equal(r.photos.length, 8);
  assert.equal(r.photos[7].when, 5);
  assert.equal(r.card.when, 12);
  assert.equal(r.done.camera, undefined);
  assert.deepEqual(r.ghost, { 'surf-in': [0, 1], surf: [0, -1] });
  assert.equal(r.best['surf-in'], 703);
  assert.equal(r.best.surf, 355);
  assert.deepEqual(r.tune, b.tune);
  assert.deepEqual(r.cut, b.cut);
  assert.deepEqual(r.fish, ['clown']);
  assert.equal(r.portraits.clown, photo);
  db.set(JOURNAL_KEY, '{');
  assert.equal(readJournal(store).stamp, false);
  db.set(
    JOURNAL_KEY,
    JSON.stringify({
      done: { pier: 1 },
      photos: [{ id: 'constructor', src: photo, when: 1 }],
      ghost: { jet: [9] },
      fish: ['unknown'],
      tune: [6, 3.2, 5],
      cut: [2, 15],
      stamp: true,
    })
  );
  const fixed = readJournal(store);
  assert.equal(fixed.stamp, false);
  assert.deepEqual(fixed.ghost, {});
  assert.deepEqual(fixed.tune, [5]);
  assert.deepEqual(fixed.cut, [2]);
  assert.equal(fixed.photos.length + fixed.fish.length, 0);
});

test('the five optional routes advance only when the chosen stop is completed', () => {
  for (const [key, { stops }] of Object.entries(JOURNEYS)) {
    assert.equal(stops.length, 3);
    let route = { key, index: 0 };
    for (const id of stops) {
      assert.ok(BY_ID[id] && !transfers[id]);
      assert.equal(destination(route), id);
      assert.equal(advance(route, { id: 'camera' }), route);
      assert.equal(advance(route, { id, earned: false }), route);
      route = advance(route, { id });
    }
    assert.equal(destination(route), null);
  }
  assert.equal(advance(null, { id: 'reef' }), null);
});

test('the chime show plays your own notes on both seats and restores the sky without a timer gate', () => {
  const world = build('bay');
  const played = [];
  api.note = (n) => played.push(n);
  const tune = [3, 2, 5, 4, 1, 2, 5, 0];
  try {
    const { frame, game, event, end } = startGame(world, 'veranda', {
      phase: 'dusk',
      choice: 1,
      tune,
      cut: [1, 2, 9],
    });
    frame(0);
    assert.equal(game.phase, 'dusk');
    game.action('tune');
    for (let i = 0; i <= 30 * 22; i++) {
      if (i === 40) game.action('seat');
      if (i === 98) game.action('sip');
      if (i === 185) game.action('seat');
      frame(i);
      if (i === 45) assert.equal(event.phase, 'night');
      assert.equal(game.result, undefined);
    }
    assert.equal(game.phase, 'dusk');
    assert.deepEqual(played, [3, 2, 5, 4, 1, 1, 2, 5, 0]);
    game.action();
    assert.equal(game.result.score, 1);
    end();
  } finally {
    api.note = () => {};
    release(world.root, keep);
  }
});

test('two players ready separately, race on their own lanes and get a real tie or a win', () => {
  const world = build('park');
  for (const first of ['left', 'right', 'tie']) {
    const { frame, game, event, end } = startGame(world, 'race', { assist: false, duo: true });
    try {
      game.action('left');
      frame(0);
      assert.equal(event.pair[0].lit, true);
      assert.equal(event.pair[1].lit, false);
      for (let i = 1; i <= 50; i++) frame(i);
      assert.equal(event.progress, 0);
      assert.equal(game.key('KeyJ', true), true);
      assert.equal(event.pair[1].lit, false);
      game.key('KeyJ', false);
      for (let i = 51; i < 30 * 23 && !game.result; i++) {
        frame(i);
        if (event.status.includes('红')) {
          for (const side of event.pair) {
            if ((side.side === first || first === 'tie') && side.lit) game.action(side.side);
          }
        }
      }
      const [a, b] = game.result.times;
      assert.deepEqual(game.result.scores, [first === 'right' ? 0 : 3, first === 'left' ? 0 : 3]);
      assert.ok(first === 'left' ? a < b : first === 'right' ? a > b : a === b);
      const journal = record(readJournal(null), { id: 'race', ...game.result });
      assert.equal(journal.stamp, true);
      assert.equal(journal.best.race, undefined);
    } finally {
      end();
    }
  }
  release(world.root, keep);
});

test('the result uses the finish line, and a shared raft rewards only the correct side', () => {
  const world = build('park');
  const single = startGame(world, 'race');
  for (let i = 0; i < 30 * 20 && !single.game.result; i++) single.frame(i);
  assert.match(single.game.result.detail, /你先到/);
  single.end();
  for (const correct of [false, true]) {
    const { frame, game, event, end } = startGame(world, 'funnel', { duo: true, assist: false });
    game.action('left');
    game.action('right');
    for (let i = 0; i <= 30 * 24 && !game.result; i++) {
      frame(i);
      const index = event.pair.findIndex((b) => b.lit);
      if (index !== -1 && event.status.includes('压弯'))
        game.key((correct ? index : 1 - index) ? 'KeyJ' : 'KeyF', false);
    }
    assert.equal(game.result.score, correct ? 6 : 0);
    assert.equal(game.result.earned, correct);
    end();
  }
  release(world.root, keep);
});

test('the actual ferry hull clears all three wooden piers on direct and scenic sailings', () => {
  const v = kit.Ferry.attributes.position;
  const occupied = new Map();
  for (let j = 0; j < v.count; j++) {
    if (v.getY(j) > 1.2) continue;
    const x = v.getX(j),
      z = v.getZ(j);
    occupied.set(Math.round(x * 200) + ',' + Math.round(z * 200), [x, z]);
  }
  const piers = Object.values(dock);
  for (const long of [false, true])
    for (const reverse of [false, true]) {
      for (let i = 0; i <= 360; i++) {
        const { x, z, facing } = sailing(i / 360, reverse, long);
        const c = Math.cos(facing),
          s = Math.sin(facing);
        for (const [a, b] of occupied.values()) {
          const x1 = x + c * a + s * b,
            z1 = z - s * a + c * b;
          assert.ok(shore('bay', x1, z1) < -1.3);
          assert.ok(!piers.some((pier) => inside(pier, x1, z1, 0.18)));
        }
      }
    }
});

test('the coconut stand changes orders, accepts help and saves your own toppings', () => {
  for (let i = 0; i < 7; i++) {
    const order = orderFor(i);
    const third = [0, 1, 2, 3, 4, 5].find((v) => !order.likes.includes(v));
    const ingredients = [...order.likes, third];
    assert.equal(taste(order, order.likes, order.line), 'ingredients');
    assert.equal(taste(order, ingredients, order.line - 12), 'more');
    assert.equal(taste(order, ingredients, 100), 'less');
    assert.equal(taste(order, ingredients, order.line), 'ready');
    const b = record(readJournal(null), { id: 'cooler', dessert: ingredients });
    assert.deepEqual(readJournal({ getItem: () => JSON.stringify(b) }).dessert, ingredients);
    assert.equal(b.stamp, true);
  }
  const table = tableFor(0);
  assert.equal(new Set(table.flatMap((person) => person.wants)).size, 6);
  assert.notDeepEqual(table, tableFor(1));
  let seats = placeBowl([null, null, null], 1, 2);
  seats = placeBowl(seats, 0, 2);
  assert.deepEqual(seats, [2, null, null]);
  assert.deepEqual(placeBowl(seats, 0, 2), [null, null, null]);
});

test('a wide shipping lane separates two usable docks with a real offshore detour', () => {
  for (const long of [false, true]) {
    const a = sailing(0, false, long),
      b = sailing(1, false, long);
    assert.ok(b.x - a.x > 180);
    assert.ok(Math.abs(a.x - BY_ID.pier.x) < 10);
    assert.ok(b.x > dock.island[0] && b.x < dock.island[2] && Math.abs(b.z - dock.island[3]) < 3);
    const mid = sailing(0.5, false, long);
    assert.ok(shore('bay', mid.x, mid.z) < -70);
    assert.ok(long ? mid.z > 45 : Math.abs(mid.z) < 5);
  }
});
test('night shells launch, illuminate the sea and sound once after the visual burst', async () => {
  const { fireworks } = await import('../../../app/stations/sanya/fireworks.mjs');
  const root = new T.Group(),
    cam = new T.PerspectiveCamera(),
    sounds = [];
  const show = fireworks(root, false),
    audio = { firework: (kind) => sounds.push(kind) };
  const step = (t, on = true) => show.frame(t, cam, on, audio);
  step(0, false);
  assert.deepEqual(sounds, []);
  step(1);
  assert.deepEqual(sounds, ['rise']);
  const anchor = root.children[0].position.clone();
  cam.position.x += 4;
  step(2.1);
  assert.ok(show.glow.r > 0 && show.reflection.equals(anchor));
  assert.deepEqual(sounds, ['rise']);
  step(2.23);
  step(2.24);
  assert.deepEqual(sounds, ['rise', 'boom']);
  step(3, false);
  assert.ok(root.children.every((o) => !o.visible));
  assert.equal(show.glow.r, 0);
  release(root);
});

test('firework synthesis is gesture gated and respects both mute and ambience', async () => {
  const { soundscape } = await import('../../../app/stations/sanya/sound.mjs');
  const starts = [];
  const param = () => ({
    setValueAtTime() {},
    setTargetAtTime() {},
    exponentialRampToValueAtTime(v) {
      assert.ok(v > 0);
    },
  });
  const source = () => ({
    gain: param(),
    frequency: param(),
    Q: param(),
    connect(dest) {
      return dest;
    },
    start(t) {
      starts.push(t);
    },
    stop() {},
  });
  let clock = 10;
  class Audio {
    state = 'running';
    sampleRate = 48000;
    get currentTime() { return clock; }
    createGain = source;
    createBufferSource = source;
    createBiquadFilter = source;
    createOscillator = source;
    createBuffer(_, length) {
      const data = new Float32Array(length);
      return { getChannelData: () => data };
    }
  }
  const sound = soundscape({ mute: false });
  const before = [globalThis.window, globalThis.AudioContext];
  try {
    globalThis.window = { AudioContext: Audio };
    globalThis.AudioContext = Audio;
    sound.firework('rise');
    assert.equal(starts.length, 0);
    sound.unlock();
    const initial = starts.length;
    sound.firework('rise');
    assert.equal(starts.length, initial);
    sound.firework('boom');
    // The main report and its crackle are baked into one shared sample.
    assert.equal(starts.length, initial + 1);
    const beforeRide = starts.length;
    for (const cue of ['lock', 'tick', 'release', 'splash']) sound.cue(cue);
    assert.ok(starts.length >= beforeRide + 7);
    const count = starts.length;
    clock++;
    sound.settings(true, 0.8, 0.4);
    sound.cue('release');
    sound.firework('boom');
    sound.settings(false, 0, 0.4);
    sound.firework('boom');
    assert.equal(starts.length, count);
    sound.settings(false, 0.8, 0.4);
    sound.firework('boom');
    assert.equal(starts.length, count + 1);
  } finally {
    [globalThis.window, globalThis.AudioContext] = before;
  }
});

test('capsule waits, closes, releases the floor, accelerates and resets for another rider', () => {
  const world = build('park');
  const { floor, door, shell } = world.set.capsule;
  const { game, frame, cam, event, cues, end } = startGame(world, 'drop', { assist: false });
  const pos = world.actor.body.position;
  let i = 0;
  const advance = (n) => {
    for (let j = 0; j < n; j++) frame(++i, 0.01);
  };
  advance(500);
  const top = pos.y;
  assert.equal(event.stage, 'ready');
  assert.equal(world.actor.head.visible, false);
  game.look(0, 400);
  advance(1);
  assert.ok(cam.getWorldDirection(new T.Vector3()).y < -0.98);
  game.action();
  game.action();
  advance(379);
  assert.equal(door.rotation.y, 0);
  assert.equal(floor.position.x, 0);
  assert.equal(pos.y, top);
  assert.deepEqual(cues, ['lock', 'tick', 'tick', 'tick']);
  advance(7);
  assert.ok(floor.position.x > 0.7 && floor.position.x < 1.4);
  assert.equal(pos.y, top);
  advance(6);
  assert.ok(floor.position.x > 1.8);
  assert.equal(event.stage, 'fall');
  advance(35);
  const first = top - pos.y;
  advance(35);
  assert.ok(first > 0.55 && top - pos.y > 3 * first);
  assert.equal(cues.filter((x) => x === 'release').length, 1);
  while (event.stage !== 'splash' && i < 1500) advance(1);
  game.action();
  advance(22);
  assert.ok(cues.includes('hit') && cues.includes('splash') && !cues.includes('snap'));
  assert.match(event.status, /破浪/);
  end();
  assert.equal(world.actor.head.visible, true);
  assert.equal(world.actor.body.rotation.x, 0);
  assert.equal(floor.position.x, 0);
  const steady = startGame(world, 'drop', { steady: true });
  steady.frame(0);
  assert.equal(shell.visible, false);
  assert.ok(steady.cam.position.distanceTo(pos) > 10);
  steady.end();
  assert.ok(shell.visible);
  release(world.root, keep);
});

test('solo park cameras start within eye distance, including the funnel entry', () => {
  const world = build('park');
  for (const id of ['race', 'river', 'wave', 'shark', 'funnel', 'splash']) {
    const { frame, cam, end } = startGame(world, id);
    frame(1);
    const pos = world.actor.body.position;
    assert.ok(cam.position.distanceTo(pos) < 1.6, id);
    if (id === 'funnel') {
      assert.ok(pos.y > 13);
      for (let i = 2; i < 76; i++) frame(i);
      assert.ok(pos.y < 4);
    }
    end();
  }
  release(world.root, keep);
});

function playByHand(world, id, aspect = 16 / 9, choice = 0) {
  const run = startGame(world, id, { assist: false, aspect, choice });
  let frame = 0;
  run.advance = (seconds, press = false) => {
    for (let i = 0; i < Math.round(seconds * 30) && !run.game.result; i++) run.frame(frame++, 1 / 30, press);
  };
  run.advance(0.07);
  return run;
}
test('single-lane boosts accept Space and both Shift keys once per ring, without key repeat', () => {
  const world = build('park');
  const { frame, end, game, event, cues } = startGame(world, 'race', { assist: false });
  const inputs = ['Space', 'ShiftLeft', 'ShiftRight'];
  let i = 0;
  for (let n = 0; n < 660 && !game.result; n++) {
    frame(n);
    if (!event.lit) continue;
    assert.match(event.shortcut, /Space/);
    const before = cues.length;
    assert.equal(game.key(inputs[i], true), true);
    assert.equal(cues.length, before);
    assert.equal(game.key(inputs[i++], false), true);
    assert.equal(event.lit, false);
  }
  assert.equal(i, 3);
  assert.equal(game.result.scores[0], 3);
  end();
  const duo = startGame(world, 'race', { assist: false, duo: true });
  assert.equal(duo.game.key('Space', false), false);
  assert.equal(duo.game.key('KeyF', false), true);
  duo.end();
  release(world.root, keep);
});

test('splash uses transparent animated sheets, foam wash and a fine ballistic mist, then fades', () => {
  const world = build('park');
  const { game, root, end, frame } = startGame(world, 'drop', { assist: false });
  const spray = root.getObjectByName('bow-wave');
  assert.equal(spray.visible, false);
  assert.equal(spray.children.filter((o) => o.isMesh).length, 3);
  const mist = spray.children.find((o) => o.isPoints);
  assert.ok(mist.geometry.attributes.size.count >= 500);
  assert.ok(
    spray.children.every(
      (o) => o.material.isShaderMaterial && o.material.transparent && !o.material.depthWrite
    )
  );
  game.action();
  let crest = 0;
  for (let i = 0; i < 510 && !game.result; i++) {
    frame(i);
    if (spray.visible) crest = Math.max(crest, mist.material.uniforms.force.value);
  }
  assert.ok(crest > 0.75);
  assert.equal(spray.visible, false);
  end();
  release(world.root, keep);
});

test('the full Tianya landmark fits both lenses and every cape recliner faces the sea', () => {
  const world = build('cape');
  const rock = world.root.getObjectByName('天涯');
  assert.ok(world.art.seats.length > 3);
  for (const s of world.art.seats) {
    assert.ok(s.dz === 1 && s.dx === 0);
    assert.ok(shore('cape', s.x, s.z + 18) < 0);
  }
  for (const aspect of [390 / 844, 16 / 9]) {
    const { game, end, cam, event } = playByHand(world, 'horizon', aspect, 1);
    assert.equal(event.centered, true);
    cam.updateMatrixWorld();
    const attr = rock.geometry.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const p = rock.localToWorld(new T.Vector3().fromBufferAttribute(attr, i));
      if (p.y < 0.6) continue;
      p.project(cam);
      assert.ok(Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.94, 'clipped ' + p.toArray());
    }
    game.action();
    assert.equal(game.result.capture, true);
    end();
  }
  release(world.root, keep);
});

test('the coconut rises to the mouth once, has a hand, and lands on its original coaster', () => {
  const world = build('bay');
  for (const aspect of [390 / 844, 16 / 9]) {
    const { root, coords, game, cues, advance, cam, end } = playByHand(world, 'veranda', aspect);
    const cup = root.getObjectByName('coconut'),
      hand = root.getObjectByName('coconut-grip');
    const origin = cup.position.clone();
    game.tap(...coords(cup, new T.Vector3(0, 0.13, 0)));
    advance(1.26);
    game.action('sip');
    advance(0.19);
    assert.ok(hand.visible);
    const tip = cup.localToWorld(new T.Vector3(-0.054, 0.406, 0.212));
    assert.ok(Math.abs(tip.distanceTo(cam.position) - 0.118) < 0.005);
    cam.updateMatrixWorld();
    assert.ok(tip.project(cam).y < -1, 'straw reaches the lips below the view');
    assert.ok(cup.position.y > origin.y);
    advance(1.61);
    assert.deepEqual(
      cues.filter((x) => x === 'sip'),
      ['sip']
    );
    assert.ok(cup.position.distanceTo(origin) < 0.015);
    end();
  }
  release(world.root, keep);
});

test('the default reef route feeds six fish, inspects three actual shells and nets then releases a moving crab', () => {
  const world = build('bay');
  for (const aspect of [16 / 9, 390 / 844]) {
    const { game, root, advance, coords, event, end, cues } = playByHand(world, 'reef', aspect);
    assert.match(event.action, /撒/);
    for (let i = 0; i < 3; i++) {
      game.tap(0.1, 0.02);
      advance(0.25);
      assert.ok(root.getObjectByName('diving-glove').visible);
      advance(3.2);
      assert.equal(event.progress, (i + 1) / 5);
    }
    assert.equal(event.progress, 0.6);
    assert.equal(cues.filter((s) => s === 'bubble').length, 6);
    game.action('shell');
    advance(1);
    const shells = root.getObjectsByProperty('name', 'scallop');
    assert.equal(shells.length, 3);
    for (const shell of shells) {
      const start = shell.position.clone();
      game.tap(...coords(shell));
      advance(0.2);
      const hand = root.getObjectByName('diving-glove').position;
      const sand = 0.14 * Math.sin(hand.x * 0.46) * Math.cos(hand.z * 0.64);
      assert.ok(hand.y >= sand + 0.072, 'scooping hand must stay above sand');
      advance(0.47);
      assert.ok(shell.position.distanceTo(start) > 1);
      advance(0.8);
      assert.equal(shell.visible, false);
    }
    assert.equal(event.progress, 0.9);
    assert.ok(game.key('Digit3', false));
    advance(1.15);
    game.tap(0, 0.99);
    advance(0.88);
    assert.equal(event.progress, 0.9);
    const crab = root.getObjectByName('sand-crab');
    for (let i = 0; i < 6 && !event.action?.includes('放生'); i++) {
      game.tap(...coords(crab, new T.Vector3(0, 0.16, 0)));
      advance(1);
    }
    assert.match(event.action, /放生/);
    assert.ok(root.getObjectByName('dip-net').visible);
    assert.match(event.hint, /放生/);
    assert.equal(event.progress, 0.9);
    game.action();
    advance(1.3);
    assert.equal(event.progress, 1);
    assert.ok(!root.getObjectByName('dip-net').visible);
    game.action();
    advance(0.07);
    assert.deepEqual(game.result.reef, [6, 3, 1]);
    assert.equal(game.result.photo, undefined);
    const b = record(readJournal(null), { id: 'reef', ...game.result });
    assert.deepEqual(readJournal({ getItem: () => JSON.stringify(b) }).reef, [6, 3, 1]);
    end();
  }
  release(world.root, keep);
});

test('narrow portrait dive keeps shells and running crab in reach, tapping the tool restores aim', () => {
  const world = build('bay');
  for (const aspect of [360 / 820, 390 / 844, 16 / 9]) {
    const { game, root, advance, coords, end } = playByHand(world, 'reef', aspect);
    game.key('Digit2');
    advance(1);
    for (const item of root.getObjectsByProperty('name', 'scallop')) {
      for (const side of [-1, 1]) coords(item, new T.Vector3(0.37 * side, 0.08, 0.05));
    }
    game.key('Digit3');
    advance(1);
    game.look(260, 60);
    advance(0.3);
    game.action('crab');
    advance(1);
    const crab = root.getObjectByName('sand-crab');
    for (let i = 0; i < 54; i++) {
      advance(0.1);
      for (const side of [-1, 1]) coords(crab, new T.Vector3(0.416 * side, 0.2, 0.2));
    }
    end();
  }
  release(world.root, keep);
});

test('courtyard has an open path and solid walls, drag delivery, wrong order recovery and seating', () => {
  const world = build('town'),
    free = (x, z) => canStand('town', x, z, world.art.blocks);
  for (let x = BY_ID.supper.x; x < 9.9; x += 0.1) {
    assert.ok(free(x, -15), 'gate ' + x);
    assert.ok(world.set.yard.near(x, -15) || x - BY_ID.supper.x < 2.9);
  }
  assert.ok(footpath(BY_ID.supper, { x: 14.91, z: -15 }, free, world.art.blocks));
  assert.equal(free(6.35, -12), false);
  for (const aspect of [390 / 844, 16 / 9]) {
    const { game, coords, advance, event, end } = playByHand(world, 'supper', aspect);
    advance(1.42);
    function drag(dish, order) {
      assert.equal(game.point('down', ...coords('table-bowl-' + dish)), true);
      const goal = coords('order-' + order);
      game.point('move', ...goal);
      advance(0.15);
      game.point('up', ...goal);
      advance(0.83);
    }
    drag(0, 0);
    assert.equal(event.progress, 0);
    drag(0, 1);
    assert.equal(event.progress, 1 / 3);
    const at = coords('table-bowl-1');
    game.point('down', ...at);
    game.point('up', ...at);
    game.tap(...coords('order-2'));
    advance(0.84);
    assert.equal(event.progress, 2 / 3);
    game.key('Digit3', false);
    game.key('Digit1', false);
    advance(2.4);
    assert.equal(game.result.score, 3);
    assert.ok(world.set.yard.served.every(Boolean));
    const landing = game.landing();
    assert.ok(landing.x > 6.4 && free(landing.x, landing.z), 'stay inside the gate after serving');
    end();
    assert.ok(world.set.yard.display.visible);
  }
  release(world.root, keep);
});

test('a real swipe plays all intervening bridge bells, snips create holes and unfold into a reusable cut', () => {
  for (const [name, id] of [
    ['bay', 'bridge'],
    ['town', 'paper'],
  ]) {
    const world = build(name);
    for (const aspect of [390 / 844, 16 / 9]) {
      const { game, coords, root, end, advance } = playByHand(world, id, aspect);
      if (id === 'bridge') {
        game.point('down', ...coords('pluck-0'));
        game.point('move', ...coords('pluck-5'));
        game.point('up', 0, 0);
        advance(0.2);
        assert.ok(Math.abs(root.getObjectByName('bell-3').rotation.z) > 0.02);
        game.action('listen');
        advance(2.3);
        game.action();
        assert.deepEqual(game.result.tune, [0, 1, 2, 3, 4, 5]);
      } else {
        const folded = root.getObjectByName('eight-fold');
        const sheet = folded.children[0].children[0],
          count = sheet.geometry.attributes.position.count;
        for (const i of [0, 5, 11]) {
          game.point('down', ...coords('snip-' + i));
          game.point('up', 0, 0);
          advance(0.56);
        }
        assert.ok(sheet.geometry.attributes.position.count > count);
        game.action();
        advance(1.4);
        assert.ok(folded.children[6].rotation.y > 4);
        advance(1.6);
        assert.deepEqual(game.result.cut, [0, 5, 11]);
      }
      end();
    }
    release(world.root, keep);
  }
});

test('scooping and pouring are live actions, with incorrect toppings and overflow recoverable', () => {
  const world = build('bay');
  for (const aspect of [390 / 844, 16 / 9]) {
    const { game, advance, coords, event, end } = playByHand(world, 'cooler', aspect);
    for (const i of [0, 1, 4]) {
      game.tap(...coords('topping-' + i, new T.Vector3(0, 0.16, 0)));
      advance(0.8);
    }
    game.action();
    advance(0.11);
    assert.match(event.status, /选三样/);
    game.key('Digit5', false);
    game.key('Digit3', false);
    advance(0.76);
    game.action();
    advance(4.3);
    assert.match(event.action, /重倒/);
    game.action();
    advance(2.14, true);
    advance(0.1);
    assert.match(event.status, /做好/);
    advance(1.6);
    assert.deepEqual(game.result.dessert, [0, 1, 2]);
    end();
  }
  release(world.root, keep);
});
test('the primary cape activity needs three actual steering inputs and pays out line without taking a picture', () => {
  const world = build('cape');
  for (const aspect of [16 / 9, 390 / 844]) {
    const { game, root, coords, advance, event, end, cues } = playByHand(world, 'horizon', aspect);
    const reel = root.getObjectByName('line-reel'),
      ray = root.getObjectByName('sanya-kite');
    advance(2.5);
    assert.equal(event.progress, 0);
    const before = reel.position.distanceTo(ray.position);
    for (let k = 0; k < 3; k++) {
      for (let j = 0; j < 17 && event.progress < (k + 1) / 3; j++) {
        const at = coords('updraft');
        game.point('down', ...at);
        game.point('up', ...at);
        if (!j) game.action();
        advance(0.25);
      }
      assert.ok(event.progress >= (k + 1) / 3);
      advance(0.78);
    }
    assert.ok(reel.position.distanceTo(ray.position) > before + 3);
    assert.equal(cues.filter((s) => s === 'hit').length, 3);
    advance(1.2);
    assert.equal(game.result.score, 3);
    assert.equal(game.result.capture, false);
    end();
  }
  release(world.root, keep);
});

test('every beach chair faces open water, can be approached and keeps legs on the cushion', () => {
  for (const area of ['bay', 'cape']) {
    const { art, root } = build(area);
    const legs = reclinedLegs(root);
    const model = root.getObjectByName('lounger-legs');
    for (const seat of art.seats) {
      const { x, z, dx, dz } = seat;
      assert.ok(shore(area, x + dx * 18, z + dz * 18) < 0, 'sea facing ' + [area, x, z]);
      // A visitor on a walkable side of the chair can press E.
      let withinReach = false;
      for (let a = 0; a < 6.28; a += 0.2) {
        const px = x + Math.cos(a) * 1.24,
          pz = z + Math.sin(a) * 1.24;
        if (
          canStand(area, px, pz, art.blocks) &&
          STOPS.every((stop) => Math.hypot(px - stop.x, pz - stop.z) >= 2.9)
        )
          withinReach = true;
      }
      assert.ok(withinReach, 'a place to sit ' + [area, x, z]);
      legs.place(seat);
      legs.relax(0.54);
      assert.ok(model.visible);
      const along = model
        .localToWorld(new T.Vector3(0, 0, 1))
        .sub(model.position)
        .normalize();
      assert.ok(along.dot(new T.Vector3(dx, 0, dz)) > 0.999);
      legs.place(null);
      assert.ok(!model.visible);
    }
    release(root, keep);
  }
});

test('quick taps queue separate scoops, reset clears them, and a hand holds the jug while pouring', () => {
  const world = build('bay');
  const { game, advance, end, event, root } = playByHand(world, 'cooler', 390 / 844);
  const hand = root.getObjectByName('kitchen-hand');
  function quick() {
    for (const code of ['Digit1', 'Digit3', 'Digit4']) game.key(code, false);
    advance(0.31);
    assert.ok(hand.visible);
  }
  quick();
  game.action('clear');
  advance(1.7);
  assert.ok(!hand.visible);
  assert.equal(event.progress, 0);
  quick();
  advance(2);
  assert.match(event.action, /倒椰奶/);
  game.action();
  advance(0.54);
  assert.ok(hand.visible);
  assert.match(event.action, /停手/);
  end();
  release(world.root, keep);
});

test('three reef best counts survive reopening without creating photos or overwriting the album', () => {
  const a = record(readJournal(null), { id: 'reef', reef: [6, 0, 0], score: 6 });
  const b = record(a, { id: 'reef', reef: [2, 3, 1], score: 6 });
  const saved = readJournal({ getItem: () => JSON.stringify(b) });
  assert.deepEqual(saved.reef, [6, 3, 1]);
  assert.deepEqual(saved.photos, []);
  assert.deepEqual(saved.fish, []);
  const malformed = readJournal({ getItem: () => JSON.stringify({ reef: [-2, 8, 1.5] }) });
  assert.deepEqual(malformed.reef, [0, 3, 0]);
});

test('ink and stamp the actual card by dragging, without taking or requiring any photo', () => {
  const world = build('bay');
  for (const aspect of [16 / 9, 390 / 844]) {
    const { game, advance, coords, root, event, end, cues } = playByHand(world, 'post', aspect);
    const target = () => coords('seal-guide');
    const stamp = () => coords('postmark', new T.Vector3(0, 0.215, 0));
    const tap = (point) => {
      game.point('down', ...point);
      game.point('up', ...point);
    };
    const drag = (a, b) => {
      assert.ok(game.point('down', ...a));
      game.point('move', ...b);
      advance(0.25);
      game.point('up', ...b);
    };
    tap(target());
    advance(0.25);
    assert.equal(game.saved(), null);
    game.action('caption');
    const pad = coords('ink-1', new T.Vector3(0, 0.085, 0));
    drag(stamp(), pad);
    advance(1.27);
    assert.match(event.action, /盖邮戳/);
    assert.equal(root.getObjectByName('seal-guide').visible, true);
    drag(stamp(), [0, 0.47]);
    advance(0.65);
    assert.equal(game.saved(), null);
    drag(stamp(), target());
    advance(0.47);
    assert.equal(root.getObjectByName('seal-guide').visible, false);
    assert.equal(game.saved().card.ink, 1);
    advance(1.6);
    assert.equal(cues.filter((x) => x === 'lock').length, 1);
    const created = record(readJournal(null), { ...game.result, id: 'post' });
    const restored = readJournal({ getItem: () => JSON.stringify(created) });
    assert.equal(restored.card.caption, 1);
    assert.deepEqual(restored.photos, []);
    assert.equal(restored.done.post, 1);
    end();
  }
  release(world.root, keep);
});

test('post keyboard changes paper and ink, and a single ink-to-ring swipe also works', () => {
  const world = build('bay');
  for (const swipe of [false, true]) {
    const { game, frame, end, coords, root } = startGame(world, 'post', {
      pictures: [{ width: 395, height: 844 }],
      cut: [0, 4, 7],
    });
    frame(0);
    const sheet = root.getObjectByName('postcard');
    assert.ok(sheet.scale.z > sheet.scale.x);
    game.action('picture');
    assert.ok(sheet.scale.z < sheet.scale.x);
    assert.equal(game.key('ArrowLeft', false), true);
    frame(1);
    if (swipe) {
      game.point('down', ...coords('ink-2', new T.Vector3(0, 0.085, 0)));
      game.point('up', ...coords('seal-guide'));
    } else {
      assert.ok(game.key('Digit3', false));
    }
    for (let i = 2; i < 120 && !game.result; i++) {
      if (i === 38 && !swipe) game.action();
      frame(i);
    }
    assert.equal(game.result.card.ink, 2);
    assert.equal(game.result.photo, undefined);
    end();
  }
  release(world.root, keep);
});
