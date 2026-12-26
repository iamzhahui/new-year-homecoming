import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {newYearStops} from "../app/new-year-stops.mjs";
import {arrivals} from "../app/station-ui/arrivals.mjs";
import {beijingClock} from "../app/station-ui/beijing-clock.mjs";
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
test("Every city has its own real arrival artwork and the shared safe return action",async()=>{
  assert.match(home,/fallback=\{<StationArrival \{\.\.\.arrivals\[walking.id\]\} tr=\{tr\} onBack=\{close\}\/>\}/);
  assert.match(home,/onLanguage=\{chooseLanguage\}/);
  assert.deepEqual(Object.keys(arrivals).sort(),newYearStops.map(s=>s.id).sort());
  for(const {id} of newYearStops){const {art}=arrivals[id];const data=await readFile(new URL(`../public${art}`,import.meta.url));assert.ok(data.length>1000,id);if(art.endsWith('.webp'))assert.equal(data.toString('ascii',8,12),'WEBP');if(art.endsWith('.jpg'))assert.equal(data.readUInt16BE(0),0xffd8);if(art.endsWith('.svg'))assert.doesNotMatch(data.toString(),/<script|<foreignObject/);}
  const ui=await readFile(new URL('../app/station-ui/StationUI.jsx',import.meta.url),'utf8');assert.match(ui,/onClick=\{onBack\}/);assert.match(ui,/data-station-arrival="unified"/);assert.match(ui,/data-station-hud="unified"/);
});
test("Both national map formats preserve their aspect ratio and use the winter artwork",async()=>{
  const css=await readFile(new URL('../app/festival.css',import.meta.url),'utf8');for(const file of ['festival-north-snow.webp','festival-phone-north-snow.webp']){assert.ok(css.includes('/'+file));const data=await readFile(new URL('../public/'+file,import.meta.url));assert.equal(data.toString('ascii',8,12),'WEBP');}
});
test("Beijing common clock is independent of visitor timezone and yields a single seasonal phase",()=>{
 const a=beijingClock('2027-02-06T07:30:00+08:00'),b=beijingClock('2027-02-05T23:30:00Z');assert.deepEqual(a,b);assert.equal(a.time,'07:30');assert.equal(a.phase,'dawn');assert.equal(beijingClock('2027-02-06T12:30:00+08:00').phase,'day');assert.equal(beijingClock('2027-02-06T22:30:00+08:00').phase,'night');
});
