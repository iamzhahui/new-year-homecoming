import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ids } from "../../../app/stations/harbin/stops.mjs";
import { BOOK_KEY, readBook, loadBook } from "../../../app/stations/harbin/journal.mjs";
import { tour } from "../../../app/stations/harbin/tour.mjs";
import { rank, objective, recovered, ready, nearbySpirit, threadIds, moonPaths } from "../../../app/stations/harbin/quest.mjs";
import { newRound, act, step, result, haulRig, icePulse } from "../../../app/stations/harbin/play.mjs";
import { bellCentre } from "../../../app/stations/harbin/spirits.mjs";
import { moonPoint, onLamp, bellHit, shelfDrop, gripsRope } from "../../../app/stations/harbin/touch.mjs";
import { turn, bearing } from "../../../app/stations/harbin/paths.mjs";

const map=JSON.parse(readFileSync(new URL("../../../public/places/harbin/park.json",import.meta.url)));
const allShards={done:["gate",...threadIds],found:threadIds};
function visit(t,book={}) {
  const store=new Map([[BOOK_KEY,JSON.stringify(book)]]);
  const prior=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:key=>store.get(key)??null,setItem:(k,v)=>store.set(k,v),
  }});
  const game=tour(map,{mute:true,still:true},()=>{});
  t.after(()=>{
    game.dispose();
    if(prior)Object.defineProperty(globalThis,"localStorage",prior);
    else delete globalThis.localStorage;
  });
  return game;
}
function advance(game,seconds) {
  for(let i=0;i<Math.round(seconds*40);i++)game.frame(.025,game.time+.025,1.6);
}

test("paper is chosen, attached, then physically lifted, and sets only the first clue",()=>{
  for(const choice of [0,1]){
    const old=readBook(), lamp=newRound("gate",old);
    assert.equal(objective(old),"gate");
    assert.equal(nearbySpirit(old,map.stops.fish[0]),null);
    act(lamp,"select",choice);
    act(lamp,"take");step(lamp,3);
    assert.equal(lamp.stage,"choose");
    act(lamp,"stick");
    assert.equal(lamp.paper,choice);
    act(lamp,"lift",.94);act(lamp,"lift",0);
    assert.equal(lamp.stage,"choose");
    act(lamp,"lift",1);step(lamp,3);
    const book=result(old,lamp);
    assert.equal(objective(book),choice?"river":"fish");
    assert.equal(rank(book).xp,10);
    for(const id of threadIds)assert.equal(nearbySpirit(book,map.stops[id][0]).id,id);
    assert.equal(rank(result(book,lamp)).xp,10);
  }
});

test("the lodge lamp cannot be placed without both the paper cut and ribbon",()=>{
  const book=readBook({done:["tree"]}),lamp=newRound("gift",book);
  act(lamp,"select",0);act(lamp,"stick");
  act(lamp,"setDown");act(lamp,"place");
  assert.equal(lamp.stage,"choose");
  act(lamp,"select",2);act(lamp,"stick");
  act(lamp,"redo");act(lamp,"place");
  assert.equal(result(book,lamp).gift,null);
  act(lamp,"cut",1);act(lamp,"tone",2);act(lamp,"wish",0);act(lamp,"setDown");
  act(lamp,"carry",1.8);
  assert.equal(lamp.shelf,1);
  act(lamp,"carry",null);act(lamp,"shelf",2);act(lamp,"place");
  const saved=readBook(result(book,lamp));
  assert.deepEqual(saved.gift,{cut:1,tone:2,wish:0,shelf:2});
  assert.equal(rank(saved).xp,20);
  assert.equal(rank(result(saved,lamp)).xp,20);
});

test("clues survive a cancelled round, manual rerouting and a fresh visit",t=>{
  const game=visit(t,{done:["gate"]});
  game.follow("bells");
  assert.equal(objective(loadBook()),"bells");
  assert.ok(game.trail().length>0);
  assert.equal(game.pathActive,false);
  assert.equal(game.focus("bells"),false);
  game.jump("bells");
  assert.ok(game.focus("bells"));advance(game,.55);
  assert.ok(game.charge>0 && game.charge<1);
  game.unlight();advance(game,1.25);
  assert.equal(game.charge,0);
  assert.deepEqual(game.book.found,[]);
  game.focus("bells");advance(game,1.1);
  assert.equal(game.round.id,"bells");
  assert.equal(rank(game.book).xp,15);
  game.leave();
  assert.deepEqual(loadBook().found,["bells"]);
  assert.deepEqual(recovered(game.book),[]);
  assert.equal(game.focus("bells"),false);
  game.begin("bells");
  for(const k of [6,1,2,1,4,4,0])game.change("note",k);
  game.change("listen");advance(game,7);
  assert.ok(game.round.returnToPark);
  advance(game,1.7);
  assert.equal(game.round,null);
  assert.deepEqual(loadBook().notes,[6,1,2,1,4,4,0]);
  assert.deepEqual(recovered(game.book),["bells"]);
  assert.equal(rank(game.book).xp,35);
  assert.equal(objective(game.book),"fish");
  game.follow("river");game.raiseLamp();
  assert.equal(objective(loadBook()),"river");
  assert.ok(game.glow);
  assert.equal(game.burst,null);
});

test("legacy stamps count once, cannot forge a reunion and never require replaying all eleven",t=>{
  const invalid=readBook({done:["river"],found:["river","river","fish"],reunited:true});
  assert.deepEqual(invalid.found,[]);
  assert.equal(invalid.reunited,false);
  assert.equal(newRound("moon",invalid),null);
  const game=visit(t,{done:[...ids,"tree"],paper:1,gift:{cut:2,shelf:1},reunited:true});
  assert.equal(rank(game.book).xp,120);
  assert.equal(game.book.reunited,false);
  for(const id of ["river","bells","fish"]) {
    game.jump(id);game.focus(id);advance(game,1.2);
    assert.equal(game.round,null);
    assert.equal(game.focus(id),false);
  }
  assert.ok(ready(game.book));
  assert.equal(objective(game.book),"tree");
  assert.equal(game.begin("moon"),null);
  game.jump("tree");game.begin("moon");
  for(let i=0;i<12;i++)game.change("trace");
  const finished=loadBook();
  assert.equal(finished.reunited,true);
  assert.equal(objective(finished),"");
  assert.equal(rank(finished).xp,200);
  assert.equal(rank(finished).level,6);
  assert.equal(rank(result(finished,game.round)).xp,200);
  game.leave();game.raiseLamp();
  assert.equal(game.burst.paper,1);
  const tower=bearing(game.burst.pos,map.stops.tree[1]);
  assert.ok(Math.abs(turn(tower,game.burst.yaw))>.6);
  advance(game,4.8);
  assert.equal(game.burst,null);
  game.raiseLamp(true);
  assert.equal(game.burst.paper,2);
});

test("three traces can start in any order, with no shortcut from a charm to the moon",()=>{
  const book=readBook(allShards);
  const moon=newRound("moon",book);
  for(const i of [2,0,1]){
    const points=moonPaths[i];
    act(moon,"star",points[0]);act(moon,"star",points[3]);
    assert.equal(moon.node,1);
    act(moon,"star",[NaN,0]);
    for(const p of points.slice(1))act(moon,"star",p);
    act(moon,"star",points[0]);
    assert.equal(moon.line,-1);
  }
  assert.deepEqual(moon.joined,[2,0,1]);
  assert.equal(moon.done,true);
  assert.equal(result(book,moon).reunited,true);
});

test("rope tension is reversible until the pull, limited to one gain per call",()=>{
  const ice=newRound("river",readBook());
  const project=([x,y])=>({x:x*50,y:y*50,visible:true});
  for(const [a,b] of haulRig(ice).ropes){
    assert.ok(gripsRope(ice,(a[0]+b[0])*25,(a[1]+b[1])*25,project,12));
  }
  assert.equal(gripsRope(ice,0,0,project,40),false);
  step(ice,.6*icePulse);
  act(ice,"tension",.75);act(ice,"tension",0);
  assert.equal(ice.gain,0);
  act(ice,"tension",1);act(ice,"tension",1);
  assert.equal(ice.pulls,1);assert.equal(ice.gain,.34);
});

test("portrait and landscape hit regions match lanterns, every bell, the sky chart and the shelf",()=>{
  for(const [w,h] of [[390,844],[844,390],[1440,810],[320,568]]) {
    for(const gate of [true,false]){
      assert.ok(onLamp(w*.5,h*(gate?.4675:.41),w,h,gate));
      assert.equal(onLamp(w*.1,h*.85,w,h,gate),false);
    }
    for(let i=0;i<7;i++){
      const [cx,cy]=bellCentre(i,w/h);
      assert.equal(bellHit((w+cx*h)/2,(1-cy)*h/2,w,h),i);
    }
    assert.equal(bellHit(0,0,w,h),-1);
    const r=Math.min(w,h)*.395;
    for(const [x,y] of moonPaths.flat()){
      const p=moonPoint(w/2+x*r,h/2+y*r,w,h);
      assert.ok(Math.hypot(p[0]-x,p[1]-y)<1e-6);
    }
    const project=([x])=>({x:w/2+(x+68)*w/6,y:h*.6});
    assert.equal(shelfDrop(w*.5,h*.6,project).slot,1);
    assert.equal(shelfDrop(w*.74,h*.6,project).slot,2);
    assert.equal(shelfDrop(w*.25,h*.6,project).slot,0);
    assert.equal(shelfDrop(w*.25,h*.06,project).slot,-1);
  }
});

test("the map can switch branches, optional detours and finished clues do not steal tracking",t=>{
  const game=visit(t,{done:["gate","bells"],found:["bells"]});
  assert.equal(objective(game.book),"fish");
  game.go("river");
  assert.equal(objective(loadBook()),"river");
  assert.equal(game.pathActive,true);
  game.jump("bells");
  assert.equal(game.pathActive,false);
  assert.equal(objective(loadBook()),"river");
  game.jump("fish");
  assert.equal(objective(loadBook()),"fish");
  game.jump("house");
  assert.equal(objective(loadBook()),"fish");
  game.follow("river");
  assert.equal(objective(game.book),"river");
  assert.equal(game.pathActive,false);
});

test("the last in-world pull can complete the quest without an extra result click",t=>{
  const game=visit(t,{done:["gate","fish","bells"],found:["fish","bells"]});
  game.jump("river");
  game.focus("river");
  advance(game,1.12);
  assert.equal(game.round.id,"river");
  advance(game,.95);
  for(let i=0;i<3;i++) {
    game.change("tension",1);
    advance(game,icePulse);
  }
  assert.equal(ready(loadBook()),true);
  advance(game,1.8);
  assert.equal(game.round,null);
  assert.equal(objective(loadBook()),"tree");
  assert.equal(rank(loadBook()).xp,85);
});
