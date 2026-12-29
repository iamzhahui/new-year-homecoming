import { editableOrModified } from "../../station-ui/travel-controls.mjs";
import { useCallback, useEffect, useRef, useState } from "react";
import { Drum, Footprints, Repeat2, RotateCcw, Check, CirclePlay } from "lucide-react";
import { CUES, DRUM, STEP, PHRASES, createTake, strike, humanCount, nextBeat, recording, timing } from "./score.mjs";
import { BeatStrip } from "./BeatStrip";

const roles = ["", "我击鼓|Drum", "我踏步|Step", "同屏双人|Two here"];
const words = {
  early: "再等一下|A little early", late: "下一拍见|Next beat",
  other: "看亮起的那行|Follow the lit row", hit: "合上了！|In time!",
  again: "这一下已经收下|Already played", skip: "这一边由阿胜来|Sheng has this part",
};
const human = (part, mask) => part & mask;
const copy = take => ({ ...take, hits: take.hits.slice(), missed: take.missed.slice() });

export default function Rhythm({ t, sound, earn, openBook, practice, openRoom, basket = false }) {
  const [part, setPart] = useState(DRUM);
  const [phrase, setPhrase] = useState(0);
  const [take, setTake] = useState(null);
  const [count, setCount] = useState(0);
  const [hint, setHint] = useState("");
  const [swap, setSwap] = useState(false);
  const [heard, setHeard] = useState(-1);
  const active = useRef(null), gauge = useRef(null), handoff = useRef(null);
  const ongoing = take && !take.finished;
  const threshold = basket ? 3 : 1;
  const gifted = take?.finished && humanCount(take) >= threshold;
  const reversed = swap && part === 3;
  const padRole = reversed ? [STEP, DRUM] : [DRUM, STEP];

  const update = useCallback(game => {
    if (game.take.finished) {
      active.current = null;
      if (humanCount(game.take) >= threshold) earn("drum", { gift: recording(game.take) });
      practice(null);
      setHint("");
    }
    setTake(copy(game.take));
  }, [earn, practice, threshold]);

  function cancel() {
    active.current = null;
    clearTimeout(handoff.current);
    sound.stop();
    setHeard(-1);
    setTake(null); setCount(0); setHint("");
    practice(null);
  }

  function start(timed) {
    cancel();
    sound.unlock();
    const game = { take: createTake(phrase, part, timed), start: performance.now() + 3000, cue: -5 };
    active.current = game;
    setCount(4); setTake(copy(game.take));
    practice("drum");
  }

  const advanceFree = useCallback(function advance(game) {
    if (game !== active.current) return;
    const g = game.take;
    if (g.finished) return;
    const mask = g.notes[g.index];
    const auto = (mask & ~g.part) & ~g.hits[g.index];
    if (auto) {
      sound.beat(auto);
      g.hits[g.index] |= auto;
      setHint("阿胜接上了|Sheng plays");
    }
    if (g.hits[g.index] === mask && !game.advancing) {
      game.advancing = true;
      handoff.current = setTimeout(() => {
        if (game !== active.current) return;
        nextBeat(g); setHint(""); game.advancing = false;
        update(game);
        if (!g.finished) advance(game);
      }, 400);
    }
    update(game);
  }, [sound, update]);

  const tap = useCallback(track => {
    const game = active.current;
    if (!game || game.advancing) return;
    const at = performance.now() - game.start;
    if (at < -260 || (!game.take.timed && game.cue < 0)) return;
    const result = strike(game.take, track, at);
    setHint(words[result]);
    if (result === "hit") sound.beat(track);
    if (game.take.timed) update(game);
    else advanceFree(game);
  }, [sound, advanceFree, update]);

  useEffect(() => {
    if (!ongoing) return;
    let raf;
    function frame(now) {
      const game = active.current;
      if (!game) return;
      const { take: g } = game;
      const at = now - game.start;
      if (at < 0) {
        const v = Math.floor(at / 750);
        if (v !== game.cue && v >= -4) {
          game.cue = v;
          sound.voice("wood");
          setCount(-v);
        }
      } else {
        if (game.cue < 0) {
          setCount(0); setHint("");
          if (!g.timed) { game.cue = 0; advanceFree(game); return; }
        }
        // A re-mounted effect (clock update, changed callback, visibility)
        // must not run a free practice through the missed-beat timer.
        if (!g.timed) return;
        while (!g.finished && at > timing(g.index) + 284) {
          nextBeat(g);
          update(game);
        }
        if (g.finished) return;
        if (at >= timing(g.index) && g.index !== game.cue) {
          game.cue = g.index;
          const auto = g.notes[g.index] & ~g.part;
          sound.voice("wood", 0, .45);
          if (auto) { sound.beat(auto); g.hits[g.index] |= auto; }
          if (!human(g.part, g.notes[g.index])) setHint("阿胜接上了|Sheng plays");
          else if (!g.hits[g.index]) setHint("");
          update(game);
        }
      }
      if (gauge.current) {
        const position = at < 0 ? (at + 3000) / 3000 :
          (g.index + .5 + (at - timing(g.index)) / (g.index < 4 ? 750 : 600)) / 8;
        gauge.current.style.transform = "scaleX(" + Math.max(0, Math.min(1, position)) + ")";
      }
      raf = requestAnimationFrame(frame);
    }
    function onKey(e) {
      if (!["KeyF","KeyJ"].includes(e.code) || e.repeat || e.defaultPrevented || editableOrModified(e)) return;
      e.preventDefault(); tap((e.code === "KeyF") !== reversed ? DRUM : STEP);
    }
    function visibility() {
      const game = active.current;
      if (!game) return;
      if (document.hidden) game.paused = performance.now();
      else if (game.paused) { game.start += performance.now() - game.paused; game.paused = null; }
    }
    raf = requestAnimationFrame(frame);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [ongoing, sound, reversed, tap, update, advanceFree]);

  useEffect(() => () => {
    clearTimeout(handoff.current);
    sound.stop(); practice(null);
  }, [practice, sound]);

  const notes = take?.notes ?? PHRASES[phrase].notes;
  const current = take?.finished ? 8 : count ? -1 : take?.index ?? -1;
  const remaining = (notes[current] || 0) & part & ~(take?.hits[current] ?? 0);
  return <div className="cy-rhythm">
    {!take && <>
      <p>{t(part===3 ? "四拍后，一人击鼓，一人踏步。遇到「合」一起按。|Count four. One drums, one steps. Play together on Both." :
        part===DRUM ? "四拍后，敲上排红鼓，阿胜踏步。|Count four. Drum on the red top row. Sheng steps." :
        "四拍后，踩下排红脚印，阿胜击鼓。|Count four. Step on red footprints below. Sheng drums.")}
        {basket && " "+t("合上三拍就能入篮。|Land three beats to pack it.")}</p>
      <div className="cy-pills">{PHRASES.map(({ title }, i) =>
        <button key={i} aria-pressed={phrase === i} onClick={() => setPhrase(i)}>{t(title)}</button>)}</div>
    </>}
    <BeatStrip notes={notes} t={t} active={current} part={part} hits={take?.hits}/>
    {!take && <>
      <div className="cy-pills">{[DRUM, STEP, 3].map(id =>
        <button key={id} aria-pressed={part === id} onClick={() => setPart(id)}>{t(roles[id])}</button>)}</div>
      {part === 3 && <button className="cy-swap" onClick={() => setSwap(v => !v)}>
        <Repeat2/>{t(swap ? "左步右鼓 · 换岗|Step left · Swap" : "左鼓右步 · 换岗|Drum left · Swap")}</button>}
      <div className="cy-actions">
        {openRoom && <button onClick={() => openRoom(phrase)}>{t("邀友合鼓|Invite")}</button>}
        <button onClick={() => start(false)}>{t("不限时慢练|Own pace")}</button>
        <button className="cy-primary" onClick={() => start(true)}>{t("跟拍|Play in time")}</button>
      </div>
    </>}

    {ongoing && <>
      <div className="cy-meter">
        <i ref={gauge} style={!count && !take.timed ? { transform: "scaleX(" + take.index / notes.length + ")" } : undefined}/>
      </div>
      <div className="cy-rhythm-read">
        <h3 aria-live="polite">{count ? t("预备|Ready") + "  " + count :
          remaining ? t(CUES[remaining]) : t("合拍|Together")}</h3>
        <small>{hint ? t(hint) : t(count ? "先听四拍|Listen first" :
          take.timed ? current < 4 ? "慢拍 · 80|Slow · 80" : "快拍 · 100|Quick · 100" : "跟着亮格来|Play the lit row")}</small>
      </div>
      <div className="cy-pads">{padRole.map((track,i) =>
        <button key={track} type="button" disabled={!(part & track)} data-lit={Boolean(remaining & track)}
          onPointerDown={e => { if (e.button === 0) tap(track); }}
          onClick={e => { if (!e.detail) tap(track); }}>
          {track === DRUM ? <Drum/> : <Footprints/>}
          {t(CUES[track])}<kbd>{part & track ? (i ? "J" : "F") : t("阿胜|Sheng")}</kbd>
        </button>)}</div>
      <div className="cy-actions"><button onClick={cancel}><RotateCcw/>{t("换一段|Start over")}</button></div>
    </>}
    {take?.finished && <>
      <h3>{t(gifted ? "收下一段合鼓|Your duet is ready" : "先试试不限时慢练|Try it at your pace")}</h3>
      <p>{gifted ? t("你参与了|Beats you played ·") + " " + humanCount(take) + " " + t(take.timed ? "拍，回放保留了你落槌的时机。|of 8. Your timing is in the recording." : "拍，回放会按先慢后快的节奏演奏。|of 8. Your replay starts slowly and picks up speed.")
        : basket ? t("合上了 |You played ") + humanCount(take) + t(" 拍，试试慢练，亮格会等你。| beats. Try practice. The pads will wait.")
          : t("这次还没接上。点亮的鼓或脚印会等你。|No hits yet. In practice the lit pads will wait for you.")}</p>
      <div className="cy-actions">
        <button onClick={cancel}><RotateCcw/>{t("重玩|Again")}</button>
        {gifted ? <>
          <button onClick={() => { setHeard(0); sound.play(recording(take), setHeard); }}>
            <CirclePlay/>{heard < 0 ? t("试听|Listen") : heard + 1 + " / 8"}</button>
          <button className="cy-primary" onClick={openBook}><Check/>{t("去看年礼|See gift")}</button>
        </> : <button className="cy-primary" onClick={() => start(false)}>{t("慢练|Practice")}</button>}
      </div>
    </>}
  </div>;
}
