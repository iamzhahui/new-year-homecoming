"use client";
import { useLayoutEffect, useRef } from "react";
import { ArrowRight, Check, Undo2 } from "lucide-react";

export function CanvasArt({draw,label,action,onPress,className="",size=400}) {
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const ctx=ref.current.getContext("2d");
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ref.current.width,ref.current.height);
    ctx.save();ctx.scale(2,2);draw(ctx);ctx.restore();
  },[draw]);
  function press(e) {
    e.preventDefault();
    const rect=e.currentTarget.getBoundingClientRect();
    onPress?.((e.clientX-rect.left)/rect.width*size,(e.clientY-rect.top)/rect.height*size,e);
  }
  return <canvas className={"bj-art "+className} ref={ref} width={size*2} height={size*2}
    aria-label={label} role="img" data-interactive={onPress?"true":undefined} onPointerDown={onPress?press:undefined}
    onPointerMove={action}/>;
}

export function Next({children,onClick,disabled=false,icon,done=false}) {
  return <button className="bj-primary" disabled={disabled} onClick={onClick}>
    {children}{icon||(done?<Check/>:<ArrowRight/>)}
  </button>;
}
export function Undo({t,onClick,disabled=false}) {
  return <button className="bj-sub" onClick={onClick} disabled={disabled}><Undo2/>{t("退一步|Undo")}</button>;
}
export function DrumBeats({t,taps}) {
  return <div className="bj-drumbeats" aria-live="polite">{[0,1,2].map(i=>{
    const beat=taps[i];
    return <i key={i} className={beat==null?"":beat?"played rim":"played"}>
      {beat==null?i+1:t(beat?"嗒|Tak":"咚|Tum")}
    </i>;
  })}</div>;
}
export function Choice({items,t,onChange,value}) {
  return <div className="bj-select">{items.map((s,i)=><button key={s}
    aria-pressed={i===value} onClick={()=>onChange(i)}>{t(s)}</button>)}</div>;
}

export function Workshop({art,children,hint,foot}) {
  return <div className="bj-work">
    <div className="bj-artboard">{art}</div>
    <div className="bj-how">
      <p className="bj-hint" aria-live="polite">{hint}</p>
      {children}
      {foot && <div className="bj-actions">{foot}</div>}
    </div>
  </div>;
}
export function padLocation(e,rect,scale) {
  return [(e.clientX-rect.left)/rect.width*scale,(e.clientY-rect.top)/rect.height*scale];
}
export function Drag({value,change,title,t}) {
  return <label className="bj-slider"><span>{t(title)} <b>{Math.round(value)}%</b></span>
    <input aria-label={t(title)} type="range" min="0" max="100" value={value}
      onChange={e=>change(Number(e.target.value))}/></label>;
}
export function artPng(draw) {
  const canvas=document.createElement("canvas");canvas.width=canvas.height=1200;
  const c=canvas.getContext("2d");c.scale(3,3);draw(c);
  return canvas.toDataURL("image/png");
}
export function saveArt(name,draw,preview) {
  const anchor=document.createElement("a");anchor.download="什刹海-"+name+".png";
  anchor.href=preview||artPng(draw);anchor.click();
}
