"use client";
import { useEffect,useLayoutEffect,useRef } from "react";
import { ArrowUp,Bell,Bird,Check,ChevronLeft,CirclePause,Ear,Footprints,Navigation,Volume2,Wind } from "lucide-react";
import { Joystick } from "./controls.jsx";
import { places } from "./plan.mjs";
import { sounds } from "./festival.mjs";
import { tracks } from "./listening.mjs";

const symbols=[Bird,Bell,Wind];
function useEcho(audio,track,signal) {
  const newest=useRef(signal);
  useLayoutEffect(()=>{newest.current=signal;});
  useEffect(()=>{
    audio.listen(true);
    const play=()=>{
      const {level,pan}=newest.current;
      if(document.hidden || level<.025)return;
      audio.hit(track.tone,0,pan,level*.86);
      if(track.tone==="push")audio.hit("push",.39,pan*.85,level*.66);
    };
    play();
    const timer=setInterval(play,2550);
    return ()=>{clearInterval(timer);audio.listen(false);};
  },[audio,track]);
}

export function Listening({t,hud,api,track,signal,taken,audio,choose,act,leave}) {
  useEcho(audio,track,signal);
  const {metres,level,angle,tuned,near}=signal;
  const following=hud.travelling;
  const hint=following?t("跟着金点|Follow")+" · "+Math.ceil(hud.remaining)+" m":
    tuned?t("声音正好！|In tune!"):near?
    t(angle<0?"向左转一转|Turn left":"向右转一转|Turn right"):t(places[track.site].name)+" · "+Math.ceil(metres)+" m";
  return <>
    <div className="bj-soundnav">
      <button className="bj-sub" onClick={leave}><ChevronLeft/>{t("收起|Leave")}</button>
      <div className="bj-soundlist">{tracks.map((spot,i)=>{
        const done=taken.includes(spot.note),Icon=done?Check:symbols[i];
        return <button key={spot.site} disabled={done} aria-pressed={spot===track} onClick={()=>choose(spot)}>
          <Icon/>{t(sounds[spot.note])}{done && <sup>{taken.indexOf(spot.note)+1}</sup>}
        </button>;
      })}</div>
    </div>
    <div className="bj-soundhint" aria-live="polite">
      <strong>{t("沿湖采声|Sound walk")}　{taken.length}/3</strong>
      <span>{t(track.hint)}</span>
    </div>
    <div className="bj-walk"><Joystick api={api} t={t}/><div className="bj-keys">
      <kbd>W A S D</kbd>{t("行走|Move")}　<kbd>← →</kbd>{t("转身|Turn")}
    </div></div>
    <div className={"bj-tuner"+(tuned?" tuned":"")}>
      <div className="bj-ear"><span>{tuned?<Volume2/>:<ArrowUp style={{transform:"rotate("+angle+"rad)"}}/>}</span>
        <div><b>{hint}</b><div className="bj-signal" aria-hidden="true">{Array.from({length:11},(_,i)=>
          <i key={i} className={level*11>i?"hot":""} style={{height:5+i*.82}}/>)}</div></div>
      </div>
      <button className="bj-primary" onClick={act}>
        {following?<><CirclePause/>{t("停下|Stop")}</>:tuned?<><Ear/>{t("收下这声|Collect")}</>:
          near?<><Navigation/>{t("帮我对准|Aim")}</>:<><Footprints/>{t("带路|Walk")}</>}
        <kbd>F</kbd>
      </button>
    </div>
  </>;
}
