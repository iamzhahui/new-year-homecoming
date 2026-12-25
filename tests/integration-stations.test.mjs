import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {newYearStops} from "../app/new-year-stops.mjs";
import {POST} from "../app/stations/hongcun/room/route.js";
import {POST as chaoyangPOST} from "../app/stations/chaoyang/duet/route.js";
const manifest=JSON.parse(await readFile(new URL("../public/integration-stations.json",import.meta.url),"utf8"));
const home=await readFile(new URL("../app/page.jsx",import.meta.url),"utf8");
test("All nine mapped stations are accounted for; released entries lazy load their own scenes",async()=>{
  assert.deepEqual(manifest.stations.map(x=>x.id),newYearStops.map(x=>x.id));
  for(const x of manifest.stations){
    if(x.id==="hangzhou")continue;
    assert.equal(home.includes(`import("./stations/${x.id}/index.jsx")`),x.mode==="integrated-preview",x.id);
    if(x.mode==="integrated-preview")assert.ok((await readFile(new URL(`../app/stations/${x.id}/index.jsx`,import.meta.url),"utf8")).includes("export default"));
  }
});
test("Only verified online multiplayer is disclosed; non-durable Hongcun endpoint is disabled",async()=>{
  assert.deepEqual(manifest.multiplayer,["hangzhou"]);
  assert.match(home,/pairEnabled=\{false\}/);
  assert.equal(POST().status,503);
  assert.equal(chaoyangPOST().status,503);
});
test("Harbin lazy entry uses its park art and still offers return to the map",async()=>{
  assert.match(home,/walking\.id==="harbin"\?<div className="harbin-arrival-loading"/);
  assert.match(home,/harbin-arrival-loading[^\n]*<button onClick=\{close\}>\{tr\("返回地图\|Back to map"\)\}/);
  const css=await readFile(new URL("../app/festival.css",import.meta.url),"utf8");
  assert.match(css,/\.harbin-arrival-loading\s*\{[^}]*url\("\/places\/harbin\/arrival\.jpg"\)/);
  const image=await readFile(new URL("../public/places/harbin/arrival.jpg",import.meta.url));
  assert.equal(image.readUInt16BE(0),0xffd8);
});

test("Chengdu lazy entry displays its own arrival art and offers return",async()=>{
  assert.match(home,/walking\.id==="chengdu"\?<div className="chengdu-arrival-loading"/);
  assert.match(home,/chengdu-arrival-loading[^\n]*<button onClick=\{close\}>\{tr\("返回地图\|Back to map"\)\}/);
  const css=await readFile(new URL("../app/festival.css",import.meta.url),"utf8");
  assert.match(css,/\.chengdu-arrival-loading\s*\{[^}]*url\("\/places\/chengdu\/arrival\.svg"\)/);
  const art=await readFile(new URL("../public/places/chengdu/arrival.svg",import.meta.url),"utf8");
  assert.match(art,/^<svg /);
  assert.doesNotMatch(art,/<script|<foreignObject/);
});
