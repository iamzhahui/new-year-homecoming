import { useState } from "react";
import { ArrowRight, Check, CloudRain, RotateCw } from "lucide-react";

const corners=["西北|NW","东北|NE","东南|SE","西南|SW"];
export function Skywell({t,book,save,sound,photo,close}){
  const [tiles,turn]=useState([2,3,1,0]);
  const complete=tiles.every((v,i)=>v===i);
  const toggle=i=>{
    turn(prev=>prev.map((r,j)=>i===j?(r+1)%4:r));
    sound((tiles[i]+1)%4===i?"cup":"knot");
  };
  return <>
    <p>{t("点四块青瓦，转动弯槽。把外侧檐雨都接进院心。|Turn the four elbow tiles so every eave drains into the centre.")}</p>
    <div className="hc-skywell">
      <svg viewBox="0 0 320 320" aria-hidden="true">
        <rect x="8" y="8" width="304" height="304" rx="18" fill="#ddcfac"/>
        {tiles.map((v,i)=><g transform={`rotate(${i*90} 160 160)`} key={i}>
          <path d="M80 8V29" stroke="#377d77" strokeWidth="10"/>
          <path d="M72 10l8 9 8-9" stroke="#fdf9e8" strokeWidth="2.5" fill="none"/>
          <path d="M131 80H160V160" stroke={i===v?"#377d77":"#988468"} strokeWidth="10" fill="none"/>
          {i===v&&<path className="hc-sky-flow" d="M131 80H160V160" stroke="#b0e1ce" strokeWidth="3" fill="none" strokeDasharray="8 7"/>}
        </g>)}
        <circle cx="160" cy="160" r="28" fill="#9a7956" stroke="#725637" strokeWidth="3"/>
        <circle cx="160" cy="160" r="22" fill={complete?"#5aa397":"#725939"}/>
        <text x="160" y="166" textAnchor="middle" fontSize="18" fill="#fff9e9">{tiles.filter((v,i)=>v===i).length}/4</text>
      </svg>
      {tiles.map((v,i)=><button key={i} aria-label={t(corners[i])+" "+t("转瓦|turn tile")} aria-pressed={v===i}
        onClick={()=>toggle(i)} style={{left:i===1||i===2?"58.75%":"8.75%",top:i>=2?"58.75%":"8.75%"}}>
        <svg viewBox="0 0 100 100" style={{transform:`rotate(${90*v}deg)`}} aria-hidden="true">
          <path d="M50 0V35Q50 50 65 50H100" fill="none" stroke="#b8aa88" strokeWidth="19"/>
          <path d="M50 0V35Q50 50 65 50H100" fill="none" stroke={v===i?"#68bbbd":"#564936"} strokeWidth="11"/>
        </svg>
        {v===i?<Check/>:<RotateCw/>}
      </button>)}
    </div>
    <div className="hc-row">
      {complete?<button className="hc-primary" onClick={()=>{
        save({...book,rain:true});sound("seal");photo("rain");
      }}><CloudRain/>{t("看檐雨入院|Watch the rain")}<ArrowRight/></button>:
      <button onClick={()=>{turn(v=>{const a=v.findIndex((n,i)=>n!==i);return v.map((n,i)=>i===a?i:n);});sound("cup");}}>{t("请桂婶帮一角|Ask for one corner")}</button>}
      {book.rain&&<button onClick={()=>{save({...book,rain:false});close();}}>{t("收起檐雨|Stop the rain")}</button>}
    </div>
    <p className="hc-dim">{t("以徽州民居四水归堂为灵感的天井水戏。|An original water puzzle inspired by Huizhou courtyard roofs.")}</p>
  </>;
}
