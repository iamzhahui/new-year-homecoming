import test from "node:test";
import assert from "node:assert/strict";
import {onLand} from "../../../app/stations/hongcun/walk.mjs";
import {bridge} from "../../../app/stations/hongcun/village.mjs";
import {courseAt,flowers,flow,finishLine,newTrip,prize,scoreboard,steer} from "../../../app/stations/hongcun/river.mjs";

test("both fish lanes stay in real water and all 16 blossoms clear stone cover",()=>{
  assert.equal(flowers.length,16);
  for(const lane of [-1,0,1]){
    for(let s=0;s<=finishLine;s+=.026){
      const {x,y,dx,dy,covered}=courseAt(s,lane);
      assert.ok(Math.abs(Math.hypot(dx,dy)-1)<1e-6);
      if(!covered&&Math.abs(x-bridge.x)>bridge.width/2)assert.ok(!onLand(x,y));
    }
    for(const s of flowers)assert.ok(!courseAt(s,lane).covered);
  }
});
function run(gentle,seed,dt,choose){
  const trip=newTrip(gentle,seed);
  let hits=0,misses=0,stops=0;
  for(let step=0;step<9000;step++){
    if(!gentle||trip.waiting){
      if(trip.waiting)stops++;
      steer(trip,choose(trip.lanes[trip.next],trip.next));
    }
    const event=flow(trip,dt);
    if(event==="hit")hits++;
    if(event==="miss")misses++;
    if(event==="finish")break;
  }
  assert.equal(scoreboard(trip).progress,100);
  assert.equal(trip.score,hits);
  assert.equal(hits+misses,flowers.length);
  assert.equal(stops,gentle?flowers.length:0);
  assert.equal(flow(trip,dt),undefined);
  return trip.score;
}
test("autonomous and accessible runs are winnable at different rendering rates",()=>{
  for(const dt of [1/60,1/30,.075])for(const gentle of [true,false]){
    for(let seed=0;seed<16;seed++)assert.equal(run(gentle,seed,dt,side=>side),16);
    assert.equal(run(gentle,1,dt,(side,i)=>i<prize?side:-side),prize);
    assert.equal(run(gentle,0,dt,side=>-side),0);
  }
});
test("pause freezes points, progress and the chosen lane until a real input",()=>{
  const trip=newTrip(true);
  for(let i=0;i<120;i++)flow(trip,.05);
  assert.equal(trip.waiting,true);
  trip.paused=true;
  const before=structuredClone(trip);
  steer(trip,1);flow(trip,1);
  assert.deepEqual(before,trip);
  trip.paused=false;
  steer(trip,0);
  assert.equal(trip.waiting,true);
  steer(trip,-1);
  assert.equal(trip.waiting,false);
});
