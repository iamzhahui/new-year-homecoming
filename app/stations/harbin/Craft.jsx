import { useRef } from "react";
import { Print, Icon } from "./Art.jsx";
import { tones, toneNames } from "./stops.mjs";
import { wishes } from "./journal.mjs";
import { onLamp } from "./touch.mjs";

const names=["锦鲤|Koi","卷角羊|Ram","福花|Blessing"];
const sides=["左|Left","中|Middle","右|Right"];

// The same piece follows a mouse or a fingertip. Tapping a piece then the
// lantern is the one-handed alternative, including for short screens.
function Piece({s,doIt,tr,i,ribbon}) {
  const piece=useRef(null);
  const drag=useRef(null);
  const gate=s.id==="gate";
  function down(e){
    if(!e.isPrimary || e.button!==0)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={x:e.clientX,y:e.clientY,id:e.pointerId};
  }
  function move(e){
    const start=drag.current;
    if(start?.id!==e.pointerId)return;
    const dx=e.clientX-start.x, dy=e.clientY-start.y;
    if(!start.moving && Math.hypot(dx,dy)<6)return;
    start.moving=true;
    piece.current.style.transform="translate("+dx+"px,"+dy+"px) scale(1.14)";
    e.currentTarget.dataset.held="true";
  }
  function clear(e){
    if(drag.current?.id!==e.pointerId)return;
    drag.current=null;
    piece.current.style.transform="";
    delete e.currentTarget.dataset.held;
  }
  function up(e){
    const start=drag.current;
    if(start?.id!==e.pointerId)return;
    clear(e);
    if(!start.moving){doIt("select",i);return;}
    const b=e.currentTarget.closest(".hb-overlay").getBoundingClientRect();
    if(onLamp(e.clientX-b.x,e.clientY-b.y,b.width,b.height,gate))doIt(gate?"paper":ribbon?"wish":"cut",i);
    else doIt("miss");
  }
  const label=tr(ribbon?wishes[i]:names[i]);
  return <button className="hb-piece" aria-pressed={s.selected===i} aria-label={label}
    onPointerDown={down} onPointerMove={move} onPointerCancel={clear} onLostPointerCapture={clear}
    onPointerUp={up} onClick={e=>{if(!e.detail)doIt(gate?"paper":ribbon?"wish":"cut",i);}}>
    <span ref={piece}>{ribbon?<span className="hb-wish">{label}</span>:<Print index={i}/>}</span>
    {!ribbon && <small>{label}</small>}
  </button>;
}

export function Craft({s,tr,doIt}) {
  const gate=s.id==="gate", ribbon=!gate && s.affixed;
  if(s.stage==="walking")return <p>{tr("风把月光吹散了。灯会带你去找它。|The wind scattered the moonlight. Follow your lantern.")}</p>;
  if(s.stage==="shelf")return <>
    <p>{tr("把灯拖到任意光圈上，松手放稳。|Drag the lantern to a glowing ring and release.")}</p>
    <div className="hb-row hb-placement">{sides.map((side,i)=>
      <button key={side} aria-pressed={s.shelf===i} onClick={()=>{doIt("shelf",i);doIt("place");}}>{tr(side)}</button>)}
      <button onClick={()=>doIt("back")}><Icon name="back"/>{tr("返回|Back")}</button>
    </div>
  </>;
  return <>
    {!gate && <div className="hb-dyes">{tones.map((t,i)=><button key={t} style={{"--dye":t}} title={tr(toneNames[i])}
      aria-label={tr(toneNames[i])} aria-pressed={s.tone===i} onClick={()=>doIt("tone",i)}><i/></button>)}</div>}
    {(!s.affixed || ribbon && !s.tied) ? <>
      <p>{s.selected!=null?tr("点一下灯笼，贴好它。|Tap the lantern to attach it."):
        tr(ribbon?"挑一条祝愿，拖到灯上系紧。|Drag a wish onto your lamp.":"把喜欢的剪纸拖到灯笼上。|Drag a paper cut onto the lantern.")}</p>
      <div className="hb-pieces">{(gate?[0,1]:[0,1,2]).map(i=>
        <Piece key={i+":"+ribbon} {...{s,doIt,tr,i,ribbon}}/>)}</div>
    </>:<p>{tr(gate?"向上提起灯笼，穿过冰帆。|Lift the lantern upwards to enter.":"左右拖动赏灯，轻点灯身，选个位置放好。|Drag to turn the lantern. Tap it to choose a shelf.")}</p>}
    {s.affixed && <div className="hb-row">
      <button onClick={()=>doIt("redo")}><Icon name="reset" size={16}/>{tr("换剪纸|Re-cut")}</button>
      {(gate || s.tied) && <button className="hb-primary" onClick={()=>doIt(gate?"take":"setDown")}>
        <Icon name="hand"/>{tr(gate?"提灯|Lift":"上灯架|To shelf")}</button>}
    </div>}
  </>;
}
