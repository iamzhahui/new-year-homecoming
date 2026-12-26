"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  PawPrint,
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
import { Joystick, Panel, Peak, ViewSwitch } from "./Controls.jsx";
import { start } from "./engine.mjs";
import { byId, distance, homeStops, spawn } from "./valley.mjs";
import { lights } from "./solar.mjs";
import { groom } from "./stable.mjs";
import { emptyBook, readBook, journalKey, updateBook } from "./journal.mjs";
import Hands from "./Hands.jsx";
import { pack, playDog } from "./dogs.mjs";
import { feedLamb, searches } from "./flock.mjs";
import PostRide from "./PostRide.jsx";
import SkiGame from "./SkiGame.jsx";
import Inn from "./Inn.jsx";
import Snow from "./Snow.jsx";
import { catching } from "./riverside.mjs";
import { tracks } from "./tracks.mjs";
import { lanterns } from "./lanterns.mjs";
import { packing } from "./baskets.mjs";
import { baking } from "./bakery.mjs";
import { Journal, PhotoStation } from "./Journal.jsx";
import "./hemu.css";

const startView = { pos: spawn.pos, yaw: spawn.yaw, near: "stop", track: [], time: "", phase: "day" };
const iconOf = { live: Clock3, day: Sun, night: Moon, dawn: Sunrise, dusk: Sunset };
const cn = (s) => s.split("|")[0];
const en = (s) => s.split("|")[1] || cn(s);

function preference(mute, low, still) {
  return { light: "live", mute, volume: 0.52, low, still, flakes: true, fireworks: true, firstPerson: false };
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
  const toggleView = useCallback(() => {
    setPrefs((p) => ({ ...p, firstPerson: !p.firstPerson }));
  }, []);
  const viewSwitch = <ViewSwitch first={prefs.firstPerson} toggle={toggleView} tr={tr} />;
  const [book, setBook] = useState(emptyBook);
  const [percent, progress] = useState(0);
  const [entered, enter] = useState(false);
  const [failure, fail] = useState(null),
    [retry, restart] = useState(0);
  const search = status.search;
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
    api.current.endTrail();
    close();
    if (status.near === id) return interact(id);
    if (jump) api.current.jump(id);
    else api.current.guide([id]);
  }
  function meet(i) {
    api.current.jump(searches[i].place);
    select(i);
    open("dog");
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
    if (type === "lamb") {
      api.current.halt();
      select(id);
      open("lamb");
    }
    if (type === "returned") {
      const saved = bookRef.current.lambs;
      save(null, { lambs: [...new Set([...saved, id])] });
      note(
        cn(searches[id].name) + "到家啦，去马厩旁看它吧！|" + en(searches[id].name) + " is home by the stables!",
      );
    }
    if (type === "dog") {
      api.current.halt();
      select(id);
      open("dog");
    }
    if (type === "map") showMap();
    if (type === "interact") interact(id);
    if (type === "lost") {
      clearTimeout(messageTimer.current);
      say("");
      open(null);
      fail("画面连接已断开|The view was interrupted");
    }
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
      data = retry ? bookRef.current : readBook(localStorage);
    } catch {
      data = emptyBook();
    }
    bookRef.current = data;
    start(canvas.current, ac.signal, view, receive, init(), progress)
      .then((game) => {
        if (ac.signal.aborted || !game) return;
        setBook(data);
        api.current = game;
        // Activity controllers belong to the previous WebGL scene after a restart.
        open(null);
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
    if (!ready || failure || entered) return;
    const timer = setTimeout(() => enter(true), prefs.still ? 0 : 1240);
    return () => clearTimeout(timer);
  }, [ready, failure, entered, prefs.still]);
  useEffect(() => {
    if (!ready) return;
    api.current?.set({
      ...prefs,
      paused: !!panel,
      parcels: book.parcels,
      lambs: book.lambs,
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
      {(!entered || failure) && (
        <div
          className={"hem-loading" + (ready && !failure ? " hem-arrival" : "")}
          onPointerDown={() => {
            if (ready && !failure) enter(true);
          }}
        >
          <div className="hem-opening">
            <div className="hem-location">
              <Peak />
              {tr("新疆  ·  阿勒泰|Altay  ·  Xinjiang")}
            </div>
            <h2>{tr("雪落禾木|Snow over Hemu")}</h2>
            {failure ? (
              <>
                <p>{tr(failure)}</p>
                <button
                  className="hem-red"
                  onClick={() => {
                    loaded(false);
                    fail(null);
                    progress(0);
                    enter(false);
                    restart(retry + 1);
                  }}
                >
                  {tr("重新进入|Retry")}
                </button>
              </>
            ) : (
              <div
                className="hem-road"
                role="progressbar"
                aria-label={tr("进入禾木|Entering Hemu")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
              >
                <i style={{ transform: "scaleX(" + percent / 100 + ")" }} />
                <span>
                  {tr(
                    ready
                      ? "奶盖来接你啦|Welcome to the village"
                      : percent >= 69
                        ? "点亮木屋的灯|Lighting the cabins"
                        : "沿着雪道进村|Following the snow trail",
                  )}
                </span>
                <span>{percent}%</span>
              </div>
            )}
          </div>
        </div>
      )}
      {ready && entered && !failure && !panel && (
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
                <span className="hem-prefix">{tr("禾木|Hemu")} · </span>
                <span>{tr(near?.name || "雪径|Snow trail")}</span>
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
            {search ? (
              <>
                <button onClick={() => api.current.endTrail()} aria-label={tr("结束寻羊|Leave search")}>
                  <X />
                  {tr("结束寻羊|Leave search")}
                </button>
                <button
                  onClick={() =>
                    status.guide ? api.current.halt() : search.ready ? open("lamb") : api.current.catchUp()
                  }
                >
                  <PawPrint />
                  {tr(
                    status.guide
                      ? "停下|Pause"
                      : search.ready
                        ? "喂小羊|Feed"
                        : search.back
                          ? "一起回家|Walk home"
                          : "跟上它|Catch up",
                  )}
                  <small>{search.metres} m</small>
                </button>
              </>
            ) : status.guide ? (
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
            {!search && status.dog != null && !status.guide && (
              <button
                className="hem-dog"
                onClick={() => {
                  select(status.dog);
                  open("dog");
                }}
              >
                <PawPrint />
                {tr(pack[status.dog].name)}
                <small>F</small>
              </button>
            )}
            {status.ride && (
              <button onClick={() => api.current.dismount()}>
                <Flag />
                {tr("下马|Dismount")}
              </button>
            )}
          </div>
          {viewSwitch}
          <Joystick {...{ api, tr }} />
          {search && (
            <div className="hem-interact">
              <span>
                {tr(pack[search.i].name)} ·{" "}
                {tr(search.back ? "把小羊送回马厩旁|Walk to the stables" : searches[search.i].where)}
              </span>
              {search.ready && (
                <button
                  className="hem-red"
                  onClick={() => {
                    select(search.i);
                    open("lamb");
                  }}
                >
                  <kbd>E</kbd>
                  {tr("递一把干草|Offer hay")}
                  <ChevronRight />
                </button>
              )}
            </div>
          )}
          {!search && !status.guide && near && (
            <div className="hem-interact">
              <span>{tr(near.host)}</span>
              <button className="hem-red" onClick={() => interact(near.id)}>
                <kbd>E</kbd>
                {tr(near.action)}
                <ChevronRight />
              </button>
            </div>
          )}
          {!search && !toast && (
            <div className="hem-help">
              {[
                status.phase === "night" && prefs.fireworks && !prefs.still
                  ? tr("点天空放烟花|Tap sky for fireworks")
                  : tr("点地面或 WASD 移动|Tap or WASD to move"),
                !prefs.still && !status.ride && tr("点树枝打落雪|Tap snowy branches"),
                tr("拖动环顾|Drag to look"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
          )}
        </>
      )}
      {panel && !failure && (
        <div
          className="hem-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          {panel === "lamb" && search && (
            <Hands
              game={feedLamb}
              mode={search.i}
              {...{ api, tr, close }}
              action={() => {
                close();
                api.current.bringHome();
              }}
            />
          )}
          {panel === "dog" && (
            <Hands
              game={playDog}
              mode={focus}
              {...{ api, tr, book, save, close }}
              action={(follow, name) => {
                if (follow === "search") {
                  api.current.findLamb(name);
                  close();
                  return;
                }
                note(
                  follow
                    ? cn(name) + "跟上来啦！|" + en(name) + " is walking with you"
                    : cn(name) + "回去等你了|" + en(name) + " is heading home",
                );
                close();
              }}
            />
          )}
          {panel === "map" && (
            <TrailMap
              meet={meet}
              lambs={book.lambs}
              setup={setup}
              {...{ tr, status, close, go }}
              initial={focus || hint.id}
              done={book.done}
            />
          )}
          {(panel === "stop" || panel === "slope") && (
            <SkiGame {...{ tr, api, save, book, close, viewSwitch }} fur={panel === "slope"} />
          )}
          {(panel === "bridge" || panel === "birch") && (
            <Hands game={panel === "bridge" ? catching : tracks} {...{ tr, api, save, close, book }} />
          )}
          {panel === "east" && <Hands game={lanterns} {...{ tr, api, save, close }} />}
          {panel === "oven" && <Hands game={baking} {...{ tr, api, save, close }} />}
          {panel === "hut" && <Hands game={packing} {...{ tr, api, save, close }} />}
          {panel === "book" && <Journal {...{ tr, book, close, showMap, meet }} />}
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
          {panel === "snow" && <Snow {...{ tr, book, save, api, close, note, viewSwitch }} />}
          {panel === "inn" && <Inn {...{ tr, book, save, api, close, note }} />}
          {["stable", "ridgeRoute", "postRoute"].includes(panel) && (
            <Hands
              game={groom}
              mode={panel}
              {...{ api, book, tr, close }}
              action={(kind, i, c) => (kind === "post" ? post(i, c) : mount(i, c, kind === "ride"))}
            />
          )}
          {panel === "post" && <PostRide {...{ api, book, tr, save, close, viewSwitch }} />}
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
                  ["fireworks", "雪夜烟花|Night fireworks"],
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
              {!prefs.still && (
                <p>
                  {tr(
                    "步行时点近处树枝，用雪球打落积雪。雪夜里轻点天空，还能放烟花。|Tap a nearby branch on foot to throw a snowball. Tap the night sky for fireworks.",
                  )}
                </p>
              )}
              <p>
                {tr(
                  "WASD 行走，方向键转身，E 互动，F 摸狗，M 打开地图，V 切换第一和第三视角。|WASD to walk, arrows to turn, E to interact, F for dogs, M for map, V to switch view.",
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
