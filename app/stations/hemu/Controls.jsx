import { useEffect, useRef, useState } from "react";
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Eye, UserRound, X } from "lucide-react";

// Only live views mount this control. V cannot change the lens while
// composing a photo, handing off a gift or operating a close-up tool.
export function ViewSwitch({ first, toggle, tr }) {
  useEffect(() => {
    function shortcut(e) {
      if (e.code !== "KeyV" || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      if (e.target.closest?.("input,textarea,select,[contenteditable]")) return;
      e.preventDefault();
      toggle();
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [toggle]);
  const Icon = first ? UserRound : Eye;
  const label = tr(first ? "切换到第三视角|Switch to third person" : "切换到第一视角|Switch to first person");
  return (
    <button
      className="hem-perspective"
      aria-label={label}
      title={label + " (V)"}
      aria-keyshortcuts="V"
      onClick={(e) => {
        if (e.detail) e.currentTarget.blur();
        toggle();
      }}
    >
      <Icon size={17} />
      {tr(first ? "第三视角|3rd person" : "第一视角|1st person")}
      <kbd>V</kbd>
    </button>
  );
}

export function Panel({ title, close, tr, children, tag, kind = "" }) {
  return (
    <div className={"hem-paper hem-card " + kind} aria-label={title} role="dialog" aria-modal="true">
      <div className="hem-page-top">
        <div>
          {tag && <small className="hem-tag">{tag}</small>}
          <h2>{title}</h2>
        </div>
        <button className="hem-x" onClick={close} aria-label={tr("关闭|Close")}>
          <X />
        </button>
      </div>
      {children}
    </div>
  );
}

export function Joystick({ api, tr }) {
  const hold = useRef(null);
  const [offset, set] = useState([0, 0]);
  function move(e) {
    if (hold.current !== e.pointerId || !api.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.x - r.width / 2,
      y = e.clientY - r.y - r.height / 2;
    const norm = Math.max(r.width * 0.31, Math.hypot(x, y));
    const u = x / norm,
      v = y / norm;
    set([u * r.width * 0.27, v * r.height * 0.27]);
    api.current.moveStick(u, -v);
  }
  function end() {
    api.current?.moveStick(0, 0);
    hold.current = null;
    set([0, 0]);
  }
  return (
    <div
      role="group"
      className="hem-stick"
      aria-label={tr("移动摇杆|Movement stick")}
      onPointerDown={(e) => {
        if (hold.current != null) return;
        hold.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onLostPointerCapture={end}
      onPointerCancel={end}
    >
      <ChevronUp />
      <ChevronRight />
      <ChevronDown />
      <ChevronLeft />
      <i style={{ transform: "translate(" + offset[0] + "px," + offset[1] + "px)" }} />
    </div>
  );
}

export function Peak() {
  return (
    <svg viewBox="0 0 44 44" fill="none" aria-hidden="true" className="hem-mark">
      <rect x="1" y="1" width="42" height="42" rx="13" fill="#b83b28" stroke="#e4b37e" strokeWidth="1.4" />
      <circle cx="29" cy="12.6" r="4.1" fill="#ffe9b0" />
      <path d="M5 28 17 11l9 12 4-5 9 11-10-6-3 3-9-8Z" fill="#fff0d1" />
      <path
        d="M7 30l10-7 10 7M14 29v5h6v-5m6 2 5 3m-4-6 9 5"
        stroke="#ffe5b7"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}
