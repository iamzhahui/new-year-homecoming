"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Camera, Check, ChevronRight, CircleX, Footprints,
  Hand, Map as MapIcon, Moon, Settings2, Sun, Sunrise, Sunset, UsersRound, Volume2, VolumeX, X,
} from "lucide-react";
import { streetAudio } from "./audio.mjs";
import { startMarket } from "./walk.mjs";
import { daylight, PHASES } from "./light.mjs";
import { Blossom, Guide, StreetMap } from "./map";
import { TRAIL, distance } from "./navigation.mjs";
import { SAVE_KEY, SETTINGS_KEY, readLocal, saveLocal, play, restore, nextStop } from "./story.mjs";
import { Welcome, Kumquat, Bouquet, Vase, Scroll, Result } from "./crafts";
import { Tea, Rubbing, LuckyPairs, LanternTrail } from "./pastimes";
import { Home, GuestRoom, Journal, Postcard } from "./keepsakes";
import { readCards, storeCard } from "./album.mjs";
import { Gift } from "./gift.jsx";
import {Party,JointBouquet,JointScroll,useCompanion} from "./party";
import "./guangzhou.css";
import "./games.css";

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
  const pointer=useRef(null),nub=useRef(null);
  function update(e){
    if(e.pointerId!==pointer.current)return;
    const r=e.currentTarget.getBoundingClientRect();
    const x=e.clientX-(r.x+r.width/2), y=e.clientY-(r.y+r.height/2);
    const len=Math.hypot(x,y), limit=r.width*.31, factor=Math.max(len,limit);
    engine.stick(len<5?0:x/factor,len<5?0:y/factor);
    nub.current.style.transform=`translate(${x/factor*limit}px,${y/factor*limit}px)`;
  }
  function end(e){
    if(e.pointerId!==pointer.current)return;
    engine.stick(0,0); pointer.current=null; nub.current.style.transform="none";
  }
  return <div className="gz-stick" aria-label={tr("拖动摇杆行走|Drag joystick to walk")} role="group"
    onPointerDown={e=>{
      if(pointer.current!=null)return;
      pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);update(e);
    }} onPointerMove={update} onLostPointerCapture={end} onPointerCancel={end} onPointerUp={end}>
    <div className="gz-stick-nub" ref={nub}/>
  </div>;
}

export default function Guangzhou({en=false,mute=false,onMute,close,still=false,low=false,roomEndpoint,visitor=false,invitation}) {
  const saveKey=visitor?SAVE_KEY+"-visitor":SAVE_KEY;
  const optionsKey=visitor?SETTINGS_KEY+"-visitor":SETTINGS_KEY;
  const [base]=useState({en,mute,still,low});
  const canvas=useRef(null), api=useRef({}), timer=useRef(null), profile=useRef(restore(null));
  const [zone,setZone]=useState(null),[pose,setPose]=useState(initialPose);
  const [panel,setPanel]=useState(null),[failed,setFailed]=useState(false);
  const [progress,setProgress]=useState(0),[generation,reload]=useState(0);
  const [game,setGame]=useState(()=>restore(null)),[notice,tell]=useState("");
  const [opt,setOpt]=useState({en,mute,still,low}),[phase,choosePhase]=useState(null);
  const [clock,readClock]=useState({phase:1,clock:""});
  const [runtime,setEngine]=useState(null),[result,setResult]=useState(null),[cards,setCards]=useState([]);
  const returnTo=useRef(null),roomView=useRef(null);
  const [invited,setInvite]=useState(null);
  const tr=useMemo(()=>translate(opt.en),[opt.en]);
  const announce=useCallback(text=>{
    clearTimeout(timer.current);
    tell(text);
    timer.current=setTimeout(()=>tell(""),3000);
  },[]);
  const apply=useCallback(event=>{
    const next=play(profile.current,event);
    if(next===profile.current)return false;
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
  useEffect(()=>{
    roomView.current=visiting;
    runtime?.paint(profile.current,visiting??profile.current.home);
  },[runtime,visiting]);
  const open=useCallback(id=>{
    api.current.sound?.("open");
    api.current.block?.(true);
    setResult(null);setPanel(id);
  },[]);
  function dismiss(){
    api.current.frame?.(null);
    api.current.paint?.(profile.current,roomView.current??profile.current.home);
    api.current.block?.(false);
    setResult(null);setPanel(null);
  }
  const go=id=>{
    dismiss();
    const target=zone.spots.find(p=>p.id===id);
    if(target && distance(api.current.pose().pos,target.pos)<.7){api.current.cancelWalk();open(id);return;}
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
      dismiss();setZone(null);setEngine(null);setProgress(0);reload(v=>v+1);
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
      en:typeof settings?.en==="boolean"?settings.en:base.en,
      mute:base.mute||settings?.mute===true,
      low:settings?.low??(base.low||matchMedia("(max-width: 700px)").matches),
      still:base.still||(settings?.still??matchMedia("(prefers-reduced-motion: reduce)").matches),
      music:settings?.music!==false,fxVolume:settings?.fxVolume??.57,musicVolume:settings?.musicVolume??.26,
    };
    engine.audio=streetAudio(signal,saved);
    engine.sound=engine.audio.sound;
    const fail=err=>{if(!signal.aborted){console.warn("Guangzhou",err);setFailed(true);}};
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
        if(visitor&&invitation&&generation===0){engine.block(true);setPanel("party");}
        void readCards(visitor).then(list=>{if(!signal.aborted)setCards(list);});
      },
      onPose:setPose,onInteract:open,onFail:fail,low:saved.low,
      onPick(pos){
        const s=profile.current;
        if(!s.trail)return;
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
      if(!zone||panel||e.repeat ||e.metaKey||e.ctrlKey||e.altKey)return;
      const shortcut={KeyM:"guide",KeyJ:"book",KeyP:"photo"}[e.code];
      if(shortcut){e.preventDefault();open(shortcut);}
    };
    addEventListener("keydown",listener);
    return ()=>removeEventListener("keydown",listener);
  },[zone,panel,open]);
  const target=id=>zone?.spots.find(p=>p.id===id)??TRAIL.find(p=>p.id===id);
  const p=target(pose.near),going=pose.destination==="companion"?{name:"会合中|Meeting up"}:pose.destination==="floor"?{name:"步行中|Walking"}:target(pose.destination),suggested=target(nextStop(game));
  const Sky=momentIcon[clock.phase];
  function finish(event,title) {
    if(apply(event)) {
      api.current.sound?.("complete");
      setResult([title,panel]);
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
  return <div className={"gz-station"+(opt.still?" gz-still":"")} lang={opt.en?"en":"zh-CN"}>
    <canvas key={generation} className="gz-view" ref={canvas} aria-label={tr("越秀花市步行街，方向键或 WASD 行走|Yuexiu market. Walk with arrow keys or WASD")}/>
    {!zone||failed?<div className="gz-loading">
      <Blossom size={56} ink="#db5d37"/><h1>{tr("广州 · 越秀迎春花市|Yuexiu Flower Market")}</h1>
      {failed?<><p>{tr("花街没能打开，请确认浏览器已启用 WebGL 2。|Could not open the street. Check WebGL 2.")}</p>
        <button className="gz-solid" onClick={()=>{setFailed(false);setZone(null);setProgress(0);reload(v=>v+1);}}>{tr("重新入街|Retry")}</button></>:
        <><progress value={progress} max="1"/><span>{tr("正在布置花街|Opening the market")} · {Math.floor(progress*100)}%</span></>}
      {close&&<button onClick={close}>{tr("返回九站|Leave")}</button>}
    </div>:<>
      <div className="gz-shade"/>
      <div className="gz-tools">
        <div className="gz-title">
          {close?<button className="gz-glass gz-round" onClick={close} aria-label={tr("返回九站|Leave")}><ArrowLeft/></button>:
            <span className="gz-seal"><Blossom ink="#ffebba" size={29}/></span>}
          <div><small>{tr("广州 · 越秀|GUANGZHOU")}</small><h1>{tr("迎春花市|Flower Market")}</h1></div>
        </div>
        <button className="gz-time gz-glass" onClick={()=>open("time")}><Sky/>
          <span>{phase==null?clock.clock:tr("回放|Replay")} · {tr(PHASES[clock.phase])}</span></button>
        <nav aria-label={tr("花街工具|Market tools")}>
          <button className="gz-glass gz-round" aria-label={tr("花街图|Market map")} onClick={()=>open("guide")} title={tr("花街图 M|Map M")}><MapIcon/></button>
          <button className="gz-glass gz-round" aria-label={tr("花街手账|Journal")} onClick={()=>open("book")} title={tr("花街手账 J|Journal J")}><BookOpen/>
            {game.seals.length>0&&<b className="gz-dot">{game.seals.length}</b>}</button>
          {roomEndpoint&&<button className="gz-glass gz-round gz-social" aria-label={tr("双人同游|Visit together")} onClick={()=>open("party")} title={tr("双人同游|Visit together")}>
            <UsersRound/>{team.room&&<b className="gz-dot">{partner?2:1}</b>}
          </button>}
          <button className="gz-glass gz-round gz-audio" aria-label={opt.mute?tr("打开声音|Unmute"):tr("静音|Mute")} onClick={()=>options({mute:!opt.mute})}>{opt.mute?<VolumeX/>:<Volume2/>}</button>
          <button className="gz-glass gz-round" aria-label={tr("设置|Settings")} onClick={()=>open("settings")}><Settings2/></button>
        </nav>
      </div>
      {!panel&&<>
        <button className="gz-mini" aria-label={tr("查看地图|View map")} onClick={()=>open("guide")}>
          <StreetMap {...content} small route={pose.route} selected={pose.destination}/><span>N</span>
        </button>
        <div className="gz-help"><span>W A S D</span>{tr("行走|Walk")}<i/> <Hand/>{tr("拖动环顾|Drag to look")}</div>
        <Thumbstick engine={runtime} tr={tr}/>
        <button className="gz-camera gz-round gz-glass" aria-label={tr("拍照|Photo")} onClick={()=>open("photo")}><Camera/></button>
        {team.room&&!going&&<button className="gz-with gz-glass" onClick={()=>open("party")}>
          <UsersRound/>{team.lost?tr("重连中|Reconnecting"):team.room.incoming?tr("同伴送礼|Gift waiting"):visiting?tr("串门中|Visiting"):house?tr("同伴邀你串门|Home invite"):partner?tr("同伴|Friend")+" · "+Math.ceil(distance(pose.pos,partner.pos))+" m":tr("等同伴|Waiting")}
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
      {panel&&<Sheet key={panel} kind={panel} title={tr(labels[panel]??target(panel)?.name)} onClose={dismiss} tr={tr}>
        {panel==="guide"&&<Guide {...content}/>}
        {Activity&&(result?<Result {...content} result={result} replay={()=>setResult(null)}/>:<Activity {...content}/>)}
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
          <button onClick={()=>options({en:!opt.en})}>{opt.en?"简体中文":"English"}</button>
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
          <p>{tr("点地面或用 WASD 行走，拖动看四周。按 M 看图，E 互动，J 打开手账，P 拍照。|Tap the ground or use WASD. Drag to look. M map, E interact, J journal, P photo.")}</p>
        </div>}
      </Sheet>}
      {notice&&<output role="status" className="gz-toast">{tr(notice)}</output>}
    </>}
  </div>;
}
