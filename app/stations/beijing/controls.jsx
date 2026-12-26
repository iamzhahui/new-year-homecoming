"use client";
import { useEffect,useRef,useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Camera, Check, ChevronLeft,
  ChevronRight, CirclePause, Eye, Footprints, Hand, Map as MapIcon, Moon, Navigation,
  RotateCcw, Settings2, Sun, Sunrise, Sunset, Volume2, VolumeX } from "lucide-react";
import { phases } from "./season.mjs";
import { sites,companion,stops,distance } from "./plan.mjs";
import { stampCount } from "./festival.mjs";
import { Choice,Drag,DrumBeats } from "./workbench.jsx";
import {cueFor,meterValue,meterWidth} from "./encounters.mjs";
import {pigment} from "./art.mjs";
import { courses } from "./ice.mjs";
import {StationHeader} from "../../station-ui/StationUI.jsx";

export function Round({title,onClick,children,extra="",active}) {
  return <button className={"bj-round "+extra} aria-label={title} title={title} onClick={onClick}
    aria-pressed={active}>{children}</button>;
}

function Aim({job,still}) {
  const tick=useRef(null);
  useEffect(()=>{
    let frame;
    function sync(ms) {
      const value=job.beat?.power??meterValue(job,ms,still);
      tick.current.style.left=value*100+"%";
      if(!still&&!job.beat)frame=requestAnimationFrame(sync);
    }
    sync(performance.now());
    return ()=>cancelAnimationFrame(frame);
  },[job,still]);
  return <div aria-hidden="true" className="bj-aim"><i style={{width:meterWidth(job,still)*200+"%"}}/><b ref={tick}/></div>;
}

export function PlayBar({t,job,book,act,leave,settings,change}) {
  const site=sites[job.id],busy=!!job.beat;
  const cue=job.beat?.cue||cueFor(job,book);
  const progress=cue.progress??job.step;
  return <>
    <div className="bj-playing">
      <Round onClick={leave} title={t("继续逛|Return to walk")}><ChevronLeft/></Round>
      <div><b>{t(site.activity)}</b><small>{t(cue.person||site.npc)}{cue.goal?"  ·  "+Math.max(0,progress)+" / "+cue.goal:""}</small></div>
      <Round title={t(settings.mute?"开启声音|Unmute":"静音|Mute")} onClick={()=>change("mute",!settings.mute)}>
        {settings.mute?<VolumeX/>:<Volume2/>}</Round>
    </div>
    <div className="bj-gesture">
      {job.id==="drum" && <DrumBeats t={t} taps={job.parts}/>}
      <p role="status" className={job.message?"bj-retry":""}>{t(job.message||cue.hint)}</p>
      {cue.meter&&<Aim job={job} still={settings.still}/>}
      <div className="bj-tools-in-hand">
        {cue.choices.map((name,i)=><button key={name} aria-label={t(name)} disabled={cue.disabled?.includes(i)}
          aria-disabled={busy} onClick={()=>act({choice:i})}>
          {cue.palette&&<i style={{backgroundColor:pigment[i]}}/>}{t(name)}<kbd>{i+1}</kbd></button>)}
        {cue.verb&&<button className="bj-primary" aria-disabled={busy} onClick={()=>act({})}>
          <Hand/>{t(cue.verb)}<kbd>F</kbd></button>}
      </div>
    </div>
  </>;
}

export function GuidePage({t,title,children,close,kind}) {
  const ref=useRef(null);
  useEffect(()=>{
    const target=ref.current, opener=document.activeElement;
    target.querySelector(".bj-scrollbody").scrollTop=0;
    target.focus({preventScroll:true});
    return ()=>{if(opener?.isConnected)opener.focus({preventScroll:true});};
  },[kind]);
  return <section aria-label={title} tabIndex={-1} ref={ref} className={"bj-page bj-page-"+kind}>
    <header className="bj-pagehead">
      <Round title={t("回到街上|Resume exploring")} onClick={close}><ChevronLeft/></Round>
      <div><small>{t("北京 · 什刹海|Beijing · Shichahai")}</small><h2>{title}</h2></div>
      <span className="bj-seal">京</span>
    </header>
    <div className="bj-scrollbody">{children}</div>
  </section>;
}

export function Top({t,hud,settings,change,actions,exit,book,clockOffset,task}) {
  const {phase,mute}=settings;
  return <StationHeader city="北京什刹海|Shichahai" place={hud.near?.name||"胡同街巷|Hutong lanes"} tr={t}
    en={settings.en} onLanguage={value=>change("en",value)}
    onBack={exit} onTime={actions.clock} clockOffset={clockOffset}
    replay={!!phase} replayTime={phase?t(phases[phase]):undefined} task={task}
    actions={[
      {id:"map",run:actions.map},
      {id:"book",run:actions.book,badge:stampCount(book)>0},
      {id:"photo",run:actions.camera},
      {id:"settings",run:actions.settings},
      {id:mute?"mute":"sound",run:()=>change("mute",!mute),label:mute?"开启声音|Unmute":"静音|Mute"},
    ]}/>;
}

export function Joystick({api,t}) {
  const [stick,offset]=useState([0,0]);
  function push(e) {
    if(!e.currentTarget.hasPointerCapture(e.pointerId) || !api.current)return;
    const {left,top,width,height}=e.currentTarget.getBoundingClientRect();
    const x=e.clientX-left-width/2,y=e.clientY-top-height/2;
    const limit=width*.337, d=Math.max(Math.hypot(x,y),limit);
    api.current.movePad(x/d,-y/d);offset([limit*x/d,limit*y/d]);
  }
  function reset() {
    api.current?.movePad(0,0);
    offset([0,0]);
  }
  return <div className="bj-stick" aria-label={t("移动摇杆|Movement stick")}
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);push(e);}}
    onPointerMove={push} onLostPointerCapture={reset} onPointerCancel={reset}>
    <ArrowUp/><ArrowLeft/><ArrowDown/><ArrowRight/>
    <i style={{transform:"translate("+stick[0]+"px,"+stick[1]+"px)"}}/>
  </div>;
}

export function Walking({t,hud,api,settings,change,interact,mission,book,cancel,openMap}) {
  const to=sites[hud.target],other=hud.inside?null:companion(hud.near?.id);
  const closest=()=>stops.reduce((a,b)=>distance(hud.pos,a.at)<distance(hud.pos,b.at)?a:b);
  const name=hud.partner||hud.near?.npc;
  const target=hud.walkingTo||to?.name || (mission==="lane"?"下一面幌子|Next banner":mission==="stone"?"下一座门墩|Next carving":mission==="work"?"到跟前去|Approaching":"街巷|Lane");
  return <>
    <div className="bj-walk">
      <Joystick api={api} t={t}/>
      <div className="bj-keys"><kbd>W A S D</kbd>{t("行走|Walk")}　{t("拖动环顾|Drag to look")}</div>
    </div>
    <div className="bj-viewtools">
      <Round title={t("正对前方|Recenter")} onClick={()=>api.current.recenter()}>
        <Navigation style={{transform:"rotate("+(-hud.yaw*180/Math.PI-45)+"deg)"}}/></Round>
      <Round title={t("第一视角|First person")} active={settings.first} onClick={()=>change("first",!settings.first)}><Eye/></Round>
    </div>
    {hud.travelling?<div className="bj-route">
      <Footprints/><div><b>{t(target)}</b><small>{t(mission==="drum"?"回声越来越近|Follow the echo":"正在带路|Walking")} · {Math.ceil(hud.remaining)} m</small></div>
      <Round title={t("停下|Stop")} onClick={cancel}><CirclePause/></Round>
    </div>:name?<div className="bj-action">
      <span>{t(name)}{book[hud.near?.id]?"  ·  "+t("再访|Revisit"):""}</span>
      {hud.partner && <div className="bj-greetings">
        <button onClick={()=>api.current.greet("wave")}><Hand/>{t("招手|Wave")}<kbd>G</kbd></button>
        <button onClick={()=>api.current.greet("bow")}>{t("拜年|Bow")}<kbd>H</kbd></button>
        {hud.canShare && <button title={t("把糖葫芦递给街坊|Offer your tanghulu")} onClick={()=>api.current.greet("give")}>{t("递一串|Share")}<kbd>J</kbd></button>}
      </div>}
      {other && <div className="bj-continue">
        <button onClick={()=>interact(other.id)}>{t(other.activity)}<ChevronRight/></button>
      </div>}
      {hud.near && <button onClick={()=>interact(hud.near.id)}>{t(hud.near.activity)}<kbd>F</kbd></button>}
    </div>:<button className="bj-find" onClick={()=>openMap(closest().id)}><MapIcon/>{t(closest().name)}<ChevronRight/></button>}
  </>;
}

function Hold({code,api,children}) {
  return <button onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);api.current.key(code,true);}}
    onLostPointerCapture={()=>api.current?.key(code,false)} onPointerCancel={()=>api.current?.key(code,false)}
    onClick={e=>{if(e.detail===0){api.current.key(code,true);api.current.key(code,false);}}}>{children}</button>;
}
export function RideBar({t,hud:{riding:r},api,leave}) {
  if(!r)return null;
  return <>
    <div className="bj-ridehead">
      <button className="bj-sub" onClick={leave}><ChevronLeft/>{t("上岸|Leave ice")}</button>
      <div><b>{t(courses[r.course])} · {r.target}/{r.count}</b>
        <small>{r.strokes} {t("杆|pushes")}　{r.speed.toFixed(1)} m/s</small></div>
      <button className="bj-sub" aria-pressed={r.assist} onClick={()=>api.current.toggleAssist()}>{r.assist&&<Check/>}{t("领滑|Assist")}</button>
    </div>
    <div className="bj-compass"><ArrowUp style={{transform:"rotate("+r.angle+"rad)"}}/></div>
    <div className="bj-ridepad">
      <div><Hold api={api} code="ArrowLeft"><ArrowLeft/>{t("左|Left")}</Hold><Hold code="ArrowRight" api={api}>{t("右|Right")}<ArrowRight/></Hold></div>
      <div><Hold api={api} code="KeyS">{t("刹车|Brake")}</Hold><Hold code="KeyW" api={api}>{t("撑杆|Push")}</Hold></div>
    </div>
    <div className="bj-keytip">{t("W 撑杆　A / D 转向　S 刹车|W push · A / D steer · S brake")}</div>
  </>;
}

export function Settings({t,change,settings:s,camera,timeOnly,reset}) {
  const row=(name,key)=><button aria-pressed={s[key]} onClick={()=>change(key,!s[key])}>
    {t(name)}<span>{s[key]?t("开|On"):t("关|Off")}</span></button>;
  return <div className="bj-settings">
    <p>{t("什刹海天色|Shichahai light")}</p>
    <Choice items={phases} value={s.phase} t={t} onChange={i=>change("phase",i)}/>
    <small>{t(s.phase?"观景回放 · 关闭回放请选择「此刻」。|A light study. Choose Live to follow Beijing time.":
      "九站跟随北京时间与北京日照参考。飘雪是节日布景。|Beijing time and daylight reference across all nine cities. Snow is a festive effect.")}</small>
    <div className="bj-settingrows">{row("飘雪|Snow","snow")}{row("减少动态|Less motion","still")}</div>
    {!timeOnly && <>
      <div className="bj-settingrows">{row("第一视角|First person","first")}{row("省电画质|Low power","low")}
        {row("静音|Mute","mute")}</div>
      <Drag t={t} title="环境与音效|World sound" value={s.effects*100} change={v=>change("effects",v/100)}/>
      <Drag t={t} title="器乐 · 胡同应春|Music · Spring in the Hutongs" value={s.music*100} change={v=>change("music",v/100)}/>
      <div className="bj-actions">
        <button className="bj-sub" onClick={camera}><Camera/>{t("拍照|Photo")}</button>
        <button className="bj-sub" onClick={reset}><RotateCcw/>{t("回鼓楼街口|Return to tower")}</button>
      </div>
      <small>{t("点路面行走，点街坊走近招手，拖动画面环顾。做过糖葫芦就能分给街坊。|Tap the ground to walk, tap a neighbour to approach and wave, or drag to look around. Make tanghulu to share it.")}</small>
      <small>{t("WASD 走动，左右键转身，G 招手，H 拜年，J 递一串，F 动手，1–6 选材料或动作，Esc 返回，M 地图，B 手账，R 回正。|WASD move, arrows turn, G wave, H bow, J share, F act, 1–6 choose, Esc back, M map, B journal, R recenter.")}</small>
      <small>{t("沿用鼓楼、烟袋斜街、银锭桥与前后海的方位。铺子、住户及冰场路线为春节游戏创作。|Landmarks follow local geography. Shops, residents and rink courses are fictional.")}</small>
    </>}
  </div>;
}
