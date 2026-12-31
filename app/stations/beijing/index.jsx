"use client";
import { lanternTrail } from "../../station-ui/lantern-trail.mjs";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Camera, Download } from "lucide-react";
import Viewport from "./viewport.jsx";
import { entrance,places,sites } from "./plan.mjs";
import { archive, bilingual, readBook,writeBook,labels } from "./festival.mjs";
import { downloadPhoto,getPhoto,savePhoto } from "./album.mjs";
import { soundscape } from "./sound.mjs";
import { Guide, AtlasArt } from "./guide.jsx";
import { Journal } from "./journal.jsx";
import { Postcard } from "./postcard.jsx";
import { Listening } from "./listening.jsx";
import { gather,listenAt,tracks } from "./listening.mjs";
import { GuidePage,Top,Walking,RideBar,Settings,PlayBar } from "./controls.jsx";
import { startJob,perform,afterBeat,cueFor,yardGifts } from "./encounters.mjs";
import { Drum,Signs,Tea,SoundCard,Stage,Bridge,IceIntro,LensBar } from "./culture.jsx";
import {StationArrival} from "../../station-ui/StationUI.jsx";
import {nextArrivalQuest} from "./quests.mjs";
import "./beijing.css";
import "../../station-ui/station-ui.css";

const activities={drum:Drum,lane:Signs,stone:Signs,tea:Tea,sound:SoundCard,stage:Stage,bridge:Bridge,ice:IceIntro};
const headings={map:"什刹海游图|Shichahai map",book:"年礼手账|My journal",settings:"游玩设置|Settings",
  photo:"此刻什刹海|Shichahai moment",clock:"看天色|Time of day",
  card:"什刹海年帖|Shichahai greeting card"};
const prefsKey="nian.beijing.preferences.v1";
const initialHud={pos:entrance,yaw:0,near:places.drum,time:"…"};
const initial={en:false,mute:false,low:false,still:false,snow:true,phase:0,first:false,effects:.82,music:.31};
function localPrefs(initialProps) {
  const s={...initial,still:window.matchMedia("(prefers-reduced-motion: reduce)").matches};
  try {
    const stored=JSON.parse(localStorage.getItem(prefsKey)||"{}");
    for(const k of ["first","snow","low","mute","still","en"])if(typeof stored[k]==="boolean")s[k]=stored[k];
    for(const k of ["effects","music"])if(typeof stored[k]==="number" && stored[k]>=0 && stored[k]<=1)s[k]=stored[k];
  } catch {}
  for(const [k,v] of Object.entries(initialProps)) if(typeof v==="boolean")s[k]=v;
  return s;
}

export default function Beijing({en,mute,low,still,onMute,onClose,close,onGift,clockOffset=0,onLanguage}) {
  const [prefs,setSettings]=useState({...initial,en:!!en,mute:!!mute,low:!!low,still:!!still});
  const settings=useMemo(()=>typeof en==="boolean"&&onLanguage&&prefs.en!==en?{...prefs,en}:prefs,[prefs,en,onLanguage]);
  const [audio]=useState(()=>soundscape(!onClose&&!close));
  const [book,remember]=useState({}),[hud,report]=useState(initialHud);
  const [page,setPage]=useState(null),[mission,assign]=useState(null);
  const [loaded,ready]=useState(false),[error,lost]=useState(false),[attempt,retry]=useState(0);
  const [photo,storePhoto]=useState(null),[notice,notify]=useState(""),[warning,warn]=useState("");
  const [mounted,start]=useState(false);
  const config=useRef({}),events=useRef({}),api=useRef(null),first=useRef({en,mute,low,still});
  const t=useMemo(()=>bilingual(settings.en),[settings.en]),id=page?.id,kind=page?.kind;
  const job=kind==="play"?page.job:null;
  const track=kind==="listen"?page.track:null;
  const signal=track?listenAt(hud,track):null;
  const reading=kind && !job && kind!=="lens" && kind!=="ice" && !track;
  const exit=onClose||close;
  const cue=audio.hit;

  useEffect(()=>{
    let active=true;
    const setup=()=>{
      if(!active)return;
      setSettings(localPrefs(first.current));remember(readBook());start(true);
      getPhoto("bridge").then(data=>{if(active && data)storePhoto(data);}).catch(()=>{});
    };
    queueMicrotask(setup);
    return ()=>{ active=false;audio.dispose(); };
  },[audio]);
  useEffect(()=>{
    if(!notice)return;
    const handle=setTimeout(()=>notify(""),3500);
    return ()=>clearTimeout(handle);
  },[notice]);
  useEffect(()=>{
    if(!mounted)return;
    const unlock=()=>audio.unlock(settings);
    window.addEventListener("keydown",unlock);
    return ()=>window.removeEventListener("keydown",unlock);
  },[settings,audio,mounted]);

  useEffect(()=>{
    audio.soften(kind==="play"&&!!activities[id]?.soften);
    return ()=>audio.soften(false);
  },[audio,id,kind]);
  function change(name,value) {
    const s={...settings,[name]:value};
    setSettings(s);
    if(name==="en")onLanguage?.(value);
    if(name==="mute"){onMute?.(value);if(!value)audio.unlock(s);}
    audio.update(s);
    try {const saved={...s};if(onLanguage)delete saved.en;localStorage.setItem(prefsKey,JSON.stringify(saved));} catch {}
    if(name==="low") {
      config.current.restore={pos:hud.pos,yaw:hud.yaw};
      ready(false);setPage(null);retry(n=>n+1);
    }
  }
  function cancel() {api.current?.stopPath();assign(null);}
  function hide() {
    audio.stopVoice();
    if(track||job){cancel();api.current?.resetHeld();}
    if(kind==="ice")api.current?.leaveIce();
    if(kind==="lens")api.current?.setFocus(null);
    setPage(null);
  }
  function open(kind,id) {
    audio.stopVoice();notify("");
    api.current?.resetHeld();cancel();
    setPage({kind,id});cue("click");
  }
  const showMap=goal=>open("map",goal);
  const openBook=entry=>open("book",entry);
  const openCard=()=>open("card");
  function interact(id,firstStroke) {
    if(!sites[id] || (page && kind!=="map") || mission?.task==="work")return;
    notify("");hide();cancel();
    if(activities[id]?.enter){activities[id].enter(gameProps,id);return;}
    if(api.current?.work(id))assign({task:"work",id,firstStroke});
  }
  function visit(id,instant) {
    hide();cancel();
    api.current?.visit(id,instant);
  }
  function win(key,data) {
    const updated=archive(book,key,data);
    if(updated===book){hide();return;}
    if(!writeBook(updated))warn("本机存档空间不足，这次进度暂留在当前页面。|Progress is available for this session only.");
    if(key==="paper")onGift?.({station:"beijing",kind:"paper",design:data});
    audio.stopVoice();cue("success");assign(null);remember(updated);setPage(null);
    const name=labels[key];
    notify(name?name.split("|")[0]+" · 已记进手账|"+name.split("|")[1]+" · Saved in journal":yardGifts[key]);
  }
  function saveShot() {
    if(!api.current?.framed())return;
    const image=api.current.snapshot(),birds=api.current.birds();
    storePhoto(image);
    savePhoto("bridge",image).catch(()=>warn("照片暂存在本页，可点保存照片。|Download your photo before leaving."));
    api.current.setFocus(null);
    win("bridge",{time:hud.time,phase:settings.phase,birds});
  }
  function photoMode() {
    if(!api.current)return;
    const image=api.current.snapshot();
    cancel();setPage({kind:"photo",image});
  }
  function follow(task,value) {
    setPage(null);assign({task,value});
    if(task==="drum")api.current.visit("lane",false);
    else if(!api.current.nextSign(value,task))assign(null);
  }
  function setJob(next) {
    setPage({kind:"play",id:next.id,job:next});
  }
  function act(input,current=job) {
    if(!current||current.beat)return;
    const next=perform(current,input,book,undefined,settings.still);
    if(next===current)return;
    if(next.beat){
      next.beat.cue=cueFor(current,book);
      next.beat.cue.progress??=current.step;
      activities[current.id]?.playing?.(gameProps,next);
    }
    setJob(next);
  }
  function arrived(dest,i) {
    if(mission?.task==="drum" && dest==="lane")win("drum",{done:true,taps:mission.value});
    else if(dest==="clue" && ["lane","stone"].includes(mission?.task)){
      assign(null);setJob(startJob(mission.task,book,i));
    } else if(dest==="work" && mission?.task==="work") {
      assign(null);
      const onArrival=activities[mission.id]?.arrive;
      if(onArrival){onArrival(gameProps);return;}
      const next=startJob(mission.id,book);
      if(mission.firstStroke!=null)act({stroke:mission.firstStroke},next);
      else setJob(next);
    }
  }
  function settled(completed) {
    if(completed!==job || !job?.beat)return;
    const activity=activities[job.id];
    if(job.result){
      activity?.complete?.(gameProps,job.result);
      gameProps.win(job.result);
      return;
    }
    const next=afterBeat(job);
    if(!next){activity.depart(gameProps,job);return;}
    activity?.changed?.(gameProps,next);
    setJob(next);
  }
  function leave() {
    api.current.leaveIce();setPage(null);
  }
  function launch(course) {
    api.current.launch(course);setPage({kind:"ice"});
  }
  function frame() {
    setPage({kind:"lens",id:"bridge"});api.current.setFocus("lens");
  }
  function listen(next,taken=[]) {
    cancel();api.current.resetHeld();
    setPage({kind:"listen",id:"sound",track:next,taken});
  }
  function collect() {
    if(!track)return;
    if(hud.travelling){cancel();return;}
    if(!signal.near){api.current.followSound(track);return;}
    if(!signal.tuned){api.current.faceSound(track);return;}
    const taken=gather(page.taken,track,signal);
    const next=tracks.find(p=>!taken.includes(p.note));
    if(next) {
      cue(track.tone);
      listen(next,taken);
    } else {
      api.current.resetHeld();
      audio.replay(taken);win("sound",{notes:taken,trail:taken});
    }
  }
  const actions={map:()=>showMap(),book:()=>openBook(),settings:()=>open("settings"),clock:()=>open("clock"),camera:photoMode};
  const handlers={
    ready:()=>{ready(true);audio.enter(settings);},manual:()=>assign(null),
    lost:()=>{
      const shore=places.ice;
      config.current.restore=hud.riding?{pos:shore.at,yaw:shore.yaw*Math.PI/180}:{pos:hud.pos,yaw:hud.yaw};
      audio.stopVoice();setPage(null);assign(null);lost(true);
    },
    status:h=>{
      audio.position({...h,quiet:!!reading||!!job||kind==="lens"});
      report(prev=>prev.pos===h.pos && prev.time===h.time && prev.yaw===h.yaw && prev.tilt===h.tilt &&
        prev.target===h.target && prev.travelling===h.travelling && prev.near===h.near &&
        prev.partner===h.partner && prev.canShare===h.canShare && prev.birds===h.birds && prev.watch===h.watch && !h.riding && !prev.riding?prev:h);
    },
    shortcut:code=>({KeyJ:actions.book,KeyB:actions.book,KeyM:actions.map,KeyP:actions.camera,KeyC:actions.camera,KeyV:()=>change("first",!settings.first)})[code]?.(),
    escape:()=>{if(page)hide();else if(hud.travelling||mission)cancel();else exit?.();},
    interact,act,settled,speaking:audio.speaking,arrive:arrived,shutter:saveShot,collect,cue,visibility:audio.pause,
    foot:()=>cue("foot",0,0,.32),
    blocked:()=>notify("这儿走不通，换条巷子试试。|That path is blocked. Try another alley."),
    finishIce:data=>{api.current.leaveIce();win("ice",data);}
  };
  useLayoutEffect(()=>{
    config.current={...settings,clockOffset,progress:book,play:job,paused:!!reading,track,restore:config.current.restore};
    events.current=handlers;
  });

  const nextQuest=nextArrivalQuest(book,mission?.task,hud.target);
  const questCard={...nextQuest,onClick:()=>nextQuest.id?showMap(nextQuest.id):openBook()};
  const gameProps={id,t,book,en:settings.en,cue,audio,frame,follow,launch,listen:()=>listen(tracks[0]),win:data=>win(id,data),
    settings,change,leave:hide};
  return <div className={"bj"+(settings.still?" bj-still":"")+(settings.en?" bj-en":"")}
    lang={settings.en?"en":"zh-CN"} onPointerDownCapture={()=>audio.unlock(settings)}>
    {mounted && <Viewport key={attempt} api={api} config={config} events={events}/>}
    {!loaded || error?<StationArrival city="北京什刹海|Shichahai, Beijing" region="北京 · 什刹海|Beijing · Shichahai"
      title="胡同年味|Hutong New Year" art="/places/beijing/arrival.webp" tr={t}
      subtitle="鼓楼回声、银锭观山，循着胡同灯火去团圆。|Follow the Drum Tower's echoes and hutong lanterns home."
      error={error?"立体街景没能载入，将以省电画质重试。|The 3D scene could not load. Retry in low power.":undefined}
      onRetry={()=>{lost(false);ready(false);setSettings({...settings,low:true});retry(n=>n+1);}}
      onBack={exit}/>:!page?<><Top mapPreview={<AtlasArt t={t} hud={hud}/>} {...{t,hud,settings,change,actions,exit,book,clockOffset}} task={questCard}
        lanterns={!mission&&lanternTrail("beijing",sites,hud.near?.id,id=>visit(id,false),{
          jump:id=>visit(id,true),moving:hud.travelling,stop:cancel})}/>
      <Walking {...{t,hud,api,settings,change,interact,mission:mission?.task,book,cancel,openMap:showMap}}/></>:
      job?<PlayBar {...gameProps} job={job} act={act}/>:
      kind==="ice"?<RideBar {...{t,hud,api,leave}}/>:
      kind==="listen"?<Listening {...{t,hud,api,track,signal,audio}} taken={page.taken}
        choose={target=>listen(target,page.taken)} leave={hide} act={collect}/>:
      kind==="lens"?<LensBar {...{t,hud,api}} close={hide} shot={saveShot}/>:
      <GuidePage {...{kind,t}} title={t(headings[kind])} close={hide}>
        {kind==="map" && <Guide {...{t,hud,book,visit,openBook}} play={dest=>interact(dest)} want={id}/>}
        {kind==="book" && <Journal {...{t,book,photo,visit,audio,openCard}} selected={id} openMap={showMap}/>}
        {kind==="card" && <Postcard {...{t,book,photo,audio,openBook}}/>}
        {["settings","clock"].includes(kind) && <Settings {...{t,settings,change}} timeOnly={kind==="clock"} camera={photoMode} reset={()=>visit("drum",true)}/>}
        {kind==="photo" && <div className="bj-photo">
          <div role="img" aria-label={t("照片|Snapshot")} style={{backgroundImage:"url("+page.image+")"}}/>
          <button className="bj-primary" onClick={()=>downloadPhoto(page.image)}><Download/>{t("保存照片|Save photo")}</button>
          <button className="bj-sub" onClick={hide}><Camera/>{t("继续取景|Continue")}</button>
        </div>}
      </GuidePage>}
    {notice && <div className="bj-toast" role="status">{t(notice)}</div>}
    {warning && <button className="bj-warn" onClick={()=>warn("")}><AlertCircle/>{t(warning)}</button>}
  </div>;
}
