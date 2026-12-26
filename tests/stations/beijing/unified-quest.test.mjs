import test from "node:test";
import assert from "node:assert/strict";
import {places,stops} from "../../../app/stations/beijing/plan.mjs";
import {nextArrivalQuest,mainItinerary,sideItinerary} from "../../../app/stations/beijing/quests.mjs";

test("Real existing Beijing rewards determine the main and side itinerary without adding completion state",()=>{
  assert.equal(new Set([...mainItinerary,...sideItinerary]).size,stops.length);
  assert.ok([...mainItinerary,...sideItinerary].every(id=>places[id]));
  const book={};
  for(const [i,id] of mainItinerary.entries()){
    const step=nextArrivalQuest(book);
    assert.equal(step.id,id);assert.equal(step.kind,"main");
    assert.equal(step.title,places[id].activity);assert.equal(step.progress,i+"/"+mainItinerary.length);
    book[id]={done:true};
  }
  assert.equal(nextArrivalQuest(book).id,sideItinerary[0]);
  assert.equal(nextArrivalQuest({},null,"sweet").kind,"side");
  assert.equal(nextArrivalQuest({},"drum","lane").id,"drum");
  for(const id of sideItinerary)book[id]={done:true};
  assert.equal(nextArrivalQuest(book).id,null);
  assert.equal(nextArrivalQuest(book).progress,"17/17");
});

test("Neighbourhood invitations display their own side progress without changing the keepsake total",()=>{
  const visit=nextArrivalQuest({jian:{visits:1}},null,"pitch");
  assert.equal(visit.id,"pitch");assert.equal(visit.kind,"side");assert.equal(visit.title,"投壶|Pitch pot");assert.equal(visit.progress,"1/8");
  assert.equal(nextArrivalQuest({jian:{visits:1}}).id,"drum");
});
