import {useState} from "react";
import {Aperture, Camera, Columns2, Crosshair, Download, Moon, Plus, Minus, Sun, X} from "lucide-react";
import {frames,postcard,vantage,savePhoto} from "./postcards.mjs";
import {progress} from "./quests.mjs";
import {prize} from "./river.mjs";
import {phases} from "./daylight.mjs";

export function Print({card,t}) {
  return <>
    <picture><img className="hc-print" alt={t(vantage[card.place])} src={card.url}/></picture>
    <div className="hc-row">
      <a className="hc-download" href={card.url} download={`hongcun-${card.place}-${card.time}.jpg`}>
        <Download size={18}/>{t("保存到设备|Download")}
      </a>
    </div>
  </>;
}

export function Viewfinder({id,api,status,t,close,setPhase,phase,sound,earned,visit,show,book,temporary}) {
  const unlocked=book.blossoms>=prize;
  const gold=progress(book).level>=4;
  const choices=[0,1,2,...unlocked?[3]:[],...gold?[4]:[]];
  const [frame,pick]=useState(gold?4:unlocked?3:1),[card,view]=useState(null),[busy,loading]=useState(false);
  const [warning,warn]=useState(null),[paired,compare]=useState(false);
  const guided=["bridge","moon"].includes(id);
  const aligned=!guided||Math.abs(status.pan)<.064&&Math.abs(status.tilt)<.098&&(status.zoom||1)<=1.31;
  const zoom=status.zoom||1;
  function adjust(patch){api.current?.view(patch);}
  async function shoot(){
    if(busy||!aligned)return;
    loading(true);warn(null);
    try{
      const source=api.current.capture(paired);
      const photo=await postcard(source,id,frame,t(vantage[id])+" · "+t(paired?"昼夜|Day & night":phases[status.sky+1]),book.ox===4);
      sound("camera");
      photo.sky=status.sky;
      try {await savePhoto(photo,temporary);}catch{warn("相册暂不可用，请直接保存到设备。|Album unavailable. Download this shot instead.");}
      view(photo);
      earned(id);
    }catch{
      warn("未能拍下照片，请重新取景。|Could not take a photo. Reframe and retry.");
    }finally{loading(false);}
  }
  if(card)return <div className="hc-veil">
    <div className="hc-sheet hc-printed" role="dialog" aria-label={t("照片|Photo")}>
      <button aria-label={t("关闭|Close")} className="hc-close" onClick={close}><X/></button>
      <h2>{t(vantage[id])}{card.pair&&t(" · 昼夜| · Day & night")}</h2>
      <Print card={card} t={t}/>
      <p role="status">{t(warning||(
        id==="moon"&&book.reflected?"灯影入水 · 团圆章已收进手账|Fish in the pond · Reunion seal earned":
        temporary?"已收入访客相册，离开前记得下载。|In your guest album. Download before leaving.":"照片已收进宏村手账。|Saved to your Hongcun journal."))}</p>
      <div className="hc-row">
        {id==="bridge"&&!book.lamp&&<button className="hc-primary" onClick={()=>visit("lantern")}>{t("去扎鱼灯|Make a lantern")}</button>}
        {id==="moon"&&book.lamp&&<button className="hc-primary" onClick={()=>visit("inn")}>{t("回家挂灯|Hang it at home")}</button>}
        <button onClick={()=>{view(null);warn(null);}}>{t("再拍一张|Another photo")}</button>
        <button onClick={()=>{close();show("album");}}>{t("翻相册|Album")}</button>
      </div>
    </div>
  </div>;
  return <>
    <div className={"hc-view-grid hc-frame-"+frame} aria-hidden="true"><b/><i/></div>
    <div className="hc-film-top">
      <button onClick={close} aria-label={t("退出取景|Exit camera")}><X/></button>
      <button className="hc-compare" aria-pressed={paired} onClick={()=>compare(!paired)}><Columns2/>{t("昼夜同框|Day & night")}</button>
      <button disabled={paired} onClick={()=>setPhase((phase+1)%phases.length)}>{status.sky===3?<Moon/>:<Sun/>}
        {phase?t("回看|Replay")+" · ":""}{t(phases[status.sky+1])}</button>
    </div>
    <div className="hc-film-foot">
      <div className="hc-film-hint" role="status">{t(warning||
        (aligned?(paired?"同一机位，合成一张昼夜照片|Both views in a single print":guided?"构图已对齐，可以拍了|In frame. Ready to shoot.":"拖动调整取景|Drag to frame your shot"):
          "拖动镜头对齐中线，或点自动取景|Drag to centre or use Auto frame"))}</div>
      <div className="hc-film-row">
        <button aria-label={t("缩小|Zoom out")} onClick={()=>adjust({zoom:Math.max(.75,zoom-.1)})}><Minus/></button>
        <button onClick={()=>adjust({pan:0,tilt:0,zoom:1})}><Crosshair/>{t("自动取景|Auto frame")}</button>
        <button className="hc-shutter" disabled={busy||!aligned} onClick={shoot} aria-label={t("按下快门|Take photo")}><Camera/></button>
        <button onClick={()=>pick(choices[(choices.indexOf(frame)+1)%choices.length])}><Aperture/>{t(frames[frame])}</button>
        <button aria-label={t("放大|Zoom in")} onClick={()=>adjust({zoom:Math.min(1.6,zoom+.1)})}><Plus/></button>
      </div>
    </div>
  </>;
}
