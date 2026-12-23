"use client";
import {useCallback, useEffect, useRef, useState, useSyncExternalStore} from "react";
import {ArrowLeft, ArrowUpRight, BookOpen, Camera, Compass, Drum, Fish, Map, Moon, Settings2, Sun, UsersRound, X} from "lucide-react";
import {byId, spawn, parade} from "./village.mjs";
import {discoveries,riddles} from "./ox.mjs";
import {phases} from "./daylight.mjs";
import {journalStore, recordPhoto, earnedSeal, mark, furnish, trade} from "./journal.mjs";
import {stallAt,merchants,inStreet,remaining,canBuy} from "./street.mjs";
import {hamper} from "./pigments.mjs";
import {Workshop,crafts} from "./Workshop";
import {Pair} from "./Pair";
import {pairClient} from "./room-client.mjs";
import {Guide} from "./Guide";
import {Activity} from "./Activities";
import {Viewfinder} from "./Camera";
import {RiverIntro, RiverControls, RiverResult} from "./River";
import {Book} from "./Book";
import {soundscape} from "./sound.mjs";
import "./station.css";

const initial={pos:spawn.slice(0,2),yaw:spawn[2]*Math.PI/180,near:null,sky:1,minutes:720};
const timeString=m=>[Math.floor(m/60),m%60].map(v=>String(v).padStart(2,"0")).join(":");
const lang=(en,text)=>text?.split("|")[en?1:0]||text?.split("|")[0]||"";

function Joystick({api,t}) {
  const thumb=useRef(),id=useRef(null);
  const drag=e=>{
    if(e.pointerId!==id.current)return;
    const box=e.currentTarget.getBoundingClientRect(), radius=box.width*.31;
    const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;
    const scale=Math.max(radius,Math.hypot(x,y));
    thumb.current.style.transform=`translate(${x*radius/scale}px,${y*radius/scale}px)`;
    api.current?.joystick(x/scale,-y/scale);
  };
  const end=e=>{
    if(e.pointerId!==id.current)return;
    id.current=null;
    api.current?.joystick(0,0);
    thumb.current.style.transform="";
  };
  return <div role="group" aria-label={t("行走摇杆|Move joystick")} className="hc-stick"
    onPointerDown={e=>{id.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);drag(e);}}
    onPointerMove={drag} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
    <i/><b ref={thumb}/>
  </div>;
}

const subscribe=()=>()=>{};
export default function Hongcun(props) {
  const hydrated=useSyncExternalStore(subscribe,()=>true,()=>false);
  return hydrated?<Village {...props}/>:<div className="hc" aria-busy="true"/>;
}

function Village({en=false,mute=false,low=false,still=false,onClose,close,onMute,pairEnabled=true}) {
  const canvas=useRef(),api=useRef(),listener=useRef(),timer=useRef();
  const [english,setEnglish]=useState(en);
  const t=useCallback(text=>lang(english,text),[english]);
  const [phase,setPhase]=useState(0),[quiet,setQuiet]=useState(mute),[reduce,setReduce]=useState(()=>still||matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [marks,setMarks]=useState(true),[first,setFirst]=useState(false);
  const [lite,setLite]=useState(()=>low||matchMedia("(max-width: 680px)").matches),[retry,setRetry]=useState(0);
  const [client]=useState(()=>pairClient(pairEnabled));
  const connection=useSyncExternalStore(client.subscribe,client.snapshot);
  const room=connection.room;
  const [guestPhotos]=useState(()=>[]);
  const [guest]=useState(()=>journalStore(null));
  const [personal]=useState(()=>{
    try{return journalStore(window.localStorage);}
    catch{return journalStore(null);}
  });
  const temporary=client.initialGuest||connection.guest?guestPhotos:null;
  const journal=temporary?guest:personal;
  const {book,persistent:storage}=useSyncExternalStore(journal.subscribe,journal.snapshot);
  const setBook=journal.save;
  const [status,setStatus]=useState(initial),[ready,setReady]=useState(false),[error,fail]=useState(false);
  const [panel,show]=useState(client.invite?"pair":null),[note,setNote]=useState(""),[photo,setPhoto]=useState(null);
  const [bgm,setBgm]=useState(.35),[fx,setFx]=useState(.72);
  const [river,setRiver]=useState(null),[crossing,result]=useState(null);
  const [progress,count]=useState(null);
  const [cinema,setCinema]=useState(true);
  const inParade=status.tracking==="parade"||status.finale;
  const audio=useRef();
  useEffect(()=>{
    const track=soundscape();
    audio.current=track;
    return ()=>{track.dispose();audio.current=null;};
  },[]);
  useEffect(()=>{
    audio.current?.set({quiet,bgm,fx,water:["bridge","moon","canal","shore","corner"].includes(status.near),
      rain:book.rain&&(status.near==="inn"||photo==="rain")});
  },[quiet,bgm,fx,status.near,book.rain,photo]);
  const sound=useCallback((type,pan)=>audio.current?.play(type,pan),[]);
  function message(s) {
    setNote(s);
    clearTimeout(timer.current);
    timer.current=setTimeout(()=>setNote(""),3600);
  }
  useEffect(()=>()=>clearTimeout(timer.current),[]);

  useEffect(()=>client.start(()=>api.current?.pose()),[client]);
  const near=byId[status.near];
  function walk(kind,leg){
    if(kind==="parade"){
      if(!book.lamp)return;
      setPhase(4);
      setBook(b=>({...b,carry:true}));
      setCinema(!reduce);
      setFirst(false);
      count({index:0,total:parade.length});
      visit("bridge",false,"parade");
      message("先到灯巷集合，再绕月沼过画桥。|Meet in the lane, then circle the pond.");
    }else if(kind==="ox"){
      visit("shore",false,"ox");
      message("从古树出发，随一泓水穿村到南湖。|Follow the water from the trees to South Lake.");
    }else visit(leg===2?"moon":"canal",false,"water-"+leg);
  }
  function visit(id,instant=false,walk=null) {
    show(null);
    setPhoto(null);
    api.current?.compose(null);
    if(instant)api.current?.jump(id);
    else api.current?.go(id,walk);
  }
  function snapshot(id) {
    show(null);
    setPhoto(id);
    if(id==="parade")api.current?.routePhoto();
    else if(photo==="parade"&&!id)api.current?.unfreeze();
    else api.current?.compose(id);
  }
  function dismiss(){
    if(photo)snapshot(null);
    else show(null);
  }
  const street=inStreet(status.pos)&&!inParade,shop=street?stallAt(status.pos):-1;
  const basket=book.shopping;
  const owned=basket.includes(shop);
  const buyable=canBuy(basket,shop);
  const goStall=i=>{api.current?.stall(i);setNote("");};
  const nextShop=()=>goStall(hamper.findIndex((_,i)=>canBuy(basket,i)));
  function primary(){
    if(street){
      if(shop<0||(!owned&&!buyable)){
        if(basket.length===3)visit("inn");
        else nextShop();
        return;
      }
      if(!api.current?.atStall(shop))return;
      const next=trade(book,shop);
      if(next===book)return;
      setBook(next);sound(next.shopping.length===3?"seal":"cup");
      message(next.shopping.length===3?"三样齐了！回民宿摆年货吧。|Hamper ready! Bring it home.":owned?"已退回年货券|Vouchers returned":merchants[shop][2]);
    }else if(near&&near.id!=="market")show(near.id);
    else visit(near?"market":book.lamp?"moon":"lantern");
  }
  const friend=status.friend;
  function greet(){
    if(!api.current?.greet(friend))return;
    sound("seal");
    if(friend==="peer"){
      client.send({type:"greet"}).then(ok=>{if(!ok)message("同伴走远了，靠近再拜年吧。|Come closer to greet your friend.");});
      message("给同伴拜年啦！|Happy New Year, friend!");
    }else {
      const person=byId[friend]?.host||merchants[shop]?.[0];
      message(t(person)+" · "+t(shop>=0?merchants[shop][2]:"给你拜年啦，岁岁平安！|Wishing you a peaceful year!"));
    }
  }
  const marketAction=owned?t("退回|Return ")+t(hamper[shop][0]):buyable?
    t("买|Buy ")+t(hamper[shop][0])+" · "+hamper[shop][1]+t(" 券| tickets"):
    t(basket.length===3?"回家摆年货|Take home":"去下一摊|Next stall");
  useEffect(()=>{
    listener.current=(type,d)=>{
      if(type==="status")setStatus(d);
      if(type==="river")setRiver(d);
      if(type==="petal")sound(d==="hit"?"cup":"tap");
      if(type==="riverEnd"){
        setRiver(null);
        if(d){
          result(d);
          setBook(b=>({...b,blossoms:Math.max(d.score,b.blossoms)}));
          sound("seal");
          show("river-result");
        }
      }
      if(type==="lost"||type==="error"){if(d)console.error(d);fail(true);}
      if(type==="blocked")message("这边被挡住了，换个落脚点吧。|Try a different spot.");
      if(type==="drum")sound("stepDrum");
      if(type==="footstep")sound(d.parade?"stepDrum":"foot");
      if(type==="checkpoint"&&d.kind==="parade")count(d);
      if(type==="checkpoint"&&d.kind==="ox"&&discoveries.has(d.index)){
        const found=riddles[discoveries.get(d.index)];
        message(t(found.part)+" · "+t(byId[found.key].name));
        sound("cup");
      }
      if(type==="arrive"){
        if(d.kind==="ox")return;
        if(d.kind==="water-0"||d.kind==="water-1"){
          show(d.kind==="water-0"?"water-1":"water-2");return;
        }
        if(d.kind==="water-2"){
          setBook(b=>mark(b,"canal",{water:true}));
          message("找到月沼了！近路已记进手账。|Shortcut recorded. You found Moon Pond.");
          sound("seal");return;
        }
        if(d.kind==="parade"){
          setBook(b=>({...b,parade:true}));
          message("鱼灯过画桥 · 已得团圆章|Lanterns across the bridge · Seal earned");
          sound("seal");return;
        }
        if(d.id!=="market")message(byId[d.id].name);
      }
    };
  });
  const prefs=useRef({});
  useEffect(()=>{
    prefs.current={phase,still:reduce,paused:!!panel,marks,cinema,firstPerson:first,save:book,room,offset:connection.offset};
    api.current?.set(prefs.current);
  },[phase,reduce,panel,marks,cinema,first,book,room,connection.offset]);
  useEffect(()=>{
    const ctrl=new AbortController();
    import("./engine.mjs").then(({enter})=>{
      if(ctrl.signal.aborted)return;
      return enter(canvas.current,ctrl.signal,{...prefs.current,low:lite},
        (type,d)=>{if(!ctrl.signal.aborted)listener.current(type,d);});
    }).then(client=>{
      if(!client||ctrl.signal.aborted)return;
      api.current=client;
      client.set(prefs.current);
      setReady(true);
    }).catch(e=>{if(!ctrl.signal.aborted){console.error(e);fail(true);}});
    return ()=>{ctrl.abort();api.current=null;};
  },[lite,retry]);
  useEffect(()=>{
    const action=e=>{
      if(river){
        if((e.key==="Escape"||e.code==="KeyP")&&!e.repeat)api.current?.pauseRiver();
        return;
      }
      if(e.key==="Escape"){if(panel||photo)dismiss();else api.current?.stop(true);return;}
      if(e.target instanceof HTMLInputElement||e.repeat||e.metaKey||e.ctrlKey||e.altKey||panel||photo||!ready)return;
      if(e.code==="KeyB"&&friend&&!inParade&&!status.walking)greet();
      if(e.code==="KeyR"&&inParade)api.current?.wave();
      if(e.code==="KeyG"&&pairEnabled)show("pair");
      if(e.code==="KeyM")show("map");
      if(e.code==="KeyJ")show("book");
      if(e.code==="KeyE")primary();
      if(e.code==="KeyP")snapshot(inParade?"parade":"free");
    };
    window.addEventListener("keydown",action);
    return ()=>window.removeEventListener("keydown",action);
  });

  const startRiver=gentle=>{
    show(null);api.current?.startRiver(gentle);
  };
  const leave=onClose||close;
  async function setup(choice){
    if(!room){
      setBook(b=>furnish(b,choice));
    }else{
      const change=choice==="couplet"?{type:"couplet",id:book.couplet}:
        choice==="basket"?{type:"basket",items:book.market}:{type:"lamp",lamp:book.lamp,side:choice};
      const accepted=await client.send(change);
      if(!accepted)return false;
      setBook(b=>mark(b,"inn",typeof choice==="number"?{carry:false}:{}));
    }
    sound("seal");
    return true;
  }
  const play={t,book,save:setBook,visit,walk,sound,show,quiet,temporary,photo:snapshot,close:dismiss,
    setup,room,client};
  const arm=()=>audio.current?.open();
  const onPhoto=id=>setBook(b=>recordPhoto(b,id));
  return <div className={reduce?"hc is-still":"hc"} onPointerDownCapture={arm} onKeyDownCapture={arm} lang={english?"en":"zh-CN"}>
    <canvas ref={canvas} className="hc-view" aria-label={t("黄山宏村三维场景|Hongcun village in 3D")}/>
    {(!ready||error)&&<div className="hc-load">
      <Fish size={59} strokeWidth={1.2}/>
      <h1>{t("黄山宏村|Hongcun")}</h1>
      {error?<><p>{t("村景未能载入，请确认已开启 WebGL 2。|Could not load the village. Check WebGL 2.")}</p>
        <button onClick={()=>{fail(false);setReady(false);setLite(true);setRetry(k=>k+1);}}>{t("轻量模式重试|Retry in light mode")}</button></>:
        <p>{t("正在过画桥…|Crossing the bridge…")}</p>}
    </div>}
    {river&&!error&&<RiverControls {...{t,river,api}}/>}
    {ready&&!error&&!photo&&!panel&&!river&&<>
      <div className="hc-top">
        <div className="hc-title">
          {leave?<button onClick={leave} aria-label={t("返回九站|Leave village")}><ArrowLeft/></button>:<i>黄山</i>}
          <div><h1>{t("宏村|Hongcun")}</h1>
            <button className="hc-clock" onClick={()=>show("settings")}>
              {status.sky===3?<Moon/>:<Sun/>}{phase?t("回看|Replay")+" · ":""}{t(phases[status.sky+1])} {!phase&&timeString(status.minutes)}
            </button>
          </div>
        </div>
        <div className="hc-tools">
          <button onClick={()=>show("map")} aria-label={t("地图|Map")}><Map/><span>{t("地图|Map")}</span></button>
          <button onClick={()=>show("book")} aria-label={t("手账|Journal")}><BookOpen/><span>{t("手账|Journal")}</span>{earnedSeal(book)&&<i/>}</button>
          {pairEnabled&&<button onClick={()=>show("pair")} aria-label={t("同游|Friends")}><UsersRound/>{room&&<i className={room.partner&&!room.partner.away?"is-here":""}/>}</button>}
          <button onClick={()=>snapshot(inParade?"parade":"free")} aria-label={t("拍照|Camera")}><Camera/></button>
          <button onClick={()=>show("settings")} aria-label={t("设置|Settings")}><Settings2/></button>
        </div>
      </div>
      {inParade&&progress&&<div className="hc-parade">
        <span>{progress.index?t("灯队|Parade")+" "+progress.index+"/"+progress.total:t("去集合|On my way")}</span>
        <button onClick={()=>{setFirst(false);setCinema(!cinema||first);}}>{t(cinema&&!first?"跟随视角|Follow":"看全队|Full view")}</button>
        <button onClick={()=>snapshot("parade")}><Camera/>{t("合影|Photo")}</button>
      </div>}
      {street&&<div className="hc-street">
        <div><strong>{t("年货街|Market")}　{basket.length}/3 · {remaining(basket)} {t("券|left")}</strong>
        <span>{shop<0?t("点摊名带路，走近就能买|Pick a stall to walk there"):t(merchants[shop][0])+" · "+t(merchants[shop][1])}</span></div>
        <nav>{hamper.map(([item,price],i)=><button key={item} onClick={()=>goStall(i)} aria-pressed={i===shop}>
          {basket.includes(i)&&<i>✓</i>}{t(item)} <b>{price}</b></button>)}</nav>
        {shop>=0&&!owned&&!buyable&&basket.length<3&&<small>{t("券不够配齐三样，可以去别摊或回原摊退换。|Pick a cheaper item or return one.")}</small>}
      </div>}
      <div className="hc-controls">
        <Joystick api={api} t={t}/>
        <div className="hc-hints" hidden={street||!!friend}>{t(inParade?"按 R 应鼓举灯|Press R to lift the fish":"拖动环顾　·　点地行走　·　WASD 移动|Drag to look · Tap ground or use WASD")}</div>
        <div className="hc-action">
          {friend&&!inParade&&!status.walking&&<button className="hc-bow" aria-keyshortcuts="B" onClick={greet}><kbd aria-hidden="true">B</kbd>{t(friend==="peer"?"向同伴拜年|Greet friend":"拜年|Bow")}</button>}
          {street&&basket.length===3&&owned&&!status.walking&&<button className="hc-bow" onClick={()=>visit("inn")}>{t("回家摆年货|Take home")}</button>}
          {inParade?<button className="hc-wave" onClick={()=>api.current?.wave()}><Drum/>{t("应鼓举灯|Lift fish")}</button>:
          <button className="hc-north" aria-label={t("回正视角|Center camera")} onClick={()=>api.current?.center()}><Compass/></button>}
          {inParade?<button className="hc-do" onClick={()=>api.current?.stop(true)}><X/>{t(status.finale?"散场|Finish":"退出灯队|Leave")}</button>:status.walking?<button className="hc-do" onClick={()=>api.current?.stop(true)}><X/>{t("停下|Stop")} {status.goal&&" · "+t(status.tracking==="ox"?"寻牛|Ox walk":byId[status.goal].name)}</button>:
            <button className="hc-do" onClick={primary}><Fish/>{street?marketAction:near?t(near.action):t(book.lamp?"去月沼|Moon Pond":"去扎鱼灯|Make a lantern")}<ArrowUpRight/></button>}
        </div>
      </div>
    </>}
    {crafts.includes(panel)&&<Workshop key={panel} id={panel} {...play} reduce={reduce}/>}
    {panel&&!crafts.includes(panel)&&<div className="hc-veil" onClick={dismiss}>
      <div className={"hc-sheet"+(panel==="map"?" hc-guide":"")} role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
        <button className="hc-close" onClick={dismiss} aria-label={t("关闭|Close")}><X/></button>
        {panel==="settings"&&<>
          <h2>{t("天光与游览|Visit settings")}</h2>
          <div className="hc-row">{phases.map((text,i)=><button key={text} aria-pressed={phase===i} onClick={()=>setPhase(i)}>{t(text)}</button>)}</div>
          <div className="hc-row">{[
            ["声音|Sound",!quiet,()=>{onMute?.(!quiet);setQuiet(!quiet);audio.current?.set({quiet:!quiet});if(quiet)arm();}],
            ["减弱动态|Reduce motion",reduce,()=>setReduce(!reduce)],
            ["带路光点|Trail dots",marks,()=>setMarks(!marks)],
            ["第一人称|First person",first,()=>setFirst(!first)],
          ].map(([s,active,click])=><button key={s} aria-pressed={active} onClick={click}>{t(s)}</button>)}
          <button onClick={()=>setEnglish(!english)}>{english?"简体中文":"English"}</button></div>
          <label className="hc-volume">{t("配乐|Music")}<input className="hc-range" type="range" min="0" max="1" step=".05" disabled={quiet} value={bgm} onChange={e=>setBgm(+e.target.value)}/></label>
          <label className="hc-volume">{t("环境与动作|Effects")}<input className="hc-range" type="range" min="0" max="1" step=".05" disabled={quiet} value={fx} onChange={e=>setFx(+e.target.value)}/></label>
          <p className="hc-dim">{t("拖动环顾，点地或摇杆行走。键盘用 WASD 移动，方向键转向，E 互动，M 地图，J 手账，P 拍照，Esc 返回。|Drag to look, tap to walk. WASD to move, arrows to turn, E to interact, M map, J journal, P camera, Esc back.")}</p>
        </>}
        {panel==="map"&&<Guide {...play} status={status} peers={room?.partner&&!room.partner.away?[room.partner]:[]}/>}
        {pairEnabled&&panel==="pair"&&<Pair {...play} {...{connection,status,api}} connect={code=>client.connect(code,book.home)}/>}
        {panel==="river"&&<RiverIntro {...play} start={startRiver}/>}
        {panel==="river-result"&&<RiverResult {...play} crossing={crossing} start={startRiver}/>}
        {(panel==="book"||panel==="album")&&<Book {...play} album={panel==="album"}/>}
        {(byId[panel]||panel==="rain"||panel.startsWith("water-"))&&<Activity key={panel} panel={panel} {...play}/>}
      </div>
    </div>}
    {photo&&<Viewfinder key={photo} {...{id:photo,api,status,t,close:dismiss,setPhase,phase,sound,earned:onPhoto,visit,show,book,temporary}}/>}
    {note&&!panel&&!photo&&!river&&<div role="status" className={street?"hc-note hc-market-note":"hc-note"}>{t(note)}</div>}
    {!storage&&!temporary&&<div className="hc-storage">{t("本次进度仅保留在当前页面|This visit is in memory only")}</div>}
  </div>;
}
