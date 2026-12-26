import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CirclePause,
  Flag,
  MountainSnow,
  RotateCcw,
  Smartphone,
  X,
} from "lucide-react";
import Hands from "./Hands.jsx";
import { skiRack } from "./skis.mjs";
import { courses, isBetter } from "./course.mjs";
import { clamp } from "./valley.mjs";

function History({ run, id, tr, previous }) {
  const c = courses[id];
  const poly = (trace) => trace.map(([d, x]) => [8 + (d / c.length) * 284, 40 + x * 2.8].join(",")).join(" ");
  return (
    <div className="hem-history">
      <svg viewBox="0 0 300 81" aria-label={tr("滑雪轨迹|Ski tracks")}>
        <path d="M8 40H292" fill="none" stroke="#899db0" strokeDasharray="3 4" />
        {run.gates.map((g) => (
          <circle
            key={g.d}
            cx={8 + (g.d / c.length) * 284}
            cy={40 + g.x * 2.8}
            r="4.7"
            fill={g.hit ? "#2b8072" : "#bb5733"}
            stroke="#fff5e3"
            strokeWidth="1.5"
          />
        ))}
        {previous?.trace && (
          <polyline
            fill="none"
            stroke="#db9c48"
            strokeWidth="1.5"
            strokeDasharray="2 2"
            points={poly(previous.trace)}
          />
        )}
        <polyline
          fill="none"
          stroke="#173f54"
          strokeWidth="2.1"
          strokeLinejoin="round"
          points={poly(run.result.trace)}
        />
      </svg>
      <small>
        {tr("本次雪印|Your line")}
        {previous && tr(" · 金线是此前最佳| · Gold is your previous best")}
      </small>
    </div>
  );
}

function TouchKey({ session, action, label, children, className = "" }) {
  function end() {
    session.current?.hold(action, false);
  }
  return (
    <button
      className={className}
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        session.current?.hold(action, true);
      }}
      onLostPointerCapture={end}
      onPointerCancel={end}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") session.current?.hold(action, true);
      }}
      onKeyUp={end}
      onBlur={end}
    >
      {children}
    </button>
  );
}

function Run({ api, tr, initial, previous, complete, back, exit, again, viewSwitch }) {
  const { id, assist } = initial,
    c = courses[id];
  const session = useRef(null);
  const [run, update] = useState(null);
  const [error, fail] = useState(false);
  const [motion, changeMotion] = useState("off");
  const [tilt, setTilt] = useState(null);
  const device = useRef(null);
  const [paused, pause] = useState(false);
  const saved = useRef(false);
  const [trace, toggleTrace] = useState(false);
  const pointer = useRef(null);
  useEffect(() => {
    const game = api.current;
    if (!game) return;
    let active = true;
    game
      .startSki(id, assist, previous?.trace, (data) => {
        if (!active) return;
        update(data);
        pause(!!session.current?.input.paused);
      })
      .then((value) => {
        if (active) session.current = value;
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
      game.stopSki();
      session.current = null;
      device.current?.abort();
    };
  }, [api, id, assist, previous]);
  useEffect(() => {
    if (!run?.result || saved.current) return;
    saved.current = true;
    complete(id, run.result);
  }, [id, run, complete]);

  function touchOnly() {
    device.current?.abort();
    if (session.current) session.current.input.tilt = 0;
    changeMotion("off");
    setTilt(null);
  }
  async function calibrate() {
    touchOnly();
    const orientation = window.DeviceOrientationEvent;
    if (!orientation || !window.isSecureContext) {
      changeMotion("unavailable");
      return;
    }
    const controller = new AbortController();
    device.current = controller;
    try {
      if (
        typeof orientation.requestPermission === "function" &&
        (await orientation.requestPermission()) !== "granted"
      ) {
        changeMotion("unavailable");
        return;
      }
      if (controller.signal.aborted) return;
      changeMotion("waiting");
      let neutral = null,
        oldAngle;
      const timeout = setTimeout(() => {
        if (neutral === null && !controller.signal.aborted) {
          controller.abort();
          changeMotion("unavailable");
        }
      }, 2400);
      controller.signal.addEventListener("abort", () => clearTimeout(timeout), { once: true });
      window.addEventListener(
        "deviceorientation",
        (e) => {
          if (!session.current || e.gamma == null || e.beta == null) return;
          const angle = window.screen.orientation?.angle ?? window.orientation ?? 0;
          const reading =
            angle === 90 ? e.beta : angle === 270 || angle === -90 ? -e.beta : angle === 180 ? -e.gamma : e.gamma;
          if (neutral === null || oldAngle !== angle) {
            neutral = reading;
            oldAngle = angle;
            changeMotion("on");
            clearTimeout(timeout);
          }
          const diff = reading - neutral;
          const steering = clamp((Math.sign(diff) * Math.max(0, Math.abs(diff) - 2)) / 17, -1, 1);
          session.current.input.tilt = steering;
          setTilt(Math.round(steering * 10));
        },
        { signal: controller.signal },
      );
    } catch {
      changeMotion("unavailable");
    }
  }
  function setPause(on) {
    const game = session.current;
    if (!game) return;
    pointer.current = null;
    game.clear();
    game.input.paused = on;
    pause(on);
  }
  if (error || run?.phase === "finish" || paused || run?.phase === "rest") {
    const end = run?.phase === "finish";
    const choice = error
      ? "雪道暂未载入|Course unavailable"
      : end
        ? "冲过终点|Finished!"
        : paused
          ? "停一停|Paused"
          : "滑进松雪了|Deep powder";
    return (
      <div className="hem-immersive hem-ski-rest">
        <div className="hem-scene-top">
          <button onClick={exit}>
            <ArrowLeft />
            {tr("回雪村|Village")}
          </button>
          <b>{tr(c.name)}</b>
        </div>
        {!end && !error && viewSwitch}
        <div className="hem-cue">
          {end && trace && <History {...{ run, id, tr, previous }} />}
          <div className="hem-line">
            {tr(choice)}
            {end && (
              <>
                　{run.points}/{run.gates.length} {tr("门|gates")}　{tr("最长连过|Streak")} {run.bestCombo}　
                {run.result.time}s
              </>
            )}
          </div>
          <div className="hem-action-row">
            {end && (
              <button onClick={() => toggleTrace(!trace)} aria-pressed={trace}>
                {tr(trace ? "收起雪印|Hide tracks" : "看雪印|Tracks")}
              </button>
            )}
            {id !== "fur" && <button onClick={back}>{tr("换雪道|Change course")}</button>}
            <button aria-pressed={end || error} onClick={again}>
              <RotateCcw />
              {tr(error ? "重试|Retry" : end ? "再滑一趟|Again" : "回起点|Restart")}
            </button>
            {!end && !error && (
              <button
                aria-pressed="true"
                onClick={() => {
                  session.current?.recover();
                  setPause(false);
                }}
              >
                {tr("继续滑|Resume")}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
  if (!run) return <div className="hem-toast">{tr("上山中…|Heading up…")}</div>;
  const climb = run.phase === "climb",
    ready = run.phase === "ready";
  const next = run.gate?.x - run.x;
  const left = next < -c.space,
    right = next > c.space;
  const percent = 100 * (climb ? 1 - run.d / c.length : run.d / c.length);
  const label = climb
    ? tr("上坡抓雪|Climb")
    : run.notice > 0
      ? tr(run.feedback === "hit" ? "穿门成功|Through!" : "下一道再试|Try the next one")
      : !run.gate
        ? tr("滑向终点|Finish")
        : tr(left ? "向左|Left" : right ? "向右|Right" : "保持方向|Straight");
  const toggle = () => session.current?.assist(!run.assist);
  function steer(e) {
    const p = pointer.current,
      game = session.current;
    if (!game || !p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (p.phase === "ready") {
      if (dy < -28) game.launch();
    } else if (p.phase === "climb") {
      if (p.y - e.clientY > 19) {
        game.push();
        game.input.dragPole = true;
      }
    } else {
      const width = clamp(e.currentTarget.clientWidth * 0.178, 48, 115);
      game.input.steer = clamp(dx / width, -1, 1);
      game.input.dragBrake = dy > 38;
      p.x = clamp(p.x, e.clientX - width, e.clientX + width);
    }
  }
  function release(e) {
    if (pointer.current?.id !== e.pointerId) return;
    pointer.current = null;
    if (session.current) Object.assign(session.current.input, { steer: 0, dragBrake: false, dragPole: false });
  }
  return (
    <div className="hem-run">
      <div
        className="hem-surface"
        onPointerDown={(e) => {
          if (e.button !== 0 || pointer.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY, phase: run.phase };
        }}
        onPointerMove={steer}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      />
      <div className="hem-race-status">
        <strong>{tr(c.name)}</strong>
        <span>
          {climb ? Math.round(run.d) + " m" : run.points + " / " + run.gates.length + " " + tr("门|gates")}
        </span>
        <div>
          <i style={{ width: percent + "%" }} />
        </div>
      </div>
      <div className="hem-race-tools">
        {!climb && (
          <button onClick={toggle} aria-pressed={run.assist}>
            {run.assist && <Check />}
            {tr("辅助|Assist")}
          </button>
        )}
        <button onClick={() => setPause(true)} aria-label={tr("暂停|Pause")}>
          <CirclePause />
        </button>
        <button onClick={exit} aria-label={tr("回雪村|Leave")}>
          <X />
        </button>
      </div>
      {viewSwitch}
      {ready ? (
        <div className="hem-cue">
          <div className="hem-line">
            {tr(
              motion === "waiting"
                ? "自然握好手机，稍等一下|Hold your phone naturally"
                : motion === "unavailable"
                  ? "未获取到体感数据，可用拖动或方向键|Tilt unavailable. Drag or use arrow keys."
                  : motion === "on"
                    ? "上滑出发，左右倾斜穿旗|Swipe up to start. Tilt to steer."
                    : "上滑出发，左右拖动穿旗，下拉刹车|Swipe up to launch. Drag to steer, pull down to brake.",
            )}
          </div>
          <div className="hem-action-row">
            <button onClick={calibrate}>
              <Smartphone />
              {tr(motion === "on" ? "重新校准|Recalibrate" : "体感校准|Calibrate")}
            </button>
            {motion === "on" && <button onClick={touchOnly}>{tr("改用触控|Use touch")}</button>}
            <button aria-pressed="true" onClick={() => session.current?.launch()}>
              <Flag />
              {tr("出发|Start")}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="hem-next">
            {left && !climb && <ArrowLeft />}
            {label}
            {right && !climb && <ArrowRight />}
            {!climb && <small>{Math.round(run.v * 3.6)} km/h</small>}
          </div>
          {climb ? (
            <div className="hem-ascend">
              <p>
                {tr("上推撑杖，松手后毛皮就会抓住雪面|Push up and hold to climb. The grain grips when you stop.")}
              </p>
              <TouchKey {...{ session }} action="pole" label={tr("撑杖|Push")}>
                <MountainSnow />
                {tr("按住撑杖 · W|Hold to climb · W")}
              </TouchKey>
            </div>
          ) : (
            <div className="hem-ski-pad">
              <TouchKey session={session} action="left" label={tr("左转|Left")}>
                <ArrowLeft /> A
              </TouchKey>
              <TouchKey session={session} action="brake" label={tr("刹车|Brake")}>
                {tr("刹车|Brake")} S
              </TouchKey>
              <TouchKey session={session} action="right" label={tr("右转|Right")}>
                D <ArrowRight />
              </TouchKey>
            </div>
          )}
        </>
      )}
      {motion === "on" && (
        <div className="hem-tilt">
          <i style={{ left: 50 + tilt * 4.5 + "%" }} />
        </div>
      )}
    </div>
  );
}

export default function SkiGame({ tr, api, fur, save, book, close, viewSwitch }) {
  const [mode, set] = useState(null);
  function begin(id, assist) {
    set({ id, assist, previous: book.best[id], key: 0 });
  }
  function again() {
    set((old) => ({ ...old, key: old.key + 1, previous: book.best[old.id] }));
  }
  function complete(id, result) {
    const best = isBetter(result, book.best[id]) ? { ...book.best, [id]: result } : book.best;
    save(id === "fur" ? "slope" : "stop", { best }, "ski");
  }
  if (mode)
    return (
      <Run
        key={mode.key}
        {...{ tr, api, complete, again, viewSwitch }}
        previous={mode.previous}
        initial={mode}
        exit={close}
        back={() => set(null)}
      />
    );
  return <Hands game={skiRack} action={begin} mode={fur} {...{ api, tr, close, book }} />;
}
