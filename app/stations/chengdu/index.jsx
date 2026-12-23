"use client";
import React, { useEffect, useRef, useState } from "react";
import { addCompletion, advance, places, readProgress, routePoints, storageKey } from "./experience.mjs";
import "./station.css";

export default function ChengduStation({ close, mute = false }) {
  const canvas = useRef(null), api = useRef({}), audio = useRef(null), manualLight = useRef(false);
  const beatClock = useRef(null), beatTimer = useRef(null), lastBeat = useRef(-1);
  const [zone, setZone] = useState(null), [near, setNear] = useState(null);
  const [map, setMap] = useState(false), [game, setGame] = useState(null);
  const [step, setStep] = useState(0), [miss, setMiss] = useState(false);
  const [observing, setObserving] = useState(false), [done, setDone] = useState([]);
  const [rhythm, setRhythm] = useState(false), [pulse, setPulse] = useState(-1);
  const [error, setError] = useState("");
  const [night, setNight] = useState(false);
  const nightRef = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    try { setDone(readProgress(localStorage.getItem(storageKey))); } catch {}
    function syncLight() {
      const hour = new Date().getHours(), dark = hour < 7 || hour >= 19;
      if (!manualLight.current && dark !== nightRef.current) {
        api.current.toggle?.(); nightRef.current = dark; setNight(dark);
      }
    }
    import("./walk.mjs").then(({ walk }) => {
      if (controller.signal.aborted) return;
      return walk(canvas.current, "chengdu", controller.signal, api.current, z => {
        setZone(z);
        syncLight();
      }, setNear);
    }).catch(e => { if (!controller.signal.aborted) setError(String(e)); });
    const daylightTimer = setInterval(syncLight, 60000);
    return () => { controller.abort(); clearInterval(daylightTimer); clearInterval(beatTimer.current); audio.current?.close(); audio.current = null; };
  }, []);
  useEffect(() => {
    if (!observing) return;
    const timer = setTimeout(() => setObserving(false), 2500);
    return () => clearTimeout(timer);
  }, [observing]);
  useEffect(() => { api.current.pause?.(Boolean(map || game)); }, [map, game, zone]);
  const current = places.find(p => p.id === near?.id);
  function sound(high = false) {
    if (mute) return;
    try {
      const ac = audio.current ||= new AudioContext();
      if (ac.state === "suspended") ac.resume();
      const osc = ac.createOscillator(), gain = ac.createGain();
      osc.type = high ? "triangle" : "sine";
      osc.frequency.value = high ? 660 : 220;
      gain.gain.setValueAtTime(0.12, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.22);
      osc.connect(gain); gain.connect(ac.destination); osc.start(); osc.stop(ac.currentTime + 0.23);
    } catch {}
  }
  function begin(place) {
    const selected = place.kind === "observe" ? place.options[Math.floor(Math.random() * place.options.length)] : null;
    setGame(selected ? { ...place, steps: [selected] } : place);
    setStep(0); setMiss(false); setObserving(place.kind === "observe"); setMap(false);
    stopRhythm();
  }
  function stopRhythm() {
    clearInterval(beatTimer.current); beatClock.current = null; lastBeat.current = -1;
    setRhythm(false); setPulse(-1);
  }
  function startRhythm() {
    stopRhythm();
    setStep(0); setMiss(false); setRhythm(true);
    beatClock.current = performance.now() + 700;
    const tick = () => {
      const n = Math.floor((performance.now() - beatClock.current) / 700);
      if (n < 0) return;
      setPulse(n);
      sound(n % 2 === 1);
    };
    let previous = -1;
    beatTimer.current = setInterval(() => {
      const n = Math.floor((performance.now() - beatClock.current) / 700);
      if (n >= 0 && n !== previous) { previous = n; tick(); }
    }, 35);
  }
  function tapBeat() {
    if (beatClock.current === null) return;
    const elapsed = performance.now() - beatClock.current;
    const beat = Math.round(elapsed / 700);
    if (beat < 0 || Math.abs(elapsed - beat * 700) > 260 || beat === lastBeat.current) {
      setMiss(true); return;
    }
    const restarted = lastBeat.current >= 0 && beat !== lastBeat.current + 1;
    lastBeat.current = beat;
    const count = restarted ? 1 : step + 1;
    setStep(count); setMiss(false);
    if (count >= game.steps.length) {
      stopRhythm();
      const updated = addCompletion(done, game.id); setDone(updated);
      try { localStorage.setItem(storageKey, JSON.stringify(updated)); } catch {}
    }
  }
  function choose(choice) {
    const result = advance(game, step, choice);
    sound(result.correct && choice === "锵");
    setStep(result.step); setMiss(!result.correct);
    if (result.complete) {
      const updated = addCompletion(done, game.id);
      setDone(updated);
      try { localStorage.setItem(storageKey, JSON.stringify(updated)); } catch {}
    }
  }
  function jump(spot) {
    api.current.jump?.(spot);
    setMap(false); setGame(null); setNear(spot);
    api.current.keys?.clear();
  }
  function toggleLight() {
    manualLight.current = true;
    api.current.toggle?.(); nightRef.current = !nightRef.current; setNight(nightRef.current);
  }
  function shot() {
    const link = document.createElement("a");
    link.download = "成都年景.png"; link.href = canvas.current.toDataURL(); link.click();
  }
  const choices = game ? game.options || [...new Set(game.steps)].reverse() : [];
  const complete = game && step === game.steps.length;
  const points = zone ? routePoints(zone) : [];
  const project = ([x, y]) => [24 + (x + 13.6) * 6.2, 24 + (22 - y) * 6.2];
  return <div className="cd-station">
    <canvas ref={canvas} aria-label="成都漫游场景" />
    <div className="cd-top">
      <button onClick={close}>‹ 返回九站</button>
      {zone && <><button onClick={() => { stopRhythm(); setMap(!map); setGame(null); api.current.keys?.clear(); }}>路线图 {done.length}/6</button>
        <button onClick={toggleLight}>{night ? "切换白昼" : "切换夜景"}</button><button onClick={shot}>拍照</button></>}
    </div>
    {!zone && <div className="cd-panel">{error || "正在进入成都街区…"}</div>}
    {zone && <>
      {map && <div className="cd-panel cd-map">
        <strong>成都年景路线</strong><p>街区与基地为游戏缩景，转场不代表现实距离。</p>
        <svg viewBox="0 0 255 320" role="img" aria-label="成都街区体验点示意图">
          <rect x="4" y="4" width="247" height="312" rx="12" fill="#e4e9d4"/>
          <path d="M114 292 L114 66" stroke="#b48a5e" strokeWidth="15" strokeLinecap="round"/>
          {points.map(p => {
            const [x,y] = project(p.pos);
            return <g key={p.id}><path d={`M114 ${y} L${x} ${y}`} stroke="#b48a5e" strokeWidth="3"/>
              <circle cx={x} cy={y} r="9" fill={done.includes(p.id) ? "#42714e" : "#9d4430"}/>
              <text x={x} y={y+3} textAnchor="middle" fill="white" fontSize="9">{Number(p.id)+1}</text></g>;
          })}
        </svg>
        <div className="cd-destinations">{points.map(p => <button key={p.id} onClick={() => jump(p)}>
          {done.includes(p.id) ? "✓ " : ""}{Number(p.id)+1}. {p.title} · {p.group}
        </button>)}</div>
        <button onClick={() => setMap(false)}>收起路线图</button>
      </div>}
      {!map && !game && <div className="cd-panel">
        {current ? <><strong>{current.npc}</strong><p>{current.line}</p><button onClick={() => begin(current)}>体验 · {current.title}</button></>
          : <span>拖动环顾 · WASD 行走 · 路线图可直达</span>}
      </div>}
      {game && <div className="cd-panel cd-game" aria-live="polite">
        <strong>{game.title} · {game.npc}</strong>
        {complete ? <p>✓ 年景已记入成都手账{done.length >= 3 ? "，成都年礼已点亮" : ""}</p> : <>
          <p>{game.prompt} · {step}/{game.steps.length}</p>
          {game.kind === "observe" && observing ? <p>观察卡：{game.steps[0]}</p> :
          game.kind === "rhythm" && rhythm ? <>
            <p className={pulse >= 0 && pulse % 2 === 0 ? "cd-pulse" : ""}>{pulse < 0 ? "准备听鼓" : pulse % 2 ? "锵" : "咚"}</p>
            <button onClick={tapBeat}>击鼓</button><button onClick={() => { stopRhythm(); setStep(0); }}>重新开始</button>
          </> : game.kind === "rhythm" ? <>
            <p>听四拍锣鼓，随节拍击鼓。</p><button onClick={startRhythm}>开始听鼓</button>
            <button onClick={() => { setGame({ ...game, kind: "sequence" }); setStep(0); }}>文字节拍模式</button>
          </> : <>
            {game.kind === "sequence" && <p>{game.steps.join(" → ")}</p>}
            {game.kind === "rhythm" && <p>节拍提示：{game.steps.join(" · ")}</p>}
            {miss && <p>再试一次，从头开始。</p>}
            <div className="cd-choices">{choices.map((c,i) => <button key={i} onClick={() => choose(c)}>{c}</button>)}</div>
          </>}
        </>}
        <button onClick={() => { stopRhythm(); setGame(null); }}>返回街区</button>
      </div>}
      {!map && !game && <div className="cd-controls">{[["ArrowLeft","↶"],["KeyA","←"],["KeyW","↑"],["KeyS","↓"],["KeyD","→"],["ArrowRight","↷"]].map(([key,label]) =>
        <button key={key} aria-label={key} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); api.current.keys?.add(key); }}
          onLostPointerCapture={() => api.current.keys?.delete(key)}>{label}</button>)}</div>}
    </>}
  </div>;
}
