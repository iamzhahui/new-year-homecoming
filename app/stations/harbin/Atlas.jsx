import { useState, useId, useMemo } from "react";
import { awakened, objective, threads } from "./quest.mjs";
import { Icon } from "./Art.jsx";
import { STOPS, ids } from "./stops.mjs";
import { StationMapSurface } from "../../station-ui/StationUI.jsx";
import { trails } from "./paths.mjs";

const marks={
  gate:[791,298],tree:[535,293],fish:[678,187],slide:[388,98],
  stage:[93,155],house:[143,240],wheel:[248,165],bells:[390,248],
  waltz:[118,369],top:[255,410],river:[412,426]
};
const pathNames={
  gate:"东门|Gate",tree:"主塔|Tower",fish:"冰雕|Carp",slide:"滑梯|Slide",
  stage:"舞台|Stage",house:"暖屋|Lodge",wheel:"摩天轮|Wheel",bells:"灯廊|Chimes",
  waltz:"冰舞|Skate",top:"冰尜|Top",river:"采冰|Wharf",
};
const xy=([x,y])=>[51+(x+92)*5.3,52+(49-y)*5.05];
const points=list=>list.map(pt=>xy(pt).join(",")).join(" ");
const blue="#5196b6", deep="#1b527a", red="#c63927", cream="#fff5d7", gold="#ffbf52";
const six=[0,1,2,3,4,5];

function Print({id}) {
  switch(id) {
    case "tree":return <g strokeLinejoin="round" stroke="#3684a5" strokeWidth="1.2">
      <path d="M-53-2L-18-12 18-12 53-2 22 9-22 9Z" fill="#b5e6f4"/>
      {[-1,1].map(i=><g key={i} transform={`scale(${i} 1)`}>
        <path d="M-3-83L11-60 16-19Q18-8 48-4L26 3H-4Z" fill={i===1?"#86cada":"#d1f8ff"}/>
        <path d="M2-55L12-13 23 1 8 5Z" fill="#eefeff"/>
      </g>)}
      <path d="M0-84V3" stroke="white" strokeWidth="3"/>
    </g>;
    case "gate":return <g stroke={deep} strokeWidth="1.6" fill="#8edaf2">
      <path d="M-46 0L-43-17Q-24-23-19-47L-15 0M13 0Q8-46 33-55L42 0Z"/>
      <path d="M-52 0Q-40-23-15-6T39-13L51 0Z" fill="#e0fcff"/>
      <path d="M-13-9Q1-20 13-9" fill="none"/>
      {[-14,0,14].map(x=><ellipse key={x} fill={red} stroke={gold} cx={x} cy={x===0?-10:-5} rx="5" ry="6"/>)}
    </g>;
    case "wheel":return <g strokeWidth="2" stroke={deep} fill="none">
      <path d="M-23 5L0-42 23 5" strokeWidth="5"/>
      <circle cy="-42" r="45" fill="#eaf9fc" fillOpacity=".57"/>
      <circle cy="-42" r="41" stroke={blue}/>
      {Array.from({length:16},(_,i)=><g key={i} transform={`translate(0,-42) rotate(${i*22.5})`}>
        <path d="M0 0V41" strokeWidth="1" stroke={blue}/>
        <rect x="-4" y="41" width="8" height="8" rx="2" stroke={cream} fill={red}/>
      </g>)}
      <g transform="translate(0,-42)">{six.map(i=><path key={i} d="M0 0V-25M-7-22L0-14 7-22" transform={`rotate(${i*60})`} strokeWidth="3" stroke="#f9ffff"/>)}</g>
    </g>;
    case "slide":return <g strokeLinecap="round">
      <path d="M-148 2C-36-1-45-35 60-28L93-17 93 3H-148Z" fill="#64a0bf" />
      {Array.from({length:7},(_,i)=><path key={i} fill="none" d={`M-148 ${-10+i*2.6}C-36 ${-13+i*2.6}-45 ${-51+i*2.6} 61 ${-43+i*2.6}`} stroke={i%2===0?"#eeffff":"#b7e8ef"} strokeWidth="2"/>)}
      <path fill="#d6faff" stroke={blue} strokeWidth="2" d="M61-43L93-8V2L61-27Z"/>
      <path d="M61-43V-66L77-60 62-54" fill={red} stroke={red} strokeWidth="2" />
    </g>;
    case "house":return <g stroke="#743029" strokeWidth="1.8">
      <path d="M-31 2V-22L0-45 31-22V2Z" fill="#ad513c"/>
      <path d="M-38-23L-3-51H4L37-23V-16L0-42-37-15Z" fill="#fffdfb"/>
      <path fill={gold} d="M-24-20H-12V-6H-24ZM12-20H24V-6H12ZM-5 0V-17H5V0Z"/>
      <path strokeWidth="3" stroke="white" fill="none" d="M17-40Q10-49 19-54T18-69"/>
    </g>;
    case "stage":return <g stroke={deep} strokeWidth="1.5">
      <path d="M-35 0L-41-29-22-19-18-46-6-28 0-55 9-26 21-47 21-19 41-31 34 0Z" fill="#82c1dd"/>
      <rect x="-24" y="-23" width="48" height="18" fill={red}/>
      <path d="M-36 0H36" strokeWidth="6"/><circle cy="-14" r="6" fill={gold}/>
    </g>;
    case "bells":return <g>
      {[-2,-1,0,1,2].map(i=><g key={i} transform={`translate(${i*22},${-i*2})`}>
        <path d="M-11 1V-20Q0-41 11-20V1" stroke={deep} fill="none" strokeWidth="3"/>
        <path d="M0-30V-4" stroke={red} strokeWidth="1.9"/>
        <ellipse rx="8" ry="7" cy="-16" fill={red} stroke={gold} strokeWidth="2"/>
      </g>)}
    </g>;
    case "fish":return <g stroke={deep} strokeWidth="2" fill="#87d0ea">
      <path d="M-38-24Q-10-60 19-22L39-38Q30-20 40-4L17-16Q-10 7-38-24Z"/>
      <circle cx="-23" cy="-24" r="2.7" fill={deep}/><path d="M-9-32L1-21-9-10 3-10 11-19 5-28Z" fill={red} stroke="none"/>
      <path d="M-41-2Q-32 4-17-2T13-2T41-2" stroke={blue} fill="none"/>
    </g>;
    case "river":return <g>
      {[-1,0,1].map(i=><path key={i} d="M-15 0V-22L-4-31 16-30V-8L7 0Z M-15-22L6-21 16-30M6-21V0"
        transform={`translate(${i*24},${-4+i*4})`} stroke={blue} fill="#ceeffb" strokeWidth="2"/>)}
      <path d="M-48 0Q-36 8-26 0T-6 0 16 0 42 0" fill="none" stroke={deep} strokeWidth="2"/>
    </g>;
    case "waltz":return <g>
      <ellipse rx="52" ry="26" cy="-18" fill="#94daef" stroke={blue} strokeWidth="3"/>
      <path d="M-40-9C-39-41 33-40 32-19S-22-1-14-20S25-15 6-4" stroke="white" strokeWidth="3" fill="none"/>
      <circle r="6" cx="-5" cy="-26" fill={red}/><circle r="6" cx="24" cy="-14" fill={gold}/>
    </g>;
    default:return <g stroke={deep} strokeWidth="2" transform="rotate(14)">
      <path d="M-23-27L0 2 23-27V-40H-23Z" fill={red}/><path d="M-22-27Q0-18 22-27" stroke={gold} fill="none" strokeWidth="3"/>
      <ellipse rx="23" ry="6" cy="-40" fill={gold}/><circle r="4" cy="-40" fill={red}/>
      <path d="M-30-9Q-72-32-32-40M29-41Q55-31 29-24" fill="none"/>
    </g>;
  }
}


function Land({uid}) {
  const sites=[[-70,15],[-58,0],[-36,0],[-21,0],[-9,0],[4,14],[19,0],[38,0],[54,0]];
  const roads=[sites,[[-85,17],[-68,16],[-63,10],[-60,1],[-63,-10],[-54,-13],[-38,-10],[-26,-20],[5,-18],[18,-9],[19,0]],
    [[-75,-5],[-75,9],[-68,15]], [[-7,0],[-7,-14],[5,-18]], [[-42,15],[-22,15],[-10,15],[4,14],[18,18],[28,8],[34,0]],
    [[-36,0],[-35,15]], [[-22,0],[-22,15],[-10,24],[-8,28]], [[-82,31],[-84,19],[-82,15]]];
  return <>
    <defs>
      <linearGradient id={uid+"land"} x1=".4" y1="0" x2=".8" y2="1">
        <stop stopColor="#e9f6f5"/><stop offset="1" stopColor="#a3cde0"/>
      </linearGradient>
      <pattern id={uid+"frost"} width="41" height="29" patternUnits="userSpaceOnUse">
        <circle cx="6" cy="22" r="1.7" fill="#e9fcff"/><circle cx="27" cy="6" r="1.25" fill="#e9fcff"/>
      </pattern>
    </defs>
    <rect width="900" height="548" rx="20" fill="#84b0c9"/>
    <path d="M41 99Q105 43 241 35L470 17Q625 20 703 67T858 181L874 331Q848 457 700 465L514 495 291 488Q78 463 41 394T41 99Z"
      fill={`url(#${uid}land)`} stroke="#eefbff" strokeWidth="4"/>
    <path d="M-5 461Q164 512 346 480T590 466 910 408V550H-5Z" fill="#619abb" />
    {Array.from({length:5},(_,i)=><path key={i} d="M-5 471Q164 522 346 490T590 476 910 418" transform={`translate(0,${i*14})`} fill="none" stroke="#caecfb" strokeWidth="2" opacity=".56"/>)}
    <rect width="900" height="548" fill={`url(#${uid}frost)`} opacity=".84"/>
    {roads.map((r,i)=><polyline key={i} fill="none" stroke="#fcfbeb" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" points={points(r)}/>)}
    {roads.map((r,i)=><polyline key={i} fill="none" stroke="#a3bac6" strokeDasharray="3 6" strokeWidth="2" points={points(r)}/>)}
    {[[182,69],[556,119],[728,121],[768,387],[55,305],[298,349],[373,370],[595,433],[48,221],[674,411],[293,52],[600,174]].map(([x,y],i)=>
      <g key={i} transform={`translate(${x},${y})`}>{[-1,0,1].map(n=><g key={n} transform={`translate(${n*14},${n%2*5}) scale(${.69+.14*n})`}>
        <path d="M0 0V9" stroke="#5b5451" strokeWidth="3"/>
        <path d="M0-34L-11-15H-6L-14-2H14L6-15H11Z" fill="#327787"/>
        <path d="M0-35L-9-20 1-23 9-20ZM-12-6L-2-10 12-6 4-15-6-15Z" fill="#f8ffff"/>
      </g>)}</g>)}
    <g transform="translate(829,80)" fill={deep}>
      <path d="M0-25L-10 12 0 5 10 12Z" /><path d="M0-25V5L10 12Z" fill="#fffef8"/>
      <text y="-31" fontSize="18" textAnchor="middle" fill="#fffaea">N</text>
    </g>
  </>;
}

export function Chart({mini,tr,selected,onPick,data,plan}) {
  const uid=useId().replace(/[^a-z0-9]/gi,"");
  const [x,y]=xy([data.x,data.y]);
  const roads=useMemo(()=>trails(plan),[plan]);
  const path=useMemo(()=>selected?roads.route([data.x,data.y],plan.stops[selected][0]):[],[roads,plan,selected,data.x,data.y]);
  return <svg className="hb-chart" viewBox="0 0 900 548" role="group" aria-label={tr("冰城游园图|Ice park map")}>
    <Land uid={uid}/>
    {(path.length||data.path.length)>0 && <polyline points={points([[data.x,data.y],...(path.length?path:data.path)])}
      fill="none" stroke={red} strokeDasharray="9 5" strokeWidth="4" strokeLinecap="round"/>}
    {ids.map((id,index)=>{
      const [a,b]=marks[id], active=id===selected, done=data.book.done.includes(id);
      const [dx,dy]=xy(plan.stops[id][0]);
      if(mini)return <circle key={id} cx={dx} cy={dy} r="14" fill={red} stroke={cream} strokeWidth="4"/>;
      const name=tr(pathNames[id]),w=Math.max(74,name.length*(/^[a-z]/i.test(name)?13:22)+18)+(done?21:0);
      return <g key={id} transform={`translate(${a},${b})`} onClick={()=>onPick(id)} role="button" tabIndex={0} aria-label={name} aria-pressed={active} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onPick(id);}}} className="hb-print">
        {active && <><path d={`M0 0L${dx-a} ${dy-b}`} stroke={red} strokeDasharray="4 3" strokeWidth="2.2"/>
          <circle cx={dx-a} cy={dy-b} r="7" fill={red} stroke="#fffcf7" strokeWidth="2"/></>}
        <ellipse cx="0" cy="2" rx="43" ry="8" fill="#498bb1" opacity=".24"/>
        <rect x="-54" y="-57" width="108" height="98" fill="transparent"/>
        <Print id={id}/><g transform="translate(-35,-37)"><circle r="13" fill={active?red:deep} stroke={cream} strokeWidth="2"/><text y="5" fontSize="15" textAnchor="middle" fill={cream}>{index+1}</text></g>
        {objective(data.book)===id && <g transform="translate(33,-41)"><circle r="15" fill="#af3019" stroke="#ffedbb" strokeWidth="2"/><path d="M2 -10 A10 10 0 1 0 10 3 Q-2 6 2 -10" fill="#ffd774"/></g>}
        <rect x={-w/2} y="9" width={w} height="33" rx="7" fill={active?red:cream} stroke={active?"#fff8d4":"#869ead"} strokeWidth="2"/>
        <text x={done?-9:0} y="32" fill={active?"white":deep} fontWeight="650" fontSize="21" textAnchor="middle">{name}</text>
        {done && <path d={`M${w/2-24} 25l5 5 10-12`} fill="none" stroke={active?cream:red} strokeWidth="3.4"/>}
      </g>;
    })}
    <g transform={`translate(${x},${y})`} pointerEvents="none">
      <circle r="19" fill="#1869ca" opacity=".26"/>
      <path d="M0-21L-12 13 0 8 12 13Z" transform={`rotate(${data.yaw*180/Math.PI})`} fill="#1654cc" stroke="white" strokeWidth="3"/>
    </g>
  </svg>;
}


export function Atlas({tr,data,plan,go,jump}) {
  const first=STOPS[data.destination]?data.destination:objective(data.book);
  const [selected,pick]=useState(first || data.near || "gate");
  const info=STOPS[selected], book=data.book;
  const clue=book.done.includes("gate") && threads.find(t=>t.id===selected && !awakened(book,selected));
  const task=clue ? (book.found.includes(selected)?clue.task:clue.riddle) :
    selected==="tree" && objective(book)==="tree" ? "三片月光已齐，去塔前连星拼月。|Trace the three lights into the sky." : info.note;
  return <div className="hb-atlas">
    <div className="hb-cartography">
      <StationMapSurface><Chart {...{tr,data,plan,selected}} onPick={pick}/></StationMapSurface>
      <div className="hb-caption"><Icon name="direction" size={16}/>
        {tr("蓝箭头是你的位置。园区按游戏距离绘制。|Blue marks your position. Distances are compressed for play.")}</div>
    </div>
    <div className="hb-selection">
      <h3><Icon name={selected} size={25}/>{tr(info.name)}</h3>
      <p>{clue && <b>{tr(clue.name)} · </b>}{tr(task)}</p>
      <div className="hb-row">
        <button className="hb-primary" onClick={()=>go(selected)}><Icon name="walk"/>{tr("带我走|Walk there")}</button>
        <button onClick={()=>jump(selected)}><Icon name="fly"/>{tr("直接到达|Jump there")}</button>
      </div>
    </div>
    <div className="hb-directory">{ids.map((id,index)=><button key={id} aria-pressed={id===selected} onClick={()=>pick(id)}>
      {data.book.done.includes(id)?<Icon name="check" size={16}/>:<span className="hb-map-number">{index+1}</span>}
      {tr(STOPS[id].name)}
    </button>)}</div>
  </div>;
}
