"use client";
import { useEffect, useRef, useState } from "react";
import {
  Map,
  Stamp,
  Users,
  Settings2,
  X,
  Check,
  Sparkles,
  Mail,
  Plane,
  PartyPopper,
  Copy,
  MapPin,
} from "lucide-react";
import World from "./World";
import Hangzhou from "./Hangzhou";
import Roam from "./Roam";
import "./hangzhou.css";
import { newYearStops } from "./new-year-stops.mjs";
import { WEST_STEPS, WEST_MASK, westSegment, westWarmth } from "./west-lake.mjs";
const stops = [
  [
    73,
    65,
    "杭州|Hangzhou",
    "西湖 · 灯船迎岁|West Lake · Lantern cruise",
    "摇橹出发|Row the boat",
    "挂一盏灯|Hang a lantern",
    "新岁安好|Peace in the new year",
    "灯",
  ],
  [
    25,
    64,
    "黄山|Huangshan",
    "宏村 · 春联入户|Hongcun · Spring couplets",
    "扶好上联|Hold the first scroll",
    "贴上下联|Paste the second",
    "新年好，来坐坐|Come in and celebrate",
    "春",
  ],
  [
    55,
    37,
    "北京|Beijing",
    "胡同 · 团圆饺子|Hutong · Reunion feast",
    "敲门拜年|Knock and bow",
    "端上饺子|Serve dumplings",
    "给您拜年啦|Happy New Year to you",
    "福",
  ],
  [
    17,
    39,
    "阿勒泰|Altay",
    "禾木 · 雪野暖茶|Hemu · Tea in the snow",
    "雪中拜年|Snowy greetings",
    "递杯热茶|Offer hot tea",
    "一路平安，新年好|Safe travels this year",
    "安",
  ],
  [
    47,
    85,
    "三亚|Sanya",
    "后海 · 逐浪迎春|Houhai · Catch a wave",
    "乘风逐浪|Ride a wave",
    "碰个椰子|Toast with coconuts",
    "新年顺风顺浪|Fair winds and gentle seas",
    "顺",
  ],
  [
    84,
    32,
    "哈尔滨|Harbin",
    "冰城 · 冰上接力|Ice city · Skating relay",
    "起滑领跑|Lead the way",
    "接力滑行|Take the relay",
    "过年好，滑一圈儿|Happy New Year, let’s skate",
    "冰",
  ],
];
let ctx;
function chime(n) {
  try {
    ctx ??= new AudioContext();
    ctx.resume();
    if (n === 0) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.09, ctx.sampleRate);
      const a = buffer.getChannelData(0);
      for (let i = 0; i < a.length; i++)
        a[i] = (Math.random() - 0.5) * Math.exp((-8 * i) / a.length) * 0.38;
      for (let i = 0; i < 10; i++) {
        const s = ctx.createBufferSource();
        s.buffer = buffer;
        s.connect(ctx.destination);
        s.start(ctx.currentTime + i * 0.092 + Math.random() * 0.04);
      }
      return;
    }
    [392, 440, 523, 587, 659, 784].slice(0, n).forEach((f, i) => {
      const o = ctx.createOscillator(),
        g = ctx.createGain(),
        t = ctx.currentTime + i * 0.105;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.72);
    });
  } catch {}
}
function Flight({ from, to, done, still }) {
  const path = useRef(),
    jet = useRef();
  const [x, y] = from,
    [a, b] = to;
  useEffect(() => {
    let id,
      start = performance.now(),
      p = path.current,
      l = p.getTotalLength();
    function move(t) {
      let u = Math.min(1, (t - start) / (still ? 150 : 1950)),
        k = (l * (1 - Math.cos(Math.PI * u))) / 2;
      let v = p.getPointAtLength(k),
        w = p.getPointAtLength(k + 0.2);
      jet.current.style.left = v.x / 10 + "%";
      jet.current.style.top = v.y / 10 + "%";
      jet.current.style.transform =
        "translate(-50%,-50%) rotate(" +
        (Math.atan2(w.y - v.y, w.x - v.x) + Math.PI / 4) +
        "rad)";
      p.style.strokeDashoffset = String(2000 - k);
      if (u < 1) id = requestAnimationFrame(move);
      else done();
    }
    id = requestAnimationFrame(move);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <>
      <svg className="route" viewBox="0 0 1000 1000" preserveAspectRatio="none">
        <path
          ref={path}
          d={
            "M" +
            x * 10 +
            " " +
            y * 10 +
            " Q" +
            (x + a) * 5 +
            " " +
            (Math.min(y, b) * 10 - 290) +
            " " +
            a * 10 +
            " " +
            b * 10
          }
          stroke="#ba2920"
          strokeWidth="4"
          fill="none"
          strokeDasharray="2000"
        />
      </svg>
      <div ref={jet} className="jet">
        <Plane size={56} fill="#c12c20" color="#fff3ce" strokeWidth={1.2} />
      </div>
    </>
  );
}
export default function Page() {
  const [walking,walkTo]=useState(null)
  const [en, E] = useState(false),
    [panel, P] = useState(""),
    [city, C] = useState(-1),
    [last, L] = useState(-1),
    [dest, D] = useState(-1),
    [room, R] = useState(""),
    [bits, B] = useState(0),
    [book, K] = useState(0),
    [mute, M] = useState(false),
    [low, Q] = useState(false),
    [still, S] = useState(false),
    [error, H] = useState(false),
    [minute, T] = useState(0),
    [burst, F] = useState(0),
    [note, N] = useState(""),
    [link, U] = useState(""),
    [copied, Y] = useState(false),
    [incoming, I] = useState(null);
  const [vertical, V] = useState(false);
  const [showAtlas, setShowAtlas] = useState(false);
  const [hangzhouTour, setHangzhouTour] = useState(false);
  const [walk, setWalk] = useState(0), [seat, setSeat] = useState(""), [busy, setBusy] = useState(false);
  const clickGate = useRef(false);
  const points = vertical
    ? [
        [73, 69],
        [23, 66],
        [50, 47],
        [20, 32],
        [49, 85],
        [80, 32],
      ]
    : stops;
  useEffect(() => {
    if (/^(?:d-)?[0-9a-f]{32}$/.test(new URLSearchParams(location.search).get("westLakeRoom") || "")) setHangzhouTour(true);
  }, []);
  useEffect(() => {
    function resize() {
      V(innerWidth <= innerHeight);
    }
    resize();
    addEventListener("resize", resize);
    return () => removeEventListener("resize", resize);
  }, []);
  const ref = useRef(),
    offset = useRef(0);
  const tr = (s) => s.split("|")[+en] || s.split("|")[0],
    here = stops[city],
    local = city < 0 ? 0 : (bits >> (city * 2)) & 3;
  const phase = (() => {
    let m = minute - [0, 12, 4, 134, 45, -37][city];
    return m < 370 || m >= 1110 ? 3 : m < 475 ? 0 : m < 990 ? 1 : 2;
  })();
  useEffect(() => {
    const p = new URLSearchParams(location.hash.slice(1)),
      c = Number(p.get("city"));
    K(Number(localStorage.lights || 0));
    S(matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (/^[a-f0-9]{12}$/.test(p.get("room"))) R(p.get("room"));
    if (p.has("city") && stops[c]) {
      C(c);
      L(c);
      if (p.has("wish")) {
        I(p.get("wish").slice(0, 120));
        P("received");
      }
    }
    function tick() {
      T(Math.floor((Date.now() + offset.current) / 60000 + 480) % 1440);
    }
    tick();
    const id = setInterval(tick, 10000);
    return () => clearInterval(id);
  }, []);
  async function sync(step = -1, guided = false) {
    if (!room) return;
    try {
      const res = await fetch("/api/trip", {
        method: "POST",
        body: JSON.stringify({ code: room, step, guided }),
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (ref.current !== room) return;
      offset.current = data.now - Date.now();
      B((b) => b | data.bits);
      H(false);
    } catch {
      H(true);
    }
  }
  useEffect(() => {
    ref.current = room;
    if (!room) return;
    sync();
    const id = setInterval(() => {
      if (!document.hidden) sync();
    }, 1800);
    return () => clearInterval(id);
  }, [room]);
  useEffect(() => {
    if (local === 3) {
      const v = book | (1 << city);
      K(v);
      localStorage.lights = v;
      F(Date.now());
      if (!mute) chime(6);
    }
  }, [local, city]);
  useEffect(() => { setWalk(0); setSeat(""); }, [city, room]);
  const strokes = westSegment(bits);
  const lit = westWarmth(bits);
  async function westAction(step) {
    if (clickGate.current || !seat) return;
    clickGate.current = true; setBusy(true);
    try {
      if (!mute) chime(step === 1 ? 3 : 1);
      if (room) await sync(step, true);
      else B((b) => b | (1 << step));
    } finally { clickGate.current = false; setBusy(false); }
  }
  function go(i) {
    if (dest >= 0) return;
    F(0);
    P("");
    C(-1);
    D(i);
    if (!mute) chime(3);
  }
  function invite(card) {
    const code = room || crypto.randomUUID().replaceAll("-", "").slice(0, 12);
    if (!card && !room) {
      B(0);
      R(code);
    }
    const p = new URLSearchParams();
    if (!card) p.set("room", code);
    if (city >= 0) p.set("city", city);
    if (card) p.set("wish", note);
    U(location.origin + location.pathname + "#" + p);
    Y(false);
    P("link");
  }
  function launchStation(index){ if(index===0){setHangzhouTour(true);}else{walkTo(newYearStops[index]);} }
  if(walking)return <Roam station={walking} tr={tr} close={()=>walkTo(null)} mute={mute}/>
  const button = (label, icon, action) => (
    <button title={tr(label)} aria-label={tr(label)} onClick={action}>
      {icon}
    </button>
  );
  return (
    <main className={still ? "still" : ""}>
      {hangzhouTour ? <Hangzhou {...{en,still,mute}} onPier={()=>{setHangzhouTour(false);go(0);}} onClose={()=>setHangzhouTour(false)}/> : city < 0 ? (
        <div className={"atlas " + (!showAtlas && dest < 0 ? "atlas-home" : "")}>
          <div className="brand">
            <h1>年到万家</h1>
            <small>A Thousand New Year Lights</small>
          </div>
          {!showAtlas && dest < 0 ? (
            <div className="journey-home">
              <header className="journey-intro">
                <div>
                  <h2>{tr("九站春节路线|Nine New Year stops")}</h2>
                  <p>{tr("从西湖码头出发，慢慢把年味带回家。|Start at the West Lake pier and bring the New Year home.")}</p>
                </div>
                <button onClick={() => setShowAtlas(true)}><Map />{tr("看巡游地图|Open the atlas")}</button>
              </header>
              <ul className="journey-stops">
                {newYearStops.map(({ id, name, headline, live, status, feature }) => (
                  <li key={id} className={id === "hangzhou" ? "journey-west" : ""}>
                    <div>
                      <small>{tr(status)}</small>
                      <h3>{tr(name)}</h3>
                      <p>{tr(headline)}</p>
                    </div>
                    {live !== null ? (
                      <button onClick={() => launchStation(live)}>{tr(feature)}</button>
                    ) : <span className="journey-planned">{tr(feature)}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ) : stops.map(([, , name], i) => (
            <button
              disabled={dest >= 0}
              key={i}
              className={"pin " + (last === i ? "active" : "")}
              style={{ left: points[i][0] + "%", top: points[i][1] + "%" }}
              onClick={() => launchStation(i)}
            >
              {book & (1 << i) ? <Check /> : <MapPin fill="#bd3020" color="#fff5dc" />}
              {tr(name)}
            </button>
          ))}
          {dest >= 0 && (
            <Flight
              from={last < 0 || last === dest ? [50, 94] : points[last]}
              to={points[dest]}
              still={still}
              done={() => {
                C(dest);
                L(dest);
                D(-1);
              }}
            />
          )}
          {showAtlas && dest < 0 && <button className="west-itinerary" onClick={() => setShowAtlas(false)}>{tr("返回九站首页|Back to all nine stops")}</button>}
          {(showAtlas || dest >= 0) && <div className="hint">
            {dest >= 0
              ? tr("飞往 |Flying to ") + tr(stops[dest][2])
              : tr("地图保留已有的六个试玩入口|This map shows the six current demos")}
          </div>}
        </div>
      ) : (
        <>
          <World
            key={city}
            {...{ city, offset, bits: local, low, still, phase, en, walk, seat, strokes }}
          />
          <div className="place">
            <button
              onClick={() => {
                F(0);
                C(-1);
                setShowAtlas(false);
                history.replaceState(null, "", location.pathname);
              }}
            >
              <Map />
              {tr("地图|Map")}
            </button>
            <div>
              <b>{tr(here[2])}</b>
              <br />
              {tr(here[3])}
            </div>
          </div>
          <button
            className="cracker"
            title={tr("电子鞭炮|Firecrackers")}
            aria-label={tr("电子鞭炮|Firecrackers")}
            onClick={() => {
              if (!mute) chime(0);
              F(Date.now());
            }}
          >
            <PartyPopper />
          </button>
          {burst > 0 && still && (
            <div className="hint" style={{ bottom: "29%" }}>
              {tr(here[6])}
            </div>
          )}
          {burst > 0 && !still && (
            <div key={burst} className="fire">
              {Array.from({ length: 120 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: [24, 68, 48][i % 3] + "%",
                    top: [26, 33, 20][i % 3] + "%",
                    background: ["#ffe98a", "#ff9071", "#fff"][i % 3],
                    animationDelay: (i % 3) * 0.27 + "s",
                    "--dx": Math.cos(i * 2.4) * (40 + (i % 30) * 4) + "px",
                    "--dy": Math.sin(i * 2.4) * (40 + (i % 30) * 4) + "px",
                  }}
                />
              ))}
            </div>
          )}
          {!still && [1, 3, 5].includes(city) && (
            <div className={"flakes city" + city}>
              {Array.from({ length: low ? 14 : 52 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 37) % 100) + "%",
                    animationDuration: 6 + (i % 7) + "s",
                    animationDelay: -i * 0.91 + "s",
                  }}
                />
              ))}
            </div>
          )}
          {local === 3 && !still && (
            <div className="seal">
              <strong>{here[7]}</strong>
            </div>
          )}
          {city !== 0 && !room && local === 3 && (
            <button
              className="again"
              onClick={() => {
                B((v) => v & ~(3 << (city * 2)));
                F(0);
              }}
            >
              {tr("再玩一次|Replay")}
            </button>
          )}
          {city === 0 ? <div className="play west-play">
            <h2>{tr(local === 3 ? "新岁安好|Peace in the new year" : "西湖 · 一盏灯船|West Lake · A boat with a lantern")}</h2>
            <p className="west-state" role="status">{tr(!seat && walk < 3 ? "沿着木码头往前走|Follow the wooden pier"
              : !seat ? "到船边了，选个位置坐下|Choose a seat on the boat"
              : local === 3 ? "灯影到湖心了。把这枚印章带回家。|The lantern reached the lake. Take your stamp home."
              : "船程与灯色在房间里共享|Your boat and lantern are shared in the room")}</p>
            <div className="row west-controls">
              {!seat && walk < 3 ? <button onClick={() => setWalk(w => Math.min(w + 1, 3))}>{tr("往船边走一步|Walk to the boat")} {walk}/3</button>
               : !seat ? <><button onClick={() => setSeat("row")}>{tr("上船划桨|Board as rower")}</button><button onClick={() => setSeat("light")}>{tr("上船挂灯|Board as lantern keeper")}</button></>
               : local === 3 ? <><button onClick={() => P("book")}>{tr("收进团圆手账|See your stamp")}</button>{!room && <button onClick={() => { B(b => b & ~WEST_MASK); setWalk(0); setSeat(""); F(0); }}>{tr("回码头重玩|Return to the pier")}</button>}</>
               : <>
                  {(!room || seat === "row") && <button disabled={busy || strokes >= 3} onClick={() => westAction(WEST_STEPS[strokes])}>{tr("划一桨|Row once")} {strokes}/3</button>}
                  {(!room || seat === "light") && <button disabled={busy || lit} onClick={() => westAction(1)}>{tr(lit ? "灯亮了|Lantern lit" : "挂上灯笼|Hang the lantern")}</button>}
                  {room && <button className="west-secondary" disabled={busy} onClick={() => setSeat(seat === "row" ? "light" : "row")}>{tr("和同伴换位|Switch roles")}</button>}
                </>}
            </div>
          </div> : <div className="play">
            <h2>{local === 3 ? tr(here[6]) : tr(here[3])}</h2>
            <div className="row">
              {local !== 3 ? (
                [0, 1].map((i) => (
                  <button
                    key={i}
                    disabled={!!(local & (1 << i))}
                    onClick={() => {
                      if (!mute) chime(2);
                      let s = city * 2 + i;
                      if (room) sync(s);
                      else B((b) => b | (1 << s));
                    }}
                  >
                    {(local & (1 << i)) !== 0 && <Check />}
                    {tr(here[4 + i])}
                  </button>
                ))
              ) : (
                <>
                  <button
                    onClick={() => {
                      F(Date.now());
                      if (!mute) chime(6);
                      if (still) P("book");
                    }}
                  >
                    <Sparkles />
                    {tr(still ? "看印章|Stamps" : "放烟花|Fireworks")}
                  </button>
                  <button onClick={() => P("wish")}>
                    <Mail />
                    {tr("写贺卡|Send a card")}
                  </button>
                </>
              )}
            </div>
          </div>}
        </>
      )}

      <nav>
        <button onClick={() => P("book")}>
          <Stamp />
          <span aria-label={tr("旧版旅程印章|Original journey stamps")}>{book.toString(2).split("1").length - 1}/{stops.length}</span>
        </button>
        <button onClick={() => P("room")}>
          <Users />
          {tr(room ? "同游中|Together" : "邀好友|Invite")}
        </button>
        <button onClick={() => E(!en)}>{en ? "中" : "EN"}</button>
        {button("设置|Settings", <Settings2 />, () => P("settings"))}
      </nav>
      {error && room && (
        <div className="warning">
          {tr("同步失败，请稍后重试|Sync failed, retry shortly")}
        </div>
      )}
      {panel && (
        <div className="veil" onClick={() => P("")}>
          <section onClick={(e) => e.stopPropagation()}>
            <aside>{button("关闭|Close", <X />, () => P(""))}</aside>
            {panel === "room" && (
              <>
                <h2>{tr("一起过年|Travel together")}</h2>
                <p>
                  {tr(
                    "把链接发给有站点访问权限的朋友，同城的两个动作可以分头完成。新房间从头开始，已收集的印章会保留。|Send the link to a friend with site access. Share both actions in each city. New rooms start fresh. You keep your stamps.",
                  )}
                </p>
                <button onClick={() => invite(false)}>
                  {tr(
                    room
                      ? "邀请加入|Invite to room"
                      : "创建同行房间|Create room",
                  )}
                </button>
                {room && (
                  <button
                    onClick={() => {
                      R("");
                      B(0);
                      history.replaceState(null, "", location.pathname);
                      P("");
                    }}
                  >
                    {tr("退出同游|Leave room")}
                  </button>
                )}
              </>
            )}
            {panel === "book" && (
              <>
                <h2>
                  {tr(
                    book === 63
                      ? "六城团圆 · 新岁安好|All six stamps collected"
                      : "年俗印章|Stamps",
                  )}
                </h2>
                <div className="grid">
                  {stops.map((s, i) => (
                    <button key={i} onClick={() => go(i)}>
                      <strong className={book & (1 << i) ? "ink" : ""}>
                        {s[7]}
                      </strong>
                      {tr(s[2])}
                    </button>
                  ))}
                </div>
                <p>
                  {tr(
                    "完成一座城的两个动作，收下一枚印章。|Complete both actions to collect each stamp.",
                  )}
                </p>
              </>
            )}
            {panel === "settings" && (
              <>
                <h2>{tr("旅行设置|Settings")}</h2>
                {[
                  ["静音|Mute", mute, M],
                  ["减少闪动|Reduce motion", still, S],
                  ["省电画质|Low graphics", low, Q],
                ].map(([label, v, fn]) => (
                  <button key={label} onClick={() => fn(!v)}>
                    {tr(label)} {tr(v ? "开|On" : "关|Off")}
                  </button>
                ))}
                <p>
                  {tr(
                    "拖动画面转动视角，双击复位。各站光照跟随北京时间。|Drag to look around. Double tap to reset. Lighting follows Beijing time.",
                  )}
                </p>
              </>
            )}
            {panel === "wish" && (
              <>
                <h2>{tr(here[6])}</h2>
                <textarea
                  maxLength={120}
                  value={note}
                  placeholder={tr("写下你的新年祝福…|Write a wish…")}
                  onChange={(e) => N(e.target.value)}
                />
                <button onClick={() => invite(true)}>
                  {tr("生成贺卡链接|Create card link")}
                </button>
              </>
            )}
            {panel === "received" && (
              <>
                <strong className="ink">{here[7]}</strong>
                <h2>{tr(here[6])}</h2>
                <p>{incoming}</p>
                <button onClick={() => P("")}>{tr("收下祝福|Accept")}</button>
              </>
            )}
            {panel === "link" && (
              <>
                <h2>{tr("分享链接|Share link")}</h2>
                <input
                  value={link}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      Y(true);
                    } catch {
                      document.querySelector("input").select();
                    }
                  }}
                >
                  <Copy />
                  {tr(copied ? "已复制|Copied" : "复制链接|Copy link")}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
