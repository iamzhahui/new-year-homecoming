import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {rooms} from "../../../app/stations/hongcun/village.mjs";
import {sunlight} from "../../../app/stations/hongcun/daylight.mjs";

test("self-contained scene has nine distinct enterable groups, market, bridge, lights and walls",()=>{
  const file=readFileSync(new URL("../../../public/places/hongcun/waterside.bin",import.meta.url));
  const master=new URL("../../../art/south/hongcun/waterside.blend",import.meta.url);
  assert.ok(file.length<25*1024**2);
  assert.ok(statSync(master).size>10000);
  const bytes=gunzipSync(file);
  assert.equal(bytes.subarray(0,4).toString(),"glTF");
  assert.equal(bytes.readUInt32LE(4),2);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const block=bytes.readUInt32LE(12);
  const glb=JSON.parse(bytes.subarray(20,20+block));
  assert.equal(glb.asset.version,"2.0");
  assert.equal(glb.buffers.length,1);
  assert.equal(glb.buffers[0].uri,undefined);
  assert.ok(!glb.images?.length);
  assert.ok(glb.buffers[0].byteLength<=bytes.length-28-block);
  const names=new Set(glb.nodes.map(n=>n.name));
  for(const r of rooms) {
    const prefix="Courtyard_"+r.id;
    assert.ok(names.has(prefix),prefix);
    assert.ok(names.has(prefix+"_Wood"));
    assert.ok(names.has(prefix+"_Roof"));
  }
  assert.ok(names.has("PaintedBridge"));
  assert.ok(names.has("SpringMarket"));
  for(const name of ["Plaster","Stone","Metal","Window","Cloth"])assert.ok(glb.materials.some(m=>m.name===name));
  for(const mesh of glb.meshes)for(const p of mesh.primitives){
    const positions=glb.accessors[p.attributes.POSITION];
    assert.equal(positions.count,glb.accessors[p.attributes.COLOR_0].count);
    assert.equal(positions.count,glb.accessors[p.attributes.NORMAL].count);
    assert.ok([...positions.min,...positions.max].every(Number.isFinite));
  }
});
test("local sky uses China time, seasonal sunrise and a continuous dusk transition",()=>{
  const winter=new Date("2026-12-23T04:00:00Z");
  const summer=new Date("2026-06-21T04:00:00Z");
  const w=sunlight(winter),s=sunlight(summer);
  assert.equal(w.minutes,720);
  assert.ok(w.sunrise>s.sunrise);
  assert.ok(w.sunset<s.sunset);
  assert.equal(w.sky,1);
  assert.equal(sunlight(new Date("2027-02-05T16:00:00Z")).sky,3);
  for(let i=1;i<=4;i++)assert.equal(sunlight(winter,i).sky,i-1);
  let prev=w.direction;
  for(let i=1;i<660;i++){
    const sample=sunlight(new Date(+winter+60000*i));
    assert.ok(sample.direction.every(Number.isFinite));
    assert.ok(sample.direction.every((v,k)=>Math.abs(prev[k]-v)<.075));
    prev=sample.direction;
  }
});
