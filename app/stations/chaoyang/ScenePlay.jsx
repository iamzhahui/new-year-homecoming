import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, ChevronRight, CirclePlay, Pause, Play, Repeat, Sparkles, X } from "lucide-react";
import { takePhoto, pairedPhoto } from "./artwork.mjs";
import { Photo, photoTitles } from "./Journal.jsx";
import { clamp } from "./district.mjs";
import { PHASES } from "./day.mjs";

const runTime = { square: 5.6, turn: 12, follow: 54 };
const titles = { ...photoTitles, square: "塔下听头鼓|Opening beats", turn: "中华路转角|Zhonghua bend",
  follow: "跟队观演|Parade walk", camera: "街头随拍|Street photo" };
const vantage = ["全景|Wide", "侧面|Side"];
const opening = ["全景|Wide","脸谱近景|Face paint"];
const directions = ["左侧|Left", "右侧|Right"];

function subtitle(id, fraction, count) {
  if (id === "square") {
    if (fraction === 0) return "先选机位，听四拍开场鼓。|Choose a view and listen for four beats.";
    if (fraction === 1) return "开场年笺已入册。跟上前排的双槌吧！|Opening print collected. Follow the staves!";
    return count % 2 ? "咚　·　鼓声落下|Drum · The line steps out" : "嗒　·　双槌相击|Clack · The staves meet";
  }
  if (id === "turn") {
    if (fraction < .33) return "看两列人怎样从直行变成转弯。|Watch the two files approach the turn.";
    if (fraction < .7) return "看，前排转向了，后排还在踏步。|The leaders turn while the back rows keep stepping.";
    return "槌声更快了，留意前排踏步的变化。|The clacks quicken. Watch the change in footwork.";
  }
  if (fraction < .23) return "中华路 · 一手一槌，循鼓而行|Zhonghua Road · A stave in each hand";
  if (fraction < .39) return "转入新华路 · 留意内外两排的步幅|Xinhua Road · Watch the two lines turn";
  if (fraction < .87) return "新华路 · 跟着双槌过桥|Crossing the bridge on Xinhua Road";
  return "潮阳体育中心 · 合场|Chaoyang Sports Centre · Finale";
}

export default function ScenePlay({ id, engine, t, sound, hud, mode, reduced, close, openBook, visit, switchScene, earn, duet }) {
  const duration = runTime[id];
  const still = !duration;
  const [angle, setAngle] = useState(0);
  const [blooms, setBlooms] = useState(!reduced);
  const [zoom, setZoom] = useState(1);
  const [running, setRunning] = useState(id !== "square" && !reduced && !still);
  const [picture, setPicture] = useState(null);
  const [part, setPart] = useState(0);
  const [count, setCount] = useState(0);
  const state = useRef({ id, view: 0, elapsed: 0, night: id === "terrace", photo: still });
  const played = useRef(false);
  const atEnd = part >= 1;
  const night = id === "terrace";
  const caption = night ? t("灯夜回放|Lantern replay") : mode ? t(PHASES[mode]) + " · " + t("回放|Replay") : hud.clock;
  const onStage = id === "square" || id === "turn" || id === "follow" || id === "finale";
  const room = !duet.problem && duet.snapshot?.partner && duet.snapshot;
  const views = room?.shared?.[id];
  const partnerView = views?.[1-room?.seat];
  const canPair = (id === "finale" || night) && views?.every(Boolean);

  function share() {
    const { pan = 0, tilt = 0, view = 0 } = state.current;
    duet.act("share", { scene: id, pick: { angle, zoom, pan, tilt, view } });
  }
  function match() {
    setAngle(partnerView.angle);
    if (id === "turn") {
      setRunning(false);
      seek(partnerView.view);
    }
    if (room.wanted === id) duet.act("dismiss", { scene: id });
  }

  useEffect(() => {
    const current = state.current;
    engine.stage(current);
    return () => { engine.stage(null); };
  }, [engine]);
  useEffect(() => {
    Object.assign(state.current, { angle, zoom, blooms, still: !running && !still });
  }, [angle, zoom, blooms, still, running]);

  useEffect(() => {
    if (picture || (duration && !running)) return;
    let raf, lastTime = performance.now();
    let beat = state.current.lastBeat ?? -1;
    const current = state.current;
    function step(now) {
      const dt = clamp((now - lastTime) / 1000, 0, .18);
      lastTime = now;
      if (document.hidden) { raf = requestAnimationFrame(step); return; }
      current.elapsed += dt;
      if (duration) {
        const v = Math.min(1, current.elapsed / duration);
        current.view = v;
        const i = id === "square" ? Math.floor(current.elapsed / 1.4) :
          Math.floor(current.elapsed * (id === "turn" ? 1.05 + .037 * current.elapsed : 1.46));
        if (beat !== i && v < 1) {
          beat = i;
          current.lastBeat = i;
          setCount(i + 1);
          if (id === "square") {
            sound.voice("drum");
            sound.voice("wood", .62);
          } else {
            sound.voice(i % 2 ? "wood" : "drum", 0, .71);
            sound.voice("step", .14, .82);
          }
        }
        setPart(Math.floor(v * 200) / 200);
        if (v === 1) {
          setRunning(false);
          if (id === "square" && !played.current) {
            const photo = takePhoto(engine.capture(), photoTitles.square, caption, t);
            earn("square", { photo });
            played.current = true;
            sound.voice("gong1", 0, .68);
          }
          return;
        }
      }
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [id, picture, running, duration, sound, earn, engine, caption, t]);

  function seek(v) {
    v = clamp(v, 0, 1);
    state.current.view = v;
    state.current.elapsed = v * duration;
    state.current.lastBeat = -1;
    setPart(v);
  }
  function toggle() {
    if (atEnd) { seek(0); setCount(0); }
    setRunning(v => !v);
    sound.unlock();
  }
  function swap(i) {
    state.current.pan = 0; state.current.tilt = 0;
    setAngle(i); setZoom(1);
  }
  function capture(pair = false) {
    if (picture) return;
    setRunning(false);
    const src = pair === true && canPair ? pairedPhoto(engine, views, caption, t)
      : takePhoto(engine.capture(), photoTitles[id], caption, t);
    sound.voice("wood");
    earn(id, { photo: src });
    setPicture(src);
  }
  return <div className="cy-film" data-framing={still && !picture} role="dialog" aria-label={t(titles[id])}>
    <div className="cy-film-top">
      <button className="cy-round" onClick={close} aria-label={t("回到街上|Back to the street")}><ArrowLeft/></button>
      <div><h2>{t(titles[id])}</h2>
        <span>{onStage ? t("取景自 2026 春节 · 英歌展演|Inspired by 2026 · Yingge performance")
          : night ? t("游戏灯夜 · 观景回放|Lantern night · Replay")
            : t(hud.place) + " · " + (mode ? t("回放|Replay") : hud.clock)}</span>
      </div>
    </div>
    {!picture && id !== "camera" && <div className="cy-film-tools">
      {(id === "follow" ? directions : id==="square" ? opening : vantage).map((s, i) =>
        <button key={i} onClick={() => swap(i)} aria-pressed={angle === i}>{t(s)}</button>)}
      {night && <button aria-pressed={blooms} onClick={() => setBlooms(v => !v)}><Sparkles/>{t("光花|Lights")}</button>}
    </div>}

    {!picture && room && ["square","turn","finale","terrace"].includes(id) &&
      <div className="cy-exchange">
        <button disabled={duet.busy} onClick={share}>
          {t(views?.[room.seat] ? "更新机位|Update view" : "分享机位|Share view")}</button>
        {partnerView && !still && <button onClick={match}>
          {t(id === "turn" ? "看朋友那一拍|Their beat" : "用朋友机位|Their view")}</button>}
        {canPair && <button onClick={() => capture(true)}>{t("拼合留影|Pair shots")}</button>}
      </div>}
    {!picture && <div className="cy-film-bottom">
      {!still ? <>
        {id === "square" ? <div className="cy-count-in">{[1,2,3,4].map(i =>
          <i key={i} data-on={count >= i}>{i}</i>)}</div>
          : <input type="range" aria-label={t("巡游进度|Parade position")} min="0" max="200" step="1"
            value={Math.round(part * 200)} onPointerDown={() => setRunning(false)}
            onChange={e => { setRunning(false); seek(+e.target.value / 200); }}/>}
        <p>{t(subtitle(id, part, count))}</p>
        <div className="cy-film-actions">
          <button onClick={toggle} className={id === "square" && !atEnd ? "cy-primary" : ""}>
            {running ? <Pause/> : atEnd ? <Repeat/> : <Play/>}
            {t(running ? "暂停|Pause" : atEnd ? "重看|Replay" : part ? "继续|Resume" :
              id === "square" ? "听头鼓|Begin" : "播放|Play")}</button>
          {id === "square" && atEnd && <>
            <button onClick={() => visit("card", true)}>{t("做年笺|Print")}</button>
            <button onClick={() => visit("drum", true)}>{t("去合鼓|Duet")}</button>
            <button className="cy-primary" onClick={() => switchScene("follow")}><CirclePlay/>{t("跟队走|Follow")}</button>
          </>}
          {id === "follow" && <>
            <button onClick={() => visit("turn",false)}>{t("看转弯|The bend")}</button>
            <button className="cy-primary" onClick={() => visit("finale", false)}>{t("去终场|Finale")}<ChevronRight/></button>
          </>}
          {id === "turn" && <button onClick={capture} className="cy-primary"><Camera/>{t("定格剪影|Capture")}</button>}
        </div>
      </> : <>
        <p>{t("拖动画面取景 · 调整远近|Drag to frame · Adjust zoom")}</p>
        <input aria-label={t("变焦|Zoom")} type="range" min=".9" max="1.72" step=".02" value={zoom}
          onChange={e => setZoom(+e.target.value)}/>
        <button className="cy-shutter" aria-label={t("拍下照片|Take photo")} onClick={capture}><Camera/></button>
      </>}
    </div>}
    {picture && <div className="cy-shade">
      <div className="cy-sheet cy-shot">
        <button className="cy-x" onClick={close} aria-label={t("关闭|Close")}><X/></button>
        <h2>{t(photoTitles[id])}</h2>
        <Photo id={id} t={t} src={picture}/>
        <div className="cy-actions">
          <button onClick={() => setPicture(null)}>{t("重拍|Retake")}</button>
          <button onClick={() => openBook(id)}>{t("看相册|Album")}</button>
          {id === "turn" ? <button className="cy-primary" onClick={() => visit("finale",true)}>{t("走向终场|Walk to field")}</button>
            : <button className="cy-primary" onClick={close}>{t("回到街上|Back to the street")}</button>}
        </div>
      </div>
    </div>}
  </div>;
}
