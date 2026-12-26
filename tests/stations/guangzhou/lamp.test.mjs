import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createNavigator, TRAIL } from "../../../app/stations/guangzhou/navigation.mjs";
import { defaultItem, play, restore, stamps } from "../../../app/stations/guangzhou/story.mjs";
import {
  active, caseOf, dealPackets, finished, flowerOrder, guideTo, lightTip, newLamp, petals, placeOf, restoreLamp, stages, switches,
} from "../../../app/stations/guangzhou/lamp.mjs";
import { slipRecord, wordsFor } from "../../../app/stations/guangzhou/clues.mjs";
import { collected, gardenAt, goalFor, nearGoal, pointSet, slipPos, valuesFor } from "../../../app/stations/guangzhou/sights.mjs";

const root=new URL("../../../",import.meta.url);
const zone=JSON.parse(readFileSync(new URL("public/places/guangzhou/walk.json",root))).zones[0];
const nav=createNavigator(zone);
const copy=value=>JSON.parse(JSON.stringify(value));
const event=(q,value)=>({type:"lantern",site:placeOf(q),step:q.stage,value});
const guess=(s,value)=>play(s,event(s.lamp,value));
const action=(s,kind)=>play(s,{type:"lantern",step:s.lamp.stage,action:kind});
const codes=[
  [1,1,"春色",0,["south","west","north"],[0,2,1],0,"春满人间",2,0,10],
  [2,2,"新岁",1,["north","south","west"],[1,0,2],2,"花开富贵",0,1,19],
  [0,0,"春色",2,["west","north","south"],[2,1,0],1,"岁岁平安",1,1,27],
];

// Solve using only visible interactions. Reload between *every* step,
// including in the middle of a pair, a slip route and an arrangement.
function solve(initial,run) {
  let game=initial,where=zone.spawn.slice(0,2),before=0;
  const [pot,tea,letters,bud,signs,stems,vase,wish,seal,side,start]=codes[run%3];
  const check=(stage,...actions)=>{
    for(const value of actions){
      const q=game.lamp,goal=goalFor(q,zone),old=copy(game);
      assert.equal(q.stage,stage);
      assert.equal(q.run,run);
      assert.ok(active(q));
      assert.ok(nav.route(where,goal.pos),stage+" reachable");
      assert.equal(nearGoal(q,zone,goal.pos,nav),true);
      assert.ok(valuesFor(q).includes(value)||stage==="pour");
      assert.equal(play(game,{...event(q,value),site:"elsewhere"}),game);
      assert.equal(play(game,{...event(q,value),step:"none"}),game);
      assert.equal(guess(game,null),game);
      const next=guess(game,value);
      assert.notEqual(next,game);
      assert.deepEqual(game,old,"previous save unchanged");
      assert.deepEqual(restore(copy(next)),next,stage+" save");
      game=restore(copy(next));
      assert.ok([before,before+1].includes(petals(game.lamp)),stage+" petal");
      before=petals(game.lamp);
      where=goal.pos;
    }
  };
  check("gate","tassel");
  check("pot",pot);
  check("tea",tea);
  check("pour",.73);
  check("couplet",...letters);
  check("bud",bud);
  check("hunt",...signs);
  check("stems",...stems);
  check("glaze",vase);
  check("pairs",0,3,1,7,2,5,4,6);
  check("rub",0,1,4,2,5,8,6,7,3);
  check("words",...wish);
  check("stamp",seal,side);
  if(!initial.visits&&!Object.values(initial.home).some(Boolean)){
    assert.equal(guess(game,side?"left":"window"),game);
    check("settle",side?"window":"left",side?"left":"window","paper");
    assert.deepEqual(game.home[side?"window":"left"],game.tree);
    assert.deepEqual(game.home[side?"left":"window"],game.flowers);
    assert.deepEqual(game.home.paper,game.paper);
    assert.equal(game.home.fu,true);
  }
  assert.equal(game.lamp.stage,"light");
  assert.equal(game.lamp.lights,start);
  assert.equal(before,5);
  assert.equal(action(game,"again"),game);
  for(let i=0;i<5&&!finished(game.lamp);i++)check("light",lightTip(game.lamp.lights));
  assert.ok(finished(game.lamp));
  assert.deepEqual([...game.seals].sort(),[...stamps].sort());
  assert.equal(game.postcard,initial.postcard);
  assert.equal(guess(game,"tassel"),game);
  return game;
}

test("one lamp, twelve seals, three gifts and a furnished room without a photo",()=>{
  const first=solve(restore(null),0);
  assert.equal(first.tree.pot,1);
  assert.equal(first.tea,1);
  assert.deepEqual(first.flowers,{kind:"flowers",stems:[0,2,1],vase:1,pattern:2});
  assert.deepEqual(first.paper,{kind:"paper",words:2,seal:2,side:0});
  assert.equal(first.visits,1);
  for(let run=1;run<=2;run++){
    const next=solve(restore({lamp:newLamp(run)}),run);
    assert.notDeepEqual(next.flowers,first.flowers);
    assert.notDeepEqual(next.paper,first.paper);
  }
});

test("legacy collections, visits and shared keepsakes survive three fresh sets of clues",()=>{
  const s=restore({...defaultItem,home:{left:defaultItem.flowers,paper:defaultItem.paper,glass:2},
    guest:defaultItem.tree,carry:"guest",shared:defaultItem.flowers,sharedPaper:defaultItem.paper,
    tea:0,visits:7,postcard:2,seals:stamps});
  assert.equal(s.lamp.stage,"gate");
  let game=s;
  for(let run=0;run<3;run++){
    game=solve(run?action(game,"again"):game,run);
    assert.deepEqual({...game,lamp:s.lamp},s);
  }
});

test("wrong answers, photos, old pastimes and late input cannot skip a clue",()=>{
  const samples={
    gate:[1,"gate"],pot:[2,-1,"1"],tea:[0,2],pour:[.639,.841,1,NaN,Infinity,".7"],
    couplet:["色","岁"],bud:[1,3],hunt:["west","north"],stems:[2,"0"],glaze:[2,1],
    pairs:[8,-1,1.1,"3"],rub:[9,"0"],words:["满","人"],stamp:[0,"2"],light:[5,"2",-1],
  };
  for(const [stage,wrong] of Object.entries(samples)){
    const s=restore({lamp:newLamp(0,stage)});
    for(const value of wrong)assert.equal(guess(s,value),s,stage);
    const paused=action(s,"pause");
    assert.equal(active(paused.lamp),false);
    assert.equal(guess(paused,valuesFor(s.lamp)[0]),paused);
    assert.deepEqual(action(restore(copy(paused)),"pause"),s);
    for(const side of [{type:"photo",id:"portrait",frame:1},{type:"match",pairs:4},{type:"rub",tiles:511}])
      assert.deepEqual(play(s,side).lamp,s.lamp);
  }
  const tea=restore({lamp:newLamp(0,"pour")});
  for(const fill of [.64,.84])assert.equal(guess(tea,fill).lamp.stage,"couplet");
  const ink=guess(restore({lamp:newLamp(0,"rub")}),2);
  assert.equal(guess(ink,2),ink);
  const signs=guess(restore({lamp:newLamp(0,"hunt")}),"south");
  assert.equal(guess(signs,"south"),signs);
});

test("a mismatch stays readable, can be selected again and cannot be counted twice",()=>{
  const prev=restore({lamp:newLamp(0,"glaze")});
  const deck=[2,1,2,3,0,3,0,1];
  const paired=play(prev,{...event(prev.lamp,0),deck});
  assert.deepEqual(paired.lamp.deck,deck);
  for(let i=0;i<30;i++)assert.deepEqual(dealPackets().sort(),[0,0,1,1,2,2,3,3]);
  const one=guess(paired,0),miss=guess(one,1);
  assert.equal(guess(one,0),one);
  assert.deepEqual(restore(copy(miss)).lamp.flips,[0,1]);
  const again=guess(miss,0);
  assert.deepEqual(again.lamp.flips,[0]);
  const match=guess(again,2);
  assert.equal(match.lamp.found,4);
  assert.deepEqual(match.lamp.flips,[]);
  assert.equal(guess(match,2),match);
});

test("all 32 switch positions have a shortest hint and reset keeps five petals",()=>{
  const lengths=new Map([[31,0]]);
  for(const [mask,hops] of lengths)for(const s of switches)if(!lengths.has(mask^s))lengths.set(mask^s,hops+1);
  assert.equal(lengths.size,32);
  assert.equal(lightTip(31),undefined);
  for(let bits=0;bits<31;bits++){
    const s=restore({lamp:{stage:"light",lights:bits}});
    const step=lightTip(bits),after=guess(s,step).lamp;
    assert.equal(lengths.get(finished(after)?31:after.lights),lengths.get(bits)-1);
    for(let i=0;i<5;i++){
      const mask=bits^(1<<i)^(1<<((i+1)%5))^(1<<((i+4)%5));
      const changed=guess(s,i).lamp;
      assert.equal(finished(changed)?31:changed.lights,mask);
    }
    const reset=guess(s,"reset").lamp;
    assert.equal(reset.lights,caseOf(reset).start);assert.equal(petals(reset),5);
  }
});

test("partial or corrupted saves repair to a playable state without clearing belongings",()=>{
  for(const data of [null,{},[],{stage:"__proto__"}])assert.deepEqual(restoreLamp(data),newLamp());
  assert.deepEqual(restoreLamp({stage:"pairs",deck:[0,0],found:15}),newLamp(0,"pairs"));
  assert.equal(restoreLamp({stage:"hunt",cursor:3}).cursor,0);
  assert.equal(restoreLamp({stage:"rub",ink:511}).ink,0);
  assert.equal(restoreLamp({stage:"lit",paused:true}).paused,false);
  assert.equal(restore({tree:defaultItem.tree,lamp:newLamp(1,"settle")}).lamp.stage,"stems");
  const before=restore({...defaultItem,lamp:newLamp(1,"settle"),home:{window:defaultItem.flowers}});
  assert.deepEqual(guess(before,"window").home,before.home);
});

test("all speakers, clue variants and requested hints resolve in both languages",()=>{
  for(const [stage] of stages)for(let run=0;run<3;run++){
    const q=newLamp(run,stage);
    for(const i of [0,1]){
      const tr=s=>s.split("|")[i];
      for(const str of Object.values(wordsFor(q,tr))){
        assert.ok(str?.trim().length,stage);
        assert.doesNotMatch(str,/undefined|NaN|\|/);
      }
      if(stage==="stems"){
        const {help}=wordsFor(q,tr);
        assert.ok(help.includes("→"));
        assert.equal(new Set(flowerOrder(q)).size,3);
      }
    }
  }
});

test("the map leads to the garden and only the slip on the visited face can be taken",()=>{
  const tr=s=>s.split("|")[0];
  const hub=zone.spots.find(s=>s.id==="crossing");
  for(const [run,code] of codes.entries()){
    let game=restore({lamp:newLamp(run,"hunt")});
    const visited=[];
    for(const answer of code[4]){
      const q=game.lamp;
      assert.equal(guideTo(q),hub.id);
      assert.deepEqual(gardenAt(q,zone,hub.pos,nav),{inside:true,goal:hub,slip:undefined});
      assert.equal(gardenAt(q,zone,zone.spawn,nav).inside,false);
      assert.equal(placeOf(q),answer);
      for(const face of TRAIL){
        const {slip,inside}=gardenAt(q,zone,face.pos,nav);
        assert.equal(inside,true);
        assert.equal(slip,visited.includes(face.id)?undefined:face);
        assert.deepEqual(pointSet(q,face.id),[slipPos(face.id)]);
        if(face.id!==answer)assert.equal(play(game,{...event(q,face.id),site:face.id}),game);
      }
      const face=TRAIL.find(s=>s.id===answer);
      assert.equal(gardenAt(q,zone,face.pos,{clear:()=>false}).slip,undefined);
      visited.push(answer);
      game=restore(copy(guess(game,answer)));
      assert.equal(slipRecord(game.lamp,tr),visited.map(id=>({north:"木棉",south:"桃花",west:"年桔"})[id]).join(" → "));
    }
    assert.equal(game.lamp.stage,"stems");
  }
});

test("walking up to a counter or the stone rim never moves the current clue out of reach",()=>{
  for(const stage of ["hunt","pot","tea","couplet","bud","glaze","stamp","settle"]){
    for(let cursor=0;cursor<(stage==="hunt"?3:1);cursor++){
      const q={...newLamp(0,stage),cursor};
      const goal=goalFor(q,zone),r=goal.yaw*Math.PI/180;
      const front=k=>[goal.pos[0]+k*Math.sin(r),goal.pos[1]+k*Math.cos(r)];
      // The studio is an open doorway. Once outside it, the writing
      // would be behind the viewer instead of in front of them.
      if(stage==="couplet"){
        assert.ok(nearGoal(q,zone,front(2),nav));
        assert.ok(nav.clear(goal.pos,front(2.5)));
        assert.equal(nearGoal(q,zone,front(2.5),nav),false);
        continue;
      }
      let max=0;
      for(let k=0;k<=5&&nav.clear(goal.pos,front(k));k+=.0625){
        max=k;
        const p=front(k);
        assert.ok(nearGoal(q,zone,p,nav),stage+" "+goal.id+" "+k);
        if(stage==="hunt")assert.equal(gardenAt(q,zone,p,nav).slip?.id,goal.id);
      }
      assert.ok(max>.25);
      assert.equal(nearGoal(q,zone,front(-3),nav),false);
      assert.equal(nearGoal(q,zone,front(max+.1),nav),false);
    }
  }
});

test("either 岁 may be used first, and only the chosen tile is spent even after reload",()=>{
  const game=restore({lamp:newLamp(2,"words")});
  const tiles=valuesFor(game.lamp);
  const type=(s,tile)=>play(s,{...event(s.lamp,tiles[tile]),tile});
  for(const [first,second] of [[1,3],[3,1]]){
    const step=restore(copy(type(game,first)));
    assert.equal(collected(step.lamp,first),true);
    assert.equal(collected(step.lamp,second),false);
    assert.equal(type(step,first),step);
    assert.equal(type(step,0),step);
    assert.equal(play(step,{...event(step.lamp,"岁"),tile:2}),step);
    const next=type(step,second);
    assert.deepEqual(restore(copy(next)).lamp.placed,[first,second]);
    assert.equal(type(type(next,0),2).lamp.stage,"stamp");
  }
  for(const placed of [undefined,[0,2],[3,3],[-1,9]]){
    const saved=restoreLamp({run:2,stage:"words",cursor:2,placed});
    assert.deepEqual(saved.placed.sort(),[1,3]);
  }
});

test("every starting lantern takes at least three moves and successive plays use different word layouts",()=>{
  const patterns=new Set();
  for(const run of [0,1,2]){
    const state=newLamp(run,"light");
    let moves=0;
    for(let mask=state.lights;mask!==31&&moves<6;moves++)mask^=switches[lightTip(mask)];
    assert.ok(moves>=3&&moves<=5);
    const game=newLamp(run,"words");
    const visible=valuesFor(game);
    assert.equal(visible.length,4);
    const wish=codes[run][7];
    patterns.add(visible.map(ch=>wish.indexOf(ch)).join(""));
  }
  assert.equal(patterns.size,3);
});
