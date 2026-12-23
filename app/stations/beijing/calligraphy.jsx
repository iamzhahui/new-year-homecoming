"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { Paintbrush, RotateCcw } from "lucide-react";
import { padLocation, Choice, Next, Workshop } from "./workbench.jsx";

const size=400, radius=28;
const pigments=["#ffda84","#281c18"];
function nib(c,x,y) {
  c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill();
}
function prepare(ch,tone) {
  const glyph=document.createElement("canvas");
  glyph.width=glyph.height=size;
  const g=glyph.getContext("2d",{willReadFrequently:true});
  g.fillStyle=pigments[tone];g.textBaseline="middle";g.textAlign="center";
  g.font='900 304px "STKaiti","Songti SC","Noto Serif CJK SC",serif';
  g.fillText(ch,200,209);
  const pixels=g.getImageData(0,0,size,size).data;
  const cells=[];
  for(let i=0;i<size;i+=8)for(let j=0;j<size;j+=8)
    if(pixels[(j*size+i)*4+3]>92)cells.push([i,j]);
  const stroke=document.createElement("canvas");
  stroke.width=stroke.height=size;
  const s=stroke.getContext("2d");s.fillStyle="#fff";
  return {glyph,stroke,s,cells,hits:new Set(),last:null,percent:0};
}
function paint(canvas,pad) {
  const c=canvas.getContext("2d");
  c.fillStyle="#b12618";c.fillRect(0,0,size,size);
  c.strokeStyle="#ffcf7c";c.lineWidth=2;c.strokeRect(12,12,376,376);
  c.save();c.strokeStyle="#ffdf8e73";c.lineWidth=1.5;c.setLineDash([8,6]);c.beginPath();
  for(const [x,y] of [[12,12],[12,388],[12,200],[200,12]]){
    c.moveTo(x,y);c.lineTo(size-x,size-y);
  }
  c.stroke();c.restore();
  c.drawImage(pad.glyph,0,0);
  if(pad.percent===100)return;
  // Restore red over the untraced strokes, leaving a faint sample to follow.
  c.save();c.globalAlpha=.77;c.fillStyle="#af2117";c.fillRect(19,19,362,362);c.restore();
  const s=pad.s;
  s.globalCompositeOperation="source-in";s.drawImage(pad.glyph,0,0);
  s.globalCompositeOperation="source-over";
  c.drawImage(pad.stroke,0,0);
}

function Tracing({ch,tone,t,cue,finish,help}) {
  const ref=useRef(null),pad=useRef(null);
  useLayoutEffect(()=>{
    const p=prepare(ch,tone);
    if(help)p.percent=100;
    paint(ref.current,p);pad.current=p;
  },[ch,tone,help]);
  function move(e) {
    const p=pad.current,canvas=ref.current;
    if(!canvas.hasPointerCapture(e.pointerId)||p.percent===100)return;
    const to=padLocation(e,canvas.getBoundingClientRect(),size);
    const from=p.last||to;
    const dx=to[0]-from[0],dy=to[1]-from[1];
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/11));
    for(let k=1;k<=n;k++){
      const x=from[0]+dx*k/n,y=from[1]+dy*k/n;
      nib(p.s,x,y);
      for(const pt of p.cells)if(!p.hits.has(pt) && (pt[0]-x)**2+(pt[1]-y)**2<=radius**2) {
        p.hits.add(pt);
      }
    }
    p.last=to;
    const score=Math.min(100,Math.floor(p.hits.size/Math.max(1,p.cells.length)*135));
    if(score!==p.percent){
      p.percent=score;
      finish(score);
      if(score===100)cue("chop");
      paint(canvas,p);
    }
  }
  return <canvas width={size} height={size} ref={ref} className="bj-glyph" aria-label={t("描字 |Trace ")+ch}
    onPointerDown={e=>{
      if(!e.isPrimary)return;
      e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);pad.current.last=null;move(e);
    }} onPointerMove={move}/>;
}

export function Calligraphy({t,words,tone,setTone,cue,complete}) {
  const [i,index]=useState(0),[percent,finish]=useState(0),[redo,reset]=useState(0);
  const ready=percent===100,last=i===words.length-1;
  function clear() {finish(0);reset(n=>n+1);}
  function advance(){
    if(last){cue("bell");complete();return;}
    index(i+1);clear();cue("click");
  }
  return <Workshop art={<Tracing key={i+"-"+redo} {...{t,tone,finish,cue}} ch={words[i]} help={ready}/>}
    hint={t(ready?"这一笔，年味儿就有了！|The character is ready.":"沿米字格里的字迹描一描，替街坊写横批。|Trace the faint character to brush a greeting for your neighbours.")}
    foot={<>
      <button className="bj-sub" onClick={clear}><RotateCcw/>{t("重描|Reset")}</button>
      {ready?<Next onClick={advance}>{t(last?"去贴春联|Hang the couplet":"下一个字|Next character")}</Next>:
        <Next icon={<Paintbrush/>} onClick={()=>{finish(100);cue("chop");}}>{t("帮我写 |Finish ")}「{words[i]}」</Next>}
    </>}>
    <div className="bj-titlecard" style={{color:pigments[tone]}}>{[...words].map((ch,k)=>
      <b key={k} className={k===i?"writing":""} style={{opacity:k<i||k===i&&ready?1:.4}}>{ch}</b>)}</div>
    <label className="bj-inklevel"><span>{t("描字 |Character ")}{i+1}/4 · {percent}%</span>
      <progress value={percent} max="100"/></label>
    <Choice items={["金粉|Gold","松烟墨|Black ink"]} t={t} value={tone}
      onChange={v=>{if(v!==tone){setTone(v);clear();}}}/>
  </Workshop>;
}
