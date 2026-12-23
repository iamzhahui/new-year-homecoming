import {useState} from "react";
import {Ear, Footprints, Navigation, Volume2} from "lucide-react";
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

export function Carving({t,finish,sound}) {
  const [angle,set]=useState(0);
  const [miss,guess]=useState(false);
  const reveal=Math.abs(angle)>48;
  return <>
    <div className="hc-artboard hc-wood">
      <svg viewBox="0 0 380 184" role="img" aria-label={t("数字雕花板|Digital carved panel")}>
        <defs>
          <pattern id="hc-knot" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M0 15L15 0 30 15 15 30Z" fill="none" stroke="#4f2b1b" strokeWidth="3"/>
          </pattern>
          <radialGradient id="hc-light"><stop stopColor="#ffce87" stopOpacity=".9"/><stop offset="1" stopColor="#d69e54" stopOpacity="0"/></radialGradient>
        </defs>
        <rect x="8" y="8" width="364" height="168" fill="#865333" stroke="#c68a49" strokeWidth="4"/>
        <rect x="15" y="15" width="350" height="154" fill="url(#hc-knot)" stroke="#492817" strokeWidth="4"/>
        <circle cx={190+angle*1.29} cy="75" r="149" fill="url(#hc-light)"/>
        <circle cx="190" cy="92" r="77" fill="#885334" stroke="#562a1b" strokeWidth="6"/>
        {[0,1].map(layer=><g key={layer} transform={`translate(${190+(layer?0:-angle*.18)} 92)`}>
          {Array.from({length:5},(_,i)=><path key={i} transform={`rotate(${72*i})`}
            d="M0 0C-69-79 69-79 0 0" fill={layer?"#895330":"#341609"} stroke={layer?`rgba(255,199,111,${Math.abs(angle)/96})`:"#4d2818"} strokeWidth="3"/>)}
          <circle r="12" fill={layer?"#af713e":"#512913"}/>
        </g>)}
      </svg>
    </div>
    <input className="hc-range" aria-label={t("侧光方向|Light direction")} type="range" min="-90" max="90" value={angle}
      onChange={e=>{set(+e.target.value);guess(false);}}/>
    <p>{t(reveal?"哪一朵花正好五瓣？|Which flower has five petals?":"把光移向任意一侧，让阴影显出花瓣。|Move the light to either side to reveal the petals.")}</p>
    <div className="hc-row">{["四叶草|Clover","五瓣梅|Plum","莲蓬|Lotus pod"].map((s,i)=>
      <button key={s} disabled={!reveal} onClick={()=>{if(i===1)finish();else{guess(true);sound("tap");}}}>{t(s)}</button>)}</div>
    {miss&&<p>{t("沿着亮边数一数，再试一次。|Count around the lit edge.")}</p>}
    <p className="hc-dim">{t("观察游戏原创纹样，现场古建只供参观。|A new motif made for the game.")}</p>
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

export function Drum({t,sound,finish,quiet}) {
  const [side]=useState(()=>Math.random()<.5?-1:1);
  const [heard,listen]=useState(0),[hint,wrong]=useState(false);
  return <>
    <div className="hc-row"><button className="hc-primary" onClick={()=>{listen(heard+1);sound("listen",side*.92);}}>
      {quiet?<Ear/>:<Volume2/>}{t(quiet?"看灯穗|Watch tassels":"听一听|Listen")}</button></div>
    {heard>0&&<>
      <div className="hc-soundclue" key={heard}>{t(side<0?"左边灯穗轻摇 · 咚 咚 咚　锵|Left tassel sways · dum dum dum clang":
        "右边灯穗轻摇 · 咚 咚 咚　锵|Right tassel sways · dum dum dum clang")}</div>
      <div className="hc-row">{[-1,1].map(s=><button key={s} onClick={()=>{if(side===s)finish();else wrong(true);}}>{t(s===-1?"左巷|Left lane":"右巷|Right lane")}</button>)}</div>
      {hint&&<p>{t("找灯穗摇动的那边。|Choose the side with the swaying tassel.")}</p>}
    </>}
  </>;
}

const directions = ["北|North","东|East","南|South","西|West"];
export function FollowWater({t,leg,walk,sound,visit}) {
  const [hint,set]=useState(false);
  const upstream=[0,1,0][leg];
  const options=[[2,0],[1,3],[0,2]][leg];
  return <>
    <div className="hc-artboard hc-stream">
      <svg viewBox="0 0 360 142" aria-hidden="true">
        <defs><g id="hc-flower">{Array.from({length:5},(_,i)=><ellipse key={i} transform={`rotate(${72*i})`} cy="-5" rx="4" ry="6" fill="#e36551"/>)}
          <circle r="2.5" fill="#ffcf6a"/></g></defs>
        <path d="M20 24h320v94H20Z" fill="#668c81"/>
        <path d="M20 31h320M20 110h320" stroke="#a1c9b0" strokeWidth="3"/>
        {[0,1,2].map(i=><g key={i} transform={`translate(${i*100} 0)`}>
          <g transform={`translate(64 ${56+i%2*25})`}><use href="#hc-flower" className="hc-petal"/></g>
          <path d="M104 69h-32m11-9-11 9 11 9" fill="none" stroke="#fff2cf" strokeWidth="3"/>
        </g>)}
        <g fontSize="15" fill="#173f33" fontWeight="700"><text x="21" y="139">{t(directions[upstream+2])}</text>
        <text x="339" y="139" textAnchor="end">{t(directions[upstream])}</text></g>
      </svg>
    </div>
    <h3>{t(["第一段 · 认水流|1 · Read the water","第二段 · 石板旁|2 · By the stone slab","第三段 · 找月沼|3 · Find the pond"][leg])}</h3>
    <p>{t("花瓣正漂向|Petals drift ")}{t(directions[upstream+2])}{t("。要去上游，该往哪里走？|. Which way is upstream?")}</p>
    <div className="hc-row">
      {options.map(n=><button key={n} onClick={()=>{if(upstream===n){sound("ink");walk("water",leg);}else{set(true);sound("tap");}}}>
        <Navigation style={{transform:`rotate(${n*90-45}deg)`}}/>{t(directions[n])}
      </button>)}
      <button onClick={()=>visit("moon")}><Footprints/>{t("先自由逛|Explore instead")}</button>
    </div>
    {hint&&<p role="status">{t("逆着花瓣漂来的方向走。|Go against the flow of the petals.")}</p>}
  </>;
}
