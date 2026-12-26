import test from "node:test";
import assert from "node:assert/strict";
import {
  beginErrand, candidates, clues, complete, currentErrand, delivered, errands,
  fruitTray, lanternOrder, lanternTarget, pourCup, restoreErrand, justLeft,
} from "../../../app/stations/chaoyang/errand.mjs";
import {
  answer, award, count, hasRibbons, interval, newShow, qualified, restoreAward, spacing,
} from "../../../app/stations/chaoyang/encore.mjs";
import { collect, emptyBook, restoreBook } from "../../../app/stations/chaoyang/journal.mjs";
import { PHRASES, createTake, nextBeat, recording, strike, timing } from "../../../app/stations/chaoyang/score.mjs";

const seeds = [0,1,2,3,4,5];
const load = data => restoreBook({getItem:()=>JSON.stringify(data)});
function makeTake(n) {
  const t = createTake(n%3,1,true);
  for (let i=0;i<8;i++) {
    if (t.notes[i]&1) strike(t,1,timing(i)+i*17-66);
    nextBeat(t);
  }
  return recording(t);
}

test("chaoyang · all six baskets can be delivered after a reload at every stop, without a photo",()=>{
  assert.equal(errands.length,8);
  assert.equal(new Set(seeds.map(s=>clues(s).call.join())).size,6);
  for (const seed of seeds) {
    const c=clues(seed);
    let run=beginErrand(null,()=>seed/6);
    assert.equal(run.seed,seed);
    function play(id,input,step) {
      assert.equal(currentErrand(run).id,id);
      const saved=JSON.stringify(run);
      const result=complete(run,id,input);
      assert.equal(JSON.stringify(run),saved);
      assert.equal(result.step,step);
      assert.deepEqual(load({...emptyBook,errand:result}).photos,{});
      assert.equal(complete(result,id,input),result);
      run=load({...emptyBook,errand:result}).errand;
      assert.deepEqual(run,result);
    }
    assert.equal(complete(run,"give",c),run);
    assert.equal(complete(run,"call",[...c.call,0]),run);
    play("call",c.call,1);
    assert.equal(complete(run,"swap",["apple","mandarin"]),run);
    play("swap",fruitTray(seed).filter(f=>f==="mandarin"),2);
    assert.equal(complete(run,"pour",[3,1,3]),run);
    play("pour",[3,3,3],3);
    const bake={filling:[...c.filling].reverse(),folded:6,mark:c.mark,slip:c.gongs};
    assert.equal(complete(run,"bake",{...bake,folded:5}),run);
    assert.equal(complete(run,"bake",{...bake,mark:(bake.mark+1)%3}),run);
    assert.equal(complete(run,"bake",{...bake,filling:[c.filling[1],c.filling[1]]}),run);
    assert.equal(complete(run,"bake",{...bake,slip:null}),run);
    play("bake",bake,4);
    assert.equal(complete(run,"echo",c.gongs.slice(0,3)),run);
    play("echo",c.gongs,5);
    const take=makeTake(seed);
    assert.equal(complete(run,"drum",{...take,kind:"card",pattern:1,wish:1}),run);
    assert.equal(complete(run,"drum",{...take,beats:new Array(8).fill(0)}),run);
    assert.equal(complete(run,"drum",{...take,beats:new Array(8).fill(3)}),run);
    assert.equal(complete(run,"drum",{...take,offsets:null}),run);
    const machine=Array.from({length:8},()=>[null,null]);
    const strikes=take.offsets.flatMap(([d],i)=>d===null ? [] : [i]);
    for (const i of strikes.slice(0,3)) {
      const partial={...take,offsets:structuredClone(machine)};
      assert.equal(complete(run,"drum",partial),run,"Sheng cannot finish the basket");
      machine[i][0]=0;
    }
    assert.equal(complete(run,"drum",{...take,offsets:machine}).step,6);
    play("drum",take,6);
    const snapshot=structuredClone(take);
    take.beats.fill(0);take.offsets[0][0]=-33;
    assert.deepEqual(run.take,snapshot);
    for (const gate of [0,1,2]) {
      const mark=lanternTarget(seed,gate);
      assert.equal(run.lights,gate);
      assert.deepEqual(lanternOrder(seed,gate).sort(),[0,1,2]);
      assert.equal(complete(run,"lights",{gate:gate+1,mark}),run);
      assert.equal(complete(run,"lights",{gate,mark:(mark+2)%3}),run);
      play("lights",{gate,mark},gate===2?7:6);
    }
    const trio=candidates(seed);
    assert.equal(trio.filter(n=>n.mark===c.mark).length,2);
    assert.equal(trio.filter(n=>n.band===c.band).length,2);
    const good=trio.filter(n=>complete(run,"give",n)!==run);
    assert.equal(good.length,1);
    play("give",good[0],8);
    assert.ok(delivered(run));
    assert.equal(currentErrand(run),undefined);
    assert.deepEqual(run.take,snapshot);
    for (const r of [0,.25,.5,.75,.9999]) {
      const again=beginErrand(run,()=>r);
      assert.notEqual(clues(again.seed).mark,c.mark);
      assert.notEqual(again.seed,run.seed);
      assert.equal(again.lights,0);
      assert.equal(again.take,null);
      assert.equal(again.step,0);
    }
  }
});

test("chaoyang · three rounds of tea, no duplicate pours or overflow",()=>{
  let cups=[0,0,0];
  for(const i of [1,0,2,2,0,1,0,2,1]) {
    assert.equal(pourCup(cups,3),cups);
    const poured=pourCup(cups,i);
    assert.notEqual(poured,cups);
    assert.equal(poured[i],cups[i]+1);
    if (Math.max(...poured)>Math.min(...poured)) assert.equal(pourCup(poured,i),poured);
    assert.ok(Math.max(...poured)-Math.min(...poured)<=1);
    cups=poured;
  }
  assert.deepEqual(cups,[3,3,3]);
  for(const i of [0,1,2]) assert.equal(pourCup(cups,i),cups);
});

test("chaoyang · old trips coexist with the errand and a separate reunion take",()=>{
  const gift=makeTake(1);
  const old={ ...emptyBook,done:["square","turn","finale","drum"],photos:{square:"data:image/jpeg;base64,QQ=="},gifts:[gift]};
  const legacy=load(old);
  assert.ok(!legacy.errand);
  const errand={...beginErrand(),step:6,lights:2,take:gift};
  const current=load({...legacy,errand});
  assert.deepEqual(current.errand,errand);
  const next=collect(collect(current,"drum",{gift:{...gift,beats:PHRASES[1].notes,offsets:undefined}}),
    "camera",{photo:"data:image/png;base64,QQ=="});
  assert.deepEqual(load(next).errand,errand);
  assert.equal(load(next).photos.square,old.photos.square);
  assert.equal(load(next).gifts.length,1);
  for(const patch of [{v:2},{step:1.5},{seed:11},{step:5},{step:8},{step:10},{lights:3},
    {lights:-1},{take:null},{take:{...gift,beats:[1]}},{take:{...gift,offsets:[99]}}]) {
    assert.equal(restoreErrand({...errand,...patch}),null);
    assert.deepEqual(load({...old,errand:{...errand,...patch}}),legacy);
  }
});

test("chaoyang · left, cross and right cues, untimed retries, timed misses and nine-hit ribbons",()=>{
  for(const seed of seeds) {
    let game=newShow(seed,false);
    assert.equal(game.sequence.length,count);
    for(let i=0;i<3;i++) assert.equal(new Set(game.sequence.slice(4*i,4*i+4)).size,3);
    const untouched=answer(game,90);
    assert.equal(untouched,game);
    const wrong=answer(game,(game.sequence[0]+1)%3);
    assert.equal(wrong.index,0);
    assert.equal(wrong.feedback,"again");
    for (const move of game.sequence) game=answer(game,move);
    assert.ok(qualified(game));
    assert.equal(answer(game,1),game);
    assert.equal(game.best,12);
    let record=award(null,game);
    assert.equal(hasRibbons(record),true);
    assert.equal(hasRibbons(null),false);
    for (const misses of [4,3,0,12]) {
      game=newShow(seed,true);
      let last=Infinity;
      for(const move of game.sequence) {
        const ms=interval(game);
        assert.ok(ms>0 && ms<=last);last=ms;
        game=answer(game,game.index<misses ? -1 : move);
      }
      assert.equal(game.hits,count-misses);
      assert.equal(qualified(game),misses<=3);
      assert.equal(hasRibbons(award(null,game)),misses<=3);
      record=award(record,game);
      assert.ok(record.learned && record.timed>=game.hits);
    }
    assert.equal(record.timed,12);
    assert.deepEqual(load({...emptyBook,encore:record}).encore,record);
    for(const timed of [-1,13,3.1,"12"]) assert.equal(restoreAward({timed,learned:true}),null);
  }
});

test("chaoyang · files keep space for crossing staves through the formation changes",()=>{
  for(let n=0;n<=200;n++) {
    const points=[[0,0]];
    for(const row of [0,1,2]) {
      const [x,y]=spacing(row,n/100);
      assert.ok(x>1 && x<4.5 && y>0 && y<6);
      for (const dx of [x,-x]) {
        for(const [px,py] of points) assert.ok(Math.hypot(dx-px,y-py)>1.18);
        points.push([dx,y]);
      }
    }
  }
});

test("chaoyang · the street points forward after a receipt and still offers a second task in the same shop",()=>{
  assert.equal(justLeft(null,"tea"),false);
  assert.equal(justLeft({step:1},"square"),true);
  assert.equal(justLeft({step:2},"tea"),false);
  assert.equal(justLeft({step:3},"tea"),true);
  assert.equal(justLeft({step:4},"card"),false);
  assert.equal(justLeft({step:5},"gong"),true);
  assert.equal(justLeft({step:6},"drum"),true);
  assert.equal(justLeft({step:8},"finale"),false);
});
