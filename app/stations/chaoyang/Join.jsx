import { editableOrModified } from "../../station-ui/travel-controls.mjs";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Pause, Play, X } from "lucide-react";
import { answer, count, hasRibbons, interval, moves, newShow, qualified, sets } from "./encore.mjs";
import { Goods } from "./Goods";

const response = {
  hit:"接上了！|In step!", miss:"换边啦！|Other side!", late:"慢了一拍|A beat late",
  again:"跟着举槌的方向再来一次|Match her raised stick",
};
function Signal({ move }) {
  return move===1 ? <Goods kind="clack"/> : move===0 ? <ArrowLeft/> : <ArrowRight/>;
}

export function Join({ t, shot, sound, run, recordDance, award, home }) {
  const [game,set]=useState(null);
  const [paused,pause]=useState(false);
  const gauge=useRef(null);
  const drag=useRef(null);
  const clock=useRef(0);
  const lock=useRef(0);
  const generation=useRef(run.seed);
  const over=game?.index===count;
  const index=game?.index ?? 0;
  const target=game?.sequence[index];
  const group=Math.min(sets.length-1,Math.floor(index/4));
  const live=game && !over;
  const ribbons=hasRibbons(award);
  function start(timed) {
    const first=newShow(generation.current,timed);
    generation.current=(generation.current+1)%6;
    clock.current=0;lock.current=0;
    set(first);pause(false);
    sound.unlock();sound.voice("gong0",0,.64);
  }

  const hit=useCallback(move=>{
    const now=performance.now();
    if (!game || paused || game.index===count || (move!==-1 && now<lock.current)) return;
    const next=answer(game,move);
    // A matching key and a synthetic click may share one frame on mobile.
    lock.current=now+154;
    const right=next.feedback==="hit";
    if (right) {
      sound.voice(move===1?"drum":"wood");
      sound.voice("step",.05,.64);
    } else if (move!==-1) sound.voice("walk");
    if (next.index!==game.index) {
      clock.current=0;
      if (next.index%4===0 && next.index!==count) sound.voice("gong1",.05,.53);
    }
    if (next.index===count) {
      recordDance(next);
      if (qualified(next)) sound.voice("stamp",.15);
    }
    set(next);
  },[game,paused,recordDance,sound]);

  useEffect(()=>{
    shot("gesture",{move:target,group,playing:!!live,flash:game?.feedback==="hit",
      finished:over,cheer:over && qualified(game),ribbons});
  },[target,group,live,over,game,ribbons,shot]);

  useEffect(()=>{
    if (!live || paused) return;
    let timer,previous=performance.now();
    function tick(now) {
      if (document.hidden) return;
      clock.current+=Math.min(125, Math.max(0,now-previous));
      previous=now;
      const t=clock.current/interval(game);
      if (gauge.current) gauge.current.style.transform="scaleX("+Math.max(0,1-t)+")";
      if (t>=1) hit(-1);
      else timer=requestAnimationFrame(tick);
    }
    function key(e) {
      if (e.repeat || e.defaultPrevented || editableOrModified(e)) return;
      const move={ArrowLeft:0,KeyA:0,ArrowDown:1,KeyS:1,ArrowRight:2,KeyD:2}[e.code];
      if (move!==undefined) { e.preventDefault();hit(move); }
    }
    function hide() { if (document.hidden) pause(true); }
    if (game.timed) timer=requestAnimationFrame(tick);
    window.addEventListener("keydown",key);
    document.addEventListener("visibilitychange",hide);
    return ()=>{
      cancelAnimationFrame(timer);
      window.removeEventListener("keydown",key);
      document.removeEventListener("visibilitychange",hide);
    };
  },[live,paused,game,hit]);

  return <>
    <div className="cy-join-title">
      <h2>{t(live ? sets[group] : over ? qualified(game) ? "满堂彩！|Bravo!" : "一轮收槌|End of the round" : "跟阿姐接槌|Dance with your sister")}</h2>
      {live ? <div className="cy-score-row" aria-label={t("接槌进度|Progress")}>
        {game.sequence.map((_,i)=><i key={i} data-current={index===i} data-hit={game.result[i]}/>)}
      </div> : over ? <p>{t("接上 |Matched ")}{game.hits} / {count}　{t("最长连击 |Best streak ")}{game.best}</p> :
        <span>{t("游戏编排　·　三阵十二式|Game choreography · 3 sets, 12 moves")}</span>}
    </div>
    {!live ? <div className="cy-join-plan">
      <p>{t(over ? qualified(game) ? "阿姐把一对红绸系在你的槌上。「明年还一起来！」|Your sister ties red ribbons to your sticks. “Again next year!”" :
        "接上九槌就能赢红绸。先慢慢练，阿姐会等你。|Match nine to win the ribbons. Practise at your own pace." :
        "看阿姐往哪边举槌，朝同一边划。她双槌交叉时，点一下。|Swipe towards the raised stick. Tap when her sticks cross.")}</p>
      <small>{t("慢练不限时　·　挑战逐阵加快|Untimed practice · The challenge gets faster")}
        {award?.timed>0 && "　"+t("最佳 |Best ")+award.timed+"/12"}</small>
      <div className="cy-join-choices">
        <button onClick={home}>{t("回团圆|Reunion")}</button>
        <button onClick={()=>start(false)}>{t("慢慢练|Practice")}</button>
        <button className="cy-primary" onClick={()=>start(true)}><Play/>{t("接槌挑战|Challenge")}</button>
      </div>
    </div> : <>
      <div className="cy-gesture-zone" aria-hidden="true"
        onPointerDown={e=>{
          if (e.button!==0 || !e.isPrimary || paused) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};
        }} onPointerCancel={()=>{drag.current=null;}}
        onPointerUp={e=>{
          const from=drag.current;
          if (from?.id!==e.pointerId) return;
          drag.current=null;
          const dx=e.clientX-from.x,dy=e.clientY-from.y;
          if (Math.abs(dy)>Math.max(Math.abs(dx),28)) return;
          hit(Math.abs(dx)<25 ? 1 : dx<0 ? 0 : 2);
        }}/>
      <div className="cy-in-line">
        {paused ? <button className="cy-primary" onClick={()=>pause(false)}><Play/>{t("继续接槌|Continue")}</button> :
          <>
            <div className="cy-response" role="status">
              <span>{t(game.feedback ? response[game.feedback] : "跟我来！|Follow me!")}</span>
              <b>{t(moves[target])}</b>
              <span>{t("连击 |Streak ")}{game.chain}</span>
            </div>
            {game.timed && <div className="cy-deadline"><i ref={gauge}/></div>}
            <div className="cy-join-pads">
              {moves.map((label,i)=><button className="cy-beat-key" key={i} data-ask={i===target}
                onClick={()=>hit(i)} title={t(label)+" · "+"ASD"[i]}>
                <Signal move={i}/><span>{t(label)}</span>
              </button>)}
            </div>
            <button className="cy-dance-pause" onClick={()=>pause(true)}><Pause/>{t("暂停|Pause")}</button>
          </>}
        {paused && <button onClick={()=>{set(null);pause(false);}}><X/>{t("重新选|Change mode")}</button>}
      </div>
    </>}
    {over && qualified(game) && <div className="cy-ribbon-win"><Check/>{t("红绸双槌|Ribbons earned")}</div>}
  </>;
}
