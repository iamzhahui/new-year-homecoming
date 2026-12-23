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
import { Panel } from "./Controls.jsx";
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

function Run({ api, tr, initial, previous, complete, back, exit, again }) {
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
  useEffect(() => {
    const game = api.current;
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
  if (error)
    return (
      <Panel title={tr("雪道暂未载入|Course unavailable")} tr={tr} close={back}>
        <button className="hem-red" onClick={again}>
          {tr("再试一次|Retry")}
        </button>
      </Panel>
    );
  if (!run) return <div className="hem-toast">{tr("上山中…|Heading up…")}</div>;
  function setPause(on) {
    session.current.clear();
    session.current.input.paused = on;
    pause(on);
  }
  if (run.phase === "finish")
    return (
      <Panel title={tr("滑回来了！|You made it!")} tag={tr(c.name)} tr={tr} close={exit}>
        <div className="hem-figures">
          <div>
            <b>
              {run.points}/{run.gates.length}
            </b>
            {tr("穿门|Gates")}
          </div>
          <div>
            <b>{run.bestCombo}</b>
            {tr("最长连过|Streak")}
          </div>
          <div>
            <b>{run.result.time}s</b>
            {tr("用时|Time")}
          </div>
        </div>
        <History {...{ run, id, tr, previous }} />
        <p>{tr("团圆章已收好。可以回客栈织羊纹缎带了。|Seal saved. Head to the inn to weave a ram ribbon.")}</p>
        <div className="hem-row">
          <button className="hem-plain" onClick={again}>
            <RotateCcw />
            {tr("再滑一趟|Again")}
          </button>
          <button className="hem-red" onClick={exit}>
            {tr("回雪村|Village")}
          </button>
        </div>
        {id !== "fur" && (
          <button className="hem-link" onClick={back}>
            {tr("换条雪道|Change course")}
          </button>
        )}
      </Panel>
    );
  if (paused || run.phase === "rest")
    return (
      <Panel title={tr(paused ? "停一停|Taking a break" : "滑进松雪了|Deep powder")} tr={tr} close={exit}>
        <p>
          {tr(
            paused
              ? "雪板已经停稳。|Your skis are still."
              : "回到边旗内，接着滑就好。|Get back inside the flags to resume.",
          )}
        </p>
        <button
          className="hem-red"
          onClick={() => {
            session.current.recover();
            setPause(false);
          }}
        >
          {tr("继续滑|Resume")}
        </button>
        <div className="hem-row">
          <button className="hem-plain" onClick={again}>
            {tr("回起点|Restart")}
          </button>
          <button className="hem-plain" onClick={exit}>
            {tr("回雪村|Village")}
          </button>
        </div>
      </Panel>
    );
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
  const toggle = () => session.current.assist(!run.assist);
  return (
    <div className="hem-run">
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
      {ready ? (
        <div className="hem-start-run hem-paper">
          <h3>
            {tr(
              id === "fur" ? "翻过坡顶，顺毛滑下|Glide with the grain" : "从两旗之间滑过|Ski between the flags",
            )}
          </h3>
          <p>
            {tr(
              "左右转向，按住中间刹车。也可以开辅助，轻松看山。|Steer left and right. Hold the centre brake, or use assist to enjoy the view.",
            )}
          </p>
          <div className="hem-row">
            <button className="hem-plain" onClick={calibrate}>
              <Smartphone />
              {tr(motion === "on" ? "重新校准|Recalibrate" : "体感校准|Calibrate")}
            </button>
            <button className="hem-red" onClick={() => session.current.launch()}>
              <Flag />
              {tr("出发|Start")}
            </button>
          </div>
          {motion === "waiting" && <small>{tr("请按自然姿势握好手机|Hold your phone naturally")}</small>}
          {motion === "on" && (
            <button className="hem-link" onClick={touchOnly}>
              {tr("体感已开启 · 切回触控|Tilt on · Use touch")}
            </button>
          )}
          {motion === "unavailable" && (
            <small>{tr("没有获得姿态数据，继续用触控或方向键。|No tilt data. Use touch or arrow keys.")}</small>
          )}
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
                {tr(
                  "按住撑杖向上走，松手就能稳稳停在雪坡上。|Hold to climb. The grain keeps you from sliding back.",
                )}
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

export default function SkiGame({ tr, api, fur, save, book, close }) {
  const [mode, set] = useState(null);
  const [assist, toggle] = useState(false);
  function begin(id) {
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
        {...{ tr, api, complete, again }}
        previous={mode.previous}
        initial={mode}
        exit={close}
        back={() => set(null)}
      />
    );
  return (
    <Panel
      title={tr(fur ? "山腰毛皮雪板|Fur skis" : "吉克普林雪场|Jikepulin")}
      tag={tr(fur ? "雪板师傅 · 巴图|Batu · ski maker" : "老村站 · 乘接驳车出村|Shuttle from the village")}
      {...{ tr, close }}
    >
      <p>
        {tr(
          fur
            ? "在阿勒泰，毛皮雪板顺毛滑得快，逆毛能抓雪。来走上这段缓坡，再穿旗滑回来。|Fur skis glide one way and grip the other. Climb the slope and ski back through the flags."
            : "沿松林慢慢滑，或试试更紧的连续弯。雪场在村外，两条都是游戏雪道。|Take it slowly through the trees or try tighter turns. These fictional runs are outside the village.",
        )}
      </p>
      {(fur ? ["fur"] : ["pine", "ribbon"]).map((id) => (
        <button key={id} className="hem-course" onClick={() => begin(id)}>
          <MountainSnow />
          <strong>{tr(courses[id].name)}</strong>
          <span>
            {courses[id].length} m · {courses[id].targets.length}
            {tr(" 门| gates")}
          </span>
          <ArrowRight />
        </button>
      ))}
      <button className="hem-plain" aria-pressed={assist} onClick={() => toggle(!assist)}>
        {assist && <Check />}
        {tr(assist ? "辅助已开 · 自动寻门|Assist on · Auto steering" : "开启辅助慢滑|Enable gentle assist")}
      </button>
      <small>
        {tr(
          "触控、键盘或体感均可，不限时，随时能回村。|Touch, keys or tilt. No time limit. Return at any point.",
        )}
      </small>
    </Panel>
  );
}
