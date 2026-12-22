import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {SITE_ASSET_PATHS} from "../app/hangzhou-scenes.mjs";
const base=process.argv[2]||"http://127.0.0.1:4398";
const ready=await fetch(base,{signal:AbortSignal.timeout(5000)});
assert.equal(ready.status,200);
const html=await ready.text();
assert.match(html,/年到万家/);
const sizes=await Promise.all(SITE_ASSET_PATHS.map(async p=>{
  const res=await fetch(base+p,{signal:AbortSignal.timeout(8000)});assert.equal(res.status,200,p);
  const bin=new Uint8Array(await res.arrayBuffer());
  assert.deepEqual(Array.from(bin.slice(0,4)),[103,108,84,70],p);
  return bin.byteLength;
}));
const rnd=()=>randomUUID().replaceAll("-","");
const code=rnd(), m1=rnd(),m2=rnd(),randomTab=rnd();
async function action(member,action,revision,result=200){
  const a=await fetch(base+"/api/hangzhou-room",{method:"POST",headers:{"content-type":"application/json",origin:base},body:JSON.stringify({code,member,action,revision}),signal:AbortSignal.timeout(6000)});
  const tail=await a.json();assert.equal(a.status,result,action+" "+JSON.stringify(tail));return tail;
}
const one=await action(m1,"join");assert.equal(one.snapshot.role,"row");
const empty=await action(m1,"row",one.snapshot.revision,409);assert.equal(empty.error,"waiting_for_partner");
const two=await action(m2,"join");assert.equal(two.snapshot.role,"lamp");
assert.equal((await action(randomTab,"join",undefined,409)).error,"room_full");
let rev=two.snapshot.revision;
for(let i=0;i<3;i++){
  const v=await action(m1,"row",rev);assert.equal(v.snapshot.strokes,i+1);rev=v.snapshot.revision;
}
const stale=await action(m1,"row",rev-1,409);assert.equal(stale.error,"stale_revision");
const lit=await action(m2,"lamp",rev);assert.equal(lit.snapshot.complete,true);
const check=await action(m1,"poll");assert.equal(check.snapshot.lamp,true);
assert.equal(check.snapshot.strokes,3);
console.log("Preview OK: homepage, "+sizes.length+" Blender exports, two independent room clients and protected shared progress.");
