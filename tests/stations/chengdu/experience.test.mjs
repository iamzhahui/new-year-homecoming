import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync,readdirSync,statSync } from "node:fs";
import * as T from "three";
import { armReach,resident } from "../../../app/stations/chengdu/cast.mjs";
import { behindTheatre,behindShops,distantDetail } from "../../../app/stations/chengdu/scenery.mjs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { roofHeight } from "../../../app/stations/chengdu/rain.mjs";
import { soundscape } from "../../../app/stations/chengdu/sound.mjs";
import { arrivalAssets,ensureLive,modelBytes,loadSculpture,release } from "../../../app/stations/chengdu/assets.mjs";
import { gunzipSync } from "node:zlib";
import { places,byId,prints,portals,fieldEntries,emptyBook,readProgress,readBook,readPhotos,saveLocal,
  addCompletion,finish,hasGift,nextPrint,routePoints,suggest,localize } from "../../../app/stations/chengdu/experience.mjs";
import { blooms,nearbyBloom,findBloom,bloomEye,centredBloom } from "../../../app/stations/chengdu/blooms.mjs";
import { castDart,targets,pots,charge,matchResult,roundScore,flyingTip,dartPose } from "../../../app/stations/chengdu/pitch.mjs";
import { clear,visible,bearing,guidedWalk,planWalk,nearSpot,distance,along,lengthOf,floorGoal,slide,lookouts,
  bankHeight,standingHeight,touchGround,actorYaw,onStairs,strideHeight,bootSupport,
  delta,toward,followView,cameraError,towerView,liftDuration,canSnap } from "../../../app/stations/chengdu/navigation.mjs";
import {lessonStart,lessonTick,lessonPose,lessonPoints,answer,passLesson,repeatLesson} from "../../../app/stations/chengdu/opera.mjs";
import { sunlight } from "../../../app/stations/chengdu/daylight.mjs";
import { greeting,teaScore,plateScore,kitchenTick,foods,cupGoals,cue,pourTrace,paintings,poemDeal,
  verses } from "../../../app/stations/chengdu/activities.mjs";
import { handForRound,groupTiles,suitOf } from "../../../app/stations/chengdu/tiles.mjs";
import { lightWalk,paradeStart,paradeStep,warpStart,warpHint,warpScore,raiseWarp } from "../../../app/stations/chengdu/brocade.mjs";
import { launch,soar,flightLength,egretPose,updraft } from "../../../app/stations/chengdu/flight.mjs";
import { reach,riverPosition,crossing,drift,boatPose,quays } from "../../../app/stations/chengdu/river.mjs";
import { randomSeed } from "../../../app/stations/chengdu/environment.mjs";

const pub=new URL("../../../public/places/chengdu/",import.meta.url);
const source=new URL("../../../art/south/chengdu/",import.meta.url);
const {zones}=JSON.parse(readFileSync(new URL("walk.json",pub),"utf8"));
const [main,garden,grove]=zones;
const withHunt={...emptyBook(),hunt:true};

test("the atlas and districts agree on every activity, transfer and temporary print",()=>{
  assert.deepEqual(zones.map(z=>z.id),["main","garden","grove"]);
  assert.equal(new Set(places.map(s=>s.id)).size,16);
  assert.deepEqual(zones.flatMap(z=>z.spots).map(p=>p.id).filter(id=>!portals[id]).sort(),Object.keys(byId).sort());
  assert.equal(main.spots.filter(p=>portals[p.id]).length,2);
  assert.ok(garden.spots.some(p=>p.id==="return"));
  assert.ok(grove.spots.some(p=>p.id==="return"));
  for(const zone of zones){
    for(const p of routePoints(zone)){
      if(portals[p.id])continue;
      assert.equal(p.area,zone.id);
      assert.ok(p.npc&&p.title&&p.mark&&p.kind);
      for(const field of [p.name,p.npc,p.title,p.line]){
        assert.notEqual(localize(true)(field),localize(false)(field));
      }
    }
  }
  assert.equal(byId["5"].kind,"turn");
  assert.equal(routePoints(main,withHunt).length,main.spots.length+3);
  assert.equal(routePoints(grove,withHunt).length,grove.spots.length);
});

test("all pairs of stops connect around real tables, lanterns, rails and the backstage courtyards",()=>{
  for(const z of zones){
    const spots=routePoints(z,withHunt);
    const starts=[z.spawn.slice(0,2),...spots.map(p=>p.pos)];
    for(const from of starts){
      assert.ok(clear(z,...from));
      for(const stop of spots){
        const path=[from,...planWalk(z,from,stop.pos)];
        assert.ok(path.length>1,z.id+" "+stop.id);
        assert.deepEqual(path.at(-1),stop.pos);
        assert.equal(nearSpot(z,spots,stop.pos)?.id,stop.id);
        for(let i=1;i<path.length;i++)assert.ok(visible(z,path[i-1],path[i]));
        for(let d=0;d<lengthOf(path);d+=.137){
          assert.ok(clear(z,...along(path,d)),stop.id+" crosses a blocker");
        }
      }
    }
  }
  const path=planWalk(main,[0,5],[-4.75,20.56]);
  assert.ok(path.some(p=>p[0]<-6.12));
  assert.ok(!visible(main,[0,4.1],[0,17.2]));
  assert.deepEqual(planWalk(main,[0,-5],[0,10]),[]);
  assert.ok(!clear(main,-6.78,11.595));
  assert.equal(nearSpot(main,routePoints(main),[0,-10.5]),null);
});

test("free movement cannot tunnel through a doorpost, stage, rail or closed corner",()=>{
  assert.ok(slide(main,[0,5],0,17)[1]<7.11);
  assert.ok(slide(garden,[2.36,1.5],15,0)[0]<3.1);
  assert.ok(slide(grove,[0,-7],-23,0)[0]>-3.36);
  for(const z of zones){
    const random=randomSeed(247);
    let pos=z.spawn.slice(0,2);
    for(let i=0;i<640;i++){
      const v=[random()*35-17,random()*54-25];
      assert.ok(clear(z,...floorGoal(z,pos,v)));
      pos=slide(z,pos,v[0]*.13,v[1]*.12);
      assert.ok(clear(z,...pos));
    }
  }
  assert.equal(delta(179,-179),2);
  assert.equal(toward(-179,179,.5),-180);
});

test("the eight-light walk needs movement, accepts both galleries and scores only once",()=>{
  for(const west of [true,false]){
    const trip=lightWalk(west);
    let pos=paradeStart;
    for(let i=0;i<120;i++)assert.equal(paradeStep(trip,main,pos,0,1/60),undefined);
    assert.equal(trip.index,0);
    const events=[];
    for(let k=0;k<1800&&trip.finish==null;k++){
      assert.ok(trip.trail.length);
      pos=along([pos,...trip.trail],4.66/30);
      assert.ok(clear(main,...pos));
      const event=paradeStep(trip,main,pos,0,1/30);
      if(event)events.push(event);
    }
    assert.equal(trip.index,8);
    assert.equal(events.join(","),"lit,lit,lit,lit,lit,lit,lit,finish");
    assert.equal(trip.score,100);
    assert.deepEqual(trip.trail,[]);
    assert.equal(paradeStep(trip,main,pos,0,.016),undefined);
  }
});

test("the brocade hint decreases the true solution distance after arbitrary toggles",()=>{
  for(const side of [3,4]){
    const random=randomSeed(340);
    for(let i=0;i<120;i++){
      let bits=warpStart(side,random);
      assert.equal(warpHint(bits,side).moves,side===3?3:6);
      for(let k=0;k<i%12;k++)bits=raiseWarp(bits,Math.floor(random()*side*side),side);
      while(bits){
        const {moves,index}=warpHint(bits,side);
        const next=raiseWarp(bits,index,side);
        assert.equal(raiseWarp(next,index,side),bits);
        assert.equal(warpHint(next,side).moves,moves-1);
        bits=next;
      }
    }
  }
  assert.equal(warpScore(4,6,0),100);
  assert.ok(warpScore(4,8,1)<100);
  assert.throws(()=>warpStart(5),RangeError);
});

test("tea, hotpot and stage cues use time windows with retries and clear boundaries",()=>{
  assert.equal(cupGoals.length,3);
  for(const value of cupGoals){
    assert.deepEqual(teaScore(value,value),{state:"just",points:100});
    assert.equal(teaScore(value-.201,value).state,"low");
    assert.equal(teaScore(value+.172,value).state,"high");
    assert.equal(teaScore(1.004,value).state,"spill");
  }
  assert.equal(kitchenTick(12,null,2,false),0);
  assert.equal(plateScore(.616).state,"early");
  assert.equal(plateScore(1.001).state,"late");
  assert.deepEqual(plateScore(.809),{state:"done",points:100});
  assert.equal(plateScore(1).state,"done");
  assert.equal(plateScore(.618).state,"done");
  for(const [i,food] of foods.entries()){
    assert.ok(Math.abs(kitchenTick(7+food.duration,7,i,false)-1)<1e-9);
    assert.ok(kitchenTick(7+food.duration,7,i,true)<.618);
  }
  for(const [i,seconds] of [1.98,1.77,1.54,1.38].entries()){
    assert.ok(cue(0,i,false).early);
    assert.ok(!cue(.1,i,false).ready);
    assert.equal(cue(seconds,i,false).points,100);
    assert.equal(cue(seconds+.2,i,false).points,75);
    assert.equal(cue(seconds+.4,i,false).points,0);
    assert.ok(cue(seconds*1.44+.51,i,true).ready);
  }
});

test("syrup samples do not let a shortcut skip the outline",()=>{
  assert.equal(paintings.length,3);
  const path=Array.from({length:51},(_,i)=>[Math.min(25,i)*4,Math.max(0,i-25)*4]);
  assert.equal(pourTrace(path,0,null,[70,100]),0);
  assert.ok(pourTrace(path,0,[0,0],[100,100],7)<10);
  const halfway=pourTrace(path,0,[0,0],[100,0],7);
  assert.ok(halfway>=25&&halfway<30);
  assert.equal(pourTrace(path,halfway,[100,0],[100,100],7),path.length);
});

test("each poetry prompt has exactly one matching verse and a three-word draw",()=>{
  for(const [word,...lines] of verses)assert.equal(lines.filter(l=>l.includes(word)).length,1);
  const deal=poemDeal();
  assert.equal(new Set(deal.map(c=>c.word)).size,3);
  for(const q of deal)assert.deepEqual(q.options.filter(s=>s.includes(q.word)),[q.answer]);
});

test("Sichuan puzzles have two suits, one viable offered tile and a lawful grouping",()=>{
  assert.equal(groupTiles([1,1,1,1,1]),null);
  assert.equal(groupTiles([1,2,3,11,12,13,21,21]),null);
  assert.equal(groupTiles([8,9,11,12,12]),null);
  assert.equal(groupTiles([0,1,2,3,3]),null);
  assert.deepEqual(groupTiles([2,3,4,18,18]),[[2,3,4],[18,18]]);
  const seed=randomSeed(3116);
  for(const random of [seed,()=>0,()=>.999]){
    for(let k=0;k<(random===seed?2500:1);k++){
      for(const round of [0,1,2]){
        const hand=handForRound(round,random);
        assert.equal(hand.tiles.length,[4,7,13][round]);
        assert.equal(new Set(hand.tiles.map(suitOf)).size,2);
        assert.ok(!hand.tiles.some(t=>suitOf(t)===hand.missing));
        assert.equal(hand.options.length,new Set(hand.options).size);
        assert.deepEqual(hand.options.filter(x=>groupTiles([...hand.tiles,x])),[hand.answer]);
        assert.equal(groupTiles([...hand.tiles,hand.answer]).at(-1).length,2);
      }
    }
  }
});

test("four river crossings, both extremes of the helm and a safe dock",()=>{
  assert.ok(reach>130&&reach<140);
  assert.ok(distance(riverPosition(0,0),riverPosition(reach,0))<1e-6);
  assert.equal(quays.length,crossing().goals.length);
  const tunnels=new Set();
  let clearance=Infinity;
  for(const lane of [-1,1])for(const turn of [-.124,.124]){
    for(let d=0;d<reach;d+=.112){
      const {x,n,yaw,view}=boatPose({d,lane,turn,age:d*.401});
      assert.ok(view.every(Number.isFinite));
      const c=Math.cos(yaw),s=Math.sin(yaw);
      for(let p=-3.64;p<=3.64;p+=.14)for(const edge of [-1,1]){
        const w=.984*(1-(p/3.64)**4)*edge;
        const a=x+p*s+w*c,b=n+p*c-w*s;
        const dock=Math.abs(b-1.39)<1.55;
        clearance=Math.min(clearance,a-(dock?4.89:3.76),24.72-a);
        if(Math.abs(Math.abs(b)-19.14)>1.55)continue;
        const centers=[6.78,14.12,21.46];
        const offset=Math.min(...centers.map(k=>Math.abs(k-a)));
        tunnels.add(Math.sign(b)+"/"+centers.findIndex(k=>Math.abs(k-a)===offset));
        const soffit=2.71*Math.sqrt(Math.max(0,1-(offset/3.42)**2))-.412;
        const h=Math.abs(p)<1.47?1.306:.934;
        clearance=Math.min(clearance,soffit-h);
      }
    }
  }
  assert.equal(tunnels.size,4);
  assert.ok(clearance>.09,"minimum clearance "+clearance);
});

test("gentle voyage waits at a missed gate, race passes, both can light ten flowers",()=>{
  const wait=crossing(true);
  for(let k=0;k<600;k++)drift(wait,0,1/30);
  assert.ok(wait.stop);
  assert.equal(wait.next,0);
  assert.equal(wait.hits,0);
  const still=wait.d;
  drift(wait,0,.072);
  assert.equal(wait.d,still);
  const missed=crossing(false);
  for(let k=0;k<1800;k++)drift(missed,0,1/30);
  assert.equal(missed.d,reach);
  assert.ok(missed.hits<6);
  assert.ok(missed.goals.every(g=>g.state==="miss"));
  for(const slow of [true,false])for(const reverse of [true,false]){
    const run=crossing(slow,reverse);
    for(let k=0;k<4000&&run.d<reach;k++){
      const goal=run.goals[run.next]?.lane||0;
      drift(run,(goal-run.lane)*5.22,1/35);
    }
    assert.equal(run.d,reach);
    assert.equal(run.best,10);
    assert.equal(run.hits,10);
    assert.ok(run.goals.every(g=>g.state==="lit"&&g.hitAt>0));
    assert.equal(run.next,run.goals.length);
    assert.equal(drift(run,1,.05),undefined);
  }
});

test("the tower ride stays clear of the crown, slows to rest and ends at the free panorama",()=>{
  let height=2.47;
  for(let i=0;i<=120;i++){
    const view=towerView(liftDuration*i/120);
    assert.ok(13.84-view[0]>4.66&&view[3]>=height&&view[3]-height<=.18);
    height=view[3];
  }
  assert.deepEqual(towerView(liftDuration+.1),lookouts.tower.pose);
  assert.ok(height-towerView(liftDuration-.01)[3]<.001);
});

test("the two panda holds and both tower bearings require a framed target",()=>{
  for(const [id,config] of Object.entries(lookouts)){
    for(const [i,target] of (config.targets||[config.target]).entries()){
      const pose=[...config.pose];
      const [dx,dy]=cameraError(pose,target);
      pose[2]+=dx;pose[4]+=dy;
      const q=canSnap(pose,id,i);
      assert.ok(q.centered&&q.zoomed&&q.wide);
      assert.ok(Math.abs(q.dx)+Math.abs(q.dy)<1e-6);
      if(id==="tower"){
        assert.ok(pose[2]>=-167&&pose[2]<=-24&&pose[4]>=-72&&pose[4]<=-8);
        assert.equal(canSnap(pose,id,1-i).centered,false);
      }else{
        pose[5]=41;assert.equal(canSnap(pose,id).zoomed,false);
        pose[5]=20;assert.equal(canSnap(pose,id).wide,false);
      }
      pose[2]+=11;
      assert.equal(canSnap(pose,id,i).centered,false);
    }
  }
});

test("Chengdu time is independent of device zone, and panda night scenes replay the morning",()=>{
  const midnight=Date.parse("2027-02-05T16:00:00Z");
  const noon=midnight+12*3600000;
  const winter=sunlight(noon);
  assert.equal(winter.minutes,720);
  assert.ok(winter.altitude>28&&winter.altitude<52&&winter.dayMix>.98);
  assert.equal(sunlight(midnight).minutes,0);
  assert.equal(sunlight(midnight).lamp,1);
  assert.ok(sunlight(midnight,"local","grove").replay);
  assert.equal(sunlight(noon,"rain","main").lamp,1);
  assert.equal(sunlight(noon,"rain","garden").shower,true);
  assert.equal(sunlight(noon,"rain","grove").shower,false);
  assert.equal(sunlight(noon,"rain","grove").mode,"morning");
  assert.equal(sunlight(noon,"night","grove").mode,"morning");
  assert.ok(!sunlight(noon,"night","garden").replay);
  assert.ok(sunlight(noon,"dusk").gold>.96);
  assert.ok(sunlight(Date.parse("2028-02-29T04:00:00Z")).altitude>0);
});


test("legacy ids are retained, damaged saves do not mint gifts or invalid activities",()=>{
  assert.deepEqual(readProgress("{"),[]);
  assert.deepEqual(readProgress('["0","1","1","bad",true,"__proto__","constructor"]'),["0","1"]);
  assert.deepEqual(addCompletion(["0"],"0"),["0"]);
  assert.deepEqual(addCompletion(["0"],"bad"),["0"]);
  const past=readBook('["0","1","2","3","4","5"]',"");
  assert.equal(past.done.length,6);
  assert.ok(hasGift(past));
  const book=readBook('["3"]',JSON.stringify({
    prints:["ink0","ink0","5"],hunt:true,wish:4,pattern:-1,silk:7,
    bests:{"3":29,"4":102,"5":"917",bad:100},mode:"bad",
  }));
  assert.equal(book.silk,0);
  assert.equal(book.wish,0);
  assert.equal(book.pattern,0);
  assert.deepEqual(book.prints,["ink0"]);
  assert.equal(book.mode,"local");
  assert.deepEqual(book.bests,{"3":29});
  assert.ok(!hasGift(book));
  assert.equal(nextPrint(book).id,"ink1");
  assert.equal(suggest("main",book),"ink1");
  assert.equal(suggest("main",{...book,prints:prints.map(p=>p.id)}),"1");
  assert.equal(suggest("main",emptyBook()),"5");
  assert.equal(suggest("garden",emptyBook()),"0");
  assert.equal(suggest("grove",emptyBook()),"4");
  const mainDone={...emptyBook(),done:places.filter(p=>p.area==="main").map(p=>p.id)};
  assert.equal(suggest("main",mainDone),"toGarden");
  assert.equal(suggest("main",{...mainDone,done:places.filter(p=>p.area!=="grove").map(p=>p.id)}),"toGrove");
  for(const id of ["1","2","4","stars"])assert.ok(hasGift(finish(emptyBook(),id,80)));
  assert.equal(finish(book,"bad",90),book);
  const again=finish(finish(book,"3",96),"3",31);
  assert.equal(again.bests["3"],96);
  assert.deepEqual(again.done,["3"]);
  assert.equal(book.bests["3"],29);
  assert.equal(saveLocal(again),false);
});
test("album restricts type, size, stamp id, dates and count",()=>{
  const valid={id:"stars",image:"data:image/jpeg;base64,/9j/AAA=",time:1676239688};
  assert.deepEqual(readPhotos("null"),[]);
  assert.deepEqual(readPhotos(JSON.stringify([
    {...valid,id:"__proto__"}, {...valid,time:0}, {...valid,image:"data:text/html,hello"},
    {...valid,image:"https://invalid.example/chengdu"}, {...valid,image:valid.image+"i".repeat(620001)},valid,
  ])),[valid]);
  assert.equal(readPhotos(JSON.stringify(Array(12).fill(valid))).length,6);
});

test("a follow camera retracts along the clear path, including narrow posts and zone edges",()=>{
  const room={id:"main",bounds:[-5,-5,5,5],blocks:[[-.05,-1,.05,-.91]]};
  const eye=[0,0,0,1.62,4,61];
  const close=followView(room,eye);
  assert.ok(close.range<.73);
  assert.ok(!close.visible);
  const wide=followView(room,[0,0,90,1.62,4,61],close.range,1/60);
  assert.ok(wide.range>close.range&&wide.range<2);
  assert.equal(followView(room,[0,0,180,1.62,4,61]).visible,true);
  const rng=randomSeed(2223);
  for(const zone of zones){
    const [l,b,r,t]=zone.bounds;
    let range=Infinity;
    for(let i=0;i<4000;i++){
      const pos=[l+(r-l)*rng(),b+(t-b)*rng()];
      if(!clear(zone,...pos))continue;
      const eye=[...pos,rng()*720-360,1.62,rng()*139-67,rng()*68+22];
      const next=followView(zone,eye,range,1/60);
      range=next.range;
      assert.ok(next.view.every(Number.isFinite));
      assert.ok(range>=0&&range<=3.56);
      assert.ok(visible(zone,pos,next.view)&&clear(zone,...next.view));
      assert.equal(eye[2],next.view[2]);
      assert.equal(eye[5],next.view[5]);
    }
  }
});
test("field guide keeps the latest observation per stop in walk order and respects view preference",()=>{
  const photos=[{id:"stars",time:7},{id:"photo",time:8},{id:"4",time:3},{id:"tower",time:2},{id:"stars",time:1}];
  assert.deepEqual(fieldEntries(photos).map(p=>p.time),[3,2,7]);
  assert.deepEqual(fieldEntries([]),[]);
  assert.equal(readBook("","").follow,true);
  assert.equal(readBook("",'{"follow":false}').follow,false);
  assert.equal(readBook("",'{"follow":"false"}').follow,true);
});

test("a moving kettle can be reached with two fixed-length bones; overreach stays bounded",()=>{
  const shoulder=new T.Bone(),elbow=new T.Bone(),body=new T.Bone(),parent=new T.Group();
  parent.add(body);body.add(shoulder);shoulder.add(elbow);
  parent.position.set(-6.796,.063,-.036);parent.rotation.y=Math.PI*.5;parent.scale.setScalar(.972);
  shoulder.position.set(-.213,1.355,0);elbow.position.set(-.068,-.304,0);
  const aim=armReach({j:{armL:shoulder,wristL:elbow}},"L");
  const palm=new T.Vector3(0,-.378,.039);
  const reach=.972*(palm.length()+elbow.position.length());
  for(const target of [new T.Vector3(-6.24,1.3,.15),new T.Vector3(-6.455,1.61,.276),new T.Vector3(-6.257,1.39,.381),new T.Vector3(0,2,0)]){
    aim(target);
    const p=elbow.localToWorld(palm.clone());
    const start=shoulder.getWorldPosition(new T.Vector3());
    assert.ok(p.distanceTo(start)<reach+.00001);
    if(target.distanceTo(start)<reach)assert.ok(p.distanceTo(target)<.00001);
    else assert.ok(p.distanceTo(start)>reach-.002);
  }
});
test("theatre visibility retains a visible sliver, the roof, and objects on the same side",()=>{
  const box=(x,y,z)=>new T.Box3(new T.Vector3(x-1,0,z-1),new T.Vector3(x+1,y,z+1));
  const eye=new T.Vector3(0,2,10);
  assert.equal(behindTheatre(eye,box(0,5,-20)),true);
  assert.equal(behindTheatre(eye,box(7,4,-20)),false);
  assert.equal(behindTheatre(eye,box(0,12,-20)),false);
  assert.equal(behindTheatre(eye,box(0,4,-6)),false);
  assert.equal(behindTheatre(eye,box(0,4,-11)),false);
  eye.z=-21;
  assert.equal(behindTheatre(eye,box(0,4,10)),true);
  assert.equal(behindTheatre(eye,box(0,4,-24)),false);
});

test("shop walls hide only enclosed details, on either side of the lamp street",()=>{
  const eye=new T.Vector3(0,2,10);
  for(const s of [-1,1]){
    const box=(x,z,h=4)=>new T.Box3().setFromCenterAndSize(
      new T.Vector3(x*s,h/2,z),new T.Vector3(1,h,1));
    assert.ok(behindShops(eye,box(15,10)));
    assert.ok(behindShops(eye,box(15,-20)));
    assert.ok(!behindShops(eye,box(15,-35)));
    assert.ok(!behindShops(eye,box(15,10,11)));
    assert.ok(!behindShops(eye,box(8,10)));
    const inside=new T.Vector3(7*s,2,9);
    assert.ok(behindShops(inside,box(7,1)));
    assert.ok(!behindShops(inside,box(4.7,1)));
    assert.ok(!behindShops(inside,box(7,4.4)));
  }
});

test("low detail swaps actual geometry ranges without changing the rain shell or the embroidered stage",async()=>{
  const data=await modelBytes(new Blob([readFileSync(new URL("main.bin",pub))]));
  const {scene}=await new GLTFLoader().parseAsync(data,"");
  const roof=roofHeight(scene);
  let collapsed=0,brocade=0;
  for(const mesh of scene.children){
    if(!mesh.isMesh)continue;
    const geometry=mesh.geometry,count=geometry.index?.count,original=geometry.index?.array;
    const swap=distantDetail(mesh);
    if(/^Stage_(EmbroideredSilk|CarvedGallery)/.test(mesh.name)){
      brocade++;
      assert.equal(swap,undefined);
    }
    if(!swap)continue;
    swap(80,1.6);
    const far=geometry.drawRange.count;
    assert.equal(geometry.drawRange.start,count);
    assert.ok(far>0&&far<count&&far%3===0);
    collapsed+=(count-far)/3;
    swap(3,1.2);
    assert.deepEqual(geometry.drawRange,{start:0,count});
    assert.deepEqual(geometry.index.array.subarray(0,count),original);
    swap(80,1.6);
  }
  assert.ok(collapsed>50000&&brocade>=2);
  const low=roofHeight(scene);
  for(let x=-19;x<=10;x++)for(let y=-18;y<=25;y++)assert.equal(low(x,y),roof(x,y));
});

const names={
  main:["Breakfast_0","Breakfast_1","Breakfast_2","Stage_","Koi_body","Koi_finL","Koi_finR","Koi_tail","Loom_Shuttle","West1_","Court_","Wuhou_Lane","Wuhou_Game","Wuhou_Pavilion","Wuhou_Gates"],
  garden:["Skyline_Broadcast","Egret_body","Egret_armL","Egret_armR","Egret_tipL","Egret_tipR","Bridge_Deck","Bridge_Steps","East_Promenade","Gallery_","Teahouse_Tiles","RiverBoat_Hull","Tea_Kettle","Tea_GuestBowl","River_Blossom","Quay_North","Quay_South"],
  grove:["SunYard","StarYard","BambooTower_","Thicket_","Panda_SunGlen","Panda_StarGlen","Panda_SouthGate","Panda_NorthGrove","Panda_Pool"],
  players:["Bloom_flower","Bloom_medallion","Parasol_cane","Parasol_cloth","Prize_band","Prize_right","Prize_left","Lan_body__Skirt","Lan_body__Coat","Lan_purse","Lan_head","Lan_palmL","Yu_palmR","Dan_palmR","Dan_head","Dan_cape","Dan_fan","Panda_eyes","Panda_lids","Panda_bamboo","Mei_","Shu_","Yu_","Bai_"],
};
test("all game models are self-contained, use valid buffer strides, pivots and matching Blender sources",()=>{
  for(const [key,prefixes] of Object.entries(names)){
    const master=new URL(key+".blend",source),asset=new URL(key+".bin",pub);
    for(const file of [master,asset])assert.ok(statSync(file).size<25*1024**2);
    const buf=gunzipSync(readFileSync(asset));
    assert.equal(buf.toString("ascii",0,4),"glTF");
    assert.equal(buf.readUInt32LE(4),2);
    assert.equal(buf.readUInt32LE(8),buf.length);
    const size=buf.readUInt32LE(12);
    assert.equal(buf.toString("ascii",16,20),"JSON");
    const doc=JSON.parse(buf.toString("utf8",20,20+size));
    assert.equal(doc.buffers.length,1);
    assert.equal(doc.buffers[0].uri,undefined);
    assert.equal(doc.images?.length||0,0);
    const binary=buf.readUInt32LE(20+size);
    assert.equal(28+size+binary,buf.length);
    for(const prefix of prefixes)assert.ok(doc.nodes.some(n=>n.name.startsWith(prefix)),key+" is missing "+prefix);
    const staticAsset=key!=="players";
    if(staticAsset)assert.ok(doc.extensionsRequired.includes("KHR_mesh_quantization"));
    let triangles=0;
    for(const node of doc.nodes){
      if(node.mesh==null)continue;
      if(staticAsset)assert.ok(node.scale[0]>0&&new Set(node.scale).size===1);
      for(const primitive of doc.meshes[node.mesh].primitives){
        const {POSITION,NORMAL,COLOR_0}=primitive.attributes;
        const p=doc.accessors[POSITION],normal=doc.accessors[NORMAL];
        assert.equal(p.count,normal.count);
        assert.equal(p.count,doc.accessors[COLOR_0].count);
        assert.ok(p.count>2);
        assert.equal(p.componentType,staticAsset?5122:5126);
        assert.equal(normal.componentType,staticAsset?5120:5126);
        if(staticAsset){
          assert.ok(p.normalized&&normal.normalized);
          assert.equal(doc.bufferViews[p.bufferView].byteStride,8);
          assert.equal(doc.bufferViews[normal.bufferView].byteStride,4);
        }
        triangles+=doc.accessors[primitive.indices].count/3;
      }
    }
    assert.ok(triangles>(staticAsset?200000:50000));
    for(const a of doc.accessors){
      const b=doc.bufferViews[a.bufferView];
      const width=({5120:1,5121:1,5122:2,5123:2,5125:4,5126:4})[a.componentType];
      const dims=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4})[a.type];
      const byteSize=(a.count-1)*(b.byteStride||width*dims)+width*dims+(a.byteOffset||0);
      assert.ok(byteSize<=b.byteLength);
      assert.ok((b.byteOffset||0)+b.byteLength<=binary);
    }
  }
});
test("map, players and lantern street transfer together, with no second transfer or early trips",async()=>{
  const previous=globalThis.fetch,calls=[];
  const controller=new AbortController();
  const {signal}=controller;
  let resume;
  const wait=new Promise(resolve=>{resume=resolve;});
  globalThis.fetch=async(url,options)=>{
    calls.push(url);
    assert.equal(options.signal,signal);
    await wait;
    return new Response(readFileSync(new URL(url.split("/").at(-1),pub)));
  };
  try{
    const pending=arrivalAssets(signal);
    const requests=["walk.json","players.bin","main.bin"].map(n=>"/places/chengdu/"+n+"?v=chengdu-fac39bc");
    assert.deepEqual(calls,requests);
    resume();
    const assets=await pending;
    assert.deepEqual(assets.zones,zones);
    for(const cached of [assets.players,assets.street]){
      const scene=await loadSculpture(cached.name,signal,cached);
      assert.ok(scene.children.length>25);
      release(scene);
      assert.equal(scene.children.length,0);
    }
    assert.deepEqual(calls,requests);
    controller.abort();
    await assert.rejects(loadSculpture("players.bin",signal,assets.players),{name:"AbortError"});
  }finally{
    resume();globalThis.fetch=previous;
  }
});

test("plain GLB, streaming gzip and the older WebView path return identical model bytes",async()=>{
  const compressed=readFileSync(new URL("players.bin",pub));
  const plain=gunzipSync(compressed),blob=new Blob([compressed]);
  for(const data of [await modelBytes(new Blob([plain])),await modelBytes(blob),await modelBytes(blob,null)]){
    assert.ok(Buffer.from(data).equals(plain));
  }
  assert.throws(()=>ensureLive({aborted:true}),{name:"AbortError"});
});

test("nine separately loadable mono foley clips have local WAV headers",()=>{
  const files=["china","clapper","silk","gong","fair","leaves","pour","river","rain"].map(v=>v+".wav").sort();
  assert.deepEqual(readdirSync(pub).filter(f=>f.endsWith(".wav")).sort(),files);
  for(const f of files){
    const wav=readFileSync(new URL(f,pub));
    assert.equal(wav.toString("ascii",0,4),"RIFF");
    assert.equal(wav.toString("ascii",8,12),"WAVE");
    assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt32LE(4)+8,wav.length);
    assert.ok(wav.length>10000&&wav.length<1024*1024);
  }
});

test("the guided west loop uses the bamboo bend from the stage and the near gate from the loom",()=>{
  const pot=main.spots.find(s=>s.id==="pitch");
  for(const origin of [[0,5],main.spawn.slice(0,2),[-3,-8],[-5,-1]]){
    const path=[origin,...guidedWalk(main,origin,pot)];
    assert.deepEqual(path.at(-1),pot.pos);
    assert.ok(path.some(([x,n])=>x< -22.8&&n<12));
    for(let i=1;i<path.length;i++){
      assert.ok(visible(main,path[i-1],path[i]));
      const [x,n]=path[i-1];
      const dx=path[i][0]-x,dn=path[i][1]-n;
      const end=slide(main,[x,n],dx,dn);
      assert.ok(distance(end,path[i])<.001);
    }
    for(let d=0;d<lengthOf(path);d+=.083){
      const p=along(path,d);
      assert.ok(clear(main,...p));
      const angle=bearing(p,along(path,d+1.75));
      const {view}=followView(main,[...p,angle,1.62,0,61],2.72,.02);
      assert.ok(clear(main,view[0],view[1]));
    }
  }
  const loom=main.spots.find(s=>s.id==="loom").pos;
  const path=guidedWalk(main,loom,pot);
  assert.ok(lengthOf([loom,...path])<16);
  assert.ok(!visible(main,[-15,4.816],pot.pos));
  for(const p of pots)assert.equal(clear(main,p.x,p.n),false);
});

test("real pot rims, the guide arc and release windows agree in metres",()=>{
  for(const [i,t] of targets.entries()){
    const p=pots[i];
    const hit=castDart(i,t.center);
    assert.equal(hit.hit,true);
    const tip=flyingTip(hit,hit.impact);
    assert.ok(Math.hypot(tip[0]-p.x,tip[1]-p.n,tip[2]-p.h)<1e-6);
    assert.ok(flyingTip(hit,hit.impact-.001)[2]>p.h);
    for(const s of [-1,1]){
      assert.equal(castDart(i,t.center+t.radius*s).hit,true);
      const rim=castDart(i,t.center+(t.radius+.001)*s);
      assert.equal(rim.hit,false);
      assert.equal(rim.rim,true);
    }
    for(let step=0;step<=50;step++){
      const shot=castDart(i,step/50,step%6);
      for(let tick=0;tick<=100;tick++){
        const {tip,axis}=dartPose(shot,tick/50);
        assert.ok(tip.every(Number.isFinite)&&tip[2]>.001);
        assert.ok(Math.abs(Math.hypot(...axis)-1)<1e-5);
      }
      const rest=dartPose(shot,2).tip;
      if(shot.hit){
        assert.ok(distance(rest,[p.x,p.n])<p.r&&rest[2]<p.h);
      }else{
        assert.ok(distance(rest,[p.x,p.n])>.49&&rest[2]<.03);
      }
    }
  }
  assert.ok(targets[1].radius<targets[0].radius);
  for(const slow of [true,false]){
    const period=slow?3.85:2.23;
    assert.equal(charge(0,slow),0);
    assert.equal(charge(period,slow),1);
    assert.equal(charge(period*2,slow),0);
  }
});

test("one trio bonus per player and one shared match result, including misses and draws",()=>{
  const right=(i,j=0)=>castDart(i,targets[i].center,0,j);
  const all=[right(0),right(1),right(2)];
  const none=Array.from({length:5},()=>castDart(1,0));
  assert.equal(matchResult(none,false).percent,0);
  assert.equal(matchResult([...all,right(1),right(1)],false).percent,100);
  assert.equal(roundScore([...all,right(1),right(1)],0).score,17);
  const red=matchResult([...all,right(1,1),right(1,1),right(1,1)],true);
  assert.equal(red.percent,100);
  assert.equal(red.red.score,11);
  assert.equal(red.blue.score,9);
  assert.match(red.title,/红方胜/);
  const draw=matchResult([...all,...all.map(s=>right(s.index,1))],true);
  assert.equal(draw.blue.trio,true);
  assert.equal(draw.red.score,draw.blue.score);
  assert.match(draw.title,/旗鼓相当/);
});

test("flower clues are optional. Each spot is reachable on foot, out of the regular atlas and distinct from a stamp",()=>{
  const book=emptyBook();
  for(const b of blooms){
    const z=zones.find(z=>z.id===b.area);
    assert.ok(clear(z,...b.pos));
    assert.ok(planWalk(z,z.spawn.slice(0,2),b.pos).length);
    assert.equal(routePoints(z,withHunt).find(stop=>stop.id===b.id),undefined);
    assert.equal(nearbyBloom(z,b.pos,book),b);
    assert.equal(nearSpot(z,routePoints(z),b.pos),null);
    assert.equal(nearbyBloom(z,b.pos,findBloom(book,b.id)),undefined);
    assert.equal(nearbyBloom(z,z.spawn,book),undefined);
    const n=b.target[1]+(b.yaw===180?.6:-.6);
    const eye=bloomEye([b.pos[0],n],b);
    assert.ok(distance(eye,b.target)>1.12);
    assert.ok(clear(z,...eye));
    const [dx,dy]=cameraError([...eye,b.yaw,1.62,0],b.target);
    assert.ok(Math.abs(dx)<.01);
    const view=[...eye,b.yaw,1.62,dy,52];
    for(const aspect of [.46,1,2.4]){
      assert.equal(centredBloom(view,aspect,b.id).centered,true);
      assert.equal(centredBloom([...eye,b.yaw-30,1.62,dy,52],aspect,b.id).centered,false);
    }
  }
});

test("hibiscus dyes and hairpins respect discoveries, invalid local data and the fifteen-stamp total",()=>{
  let book=readBook("[]",JSON.stringify({blooms:["bad","__proto__","budTea","budTea"],coat:"budGate",hairpin:true}));
  assert.deepEqual(book.blooms,["budTea"]);
  assert.equal(book.hairpin,false);
  assert.equal(book.coat,"red");
  for(const b of blooms){
    const next=findBloom(book,b.id);
    assert.equal(findBloom(next,b.id),next);
    book=next;
  }
  assert.equal(book.hairpin,true);
  assert.equal(book.coat,"budQuay");
  assert.deepEqual(book.done,[]);
  assert.equal(hasGift(book),false);
  assert.equal(findBloom(book,"toString"),book);
  assert.deepEqual(readBook("[]",JSON.stringify(book)),book);
});

test("returning neighbours remember completed choices in either language",()=>{
  const zh=localize(false),en=localize(true);
  const base=emptyBook();
  assert.equal(greeting(byId["6"],base,zh),zh(byId["6"].line));
  let book=finish(base,"6",83,{pattern:2});
  assert.match(greeting(byId["6"],book,zh),/羊咩咩/);
  book=finish(book,"2",91,{dip:1});
  assert.match(greeting(byId["2"],book,zh),/红油干碟/);
  assert.match(greeting(byId["0"],book,en),/hotpot/);
  book=finish(book,"loom",96,{silk:2});
  assert.match(greeting(byId.parade,book,en),/Bamboo blue/);
  assert.match(greeting(byId.loom,book,zh),/竹影蓝/);
  assert.match(greeting(byId["1"],{...base,prints:["ink0"]},zh),/1枚花印/);
  book=finish(book,"1",100,{wish:1,prints:prints.map(s=>s.id)});
  assert.match(greeting(byId["1"],book,zh),/岁岁安康/);
  for(const place of places){
    const regular=finish(book,place.id,100);
    assert.doesNotMatch(greeting(place,regular,en),/[\u4e00-\u9fff]|\||undefined/);
    assert.doesNotMatch(greeting(place,regular,zh),/\||undefined/);
  }
});

test("mirrored moves wait for the player and replay without leaking answers or spending stamps",()=>{
  const book=finish(emptyBook(),"5",94);
  const full=run=>lessonTick(run,2);
  const run=lessonStart(false,()=>0);
  assert.equal(answer(run,2),undefined);
  assert.equal(repeatLesson(run),undefined);
  assert.deepEqual(lessonPose(run,true),{master:0,guest:-1,weight:1});
  assert.equal(lessonPoints(run),0);
  assert.equal(passLesson(book,run),book);
  full(run);full(run);
  assert.equal(run.phase,"recall");
  lessonTick(run,500);
  assert.deepEqual(lessonPose(run,true),{master:-1,guest:-1,weight:1});
  assert.equal(answer(run,3),undefined);
  assert.equal(answer(run,1),"miss");
  assert.equal(full(run),"watch");
  assert.equal(run.index,0);
  full(run);full(run);
  assert.equal(repeatLesson(run),"watch");
  assert.equal(run.misses,1);
  assert.equal(run.replays,1);
  run.guided=true;
  const finishLesson=r=>{
    for(let i=0;i<53&&r.phase!=="won";i++){
      if(r.phase==="recall"){
        const move=r.steps[r.index];
        assert.equal(answer(r,move),"match");
        assert.equal(lessonPose(r,true).guest,move);
        assert.equal(answer(r,move),undefined);
      }
      full(r);
    }
    assert.equal(r.phase,"won");
    assert.equal(r.round,3);
  };
  finishLesson(run);
  assert.equal(lessonPoints(run),75);
  const before=emptyBook();
  assert.equal(passLesson(before,run),before);
  const earned=passLesson(book,run);
  assert.equal(earned.crown,true);
  assert.equal(earned.lesson,75);
  assert.deepEqual(earned.done,["5"]);
  const encore=lessonStart(true,()=>.99999);
  finishLesson(encore);
  assert.equal(passLesson(book,encore),book);
  assert.equal(encore.size,6);
  const best=passLesson(earned,encore);
  assert.equal(best.encore,100);
  assert.deepEqual(readBook('["5"]',JSON.stringify(best)),best);
  assert.equal(readBook("[]",JSON.stringify(best)).crown,false);
  assert.equal(readBook('["5"]','{"lesson":101,"crown":true}').crown,false);
  for(let i=0;i<40;i++){
    const game=lessonStart(i%2===0,randomSeed(i+1));
    assert.equal(new Set(game.steps).size,3);
    assert.ok(game.steps.every((v,j)=>j===0||game.steps[j-1]!==v));
  }
});

test("leaving the stage resets both the lean and the step before the next walk",()=>{
  const j={};
  for(const key of ["body","head","smile","eyes","armL","armR","legL","legR","shinL","shinR","wristL","wristR","palmL","palmR"])j[key]=new T.Bone();
  j.body.position.y=-.038;
  j.legR.rotation.z=.45;
  j.body.rotation.z=.15;
  j.head.rotation.z=-.177;
  j.wristL.rotation.y=1.07;
  resident({j,scale:.887,root:new T.Group(),z:0},4.5);
  assert.deepEqual([j.body.position.y,j.legR.rotation.z,j.body.rotation.z,j.head.rotation.z,j.wristL.rotation.y],[0,0,0,0,0]);
});

test("a hinged grip honours the wrist orientation as well as the tea bowl position",()=>{
  const body=new T.Bone(),armR=new T.Bone(),wristR=new T.Bone(),palmR=new T.Bone();
  body.add(armR);armR.add(wristR);wristR.add(palmR);
  body.position.set(-8.24,-.309,-3.104);body.rotation.y=.192;body.scale.setScalar(.93);
  armR.position.set(.213,1.355,0);wristR.position.set(.068,-.304,0);palmR.position.set(0,-.308,.015);
  const solve=armReach({j:{armR,wristR,palmR}},"R");
  const pose=new T.Quaternion().setFromEuler(new T.Euler(1.46,1.5,.18));
  const goal=body.localToWorld(new T.Vector3(.24,1.32,.33));
  const point=()=>palmR.localToWorld(new T.Vector3(0,-.078,.014));
  const old=point();
  solve(goal,0,pose);
  assert.ok(old.distanceTo(point())<.00001);
  solve(goal,.3,pose);
  assert.ok(old.distanceTo(point())>.03&&goal.distanceTo(point())>.03);
  solve(goal,1,pose);
  assert.ok(goal.distanceTo(point())<.00001);
  const q=armR.quaternion.clone().multiply(wristR.quaternion).multiply(palmR.quaternion);
  assert.ok(q.angleTo(pose)<.00001);
});

test("rain lands on the actual roofs and bridge decks, leaving the street and midstream open",async()=>{
  for(const name of ["main","garden"]){
    const data=await modelBytes(new Blob([readFileSync(new URL(name+".bin",pub))]));
    const {scene}=await new GLTFLoader().parseAsync(data,"");
    const height=roofHeight(scene);
    const covered=name==="main"?[[0,8.71],[-5.64,-8],[-8,-1],[5,-15],[5.71,22.81],[-18.3,24]]:
      [[-5.6,0],[-8.246,2.238],[6.78,19.14],[21.46,-19.14]];
    const open=name==="main"?[[0,-10.5],[0,3],[-18.3,15.64]]:[[1.65,9],[3,0],[0,-5],[22,16]];
    for(const p of covered)assert.ok(height(...p)>3.5,name+" "+p+" requires shelter");
    for(const p of open)assert.equal(height(...p),0);
  }
});

test("rain is quiet during the show, silent on pause and gone on leaving the river",()=>{
  const map=new Map();
  class Sample {
    constructor(path){this.paused=true;map.set(path.split("/").pop(),this);}
    play(){this.paused=false;return Promise.resolve();}
    pause(){this.paused=true;}
    removeAttribute(){}
    load(){}
  }
  const document=globalThis.document,Audio=globalThis.Audio;
  try{
    globalThis.document={hidden:false};globalThis.Audio=Sample;
    const fx=soundscape(false);
    fx.shower(true);
    assert.equal(map.size,0);
    fx.start();
    const rain=map.get("rain.wav");
    assert.equal(rain.paused,false);
    const level=rain.volume;
    fx.hush(true);assert.ok(rain.volume<level);
    fx.mute(true);assert.equal(rain.paused,true);
    fx.mute(false);assert.equal(rain.paused,false);
    fx.pause(true);assert.equal(rain.paused,true);
    fx.pause(false);assert.equal(rain.paused,false);
    fx.room("river");assert.equal(map.get("river.wav").paused,false);
    fx.shower(false);fx.room("grove");
    assert.equal(rain.paused,true);
    assert.equal(map.get("river.wav").paused,true);
    assert.equal(map.get("leaves.wav").paused,false);
    fx.dispose();assert.ok([...map.values()].every(a=>a.paused));
  }finally{
    if(document===undefined)delete globalThis.document;
    else globalThis.document=document;
    if(Audio===undefined)delete globalThis.Audio;
    else globalThis.Audio=Audio;
  }
});

test("both banks connect across separate spans, with stair heights, continuous taps and no river shortcuts",()=>{
  const east=garden.spots.find(p=>p.id==="egret");
  const plum=garden.spots.find(p=>p.id==="3");
  assert.equal(touchGround(garden,new T.Vector3(6,2,0),new T.Vector3(0,-1,0)),null);
  for(const [from,to,s] of [[garden.spawn.slice(0,2),east,-1],[east.pos,plum,1]]){
    assert.ok(!visible(garden,from,to.pos));
    const landing=guidedWalk(garden,from,to).find(p=>p[0]===(s===1?2.015:26.22)&&Math.abs(p[1])<10);
    assert.ok(landing&&10.32-Math.abs(landing[1])>=3.56);
    const walk=[from,...guidedWalk(garden,from,to)];
    assert.deepEqual(walk.at(-1),to.pos);
    assert.ok(lengthOf(walk)>48&&lengthOf(walk)<69);
    let previous=bankHeight(...from);
    for(let d=0;d<lengthOf(walk);d+=.09){
      const [x,n]=along(walk,d);
      const level=bankHeight(x,n);
      assert.ok(clear(garden,x,n));
      assert.ok(Math.abs(level-previous)<.051);
      assert.ok(Math.abs(level-standingHeight(garden,x,n))<.175);
      if(x>3.34&&x<24.89){
        assert.ok(Math.abs(n-s*19.14)<.01);
        assert.ok(Math.abs(level-4.16)<.0001);
      }
      const hit=touchGround(garden,new T.Vector3(x,level+2.78,-n),new T.Vector3(0,-1,0));
      assert.ok(hit&&distance(hit,[x,n])<1e-5);
      previous=level;
    }
  }
  for(const side of [-1,1])for(const x of [2.015,26.22]){
    const goal=[x,14.423*side];
    for(const z of [12,16]){
      const start=new T.Vector3(x,bankHeight(x,z)+1.62,-side*z);
      const ray=new T.Vector3(x,bankHeight(...goal),-goal[1]).sub(start).normalize();
      assert.ok(distance(touchGround(garden,start,ray),goal)<.001);
    }
    for(const yaw of [0,90,180,270]){
      const {view}=followView(garden,[...goal,yaw,1.62,8,61]);
      assert.ok(view[3]+bankHeight(...goal)-bankHeight(...view)>.81);
    }
  }
});

test("all 96 stair treads and both sides of the river share the Blender walker's height",async()=>{
  const data=await modelBytes(new Blob([readFileSync(new URL("garden.bin",pub))]));
  const {scene}=await new GLTFLoader().parseAsync(data,"");
  scene.updateMatrixWorld(true);
  const decks=scene.children.filter(m=>/^(Bridge_|East_Promenade)/.test(m.name)&&m.name.endsWith("__Stone"));
  const ray=new T.Raycaster();
  const hit=(x,n)=>{
    ray.set(new T.Vector3(x,9,-n),new T.Vector3(0,-1,0));
    const surface=ray.intersectObjects(decks,false).at(0);
    assert.ok(surface&&Math.abs(surface.point.y-standingHeight(garden,x,n))<.004,
      `${x}, ${n} · mesh ${surface?.point.y}, feet ${standingHeight(garden,x,n)}`);
  };
  for(const s of [-1,1]){
    for(const x of [2.015,26.22])for(let i=0;i<24;i++)hit(x,s*(10.32+(i+.5)*7.5/24));
    for(const x of [2.015,6.75,14.12,21.4,26.22])hit(x,19.14*s);
  }
  hit(26.25,0);
});

test("flight needs lift, clears both bridges and the moored craft, and handles either wind pattern",()=>{
  const next=launch();
  for(let i=0;i<240;i++)soar(next,false,1/45);
  assert.ok(next.waiting&&next.next===0);
  const held=next.d;
  for(let i=0;i<72;i++)soar(next,false,1/45);
  assert.equal(next.d,held);
  const lost=launch(false);
  for(let i=0;i<1280&&!lost.finished;i++)soar(lost,false,1/30);
  assert.ok(lost.finished&&lost.hits<6);
  for(const gentle of [false,true])for(const mirror of [false,true])for(const fps of [20,30,60,120]){
    const run=launch(gentle,mirror);
    let final;
    for(let i=0;i<fps*50&&!run.finished;i++){
      const next=run.gates[run.next];
      final=soar(run,next&&run.rise+run.velocity*.111<next.rise,1/fps);
      const {x,n,h}=egretPose(run,1.6,true);
      if(Math.abs(Math.abs(n)-19.14)<1.67)assert.ok(h>=updraft(n)&&h>6.97);
      if(n> -1.3&&n<6.21)assert.ok(x>8.633);
    }
    assert.equal(final,"home");
    assert.equal(run.d,flightLength);
    assert.equal(run.best,10);
    assert.equal(run.hits,10);
    assert.ok(run.score<=(gentle?860:1000));
    const old=structuredClone(run);
    soar(run,true,.06);assert.deepEqual(run,old);
  }
});

test("a low or high approach keeps the next gold ring and the silk bird in frame",()=>{
  const camera=new T.PerspectiveCamera();
  for(const aspect of [320/755,390/844,1,1.6,844/390])for(const mirror of [true,false]){
    const state=launch(true,mirror);
    for(const [i,g] of state.gates.entries()){
      for(const d of [2.451,3.5,5.375,7,9.1])for(const rise of [0,.12,.31,.5,.72,.89,1]){
        Object.assign(state,{next:i,d:g.d-d,rise});
        const {x,n,h,view:[cx,cn,yaw,ch,tilt,fov]}=egretPose(state,aspect);
        camera.position.set(cx,ch,-cn);
        camera.rotation.set(tilt*Math.PI/180,-yaw*Math.PI/180,0,"YXZ");
        camera.fov=fov;camera.aspect=aspect;camera.updateProjectionMatrix();camera.updateMatrixWorld();
        for(const [a,b,z] of [g.point,[x,n,h]]){
          const screen=new T.Vector3(a,z,-b).project(camera);
          assert.ok(Math.abs(screen.x)<.87&&screen.y>-.76&&screen.y<.81&&screen.z<1);
        }
      }
    }
  }
});

test("the +Z face of a passer points along the street, bridge and return legs",()=>{
  for(const [dx,dn] of [[.61,18.35],[.577,-17.59],[20.575,0],[0,-1]]){
    for(const sign of [-1,1]){
      const angle=actorYaw(dx,dn)+(sign<0?Math.PI:0);
      const face=new T.Vector3(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),angle);
      const step=new T.Vector3(sign*dx,0,-sign*dn).normalize();
      assert.ok(face.dot(step)>.99999);
    }
  }
});

test("hips descend smoothly across all 96 risers, including both landings",()=>{
  for(const x of [2.015,26.22])for(const sign of [-1,1]){
    let last=strideHeight(garden,x,18*sign),boot=last;
    for(let i=1;i<=810;i++){
      const n=(18-i/100)*sign;
      const height=strideHeight(garden,x,n);
      assert.ok(last>=height&&last-height<.00556);
      assert.ok(Math.abs(height-standingHeight(garden,x,n))<.087);
      const sole=bootSupport(garden,x,n);
      assert.ok(sole>=standingHeight(garden,x,n)&&Math.abs(sole-boot)<.025);
      boot=sole;
      last=height;
    }
    assert.ok(onStairs(x,14*sign));
    assert.equal(last,x>20?.72:0);
  }
});

test("walking and route planning keep shoulders inside railings and off the tea table",()=>{
  for(const sign of [-1,1]){
    const from=[2.015,14*sign];
    const rail=slide(garden,from,2.8,0);
    assert.ok(rail[0]<=3.265-.38&&rail[0]>2.7);
    assert.ok(!visible(garden,from,[3,14*sign]));
  }
  const chair=slide(garden,[-3.85,0],-3,0);
  assert.ok(chair[0]>=-4.86+.38);
  assert.ok(!planWalk(garden,[-3.85,0],[-4.62,0]).length);
});
