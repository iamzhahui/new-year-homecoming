import { lanternModels } from "../../station-ui/lantern-models.mjs";
import { walkAxes, editableOrModified, travelAction, WALK_KEYS } from "../../station-ui/travel-controls.mjs";
import * as T from "three";
import { dispose, loadKit } from "./art.mjs";
import { blizzard, mountains, skyRig } from "./weather.mjs";
import { village, footprints } from "./scenery.mjs";
import { walker, neighbours, stableHorses, horseColours, threads } from "./figures.mjs";
import { boxes, buildings, clamp, ground, insideBox, mix, nearest, onBridge, places } from "./valley.mjs";
import { advance, cancelGuide, guide, jump, mount, newJourney, turn, walkTo } from "./journey.mjs";
import { riverside } from "./riverside.mjs";
import { makeSnowman, snowFight } from "./field.mjs";
import { inn } from "./inn.mjs";
import { sleigh } from "./sleigh.mjs";
import { villageDogs, portraitPack } from "./dogs.mjs";
import { pasture } from "./flock.mjs";
import { interaction } from "./interaction.mjs";
import { snowToss } from "./boughs.mjs";
import { skyShow } from "./fireworks.mjs";
import { firstPerson } from "./perspective.mjs";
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
const sceneKeys = new Set(WALK_KEYS);

export async function start(canvas, signal, notify, event, initial, progress = () => {}) {
  const kit = await loadKit(signal, progress);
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
  const sight = firstPerson(scene, kit, player, cam);
  const portraitLight = new T.PointLight(0xffdfb5, 0, 7.5);
  portraitLight.position.set(-0.6, 21.7, -54.7);
  scene.add(portraitLight);
  scene.add(valley, player.group);
  const hearth = inn(kit);
  hearth.room.visible = false;
  scene.add(hearth.room);
  const land = village(valley, kit, initial.low),
    tracks = footprints(valley, initial.low);
  const trailLights = lanternModels(valley, "hemu", { places, ground }, initial.low);
  progress(91);
  const folk = neighbours(valley, kit, locals),
    ponies = stableHorses(valley, kit);
  const audio = soundscape();
  const spectacle = skyShow(valley, audio);
  const dogs = villageDogs(valley, kit);
  const portraits = portraitPack(dogs, player, audio);
  const boughs = snowToss(valley, land, player, dogs, audio);
  const flock = pasture(valley, kit, dogs, audio, event);
  let activity = null;
  const keep = new Set();
  kit.scene.traverse((o) => {
    if (o.isMesh) {
      keep.add(o.geometry);
      keep.add(o.material);
    }
  });
  const snowman = makeSnowman(valley, kit),
    fight = snowFight(valley, kit, audio);
  const watch = riverside(valley, kit);
  const post = sleigh(valley, kit, player, audio);
  let match = null,
    photo = null;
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
    if (e.defaultPrevented || editableOrModified(e)) return;
    wake();
    if (course) {
      if (e.target.closest?.("button") && e.code === "Space") return;
      if (sceneKeys.has(e.code) || e.code === "Space") {
        e.preventDefault();
        if (
          course.run.phase === "ready" &&
          !course.input.paused &&
          !e.repeat &&
          ["ArrowUp", "KeyW"].includes(e.code)
        )
          course.launch();
        else keys.add(e.code);
      }
      return;
    }
    if (match) {
      if (e.code === "Space" && e.target.closest?.("button")) return;
      if (e.code === "Space" || e.code === "KeyE") {
        e.preventDefault();
        fight.shoot(sight.camera);
      }
      if (e.code === "KeyS" || e.code === "ArrowDown") {
        e.preventDefault();
        fight.dodge();
      }
      return;
    }
    if (state.paused) return;
    if (travelAction(e, {
      interact: () => {
        if (flock.current == null) event("interact", nearest(j.pos)?.id);
        else if (flock.ready) event("lamb", flock.current);
        else if (!j.guided) flock.go(j);
      },
      companion: flock.current == null ? () => {
        const dog = dogs.near(j);
        if (dog != null) event("dog", dog);
      } : null,
      map: () => event("map"),
    })) return;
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
    j.pitch = clamp(j.pitch - dy * 0.004, state.firstPerson ? -1.16 : -0.55, 1.01);
    orbitUntil = elapsed + 1.65;
  });
  on(canvas, "pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    if (drag.range < 7 && !state.paused) {
      const rect = canvas.getBoundingClientRect();
      mouse.set((2 * (e.clientX - rect.left)) / rect.width - 1, 1 - (2 * (e.clientY - rect.top)) / rect.height);
      ray.setFromCamera(mouse, sight.camera);
      const friend = flock.current == null ? dogs.hit(ray, j) : null;
      if (friend != null) {
        event("dog", friend);
        drag = null;
        return;
      }
      const hit = ray.intersectObject(land.floor)[0];
      if (!state.still && !j.ride && flock.current == null && boughs.shoot(ray, hit?.distance)) {
        drag = null;
        return;
      }
      if (!hit && spectacle.touch(sight.camera, ray.ray.direction)) {
        drag = null;
        return;
      }
      if (hit) {
        const p = [hit.point.x, hit.point.z];
        const place = nearest(p);
        if (flock.current != null) {
          if (flock.ready && Math.hypot(p[0] - j.pos[0], p[1] - j.pos[1]) < 4.12) event("lamb", flock.current);
          else if (!walkTo(j, p)) event("blocked");
          else j.destination = null;
        } else if (place && place.id === nearest(j.pos)?.id) event("interact", place.id);
        else if (place) guide(j, [place.id]);
        else if (!walkTo(j, p)) event("blocked");
      }
    }
    drag = null;
  });
  for (const event of ["pointercancel", "lostpointercapture"])
    on(canvas, event, e => { if (drag?.id === e.pointerId) drag = null; });
  on(
    canvas,
    "wheel",
    (e) => {
      if (state.paused) return;
      if (!state.firstPerson) j.radius = clamp(j.radius + e.deltaY * 0.004, 2.66, 8.5);
      e.preventDefault();
    },
    { passive: false },
  );
  on(canvas, "webglcontextlost", (e) => {
    e.preventDefault();
    renderer.setAnimationLoop(null);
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
    const follow = 1 - Math.exp(-dt * (state.firstPerson && flock.ready && !drag ? 6 : 17));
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
    const dog = dogs.near(j),
      search = flock.status(j);
    const key = [
      dog,
      dogs.companion,
      search?.i,
      search?.ready,
      search?.back,
      place?.id,
      j.destination,
      j.ride?.index,
      j.ride?.blanket,
      solar.time,
      solar.phase,
      j.guided,
    ].join("/");
    if (
      !force &&
      lastKey === key &&
      (elapsed - lastStatus < 0.15 || (!j.moving && !drag && !keys.size && !search))
    )
      return;
    lastKey = key;
    lastStatus = elapsed;
    notify({
      pos: [...j.pos],
      yaw: j.yaw,
      near: place?.id,
      dog,
      companion: dogs.companion,
      search,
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
    const active = busy || drag || j.guided || keys.size || j.moving || stick.x || stick.y || activity;
    const maxDelay = state.paused && !active ? 55 : active ? (state.low ? 31 : 16) : 32;
    if (frame && now - prev < maxDelay) return;
    const dt = Math.max(0.001, Math.min(0.067, (now - prev) / 1000));
    prev = now;
    elapsed += dt;
    resize();
    sight.reset();
    const pov = state.firstPerson && !activity && !photo ? sight : null;
    if (activity?.indoors) {
      valley.visible = peaks.visible = player.group.visible = false;
      hearth.room.visible = true;
      const light = rig.update(cam, state.light, dt, true);
      hearth.update(cam, dt, elapsed, state, light.lamps);
      activity.frame(dt, elapsed);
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
      const speed = course.update(dt, elapsed, keys, state.still, pov);
      const p = sight.camera.position;
      peaks.position.set(p.x, p.y * 0.28 - 11, p.z);
      rig.update(sight.camera, state.light, dt);
      flurry(elapsed, sight.camera.position, state.flakes && !state.still);
      audio.frame(state.mute, false, speed * 0.07, false, false, state.volume);
      renderer.render(scene, sight.camera);
      return;
    }
    const held = (k) => Number(keys.has(k));
    if (!state.paused) {
      const {right:strafe,forward,turn:orbit}=walkAxes(held,stick.x,stick.y);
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
    folk(elapsed, x, z, match ? 8 : photo ? 4 : activity?.hideLocal);
    ponies.forEach((horse, i) => {
      horse.visible = j.ride?.index !== i;
    });
    camera(dt);
    dogs.walk(dt, elapsed, j, !post.active && !match && !photo && !activity?.hideDogs);
    flock.update(dt, state.still ? 0 : elapsed, j, state, !match && !activity && !photo && !post.active);
    snowman.show(activity?.meadow ? null : state.snowman);
    watch(state.lit, rig.light, activity?.lit?.());
    post.frame(cam, dt, elapsed, pose, state.parcels, state.still, pov);
    if (match) fight.update(dt, cam, player, match, pov, state.still);
    else if (!post.active) pov?.roam(j, yaw, pitch, y, dt, state.still);
    if (photo) {
      player.group.visible = photo.shown;
      if (photo.shown) {
        player.group.rotation.y = Math.PI + (ride ? 0.51 : 0.08);
        player.group.position.set(-2, 18.18, -51);
        portraits.frame(dt, elapsed, photo.dogs, ride, state.still);
      }
      const x = -2;
      const z = photo.shown ? -56.8 : -46.7;
      const height = photo.shown ? 22.08 : 24.9;
      const distance = photo.shown ? 5.8 : 74;
      cam.position.set(x, height, z);
      const pan = photo.pan * (photo.shown ? 0.41 : 1);
      cam.lookAt(
        x + Math.sin(pan) * distance,
        (photo.shown ? 20.51 : 9.82) + (photo.lift || 0) * distance,
        z + Math.cos(pan) * distance,
      );
      cam.zoom = photo.shown
        ? photo.zoom *
          (cam.aspect < 1 && photo.dogs.length
            ? Math.min(1, cam.aspect * (photo.dogs.length === 3 ? (ride ? 1.653 : 1.84) : ride ? 1.95 : 2.32))
            : 1)
        : photo.zoom;
      cam.updateProjectionMatrix();
    }
    if (activity) {
      player.group.visible = false;
      activity.frame(dt, elapsed);
    }
    const solar = rig.update(sight.camera, state.light, dt);
    land.update(state.still ? 0 : elapsed, rig.light, sight.camera, state.low);
    trailLights(sight.camera, state.still ? 0 : elapsed, solar.weights[0], !photo && !activity && !match && !post.active);
    boughs.frame(dt, state, pov);
    const afterglow = spectacle.frame(sight.camera, dt, solar.weights[0], state, canvas.height);
    if (afterglow) rig.reflect(afterglow);
    flurry(elapsed, sight.camera.position, state.flakes && !state.still);
    audio.frame(state.mute, false, j.moving, ride, onBridge(x, z), state.volume);
    renderer.render(scene, sight.camera);
    updateStatus(solar, frame === 0);
    frame++;
  }
  const api = {
    reset,
    play(factory, element, info) {
      reset();
      const deck = interaction(element, cam, info.tr);
      const root = new T.Group();
      const game = factory({ ...info, root, cam, deck, audio, kit, dogs, hearth, player, state, j, ponies });
      (game.indoors ? hearth.room : valley).add(root);
      deck.bind(game);
      let stopped = false;
      function stop() {
        if (stopped) return;
        stopped = true;
        deck.dispose();
        game.dispose?.();
        if (game.indoors) hearth.reset();
        root.removeFromParent();
        dispose(root, keep);
        activity = null;
        cam.zoom = 1;
        cam.updateProjectionMatrix();
        lastKey = "";
      }
      activity = {
        stop,
        indoors: game.indoors,
        lit: game.lit,
        hideDogs: game.hideDogs,
        hideLocal: game.hideLocal,
        meadow: game.meadow,
        command: game.command,
        frame(dt, t) {
          deck.begin();
          game.frame(dt, t);
          deck.finish();
        },
      };
      return stop;
    },
    command(id) {
      return activity?.command?.(id);
    },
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
    firework(x, y) {
      const rect = canvas.getBoundingClientRect();
      mouse.set(((x - rect.left) * 2) / rect.width - 1, 1 - ((y - rect.top) * 2) / rect.height);
      ray.setFromCamera(mouse, cam);
      if (photo?.shown && portraits.touch(ray)) return true;
      return spectacle.touch(cam, ray.ray.direction);
    },
    photo(value) {
      if (!value || photo?.shown !== value.shown || photo?.dogs?.length !== value.dogs.length) portraits.reset();
      photo = value;
      portraitLight.intensity = value?.shown ? 21 : 0;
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
    match(callback) {
      fight.reset();
      match = callback;
    },
    throwBall(point) {
      fight.shoot(sight.camera, point);
    },
    dodge() {
      fight.dodge();
    },
    set(patch) {
      if (patch.firstPerson === false && state.firstPerson) j.pitch = Math.max(-0.55, j.pitch);
      if (patch.paused && !state.paused) {
        reset();
        boughs.clear();
      }
      if ("low" in patch && patch.low !== state.low) {
        width = 0;
        renderer.shadowMap.enabled = !patch.low;
        rig.sun.castShadow = !patch.low;
        rig.sun.shadow.needsUpdate = true;
      }
      Object.assign(state, patch);
      if (gesture && patch.mute === false) wake();
    },
    findLamb(i) {
      reset();
      orbitUntil = 0;
      flock.begin(j, i);
    },
    bringHome() {
      orbitUntil = 0;
      flock.home(j);
    },
    catchUp() {
      orbitUntil = 0;
      flock.go(j);
    },
    endTrail() {
      flock.end(j);
    },
    jump(id) {
      boughs.clear();
      flock.end(j);
      jump(j, id);
      dogs.jump();
      yaw = j.yaw;
      pitch = j.pitch;
      eye = ground(...j.pos);
      j.ride = null;
      orbitUntil = 0;
      lastKey = "";
    },
    guide(ids) {
      flock.end(j);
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
      renderer.render(scene, sight.camera);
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
      activity?.stop();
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
  progress(100);
  return api;
}
