import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { HANGZHOU_SCENES } from "../app/hangzhou-play.mjs";
import { HANGZHOU_ASSETS,HANGZHOU_LAKE_REGIONS,westLakeSolarTimes,westLakePhase } from "../app/hangzhou-scenes.mjs";
test("each playable scene has a unique and geographically grouped Blender export",async()=>{
  assert.equal(Object.keys(HANGZHOU_ASSETS).length,10);
  const ids=HANGZHOU_SCENES.map(x=>x.id);
  assert.deepEqual(Object.keys(HANGZHOU_ASSETS),ids);
  assert.deepEqual([...HANGZHOU_LAKE_REGIONS.flatMap(x=>x[2])].sort(),[...ids].sort());
  assert.equal(new Set(Object.values(HANGZHOU_ASSETS).map(x=>x.path)).size,10);
  for(const scene of Object.values(HANGZHOU_ASSETS)){
    const f=new URL("../public"+scene.path,import.meta.url);
    const [sz,glb]=await Promise.all([stat(f),readFile(f)]);
    assert.equal(glb.subarray(0,4).toString(),"glTF",f.pathname);
    assert.equal(glb.readUInt32LE(8),sz.size);
    assert.ok(sz.size<9*1024*1024,"mobile first single-scene budget");
    const root=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
    assert.ok(root.meshes.length>0);
  }
});
test("West Lake local solar phase changes with season, not visitor time zone",()=>{
  const winter=westLakeSolarTimes(new Date("2027-02-06T04:00:00Z"));
  const summer=westLakeSolarTimes(new Date("2027-06-21T04:00:00Z"));
  assert.ok(winter.sunrise>summer.sunrise && winter.sunset<summer.sunset);
  assert.equal(westLakePhase(new Date("2027-02-06T04:00:00Z")),1);
  assert.equal(westLakePhase(new Date("2027-02-06T14:00:00Z")),3);
});
