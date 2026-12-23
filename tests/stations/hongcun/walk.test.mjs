import test from "node:test";
import assert from "node:assert/strict";
import { spawn, places, bridge, heightAt, stairHeight, parade, waterTrail, byId, rooms, homes, world } from "../../../app/stations/hongcun/village.mjs";
import {innView} from "../../../app/stations/hongcun/postcards.mjs";
import {oxWalk,riddles,discoveries,nextClue} from "../../../app/stations/hongcun/ox.mjs";
import { free, move, nearby, clear, route, itinerary, distance } from "../../../app/stations/hongcun/walk.mjs";

function traverse(start, path) {
  assert.ok(path);
  let previous = start;
  for (const p of path) {
    assert.ok(clear(previous, p), `blocked between ${previous} and ${p}`);
    for(let n=1;n<=30;n++) {
      const t=n/30;
      const at=previous.map((x,i) => x+(p[i]-x)*t);
      assert.ok(free(at[0],at[1]),`blocked at ${at}`);
    }
    previous = p;
  }
}
test("each destination can be walked to from the south bank and entered through its actual door", () => {
  assert.equal(places.length,16);
  for (const {id,x,y} of places){
    assert.equal(nearby(x,y)?.id,id);
    const path=route(spawn,[x,y]);
    traverse(spawn.slice(0,2),path);
    assert.deepEqual(path.at(-1),[x,y]);
  }
  for(const r of rooms) {
    const approach=world(r,0,-.9);
    assert.ok(clear(approach,world(r,0,1)),r.id);
    const [x,y]=world(r,0,r.d/2);
    assert.ok(!homes.some(([l,b,h,t])=>x>l&&x<h&&y>b&&y<t));
  }
});
test("separate bodies of water, narrow causeway, slab crossings and climbed steps",()=>{
  assert.equal(free(0,12),false);
  assert.equal(free(5,-32),false);
  assert.equal(route(spawn,[0,12]),null);
  assert.ok(clear([bridge.x,-50],[bridge.x,-20]));
  assert.equal(heightAt(bridge.x,bridge.center),bridge.lift);
  assert.ok(clear([-18.3,-3],[-15.7,-3]));
  assert.ok(!clear([-18.3,-5],[-15.7,-5]));
  assert.ok(move([-18.3,-5],3,0)[0]<-17);
  assert.equal(heightAt(byId.window.x,byId.window.y),stairHeight);
  const stairs=route([15,13],[byId.window.x,byId.window.y]);
  let at=[15,13];
  for (const next of stairs) {
    const steps=Math.max(1,Math.ceil(distance(at,next)/.1));
    let h=heightAt(...at);
    for(let i=1;i<=steps;i++){
      const p=at.map((c,k)=>c+(next[k]-c)*i/steps);
      const newHeight=heightAt(...p);
      assert.ok(Math.abs(newHeight-h)<.12,`jump at ${p}`);
      h=newHeight;
    }
    at=next;
  }
});
test("both walks use physical paths, including the bend and the bridge",()=>{
  for (const way of [parade,waterTrail]) traverse(way[0],itinerary(way[0],way.slice(1)));
});

test("every directed pair is connected, stays on land and changes elevation continuously",()=>{
  for (const a of places)for (const b of places){
    let here=[a.x,a.y];
    const path=route(here,[b.x,b.y]);
    assert.ok(path,`${a.id} -> ${b.id}`);
    for(const end of path){
      const n=Math.max(1,Math.ceil(distance(here,end)/.024));
      assert.ok(clear(here,end)&&clear(end,here),`${here} - ${end}`);
      let h=heightAt(...here);
      for(let i=1;i<=n;i++){
        const x=here[0]+(end[0]-here[0])*i/n,y=here[1]+(end[1]-here[1])*i/n;
        if(!free(x,y))assert.fail(`${a.id} -> ${b.id} clips ${x},${y}`);
        const next=heightAt(x,y);
        if(Math.abs(h-next)>.045)assert.fail(`sudden drop at ${x},${y}`);
        h=next;
      }
      here=end;
    }
    assert.deepEqual(here,[b.x,b.y]);
  }
});
test("shortcuts may not cut the stone slab corners or graze the pond",()=>{
  assert.equal(clear([-17.5,-8.5],[-19.5,-4.5]),false);
  assert.equal(clear([-11,-16.5],[-8.5,-14.5]),false);
  assert.equal(clear([13,16],[-13,16]),false);
  assert.equal(clear([-3,-44],[-2,-25]),true);
  assert.equal(clear([-3,-40],[1,-21]),false);
});

test("the inn has a continuous ground-floor passage and a separate upstairs landing",()=>{
  const inn=rooms.find(r=>r.id==="inn");
  const front=world(inn,0,-.83), back=world(inn,0,inn.d+.83);
  assert.ok(clear(front,back));
  for(let v=0;v<=inn.d;v+=.1)assert.equal(heightAt(...world(inn,0,v)),0);
  const upper=world(inn,2.08,7);
  assert.equal(heightAt(...upper),stairHeight);
  const path=route(back,upper);
  traverse(back,path);
  assert.ok(path.some(([x,y])=>x>-5.8&&y< -8.7));
  assert.ok(!clear(upper,world(inn,0,7)));
});

test("water ox clues connect to actual landmarks and form a walkable route",()=>{
  let step=0;
  for(const item of riddles){
    assert.equal(nextClue(step,"academy"),step);
    step=nextClue(step,item.key);
  }
  assert.equal(step,4);
  for(const [i,id] of discoveries){
    assert.equal(nearby(...oxWalk[i-1])?.id,riddles[id].key);
  }
  traverse(spawn.slice(0,2),itinerary(spawn.slice(0,2),oxWalk));
});

test("inn camera fits both fish hooks and both people without shooting through a wall",()=>{
  const {x,y}=byId.inn;
  assert.ok(Math.hypot(x+9,y+6)>1.55,"arrive beside, not inside, the skywell");
  for(const ratio of [360/880,390/844,3/4,1,4/3,16/9,844/390]){
    const [[x,y],[u,v],fov]=innView(ratio);
    const slope=(u-x)/(v-y),halfWidth=ratio*Math.tan(fov*Math.PI/360);
    for(const [a,b] of [[-12.26,-10.81],[-5.74,-10.81],[-9.52,-10.77],[-8.46,-10.84]]){
      const tangent=((a-x)-(b-y)*slope)/((b-y)+(a-x)*slope);
      assert.ok(Math.abs(tangent/halfWidth)<.90,`cropped at ${ratio}`);
      for(let i=0;i<=50;i++){
        const p=x+(a-x)*i/50,q=y+(b-y)*i/50;
        assert.ok(!homes.some(([l,d,r,t])=>p>=l&&p<=r&&q>=d&&q<=t));
      }
    }
  }
});
