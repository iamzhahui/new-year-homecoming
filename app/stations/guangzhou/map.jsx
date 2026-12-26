import { useMemo, useState } from "react";
import { ArrowUpRight, Check, Compass, Footprints, LocateFixed, MapPinned } from "lucide-react";
import { lengthOf, mapAnchor, TRAIL } from "./navigation.mjs";
import { active as onQuest, guideTo } from "./lamp.mjs";
import { hunting } from "./sights.mjs";
import { wordsFor } from "./clues.mjs";
import { nextStop } from "./story.mjs";
import { StationMapSurface } from "../../station-ui/StationUI.jsx";

export const locations = {
  westgate:["花门","Gate"],kumquat:["年桔","Citrus"],scroll:["挥春","Scrolls"],flower:["花档","Flowers"],
  crossing:["花坛","Garden"],bouquet:["配花","Florist"],orchid:["花瓶","Vases"],
  blessing:["利是","Red packets"],print:["拓福","Prints"],home:["客厅","Home"],
  tea:["茶楼","Tea"],portrait:["画社","Studio"],
};

export { Blossom } from "./arrival.mjs";

export function You({pose}) {
  return <g pointerEvents="none" transform={`translate(${pose.pos[0]} ${-pose.pos[1]}) rotate(${pose.yaw*180/Math.PI})`}>
    <path d="M0 0L-3.2 -5.5 Q0 -7.4 3.2 -5.5Z" fill="#177f77" opacity=".24"/>
    <circle r="1.88" fill="#fffdf1" stroke="#285754" strokeWidth=".22"/>
    <path d="M0-1.59L1.1 1.14 0 .65 -1.1 1.14Z" fill="#0e6663"/>
  </g>;
}
function Stalls() {
  return <g fill="#c15c3a" stroke="#9f472d" strokeWidth=".13">
    {[-1,1].flatMap(s=>[-29.3,-6.8,-.24,6.61].map(x=>
      <g key={s+"-"+x} transform={`translate(${x} ${s*4.62})`}>
        <rect x="-2.3" y="-1.08" width="4.6" height="2.16" rx=".25"/>
        {[-1.6,-.61,.39,1.36].map(a=><path key={a} stroke="#ffca8c" strokeWidth=".4" d={`M${a} -1v2`}/>)}
      </g>))}
    {[-23,-16,-9,9,16,23].map(y=><rect key={y} x="-23.5" y={y-2.3} width="2.16" height="4.6" rx=".25"/>)}
  </g>;
}

function Ground() {
  return <>
    <rect x="-70" y="-50" width="134" height="100" fill="#d9dbc1"/>
    <path fill="#f7e8c8" stroke="#c1aa7f" strokeWidth=".28"
      d="M-40-10.9H-29V-29H-7.35V-10.9H38V10.9H-7.35V29H-29V10.9H-40Z"/>
    <path fill="#bca985" opacity=".62" d="M-42 -8H38V-7.4H-42ZM-42 7.4H38V8H-42Z"/>
    <path fill="#f7e8c8" d="M-25-12h14v24h-14Z"/>
    <g stroke="#796d54" strokeWidth=".15">
      {[-1,1].flatMap(s=>[-36.7,-29.7,-6.5,.5,7.5,14.5,21.5,28.5,35.5].map((x,i)=>
        <g key={s+"-"+x} transform={`translate(${x} ${s*13.7})`}>
          <rect x="-3.36" y="-2.55" width="6.72" height="5.1" rx=".22" fill={i%2?"#96a38a":"#91a8a0"}/>
          <path d="M-3 0H3M-3-2.3L-1.7 0 -3 2.3 M3-2.3L1.7 0 3 2.3" fill="none"/>
        </g>))}
      {[-1,1].flatMap(s=>[-32,-5].flatMap(x=>[14,21,28].map(y=>
        <g key={s+" "+x+" "+y} transform={`translate(${x} ${s*y})`}>
          <rect x="-2.6" y="-3.33" width="5.2" height="6.66" fill={y===21?"#94a69b":"#a0a685"}/>
          <path d="M0-3V3 M-2.4-3L0-1.5 2.4-3 M-2.4 3L0 1.5 2.4 3" fill="none"/>
        </g>)))}
    </g>
    <g stroke="#a0613e" strokeWidth=".25">
      <rect x="-48.8" y="-5.62" width="8.96" height="11.24" fill="#e9ac6a" rx=".43"/>
      <path d="M-47.8 -4V4M-41.3-1.5V-4H-43 M-41.3 1.5V4H-43" fill="none"/>
    </g>
    <Stalls/>
    {[-1,1].flatMap(s=>[-35.23,-10.71,2.99,11.63,23.51,32.12].map((x,i)=>
      <g key={s+" "+x} transform={`translate(${x} ${s*6.77})`}>
        <circle r="1.51" fill={i%2?"#8fa275":"#cd857a"}/>
        <circle r="1" cx="-.46" cy="-.34" fill={i%2?"#acba80":"#edaa91"}/>
      </g>))}
    {[-23,-16,-9,9,16,23].map(y=><circle key={y} cx="-13.1" cy={y} r="1.54" fill={y<0?"#d77977":"#96a46c"}/>)}
    <circle cx="-18" r="2.89" fill="#c76a50" stroke="#709362" strokeWidth=".51"/>
    <circle cx="-18" r="1.61" fill="#eab855" stroke="#ffeeae" strokeWidth=".21" />
    <path d="M17 -7.4V7.4" stroke="#aa5333" strokeWidth=".48"/>
    {[-7,-3.56,3.56,7].map(y=><rect x="16.14" key={y} y={y-.67} width="1.66" height="1.34" fill="#225849"/>)}
  </>;
}

export function StreetMap({zone,pose,game,selected,route=[],pick,custom,partner,tr,small=false,visiting}) {
  const mission=!visiting&&onQuest(game.lamp)?guideTo(game.lamp):null;
  const view=small?`${pose.pos[0]-16} ${-pose.pos[1]-16} 32 32`:"-52 -32 94 64";
  const terrain=useMemo(()=><Ground/>,[]);
  const points=route.map(p=>p[0]+","+-p[1]).join(" ");
  function pinpoint(e){
    if(!custom)return;
    const map=e.currentTarget,matrix=map.getScreenCTM();
    if(!matrix)return;
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    custom([pt.x,-pt.y]);
  }
  return <svg className="gz-map" viewBox={view} role={pick?"group":"img"} onClick={custom?pinpoint:undefined} aria-label={tr("广州花街导览图|Guangzhou market map")}>
    {terrain}
    {!small&&<g fontSize="2.13" fontWeight="bold" fill="#805837" letterSpacing=".26">
      <text x="30" y="-8.96" textAnchor="middle">{tr("西湖路|Xihu Rd")}</text>
      <text transform="translate(-16.34 8.7) rotate(90)">{tr("教育路|Jiaoyu Rd")}</text>
      <text x="26" y="-22" fontSize="2.8" letterSpacing=".51">{tr("越 秀|YUEXIU")}</text>
      <text x="-49" y="-25" textAnchor="middle">N</text>
      <path d="M-49-24l-1.54 4.8 1.54-.81 1.54.81Z"/>
    </g>}
    {route.length>1&&<g fill="none" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
      <polyline points={points} stroke="#fff9e3" strokeWidth="1.24"/>
      <polyline points={points} stroke="#b53e23" strokeDasharray="1.24 .75" strokeWidth=".68"/>
      {["floor","companion"].includes(selected)&&<g transform={`translate(${route.at(-1)[0]} ${-route.at(-1)[1]})`}>
        <circle r="1.5" stroke="#fff2c4" strokeWidth=".74" fill="#b53925"/>
        <path d="M0 0V-6H4L2.6-4.7L4-3.4H0" stroke="#8c2c1d" fill="#cc4927" strokeWidth=".47"/>
      </g>}
    </g>}
    {zone.spots.map((p,i)=>{
      const done=game.seals.includes(p.id),active=p.id===selected, [x,y]=mapAnchor(p);
      return <g key={p.id} role={pick?"button":undefined} tabIndex={pick?0:undefined} aria-pressed={pick?active:undefined} aria-label={pick?tr(p.name):undefined}
        onKeyDown={pick?e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();e.stopPropagation();pick(p.id);}}:undefined}
        onClick={pick?e=>{e.stopPropagation();pick(p.id);}:undefined}
        transform={`translate(${x} ${-y})`} className={pick?"gz-map-pin":undefined}>
        {!small&&<circle r="3.21" fill="transparent"/>}
        {mission===p.id&&<circle r={small?1.73:3.02} fill="none" stroke="#f9ba28" strokeWidth=".8"/>}
        <circle r={small?1.12:active?2.61:2.12} fill={active?"#a5271d":done?"#246655":"#83402e"}
          stroke="#fff4d8" strokeWidth=".31"/>
        {!small&&<text textAnchor="middle" y=".81" fill="#fffbea" fontSize="2.31" fontWeight="bold">{i+1}</text>}
      </g>;
    })}
    {TRAIL.filter(p=>mission?hunting(game.lamp,p.id):game.trail&&!game.petals.includes(p.id)).map(p=>
      <g key={p.id} transform={`translate(${p.pos[0]} ${-p.pos[1]})`} className={pick?"gz-map-pin":undefined}
        role={pick?"button":undefined} tabIndex={pick?0:undefined} aria-pressed={pick?p.id===selected:undefined} aria-label={pick?tr(mission?p.face:p.name):undefined}
        onKeyDown={pick?e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();e.stopPropagation();pick(p.id);}}:undefined}
        onClick={pick?e=>{e.stopPropagation();pick(p.id);}:undefined}>
        <circle r={small?1.21:1.84} fill={p.id===selected?"#fd9142":"#ffcb46"} stroke="#9f3221" strokeWidth=".38"/>
        {!small&&<><circle r="3.1" fill="transparent"/><text y=".76" textAnchor="middle" fontSize="2.1" fontWeight="bold" fill="#872414">✿</text></>}
      </g>)}
    {partner&&<circle cx={partner.pos[0]} cy={-partner.pos[1]} r="1.39" fill="#e96639" stroke="white" strokeWidth=".34"/>}
    <You pose={pose}/>
  </svg>;
}
export function Guide({zone,pose,game:profile,api,go,tr,partner,dismiss,visiting}) {
  const game=visiting?{...profile,trail:false,lamp:null}:profile;
  const mission=onQuest(game.lamp)?guideTo(game.lamp):null;
  const [selected,select]=useState(pose.destination&&pose.route?.length?pose.destination:mission??nextStop(game));
  const [pin,mark]=useState(pose.route?.at(-1));
  const [missed,warn]=useState(false);
  const street=selected==="floor"||selected==="companion";
  const spot=zone.spots.find(p=>p.id===selected)??TRAIL.find(p=>p.id===selected);
  const focus=spot??{pos:pin,name:selected==="companion"?"同伴的位置|Meeting place":"自选落脚点|Your destination"};
  const pick=id=>{warn(false);select(id);};
  function custom(point){
    const target=api.nav.landing(point);
    if(!target||!api.nav.route(pose.pos,target)){warn(true);return;}
    mark(target);pick("floor");
  }
  const path=useMemo(()=>api.nav.route(pose.pos,focus.pos)??[],[api,pose.pos,focus.pos]);
  const metres=lengthOf(path),near=metres<.7;
  function walk(){
    if(street&&near){api.cancelWalk();dismiss();return;}
    go(street?{id:"floor",pos:pin}:selected);
  }
  return <div className="gz-guide">
    <div>
      <StationMapSurface className="gz-map-paper"><StreetMap {...{zone,pose,game,tr,selected,pick,partner,custom}} route={path}/></StationMapSurface>
      <div className="gz-map-key"><span><LocateFixed/>{tr("你在这里|You")}</span><span><Check/>{game.seals.length}/{zone.spots.length} {tr("花印|seals")}</span>
        <span>{partner?<><i/>{tr("同伴|Friend")}</>:tr("可点空地|Tap a path")}</span></div>
    </div>
    <div className="gz-guide-control">
      <div className="gz-map-list">{zone.spots.map((p,i)=>
        <button key={p.id} aria-pressed={selected===p.id} onClick={()=>pick(p.id)}>
          <b className={game.seals.includes(p.id)?"gz-done":""}>{i+1}</b>{tr(locations[p.id].join("|"))}
        </button>)}</div>
      <div className="gz-guide-detail">
        <strong><MapPinned/>{tr(mission&&hunting(game.lamp,selected)?focus.face:focus.name)}</strong>
        <p role="status">{!missed&&mission&&(selected===mission||hunting(game.lamp,selected))?wordsFor(game.lamp,tr).clue:tr(missed?"这里走不到，请点街道或选择其他地点。|Choose a path or a listed stop.":focus.hint??(spot?
          "走近花笺即可拾取。|Walk up to the blossom.":"点空地插旗，按虚线走过去。|Tap a walkway to plan your own route."))}</p>
        <button className="gz-solid" disabled={!path.length||missed} onClick={walk}>
          {near?<Compass/>:<Footprints/>}
          {near?tr("就在这里|Explore here"):tr("带我去|Walk there")+" · "+Math.ceil(metres)+" m"}<ArrowUpRight/>
        </button>
      </div>
    </div>
  </div>;
}
