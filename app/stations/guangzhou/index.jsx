"use client";

import { lanternTrail } from "../../station-ui/lantern-trail.mjs";
import { TravelStick } from "../../station-ui/TravelStick.jsx";
import { travelAction } from "../../station-ui/travel-controls.mjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Camera, Check, ChevronRight, CircleX, Footprints,
  Hand, Map as MapIcon, Moon, Settings2, Sun, Sunrise, Sunset, UsersRound, Volume2, VolumeX, X,
} from "lucide-react";
import { MarketArt } from "./arrival.mjs";
import { arrivals } from "../../station-ui/arrivals.mjs";
import { streetAudio } from "./audio.mjs";
import { MarketAssetError, startMarket } from "./walk.mjs";
import { daylight, PHASES } from "./light.mjs";
import { Blossom, Guide, StreetMap } from "./map";
import { StationArrival, StationHeader, useStationLanguage } from "../../station-ui/StationUI.jsx";
import "../../station-ui/station-ui.css";
import { TRAIL, distance } from "./navigation.mjs";
import { SAVE_KEY, SETTINGS_KEY, readLocal, saveLocal, play, restore, nextStop } from "./story.mjs";
import { Welcome, Kumquat, Bouquet, Vase, Scroll } from "./crafts";
import { Tea, Rubbing, LuckyPairs, LanternTrail } from "./pastimes";
import { Home, GuestRoom, Journal, Postcard } from "./keepsakes";
import { readCards, storeCard } from "./album.mjs";
import { Gift } from "./gift.jsx";
import {Party,JointBouquet,JointScroll,useCompanion} from "./party";
import "./guangzhou.css";
import "./games.css";
import { active, finished, guideTo, petals } from "./lamp.mjs";
import { wordsFor } from "./clues.mjs";
import { LampMark, Quest } from "./quest";
import "./quest.css";

const activities={westgate:Welcome,kumquat:Kumquat,flower:Bouquet,bouquet:Bouquet,scroll:Scroll,tea:Tea,
  print:Rubbing,blessing:LuckyPairs,orchid:Vase,crossing:LanternTrail,home:Home,book:Journal,
  portrait:Postcard,photo:Postcard,gift:Gift,party:Party,together:JointBouquet,compose:JointScroll};

const initialPose = {pos:[31,0],yaw:-Math.PI/2,near:"westgate"};
const momentIcon=[Sunrise,Sun,Sunset,Moon];
const translate=english => s => (english && s.split("|")[1]) || s.split("|")[0];
const labels={
  compose:"合写挥春|Shared scroll",party:"双人同游|Visit together",together:"合扎年花|Joint bouquet",guide:"花街图|Market map",book:"花街手账|Journal",settings:"游逛设置|Settings",
  gift:"花街赠礼|Gift exchange",photo:"新春留影|Postcard",time:"光影回放|Lighting",
};

function Sheet({kind,onClose,title,children,tr}) {
  const ref=useRef(null);
  useEffect(()=>{
    const dlg=ref.current;
    dlg.showModal();
    return ()=>dlg.close();
  },[]);
  return <dialog className={"gz-sheet gz-"+(kind==="compose"?"scroll":kind)+"-sheet"} aria-label={title}
    ref={ref} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{
      if(e.target===ref.current && !ref.current.firstElementChild.contains(e.target)) {
        const rect=ref.current.getBoundingClientRect();
        if(e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom)onClose();
      }
    }}>
    <div className="gz-sheet-body">
      <div className="gz-sheet-top"><h2><Blossom ink="#ac3428" size={25}/>{title}</h2>
        <button className="gz-round" onClick={onClose} aria-label={tr("关闭|Close")}><X/></button>
      </div>
      {children}
    </div>
  </dialog>;
}
function Thumbstick({engine,tr}) {
  return <TravelStick className="gz-stick" tr={tr}
    onMove={(right, forward) => engine.stick(right, forward)} />;
}

export default function Guangzhou({en=false,onLanguage,clockOffset=0,mute=false,onMute,close,still=false,low=false,roomEndpoint,visitor=false,invitation}) {
  const saveKey=visitor?SAVE_KEY+"-visitor":SAVE_KEY;
  const optionsKey=visitor?SETTINGS_KEY+"-visitor":SETTINGS_KEY;
  const [base]=useState({en,mute,still,low});
  const canvas=useRef(null), api=useRef({}), timer=useRef(null), profile=useRef(restore(null));
  const [zone,setZone]=useState(null),[pose,setPose]=useState(initialPose);
  const [panel,setPanel]=useState(null),[failed,setFailed]=useState(false);
  const [entered,setEntered]=useState(false);
  useEffect(()=>{
    if(!zone||failed)return;
    const t=setTimeout(()=>setEntered(true),620);
    return ()=>clearTimeout(t);
  },[zone,failed]);
  const [progress,setProgress]=useState(0),[generation,reload]=useState(0);
  const [game,setGame]=useState(()=>restore(null)),[notice,tell]=useState("");
  const [opt,setOpt]=useState({en,mute,still,low}),[phase,choosePhase]=useState(null);
  const [clock,readClock]=useState({phase:1,clock:""});
  const [runtime,setEngine]=useState(null),commandRef=useRef(null),[cards,setCards]=useState([]);
  const returnTo=useRef(null),roomView=useRef(null);
  const [celebrating,celebrate]=useState(false);
  const [invited,setInvite]=useState(null);
  const [language,setLanguage]=useStationLanguage(en,onLanguage,en);
  const english=onLanguage?language:opt.en;
  const tr=useMemo(()=>translate(english),[english]);
  function switchLanguage(value){setLanguage(value);if(!onLanguage)options({en:value});}
  const announce=useCallback(text=>{
    clearTimeout(timer.current);
    tell(text);
    timer.current=setTimeout(()=>tell(""),3000);
  },[]);
  const apply=useCallback(event=>{
    const next=play(profile.current,event);
    if(next===profile.current)return false;
    if(event.type==="lantern")celebrate(finished(next.lamp));
    profile.current=next;
    api.current.paint?.(next,roomView.current??next.home);
    setGame(next);
    if(!saveLocal(saveKey,next))announce("暂时只能保留本次游玩进度|Saving is unavailable this session");
    return true;
  },[announce,saveKey]);
  const team=useCompanion(roomEndpoint,runtime,visitor,invitation,apply);
  const partner=team.lost?null:team.room?.partner;
  const house=partner&&team.room.house;
  const visiting=invited&&invited.ticket===house?.ticket?invited.layout:null;
  const playing=!visiting&&active(game.lamp);
  useEffect(()=>{
    roomView.current=visiting;
    runtime?.paint(profile.current,visiting??profile.current.home);
  },[runtime,visiting]);
  const open=useCallback(id=>{
    api.current.sound?.("open");
    api.current.block?.(true);
    setPanel(id);
  },[]);
  function dismiss(){
    api.current.frame?.(null);
    api.current.paint?.(profile.current,roomView.current??profile.current.home);
    api.current.block?.(false);
    setPanel(null);
  }
  const go=id=>{
    dismiss();
    const target=zone.spots.find(p=>p.id===id);
    if(target && (!active(profile.current.lamp)||visiting) && distance(api.current.pose().pos,target.pos)<.7){api.current.cancelWalk();open(id);return;}
    if(!api.current.go(id))announce("换个位置，再试一次|Move a step and try again");
  };
  function visit(accept){
    setInvite(accept?house:null);
    if(accept&&pose.near!=="home")go("home");
    else dismiss();
  }
  function options(change) {
    const next={...opt,...change};
    setOpt(next);
    saveLocal(optionsKey,next);
    api.current.audio?.configure(next);
    if("mute" in change)onMute?.(change.mute);
    if("still" in change)api.current.still?.(change.still);
    if("low" in change){
      returnTo.current={pose:api.current.pose(),phase};
      dismiss();setEntered(false);setZone(null);setEngine(null);setProgress(0);reload(v=>v+1);
    }
  }
  function replay(next){
    choosePhase(next);
    api.current.setPhase?.(next);
  }
  useEffect(()=>{
    const tick=()=>readClock(daylight(runtime?.clock?.()??new Date(),phase));
    tick();
    const id=setInterval(tick,15000);
    return ()=>clearInterval(id);
  },[phase,runtime]);
  useEffect(()=>{
    const abort=new AbortController(), signal=abort.signal;
    const engine={};
    api.current=engine;
    const settings=readLocal(optionsKey);
    const saved={
      en:onLanguage?base.en:typeof settings?.en==="boolean"?settings.en:base.en,
      mute:base.mute||settings?.mute===true,
      low:settings?.low??(base.low||matchMedia("(max-width: 700px)").matches),
      still:base.still||(settings?.still??matchMedia("(prefers-reduced-motion: reduce)").matches),
      music:settings?.music!==false,fxVolume:settings?.fxVolume??.57,musicVolume:settings?.musicVolume??.26,
    };
    engine.audio=streetAudio(signal,saved);
    engine.sound=engine.audio.sound;
    const fail=err=>{
      if(signal.aborted)return;
      console.warn("Guangzhou",err);
      setEntered(false);setEngine(null);setPanel(null);
      setFailed(err instanceof MarketAssetError?"asset":"renderer");
    };
    startMarket({
      canvas:canvas.current,signal,api:engine,progress:setProgress,
      onReady(data){
        const current=restore(readLocal(saveKey));
        profile.current=current;engine.paint(current);setGame(current);
        setOpt(saved);engine.still(saved.still);
        if(returnTo.current){
          engine.resume(returnTo.current.pose);engine.setPhase(returnTo.current.phase);
          returnTo.current=null;
        }
        setEngine(engine);setZone(data);
        void readCards(visitor).then(list=>{if(!signal.aborted)setCards(list);});
      },
      onPose:setPose,onFail:fail,low:saved.low,
      onInteract(id,shortcut){
        if(!commandRef.current?.(id,shortcut)&&id)open(id);
      },
      onPick(pos){
        const s=profile.current;
        if(!s.trail||active(s.lamp))return;
        const slip=TRAIL.find(p=>!s.petals.includes(p.id)&&distance(p.pos,pos)<1.25);
        if(slip && apply({type:"petal",id:slip.id})){
          engine.sound(profile.current.trail?"slip":"complete");
          announce(profile.current.trail?slip.name:"三枚花笺集齐了！|Kapok trail complete!");
        }
      },
    }).catch(fail);
    return ()=>{abort.abort();clearTimeout(timer.current);};
  },[generation,base,apply,announce,open,visitor,invitation,saveKey,optionsKey]);
  useEffect(()=>{
    const listener=e=>{
      if(!zone||failed||panel||!entered)return;
      travelAction(e,{
        map:()=>open("guide"),journal:()=>open("book"),photo:()=>open("photo"),
        interact:()=>api.current.interact(),
        back:()=>{
          if(pose.destination)api.current.cancelWalk();
          else if(celebrating)celebrate(false);
          else if(playing)apply({type:"lantern",action:"pause",step:game.lamp.stage});
          else close?.();
        },
      });
    };
    addEventListener("keydown",listener);
    return ()=>removeEventListener("keydown",listener);
  },[zone,failed,panel,open,entered,pose.destination,celebrating,playing,apply,game.lamp.stage,close]);
  const lampStops=useMemo(()=>Object.fromEntries((zone?.spots||[]).map(s=>[s.id,s])),[zone]);
  const target=id=>zone?.spots.find(p=>p.id===id)??TRAIL.find(p=>p.id===id);
  const p=target(pose.near),going=pose.destination==="companion"?{name:"会合中|Meeting up"}:pose.destination==="floor"?{name:"步行中|Walking"}:target(pose.destination),suggested=target(playing?guideTo(game.lamp):nextStop(game));
  const Sky=momentIcon[clock.phase];
  function finish(event,title) {
    if(apply(event)) {
      api.current.sound?.("complete");
      dismiss();announce(title);
    }
  }
  async function store(card){
    const ok=await storeCard(card,visitor);
    setCards(list=>[card,...list.filter(c=>c.id!==card.id)]);
    apply({type:"photo",id:card.id,frame:card.frame});
    return ok;
  }
  const Activity=panel==="home"&&visiting?GuestRoom:activities[panel];
  const content={zone,pose,game,partner,team,visiting,visit,apply,go,open,tr,dismiss,announce,phase,replay,api:runtime,
    finish,store,cards,clock,id:panel,from:panel};
  return <div className={"gz-station"+(opt.still?" gz-still":"")} lang={english?"en":"zh-CN"}>
    <canvas key={generation} className="gz-view" ref={canvas} aria-label={tr("越秀花市步行街，W/↑ 前进，S/↓ 后退，A/D 平移，左右键转身|Yuexiu market. W/up forward, S/down back, A/D strafe, left/right turn")}/>
    {!zone||failed?<StationArrival {...arrivals.guangzhou} tr={tr} onBack={close} progress={Math.floor(progress*100)}
      error={failed==="asset"?"未能载入，请检查网络。|Couldn’t load the street. Check your connection and retry.":failed?"花街没能打开，请确认浏览器已启用 WebGL 2。|Could not open the street. Check WebGL 2.":null}
      onRetry={()=>{setFailed(false);setZone(null);setProgress(0);reload(v=>v+1);}}/>:<>
      <div className="gz-shade"/>
      {!panel&&<StationHeader city="广州 · 越秀|Guangzhou · Yuexiu" place={p?.name||"迎春花市|Flower Market"}
        tr={tr} en={english} onLanguage={switchLanguage} onBack={close} onTime={()=>open("time")} clockOffset={clockOffset}
        replay={phase!==null} replayTime={phase!==null?tr(PHASES[phase]):null}
        lanterns={lanternTrail("guangzhou",lampStops,pose.near,
          id=>{if(!api.current.go(id))announce("换个位置，再试一次|Move a step and try again");},
          {moving:!!pose.destination,stop:()=>api.current.cancelWalk()})}
        task={playing
          ? {kind:"main",title:suggested?.name||"找回木棉灯瓣|Find the kapok petals",
              progress:petals(game.lamp)+"/5",onClick:()=>open("guide")}
          : {kind:game.trail?"side":"main",title:game.trail?"寻找木棉花笺|Find kapok slips":suggested?.name||"继续行花街|Explore the market",
              progress:game.trail?game.petals.length+"/3":game.seals.length+"/"+zone.spots.length,onClick:()=>open("guide")}}
        actions={[
          {id:"map",run:()=>open("guide")},{id:"book",run:()=>open("book"),badge:game.seals.length>0},{id:"photo",run:()=>open("photo")},
          roomEndpoint?{id:"party",icon:UsersRound,label:"双人同游|Visit together",run:()=>open("party"),badge:!!team.room}:null,
          {id:opt.mute?"mute":"sound",run:()=>options({mute:!opt.mute})},{id:"settings",run:()=>open("settings")}
        ]}/>}
      {!panel&&<>
        <button className="gz-mini" aria-label={tr("查看地图|View map")} onClick={()=>open("guide")}>
          <StreetMap {...content} small route={pose.route} selected={pose.destination}/><span>N</span>
        </button>
        <div className="gz-help"><span>W A S D</span>{tr("行走|Walk")}<i/> <Hand/>{tr("拖动环顾|Drag to look")}</div>
        <Thumbstick engine={runtime} tr={tr}/>
        {team.room&&!going&&<button className="gz-with gz-glass" onClick={()=>open("party")}>
          <UsersRound/>{team.lost?tr("重连中|Reconnecting"):team.room.incoming?tr("同伴送礼|Gift waiting"):visiting?tr("串门中|Visiting"):house?tr("同伴邀你串门|Home invite"):partner?tr("同伴|Friend")+" · "+Math.ceil(distance(pose.pos,partner.pos))+" m":tr("等同伴|Waiting")}
        </button>}
        {visitor&&invitation&&!team.room&&!going&&<button className="gz-with gz-glass" onClick={()=>open("party")}><UsersRound/>{tr("查看同游邀请|View invitation")}</button>}
        {playing?<Quest {...content} commandRef={commandRef} going={going}/>:<>
        {celebrating&&!visiting&&<button className="gz-celebration" onClick={()=>celebrate(false)}>
          <LampMark q={game.lamp} tr={tr}/>
          <span><strong>{tr("木棉灯亮了|Home at last")}</strong>{wordsFor(game.lamp,tr).clue}</span><X/>
        </button>}
        {game.lamp.paused&&!visiting&&<button className="gz-glass gz-resume" onClick={()=>apply({type:"lantern",action:"pause",step:game.lamp.stage})}>
          <LampMark q={game.lamp} tr={tr}/>{tr("继续解灯谜|Resume quest")}
        </button>}
        <div className="gz-dock">
          {going?<button className="gz-glass gz-walk" onClick={()=>api.current.cancelWalk()}>
            <Footprints/>{tr(going.name)} · {Math.ceil(pose.remaining)} m <CircleX/></button>:
            p?<button className="gz-act" onClick={()=>open(p.id)}>
              <Blossom ink="#ffe0a5" size={24}/>{p.id==="westgate"?tr("行花街|Walk the market"):p.id==="home"&&visiting?tr("同伴的客厅|Their room"):tr(p.name)}<ChevronRight/>
            </button>:<button className="gz-glass gz-walk" onClick={()=>go(suggested.id)}>
              <Footprints/>{tr(suggested.name)}<ArrowRight/></button>}
        </div>
        {game.trail&&<div className="gz-hunt">
          <strong>{tr("木棉花笺|Kapok slips")} {game.petals.length}/3</strong>
          {TRAIL.map(s=><button key={s.id} disabled={game.petals.includes(s.id)}
            onClick={()=>api.current.go(s.id)}>{game.petals.includes(s.id)?<Check/>:null}{tr(s.name)}</button>)}
        </div>}
        </>}
      </>}
      {panel&&<Sheet key={panel} kind={panel} title={tr(labels[panel]??target(panel)?.name)} onClose={dismiss} tr={tr}>
        {panel==="guide"&&<Guide {...content}/>}
        {Activity&&<Activity {...content}/>}
        {panel==="time"&&<div className="gz-controls">
          <button aria-pressed={phase===null} onClick={()=>replay(null)}>{tr("跟随北京时间|Beijing time")} · {clock.clock}</button>
          <div className="gz-choices">{PHASES.map((label,i)=>{
            const Icon=momentIcon[i];
            return <button key={label} aria-pressed={phase===i} onClick={()=>replay(i)}><Icon/>{tr(label)}</button>;
          })}</div>
          <button className="gz-solid" onClick={dismiss}>{tr("回到花街|Back to the street")}</button>
        </div>}
        {panel==="settings"&&<div className="gz-controls">
          {roomEndpoint&&<button onClick={()=>open("party")}><UsersRound/>{tr("双人同游|Visit together")}</button>}
          <button onClick={()=>switchLanguage(!english)}>{english?"简体中文":"English"}</button>
          <button aria-pressed={!opt.mute} onClick={()=>options({mute:!opt.mute})}>{opt.mute?<VolumeX/>:<Volume2/>}{tr("声音|Sound")} · {opt.mute?tr("关|Off"):tr("开|On")}</button>
          <button aria-pressed={opt.music} onClick={()=>options({music:!opt.music})}>{tr("花街小调|Market melody")} · {opt.music?tr("开|On"):tr("关|Off")}</button>
          {[["musicVolume","乐曲|Music"],["fxVolume","音效|Effects"]].map(([k,label])=>
            <label key={k} className="gz-volume">{tr(label)}
              <input type="range" min="0" max="100" value={Math.round(opt[k]*100)} disabled={opt.mute||(k==="musicVolume"&&!opt.music)}
                onChange={e=>options({[k]:Number(e.target.value)/100})}/>
              <span>{Math.round(opt[k]*100)}%</span>
            </label>)}
          <button aria-pressed={opt.low} onClick={()=>options({low:!opt.low})}>
            {tr("省电画质|Lower detail")} · {tr("切换时重新载入|Reload scene")}</button>
          <button aria-pressed={opt.still} onClick={()=>options({still:!opt.still})}>{tr("减少动态效果|Reduce motion")}</button>
          <p>{tr("点地面行走，W/↑ 前进、S/↓ 后退、A/D 平移，左右键转身。拖动环顾，E 互动，M 地图，J 手账，P 拍照，Esc 返回。|Tap to walk. W/up forward, S/down back, A/D strafe, left/right turn. Drag to look. E interact, M map, J journal, P photo, Esc back.")}</p>
        </div>}
      </Sheet>}
      {notice&&<output role="status" className="gz-toast">{tr(notice)}</output>}
    </>}
    {(!entered||!zone||failed)&&<MarketArt en={tr("zh|en")==="en"} ready={!!zone&&!failed}/>}
  </div>;
}
