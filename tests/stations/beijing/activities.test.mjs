import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beijingScore,soundscape } from "../../../app/stations/beijing/sound.mjs";
import { advance, startRide, speed, thrust } from "../../../app/stations/beijing/ice.mjs";
import { sunlight } from "../../../app/stations/beijing/season.mjs";
import { foldCut } from "../../../app/stations/beijing/art.mjs";
import { archive, valid, readBook, writeBook, saveKey, stampCount, litHouses } from "../../../app/stations/beijing/festival.mjs";
import { ice, stops, places, bearing, distance, height, local, inside, water } from "../../../app/stations/beijing/plan.mjs";
import { hit,free,route,clearLine } from "../../../app/stations/beijing/walk.mjs";
import { tracks,listenAt,gather,validWalk } from "../../../app/stations/beijing/listening.mjs";

test("All six orders of the lakeside walk are reachable and keep their distinct sound sequence",()=>{
  const orders=new Set();
  for(const first of tracks)for(const second of tracks) {
    if(first===second)continue;
    const third=tracks.find(t=>t!==first && t!==second);
    let from=places.sound.at,taken=[];
    for(const track of [first,second,third]) {
      const pos=places[track.site].at;
      assert.ok(free(pos));
      const path=route(from,pos);
      assert.ok(path);
      for(const [i,pt] of path.entries())assert.ok(clearLine(path[i-1]||from,pt));
      const yaw=bearing(pos,track.source);
      const centred=listenAt({pos,yaw},track);
      assert.ok(centred.near && centred.tuned);
      assert.equal(centred.level,1);
      assert.equal(centred.pan,0);
      assert.ok(listenAt({pos,yaw:yaw-.87},track).pan>0);
      assert.ok(listenAt({pos,yaw:yaw+.87},track).pan<0);
      assert.equal(gather(taken,track,listenAt({pos:from,yaw},track)),taken);
      assert.equal(gather(taken,track,listenAt({pos,yaw:yaw+Math.PI},track)),taken);
      taken=gather(taken,track,centred);
      assert.equal(gather(taken,track,centred),taken);
      from=pos;
    }
    assert.ok(validWalk(taken));
    const book=archive({},"sound",{notes:taken,trail:taken});
    assert.deepEqual(archive(book,"sound",{notes:[1,0,0]}).sound.trail,taken);
    orders.add(taken.join(""));
  }
  assert.equal(orders.size,6);
  assert.equal(validWalk([2,3,3]),false);
  assert.equal(validWalk([2,3,5]),false);
});

test("At every arrival the camera has room to follow behind the player",()=>{
  for(const {id,at,yaw} of stops) {
    for(let r=.24;r<=2.92;r+=.14) {
      const eye=local(at,-yaw,0,r);
      assert.ok(!hit(eye,.21,1.22+.25*r),id+" camera obstruction at "+eye);
      assert.ok(height(eye)<=height(at)+1.14,id);
    }
  }
});

test("Beijing time rolls over independently from the device. Replay leaves the real clock alone",()=>{
  const now=Date.UTC(2027,1,5,16,7);
  const live=sunlight(now,0);
  assert.equal(live.time,"00:07");
  assert.equal(live.night,1);
  assert.equal(live.lamp,1);
  const [am,noon,pm,night]=[1,2,3,4].map(i=>sunlight(now,i));
  assert.ok(am.dawn && am.x>0 && !pm.dawn && pm.x<0);
  assert.ok(am.sunrise>380 && pm.sunset>1000);
  assert.ok(noon.altitude>am.altitude && noon.altitude>pm.altitude);
  assert.equal(noon.lamp,0);assert.equal(night.lamp,1);
  assert.equal(sunlight(now).time,live.time);
  assert.equal(sunlight(now-600000).time,"23:57");
  const midwinter=sunlight(Date.UTC(2026,11,21,4)),midsummer=sunlight(Date.UTC(2026,5,21,4));
  assert.ok(midwinter.sunrise>midsummer.sunrise && midwinter.sunset<midsummer.sunset);
});

test("Every gate stays on the ice. Both courses can be completed under different frame rates",()=>{
  for(const course of [0,1])for(const dt of [1/60,1/30,1/20,.06]) {
    const r=startRide(course);
    assert.equal(r.gates.length,course?9:7);
    for(const goal of r.gates)assert.ok(inside(goal,water));
    r.assist=true;
    while(!r.finished && r.elapsed<45) {
      const checkpoint=r.gates[r.target],index=r.target;
      advance(r,{},dt);
      if(r.target!==index)assert.ok(distance(r.pos,checkpoint)<2.16);
      assert.ok(inside(r.pos,water));
    }
    assert.ok(r.finished && r.usedAssist && r.strokes>1);
    assert.equal(r.target,r.gates.length);
    const end=structuredClone(r);
    advance(r,{push:true},dt);
    assert.deepEqual(r,end);
    assert.equal(thrust(r),false);
  }
});

test("Sled coasts, turns, brakes and bounces. Turning off assist does not create a manual record",()=>{
  const r=startRide(1);
  assert.ok(thrust(r));assert.equal(thrust(r),false);
  const from=r.pos,initial=speed(r);
  for(let i=0;i<15;i++)advance(r,{},1/60);
  assert.ok(distance(r.pos,from)>.7 && speed(r)<initial && speed(r)>3);
  const heading=r.heading;
  for(let i=0;i<15;i++)advance(r,{steer:-1},1/60);
  assert.ok(r.heading<heading);
  for(let i=0;i<50;i++)advance(r,{brake:true},1/60);
  assert.ok(speed(r)<.1);
  for(let i=0;i<1200;i++) {
    advance(r,{push:true},1/60);
    assert.ok(Math.hypot((r.pos[0]-ice.at[0])/ice.rx,(r.pos[1]-ice.at[1])/ice.rz)<=.954);
  }
  assert.equal(r.usedAssist,false);
  r.assist=true;advance(r,{},.02);
  r.assist=false;advance(r,{steer:1},.02);
  assert.equal(r.usedAssist,true);
  let book={};
  for(const [course,strokes,assisted] of [[1,26,false],[1,9,r.usedAssist],[0,23,false],[1,29,false],[0,21,false]])
    book=archive(book,"ice",{course,strokes,assisted});
  assert.deepEqual(book.ice.best,[21,26]);
  assert.equal(book.ice.visits,5);
});

const paper={pattern:0,cuts:[[110,.25,0]],color:2,trim:false};
test("Folded cuts reflect across the crease. Keepsakes retain up to nine different versions",()=>{
  for(const pattern of [0,1,2]){
    assert.equal(foldCut(200,200,pattern,0),null);
    assert.equal(foldCut(200,12,pattern,0),null);
    assert.deepEqual(foldCut(167,83,pattern,1),foldCut(233,83,pattern,1));
    for(let i=0;i<72;i++) {
      const a=i*Math.PI/36;
      const cut=foldCut(200+Math.sin(a)*123,200+Math.cos(a)*123,pattern,i%3);
      assert.ok(valid("paper",{...paper,pattern,cuts:[cut]}));
    }
  }
  let book={};
  for(let i=0;i<12;i++)book=archive(book,"paper",{...paper,cuts:[[91+i*5,.3,0]]});
  assert.equal(book.paper.gallery.length,8);
  const again=archive(book,"paper",paper);
  const duplicate=archive(again,"paper",paper);
  assert.deepEqual(again.paper.gallery,duplicate.paper.gallery);
  assert.ok(!duplicate.paper.gallery.some(v=>v.gallery));
});

test("Save restoration filters corrupt items and nested gallery data, even if storage is unavailable",t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,"localStorage",previous);
    else delete globalThis.localStorage;
  });
  let file="{";
  const store={getItem:key=>key===saveKey?file:null,setItem:(key,data)=>{assert.equal(key,saveKey);file=data;}};
  Object.defineProperty(globalThis,"localStorage",{value:store,configurable:true});
  assert.deepEqual(readBook(),{});
  const all={
    drum:{done:true},lane:{done:true},ink:{plates:[[0,1],[-2,4],[0,0]]},sweet:{fruit:[0,1,2,3,1],spin:100},
    rabbit:{paints:[1,0,4]},bridge:{time:"12:38",phase:2},sound:{notes:[2,5,4]},tea:{story:1},
    stage:{scene:2,tint:0},ice:{course:0,strokes:24,assisted:false},stone:{done:true},home:{stuffing:1,cooked:true},
    paper,dinner:{dishes:[2,1,3,0]},qiao:{couplet:0,gift:1},lu:{couplet:1,gift:0},yan:{couplet:2,gift:2}
  };
  let progress={};
  for(const {id} of stops)progress=archive(progress,id,all[id]);
  assert.equal(writeBook(progress),true);
  assert.equal(stampCount(readBook()),stops.length);
  assert.equal(litHouses(readBook()),3);
  assert.deepEqual(readBook(),progress);
  for(let i=0;i<8;i++){
    const taps=[i>>2,i>>1&1,i&1];
    const updated=archive(progress,"drum",{done:true,taps});
    assert.equal(writeBook(updated),true);
    assert.deepEqual(readBook().drum,{done:true,taps,visits:2});
    assert.equal(stampCount(readBook()),17);
  }
  for(const taps of [[],[1,0],[0,-1,0],[0,1,2],[0,1,0,0],null,"001"]){
    assert.equal(archive(progress,"drum",{done:true,taps}),progress);
  }
  assert.equal(valid("dinner",{...all.dinner,garment:{}}),false);
  assert.equal(valid("bridge",{...all.bridge,phase:7}),false);
  file=JSON.stringify({junk:{done:true},paper:{...paper,gallery:{}},drum:{done:true,visits:-1,extra:true},
    dinner:{dishes:[0,1,1,2]},qiao:{couplet:1,gift:0},bridge:{time:"85:74"},
    ice:{course:1,strokes:27,best:["9",-3]}});
  const recovered=readBook();
  assert.deepEqual(Object.keys(recovered).sort(),["drum","ice","paper"]);
  assert.deepEqual(recovered.ice.best,[null,null]);
  assert.deepEqual(recovered.drum,{done:true,visits:1});
  assert.deepEqual(recovered.paper.gallery,[]);
  file=JSON.stringify({paper:{...paper,gallery:[null,{...paper,color:3,gallery:[paper]},{...paper,cuts:null}]}});
  assert.deepEqual(readBook().paper.gallery,[{...paper,color:3}]);
  assert.doesNotThrow(()=>archive(readBook(),"paper",paper));
  Object.defineProperty(globalThis,"localStorage",{get(){throw Error("private browsing");},configurable:true});
  assert.deepEqual(readBook(),{});
  assert.equal(writeBook(progress),false);
});

test("Western Hills photos count visible pigeons in both orientations, including reduced motion", async()=>{
  const {flight}=await import("../../../app/stations/beijing/pigeons.mjs");
  const {bridge}=await import("../../../app/stations/beijing/plan.mjs");
  const T=await import("three");
  for(const ratio of [390/844,1280/720,844/390]) {
    const cam=new T.PerspectiveCamera(ratio<.85?68:61,ratio,.055,286);
    cam.position.set(bridge[0],3.01,bridge[1]);
    cam.rotation.set(-.056,71*Math.PI/180,0,"YXZ");
    const calls=[];
    const flock=flight(new T.Scene(),new T.MeshLambertMaterial(),note=>calls.push(note));
    flock.wait(10);
    flock.update(cam,bridge,10,false,true);
    assert.equal(flock.caught(),false);
    flock.update(cam,bridge,14.5,false,true);
    assert.equal(flock.caught(),true);
    assert.ok(calls.includes("whistle"));
    cam.rotation.y=-cam.rotation.y;
    flock.update(cam,bridge,14.5,false,true);
    assert.equal(flock.caught(),false);
    cam.rotation.y=-cam.rotation.y;
    flock.update(cam,bridge,21,false,true);
    assert.equal(flock.watching(),false);
    flock.wait(21);
    flock.update(cam,bridge,21,true,true);
    assert.equal(flock.caught(),true);
    flock.update(cam,bridge,21,true,false);
    assert.equal(flock.watching(),false);
  }
});
test("Beijing unlocks only its own loop, ducks for storytelling and listening, and stops on exit",t=>{
  const asset=readFileSync(new URL("../../../public"+beijingScore,import.meta.url));
  assert.equal(beijingScore,"/places/beijing/hutong-spring.mp3");
  assert.ok(asset.length>100000&&asset.length<=25*1024*1024);
  const streams=[],gains=[];
  let closed=0;
  const node=()=>({connect:next=>next,start(){},frequency:{},Q:{}});
  class Context {
    constructor(){this.sampleRate=8000;this.state="running";this.currentTime=2;}
    createGain(){
      const gain={setTargetAtTime(v){this.value=v;}};
      gains.push(gain);return {...node(),gain};
    }
    createMediaElementSource(track){streams.push(track);return node();}
    createBuffer(){return {getChannelData:()=>new Float32Array(16)};}
    createBufferSource(){return node();}
    createBiquadFilter(){return node();}
    async close(){closed++;}
  }
  class Loop {
    constructor(src){this.src=src;this.paused=true;}
    async play(){this.paused=false;}
    pause(){this.paused=true;}
    removeAttribute(k){delete this[k];}
    load(){this.removed=true;}
  }
  const userActivation={hasBeenActive:false},page={hidden:false};
  for(const [name,value] of [["window",{AudioContext:Context,navigator:{userActivation}}],["document",page],["Audio",Loop]]){
    const prev=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>{if(prev)Object.defineProperty(globalThis,name,prev);else delete globalThis[name];});
  }
  const audio=soundscape(),cfg={music:.4,effects:.82,mute:false};
  userActivation.hasBeenActive=true;
  audio.enter(cfg);audio.update(cfg);audio.unlock({...cfg,mute:true});
  assert.equal(streams.length,0);
  audio.unlock(cfg);audio.unlock(cfg);
  assert.equal(streams.length,1);
  const [loop]=streams,music=gains[2];
  assert.equal(loop.src,beijingScore);assert.ok(loop.loop&&!loop.paused);
  audio.soften(true);assert.ok(music.value<.4);
  const story=music.value;
  audio.listen(true);assert.ok(music.value>0&&music.value<story);
  audio.listen(false);audio.soften(false);assert.equal(music.value,.4);
  audio.pause(true);assert.ok(loop.paused);
  audio.pause(false);assert.equal(loop.paused,false);
  audio.update({...cfg,mute:true});assert.ok(loop.paused);
  audio.update({...cfg,music:0});assert.ok(loop.paused);
  audio.update(cfg);assert.equal(loop.paused,false);
  audio.dispose();assert.ok(loop.paused&&loop.removed&&!loop.src);assert.equal(closed,1);

  const hosted=soundscape(false);
  userActivation.hasBeenActive=false;
  hosted.enter(cfg);
  userActivation.hasBeenActive=true;
  page.hidden=true;
  hosted.enter(cfg);
  page.hidden=false;
  hosted.enter({...cfg,mute:true});
  assert.equal(streams.length,1);
  hosted.enter(cfg);hosted.unlock(cfg);
  assert.equal(streams.length,2);
  assert.equal(streams[1].src,beijingScore);
  assert.ok(streams[1].loop&&!streams[1].paused);
  hosted.dispose();assert.ok(streams[1].removed);assert.equal(closed,2);
});
