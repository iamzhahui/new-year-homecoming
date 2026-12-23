import { useEffect, useRef } from "react";
import { Icon, Seal } from "./Art.jsx";
import { times } from "./light.mjs";
import { canMake } from "./journal.mjs";
import { follows, ids, STOPS } from "./stops.mjs";
import { distance, bearing, turn } from "./paths.mjs";

export const skies=["time","dawn","sun","dusk","moon"];
export const headings={
  clock:"冰城光影|Light over Harbin", map:"冰城游园图|Park map",
  settings:"游园设置|Preferences", book:"冰城手账|Harbin journal"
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
    <p>{tr("哈尔滨当地时间 |Harbin local time ")}{time}{tr("。回放时，园里换光，钟表照走。|. Preview a different sky without changing the clock.")}</p>
    <div className="hb-row">{times.map((item,i)=>
      <button key={i} aria-pressed={mode===i} onClick={()=>set("mode",i)}>
        <Icon name={skies[i]}/>{tr(item)}</button>)}</div>
  </div>;
}
export function Settings({tr,options,set}) {
  const {effects,music,mute,low,still,en}=options;
  return <div className="hb-options">
    <div className="hb-row">
      <button aria-pressed={!en} onClick={()=>set("en",false)}>中文</button>
      <button aria-pressed={en} onClick={()=>set("en",true)}>English</button>
    </div>
    <div className="hb-pref">
      <button onClick={()=>set("mute",!mute)} aria-pressed={mute}><Icon name={mute?"mute":"audio"}/>
        {tr(mute?"已静音|Muted":"声音开|Sound on")}</button>
      <button onClick={()=>set("still",!still)} aria-pressed={still}>{tr("减少动态|Less motion")}</button>
      <button onClick={()=>set("low",!low)} aria-pressed={low}>{tr("省电模式|Save power")}</button>
    </div>
    {[["effects","音效|Effects",effects],["music","乐曲|Music",music]].map(([key,label,value])=>
      <label key={key} className="hb-volume">{tr(label)}<input type="range" min="0" max="1" step=".02" value={value}
        onChange={e=>set(key,Number(e.target.value))}/><span>{Math.round(value*100)}%</span></label>
    )}
    <div className="hb-help">
      <h3>{tr("游园小抄|Controls")}</h3>
      <p>{tr("点雪地走过去，拖动画面转身。靠近向导后点一下就能玩。也可以用左下摇杆或 WASD 走路，按住 Shift 快走。|Tap to walk and drag to look. Tap a nearby guide to play. Use the stick or WASD to move, Shift to run.")}</p>
      <p>{tr("M 地图　F 互动　P 拍照　Esc 返回|M map · F interact · P photo · Esc back")}</p>
      <p>{tr("双人同屏可同时触屏，或分别用 A、L。冰铃用 1–7，冰鼓用 1–3，采冰和冰尜可用空格。|Share the screen with two fingers or keys A and L. Use 1–7 for bells, 1–3 for drums, Space for ice and tops.")}</p>
      <p>{tr("游园进度和照片保存在本机浏览器。|Progress and photos stay in this browser.")}</p>
    </div>
  </div>;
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

function Way({tr,data,plan,id,go}) {
  const dest=plan.stops[id][0], pos=[data.x,data.y];
  const dir=turn(data.yaw,bearing(pos,dest));
  return <button className="hb-way" onClick={()=>go(id)}>
    <Icon name="direction" size={23} style={{transform:"rotate("+(dir*180/Math.PI-45)+"deg)"}}/>
    <span>{tr("带我去|Walk to ")}{tr(STOPS[id].name)}</span>
    <small>{Math.round(distance(pos,dest))} m</small>
  </button>;
}
export function Walk({data,game,tr,plan,go,start,open,make}) {
  const {destination,near,book}=data;
  const info=STOPS[near], done=book.done;
  const id=done.length ? follows[done.at(-1)] : "gate";
  const next=!done.includes(id)?id:ids.find(k=>!done.includes(k));
  const walking=!!destination;
  return <>
    <div className="hb-steer">
      <Stick {...{game,tr}}/>
      <span>{tr("WASD 移动　拖动转身|WASD to walk · Drag to look")}</span>
    </div>
    {!walking && info ? <div className="hb-talk">
      <div className="hb-speech">
        <span className="hb-who">{tr(info.who)}<i/> {tr(info.name)}</span>
        <p>{tr(info.line)}</p>
      </div>
      <div className="hb-actions">
        <button className="hb-primary" onClick={()=>start(near)}>{tr(info.verb)}<Icon name="right" size={17}/></button>
        {near==="river" && <button onClick={()=>start("frost")}><Icon name="camera" size={16}/>{tr("泼水成冰|Frozen spray")}</button>}
      </div>
    </div> :
      <div className="hb-walkbar">
        {walking?<button onClick={game.stop}><Icon name="pause"/>{STOPS[destination]?tr(STOPS[destination].name):tr("走过去|Walking")}
          <span>{tr("停一下|Stop")}</span></button> :
          next ? <Way {...{tr,plan,data,go}} id={next}/> :
            <button onClick={()=>open("map")}><Icon name="map"/>{tr("再逛逛|More places")}</button>}
      </div>}
    <div className="hb-keepsake">
      {canMake(book) ?
        <button onClick={make}><Icon name="gift" size={22}/>{tr(book.gift?"我的冰灯|My lamp":"做冰灯|Make a lamp")}</button> :
        <button onClick={()=>open("book")}><Icon name="snow" size={22}/>{done.length} / {ids.length}</button>}
    </div>
  </>;
}

export function Header({s,tr,mode,time,open,shot,back,onClose}) {
  const show=s?.id==="finale";
  const title=s?.id==="frost"?"泼水成冰|Frozen spray":show?"冰城亮灯礼|Light show":s?.id==="gift"?"松江冰灯|Ice lantern":s?STOPS[s.id].verb:"哈尔滨|Harbin";
  return <div className="hb-header">
    <div className="hb-brand">
      {s || onClose ? <button className="hb-icon" aria-label={tr(s?"返回游园|Back to park":"退出|Exit")}
        onClick={back}><Icon name="back" size={23}/></button> : <Seal>春</Seal>}
      <h1>{tr(title)}</h1>
    </div>
    {show?<span className="hb-show-time">{tr("灯夜回放|Night preview")}</span>:<button className="hb-clock" onClick={()=>open("clock")} aria-label={tr("切换光影|Change lighting")}>
      <Icon name={skies[time.phase]} size={17}/>{mode?tr("回放|View")+" · "+tr(times[mode]):time.time}
    </button>}
    <div className="hb-tools">{[["map","地图|Map"],["camera","拍照|Photo"],["book","手账|Journal"],["settings","设置|Settings"]]
      .map(([icon,label])=>s && (icon==="map"||icon==="camera")?null:<button key={icon}
        onClick={()=>icon==="camera"?shot():open(icon)} aria-label={tr(label)} title={tr(label)}>
          <Icon name={icon} size={22}/><span>{tr(label)}</span></button>)}</div>
  </div>;
}
