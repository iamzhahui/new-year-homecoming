import { useEffect, useRef } from "react";
import { Icon, Seal, Print } from "./Art.jsx";
import { times } from "./light.mjs";
import { canMake } from "./journal.mjs";
import { nearbySpirit, threads, objective, ready } from "./quest.mjs";
import { STOPS } from "./stops.mjs";
import { distance, bearing, turn } from "./paths.mjs";

export const skies=["time","dawn","sun","dusk","moon"];
export const headings={
  clock:"冰城光影|Light over Harbin", map:"冰城游园图|Park map",
  book:"冰城手账|Harbin journal",settings:"旅行设置|Travel settings"
};
export function Sheet({panel,tr,close,children}) {
  const box=useRef(null);
  useEffect(()=>{
    const el=box.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog className={"hb-sheet hb-"+panel+"-sheet"} ref={box} onCancel={e=>{e.preventDefault();close();}}
    aria-labelledby="hb-heading" onClick={e=>{if(e.target===e.currentTarget)close();}}>
    <div className="hb-leaf">
      <div className="hb-heading">
        <h2 id="hb-heading"><Icon name={panel==="clock"?"dusk":panel} size={25}/>{tr(headings[panel])}</h2>
        <button aria-label={tr("关闭|Close")} className="hb-icon" onClick={close}><Icon name="close" size={23}/></button>
      </div>
      <div className="hb-scroll">{children}</div>
    </div>
  </dialog>;
}

export function Clock({tr,mode,set,time}) {
  return <div className="hb-phases">
    <p>{tr("北京时间 |Beijing time ")}{time}{tr("。回放时，园里换光，钟表照走。|. Preview a different sky without changing the clock.")}</p>
    <div className="hb-row">{times.map((item,i)=>
      <button key={i} aria-pressed={mode===i} onClick={()=>set("mode",i)}>
        <Icon name={skies[i]}/>{tr(item)}</button>)}</div>
  </div>;
}
export function Help({tr}) {
  return <details className="hb-help">
    <summary>{tr("游园小抄|Controls")}</summary>
    <p>{tr("点雪地行走，拖动画面转身。靠近后，点向导或按 F。遇到发光的贴画，长按它或按住 F。也能用摇杆、WASD 和 Shift 快走。|Tap snow to walk, drag to look. Tap guides or press F. Hold a charm or F to wake it. Use the stick, WASD, Shift to run.")}</p>
    <p>{tr("点手里的年灯或按 L 指路。集齐月光后再点，就能放出灯上的图案。|Tap your lantern or press L to find your way. After moonrise, launch a firework.")}</p>
    <p>{tr("M 地图　J 手账　F 互动　P 拍照　Esc 返回|M map · J journal · F interact · P photo · Esc back")}</p>
    <p>{tr("数字键选剪纸和祝签，↑ 提灯。← → 转冰芯或冰鱼，F 点亮冰芯或连星，空格拍福。|Number keys choose prints and wishes. ↑ lifts your lantern. ← → turn a crystal or carp. F lights crystals or connects stars. Space photographs 福.")}</p>
    <p>{tr("双人同屏可同时触摸，或分别用 A、L。冰铃用 1–7 拨响，↑ 送出。冰鼓按 F 听，1–3 敲。采冰和冰尜可用空格。|For two players use two fingers or A and L. Play chimes with 1–7 and ↑. F hears the drums, 1–3 strikes. Press Space to pull or spin.")}</p>
    <p>{tr("进度和照片保存在本机浏览器。|Progress and photos stay in this browser.")}</p>
  </details>;
}

function Stick({game,tr}) {
  const thumb=useRef(null), id=useRef(null);
  function release() {
    game.steer(0,0);
    id.current=null;
    if (thumb.current) thumb.current.style.transform="";
  }
  function move(e) {
    if(id.current!==e.pointerId)return;
    const q=e.currentTarget.getBoundingClientRect();
    const x=e.clientX-q.x-q.width/2,y=e.clientY-q.y-q.height/2;
    const d=q.width*.31,div=Math.max(d,Math.hypot(x,y));
    game.steer(x/div,-y/div);
    thumb.current.style.transform="translate("+x*d/div+"px,"+y*d/div+"px)";
  }
  function start(e) {
    if(id.current!==null)return;
    id.current=e.pointerId;
    e.currentTarget.setPointerCapture(id.current);
    game.audio.resume();
    move(e);
  }
  return <div className="hb-stick" role="group" aria-label={tr("方向摇杆|Movement stick")}
    onPointerDown={start} onPointerMove={move} onLostPointerCapture={release}>
    <i/><i/><i/><i/><span ref={thumb}><Icon name="walk" size={22}/></span>
  </div>;
}

function Tracking({data,plan,tr,open}) {
  const {book}=data;
  const id=objective(book);
  const detour=data.destination && data.destination!=="ground" && data.destination!==id;
  if(!id || detour || (data.near===id && !data.destination))return null;
  const pos=[data.x,data.y], dest=plan.stops[id][0];
  const item=threads.find(m=>m.id===id);
  const dir=turn(data.yaw,bearing(pos,data.guide || (data.destination===id && data.path[0]) || dest));
  const goal=id==="gate"?"提灯找回三片月光|Light a lantern to find the moon":
    id==="tree"?"回主塔，送月光上天|Return to the tower":
    book.found.includes(id)?item.task:item.riddle;
  return <button className="hb-seek" onClick={()=>open("book")} aria-label={tr("查看寻月线索|Read clues")}>
    {item?<Print index={item.print}/>:<Icon name="moon" size={26}/>}
    <span>{tr(goal)}</span>
    {distance(pos,dest)>4 && <small>
      <Icon name="direction" size={17} style={{transform:"rotate("+(dir*180/Math.PI-45)+"deg)"}}/>
      {Math.round(distance(pos,dest))} m
    </small>}
  </button>;
}
function Focus({tr,game,item,charge}){
  return <button className="hb-shine" style={{"--charge":charge*100+"%"}} onPointerDown={e=>{
    e.currentTarget.setPointerCapture(e.pointerId);game.focus(item.id);
  }} onLostPointerCapture={game.unlight} onKeyDown={e=>{
    if(e.code==="Space" || e.code==="Enter"){e.preventDefault();if(!e.repeat)game.focus(item.id);}
  }} onKeyUp={game.unlight} onBlur={game.unlight}>
    <Icon name="fire"/>{tr("按住照亮|Hold to light")} · {tr(item.name)}
  </button>;
}
export function Walk({data,game,tr,plan,start,open,make,unifiedHeader=false}) {
  const {destination,near,book,charge}=data;
  const info=STOPS[near], done=book.done;
  const item=nearbySpirit(book,[data.x,data.y]);
  const target=threads.find(m=>m.id===near);
  const moon=near==="tree" && ready(book);
  const walking=!!destination;
  const greeting=near==="gate" && done.includes("gate") ?
    (book.reunited?"看见金灯穗了？点一下年灯，给冰城放朵烟花吧。|Tap your golden lantern to launch a firework.":
    "点一下你提的灯，它会照出路。也可以换一张剪纸。|Tap your lantern to light the way, or change its paper cut.") :
    near==="waltz" && book.reunited && done.includes("waltz")?"按住年灯往上一划，瞧瞧刚才的福飞多高！|Swipe up on the lantern to launch the blessing!":done.includes(near) && info?.after ? info.after : info?.line;
  return <>
    <div className="hb-steer">
      <Stick {...{game,tr}}/>
      <span>{tr("WASD 移动　拖动转身|WASD to walk · Drag to look")}</span>
    </div>
    {!unifiedHeader && !item && <Tracking {...{data,plan,tr,open}}/>}
    {walking ? <div className="hb-walkbar"><button onClick={game.stop}><Icon name="pause"/>
      {STOPS[destination]?tr(STOPS[destination].name):tr("走过去|Walking")} · {tr("停一下|Stop")}</button></div> :
      !data.casting && (info || item) && <div className="hb-encounter">
        {item ? <>
          <p>{tr("长按发光的贴画，唤醒它。|Hold the glowing paper cut to wake it.")}</p>
          <Focus {...{tr,game,item,charge}}/>
        </> : <>
          <p><b>{tr(info.who)}</b>　{tr(moon && !book.reunited?"看，三片光都在。把它们送回月亮吧！|Three shards! Send them back to the moon.":
            target && book.found.includes(near) && !done.includes(near)?target.task:greeting)}</p>
          <div className="hb-row">
            {moon && <button className="hb-primary" onClick={()=>start("moon")}><Icon name="moon"/>{tr(book.reunited?"再拼一次|Trace again":"拼月|Restore moon")}</button>}
            <button className={moon?"":"hb-primary"} onClick={()=>start(near)}><Icon name={near}/>{tr(near==="gate" && done.includes("gate")?"换张剪纸|Change print":info.verb)}</button>
            {near==="river" && <button onClick={()=>start("frost")}><Icon name="camera"/>{tr("泼水成冰|Frozen spray")}</button>}
          </div>
        </>}
      </div>}
    <div className="hb-keepsake">
      {canMake(book) ?
        <button onClick={make}><Icon name="gift" size={22}/>{tr(book.gift?"我的冰灯|My lamp":"做冰灯|Make a lamp")}</button> :
        <button onClick={()=>open("book")}><Icon name="snow" size={22}/>{done.length} / 11</button>}
    </div>
  </>;
}

export function Header({s,tr,mode,time,open,shot,back,onClose}) {
  const show=s?.id==="finale" || s?.id==="moon";
  const title=s?.id==="moon"?"月光归位|Restore moon":s?.id==="frost"?"泼水成冰|Frozen spray":show?"冰城亮灯礼|Light show":s?.id==="gift"?"松江冰灯|Ice lantern":s?STOPS[s.id].verb:"哈尔滨|Harbin";
  return <div className="hb-header">
    <div className="hb-brand">
      {s || onClose ? <button className="hb-icon" aria-label={tr(s?"返回游园|Back to park":"退出|Exit")}
        onClick={back}><Icon name="back" size={23}/></button> : <Seal>春</Seal>}
      <h1>{tr(title)}</h1>
    </div>
    {show?<span className="hb-show-time">{tr("灯夜回放|Night preview")}</span>:<button className="hb-clock" onClick={()=>open("clock")} aria-label={tr("切换光影|Change lighting")}>
      <Icon name={skies[time.phase]} size={17}/>{mode?tr("回放|View")+" · "+tr(times[mode]):time.time}
    </button>}
    <div className="hb-tools">{[["map","地图|Map"],["camera","拍照|Photo"],["book","手账|Journal"]]
      .map(([icon,label])=>s && (icon==="map"||icon==="camera")?null:<button key={icon}
        onClick={()=>icon==="camera"?shot():open(icon)} aria-label={tr(label)} title={tr(label)}>
          <Icon name={icon} size={22}/><span>{tr(label)}</span></button>)}</div>
  </div>;
}
