import { useMemo, useState } from "react";
import { Check, Footprints, List, Map as Foldout, MapPin, Navigation } from "lucide-react";
import { byId, places, rooms, homes, trees, lake, pond, channels, slabs, stands } from "./village.mjs";
import { destination } from "./quests.mjs";
import { OxStudy } from "./OxStudy";
import { route, distance } from "./walk.mjs";
import {StationMapSurface} from "../../station-ui/StationUI.jsx";

const point=([x,y])=>[280+5.4*x,248-5.4*y];
const polyline=arr=>arr.map(p=>point(p).join(",")).join(" ");
const layout={
  bridge:[225,504],shore:[267,402],academy:[119,365],canal:[126,267],
  moon:[315,265],corner:[324,137],hall:[256,58],carving:[150,58],trees:[71,145],
  market:[472,60],breakfast:[442,374],lantern:[470,302],paper:[76,207],
  window:[477,197],tea:[368,91],inn:[296,326],
};
const short={
  academy:"南湖书院|Academy",shore:"南湖岸|Shore",bridge:"画桥|Bridge",
  lantern:"鱼灯坊|Lanterns",moon:"月沼|Pond",tea:"茶庄|Tea",
  window:"小楼|Café",carving:"承志堂|Chengzhi",corner:"听鼓|Drums",
  trees:"古树|Trees",paper:"春联铺|Couplets",inn:"民宿|Inn",
  breakfast:"早点铺|Kitchen",market:"年货街|Market",canal:"水圳|Canal",hall:"乐叙堂|Lexu",
};

function Grounds({t}){
  return <g aria-hidden="true">
    <defs>
      <pattern id="hc-water" width="41" height="22" patternUnits="userSpaceOnUse">
        <rect width="41" height="22" fill="#86b9ad"/>
        <path d="M1 17q7 3 16 0m4-10q8 2 16 0" fill="none" stroke="#bfe1d3" strokeWidth="2"/>
      </pattern>
      <pattern id="hc-tiles" width="5" height="6" patternUnits="userSpaceOnUse">
        <rect width="5" height="6" fill="#9caa9a"/><path d="M0 1h5" stroke="#e4dfca" strokeWidth=".85"/>
      </pattern>
    </defs>
    <path fill="#e9e3cd" d="M38 43Q111 2 216 26T409 18Q539 33 524 151L541 381Q496 493 308 551Q110 546 44 448T38 43"/>
    <path fill="#c9d2b5" d="M-10 70L72 4l54 28L178-4l60 42 37-21 48 23 83-39 64 22 28-9 79 47V-8H-10z"/>
    <path d="M35 81l69-66 34 24 43-26 36 22M385 22l58-20 16 19 25-7 62 63" fill="none" stroke="#99ad91" strokeWidth="2.2"/>
    <polygon points={polyline(lake)} fill="url(#hc-water)" stroke="#639687" strokeWidth="2"/>
    <polygon points={polyline(pond)} fill="url(#hc-water)" stroke="#639687" strokeWidth="2"/>
    {channels.map((path,i)=><polyline key={i} points={polyline(path)} fill="none" stroke="#6ba69e" strokeWidth="7"/>)}
    {slabs.map(([x,y,w,d],i)=><rect key={i} x={point([x,y])[0]-w*2.7} y={point([x,y])[1]-d*2.7} width={w*5.4} height={d*5.4} fill="#f7e8c8" stroke="#9b977c" />)}
    <path d="M264 374v134" stroke="#f6ebd3" strokeWidth="16"/>
    <path d="M266 436v50m-6-50v50m-5-32h17m-17 12h17" stroke="#a79c7c" strokeWidth="3"/>
    {homes.map(([x,y,x1,y1],i)=>{
      const [a,b]=point([x,y1]);
      return <rect key={i} x={a+2} y={b+2} width={(x1-x)*5.4-4} height={(y1-y)*5.4-4}
        fill="url(#hc-tiles)" stroke="#889586" rx="1.5"/>;
    })}
    {rooms.map(r=><g key={r.id} transform={`translate(${point([r.x,r.y]).join(" ")}) rotate(${-r.rotation}) scale(5.4 -5.4)`}>
      <rect x={-r.w/2} y={0} width={r.w} height={r.d} fill="#77877c" stroke="#576d63" strokeWidth={.25}/>
      <rect x={-r.w/2+1.6} y={2.4} width={r.w-3.2} height={r.d-4.8} fill="#f3e7ce"/>
      <path d={`M${-r.w/2} 1.1h${r.w}m0 ${r.d-2.2}h-${r.w}`} fill="none" stroke="#b9c0ab" strokeWidth={.36}/>
      <rect x="-1.24" y="-.18" width="2.48" height="1.79" fill="#934332"/>
    </g>)}
    {stands.map(([x,y],i)=><rect key={i} x={point([x,y])[0]-5} y={point([x,y])[1]-7} width="10" height="14" fill="#c78d58"/>)}
    {trees.map(([x,y,s,kind],i)=><g key={i} transform={`translate(${point([x,y]).join(" ")}) scale(${s})`}>
      <circle r="8" fill={kind==="plum"?"#bd735d":"#7e9873"}/><circle cx="-3" cy="-3" r="5" fill={kind==="plum"?"#d69679":"#9caf81"}/>
      <path d="M0 6V-5m0 8l-4-4m4 1l4-4" stroke="#f4eace" fill="none"/>
    </g>)}
    <g fill="#355e54" transform="translate(39 39)">
      <text x="0" y="-13" textAnchor="middle" fontSize="15">N</text>
      <path d="M0-8L9 15 0 9-9 15z" />
    </g>
    <text x="329" y="444" fill="#396f68" letterSpacing="3" fontSize="23" fontFamily="STKaiti,serif">{t("南湖|South Lake")}</text>
  </g>;
}

export function VillageMap({mini,t,status,book,chosen,onChoose,path,peers=[],target}) {
  const [x,y]=point(status.pos);
  return <svg className="hc-plan" viewBox="0 0 560 560" role="group" aria-label={t("宏村游览图，北上南下|Hongcun map, north up")}>
    <Grounds t={t}/>
    {path&&<polyline points={polyline([status.pos,...path])} stroke="#b9502e" strokeWidth="4" strokeDasharray="5 8" strokeLinecap="round" fill="none"/>}
    {places.map(p=>{
      const [a,b]=point([p.x,p.y]),[u,v]=layout[p.id];
      if(mini)return <circle key={p.id} cx={a} cy={b} r="8" fill="#794b30" stroke="#fff2c9" strokeWidth="2"/>;
      const picked=chosen===p.id, done=book.done.includes(p.id);
      const text=t(short[p.id]);
      return <g key={p.id} role="button" tabIndex="0" aria-label={t(p.name)} aria-pressed={picked}
        className="hc-map-place" onClick={()=>onChoose(p.id)}
        onKeyDown={e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();onChoose(p.id);}}}>
        <title>{text}</title>
        <circle cx={u} cy={v} r="22" fill="transparent" stroke="none"/>
        <line x1={a} y1={b} x2={u} y2={v} stroke={picked?"#b63523":"#604e3b"} strokeWidth={1.75}/>
        <circle cx={a} cy={b} r="4.8" stroke="#fff3d4" strokeWidth="1.4" fill={p.indoor?"#b7412f":"#284e43"}/>
        <circle cx={u} cy={v} r={picked?17:15} fill={picked?"#b73320":done?"#357467":"#213e51"} stroke="#fff5d9" strokeWidth="2"/>
        <text x={u} y={v+.5} textAnchor="middle" dominantBaseline="central" fontSize="17" fontWeight="700" fill="#fff7e0">{p.number}</text>
        {target?.place===p.id?<g transform={`translate(${u+13} ${v-13})`} pointerEvents="none">
          <circle r="10" stroke="#fff6d6" strokeWidth="2" fill="#b5311b"/>
          <path d="M0 -7L2 -2 6 0 2 2 0 7-2 2-6 0-2-2Z" fill="#ffdf83"/>
        </g>:done&&<g transform={`translate(${u+13} ${v-13})`}><circle r="8" fill="#236c53"/><path d="M-4 0l3 3 6-7" fill="none" stroke="#fff5d2" strokeWidth="2.4"/></g>}
      </g>;
    })}
    {peers.map(p=><g key={p.id} transform={`translate(${point(p.pos).join(" ")})`} pointerEvents="none">
      <circle r="11" fill="#eb9c25" stroke="#fff" strokeWidth="3"/>
      <circle r="4" fill="#6c380a"/>
    </g>)}
    <g pointerEvents="none" transform={`translate(${x} ${y}) rotate(${status.yaw*180/Math.PI})`}>
      <path d="M-12 -11L0 -28 12 -11Z" fill="#1a6357"/>
      <circle r="11" fill="#196151" stroke="#fff9e4" strokeWidth="3"/><circle r="3.5" fill="#fff9e4"/>
    </g>
  </svg>;
}

export function Guide({t,book,startOx=false,status,visit,peers,show,save,walk,sound,quest,guided,guide}) {
  const target=guided?destination(quest.goal,book):null;
  const [chosen,choose]=useState(target?.place||status.goal||status.near||(book.lamp?"moon":"lantern"));
  const [list,setList]=useState(false),[ox,study]=useState(startOx);
  const selected=byId[chosen],tracked=chosen===target?.place;
  const depart=instant=>tracked?guide(quest.goal,instant):visit(chosen,instant);
  const path=useMemo(()=>route(status.pos,[selected.x,selected.y]),[selected,status.pos]);
  const metres=path?.reduce((s,p,i)=>s+distance(path[i-1]||status.pos,p),0);
  return <>
    <div className="hc-guide-title">
      <h2>{t("宏村水街图|Hongcun lanes")}</h2>
      <div className="hc-guide-switch">
        <button onClick={()=>{study(!ox);setList(false);}} aria-pressed={ox}>{ox?<Foldout/>:null}{t(ox?"地图|Map":"寻牛|Ox trail")}</button>
        <button onClick={()=>{study(false);setList(!list);}}>{list?<Foldout/>:<List/>}{t(list?"看地图|Map":"地名录|List")}</button>
      </div>
    </div>
    {ox?<OxStudy {...{short,point,t,book,save,walk,sound,visit}}><Grounds t={t}/></OxStudy>:<div className="hc-guide-body">
      {list?<div className="hc-catalog">
        {places.map(p=><button key={p.id} onClick={()=>choose(p.id)} aria-pressed={chosen===p.id}>
          {book.done.includes(p.id)?<Check/>:<span>{String(p.number).padStart(2,"0")}</span>}{t(p.name)}
        </button>)}
      </div>:<StationMapSurface><VillageMap {...{t,status,book,chosen,path,peers,target}} onChoose={choose}/></StationMapSurface>}
      <div className="hc-map-detail">
        <div className="hc-dim">{t(selected.real?"实景取材|Village landmark":"游戏布景|Story location")} · {t(selected.indoor?"可入内|Indoors":"户外|Outdoors")}</div>
        <h3><span className="hc-map-number">{String(selected.number).padStart(2,"0")}</span> {t(selected.name)}</h3>
        <b>{tracked?t("任务|Quest")+" · "+t(target.name):t(selected.action)}</b>
        <p>{t(tracked?target.hint:selected.line)}</p>
        <div className="hc-route-options">
          <button className="hc-primary" onClick={()=>depart(false)}><Footprints/>{t(tracked?"追线索|Follow clue":"带我走|Guide me")}{metres>0&&<small> · {Math.ceil(metres)} m</small>}</button>
          <button onClick={()=>depart(true)}><MapPin/>{t("直接到|Go now")}</button>
        </div>
        {["lantern","moon","canal","bridge"].includes(chosen)&&<button className="hc-stream-link" onClick={()=>show("river")}>
          {t("鱼灯游水圳|River lights")} · {t("月沼至南湖|Pond to lake")}
        </button>}
        <div className="hc-legend"><Navigation size={15}/>{t("当前位置|You")}<i/>{t("可入内|Indoors")}<i/>{t("户外|Outside")}{!!peers?.length&&<><i className="hc-friend-dot"/>{t("同伴|Friend")}</>}</div>
        <small className="hc-dim">{t("游戏示意，路程按村景折算。|Distances refer to the game world.")}</small>
        {!list&&<div className="hc-pin-list">{places.map(p=><button key={p.id} onClick={()=>choose(p.id)} aria-pressed={chosen===p.id}><b>{p.number}</b>{t(short[p.id])}{book.done.includes(p.id)&&<Check size={12}/>}</button>)}</div>}
      </div>
    </div>}
  </>;
}
