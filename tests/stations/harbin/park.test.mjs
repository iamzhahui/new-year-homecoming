import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { trails, nearSpot, distance } from "../../../app/stations/harbin/paths.mjs";
import { ids } from "../../../app/stations/harbin/stops.mjs";
import { canMake, canCelebrate, readBook } from "../../../app/stations/harbin/journal.mjs";
import { newRound, act, step, result, iceWindow, laps } from "../../../app/stations/harbin/play.mjs";
import { lighting } from "../../../app/stations/harbin/light.mjs";
import { frameDelta } from "../../../app/stations/harbin/view.mjs";

test("the first frame starts the low-power loop and re-enters after a hidden tab",()=>{
  for (const low of [true,false]) {
    assert.ok(frameDelta(200,0,low)>0);
    assert.ok(frameDelta(5000,0,low)>0);
    assert.equal(frameDelta(2300,100,low),.1);
    assert.equal(frameDelta(202,200,low),0);
    assert.ok(frameDelta(234,200,low)>0);
  }
});

const file=path=>readFileSync(new URL("../../../public/places/harbin/"+path,import.meta.url));
const park=JSON.parse(file("park.json"));
const roads=trails(park);
const locations=Object.entries(park.stops).map(([id,[p]])=>[id,p]);

test("park export includes a complete glTF scene and the turning wheel",()=>{
  const packed=file("ice-park.bin");
  assert.ok(packed.length<25*1024*1024);
  const glb=gunzipSync(packed);
  assert.equal(glb.toString("ascii",0,4),"glTF");
  assert.equal(glb.readUInt32LE(4),2);
  assert.equal(glb.readUInt32LE(8),glb.length);
  const asset=JSON.parse(glb.toString("utf8",20,20+glb.readUInt32LE(12)));
  const names=new Set(asset.nodes.map(n=>n.name));
  for(const id of ["CrystalWheel","WheelBase","DreamTree","TeaRoom","IceSlide","NewYearCarp","Ram"]) {
    assert.ok(names.has(id),id);
  }
});

test("every ordered pair of map stops and each activity exit has a walkable route",()=>{
  assert.deepEqual(Object.keys(park.stops).sort(),[...ids].sort());
  for(const [id,p] of locations) assert.equal(nearSpot(park,p),id);
  const exits=[["sails",[35,0]],["landing",[-82,31.4]],["arch",[-41.7,15]],["indoor",[-68,23.67]]];
  for (const [a,p] of [...locations,...exits]) {
    assert.ok(roads.free(...p),a);
    for (const [b,q] of locations) {
      if(a===b)continue;
      const route=roads.route(p,q);
      const name=a+" → "+b;
      assert.ok(route.length>0,name);
      let previous=p;
      for(const point of route) {
        assert.ok(roads.straight(previous,point),name);
        previous=point;
      }
      assert.equal(distance(previous,q),0,name);
    }
  }
});

test("chimes keep priority through the final arch, and a walker can enter the lodge",()=>{
  for(let i=0;i<7;i++) {
    const point=[-23.7-3.38*i,15];
    assert.equal(nearSpot(park,point),"bells");
    assert.ok(roads.free(...point));
  }
  assert.ok(roads.straight([-68,13],[-68,23.6]));
  assert.equal(nearSpot(park,[-68,23.6]),"house");
  const p=[23,0];
  roads.move(p,-50,0);
  assert.ok(p[0]>15);
  assert.equal(roads.free(4,0),false);
});

test("live sky uses China Standard Time and preview does not alter the local clock",()=>{
  const day=Date.parse("2026-12-23T04:00:00Z"), night=day+12*3600e3;
  assert.equal(lighting(day).time,"12:00");
  assert.equal(lighting(day).phase,2);
  assert.equal(lighting(night).phase,4);
  assert.equal(lighting(day,4).time,"12:00");
  assert.equal(lighting(day,4).day,0);
  assert.equal(lighting(night,2).day,1);
});


// Step the real simulation with bounded frame times, no timers or wall-clock waits.
function tick(s,seconds,handle=()=>{},dt=.025) {
  for(let i=0; i<Math.ceil(seconds/dt) && !s.done;i++) {
    handle(s);
    step(s,dt);
  }
}
test("a cancelled light sequence resumes and a replay preserves the existing lantern",()=>{
  let book=readBook();
  assert.equal(newRound("gift",book),null);
  const tree=newRound("tree",book);
  act(tree,"ignite");
  assert.deepEqual(tree.active,[]);
  act(tree,"tone",2);
  act(tree,"turn",1);
  act(tree,"turn",1);
  act(tree,"ignite");
  book=readBook(result(book,tree));
  assert.deepEqual(book.lamps,[0]);
  const again=newRound("tree",book);
  for (const i of [1,2]) {
    assert.equal(again.seat,i);
    act(again,"aim");act(again,"ignite");
    book=result(book,again);
    tick(again,2);
  }
  // Closing the page during the last light ray must leave a playable plinth.
  const interrupted=newRound("tree",readBook(book));
  assert.equal(interrupted.seat,2);
  book=result(book,again);
  assert.ok(canMake(book));
  const lamp=newRound("gift",book);
  for (const [name,v] of Object.entries({cut:2,shelf:1,wish:2,tone:1})) act(lamp,name,v);
  act(lamp,"place");
  book=readBook(result(book,lamp));
  assert.deepEqual(book.gift,{cut:2,shelf:1,wish:2,tone:1});
  assert.deepEqual(result(book,newRound("tree",book)),book);
});

test("photography requires a good angle and three different panoramas",()=>{
  const fish=newRound("fish",readBook());
  act(fish,"photo");
  assert.ok(!fish.done);
  act(fish,"pan",0);act(fish,"photo");
  assert.ok(fish.done);
  const wheel=newRound("wheel",readBook());
  act(wheel,"photo");act(wheel,"high");act(wheel,"portrait");act(wheel,"photo");
  assert.deepEqual(wheel.captured,[]);
  act(wheel,"portrait");
  for(const v of [0,0,1]){act(wheel,"focus",v);act(wheel,"photo");}
  assert.ok(!wheel.done);
  act(wheel,"focus",2);act(wheel,"photo");
  assert.ok(wheel.done);
});

test("two manual sleds earn a record only with three synchronised pushes",()=>{
  for(const dt of [1/60,.032,.095]) {
    for(const mode of ["idle","one","both","assist"]) {
      const s=newRound("slide",readBook());
      act(s,"duo");act(s,"pair",3);
      if(mode==="assist")act(s,"assist");
      act(s,"start");
      tick(s,15,r=>{
        if(["one","both"].includes(mode) && laps.some(d=>Math.abs(d-r.riders[0].dist)<.012)) {
          act(r,"push",0);
          if(mode==="both")act(r,"push",1);
        }
      },dt);
      assert.ok(s.done);
      assert.equal(s.matched,["both","assist"].includes(mode)?3:0);
      assert.equal(result(readBook(),s).tracks[1],mode==="both"?0:null);
      if(mode==="one") assert.ok(s.gap>.1);
    }
  }
});

test("two skaters need both halves of 福, and the guide can take the right half",()=>{
  const pair=newRound("waltz",readBook());
  act(pair,"duo");act(pair,"start");act(pair,"hold",0);
  tick(pair,11);
  assert.ok(!pair.done);
  assert.deepEqual(pair.marks,[3,0]);
  for(let n=0;n<3;n++){act(pair,"arc",1);tick(pair,3.3);}
  assert.ok(pair.done);
  const solo=newRound("waltz",readBook());
  act(solo,"start");act(solo,"hold",0);tick(solo,11);
  assert.ok(solo.done);
});


test("a pear needs cold water and five distinct cracks, while drums recover from a missed beat",()=>{
  const house=newRound("house",readBook());
  act(house,"pour",1);assert.ok(!house.done);
  act(house,"dip");tick(house,3);
  for(const i of [1,1,2,3,0,0])act(house,"knock",i);
  assert.equal(house.stage,"shell");
  act(house,"knock",4);act(house,"pour",1);assert.ok(house.done);
  const drums=newRound("stage",readBook());
  act(drums,"listen");tick(drums,5);
  act(drums,"pad",(drums.pattern[0]+1)%3);
  assert.equal(drums.step,0);
  for (const pad of drums.pattern)act(drums,"pad",pad);
  assert.ok(drums.done);
});

test("the harvest counts once per beat and the ice top loses momentum",()=>{
  const river=newRound("river",readBook());
  act(river,"haul");act(river,"haul");assert.equal(river.pulls,1);
  tick(river,9,s=>{if(Math.abs(iceWindow(s)-.61)<.04)act(s,"haul");});
  assert.equal(river.pulls,4);
  assert.ok(river.done);
  const top=newRound("top",readBook());
  act(top,"flick",-1);act(top,"flick",1);tick(top,4);
  assert.equal(top.speed,0);assert.ok(!top.done);
  tick(top,12,s=>{if(s.speed<1.4) act(s,"flick",-1);});
  assert.ok(top.done && top.spin>=12);
});

test("stamps unlock the festival with the player's own melody, not corrupt progress",()=>{
  const partial=readBook({done:[...ids.slice(1),"made-up","tree"],notes:["a"],paper:-2});
  assert.ok(!canCelebrate(partial));
  assert.equal(newRound("finale",partial),null);
  assert.deepEqual(partial.notes,[]);
  assert.equal(partial.paper,0);
  const gate=newRound("gate",partial);
  act(gate,"paper",1);act(gate,"take");tick(gate,3);
  const book=result(partial,gate);
  const bells=newRound("bells",book);
  const melody=[6,3,2,1,0,6,2];
  for(const note of melody)act(bells,"note",note);
  act(bells,"listen");tick(bells,7);
  const saved=readBook(result(book,bells));
  const show=newRound("finale",saved);
  assert.deepEqual(show.notes,melody);
  assert.equal(show.cut,1);
  act(show,"start");tick(show,13);
  assert.ok(show.done);
  assert.equal(show.heard,6);
});


test("freeze-frame capture respects gesture direction and creates no extra stamp",()=>{
  const book=readBook();
  const s=newRound("frost",book);
  act(s,"fan",2);
  act(s,"throw",-2);
  assert.equal(s.sign,-1);
  assert.equal(s.power,1.18);
  act(s,"photo");assert.ok(!s.done);
  tick(s,1);
  act(s,"seek",.76);
  tick(s,1);
  assert.equal(s.mist,.76);
  act(s,"resume");
  tick(s,.5);
  assert.ok(s.mist>.76);
  act(s,"photo");
  assert.ok(s.done);
  assert.deepEqual(result(book,s),book);
});

test("very short cuts through an ice corner are blocked in either direction",()=>{
  const grid=trails({bounds:[-4,-4,4,4],blocks:[[0,0,1,1]],circles:[[-2,-2,.32]]});
  const a=[-.42,-.31],b=[-.31,-.42];
  assert.ok(grid.free(...a) && grid.free(...b));
  assert.ok(!grid.straight(a,b) && !grid.straight(b,a));
  assert.ok(!grid.straight([-3,-2],[-1,-2]));
  assert.ok(grid.straight([-2,2],[3,2]));
});

test("night fireworks loop in the park and yield to stage shows and reduced motion", async()=>{
  const {nightSky}=await import("../../../app/stations/harbin/night.mjs");
  let sky;
  const fire=nightSky({add:obj=>{sky=obj;}});
  const update=(phase,opts={},id)=>fire(phase,1.2,opts,id,900);
  for (const phase of [1,2,3]) {
    update(phase);
    assert.equal(sky.visible,false);
  }
  update(4);
  assert.equal(sky.visible,true);
  const {geometry:g}=sky;
  const count=g.drawRange.count;
  assert.ok(count>0 && count<=g.attributes.position.count);
  const first=g.attributes.position.array.slice(0,count*3);
  fire(4,2,{},null,900);
  assert.notDeepEqual(g.attributes.position.array.slice(0,count*3),first);
  update(4,{low:true});
  assert.ok(g.drawRange.count>0 && g.drawRange.count<count);
  for(const id of ["stage","finale","moon","house","gift"]) {
    update(4,{},id);
    assert.equal(sky.visible,false);
  }
  update(4,{still:true});
  assert.equal(sky.visible,false);
});
