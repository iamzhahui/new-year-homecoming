import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {beijingClock,beijingDaylight} from '../../../app/station-ui/beijing-clock.mjs';
import {solar,lighting} from '../../../app/stations/harbin/light.mjs';

test('Harbin live light and clock share the Beijing daylight boundaries; replay keeps actual civil time',()=>{
  const t=Date.UTC(2027,1,6,10,25);
  const reference=beijingDaylight(t),sun=solar(t);
  assert.equal(sun.sunrise,reference.sunrise);
  assert.equal(sun.sunset,reference.sunset);
  assert.equal(lighting(t).time,beijingClock(t).time);
  assert.equal(lighting(t).phase,{dawn:1,day:2,dusk:3,night:4}[beijingClock(t).phase]);
  assert.equal(lighting(t,2).time,beijingClock(t).time);
  assert.equal(lighting(t,2).phase,2);
});

test('Harbin mounts one tour per retry, not per parent locale toggle',()=>{
  const source=readFileSync(new URL('../../../app/stations/harbin/index.jsx',import.meta.url),'utf8');
  assert.match(source,/start\(\)\.catch\(error\);\s*return \(\)=>ac\.abort\(\);\s*\},\[attempt\]\);/);
  assert.match(source,/onLanguage\(value\)/);
});
