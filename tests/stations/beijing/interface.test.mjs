import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { runnerImport } from "vite";
import { bilingual } from "../../../app/stations/beijing/festival.mjs";
import { places,stops } from "../../../app/stations/beijing/plan.mjs";
import { tracks,listenAt } from "../../../app/stations/beijing/listening.mjs";

const load=async name=>{
  const filename=fileURLToPath(new URL("../../../app/stations/beijing/"+name+".jsx",import.meta.url));
  return (await runnerImport(filename,{oxc:{jsx:{runtime:"automatic"}}})).module;
};
const render=(Component,props)=>renderToStaticMarkup(createElement(Component,props));

test("The outdoor sound walk renders a labelled joystick and the correct controls at each step",async()=>{
  const {Listening}=await load("listening");
  const track=tracks[0];
  for(const en of [false,true]) {
    const t=bilingual(en);
    for(const [pos,yaw,travelling,label] of [
      [places.sound.at,0,false,"带路|Walk"],[places.sound.at,0,true,"停下|Stop"],
      [places.bridge.at,1,false,"帮我对准|Aim"],[places.bridge.at,-1.25,false,"收下这声|Collect"]
    ]) {
      const hud={pos,yaw,travelling,remaining:15},signal=listenAt(hud,track);
      const html=render(Listening,{t,hud,track,signal,taken:[4]});
      assert.ok(html.includes(t("移动摇杆|Movement stick")));
      assert.ok(html.includes(t(label)));
      assert.ok(!html.includes("NaN"));
    }
  }
});

test("All seventeen Beijing stops open an activity in Chinese and English",async()=>{
  const {Drum,Signs,SoundCard,Tea,Stage,Bridge,IceIntro}=await load("culture");
  const {Print,Sweets,Rabbit,Dumplings,Paper}=await load("crafts");
  const {Dinner,Stones,Visit}=await load("courtyard");
  const games={drum:Drum,lane:Signs,ink:Print,sweet:Sweets,rabbit:Rabbit,bridge:Bridge,sound:SoundCard,
    tea:Tea,stage:Stage,ice:IceIntro,stone:Stones,home:Dumplings,paper:Paper,dinner:Dinner,qiao:Visit,lu:Visit,yan:Visit};
  for(const {id} of stops)for(const en of [false,true]){
    const html=render(games[id],{t:bilingual(en),book:{},id,en,clue:null,audio:{}});
    assert.ok(html.includes("<button"),id);
    if(id==="sound")assert.ok(html.includes(en?"Sound walk":"沿湖采声"));
  }
});

test("A street tap starts with the correct first beat, and old and new drum keepsakes can be viewed",async()=>{
  const {Drum}=await load("culture");
  const {Artwork}=await load("journal");
  for(const en of [false,true]) {
    const t=bilingual(en);
    for(const firstStroke of [0,1]) {
      const html=render(Drum,{t,firstStroke});
      assert.ok(html.includes(t("敲鼓心|Centre")) && html.includes(t("敲鼓边|Rim")));
      assert.ok(html.includes(">"+t(firstStroke?"嗒|Tak":"咚|Tum")+"</i>"));
      assert.equal((html.match(/class="played/g)||[]).length,1);
    }
    const old=render(Artwork,{t,id:"drum",data:{done:true}});
    assert.ok(old.includes(t("鼓楼回声|Drum echo")));
    const current=render(Artwork,{t,id:"drum",data:{done:true,taps:[0,1,1]}});
    assert.ok(current.includes(t("重听我的鼓点|Replay my beats")));
    assert.equal((current.match(/class="played rim"/g)||[]).length,2);
  }
});

test("Selecting any landmark opens the correct district and keeps all map pins available",async()=>{
  const {Guide}=await load("guide");
  for(const {id,name,at} of stops) {
    const t=bilingual();
    const html=render(Guide,{t,hud:{pos:at,yaw:0},book:{},want:id});
    assert.equal((html.match(/class="bj-pin"/g)||[]).length,17);
    assert.ok(html.includes("<h3>"+t(name)),id);
    assert.ok(html.includes("片区"));
  }
});
