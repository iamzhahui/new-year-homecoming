import {useState} from "react";

const blooms=[[132,153],[362,293],[574,117]];
const branches="M45 366Q148 364 278 256T594 150M89 365Q153 306 132 153L186 109M241 283Q350 270 384 366M411 173Q458 114 448 69M275 255L245 166L205 142M512 167L575 117L641 100M537 163Q592 226 648 230";
export function PlumScreen({t,sound,done,finish}){
  const [light,shine]=useState([263,193]),[found,mark]=useState([]);
  function illuminate(x,y){
    if(done)return;
    shine([x,y]);
    const hit=blooms.findIndex(([u,v])=>Math.hypot(x-u,y-v)<47);
    if(hit>=0&&!found.includes(hit)){sound("cup");mark(a=>a.includes(hit)?a:[...a,hit]);}
  }
  function move(e){
    const svg=e.currentTarget;
    if(!svg.hasPointerCapture(e.pointerId))return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    illuminate(p.x,p.y);
  }
  return <>
    <svg viewBox="0 0 700 446" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);move(e);}} onPointerMove={move}>
      <defs>
        <linearGradient id="hc-carved"><stop stopColor="#ae6435"/><stop offset=".53" stopColor="#6c341c"/><stop offset="1" stopColor="#381808"/></linearGradient>
        <pattern id="hc-lattice" width="64" height="64" patternUnits="userSpaceOnUse">
          <path d="M0 12L12 0H52L64 12V52L52 64H12L0 52Z M12 12H52V52H12Z M20 32L32 20L44 32L32 44Z" stroke="#38170c" strokeWidth="9" fill="none"/>
          <path d="M0 10L12-2H52L64 10V50L52 62H12L0 50Z M12 10H52V50H12Z M20 30L32 18L44 30L32 42Z" stroke="#97512a" strokeWidth="5" fill="none"/>
        </pattern>
        <radialGradient id="hc-light" gradientUnits="userSpaceOnUse" cx={light[0]} cy={light[1]} r="161">
          <stop stopColor="#ffda7f" stopOpacity=".43"/><stop offset=".56" stopColor="#ffc656" stopOpacity=".18"/><stop offset="1" stopColor="#1f0905" stopOpacity=".49"/>
        </radialGradient>
      </defs>
      <rect x="20" y="25" width="660" height="397" fill="#2b1108" rx="6" stroke="#240e06" strokeWidth="20"/>
      <rect x="23" y="21" width="654" height="388" fill="url(#hc-lattice)" stroke="#b3743d" strokeWidth="19"/>
      <rect x="36" y="34" width="628" height="362" stroke="#d39b59" fill="none" strokeWidth="3"/>
      {[22,16,5].map((w,i)=><path key={i} transform={`translate(0 ${6-4*i})`} d={branches} stroke={["#1b0b06","#8c4423","#dd9550"][i]} strokeWidth={w} fill="none" strokeLinecap="round"/>)}
      {[[104,271],[215,301],[296,228],[403,187],[487,154],[569,198],[188,106],[447,92],[244,172],[131,225],[593,140],[382,343]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${i*55})`}>
        <path d="M0 0Q-32-19-47-4Q-31 11 0 0M0 0Q10-27 36-32Q34-9 0 0" fill="#9f572b" stroke="#d89148" strokeWidth="3"/>
      </g>)}
      {blooms.map(([x,y],i)=><g key={i} role="button" aria-label={t("找梅花|Find blossom ")+(i+1)} tabIndex="0" aria-pressed={found.includes(i)}
        transform={`translate(${x} ${y})`} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();illuminate(x,y);}}} onClick={()=>illuminate(x,y)}>
        <circle r="44" fill="#412014"/>
        {[0,72,144,216,288].map(a=><g transform={`rotate(${a})`} key={a}>
          <path d="M0 0C-38-16-12-52 0-41C14-52 36-16 0 0Z" fill={found.includes(i)?"#ffb14b":"url(#hc-carved)"} stroke="#df9954" strokeWidth="3"/>
          <path d="M0 0V-26" stroke="#6e2a15" strokeWidth="3"/>
        </g>)}
        <circle r="9" fill={found.includes(i)?"#ffe496":"#bc7539"}/>
      </g>)}
      {!done&&<g pointerEvents="none"><rect x="36" y="34" width="628" height="362" fill="url(#hc-light)"/>
        <g transform={`translate(${light[0]} ${light[1]})`}>
          <circle r="52" stroke="#ffe396" strokeWidth="2" strokeDasharray="9 6" fill="none"/>
          <path d="M39 35L74 68" stroke="#dba360" strokeWidth="7"/>
          <ellipse cx="76" cy="70" rx="19" ry="17" fill="#ed5621" stroke="#ffca58" strokeWidth="3"/>
          <path d="M76 86V104" stroke="#ed5621" strokeWidth="5"/>
        </g>
      </g>}
      {done&&<g className="hc-ink-print">
        <rect x="86" y="330" width="528" height="82" rx="6" fill="#ffe5aa" stroke="#b68149" strokeWidth="6"/>
        <text x="117" y="381" fontFamily="STKaiti,serif" fontSize="31" fill="#663716" letterSpacing="5">承志堂 · 梅开新岁</text>
        {[485,530,575].map(x=><text key={x} x={x} y="385" fontSize="45" textAnchor="middle" fill="#a92512">✿</text>)}
      </g>}
    </svg>
    {!done&&<footer><p role="status">{t("在木雕上拖动灯，或点五瓣梅。找齐三朵拓书签。|Drag the lantern or tap three five-petal flowers to print a bookmark.")}　{found.length}/3</p>
      <div>{found.length===3?<button className="hc-primary" onClick={()=>finish({})}>{t("拓下梅纹书签|Print bookmark")}</button>:
      <button onClick={()=>illuminate(...blooms.find((_,i)=>!found.includes(i)))}>{t("请程师傅指一朵|Show one blossom")}</button>}</div>
    </footer>}
  </>;
}
