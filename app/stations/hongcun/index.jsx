"use client";
import {useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore} from "react";
import {ArrowUpRight, Camera, Compass, Drum, Eye, Fish, PersonStanding, UsersRound, X} from "lucide-react";
import {byId, spawn, parade} from "./village.mjs";
import {discoveries,riddles} from "./ox.mjs";
import {phases} from "./daylight.mjs";
import {journalStore, recordPhoto, earnedSeal, mark, furnish, trade} from "./journal.mjs";
import {stallAt,merchants,inStreet,remaining,canBuy} from "./street.mjs";
import {hamper} from "./pigments.mjs";
import {LanternStudio} from "./Lantern";
import {Workshop,crafts} from "./Workshop";
import {Pair} from "./Pair";
import {pairClient} from "./room-client.mjs";
import {Guide} from "./Guide";
import {FollowWater} from "./Observe";
import {Activity} from "./Activities";
import {Viewfinder} from "./Camera";
import {RiverIntro, RiverControls, RiverResult} from "./River";
import {Book} from "./Book";
import {soundscape} from "./sound.mjs";
import {complete,destination,fieldIds,progress as questProgress} from "./quests.mjs";
import {Opening} from "./Opening";
import HongcunArrival from "./loading";
import {QuestBook,Experience} from "./QuestBook";
import {CloseUp} from "./CloseUp";
import {StationHeader,useStationLanguage} from "../../station-ui/StationUI.jsx";
import "./adventure.css";

const initial={pos:spawn.slice(0,2),yaw:spawn[2]*Math.PI/180,near:null,sky:1,minutes:720};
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
  return hydrated?<Village {...props}/>:<HongcunArrival en={props.en} onClose={props.onClose||props.close}/>;
}

function Village({en=false,mute=false,low=false,still=false,onClose,close,onMute,pairEnabled=true,onLanguage,clockOffset=0}) {
  const canvas=useRef(),api=useRef(),listener=useRef(),timer=useRef();
  const [english,setEnglish]=useStationLanguage(en,onLanguage,en);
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
  const quest=useMemo(()=>questProgress(book),[book]);
  const [gain,award]=useState(null),burst=useRef();
  const [entered,enterVillage]=useState(false),[choice,choose]=useState(null),pending=useRef(null);
  const [guided,follow]=useState(false),[field,focus]=useState(null);
  const setBook=useCallback(update=>{
    const old=journal.snapshot().book;
    journal.save(update);
    const next=journal.snapshot().book;
    if(old===next)return;
    const prev=questProgress(old),now=questProgress(next);
    if(now.xp>prev.xp){
      const up=now.level>prev.level;
      const found=next.journey.chapter>old.journey.chapter?now.paths[0].steps[old.journey.chapter].id:null;
      award({amount:now.xp-prev.xp,level:now.level,up,found});
      clearTimeout(burst.current);
      burst.current=setTimeout(()=>award(null),up?3700:2300);
    }
  },[journal]);
  const [status,setStatus]=useState(initial),[ready,setReady]=useState(false),[error,fail]=useState(false);
  const [transfer,setTransfer]=useState(null);
  const [panel,show]=useState(client.invite?"pair":null),[note,setNote]=useState(""),[photo,setPhoto]=useState(null);
  const [bgm,setBgm]=useState(.35),[fx,setFx]=useState(.72);
  const [river,setRiver]=useState(null),[crossing,result]=useState(null);
  const [progress,count]=useState(null);
  const [cinema,setCinema]=useState(true);
  const atGate=!entered||!ready||error;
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
  useEffect(()=>()=>{clearTimeout(timer.current);clearTimeout(burst.current);},[]);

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
  function exitField(){
    api.current?.focus(null);
    focus(null);
  }
  function board(){exitField();show("quests");}
  function pin(goal){
    if(goal?.path&&goal.path!==book.journey.pin){
      setBook(b=>({...b,journey:{...b.journey,pin:goal.path}}));
    }
  }
  function track(goal){
    const display=!!goal&&(!guided||quest.current?.id!==goal.path);
    follow(display);
    if(display)pin(goal);
    if(status.tracking?.startsWith("quest:")||status.tracking?.startsWith("water-"))api.current?.stop();
    show(null);
  }
  const waterGoal=quest.paths.find(c=>c.id==="water").steps[0];
  const takeHome=()=>guide(quest.paths.find(c=>c.id==="table").steps[2]);
  function atGoal(goal){
    // Check the live pose. The lower-frequency HUD may still be one step behind.
    if(!goal||!api.current?.inReach(goal.place))return;
    setNote("");
    if(fieldIds.includes(goal.id)||goal.id==="upstream")focus(goal);
    else if(goal.id==="ox")show("ox");
    else if(goal.id==="petals")show("river");
    else if(goal.id==="parade")walk("parade");
    else if(goal.id==="greet"){
      api.current.faceFriend("trees");
      message("按「拜年」，给桂婶道一声新春好。|Press Bow to greet Aunt Gui.");
    }
    else if(goal.place==="market")nextShop();
    else show(goal.place);
  }
  function guide(goal,instant=false){
    if(!goal)return board();
    const target=destination(goal,book);
    exitField();show(null);setPhoto(null);setNote("");
    follow(true);
    pin(goal);
    api.current?.compose(null);
    if(instant)api.current?.jump(target.place);
    if(api.current?.inReach(target.place))atGoal(target);
    else api.current?.go(target.place,"quest:"+goal.id);
  }
  function launch(mode){
    pending.current=null;
    enterVillage(true);choose(null);
    if(client.invite){show("pair");return;}
    if(mode==="story"){
      follow(true);
      setFirst(true);
      if(quest.goal){
        guide(quest.goal);
        if(quest.goal.id==="letter")message("阿竹的领头鱼丢了三片金鳞，去画桥下捞信吧！|Help A-Zhu find three missing scales. Look below the bridge.");
      }
      else board();
    }else setFirst(false);
  }
  function start(mode){
    if(ready)launch(mode);
    else{pending.current=mode;choose(mode);}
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
  const nextShop=()=>{
    const i=hamper.findIndex((_,i)=>canBuy(basket,i));
    goStall(i>=0?i:basket[0]);
  };
  const target=guided&&destination(quest.goal,book);
  const activeHere=target&&target.place===near?.id&&!street&&target.id!=="greet";
  function primary(){
    if(activeHere)return guide(quest.goal);
    if(street){
      if(shop<0||(!owned&&!buyable)){
        if(basket.length===3)takeHome();
        else nextShop();
        return;
      }
      if(!api.current?.atStall(shop))return;
      const next=trade(book,shop);
      if(next===book)return;
      setBook(next);sound(next.shopping.length===3?"seal":"cup");
      message(next.shopping.length===3?"三样齐了！回民宿摆年货吧。|Hamper ready! Bring it home.":owned?"已退回年货券|Vouchers returned":merchants[shop][2]);
    }else if(near?.id==="canal")atGoal(waterGoal);
    else if(near?.id==="corner")atGoal(quest.paths.find(c=>c.id==="drums").steps.find(s=>s.id==="drum"));
    else if(near&&near.id!=="market")show(near.id);
    else visit(near?"market":book.lamp?"moon":"lantern");
  }
  const friend=status.friend;
  function greet(){
    if(!api.current?.greet(friend))return;
    sound("seal");
    if(friend==="peer"){
      client.send({type:"greet"}).then(ok=>{
        if(ok)setBook(b=>complete(b,"greet"));
        message(ok?"给同伴拜年啦！|Happy New Year, friend!":"同伴走远了，靠近再拜年吧。|Come closer to greet your friend.");
      });
    }else {
      setBook(b=>complete(b,"greet"));
      const person=byId[friend]?.host||merchants[shop]?.[0];
      message(t(person)+" · "+t(shop>=0?merchants[shop][2]:"给你拜年啦，岁岁平安！|Wishing you a peaceful year!"));
    }
  }
  const marketAction=owned?t("退回|Return ")+t(hamper[shop][0]):buyable?
    t("买|Buy ")+t(hamper[shop][0])+" · "+hamper[shop][1]+t(" 券| tickets"):
    t(basket.length===3?"回家摆年货|Take home":"去下一摊|Next stall");
  useEffect(()=>{
    listener.current=(type,d)=>{
      if(type==="loading")setTransfer(d);
      if(type==="start")launch(d);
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
        if(d.kind?.startsWith("quest:")){
          const goal=quest.paths.flatMap(c=>c.steps).find(s=>s.id===d.kind.slice(6));
          if(goal)atGoal(destination(goal,book));
          return;
        }
        if(d.kind==="ox")return;
        if(d.kind==="water-0"||d.kind==="water-1"){
          focus({...waterGoal,leg:d.kind==="water-0"?1:2});return;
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
    prefs.current={phase,still:reduce,paused:!!panel||atGate,level:quest.level,marks,cinema,firstPerson:first,save:book,room,offset:room?connection.offset:clockOffset};
    api.current?.set(prefs.current);
  },[phase,reduce,panel,atGate,quest.level,marks,cinema,first,book,room,connection.offset,clockOffset]);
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
      if(pending.current)listener.current("start",pending.current);
    }).catch(e=>{if(!ctrl.signal.aborted){console.error(e);fail(true);}});
    return ()=>{ctrl.abort();api.current=null;};
  },[lite,retry]);
  useEffect(()=>{
    const action=e=>{
      if(atGate||field)return;
      if(river){
        if((e.key==="Escape"||e.code==="KeyP")&&!e.repeat)api.current?.pauseRiver();
        return;
      }
      if(e.key==="Escape"){if(panel||photo)dismiss();else api.current?.stop(true);return;}
      if(e.target instanceof HTMLInputElement||e.repeat||e.metaKey||e.ctrlKey||e.altKey||panel||photo||!ready)return;
      if(e.code==="KeyV")setFirst(v=>!v);
      if(e.code==="KeyQ")board();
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
      setBook(b=>mark(b,"inn",typeof choice==="number"?{carry:false}:
        {journey:{...b.journey,[choice==="couplet"?"posted":"served"]:true}}));
    }
    sound("seal");
    return true;
  }
  const play={t,book,save:setBook,visit,walk,sound,show,quiet,temporary,photo:snapshot,close:dismiss,
    setup,room,client,quest,guide,guided};
  const arm=()=>audio.current?.open();
  const onPhoto=id=>setBook(b=>recordPhoto(b,id));
  function toggleSound(){
    onMute?.(!quiet);setQuiet(!quiet);audio.current?.set({quiet:!quiet});if(quiet)arm();
  }
  function retryScene(){
    exitField();show(null);setPhoto(null);setRiver(null);
    setTransfer(null);fail(false);setReady(false);setLite(true);setRetry(k=>k+1);
  }
  return <div className={reduce?"hc is-still":"hc"} onPointerDownCapture={arm} onKeyDownCapture={arm} lang={english?"en":"zh-CN"}>
    <canvas ref={canvas} className="hc-view" aria-label={t("黄山宏村三维场景|Hongcun village in 3D")}/>
    {atGate?<Opening {...{t,ready,choice,error,transfer,start,leave,quiet,quest,english,setEnglish}} retry={retryScene} toggle={toggleSound} invite={client.invite}/>:<>
    {river&&<RiverControls {...{t,river,api}}/>}
    {field?.id==="upstream"&&<FollowWater key={field.leg||0} {...{api,t,sound,walk,reduce}} exit={exitField} task={field}/>}
    {field&&field.id!=="upstream"&&<CloseUp key={field.id} {...{api,t,sound,quest,guide,board,quiet,temporary,book,setup}} album={()=>{exitField();show("album");}} task={field}
      exit={exitField} finish={target=>setBook(b=>target.id==="drum"?mark(b,"corner"):complete(b,target.id))}/>}
    {!photo&&!panel&&!river&&!field&&<>
      <StationHeader city="黄山宏村|Hongcun" place={near?.name||"村中小径|Village lanes"} tr={t}
        en={english} onLanguage={setEnglish} onBack={leave} onTime={()=>show("clock")} clockOffset={clockOffset}
        replay={!!phase} replayTime={phase?t(phases[phase]):undefined}
        task={{kind:quest.current?.id==="main"||quest.current?.id==="night"?"main":"side",
          title:destination(quest.goal,book)?.name||"万家灯火 · 重温故事|All stories complete · Replay",
          progress:quest.current?quest.current.count+"/"+quest.current.steps.length:quest.paths.reduce((n,p)=>n+p.count,0)+"/19",
          onClick:board}}
        actions={[
          {id:"map",run:()=>show("map")},
          {id:"book",run:()=>show("book"),badge:earnedSeal(book)},
          pairEnabled&&{id:"friends",icon:UsersRound,label:"同游|Friends",run:()=>show("pair"),badge:!!room?.partner&&!room.partner.away},
          {id:"photo",run:()=>snapshot(inParade?"parade":"free")},
          {id:"settings",run:()=>show("settings")},
          {id:"view",icon:first?Eye:PersonStanding,label:first?"切换到第三人称|Third person":"切换到第一人称|First person",run:()=>setFirst(v=>!v),active:first},
        ]}/>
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
          {street&&basket.length===3&&owned&&!status.walking&&<button className="hc-bow" onClick={takeHome}>{t("回家摆年货|Take home")}</button>}
          {inParade?<button className="hc-wave" onClick={()=>api.current?.wave()}><Drum/>{t("应鼓举灯|Lift fish")}</button>:
          <button className="hc-north" aria-label={t("回正视角|Center camera")} onClick={()=>api.current?.center()}><Compass/></button>}
          {inParade?<button className="hc-do" onClick={()=>api.current?.stop(true)}><X/>{t(status.finale?"散场|Finish":"退出灯队|Leave")}</button>:status.walking?<button className="hc-do" onClick={()=>api.current?.stop(true)}><X/>{t("停下|Stop")} {status.goal&&" · "+t(status.tracking==="ox"?"寻牛|Ox walk":byId[status.goal].name)}</button>:
            <button className="hc-do" onClick={primary}><Fish/>{street?marketAction:activeHere?t(target.name):near?t(near.action):t(book.lamp?"去月沼|Moon Pond":"去扎鱼灯|Make a lantern")}<ArrowUpRight/></button>}
        </div>
      </div>
    </>}
    {crafts.includes(panel)&&<Workshop key={panel} id={panel} {...play} reduce={reduce}/>}
    {panel==="quests"&&<QuestBook {...play} track={track}/>}
    {panel==="lantern"&&<LanternStudio {...play}/>}
    {panel&&panel!=="quests"&&panel!=="lantern"&&!crafts.includes(panel)&&<div className="hc-veil" onClick={dismiss}>
      <div className={"hc-sheet"+(panel==="map"||panel==="ox"?" hc-guide":"")} role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
        <button className="hc-close" onClick={dismiss} aria-label={t("关闭|Close")}><X/></button>
        {panel==="ox"&&<Guide {...play} status={status} startOx peers={[]}/>}
        {["settings","clock"].includes(panel)&&<>
          <h2>{t(panel==="clock"?"时间与光影|Time and lighting":"天光与游览|Visit settings")}</h2>
          <div className="hc-row">{phases.map((text,i)=><button key={text} aria-pressed={phase===i} onClick={()=>setPhase(i)}>{t(text)}</button>)}</div>
          <p className="hc-dim">{t(phase?"正在观景回放，选择「北京时间」恢复真实天色。|Light replay. Choose Beijing time for live lighting.":"九站使用北京时间和北京日照参考。|Beijing time and daylight reference across all nine cities.")}</p>
          {panel==="settings"&&<><div className="hc-row"><button onClick={toggleSound} aria-pressed={!quiet}>{t("声音|Sound")}</button>{[
            ["减弱动态|Reduce motion",reduce,()=>setReduce(!reduce)],
            ["带路光点|Trail dots",marks,()=>setMarks(!marks)],
            ["第一人称 V|First person V",first,()=>setFirst(!first)],
          ].map(([s,active,click])=><button key={s} aria-pressed={active} onClick={click}>{t(s)}</button>)}
          </div>
          <div className="hc-row"><button onClick={board}>{t("任务簿 Q|Quests Q")}</button>
            <button onClick={()=>{api.current?.stop();show(null);enterVillage(false);follow(false);}}>{t("回到封面|Title screen")}</button></div>
          <label className="hc-volume">{t("配乐|Music")}<input className="hc-range" type="range" min="0" max="1" step=".05" disabled={quiet} value={bgm} onChange={e=>setBgm(+e.target.value)}/></label>
          <label className="hc-volume">{t("环境与动作|Effects")}<input className="hc-range" type="range" min="0" max="1" step=".05" disabled={quiet} value={fx} onChange={e=>setFx(+e.target.value)}/></label>
          <p className="hc-dim">{t("拖动环顾，点地或摇杆行走。键盘用 WASD 移动，方向键转向，E 互动，M 地图，J 手账，P 拍照，Esc 返回。|Drag to look, tap to walk. WASD to move, arrows to turn, E to interact, M map, J journal, P camera, Esc back.")}</p></>}
        </>}
        {panel==="map"&&<Guide {...play} status={status} peers={room?.partner&&!room.partner.away?[room.partner]:[]}/>}
        {pairEnabled&&panel==="pair"&&<Pair {...play} {...{connection,status,api}} connect={code=>client.connect(code,book.home)}/>}
        {panel==="river"&&<RiverIntro {...play} start={startRiver}/>}
        {panel==="river-result"&&<RiverResult {...play} crossing={crossing} start={startRiver}/>}
        {(panel==="book"||panel==="album")&&<Book {...play} album={panel==="album"}/>}
        {(byId[panel]||panel==="rain")&&<Activity key={panel} panel={panel} {...play}/>}
      </div>
    </div>}
    {photo&&<Viewfinder key={photo} {...{id:photo,api,status,t,close:dismiss,setPhase,phase,sound,earned:onPhoto,visit,show,book,temporary}}/>}
    {gain&&<Experience t={t} gain={gain}/>}
    {note&&!panel&&!photo&&!river&&!field&&!gain&&<div role="status" className={street?"hc-note hc-market-note":"hc-note"}>{t(note)}</div>}
    {!storage&&!temporary&&<div className="hc-storage">{t("本次进度仅保留在当前页面|This visit is in memory only")}</div>}
    </>}
  </div>;
}
