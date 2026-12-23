import * as T from "three";
import { clamp } from "./valley.mjs";

// Camera projection, accessible hit targets and drag capture share one set of
// anchors. No game progress lives in the DOM, or in a screen-space progress bar.
export function interaction(element, cam, tr) {
  const vec = new T.Vector3(),
    ray = new T.Raycaster();
  const plane = new T.Plane();
  const points = new Map();
  let epoch = 0,
    width = 1,
    height = 1,
    left = 0,
    top = 0,
    held = null,
    controller;
  const ac = new AbortController();
  const listen = (node, event, cb) => node.addEventListener(event, cb, { signal: ac.signal });
  function project(point) {
    if (point.isObject3D) point.getWorldPosition(vec);
    else if (point.isVector3) vec.copy(point);
    else vec.fromArray(point);
    vec.project(cam);
    return { x: (1 + vec.x) * 0.5 * width, y: (1 - vec.y) * 0.5 * height, z: vec.z };
  }
  function through(e, axis, coordinate) {
    plane.normal.set(0, 0, 0);
    plane.normal[axis] = 1;
    plane.constant = -coordinate;
    ray.setFromCamera({ x: (e.x / width) * 2 - 1, y: 1 - (e.y / height) * 2 }, cam);
    return ray.ray.intersectPlane(plane, new T.Vector3());
  }
  function begin() {
    epoch++;
    const rect = element.getBoundingClientRect();
    ({ width, height, left, top } = rect);
  }
  function mark(name, anchor, label, options = {}) {
    cam.updateMatrixWorld();
    const { x, y, z } = project(anchor);
    if (z > 1 || z < -1 || (!options.edge && (x < 0 || x > width)) || y < 0 || y > height) return;
    let item = points.get(name);
    if (!item) {
      const node = document.createElement("button");
      node.type = "button";
      node.dataset.handle = name;
      element.append(node);
      item = { node };
      points.set(name, item);
    }
    const { node } = item;
    const text = tr(label);
    const style = options.style || "tag";
    Object.assign(item, { x, y, epoch, object: options.mesh, radius: options.radius || 38 });
    if (node.getAttribute("aria-label") !== text) node.setAttribute("aria-label", text);
    const show = style === "tag" || style === "goal" || style === "done";
    if (node.textContent !== (show ? text : "")) node.textContent = show ? text : "";
    const cls = "hem-anchor hem-anchor-" + style + (held?.name === name ? " hem-grabbed" : "");
    if (node.className !== cls) node.className = cls;
    node.hidden = false;
    const px = clamp(
      x + (options.ox || 0),
      show ? node.offsetWidth / 2 + 6 : 12,
      width - (show ? node.offsetWidth / 2 + 6 : 12),
    );
    const py = clamp(y + (options.oy ?? (show ? -37 : 0)), 24, height - 22);
    node.style.transform = "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) + "px,0) translate(-50%,-50%)";
  }
  function finish() {
    for (const item of points.values()) if (item.epoch !== epoch) item.node.hidden = true;
  }
  function hit(x, y, target, except) {
    const key = target?.dataset?.handle;
    if (key && key !== except && points.get(key)?.epoch === epoch) return key;
    let best = null,
      score = Infinity;
    ray.setFromCamera({ x: (x / width) * 2 - 1, y: 1 - (y / height) * 2 }, cam);
    for (const [id, a] of points) {
      if (a.epoch !== epoch || id === except) continue;
      const d = Math.hypot(x - a.x, y - a.y) / a.radius;
      if (d < 0.58 && d - 2e4 < score) {
        best = id;
        score = d - 2e4;
        continue;
      }
      if (a.object) {
        const first = ray.intersectObject(a.object, true)[0];
        if (first && first.distance - 1e4 < score) {
          best = id;
          score = first.distance - 1e4;
        }
      }
      if (d < 1 && d < score) {
        best = id;
        score = d;
      }
    }
    return best;
  }
  function send(type, x, y, over) {
    const h = held;
    if (!h) return;
    const dx = x - h.x,
      dy = y - h.y;
    h.distance += Math.hypot(dx, dy);
    h.x = x;
    h.y = y;
    controller?.touch?.({
      type,
      x,
      y,
      dx,
      dy,
      startX: h.startX,
      startY: h.startY,
      width,
      height,
      name: h.name,
      over,
      distance: h.distance,
      tap: h.distance < 12,
      key: h.key,
      duration: (performance.now() - h.time) * 0.001,
    });
  }
  function cancel() {
    if (held) send("cancel", held.x, held.y);
    held = null;
  }
  function start(name, x, y, pointerId, key = false) {
    held = { name, x, y, startX: x, startY: y, distance: 0, pointerId, key, time: performance.now() };
    send("start", x, y, name);
  }
  listen(element, "pointerdown", (e) => {
    if (held || e.button !== 0) return;
    const x = e.clientX - left,
      y = e.clientY - top;
    element.setPointerCapture(e.pointerId);
    e.preventDefault();
    start(hit(x, y, e.target), x, y, e.pointerId);
  });
  for (const type of ["pointermove", "pointerup"])
    listen(element, type, (e) => {
      if (!held || e.pointerId !== held.pointerId) return;
      const x = e.clientX - left,
        y = e.clientY - top;
      const end = type === "pointerup";
      send(end ? "end" : "move", x, y, hit(x, y, document.elementFromPoint(e.clientX, e.clientY), held.name));
      if (end) held = null;
    });
  for (const type of ["lostpointercapture", "pointercancel"])
    listen(element, type, (e) => {
      if (held?.pointerId === e.pointerId) cancel();
    });
  listen(element, "keydown", (e) => {
    if (!["Enter", "Space"].includes(e.code) || !e.target.dataset.handle) return;
    e.preventDefault();
    const name = e.target.dataset.handle;
    const p = points.get(name);
    if (!held && !e.repeat && p?.epoch === epoch) start(name, p.x, p.y, -1, true);
  });
  listen(window, "keyup", (e) => {
    if (held?.key && ["Enter", "Space"].includes(e.code)) {
      send("end", held.x, held.y);
      held = null;
    }
  });
  listen(window, "blur", cancel);
  listen(document, "visibilitychange", cancel);
  return {
    mark,
    project,
    through,
    begin,
    finish,
    cancel,
    bind(game) {
      controller = game;
    },
    dispose() {
      cancel();
      ac.abort();
      points.clear();
      element.replaceChildren();
    },
    get width() {
      return width;
    },
    get height() {
      return height;
    },
    get held() {
      return held;
    },
  };
}

// Drag along the projected path of a loose end. The cord follows the hand,
// falls back after a miss or cancellation, and settles itself on a keyboard tap.
export function fastener(deck, source, target) {
  let fraction = 0,
    held = false,
    latched = false,
    dx = 0,
    dy = 0,
    from = 0,
    startAnchor,
    goalAnchor;
  return {
    get held() {
      return held;
    },
    get fraction() {
      return fraction;
    },
    get latched() {
      return latched;
    },
    reset() {
      held = latched = false;
      fraction = 0;
    },
    touch(e) {
      if (latched || e.name !== source) return;
      if (e.type === "start") {
        const start = deck.project(startAnchor);
        const end = deck.project(goalAnchor);
        dx = end.x - start.x;
        dy = end.y - start.y;
        from = fraction;
        held = true;
      } else if (held && e.type === "move") {
        const along = ((e.x - e.startX) * dx + (e.y - e.startY) * dy) / Math.max(64, dx * dx + dy * dy);
        fraction = clamp(from + (1 - from) * along, 0, 1);
      } else if (e.type === "end" || e.type === "cancel") {
        latched = held && e.type === "end" && (e.tap || fraction > 0.69 || e.over === target);
        held = false;
      }
    },
    mark(tip, goal, label, goalLabel, object) {
      startAnchor = tip;
      goalAnchor = goal;
      if (latched) return;
      deck.mark(source, tip, label, {
        mesh: object,
        style: held ? "clear" : "tag",
        oy: held ? 0 : -45,
        radius: 48,
      });
      deck.mark(target, goal, goalLabel, { style: "spot", radius: 34 });
    },
    frame(dt) {
      if (!held) fraction = clamp(fraction + (latched ? 1 : -1) * dt * 3.27, 0, 1);
      return latched && fraction === 1;
    },
  };
}
