import test from "node:test";
import assert from "node:assert/strict";
import {createRooms,roomResponse} from "../../../app/stations/hongcun/room-store.mjs";
import {sampleLamp} from "../../../app/stations/hongcun/pigments.mjs";
import {byId} from "../../../app/stations/hongcun/village.mjs";

const at=id=>({pos:[byId[id].x,byId[id].y],yaw:.32});
const outfit={type:"lamp",side:-1,lamp:sampleLamp,serial:1};
const couplet={type:"couplet",id:0,serial:1};
const host=crypto.randomUUID(),guest=crypto.randomUUID();

test("two walkers see each other's positions, wave and combine lamp and couplet, without sharing credentials",()=>{
  const visit=createRooms();
  const {body:{code}}=visit({action:"open",token:host,pose:at("lantern")});
  const sync=(token,pose,change)=>visit({code,action:"sync",token,pose,change});
  const incoming=visit({code,action:"join",token:guest,pose:at("paper")});
  assert.equal(incoming.body.partner.near,"lantern");
  assert.equal(incoming.body.host,false);
  assert.ok(!JSON.stringify(incoming).includes(host));
  assert.equal(sync(host,at("lantern")).body.partner.near,"paper");
  assert.equal(visit({code,action:"join",token:crypto.randomUUID()}).body.error,"full");
  assert.equal(sync(guest,at("paper"),couplet).body.error,"position");
  assert.equal(sync(host,at("inn"),outfit).status,200);
  const together=sync(guest,at("inn"),couplet);
  assert.deepEqual(together.body.home,{side:-1,lamp:sampleLamp,couplet:0,basket:[]});
  assert.deepEqual(sync(host,at("inn"),outfit).body.home,together.body.home);
  const wave={type:"wave",serial:2};
  sync(host,at("trees"),wave);sync(host,at("trees"),wave);
  const other=sync(guest,at("trees"),{type:"meet",id:"moon",serial:2});
  assert.equal(other.body.partner.wave,1);
  assert.equal(sync(host).body.meet,"moon");
  const returned=visit({code,action:"join",token:guest,pose:at("inn")});
  assert.deepEqual(returned.body.home,together.body.home);
  assert.equal(returned.body.serial,2);
  assert.equal(visit({code,action:"leave",token:guest}).body.left,true);
  assert.equal(sync(host).body.partner,null);
  visit({code,action:"leave",token:host});
  assert.equal(sync(guest).body.error,"expired");
});

test("separate households, validation, away and expiry",()=>{
  const visit=createRooms(),now=5000;
  const {body:{code}}=visit({action:"open",token:host},now);
  const other=visit({action:"open",token:guest},now).body.code;
  assert.notEqual(code,other);
  assert.equal(visit({code,action:"sync",token:guest},now).status,403);
  visit({code,action:"join",token:guest,pose:at("inn")},now);
  const member={code,action:"sync",token:guest,pose:at("inn")};
  for(const change of [
    {...outfit,side:0},{...outfit,lamp:{}},{...couplet,id:17},
    {type:"basket",items:[2,2,2],serial:1},
  ])assert.equal(visit({...member,change},now).status,422);
  visit({...member,change:outfit},now);
  assert.equal(visit({...member,code:other},now).body.home.lamp,null);
  const read=interval=>visit({code,action:"sync",token:host},now+interval);
  assert.ok(read(25000).body.partner.away);
  assert.equal(read(210000).body.partner,null);
  assert.equal(read(950000).status,404);
});

test("only accept small same-origin JSON exchanges",async()=>{
  const visit=createRooms();
  const post=async(body,origin="http://127.0.0.1:5312")=>roomResponse(new Request("http://127.0.0.1:5312/stations/hongcun/room",{
    method:"POST",headers:{origin,"content-type":"application/json"},body,
  }),visit);
  assert.equal((await post("{")).status,400);
  assert.equal((await post("x".repeat(4100))).status,413);
  assert.equal((await post("{}","https://example.org")).status,403);
  const res=await post(JSON.stringify({action:"open",token:host}));
  assert.equal(res.status,200);
  assert.equal((await res.json()).code.length,8);
});
