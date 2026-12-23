import {useState} from "react";
import {ArrowRight,Footprints,Lightbulb,RotateCcw} from "lucide-react";
import {byId} from "./village.mjs";
import {bullLine,oxFlow,oxPoints,riddles,nextClue} from "./ox.mjs";

export function BullSeal(){
  return <svg viewBox="0 0 100 100" aria-hidden="true" className="hc-bull">
    <rect x="2" y="2" width="96" height="96" rx="9" fill="#ad3624"/>
    <rect x="6" y="6" width="88" height="88" rx="5" fill="none" stroke="#ffefc8" strokeWidth="2"/>
    <path d={bullLine} fill="none" stroke="#ffefc8" strokeWidth="4.8" strokeLinejoin="round" strokeLinecap="round"/>
  </svg>;
}

export function OxStudy({children,short,point,t,book,save,walk,sound,visit}){
  const [step,set]=useState(book.ox),[wrong,guess]=useState(null),[hint,reveal]=useState(false);
  const clue=riddles[step],done=!clue;
  function tap(key){
    if(done)return;
    const next=nextClue(step,key);
    if(step===next){guess(key);sound("tap");return;}
    sound(next===riddles.length?"seal":"cup");
    set(next);guess(null);reveal(false);
    save(b=>({...b,ox:Math.max(b.ox,next)}));
  }
  return <div className="hc-guide-body">
    <svg className="hc-plan" viewBox="0 0 560 560" role="group" aria-label={t("牛形村找景|Find the water ox")}>
      {children}
      {(done||step>1)&&<polyline points={oxFlow.map(p=>point(p).join(",")).join(" ")} fill="none" stroke="#146d71" strokeWidth="6" strokeLinecap="round" strokeDasharray="12 7" className="hc-ox-flow"/>}
      {oxPoints.map(([id,x,y],i)=>{
        const [u,v]=point([x,y]);
        const solved=riddles.slice(0,step).find(k=>k.key===id);
        const lit=hint&&id===clue?.key;
        return <g key={id} transform={`translate(${u} ${v})`} role="button" tabIndex="0"
          aria-label={t(byId[id].name)} aria-pressed={!!solved}
          onClick={()=>done?visit(id):tap(id)} onKeyDown={e=>{
            if(["Enter"," "].includes(e.key)){e.preventDefault();if(done)visit(id);else tap(id);}
          }} className="hc-map-place">
          <circle r="34" fill="transparent"/>
          {lit&&<circle r="31" fill="none" stroke="#bc3b20" strokeWidth="4"/>}
          <circle r="24" fill={solved?"#a83220":lit?"#efba4e":"#24544c"} stroke="#fff7db" strokeWidth="3"/>
          <text y="1" fontSize="23" fontFamily="Georgia" fontWeight="bold" textAnchor="middle" dominantBaseline="central" fill={lit?"#482818":"#ffefd4"}>{solved?"✓":i+1}</text>
          {(solved||hint||done)&&<g transform={id==="canal"?"translate(39 36)":"translate(0 36)"}>
            <rect x="-50" y="-13" width="100" height="27" rx="5" fill="#fff8db"/>
            <text textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="650" fill="#19453b">{t(solved?.part||short[id])}</text>
          </g>}
        </g>;
      })}
    </svg>
    <div className="hc-map-detail">
      <div className="hc-kicker">{t("牛形村 · 图上寻踪|Water ox trail")} · {step}/4</div>
      {done?<><BullSeal/><h3>{t("水牛印|Water ox seal")}</h3>
        <p>{t("古树为角，水圳作肠。村心月沼为胃，南湖是肚。印章已收入手账，也会盖在有框的照片上。|Trees for horns, canals for intestines, pond for stomach, lake for belly. Your seal now appears on framed photos.")}</p>
        <div className="hc-row">
          <button className="hc-primary" onClick={()=>walk("ox")}><Footprints/>{t("沿水脉走一圈|Walk the water trail")}</button>
          <button onClick={()=>set(0)}><RotateCcw/>{t("重猜|Replay")}</button>
        </div>
      </>:<>
        <h3>{t("找一找|Find the ")}{t(clue.part)}</h3>
        <p>{t(clue.clue)}</p>
        <p className="hc-dim" role="status">{wrong?t(byId[wrong].name)+t("在这里。再看看别处。| is here. Try a different marker."):
          step?t(byId[riddles[step-1].key].name)+" · "+t(riddles[step-1].part)+t(" 找到了！| found!") :
          t("点图上的数字，找出四处水牛印记。|Pick a numbered spot for each of four clues.")}</p>
        <div className="hc-row">
          <button onClick={()=>reveal(!hint)} aria-pressed={hint}><Lightbulb/>{t("看提示|Hint")}</button>
          {hint&&<button onClick={()=>tap(clue.key)}>{t(byId[clue.key].name)} <ArrowRight/></button>}
        </div>
      </>}
    </div>
  </div>;
}
