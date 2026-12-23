import test from "node:test";
import assert from "node:assert/strict";
import { CUES, PHRASES, DRUM, STEP, printTune, recording, strike, timing,
  validRecording, nextBeat, humanCount, createTake } from "../../../app/stations/chaoyang/score.mjs";
import { collect, restoreBook, restorePrefs, emptyBook, nextStop, chosenGift, STORE } from "../../../app/stations/chaoyang/journal.mjs";

function play(i, role, timed) {
  const take = createTake(i, role, timed);
  let count = 0;
  for (const [beat, mask] of take.notes.entries()) {
    if (mask & role) count++;
    for (const part of [DRUM, STEP]) {
      const at = timing(beat) + (timed ? 147 : 24000);
      const result = strike(take,part,at);
      if (!(role & part)) assert.equal(result, "skip");
      else if (!(mask & part)) assert.equal(result, "other");
      else {
        assert.equal(result, "hit");
        assert.equal(strike(take,part,at), "again");
        assert.equal(take.offsets[beat][part-1], timed ? 147 : 0);
      }
    }
    nextBeat(take);
    assert.equal(take.hits[beat], mask);
  }
  assert.ok(take.finished);
  assert.deepEqual(take.missed, []);
  assert.equal(humanCount(take),count);
  assert.deepEqual(recording(take).beats,PHRASES[i].notes);
  return recording(take);
}

test("chaoyang · solo with either part, two players, timed and no timer, all phrases", () => {
  for (const i of PHRASES.keys()) for (const role of [DRUM,STEP,3])
    for (const timed of [true,false]) assert.equal(validRecording(play(i, role, timed)),true);
});

test("chaoyang · four slow then four fast beats preserve missed beats and the player’s timing", () => {
  assert.deepEqual(Array.from({length:9},(_,i)=>timing(i)), [0,750,1500,2250,3000,3600,4200,4800,5400]);
  const take = createTake(0,DRUM,true);
  assert.equal(strike(take,DRUM,-264),"early");
  assert.equal(strike(take,DRUM,264),"late");
  assert.equal(strike(take,DRUM,-174),"hit");
  for (let i=0; i<8; i++) nextBeat(take);
  assert.equal(humanCount(take),1);
  assert.equal(recording(take).offsets[0][0],-174);
  assert.deepEqual(take.missed,[2,3,4,7]);
  assert.equal(recording(take).beats[2],0);
  assert.ok(CUES[0]);
  const idle = createTake(1,STEP,true);
  for (let i=0; i<8; i++) nextBeat(idle);
  assert.equal(humanCount(idle),0);
});

test("chaoyang · print and drum work independently as gifts, repeating one replaces just that entry", () => {
  const first = collect(emptyBook,"square");
  assert.equal(nextStop(first),"drum");
  const gift = printTune(1,1);
  const printed = collect(first, "card", { gift });
  assert.equal(chosenGift(printed).kind, "card");
  const duet = collect(first, "drum", { gift: play(0,1,true) });
  assert.equal(chosenGift(duet).kind, "drum");
  let book = printed;
  for (const pattern of [0,1,2]) for (const wish of [0,1,2]) {
    book = collect(book, "card", { gift: printTune(pattern,wish) });
  }
  for (const phrase of [0,1,2]) book = collect(book,"drum",{ gift: play(phrase,STEP,true) });
  book = collect(book,"drum",{ gift: play(1,DRUM,false) });
  assert.equal(book.gifts.length,12);
  assert.equal(chosenGift(book).phrase,1);
  assert.deepEqual(book.done,["square","card","drum"]);
  assert.equal(nextStop(book),"turn");
  const photo = "data:image/jpeg;base64,aGVsbG8=";
  book = collect(book,"square",{ photo });
  book = collect(book,"camera",{ photo });
  assert.ok(!book.done.includes("camera"));
  const result = restoreBook({ getItem: k => k === STORE ? JSON.stringify(book) : null });
  assert.deepEqual(result,book);
});

test("chaoyang · snapshots ignore untrusted external pictures, unsafe volumes and malformed beats", () => {
  assert.deepEqual(restoreBook({ getItem: () => "{" }),emptyBook);
  assert.deepEqual(restoreBook(undefined),emptyBook);
  const saved = { done: ["card","other","card"], gifts: [null, { kind:"drum" },
    { ...printTune(0,1),beats:[99] }, printTune(0,1),printTune(0,1)], selected:"invalid",
    photos: { square:"https://example.org/image", camera:"data:image/svg+xml,bad" } };
  const book = restoreBook({ getItem:()=>JSON.stringify(saved) });
  assert.deepEqual(book.photos,{});
  assert.deepEqual(book.done,["card"]);
  assert.equal(book.gifts.length,1);
  assert.equal(chosenGift(book).id,"card-0-1");
  const prefs = restorePrefs({ getItem:()=>JSON.stringify({sound:88,ambience:-1}) },true,true);
  assert.equal(prefs.silent,true);
  assert.equal(prefs.reduced,true);
  assert.ok(prefs.sound<=1 && prefs.ambience>=0);
});
