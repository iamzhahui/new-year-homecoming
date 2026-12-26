import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { runnerImport } from "vite";
import { bilingual } from "../../../app/stations/beijing/festival.mjs";
import { afterBeat,perform,startJob,cueFor } from "../../../app/stations/beijing/encounters.mjs";
import { places,stops,sites } from "../../../app/stations/beijing/plan.mjs";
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

test("All 17 landmarks, three yards and five neighbouring shops play in place in both languages",async()=>{
  const {LensBar}=await load("culture");
  const {GuidePage,PlayBar}=await load("controls");
  assert.equal(stops.length,17);
  assert.equal(Object.keys(sites).length,25);
  for(const en of [false,true]){
    const t=bilingual(en);
    for(const {id,activity,npc} of Object.values(sites)){
      const job=startJob(id);
      const html=job?render(PlayBar,{t,job,book:{},settings:{}}):
        render(LensBar,{t,hud:{yaw:-1.25,tilt:0}});
      assert.ok(html.includes("<button"),id);
      assert.doesNotMatch(html,/dialog|aria-modal|bj-page|bj-shade|NaN/);
      if(id==="bridge")assert.ok(html.includes(t("拍下西山|Capture hills")));
      else{
        assert.ok(html.includes(t(activity)),id);
        assert.ok(html.includes(t(id==="dinner"?sites.home.npc:npc)),id);
        assert.ok(html.includes(t(cueFor(job).hint)),id);
      }
      if(id==="sound")assert.ok(html.includes(en?"Sound walk":"沿湖采声"));
    }
    const map=render(GuidePage,{kind:"map",t,title:"Map"});
    assert.match(map,/<section/);
    assert.doesNotMatch(map,/dialog|aria-modal|bj-shade/);
  }
});

test("A street tap starts with the correct first beat, and old and new drum keepsakes can be viewed",async()=>{
  const {PlayBar}=await load("controls");
  const {Artwork}=await load("journal");
  for(const en of [false,true]) {
    const t=bilingual(en);
    for(const firstStroke of [0,1]) {
      const first=perform(startJob("drum"),{canvas:true,stroke:firstStroke});
      assert.equal(first.beat.rim,firstStroke);
      const html=render(PlayBar,{t,job:afterBeat(first,550),book:{},settings:{}});
      assert.ok(html.includes(t("鼓心|Centre")) && html.includes(t("鼓边|Rim")));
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
  for(const {id,name,at} of Object.values(sites)) {
    const t=bilingual();
    const html=render(Guide,{t,hud:{pos:at,yaw:0},book:{},want:id});
    assert.equal((html.match(/class="bj-pin"/g)||[]).length,17);
    assert.ok(html.includes("<h3>"+t(name)),id);
    assert.ok(html.includes("片区"));
    if(!places[id])assert.ok(html.includes("街坊邀约"));
  }
});
test("The nearby character, yard action and indoor invitation can all be used without opening a dialogue",async()=>{
  const {Walking}=await load("controls");
  const renderNear=(en,id,partner,canShare,inside)=>render(Walking,{
    t:bilingual(en),settings:{},book:{},api:{},hud:{near:sites[id],partner,canShare,inside,pos:sites[id].at,yaw:0}
  });
  const gate=renderNear(false,"lu","小陆|Lu Jr.",true);
  for(const s of ["小陆","招手","拜年","递一串","投壶",sites.lu.activity.split("|")[0]])assert.ok(gate.includes(s),s);
  assert.doesNotMatch(gate,/敲门拜年|dialog|贴春联/);
  const room=renderNear(false,"lu",sites.lu.npc,false,"lu");
  assert.match(room,/陆师傅/);
  assert.doesNotMatch(room,/小陆|投壶|递一串/);
  const english=renderNear(true,"jian",sites.jian.npc,true);
  assert.match(english,/Wave/);assert.match(english,/Bow/);assert.match(english,/Share/);
  const blank=renderNear(false,"ice",null,false);
  assert.doesNotMatch(blank,/招手|拜年|递一串/);
});

test("In-scene handoffs use the played route, language, drum strokes and chosen ice course",async()=>{
  const {Drum,Signs,Tea,SoundCard,Stage,Bridge,IceIntro}=await load("culture");
  const calls=[],record=name=>(...args)=>calls.push([name,...args]);
  const ctx={book:{},frame:record("lens"),listen:record("walk"),launch:record("ice"),cue:record("fx"),
    follow:record("go"),audio:{drum:record("drum"),stopVoice:record("stop"),tell:record("say"),replay:record("mix")}};
  const play=(job,choice)=>perform(job,{choice});
  const step=(job,choice)=>afterBeat(play(job,choice));
  let drum=startJob("drum");
  const rhythm=[1,0,1];
  for(const beat of rhythm)drum=step(drum,beat);
  Drum.playing(ctx,play(drum,2));
  Drum.depart(ctx,play(drum,0));
  assert.deepEqual(calls.splice(0),[["drum",rhythm],["drum",rhythm,true],["go","drum",rhythm]]);
  for(const id of ["lane","stone"]){
    Signs.enter(ctx,id);
    Signs.depart(ctx,play(startJob(id),0));
    assert.deepEqual(calls.splice(0),[["go",id,0],["go",id,1]]);
  }
  for(const en of [false,true]){
    const story=play(startJob("tea"),Number(en));
    const actions={...ctx,en,t:bilingual(en)};
    Tea.playing(actions,story);
    Tea.changed(actions,afterBeat(story));
    const line=step(afterBeat(story),0);
    Tea.changed(actions,line);
    assert.deepEqual(calls.splice(0),[["stop"],["say",actions.t(cueFor(line).hint),en]]);
  }
  Bridge.arrive(ctx);
  SoundCard.depart(ctx);
  SoundCard.complete(ctx,{notes:[0,2,4]});
  for(const course of [0,1])IceIntro.depart(ctx,play(startJob("ice"),course));
  Stage.complete(ctx);
  assert.deepEqual(calls.splice(0),[["lens"],["walk"],["mix",[0,2,4]],["ice",0],["ice",1],["fx","gong",.12,.21,.34]]);
});
