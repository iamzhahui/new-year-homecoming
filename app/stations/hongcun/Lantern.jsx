import { useId, useState } from "react";
import { ArrowRight, Check, Flame, RotateCcw, X } from "lucide-react";
import { pigments, shapes, ribbons, sampleLamp } from "./pigments.mjs";
import {complete} from "./quests.mjs";
import { craft } from "./journal.mjs";

const bands=[142,187,232,277];
const joints=["尾骨|Tail hoop","鱼身后骨|Back hoop","鱼身前骨|Front hoop","头骨|Head hoop"];
export function FishArt({lamp=sampleLamp,bound=[1,1,1,1],paper=true,lit=true,t,paint}) {
  const id=useId().replace(/:/g,"");
  const tone=pigments[lamp.tone],long=!!lamp.shape;
  const curve="M92 106C157 51 206 20 294 43Q340 52 378 100Q355 154 296 166C200 186 145 135 92 106Z";
  const stroke=paper?"#f6cc74":"#946331";
  const [first,last]=long?[18,68]:[35,59];
  function draw(e) {
    if(!paint)return;
    const svg=e.currentTarget;
    const pt=svg.createSVGPoint();
    pt.x=e.clientX;pt.y=e.clientY;
    const p=pt.matrixTransform(svg.getScreenCTM().inverse());
    const i=Math.round((p.x-142)/45);
    if(i>=0&&i<4&&p.y>32&&p.y<178)paint(i);
  }
  return <svg viewBox="0 0 420 221" className={"hc-fish"+(lit?" is-lit":"")+(paint?" can-paint":"")}
    role="img" aria-label={t(paper?"手作鱼灯|Paper fish lantern":"鱼灯的竹骨架|Bamboo fish frame")}
    onPointerDown={e=>{if(paint){e.currentTarget.setPointerCapture(e.pointerId);draw(e);}}}
    onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))draw(e);}}>
    <defs>
      <linearGradient id={id+"p"} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor={tone.dark}/><stop offset=".34" stopColor={tone.color}/>
        <stop offset=".72" stopColor={tone.light}/><stop offset="1" stopColor="#ffe897"/>
      </linearGradient>
      <radialGradient id={id+"glow"}><stop stopColor="#fff2bc"/><stop offset="1" stopColor="#ffb845" stopOpacity="0"/></radialGradient>
      <clipPath id={id+"outline"}><path d={curve}/></clipPath>
    </defs>
    {lit&&<ellipse cx="217" cy="106" rx="201" ry="106" fill={`url(#${id}glow)`} opacity=".66"/>}
    <g transform={long?"translate(0 18) scale(1 .82)":undefined} strokeLinejoin="round" strokeLinecap="round">
      <g stroke={stroke} strokeWidth="2.5" fill={paper?tone.color:"none"}>
        <path d={`M110 106Q86 85 ${first} ${last-36}Q19 59 61 104Q17 156 ${first} 186Q77 166 110 106Z`}/>
        <path d="M133 81Q173 40 158 15Q228 17 263 47ZM140 128Q165 165 140 187Q212 184 242 148Z"/>
        <path d="M97 105Q52 73 37 45M99 106Q50 134 39 157M96 105L44 85M100 106L43 127" fill="none"/>
        <path d={curve} fill={paper?`url(#${id}p)`:"none"}/>
      </g>
      <g clipPath={`url(#${id}outline)`}>
        {paper&&bands.map((x,i)=><g key={x}>
          <rect x={x-22} y="26" width="44" height="154" fill={lamp.scales[i]<0?"#ffe5a1":"none"} opacity=".75"/>
          {Array.from({length:5},(_,j)=><g key={j} transform={`translate(${x} ${38+j*33+(i%2)*16})`}>
            <path d="M19-17C-34-20-34 19 19 17Q5 0 19-17" stroke="#ffe19a" strokeWidth="2.5"
              fill={pigments[lamp.scales[i]]?.color||"none"}/>
            <path d="M-1-9Q-21 0-1 9" fill="none" stroke="#ffd893" strokeWidth="2"/>
          </g>)}
        </g>)}
        {!paper&&<>
          <path d="M90 106Q222 32 376 104M90 106H376M90 106Q222 186 376 104" stroke={stroke} strokeWidth="2.4" fill="none"/>
          {bands.map((x,i)=><ellipse key={x} cx={x} cy="105" rx="13" ry={i===0?40:71}
            stroke={bound[i]?stroke:"#b59e75"} strokeDasharray={bound[i]?"":"5 4"} strokeWidth="2.7" fill="none"/>)}
        </>}
        {lit&&<ellipse cx="230" cy="108" rx="122" ry="74" fill={`url(#${id}glow)`} opacity=".42"/>}
      </g>
      {paper&&<>
        <path d="M305 49Q271 106 307 161M316 51Q282 106 316 157" stroke={tone.dark} strokeWidth="3.8" fill="none"/>
        <path d="M314 56Q281 106 315 154" fill="none" stroke="#ffe8a7" strokeWidth="2.2"/>
        <circle cx="334" cy="89" r="18.5" fill="#fff3c8" stroke={tone.dark} strokeWidth="3"/>
        <circle cx="337" cy="89" r="11.2" fill="#172f2d"/><circle cx="340" cy="84" r="3.9" fill="white"/>
        <path d="M360 110q19 7 24-12Q368 88 359 102M370 110q40 45 28 52t-4-12" stroke={tone.dark} strokeWidth="3.5" fill={tone.light}/>
        <path d="M292 121Q242 120 228 158Q282 165 292 121" stroke="#ffe4a2" strokeWidth="2.7" fill={tone.color}/>
        <path d="M244 149l39-21m-26 22 26-16" stroke={stroke} strokeWidth="2.2"/>
        <g transform="translate(210 167)">
          {lamp.ribbon===2?<g stroke="#9b5325" strokeWidth="1"><path d="M0 -4V21" strokeWidth="3"/><path d="M0 -4L4 7L18 10L4 14L0 26L-4 14L-18 10L-4 7Z" fill="#ffdc57"/><circle cy="10" r="3.8" fill="#fff8ce"/></g>:lamp.ribbon===1?<path d="M-7 10Q-16 15-9 22Q3 25-1 11C-10-6-28 4-20 18M7 10Q16 15 9 22Q-3 25 1 11C10-6 28 4 20 18" stroke="#f5b24e" strokeWidth="4.1" fill="none"/>:<path stroke="#bf4625" strokeWidth="3" d="M0 0V21"/>}
          <circle cy="25" r="4.8" fill="#e2992e"/><path d="M-3 30L-8 48H8L3 30Z" fill={tone.color}/>
        </g>
      </>}
      {paint&&bands.map((x,i)=><g key={x} transform={`translate(${x} 106)`}>
        {(!paper||lamp.scales[i]<0)&&<><circle r="14" fill={bound[i]&&!paper?"#276756":"#fff8dd"} stroke="#a16f37" strokeWidth="1.7"/>
          <text textAnchor="middle" dominantBaseline="central" fill={bound[i]&&!paper?"white":"#864024"} fontSize="14">{bound[i]&&!paper?"✓":i+1}</text></>}
      </g>)}
    </g>
  </svg>;
}

export function LanternStudio({t,book,save,visit,walk,sound,close,show,guide,guided,quest}) {
  const [onTrail]=useState(guided&&["craft","petals","parade"].includes(quest.goal?.id));
  const [bound,tie]=useState([0,0,0,0]);
  const [lamp,change]=useState({...sampleLamp,scales:[-1,-1,-1,-1]});
  const [stage,step]=useState(book.lamp&&!(onTrail&&quest.goal?.id==="craft")?2:0),[dye,select]=useState(0);
  const finished=stage===2;
  const current=finished?book.lamp:lamp;
  const arrange=(key,i)=>{change(v=>({...v,[key]:i}));sound("tap");};
  function touch(i){
    if(stage===0){
      tie(v=>v.map((k,j)=>j===i?1:k));
      if(!bound[i])sound("knot");
    }else if(stage===1) {
      change(v=>({...v,scales:v.scales.map((n,j)=>i===j?dye:n)}));
      if(lamp.scales[i]!==dye)sound("ink");
    }
  }
  return <section className={"hc-studio"+(finished?" hc-illuminated":"")} aria-label={t("鱼灯工坊|Fish Lantern Studio")}>
    <header><div><small>{t("鱼灯工坊　/　篾匠阿竹|Lantern studio　/　A-Zhu")}</small>
      <h2>{t(finished?"一盏鱼灯，照亮新岁|A lantern for the new year":"扎一盏鱼灯|Make a fish lantern")}</h2></div>
      <button aria-label={t("回到村里|Back to village")} onClick={close}><X/></button>
    </header>
    <figure>
      <FishArt t={t} lamp={current} bound={bound} paper={stage>0} lit={finished} paint={finished?undefined:touch}/>
    </figure>
    <footer>
    {finished?<><p>{t(pigments[current.tone].name)} · {t(shapes[current.shape])} · {t(ribbons[current.ribbon])}</p>
      <div className="hc-row">
        {onTrail&&quest.goal&&quest.goal.id!=="craft"&&<button className="hc-primary" onClick={()=>guide(quest.goal)}>{t(quest.goal.name)}<ArrowRight/></button>}
        {(!onTrail||quest.goal?.id!=="parade")&&<button className={onTrail?"":"hc-primary"} onClick={()=>walk("parade")}>{t("提灯巡游|Lead the parade")}<ArrowRight/></button>}
        {(!onTrail||quest.goal?.id!=="petals")&&<button onClick={()=>show("river")}>{t("鱼灯游水圳|River lights")}</button>}
        <button onClick={()=>{save({...book,carry:true});visit("moon");}}>{t("去拍倒影|Pond portrait")}</button>
        <button onClick={()=>{save({...book,carry:true});close();}}>{t("提灯自由走|Carry and explore")}</button>
        <button onClick={()=>{tie([0,0,0,0]);change({...current,scales:[-1,-1,-1,-1]});step(0);}}><RotateCcw/>{t("再扎一盏|Make another")}</button>
      </div></>:<>
      <h3>{stage===0?t("一 · 弯篾扎骨|1 · Tie the hoops"):t("二 · 糊纸点鳞|2 · Paint the scales")}</h3>
      <p>{stage===0?t("挑个鱼形，划过鱼身上的四处绳结。|Pick a shape and brush across the four ties."):
        t("换着颜色涂满四排鱼鳞，还能选个灯穗。|Paint four bands in your colours and choose a tassel.")}</p>
      <div className="hc-row">
        {(stage===0?shapes:ribbons.slice(0,quest.level>=5?3:2)).map((s,i)=><button key={s} aria-pressed={i===(stage===0?lamp.shape:lamp.ribbon)}
          onClick={()=>arrange(stage===0?"shape":"ribbon",i)}>{t(s)}</button>)}
      </div>
      <div className="hc-row hc-dyes" aria-label={t(stage===0?"纸色|Paper":"颜料|Paint")}>
        {pigments.slice(0,quest.level>=3?5:4).map((v,i)=><button key={v.name} aria-pressed={(stage===0?lamp.tone:dye)===i}
          onClick={()=>{if(stage===0)arrange("tone",i);select(i);}}>
          <i style={{background:v.color}}/>{t(v.name)}
        </button>)}
      </div>
      <div className="hc-row hc-knots">
        {joints.map((label,i)=><button key={label} aria-label={t(label)} aria-pressed={stage===0?!!bound[i]:lamp.scales[i]>=0}
          onClick={()=>touch(i)}>{i+1}{(stage===0?bound[i]:lamp.scales[i]>=0)?<Check/>:null}</button>)}
        {stage===0?<button disabled={!bound.every(Boolean)} className="hc-primary" onClick={()=>{step(1);sound("paper");}}>{t("糊上色纸|Apply paper")}</button>:
          <button disabled={lamp.scales.includes(-1)} className="hc-primary" onClick={()=>{
            save(b=>complete(craft(b,lamp),"craft"));sound("seal");step(2);
          }}><Flame/>{t("点亮鱼灯|Light it")}</button>}
      </div></>}
    </footer>
    <p className="hc-dim">{t("灯艺取材自歙县鱼灯。工坊、巡游与羊纹结为游戏创作。|Inspired by She County fish lanterns. The studio, parade and ram knot are fictional.")}</p>
  </section>;
}
