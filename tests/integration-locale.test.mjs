import assert from "node:assert/strict";
import { test } from "node:test";
import { atlasLink, landingEnglish, readAtlasEnglish, writeAtlasEnglish } from "../app/integration-locale.mjs";
import { hangzhouRoomMessage, HANGZHOU_ROOM_MESSAGES } from "../app/hangzhou-room.mjs";

const memory = () => {
  const map = new Map();
  return { getItem: key => map.get(key), setItem: (key, value) => map.set(key, value) };
};
test("Atlas language defaults Chinese and stays local to each browser", () => {
  const host = memory(), guest = memory();
  assert.equal(readAtlasEnglish(host), false);
  assert.equal(readAtlasEnglish(guest), false);
  assert.equal(writeAtlasEnglish(true, guest), true);
  assert.equal(readAtlasEnglish(guest), true);
  assert.equal(readAtlasEnglish(host), false);
  assert.equal(writeAtlasEnglish(false, guest), true);
  assert.equal(readAtlasEnglish(guest), false);
  const blocked = { getItem(){throw Error()}, setItem(){throw Error()} };
  assert.equal(readAtlasEnglish(blocked), false);
  assert.equal(writeAtlasEnglish(true, blocked), false);
});
test("Every West Lake room error has meaningful English and Chinese variants", () => {
  for (const key of Object.keys(HANGZHOU_ROOM_MESSAGES)) {
    assert.equal(hangzhouRoomMessage(key), HANGZHOU_ROOM_MESSAGES[key]);
    assert.ok(hangzhouRoomMessage(key,true).length > 5);
    assert.doesNotMatch(hangzhouRoomMessage(key,true), /[\u3400-\u9fff]/);
  }
  assert.equal(hangzhouRoomMessage("unrecognized",true),hangzhouRoomMessage("unavailable",true));
});

test("public links omit room codes, cards and referrers and do not overwrite local language", () => {
  const href = "https://nian.iamzhahui.cn/?westLakeRoom=private&utm_source=abc#room=private&wish=secret";
  assert.equal(atlasLink(href, false), "https://nian.iamzhahui.cn/");
  assert.equal(atlasLink(href, true), "https://nian.iamzhahui.cn/?lang=en");
  const guest = memory();
  assert.equal(landingEnglish("?lang=en", guest), true);
  assert.equal(readAtlasEnglish(guest), false);
  writeAtlasEnglish(true, guest);
  assert.equal(landingEnglish("?lang=zh", guest), false);
  assert.equal(landingEnglish("?lang=other", guest), true);
  assert.equal(readAtlasEnglish(guest), true);
});
