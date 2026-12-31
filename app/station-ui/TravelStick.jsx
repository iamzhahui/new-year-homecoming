"use client";

import { useEffect, useRef } from "react";
import { stickAxes } from "./travel-controls.mjs";

// Engines receive right / forward in the same coordinates as walkAxes.
// A second finger can look around on the canvas without stealing the stick.
export function TravelStick({ className, tr, onStart, onMove }) {
  const active = useRef(null);

  function release(e) {
    const drag = active.current;
    if (!drag || (e?.pointerId != null && drag.id !== e.pointerId)) return;
    active.current = null;
    if (drag.node.hasPointerCapture?.(drag.id)) drag.node.releasePointerCapture(drag.id);
    drag.node.removeAttribute("data-direction");
    drag.node.style.removeProperty("--stick-x");
    drag.node.style.removeProperty("--stick-y");
    drag.move(0, 0);
  }

  useEffect(() => {
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
      release();
    };
  }, []);

  function move(e) {
    const drag = active.current;
    if (!drag || drag.id !== e.pointerId) return;
    const { right, forward, direction } = stickAxes(drag.node.getBoundingClientRect(), e.clientX, e.clientY);
    drag.node.dataset.direction = direction;
    drag.node.style.setProperty("--stick-x", right * 65 + "%");
    drag.node.style.setProperty("--stick-y", -forward * 65 + "%");
    drag.move(right, forward);
  }

  function start(e) {
    if (active.current || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    active.current = { id: e.pointerId, node: e.currentTarget, move: onMove };
    onStart?.();
    move(e);
  }

  return <div className={className + " nyh-stick"} role="group" aria-label={tr("移动摇杆|Movement stick")}
    aria-keyshortcuts="W A S D ArrowUp ArrowDown" onContextMenu={e => e.preventDefault()}
    onPointerDown={start} onPointerMove={move} onPointerUp={release}
    onPointerCancel={release} onLostPointerCapture={release}>
    <div aria-hidden="true" className="nyh-stick-arrow up" />
    <div aria-hidden="true" className="nyh-stick-arrow right" />
    <div aria-hidden="true" className="nyh-stick-arrow down" />
    <div aria-hidden="true" className="nyh-stick-arrow left" />
    <div aria-hidden="true" className="nyh-stick-thumb" />
  </div>;
}
