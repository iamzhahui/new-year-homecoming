import { useEffect, useRef, useState, useImperativeHandle } from "react";
import {
  visitorType,
  ring,
  locations,
  ports,
  landing,
  island,
  dist,
  gardenPaths,
  shops,
  stops,
} from "./lake-route.mjs";
import { HANGZHOU_SCENES } from "./hangzhou-play.mjs";
import { defaultLamp, defaultTea, wishes } from "./lake-craft.mjs";
import { westLines, westStops } from "./lake-west.mjs";
import LakeWorkshop from "./LakeWorkshop";
import "./lake.css";

const shape = (points) => points.map((p) => p.join(",")).join(" ");
const keys = [
  ["ArrowLeft", "↶", "左转"],
  ["KeyA", "←", "左移"],
  ["KeyW", "↑", "前进"],
  ["KeyS", "↓", "后退"],
  ["KeyD", "→", "右移"],
  ["ArrowRight", "↷", "右转"],
];
const greetings = [
  [
    "茶娘 · 过桥往西，湖边有龙井，也有新出炉的桂花糕。",
    "Tea host · Tea and osmanthus cakes await you west of the bridge.",
  ],
  [
    "书生 · 新年好！小瀛洲岛南，三塔就映在湖里。",
    "Scholar · Look south from the island for the three reflections.",
  ],
  [
    "提灯人 · 新春安好！白堤灯铺做的绢灯，能带上船。",
    "Lantern bearer · Bring a lantern from the Bai Causeway workshop.",
  ],
];
const hosts = {
  27: [
    "茶娘 · 刚烫好盏，来选块茶点，坐下一起喝杯龙井。",
    "Tea host · Pick a sweet and join me for Longjing tea.",
  ],
  29: [
    "掌灯人 · 给灯挑个祝字吧，做好就能带去湖心。",
    "Lantern maker · Pick a wish for your lantern and take it out on the lake.",
  ],
  32: [
    "采茶人 · 新年好！循着木栈道走，桥那头就是杨公堤。",
    "Tea grower · The boardwalk takes you back to Yang Causeway.",
  ],
  33: [
    "书生 · 借月洞门框一枝梅，送你满园春意。",
    "Scholar · Frame a plum blossom in the moon gate.",
  ],
};
function Chart({ map, state, seals }) {
  const { p, yaw, route } = state;
  return (
    <svg viewBox="-238 -131 423 302" aria-hidden="true">
      <polygon points={shape(ring)} fill="#3d7475" stroke="#ffda9b" strokeWidth="4" />
      {westLines.map((line, i) => (
        <polyline
          key={"trail" + i}
          points={shape(line)}
          stroke="#99c7ac"
          strokeWidth="4"
          fill="none"
        />
      ))}
      {westStops.map(({ p: [x, y] }, i) => (
        <circle key={"west" + i} cx={x} cy={y} r={map ? 7 : 5} fill="#ffbc69" stroke="#804729" />
      ))}
      <circle cx="-28" cy="61" r="15" stroke="#b4bf8b" fill="none" strokeWidth="5" />
      {gardenPaths.map((path, i) => (
        <polyline key={i} points={shape(path)} stroke="#e5cd93" strokeWidth="2" fill="none" />
      ))}
      {ports.map(([x, y], i) => (
        <path
          key={i}
          d={"M" + x + " " + y + "L" + landing(i).join(" ")}
          stroke="#f3f6d6"
          strokeWidth="5"
        />
      ))}
      {shops.map(([x, y]) => (
        <rect key={x} x={x - 5} y={y - 7} width="9" height="8" fill="#ffc65a" />
      ))}
      {route?.length > 0 && (
        <polyline
          points={shape([p, ...route.map((s) => s.p)])}
          fill="none"
          stroke="#ffcf53"
          strokeWidth="4"
          strokeDasharray="7 5"
        />
      )}
      {locations.map(([x, y], i) => {
        const marked = seals.includes(HANGZHOU_SCENES[i].id);
        return (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r={map ? 10 : 6}
              fill={marked ? "#fad173" : "#a53724"}
              stroke="#f7daa2"
              strokeWidth={map ? 1 : 1.6}
            />
            {map && (
              <text
                x={x}
                y={y + 5}
                textAnchor="middle"
                fill={marked ? "#572b1a" : "#fff9e0"}
                fontWeight="700"
                fontSize="14"
              >
                {i + 1}
              </text>
            )}
          </g>
        );
      })}
      <path
        transform={"translate(" + p.join(" ") + ") rotate(" + (yaw * 180) / Math.PI + ")"}
        d="M0 -18L12 12L0 7L-12 12Z"
        fill="white"
        stroke="#163835"
        strokeWidth="3"
      />
    </svg>
  );
}

export default function Lake({
  low,
  phaseChanged,
  activity,
  lakeRef,
  onReady,
  onFail,
  onMute,
  onLanguage,
  still,
  mute,
  en,
  close,
  join,
  earn,
  names,
  seals,
  keepsakes,
  remember,
}) {
  const canvas = useRef(),
    api = useRef({});
  const [state, update] = useState(null),
    [map, show] = useState(false),
    [order, setOrder] = useState(null);
  const [memories, collect] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("hz-fair-1"));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [outlook, watch] = useState(null);
  const [message, talk] = useState(""),
    [error, fail] = useState(false),
    [attempt, retry] = useState(0);
  const tr = (z, e) => (en ? e : z);
  const title = (i) =>
    i >= 12
      ? en
        ? westStops[i - 12].en
        : westStops[i - 12].name
      : i >= 10
        ? i === 10
          ? tr("湖畔茶寮", "Lakeside Tea")
          : tr("西湖绢灯", "Silk Lanterns")
        : en
          ? names[i]
          : HANGZHOU_SCENES[i].title;
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => talk(""), 4300);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    const a = api.current;
    a.activity = activity || outlook;
    if (!activity) return;
    a.shown = (status) => {
      onReady(status);
      a.shown = null;
    };
    return () => {
      a.shown = null;
    };
  }, [activity, onReady, outlook]);
  const reload = () => {
    update(null);
    fail(false);
    retry((n) => n + 1);
  };
  useImperativeHandle(
    lakeRef,
    () => ({
      capture: () => api.current.snapshot?.(),
      recover() {
        if (!api.current.retryDragon?.()) reload();
        onReady("loading");
      },
    }),
    [onReady],
  );
  useEffect(() => {
    Object.assign(api.current, { mute, keepsakes, map, workshop: order, phaseChanged, seals });
  }, [mute, keepsakes, map, order, phaseChanged, seals]);
  useEffect(() => {
    const a = api.current;
    const controller = new AbortController();
    const unavailable = () => {
      if (controller.signal.aborted) return;
      fail(true);
      onFail("unavailable");
    };
    a.unavailable = unavailable;
    import("./lake-engine")
      .then(({ explore }) => {
        if (!controller.signal.aborted)
          return explore(canvas.current, a, controller.signal, update, still, low);
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          console.error("Lake startup", e);
          unavailable();
        }
      });
    return () => controller.abort();
  }, [still, low, attempt, onFail]);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") {
        show(false);
        setOrder(null);
        watch(null);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const { p, local, port, boat, close: near, goal, shade, shop, west } = state || {};
  const action = en
    ? [
        "Turn to the snow",
        "Focus on reflections",
        "Hang a wish",
        "Wake the lotus",
        "Watch the mist lift",
        "Call the koi",
        "Sail to the towers",
        "Climb the stairs",
        "Ring the bell",
        "Follow the oriole",
      ]
    : [
        "回望残雪",
        "对焦湖光",
        "系上年笺",
        "唤醒荷花",
        "等云开",
        "唤锦鲤",
        "泛舟看三塔",
        "拾级登塔",
        "敲响晚钟",
        "循声寻莺",
      ];
  if (state?.high) action[7] = tr("凭栏望湖", "Lake panorama");
  if (state?.pools) action[6] = tr("船头挂灯", "Light the bow");
  const namesOfCats = en
    ? ["Citrus", "Ink", "Sesame", "Pearl", "Pomelo", "Bean"]
    : ["橘子", "墨点", "芝麻", "珍珠", "柚子", "豆包"];
  const shows = en
    ? ["Play the zither", "Join the dance", "Firecrackers", "Paint a couplet"]
    : ["点一曲古筝", "共舞一曲", "放鞭炮", "挥毫写春联"];
  const count = (items, k) => items.filter((x) => typeof x === "string" && x.startsWith(k)).length;
  function mark(key, name) {
    const next = [...new Set([...memories, key])];
    collect(next);
    try {
      localStorage.setItem("hz-fair-1", JSON.stringify(next));
    } catch {}
    const cats = count(next, "cat"),
      acts = count(next, "act");
    talk(name + " · " + tr("寻猫 ", "Cats ") + cats + "/6 · " + tr("游园 ", "Fair ") + acts + "/4");
    if (next.length === 10 && memories.length < 10) api.current.celebrate();
  }
  function enjoy() {
    if (!api.current.enjoy(near)) return;
    const id = HANGZHOU_SCENES[near].id;
    earn(id);
    const fresh = !seals.includes(id);
    if (fresh && seals.length === 9)
      talk(
        tr("十景齐了 · 去湖边放一场烟花吧", "All ten seals! Set off your fireworks by the lake"),
      );
    else
      talk(
        title(near) +
          " · " +
          (en
            ? fresh
              ? "Seal collected"
              : action[near]
            : [
                "雪消桥脊，白堤似断",
                "一湖天光落入波心",
                "年笺已系，春风有信",
                "一瓣一瓣，花开见莲",
                "云开双峰现",
                "锦鲤游来了",
                "灯映三潭",
                "站在塔台看西湖",
                "钟声过湖，新年安好",
                "黄莺啼处，灯签迎春",
              ][near]) +
          (fresh && !en ? "  ✓" : ""),
      );
  }
  useEffect(() => {
    const a = api.current;
    a.touchScene = (i) => {
      if (i === near && goal === null) enjoy();
    };
    return () => {
      delete a.touchScene;
    };
  });
  const guide = (i) => {
    talk("");
    show(false);
    watch(null);
    if (!api.current.guide?.(i))
      talk(
        tr(
          "请先走回步道或划离岸边，再点一次导览。",
          "Return to a path or open water and try again.",
        ),
      );
  };
  const setSound = () => onMute(!mute);
  const photo = () => {
    const url = api.current.snapshot?.();
    if (!url) return;
    const a = document.createElement("a");
    a.download = outlook ? westStops[outlook.stop].name + ".jpg" : "西湖.jpg";
    a.href = url;
    a.click();
  };
  function finishOrder() {
    const key = order.id === 0 ? "tea" : "lamp";
    const saved = remember({ ...keepsakes, [key]: order.choice });
    setOrder(null);
    const result =
      key === "tea"
        ? tr("茶香入盏 · 新岁安好", "A warm cup for the new year")
        : tr(
            "「" + wishes[order.choice.wish][0] + "」字灯已系好，登船就能看见。",
            "Your lantern is ready. Board to see it.",
          );
    talk(result + (saved ? "" : tr(" · 仅本次游玩有效", " · This visit only")));
  }
  return (
    <div className={activity ? "lakeview inPools" : "lakeview"}>
      <canvas key={attempt} ref={canvas} aria-label={tr("杭州西湖漫游", "West Lake exploration")} />
      <div className="lakebar">
        <button onClick={close}>‹ {tr("九站", "Atlas")}</button>
        <button disabled={!state || !!order || error || !!outlook} onClick={() => show(!map)}>
          {map ? tr("收起", "Close") : tr("西湖十景", "West Lake")} · {seals.length}/10
        </button>
        <button onClick={setSound}>{mute ? tr("开声音", "Sound on") : tr("静音", "Mute")}</button>
        <button disabled={!state || error} onClick={photo}>
          {tr("拍照", "Photo")}
        </button>
        {onLanguage && <button aria-label={tr("切换英文", "Switch to Chinese")} onClick={() => onLanguage(!en)}>{en ? "中" : "EN"}</button>}
      </div>
      {error ? (
        <div role="alert" className="lakeMsg">
          <small>{tr("湖景未能打开", "Lake unavailable")}</small>
          <button onClick={reload}>{tr("重试", "Retry")}</button>
        </div>
      ) : !state ? (
        <div className="lakeMsg">
          <small>{tr("正抵达白堤…", "Arriving at Bai Causeway…")}</small>
        </div>
      ) : (
        !activity && (
          <>
            {map ? (
              <section className="lakeChart" aria-label={tr("环湖导览", "Lake routes")}>
                <header>
                  <strong>{tr("西湖游线", "West Lake")}</strong>
                  <span>
                    {tr("十景印记", "Seals")}　{seals.length} / 10
                  </span>
                </header>
                <Chart map state={state} seals={seals} />
                <div>
                  {stops.map((_, i) => {
                    const done =
                      i >= 12
                        ? false
                        : i >= 10
                          ? keepsakes[i === 10 ? "tea" : "lamp"]
                          : seals.includes(HANGZHOU_SCENES[i].id);
                    return (
                      <button
                        key={i}
                        className={i >= 12 ? "lakeWest" : i >= 10 ? "lakeStop" : ""}
                        onClick={() => guide(i)}
                      >
                        <span aria-hidden="true">
                          {i < 10
                            ? String(i + 1).padStart(2, "0")
                            : i === 10
                              ? "茶"
                              : i === 11
                                ? "灯"
                                : "西"}
                        </span>
                        {title(i)}
                        {done ? " ✓" : ""}
                      </button>
                    );
                  })}
                </div>
                <small>
                  {tr(
                    "点景名带路，拖动可停。柳浪闻莺听筝看扇舞，沿湖找猫，集齐可放烟花。",
                    "Pick a route. Drag to stop. Find cats and visit the Willow Shore fair for fireworks.",
                  )}
                  {" · "}
                  {tr("寻猫", "Cats")} {count(memories, "cat")}/6 · {tr("游园", "Fair")}{" "}
                  {count(memories, "act")}/4
                </small>
              </section>
            ) : outlook ? (
              <div className="lakeWorkshop lakeVista">
                <header>
                  <strong>{title(12 + outlook.stop)}</strong>
                  <button onClick={() => watch(null)}>{tr("继续走", "Walk")}</button>
                </header>
                <p>
                  {tr(
                    westStops[outlook.stop].caption,
                    "Choose a view and take a photo on the western shore.",
                  )}
                </p>
                <button onClick={() => watch({ ...outlook, lens: outlook.lens ? 0 : 1 })}>
                  {outlook.lens ? tr("看近景", "Near") : tr("望远景", "Far")}
                </button>
                <button className="lakePrimary" onClick={photo}>
                  {tr("保存西岸留影", "Save photo")}
                </button>
              </div>
            ) : order ? (
              <LakeWorkshop
                order={order}
                setOrder={setOrder}
                finish={finishOrder}
                close={() => setOrder(null)}
                silent={mute}
                en={en}
                still={still}
              />
            ) : (
              <button
                className="lakeMini"
                aria-label={tr("打开环湖导览", "Open lake map")}
                onClick={() => show(true)}
              >
                <Chart state={state} seals={seals} />
                <small>
                  {
                    (en ? ["Dawn", "Day", "Sunset", "Night"] : ["朝阳", "晴昼", "晚霞", "夜晚"])[
                      shade
                    ]
                  }{" "}
                  · {boat ? tr("舟上", "Afloat") : tr("步行", "Walking")}
                </small>
              </button>
            )}
            {message && !map && !order && (
              <div className="greeting" role="status">
                {message}
              </div>
            )}
            {!map && !order && !outlook && (
              <>
                {goal === null && near >= 0 && !boat && shop < 0 && (
                  <div key={near} className="lakeInscription">
                    <i>{tr("西湖", "湖")}</i>
                    {title(near)}
                  </div>
                )}
                <div className="lakeMsg">
                  {goal !== null ? (
                    <button onClick={() => api.current.stop()}>
                      {boat ? tr("划向", "Sailing to") : tr("前往", "To")} {title(goal)} ·{" "}
                      {tr("停下", "Stop")}
                    </button>
                  ) : (
                    <>
                      {west >= 0 && (
                        <button
                          className="lakePrimary"
                          onClick={() => {
                            talk("");
                            if (west === 0 || west === 2) api.current.splash?.();
                            watch({ id: "west", stop: west, lens: 0 });
                          }}
                        >
                          {title(12 + west)} · {tr(westStops[west].action, "View")}
                        </button>
                      )}
                      {shop >= 0 && !boat && (
                        <button
                          className="lakePrimary"
                          onClick={() => {
                            talk("");
                            setOrder({
                              id: shop,
                              choice:
                                shop === 0
                                  ? keepsakes.tea || defaultTea
                                  : keepsakes.lamp || defaultLamp,
                            });
                          }}
                        >
                          {shop === 0 ? tr("坐下品茶", "Tea") : tr("做绢灯", "Make a lantern")}
                        </button>
                      )}
                      {local >= 0 && !boat && (
                        <button
                          onClick={() => {
                            api.current.greet(local);
                            talk(
                              local < 34
                                ? (hosts[local] ?? greetings[visitorType(local)])[en ? 1 : 0]
                                : tr(
                                    [
                                      "听见筝声了吗？去柳浪闻莺找找看。",
                                      "白堤的橘猫又在桥头晒太阳了！",
                                      "塔前的石阶通到回廊，能望见湖心。",
                                      "带一盏绢灯上船吧，灯会跟着你走。",
                                    ][local % 4],
                                    "Follow the music to the fair on Willow Shore.",
                                  ),
                            );
                          }}
                        >
                          {tr("拜年", "Greet")}
                        </button>
                      )}
                      {port >= 0 && (
                        <button onClick={() => api.current.board()}>
                          {boat ? tr("靠岸", "Land") : tr("登船", "Board")}
                        </button>
                      )}
                      {state.seat >= 0 && (
                        <button onClick={() => api.current.rest()}>
                          {state.sitting ? tr("起身", "Stand") : tr("坐下休息", "Sit")}
                        </button>
                      )}
                      {state.cat >= 0 && (
                        <button
                          onClick={() => {
                            const i = api.current.pet();
                            if (i >= 0) mark("cat" + i, namesOfCats[i]);
                          }}
                        >
                          {tr("摸摸", "Pet ")}
                          {namesOfCats[state.cat]}
                          {memories.includes("cat" + state.cat) ? " ✓" : ""}
                        </button>
                      )}
                      {state.act >= 0 && (
                        <button
                          className="lakePerformance"
                          onClick={() => {
                            if (api.current.perform(state.act))
                              mark("act" + state.act, shows[state.act]);
                          }}
                        >
                          {shows[state.act]}
                          {memories.includes("act" + state.act) ? " ✓" : ""}
                        </button>
                      )}
                      {near >= 0 && shop < 0 && !state.sitting && (
                        <button className="lakePrimary" onClick={enjoy}>
                          {action[near]}
                        </button>
                      )}
                      {near === 6 && !boat && !state.sitting && (
                        <>
                          <button onClick={() => join(false)}>{tr("双人同游", "Pair up")}</button>
                          <button onClick={() => join(true)}>
                            {tr("组队龙舟", "Dragon boat")}
                          </button>
                        </>
                      )}
                      {!still && (memories.length === 10 || seals.length === 10) && (
                        <button
                          onClick={() => {
                            talk("");
                            api.current.celebrate();
                          }}
                        >
                          {tr("放烟花", "Fireworks")}
                        </button>
                      )}
                      {boat && (
                        <button onClick={() => guide(state.pools || dist(p, island) < 33 ? 1 : 6)}>
                          {state.pools || dist(p, island) < 33
                            ? tr("返回白堤", "Bai Pier")
                            : tr("划向三潭", "Three Pools")}
                        </button>
                      )}
                      {state.seat < 0 &&
                        state.cat < 0 &&
                        state.act < 0 &&
                        near < 0 &&
                        port < 0 &&
                        !boat &&
                        local < 0 &&
                        shop < 0 &&
                        west < 0 && (
                          <small>
                            {tr(
                              "拖动环顾 · WASD 行走 · 点小地图寻路",
                              "Drag to look · WASD · Map to explore",
                            )}
                          </small>
                        )}
                    </>
                  )}
                </div>
                <div className="lakeKeys">
                  {keys.map(([code, s, name]) => (
                    <button
                      key={code}
                      aria-label={name}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        api.current.press?.(code);
                      }}
                      onLostPointerCapture={() => api.current.release?.(code)}
                      onPointerCancel={() => api.current.release?.(code, true)}
                      onClick={(e) => {
                        if (e.detail === 0) {
                          api.current.press?.(code);
                          api.current.release?.(code);
                        }
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )
      )}
    </div>
  );
}
