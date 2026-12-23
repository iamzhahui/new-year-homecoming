import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Coffee,
  DoorOpen,
  Download,
  Flame,
  Gift,
} from "lucide-react";
import { Swatches } from "./Controls.jsx";
import { paintRibbon, motifs } from "./ribbon.mjs";

export function Ribbon({ gift, tr, download = false }) {
  const ref = useRef(null);
  useEffect(() => {
    paintRibbon(ref.current.getContext("2d"), gift);
  }, [gift]);
  function saveImage() {
    const a = document.createElement("a");
    a.download = "禾木-羊纹缎带.png";
    a.href = ref.current.toDataURL("image/png");
    a.click();
  }
  return (
    <>
      <canvas className="hem-ribbon" aria-label={tr("羊纹缎带|Ram ribbon")} ref={ref} width="864" height="252" />
      {download && (
        <button className="hem-link" onClick={saveImage}>
          <Download />
          {tr("保存缎带图案|Save ribbon")}
        </button>
      )}
    </>
  );
}
function Loom({ tr, book, finish }) {
  const [art, set] = useState(book.gift || { colour: 0, motif: 0 });
  const [n, weave] = useState(0);
  const drag = useRef(null);
  const left = n % 2 === 0;
  function pass() {
    if (n === 3) finish({ gift: art });
    else weave(n + 1);
  }
  return (
    <>
      <h3>{tr("织一条羊纹缎带|Weave a ram ribbon")}</h3>
      <div
        className="hem-loom"
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const start = (e.clientX - rect.left) / rect.width;
          if (left ? start > 0.34 : start < 0.66) return;
          drag.current = { start, id: e.pointerId };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          if (drag.current?.id !== e.pointerId) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const end = (e.clientX - rect.left) / rect.width;
          if (left ? end > 0.69 : end < 0.31) pass();
          drag.current = null;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <Ribbon gift={art} tr={tr} />
        <i style={{ height: (4 - n) * 21 + "%" }} />
      </div>
      <Swatches
        tr={tr}
        value={art.colour}
        change={(colour) => {
          set({ ...art, colour });
          weave(0);
        }}
      />
      <div className="hem-options">
        {motifs.map((s, i) => (
          <button
            key={s}
            aria-pressed={art.motif === i}
            onClick={() => {
              set({ ...art, motif: i });
              weave(0);
            }}
          >
            {tr(s)}
          </button>
        ))}
      </div>
      <p>{tr("沿箭头横滑缎面，或点下方的梭子。|Swipe the ribbon in the arrow direction, or tap the shuttle.")}</p>
      <button className="hem-red" onClick={pass}>
        {left ? <ArrowRight /> : <ArrowLeft />}
        {tr(n === 3 ? "收边挂上|Hang it up" : left ? "向右穿梭|Weave right" : "向左穿梭|Weave left")} {n + 1}/4
      </button>
    </>
  );
}

function Mittens({ tr, finish }) {
  const [dry, set] = useState([0, 0]);
  const [side, turn] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () =>
        set((old) => {
          if (old[side] === 100) return old;
          return old.map((x, i) => (i === side ? Math.min(100, x + 5) : x));
        }),
      115,
    );
    return () => clearInterval(timer);
  }, [side]);
  const ready = dry.every((n) => n === 100);
  return (
    <>
      <h3>{tr("换着烘一烘|Dry your mittens")}</h3>
      <p>
        {tr(
          "炉火照到哪只手套，哪只就暖起来。烘好一只，换另一只。|Warm each mitten by the fire. Swap them once the first one is dry.",
        )}
      </p>
      <div className="hem-clothes">
        {dry.map((n, i) => (
          <button key={i} onClick={() => turn(i)} aria-pressed={side === i}>
            <svg viewBox="0 0 94 102" width="66" height="68" style={{ transform: i ? "scaleX(-1)" : "" }}>
              <path
                d="M21 16h44v24q10-14 18-4t-4 23l-14 12q-3 25-24 24T18 70Z"
                fill={n === 100 ? "#b8382a" : "#41636f"}
              />
              <path d="M16 12h52v15H16Z" fill="#d39349" />
              <path stroke="#ffedbc" strokeWidth="3" d="M42 38v40M25 58h34M30 45l25 26M54 45 30 71" />
            </svg>
            {side === i && n < 100 ? <Flame /> : n === 100 ? <Check /> : null}
            {n}%
          </button>
        ))}
      </div>
      <button className="hem-red" onClick={() => (ready ? finish({ dry: true }) : turn(1 - side))}>
        {ready ? <Check /> : <ArrowLeftRight />}
        {tr(ready ? "收下暖手套|Take mittens" : "轮换烘架|Swap mittens")}
      </button>
    </>
  );
}

function Tea({ tr, finish }) {
  const [levels, set] = useState([0, 0]);
  const [index, select] = useState(0);
  const [held, hold] = useState(false);
  const ready = levels[index] >= 64 && levels[index] <= 90;
  const full = levels[index] > 90;
  useEffect(() => {
    if (!held) return;
    const timer = setInterval(
      () => set((old) => old.map((n, i) => (i !== index ? n : Math.min(100, n + 2)))),
      42,
    );
    return () => clearInterval(timer);
  }, [held, index]);
  function end() {
    hold(false);
  }
  return (
    <>
      <h3>{tr("两碗热奶茶|Two bowls of milk tea")}</h3>
      <p>
        {tr(
          "一碗给自己，一碗给掌柜。按住倒茶，茶面到金线间松手。|One for you, one for Na. Hold to pour and release in the gold band.",
        )}
      </p>
      <div className="hem-cups">
        {levels.map((n, i) => (
          <div key={i} aria-label={n + "%"} className={index === i ? "hem-pouring" : ""}>
            <div style={{ height: n + "%" }} />
            <i />
            <span>{n}%</span>
          </div>
        ))}
      </div>
      {held || (!ready && !full) ? (
        <button
          key="pour"
          className="hem-red hem-hold"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            hold(true);
          }}
          onLostPointerCapture={end}
          onPointerCancel={end}
          onPointerUp={end}
          onKeyDown={(e) => {
            if (e.code === "Space" || e.key === "Enter") hold(true);
          }}
          onKeyUp={end}
          onBlur={end}
        >
          <Coffee />
          {tr("按住倒茶|Hold to pour")}
        </button>
      ) : full ? (
        <button
          key="retry"
          className="hem-plain"
          onClick={() => set(levels.map((n, i) => (i === index ? 0 : n)))}
        >
          {tr("满过金线啦，再倒一碗|Over the line. Try again")}
        </button>
      ) : (
        <button
          key="confirm"
          className="hem-red"
          onClick={() => (index === 0 ? select(1) : finish({ tea: true }))}
        >
          {tr(index ? "一起喝茶|Share tea" : "再倒一碗|Next bowl")}
        </button>
      )}
    </>
  );
}
export default function Inn({ tr, book, save, api, close, note }) {
  const [view, go] = useState("entry");
  useEffect(() => {
    const game = api.current;
    game.room({ view, gift: book.gift });
    return () => game.room(null);
  }, [api, view, book.gift]);
  function finish(changes) {
    save("inn", changes);
    api.current.cue(changes.gift ? "win" : "bell");
    note(
      changes.gift
        ? "羊纹缎带已挂在客栈，手账里可以重看|Ribbon hung. See it in your journal."
        : changes.tea
          ? "一人一碗，过年好！|Two warm bowls. Happy New Year!"
          : "手套烘暖了|Warm mittens",
    );
    go("entry");
  }
  return (
    <div className="hem-immersive hem-indoors">
      <div className="hem-scene-top">
        <button onClick={view === "entry" ? close : () => go("entry")}>
          <DoorOpen />
          {tr(view === "entry" ? "出门|Outside" : "回到炉边|Back")}
        </button>
        <b>{tr("暖炉客栈|Hearth inn")}</b>
      </div>
      <div className={"hem-paper hem-dock " + (view === "entry" ? "hem-wide" : "")}>
        {view === "entry" && (
          <>
            <h3>{tr("掌柜 · 娜姐|Na · innkeeper")}</h3>
            <p>
              {tr(
                book.gift
                  ? "你织的缎带挂好了，等下一个进门的人瞧见。|Your ribbon hangs on the wall, waiting for the next visitor."
                  : "进来坐。先暖暖手，或是挑几根彩线，织一件过年礼。|Come in. Warm your hands or choose some yarn for a New Year gift.",
              )}
            </p>
            <div className="hem-options">
              {[
                [Flame, "mittens", "烘手套|Mittens", book.dry],
                [Coffee, "tea", "倒奶茶|Milk tea", book.tea],
                [Gift, "loom", "织缎带|Weave", book.gift],
              ].map(([Icon, key, label, done]) => (
                <button key={key} onClick={() => go(key)}>
                  {done ? <Check /> : <Icon />}
                  {tr(label)}
                </button>
              ))}
            </div>
          </>
        )}
        {view === "mittens" && <Mittens {...{ tr, finish }} />}
        {view === "tea" && <Tea {...{ tr, finish }} />}
        {view === "loom" && <Loom {...{ tr, book, finish }} />}
      </div>
    </div>
  );
}
