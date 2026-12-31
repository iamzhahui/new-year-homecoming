"use client";
import { useMemo,useState } from "react";
import { Footprints,MapPin,Navigation,ChevronLeft,ChevronRight,Check,BookOpen,FastForward,Play } from "lucide-react";
import { stops,places,sites,yards,shopsWithHosts,companion,water,buildings,trees,lane,distance,PI } from "./plan.mjs";
import { route } from "./walk.mjs";
import { labels,stampCount } from "./festival.mjs";
import {StationMapSurface} from "../../station-ui/StationUI.jsx";

const lanes=[
  [[42,-47],[41,-30],lane(58),lane(0),[-18,12],[-18,23],[-27,24],[-44,26]],
  [[41,-30],[51,-27],[51,22],[46,26],[31,21],[16,17],[0,11],[-10,6],[-18,0],[-34,-5],[-42,-14]],
  [[0,11],[2,6],[2,1],[16,-3],[29,-4],[29,-12]],
  [[16,-3],[18,5],[18,17]],[[38,21],[38,15],[34,15],[33,9],[32,1]],[[23,8],[41,8]],
  [[51,-12],[66,-12]],[[51,1],[66,1]],[[51,14],[66,14]],
  [[-18,24],[-14,30],[-15,49],[-18,60]],[[45,25],[47,39],[48,55]]
];
const points=pts=>pts.map(p=>p.join(",")).join(" ");
const districts=[
  ["年货街|Market",["drum","lane","ink","sweet","rabbit"]],
  ["前后海|Lakes",["bridge","sound","tea","stage","ice"]],
  ["串胡同|Hutong",["stone","qiao","lu","yan"]],
  ["团圆院|Home",["home","paper","dinner"]]
];
// Keep the adjacent courtyard gates distinct on a phone. Lines point back to the real door.
const pinSpot=s=>["qiao","lu","yan"].includes(s.id)?[59.5,s.at[1]]:s.at;
export function AtlasArt({hud,path,selected,t}) {
  const bearing=hud.yaw*180/PI;
  return <svg className="bj-illustration" viewBox="-46 -58 120 120" aria-hidden="true">
    <defs>
      <pattern id="bj-waves" width="5" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
        <path d="M0 1.1 Q1.25 .3 2.5 1.1 T5 1.1" fill="none" stroke="#f8f1ce" opacity=".56" strokeWidth=".18"/>
      </pattern>
      <pattern id="bj-laneway" width="8" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
        <rect width="7.4" height="4.6" rx=".3" fill="#af9272" opacity=".21"/>
        <path d="M0 2.3H7.4" stroke="#856346" opacity=".22" strokeWidth=".2"/>
      </pattern>
    </defs>
    <rect x="-46" y="-58" width="120" height="120" fill="#e9e5cb"/>
    <rect x="-46" y="-58" width="120" height="120" fill="url(#bj-laneway)"/>
    {lanes.map((a,i)=><polyline key={i} points={points(a)} fill="none" stroke="#fff2d2" strokeWidth={i===0?7:4} strokeLinejoin="round"/>)}
    <polygon points={points(water)} fill="#82b5b0" stroke="#5b9394" strokeWidth=".61"/>
    <polygon points={points(water)} fill="url(#bj-waves)"/>
    <ellipse cx="15" cy="44" rx="21.5" ry="17.2" stroke="#fffcdf" strokeWidth=".6" strokeDasharray="1 1" fill="#b3d2cd" opacity=".89"/>
    <g stroke="#8e7357" strokeWidth=".32">
      {buildings.map(({id,at:[x,z],angle,width,depth})=>
        <g key={id} transform={"translate("+x+" "+z+") rotate("+-angle+")"}>
          <rect x={-width/2} y={-depth/2} width={width} height={depth} rx=".3" fill="#bca486"/>
          <path d={"M"+(-width/2)+" 0h"+width} stroke="#775940"/>
          <path d={"M-1.25 "+depth/2+"h2.5"} stroke="#b43122" strokeWidth=".93"/>
        </g>)}
      <rect x="-21" y="4" width="6" height="16" rx=".55" fill="#faedce"/>
      <path d="M-20 5V19 M-16 5V19" strokeWidth=".65"/>
      <path d="M20 -3H44V17H40M36 17H20V-3M36 14H40 M55 -18V20M55 -6H70M55 8H70" fill="none" stroke="#785a42" strokeWidth=".68"/>
    </g>
    <g fill="#607d63" stroke="#b79d76" strokeWidth=".24">
      {trees.map(([x,z,s],i)=><g key={i} transform={"translate("+x+" "+z+") scale("+s+")"}><circle r="1.09"/><circle cx=".84" cy="-.39" r=".87"/><circle cx=".33" cy="-.95" r=".84"/></g>)}
    </g>
    <g transform="translate(41 -45)">
      <path fill="#a33622" d="M-10 7V1H-8V-4H-7V-8H7V-4H8V1H10V7Z"/>
      {[-7,-3,1].map((y,i)=><path key={i} fill="#315756" stroke="#d5a450" strokeWidth=".4" transform={"translate(0 "+y+") scale("+(1+i*.15)+" 1)"}
        d="M-9 -1 Q-6 0 -4 -3 H4 Q6 0 9 -1 L7.6 1H-7.6Z"/>)}
      <path d="M-2 7V5a2 2 0 1 1 4 0 V7" fill="#f3deaf"/>
    </g>
    <g transform="translate(-42 -28)">
      <path d="M0 12 L6 3 L9 5 L16 -5 L24 3 L27 2 L35 11Z" fill="#72867b" opacity=".67"/>
      <path d="M10 4L16 -5 L23 2 L17 0L15 2L14 1Z M3 8L6 3L9 5L11 7L6 6Z" fill="#fff4d7"/>
      <path d="M0 14L10 8L14 9L22 5L30 8L34 7L40 11L32 12L29 14L19 13Z" fill="#4b7367" opacity=".7"/>
      <path d="M0 10H9 M16 12H27 M22 8H31 M3 15H16" stroke="#fff6dc" strokeWidth=".56"/>
      <path d="M25 -6l2 1l2 -2l-2 3Z M19 -10l2 1l2 -2l-2 3Z M27 -13l2 1l2 -2l-2 3Z" fill="#796147"/>
    </g>
    <g fill="#475e57" fontSize="4.8" fontFamily="serif" textAnchor="middle" fontWeight="bold">
      <text x="-32" y="12" transform="rotate(17 -32 12)">{t("后海|Houhai")}</text>
      <text x="16" y="47" fontSize="6">{t("前海|Qianhai")}</text>
      <text x="0" y="-37" transform="rotate(-28 0 -37)" fill="#845838">{t("烟袋斜街|Yandai St")}</text>
      <text x="-25" y="-39" fontSize="3.7">{t("西山|West Hills")}</text>
      <text x="32" y="21" fill="#76583e" fontSize="3.9">{t("团圆院|Reunion")}</text>
    </g>
    {path && <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polyline points={points([hud.pos,...path])} strokeWidth="1.84" stroke="#fff1c8"/>
      <polyline points={points([hud.pos,...path])} strokeWidth=".94" stroke="#a42f21" strokeDasharray="1.5 1.5"/>
    </g>}
    <g transform={"translate("+hud.pos.join(" ")+") rotate("+bearing+")"}>
      <circle r="4.15" fill="#153b4860"/>
      <path d="M0 -6L2.7 2L0 1L-2.7 2Z" fill="#106267" stroke="white" strokeWidth=".58"/>
    </g>
    {stops.filter(s=>s.id==="qiao"||s.id==="lu"||s.id==="yan").map(s=>
      <path key={s.id} d={"M"+s.at.join(" ")+" L"+pinSpot(s).join(" ")} stroke="#844923" strokeWidth=".67"/>)}
    {selected?<circle cx={pinSpot(selected)[0]} cy={pinSpot(selected)[1]} r="5.16" fill="none" stroke="#a52d20" strokeWidth=".53"/>:stops.map(p=><circle key={p.id} cx={p.at[0]} cy={p.at[1]} r="1.45" fill="#804832"/>)}
  </svg>;
}

export function Guide({t,book,hud,visit,openBook,want,play}) {
  const [sel,select]=useState(sites[want]||hud.near||places.drum);
  const landmark=places[sel.id]||companion(sel.id)||places.lane;
  const path=useMemo(()=>route(hud.pos,sel.at),[sel,hud.pos]);
  const dist=path?.reduce((n,p,i)=>n+distance(p,path[i-1]||hud.pos),0);
  const index=stops.indexOf(landmark);
  const district=districts.find(([,ids])=>ids.includes(landmark.id));
  const here=hud.near?.id===sel.id;
  const sideTrips=district===districts[0]?shopsWithHosts:district===districts[2]?yards:[];
  const side=sel!==landmark;
  function browse(ids) {
    const dest=ids.find(k=>!book[k])||ids[0];
    select(places[dest]);
  }
  function next(by) {select(stops[(index+by+stops.length)%stops.length]);}
  return <div className="bj-guide">
    <StationMapSurface className="bj-mapart">
      <AtlasArt hud={hud} path={path} selected={sel} t={t}/>
      {stops.map((p,i)=><button key={p.id} onClick={()=>select(p)} aria-pressed={sel===p}
        className={"bj-pin"+(book[p.id]?" visited":"")} title={t(p.name)} aria-label={t(p.name)}
        aria-current={hud.near===p?"location":undefined}
        style={{left:(pinSpot(p)[0]+46)/1.2+"%",top:(pinSpot(p)[1]+58)/1.2+"%"}}>{i+1}</button>)}
      <div className="bj-north">{t("北|N")}<Navigation/></div>
      <span className="bj-notice">{t("春节游图 · 游戏场景示意|Festival game map")}</span>
    </StationMapSurface>
    <div className="bj-itinerary">
      <div className="bj-areas">
        {districts.map(([label,ids])=><button key={label} aria-pressed={district[1]===ids} onClick={()=>browse(ids)}
          aria-label={t(label)+t("片区| district")+" "+ids.filter(k=>book[k]).length+"/"+ids.length}>
          {t(label)}{ids.every(k=>book[k])?<Check/>:<i>{ids.filter(k=>book[k]).length}/{ids.length}</i>}
        </button>)}
      </div>
      <div className="bj-strip">
        <button className="bj-round" aria-label={t("上一处|Previous")} onClick={()=>next(-1)}><ChevronLeft/></button>
        <div><small>{side?t("街坊邀约|Neighbours"):String(index+1).padStart(2,"0")+" / "+stops.length}　{t(district[0])}</small>
          <h3>{t(sel.name)}{book[sel.id] && <Check/>}</h3>
        </div>
        <button className="bj-round" aria-label={t("下一处|Next")} onClick={()=>next(1)}><ChevronRight/></button>
      </div>
      <div className="bj-map-detail">
        <strong>{t(sel.activity)}</strong>
        {!!sel.line && <p>{t(sel.line)}</p>}
        <small><MapPin/> {here?t("你在这里|You are here")+" · ":""}{t(sel.npc)}{!side&&" · "+t(labels[sel.id])}</small>
      </div>
      <div className="bj-actions">
        {here?<button className="bj-primary" onClick={()=>play(sel.id)}>
          <Play/>{t(book[sel.id]?"再玩一次|Replay":"开始玩|Play")}</button>:<>
          <button className="bj-primary" onClick={()=>visit(sel.id,false)} disabled={!path}>
            <Footprints/>{t("带路|Walk")}{dist>2?" · "+Math.ceil(dist)+" m":""}</button>
          <button className="bj-sub" onClick={()=>visit(sel.id,true)}><FastForward/>{t("直达|Go now")}</button>
        </>}
        <button className="bj-link" onClick={()=>openBook(landmark.id)}><BookOpen/>{t("手账|Journal")} {stampCount(book)}/{stops.length}</button>
      </div>
      <div className="bj-place-list">
        {district[1].map(id=><button key={id} onClick={()=>select(places[id])} aria-pressed={id===sel.id}>
          <b>{stops.indexOf(places[id])+1}</b>{t(places[id].name)}{book[id] && <Check/>}</button>)}
      </div>
      {!!sideTrips.length && <nav className="bj-extra" aria-label={t("街坊邀约|Neighbours")}>
        <strong>{t("街坊邀约|Neighbours")}</strong>
        {sideTrips.map(s=><button key={s.id} onClick={()=>select(s)} aria-pressed={s===sel} title={t(s.name)}>
          {t(s.activity)}{book[s.id]&&<Check/>}
        </button>)}
      </nav>}
    </div>
  </div>;
}
