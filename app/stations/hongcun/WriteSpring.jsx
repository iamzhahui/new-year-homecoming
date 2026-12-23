import {useState} from "react";
import {Check, MoveHorizontal, Stamp} from "lucide-react";
import {couplets} from "./pigments.mjs";

export function CoupletPreview({pair,reverse=false}) {
  if(!couplets[pair])return null;
  const [a,b,c]=couplets[pair];
  return <div className="hc-door" lang="zh-CN">
    <div><b>{c}</b><span>{reverse?a:b}</span><span>{reverse?b:a}</span><i>福</i></div>
  </div>;
}
export function CoupletDesk({t,finish,sound}) {
  const [pair,pick]=useState(0),[reverse,swap]=useState(true),[hint,tell]=useState(false);
  return <>
    <CoupletPreview pair={pair} reverse={reverse}/>
    <div className="hc-row">{couplets.map((v,i)=><button aria-pressed={pair===i} key={i}
      onClick={()=>{pick(i);tell(false);sound("paper");}}>{v[2]}</button>)}</div>
    <p>{t("上联|First line")} · {couplets[pair][0]}</p>
    {t("中|en")==="en"&&<p className="hc-dim">{couplets[pair][3]}</p>}
    {hint&&<p role="status">{t("看横批下方。面对大门，上联在你的右手边。|Face the entrance. The first line goes on your right.")}</p>}
    <div className="hc-row"><button onClick={()=>{swap(!reverse);sound("paper");tell(false);}}>
      <MoveHorizontal/>{t("左右对调|Swap sides")}</button>
      <button className="hc-primary" onClick={()=>{if(reverse){tell(true);return;}finish({couplet:pair});}}><Stamp/>{t("钤印收好|Seal and pack")}</button>
    </div>
  </>;
}

export function Bookplate({t,finish,sound}) {
  const [glyph,choose]=useState("春"),[ink,fill]=useState([]);
  function dab(i) {
    if(ink.includes(i))return;
    fill(v=>v.includes(i)?v:[...v,i]);
    sound("ink");
  }
  const rub=e=>{
    const r=e.currentTarget.getBoundingClientRect();
    const col=Math.floor((e.clientX-r.left)*3/r.width),row=Math.floor((e.clientY-r.top)*3/r.height);
    if(col>=0&&row>=0&&col<=2&&row<=2)dab(row*3+col);
  };
  return <>
    <div className="hc-artboard hc-rub">
      <div className="hc-stamp" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);rub(e);}}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))rub(e);}}>
        <b>{glyph}</b>
        {Array.from({length:9},(_,i)=><button key={i} aria-label={t("拓印第|Rub tile ")+(i+1)+t("格| ")}
          aria-pressed={ink.includes(i)} onClick={()=>dab(i)}/>)}
      </div>
    </div>
    <p>{t("选个字，按住划过九宫格，把印色拓匀。|Choose a character and rub the nine squares to apply the ink.")}</p>
    <div className="hc-row">{["春","福","安","灯"].map(c=>
      <button key={c} aria-pressed={glyph===c} onClick={()=>{choose(c);fill([]);sound("paper");}}>{c}</button>)}
      <button disabled={ink.length!==9} className="hc-primary" onClick={()=>finish({bookplate:glyph})}>
        <Check/>{t("收下藏书笺|Keep print")} {ink.length}/9
      </button>
    </div>
  </>;
}
