"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { tour } from "./tour.mjs";
import { bind } from "./input.mjs";
import { postcard } from "./postcard.mjs";
import { views } from "./play.mjs";
import { lighting, times } from "./light.mjs";
import { text } from "./stops.mjs";
import { Crystal, Icon } from "./Art.jsx";
import { Header, Walk, Sheet, Clock } from "./Controls.jsx";
import { Atlas } from "./Atlas.jsx";
import { Journal } from "./Journal.jsx";
import { Round } from "./Round.jsx";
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

function Park({engine,data,options,update,onClose}) {
  const {game,display,plan}=engine;
  const {en,mode}=options;
  const {round:s}=data;
  const [panel,show]=useState(""), [notice,announce]=useState("");
  const [album,selectAlbum]=useState(false);
  const [latest,remember]=useState("");
  const timer=useRef(null);
  const tr=pair=>text(pair,en);
  const time=lighting(data.now,mode);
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
  return <div className="hb-overlay" lang={en?"en":"zh-CN"} data-still={options.still}>
    <Header {...{s,tr,mode,time,open,shot,back,onClose}}/>
    {!s ? <Walk {...{data,game,tr,plan,open,make}} start={game.begin}/> :
      <Round key={s.id} {...{s,tr,shot,make,celebrate}} book={data.book} photos={data.photos} doIt={game.change}
        spray={()=>game.begin("frost")} again={()=>game.begin(s.id)} leave={game.leave}
        read={()=>open("book",["wheel","finale","frost","fish","gift","moon"].includes(s.id))}/>}
    {!panel && !notice && data.message && <div role="status" className="hb-notice">
      <Icon name="spark" size={18}/>{tr(data.message.text)}{data.message.gain>0 && <b>+{data.message.gain} XP</b>}
    </div>}
    {notice && !panel && <div role="status" className="hb-notice"><Icon name="snow" size={16}/>{notice}</div>}
    {panel && <Sheet {...{panel,tr,close}}>
      {panel==="clock" && <Clock {...{tr,mode,set}} time={time.time}/>}
      {panel==="map" && <Atlas {...{tr,data,plan,go,jump}}/>}
      {panel==="book" && <Journal {...{tr,data,en,make,play,celebrate}} follow={id=>{close();game.leave();game.follow(id);}} latest={latest} showPhotos={album} canLeave={!s || s.done}/>}
      {notice && <p role="status" className="hb-message">{notice}</p>}
    </Sheet>}
  </div>;
}

export default function Harbin({still,low,mute,en,onClose}) {
  const canvas=useRef(null);
  const [engine,setEngine]=useState(null),[data,inform]=useState(null);
  const [options,update]=useState(null),[failed,fail]=useState(false),[attempt,retry]=useState(0);
  const english=options?.en??en;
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
      const settings=preferences({still,low,mute,en});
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
  },[attempt,still,low,mute,en]);
  return <div className="hb-world">
    <canvas key={attempt} ref={canvas} className="hb-view" aria-label={text("哈尔滨冰雪世界|Harbin ice park",english)}/>
    {failed || !engine || !data ? <div className="hb-loading" role="status">
      <Crystal/>
      <h1>{text("哈尔滨|Harbin",english)}</h1>
      {failed?<><p>{text("冰城未能载入，请检查网络及浏览器的 3D 支持。|Check the connection and WebGL support.",english)}</p>
        <button onClick={()=>{setEngine(null);fail(false);retry(n=>n+1);}}>{text("重试|Retry",english)}</button></>:
        <p>{text("正在点亮冰城…|Lighting the ice park…",english)}</p>}
    </div> : <Park {...{engine,data,options,update,onClose}}/>}
  </div>;
}
