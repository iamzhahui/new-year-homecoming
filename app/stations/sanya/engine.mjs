import { lanternModels } from "../../station-ui/lantern-models.mjs";
import { walkAxes, editableOrModified, WALK_KEYS } from "../../station-ui/travel-controls.mjs";
import * as T from 'three';
import {
  BY_ID,
  STOPS,
  REGIONS,
  clamp,
  distance,
  heading,
  turn,
  footpath,
  canStand,
  floorAt,
  inside,
  smooth,
} from './atlas.mjs';
import { group, workshop, loadKit, release } from './props.mjs';
import { traveler, hosts, reclinedLegs } from './people.mjs';
import { weather, ground } from './weather.mjs';
import { buildBay, sailing } from './bay.mjs';
import { soundscape } from './sound.mjs';

const builders = {
  bay: async () => buildBay,
  park: async () => (await import('./park.mjs')).buildPark,
  town: async () => (await import('./west.mjs')).buildTown,
  cape: async () => (await import('./west.mjs')).buildCape,
};
const pressKeys = ['Space', 'Enter', 'KeyE'];
const tmp = new T.Vector3();
function axes(yaw, forward, side) {
  return {
    x: Math.sin(yaw) * forward + Math.cos(yaw) * side,
    z: -Math.cos(yaw) * forward + Math.sin(yaw) * side,
  };
}

export async function start(canvas, signal, api, report, prefs, onAction) {
  const kit = await loadKit(signal);
  if (signal.aborted) {
    Object.values(kit).forEach((g) => g.dispose());
    return;
  }
  const keep = new Set(Object.values(kit));
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: !prefs.low,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(55, 1, 0.048, 390);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, prefs.low ? 1.05 : 1.65));
  const audio = soundscape(prefs),
    keys = new Set();
  const hold = { x: 0, y: 0 };
  let time = 0,
    world,
    actor,
    near,
    region,
    phase = prefs.phase,
    zoom = 5.42,
    pitch = 0.291,
    yaw = 0;
  let pathMemo, reportedWhere;
  let game,
    trip,
    seat,
    nearbySeat,
    route,
    drag,
    paused = false,
    loading = false,
    actionDown = false,
    lightTime,
    step = 0;
  let last = performance.now(),
    lastReport = 0,
    previousSize = '',
    parked = false,
    lastChair = false;
  const frameInterval = prefs.low ? 1000 / 30 : 1000 / 60;
  const focus = new T.Vector3(),
    eye = new T.Vector3();
  const down = (k) => Number(keys.has(k));
  const on = (target, type, fn, options) => target.addEventListener(type, fn, { ...options, signal });
  function resetInput() {
    if (drag?.captured) game?.point?.('cancel');
    keys.clear();
    hold.x = hold.y = 0;
    actionDown = false;
    drag = null;
  }
  function updatePlace(force = false) {
    const pos = actor.body.position;
    const closest = world.set.yard?.near(pos.x, pos.z)
      ? BY_ID.supper
      : STOPS.filter((p) => p.region === region && distance(pos, p) < 2.9).sort(
          (a, b) => distance(pos, a) - distance(pos, b)
        )[0];
    nearbySeat = world.art.seats
      .filter((s) => distance(pos, s) < 1.65)
      .sort((a, b) => distance(pos, a) - distance(pos, b))[0];
    if (force || near !== closest || !!nearbySeat !== lastChair) {
      lastChair = !!nearbySeat;
      near = closest;
      report({ near: near?.id || '', region, chair: lastChair });
    }
  }
  function centerAt(p, spawn = false) {
    region = p.region;
    yaw = p.yaw;
    pitch = prefs.first ? (spawn ? -0.044 : 0.105) : spawn ? 0.105 : 0.29;
    zoom = spawn ? 6.35 : 5.25;
    const x = p.x - (spawn ? (prefs.first ? 2.34 : 1.77) : 0),
      z = p.z;
    actor.body.position.set(x, floorAt(world.name, x, z) + 0.055, z);
    actor.body.rotation.set(0, Math.PI - yaw, 0);
    actor.body.visible = actor.shade.visible = true;
    actor.pose(time);
    if (p.id === 'rock') pitch = 0.34;
    if (p.id === 'supper' && prefs.first) pitch = x < 6.43 ? -0.104 : 0.067;
    if (p.id === 'horizon' && prefs.first) pitch = -0.065;
    route = null;
    pathMemo = reportedWhere = null;
    resetInput();
    updatePlace(true);
    report({ region, route: null, where: { x, z, yaw } });
  }
  async function travel(id, spawn = false) {
    const p = BY_ID[id];
    if (!p || loading || game || trip || seat) return;
    const name = REGIONS[p.region].scene;
    if (name !== world?.name) {
      loading = true;
      report({ loading: true });
      let next;
      try {
        const build = await builders[name]();
        if (signal.aborted) return;
        const root = new T.Group(),
          art = workshop(root, name, kit, prefs.low);
        const sky = weather(root, name, prefs.low);
        next = { root, name, art, sky };
        ground(root, name, prefs.low);
        next.set = build(art);
        next.hosts = hosts(art);
        next.actor = traveler(root, art);
        art.finish();
        // The coast and island share one bay scene. Other districts reuse local coordinates.
        next.trailLights = lanternModels(root, 'sanya', { STOPS, REGIONS, name, floorAt }, prefs.low);
        if (world) {
          world.sky.dispose();
          release(world.root, keep);
        }
        world = next;
        actor = world.actor;
        scene.fog = sky.fog;
        scene.add(root);
      } catch (e) {
        if (next) {
          next.sky.dispose();
          release(next.root, keep);
        }
        if (!world) throw e;
        console.error(e);
        report({ notice: '暂时没能抵达，请再试一次。|Could not get there. Please try again.' });
        return;
      } finally {
        loading = false;
        if (!signal.aborted) report({ loading: false });
      }
    }
    centerAt(p, spawn);
  }
  function pathTo(id) {
    const p = BY_ID[id];
    if (!p || region !== p.region || game || trip) return false;
    const { x, z } = actor.body.position;
    if (pathMemo?.id === id && pathMemo.x === x && pathMemo.z === z) return pathMemo.path?.slice();
    const path = footpath(
      actor.body.position,
      p,
      (a, b) => canStand(world.name, a, b, world.art.blocks),
      world.art.blocks
    );
    pathMemo = { id, x, z, path };
    return path?.slice();
  }
  function walkTo(id) {
    const path = pathTo(id);
    if (!path) return false;
    route = { path, id };
    report({ route: id });
    return true;
  }
  function stopRoute() {
    if (route) {
      route = null;
      report({ route: null });
    }
  }
  function manual(dt) {
    const pos = actor.body.position;
    const {forward,right:side,turn:lr}=walkAxes(down,hold.x,hold.y);
    yaw += lr * dt * 2.04;
    if (Math.abs(side) + Math.abs(forward) > 0.06) stopRoute();
    let { x, z } = axes(yaw, forward, side);
    let stepSize = dt * (keys.has('ShiftLeft') || keys.has('ShiftRight') || route ? 5.4 : 3.87);
    if (route) {
      const p = route.path[0],
        d = distance(p, pos);
      if (d < 0.0001) {
        route.path.shift();
        if (route.path.length === 0) {
          yaw = BY_ID[route.id].yaw;
          actor.body.rotation.y = Math.PI - yaw;
          stopRoute();
          updatePlace(true);
        }
      } else {
        x = (p.x - pos.x) / d;
        z = (p.z - pos.z) / d;
        stepSize = Math.min(stepSize, d);
        if (!drag) yaw += turn(yaw, heading(x, z)) * Math.min(1, dt * 5);
      }
    }
    const norm = Math.max(Math.hypot(x, z), 1);
    const dx = (x * stepSize) / norm,
      dz = (z * stepSize) / norm;
    const can = (a, b) => canStand(world.name, a, b, world.art.blocks);
    const prevX = pos.x,
      prevZ = pos.z;
    if (can(pos.x + dx, pos.z + dz)) {
      pos.x += dx;
      pos.z += dz;
    } else if (can(pos.x + dx, pos.z)) pos.x += dx;
    else if (can(pos.x, pos.z + dz)) pos.z += dz;
    if (route && Math.abs(dx) + Math.abs(dz) > 0.001 && pos.x === prevX && pos.z === prevZ) stopRoute();
    const speed = Math.hypot(pos.x - prevX, pos.z - prevZ) / Math.max(0.001, dt);
    if (speed > 0.04) {
      const headingAngle = Math.atan2(x, z);
      actor.body.rotation.y += turn(actor.body.rotation.y, headingAngle) * Math.min(1, dt * 16);
      pos.y = floorAt(world.name, pos.x, pos.z) + 0.055;
      step += dt * speed;
      if (step > 0.98) {
        step = 0;
        audio.step(world.name === 'bay' && Math.abs(pos.y - 1.115) < 0.01);
      }
      updatePlace();
    }
    actor.pose(time, clamp(speed / 3.2));
  }
  function rest() {
    if (game || trip || paused || loading) return;
    if (seat) {
      ({ yaw, pitch } = seat);
      seat = null;
      world.legs.place(null);
      actor.shade.visible = true;
      report({ seated: false });
      updatePlace(true);
    } else if (nearbySeat) {
      stopRoute();
      seat = { ...nearbySeat, yaw, pitch, since: time };
      world.legs ??= reclinedLegs(world.root);
      world.legs.place(seat);
      yaw = heading(seat.dx, seat.dz);
      pitch = 0.058;
      actor.body.visible = actor.shade.visible = false;
      report({ seated: true });
    }
    resetInput();
  }
  function follow() {
    const pos = actor.body.position;
    focus.copy(pos).y += 1.13;
    if (prefs.first || seat) {
      actor.body.visible = false;
      if (seat) {
        const settle = prefs.still ? 0 : 1 - smooth(0, 0.58, time - seat.since);
        world.legs.relax(prefs.still ? 0 : time);
        cam.position.set(
          seat.x - (0.531 - 0.174 * settle) * seat.dx * seat.size,
          seat.y + (1.086 + 0.29 * settle) * seat.size,
          seat.z - (0.531 - 0.174 * settle) * seat.dz * seat.size
        );
      } else cam.position.copy(pos).y += 1.46;
      const dir = axes(yaw, Math.cos(pitch), 0);
      focus.set(cam.position.x + dir.x, cam.position.y - Math.sin(pitch), cam.position.z + dir.z);
      cam.lookAt(focus);
      return;
    }
    const dist = zoom * (cam.aspect < 0.9 ? 1.19 : 1);
    const offset = axes(yaw, -Math.cos(pitch) * dist, 0);
    eye.set(offset.x, Math.sin(pitch) * dist, offset.z);
    let allowed = 1;
    for (let i = 1; i <= 22; i++) {
      tmp
        .copy(eye)
        .multiplyScalar(i / 22)
        .add(focus);
      if (
        tmp.y < floorAt(world.name, tmp.x, tmp.z) + 0.26 ||
        world.art.occluders.some((b) => tmp.y < b[4] && inside(b, tmp.x, tmp.z, 0.18))
      ) {
        allowed = Math.max(0.06, (i - 1) / 22);
        break;
      }
    }
    actor.body.visible = dist * allowed > 1.19;
    cam.position.copy(eye).multiplyScalar(allowed).add(focus);
    cam.lookAt(focus);
  }
  function ferry(long = false) {
    if (game || trip || !['landing', 'pier'].includes(near?.id)) return;
    trip = { elapsed: 0, reverse: region === 'island', long, view: prefs.still ? 2 : prefs.first ? 1 : 0 };
    stopRoute();
    resetInput();
    actor.body.visible = false;
    report({ sailing: { long, view: trip.view }, near: '' });
    audio.cue('boat');
  }
  function land() {
    if (!trip) return;
    const p = BY_ID[trip.reverse ? 'pier' : 'landing'];
    trip = null;
    centerAt(p);
    yaw = p.yaw + Math.PI;
    actor.body.rotation.y = Math.PI - yaw;
    report({ sailing: null, arrival: p.id });
    audio.cue('arrive');
  }
  function sail(dt) {
    const boat = world.set.boat;
    trip.elapsed += dt;
    const f = clamp(trip.elapsed / (trip.long ? 85 : 48));
    const p = sailing(smooth(0, 1, f), trip.reverse, trip.long);
    const v = trip.reverse ? -1 : 1;
    const nose = Math.sin(p.facing),
      across = Math.cos(p.facing);
    boat.position.set(p.x, 0.08 + 0.055 * Math.sin(time * 2), p.z);
    boat.rotation.set(0.008 * Math.sin(time * 3), p.facing, 0);
    actor.body.visible = false;
    if (trip.view === 0) {
      // Clear the canopy at departure before easing behind the stern.
      const offshore = smooth(0, 16, trip.elapsed);
      const lead = (trip.long ? 1.55 : 3) * Math.min(1, cam.aspect) * offshore;
      cam.position.set(p.x - (2 + 8 * offshore) * v, 6.65, p.z + (13 - 3.85 * offshore) * v);
      focus.set(p.x + lead * nose, 1.42, p.z + lead * across);
    } else if (trip.view === 1) {
      cam.position.set(p.x + 3.39 * nose, 2.25, p.z + 3.39 * across);
      focus.set(p.x + 19 * nose, 1.1, p.z + 19 * across);
    } else {
      cam.position.set(p.x - v * 14, 18, p.z + 27);
      focus.set(p.x, 1, p.z);
    }
    cam.lookAt(focus);
    if (f >= 1) land();
    return { x: p.x - 4 * nose, z: p.z - 4 * across, nose, across, speed: Math.sin(f * Math.PI) };
  }
  function renderShot(size = 1060, quality = 0.86) {
    renderer.render(scene, cam);
    const shot = document.createElement('canvas');
    const w = canvas.width,
      h = canvas.height;
    const ratio = Math.min(1, size / Math.max(w, h));
    shot.width = Math.round(w * ratio);
    shot.height = Math.round(h * ratio);
    shot.getContext('2d').drawImage(canvas, 0, 0, shot.width, shot.height);
    return shot.toDataURL('image/jpeg', quality);
  }
  function exitGame() {
    if (!game) return;
    const p = game.landing?.() ?? game.start;
    const saved = game.result ? null : game.saved?.();
    game.dispose?.();
    release(game.root, new Set([...keep, world.art.shadow, world.art.shadow.map]));
    game = null;
    world.root.visible = true;
    scene.fog = world.sky.fog;
    cam.fov = cam.aspect < 0.9 ? 65 : 55;
    cam.updateProjectionMatrix();
    centerAt(p);
    report({ game: null });
    if (saved) report({ result: { ...saved, id: p.id } });
  }
  async function play(id, options = {}) {
    if (game || trip || loading || !near || near.id !== id) return;
    loading = true;
    report({ loading: true });
    stopRoute();
    resetInput();
    const start = BY_ID[id];
    let layer;
    try {
      const [{ createGame }, sea, porch] = await Promise.all([
        import('./games.mjs'),
        ['jet', 'fly', 'surf', 'reef'].includes(id) ? import('./sea-games.mjs') : null,
        id === 'veranda' ? import('./veranda.mjs') : null,
      ]);
      if (sea) options.create = sea.seaGame;
      if (porch) {
        options.relax = porch.veranda;
        if (options.card && typeof Image === 'function') {
          const img = new Image();
          img.src = options.card.src;
          try {
            await img.decode();
            options.print = img;
          } catch {
            /* The rest of the window still works. */
          }
        }
      }
      if (id === 'post') {
        // Decode only local journal entries. A broken photo still leaves
        // the hand-painted bay available at the press.
        const pictures = await Promise.all(
          (options.photos ?? []).map(async (entry) => {
            try {
              const img = new Image();
              img.src = entry.src;
              await img.decode();
              return img;
            } catch {
              return null;
            }
          })
        );
        options.pictures = pictures.filter(Boolean);
      }
      if (signal.aborted) return;
      layer = group(scene);
      actor.body.visible = true;
      const ctx = {
        art: world.art,
        world,
        cam,
        scene,
        actor,
        root: layer,
        focus,
        kit,
        start,
        options,
        prefs,
        phase,
        audio,
        shot: renderShot,
        update: (values) => report({ game: { id, ...values } }),
      };
      const inner = createGame(ctx);
      layer.traverse((o) => {
        if (o.isMesh) o.castShadow = false;
      });
      game = Object.assign(inner, { start, root: layer });
      report({ near: '' });
    } catch (e) {
      if (layer) release(layer, new Set([...keep, world.art.shadow, world.art.shadow.map]));
      world.root.visible = true;
      scene.background = null;
      scene.fog = world.sky.fog;
      centerAt(start);
      report({ game: null });
      console.error(e);
      report({ notice: '玩法加载失败，请重试。|Could not start. Try again.' });
    } finally {
      loading = false;
      if (!signal.aborted) report({ loading: false });
    }
  }
  function act(value) {
    if (paused || loading) return;
    audio.unlock();
    if (game) game.action?.(value);
    else if (seat || (!trip && !near && nearbySeat)) rest();
    else if (!trip && near) onAction(near.id);
  }
  function dragLook(dx, dy) {
    if (game) game.look?.(dx, dy);
    else if (!trip) {
      yaw += dx * 0.005;
      pitch = clamp(pitch + dy * 0.004, prefs.first ? -1.48 : -0.26, prefs.first ? 1.43 : 1.07);
    }
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || previousSize === w + 'x' + h) return;
    previousSize = w + 'x' + h;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = cam.aspect < 0.9 ? 65 : 55;
    cam.updateProjectionMatrix();
  }
  function tick(now) {
    if (!world || document.hidden || loading) {
      last = now;
      return;
    }
    if (now - last < frameInterval - 1.2 && previousSize) return;
    const elapsed = Math.max(0, (now - last) / 1000);
    const dt = Math.min(0.066, elapsed);
    last = now;
    const oldSize = previousSize;
    resize();
    if (paused && parked && oldSize === previousSize) return;
    parked = paused;
    if (!paused) time += dt;
    let wake;
    if (game) {
      const input = {
        x: clamp(down('KeyD') + down('ArrowRight') - down('KeyA') - down('ArrowLeft') + hold.x, -1, 1),
        y: clamp(down('KeyW') + down('ArrowUp') - down('KeyS') - down('ArrowDown') + hold.y, -1, 1),
        press: actionDown,
      };
      if (!paused) wake = game.frame(dt, time, input);
    } else if (trip) wake = sail(paused ? 0 : Math.min(0.5, elapsed));
    else {
      if (!paused && !seat) manual(dt);
      if (seat) yaw += (down('ArrowRight') - down('ArrowLeft')) * dt * 1.4;
      follow();
    }
    const framePhase = game?.phase || phase;
    const sun = world.sky.update({
      t: time,
      cam,
      focus,
      phase: framePhase,
      clock: game?.clock,
      book: world.art,
      wake,
    });
    if (!paused)
      world.sky.show.frame(
        time,
        cam,
        sun.night > 0.45 && !['reef', 'shark'].includes(game?.start.id) && !game?.chimeShow,
        audio
      );
    world.trailLights(cam, prefs.still ? 0 : time, sun.night, !game && !trip);
    world.set.update(time, focus, trip ? 'ferry' : game?.start.id);
    world.hosts(time, focus, game?.start.id);
    if (sun.clock !== lightTime) {
      lightTime = sun.clock;
      report({ time: lightTime });
    }
    if (time - lastReport > 0.18 && !trip && !game && !paused) {
      lastReport = time;
      const { x, z } = actor.body.position;
      if (!reportedWhere || reportedWhere.x !== x || reportedWhere.z !== z || reportedWhere.yaw !== yaw) {
        reportedWhere = { x, z, yaw };
        report({ where: reportedWhere });
      }
    }
    audio.update(time, world.name, game?.start.id, paused);
    renderer.render(scene, cam);
    world.sky.sun.shadow.autoUpdate = false;
    if (game?.result) {
      const result = game.result;
      const id = game.start.id;
      // Only requested photographs enter the album. A missed shot cannot be filled
      // with a different frame after the rider has left the subject behind.
      if (result.capture && !result.photo) result.photo = renderShot();
      exitGame();
      report({ result: { ...result, id } });
    }
  }
  function dispose() {
    renderer.setAnimationLoop(null);
    audio.dispose();
    if (game) {
      game.dispose?.();
      release(game.root, keep);
    }
    if (world) {
      world.sky.dispose();
      release(world.root, keep);
    }
    keep.forEach((g) => g.dispose());
    renderer.dispose();
  }
  signal.addEventListener('abort', dispose, { once: true });
  on(canvas, 'webglcontextlost', (e) => {
    e.preventDefault();
    report({ error: '画面暂停，请重新进入三亚。|Graphics paused. Reopen Sanya.' });
  });
  on(window, 'blur', resetInput);
  on(document, 'visibilitychange', () => {
    resetInput();
    last = performance.now();
    audio.visibility(document.hidden);
  });
  on(window, 'keydown', (e) => {
    if (paused || e.defaultPrevented || editableOrModified(e)) return;
    const focusedButton = e.target?.matches('button');
    const racing = game?.start.id === 'race' && e.target?.matches('.sy-play .sy-primary');
    if (focusedButton && (e.code === 'Enter' || (e.code === 'Space' && !racing))) return;
    if (game?.key?.(e.code, e.repeat)) {
      e.preventDefault();
      audio.unlock();
      return;
    }
    if (pressKeys.includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) {
        actionDown = true;
        act();
      }
    } else if (WALK_KEYS.includes(e.code) || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault();
      keys.add(e.code);
      audio.unlock();
    }
  });
  on(window, 'keyup', (e) => {
    keys.delete(e.code);
    if (pressKeys.includes(e.code)) actionDown = false;
  });
  on(canvas, 'pointerdown', (e) => {
    if (paused || drag || e.button !== 0) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    audio.unlock();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0 };
    if (game?.point) drag.captured = game.point('down', ...cursor(e));
  });
  function cursor(e) {
    const rect = canvas.getBoundingClientRect();
    return [(2 * (e.clientX - rect.left)) / rect.width - 1, 1 - (2 * (e.clientY - rect.top)) / rect.height];
  }
  on(canvas, 'pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId || paused) return;
    if (drag.captured) game?.point?.('up', ...cursor(e));
    else if (drag.travel < 10) game?.tap?.(...cursor(e));
    drag = null;
  });
  on(canvas, 'pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    drag.travel += Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    if (drag.captured) game?.point?.('move', ...cursor(e));
    else dragLook(drag.x - e.clientX, drag.y - e.clientY);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  on(canvas, 'lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) {
      if (drag.captured) game?.point?.('cancel');
      drag = null;
    }
  });
  on(
    canvas,
    'wheel',
    (e) => {
      if (!paused && !game && !trip) {
        e.preventDefault();
        zoom = clamp(zoom + e.deltaY * 0.005, 2.45, 9.1);
      }
    },
    { passive: false }
  );
  Object.assign(api, {
    pathTo,
    rest,
    walkTo,
    stopRoute,
    travel,
    ferry,
    land,
    play,
    exitGame,
    act,
    view() {
      if (trip) {
        trip.view = (trip.view + 1) % 3;
        report({ sailing: { long: trip.long, view: trip.view } });
      }
    },
    pause(v) {
      paused = v;
      parked = false;
      resetInput();
      last = performance.now();
      if (!v) canvas.focus({ preventScroll: true });
    },
    stick(x, y) {
      hold.x = x;
      hold.y = y;
    },
    hold(v) {
      actionDown = v;
    },
    first(value) {
      prefs.first = value;
      pitch = value ? 0.092 : 0.28;
    },
    phase(value) {
      phase = value;
      parked = false;
    },
    motion(value) {
      prefs.still = value;
      parked = false;
    },
    refresh() {
      parked = false;
    },
    audio,
    shot: renderShot,
  });
  await travel('pier', true);
  if (!signal.aborted) {
    resize();
    tick(performance.now());
    renderer.setAnimationLoop(tick);
    report({ ready: true });
  }
}
