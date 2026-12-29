import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {walkAxes,travelAction,WALK_KEYS,TRAVEL_SHORTCUTS} from '../app/station-ui/travel-controls.mjs';
const axes=(keys,x=0,y=0)=>walkAxes(k=>keys.includes(k),x,y);
test('Hemu direction contract: W/up and S/down are aliases, not additive',()=>{
 for(const key of ['KeyW','ArrowUp'])assert.deepEqual(axes([key]),{forward:1,right:0,turn:0});
 for(const key of ['KeyS','ArrowDown'])assert.deepEqual(axes([key]),{forward:-1,right:0,turn:0});
 assert.deepEqual(axes(['KeyW','ArrowUp']),axes(['KeyW']));
 assert.deepEqual(axes(['KeyS','ArrowDown']),axes(['KeyS']));
 assert.deepEqual(axes(['KeyW','ArrowUp','KeyS','ArrowDown']),axes([]));
});
test('A/D strafe, left/right arrows turn without translation, joystick agrees',()=>{
 assert.deepEqual(axes(['KeyA','ArrowRight']),{forward:0,right:-1,turn:1});
 assert.deepEqual(axes(['KeyD','ArrowLeft']),{forward:0,right:1,turn:-1});
 assert.deepEqual(axes([],0.5,-0.25),{forward:-0.25,right:0.5,turn:0});
 assert.equal(new Set(WALK_KEYS).size,8);
});
test('Shortcuts call genuine available actions once; typing and OS shortcuts untouched',()=>{
 let hit=0,prevented=0;
 const event=(code,patch={})=>({code,preventDefault(){prevented++},...patch});
 const handlers=Object.fromEntries(Object.values(TRAVEL_SHORTCUTS).map(k=>[k,()=>hit++]));
 for(const code of Object.keys(TRAVEL_SHORTCUTS))assert.ok(travelAction(event(code),handlers));
 const count=hit;
 for(const patch of [{repeat:true},{ctrlKey:true},{metaKey:true},{altKey:true},{isComposing:true},{defaultPrevented:true},{target:{closest:()=>true}}])assert.equal(travelAction(event('KeyE',patch),handlers),false);
 assert.equal(travelAction(event('KeyV'),{}),false);
 assert.equal(hit,count);
 assert.equal(prevented,count);
});
test('Nine city engines import and use one shared movement contract',async()=>{
 for(const f of ['lake-engine.js','stations/hemu/engine.mjs','stations/hongcun/engine.mjs','stations/beijing/scene.mjs','stations/sanya/engine.mjs','stations/harbin/tour.mjs','stations/chaoyang/world.mjs','stations/chengdu/walk.mjs','stations/guangzhou/walk.mjs']){
   const s=await readFile(new URL('../app/'+f,import.meta.url),'utf8');
   assert.match(s,/from ["'][^"']*travel-controls\.mjs["']/);
   assert.match(s,/walkAxes\(/);
 }
});

import {stickAxes,editableOrModified} from '../app/station-ui/travel-controls.mjs';
import {bind as bindHarbin} from '../app/stations/harbin/input.mjs';
import {fileURLToPath} from 'node:url';
import {runnerImport} from 'vite';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

test('Shared touch dial: centre dead zone, cardinal keys and bounded diagonal travel at all sizes',()=>{
  for(const size of [84,98,126]){
    const box={left:15,top:97,width:size,height:size};
    const drag=(x,y)=>stickAxes(box,15+size*(.5+x),97+size*(.5+y));
    assert.deepEqual(drag(.01,-.03),{right:0,forward:0,direction:''});
    for(const [x,y,key,direction] of [[0,-1,'KeyW','up'],[0,1,'KeyS','down'],[-1,0,'KeyA','left'],[1,0,'KeyD','right']]){
      const stick=drag(x,y);
      assert.deepEqual(axes([],stick.right,stick.forward),axes([key]));
      assert.equal(stick.direction,direction);
    }
    const diagonal=drag(3,-3);
    assert.equal(diagonal.direction,'up right');
    assert.ok(Math.abs(Math.hypot(diagonal.right,diagonal.forward)-1)<1e-10);
    assert.ok(Math.abs(drag(.155,0).right-.5)<1e-10);
  }
});

test('All nine cities render one shared bilingual dial and use the shared shortcut contract',async()=>{
  const path=fileURLToPath(new URL('../app/station-ui/TravelStick.jsx',import.meta.url));
  const {TravelStick}=(await runnerImport(path,{oxc:{jsx:{runtime:'automatic'}}})).module;
  for(const [city,file,keyFile] of [
    ['lakeStick','Lake.jsx'],['hc-stick','stations/hongcun/index.jsx'],
    ['bj-stick','stations/beijing/controls.jsx','stations/beijing/scene.mjs'],
    ['hem-stick','stations/hemu/Controls.jsx','stations/hemu/index.jsx'],
    ['sy-stick','stations/sanya/index.jsx'],['hb-stick','stations/harbin/Controls.jsx','stations/harbin/input.mjs'],
    ['cy-stick','stations/chaoyang/index.jsx'],['cd-stick','stations/chengdu/index.jsx'],['gz-stick','stations/guangzhou/index.jsx']
  ]){
    const source=path=>readFile(new URL('../app/'+path,import.meta.url),'utf8');
    assert.ok((await source(file)).includes('<TravelStick className="'+city+'"'),file);
    assert.match(await source(keyFile||file),/travelAction\(/,keyFile||file);
    for(const en of [false,true]){
      const tr=s=>s.split('|')[Number(en)];
      const html=renderToStaticMarkup(createElement(TravelStick,{tr,className:city}));
      assert.ok(html.includes(tr('移动摇杆|Movement stick')));
      assert.equal((html.match(/nyh-stick-arrow /g)||[]).length,4);
    }
  }
});

test('IME composition and text controls keep their keys, including Escape',()=>{
  for(const extra of [{keyCode:229},{target:{isContentEditable:true}},{target:{closest:selector=>selector.includes('textbox')}}]){
    assert.equal(editableOrModified(extra),true);
    assert.equal(travelAction({code:'Escape',...extra},{back:()=>assert.fail('Unexpected exit')}),false);
  }
});

test('Harbin input calls actual travel hooks, releases held keys and defers to game actions',t=>{
  const events=new EventTarget(),doc=new EventTarget(),controller=new AbortController();
  globalThis.window=events;
  globalThis.document=doc;
  t.after(()=>{controller.abort();delete globalThis.window;delete globalThis.document;});
  const calls=[];
  const game={
    audio:{resume(){},setLevels(){}},keys:new Set(),near:'gate',round:null,
    begin:id=>calls.push(id),change:action=>calls.push(action),unlight(){},
    release(){this.keys.clear();},
  };
  const handlers=Object.fromEntries(['map','book','shot','back'].map(id=>[id,()=>calls.push(id)]));
  bindHarbin(new EventTarget(),game,{},controller.signal,handlers);
  events.matches=()=>false;
  const key=(code,extra={})=>{
    const event=Object.assign(new Event('keydown',{cancelable:true}),{code,...extra});
    events.dispatchEvent(event);
    return event.defaultPrevented;
  };
  for(const code of ['KeyE','KeyM','KeyJ','KeyP','Escape'])assert.ok(key(code));
  assert.deepEqual(calls,['gate','map','book','shot','back']);
  for(const extra of [{repeat:true},{isComposing:true},{ctrlKey:true},{metaKey:true}])assert.equal(key('KeyE',extra),false);
  assert.equal(key('Escape',{repeat:true}),false);
  assert.equal(calls.length,5);
  key('KeyW');key('ArrowUp');assert.equal(game.keys.size,2);
  events.dispatchEvent(new Event('blur'));assert.equal(game.keys.size,0);
  key('KeyD');doc.dispatchEvent(new Event('visibilitychange'));assert.equal(game.keys.size,0);
  game.round={id:'gate'};
  key('KeyM');key('KeyJ');key('ArrowUp');
  assert.deepEqual(calls.slice(5),['take']);
  game.round=null;
  key('KeyM');assert.equal(calls.at(-1),'map');
  controller.abort();key('KeyJ');assert.equal(calls.at(-1),'map');
});
