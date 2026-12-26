"use client";
import {Bird,ChevronLeft,ChevronRight,Navigation2} from "lucide-react";
import {cueFor} from "./encounters.mjs";

// Only the performance-specific transitions live here. Timing and contact
// come from the scene, and only a settled gesture can award a keepsake.
export const Drum={
  soften:true,
  playing({audio},job){if(job.beat.replay)audio.drum(job.beat.replay);},
  depart({audio,follow},{route}){
    audio.drum(route.value,true);
    follow(route.task,route.value);
  }
};
export const Signs={
  enter({follow},id){follow(id,0);},
  depart({follow},{route}){follow(route.task,route.value);}
};
export const Tea={
  soften:true,
  playing({audio}){audio.stopVoice();},
  changed({t,audio,en,book},next){
    const prompt=cueFor(next,book);
    if(prompt.listen)audio.tell(t(prompt.hint),en);
  }
};
export const SoundCard={
  soften:true,
  depart({listen}){listen();},
  complete({audio},data){audio.replay(data.notes);}
};
export const Stage={
  soften:true,
  complete({cue}){cue("gong",.12,.21,.34);}
};
export const Bridge={arrive({frame}){frame();}};
export const IceIntro={depart({launch},job){launch(job.launch);}};

export function LensBar({t,hud,api,close,shot}) {
  const angle=hud.yaw+71*Math.PI/180;
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
  const aim=Math.abs(delta)<.22 && Math.abs(hud.tilt+.056)<.135;
  return <div className="bj-lens">
    <div className="bj-frame"><i/><i/><i/><i/></div>
    <span className="bj-guidance">{aim?t(hud.birds?"鸽影入镜 · 快拍！|Flock in frame!":"西山入镜 · 可以拍了|Hills in frame. Ready."):
      t(Math.abs(delta)<.22?hud.tilt<-.056?"抬高镜头|Tilt up":"压低镜头|Tilt down":delta>0?"往左转 · 西北|Pan left · NW":"往右转 · 西北|Pan right · NW")}</span>
    <button className="bj-watch" disabled={hud.watch} onClick={()=>api.current.waitBirds()}>
      <Bird/>{t(hud.watch?"鸽哨过海|Flock passing":"等鸽哨|Watch for pigeons")}</button>
    <div className="bj-photo-actions">
      <button onClick={close}>{t("收起|Back")}</button>
      <button onClick={()=>api.current.rotate(-.16,0)} aria-label={t("左转|Left")}><ChevronLeft/></button>
      <button className="bj-shutter" onClick={shot} aria-label={t("拍下西山|Capture hills")} disabled={!aim}/>
      <button onClick={()=>api.current.rotate(.16,0)} aria-label={t("右转|Right")}><ChevronRight/></button>
      <button onClick={()=>api.current.aim()}><Navigation2/>{t("对准|Aim")}</button>
    </div>
  </div>;
}
