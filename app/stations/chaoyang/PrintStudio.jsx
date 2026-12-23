import { useEffect, useMemo, useRef, useState } from "react";
import { Stamp, Download, RotateCcw, BookOpen } from "lucide-react";
import { PATTERNS, WISHES, printTune } from "./score.mjs";
import { drawCard, patches, saveImage } from "./artwork.mjs";

export function CardPrint({ gift, t, canvasRef }) {
  const ref = useRef(null);
  const target = canvasRef || ref;
  useEffect(() => { drawCard(target.current, gift, t); }, [gift, target, t]);
  return <canvas ref={target} className="cy-card" aria-label={t(PATTERNS[gift.pattern]) + " · " + t(WISHES[gift.wish])}/>;
}

export default function PrintStudio({ t, earn, sound, openBook, duet }) {
  const [pattern, setPattern] = useState(0);
  const [wish, setWish] = useState(0);
  const [rubbed, setRubbed] = useState([]);
  const [stamped, setStamped] = useState(false);
  const canvas = useRef(null);
  const partner = !duet.problem && duet.snapshot?.partner;
  const seat = duet.snapshot?.seat;
  const shared = duet.snapshot?.shared?.card;
  const myPick = seat ? wish : pattern;
  const sharedPick = shared?.[seat] === myPick;
  const ready = shared?.every(v => v != null);
  const together = Boolean(ready && pattern === shared[0] && wish === shared[1]);
  const gift = useMemo(() => ({ ...printTune(pattern, wish), together }), [pattern, wish, together]);
  const full = rubbed.length === patches.length;
  useEffect(() => { drawCard(canvas.current, gift, t, rubbed, stamped); }, [gift, t, stamped, rubbed]);

  function touch(e) {
    if (full || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = 800 * (e.clientX - r.left) / r.width;
    const y = 1020 * (e.clientY - r.top) / r.height;
    const index = patches.findIndex(([a,b], i) => !rubbed.includes(i) && Math.hypot(a - x, b - y) < 99);
    if (index >= 0) reveal(index);
  }

  function reveal(index) {
    sound.voice("wood", 0, .43);
    setRubbed(prev => prev.includes(index) ? prev : [...prev, index]);
  }

  function imprint() {
    if (!full || stamped) return;
    sound.voice("stamp");
    setStamped(true);
    earn("card", { gift });
  }
  function restart(i) { setPattern(i); setStamped(false); setRubbed([]); }

  return <div className="cy-print">
    <canvas className="cy-card" role="img" ref={canvas} aria-label={t("年笺拓印纸面|New Year print")}
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        touch(e);
      }} onPointerMove={touch}/>
    <div className="cy-print-tools">
      {stamped ? <>
        <h3>{t("春印落纸，年礼入册|Sealed and saved")}</h3>
        <p>{t("纸下两行是你的鼓点和脚步，翻开手账就能听见。|Two rows of marks carry your beats and steps. Play them in your journal.")}</p>
        <div className="cy-actions">
          <button onClick={() => restart((pattern + 1) % 3)}><RotateCcw/>{t("再拓一张|Another")}</button>
          <button onClick={() => saveImage(canvas.current.toDataURL(), "card.png")}><Download/>{t("保存图片|Download")}</button>
          <button className="cy-primary" onClick={openBook}><BookOpen/>{t("去听年礼|Play gift")}</button>
        </div>
      </> : <>
        {partner && <div className="cy-coop" inert={rubbed.length > 0}>
          <span>{t(together ? "已合稿，开始拓印吧|Joint print ready" : seat ?
            "朋友挑纹样，你选祝语|You choose the wish" : "你挑纹样，朋友选祝语|You choose the design")}</span>
          {(!sharedPick || !ready) && <button disabled={duet.busy || sharedPick}
            onClick={() => duet.act("share", { scene: "card", pick: myPick })}>
            {t(sharedPick ? "等朋友|Waiting" : seat ? "送出祝语|Send wish" : "送出纹样|Send design")}</button>}
          {ready && !together && <button onClick={() => { setPattern(shared[0]); setWish(shared[1]); }}>
            {t("采用合稿|Use both")}</button>}
          {duet.snapshot.wanted === "card" && !ready && <button
            onClick={() => duet.act("dismiss",{ scene:"card" })}>{t("自己做|Solo")}</button>}
        </div>}
        <small>{t("挑选纹样|Choose a design")}</small>
        <div className="cy-pills">
          {PATTERNS.map((name,i) => <button key={i} aria-pressed={pattern === i}
            onClick={() => { if (i !== pattern) restart(i); }}>{t(name)}</button>)}
        </div>
        <small>{t("给家里的话|A wish for home")}</small>
        <div className="cy-pills">
          {WISHES.map((name,i) => <button key={i} aria-pressed={wish === i}
            onClick={() => setWish(i)}>{t(name)}</button>)}
        </div>
        <p aria-live="polite">{full ? t("金纹齐了，落下春印吧。|Ready for the spring seal.")
          : t("擦过纸上的六个光点，或按下方按钮逐处拓印。|Rub the six dots or use the button to print each area.")}</p>
        <div className="cy-actions">
          {full ? <button className="cy-primary" onClick={imprint}><Stamp/>{t("盖上春印|Add seal")}</button>
            : <button className="cy-primary"
              onClick={() => reveal(patches.findIndex((p,i) => !rubbed.includes(i)))}>
              {t("按压拓印|Rub")}　{rubbed.length} / 6</button>}
        </div>
      </>}
    </div>
  </div>;
}
