import { useEffect, useRef, useState } from "react";
import { cups, fringes, pastries, silks, wishes } from "./lake-craft.mjs";

function choiceSound(ctx, tea) {
  try {
    const c = (ctx.current ??= new (window.AudioContext || window.webkitAudioContext)());
    if (c.state !== "running") c.resume().catch(() => {});
    const now = c.currentTime;
    if (tea) {
      const buffer = c.createBuffer(1, c.sampleRate * 0.97, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++)
        data[i] = (Math.random() * 2 - 1) * (0.75 + 0.25 * Math.sin(i * 0.0017));
      const source = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        volume = c.createGain();
      source.buffer = buffer;
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(840, now + 0.72);
      filter.frequency.linearRampToValueAtTime(2100, now + 1.69);
      volume.gain.setValueAtTime(0.001, now + 0.72);
      volume.gain.exponentialRampToValueAtTime(0.11, now + 0.91);
      volume.gain.exponentialRampToValueAtTime(0.005, now + 1.68);
      source.connect(filter).connect(volume).connect(c.destination);
      source.start(now + 0.72);
    }
    for (const [i, hz] of (tea ? [1372, 2132] : [587.33, 739.99, 880]).entries()) {
      const o = c.createOscillator(),
        gain = c.createGain();
      const at = now + (tea ? 2.36 : i * 0.124);
      o.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.052 / (1 + i), at + 0.013);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.8);
      o.connect(gain).connect(c.destination);
      o.start(at);
      o.stop(at + 0.85);
    }
  } catch {}
}
export default function LakeWorkshop({ order, clue, setOrder, finish, close, en, silent, still }) {
  const tea = order.id === 0;
  const tr = (zh, english) => (en ? english : zh);
  const [step, setStep] = useState("choose");
  const audio = useRef(null);
  useEffect(() => {
    const a = audio.current;
    if (silent && a?.state === "running") a.suspend().catch(() => {});
  }, [silent]);
  useEffect(
    () => () => {
      audio.current?.close().catch(() => {});
    },
    [],
  );
  useEffect(() => {
    if (step !== "pour") return;
    const handle = setTimeout(() => setStep("drink"), still ? 50 : 2520);
    return () => clearTimeout(handle);
  }, [step, still]);
  const fields = tea
    ? [
        ["cup", tr("茶盏", "Cup"), cups],
        ["pastry", tr("茶点", "Sweet"), pastries],
      ]
    : [
        ["silk", tr("灯绢", "Silk"), silks],
        ["fringe", tr("流苏", "Fringe"), fringes],
        ["wish", tr("祝字", "Wish"), wishes],
      ];
  return (
    <section role="dialog" aria-label={tea ? "湖畔茶寮" : "西湖绢灯"} className="lakeWorkshop">
      <header>
        <strong>{tea ? tr("湖畔茶寮", "Lakeside Tea") : tr("西湖绢灯", "Silk Lanterns")}</strong>
        <button onClick={close}>{tr("起身", "Back")}</button>
      </header>
      {clue && <p className="hzRecipe">{clue}</p>}
      {step === "choose" ? (
        fields.map(([field, title, list]) => (
          <div key={field} className="lakeChoice">
            <span>{title}</span>
            {list.map(([name, english, color], i) => (
              <button
                key={name}
                aria-pressed={order.choice[field] === i}
                onClick={() => setOrder({ ...order, choice: { ...order.choice, [field]: i } })}
              >
                {color && <i style={{ background: "#" + color.toString(16).padStart(6, "0") }} />}
                {tr(name, english)}
              </button>
            ))}
          </div>
        ))
      ) : (
        <p role="status">
          {step === "pour"
            ? tr("温盏出汤，茶香正好。", "Pouring Longjing tea…")
            : tr(
                "搭一块" + pastries[order.choice.pastry][0] + "，祝你新岁常有清欢。",
                "Enjoy a quiet moment by the lake.",
              )}
        </p>
      )}
      <button
        className="lakePrimary"
        disabled={step === "pour"}
        onClick={() => {
          if (!silent && step === "choose") choiceSound(audio, tea);
          if (tea && step === "choose") {
            setOrder({ ...order, poured: performance.now() });
            setStep("pour");
          } else if (finish() === false) {
            setOrder({ ...order, poured: undefined });
            setStep("choose");
          }
        }}
      >
        {tea
          ? step === "choose"
            ? tr("沏一壶龙井", "Brew Longjing")
            : step === "pour"
              ? tr("正在斟茶", "Pouring…")
              : tr("品茶迎春", "Enjoy tea")
          : tr("系好流苏，挂到船头", "Hang on the bow")}
      </button>
    </section>
  );
}
