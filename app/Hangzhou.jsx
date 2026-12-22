"use client";
import { useEffect, useRef, useState } from "react";
import HangzhouView from "./HangzhouView";
import { HANGZHOU_LAKE_REGIONS, westLakePhase } from "./hangzhou-scenes.mjs";
import {
  applyHangzhouAction, HANGZHOU_SCENES, HANGZHOU_SEALS_KEY,
  hangzhouControls, hangzhouSealIds, initHangzhouPlay, recordHangzhouSeal,
} from "./hangzhou-play.mjs";

import { HANGZHOU_ROOM_QUERY, HANGZHOU_ROOM_MESSAGES, createHangzhouRoomCode, createHangzhouMember, requestHangzhouRoom, syncThreePoolsPlay } from "./hangzhou-room.mjs";

import {isDragonCode,DRAGON_ROLES,DRAGON_WAYPOINTS} from "./hangzhou-dragon.mjs";

const sceneById = new Map(HANGZHOU_SCENES.map(x=>[x.id,x]));
const names = [
  "Broken Bridge in Winter","Autumn Moon over the Calm Lake","Spring Dawn on Su Causeway",
  "Lotus Garden","Twin Peaks Piercing the Clouds","Viewing Fish at Flower Harbor",
  "Three Pools Mirroring the Moon","Leifeng Pagoda at Sunset","Evening Bell at Nanping","Orioles Singing in the Willows"
];
const EN = new Map(HANGZHOU_SCENES.map((x,i)=>[x.id,names[i]]));
const PHASE_NAMES=["朝","昼","暮","夜"];
const WISH_KEY="west-lake-ten-wish-v1";
const BOAT_SESSION_KEY="west-lake-room-current-seat-v1";
const PHASE_TEXT=["晨景","昼景","暮景","夜景"];
function LotusCut({pieces}){
  if(!pieces?.length)return null;
  return <div className="hz-lotus-tile" role="img" aria-label={"荷纹窗花：" + pieces.map(x=>({stem:"荷梗",leaf:"荷叶",petal:"荷瓣"})[x]).join("、")}>
    <svg viewBox="0 0 160 160" aria-hidden="true">
      <circle cx="80" cy="80" r="70" fill="#f7e6c7" stroke="#b98045" strokeWidth="2"/>
      <circle cx="80" cy="80" r="62" fill="none" stroke="#d3ac76" strokeDasharray="2 4"/>
      <path d="M80 67C83 88 74 100 79 128" stroke="#a1362b" strokeWidth="6" strokeLinecap="round" fill="none"/>
      {pieces.includes("leaf") && <g fill="#a1362b"><path d="M76 110C61 112 47 103 36 89C57 86 68 88 76 110Z"/><path d="M83 102C88 86 102 82 124 85C111 102 98 105 83 102Z"/></g>}
      {pieces.includes("petal") && <g fill="#a1362b"><path d="M80 80C65 62 67 48 80 35C93 49 94 62 80 80Z"/><path d="M75 83C49 82 44 67 43 50C61 54 68 61 75 83Z"/><path d="M85 83C111 82 116 67 117 50C99 54 92 61 85 83Z"/><path d="M74 87C57 87 44 84 35 70C50 68 61 71 74 87Z"/><path d="M86 87C103 87 116 84 125 70C110 68 99 71 86 87Z"/></g>}
    </svg>
    <span>{pieces.length===3?"荷纹窗花 · 已拼成":"荷纹窗花 · "+pieces.length+"/3"}</span>
  </div>;
}
function chime(id, state, ref, mute) {
  if (mute || !["evening-bell","willow-shore"].includes(id)) return;
  try {
    if(!ref.current||ref.current.state==="closed")ref.current=new (window.AudioContext || window.webkitAudioContext)();
    const ctx=ref.current;
    if(ctx.state!=="running")ctx.resume().catch(()=>{});
    const bell=id==="evening-bell";
    for(let j=0;j<(bell?5:3);j++){
      const o=ctx.createOscillator(), env=ctx.createGain();
      const start=ctx.currentTime+(bell?0:j*.09);
      const end=start+(bell?3.6-j*.28:.13);
      o.frequency.value=bell?[177,238,379,540,718][j]:[1780,2190,1820][j];
      env.gain.setValueAtTime(.0001,start);
      env.gain.exponentialRampToValueAtTime(bell?.056/(j+1):.038,start+.018);
      env.gain.exponentialRampToValueAtTime(.0001,end);
      o.connect(env);
      if(!bell && ctx.createStereoPanner){
        const stereo=ctx.createStereoPanner();stereo.pan.value=state.findSide==="left"?-.84:.84;
        env.connect(stereo);stereo.connect(ctx.destination);
      }else env.connect(ctx.destination);
      o.start(start);o.stop(end);
    }
  }catch{}
}
export default function Hangzhou({ en, still, mute, onClose, onPier }) {
  const [play,setPlay]=useState(null), [status,setStatus]=useState("loading"), [seals,setSeals]=useState([]);
  const [phase,setPhase]=useState(null), [wish,setWish]=useState(""), [savedWish,setSavedWish]=useState("");
  const [listenUntil,setListenUntil]=useState(0), [route,setRoute]=useState(""), [photo,setPhoto]=useState("");
  const capture=useRef(null);
  const audio=useRef(null), gate=useRef(null), latest=useRef(null), header=useRef(null);
  const [boat,setBoat]=useState(null), [boatMessage,setBoatMessage]=useState(""), [boatBusy,setBoatBusy]=useState(false);
  const [invite,setInvite]=useState(""), [copied,setCopied]=useState(false);
  const currentBoat=useRef(null), boatLock=useRef(null), active=useRef(true);
  function acceptBoatSnapshot(code,snap) {
    const now=currentBoat.current;
    if(!snap?.role||!now||now.code!==code||snap.revision<(now.snapshot?.revision??-1))return;
    const next={...now,snapshot:snap};currentBoat.current=next;setBoat(next);
    if(latest.current?.id==="three-pools"&&snap.mode!=="dragon"){
      const synced=syncThreePoolsPlay(latest.current,snap);latest.current=synced;setPlay(synced);
    }
  }
  async function boatAction(action) {
    const v=currentBoat.current;
    if(!v||boatLock.current===v.member)return;
    const mutates=action!=="poll";
    if(mutates){boatLock.current=v.member;setBoatBusy(true);}
    try {
      const {snapshot,error}=await requestHangzhouRoom({code:v.code,member:v.member,action,revision:v.snapshot?.revision});
      if(!active.current||currentBoat.current?.member!==v.member)return;
      acceptBoatSnapshot(v.code,snapshot);
      if (!error&&mutates) setBoatMessage("");
      else if (action!=="poll" || error==="missing_room" || error==="not_joined") setBoatMessage(HANGZHOU_ROOM_MESSAGES[error]||HANGZHOU_ROOM_MESSAGES.unavailable);
    }catch{if(active.current&&action!=="poll")setBoatMessage(HANGZHOU_ROOM_MESSAGES.unavailable);}
    finally{if(mutates&&boatLock.current===v.member){boatLock.current=null;if(active.current)setBoatBusy(false);}}
  }
  function openBoat(knownCode,dragon=false) {
    const c=knownCode||((dragon?"d-":"")+createHangzhouRoomCode());
    if(!/^(?:d-)?[0-9a-f]{32}$/.test(c))return;
    if(dragon||isDragonCode(c))setStatus("loading");
    let member=createHangzhouMember();
    try{
      const saved=JSON.parse(sessionStorage.getItem(BOAT_SESSION_KEY)||"null");
      if(saved?.code===c&&/^[0-9a-f]{32}$/.test(saved.member)&&saved.member!==c)member=saved.member;
      sessionStorage.setItem(BOAT_SESSION_KEY,JSON.stringify({code:c,member}));
    }catch{}
    const initial={code:c,member,snapshot:null};
    currentBoat.current=initial;setBoat(initial);setCopied(false);setBoatMessage("");
    const u=new URL(location.href);u.hash="";u.searchParams.set(HANGZHOU_ROOM_QUERY,c);
    setInvite(u.href);history.replaceState(null,"",u);boatAction("join");
  }
  function stopBoat() {
    const v=currentBoat.current;currentBoat.current=null;setBoat(null);setInvite("");setBoatMessage("");
    try{sessionStorage.removeItem(BOAT_SESSION_KEY);}catch{}
    if(v?.snapshot?.role)requestHangzhouRoom({code:v.code,member:v.member,action:"leave",revision:v.snapshot.revision}).catch(()=>{});
    const u=new URL(location.href);if(u.searchParams.has(HANGZHOU_ROOM_QUERY)){u.searchParams.delete(HANGZHOU_ROOM_QUERY);history.replaceState(null,"",u);}
  }
  async function copyInvite(){
    try{await navigator.clipboard.writeText(invite);setCopied(true);}catch{setCopied(false);}
  }
  useEffect(()=>{
    active.current=true;
    const code=new URLSearchParams(location.search).get(HANGZHOU_ROOM_QUERY);
    if (code && /^(?:d-)?[0-9a-f]{32}$/.test(code)) {start("three-pools");openBoat(code);}
    return ()=>{ active.current=false; };
  },[]);
  useEffect(()=>{
    if(!boat?.snapshot?.role)return;
    const id=setInterval(()=>{if(document.visibilityState!=="hidden")boatAction("poll");},1600);
    return ()=>clearInterval(id);
  },[boat?.code,boat?.snapshot?.role]);
  useEffect(()=>{
    try{
      setSeals(hangzhouSealIds(localStorage.getItem(HANGZHOU_SEALS_KEY)));
      setSavedWish(localStorage.getItem(WISH_KEY)||"");
    }catch{}
    return ()=>{const ctx=audio.current;audio.current=null;if(ctx&&ctx.state!=="closed")ctx.close().catch(()=>{});};
  },[]);
  useEffect(()=>{
    if(!listenUntil)return;
    const id=window.setTimeout(()=>setListenUntil(0),Math.max(0,listenUntil-Date.now()));
    return ()=>clearTimeout(id);
  },[listenUntil]);
  useEffect(()=>{header.current?.focus();},[play?.id]);
  const ui=(z,e)=>en?e:z;
  function start(id){
    const p=westLakePhase();
    setPhase(p);setStatus("loading");setWish("");setPhoto("");setListenUntil(0);
    const s=initHangzhouPlay(id,{phase:PHASE_NAMES[p],findSide:Math.random()<.5?"left":"right"});
    latest.current=s;setPlay(s);
  }
  function leave(){stopBoat();latest.current=null;setPlay(null);setListenUntil(0);}
  function click(id){
    if (currentBoat.current && latest.current?.id==="three-pools" && ["row","lamp","reset"].includes(id)) {
      boatAction(id);return;
    }
    if(status!=="ready"||!latest.current||(id==="settle"&&listenUntil))return;
    const now=performance.now();
    if(gate.current?.id===id&&now-gate.current.at<145)return;
    gate.current={id,at:now};
    const current=latest.current;
    const next=applyHangzhouAction(current,id==="wish"?{id,value:wish}:id);
    latest.current=next;setPlay(next);
    if(id==="listen"){
      chime(current.id,current,audio,mute);
      if(current.id==="evening-bell")setListenUntil(Date.now()+2500);
    }
    if(id==="reset")setPhoto("");
    if(next.complete && !current.complete) {
      if(id==="capture" || id==="print") { const image=capture.current?.(); if(image) setPhoto(image); }
      setSeals(prev=>{
        const n=recordHangzhouSeal(prev,next);
        try{localStorage.setItem(HANGZHOU_SEALS_KEY,JSON.stringify(n));}catch{}
        return n;
      });
      if (next.view.wish) {
        setSavedWish(next.view.wish);
        try{localStorage.setItem(WISH_KEY,next.view.wish);}catch{}
      }
    }
  }
  function changePhase(n){
    if(!play||!latest.current||phase===n)return;
    setPhase(n);setStatus("loading");
    const next={...latest.current,phase:PHASE_NAMES[n]};latest.current=next;setPlay(next);
  }
  const metadata=play && sceneById.get(play.id);
  const view=play?.view ?? {};
  const controls=play?hangzhouControls(play).filter(x=>{
    if(!boat||play.id!=="three-pools")return true;
    const b=boat.snapshot;
    if(!b||b.mode==="dragon")return false;
    if(x.id==="row")return b.participants===2 && b.role==="row";
    if(x.id==="lamp")return b.participants===2 && b.role==="lamp";
    if(x.id==="reset")return false;
    return b.complete;
  }):[];
  const dragon=Boolean(boat&&isDragonCode(boat.code));
  const dragonSnapshot=dragon?boat.snapshot:null;
  const [dragonPhoto,setDragonPhoto]=useState("");
  useEffect(()=>setDragonPhoto(""),[boat?.code]);
  const adjustment={
    dragon,dragonLeg:dragonSnapshot?.leg??0,
    travel:Math.max((view.walk||0)*.114,(view.strokes||0)*.095),
    zoom: view.focus===1?.11:0,
    yaw: play?.id==="twin-peaks"?(view.lens===1?0:view.lens===2?.25:-.22):view.side==="left"?-.28:view.side==="right"?.28:(view.lens===1?.22:view.lens===2?-.33:0),
    walk:view.walk,lens:view.lens,lamp:view.lamp,side:view.side, fog:play?.id==="twin-peaks" && view.fog, paper:view.paper, fish:view.fish, strokes:view.strokes
  };
  return <section className={"hz-shell "+(play?"hz-in-scene":"hz-atlas")} aria-label={ui("杭州西湖十景","Ten Scenes of West Lake")}>
    {play && <HangzhouView id={play.id} phase={phase} adjustment={adjustment} still={still} onStatus={setStatus} captureRef={capture}/>}
    <header className="hz-top">
      <button onClick={play?leave:onClose}>{play?ui("返回十景","Back to ten scenes"):ui("返回九站","Back to nine stops")}</button>
      <span className="hz-count">{ui("十景手账","Scene journal")} · {seals.length}/10</span>
      {!play && <button onClick={onPier}>{ui("灯船同游","Lantern boat co-op")}</button>}
    </header>
    {play ? <>
      <div className="hz-place">
        <p>{metadata.district} · {ui(PHASE_TEXT[phase],"Playtime view")} {phase!==westLakePhase() && " · 观景回放"}</p>
        <h2 tabIndex={-1} ref={header}>{ui(metadata.title,EN.get(play.id))}</h2>
        <div className="hz-phases" aria-label={ui("观景时段回放","Replay lighting")}>
          {PHASE_TEXT.map((label,n)=><button key={label} aria-pressed={phase===n} onClick={()=>changePhase(n)}>{ui(label,["AM","Day","Dusk","Night"][n])}</button>)}
        </div>
      </div>
      {status!=="ready" && <div className="hz-load" role="status">{status==="loading"?"正在载入 Blender 场景…":"场景暂时无法显示。可返回十景或刷新再试。"}</div>}
      {play.id==="lotus-garden"&&<LotusCut pieces={view.paper}/>}
      <div className="hz-tray">
        <div className="hz-feed" aria-live="polite">
          <p>{play.feedback}</p>
          {play.complete && <strong>印记 · {play.reward}</strong>}
          {photo && <a className="hz-postcard" href={photo} download={metadata.title+"-年到万家.jpg"}>保存本景明信片</a>}
          {play.id==="three-pools" && !boat && <p><button disabled={status!=="ready"} onClick={()=>openBoat()}>邀请同游 · 双人分工</button><button disabled={status!=="ready"} onClick={()=>openBoat(null,true)}>组队乘龙舟 · 2–4 人</button></p>}
          {play.id==="three-pools" && boat && <div className="hz-boat">
            <p>{boatMessage||(dragon&&dragonSnapshot?.role?`龙舟 ${dragonSnapshot.participants}/4 · ${DRAGON_ROLES[dragonSnapshot.role-1]} · ${dragonSnapshot.leg}/3 段 · ${DRAGON_WAYPOINTS[dragonSnapshot.leg]}`:(!boat.snapshot?"正在连接同游房间…":boat.snapshot.participants<2?"等同伴加入，再一起游湖。":`同游 ${boat.snapshot.participants}/2 · 你负责${boat.snapshot.role==="row"?"划桨":"挂灯"} · ${boat.snapshot.strokes}/3 桨${boat.snapshot.lamp?" · 灯已挂好":""}`))}</p>
            {invite && <div className="hz-invite"><input aria-label="同游链接" value={invite} readOnly onFocus={e=>e.target.select()}/><button onClick={copyInvite}>{copied?"已复制":"复制邀请"}</button></div>}
            {!dragon && boat.snapshot?.participants===2 && <><button disabled={boatBusy||boat.snapshot.swapRequestedByMe} onClick={()=>boatAction("swap")}>{boat.snapshot.swapPending?"确认换位":"邀请换位"}</button><button disabled={boatBusy||boat.snapshot.resetRequestedByMe} onClick={()=>boatAction("reset")}>{boat.snapshot.resetPending?"确认重玩":"邀请重玩"}</button></>}
            {dragon&&dragonSnapshot?.role && <>
              <p>{dragonSnapshot.complete?"全队抵达，可拍下回望湖景。":dragonSnapshot.participants<2?"等至少一位同伴上船。每一段都由当前队员一起推进。":`本段准备 ${dragonSnapshot.readyCount}/${dragonSnapshot.participants}`}</p>
              {dragonSnapshot.complete?<button disabled={status!=="ready"} onClick={()=>setDragonPhoto(capture.current?.()||"")}>拍龙舟纪念照</button>:
              <button disabled={status!=="ready"||boatBusy||dragonSnapshot.readyByMe||dragonSnapshot.participants<2} onClick={()=>boatAction("paddle")}>{["应鼓发令","左桨就位","右桨就位","稳舵就位"][dragonSnapshot.role-1]}</button>}
              {dragonPhoto&&<a className="hz-postcard" href={dragonPhoto} download="西湖龙舟同游.jpg">保存龙舟纪念照</a>}
            </>}
            {!boat.snapshot?.role && <button disabled={boatBusy} onClick={()=>boatAction("join")}>重试加入</button>}
            <button onClick={()=>{stopBoat();start("three-pools");}}>退出同游</button>
          </div>}
        </div>
        {controls.some(x=>x.id==="wish") && <label className="hz-wish"><span>写给新一年的一句话</span><input maxLength={70} value={wish} onChange={e=>setWish(e.target.value)} placeholder="只保存在本机"/></label>}

        <div className="hz-controls">{controls.map(x=><button disabled={status!=="ready"||boatBusy||(x.id==="settle"&&!!listenUntil)} key={x.id} onClick={()=>click(x.id)}>{x.label}</button>)}</div>
      </div>
    </>:<div className="hz-guides">
      <p className="hz-kicker">杭州站 / WEST LAKE</p>
      <h2 tabIndex={-1} ref={header}>{ui("沿湖收十景","Ten scenes around the lake")}</h2>
      <p className="hz-deck">{ui("白堤、苏堤、湖心与南东岸。按真实方位分区，自由选择一景走进去。春节互动为游戏设计。","Pick any scene along the causeways, on the lake or by the shore. Festival activities are designed for the game.")}</p>
      <nav className="hz-filters" aria-label={ui("按区域筛选","Filter by shore")}>
        <button onClick={()=>setRoute("")} aria-pressed={!route}>全部</button>
        {HANGZHOU_LAKE_REGIONS.map(([zh,eng])=><button key={zh} onClick={()=>setRoute(zh)} aria-pressed={route===zh}>{ui(zh,eng)}</button>)}
      </nav>
      {HANGZHOU_LAKE_REGIONS.filter(([zh])=>!route||route===zh).map(([zh,eng,ids])=><section className="hz-region" key={zh}>
        <h3>{ui(zh,eng)}</h3>
        <ul>{ids.map(id=>{const x=sceneById.get(id);return <li key={id}><button onClick={()=>start(id)}><span className="hz-region-name">{ui(x.title,EN.get(id))}</span><span>{seals.includes(id)?"已收印记":"进入景点"}</span></button></li>})}</ul>
      </section>)}
      {savedWish&&<p className="hz-local-note">本机手账 · {savedWish}</p>}
    </div>}
  </section>;
}
