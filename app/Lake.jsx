import { lanternTrail } from "./station-ui/lantern-trail.mjs";
import { TravelStick } from "./station-ui/TravelStick.jsx";
import { travelAction } from "./station-ui/travel-controls.mjs";
import "./station-ui/station-ui.css";
import { useEffect, useRef, useState, useImperativeHandle, useMemo, useId } from "react";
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
import { lamps } from "./lake-regatta.mjs";
import { todayTask } from "./lake-quests.mjs";
import {
  useQuest,
  Tracker,
  Journal,
  Challenge,
  SilkDance,
  Reward,
  nearbyTask,
  Regatta,
} from "./LakeBook";
import { HANGZHOU_SCENES } from "./hangzhou-play.mjs";
import { defaultLamp, defaultTea, wishes } from "./lake-craft.mjs";
import {itinerary} from "./lake-journey.mjs";
import { westLines, westStops } from "./lake-west.mjs";
import LakeWorkshop from "./LakeWorkshop";
import "./lake.css";
import {StationHeader,StationArrival,StationMapSurface,translateStation} from "./station-ui/StationUI.jsx";
import {Navigation,Footprints,X} from "lucide-react";

const shape = (points) => points.map((p) => p.join(",")).join(" ");
const keys = [
  ["ArrowLeft", "↶", "左转", "Turn left"],
  ["KeyA", "←", "左移", "Move left"],
  ["KeyW", "↑", "前进", "Forward"],
  ["KeyS", "↓", "后退", "Back"],
  ["KeyD", "→", "右移", "Move right"],
  ["ArrowRight", "↷", "右转", "Turn right"],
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
function Chart({ map, state, seals, selected, choose, title }) {
  const { p, yaw, route } = state;
  const uid=useId().replaceAll(":","");
  return (
    <svg viewBox="-238 -131 423 302" aria-hidden={!map} role={map?"group":"img"}>
      <defs><linearGradient id={uid+"paper"} x2="0" y2="1"><stop stopColor="#d4e4d9"/><stop offset="1" stopColor="#fbefd1"/></linearGradient><linearGradient id={uid+"lake"} x2="0" y2="1"><stop stopColor="#9dc7c5"/><stop offset="1" stopColor="#68a5af"/></linearGradient><clipPath id={uid+"shore"}><polygon points={shape(ring)}/></clipPath></defs>
      <rect x="-238" y="-131" width="423" height="302" fill={"url(#"+uid+"paper)"}/>
      {map&&<g opacity=".45" stroke="#8da792" fill="none" strokeWidth="1.2">{Array.from({length:6},(_,i)=><path key={i} d={`M-235 ${-105+i*18} Q-210 ${-125+i*18} -190 ${-90+i*18} T-155 ${-60+i*18}`}/>)}</g>}
      <polygon points={shape(ring)} fill={"url(#"+uid+"lake)"} stroke="#f9efd1" strokeWidth="8" />
      {map&&<g clipPath={"url(#"+uid+"shore)"} stroke="#daece1" strokeWidth="1.3" fill="none" opacity=".7">{Array.from({length:42},(_,i)=>{const x=-155+(i%7)*43,y=-80+Math.floor(i/7)*33;return <path key={i} d={`M${x} ${y}q4 -3 8 0t8 0`}/>})}</g>}
      {map&&<polyline points={shape([...ring,ring[0]])} fill="none" stroke="#ad8762" strokeWidth="2" strokeDasharray="2 3"/>}
      {map&&<g transform="translate(160 -106)" fill="#304751"><path d="M0 0L-6 13L0 10L6 13Z"/><text y="-5" textAnchor="middle" fontSize="9">N</text></g>}
      {map&&<text x="8" y="5" textAnchor="middle" fill="#316a75" fontSize="12" letterSpacing="3">{title?.(6)?.includes("Three")?"WEST LAKE":"西湖"}</text>}
      {westLines.map((line, i) => (
        <polyline
          key={"trail" + i}
          points={shape(line)}
          stroke="#9d9069"
          strokeWidth="4"
          fill="none"
        />
      ))}
      {westStops.map(({p:[x,y]},i)=>{const k=12+i;return <g key={"west"+i} role={map?"button":undefined} tabIndex={map?0:undefined} aria-label={map?title?.(k):undefined} aria-pressed={map?selected===k:undefined} onClick={map?()=>choose?.(k):undefined} onKeyDown={map?e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose?.(k)}}:undefined}><circle cx={x} cy={y} r={map?10:5} fill={map&&selected===k?"#b73320":"#213e51"} stroke="#f7daa2"/>{map&&<text x={x} y={y+4} textAnchor="middle" fontSize="11" fill="#fff9e0">{k+1}</text>}</g>})}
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
      {shops.map(([x,y],i)=>{const k=10+i;return <g key={x} role={map?"button":undefined} tabIndex={map?0:undefined} aria-label={map?title?.(k):undefined} aria-pressed={map?selected===k:undefined} onClick={map?()=>choose?.(k):undefined} onKeyDown={map?e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose?.(k)}}:undefined}><circle cx={x} cy={y+1.67} r={map?9:5} fill={map&&selected===k?"#b73320":"#213e51"} stroke="#f7daa2"/>{map&&<text x={x} y={y+5} textAnchor="middle" fontSize="11" fill="#fff9e0">{k+1}</text>}</g>})}
      {route?.length > 0 && (
        <polyline
          points={shape([p, ...route.map((s) => s.p)])}
          fill="none"
          stroke="#b63e2b"
          strokeWidth="4"
          strokeDasharray="7 5"
        />
      )}
      {state.race && !state.race.score && (
        <g>
          <polyline
            points={shape([p, ...lamps.slice(state.race.lit).map((item) => item.p)])}
            fill="none"
            stroke="#ffe59a"
            strokeWidth="3"
            strokeDasharray="4 5"
          />
          {lamps.map(({ p: [x, z] }, i) => (
            <circle
              key={i}
              cx={x}
              cy={z}
              r={i === state.race.lit ? 8 : 4}
              fill={i < state.race.lit ? "#83e5ce" : i === state.race.lit ? "#ff6841" : "#234746"}
              stroke="#ffe395"
              strokeWidth="2"
            />
          ))}
        </g>
      )}
      {locations.map(([x, y], i) => {
        const marked = seals.includes(HANGZHOU_SCENES[i].id);
        return (
          <g key={i} role={map?"button":undefined} tabIndex={map?0:undefined} aria-label={map?title?.(i):undefined} aria-pressed={map?i===selected:undefined} onClick={map?()=>choose?.(i):undefined} onKeyDown={map?e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose?.(i)}}:undefined}>
            <circle
              cx={x}
              cy={y}
              r={map ? 10 : 6}
              fill={map&&i===selected?"#b73320":marked?"#357467":"#213e51"}
              stroke="#f7daa2"
              strokeWidth={map ? 1 : 1.6}
            />
            {map && (
              <text
                x={x}
                y={y + 5}
                textAnchor="middle"
                fill="#fff9e0"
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
        fill="#b43728"
        stroke="#fff4d2"
        strokeWidth="3"
      />
    </svg>
  );
}

export default function Lake({
  low,
  phaseChanged,
  activity,
  leaveActivity,
  lakeRef,
  onReady,
  onFail,
  onMute,
  onLanguage,
  clockOffset=0,
  still,
  mute: soundtrackMuted,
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
    [mapFocus,selectMap] = useState(0), [settings,openSettings]=useState(false), [replay,setReplay]=useState(null),
    [order, setOrder] = useState(null);
  // The shared page owns spring.mp3. Pause only its player during live
  // zheng, keeping the visitor's actual sound setting distinct and reversible.
  const [userSound, setUserSound] = useState(null);
  const mute = userSound ?? soundtrackMuted;
  const restore = useRef(null);
  useEffect(() => {
    const a = api.current;
    a.stageMusic = (live) => {
      if (live && restore.current === null) {
        restore.current = soundtrackMuted;
        setUserSound(soundtrackMuted);
        onMute(true);
      } else if (!live && restore.current !== null) {
        onMute(restore.current);
        restore.current = null;
        setUserSound(null);
      }
    };
    return () => {
      delete a.stageMusic;
    };
  }, [soundtrackMuted, onMute]);
  useEffect(
    () => () => {
      if (restore.current !== null) onMute(restore.current);
    },
    [onMute],
  );
  const book = useQuest(
    api,
    en,
    HANGZHOU_SCENES.map((s) => seals.includes(s.id)),
  );
  const hitRef = useRef(null);
  const [dancing, dance] = useState(false);
  const journalOpen = book.page !== null;
  const memories = book.log.history.filter((x) => !x.startsWith("view"));
  const [outlook, watch] = useState(null);
  const [message, talk] = useState(""),
    [error, fail] = useState(false),
    [attempt, retry] = useState(0);
  const tr = (z, e) => (en ? e : z);
  const t = s=>translateStation(s,en);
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
  const lampStops = useMemo(()=>stops.map((_,i)=>({name:title(i)})),[en]);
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
    Object.assign(api.current, { mute, keepsakes, map:map||settings, workshop: order, phaseChanged, seals, replayPhase:replay,clockOffset });
  }, [mute, keepsakes, map, settings, order, phaseChanged, seals,replay,clockOffset]);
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
  const race = state?.race;
  const { p, local, port, boat, close: near, goal, shade, shop, west } = state || {};
  const mapRoute=useMemo(()=>{if(!map||!p)return [];try{return itinerary(p,!!boat,mapFocus)}catch{return []}},[map,mapFocus,p?.[0],p?.[1],boat]);
  const mapDistance=mapRoute.reduce((sum,node,i)=>sum+dist(i?mapRoute[i-1].p:p,node.p),0);

  const action = en
    ? [
        "Turn to the snow",
        "Focus on reflections",
        "Hang a wish",
        "Wake the lotus",
        "Watch the mist lift",
        "Feed the koi",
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
        "撒食喂锦鲤",
        "泛舟看三塔",
        "拾级登塔",
        "敲响晚钟",
        "循声寻莺",
      ];
  const challenge =
    !race && !activity && !map && !outlook && !order ? nearbyTask(book.task, state) : null;
  const inDance =
    state?.act === 1 &&
    goal === null &&
    !state.sitting &&
    !map &&
    !order &&
    !activity &&
    !outlook &&
    !journalOpen;
  if (dancing && !inDance) dance(false);
  const solo = dancing && inDance;
  if (state?.high) action[7] = tr("凭栏望湖", "Lake panorama");
  if (state?.pools) action[6] = tr("船头挂灯", "Light the bow");
  const namesOfCats = en
    ? ["Citrus", "Ink", "Sesame", "Pearl", "Pomelo", "Bean"]
    : ["橘子", "墨点", "芝麻", "珍珠", "柚子", "豆包"];
  const shows = en
    ? ["Play the zither", "Join the dance", "Firecrackers", "Paint a couplet"]
    : ["点一曲古筝", "共舞一曲", "放鞭炮", "挥毫写春联"];
  const count = (items, k) => items.filter((x) => typeof x === "string" && x.startsWith(k)).length;
  function mark(key, name, recorded = false) {
    if (!recorded) book.run([key.slice(0, -1), Number(key.at(-1))]);
    const next = [...new Set([...memories, key])];
    const cats = count(next, "cat"),
      acts = count(next, "act");
    talk(name + " · " + tr("寻猫 ", "Cats ") + cats + "/6 · " + tr("游园 ", "Fair ") + acts + "/4");
    if (next.length === 10 && memories.length < 10) api.current.celebrate();
  }
  function petCat() {
    const i = api.current.pet?.();
    if (i >= 0) mark("cat" + i, namesOfCats[i]);
  }
  function enjoy(which = 1, point) {
    if (!api.current.enjoy(near, which, point)) return false;
    const events = [["view", near]];
    if (challenge === "lotus" || challenge === "feed" || challenge === "pools")
      events.push([challenge, which]);
    book.run(...events);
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
                "鱼食落水，锦鲤围上来了",
                "灯映三潭",
                "站在塔台看西湖",
                "钟声过湖，新年安好",
                "黄莺啼处，灯签迎春",
              ][near]) +
          (fresh && !en ? "  ✓" : ""),
      );
    return true;
  }
  useEffect(() => {
    const a = api.current;
    a.bookOpen = journalOpen;
    a.challenge = challenge;
    a.finishRace = (score) => book.run(["regatta", score]);
    a.touchCat = challenge || solo ? null : petCat;
    a.answerNote = (i) => {
      if (challenge === "score") hitRef.current?.(i);
    };
    a.touchScene = (i, which, point) => {
      if (i !== near || goal !== null || solo) return;
      if (i === 8 && hitRef.current) hitRef.current();
      else enjoy(which, point);
    };
    return () => {
      delete a.touchScene;
      delete a.finishRace;
      delete a.answerNote;
      delete a.touchCat;
    };
  });
  const guide = (i, via) => {
    book.open(null);
    talk("");
    show(false);
    watch(null);
    if (!api.current.guide?.(i, via))
      talk(
        tr(
          "请先走回步道或划离岸边，再点一次导览。",
          "Return to a path or open water and try again.",
        ),
      );
  };
  const openBook = (page) => { show(false);openSettings(false);book.open(page); };
  function primaryInteraction(){
    if(!state||activity||outlook||order||map||settings||journalOpen||solo||challenge||race)return;
    if(goal!==null){api.current.stop?.();return;}
    if(west>=0){talk("");if(west===0||west===2)api.current.splash?.();watch({id:"west",stop:west,lens:0});return;}
    if(shop>=0&&!boat){talk("");setOrder({id:shop,choice:shop===0?keepsakes.tea||defaultTea:keepsakes.lamp||defaultLamp});return;}
    if(near>=0&&!state.sitting&&shop<0){enjoy();return;}
    if(port>=0){api.current.board?.();return;}
    if(state.seat>=0){api.current.rest?.();return;}
    if(state.act>=0&&api.current.perform?.(state.act)){if(state.act===1)dance(true);else mark("act"+state.act,shows[state.act]);return;}
    if(local>=0&&!boat){api.current.greet?.(local);book.run(["greet",local]);return;}
  }
  function back() {
    if (activity) leaveActivity?.();
    else if (journalOpen) book.open(null);
    else if (settings) openSettings(false);
    else if (map) show(false);
    else if (order) setOrder(null);
    else if (outlook) watch(null);
    else if (solo) dance(false);
    else if (race) api.current.endRace?.();
    else if (state?.sitting) api.current.rest?.();
    else if (goal != null) api.current.stop?.();
    else close?.();
  }
  useEffect(()=>{
    const key=e=>{
      if (travelAction(e, { back })) return;
      if(!state||error||activity||outlook||order||solo||race||map||settings||journalOpen)return;
      travelAction(e, {
        interact: challenge ? (challenge === "bell" ? () => hitRef.current?.() : null) : primaryInteraction,
        companion: !challenge && state.cat >= 0 ? petCat : null,
        map: () => show(true), journal: () => openBook(0), photo,
      });
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  });
  const setSound = () => {
    if (userSound === null) onMute(!mute);
    else {
      restore.current = !mute;
      setUserSound(!mute);
    }
  };
  const photo = () => {
    const url = api.current.snapshot?.();
    if (!url) return;
    const a = document.createElement("a");
    a.download = outlook ? westStops[outlook.stop].name + ".jpg" : "西湖.jpg";
    a.href = url;
    a.click();
    if (outlook) book.run(["westPhoto", 12 + outlook.stop]);
  };
  function finishOrder() {
    const key = order.id === 0 ? "tea" : "lamp";
    if (!book.run([key, order.choice])) return false;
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
      {state&&!activity&&!error&&<StationHeader city="杭州|Hangzhou" place={west>=0?title(12+west):shop>=0?title(10+shop):near>=0?title(near):boat?"西湖船上|West Lake boat":"西湖环湖步道|Lakeside trail"} tr={t} en={en} onLanguage={onLanguage} onBack={close} clockOffset={clockOffset} onTime={()=>{book.open(null);show(false);openSettings(v=>!v)}} replay={replay!==null} replayTime={replay!==null?t(["日出|Dawn","白昼|Day","夕照|Sunset","夜晚|Night"][replay]):undefined}
        lanterns={!race&&!order&&!outlook&&!journalOpen&&!map&&!settings&&!challenge&&!solo&&lanternTrail(
          "hangzhou", lampStops, west>=0?12+west:shop>=0?10+shop:near>=0?near:null,
          id=>guide(Number(id)), {moving:goal!==null, stop:()=>api.current.stop?.()})}
        task={race?{kind:"side",title:"五福行舟|Five blessings",progress:`${race.lit}/5`,onClick:()=>openBook(1)}:book.task?{kind:"main",title:book.task.title.join("|"),progress:book.log.replay!=null?t("重温|Replay"):`${book.log.step+1}/10`,onClick:()=>openBook(0)}:!book.log.days.includes(book.day)?{kind:"side",title:todayTask(book.day).title.join("|"),onClick:()=>openBook(1)}:{kind:"side",title:seals.length===10?"西湖十景已集齐|All ten scenes collected":title(Math.max(0,HANGZHOU_SCENES.findIndex(scene=>!seals.includes(scene.id)))),progress:`${seals.length}/10`,onClick:()=>{book.open(null);selectMap(Math.max(0,HANGZHOU_SCENES.findIndex(scene=>!seals.includes(scene.id))));show(true);openSettings(false)}}}
        actions={[{id:"map",run:()=>{book.open(null);show(v=>!v);openSettings(false)},disabled:!!order||!!outlook},{id:"book",run:()=>openBook(0),disabled:!!order||!!outlook},{id:"photo",run:photo},{id:mute?"mute":"sound",run:setSound},{id:"settings",run:()=>{book.open(null);show(false);openSettings(v=>!v)}}]}/>}
      {settings&&state&&!activity&&<section className="lakeUnifiedSettings" aria-label={t("旅行设置|Travel settings")}><header><strong>{t("旅行设置|Travel settings")}</strong><button onClick={()=>openSettings(false)} aria-label={t("关闭|Close")}><X size={19}/></button></header><p>{t("九站统一参考北京时间，观景回放不会改变真实时钟。|Beijing time guides every city; replay does not change the clock.")}</p><div className="lake-light-options">{[null,0,1,2,3].map((v,i)=><button key={i} aria-pressed={replay===v} onClick={()=>setReplay(v)}>{t(["实时|Live","日出|Dawn","白昼|Day","夕照|Sunset","夜晚|Night"][i])}</button>)}</div><button onClick={setSound}>{t(mute?"开启声音|Unmute":"静音|Mute")}</button></section>}
      {error||!state ? <StationArrival city="杭州|Hangzhou" region="浙江 · 杭州|Zhejiang · Hangzhou" title="西湖灯船迎岁|Lanterns on West Lake" subtitle="沿白堤开启西湖十景|Discover the ten scenes on Bai Causeway" art="/places/hangzhou/arrival.webp" tr={t} onBack={close} error={error?"湖景未能打开|Lake unavailable":null} onRetry={reload}/> : (
        !activity && (
          <>
            {journalOpen && (
              <Journal
                book={book}
                en={en}
                guide={guide}
                title={title}
                namesOfCats={namesOfCats}
                showsAtFair={shows}
                hasClock={state.hasClock}
                race={race}
                still={still}
                celebrate={() => {
                  book.open(null);
                  api.current.celebrate();
                }}
              />
            )}
            {!map && !order && !outlook && (
              <Tracker book={book} en={en} guide={guide} goal={goal} race={race} compact />
            )}
            {!map && !journalOpen && <Reward notice={book.notice} en={en} />}
            {map ? (
              <section className="lakeChart" aria-label={tr("环湖导览", "Lake routes")}>
                <header>
                  <strong>{tr("西湖游线", "West Lake")}</strong>
                  <span>
                    {tr("十景印记", "Seals")}　{seals.length} / 10
                  </span>
                </header>
                <StationMapSurface><Chart map state={{...state,route:mapRoute}} seals={seals} selected={mapFocus} choose={selectMap} title={title}/><div className="lake-map-legend"><Navigation size={14}/>{t("当前位置|You")} · <i/>{t("已选路线|Selected route")} · <b>●</b>{t("已完成|Completed")}</div></StationMapSurface>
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
                        aria-pressed={mapFocus===i}
                        onClick={() => selectMap(i)}
                      >
                        <span aria-hidden="true">
                          {String(i+1).padStart(2,"0")}
                        </span>
                        {title(i)}
                        {done ? " ✓" : ""}
                      </button>
                    );
                  })}
                </div>
                <div className="lake-map-detail"><div><strong>{title(mapFocus)}</strong>{mapRoute.length>0&&<small> · {Math.round(mapDistance)} m</small>}<p>{mapFocus<10?(en?tr("", "Follow the selected West Lake scene."):HANGZHOU_SCENES[mapFocus].goal):mapFocus>=12?westStops[mapFocus-12].caption:t("湖畔年俗体验|Lakeside custom")}</p></div><button onClick={()=>guide(mapFocus)}><Footprints size={16}/>{t("带路|Guide me")}</button></div>
                <button className="lake-map-close" onClick={()=>show(false)} aria-label={t("关闭地图|Close map")}><X size={17}/></button>
                <small>
                  {tr(
                    "选择景点后点带路，拖动可停。柳浪闻莺听筝看扇舞，沿湖找猫，集齐可放烟花。",
                    "Pick a route. Drag to stop. Find cats and visit the Willow Shore fair for fireworks.",
                  ).replace("扇舞", "彩绸舞")}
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
                clue={
                  book.task?.id === (order.id === 0 ? "tea" : "lamp")
                    ? book.task.clue[en ? 1 : 0]
                    : null
                }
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
                  ·{" "}
                  {book.light !== null
                    ? tr("借景", "Preview")
                    : boat
                      ? tr("舟上", "Afloat")
                      : tr("步行", "Walking")}
                </small>
              </button>
            )}
            {message && !book.notice && !challenge && !solo && !map && !order && (
              <div className="greeting" role="status">
                {message}
              </div>
            )}
            {!map && !order && !outlook && !settings && (
              <>
                <div className="lakeMsg">
                  {race || solo || challenge ? null : goal !== null ? (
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
                            book.run(["greet", local]);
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
                      {port === 0 && (
                        <button onClick={() => guide(1, "regatta")}>
                          {tr("五福行舟", "Five blessings")}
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
                        <button onClick={petCat}>
                          {tr("摸摸", "Pet ")}
                          {namesOfCats[state.cat]}
                          {memories.includes("cat" + state.cat) ? " ✓" : ""}
                        </button>
                      )}
                      {state.act >= 0 && (
                        <button
                          className="lakePerformance"
                          onClick={() => {
                            if (!api.current.perform(state.act)) return;
                            if (state.act === 1) dance(true);
                            else mark("act" + state.act, shows[state.act]);
                          }}
                        >
                          {shows[state.act]}
                          {memories.includes("act" + state.act) ? " ✓" : ""}
                        </button>
                      )}
                      {near >= 0 && shop < 0 && !state.sitting && (
                        <button className="lakePrimary" onClick={() => enjoy()}>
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
                {race ? (
                  <Regatta
                    en={en}
                    state={state}
                    best={book.log.best}
                    end={() => api.current.endRace?.()}
                    retry={() => guide(1, "regatta")}
                  />
                ) : solo ? (
                  <SilkDance
                    api={api}
                    en={en}
                    still={still}
                    end={(done) => {
                      dance(false);
                      if (done) mark("act1", tr("彩绸结同心", "Silk in harmony"));
                    }}
                  />
                ) : challenge ? (
                  <Challenge
                    key={challenge}
                    book={book}
                    en={en}
                    still={still}
                    api={api}
                    enjoy={enjoy}
                    mark={mark}
                    hitRef={hitRef}
                  />
                ) : null}
                {!solo && !race && !challenge && !journalOpen && (
                  <TravelStick className="lakeStick" tr={t}
                    onMove={(right, forward) => api.current.stick?.(right, forward)} />
                )}
                {!solo && (race || challenge) && !journalOpen && (
                  <div className="lakeKeys">
                    {keys.map(([code, s, name, english]) => (
                      <button
                        key={code}
                        aria-label={tr(name, english)}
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
                )}
              </>
            )}
          </>
        )
      )}
    </div>
  );
}
