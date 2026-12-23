import { useEffect, useRef, useState } from "react";
import { CirclePlay, RotateCcw, Check } from "lucide-react";

function BonusFinished({ id, t, again, visit }) {
  const tea = id === "tea";
  return <div className="cy-finish">
    <h3><Check/>{t(tea ? "三杯同暖，正好待客|Three cups for friends" : "锣声接上了！|Echo complete!")}</h3>
    <p>{t(tea ? "惠姨把第一杯递给你，第二杯给阿澄，自己也坐下来喝一杯。|Hui passes one cup to you, one to Cheng, and sits down with the third."
      : "阿胜把这句收进你的手账。转过街角，就到合鼓堂。|Sheng marks your journal. The drum hall is just up the street.")}</p>
    <div className="cy-actions">
      <button onClick={again}><RotateCcw/>{t("再试一回|Again")}</button>
      <button className="cy-primary" onClick={() => visit(tea ? "card" : "drum", true)}>
        {t(tea ? "走去年礼坊|Walk to the studio" : "走去合鼓堂|Walk to the drums")}</button>
    </div>
  </div>;
}

export function Tea({ t, sound, earn, visit }) {
  const [cups, fill] = useState([0,0,0]);
  const [done, setDone] = useState(false);
  const [pouring, start] = useState(-1);
  const hold = useRef(null);
  const balanced = Math.min(...cups) >= 65 && Math.max(...cups) <= 85 && Math.max(...cups) - Math.min(...cups) <= 10;
  function add(i, step) {
    sound.voice("tea", 0, .48);
    fill(prev => prev.map((v,j) => i === j ? Math.min(100, v + step) : v));
  }
  function stop() { clearInterval(hold.current); start(-1); }
  function reset() { stop(); fill([0,0,0]); setDone(false); }
  useEffect(() => () => clearInterval(hold.current), []);
  return <>
    <p>{t("让三杯都到金线，茶汤一样多。轻点斟一口，长按可以连斟。|Bring each cup to the gold line. Tap for a small pour or hold to keep pouring.")}</p>
    <div className="cy-cups">
      {cups.map((level, i) => <button key={i} data-active={pouring === i} disabled={done}
        onPointerDown={e => {
          if (pouring !== -1 || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start(i); add(i, 25);
          let steps = 0;
          hold.current = setInterval(() => {
            add(i, 5);
            if (++steps >= 15) stop();
          }, 174);
        }}
        onClick={e => { if (!e.detail) add(i, 25); }}
        onLostPointerCapture={stop} onPointerCancel={stop} onPointerUp={stop}>
        <svg viewBox="0 0 120 108" aria-hidden="true">
          <defs><clipPath id={"cy-tea-" + i}><path d="M9 22Q14 81 45 87H75Q106 81 111 22Z"/></clipPath></defs>
          <path d="M5 17Q11 80 40 91V99H80V91Q109 80 115 17Z" fill="#fffaf0" stroke="#376c71" strokeWidth="3"/>
          <g clipPath={"url(#cy-tea-"+i+")"}>
            <rect height={level * .66} width="120" y={88 - level * .66} fill="#b45015"/>
            <ellipse cx="60" cy={88 - level * .66} rx="53" ry="6" fill="#ea9930"/>
          </g>
          <ellipse cx="60" cy="17" rx="55" ry="9" fill="#fff4d2" fillOpacity=".72" stroke="#376c71" strokeWidth="3"/>
          <path d="M10 34H110" stroke="#d6a029" strokeWidth="3" strokeDasharray="6 4"/>
          <path d="M40 91H80" stroke="#376c71" strokeWidth="3"/>
        </svg>
        {t(["客人|Guest","阿澄|Cheng","惠姨|Hui"][i])} · {level}%
      </button>)}
    </div>
    {done ? <BonusFinished id="tea" t={t} visit={visit} again={reset}/> : <>
      <small aria-live="polite">{t(balanced ? "茶量匀了，可以奉茶。|Even pours. Serve the tea." :
        "每杯 65% 到 85%，相差不超过 10%。|Keep each at 65–85%, within 10 points.")}</small>
      <div className="cy-actions"><button onClick={reset}><RotateCcw/>{t("重新斟|Refill")}</button>
        <button className="cy-primary" disabled={!balanced}
          onClick={() => { stop(); setDone(true); sound.voice("stamp"); earn("tea"); }}>{t("奉茶|Serve")}</button>
      </div>
    </>}
  </>;
}

const tunes = [[0,2,1,0], [1,0,2,2,1], [2,1,0,1,2,0]];
const names = ["低|Low", "中|Mid", "高|High"];
export function Gong({ t, sound, earn, visit }) {
  const [index, next] = useState(0);
  const [listening, listen] = useState(false);
  const [light, glow] = useState(-1);
  const [hits, setHits] = useState([]);
  const [mistake, warn] = useState(false);
  const [prompt, setPrompt] = useState(true);
  const timers = useRef([]);
  const notes = tunes[index], done = hits.length === notes.length;
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);
  function after(ms, fn) { timers.current.push(setTimeout(fn, ms)); }
  function ring(n) {
    sound.voice("gong" + n);
    glow(n);
    after(425, () => glow(-1));
  }
  function demo() {
    if (listening) return;
    timers.current.forEach(clearTimeout);
    timers.current.length = 0;
    listen(true); setHits([]); warn(false);
    notes.forEach((n,i) => after(i * 810 + 198, () => ring(n)));
    after(notes.length * 810 + 220, () => listen(false));
  }
  function tap(n) {
    if (done || listening) return;
    timers.current.forEach(clearTimeout);
    ring(n);
    if (notes[hits.length] !== n) { warn(true); return; }
    warn(false);
    setHits([...hits, n]);
    if (hits.length + 1 === notes.length) earn("gong");
  }
  return <>
    <p>{t("从左到右，锣声由低到高。听完阿胜的示范，接上同一句。|The gongs rise from low to high. Listen to Sheng, then echo his phrase.")}</p>
    <div className="cy-gongs">{names.map((name,i) =>
      <button key={i} data-active={light === i} onClick={() => tap(i)} disabled={listening || done}>
        <i style={{ width: 94 - i * 14 + "%" }}/>{t(name)}
      </button>)}</div>
    {done ? <BonusFinished id="gong" t={t} visit={visit} again={() => {
      next((index + 1) % tunes.length); setHits([]); glow(-1);
    }}/> : <>
      <div className="cy-phrase" aria-live="polite">
        {notes.map((n,i) => <span key={i} data-on={hits[i] !== undefined}>
          {hits[i] !== undefined || prompt ? t(names[n]) : "·"}</span>)}
      </div>
      <p>{t(mistake ? "这声不太像，再听一次，前面敲对的还在。|Try this note again. Your earlier notes still count."
        : listening ? "听，留意哪面锣亮起来。|Watch which gong lights up." :
          "看亮起的铜锣，也可以照谱敲。|Follow the lit gongs or the notes.")}</p>
      <div className="cy-actions">
        <button onClick={() => setPrompt(v => !v)}>{t(prompt ? "藏起提示|Hide notes" : "显示提示|Show notes")}</button>
        <button disabled={listening} className="cy-primary" onClick={demo}><CirclePlay/>{t("听阿胜示范|Listen")}</button>
      </div>
    </>}
  </>;
}
