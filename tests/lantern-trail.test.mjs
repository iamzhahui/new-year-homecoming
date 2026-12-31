import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {runnerImport} from 'vite';
import {lanternRoutes, lanternStories, lanternTrail, nextLantern, lightLantern, readLit} from '../app/station-ui/lantern-trail.mjs';
import {newYearStops} from '../app/new-year-stops.mjs';
import {stops} from '../app/lake-route.mjs';
import {byId as hongcun} from '../app/stations/hongcun/village.mjs';
import {nearby as villageNear} from '../app/stations/hongcun/walk.mjs';
import {sites as beijing, nearby as hutongNear} from '../app/stations/beijing/plan.mjs';
import {byId as hemu, nearest} from '../app/stations/hemu/valley.mjs';
import {BY_ID as sanya} from '../app/stations/sanya/atlas.mjs';
import {STOPS as harbin} from '../app/stations/harbin/stops.mjs';
import {nearSpot as iceNear} from '../app/stations/harbin/paths.mjs';
import {district, nearby as districtNear} from '../app/stations/chaoyang/district.mjs';
import {byId as chengdu,routePoints} from '../app/stations/chengdu/experience.mjs';
import {nearSpot} from '../app/stations/chengdu/navigation.mjs';
import {createNavigator} from '../app/stations/guangzhou/navigation.mjs';
const map=(city,file='walk')=>JSON.parse(readFileSync(new URL('../public/places/'+city+'/'+file+'.json',import.meta.url)));
const garden=map('chengdu').zones;
const park=map('harbin','park');
const market=map('guangzhou').zones[0];
const nav=createNavigator(market);
const chaoyang=district(map('chaoyang').zones[0]).stops;
const guangzhou=Object.fromEntries(market.spots.map(s=>[s.id,s]));
const hangzhou=stops.map((p,i)=>({name:'Lake '+i}));
const cityMaps={hangzhou,hongcun,beijing,hemu,sanya,harbin,chaoyang,chengdu,guangzhou};

test('each city has its complete live directory and each district can be the next target',()=>{
  assert.deepEqual(Object.keys(cityMaps),newYearStops.map(s=>s.id));
  for(const [city,sites] of Object.entries(cityMaps)){
    assert.ok(lanternStories[city].every((v,i)=>i===0||v.includes('|')));
    const trail=lanternTrail(city,sites,null,()=>{});
    assert.deepEqual(trail.stops.map(p=>p.id),lanternRoutes[city]);
    assert.deepEqual([...lanternRoutes[city]].sort(),Object.keys(sites).sort());
    for(const p of trail.stops){
      const others=new Set(lanternRoutes[city].filter(id=>id!==p.id));
      assert.equal(nextLantern(trail,others).id,p.id);
      if(p.area)assert.equal(nextLantern({...trail,area:p.area},new Set()).area,p.area);
    }
    assert.equal(nextLantern(trail,new Set(lanternRoutes[city])),null);
  }
});

test('local proximity resolvers recognise the lanterns at their real map positions',()=>{
  for(const p of Object.values(hongcun))assert.equal(villageNear(p.x,p.y)?.id,p.id);
  for(const p of Object.values(beijing))assert.equal(hutongNear(p.at)?.id,p.id);
  for(const p of Object.values(hemu))assert.equal(nearest(p.pos)?.id,p.id);
  for(const id in harbin)assert.equal(iceNear(park,park.stops[id][0]),id);
  for(const p of Object.values(chaoyang))assert.equal(districtNear(chaoyang,p.pos),p.id);
  for(const zone of garden)for(const p of zone.spots.filter(p=>chengdu[p.id]))assert.equal(nearSpot(zone,routePoints(zone),p.pos)?.id,p.id);
  for(const p of market.spots)assert.equal(nav.nearest(p.pos)?.id,p.id);
});

test('a replay does not pay twice, invalid and foreign stamps are ignored, storage failure preserves session progress',t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map([['nyh:lanterns:v1:beijing','["drum","drum","not-a-place"]'],['nyh:lanterns:v1:sanya','broken']]);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
  assert.deepEqual([...readLit('beijing')],['drum']);
  assert.equal(readLit('sanya').size,0);
  assert.equal(lightLantern('sanya','drum').fresh,false);
  assert.equal(lightLantern('beijing','drum').fresh,false);
  assert.equal(lightLantern('beijing','lane').fresh,true);
  assert.equal(lightLantern('beijing','ink').lit.size,3);
  assert.equal(JSON.parse(data.get('nyh:lanterns:v1:beijing')).length,3);
  globalThis.localStorage.setItem=()=>{throw Error('quota')};
  assert.equal(lightLantern('sanya','pier').saved,false);
  assert.deepEqual([...readLit('sanya')],['pier']);
});

test('shared toolbar renders during a crossing, interlude, route and free exploration in both languages',async()=>{
  const file=fileURLToPath(new URL('../app/station-ui/StationUI.jsx',import.meta.url));
  const {StationHeader,translateStation}=(await runnerImport(file,{oxc:{jsx:{runtime:'automatic'}}})).module;
  for(const en of [false,true])for(const lanterns of [false,undefined,null,lanternTrail('sanya',sanya,'supper',()=>{})]){
    const html=renderToStaticMarkup(createElement(StationHeader,{city:'三亚|Sanya',en,tr:s=>translateStation(s,en),lanterns,
      actions:['settings','sound','view','photo','book','map'].map(id=>({id,run:()=>{}}))}));
    assert.equal(html.match(/class="nyh-radar"/g)?.length,1);
    assert.equal(html.match(/class="nyh-visit"/g)?.length,1);
    assert.equal(html.includes('data-lantern-city="sanya"'),!!lanterns);
    assert.deepEqual([...html.matchAll(/data-action="(.*?)"/g)].map(m=>m[1]),['book','photo','view','sound','map']);
  }
});
