import { editableOrModified } from "../../station-ui/travel-controls.mjs";
import {useEffect,useLayoutEffect,useState} from "react";
import {ArrowLeft,ArrowRight,Lightbulb,X} from "lucide-react";
import {byId} from "./village.mjs";

const motifs=[
  <path key="roof" d="M5 73V38H19V24H34V10H65V24H81V38H95V73ZM40 73V52H60V73" fill="#efe7ca" stroke="#2e5046" strokeWidth="4" strokeLinejoin="round"/>,
  <path key="bridge" d="M2 63Q50 0 98 63V74H84Q50 29 16 74H2ZM3 54Q50-8 97 54" fill="#ddceb4" stroke="#2e5046" strokeWidth="4"/>,
  <path key="gate" d="M8 31L31 21V12H69V21L92 31ZM16 32V76M32 32V76M68 32V76M84 32V76M8 43H92M8 74H92M34 20H66" stroke="#824c36" strokeWidth="5" fill="#824c36"/>,
  <g key="pool" stroke="#356761" strokeWidth="4" fill="#9fc7bd"><path d="M6 29H94Q85 94 32 73Q11 66 6 29Z"/><path d="M23 46H55M54 59h19M14 18h72"/></g>,
];
const names=["马头墙|Stepped wall","拱桥|Arch","门楼梁架|Gate beams","月沼|Moon Pond"];
export function Observation({t,id,finish,sound}) {
  const [guess,set]=useState(-1);
  const answer=id==="shore"?0:2;
  const order=answer===0?[1,0,3]:[2,3,1];
  return <>
    <p>{t(answer===0?"看两端高出瓦面的阶梯轮廓。|Which silhouette rises in steps above the tiles?":
      "选出由立柱撑起横梁的门楼。|Find the gate with a beam resting on vertical posts.")}</p>
    <div className="hc-choices">{order.map(i=>
      <button key={i} aria-pressed={guess===i} onClick={()=>{sound("tap");set(i);}}>
        <svg viewBox="0 0 100 86" aria-hidden="true">{motifs[i]}</svg>{t(names[i])}
      </button>)}</div>
    {guess>=0&&<p role="status">{t(guess===answer?(answer===0?"高低相间的墙头衬着黑瓦，远远就能认出来。|The stepped gable stands out above the roof.":"柱子托起梁架，过门之后又见天井。|The columns support the beams. Beyond them is a skywell."):"再看一眼轮廓，换一张试试。|Compare the outlines and try another.")}</p>}
    <div className="hc-row"><button className="hc-primary" disabled={guess!==answer} onClick={()=>finish()}>{t("画进手账|Record the outline")}</button></div>
  </>;
}

export function Gathering({t,book,save,done,room,client}) {
  const [tag,choose]=useState(room?.meet||book.meet||"trees");
  return <>
    <div className="hc-row">{["trees","shore","moon",...(room?["inn"]:[])].map(id=>
      <button key={id} aria-pressed={tag===id} onClick={()=>choose(id)}>{t(byId[id].name)}</button>)}</div>
    <div className="hc-row"><button className="hc-primary" onClick={async()=>{if(!room||await client.send({type:"meet",id:tag}))done(room?{}:{meet:tag});}}>{t("挂上同行牌|Put up a sign")}</button>
      {(room?room.meet:book.meet)&&<button onClick={()=>room?client.send({type:"meet",id:null}):save({...book,meet:null})}>{t("取下路牌|Take it down")}</button>}
    </div>
    <p className="hc-dim">{t("牌子挂在古树旁的木路标上，可随时取下。|The sign hangs on the post next to the trees. Remove it anytime.")}</p>
  </>;
}

const east="东|East",west="西|West",north="北|North",south="南|South";
export function FollowWater({t,task,api,walk,exit,sound,reduce}){
  const [hint,set]=useState(false);
  const leg=task.leg||0;
  const [left,right]=leg===1?[east,west]:[south,north];
  const upstream=leg===1?0:1;
  const clue=t(leg===1?"花瓣漂向西边，逆流要往哪走？|Blossoms drift west. Which way is upstream?":
    "花瓣漂向南边，逆流该往哪走？|Blossoms drift south. Which way is upstream?");
  useLayoutEffect(()=>{api.current?.focus({id:"upstream",leg});},[leg,api]);
  function choose(side){
    if(side===upstream){
      sound("ink");exit();walk("water",leg);
    }else{set(true);sound("tap");}
  }
  useEffect(()=>{
    const key=e=>{
      if(e.repeat||e.defaultPrevented||editableOrModified(e))return;
      if(e.key==="Escape")exit();
      if(e.key==="ArrowLeft"||e.key==="ArrowRight")choose(Number(e.key==="ArrowRight"));
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  });
  return <section className="hc-field hc-follow" aria-label={t(task.name)}>
    <header><div><small>{t("水圳窄巷|Water Lane")}　/　{leg+1} · 3</small>
      <h2>{t(["认水流|Read the water","绕石板|At the stone slab","找月沼|To Moon Pond"][leg])}</h2>
      </div><button onClick={exit} aria-label={t("回到村里|Back to village")}><X/></button></header>
    <div className="hc-field-goal" role="status">
      <strong>{reduce||hint?clue:t("看水里的梅花，选与花瓣漂流相反的方向。|Follow the petals upstream. Choose the opposite direction to their drift.")}</strong>
    </div>
    <footer>
      <button onClick={()=>choose(0)}><ArrowLeft/>{t(left)}</button>
      <button onClick={()=>set(!hint)} aria-pressed={hint}><Lightbulb/>{t(hint?"继续观察|Watch":"看水向|Hint")}</button>
      <button onClick={()=>choose(1)}>{t(right)}<ArrowRight/></button>
    </footer>
  </section>;
}
