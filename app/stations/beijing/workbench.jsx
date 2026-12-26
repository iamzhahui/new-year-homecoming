"use client";
import { useLayoutEffect, useRef } from "react";

export function CanvasArt({draw,label,className="",size=400}) {
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const ctx=ref.current.getContext("2d");
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ref.current.width,ref.current.height);
    ctx.save();ctx.scale(2,2);draw(ctx);ctx.restore();
  },[draw]);
  return <canvas className={"bj-art "+className} ref={ref} width={size*2} height={size*2}
    aria-label={label} role="img"/>;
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
