"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Clock3,
  Compass,
  Flag,
  Map as MapIcon,
  Moon,
  Settings2,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import TrailMap, { Atlas } from "./TrailMap.jsx";
import { Joystick, Panel, Peak, Swatches } from "./Controls.jsx";
import { start } from "./engine.mjs";
import { byId, distance, homeStops, spawn } from "./valley.mjs";
import { lights } from "./solar.mjs";
import { horseColours } from "./figures.mjs";
import { emptyBook, readBook, journalKey, updateBook } from "./journal.mjs";
import PostRide from "./PostRide.jsx";
import SkiGame from "./SkiGame.jsx";
import Inn from "./Inn.jsx";
import Snow from "./Snow.jsx";
import { Observe, MatchLights, Bake, Pack } from "./VillageGames.jsx";
import { Journal, PhotoStation } from "./Journal.jsx";
import "./hemu.css";

const startView = { pos: spawn.pos, yaw: spawn.yaw, near: "stop", track: [], time: "", phase: "day" };
const iconOf = { live: Clock3, day: Sun, night: Moon, dawn: Sunrise, dusk: Sunset };
const cn = (s) => s.split("|")[0];
const en = (s) => s.split("|")[1] || cn(s);

function Stable({ tr, book, mount, post, close, plan }) {
  const [pick, horse] = useState(book.horse?.index ?? 0);
  const [colour, blanket] = useState(book.horse?.blanket ?? 0);
  return (
    <Panel title={tr("挑一匹马|Choose a horse")} tag={tr(byId.stable.host)} {...{ tr, close }}>
      <p>
        {tr(
          plan === "postRoute"
            ? "带上三份礼物，沿两座桥绕村一圈。|Carry three gifts across the bridges."
            : byId.stable.hint,
        )}
      </p>
      <div className="hem-options">
        {horseColours.map(([name, c], i) => (
          <button key={i} aria-pressed={pick === i} onClick={() => horse(i)}>
            <i style={{ background: "#" + c.toString(16) }} />
            {tr(name)}
          </button>
        ))}
      </div>
      <h3>{tr("挂一块新春鞍毯|Pick a saddle blanket")}</h3>
      <Swatches tr={tr} value={colour} change={blanket} />
      {plan !== "postRoute" && (
        <div className="hem-row">
          <button onClick={() => mount(pick, colour, false)} className="hem-plain">
            {tr("自由骑行|Free ride")}
          </button>
          <button onClick={() => mount(pick, colour, true)} className="hem-red">
            {tr("跟队上哈登|Ride to Haden")} <ChevronRight />
          </button>
        </div>
      )}
      {plan !== "ridgeRoute" && (
        <button className="hem-post-start" onClick={() => post(pick, colour)}>
          <span>{tr("马拉爬犁送年礼|Sleigh deliveries")}</span>
          <small>{tr("过两座桥 · 访三户人家|Two bridges · Three homes")}</small>
          <ChevronRight />
        </button>
      )}
    </Panel>
  );
}

function preference(mute, low, still) {
  return { light: "live", mute, volume: 0.52, low, still, flakes: true };
}
export default function Hemu({
  tr: translate,
  close: leave,
  mute = false,
  low = false,
  still = false,
  onMute,
  onReward,
}) {
  const canvas = useRef(null),
    api = useRef(null),
    bookRef = useRef(emptyBook()),
    messageTimer = useRef(null);
  const [english, language] = useState(() => translate?.("中|EN") === "EN");
  const tr = english ? en : cn;
  const [status, view] = useState(startView),
    [ready, loaded] = useState(false);
  const [panel, open] = useState(null),
    [toast, say] = useState(""),
    [focus, select] = useState(null);
  const [prefs, setPrefs] = useState(() => preference(mute, low, still));
  const [book, setBook] = useState(emptyBook);
  const [failure, fail] = useState(null),
    [retry, restart] = useState(0);
  const near = byId[status.near],
    dest = byId[status.destination],
    Light = iconOf[status.phase];
  const hint =
    dest ||
    (status.ride && status.near !== "haden"
      ? byId.haden
      : !book.stamps.length && !status.ride
        ? byId.stable
        : !book.gift
          ? byId.inn
          : byId.snow);

  const note = useCallback((text) => {
    clearTimeout(messageTimer.current);
    say(text);
    messageTimer.current = setTimeout(() => say(""), 3400);
  }, []);
  function save(id, patch = {}, stamp) {
    const old = bookRef.current;
    const next = updateBook(old, id, patch, stamp);
    bookRef.current = next;
    setBook(next);
    try {
      localStorage.setItem(journalKey, JSON.stringify(next));
    } catch {
      note("当前只在本次游玩中保留进度|Progress is available for this session only");
    }
    if ((stamp && !old.stamps.includes(stamp)) || patch.gift) {
      onReward?.({ station: "hemu", stamps: next.stamps, gift: next.gift });
    }
  }
  function setting(changes) {
    if ("mute" in changes) onMute?.(changes.mute);
    setPrefs((p) => ({ ...p, ...changes }));
  }
  function interact(id) {
    if (!id) return;
    api.current.halt();
    if (id === "pass") {
      save("pass");
      api.current.guide(["haden"]);
      note("沿蹄印上哈登，过弯后向下看|Follow the tracks. Look down after the bend");
      return;
    }
    open(id);
  }
  function close() {
    open(null);
  }
  function showMap(id = null) {
    select(id);
    open("map");
  }
  function setup(mode) {
    api.current.halt();
    api.current.jump("stable");
    open(mode === "ride" ? "ridgeRoute" : "postRoute");
  }
  function go(id, jump) {
    close();
    if (status.near === id) return interact(id);
    if (jump) api.current.jump(id);
    else api.current.guide([id]);
  }
  function post(index, blanket) {
    save("stable", { horse: { index, blanket } });
    open("post");
  }
  function mount(index, blanket, auto) {
    api.current.mount(index, blanket, auto);
    save("stable", { horse: { index, blanket } });
    note(
      auto
        ? "过禾木桥，沿长坡上哈登 · 随时可以自己骑|Cross the bridge to Haden · Steer to take over"
        : "用摇杆或 WASD 骑行，沿蹄印过桥|Use the stick or WASD to ride across the bridge",
    );
    close();
  }
  const receive = useEffectEvent((type, id) => {
    if (type === "map") showMap();
    if (type === "interact") interact(id);
    if (type === "lost") fail("画面连接已断开|The view was interrupted");
    if (type === "blocked") note("这条路走不通，试试旁边的雪径|Try the nearby path");
    if (type === "ridge") {
      save("pass");
      note("再拐一个弯，整片村子就在脚下了|Around this bend the village comes into view");
    }
    if (type === "ride") {
      save("haden", {}, "valley");
      note("骑马上哈登 · 收下禾木团圆章|Haden on horseback · Hemu seal earned");
    }
    if (type === "arrive" && id !== "haden") note(byId[id].name);
  });
  const init = useEffectEvent(() => prefs);
  useEffect(() => {
    const ac = new AbortController();
    let data;
    try {
      data = readBook(localStorage);
    } catch {
      data = emptyBook();
    }
    start(canvas.current, ac.signal, view, receive, init())
      .then((game) => {
        if (ac.signal.aborted || !game) return;
        bookRef.current = data;
        setBook(data);
        api.current = game;
        loaded(true);
      })
      .catch((e) => {
        if (!ac.signal.aborted) {
          console.error("Hemu", e);
          fail("雪村暂未载入，请重试|Couldn't load Hemu. Try again.");
        }
      });
    return () => {
      clearTimeout(messageTimer.current);
      ac.abort();
      api.current = null;
    };
  }, [retry]);
  useEffect(() => {
    if (!ready) return;
    api.current?.set({
      ...prefs,
      paused: !!panel,
      parcels: book.parcels,
      snowman: book.snowman,
      lit: book.done.includes("east"),
    });
  }, [ready, panel, prefs, book]);
  useEffect(() => {
    if (!panel) return;
    function escape(e) {
      if (e.key === "Escape") open(null);
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [panel]);

  function download() {
    const a = document.createElement("a");
    a.href = api.current.shot();
    a.download = "禾木-" + (status.near || "雪村") + "-" + status.phase + ".jpg";
    a.click();
    api.current.cue("bell");
    note("已拍下眼前的雪村|Photo captured");
  }
  return (
    <div className={"hem-world" + (english ? " hem-en" : "") + (prefs.still ? " hem-still" : "")}>
      <canvas key={retry} ref={canvas} className="hem-view" aria-label={tr("阿勒泰禾木雪村|Hemu snow village")} />
      {(!ready || failure) && (
        <div className="hem-loading">
          <Peak />
          <h2>{tr(failure || "雪落禾木|Snow over Hemu")}</h2>
          {failure ? (
            <button
              className="hem-red"
              onClick={() => {
                loaded(false);
                fail(null);
                restart(retry + 1);
              }}
            >
              {tr("重新进入|Retry")}
            </button>
          ) : (
            <i />
          )}
        </div>
      )}
      {ready && !failure && !panel && (
        <>
          <div className="hem-place">
            {leave && (
              <button className="hem-exit" onClick={leave} aria-label={tr("返回九站|Back to China")}>
                <ArrowLeft />
              </button>
            )}
            <Peak />
            <div>
              <strong>
                {tr("禾木|Hemu")}
                <span> · {tr(near?.name || "雪径|Snow trail")}</span>
              </strong>
              <button onClick={() => open("light")}>
                <Light size={14} />
                {status.time}　{tr(prefs.light === "live" ? "北京时间|Beijing" : "观景回放|Replay")}
                <ChevronRight size={12} />
              </button>
            </div>
          </div>
          <div className="hem-tools">
            <button aria-label={tr("手账|Journal")} title={tr("手账|Journal")} onClick={() => open("book")}>
              <BookOpen />
              {book.stamps.length > 0 && <i />}
            </button>
            <button aria-label={tr("拍照|Photo")} title={tr("拍照|Photo")} onClick={download}>
              <Camera />
            </button>
            <button aria-label={tr("设置|Settings")} title={tr("设置|Settings")} onClick={() => open("settings")}>
              <Settings2 />
            </button>
          </div>
          <button className="hem-map-toggle" aria-label={tr("雪村地图|Valley map")} onClick={() => showMap()}>
            <div>
              <Atlas status={status} selected={hint.id} tr={tr} mini />
            </div>
            <span>
              <MapIcon size={14} />
              {tr("地图|Map")}
            </span>
          </button>
          <div className="hem-way">
            {status.guide ? (
              <button onClick={() => api.current.halt()}>
                <X />
                {tr("停止带路|Stop")}
                {dest && " · " + tr(dest.name)}
              </button>
            ) : hint.id !== status.near ? (
              <button
                onClick={() =>
                  api.current.guide(status.near === "haden" && hint.id === "inn" ? homeStops : [hint.id])
                }
              >
                <Compass />
                {tr("去|To ")}
                {tr(hint.name)}
                <small>{Math.round(distance(status.pos, hint.pos))} m</small>
                <ChevronRight />
              </button>
            ) : null}
            {status.ride && (
              <button onClick={() => api.current.dismount()}>
                <Flag />
                {tr("下马|Dismount")}
              </button>
            )}
          </div>
          <Joystick {...{ api, tr }} />
          {!status.guide && near && (
            <div className="hem-interact">
              <span>{tr(near.host)}</span>
              <button className="hem-red" onClick={() => interact(near.id)}>
                <kbd>E</kbd>
                {tr(near.action)}
                <ChevronRight />
              </button>
            </div>
          )}
          {!toast && (
            <div className="hem-help">
              {tr("点地面或 WASD 移动 · 拖动环顾|Click or WASD to walk · Drag to look")}
            </div>
          )}
        </>
      )}
      {panel && (
        <div
          className="hem-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          {panel === "map" && (
            <TrailMap setup={setup} {...{ tr, status, close, go }} initial={focus || hint.id} done={book.done} />
          )}
          {(panel === "stop" || panel === "slope") && (
            <SkiGame tr={tr} api={api} save={save} book={book} fur={panel === "slope"} close={close} />
          )}
          {(panel === "bridge" || panel === "birch") && (
            <Observe id={panel} {...{ tr, api, save, close, book }} />
          )}
          {panel === "east" && <MatchLights {...{ tr, api, save, close }} />}
          {panel === "oven" && <Bake {...{ tr, api, save, close }} />}
          {panel === "hut" && <Pack {...{ tr, api, save, close }} />}
          {panel === "book" && <Journal {...{ tr, book, close, showMap }} />}
          {panel === "haden" && (
            <PhotoStation
              {...{
                api,
                book,
                save,
                tr,
                close,
                note,
                setting,
                prefs,
                status,
                goHome: () => {
                  close();
                  api.current.guide(homeStops);
                },
              }}
            />
          )}
          {panel === "snow" && <Snow {...{ tr, book, save, api, close, note }} />}
          {panel === "inn" && <Inn {...{ tr, book, save, api, close, note }} />}
          {["stable", "ridgeRoute", "postRoute"].includes(panel) && (
            <Stable plan={panel} {...{ tr, book, mount, post, close }} />
          )}
          {panel === "post" && <PostRide {...{ api, book, tr, save, close }} />}
          {panel === "light" && (
            <Panel title={tr("山谷光影|Valley light")} {...{ tr, close }}>
              <p>{tr("跟随禾木当地日照，或选一段光影回看。|Follow Hemu daylight or replay a time of day.")}</p>
              <div className="hem-options">
                {lights.map(([id, label]) => {
                  const Icon = iconOf[id];
                  return (
                    <button
                      key={id}
                      aria-pressed={prefs.light === id}
                      onClick={() => {
                        setting({ light: id });
                        close();
                      }}
                    >
                      <Icon />
                      {tr(label)}
                    </button>
                  );
                })}
              </div>
            </Panel>
          )}
          {panel === "settings" && (
            <Panel title={tr("旅行设置|Travel settings")} {...{ tr, close }}>
              <div className="hem-settings">
                <button onClick={() => setting({ mute: !prefs.mute })}>
                  {prefs.mute ? <VolumeX /> : <Volume2 />}
                  {tr(prefs.mute ? "打开声音|Unmute" : "声音|Sound")}
                </button>
                <input
                  aria-label={tr("音量|Volume")}
                  type="range"
                  value={prefs.volume}
                  min="0"
                  max="1"
                  step=".01"
                  onChange={(e) => setting({ volume: Number(e.target.value), mute: false })}
                />
                {[
                  ["flakes", "飘雪|Snowfall"],
                  ["still", "减少动态|Reduce motion"],
                  ["low", "省电画质|Low graphics"],
                ].map(([key, text]) => (
                  <button key={key} aria-pressed={prefs[key]} onClick={() => setting({ [key]: !prefs[key] })}>
                    {tr(text)}
                    {prefs[key] && <Check />}
                  </button>
                ))}
                <button onClick={() => language(!english)}>{english ? "简体中文" : "English"}</button>
              </div>
              <p>
                {tr(
                  "WASD 行走，左右方向键转身。E 互动，M 打开地图。|WASD to walk, arrows to turn, E to interact, M for map.",
                )}
              </p>
            </Panel>
          )}
        </div>
      )}
      {toast && (
        <div className="hem-toast" role="status">
          <Snowflake />
          {tr(toast)}
        </div>
      )}
    </div>
  );
}
