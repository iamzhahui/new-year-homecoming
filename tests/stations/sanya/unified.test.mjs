import test from 'node:test';
import assert from 'node:assert/strict';
import {sunshine} from '../../../app/stations/sanya/atlas.mjs';
import {beijingClock,beijingDaylight} from '../../../app/station-ui/beijing-clock.mjs';

test('Sanya light follows the shared Beijing solar reference rather than southern local sunrise',()=>{
  for(const t of [Date.UTC(2027,1,6,0,14),Date.UTC(2027,4,15,10,30)]){
    const reference=beijingDaylight(t), sun=sunshine(t);
    assert.equal(sun.rise,reference.sunrise);
    assert.equal(sun.set,reference.sunset);
    assert.equal(sun.clock,beijingClock(t).time);
  }
});
