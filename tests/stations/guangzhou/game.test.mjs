import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {arrange,cleanItem,defaultItem,nextStop,play,recipes,restore,stamps} from "../../../app/stations/guangzhou/story.mjs";
import {giftCode,unpackGift} from "../../../app/stations/guangzhou/gift.mjs";
import {photoCamera,photoSpot,roomCamera} from "../../../app/stations/guangzhou/album.mjs";

const {tree,flowers,paper}=defaultItem;
const fresh=()=>restore(null);
function craft(item,s=fresh()){
  return play(s,{type:"craft",item});
}
test("west gate offers both first gifts, and no seal for selecting a route",()=>{
  assert.equal(nextStop(fresh()),"westgate");
  for(const [id,item] of [["kumquat",tree],["flower",flowers]]) {
    const started=play(fresh(),{type:"route",id});
    assert.equal(nextStop(started),id);
    assert.deepEqual(started.seals,[]);
    const bag=craft(item,started);
    assert.equal(nextStop(bag),"home");
    assert.deepEqual(bag.seals,[id]);
    assert.deepEqual(bag[bag.carry],item);
    assert.deepEqual(craft(item,bag),bag);
    const saved=play(bag,{type:"place",home:{window:item}});
    assert.equal(saved.visits,1);
    assert.deepEqual(saved.home.window,item);
    assert.deepEqual(saved.seals,[id,"home"]);
    assert.deepEqual(restore(JSON.parse(JSON.stringify(saved))),saved);
  }
});

test("old room is a snapshot, not modified by a new bouquet, pot or a gift",()=>{
  const first=craft(tree,craft(flowers,craft(paper)));
  const home=play(first,{type:"place",home:{table:tree,window:flowers,paper}});
  const update=play(home,{type:"vase",vase:2,pattern:1});
  const next=craft({...tree,fruit:1},update);
  const gift=play(next,{type:"gift",item:{...tree,pot:1}});
  assert.deepEqual(gift.home.window,flowers);
  assert.equal(gift.flowers.vase,2);
  assert.equal(gift.home.table.fruit,0);
  assert.equal(gift.home.paper.words,0);
  assert.equal(gift.guest.pot,1);
  assert.deepEqual(restore(gift),gift);
  assert.deepEqual(play(gift,{type:"place",home:{...gift.home,left:gift.guest}}).home.left,gift.guest);
  assert.deepEqual(play(fresh(),{type:"place",home:{left:flowers}}),fresh());
  assert.deepEqual(play(fresh(),{type:"place",home:{fu:true}}),fresh());
  assert.deepEqual(play(fresh(),{type:"place",home:{}}),fresh());
});

test("glass and wall close-ups cannot swallow a plant or erase a scroll",()=>{
  const room={...fresh().home,table:flowers,paper,glass:3};
  for(const selection of ["glass","paper","whole",undefined]){
    const next=arrange(room,tree,selection);
    assert.deepEqual(next.window,tree);
    assert.equal(next.glass,3);
    assert.deepEqual(next.paper,paper);
    assert.deepEqual(next.table,flowers);
    assert.equal(room.window,null);
  }
  assert.deepEqual(arrange(room,paper,"table"),room);
  const left=arrange(room,flowers,"left");
  assert.equal(left.table,null);
  assert.deepEqual(left.left,flowers);
  const hold=play(fresh(),{type:"gift",item:flowers});
  assert.equal(play(hold,{type:"gift",item:paper}).carry,null);
});

test("all twelve seals have a playable completion and survive repeated visits",()=>{
  const stops=JSON.parse(readFileSync(new URL("../../../public/places/guangzhou/walk.json",import.meta.url))).zones[0].spots;
  assert.deepEqual([...stamps].sort(),stops.map(p=>p.id).sort());
  const events=[
    {type:"photo",id:"westgate",frame:2},{type:"photo",id:"portrait",frame:1},
    {type:"tea",tea:1,fill:.72},{type:"rub",tiles:511},{type:"match",pairs:4},
    {type:"vase",vase:1,pattern:0},{type:"craft",item:paper},{type:"craft",item:tree},
    {type:"craft",item:flowers},{type:"craft",item:{...flowers,stems:[...recipes[1]]},from:"bouquet",recipe:1},
    {type:"trail"},...["west","west","north","south"].map(id=>({type:"petal",id})),
    {type:"place",home:{table:tree,paper,fu:true}},
  ];
  const s=events.reduce(play,fresh());
  assert.deepEqual([...s.seals].sort(),[...stamps].sort());
  assert.equal(s.trail,false);
  assert.deepEqual(s.petals,["west","north","south"]);
  assert.deepEqual(restore(s),s);
  assert.deepEqual(events.reduce(play,s).seals,s.seals);
  for(const glass of [1,2,3,0]){
    const changed=play(s,{type:"place",home:{...s.home,glass}});
    assert.equal(changed.home.glass,glass);
    assert.equal(restore(changed).home.glass,glass);
    assert.deepEqual(changed.home.table,s.home.table);
  }
  const partial={...s,seals:stamps.slice(0,-1)};
  assert.equal(play(partial,{type:"place",home:{glass:1}}),partial);
  assert.equal(restore({...partial,home:{glass:3}}).home.glass,0);
});

test("overfilling, skipped steps and invalid components do not finish activities",()=>{
  const s=fresh();
  for(const action of [
    {type:"route",id:"home"},{type:"tea",tea:1,fill:.62},{type:"tea",tea:1,fill:.85},
    {type:"tea",tea:1,fill:"0.75"},{type:"tea",tea:3,fill:.75},{type:"petal",id:"north"},{type:"rub",tiles:510},{type:"match",pairs:3},
    {type:"craft",item:{...paper,words:-1}},{type:"craft",item:{...paper,seal:4}},
    {type:"craft",item:{...flowers,stems:[0,null,2]}},{type:"craft",item:flowers,from:"bouquet",recipe:1},
    {type:"craft",item:{...tree,leaf:"0"}},{type:"gift",item:null},{type:"photo",id:"home",frame:0},
    {type:"vase",vase:0,pattern:3},{type:"hold",key:"tree"},
  ])assert.equal(play(s,action),s,JSON.stringify(action));
  assert.deepEqual(restore({tree:"bad",guest:{},paper:{kind:"paper"},seals:[{},"other"],home:{table:{}}}),s);
  for(const i of [0,1,2]){
    const item={...flowers,stems:recipes[i].slice().reverse()};
    assert.deepEqual(play(s,{type:"craft",item,from:"bouquet",recipe:i}).seals,["bouquet"]);
  }
});

test("gift codes round-trip the entire palette without free text or other player data",()=>{
  function check(item){
    const value={...item,owner:"not part of the gift",evil:"<b>"};
    const code=giftCode(value);
    assert.match(code,/^GZ1[FTP]\d{3,5}$/);
    assert.deepEqual(unpackGift(code),item);
    assert.deepEqual(cleanItem(value),item);
  }
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)check({kind:"tree",leaf:i,fruit:j,pot:k});
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)for(let k=0;k<2;k++)check({kind:"paper",words:i,seal:j,side:k});
  for(let i=0;i<216;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++){
    check({kind:"flowers",stems:[i%6,Math.floor(i/6)%6,Math.floor(i/36)],vase:j,pattern:k});
  }
  for(const code of [null,42,"GZ1P032","GZ1T319","GZ1F11544","GZ1P999","GZ1T2222","http://foo.invalid","GZ1F012",{}])assert.equal(unpackGift(code),null);
});

test("camera framing supports real street views, the entrance and interior without moving the player",()=>{
  assert.equal(photoSpot(undefined),"street");
  assert.equal(photoSpot("kumquat"),"street");
  assert.equal(photoCamera("street",0,false),null);
  for(const id of ["westgate","portrait"]) {
    const views=[0,1,2].map(i=>photoCamera(id,i,false));
    assert.equal(new Set(views.map(v=>v.eye.join(","))).size,3);
    assert.ok(views[0].pair);
    assert.ok(views[0].fov<photoCamera(id,0,true).fov);
  }
  assert.notDeepEqual(roomCamera("window"),roomCamera("left"));
  assert.ok(roomCamera("glass").eye[0]<-46.73,"glass lens clears pendant lantern");
  assert.ok(photoCamera("home",0,true).pair);
  assert.ok(photoCamera("home",0,true).interior);
  assert.ok(!photoCamera("home",1,false).pair);
});

test("joint inscriptions have a separate slot and can be hung and gifted",()=>{
  const joint={...paper,words:3,seal:1};
  for(const first of [fresh(),craft(paper)]){
    const received=play(first,{type:"cooperate",item:joint});
    assert.deepEqual(received.paper,first.paper);
    assert.equal(nextStop(received),"home");
    const room=play(received,{type:"place",home:{paper:received.sharedPaper}});
    assert.deepEqual(restore(room).home.paper,joint);
    assert.deepEqual(restore(room).sharedPaper,joint);
    assert.deepEqual(unpackGift(giftCode(received.sharedPaper)),joint);
    assert.deepEqual(room.seals,["scroll","home"]);
  }
});

test("both players can keep, pose with, place and gift a joint design without losing a solo one",()=>{
  const joint={kind:"flowers",stems:[3,1,5],vase:1,pattern:0};
  for(const s of [fresh(),craft(flowers)]) {
    const bag=play(s,{type:"cooperate",item:joint});
    assert.deepEqual(bag.flowers,s.flowers);
    assert.deepEqual(bag.seals,["flower"]);
    assert.equal(bag.carry,"shared");
    assert.equal(nextStop(bag),"home");
    const room=play(bag,{type:"place",home:{window:bag.flowers,table:bag.shared}});
    assert.deepEqual(room.home.table,joint);
    assert.deepEqual(room.home.window,s.flowers);
    assert.deepEqual(restore(room),room);
    assert.deepEqual(unpackGift(giftCode(room.shared)),joint);
    const later=play(room,{type:"cooperate",item:flowers});
    assert.deepEqual(later.home.table,joint);
    assert.deepEqual(later.shared,flowers);
    assert.deepEqual(play(later,{type:"hold",key:null}).carry,null);
    assert.equal(play(later,{type:"cooperate",item:tree}),later);
  }
});
