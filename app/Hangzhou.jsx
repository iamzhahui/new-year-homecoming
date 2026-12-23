"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Lake from "./Lake";
import { HANGZHOU_SOUVENIR_KEY, readSouvenirs, defaultLamp, wishes } from "./lake-craft.mjs";
import { westLakePhase } from "./hangzhou-scenes.mjs";
import {
  applyHangzhouAction,
  HANGZHOU_SCENES,
  HANGZHOU_SEALS_KEY,
  hangzhouControls,
  hangzhouSealIds,
  initHangzhouPlay,
  recordHangzhouSeal,
} from "./hangzhou-play.mjs";

import {
  HANGZHOU_ROOM_QUERY,
  hangzhouRoomMessage,
  createHangzhouRoomCode,
  createHangzhouMember,
  requestHangzhouRoom,
  syncThreePoolsPlay,
} from "./hangzhou-room.mjs";

import { isDragonCode, DRAGON_ROLES, DRAGON_WAYPOINTS } from "./hangzhou-dragon.mjs";

const sceneById = new Map(HANGZHOU_SCENES.map((x) => [x.id, x]));
const names = [
  "Broken Bridge in Winter",
  "Autumn Moon over the Calm Lake",
  "Spring Dawn on Su Causeway",
  "Lotus Garden",
  "Twin Peaks Piercing the Clouds",
  "Viewing Fish at Flower Harbor",
  "Three Pools Mirroring the Moon",
  "Leifeng Pagoda at Sunset",
  "Evening Bell at Nanping",
  "Orioles Singing in the Willows",
];
const EN = new Map(HANGZHOU_SCENES.map((x, i) => [x.id, names[i]]));
const PHASE_NAMES = ["朝", "昼", "暮", "夜"];
const WISH_KEY = "west-lake-ten-wish-v1";
const BOAT_SESSION_KEY = "west-lake-room-current-seat-v1";
const PHASE_TEXT = ["晨景", "昼景", "暮景", "夜景"];
function chime(id, state, ref, mute) {
  if (mute || !["evening-bell", "willow-shore"].includes(id)) return;
  try {
    if (!ref.current || ref.current.state === "closed")
      ref.current = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = ref.current;
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    const bell = id === "evening-bell";
    for (let j = 0; j < (bell ? 5 : 3); j++) {
      const o = ctx.createOscillator(),
        env = ctx.createGain();
      const start = ctx.currentTime + (bell ? 0 : j * 0.09);
      const end = start + (bell ? 3.6 - j * 0.28 : 0.13);
      o.frequency.value = bell ? [177, 238, 379, 540, 718][j] : [1780, 2190, 1820][j];
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(bell ? 0.056 / (j + 1) : 0.038, start + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(env);
      if (!bell && ctx.createStereoPanner) {
        const stereo = ctx.createStereoPanner();
        stereo.pan.value = state.findSide === "left" ? -0.84 : 0.84;
        env.connect(stereo);
        stereo.connect(ctx.destination);
      } else env.connect(ctx.destination);
      o.start(start);
      o.stop(end);
    }
  } catch {}
}
function localValue(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
export default function Hangzhou({ en, still, mute, low, onMute, onClose, onLanguage }) {
  const [play, setPlay] = useState(null),
    [status, setStatus] = useState("loading"),
    [seals, setSeals] = useState(() => hangzhouSealIds(localValue(HANGZHOU_SEALS_KEY)));
  const [phase, setPhase] = useState(null),
    [wish, setWish] = useState("");
  const [listenUntil, setListenUntil] = useState(0),
    [photo, setPhoto] = useState("");
  const lakeRef = useRef(null);
  const [keepsakes, saveKeepsakes] = useState(() =>
    readSouvenirs(localValue(HANGZHOU_SOUVENIR_KEY)),
  );
  function remember(next) {
    saveKeepsakes(next);
    try {
      localStorage.setItem(HANGZHOU_SOUVENIR_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }
  const audio = useRef(null),
    gate = useRef(null),
    latest = useRef(null),
    header = useRef(null);
  const [boat, setBoat] = useState(null),
    [boatMessage, setBoatMessage] = useState(""),
    [boatBusy, setBoatBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [invite, setInvite] = useState(""),
    [copied, setCopied] = useState(false);
  const currentBoat = useRef(null),
    boatLock = useRef(null),
    active = useRef(true);
  function acceptBoatSnapshot(code, snap) {
    const now = currentBoat.current;
    if (!snap?.role || !now || now.code !== code || snap.revision < (now.snapshot?.revision ?? -1))
      return;
    const changed = now.snapshot?.revision !== snap.revision;
    if (!changed) return;
    const next = { ...now, snapshot: snap };
    currentBoat.current = next;
    setBoat(next);
    if (snap.swapPending || snap.resetPending || snap.participants === 1) setExpanded(true);
    else if (
      now.snapshot?.participants !== snap.participants ||
      now.snapshot?.swapPending ||
      now.snapshot?.resetPending
    )
      setExpanded(false);
    if (!snap.complete && now.snapshot?.complete) setPhoto("");
    if (latest.current?.id === "three-pools" && snap.mode !== "dragon") {
      const synced = syncThreePoolsPlay(latest.current, snap);
      latest.current = synced;
      setPlay(synced);
    }
  }
  async function boatAction(action) {
    const v = currentBoat.current;
    if (!v || boatLock.current === v.member) return;
    const mutates = action !== "poll";
    if (mutates) {
      boatLock.current = v.member;
      setBoatBusy(true);
    }
    try {
      const { snapshot, error } = await requestHangzhouRoom({
        code: v.code,
        member: v.member,
        action,
        design: action === "lamp" ? keepsakes.lamp || defaultLamp : undefined,
        revision: v.snapshot?.revision,
      });
      if (!active.current) return;
      if (currentBoat.current?.member !== v.member) {
        // The player may have returned to the lake before join responded.
        if (action === "join" && snapshot?.role) {
          requestHangzhouRoom({
            code: v.code,
            member: v.member,
            action: "leave",
            revision: snapshot.revision,
          }).catch(() => {});
        }
        return;
      }
      acceptBoatSnapshot(v.code, snapshot);
      if (!error && mutates) setBoatMessage("");
      else if (action !== "poll" || error === "missing_room" || error === "not_joined")
        setBoatMessage(error || "unavailable");
    } catch {
      if (active.current && action !== "poll") setBoatMessage("unavailable");
    } finally {
      if (mutates && boatLock.current === v.member) {
        boatLock.current = null;
        if (active.current) setBoatBusy(false);
      }
    }
  }
  function openBoat(knownCode, dragon = false) {
    const c = knownCode || (dragon ? "d-" : "") + createHangzhouRoomCode();
    if (!/^(?:d-)?[0-9a-f]{32}$/.test(c)) return;
    if (dragon || isDragonCode(c)) setStatus("loading");
    let member = createHangzhouMember();
    try {
      const saved = JSON.parse(sessionStorage.getItem(BOAT_SESSION_KEY) || "null");
      if (saved?.code === c && /^[0-9a-f]{32}$/.test(saved.member) && saved.member !== c)
        member = saved.member;
      sessionStorage.setItem(BOAT_SESSION_KEY, JSON.stringify({ code: c, member }));
    } catch {}
    const initial = { code: c, member, snapshot: null };
    currentBoat.current = initial;
    setBoat(initial);
    setDragonPhoto("");
    setExpanded(false);
    setPhoto("");
    setCopied(false);
    setBoatMessage("");
    const u = new URL(location.href);
    u.hash = "";
    u.searchParams.set(HANGZHOU_ROOM_QUERY, c);
    setInvite(u.href);
    history.replaceState(null, "", u);
    boatAction("join");
  }
  function stopBoat() {
    const v = currentBoat.current;
    currentBoat.current = null;
    setBoat(null);
    setInvite("");
    setBoatMessage("");
    try {
      sessionStorage.removeItem(BOAT_SESSION_KEY);
    } catch {}
    if (v?.snapshot?.role)
      requestHangzhouRoom({
        code: v.code,
        member: v.member,
        action: "leave",
        revision: v.snapshot.revision,
      }).catch(() => {});
    const u = new URL(location.href);
    if (u.searchParams.has(HANGZHOU_ROOM_QUERY)) {
      u.searchParams.delete(HANGZHOU_ROOM_QUERY);
      history.replaceState(null, "", u);
    }
  }
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(invite);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  const followInvitation = useEffectEvent((code) => {
    start("three-pools");
    openBoat(code);
  });
  const pollRoom = useEffectEvent(() => boatAction("poll"));
  useEffect(() => {
    active.current = true;
    const code = new URLSearchParams(location.search).get(HANGZHOU_ROOM_QUERY);
    // Join after the initial render so that a discarded mount cannot
    // claim a seat or send a second join request.
    const frame =
      code && /^(?:d-)?[0-9a-f]{32}$/.test(code)
        ? requestAnimationFrame(() => followInvitation(code))
        : null;
    return () => {
      active.current = false;
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    if (!boat?.snapshot?.role) return;
    const id = setInterval(() => {
      if (document.visibilityState !== "hidden") pollRoom();
    }, 1600);
    return () => clearInterval(id);
  }, [boat?.code, boat?.snapshot?.role]);
  useEffect(() => {
    return () => {
      const ctx = audio.current;
      audio.current = null;
      if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
    };
  }, []);
  useEffect(() => {
    if (!listenUntil) return;
    const id = window.setTimeout(() => setListenUntil(0), Math.max(0, listenUntil - Date.now()));
    return () => clearTimeout(id);
  }, [listenUntil]);
  useEffect(() => {
    header.current?.focus();
  }, [play?.id]);
  const ui = (z, e) => (en ? e : z);
  const [silent, setSilent] = useState(mute);
  function start(id, quiet = silent) {
    setSilent(quiet);
    const p = westLakePhase();
    setPhase(p);
    setStatus("loading");
    setWish("");
    if (id === "evening-bell") {
      try {
        setWish(localStorage.getItem(WISH_KEY) || "");
      } catch {}
    }
    setPhoto("");
    setListenUntil(0);
    const s = initHangzhouPlay(id, {
      phase: PHASE_NAMES[p],
      snow: id === "broken-bridge",
      findSide: Math.random() < 0.5 ? "left" : "right",
    });
    latest.current = s;
    setPlay(s);
  }
  function leave() {
    stopBoat();
    latest.current = null;
    setPlay(null);
    setListenUntil(0);
    setPhoto("");
    setDragonPhoto("");
  }
  function click(id) {
    if (
      currentBoat.current &&
      latest.current?.id === "three-pools" &&
      ["row", "lamp", "reset"].includes(id)
    ) {
      boatAction(id);
      return;
    }
    if (status !== "ready" || !latest.current || (id === "settle" && listenUntil)) return;
    const now = performance.now();
    if (gate.current?.id === id && now - gate.current.at < 145) return;
    gate.current = { id, at: now };
    const current = latest.current;
    const next = applyHangzhouAction(current, id === "wish" ? { id, value: wish } : id);
    latest.current = next;
    setPlay(next);
    if (id === "listen") {
      chime(current.id, current, audio, silent);
      if (current.id === "evening-bell") setListenUntil(Date.now() + 2500);
    }
    if (id === "reset") setPhoto("");
    if (next.complete && !current.complete) {
      if (
        current.id === "three-pools" &&
        currentBoat.current?.snapshot?.complete &&
        !currentBoat.current.snapshot.framed
      )
        boatAction("frame");
      if (id === "capture" || id === "print") {
        const image = lakeRef.current?.capture();
        if (image) setPhoto(image);
      }
      setSeals((prev) => {
        const n = recordHangzhouSeal(prev, next);
        try {
          localStorage.setItem(HANGZHOU_SEALS_KEY, JSON.stringify(n));
        } catch {}
        return n;
      });
      if (next.view.wish) {
        try {
          localStorage.setItem(WISH_KEY, next.view.wish);
        } catch {}
      }
    }
  }
  function changePhase(n) {
    if (!play || !latest.current || phase === n) return;
    setPhase(n);
    const next = { ...latest.current, phase: PHASE_NAMES[n] };
    latest.current = next;
    setPlay(next);
  }

  const metadata = play && sceneById.get(play.id);
  const view = play?.view ?? {};
  const controls = play
    ? hangzhouControls(play).filter((x) => {
        if (!boat || play.id !== "three-pools") return true;
        const b = boat.snapshot;
        if (!b || b.mode === "dragon" || b.moored) return false;
        if (x.id === "row") return b.participants === 2 && b.role === "row";
        if (x.id === "lamp") return b.participants === 2 && b.role === "lamp";
        if (x.id === "reset") return false;
        return b.complete;
      })
    : [];
  const dragon = Boolean(boat && isDragonCode(boat.code));
  const dragonSnapshot = dragon ? boat.snapshot : null;
  const duo = boat && !dragon ? boat.snapshot : null;
  const [dragonPhoto, setDragonPhoto] = useState("");

  const activity = play
    ? {
        ...view,
        id: play.id,
        findSide: play.findSide,
        dragon,
        dragonLeg: dragonSnapshot?.leg ?? 0,
        occupied: dragonSnapshot?.occupied ?? 0,
        prepared: dragonSnapshot?.prepared ?? 0,
        design: boat?.snapshot?.lamp ? boat.snapshot.design || defaultLamp : keepsakes.lamp,
      }
    : null;
  return (
    <>
      <Lake
        join={(dragon) => {
          start("three-pools", mute);
          openBoat(null, dragon);
        }}
        earn={(id) =>
          setSeals((prev) => {
            const next = hangzhouSealIds([...prev, id]);
            try {
              localStorage.setItem(HANGZHOU_SEALS_KEY, JSON.stringify(next));
            } catch {}
            return next;
          })
        }
        phaseChanged={changePhase}
        activity={activity}
        lakeRef={lakeRef}
        onReady={setStatus}
        onFail={setStatus}
        onMute={onMute}
        onLanguage={onLanguage}
        close={onClose}
        {...{ still, mute, en, names, seals, low, keepsakes, remember }}
      />
      {play && (
        <section
          className="hz-shell poolUI hz-in-scene"
          aria-label={ui("杭州西湖十景", "Ten Scenes of West Lake")}
        >
          <header className="hz-top">
            <button onClick={play ? leave : onClose}>
              {play ? ui("回到湖边", "Resume walk") : ui("返回九站", "Back to nine stops")}
            </button>
            <button
              onClick={() => {
                setSilent(!silent);
                onMute(!silent);
                if (!silent) audio.current?.suspend().catch(() => {});
              }}
            >
              {silent ? ui("开声音", "Sound on") : ui("静音", "Mute")}
            </button>
            {onLanguage && <button aria-label={ui("切换英文", "Switch to Chinese")} onClick={() => onLanguage(!en)}>{en ? "中" : "EN"}</button>}
            <span className="hz-count">
              {ui("十景手账", "Scene journal")} · {seals.length}/10
            </span>
          </header>
          {play ? (
            <>
              <div className="hz-place">
                <p>
                  {en && play.id === "three-pools" ? "Xiaoyingzhou · West Lake" : metadata.district} · {ui(PHASE_TEXT[phase], "Playtime view")}{" "}
                </p>
                <h2 tabIndex={-1} ref={header}>
                  {ui(metadata.title, EN.get(play.id))}
                </h2>
              </div>
              {status !== "ready" && (
                <div className="hz-load" role="status">
                  {status === "loading" ? (
                    ui("正在准备湖景…", "Preparing the lake…")
                  ) : (
                    <>
                      <p>
                        {ui(
                          "没能载入湖景，进度已保留。",
                          "Could not load the lake. Your progress is safe.",
                        )}
                      </p>
                      <button onClick={() => lakeRef.current?.recover()}>
                        {ui("重试", "Retry")}
                      </button>
                    </>
                  )}
                </div>
              )}
              <div className="hz-tray">
                <div className="hz-feed" aria-live="polite">
                  {!boat && (
                    <p>
                      {play.feedback}
                      {play.id === "three-pools" && view.lamp && activity.design
                        ? " · " + wishes[activity.design.wish][0] + "字灯"
                        : ""}
                    </p>
                  )}
                  {play.complete && <strong>{ui("印记 · " + play.reward, "Scene seal earned")}</strong>}
                  {play.complete && !photo && (
                    <button
                      disabled={status !== "ready"}
                      onClick={() => setPhoto(lakeRef.current?.capture() || "")}
                    >
                      {ui("拍本景明信片", "Take a postcard")}
                    </button>
                  )}
                  {photo && (
                    <a
                      className="hz-postcard"
                      href={photo}
                      download={metadata.title + "-年到万家.jpg"}
                    >
                      {ui("保存本景明信片", "Save postcard")}
                    </a>
                  )}
                  {play.id === "three-pools" && !boat && !play.complete && (
                    <p>
                      <button disabled={status !== "ready"} onClick={() => openBoat()}>
                        {ui("邀请同游 · 双人分工", "Invite a friend · Two-player co-op")}
                      </button>
                      <button disabled={status !== "ready"} onClick={() => openBoat(null, true)}>
                        {ui("组队乘龙舟 · 2–4 人", "Dragon boat · 2–4 players")}
                      </button>
                    </p>
                  )}
                  {play.id === "three-pools" && boat && (
                    <div className="hz-boat">
                      <div className="lakeCrew">
                        <p>
                          {boatMessage ? hangzhouRoomMessage(boatMessage, en) :
                            (dragon && dragonSnapshot?.role
                              ? ui(`龙舟 ${dragonSnapshot.participants}/4 · ${DRAGON_ROLES[dragonSnapshot.role - 1]} · ${dragonSnapshot.leg}/3 段 · ${DRAGON_WAYPOINTS[dragonSnapshot.leg]}`, `Dragon boat ${dragonSnapshot.participants}/4 · ${["Drum","Port","Starboard","Steer"][dragonSnapshot.role - 1]} · Leg ${dragonSnapshot.leg}/3 · ${["Depart the island","Circle the stone pagodas","Reach the turn","Look back at the island"][dragonSnapshot.leg]}`)
                              : !duo
                                ? ui("正在连接同游房间…", "Connecting to room…")
                                : duo.participants < 2
                                  ? ui("等同伴加入，再一起游湖。", "Waiting for your partner to join.")
                                  : ui(`同游 2/2 · ${duo.role === "row" ? "划桨" : "挂灯"} · ${duo.strokes}/3 桨${duo.moored ? " · 已靠岸" : duo.lamp ? " · " + wishes[activity.design?.wish ?? 0][0] + "字灯" : duo.course < 0 ? " · 左航" : duo.course > 0 ? " · 右航" : ""}`, `Together 2/2 · ${duo.role === "row" ? "Row" : "Hang the lantern"} · ${duo.strokes}/3 strokes${duo.moored ? " · Moored" : duo.lamp ? " · Lantern lit" : duo.course < 0 ? " · Port" : duo.course > 0 ? " · Starboard" : ""}`))}
                        </p>
                        <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                          {expanded ? ui("收起","Close") : ui("同游设置","Room settings")}
                        </button>
                      </div>
                      {expanded && (
                        <>
                          {invite && (
                            <div className="hz-invite">
                              <input
                                aria-label={ui("同游链接", "Invite link")}
                                value={invite}
                                readOnly
                                onFocus={(e) => e.target.select()}
                              />
                              <button onClick={copyInvite}>{copied ? ui("已复制","Copied") : ui("复制邀请","Copy invite")}</button>
                            </div>
                          )}
                          {!dragon && boat.snapshot?.participants === 2 && (
                            <>
                              <button
                                disabled={boatBusy || boat.snapshot.swapRequestedByMe}
                                onClick={() => boatAction("swap")}
                              >
                                {boat.snapshot.swapPending ? ui("确认换位","Confirm role swap") : ui("邀请换位","Switch roles")}
                              </button>
                              <button
                                disabled={boatBusy || boat.snapshot.resetRequestedByMe}
                                onClick={() => boatAction("reset")}
                              >
                                {boat.snapshot.resetPending ? ui("确认重玩","Confirm restart") : ui("邀请重玩","Request restart")}
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => {
                              stopBoat();
                              start("three-pools");
                            }}
                          >
                            {ui("退出同游", "Leave room")}
                          </button>
                        </>
                      )}
                      {duo?.participants === 2 && duo.role === "row" && duo.strokes < 3 && (
                        <>
                          <button
                            disabled={boatBusy || duo.course === -1}
                            onClick={() => boatAction("port")}
                          >
                            {ui("向左调舵", "Steer left")}
                          </button>
                          <button
                            disabled={boatBusy || duo.course === 1}
                            onClick={() => boatAction("starboard")}
                          >
                            {ui("向右调舵", "Steer right")}
                          </button>
                        </>
                      )}
                      {duo?.framed && !play.complete && !duo.moored && (
                        <p>{ui("同伴已取景，可记录三塔，保存自己的同游照。", "Your partner framed the view. Capture the three pagodas and save your own photo.")}</p>
                      )}
                      {duo?.complete && duo.role === "row" && (
                        <button disabled={boatBusy} onClick={() => boatAction("moor")}>
                          {duo.moored ? ui("回观景位","Return to the view") : ui("靠岸看岛","Moor at the shore")}
                        </button>
                      )}
                      {duo?.lamp && !duo.moored && !duo.framed && !play.complete && (
                        <small>
                          {play.stage === 4 && view.lens === 1
                            ? ui("可记录三塔，分享取景。","Capture the pagodas and share the view.")
                            : ui("转向三塔与倒影同框，记录同游照。","Turn to frame the three pagodas and their reflections.")}
                        </small>
                      )}
                      {dragon && dragonSnapshot?.role && (
                        <>
                          <p>
                            {dragonSnapshot.complete
                              ? ui("全队抵达，可拍下回望湖景。","All aboard have arrived; take a photo looking back.")
                              : dragonSnapshot.participants < 2
                                ? ui("等至少一位同伴上船。每一段都由当前队员一起推进。","Wait for at least one partner. Everyone contributes to each leg.")
                                : ui(`本段准备 ${dragonSnapshot.readyCount}/${dragonSnapshot.participants}`, `Ready ${dragonSnapshot.readyCount}/${dragonSnapshot.participants}`)}
                          </p>
                          {dragonSnapshot.complete ? (
                            <button
                              disabled={status !== "ready"}
                              onClick={() => setDragonPhoto(lakeRef.current?.capture() || "")}
                            >
                              {ui("拍龙舟纪念照", "Take a dragon boat photo")}
                            </button>
                          ) : (
                            <button
                              disabled={
                                status !== "ready" ||
                                boatBusy ||
                                dragonSnapshot.readyByMe ||
                                dragonSnapshot.participants < 2
                              }
                              onClick={() => boatAction("paddle")}
                            >
                              {
                                (en ? ["Beat the drum", "Port oar ready", "Starboard oar ready", "Helm ready"] : ["应鼓发令", "左桨就位", "右桨就位", "稳舵就位"])[
                                  dragonSnapshot.role - 1
                                ]
                              }
                            </button>
                          )}
                          {dragonPhoto && (
                            <a
                              className="hz-postcard"
                              href={dragonPhoto}
                              download="西湖龙舟同游.jpg"
                            >
                              {ui("保存龙舟纪念照", "Save dragon boat photo")}
                            </a>
                          )}
                        </>
                      )}
                      {!boat.snapshot?.role && (
                        <button disabled={boatBusy} onClick={() => boatAction("join")}>
                          {ui("重试加入", "Retry joining")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {controls.some((x) => x.id === "wish") && (
                  <label className="hz-wish">
                    <span>写给新一年的一句话</span>
                    <input
                      maxLength={70}
                      value={wish}
                      onChange={(e) => setWish(e.target.value)}
                      placeholder="只保存在本机"
                    />
                  </label>
                )}

                <div className="hz-controls">
                  {controls.map((x) => (
                    <button
                      disabled={
                        status !== "ready" || boatBusy || (x.id === "settle" && !!listenUntil)
                      }
                      key={x.id}
                      onClick={() => click(x.id)}
                    >
                      {en && play.id === "three-pools" ? ({"row":"Row once","lamp":"Hang the lantern","lens:0":"Face the island","lens:1":"Pagodas and reflections","lens:2":"Face away","capture":"Capture the pagodas","reset":"Replay scene"}[x.id] || x.label) : x.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </section>
      )}
    </>
  );
}
