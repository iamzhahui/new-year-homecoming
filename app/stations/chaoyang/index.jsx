"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Camera, ChevronRight, Map, Settings2, UsersRound, Volume2, VolumeX, X } from "lucide-react";
import { PHASES } from "./day.mjs";
import { createSound } from "./audio.mjs";
import { MAIN } from "./district.mjs";
import { PREFS, STORE, defaultPrefs, emptyBook, restoreBook, restorePrefs, collect, nextStop, chosenGift } from "./journal.mjs";
import { Guide, MiniMap } from "./Guide";
import Journal from "./Journal.jsx";
import PrintStudio from "./PrintStudio";
import Rhythm from "./Rhythm";
import { Tea, Gong } from "./StreetGames";
import ScenePlay from "./ScenePlay";
import Duet from "./Duet";
import useDuet from "./useDuet.mjs";
import Preferences from "./Preferences";
import "./chaoyang.css";

function Stick({ api, t }) {
  const current = useRef(null);
  const knob = useRef(null);
  function move(e) {
    if (e.pointerId !== current.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const radius = Math.hypot(x, y);
    if (radius < rect.width * .055) {
      knob.current.style.transform = "";
      api.current?.stick(0, 0);
      return;
    }
    const l = Math.max(rect.width * .32, radius);
    knob.current.style.transform = "translate(" + x / l * 28 + "px," + y / l * 28 + "px)";
    api.current?.stick(x / l, -y / l);
  }
  function release(e) {
    if (current.current !== e.pointerId) return;
    current.current = null;
    knob.current.style.transform = "";
    api.current?.stick(0, 0);
  }
  return <div className="cy-stick" role="group" aria-label={t("行走摇杆|Movement stick")}
    onPointerDown={e => {
      if (current.current !== null) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      api.current?.cancel();
      current.current = e.pointerId;
      move(e);
    }}
    onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
    {[0, 90, 180, 270].map(deg => <ChevronRight key={deg} style={{transform: "rotate("+deg+"deg) translateX(37px)"}} />)}
    <i ref={knob}/>
  </div>;
}

function Seal() {
  return <svg className="cy-seal" viewBox="0 0 44 54" aria-hidden="true">
    <path d="M5 2Q21 0 40 3L42 48L38 52L4 51L2 7Z" fill="#93271e" stroke="#f4c886"/>
    <path d="M7 6L36 5L38 47L7 48Z" fill="none" stroke="#efbd74"/>
    <text x="22" y="24">潮</text><text x="22" y="43">阳</text>
  </svg>;
}

const films = ["square", "follow", "turn", "finale", "terrace", "camera"];
const headings = { book: "团圆手账|Journal", map: "潮阳街区|Chaoyang map", settings: "观景与声音|View and sound",
  room: "邀友合鼓|Duet room", exit: "汕头 · 潮阳|Chaoyang · Shantou" };

export default function Chaoyang({ close, tr, mute = false, onGift, pairEnabled = true }) {
  const host = useRef(null), api = useRef(null), journal = useRef(emptyBook);
  const [engine, setEngine] = useState(null);
  const [hud, setHud] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [openPhoto, setOpenPhoto] = useState(null);
  const [phrase, setPhrase] = useState(0);
  const [panel, setPanel] = useState("");
  const [prefs, setPrefs] = useState(defaultPrefs);
  const [mode, setMode] = useState(0);
  const en = prefs.language ? prefs.language === "en" : tr?.("中|EN") === "EN";
  const [sound] = useState(createSound);
  const [book, setBook] = useState(emptyBook);
  const [warning, setWarning] = useState("");
  const t = useCallback(s => s?.split("|")[en ? 1 : 0] ?? s?.split("|")[0], [en]);
  const area = engine?.area;
  const near = area?.stops[hud?.near];
  const next = nextStop(book);
  const visibleStage = films.includes(panel);
  const active = area?.stops[panel];
  const silent = prefs.silent;
  const { reduced } = prefs;

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    import("./world.mjs").then(({ startWorld }) => {
      if (signal.aborted) return;
      return startWorld(host.current, signal, setHud, () => setFailed(true), () => sound.voice("walk"), setPanel);
    }).then(world => {
      if (!world || signal.aborted) return;
      api.current = world;
      let storage;
      try { storage = window.localStorage; } catch { /* Some private browsers deny access. */ }
      journal.current = restoreBook(storage);
      setBook(journal.current);
      setPrefs(restorePrefs(storage, mute, matchMedia("(prefers-reduced-motion: reduce)").matches));
      setEngine(world);
    }).catch(error => {
      if (!signal.aborted) { console.error(error); setFailed(true); }
    });
    return () => { controller.abort(); api.current = null; };
  }, [attempt, mute, sound]);

  useEffect(() => {
    const change = () => sound.visible(!document.hidden);
    const unlock = () => sound.unlock();
    const birds = setInterval(() => {
      if (!document.hidden && api.current?.birds) sound.voice("bird");
    }, 12900);
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    document.addEventListener("visibilitychange", change);
    return () => {
      clearInterval(birds); window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock); document.removeEventListener("visibilitychange", change);
      sound.dispose();
    };
  }, [sound]);
  useEffect(() => { engine?.lock(Boolean(panel)); }, [engine, panel]);
  useEffect(() => { engine?.adjust({ mode, reduced }); }, [engine, mode, reduced]);
  useEffect(() => { sound.apply(prefs); }, [sound, prefs]);
  useEffect(() => {
    function syncLocalBook(event) {
      if (event.key !== STORE || !event.newValue) return;
      const latest = restoreBook(event.storageArea);
      journal.current = latest;
      setBook(latest);
    }
    window.addEventListener("storage", syncLocalBook);
    return () => window.removeEventListener("storage", syncLocalBook);
  }, []);

  function settings(patch) {
    const values = { ...prefs, ...patch };
    setPrefs(values);
    sound.apply(values);
    if (!values.silent) sound.unlock();
    try { localStorage.setItem(PREFS, JSON.stringify(values)); } catch { /* In-memory for this visit. */ }
  }

  const persist = useCallback((result, emit) => {
    journal.current = result;
    setBook(result);
    try {
      localStorage.setItem(STORE, JSON.stringify(result));
      setWarning("");
    } catch {
      setWarning("存储空间不足或不可用，本次变更仅在本页保留。|Storage unavailable. Changes stay here until you leave.");
    }
    if (emit && onGift) onGift({ station: "chaoyang", gift: chosenGift(result) });
  }, [onGift]);
  const earn = useCallback((id, reward) => {
    persist(collect(journal.current, id, reward), Boolean(reward?.gift));
  }, [persist]);
  const mark = useCallback(id => persist({ ...journal.current, selected: id }, true), [persist]);
  const practice = useCallback(id => api.current?.practice(id), []);
  const dismiss = useCallback(() => setPanel(""), []);
  const openBook = useCallback(id => {
    setOpenPhoto(typeof id === "string" ? id : null);
    setPanel("book");
  }, []);
  const openInvitation = useCallback(() => setPanel("room"), []);
  const duet = useDuet(engine, earn, sound, panel === "room", openInvitation, pairEnabled);
  const companion = duet.problem ? null : duet.snapshot?.partner;
  function visit(id, walk) {
    if (walk) {
      if (engine.guide(id)) dismiss();
      else setWarning("这条路暂时走不通，可以从地图直达。|No walking route. Use Jump on the map.");
      return;
    }
    engine.focus(id);
    setPanel(hud.near === id || panel === "follow" ? id : "");
  }

  useEffect(() => {
    if (!engine) return;
    function key(e) {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Escape") { if (panel) dismiss(); else engine.cancel(); return; }
      if (panel || ["SELECT","INPUT","TEXTAREA"].includes(e.target.tagName)) return;
      if (e.code === "KeyM") setPanel("map");
      if (e.code === "KeyB") openBook();
      if (e.code === "KeyC") setPanel("camera");
      if (e.code === "KeyE" && near && !hud.guiding) setPanel(near.id);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [engine, hud?.guiding, panel, near, openBook, dismiss]);

  const request = companion && duet.snapshot.wanted;
  function meetUp() {
    if (!request) { openInvitation(); return; }
    engine.focus(request);
    setPanel(request);
  }
  const props = { t, sound, earn, visit, openBook, duet };
  const back = close || (() => setPanel("exit"));
  return <div className="cy-stage" lang={en ? "en" : "zh-CN"}>
    <canvas className="cy-world" key={attempt} ref={host} aria-label={t("汕头潮阳街区|Chaoyang, Shantou")} />
    <div className="cy-edge" />
    {(!hud || !area || failed) ? <div className="cy-loading">
      <Seal/><h1>{t("汕头 · 潮阳|Chaoyang · Shantou")}</h1>
      {failed ? <><p>{t("街景未能打开，请检查网络和浏览器的 3D 支持。|The scene could not open. Check your connection and WebGL support.")}</p>
        <button onClick={() => { setFailed(false); setEngine(null); setHud(null); dismiss(); setAttempt(n => n + 1); }}>{t("重新加载|Try again")}</button>
        {close && <button onClick={close}>{t("返回九站|Back to the atlas")}</button>}</>
        : <p>{t("正往文光塔广场去…|On the way to Wenguang Square…")}</p>}
    </div> : !panel ? <>
      <div className="cy-top">
        <div className="cy-brand">
          <button aria-label={t(close ? "返回九站|Back to the atlas" : "潮阳站|Chaoyang station")} onClick={back}><ArrowLeft/></button>
          <Seal/>
          <div><h1>{t(hud.place)}</h1><span>{t("汕头潮阳|Chaoyang")} · {hud.clock} {mode ? t("回放|Replay") : t(PHASES[hud.phase])}</span></div>
        </div>
        <div className="cy-tools">
          <button title={t("地图 M|Map M")} onClick={() => setPanel("map")} aria-label={t("地图|Map")}><Map/><span>{t("地图|Map")}</span></button>
          <button title={t("手账 B|Journal B")} onClick={openBook} aria-label={t("手账|Journal")}><BookOpen/><span>{t("手账|Journal")}</span>
            {book.gifts.length > 0 && <i className="cy-earned"/>}</button>
          <button title={t("拍照 C|Camera C")} onClick={() => setPanel("camera")} aria-label={t("拍照|Camera")}><Camera/></button>
          <button onClick={() => settings({ silent: !silent })} aria-label={t(silent ? "开启声音|Unmute" : "静音|Mute")}>{silent ? <VolumeX/> : <Volume2/>}</button>
          <button onClick={() => setPanel("settings")} aria-label={t("设置|Settings")}><Settings2/></button>
        </div>
      </div>
      {(duet.snapshot || duet.invitation || duet.problem) && <button className="cy-friend" onClick={meetUp}>
        <UsersRound/>{request ? t("朋友相邀 · |Join at ") + t(area.stops[request].label) :
          t(duet.problem ? "查看同游|Check room" : !duet.snapshot ? "加入同游|Join duet" :
          !companion ? "邀友同游|Invite" : duet.snapshot.index === 8 ? "合鼓完成|Duet ready" : "双人合鼓|Duet")}
        {!request && companion && duet.snapshot.index < 8 ? " " + duet.snapshot.index + "/8" : ""}
      </button>}
      {hud.resident && <button className="cy-resident" style={{ left: hud.resident.x, top: hud.resident.y }}
        onClick={() => { if (!engine.guide(hud.resident.id,true)) setPanel("map"); }}>
        {t(area.stops[hud.resident.id].host)} · {t(area.stops[hud.resident.id].label)}
      </button>}
      <Stick api={api} t={t}/>
      <div className="cy-prompt">
        {hud.guiding ? <button className="cy-action cy-walking" onClick={() => engine.cancel()}
          title={t("停止带路|Stop walking")}>
          <span>{t(area.stops[hud.guiding]?.label || "步行|Walking")}</span>
          <small>{hud.remaining} m</small><X/>
        </button>
          : near ? <button className="cy-action" title={t("互动 E|Interact E")} onClick={() => setPanel(near.id)}>{t(near.action)}<ChevronRight/></button>
          : <button className="cy-action" onClick={() => setPanel("map")}>{t("看看地图|Find a place")}<Map/></button>}
        <div className="cy-hint">{t(hud.guiding ? "摇杆或方向键可接手|Move to take over" : "拖动环顾　·　点地面行走　·　WASD|Drag to look · Tap the ground or use WASD")}</div>
      </div>
      <MiniMap companion={companion} area={area} hud={hud} t={t} open={() => setPanel("map")}/>
    </> : visibleStage ? <ScenePlay key={panel} {...props} engine={engine} id={panel} hud={hud}
      mode={mode} reduced={reduced} close={dismiss} switchScene={setPanel}/> :
      <div className="cy-shade" onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
        <div key={panel} className={"cy-sheet cy-"+panel} role="dialog" aria-modal="true" aria-labelledby="cy-sheet-title">
          <button className="cy-x" onClick={dismiss} aria-label={t("关闭|Close")}><X/></button>
          <h2 id="cy-sheet-title">{t(headings[panel] || active?.action)}</h2>
          {pairEnabled && panel === "map" && <button className="cy-invite" onClick={openInvitation}><UsersRound/>
            {t(duet.snapshot ? "同游|Duet" : "邀友|Invite")}</button>}
          {active && <div className="cy-host"><b>{t(active.host)}</b>{t(active.line)}</div>}
          {panel === "map" && <Guide findPath={engine.findPath} companion={companion} meet={() => {
            if (engine.meet(companion)) dismiss();
            else setWarning("朋友换了位置，稍候再试。|Your friend moved. Try again.");
          }} area={area} hud={hud} t={t} visit={visit} done={book.done} next={next}/>}
          {panel === "settings" && <Preferences {...{ t, mode, setMode, prefs, settings, en, dismiss }}
            setEn={v => settings({ language: v ? "en" : "zh" })}/>}
          {panel === "book" && <Journal {...props} openPhoto={openPhoto} book={book} area={area} choose={mark}/>}
          {panel === "drum" && <Rhythm {...props} practice={practice} openRoom={pairEnabled ? i => { setPhrase(i); openInvitation(); } : undefined}/>}
          {pairEnabled && panel === "room" && <Duet {...{ duet, t, practice, dismiss, openBook, area, meetUp }} initial={phrase} solo={() => { engine.focus("drum"); setPanel("drum"); }}/>}
          {panel === "card" && <PrintStudio {...props}/>}
          {panel === "tea" && <Tea {...props}/>}
          {panel === "gong" && <Gong {...props}/>}
          {panel === "exit" && <>
            <p>{t("从文光塔出发，沿中华路、新华路看英歌剪影。收一段合鼓，或拓一张年笺，把潮阳的节拍带回家。|From Wenguang Square follow the cut-out troupe along Zhonghua and Xinhua roads. Record a duet or make a card to keep the beat.")}</p>
            <div className="cy-count">{t("本次足迹|Visits")}　{MAIN.filter(id => book.done.includes(id)).length} / 6</div>
            <div className="cy-actions"><button onClick={() => visit("square",false)}>{t("回广场|Square")}</button>
              <button onClick={openBook}>{t("看手账|Journal")}</button>
              <button className="cy-primary" onClick={dismiss}>{t("继续逛|Resume")}</button></div>
          </>}
        </div>
      </div>}
    {warning && <button className="cy-warning" role="status" onClick={() => setWarning("")}>{t(warning)}<X/></button>}
  </div>;
}
