import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {build} from "esbuild";
import {gzipSync} from "node:zlib";
import {readVillage} from "../../../app/stations/hongcun/engine.mjs";
import * as T from "three";
import {newBook,readBook,mark,craft,trade,furnish,journalStore} from "../../../app/stations/hongcun/journal.mjs";
import {progress,complete,chapters,destination,fieldIds,story} from "../../../app/stations/hongcun/quests.mjs";
import {sampleLamp} from "../../../app/stations/hongcun/pigments.mjs";
import {court,freshField,choose,spots,sizes,split,pour,nextPour,undoPour} from "../../../app/stations/hongcun/encounters.mjs";
import {encounterView,fieldCamera} from "../../../app/stations/hongcun/encounter-view.mjs";
import {byId,spawn} from "../../../app/stations/hongcun/village.mjs";
import {nearby,itinerary} from "../../../app/stations/hongcun/walk.mjs";

const lamp={...sampleLamp,tone:4,scales:[4,0,2,4],ribbon:2};
const playStory=b=>story.reduce((s,q)=>complete(q.id==="craft"?craft(s,lamp):s,q.id),b);
test("opening renders on the server before WebGL, in both languages, with the actual local illustration",async()=>{
  const code=await build({entryPoints:["app/stations/hongcun/index.jsx"],bundle:true,write:false,jsx:"automatic",
    loader:{".css":"empty"},platform:"node",packages:"external",format:"cjs",logLevel:"silent"});
  const require=createRequire(import.meta.url);
  const app={exports:{}};
  new Function("module","require",code.outputFiles[0].text)(app,require);
  const html=en=>require("react-dom/server").renderToStaticMarkup(require("react").createElement(app.exports.default,{en}));
  assert.match(html(false),/鱼灯寻月/);
  assert.match(html(true),/The missing scales/);
  const path="/places/hongcun/moon-letter.webp";
  assert.ok(html(false).includes(path));
  const art=readFileSync("public"+path);
  assert.equal(art.toString("ascii",8,12),"WEBP");
  assert.ok(art.length<500*1024);
});

test("the cover receives real compressed byte counts, only displays determinate progress with a reliable length and surfaces errors",async()=>{
  const bytes=gzipSync("Village geometry");
  const c=new AbortController();
  for(const headers of [{},{"Content-Length":String(bytes.length)},{"Content-Length":"99","Content-Encoding":"gzip"}]){
    const updates=[];
    const data=await readVillage(new Response(bytes,{headers}),c.signal,v=>updates.push(v));
    assert.equal(Buffer.from(data).toString(),"Village geometry");
    assert.equal(updates[0].received,bytes.length);
    assert.equal(updates[0].total,headers["Content-Encoding"]?0:Number(headers["Content-Length"])||0);
    assert.equal(updates.at(-1).preparing,true);
  }
  await assert.rejects(readVillage(new Response(null,{status:404}),c.signal,()=>{}),/404/);
  await assert.rejects(readVillage(new Response("broken"),c.signal,()=>{}));
  c.abort();
  await assert.rejects(readVillage(new Response(bytes),c.signal,()=>{}),{name:"AbortError"});
});

test("all 19 actions, including the courtyard and every field activity, are on real navigable stops",()=>{
  const ids=new Set();
  for(const c of chapters){
    let from=spawn.slice(0,2);
    for(const {id,place,name,hint} of c.steps){
      assert.ok(!ids.has(id));ids.add(id);
      const {x,y}=byId[place];
      assert.ok(name.includes("|")&&hint.includes("|"));
      assert.equal(nearby(x,y)?.id,place);
      assert.ok(itinerary(from,[[x,y]]));
      from=[x,y];
    }
  }
  assert.equal(ids.size,19);
  for(const id of fieldIds)assert.ok(ids.has(id));
});

test("main quest is ordered, idempotent and awards 250 XP, with the finale only after painting the eye",()=>{
  let b=newBook();
  const levels=[2,2,3,4,4,5],xp=[25,60,100,145,180,250];
  for(let i=0;i<story.length;i++){
    const q=progress(b);
    assert.equal(q.goal.id,story[i].id);
    assert.ok(q.paths.at(-1).locked);
    assert.equal(complete(b,"stars"),b);
    for(const other of story.filter(v=>v.id!==q.goal.id))assert.equal(complete(b,other.id),b);
    if(q.goal.id==="craft"){
      assert.equal(complete(b,"craft"),b);
      b=craft(b,lamp);
    }
    b=complete(b,q.goal.id);
    assert.equal(complete(b,q.goal.id),b);
    assert.equal(progress(b).level,levels[i]);
    assert.equal(progress(b).xp,xp[i]);
    assert.deepEqual(readBook(JSON.stringify(b)),b);
  }
  assert.equal(progress(b).goal.id,"stars");
  assert.equal(progress(complete(b,"stars")).xp,300);
  assert.equal(complete(complete(b,"stars"),"stars").journey.stars,true);
});

test("legacy book receives completed errands, a refund preserves XP, a missing basket or lamp redirects the player",()=>{
  let b=newBook();
  delete b.journey;
  b={...b,xp:99000,level:88,done:["market"],tea:2,bookplate:"福",water:true};
  b=readBook(JSON.stringify(b));
  assert.equal(progress(b).xp,60);
  const step=id=>progress(b).paths.flatMap(c=>c.steps).find(s=>s.id===id);
  for(const id of ["parade","petals"])assert.equal(destination(step(id),b).id,"craft");
  assert.equal(destination(step("serve"),b).id,"shop");
  b=[0,1,2].reduce(trade,b);
  assert.equal(destination(step("serve"),b).id,"serve");
  const placed=furnish(b,"basket");
  assert.equal(progress(placed).xp,80);
  assert.equal(progress(trade(placed,0)).xp,80);
  assert.equal(progress(furnish(placed,"basket")).xp,80);
});

test("all side stories work out of order, including replay, saved and visitor ledgers",()=>{
  const store=new Map();
  const disk={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  const self=journalStore(disk),guest=journalStore(null);
  let b={...newBook(),tea:0,couplet:1,bookplate:"安",blossoms:8,ox:4,parade:true,water:true};
  b=complete(mark(furnish(furnish([0,1,2].reduce(trade,b),"basket"),"couplet"),"corner"),"greet");
  assert.equal(progress(b).xp,200);
  const five=complete(complete(b,"letter"),"wood");
  assert.equal(progress(five).level,5);
  assert.ok(progress(five).paths.at(-1).locked);
  b=complete(playStory(b),"stars");
  assert.equal(progress(b).xp,500);assert.equal(progress(b).level,6);
  assert.ok(!progress(b).goal);
  assert.equal(progress(complete(playStory(b),"stars")).xp,500);
  self.save(b);
  assert.deepEqual(journalStore(disk).snapshot().book,b);
  guest.save(v=>complete(v,"letter"));
  assert.equal(progress(guest.snapshot().book).xp,25);
  assert.equal(progress(self.snapshot().book).xp,500);
});
test("damaged journey never boots a finale without a fish",()=>{
  for(const chapter of [-1,.5,8,"6",null,6,5]){
    const b=readBook(JSON.stringify({journey:{chapter,pin:"night",stars:true,xp:500}}));
    assert.ok(!b.journey.stars);
    assert.ok(!["moon","stars"].includes(progress(b).goal.id));
    assert.equal(b.journey.pin,"main");
  }
});

test("every reachable bucket configuration can finish. A hint conserves water and the initial shortest path takes seven pours",()=>{
  const seen=new Set(),queue=[[8,0,0]];
  for(const a of queue){
    if(seen.has(a.join()))continue;
    seen.add(a.join());
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const v=pour(a,i,j);
      assert.equal(v.reduce((n,val)=>n+val),8);
      assert.ok(v.every((n,k)=>n>=0&&n<=sizes[k]));
      if(!seen.has(v.join()))queue.push(v);
    }
    let v=a,count=0;
    while(!split(v)&&count<16){
      const move=nextPour(v);
      assert.ok(move);
      v=pour(v,...move);count++;
    }
    assert.ok(split(v));
    if(a===queue[0])assert.equal(count,7);
  }
  assert.equal(seen.size,16);
  const s=freshField("sluice"),used=choose(choose(s,0),1);
  assert.ok(choose(s,1).wrong);
  assert.deepEqual(used.volumes,[3,5,0]);
  assert.deepEqual(undoPour(used).volumes,s.volumes);
});

function solve(s){
  const hit=i=>{s=choose(s,i);};
  if(court[s.id]){
    hit(s.order[1]);assert.ok(s.wrong);
    for(const i of s.order){
      hit(i);
      assert.equal(choose(s,i),s);
    }
  }
  if(s.id==="letter"){hit(s.order.indexOf(1));assert.ok(s.wrong);hit(s.order.indexOf(0));}
  if(s.id==="bells"||s.id==="drum"){
    assert.equal(choose(s,0),s);
    s={...s,demo:false};
    hit(1-Number(s.tune[0]===1));
    assert.ok(s.wrong);
    for(const i of s.tune){s={...s,demo:false};hit(i);}
  }
  if(s.id==="sluice")for(let n=0;n<7;n++)nextPour(s.volumes).forEach(hit);
  if(s.id==="moon"){
    hit(3);assert.equal(s.step,0);
    hit(s.order.indexOf(2));assert.ok(s.wrong);
    for(const k of [0,1,2])hit(s.order.indexOf(k));
    hit(3);
  }
  if(s.id==="stars"){hit(2);assert.ok(s.wrong);spots.stars.forEach((_,i)=>hit(i));}
  assert.ok(s.done,s.id);
  assert.equal(choose(s,1),s);
  return s;
}
test("clues accept only the right props, including after a wrong guess, for every shuffled letter and chime arrangement",()=>{
  for(const a of [.01,.46,.95])for(const b of [.03,.97]){
    for(const id of fieldIds){
      const seq=[a,b];
      const s=freshField(id,()=>seq.shift()??a);
      assert.equal(choose(s,100),s);
      assert.equal(choose(s,-1),s);
      solve(s);
    }
  }
});

test("each POV builds and renders real Three meshes before and after a solve, including the previously blank star ending",()=>{
  // The only test double is the browser raster surface. Run the real scene,
  // geometry, materials, transforms, camera math and disposal in Node.
  const gradient=()=>({addColorStop(){}});
  const context=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},{get:(self,k)=>self[k]??(()=>{})});
  const old=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>context})};
  try{
    for(const [id,content] of [["post",0],["post",2],["serve",[0,1,2]],["serve",[2,3,4]]]){
      const s={...freshField(id),content};
      const world=new T.Scene(),view=encounterView(s,lamp,0,world);
      const group=world.children[0],camera=new T.PerspectiveCamera();
      const count=()=>group.children.filter(o=>o.visible).length;
      view.update(0,false,s);
      assert.equal(count(),id==="post"?0:4);
      const one=choose(s,s.order[0]);
      view.update(1,false,one);view.update(1.5,false,one);
      assert.equal(count(),id==="post"?1:5);
      const done=solve(s);
      view.update(2,true,done);
      assert.equal(count(),id==="post"?3:7);
      for(const [w,h] of [[390,844],[844,390],[1280,720],[320,568]]){
        camera.aspect=w/h;
        fieldCamera(camera,id);
        camera.updateMatrixWorld();
        const unit=Math.min(w/4,h*.32);
        spots[id].forEach(([x,y],i)=>{
          const p=group.children[id==="post"?i:i*2+2].position.clone().project(camera);
          assert.ok(Math.abs(p.x*w*.5-x*unit)<.01);
          assert.ok(Math.abs(p.y*h*.5-y*unit)<.01);
          assert.ok(Math.abs(p.x)<.83&&Math.abs(p.y)<.67&&Math.abs(p.z)<1);
        });
      }
      view.dispose();
      assert.equal(world.children.length,0);
    }
    for(const id of fieldIds){
      if(court[id])continue;
      const s=freshField(id),world=new T.Scene(),view=encounterView(s,lamp,0,world),done=solve(s);
      const camera=new T.PerspectiveCamera();
      let draws=0,ready=0;
      if(["moon","stars"].includes(id))done.onReady=()=>{ready++;};
      const renderer={autoClear:true,clearDepth(){},render(scene,lens){
        assert.equal(this.autoClear,false);
        assert.ok(lens.projectionMatrix.elements.every(Number.isFinite));
        scene.updateMatrixWorld(true);
        let meshes=0;
        scene.traverse(o=>{if(o.isMesh)meshes++;assert.ok(o.matrixWorld.elements.every(Number.isFinite),id);});
        assert.ok(meshes>1);draws++;
      }};
      for(const [w,h] of [[1280,720],[390,844],[844,390],[320,568]]){
        const unit=Math.min(w/4,h*.32);
        for(const [x,y] of spots[id]){
          assert.ok(Math.abs(unit*x)<w/2-22);
          assert.ok(Math.abs(unit*y)<h/2-22);
        }
        camera.aspect=w/h;
        fieldCamera(camera,id);
        assert.ok(camera.quaternion.toArray().every(Number.isFinite));
        for(const [time,v,still] of [[1,s,false],[2,done,false],[2.4,done,false],[3,done,false],[5,done,false],[5,done,true]]){
          fieldCamera(camera,id);
          view.update(time,still,v,camera);
          if(w===1280&&time<=2.4)assert.equal(ready,0);
          if(id==="moon"&&time===5){
            const fish=world.children[0].children[0];
            assert.ok(fish.getObjectByName("tail"));
            camera.updateMatrixWorld();
            const reflected=fish.position.clone();reflected.y=-.62-reflected.y;
            for(const p of [fish.position.clone(),reflected]){
              p.project(camera);
              assert.ok(Math.abs(p.x)<.82&&Math.abs(p.y)<.85&&Math.abs(p.z)<1);
            }
          }
          view.draw(renderer,w/h);
        }
        assert.ok(renderer.autoClear);
      }
      assert.equal(draws,24);
      assert.equal(ready,done.onReady?1:0);
      view.dispose();assert.equal(world.children.length,0);
    }
  }finally{
    if(old===undefined)delete globalThis.document;
    else globalThis.document=old;
  }
});

test("all three reaches show the petals moving downstream in the live camera, reduced motion freezes them",()=>{
  const world=new T.Scene(),camera=new T.PerspectiveCamera();
  for(const leg of [0,1,2]){
    const view=encounterView({id:"upstream",leg},null,0,world);
    for(const [w,h] of [[1280,720],[390,844],[844,390],[320,568]]){
      camera.aspect=w/h;
      fieldCamera(camera,"upstream",leg);
      camera.updateMatrixWorld();
      const petal=world.children[0].children[3];
      const at=(time,still=false)=>{
        view.update(time,still);
        assert.equal(petal.position.y,-.286);
        const p=petal.position.clone().project(camera);
        assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1);
        return p.x;
      };
      const start=at(0);
      assert.equal(Math.sign(at(.18)-start),leg===1?1:-1);
      assert.equal(at(22,true),start);
    }
    view.dispose();assert.equal(world.children.length,0);
  }
});
test("preparing or abandoning a courtyard arrangement never settles it, only placement does",()=>{
  let b=[0,1,2].reduce(trade,{...newBook(),couplet:1});
  assert.equal(progress(b).xp,30);
  for(const id of ["post","serve"]){
    const s=freshField(id);
    assert.ok(!choose(choose(s,s.order[0]),s.order[1]).done);
    assert.ok(solve(s).done);
  }
  b=furnish(furnish(b,"couplet"),"basket");
  assert.equal(progress(b).xp,70);
  const replaced=readBook(JSON.stringify({...b,home:newBook().home,market:[],couplet:null}));
  assert.equal(progress(replaced).xp,55);
  for(const id of ["post","serve"]){
    const step=progress(replaced).paths.flatMap(c=>c.steps).find(s=>s.id===id);
    assert.ok(step.done);
    assert.ok(destination(step,replaced).helper);
  }
});
