import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Hand, Minus, Plus, RotateCcw } from "lucide-react";
import { Blossom } from "./map";
import { Choices, Line } from "./crafts";
import { TRAIL } from "./navigation.mjs";

const teas=["普洱|Pu'er","香片|Jasmine","铁观音|Tieguanyin"];
const infusions=["#a04f27","#e7ae48","#bb812a"];
export function Tea({api,game,tr,finish}) {
  const [tea,pick]=useState(game.tea??1),[fill,pour]=useState(0),[on,start]=useState(false);
  const hold=useRef(null);
  useEffect(()=>{
    if(!on)return;
    let raf;
    const animate=t=>{
      if(!hold.current)return;
      const next=hold.current.from+(t-hold.current.time)*.00034;
      pour(Math.min(next,1));
      if(next>=1){hold.current=null;start(false);return;}
      raf=requestAnimationFrame(animate);
    };
    raf=requestAnimationFrame(animate);
    return ()=>cancelAnimationFrame(raf);
  },[on]);
  function release(){
    if(hold.current && performance.now()-hold.current.time<180)
      pour(Math.min(1,hold.current.from+.095));
    hold.current=null;start(false);
  }
  const ready=fill>=.64 && fill<=.84;
  return <div className="gz-controls">
    <Line name={tr("芬姐|Fan")}>{tr("饮啖茶先。按住斟茶，到两条金线中间就松手，留一点余地。|Pour until the tea is between the two gold lines. Then release.")}</Line>
    <Choices tr={tr} label="茶底|Tea" value={tea} choices={teas} choose={i=>{pick(i);pour(0);}}/>
    <svg className="gz-tea" viewBox="0 0 358 210" role="img" aria-label={tr(teas[tea])+" "+Math.round(fill*100)+"%"}>
      <defs>
        <clipPath id="gz-bowl"><path d="M79 71H279Q265 173 219 183H139Q93 173 79 71"/></clipPath>
        <linearGradient id="gz-glaze"><stop stopColor="#377869"/><stop offset=".53" stopColor="#87bda8"/><stop offset="1" stopColor="#205449"/></linearGradient>
      </defs>
      <ellipse cx="179" cy="188" rx="122" ry="13" fill="#7f5638" opacity=".2"/>
      <path fill="url(#gz-glaze)" stroke="#b78c4a" strokeWidth="3" d="M138 170H220V187Q179 195 138 187Z"/>
      <path fill="url(#gz-glaze)" d="M69 65H289Q272 178 220 184H138Q86 178 69 65"/>
      <ellipse cx="179" cy="65" rx="110" ry="17" fill="#c5decd" stroke="#aa7a34" strokeWidth="3"/>
      <g clipPath="url(#gz-bowl)">
        <rect x="76" y="68" width="210" height="120" fill="#f9ead1" opacity=".87"/>
        <rect x="76" y={184-118*fill} width="210" height="120" fill={infusions[tea]}/>
        {fill>0&&<ellipse cx="179" cy={184-118*fill} rx="102" ry="6" fill={infusions[tea]} stroke="#f2c274" strokeWidth="2"/>}
      </g>
      <path d="M60 85H298M60 108H298" stroke="#bf8a2b" strokeWidth="2.5" strokeDasharray="7 4"/>
      {on&&<path d={`M145 8Q179 32 179 ${180-108*fill}`} fill="none" stroke={infusions[tea]} strokeWidth="6" strokeLinecap="round"/>}
      <g transform={on?"translate(36,-27) rotate(23 80 0)":"translate(36,-19) rotate(2 80 0)"}>
        <path fill="#87442c" d="M6 0H74Q88 28 126 6L140 11Q95 65 55 46Q9 52 6 0"/>
        <path d="M110 27L130 6" stroke="#f0bc64" strokeWidth="4"/>
      </g>
      <text x="179" y="148" fill={fill>.44?"#fff9e5":"#582913"} textAnchor="middle" fontSize="23" fontWeight="700">{Math.round(fill*100)}%</text>
    </svg>
    <p className="gz-center" role="status">{tr(ready?"刚好七分，趁热饮。|Just right. Serve it warm.":fill>.84?"斟多了，舀一点出来就好。|A little full. Scoop some out.":"可以按住斟，也可以用加减键慢慢调。|Hold to pour, or adjust with + and −.")}</p>
    <div className="gz-actions">
      <button aria-label={tr("舀出一点|Scoop")} disabled={on||fill<=0} onClick={()=>pour(Math.max(0,fill-.1))}><Minus/></button>
      <button className="gz-pour" disabled={fill===1&&!on} onPointerDown={e=>{
        e.currentTarget.setPointerCapture(e.pointerId);
        hold.current={time:performance.now(),from:fill};
        start(true);api.sound?.("tea");
      }} onLostPointerCapture={release} onPointerCancel={release} onPointerUp={release}
        onClick={e=>{if(e.detail===0)pour(Math.min(1,fill+.1));}} onContextMenu={e=>e.preventDefault()}>
        <Hand/>{tr(on?"松手停下|Release to stop":"按住斟茶|Hold to pour")}</button>
      <button aria-label={tr("添一点|Add tea")} disabled={on||fill>=1} onClick={()=>pour(Math.min(1,fill+.1))}><Plus/></button>
    </div>
    <button className="gz-solid" disabled={!ready||on} onClick={()=>finish({type:"tea",tea,fill},"叹过一盏茶|Tea served")}>{tr("奉茶|Serve tea")}</button>
  </div>;
}

export function Rubbing({finish,tr,api}) {
  const [mask,reveal]=useState(0),rubbing=useRef(null);
  function rub(i){
    if(i>=0&&i<9)reveal(prev=>prev|1<<i);
  }
  function track(e) {
    if(rubbing.current!==e.pointerId)return;
    const r=e.currentTarget.getBoundingClientRect();
    const x=(e.clientX-r.x)/r.width, y=(e.clientY-r.y)/r.height;
    if(x>=0&&x<1&&y>=0&&y<1)rub(Math.floor(y*3)*3+Math.floor(x*3));
  }
  return <div className="gz-controls">
    <Line name={tr("周师傅|Master Chow")}>{tr("纸铺平，拓包轻轻打圈。把九格都擦过，福字就出来了。|Rub across all nine squares to reveal the lucky print.")}</Line>
    <div className="gz-rub" onPointerDown={e=>{
      rubbing.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);track(e);api.sound?.("paper");
    }} onPointerMove={track} onLostPointerCapture={()=>{rubbing.current=null;}}>
      <span>福</span>
      {Array.from({length:9},(_,i)=><button key={i} aria-pressed={!!(mask&(1<<i))} onClick={()=>rub(i)}
        aria-label={tr("拓第 "+(i+1)+" 格|Rub square "+(i+1))}/>)}
    </div>
    <p className="gz-center" role="status">{tr("滑动或点按纸面|Slide or tap the paper")} · {mask.toString(2).replaceAll("0","").length}/9</p>
    <button className="gz-solid" disabled={mask!==511}
      onClick={()=>finish({type:"rub",tiles:mask},"拓下一张福字|A lucky print for your door")}>{tr("揭纸收福|Lift the print")}</button>
  </div>;
}

function deal() {
  const cards=[0,0,1,1,2,2,3,3];
  for(let i=cards.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return cards;
}
const pairNames=["花开|Bloom","大吉|Luck","如意|Wishes","平安|Peace"];
export function LuckyPairs({tr,finish,api}){
  const [cards,shuffle]=useState(deal),[found,match]=useState([]),[flips,reveal]=useState([]);
  const open=i=>found.includes(cards[i])||flips.includes(i);
  function flip(i){
    if(open(i))return;
    const first=flips.length===1?flips[0]:null;
    if(first==null)reveal([i]);
    else if(cards[i]===cards[first]){
      api.sound?.("stamp");
      match([...found,cards[i]]);reveal([]);
    } else reveal([first,i]);
  }
  return <div className="gz-controls">
    <Line name={tr("林叔|Uncle Lam")}>{tr("桔树上挂了八封利是。翻开看一看，帮我把好意头配成对。|Eight packets, four wishes. Flip and match the pairs.")}</Line>
    <div className="gz-pairs">
      {cards.map((v,i)=><button key={i} className={found.includes(v)?"gz-paired":""}
        aria-label={tr("利是封 "+(i+1)+"|Packet "+(i+1))+(open(i)?" "+tr(pairNames[v]):"")}
        onClick={()=>flip(i)} aria-pressed={open(i)}>
        {!open(i)?<Blossom size={36} ink="#ffcf7a"/>:<span>{tr(pairNames[v])}</span>}
        {found.includes(v)&&<Check/>}
      </button>)}
    </div>
    <p className="gz-center" role="status">{found.length}/4 · {tr(flips.length===2?"不同祝福，翻开下一封试试。|Different wishes. Turn another card.":found.length===4?"好事成双！|Four lucky pairs!":"找相同的祝福|Match the wishes")}</p>
    <div className="gz-actions">
      <button aria-label={tr("重新洗牌|Shuffle")} onClick={()=>{shuffle(deal());match([]);reveal([]);}}><RotateCcw/></button>
      <button className="gz-solid" disabled={found.length!==4}
        onClick={()=>finish({type:"match",pairs:found.length},"四对祝福齐了|All four pairs matched")}>{tr("收下祝福|Keep the wishes")}</button>
    </div>
  </div>;
}

export function LanternTrail({game,apply,tr,dismiss,go}){
  return <div className="gz-controls">
    <Line name={tr("小满|Moon")}>{tr("宫灯南、西、北三面都藏着一朵木棉。绕着花坛走一圈，靠近它们就能收花笺。|Find the floating flowers south, west and north of the lantern. Walk through each one.")}</Line>
    <div className="gz-slip-list">{TRAIL.map(({id,name},i)=>
      <button key={id} disabled={game.trail&&game.petals.includes(id)}
        onClick={()=>{if(!game.trail)apply({type:"trail"});go(id);}}>
        <Blossom ink={["#ec8d78","#edaf27","#d74d2a"][i]}/>{tr(name)}
        {game.trail&&game.petals.includes(id)?<Check/>:<ArrowRight/>}
      </button>)}</div>
    <button className="gz-solid" onClick={()=>{if(!game.trail)apply({type:"trail"});dismiss();}}>
      {tr(game.trail?"继续绕花坛|Keep exploring":game.seals.includes("crossing")?"再找一圈|Find them again":"自己找花笺|Hunt on foot")}</button>
  </div>;
}
