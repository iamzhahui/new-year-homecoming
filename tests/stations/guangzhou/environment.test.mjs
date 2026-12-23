import test from "node:test";
import assert from "node:assert/strict";
import { sunTimes, daylight } from "../../../app/stations/guangzhou/light.mjs";

test("Guangzhou uses its own daily sun and a consistent UTC+8 clock",()=>{
  const winter=new Date("2027-02-06T04:00:00Z");
  const summer=new Date("2027-06-30T04:00:00Z");
  const t=sunTimes(winter);
  assert.ok(t.sunrise>400 && t.sunrise<435);
  assert.ok(t.sunset>1090 && t.sunset<1130);
  assert.ok(sunTimes(summer).sunset>t.sunset && sunTimes(summer).sunrise<t.sunrise);
  assert.equal(daylight(winter).clock,"12:00");
  assert.equal(daylight(winter).phase,1);
  assert.equal(daylight(new Date("2027-02-06T16:02Z")).phase,3);
  assert.deepEqual([0,1,2,3].map(p=>daylight(winter,p).phase),[0,1,2,3]);
  assert.ok(daylight(winter,0).sun[0]>0);
  assert.ok(daylight(winter,2).sun[0]<0);
  assert.equal(daylight(winter,3).day,0);
});
