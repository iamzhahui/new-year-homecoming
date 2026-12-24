"use client";
import React, {useEffect,useLayoutEffect,useRef,useState} from "react";
import {ArrowLeft,BookOpen,Camera,Check,ChevronRight,CircleHelp,Footprints,Map as MapIcon,
  Mouse,Eye,PersonStanding,Pause,RotateCcw,TramFront,Volume2,VolumeX,X} from "lucide-react";
import {byId,districts,fieldEntries,fieldKey,finish,loadLocal,loadPhotos,loadField,localize,modes,nextPrint,photoKey,savePhotos,
  portals,routePoints,saveLocal,suggest} from "./experience.mjs";
import {bloomById} from "./blooms.mjs";
import {encodeShot} from "./art.mjs";
import {soundscape} from "./sound.mjs";
import {arrivalAssets} from "./assets.mjs";
import {Atlas,Help,Journal,TimePanel,skies} from "./guide.jsx";
import "./station.css";

const toTime=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
const movement=["KeyW","KeyA","KeyS","KeyD","ShiftLeft","ShiftRight"];
const viewKeys=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"];
const init={near:null,area:"main",route:null,pos:[0,0],markers:[],yaw:0};
const canLook=id=>!!bloomById[id]||["4","stars","tower","photo","parade"].includes(id);
const speaking=code=>["Space","KeyF"].includes(code);

function Tool({icon:Icon,label,title,run,shortcut,children}){
  return <button type="button" aria-label={label} title={title||label+(shortcut?" · "+shortcut:"")}
    aria-keyshortcuts={shortcut} onClick={run}><Icon/>{children}</button>;
}

function Stick({api,t}){
  const active=useRef(null),nub=useRef(null);
  function move(e){
    if(active.current!==e.pointerId)return;
    const b=e.currentTarget.getBoundingClientRect();
    const dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
    const r=Math.max(b.width*.316,Math.hypot(dx,dy));
    const x=dx/r,y=dy/r;
    api.stick(x,-y);
    nub.current.style.transform=`translate(${x*b.width*.306}px,${y*b.width*.306}px)`;
  }
  function end(){
    active.current=null;api.stick(0,0);
    if(nub.current)nub.current.style.transform="";
  }
  return <div className="cd-stick" aria-label={t("走动摇杆|Movement stick")}
    onPointerDown={e=>{e.preventDefault();active.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e);}}
    onPointerMove={move} onPointerCancel={end} onLostPointerCapture={end} onPointerUp={end}>
    <span ref={nub}/>
  </div>;
}

function useLook(canvas,api,enabled,game){
  useEffect(()=>{
    if(!enabled)return;
    const el=canvas.current,controller=new AbortController(),opts={signal:controller.signal};
    const touches=new Map();
    let distance=0;
    function gap(){
      const [a,b]=[...touches.values()];
      return Math.hypot(a.x-b.x,a.y-b.y);
    }
    el.addEventListener("pointerdown",e=>{
      if(e.button!==0)return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.focus({preventScroll:true});
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false});
      if(touches.size===2){
        for(const q of touches.values())q.moved=true;
        distance=gap();
      }
    },opts);
    el.addEventListener("pointermove",e=>{
      const p=touches.get(e.pointerId);
      if(!p)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      p.x=e.clientX;p.y=e.clientY;
      if(touches.size===2){
        const length=gap();api.current.zoom((distance-length)*.194);distance=length;
        return;
      }
      if(Math.hypot(p.x-p.sx,p.y-p.sy)>4)p.moved=true;
      if(p.moved){
        const k=bloomById[game]?.255:game?.173:.242;
        api.current.turn(dx*k,-dy*k);
      }
    },opts);
    el.addEventListener("pointerup",e=>{
      const p=touches.get(e.pointerId);touches.delete(e.pointerId);
      if(p&&!p.moved&&(!game||game==="parade"))api.current.tap(e.clientX,e.clientY);
    },opts);
    el.addEventListener("lostpointercapture",e=>touches.delete(e.pointerId),opts);
    el.addEventListener("wheel",e=>{
      e.preventDefault();api.current.zoom(Math.sign(e.deltaY)*3.4);
    },{...opts,passive:false});
    return ()=>controller.abort();
  },[api,canvas,enabled,game]);
}

export default function ChengduStation({close,onClose,mute=false,onMute,low=false,still=false,clockOffset=0,en=false}){
  const t=localize(en),canvas=useRef(null),api=useRef(null),audio=useRef(null);
  const live=useRef({}),noticeTimer=useRef(0);
  const [book,setBook]=useState(loadLocal),[photos,setPhotos]=useState(loadPhotos),[local,setLocal]=useState(true);
  const [field,setField]=useState(loadField);
  const [engine,bind]=useState(null);
  const Game=engine?.Game;
  const requested=useRef(null);
  const [player,report]=useState(init),[zone,setZone]=useState(null),[zones,setZones]=useState([]);
  const [status,setStatus]=useState({type:"loading",id:"main"}),[retry,reset]=useState(0);
  const [game,activity]=useState(null),[panel,open]=useState(null),[light,setLight]=useState(null);
  const [personalMute,setMute]=useState(mute),[toast,say]=useState(""),[attempt,increment]=useState(0);
  const muted=onMute?mute:personalMute;
  const [targetArea,select]=useState("");
  const ready=status.type==="ready"&&!!zone&&!!engine;
  const active=ready&&!panel&&!game;
  function notice(text){
    clearTimeout(noticeTimer.current);
    say(text);noticeTimer.current=setTimeout(()=>say(""),2760);
  }
  function change(next){
    setBook(next);api.current?.updateBook(next);
    if(!saveLocal(next)){setLocal(false);notice(t("进度暂存至离开|Progress kept for this visit"));}
  }
  function setPanel(value,district){
    if(value){api.current?.stop();select(district||"");}
    open(value);
  }
  function toggleSound(){
    audio.current?.start();
    audio.current?.mute(!muted);setMute(!muted);onMute?.(!muted);
  }
  function toggleView(){
    change({...book,follow:!book.follow});
    notice(t(book.follow?"第一人称 · 身临其境|First person":"跟随视角 · 拖动环看|Follow view · Drag to orbit"));
  }
  function leave(){
    audio.current?.pour(false);audio.current?.room(zone.id);audio.current?.hush(false);
    api.current?.restore();activity(null);
  }
  function choose(area,id){
    setPanel(null);
    if(game)leave();
    if(area!==zone.id){
      requested.current=id;
      api.current.travel(area).then(ok=>{if(ok&&id)api.current?.go(id);});
    }else if(id&&!api.current.go(id))notice(t("路被挡住了，换个落脚点。|Choose a different spot."));
  }
  function guide(id){choose(zone.id,id);}
  function begin(id){
    if(!id||!ready||["duet","school"].includes(id)&&!book.done.includes("5"))return;
    if(portals[id]){
      if(id==="return")choose("main",null);
      else setPanel("map",portals[id]);
      return;
    }
    audio.current?.start();audio.current?.room(zone.id);audio.current?.hush(true);
    api.current.focus(id);activity(id);increment(v=>v+1);say("");
    canvas.current?.focus({preventScroll:true});
  }
  function award(score,extra){
    change(finish(book,game,score,extra));
    api.current.celebrate();
  }
  function capture(shot){
    const image=shot||api.current.snap();
    if(!image)return false;
    const item={image:encodeShot(image),id:game==="photo"||bloomById[game]?zone.id:game==="duet"?"5":game,time:Date.now()};
    const next=[item,...photos].slice(0,6);
    setPhotos(next);
    let stored=true;
    if(byId[item.id]?.area==="grove"){
      const entries=fieldEntries([{...item,image:encodeShot(image,720,170000)},...field]);
      setField(entries);stored=savePhotos(fieldKey,entries);
    }
    if(!savePhotos(photoKey,next))stored=false;
    if(!stored)setLocal(false);
    if(game==="photo"||game==="duet"||bloomById[game]){
      leave();setPanel("album");
    }
    return stored;
  }
  function back(){
    if(panel)setPanel(null);
    else if(game)leave();
    else if(player.route)api.current?.stop();
    else (onClose||close)?.();
  }
  function goNext(){
    if(player.route){api.current.stop();return;}
    guide(suggest(zone.id,book));
  }

  const points=zone?routePoints(zone,book):[];
  const near=points.find(p=>p.id===player.near)||bloomById[player.near];
  const activeGuide=points.find(p=>p.id===player.route);
  const suggestId=zone?suggest(zone.id,book):null;
  const next=points.find(p=>p.id===suggestId);
  const collect=zone?.id==="main"&&nextPrint(book);
  const Sky=skies[book.mode];
  function key(e){
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const code=e.code;
    if(code==="Escape"&&!e.repeat){
      e.preventDefault();
      if(status.type==="travelError")setStatus({type:"ready",id:zone.id});else back();
      return;
    }
    if(!ready)return;
    if(panel){
      if((panel==="map"&&code==="KeyM")||(panel==="journal"&&code==="KeyJ"))setPanel(null);
      return;
    }
    if(((!game||game==="parade")&&movement.includes(code))||((!game||canLook(game))&&viewKeys.includes(code))){
      e.preventDefault();api.current.key(code,true);return;
    }
    if(!e.repeat&&code==="KeyV"&&(!game||game==="photo")){toggleView();return;}
    if(game||e.repeat||code==="Space"&&e.target?.closest?.("button:focus-visible"))return;
    if(speaking(code)){
      e.preventDefault();
      const nearby=api.current.near();
      if(nearby&&!player.route)begin(nearby);
      else goNext();
    }else if(code==="KeyM")setPanel("map");
    else if(code==="KeyJ")setPanel("journal");
    else if(code==="KeyP")begin("photo");
    else if(code==="KeyG")goNext();
    else if(code==="KeyH")setPanel("help");
  }
  useLayoutEffect(()=>{live.current={key,muted,settings:{book,low,still,clockOffset}};});
  useEffect(()=>{
    const controller=new AbortController(),{signal}=controller;
    const {settings}=live.current;
    const volume=soundscape(live.current.muted);audio.current=volume;
    const callbacks={
      chime(event){volume.play(event==="finish"?"gong":"china",.341);},
      report,light(info){setLight(info);volume.shower(info.shower);},
      area(a,all){setZone(a);setZones(all);volume.room(a.id);report({...init,area:a.id,pos:a.spawn.slice(0,2)});},
      status(type,id){setStatus({type,id});},
      pause(v){volume.pause(v);},
      arrived(id){
        if(id&&id!=="ground")volume.play("china",.16);
      },
    };
    Promise.all([import("./walk.mjs"),import("./games.jsx"),arrivalAssets(signal)]).then(([{walk},{Game},assets])=>{
      if(signal.aborted)return;
      callbacks.bind=instance=>{
        api.current=instance;
        bind({api:instance,sound:volume,Game});
      };
      return walk(canvas.current,callbacks,signal,settings,assets);
    }).catch(e=>{
      if(signal.aborted)return;
      console.error("Chengdu:",e);setStatus({type:"error",id:"main"});
    });
    const unlock=()=>volume.start();
    window.addEventListener("pointerdown",unlock,{signal,capture:true});
    window.addEventListener("keydown",e=>{unlock();live.current.key(e);},{signal});
    window.addEventListener("keyup",e=>api.current?.key(e.code,false),{signal});
    return ()=>{
      clearTimeout(noticeTimer.current);controller.abort();
      volume.dispose();audio.current=null;api.current=null;
    };
    // A new renderer is created on station entry or an explicit retry only.
  },[retry]);
  useLayoutEffect(()=>{api.current?.pause(!!panel);},[panel]);
  useEffect(()=>{audio.current?.mute(muted);},[muted]);
  useLook(canvas,api,ready&&!panel&&(!game||canLook(game)),game);

  const menu={t,hide:()=>setPanel(null),book,player,zones,choose,change};
  return <div className="cd-world" lang={en?"en":"zh-CN"} data-status={status.type} data-location={zone?.id}
    data-view={book.follow?"follow":"first"} data-motion={still?"reduced":"full"} data-night={!!light&&light.lamp>.51}>
    <canvas ref={canvas} className="cd-scene" tabIndex={0} aria-label={t("成都街景，WASD 移动，方向键转向|Chengdu. WASD to walk, arrows to turn")}/>
    <div className="cd-shade" aria-hidden="true"/>
    {active&&<>
      <div className="cd-hud">
        <div className="cd-brand">
          <Tool icon={ArrowLeft} label={t("离开成都|Leave Chengdu")} run={()=>{(onClose||close)?.();}}/>
          <div className="cd-seal" aria-hidden="true">成<br/>都</div>
          <button className="cd-light" aria-label={t("光景|Light & time")} onClick={()=>setPanel("sky")}>
            <strong>{t(districts[zone.id])}</strong>
            <span><Sky/>{light?.replay?t("晨景回看|Morning replay"):book.mode==="local"&&light?t("成都  |Chengdu  ")+toTime(light.minutes):t(modes.find(m=>m[0]===book.mode)[1])}</span>
          </button>
        </div>
        <div className="cd-tools">
          <Tool icon={MapIcon} label={t("地图|Map")} shortcut="M" run={()=>setPanel("map")}><span>{t("地图|Map")}</span></Tool>
          <Tool icon={BookOpen} label={t("手记|Journal")} shortcut="J" run={()=>setPanel("journal")}><span>{book.done.length} / {placesCount}</span></Tool>
          <Tool icon={Camera} label={t("留影|Photo")} shortcut="P" run={()=>begin("photo")}/>
          <Tool icon={book.follow?Eye:PersonStanding} label={t(book.follow?"切到第一人称|First person":"切到跟随视角|Follow view")} shortcut="V" run={toggleView}/>
          <Tool icon={muted?VolumeX:Volume2} label={t(muted?"开声音|Unmute":"静音|Mute")} run={toggleSound}/>
          <Tool icon={CircleHelp} label={t("玩法帮助|Help")} shortcut="H" run={()=>setPanel("help")}/>
        </div>
      </div>
      {!player.route&&player.markers.map(m=>{
        const p=points.find(s=>s.id===m.id);
        if(!p)return null;
        const selected=p.id===suggestId;
        return <button className="cd-waypoint" style={{left:m.u+"%",top:m.v+"%"}}
          key={m.id} aria-label={t("走向|Walk to ")+t(p.name)} title={t(p.name)} data-target={selected}
          data-id={m.id} onClick={()=>guide(m.id)}>
          {selected&&m.id!=="5"&&m.u>18&&m.u<82&&<span>{t(p.name)}</span>}
          <i>{book.done.includes(m.id)?<Check/>:portals[m.id]?<TramFront/>:p.mark}</i>
        </button>;
      })}
      {collect&&!near&&!player.route&&<button className="cd-clue" onClick={()=>guide(collect.id)}>
        <b>{book.prints.length}/3</b>{t(collect.clue)}<ChevronRight/>
      </button>}
      <div className="cd-walk-hints">
        <span><kbd>WASD</kbd>{t("走动|Walk")}</span><span><Mouse/>{t("拖动转向|Drag to look")}</span>
        <span><kbd>F</kbd>{t("互动|Play")}</span>
      </div>
      <Stick api={engine.api} t={t}/>
      <div className="cd-objective">
        {player.route?<button onClick={()=>api.current.stop()} className="cd-guiding" data-walking={player.route}>
          <Pause/><span>{t(activeGuide?.name||"步行中|Walking")} · {player.path} m</span>
        </button>:near?<button className="cd-interact" data-near={near.id} onClick={()=>begin(near.id)}>
          <kbd>F</kbd><span>{t(near.kind==="bloom"?near.title:near.name)}</span><ChevronRight/>
        </button>:next&&<button className="cd-guiding" onClick={goNext} data-next={next.id}>
          <Footprints/><span>{t("去|To ")}{t(next.name)}</span><kbd>G</kbd>
        </button>}
      </div>
    </>}
    {(ready||status.type==="lost"&&engine)&&game&&<Game key={game+"-"+attempt} id={game} api={engine.api} mute={muted}
      stick={<Stick api={engine.api} t={t}/>} toggleView={toggleView}
      toggleSound={toggleSound} t={t} sound={engine.sound} book={book} change={change}
      leave={leave} journal={()=>{leave();setPanel("journal");}} award={award} school={()=>begin("school")} duet={()=>begin("duet")} capture={capture} retry={()=>begin(game)} guide={guide} next={next}/>}
    {ready&&panel==="map"&&<Atlas {...menu} initial={targetArea}/>}
    {ready&&(panel==="journal"||panel==="album")&&<Journal {...menu} field={field} photos={photos} album={panel==="album"} local={local}/>}
    {ready&&panel==="sky"&&<TimePanel {...menu}/>}
    {ready&&panel==="help"&&<Help {...menu}/>}
    {toast&&<div role="status" className="cd-toast">{toast}</div>}
    {!ready&&<div className="cd-loading">
      <div>
        <div className="cd-load-seal" aria-hidden="true">成都</div>
        <h2>{t(districts[status.id]||districts.main)}</h2>
        {status.type==="loading"?<><div className="cd-loader"/><p>{t(zone?"接驳途中…|On the way…":"正在布置灯街…|Lighting the lanterns…")}</p></>:
          <>
            <p role="alert">{t(status.type==="lost"?"画面已暂停，等待图形恢复。|Graphics paused. Waiting to reconnect.":"没能载入街景，请检查网络或图形加速。|Scene unavailable. Check connectivity or graphics support.")}</p>
            <div className="cd-buttons">
              <button onClick={()=>{if(status.type==="travelError")choose(status.id,requested.current);
                else{activity(null);open(null);setStatus({type:"loading",id:"main"});reset(v=>v+1);}}}><RotateCcw/>{t("重试|Retry")}</button>
              {status.type==="travelError"&&<button onClick={()=>setStatus({type:"ready",id:zone.id})}>{t("留在这里|Stay here")}</button>}
            </div>
          </>}
        <button aria-label={t("离开成都|Leave Chengdu")} className="cd-load-exit" onClick={onClose||close}><X/></button>
      </div>
    </div>}
  </div>;
}
const placesCount=Object.keys(byId).length;
