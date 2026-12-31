import {nightShells} from "../../station-ui/night-shells.mjs";
import { lanternModels } from "../../station-ui/lantern-models.mjs";
import { walkAxes, editableOrModified, WALK_KEYS } from "../../station-ui/travel-controls.mjs";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { district, gongView, nearby, location, clamp, ease, mix, distance, wrap, radiansTo } from "./district.mjs";
import { navigatorFor } from "./navigation.mjs";
import { lighting } from "./lighting.mjs";
import { hosts, troupe } from "./actors.mjs";
import { illuminations, paperShower } from "./effects.mjs";
import { counter, lanterns, gongStriker } from "./festive.mjs";

const base = "/places/chaoyang/";
function dispose(scene) {
  const used = new Set();
  scene.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry) used.add(o.geometry);
    if (o.material) used.add(o.material);
    if (o.material?.map) used.add(o.material.map);
  });
  for (const item of used) item.dispose();
}

async function load(signal) {
  async function asset(file) {
    const response = await fetch(base + file, { signal });
    if (!response.ok) throw new Error("Chaoyang scenery " + response.status);
    return response;
  }
  const area = district((await (await asset("walk.json")).json()).zones[0]);
  const assetData = await asset(area.model);
  const bytes = await new Response(assetData.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  signal.throwIfAborted();
  const { scene: root } = await new GLTFLoader().parseAsync(bytes, base);
  if (signal.aborted) { dispose(root); signal.throwIfAborted(); }
  return { root, area };
}

const face = (x, y, h, tx, ty, th, fov = 61) => ({
  x, y, h, yaw: Math.atan2(tx - x, ty - y),
  pitch: Math.atan2(th - h, Math.hypot(tx - x, ty - y)), fov,
});

// Cameras use the route's arc length so a column stays together when turning
// and the last pair never clips through the first. No daily show schedule.
export function frame(area, show, aspect) {
  const tall = aspect < .84;
  const { route } = area;
  const { id, angle = 0, elapsed = 0, view = 0 } = show;
  let camera, photo = null, lead = null;
  let pose = elapsed * Math.PI * 1.46;
  if (id === "camera") {
    camera = { ...show.base };
  } else if (id === "square" || id === "call") {
    // Stay in front of the leading pair, even on the close view. On a phone
    // frame one face instead of losing both heads off the edges of the shot.
    const listening = id === "call";
    lead = 11.62 + (listening ? 0 : Math.min(1, elapsed / 5.6) * 4.2);
    const [, front] = route.at(lead);
    // Below this width a two-shot crops both faces. Fit the whole
    // headdress of each lead, including lateral movement, on wider screens.
    const solo = aspect < 1.15;
    const x = solo ? 1.16 : 0;
    const field = solo ? 57 : clamp(Math.atan(1.8 / (2.67 * aspect)) * 360 / Math.PI,45,63);
    if (listening) pose = .96 + .29 * Math.sin(elapsed * 2.35) - (show.strike || 0);
    camera = angle || listening ? face(x, front - (solo ? 2.39 : 2.94), 1.49, x, front, 1.36, field)
      : face(-1.4, -25.7, 1.46, 3.32, -1, tall ? 10.16 : 9.61, tall ? 76 : 68);
  } else if (id === "counter") {
    const [x,y]=hosts[show.shop];
    const sideBySide=aspect>=1.1;
    camera=face(x+2.73,y-.24,1.63,x,y,1.55,sideBySide ? 43 : 68);
    camera.anchor=sideBySide ? [.23,.435] : [.5,.195];
  } else if (id === "echo") {
    const {x,h,fov}=gongView(aspect);
    camera=face(x,-30,h,-17,-30,h,fov);
  } else if (id === "lights") {
    const x = show.road ?? [-3,21,92][show.gate];
    const bend=ease(clamp((x-83)/9,0,1));
    camera = face(x,-45-3*bend,2.29, x+8-7*bend,-45-18*bend,2.18,tall ? 65 : 53);
  } else if (id === "encore") {
    camera = face(93,-56.32,1.56,93,-59.7,1.02,tall ? 61 : 54);
  } else if (id === "give" || id === "homecoming") {
    const finish = id === "homecoming";
    const pull = finish ? (show.still ? 1 : ease(clamp(elapsed / 4.2, 0, 1))) : 0;
    const x = 93 + (1 - show.pick) * 1.74 * (1 - pull * (tall ? .065 : .8));
    camera = face(x, -56.94 + pull * 1.98, 1.49, x, -59.7, 1.36 - pull * .23, tall ? 53 : 48);
    if (finish) lead = route.total;
  } else if (id === "turn") {
    const t = clamp(view, 0, 1);
    const s = t * 2 - .62 * t * (1 - t);
    lead = mix(route.lengths[2] - 4.5, route.lengths[4] + 16, s / 2);
    pose = Math.PI * (1.05 * elapsed + .037 * elapsed ** 2);
    const [x, y] = route.at(lead - 4.75);
    camera = angle ? face(7.5, -38, 3.62, x, y, 1.12, tall ? 73 : 60)
      : face(-5.48, -48.8, 1.63, x, y, 1.21, tall ? 70 : 57);
  } else if (id === "follow") {
    lead = mix(14, route.total, view);
    const along = Math.max(0, lead - 4.66);
    const [x, y] = route.at(along);
    const yaw = route.heading(along);
    const [ax, ay] = route.at(lead + 5.62);
    const side = angle ? 1 : -1;
    camera = face(ax + side * 5.32 * Math.cos(yaw), ay - side * 5.32 * Math.sin(yaw),
      angle ? 4.17 : 2.37, x, y, 1.58, tall ? 74 : 62);
  } else if (id === "finale") {
    lead = route.total;
    const x = angle ? 88.8 : 93;
    camera = face(x, -52.25, 2.03, 93, -63.6, 1.67, tall ? 71 : 60);
    photo = [angle ? 90.56 : 93, tall ? -56.72 : -55.97, angle ? -.41 : 0];
  } else if (id === "terrace") {
    camera = angle ? face(2.34, -22, .89, 14, 16, 14.32, tall ? 78 : 71)
      : face(8.5, -22.76, .9, 14, 16, 13.93, tall ? 78 : 71);
    const range = tall ? 7.91 : 7.36;
    photo = [camera.x + range * Math.sin(camera.yaw), camera.y + range * Math.cos(camera.yaw),
      Math.PI + camera.yaw];
  }
  if (camera) {
    camera.pitch += show.tilt || 0;
    camera.yaw += show.pan || 0;
    if (id!=="echo") camera.fov = clamp(camera.fov / (show.zoom ?? 1), 34, 84);
  }
  return { camera, photo, lead, pose };
}

export async function startWorld(canvas, signal, onHud, onProblem, onStep, onVisit, firework) {
  const { root, area } = await load(signal);
  const nav = navigatorFor(area);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(68, 1, .065, 320);
  scene.add(root);
  const compact = matchMedia("(pointer:coarse)").matches || canvas.clientWidth < 700;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (error) {
    dispose(scene);
    throw error;
  }
  const lights = lighting(scene, root, renderer, compact);
  counter(scene);
  const lamps = lanterns(scene);
  const trailLights = lanternModels(scene, "chaoyang", { area }, compact);
  const showShells=nightShells(scene,firework);
  const strikeGong = gongStriker(scene);
  const actors = troupe(scene, area.route);
  const blooms = illuminations(scene);
  const papers = paperShower(scene);
  const on = (o, name, f) => o.addEventListener(name, f, { signal });
  const keys = new Set(), stick = { x: 0, y: 0 };
  const ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  let pos, yaw, pitch, drag, walking, lastHud = -Infinity, walkPhase = 0;
  let elapsed = 0, last = performance.now(), lastFoot = 0, running = true;
  let locked = false, mode = 0, reduced = false, show = null, guest = null, practice;
  let clockOffset = 0, targetOffset = 0, partner = null;
  const stop = () => { keys.clear(); stick.x = stick.y = 0; drag = null; };
  const cancel = () => { walking = null; lastHud = -Infinity; };
  function standAt(id) {
    const spot = area.stops[id];
    pos = [...spot.pos];
    yaw = spot.yaw;
    pitch = spot.pitch;
    stop(); cancel();
  }
  standAt("square");

  // Choose a reachable resident near the middle of the view. Project the
  // label from the same metre coordinates as the person. A wall between
  // the walker and that resident's doorstep hides the hint.
  const tagPosition = new T.Vector3();
  function resident(near) {
    if (near || walking || show) return null;
    let selected = null, best = 16;
    for (const [id, [x, y]] of Object.entries(hosts)) {
      const d = Math.hypot(pos[0]-x, pos[1]-y);
      if (d > 13.5 || d < 1.42 || !nav.clear(pos,area.stops[id].pos)) continue;
      const q = tagPosition.set(x,2.12,-y).project(cam);
      const u = (q.x+1)*.5, v = (1-q.y)*.5;
      if (q.z < -1 || q.z >= 1 || u*width < 77 || (1-u)*width < 94 ||
        v*height < 154 || (1-v)*height < 119) continue;
      const score = d + Math.abs(q.x)*5;
      if (score < best) {
        best = score;
        selected = { id, x: Math.round(u*width), y: Math.round(v*height) };
      }
    }
    return selected;
  }

  function faceFriend(target) {
    const delta = distance(pos, target);
    if (delta > .1) yaw = radiansTo(pos, target);
    pitch = -.167;
    stop(); cancel();
  }
  function guide(target, id) {
    const path = id ? nav.findStreet(pos, target) : nav.find(pos, target);
    if (!path) return false;
    stop();
    walking = { path, id };
    lastHud = -Infinity;
    return true;
  }

  on(window, "keydown", e => {
    if (locked || e.defaultPrevented || editableOrModified(e) || !WALK_KEYS.includes(e.code)) return;
    e.preventDefault();
    cancel(); keys.add(e.code);
  });
  on(window, "keyup", e => keys.delete(e.code));
  on(window, "blur", stop);
  on(document, "visibilitychange", () => { stop(); last = performance.now(); });
  on(canvas, "webglcontextlost", e => {
    e.preventDefault();
    running = false;
    onProblem();
  });
  on(canvas, "pointerdown", e => {
    if ((locked && !show?.photo) || drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
  });
  on(canvas, "pointermove", e => {
    if (drag?.id !== e.pointerId) return;
    const x = drag.x - e.clientX, y = e.clientY - drag.y;
    drag.moved += Math.hypot(x, y);
    drag.x = e.clientX; drag.y = e.clientY;
    if (show?.photo) {
      show.pan = clamp((show.pan || 0) + x * .0022, -.45, .45);
      show.tilt = clamp((show.tilt || 0) + y * .0022, -.51, .47);
    } else if (!locked) {
      yaw += x * .0045;
      pitch = clamp(pitch + y * .0045, -1.18, 1.38);
      if (drag.moved > 4) cancel();
    }
  });
  on(canvas, "pointerup", e => {
    if (drag?.id !== e.pointerId || drag.moved > 6 || locked) return;
    const bounds = canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(2 * (e.clientX - bounds.left) / bounds.width - 1,
      1 - 2 * (e.clientY - bounds.top) / bounds.height), cam);
    const hit = ray.ray.intersectPlane(ground, new T.Vector3());
    if (!hit) return;
    const target = [hit.x, -hit.z];
    if (distance(pos, target) < 27 && nav.free(...target)) guide(target);
  });
  on(canvas, "lostpointercapture", e => { if (drag?.id === e.pointerId) drag = null; });

  function move(dt) {
    if (locked) return 0;
    const before = pos;
    const held = name => Number(keys.has(name));
    const {forward:f,right:r,turn}=walkAxes(held,stick.x,stick.y);
    yaw += turn * dt * 1.91;
    if (f || r) {
      const d = dt * 4.83 / Math.max(1, Math.hypot(f, r));
      pos = nav.slide(pos, (f * Math.sin(yaw) + r * Math.cos(yaw)) * d,
        (f * Math.cos(yaw) - r * Math.sin(yaw)) * d);
    } else if (walking) {
      const next = walking.path[0];
      const d = distance(pos, next);
      const aim = radiansTo(pos, next);
      const delta = wrap(aim - yaw);
      const step = Math.min(d, dt * 6.6 * clamp(1 - Math.abs(delta) * .52, .08, 1));
      yaw += delta * (1 - Math.exp(-dt * 6.3));
      pitch = mix(pitch, -.039, 1 - Math.exp(-dt * 4));
      pos = d <= step ? next : pos.map((x, i) => mix(x, next[i], step / d));
      if (d <= step) walking.path.shift();
      if (!walking.path.length) {
        if (walking.friend) faceFriend(walking.friend);
        else if (walking.id) {
          const { id, speak } = walking;
          standAt(id);
          if (speak) onVisit(id);
        }
        else cancel();
      }
    }
    const length = distance(before, pos);
    walkPhase += length;
    if (walkPhase - lastFoot > 1.15) { onStep(); lastFoot = walkPhase; }
    return length;
  }

  let width = 0, height = 0, ratio = 0, lastState, latestSky;
  // A still view needs only a little movement. Repaint every input frame
  // while walking, and leave the GPU free under an opaque activity panel.
  let precision = 1, slow = 0;
  function render(dt) {
    if (!running) return;
    const moving = move(dt);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!(w && h)) return;
    const dpr = Math.min(devicePixelRatio, compact ? 1.6 : 1.35, Math.sqrt(1920000 / (w * h))) * precision;
    if (width !== w || height !== h || dpr !== ratio) {
      width = w; height = h; ratio = dpr;
      renderer.setDrawingBufferSize(w, h, ratio);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    const tall = cam.aspect < .84;
    const { camera, photo, lead = null, pose = 0 } = show ? frame(area, show, cam.aspect) : {};
    const target = camera || { x: pos[0], y: pos[1], h: 1.62, yaw, pitch, fov: tall ? 76 : 68 };
    if (cam.fov !== target.fov) { cam.fov = target.fov; cam.updateProjectionMatrix(); }
    // Shift the optical centre, not the actor. The same shopkeeper stays at
    // their real counter in the street and while the player works beside them.
    if (target.anchor) {
      const dx=w*(.5-target.anchor[0]), dy=h*(.5-target.anchor[1]);
      const view=cam.view;
      if (!view?.enabled || view.offsetX!==dx || view.offsetY!==dy || view.width!==w || view.height!==h)
        cam.setViewOffset(w,h,dx,dy,w,h);
    } else if (cam.view?.enabled) cam.clearViewOffset();
    const bob = !reduced && moving ? Math.sin(walkPhase * 5.45) * .023 : 0;
    cam.position.set(target.x, target.h + bob, -target.y);
    cam.rotation.set(target.pitch, -target.yaw, 0, "YXZ");
    clockOffset = mix(clockOffset, targetOffset, 1 - Math.exp(-dt * 1.5));
    const key = show?.shop ? [...hosts[show.shop].slice(0,2),Math.PI/2] : show?.trio ? [target.x,-59.7,0] : show?.id === "call" ? [target.x,-13.81,Math.PI] : photo;
    const sky = lights.update(cam, elapsed, show?.night ? 4 : mode, reduced, Date.now() + clockOffset, key);
    lamps(cam,show,reduced);
    trailLights(cam, reduced ? 0 : elapsed, sky.weights[3], !show && !practice);
    showShells(cam, reduced ? 0 : elapsed, sky.weights[3], !show && !practice);
    strikeGong(show,reduced);
    if (!partner || !guest || reduced || distance(guest, partner) > 8) guest = partner;
    else {
      const k = 1 - Math.exp(-dt * 7.3);
      guest = [mix(guest[0], partner[0], k), mix(guest[1], partner[1], k),
        guest[2] + wrap(partner[2] - guest[2]) * k];
    }
    actors({ camera: cam, time: elapsed, motion: !reduced, lead, photo, guest,
      pose: reduced ? .87 : pose, playing: practice, show });
    blooms(elapsed, show?.id === "terrace" && show.blooms, reduced || show?.still);
    papers(show,reduced);
    renderer.render(scene, cam);
    latestSky = sky;
    if (elapsed - lastHud > .115) {
      report(sky);
      lastHud = elapsed;
    }
  }
  function report(sky) {
    const near = nearby(area.stops, pos);
    const path = walking ? [pos, ...walking.path] : [];
    let remaining = 0;
    for (let i = 1; i < path.length; i++) remaining += distance(path[i], path[i - 1]);
    const heading = wrap(yaw);
    const guiding = walking?.id || (walking ? "point" : null);
    if (lastState?.pos !== pos || lastState.yaw !== heading || lastState.pitch !== pitch ||
        lastState.width !== width || lastState.height !== height || lastState.clock !== sky.clock ||
        lastState.guiding !== guiding || lastState.phase !== sky.phase) {
      lastState = { pos, yaw: heading, pitch, width, height, near, resident: resident(near),
        place: near ? area.stops[near].name : location(pos),
        phase: sky.phase, clock: sky.clock, guiding, remaining: Math.ceil(remaining), path };
      onHud(lastState);
    }
  }
  // A background invitation tab can be throttled before its first animation
  // frame. Prepare its initial view without keeping the GPU running offscreen.
  render(0);
  renderer.setAnimationLoop(now => {
    if (document.hidden || !running) return;
    const active = (show && !show.still) || (walking && !locked) || drag || stick.x || stick.y || keys.size;
    const interval = show?.shop ? (reduced ? 200 : 40) : active ? (compact ? 22 : 14) : locked ? (show ? 75 : 600) : reduced ? 470 : 67;
    if (now - last < interval && now > last && lastHud !== -Infinity) return;
    if (active && (now - last > 62)) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 12 && precision > .72) { precision *= .85; slow = 0; }
    const dt = clamp((now - last) / 1000, 0, .12);
    last = now; elapsed += dt;
    render(dt);
  });
  function release() {
    running = false;
    renderer.setAnimationLoop(null);
    dispose(scene); lights.dispose(); renderer.dispose();
  }
  on(signal, "abort", release);
  return {
    area, cancel, findPath: nav.findStreet,
    focus(id) {
      standAt(id);
      // A receipt can open immediately after a jump. Reflect the new stop
      // even while animation is throttled behind a workshop or a hidden tab.
      if (latestSky) report(latestSky);
    },
    meet(target) {
      const p = target?.slice(0, 2);
      if (!p) return false;
      if (distance(pos, p) >= 1.4 && distance(pos, p) < 3 && nav.clear(pos,p)) {
        faceFriend(p);
        return true;
      }
      // Leave two metres between the cameras. Standing at the same point
      // would make both avatars disappear inside the near clipping plane.
      const aim = distance(pos, p) < .2 ? target[2] : radiansTo(p, pos);
      for (const delta of [0,.7,-.7,1.5,-1.5,2.4,-2.4,Math.PI]) {
        const goal = [p[0] + Math.sin(aim+delta)*2.21, p[1] + Math.cos(aim+delta)*2.21];
        if (nav.clear(goal, p) && guide(goal)) {
          walking.friend = p;
          return true;
        }
      }
      return false;
    },
    guide(id, speak = false) {
      if (!guide(area.stops[id].pos, id)) return false;
      walking.speak = speak;
      return true;
    },
    stick(x, y) {
      stick.x = x; stick.y = y;
      if (x || y) cancel();
    },
    lock(value) {
      locked = value;
      if (value) stop();
    },
    adjust(next) { mode = next.mode; reduced = next.reduced; lastHud = -Infinity; },
    stage(next) {
      if (next?.id === "camera") next.base = { x: pos[0], y: pos[1], h: 1.62, pitch, yaw, fov: cam.aspect < .84 ? 76 : 68 };
      show = next;
      lastState = undefined;
      lastHud = -Infinity;
    },
    practice(id) { practice = id; },
    get birds() { return !locked && lastState?.phase !== 4 && !["tea","gong","card","drum"].includes(lastState?.near); },
    position() { return [...pos, wrap(yaw)].map(n => Math.round(n * 100) / 100); },
    guest(next, offset = 0) { partner = next; targetOffset = offset; },
    capture(view) {
      const previous = show;
      if (view && show) show = { ...show, ...view };
      try { render(0); return canvas; }
      finally { show = previous; }
    },
  };
}
