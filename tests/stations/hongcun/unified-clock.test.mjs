import test from "node:test";
import assert from "node:assert/strict";
import {sunlight} from "../../../app/stations/hongcun/daylight.mjs";
import {beijingClock} from "../../../app/station-ui/beijing-clock.mjs";

test("Hongcun uses the shared Beijing sunrise, sunset and phase when live, but replay stays selectable",()=>{
  const skies={dawn:0,day:1,dusk:2,night:3};
  for(const iso of ["2026-12-26T00:01Z","2026-12-26T04:00Z","2026-12-26T09:40Z","2026-12-26T16:01Z"]){
    const date=new Date(iso),clock=beijingClock(date),sky=sunlight(date);
    assert.equal(sky.sunrise,clock.sunrise);
    assert.equal(sky.sunset,clock.sunset);
    assert.equal(sky.minutes,clock.minutes);
    assert.equal(sky.sky,skies[clock.phase]);
    for(const mode of [1,2,3,4])assert.equal(sunlight(date,mode).sky,mode-1);
  }
});

import {fileURLToPath} from "node:url";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {runnerImport} from "vite";
import {places,spawn} from "../../../app/stations/hongcun/village.mjs";

test("Hongcun numbered map uses all sixteen actual locations and translates its labels",async()=>{
  const path=fileURLToPath(new URL("../../../app/stations/hongcun/Guide.jsx",import.meta.url));
  const {VillageMap}=(await runnerImport(path,{oxc:{jsx:{runtime:"automatic"}}})).module;
  for(const en of [false,true]){
    const t=s=>s.split("|")[en?1:0]||s.split("|")[0];
    const html=renderToStaticMarkup(createElement(VillageMap,{t,status:{pos:spawn.slice(0,2),yaw:0},book:{done:[]},chosen:"bridge"}));
    assert.equal((html.match(/class="hc-map-place"/g)||[]).length,16);
    for(const p of places)assert.ok(html.includes(">"+p.number+"</text>"));
    assert.ok(html.includes(en?"South Lake":"南湖"));
  }
});
