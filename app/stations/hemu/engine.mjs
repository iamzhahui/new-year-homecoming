import * as T from "three";
import { dispose, loadKit } from "./art.mjs";
import { blizzard, mountains, skyRig } from "./weather.mjs";
import { village, footprints } from "./scenery.mjs";
import { walker, neighbours, stableHorses, horseColours, threads } from "./figures.mjs";
import { boxes, buildings, clamp, ground, insideBox, mix, nearest, onBridge } from "./valley.mjs";
import { advance, cancelGuide, guide, jump, mount, newJourney, turn, walkTo } from "./journey.mjs";
import { riverside } from "./riverside.mjs";
import { makeSnowman, snowFight } from "./field.mjs";
import { inn } from "./inn.mjs";
import { sleigh } from "./sleigh.mjs";
import { soundscape } from "./sound.mjs";

const locals = [
  [3.63, 44, -1.41],
  [-19.9, 31, -0.65],
  [-30, 1, 1.33],
  [-34, -22, 2],
  [2, -52, -1.37],
  [22, -43, 1.25],
  [39, 6, -2.5],
  [33.24, 17.44, -0.8],
  [17.7, 26, -0.92, 0.78],
  [-48, -29, 1.84],
  [6, -21.5, 1],
  [-11, 22, 0.98],
];
const sceneKeys = new Set(["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

export async function start(canvas, signal, notify, event, initial) {
  const kit = await loadKit(signal);
  if (signal.aborted) {
    dispose(kit.scene);
    return;
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: !initial.low,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = !initial.low;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(58, 1, 0.046, 590);
  const rig = skyRig(scene, initial.low, kit);
  const peaks = mountains(scene, initial.low);
  const flurry = blizzard(scene, initial.low);
  const valley = new T.Group();
  const player = walker(kit);
  const portraitLight = new T.PointLight(0xffdfb5, 0, 7.5);
  portraitLight.position.set(-0.6, 21.7, -54.7);
  scene.add(portraitLight);
  scene.add(valley, player.group);
  const hearth = inn(kit);
  hearth.room.visible = false;
  scene.add(hearth.room);
  const land = village(valley, kit, initial.low),
    tracks = footprints(valley, initial.low);
  const folk = neighbours(valley, kit, locals),
    ponies = stableHorses(valley, kit);
  const audio = soundscape();
  const snowman = makeSnowman(valley, kit),
    fight = snowFight(valley, kit, audio);
  const watch = riverside(valley, kit);
  const post = sleigh(valley, kit, player, audio);
  let draft = null,
    match = null,
    photo = null,
    puzzle = null;
  const j = newJourney(),
    keys = new Set(),
    stick = { x: 0, y: 0 };
  const state = { ...initial };
  let prev = performance.now(),
    elapsed = 0,
    lastStatus = -1,
    lastKey = "",
    frame = 0;
  let drag,
    orbitUntil = 0,
    course = null,
    courseId = 0;
  let zoom = j.radius,
    eye = ground(...j.pos),
    pitch = j.pitch,
    yaw = j.yaw;
  const ray = new T.Raycaster();
  const mouse = new T.Vector2();
  const on = (target, type, fn, opts = {}) => target.addEventListener(type, fn, { ...opts, signal });
  const play = (kind, id) => {
    if (kind === "ride" || kind === "ridge") audio.cue("win");
    event(kind, id);
  };
  const reset = () => {
    course?.clear();
    keys.clear();
    stick.x = stick.y = 0;
    drag = null;
  };
  let gesture = false;
  const wake = () => {
    gesture = true;
    audio.wake(state.mute);
  };
  on(window, "blur", () => {
    reset();
    if (course) course.input.paused = true;
  });
  on(document, "visibilitychange", () => {
    reset();
    prev = performance.now();
    if (document.hidden) {
      audio.frame(true, false, 0, false, false, 0);
      if (course) course.input.paused = true;
    }
  });
  on(canvas.parentNode, "pointerdown", wake, { capture: true });
  on(window, "keydown", (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.target.closest?.("input,textarea,select")) return;
    wake();
    if (course) {
      if (sceneKeys.has(e.code) || e.code === "Space") {
        e.preventDefault();
        if (course.run.phase === "ready" && e.code === "ArrowUp") course.launch();
        else keys.add(e.code);
      }
      return;
    }
    if (match) {
      if (e.code === "Space" || e.code === "KeyE") {
        e.preventDefault();
        fight.shoot(cam);
      }
      if (e.code === "KeyS" || e.code === "ArrowDown") {
        e.preventDefault();
        fight.dodge();
      }
      return;
    }
    if (state.paused) return;
    if (e.code === "KeyE" && !e.repeat) event("interact", nearest(j.pos)?.id);
    if (e.code === "KeyM" && !e.repeat) event("map");
    if (!sceneKeys.has(e.code)) return;
    e.preventDefault();
    keys.add(e.code);
  });
  on(window, "keyup", (e) => keys.delete(e.code));
  on(canvas, "pointerdown", (e) => {
    if (drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, range: 0 };
  });
  on(canvas, "pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.range += Math.abs(dx) + Math.abs(dy);
    if (state.paused) return;
    j.yaw -= dx * 0.0055;
    j.pitch = clamp(j.pitch - dy * 0.004, -0.55, 1.01);
    orbitUntil = elapsed + 1.65;
  });
  on(canvas, "pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    if (drag.range < 7 && !state.paused) {
      const rect = canvas.getBoundingClientRect();
      mouse.set((2 * (e.clientX - rect.left)) / rect.width - 1, 1 - (2 * (e.clientY - rect.top)) / rect.height);
      ray.setFromCamera(mouse, cam);
      const hit = ray.intersectObject(land.floor)[0];
      if (hit) {
        const p = [hit.point.x, hit.point.z];
        const place = nearest(p);
        if (place && place.id === nearest(j.pos)?.id) event("interact", place.id);
        else if (place) guide(j, [place.id]);
        else if (!walkTo(j, p)) event("blocked");
      }
    }
    drag = null;
  });
  on(canvas, "lostpointercapture", () => {
    drag = null;
  });
  on(
    canvas,
    "wheel",
    (e) => {
      if (state.paused) return;
      j.radius = clamp(j.radius + e.deltaY * 0.004, 2.66, 8.5);
      e.preventDefault();
    },
    { passive: false },
  );
  on(canvas, "webglcontextlost", (e) => {
    e.preventDefault();
    reset();
    event("lost");
  });
  let width = 0,
    height = 0;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, state.low ? 1 : 1.55, Math.sqrt(2200000 / (w * h))),
    );
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w < h ? 69 : 58;
    cam.updateProjectionMatrix();
  }
  function camera(dt) {
    const [x, z] = j.pos,
      high = ground(x, z);
    const ride = !!j.ride;
    const follow = 1 - Math.exp(-dt * 17);
    yaw += turn(yaw, j.yaw) * follow;
    pitch = mix(pitch, j.pitch, follow);
    eye = mix(eye, high, 1 - Math.exp(-dt * 19));
    const length = j.radius + (ride ? 1.1 : 0);
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    // Retract the camera before it enters a wall or dips below a bank.
    let reach = length;
    for (let r = 0.15; r <= length; r += 0.18) {
      const a = x - sin * r,
        b = z + cos * r;
      if (boxes.some((box, i) => i < buildings.length && insideBox(a, b, box, 0.69))) {
        reach = Math.max(0.01, r - 0.32);
        break;
      }
    }
    zoom = Math.min(reach, mix(zoom, reach, 1 - Math.exp(-dt * 7)));
    const cx = x - sin * zoom,
      cz = z + cos * zoom;
    const cy = eye + (ride ? 2.4 : 1.63) + zoom * (0.14 + Math.tan(pitch));
    const lift = Math.max(0, ground(cx, cz) + 1.04 - cy);
    cam.position.set(cx, cy + lift, cz);
    cam.rotation.set(-pitch - Math.atan2(lift, length), -yaw, 0, "YXZ");
    player.group.visible = zoom > (ride ? 1.98 : 1.18);
  }

  function updateStatus(solar, force = false) {
    const place = nearest(j.pos);
    const key = [
      place?.id,
      j.destination,
      j.ride?.index,
      j.ride?.blanket,
      solar.time,
      solar.phase,
      j.guided,
    ].join("/");
    if (!force && lastKey === key && (elapsed - lastStatus < 0.15 || (!j.moving && !drag && !keys.size))) return;
    lastKey = key;
    lastStatus = elapsed;
    notify({
      pos: [...j.pos],
      yaw: j.yaw,
      near: place?.id,
      ride: j.ride,
      guide: j.guided,
      destination: j.destination,
      time: solar.time,
      phase: solar.phase,
      track: j.track.slice(),
      metres: j.metres,
    });
  }

  function render(now) {
    if (document.hidden && frame) return;
    const busy =
      post.moving || !!match || (!!course && ["ski", "climb"].includes(course.run.phase) && !course.input.paused);
    const active = busy || drag || j.guided || keys.size || j.moving || stick.x || stick.y || puzzle || draft;
    const maxDelay = state.paused && !active ? 55 : active ? (state.low ? 31 : 16) : 32;
    if (frame && now - prev < maxDelay) return;
    const dt = Math.max(0.001, Math.min(0.067, (now - prev) / 1000));
    prev = now;
    elapsed += dt;
    resize();
    if (state.room) {
      valley.visible = peaks.visible = player.group.visible = false;
      hearth.room.visible = true;
      hearth.update(cam, dt, state.still ? 0 : elapsed, state.room);
      rig.update(cam, state.light, dt, true);
      flurry(elapsed, cam.position, false);
      audio.frame(state.mute, true, 0, false, false, state.volume);
      renderer.render(scene, cam);
      return;
    }
    if (hearth.room.visible) {
      hearth.room.visible = false;
      hearth.reset();
      valley.visible = peaks.visible = true;
      rig.sun.shadow.needsUpdate = true;
    }
    if (course) {
      const speed = course.update(dt, elapsed, keys, state.still);
      peaks.position.set(cam.position.x, cam.position.y * 0.28 - 11, cam.position.z);
      rig.update(cam, state.light, dt);
      flurry(elapsed, cam.position, state.flakes && !state.still);
      audio.frame(state.mute, false, speed * 0.07, false, false, state.volume);
      renderer.render(scene, cam);
      return;
    }
    const held = (k) => Number(keys.has(k));
    if (!state.paused) {
      const strafe = held("KeyD") - held("KeyA") + stick.x;
      const forward = (held("KeyW") || held("ArrowUp")) - (held("KeyS") || held("ArrowDown")) + stick.y;
      const orbit = held("ArrowRight") - held("ArrowLeft");
      if (orbit) {
        j.yaw += orbit * dt * 2.28;
        orbitUntil = elapsed + 1.5;
      }
      advance(j, dt, forward, strafe, elapsed < orbitUntil, play);
    } else j.moving = 0;
    const pose = post.advance(dt, j);
    const [x, z] = j.pos,
      y = ground(x, z),
      ride = !!j.ride;
    player.group.position.set(x, y, z);
    player.group.rotation.y = Math.PI - j.heading;
    player.animate(dt, elapsed, j.moving, ride, 0, false, post.active);
    if (j.moving > 0.38) tracks(j.pos, j.heading, ride);
    folk(elapsed, x, z, match ? 8 : undefined);
    ponies.forEach((horse, i) => {
      horse.visible = j.ride?.index !== i;
    });
    camera(dt);
    snowman(state.snowman, draft);
    watch(cam, player, elapsed, puzzle, state.lit, rig.light);
    post.frame(cam, dt, elapsed, pose, state.parcels, state.still);
    if (match) fight.update(dt, cam, player, match);
    if (draft) {
      player.group.visible = false;
      cam.position.set(14.48, 1.96, cam.aspect < 0.79 ? 29.5 : 29.1);
      cam.lookAt(15.85, cam.aspect < 0.79 ? 0.41 : 1.16, 25.1);
    }
    if (photo) {
      player.group.visible = photo.shown;
      if (photo.shown) {
        player.group.rotation.y = Math.PI + (ride ? 0.51 : 0.08);
        player.group.position.set(-2, 18.18, -51);
      }
      const x = -2;
      const z = photo.shown ? -56.8 : -46.7;
      const height = photo.shown ? 22.08 : 24.9;
      const distance = photo.shown ? 5.8 : 74;
      cam.position.set(x, height, z);
      const pan = photo.pan * (photo.shown ? 0.41 : 1);
      cam.lookAt(x + Math.sin(pan) * distance, photo.shown ? 20.03 : 6.2, z + Math.cos(pan) * distance);
      cam.zoom = photo.shown ? Math.min(1.28, photo.zoom) : photo.zoom;
      cam.updateProjectionMatrix();
    }
    const solar = rig.update(cam, state.light, dt);
    land.update(state.still ? 0 : elapsed, rig.light);
    flurry(elapsed, cam.position, state.flakes && !state.still);
    audio.frame(state.mute, false, j.moving, ride, onBridge(x, z), state.volume);
    renderer.render(scene, cam);
    updateStatus(solar, frame === 0);
    frame++;
  }
  const api = {
    reset,
    moveStick(x, y) {
      stick.x = x;
      stick.y = y;
    },
    async startSki(id, assist, previous, report) {
      const token = ++courseId;
      const { loadSession } = await import("./ski-session.mjs");
      if (signal.aborted || token !== courseId) return null;
      reset();
      course = loadSession({ scene, kit, low: state.low, cam, player, audio }, id, assist, previous, report);
      valley.visible = false;
      rig.sun.shadow.needsUpdate = true;
      return course;
    },
    stopSki() {
      courseId++;
      course?.stop();
      course = null;
      reset();
      peaks.position.set(0, 0, 0);
      valley.visible = true;
      rig.sun.shadow.needsUpdate = true;
    },
    photo(value) {
      photo = value;
      portraitLight.intensity = value?.shown ? 7.8 : 0;
      if (!value) {
        cam.zoom = 1;
        cam.updateProjectionMatrix();
      }
    },
    postcard(time, title, label) {
      renderer.render(scene, cam);
      const card = document.createElement("canvas");
      const scale = Math.min(1, 1400 / Math.max(canvas.width, canvas.height));
      const w = (card.width = Math.round(canvas.width * scale));
      const h = (card.height = Math.round(canvas.height * scale));
      const g = card.getContext("2d");
      g.drawImage(canvas, 0, 0, w, h);
      const size = Math.max(12, Math.min(w * 0.035, h * 0.042));
      const gradient = g.createLinearGradient(0, h - size * 5, 0, h);
      gradient.addColorStop(0, "rgba(9,29,49,0)");
      gradient.addColorStop(1, "rgba(9,29,49,.86)");
      g.fillStyle = gradient;
      g.fillRect(0, h - size * 5, w, size * 5);
      g.fillStyle = "#fff8d6";
      g.font = "700 " + size + "px Songti SC,serif";
      g.fillText(title, size, h - size, w * 0.59);
      g.textAlign = "right";
      g.font = "500 " + size * 0.76 + "px system-ui";
      g.fillText(label + "  " + time, w - size, h - size, w * 0.28);
      return card.toDataURL("image/jpeg", 0.86);
    },
    observe(value) {
      puzzle = value;
    },
    post(horse, report) {
      reset();
      cancelGuide(j);
      j.ride = horse;
      j.crossed = j.longRide = false;
      j.track = [];
      post.start(horse, report);
    },
    endPost() {
      if (!j.moving && nearest(j.pos)) j.heading = j.yaw = nearest(j.pos).yaw;
      post.stop();
      cam.zoom = 1;
      cam.updateProjectionMatrix();
      j.ride = null;
      j.pitch = 0.126;
      j.moving = 0;
      yaw = j.yaw;
      pitch = j.pitch;
      eye = ground(...j.pos);
      lastKey = "";
    },
    postAction: post.action,
    room(value) {
      state.room = value;
    },
    roll(value) {
      draft = value;
    },
    match(callback) {
      fight.reset();
      match = callback;
    },
    throwBall(point) {
      fight.shoot(cam, point);
    },
    dodge() {
      fight.dodge();
    },
    set(patch) {
      if (patch.paused) reset();
      if ("low" in patch && patch.low !== state.low) {
        width = 0;
        renderer.shadowMap.enabled = !patch.low;
        rig.sun.castShadow = !patch.low;
        rig.sun.shadow.needsUpdate = true;
      }
      Object.assign(state, patch);
      if (gesture && patch.mute === false) wake();
    },
    jump(id) {
      jump(j, id);
      yaw = j.yaw;
      pitch = j.pitch;
      eye = ground(...j.pos);
      j.ride = null;
      orbitUntil = 0;
      lastKey = "";
    },
    guide(ids) {
      orbitUntil = 0;
      if (!guide(j, ids)) event("blocked");
    },
    mount(index, blanket, auto) {
      mount(j, index, blanket, auto);
      player.hair.set(horseColours[index][1]);
      player.saddle.set(threads[blanket][1]);
      orbitUntil = 0;
      audio.cue("bell");
    },
    dismount() {
      j.ride = null;
      cancelGuide(j);
    },
    halt() {
      cancelGuide(j);
    },
    cue(name) {
      audio.cue(name);
    },
    shot() {
      renderer.render(scene, cam);
      return canvas.toDataURL("image/jpeg", 0.91);
    },
    status() {
      return { pos: j.pos, near: nearest(j.pos)?.id, ride: j.ride };
    },
  };
  signal.addEventListener(
    "abort",
    () => {
      renderer.setAnimationLoop(null);
      api.stopSki();
      audio.close();
      dispose(scene);
      dispose(kit.scene);
      renderer.dispose();
    },
    { once: true },
  );
  render(performance.now());
  renderer.setAnimationLoop(render);
  return api;
}
