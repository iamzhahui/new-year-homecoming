"use client";
import { useEffect,useRef,useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Camera, Check, ChevronLeft,
  ChevronRight, CirclePause, Eye, Footprints, Gift, Hand, Map as MapIcon, Moon, Navigation,
  RotateCcw, Settings2, Sun, Sunrise, Sunset, Volume2, VolumeX, X } from "lucide-react";
import { phases } from "./season.mjs";
import { places } from "./plan.mjs";
import { stampCount } from "./festival.mjs";
import { Choice,Drag } from "./workbench.jsx";
import { courses } from "./ice.mjs";

export function Round({title,onClick,children,extra="",active}) {
  return <button className={"bj-round "+extra} aria-label={title} title={title} onClick={onClick}
    aria-pressed={active}>{children}</button>;
}

export function Panel({t,title,children,close,kind,tag}) {
  const ref=useRef(null);
  useEffect(()=>{
    const target=ref.current, opener=document.activeElement;
    target.querySelector(".bj-scrollbody").scrollTop=0;
    target.focus({preventScroll:true});
    return ()=>{if(opener?.isConnected)opener.focus({preventScroll:true});};
  },[kind]);
  function tab(e) {
    if(e.key!=="Tab")return;
    const controls=[...ref.current.querySelectorAll('button:enabled,input,[tabindex="0"]')].filter(o=>o.offsetWidth);
    if(!controls.length)return;
    const focused=document.activeElement;
    if(e.shiftKey && (focused===controls[0] || focused===ref.current)) {
      e.preventDefault();controls.at(-1).focus();
    } else if(!e.shiftKey && focused===controls.at(-1)){
      e.preventDefault();controls[0].focus();
    }
  }
  return <div className="bj-shade" onPointerDown={e=>{if(e.target===e.currentTarget)close();}}>
    <div role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} onKeyDown={tab}
      className={"bj-panel bj-panel-"+kind}>
      <div className="bj-panelhead"><span className="bj-seal">京</span>
        <div><small>{tag||t("北京 · 什刹海|Beijing · Shichahai")}</small><h2>{title}</h2></div>
        <Round title={t("关闭|Close")} onClick={close}><X/></Round>
      </div>
      <div className="bj-scrollbody">{children}</div>
    </div>
  </div>;
}

export function Top({t,hud,settings,change,actions,exit,book}) {
  const {phase,mute}=settings;
  const Icon=phase===4?<Moon/>:phase===3?<Sunset/>:phase===1?<Sunrise/>:<Sun/>;
  return <div className="bj-top">
    <div className="bj-brand">
      {exit && <Round title={t("返回九站|Back to the atlas")} onClick={exit}><ChevronLeft/></Round>}
      <button className="bj-loc" onClick={actions.clock} aria-label={t("天色与时间|Time of day")}>
        <span className="bj-seal">京</span>
        <span className="bj-location"><b>{t(hud.near?.name||"北京 · 什刹海|Shichahai")}</b>
          <small>{Icon}{t(phase?"回放 · |Replay · ":"北京 |Beijing ")}{hud.time}</small></span>
      </button>
    </div>
    <div className="bj-tools">
      <button className="bj-tool" onClick={actions.map} aria-label={t("游图|Map")}><MapIcon/><span>{t("游图|Map")}</span></button>
      <button className="bj-tool" onClick={actions.book} aria-label={t("年礼手账|Journal")}>
        <BookOpen/><span>{t("手账|Journal")}</span>{stampCount(book)>0&&<i>{stampCount(book)}</i>}
      </button>
      <Round extra="bj-camera" title={t("拍照|Take a photo")} onClick={actions.camera}><Camera/></Round>
      <Round title={t(mute?"开启声音|Unmute":"静音|Mute")} onClick={()=>change("mute",!mute)}>{mute?<VolumeX/>:<Volume2/>}</Round>
      <Round title={t("设置|Settings")} onClick={actions.settings}><Settings2/></Round>
    </div>
  </div>;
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
  const to=places[hud.target];
  const target=to?.name || (mission==="lane"?"下一面幌子|Next banner":"街巷|Lane");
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
    </div>:hud.near?<div className="bj-action">
      <span>{t(hud.near.npc)}{book[hud.near.id]?"  ·  "+t("再访|Revisit"):""}</span>
      <button onClick={()=>interact(hud.near.id)}>{t(hud.near.activity)}<kbd>F</kbd><Hand/></button>
    </div>:<button className="bj-find" onClick={()=>openMap("paper")}><Gift/>{t(book.paper?"看看窗花|My paper cut":"去剪窗花|Cut a flower")}<ChevronRight/></button>}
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
      "跟随北京时间和当地日照。飘雪是节日布景。|Local solar light in Beijing. Snow is a festive effect.")}</small>
    <div className="bj-settingrows">{row("飘雪|Snow","snow")}{row("减少动态|Less motion","still")}</div>
    {!timeOnly && <>
      <div className="bj-settingrows">{row("第一视角|First person","first")}{row("省电画质|Low power","low")}
        {row("静音|Mute","mute")}<button onClick={()=>change("en",!s.en)}>{s.en?"简体中文":"English"}</button></div>
      <Drag t={t} title="环境与音效|World sound" value={s.effects*100} change={v=>change("effects",v/100)}/>
      <Drag t={t} title="器乐|Music" value={s.music*100} change={v=>change("music",v/100)}/>
      <div className="bj-actions">
        <button className="bj-sub" onClick={camera}><Camera/>{t("拍照|Photo")}</button>
        <button className="bj-sub" onClick={reset}><RotateCcw/>{t("回鼓楼街口|Return to tower")}</button>
      </div>
      <small>{t("点击路面行走，拖动画面环顾。WASD 行走，左右键转身，F 互动，M 游图，B 手账，R 回正。|Tap to move, drag to look. WASD move, arrows turn, F interact, M map, B book, R recenter.")}</small>
      <small>{t("沿用鼓楼、烟袋斜街、银锭桥与前后海的方位。铺子、住户及冰场路线为春节游戏创作。|Landmarks follow local geography. Shops, residents and rink courses are fictional.")}</small>
    </>}
  </div>;
}
