"use client";

import { lanternTrail } from "../../station-ui/lantern-trail.mjs";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { tour } from "./tour.mjs";
import { bind } from "./input.mjs";
import { postcard } from "./postcard.mjs";
import { views } from "./play.mjs";
import { lighting, times } from "./light.mjs";
import { text } from "./stops.mjs";
import { Icon } from "./Art.jsx";
import { StationHeader, StationArrival } from "../../station-ui/StationUI.jsx";
import { objective, recovered, threads } from "./quest.mjs";
import { STOPS } from "./stops.mjs";
import { Walk, Sheet, Clock, Help } from "./Controls.jsx";
import { Atlas } from "./Atlas.jsx";
import { Journal } from "./Journal.jsx";
import { Round } from "./Round.jsx";
import "../../station-ui/station-ui.css";
import "./harbin.css";

const preferenceKey="nian.harbin.preferences.v1";
function preferences(override) {
  let prefs={};
  try { prefs=JSON.parse(localStorage.getItem(preferenceKey)) || {}; } catch { /* session only */ }
  const setting=(k,fallback)=>typeof override[k]==="boolean"?override[k]:
    typeof prefs[k]==="boolean"?prefs[k]:fallback;
  const volume=(k,fallback)=>Number.isFinite(prefs[k]) && prefs[k]>=0 && prefs[k]<=1 ? prefs[k] : fallback;
  return {
    en:setting("en",false),still:setting("still",matchMedia("(prefers-reduced-motion: reduce)").matches),
    low:setting("low",matchMedia("(pointer: coarse)").matches),mute:setting("mute",false),
    effects:volume("effects",.72),music:volume("music",.32),mode:0,
  };
}

function Park({engine,data,options,update,en,onLanguage,onMute,onClose,clockOffset}) {
  const {game,display,plan}=engine;
  const {mode}=options;
  const {round:s}=data;
  const [panel,show]=useState(""), [notice,announce]=useState("");
  const [album,selectAlbum]=useState(false);
  const [latest,remember]=useState("");
  const timer=useRef(null);
  const tr=pair=>text(pair,en);
  const time=lighting(data.now+clockOffset,mode);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  function tell(message) {
    clearTimeout(timer.current);
    announce(message);
    timer.current=setTimeout(()=>announce(""),2000);
  }
  function set(key,value) {
    const next={...options,[key]:value};
    game.options[key]=value;
    update(next);
    if(key==="mute")onMute?.(value);
    if(!next.mute)game.audio.resume();
    game.audio.setLevels();
    try { localStorage.setItem(preferenceKey,JSON.stringify({...next,mode:0})); } catch { /* session only */ }
    if(key==="mode") {close();tell(value?tr("回放|Preview")+" · "+tr(times[value]):tr("已回到此刻|Back to live time"));}
  }
  function close() {game.paused=false;show("");}
  function open(target,photos=false) {
    game.audio.resume();
    game.paused=true;
    selectAlbum(photos);
    show(target);
  }
  function back() {
    if(panel) close();
    else if(game.round) game.leave();
    else if(game.pathActive) game.stop();
    else if(onClose)onClose();
  }
  function go(id) {close();game.go(id);}
  function jump(id) {close();game.jump(id);}
  function make() {
    close();
    game.leave();
    game.begin("gift");
  }
  function celebrate() {
    close();game.leave();game.begin("finale");
  }
  function shot() {
    const r=game.round;
    let name="walk";
    if (r) {
      if(r.id==="wheel" && r.height>=.62 && !r.done) name=r.portrait?"portrait":views[r.focus];
      else if(r.id==="fish" && !r.done) {
        if(!r.ram && Math.abs(r.angle)>.085){game.change("photo");return;}
        name=r.ram?"ram":"fish";
      } else if(r.id==="frost" && r.mist>=.15) name="frost";
      else if(r.id==="finale" && r.done) name="finale";
      else if(r.id==="moon" && r.done) name="moon";
      else if(r.id==="gift") name="gift";
      else return;
    }
    game.audio.resume();
    try {
      const image=display.photo(name==="finale"?canvas=>postcard(canvas,r,tr):null);
      game.photo(name,image);
      remember(name);
      if(r)game.change("photo");
      if(name==="finale")open("book",true);
      else if(!r?.returnToPark)tell(tr("已收进手账相册|Added to journal"));
    } catch {
      tell(tr("拍照失败，请再试一次|Try the photo again"));
    }
  }
  const shortcut=useEffectEvent(key=>{
    if(key==="back")back();
    if(key==="shot")shot();
    if(key==="map")open("map");
    if(key==="book")open("book");
  });
  useEffect(()=>{
    const ac=new AbortController();
    bind(engine.canvas,game,display,ac.signal,{
      back:()=>shortcut("back"),shot:()=>shortcut("shot"),map:()=>shortcut("map"),book:()=>shortcut("book")
    });
    return ()=>ac.abort();
  },[engine,game,display]);
  function play(notes) {
    if (options.mute || !options.effects) {tell(tr("当前音效已关闭|Sound effects are off"));return;}
    game.audio.melody(notes);
  }
  const target=objective(data.book), clue=threads.find(item=>item.id===target);
  const task=target?{kind:"main",title:target==="gate"?"提灯找回三片月光|Light a lantern to find the moon":target==="tree"?"回主塔，送月光上天|Return to the tower":data.book.found.includes(target)?clue?.task:clue?.riddle,
    progress:recovered(data.book).length+"/3",onClick:()=>open("book")}:
    {kind:"side",title:"收集冰城年俗印记|Collect Harbin keepsakes",progress:data.book.done.length+"/11",onClick:()=>open("book")};
  const location=s?.id==="moon"?"月光归位|Restore moon":s?.id==="frost"?"泼水成冰|Frozen spray":s?.id==="finale"?"冰城亮灯礼|Light show":s?.id==="gift"?"松江冰灯|Ice lantern":STOPS[s?.id||data.near]?.name||"冰雪世界|Ice and Snow World";
  const actions=[
    !s&&{id:"map",run:()=>open("map")},
    {id:"book",run:()=>open("book"),badge:data.book.done.length>0},
    !s&&{id:"photo",run:shot},
    {id:options.mute?"mute":"sound",run:()=>set("mute",!options.mute)},
    {id:"settings",run:()=>open("settings")}
  ];
  return <div className="hb-overlay" lang={en?"en":"zh-CN"} data-still={options.still}>
    <StationHeader lanterns={!s&&!panel&&lanternTrail("harbin",STOPS,data.near,go,{
      jump,moving:!!data.destination,stop:()=>game.stop()})}
      city="哈尔滨|Harbin" place={location} tr={tr} en={en} onLanguage={onLanguage} onBack={s||onClose?back:undefined} onTime={()=>open("clock")} replay={!!mode||s?.id==="moon"||s?.id==="finale"} replayTime={s?.id==="moon"||s?.id==="finale"?tr("灯夜|Night"):mode?tr(times[mode]):undefined} clockOffset={clockOffset} task={task} actions={actions}/>
    {!s ? <Walk {...{data,game,tr,plan,open,make}} start={game.begin} unifiedHeader/> :
      <Round key={s.id} {...{s,tr,shot,make,celebrate}} book={data.book} photos={data.photos} doIt={game.change}
        spray={()=>game.begin("frost")} again={()=>game.begin(s.id)} leave={game.leave}
        read={()=>open("book",["wheel","finale","frost","fish","gift","moon"].includes(s.id))}/>}
    {!panel && !notice && data.message && <div role="status" className="hb-notice">
      <Icon name="spark" size={18}/>{tr(data.message.text)}{data.message.gain>0 && <b>+{data.message.gain} XP</b>}
    </div>}
    {notice && !panel && <div role="status" className="hb-notice"><Icon name="snow" size={16}/>{notice}</div>}
    {panel && <Sheet {...{panel,tr,close}}>
      {panel==="clock" && <Clock {...{tr,mode,set}} time={time.time}/>}
      {panel==="settings" && <div className="hb-phases">
        <p>{tr("声音与光影|Sound and lighting")}</p>
        <div className="hb-row">
          <button aria-pressed={options.mute} onClick={()=>set("mute",!options.mute)}><Icon name={options.mute?"check":"audio"}/>{tr("静音|Mute")}</button>
          <button aria-pressed={options.still} onClick={()=>set("still",!options.still)}>{tr("减弱动态|Reduce motion")}</button>
          <button aria-pressed={options.low} onClick={()=>set("low",!options.low)}>{tr("轻量画质|Light graphics")}</button>
          <button onClick={()=>show("clock")}>{tr("切换光影|Change lighting")}</button>
        </div>
        {["effects","music"].map((key,i)=><label key={key}>{tr(i?"音乐|Music":"环境声|Ambience")}<input type="range" min="0" max="1" step=".05" value={options[key]} onChange={e=>set(key,Number(e.target.value))}/></label>)}
        <Help tr={tr}/>
      </div>}
      {panel==="map" && <Atlas {...{tr,data,plan,go,jump}}/>}
      {panel==="book" && <Journal {...{tr,data,en,make,play,celebrate}} follow={id=>{close();game.leave();game.follow(id);}} latest={latest} showPhotos={album} canLeave={!s || s.done}/>}
      {notice && <p role="status" className="hb-message">{notice}</p>}
    </Sheet>}
  </div>;
}

export default function Harbin({still,low,mute,en,onLanguage,onMute,onClose,clockOffset=0}) {
  const canvas=useRef(null);
  const [engine,setEngine]=useState(null),[data,inform]=useState(null);
  const [options,update]=useState(null),[failed,fail]=useState(false),[attempt,retry]=useState(0);
  const controlled=typeof en==="boolean"&&typeof onLanguage==="function";
  const english=controlled?en:options?.en??en??false;
  // The engine, round, camera and journal survive a locale or preference update.
  const input=useRef({still,low,mute,en});
  input.current={still,low,mute,en};
  function language(value) {
    if(typeof onLanguage==="function")onLanguage(value);
    else update(prev=>prev?{...prev,en:value}:prev);
    if(!controlled) {
      if(engine)engine.game.options.en=value;
      try{const stored=JSON.parse(localStorage.getItem(preferenceKey)||"{}");localStorage.setItem(preferenceKey,JSON.stringify({...stored,en:value}));}catch{}
    }
  }
  useEffect(()=>{
    if(!engine)return;
    for(const [k,v] of Object.entries({still,low,mute,en}))if(typeof v==="boolean")engine.game.options[k]=v;
    if(clockOffset!==undefined)engine.game.options.clockOffset=clockOffset;
    engine.game.audio.setLevels();
    update(prev=>prev?{...prev,...Object.fromEntries(Object.entries({still,low,mute,en}).filter(([,v])=>typeof v==="boolean"))}:prev);
  },[engine,still,low,mute,en,clockOffset]);
  useEffect(()=>{
    const ac=new AbortController(), {signal}=ac;
    const el=canvas.current;
    function error(e) {
      if(signal.aborted) return;
      console.error("Harbin",e);
      ac.abort();
      fail(true);
    }
    async function start() {
      const settings=preferences(input.current);
      settings.clockOffset=clockOffset;
      update({...settings});
      const {initView,loadPark}=await import("./view.mjs");
      if(signal.aborted)return;
      const assets=await loadPark(signal);
      if(signal.aborted)return;
      const game=tour(assets.plan,settings,inform);
      const display=initView(el,assets,signal,game);
      el.addEventListener("webglcontextlost",error,{signal});
      setEngine({game,display,canvas:el,plan:assets.plan});
    }
    start().catch(error);
    return ()=>ac.abort();
  },[attempt]);
  return <div className="hb-world">
    <canvas key={attempt} ref={canvas} className="hb-view" aria-label={text("哈尔滨冰雪世界|Harbin ice park",english)}/>
    {failed || !engine || !data ? <StationArrival city="哈尔滨|Harbin" region="黑龙江 · 冰雪之城|Heilongjiang · Ice city" title="冰城寻月|Moonlight over the ice" subtitle="走进冰灯与雪花，拾回三片月光。|Walk among ice lanterns and snowflakes, and gather three shards of moonlight."
      art="/places/harbin/arrival.jpg" tr={pair=>text(pair,english)} onBack={onClose}
      error={failed?"冰城未能载入，请检查网络及浏览器的 3D 支持。|Check the connection and WebGL support.":null}
      onRetry={()=>{setEngine(null);fail(false);retry(n=>n+1);}}/>
      : <Park {...{engine,data,options,update,onClose,onMute,clockOffset}} en={english} onLanguage={language}/>}
  </div>;
}
