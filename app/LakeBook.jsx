import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowUp,
  Sailboat,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Coins,
  Flower2,
  MapPin,
  Music2,
  Sparkles,
  X,
} from "lucide-react";
import {
  activeIndex,
  replay,
  inTime,
  ribbons,
  sweepDirection,
  chapters,
  balance,
  advance,
  dayKey,
  ledger,
  LEDGER_KEY,
  purchase,
  shows,
  todayTask,
} from "./lake-quests.mjs";
import { dist, lotusBank, shoals } from "./lake-route.mjs";
import { lamps, medals, earned, bearing } from "./lake-regatta.mjs";
import "./lake-book.css";

const messages = {
  host: ["这封请帖要亲手交给茶寮柜台后的茶娘。", "Find the host behind the tea counter."],
  tea: [
    "茶方还差一点。想想雪的颜色和苏堤的花，换一份再试。",
    "Try another pairing. Think of snow and peach blossoms.",
  ],
  lamp: [
    "灯样没对上。再看灯绢、流苏和祝字，改好再来。",
    "Try another lantern. Check the silk, fringe and wish.",
  ],
  repeat: ["这群鱼吃过了，换一个水圈撒食吧。", "That school has eaten. Aim for a different ring."],
  retry: ["顺序不对，再试一遍。线索还在手册里。", "Try again. The clue is in your journal."],
};

const select = (en) => (tuple) => tuple[en ? 1 : 0];
export function useQuest(apiRef, en, seals) {
  const say = select(en);
  const [log, setLog] = useState(() => {
    const legacy = seals.flatMap((earned, i) => (earned ? ["view" + i] : []));
    try {
      const old = JSON.parse(localStorage.getItem("hz-fair-1"));
      if (Array.isArray(old))
        legacy.push(...old.filter((x) => typeof x === "string" && /^(cat|act)/.test(x)));
    } catch {}
    try {
      return ledger(localStorage.getItem(LEDGER_KEY), legacy);
    } catch {
      return ledger(null, legacy);
    }
  });
  const latest = useRef(log);
  const [page, open] = useState(null),
    [notice, notify] = useState(null);
  const [temporary, temp] = useState(false);
  const [day, setDay] = useState(dayKey);
  const [light, setLight] = useState(null);
  useEffect(() => {
    apiRef.current.light = light;
  }, [light, apiRef]);
  const task = chapters[activeIndex(log)];
  const stats = balance(log);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(null), 5300);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const sync = () => setDay(dayKey());
    const interval = setInterval(sync, 60000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    const a = apiRef.current;
    a.pieces = log.pieces;
    a.versePieces = task?.id === "verse" ? log.pieces.length : null;
    a.display = shows.find((s) => s.id === log.selected);
    a.litTowers = task?.id === "pools" ? log.pieces : log.step >= chapters.length ? [0, 1, 2] : [];
  }, [log, task, apiRef]);
  function save(next) {
    latest.current = next;
    setLog(next);
    try {
      localStorage.setItem(LEDGER_KEY, JSON.stringify(next));
      temp(false);
    } catch {
      temp(true);
    }
  }
  function run(...events) {
    const old = latest.current;
    let current = old,
      issue = "";
    const today = dayKey();
    for (const [kind, value] of events) {
      const moved = advance(current, { kind, value }, today);
      current = moved.next;
      if (moved.issue) issue = moved.issue;
    }
    if (current !== old) save(current);
    const repeated = old.replay != null && current.replay == null;
    const gift = old.step !== current.step ? chapters[old.step].gift : null;
    const daily = current.days.length > old.days.length;
    const before = balance(old),
      after = balance(current);
    const level = after.level > before.level;
    if (issue || gift || daily || repeated || after.xp > before.xp)
      notify({
        title: issue
          ? say(messages[issue])
          : repeated
            ? say(["重温圆满 · " + chapters[old.replay].title[0], "Replay complete"])
            : gift
              ? say(["获得「" + gift[0] + "」", "Received " + gift[1]])
              : current.best !== old.best
                ? say([
                    "五福行舟 · " + earned(current.best).at(-1).name[0],
                    earned(current.best).at(-1).name[1] + " paddle",
                  ])
                : daily
                  ? say(["今日差事完成", "Daily errand complete"])
                  : say(["新收录", "New discovery"]),
        level: level ? after.level : null,
        xp: after.xp - before.xp,
        coins: after.coins - before.coins,
      });
    else if (current !== old) notify(null);
    if ((gift || repeated) && activeIndex(old) === chapters.length - 1) apiRef.current.celebrate();
    return !issue;
  }
  function buy(id) {
    const next = purchase(latest.current, id);
    if (next !== latest.current) save(next);
  }
  function revisit(i) {
    save(replay(latest.current, i));
    notify(null);
  }
  return {
    log,
    task,
    stats,
    run,
    page,
    open,
    notice,
    buy,
    day,
    temporary,
    revisit,
    light,
    setLight,
  };
}

function InkHills() {
  return (
    <svg aria-hidden="true" className="hzHills" viewBox="0 0 260 100" fill="currentColor">
      <circle cx="186" cy="35" r="24" fill="#cb502d" opacity=".81" />
      <path
        d="M1 86Q45 59 54 68Q83 37 92 47Q98 32 110 37L150 65Q163 56 175 54Q188 38 204 51Q232 24 241 48L260 36V86Z"
        opacity=".16"
      />
      <path
        d="M12 86Q66 68 83 74L116 67Q127 59 144 72Q173 42 191 64Q210 53 224 56L260 42V86Z"
        opacity=".26"
      />
      <path d="M43 86L123 80L167 76L181 69L216 72L260 60V87ZM138 91H253L160 95Z" opacity=".58" />
      <path d="M184 75V69L180 68L190 64V62L182 60L190 56V54L183 52L192 48V46L185 44L193 39L194 30L196 39L204 44L197 46V48L206 52L199 54V56L207 60L199 62V64L209 68L205 69V75Z" />
      <path
        d="M57 40q7 -2 10 4q2 -6 11 -7M85 21q6 1 8 5q3 -5 9 -4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export function Tracker({ book, en, guide, goal, race, compact=false }) {
  const { log, stats, task, open, day } = book,
    say = select(en);
  const [folded, fold] = useState(false);
  const daily = todayTask(day);
  const next = task || (!log.days.includes(day) ? daily : null);
  return (
    <div className={"hzTrack" + (folded ? " hzSmall" : "")+(compact?" hzUnifiedPocket":"")}>
      <button
        className="hzPocket"
        onClick={() => open(0)}
        aria-label={say(["打开守岁手册", "Open New Year journal"])}
      >
        <BookOpen size={17} />
        <b>{say(["守岁手册", "Journal"])}</b>
        <span>Lv.{stats.level}</span>
        <Coins size={15} />
        {stats.coins}
      </button>
      {!compact&&<button
        className="hzFold"
        aria-label={folded ? say(["展开任务", "Show quest"]) : say(["收起任务", "Hide quest"])}
        aria-expanded={!folded}
        onClick={() => fold(!folded)}
      >
        <ChevronDown size={16} />
      </button>}
      {!compact && !folded && race && (
        <button className="hzTrail" onClick={() => open(1)}>
          <span>
            {say(["五福行舟", "Five blessings"])} · {race.lit}/5
          </span>
          <small>
            {say(["规则", "Rules"])}
            <ChevronRight size={15} />
          </small>
        </button>
      )}
      {!compact && !folded && !race && (
        <button
          className="hzTrail"
          onClick={() => (next && goal === null ? guide(next.stop, next.via) : open(0))}
        >
          <span>
            {task ? (
              <>
                {log.replay != null ? say(["重温", "Replay"]) : log.step + 1 + "/10"} ·{" "}
                {say(task.title)}
              </>
            ) : (
              say(["主线已圆满", "Story complete"])
            )}
          </span>
          <small>
            {goal !== null ? (
              say(["带路中", "En route"])
            ) : next ? (
              <>
                {say(task ? ["带路", "Guide"] : ["今日", "Daily"])} <Compass size={13} />
              </>
            ) : (
              <Check size={14} />
            )}
          </small>
        </button>
      )}
    </div>
  );
}
export function Journal({
  book,
  en,
  guide,
  title,
  namesOfCats,
  showsAtFair,
  hasClock,
  race,
  still,
  celebrate,
}) {
  const { log, stats, task, open, page, buy, day, temporary } = book,
    say = select(en);
  const dialog = useRef(null);
  const [hint, reveal] = useState(false);
  const daily = todayTask(day);
  const complete = log.days.includes(day);
  const sailing = (
    <div className="hzDaily hzSail">
      <div>
        <h4>
          <b>
            <Sailboat size={17} /> {say(["五福行舟", "Five blessings"])}
          </b>
          {log.best && (
            <span>
              {say(earned(log.best).at(-1).name)} · {log.best} m
            </span>
          )}
        </h4>
        <p>
          {say([
            "在平湖秋月登船。自己掌舵，依次划进五盏水灯的金圈。不限时，船程越短越好。",
            "Steer from Autumn Moon into five lantern rings in order. A shorter route wins. No time limit.",
          ])}
        </p>
        <p>
          {say(["完赛得铜桨，每档奖励只领一次。", "Finish to earn bronze. Each tier pays once."])}
        </p>
        <div className="hzMedals">
          {medals.map((m) => (
            <span key={m.name[0]} data-earned={!!log.best && log.best <= m.limit}>
              <b>
                {say(m.name)} {Number.isFinite(m.limit) && "≤" + m.limit + "m"}
              </b>
              +{m.xp} XP　+{m.coins} <Coins size={12} />
            </span>
          ))}
        </div>
        {race && !race.score ? (
          <button className="hzGo" onClick={() => open(null)}>
            {say(["继续划船", "Resume sailing"])}
          </button>
        ) : (
          <button className="hzGo" onClick={() => guide(1, "regatta")}>
            {say(["去北岸起桨", "Start at north pier"])}
            <ChevronRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
  const labels = en ? ["Story", "Field notes", "Fireworks"] : ["团圆灯谜", "游湖手册", "烟花铺"];
  const catalog = [
    [say(["寻猫图鉴", "Lakeside cats"]), namesOfCats, "cat", [0, 11, 9, 5, 7, 6]],
    [say(["游园戏单", "Fair programme"]), showsAtFair, "act", [9, 9, 9, 9]],
    [say(["十景印谱", "Ten seals"]), Array.from({ length: 10 }, (_, i) => title(i)), "view", null],
  ];
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="hzBook"
      aria-label={say(["守岁手册", "New Year journal"])}
      onCancel={(e) => {
        e.preventDefault();
        open(null);
      }}
    >
      <header>
        <InkHills />
        <div>
          <small>{say(["杭州  /  西湖除夕夜", "HANGZHOU  /  NEW YEAR’S EVE"])}</small>
          <h2>{say(["守岁手册", "New Year journal"])}</h2>
        </div>
        <button
          className="hzCross"
          aria-label={say(["合上手册", "Close journal"])}
          onClick={() => open(null)}
        >
          <X size={20} />
        </button>
      </header>
      <div className="hzStats">
        <b>Lv.{stats.level}</b>
        <progress
          aria-label={say(["升级经验", "Level progress"])}
          value={stats.xp % 100}
          max={100}
        />
        <span>
          {stats.xp % 100}/100 {say(["经验", "XP"])}
        </span>
        <Coins size={17} />
        <b>
          {stats.coins} {say(["金币", "coins"])}
        </b>
      </div>
      <nav>
        {labels.map((name, i) => (
          <button key={name} aria-pressed={page === i} onClick={() => open(i)}>
            {name}
          </button>
        ))}
      </nav>
      <div className="hzContent" key={page}>
        {temporary && (
          <small role="alert">
            {say([
              "浏览器无法保存，这次进度仅在本页有效。",
              "Storage unavailable. Progress lasts for this visit only.",
            ])}
          </small>
        )}
        {page === 0 && (
          <>
            <ol className="hzStamps">
              {chapters.map(({ stamp: c }, i) => (
                <li key={c} data-stage={i < log.step ? "past" : i === log.step ? "now" : "next"}>
                  {i <= log.step ? c : "·"}
                </li>
              ))}
            </ol>
            {task ? (
              <article>
                <small>
                  {log.replay != null ? say(["重温", "Replay"]) : say(["主线", "Story"])}{" "}
                  {activeIndex(log) + 1} / 10　·　{title(task.stop)}
                </small>
                <h3>{say(task.title)}</h3>
                <p>{say(task.clue)}</p>
                {log.replay != null ? (
                  <button onClick={() => book.revisit(null)}>
                    {say(["退出重温", "End replay"])}
                  </button>
                ) : (
                  <div className="hzGift">
                    <Flower2 size={15} />
                    {say(task.gift)}　+{task.xp} XP　+{task.coins} <Coins size={14} />
                  </div>
                )}
                {hint && <p className="hzHint">{say(task.hint)}</p>}
                <div className="hzPages">
                  <button onClick={() => reveal(!hint)} aria-expanded={hint}>
                    {hint ? say(["收起提示", "Less"]) : say(["看提示", "Hint"])}
                  </button>
                  <button className="hzGo" onClick={() => guide(task.stop, task.via)}>
                    <Compass size={17} />
                    {say(["循线带路", "Follow clue"])}
                  </button>
                </div>
              </article>
            ) : (
              <article>
                <small>10 / 10</small>
                <h3>{say(["灯照团圆，岁岁平安", "The lake lights up for you"])}</h3>
                <p>
                  {say([
                    "三潭的灯已经点亮。把守岁的烟花送上夜空，再去看看今日差事吧。",
                    "The three towers are lit. Try a firework or return for a new errand.",
                  ])}
                </p>
                <button className="hzGo" onClick={() => open(2)}>
                  {say(["逛烟花铺", "Visit the shop"])}
                </button>
              </article>
            )}
            <div className="hzDaily">
              <div>
                <small>
                  {say([
                    "今日差事 · 北京时间零点换新",
                    "Daily errand · resets at midnight in Hangzhou",
                  ])}
                </small>
                <h4>
                  {say(daily.title)}{" "}
                  <span>
                    +25 XP　+12 <Coins size={14} />
                  </span>
                </h4>
                <p>{say(daily.clue)}</p>
              </div>
              {complete ? (
                <Check size={24} />
              ) : (
                <button
                  aria-label={say(["今日差事带路", "Guide to daily errand"])}
                  onClick={() => guide(daily.stop)}
                >
                  <MapPin size={19} />
                </button>
              )}
            </div>
            {!task && sailing}
            {log.step === chapters.length ? (
              <div className="hzCatalogue">
                <h4>{say(["重温灯谜", "Play again"])}</h4>
                <p>
                  {say([
                    "任选一节再玩。手册会保留全部进度，通关奖励只领一次。",
                    "Replay any chapter. Progress is safe and story rewards are given once.",
                  ])}
                </p>
                <div>
                  {chapters.map((item, i) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        book.revisit(i);
                        guide(item.stop, item.via);
                      }}
                    >
                      <ChevronRight size={14} />
                      {say(item.title)}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              log.step > 0 && (
                <details>
                  <summary>
                    {say(["已收线索", "Clues found"])} · {log.step}
                  </summary>
                  {chapters.slice(0, log.step).map((item) => (
                    <p key={item.id}>
                      {say(item.title)}　→　{say(item.gift)}
                    </p>
                  ))}
                </details>
              )
            )}
          </>
        )}
        {page === 1 && (
          <>
            {!hasClock && log.step === chapters.length && (
              <div className="hzCatalogue">
                <h4>{say(["借一刻湖光", "Lake light"])}</h4>
                <p>
                  {say([
                    "守岁通关礼。选个时辰游湖拍照，只在本次游览生效。",
                    "Story reward. Pick a light for photos on this visit only.",
                  ])}
                </p>
                <div className="hzHours">
                  {(en
                    ? ["Live", "Dawn", "Day", "Sunset", "Night"]
                    : ["实时", "朝阳", "晴昼", "晚霞", "夜晚"]
                  ).map((text, i) => {
                    const value = i === 0 ? null : i - 1;
                    return (
                      <button
                        key={text}
                        aria-pressed={book.light === value}
                        onClick={() => {
                          book.setLight(value);
                          open(null);
                        }}
                      >
                        {text}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {sailing}
            <p>
              {say([
                "第一次遇见每只猫、参与每场表演或收一枚景印，得 10 经验和 4 金币。点名字带路。",
                "Earn 10 XP and 4 coins on each first discovery. Tap a name for directions.",
              ])}
            </p>
            {catalog.map(([heading, items, kind, ids]) => (
              <div key={kind} className="hzCatalogue">
                <h4>
                  {heading}{" "}
                  <span>
                    {log.history.filter((x) => x.startsWith(kind)).length} / {items.length}
                  </span>
                </h4>
                <div>
                  {items.map((name, i) => (
                    <button
                      key={name}
                      data-done={log.history.includes(kind + i)}
                      onClick={() => guide(ids ? ids[i] : i, kind === "view" ? null : kind + i)}
                    >
                      {log.history.includes(kind + i) ? (
                        <Check size={14} />
                      ) : (
                        <ChevronRight size={14} />
                      )}
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
        {page === 2 && (
          <>
            <p>
              {say([
                "完成委托攒金币，升到对应等级就能换烟花。换过的花色可以反复用。",
                "Level up and spend coins to unlock permanent firework patterns.",
              ])}
            </p>
            {shows.map((s) => {
              const owned = !s.price || log.unlocked.includes(s.id),
                selected = log.selected === s.id;
              return (
                <div className="hzItem" key={s.id}>
                  <i style={{ "--ink": "#" + s.colors[0].toString(16).padStart(6, "0") }}>
                    <Sparkles size={21} />
                  </i>
                  <div>
                    <h4>{say(s.name)}</h4>
                    <small>
                      Lv.{s.level} ·{" "}
                      {owned ? say(["已拥有", "Owned"]) : s.price + say([" 金币", " coins"])}
                    </small>
                  </div>
                  <button
                    disabled={
                      selected || (!owned && (s.level > stats.level || s.price > stats.coins))
                    }
                    onClick={() => buy(s.id)}
                  >
                    {selected
                      ? say(["使用中", "Selected"])
                      : owned
                        ? say(["使用", "Equip"])
                        : say(["兑换", "Buy"])}
                  </button>
                </div>
              );
            })}
            <button
              className="hzGo"
              disabled={still || (!log.unlocked.length && log.step < chapters.length)}
              onClick={celebrate}
            >
              {still
                ? say(["已开启减少闪动", "Reduced motion is on"])
                : !log.unlocked.length && log.step < chapters.length
                  ? say(["兑换首款或完成主线后可燃放", "Buy a pattern or finish the story"])
                  : say(["燃放烟花", "Launch display"])}
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}

export function nearbyTask(task, state) {
  if (!task || !state || state.goal !== null || state.sitting) return null;
  const { act, close, p, pools } = state;
  if (task.id === "score") return act === 0 ? task.id : null;
  if (task.id === "verse") return act === 3 ? task.id : null;
  if (close !== task.stop) return null;
  const inReach = {
    lotus: dist(p, lotusBank) <= 4.2,
    feed: dist(p, shoals[1]) <= 5.8,
    bell: dist(p, [0, 151]) <= 6.1,
    pools,
  };
  return inReach[task.id] ? task.id : null;
}

const actions = {
  lotus: [
    ["粉", "Pink"],
    ["金", "Gold"],
    ["青", "Jade"],
  ],
  feed: [
    ["撒向左边", "Feed left"],
    ["撒向中间", "Centre"],
    ["撒向右边", "Right"],
  ],
  pools: [
    ["西塔", "West"],
    ["近塔", "Near"],
    ["东塔", "East"],
  ],
  verse: [
    ["花", "Flower"],
    ["岸", "Shores"],
    ["红", "Red"],
    ["两", "Two"],
    ["桃", "Peach"],
  ],
  score: [
    ["宫", "Do"],
    ["角", "Mi"],
    ["徵", "Sol"],
  ],
};
const cues = {
  lotus: ["灯芯、桃花、柳叶 · 依次点荷", "Touch the colors of wick, blossom and willow"],
  feed: ["把鱼食撒到三个不同的光圈里", "Scatter food at three different rings"],
  pools: ["先点近处，再照西边，最后东边月才圆", "Near, then west, then east to light the moon"],
  verse: ["一湖春水绿", "One lake of green spring water"],
  score: ["听示范，再点琴上灯牌或下方音名回奏", "Listen, then tap the lit plaques or note names."],
  bell: ["第一响随心，后两响等金光", "Strike once, then twice in the gold band"],
};
export function Reward({ notice, en }) {
  if (!notice) return null;
  return (
    <div className="hzReward" role="status" aria-live="polite">
      <strong>{notice.title}</strong>
      {notice.xp > 0 && (
        <span>
          {notice.level && (
            <b>
              {en ? "Level " : "升到 "}Lv.{notice.level}　
            </b>
          )}
          +{notice.xp} {en ? "XP" : "经验"}　<Coins size={14} /> +{notice.coins}
        </span>
      )}
    </div>
  );
}

export function Challenge({ book, api, en, still, enjoy, mark, hitRef }) {
  const { task, log, run } = book,
    id = task.id,
    say = select(en);
  const [demo, play] = useState(null),
    [heard, listen] = useState(log.pieces.length > 0);
  const [stroke, strike] = useState(0),
    [early, miss] = useState(false);
  const meter = useRef(null),
    start = useRef(0);
  useEffect(() => {
    if (demo === null) return;
    api.current.note?.(task.sequence[demo]);
    const timeout = setTimeout(() => {
      if (demo === task.sequence.length - 1) {
        play(null);
        listen(true);
      } else play(demo + 1);
    }, 800);
    return () => clearTimeout(timeout);
  }, [demo, task, api]);
  function ringBell() {
    const now = performance.now();
    if (stroke && !still && !inTime(now - start.current)) {
      miss(true);
      return;
    }
    if (!enjoy()) return;
    start.current = now;
    miss(false);
    if (stroke === 2) run(["bell", 3]);
    else strike(stroke + 1);
  }
  useEffect(() => {
    if (id !== "bell") return;
    hitRef.current = ringBell;
    return () => {
      hitRef.current = null;
    };
  });
  useEffect(() => {
    if (!stroke || still) return;
    const needle = meter.current;
    let raf;
    function update() {
      const elapsed = performance.now() - start.current;
      needle.style.left = (elapsed % 2200) / 22 + "%";
      needle.parentElement.dataset.ready = inTime(elapsed);
      raf = requestAnimationFrame(update);
    }
    update();
    return () => cancelAnimationFrame(raf);
  }, [stroke, still]);
  const count = id === "bell" ? stroke : log.pieces.length;
  function press(i) {
    if (id === "score" || id === "verse") {
      if (id === "score") api.current.note?.(i);
      const index = id === "score" ? 0 : 3;
      const correct = task.sequence[count] === i;
      const finish = correct && count + 1 === task.sequence.length;
      if (finish && api.current.perform(index)) {
        run([id, i], ["act", index]);
        mark("act" + index, say(task.title), true);
      } else run([id, i]);
    } else enjoy(i);
  }
  useEffect(() => {
    if (id !== "score" || !heard || demo !== null) return;
    hitRef.current = press;
    return () => {
      hitRef.current = null;
    };
  });
  return (
    <div className="hzPuzzle" role="group" aria-label={say(task.title)}>
      <div className="hzCue">
        <b>{say(task.title)}</b>{" "}
        <span>
          {count} / {task.sequence?.length || 3}
        </span>
        <button onClick={() => book.open(0)}>{en ? "Clue" : "线索"}</button>
      </div>
      <div className="hzRiddle" aria-live="polite">
        {id === "bell" && still ? say(["连敲三声辞旧岁", "Ring three times"]) : say(cues[id])}
        {id === "verse" && (
          <b>
            　
            {Array.from({ length: 5 }, (_, i) => actions.verse[log.pieces[i]]?.[0] || "◦").join(
              " ",
            )}
          </b>
        )}
      </div>
      <div className="hzAnswer">
        {id === "bell" ? (
          <>
            {stroke > 0 && !still && (
              <div className="hzBeat" aria-hidden="true">
                <i ref={meter} />
              </div>
            )}
            <button className="hzStrike" onClick={ringBell}>
              {early ? say(["等指针进金格再敲", "Wait for gold"]) : say(["敲钟", "Strike"])}
            </button>
          </>
        ) : (
          <>
            {id === "score" && (
              <button disabled={demo !== null} onClick={() => play(0)}>
                <Music2 size={15} />
                {heard ? say(["重听", "Replay"]) : say(["听示范", "Play"])}
              </button>
            )}
            {actions[id].map((label, i) => {
              const done = id !== "score" && log.pieces.includes(i);
              return (
                <button
                  key={i}
                  disabled={done || (id === "score" && (!heard || demo !== null))}
                  data-lit={demo !== null && task.sequence[demo] === i}
                  data-done={done}
                  onClick={() => press(i)}
                >
                  {done ? (
                    <Check size={13} />
                  ) : (
                    id === "lotus" && (
                      <i style={{ background: ["#fda3b4", "#ffd059", "#6eeab9"][i] }} />
                    )
                  )}
                  {id === "verse" && en ? label[0] + " " : ""}
                  {say(label)}
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

const cuesForDance = {
  Left: ["←", "向左", "Left"],
  Up: ["↑", "挑起", "Up"],
  Right: ["→", "向右", "Right"],
  Down: ["↓", "落袖", "Down"],
};
export function SilkDance({ api, en, still, end }) {
  const [phrase] = useState(() => ribbons[Math.floor(Math.random() * ribbons.length)]);
  const [count, setCount] = useState(0);
  const [wrong, miss] = useState(false);
  const progress = useRef(0),
    paint = useRef(),
    stroke = useRef(null);
  function move(dir) {
    const at = progress.current;
    if (at === phrase.length) return;
    if (phrase[at] !== dir) {
      miss(true);
      return;
    }
    if (!api.current.sweep?.(dir)) return;
    miss(false);
    progress.current++;
    setCount(progress.current);
  }
  const finish = useEffectEvent(() => end(true));
  useEffect(() => {
    if (count !== phrase.length) return;
    const id = setTimeout(() => finish(), 620);
    return () => clearTimeout(id);
  }, [count, phrase]);
  useEffect(() => {
    return api.current.bindDance({
      key: move,
      trace(x, y, kind, size) {
        if (kind === "start") {
          stroke.current = { x, y, last: null, points: [[x, y]] };
          paint.current?.classList.remove("hzFade");
        }
        const line = stroke.current;
        if (!line) return;
        const dir = sweepDirection(
          x - line.x,
          y - line.y,
          Math.max(26, Math.min(56, size * 0.079)),
        );
        if (dir) {
          if (dir !== line.last) move(dir);
          line.x = x;
          line.y = y;
          line.last = dir;
        }
        if (!still) {
          line.points.push([x, y]);
          if (line.points.length > 58) line.points.shift();
          paint.current.setAttribute("points", line.points.join(" "));
        }
        if (kind === "end") {
          stroke.current = null;
          paint.current?.classList.add("hzFade");
        }
      },
    });
  });
  return (
    <>
      {!still && (
        <svg className="hzSweep" aria-hidden="true">
          <polyline
            ref={paint}
            fill="none"
            stroke="#ffda8d"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="6"
          />
        </svg>
      )}
      <div className="hzPuzzle hzSilk" role="group" aria-label={en ? "Silk dance" : "彩绸舞"}>
        <div className="hzCue">
          <b>{en ? "Silk in harmony" : "彩绸结同心"}</b>
          <span>
            {count} / {phrase.length}
          </span>
          <button onClick={() => end(count === phrase.length)}>{en ? "Finish" : "收袖"}</button>
        </div>
        <div className="hzRiddle" role="status">
          {count === phrase.length
            ? en
              ? "Beautiful!"
              : "同心结成，春风入袖。"
            : wrong
              ? en
                ? "Try the gold arrow again"
                : "顺着金色箭头，再划一下"
              : en
                ? "Swipe the scene or use arrow keys"
                : "跟着箭头在画面上划，也可按方向键"}
        </div>
        <div className="hzSteps" aria-hidden="true">
          {phrase.map((dir, i) => (
            <span key={i} data-step={i < count ? "done" : i === count ? "active" : ""}>
              {cuesForDance[dir][0]}
            </span>
          ))}
        </div>
        <div className="hzAnswer">
          {Object.entries(cuesForDance).map(([dir, [arrow, zh, english]]) => (
            <button key={dir} data-lit={dir === phrase[count]} onClick={() => move(dir)}>
              {arrow} {en ? english : zh}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export function Regatta({ en, state, best, retry, end }) {
  const { race, p, yaw } = state;
  const { score, lit, metres } = race;
  const say = select(en);
  if (score)
    return (
      <section className="hzPuzzle hzCourse" role="status">
        <div className="hzCue">
          <Sailboat size={19} />
          <b>
            {say(earned(score).at(-1).name)} · {score} m
          </b>
          <span>
            {say(["最佳", "Best"])} {best ?? score} m
          </span>
        </div>
        <div className="hzAnswer">
          <button onClick={end}>{say(["自在游湖", "Free sail"])}</button>
          <button className="hzStrike" onClick={retry}>
            {say(["再划一次", "Try again"])}
          </button>
        </div>
      </section>
    );
  const { angle, aligned, distance } = bearing(race, p, yaw);
  const heading = aligned
    ? say(["向前划", "Forward"])
    : say(angle < 0 ? ["左转", "Left"] : ["右转", "Right"]) +
      " " +
      Math.round((Math.abs(angle) * 180) / Math.PI) +
      "°";
  return (
    <section className="hzPuzzle hzCourse">
      <div className="hzCue">
        <div className="hzLights" aria-label={say(["已点亮", "Lamps lit"]) + " " + lit + "/5"}>
          {lamps.map(({ word }, i) => (
            <i key={word[0]} data-done={i < lit} data-next={i === lit}>
              {word[0]}
            </i>
          ))}
        </div>
        <span>{Math.ceil(metres)} m</span>
        <button onClick={end}>{say(["收桨", "End"])}</button>
      </div>
      <div className="hzCompass" data-ready={aligned}>
        <ArrowUp size={21} style={{ transform: "rotate(" + angle + "rad)" }} />
        <b>{heading}</b>
        <span>
          {say(lamps[lit].word)} · {Math.ceil(distance)} m
        </span>
      </div>
      <p>
        {say([
          "拖动转向，推摇杆或按住 ↑ 连划，穿过金圈。",
          "Drag to turn. Push the stick or hold ↑ to row through the ring.",
        ])}
      </p>
    </section>
  );
}
