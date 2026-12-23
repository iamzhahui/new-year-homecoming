import { useEffect, useRef, useState } from "react";
import {
  ring,
  locations,
  ports,
  landing,
  island,
  dist,
} from "./lake-route.mjs";
import { HANGZHOU_SCENES } from "./hangzhou-play.mjs";
import "./lake.css";
export default function Lake({
  low,
  pools,capture,onReady,onFail,onMute,
  paused,
  still,
  mute,
  en,
  close,
  start,
  names,
  seals,
}) {
  const [message, talk] = useState("");
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => talk(""), 4500);
      return () => clearTimeout(timer);
    }
  }, [message]);
  useEffect(()=>{
   const a=api.current
   a.pools=pools
   if(!pools)return
   a.shown=()=>{onReady("ready");a.shown=null}
   capture.current=()=>a.snapshot?.()
   return ()=>{a.shown=null;capture.current=null}
  },[pools,capture,onReady])
  const canvas = useRef(),
    api = useRef({}),
    [state, update] = useState(null),
    [map, show] = useState(false),
    [silent, set] = useState(mute),
    [error, fail] = useState("");
  useEffect(() => {
    api.current.paused = paused;
    api.current.mute = silent;
  }, [paused, silent]);
  useEffect(() => {
    const controller = new AbortController();
    import("./lake-engine")
      .then(({ explore }) =>
        explore(canvas.current, api.current, controller.signal, update, still, low),
      )
      .catch((e) => {
        if (!controller.signal.aborted) {fail(String(e));onFail("unavailable")}
      });
    return () => controller.abort();
  }, [still, low]);
  useEffect(()=>set(mute),[mute])
  const tr = (z, e) => (en ? e : z),
    title = (i) => (en ? names[i] : HANGZHOU_SCENES[i].title);
  const { p, yaw, local, port, boat, close: near, goal, shade } = state || {};
  const onIsland = p && dist(p, island) < 17;
  const chart = (
    <svg viewBox="-180 -125 370 295">
      <polygon
        points={ring.map((a) => a.join(",")).join(" ")}
        fill="#558388"
        stroke="#ffe1ae"
        strokeWidth="4"
      />
      <circle cx="-28" cy="61" r="18" fill="#a2ae84" />
      {ports.map(([x, y], i) => (
        <path
          key={i}
          d={"M" + x + " " + y + "L" + landing(i).join(" ")}
          stroke="white"
          strokeWidth="6"
        />
      ))}
      {locations.map(([x, y], i) => (
        <g key={i}>
          <circle
            cx={x}
            cy={y}
            r={map ? 10 : 6}
            fill={seals.includes(HANGZHOU_SCENES[i].id) ? "#f5c958" : "#ae3924"}
          />
          {map && (
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fill="white"
              fontSize="14"
            >
              {i + 1}
            </text>
          )}
        </g>
      ))}
      {p && (
        <path
          transform={
            "translate(" +
            p.join(" ") +
            ") rotate(" +
            (yaw * 180) / Math.PI +
            ")"
          }
          d="M0 -18L12 12L0 7L-12 12Z"
          fill="#fff"
          stroke="#163835"
          strokeWidth="3"
        />
      )}
    </svg>
  );
  return (
    <div className={pools?"lakeview inPools":"lakeview"} hidden={paused}>
      <canvas ref={canvas} />
      <div className="lakebar">
        <button onClick={close}>‹ {tr("九站", "Atlas")}</button>
        <button disabled={!state} onClick={() => show(!map)}>
          {map ? tr("收起", "Close") : tr("西湖十景", "West Lake")} ·{" "}
          {seals.length}/10
        </button>
        <button onClick={() => {onMute(!silent);set(!silent)}}>
          {silent ? tr("开声音", "Sound on") : tr("静音", "Mute")}
        </button>
        <button
          onClick={() => {
            const a = document.createElement("a");
            a.download = "西湖.png";
            a.href = canvas.current.toDataURL();
            a.click();
          }}
        >
          {tr("拍照", "Photo")}
        </button>
      </div>
      {!state ? (
        <div className="lakeMsg">
          {error || tr("正在铺开西湖画卷…", "Arriving at West Lake…")}
        </div>
      ) : (
        <>
          {map ? (
            <div className="lakeChart">
              {chart}
              <div>
                {locations.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      api.current.guide(i);
                      show(false);
                    }}
                  >
                    {i + 1}　{title(i)}
                    {seals.includes(HANGZHOU_SCENES[i].id) ? " ✓" : ""}
                  </button>
                ))}
              </div>
              <small>
                {tr(
                  "选景后沿途前行，按方向键接管。三潭印月需在码头换船。",
                  "Follow a route or steer to take over. Board at the pier for Three Pools.",
                )}
              </small>
            </div>
          ) : (
            <button className="lakeMini" onClick={() => show(true)}>
              {chart}
              <small>
                {
                  (en
                    ? ["Dawn", "Day", "Sunset", "Night"]
                    : ["朝阳", "白昼", "晚霞", "夜晚"])[shade]
                }{" "}
                · {boat ? tr("舟上", "Afloat") : tr("步行", "Walking")}
              </small>
            </button>
          )}
          {message && (
            <div className="greeting" role="status">
              {message}
            </div>
          )}
          {!map && (
            <>
              <div className="lakeMsg">
                {goal !== null ? (
                  <button onClick={() => api.current.stop()}>
                    {tr("停下", "Stop")} · {title(goal)}
                  </button>
                ) : (
                  <>
                    {local >= 0 && !boat && (
                      <button
                        onClick={() =>
                          talk(
                            [
                              tr(
                                "茶娘 · 新年安好！平湖秋月的码头能去小瀛洲。",
                                "Tea host · Sail from Autumn Moon to the island.",
                              ),
                              tr(
                                "书生 · 过了断桥，沿白堤向西就是孤山。",
                                "Scholar · Cross the bridge and head west to Solitary Hill.",
                              ),
                              tr(
                                "提灯人 · 南屏的钟声，过了雷峰塔就听得见啦。",
                                "Lantern bearer · Find the bell past Leifeng Pagoda.",
                              ),
                            ][local % 3],
                          )
                        }
                      >
                        {tr("拜年", "Greet")}
                      </button>
                    )}
                    {port >= 0 && (
                      <button onClick={() => api.current.board()}>
                        {boat ? tr("靠岸", "Land") : tr("登船", "Board")}
                      </button>
                    )}
                    {near >= 0 && (
                      <button
                        onClick={() => start(HANGZHOU_SCENES[near].id, silent)}
                      >
                        {title(near)} ›
                      </button>
                    )}
                    {boat && (
                      <button
                        onClick={() =>
                          api.current.guide(
                            onIsland || dist(p, island) < 33 ? 1 : 6,
                          )
                        }
                      >
                        {dist(p, island) < 33
                          ? tr("返回白堤", "Bai Pier")
                          : tr("划向三潭", "Three Pools")}
                      </button>
                    )}
                    {near < 0 && port < 0 && !boat && local < 0 && (
                      <small>
                        {tr(
                          "拖动环顾 · WASD 行走 · 点小地图寻路",
                          "Drag to look · WASD · Map for routes",
                        )}
                      </small>
                    )}
                  </>
                )}
              </div>
              <div className="lakeKeys">
                {[
                  ["ArrowLeft", "↶"],
                  ["KeyA", "←"],
                  ["KeyW", "↑"],
                  ["KeyS", "↓"],
                  ["KeyD", "→"],
                  ["ArrowRight", "↷"],
                ].map(([code, s]) => (
                  <button
                    key={code}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      api.current.keys.add(code);
                    }}
                    onLostPointerCapture={() => api.current.keys.delete(code)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
