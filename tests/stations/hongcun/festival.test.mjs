import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {turnBlessings} from "../../../app/stations/hongcun/bazaar.mjs";
import {rooms,world,stands,spawn} from "../../../app/stations/hongcun/village.mjs";
import {free,route,distance} from "../../../app/stations/hongcun/walk.mjs";
import {lampField} from "../../../app/stations/hongcun/matter.mjs";
import {procession,turnTo,greetingPose} from "../../../app/stations/hongcun/motion.mjs";
import {stallStop,stallAt,canBuy,remaining,inStreet} from "../../../app/stations/hongcun/street.mjs";
import {newBook,readBook,trade} from "../../../app/stations/hongcun/journal.mjs";
import {createRooms} from "../../../app/stations/hongcun/room-store.mjs";

test("five followers advance every frame and keep their travelled gap through a right turn",()=>{
  for(const hz of [[30],[60],[120],[24,72,90,42]]){
    const trail=procession(),point=s=>[Math.min(s,16),Math.max(0,s-16)];
    let s=0;
    trail.add(point(s));
    for(let frame=0;s<30;frame++){
      const step=3.18/hz[frame%hz.length];
      if(s<16&&s+step>16)trail.add(point(16));
      s+=step;
      trail.add(point(s));
      for(let j=1;j<=5;j++){
        const gap=1.95*j,who=trail.follow(gap);
        if(s<gap)assert.equal(who,null);
        else {
          assert.ok(distance(who.pos,point(s-gap))<1e-8);
          assert.ok(Math.abs(who.distance-(s-gap))<1e-8);
          assert.ok(who.heading>=Math.PI/2&&who.heading<=Math.PI);
        }
      }
    }
    trail.reset();
    assert.equal(trail.follow(1.95),null);
  }
  assert.ok(turnTo(3.13,-3.13,1/60)>3.13);
});

test("all five counters are walkable from each other and never sell from behind",()=>{
  stands.forEach(([x,y],i)=>{
    const pos=stallStop(i).slice(0,2);
    assert.ok(free(...pos)&&inStreet(pos));
    assert.equal(stallAt(pos),i);
    assert.equal(stallAt([x+(x<32?-2:2),y]),-1);
    for(let j=0;j<stands.length;j++)if(i!==j)assert.ok(route(pos,stallStop(j).slice(0,2))?.length);
  });
});

test("shopping preserves partial choices, reserves enough tickets, and allows exchanging goods",()=>{
  const start=newBook(),one=trade(start,4);
  assert.equal(remaining(one.shopping),6);
  assert.equal(trade(one,3),one);
  assert.deepEqual(trade(one,4).shopping,[]);
  const two=trade(one,2);
  assert.deepEqual(readBook(JSON.stringify(two)).shopping,[4,2]);
  const full=trade(two,0);
  assert.deepEqual(full.market,[4,2,0]);
  assert.equal(remaining(full.shopping),0);
  const returned=trade(full,4);
  assert.deepEqual(returned.market,[]);
  assert.deepEqual(trade(returned,1).market,[2,0,1]);
  assert.deepEqual(readBook(JSON.stringify({market:full.market})).shopping,full.market);
  const visit=a=>{
    if(a.length===3)return assert.ok(remaining(a)>=0);
    const next=stands.map((_,i)=>i).filter(i=>canBuy(a,i));
    assert.ok(next.length);
    for(const i of next)visit([...a,i]);
  };
  visit([]);
});

test("the night field lights all nine rooms, including shared lookup bounds, without lighting the lake",()=>{
  const map=lampField([]).map.value;
  const {width,data}=map.image;
  const at=(x,y)=>data[4*(Math.floor((.5+x/112)*width)+width*Math.floor((.5-y/112)*width))+3];
  for(const r of rooms)for(const a of [-.33,0,.33])for(const b of [.18,.5,.82])
    assert.ok(at(...world(r,a*r.w,b*r.d))>=120,r.id);
  assert.equal(at(0,-39),0);
  map.dispose();
});

test("turn only the central door lettering on the original lane meshes, with a reversible half turn",async()=>{
  const bytes=gunzipSync(readFileSync(new URL("../../../public/places/hongcun/waterside.bin",import.meta.url)));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),"");
  let lanes=0;
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const p=o.geometry.attributes.position;
    if(!/^Lane_\d+_Metal/.test(o.name))return assert.equal(turnBlessings(o.name,p),0);
    const before=p.clone(),n=turnBlessings(o.name,p);
    if(!n)return;
    lanes++;
    let changed=0;
    for(let i=0;i<p.count;i++)if(before.getY(i)!==p.getY(i)){
      assert.ok(Math.abs(before.getY(i)+p.getY(i)-3.56)<1e-5);
      changed++;
    }
    assert.ok(changed>100);
    assert.equal(turnBlessings(o.name,p),n);
    for(let i=0;i<p.count;i++)assert.ok(Math.abs(before.getY(i)-p.getY(i))<1e-5);
  });
  assert.equal(lanes,8);
});

test("a nearby companion receives one bow on retry, while a distant or inactive one cannot be greeted",()=>{
  const exchange=createRooms(),host=crypto.randomUUID(),guest=crypto.randomUUID();
  const pose={pos:stallStop(1)},change={type:"greet",serial:1};
  const {body:{code}}=exchange({action:"open",token:host,pose},1000);
  const send=(token,now,intent,where=pose)=>exchange({action:"sync",code,token,change:intent,pose:where},now);
  exchange({action:"join",code,token:guest,pose:{pos:spawn}},1100);
  assert.equal(send(host,1200,change).status,422);
  send(guest,1300);
  assert.equal(send(host,1400,change).status,200);
  send(host,1500,change);
  assert.equal(send(guest,1600).body.partner.greetAt,1400);
  assert.equal(send(host,23000,{...change,serial:2}).status,422);
  assert.deepEqual(greetingPose(0),[0,0]);
  assert.deepEqual(greetingPose(1),[1,1]);
  for(const gap of [.71,.85,1,1.2,1.6,2]){
    const [join,lean]=greetingPose(1,gap);
    assert.equal(join,1);
    assert.ok(gap-.68*lean>.6);
  }
  assert.deepEqual(greetingPose(2.6),[0,0]);
});
