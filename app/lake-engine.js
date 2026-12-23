import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { sky, lake, PALETTES } from "./HangzhouView";
import { westLakePhase, westLakeSolarTimes } from "./hangzhou-scenes.mjs";
import { surfaces } from "./lake-surfaces";
import { HANGZHOU_SCENES } from "./hangzhou-play.mjs";
import { shores } from "./lakeside";
import { loadLibrary } from "./lake-library.mjs";
import { library } from "./lake-instances";
import { mountains, gardens, lakeLife, ridgeMist } from "./lake-terrain";
import { director } from "./lake-shots";
import { market } from "./lake-market";
import { groundSounds } from "./lake-audio";
import { westShore } from "./lake-west-bank";
import { westStops, westWalk } from "./lake-west.mjs";
import { walkers } from "./lake-people";
import { itinerary, watch, move } from "./lake-journey.mjs";
import {
  woodenPath,
  spans,
  dist,
  atRoute,
  project,
  bridges,
  height,
  landing,
  ports,
  locations,
  onIsland,
  shopAt,
} from "./lake-route.mjs";
export async function explore(canvas, api, signal, update, still, low) {
  // Keep the desktop detail level on smaller screens with sufficient memory.
  // Touch devices use a smaller reflection buffer and less frequent shadow passes.
  const touch = window.matchMedia("(pointer: coarse)").matches;
  low = low || !!(navigator.deviceMemory && navigator.deviceMemory <= 4);
  const compact = low || touch;
  const raw = await loadLibrary(signal);
  if (signal.aborted) return;
  const kit = (await new GLTFLoader().parseAsync(raw, "")).scene;
  if (signal.aborted) {
    kit.traverse((item) => {
      item.geometry?.dispose();
      item.material?.dispose();
    });
    return;
  }
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(66, 1, 0.075, 900);
  const render = new T.WebGLRenderer({
    canvas,
    antialias: !low,
    preserveDrawingBuffer: true,
  });
  render.setPixelRatio(Math.min(low ? 1 : 1.45, devicePixelRatio));
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFShadowMap;
  const phase = westLakePhase(),
    palette = PALETTES[phase],
    dome = sky(scene, palette[0], palette[1], phase, "autumn-moon");
  const water = lake(scene, phase, compact);
  const sun = new T.DirectionalLight(),
    fill = new T.HemisphereLight();
  scene.add(sun, fill, sun.target);
  scene.fog = new T.FogExp2(0xcbd8d0, 0.00245);
  sun.castShadow = true;
  sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -48,
    right: 48,
    top: 48,
    bottom: -48,
    far: 300,
  });
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.00016;
  const glowing = new Set(),
    surf = surfaces();
  kit.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
      if (["Stone", "Wood", "Tile"].includes(o.material.name))
        surf.apply(o.material, o.material.name);
      if (o.material.name.startsWith("Glow")) {
        glowing.add(o.material);
        o.material.emissive.set(o.material.name === "GlowRed" ? 0xff3011 : 0xffab36);
      }
      if (o.material.name === "Leaf") o.castShadow = false;
    }
  });
  const { add, prepare, beacons } = library(scene, kit, compact);
  let seed = 57;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const box = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 48);
  const batches = new Map();
  function solid(x, y, z, w, h, d, c, angle = 0, geo = box) {
    if (!batches.has(geo)) batches.set(geo, []);
    const obj = new T.Object3D();
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.y = angle;
    obj.updateMatrix();
    batches.get(geo).push([obj.matrix, new T.Color(c)]);
  }
  const grass = 0x86905e;
  const foliage = shores(scene, rand);
  mountains(scene, surf, foliage);
  const mist = ridgeMist(scene);
  const bridgeAt = (v) => bridges.some((b) => Math.abs(v - b) < 12);
  for (const [i, s] of spans.entries()) {
    const bank = i >= 7;
    if (bank) {
      const [u, v] = s.point(s.length / 2, -44);
      solid(u, -1, v, 85, 3.25, s.length + 45, grass, s.angle);
    }
    // Leave genuine openings below the seven bridge arches.
    let edge = s.start;
    for (const boundary of [
      ...bridges.map((b) => [b - 11.87, b + 11.87]),
      [s.start + s.length, Infinity],
    ]) {
      if (boundary[1] < s.start) continue;
      const end = Math.min(s.start + s.length, boundary[0]);
      if (end > edge) {
        const [bx, bz] = s.point((edge + end) / 2 - s.start);
        solid(bx, -0.37, bz, 9.6, 2.1, end - edge + 0.15, 0x887f70, s.angle);
      }
      edge = Math.max(edge, boundary[1]);
      if (edge >= s.start + s.length) break;
    }
    if (!bridgeAt(s.start)) solid(s.a[0], -0.35, s.a[1], 4.8, 2.1, 4.8, 0x9e988a, 0, round);
    const count = Math.ceil(s.length / 1.1),
      step = s.length / count;
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) * step,
        v = s.start + t;
      if (bridgeAt(v)) continue;
      for (let l = -2; l <= 2; l++) {
        const [u, w] = s.point(t, l * 1.48);
        solid(
          u,
          0.719,
          w,
          1.47,
          0.12,
          step - 0.012,
          new T.Color(0xb9b4a6).multiplyScalar(0.82 + rand() * 0.22),
          s.angle,
        );
      }
      for (let l of [-1, 1]) {
        const [u, w] = s.point(t, l * 4.2);
        solid(u, 0.67, w, 0.97, 0.19, step + 0.02, grass, s.angle);
        if (w < -98 && u > -15.5 && u < 11) continue;
        if (ports.some((pt) => dist([u, w], pt) < 5.4)) continue;
        if (Math.hypot(u, w - 136) < 9 || Math.hypot(u - 27, w - 135) < 6) continue;
        if ((i === 0 && u > 92) || (i >= 9 && i <= 11 && u > 24 && u < 77) || (i === 12 && t < 14))
          continue;
        if (j % 8 === 2 && dist([u, w], [106, -95]) > 6.2) {
          add(
            (i + j + (l > 0 ? 1 : 0)) % 3 ? "Willow" : "Plum",
            [u, w],
            0.76,
            rand() * 6,
            0.84 + rand() * 0.37,
          );
        } else if (j % 13 === 1) add("Beacon", [u, w], 0.75, s.angle);
      }
    }
  }
  for (const v of [
    11,
    44,
    67,
    131,
    144,
    spans[3].start - 12,
    spans[7].start + 11,
    spans[8].start + 15,
    spans[12].start + 19,
    spans[14].start + 10,
  ]) {
    const q = atRoute(v);
    add("FestivalSpan", q, height(q), project(q).s.angle);
  }
  for (const v of bridges) {
    const s = project(atRoute(v)).s;
    add("StoneBridge", atRoute(v), 0.78, s.angle);
  }
  add("BridgeSnow", atRoute(bridges[0]), 0.78, spans[0].angle);
  for (const [x, z, r] of [
    [-105, -87, 14],
    [-148, 94, 15],
    [37, 152, 17],
    [137, 81, 14],
    [-52, -109, 22],
  ]) {
    solid(x, -0.47, z, r, 2.38, r, 0x776e62, 0, round);
    solid(x, 0.71, z, r - 0.24, 0.12, r - 0.24, grass, 0, round);
    for (let j = 0; j < 4; j++) {
      const a = j * 0.87;
      const u = x + Math.cos(a) * (r - 2),
        w = z + Math.sin(a) * (r - 2);
      if (
        !(x === 37 && w < 148) &&
        project([u, w]).d > 4.8 &&
        ports.every((pt) => dist(pt, [u, w]) > 6)
      )
        add(j % 2 ? "Plum" : "Willow", [u, w], 0.78, a);
    }
  }
  westShore({ add, solid, round, rand });
  const swim = gardens({ add, solid, round, rand, scene, surf });
  for (const p of [
    [-105, -87],
    [-148, 94],
    [137, 81],
    [-52, -109],
  ])
    add("Pavilion", p);
  add("BellHall", [0, 151], 0.78, Math.PI);
  for (const x of [-4, 4]) add("Beacon", [x, 142], 0.76);
  for (let i = 0; i < 4; i++) {
    const a = ports[i],
      b = landing(i),
      theta = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const gap = dist(a, b) - 5.65;
    add(
      "Dock",
      [a[0] + gap * Math.sin(theta), a[1] + gap * Math.cos(theta)],
      0.68,
      theta + Math.PI,
    );
  }
  add("Pagoda", [37, 152], 0.78, 0.25, 1.22);
  const labels = [];
  const skiff = add("Skiff", ports[0], 0);
  const animateMarket = market({ add, solid, scene, labels, skiff, api });
  const frame = director({ scene, cam, add, api, skiff, signal, still, labels });
  for (const [geo, list] of batches) {
    const mat = new T.MeshStandardMaterial({ roughness: 0.93 });
    surf.apply(mat, "land");
    const m = new T.InstancedMesh(geo, mat, list.length);
    list.forEach(([matrix, color], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
    m.receiveShadow = true;
    scene.add(m);
  }
  const walk = walkers(add, rand, api);
  const drift = lakeLife(add);
  const oars = [-1, 1].map((sign) => {
    const pivot = new T.Group();
    skiff.add(pivot);
    pivot.position.set(sign * 0.67, 0.59, -0.91);
    const wood = new T.MeshStandardMaterial({ color: 0x9d5f37 });
    const shaft = new T.Mesh(new T.CylinderGeometry(0.026, 0.039, 1.95, 10), wood);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = sign * 0.32;
    pivot.add(shaft);
    const blade = new T.Mesh(new T.SphereGeometry(1, 16, 8), wood);
    blade.scale.set(0.42, 0.128, 0.032);
    blade.position.x = sign * 1.36;
    pivot.add(blade);
    return { pivot, sign };
  });
  const idle = ports.map((_, i) => add("Skiff", landing(i), 0, i));
  const flames = Array.from({ length: 3 }, (_, i) => {
    const points = new T.BufferGeometry(),
      pos = new T.BufferAttribute(new Float32Array(540), 3);
    points.setAttribute("position", pos);
    const m = new T.Points(
      points,
      new T.PointsMaterial({
        color: [0xffce74, 0xff7766, 0x89eeec][i],
        size: 0.82,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    m.frustumCulled = false;
    scene.add(m);
    return { m, pos };
  });
  const lights = Array.from({ length: 4 }, () => {
    const l = new T.PointLight(0xff963f, 0, 9);
    scene.add(l);
    return l;
  });
  for (const v of bridges)
    for (const side of [-1, 1]) {
      const q = atRoute(v - 11.7, side * 3.69);
      add("Beacon", q, height(q), project(q).s.angle);
    }
  const cull = prepare();
  locations.forEach((q, i) => {
    const v = project(q).v;
    const pos = i === 6 ? [-25.8, 47.64] : atRoute(v + 2, -3.49);
    const y = i === 6 ? 0.78 : height(pos);
    const board = document.createElement("canvas");
    board.width = 144;
    board.height = 512;
    const g = board.getContext("2d");
    g.fillStyle = "#512c1f";
    g.fillRect(0, 0, 144, 512);
    g.strokeStyle = "#e1b570";
    g.lineWidth = 5;
    g.strokeRect(8, 8, 128, 496);
    g.fillStyle = "#fff0c7";
    g.textAlign = "center";
    g.font = 'bold 83px "Songti SC",serif';
    Array.from(HANGZHOU_SCENES[i].title).forEach((ch, k) => g.fillText(ch, 72, 124 + k * 106));
    const texture = new T.CanvasTexture(board);
    texture.colorSpace = T.SRGBColorSpace;
    labels.push(texture);
    const sign = new T.Mesh(
      new T.BoxGeometry(0.52, 1.86, 0.09),
      new T.MeshBasicMaterial({ map: texture }),
    );
    sign.position.set(pos[0], y + 0.93, pos[1]);
    sign.rotation.y = i === 6 ? Math.PI : project(q).s.angle + Math.PI * 0.37;
    scene.add(sign);
  });
  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = haloCanvas.height = 128;
  const ctx = haloCanvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#ffc85b");
  grad.addColorStop(0.18, "#ff873e77");
  grad.addColorStop(0.5, "#ff612825");
  grad.addColorStop(1, "#ff481000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const haloTexture = new T.CanvasTexture(haloCanvas);
  const haloMat = new T.SpriteMaterial({
    map: haloTexture,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const halos = Array.from({ length: 32 }, () => {
    const h = new T.Sprite(haloMat);
    h.scale.set(3.15, 3.15, 1);
    h.visible = false;
    scene.add(h);
    return h;
  });
  const byInvite = api.activity?.id === "three-pools";
  let p = api.saved?.p || (byInvite ? ports[3] : [106, -95]),
    yaw = api.saved?.yaw ?? (byInvite ? Math.PI : -Math.PI / 2),
    pitch = api.saved?.pitch ?? 0.02,
    boat = api.saved?.boat || false;
  let drag,
    goal = null,
    route = [],
    last = 0,
    tick = -1,
    stroke = -5,
    port = -1,
    night = false,
    shade = null;
  const presses = new Map();
  const keys = new Set(),
    sound = new Audio("/oar.wav");
  const effects = groundSounds(api, signal);
  function audio() {
    if (api.mute) return;
    sound.currentTime = 0;
    sound.volume = 0.64;
    sound.playbackRate = 0.91 + rand() * 0.16;
    sound.play().catch(() => {});
  }
  function stop() {
    if (goal === null && !route.length) return;
    goal = null;
    route = [];
  }
  function transfer(i, sail) {
    boat = sail;
    p = boat ? landing(i) : ports[i];
    stroke = last;
    yaw = boat ? [Math.PI, -1, 1, 0][i] : [-1.57, 0, 1.1, Math.PI][i];
    pitch = -0.067;
    audio();
  }
  function board() {
    if (port < 0 || api.activity || api.workshop || api.map) return;
    stop();
    transfer(port, !boat);
    port = -1;
  }
  Object.assign(api, {
    board,
    stop,
    splash: audio,
    press(code) {
      stop();
      presses.set(code, { remaining: 0.106, held: true });
    },
    release(code, cancel = false) {
      const down = presses.get(code);
      if (!down) return;
      if (cancel) presses.delete(code);
      else down.held = false;
    },
    guide(index) {
      stop();
      keys.clear();
      presses.clear();
      try {
        route = itinerary(p, boat, index);
        if (!route.length) return false;
        goal = index;
        return true;
      } catch {
        return false;
      }
    },
  });
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  on(window, "keydown", (e) => {
    if (api.activity || api.map || api.workshop || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target?.matches("input,textarea,select,[contenteditable]")) return;
    if (e.code === "Space" && !e.repeat) {
      if (e.target?.matches("button")) return;
      e.preventDefault();
      board();
      return;
    }
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ShiftLeft",
        "ShiftRight",
      ].includes(e.code)
    ) {
      e.preventDefault();
      keys.add(e.code);
    }
  });
  on(window, "keyup", (e) => keys.delete(e.code));
  on(window, "blur", () => {
    keys.clear();
    presses.clear();
    drag = null;
  });
  on(document, "visibilitychange", () => {
    keys.clear();
    presses.clear();
    drag = null;
    sound.pause();
  });
  on(canvas, "pointerdown", (e) => {
    if (api.activity || api.workshop || api.map) return;
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
    stop();
  });
  on(canvas, "pointermove", (e) => {
    if (!drag) return;
    yaw += (drag[0] - e.clientX) * 0.005;
    pitch = T.MathUtils.clamp(pitch + (e.clientY - drag[1]) * 0.005, -1.14, 1.27);
    drag = [e.clientX, e.clientY];
  });
  on(canvas, "lostpointercapture", () => (drag = null));
  function illuminate() {
    const date = new Date(),
      idx = westLakePhase(date),
      { sunrise, sunset, minutes } = westLakeSolarTimes(date);
    const a = Math.PI * Math.max(0.08, Math.min(0.92, (minutes - sunrise) / (sunset - sunrise)));
    const boundaries = [sunrise - 35, sunrise + 65, sunset - 55, sunset + 40];
    const distance = minutes - boundaries[idx];
    const blend = distance >= 0 ? Math.min(1, distance / 24) : 1;
    const old = (idx + 3) % 4;
    const mix = (f) => T.MathUtils.lerp(f(old), f(idx), blend);
    const color = (f) => new T.Color(f(old)).lerp(new T.Color(f(idx)), blend);
    const col = PALETTES[idx].slice(0, 4).map((_, j) => color((k) => PALETTES[k][j]));
    const afterDark = mix((k) => +(k === 3));
    night = idx === 3;
    haloMat.opacity = afterDark * 0.9;
    const skyU = dome.material.uniforms,
      waterU = water.material.uniforms;
    skyU.top.value.set(color((k) => (k === 0 ? 0x748ea7 : PALETTES[k][0])));
    skyU.horizon.value.set(color((k) => (k === 0 ? 0xf5c599 : PALETTES[k][1])));
    skyU.night.value = skyU.moon.value = afterDark;
    skyU.dusk.value = mix((k) => +(k === 2));
    skyU.sunny.value = mix((k) => +(k === 1));
    scene.fog.color.copy(skyU.horizon.value);
    waterU.base.value.set(color((k) => (k === 1 ? 0x148697 : PALETTES[k][3])));
    waterU.horizon.value.copy(scene.fog.color);
    waterU.gloss.value.set(col[2]);
    sun.color.set(color((k) => (k === 0 ? 0xffc684 : PALETTES[k][2])));
    sun.intensity = mix((k) => [2.52, 3.08, 2.58, 1.4][k]);
    fill.color.set(color((k) => (k === 1 ? 0xe0f4ff : PALETTES[k][0])));
    fill.groundColor.set(night ? 0x786e81 : 0xc3ad86);
    fill.intensity = night ? 1.84 : 1.92;
    for (const m of glowing) m.emissiveIntensity = 0.12 + afterDark * 0.67;
    const sx = cam.position.x,
      sz = cam.position.z;
    sun.position.set(
      sx + Math.cos(a) * 86,
      T.MathUtils.lerp(Math.sin(a) * 88, 57, afterDark),
      sz + 39,
    );
    sun.target.position.set(sx, 0, sz);
    skyU.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();
    waterU.sunDir.value.copy(skyU.sunDir.value);
    sun.shadow.needsUpdate = true;
    if (shade !== idx) api.phaseChanged?.(idx);
    shade = idx;
    beacons.sort(
      (a, b) => a.position.distanceTo(cam.position) - b.position.distanceTo(cam.position),
    );
    halos.forEach((h, i) => {
      h.visible =
        afterDark > 0.01 && !!beacons[i] && beacons[i].position.distanceTo(cam.position) < 91;
      if (h.visible) {
        h.position.copy(beacons[i].position);
        h.position.y += 2.78;
      }
    });
    lights.forEach((l, i) => {
      l.position.copy(beacons[i].position);
      l.position.y += 2.47;
      l.intensity = 48 * afterDark;
    });
  }
  let prevStroke = 0,
    dayCheck = -1,
    shadowCheck = -1,
    viewKey = "",
    advance = 0;
  let contextLost = false;
  function renderScene() {
    dome.position.copy(cam.position);
    cull(cam);
    render.render(scene, cam);
  }
  api.snapshot = () => {
    if (api.activity || api.workshop) frame(last, 0, true);
    mist(api.activity, still ? 0 : last, 0, true);
    water.userData.fresh = true;
    renderScene();
    return canvas.toDataURL("image/jpeg", 0.94);
  };
  on(canvas, "webglcontextlost", (e) => {
    e.preventDefault();
    contextLost = true;
    keys.clear();
    api.unavailable?.();
  });
  const nearPier = () =>
    ports.findIndex((pt, i) => dist(p, boat ? landing(i) : pt) < (boat ? 7 : 5));
  function guideFrame(dt) {
    const step = route[0];
    if (step.board !== undefined) {
      transfer(step.pier, step.board);
      route.shift();
    } else {
      const d = dist(p, step.p);
      const speed = boat ? 16 : shopAt(p) >= 0 || onIsland(p) ? 4.6 : 12;
      const length = dt * speed;
      if (d <= length + 0.0001) {
        p = step.p;
        route.shift();
      } else {
        const aim = Math.atan2(step.p[0] - p[0], p[1] - step.p[1]);
        yaw +=
          Math.atan2(Math.sin(aim - yaw), Math.cos(aim - yaw)) *
          (still ? 1 : 1 - Math.exp(-dt * 8));
        pitch += ((boat ? -0.083 : -0.035) - pitch) * (1 - Math.exp(-dt * 6));
        p = p.map((x, j) => x + ((step.p[j] - x) * length) / d);
      }
    }
    if (!route.length) {
      const target = watch[goal];
      yaw = Math.atan2(target[0] - p[0], p[1] - target[1]);
      pitch =
        goal === 7
          ? 0.61
          : goal === 4
            ? 0.22
            : goal === 10
              ? -0.29
              : goal === 11
                ? 0.03
                : goal === 6
                  ? -0.067
                  : 0.017;
      stop();
    }
  }
  function animate(ms) {
    if (document.hidden || contextLost) return;
    if (api.mute && !sound.paused) sound.pause();
    effects.hush();
    const t = ms * 0.001,
      dt = T.MathUtils.clamp(t - last, 0, 0.105);
    // Avoid paying the full rendering cost behind a map or on an idle phone.
    const resting = !keys.size && !presses.size && !drag && goal === null;
    const period = api.map ? 0.064 : compact || resting ? 0.03 : 0.015;
    if (dt < period && !api.shown) return;
    last = t;
    const W = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!W || !H) return;
    if (
      canvas.width !== Math.floor(W * render.getPixelRatio()) ||
      canvas.height !== Math.floor(H * render.getPixelRatio())
    ) {
      render.setSize(W, H, false);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
    }
    const journal = api.activity,
      locked = !!(journal || api.workshop || api.map);
    if (locked) {
      keys.clear();
      presses.clear();
      drag = null;
      if (!api.map) stop();
    }
    // Pointer taps can begin and end between frames. Consume the short
    // movement over the next few frames, with no timer or stale held key.
    for (const [code, down] of presses) {
      if (!down.held && down.remaining <= 0) presses.delete(code);
      else down.remaining -= dt;
    }
    const hit = (k) => +(keys.has(k) || presses.has(k));
    const f = hit("KeyW") + hit("ArrowUp") - hit("KeyS") - hit("ArrowDown"),
      r = hit("KeyD") - hit("KeyA"),
      turn = hit("ArrowRight") - hit("ArrowLeft");
    if (f || r || turn) stop();
    const prev = p;
    if (!locked) {
      yaw += turn * dt * 1.65;
      if (goal !== null) guideFrame(dt);
      else if (f || r) {
        const speed =
          (boat ? 9 : hit("ShiftLeft") || hit("ShiftRight") ? 10 : 5.4) /
          Math.max(1, Math.hypot(f, r));
        p = move(
          p,
          (f * Math.sin(yaw) + r * Math.cos(yaw)) * speed * dt,
          (-f * Math.cos(yaw) + r * Math.sin(yaw)) * speed * dt,
          boat,
        );
      }
    }
    const dx = dist(prev, p);
    advance += dx;
    if (!locked && !boat && dx > 0 && dx < 2) {
      effects.step(dx, t, woodenPath(p));
    }
    if (
      !night &&
      !api.map &&
      ((journal?.id === "west" && journal.stop === 4) || (!locked && dist(p, [126, 74]) < 20))
    ) {
      effects.bird(t);
    }
    if (boat && !locked && dx > 0.003 && t - stroke > 1.56) {
      audio();
      stroke = t;
    }
    const stillTime = still ? 0 : t;
    if (!journal && !api.workshop) {
      const walkY = westWalk(p) ? height(p) : onIsland(p) || project(p).d > 4 ? 0.78 : height(p);
      const bob = dx && !still && !boat ? 0.016 * Math.sin(advance * 7) : 0;
      const seat = boat ? (cam.aspect < 0.85 ? 0.94 : 0.56) : 0;
      cam.position.set(
        p[0] - Math.sin(yaw) * seat,
        boat ? 1.65 + 0.039 * Math.sin(stillTime * 2) : walkY + 1.61 + bob,
        p[1] + Math.cos(yaw) * seat,
      );
      cam.rotation.set(pitch, -yaw, 0, "YXZ");
    }
    skiff.visible = boat && !journal && !api.workshop;
    if (skiff.visible) {
      skiff.position.set(p[0], Math.sin(stillTime * 2) * 0.035, p[1]);
      skiff.rotation.set(0, -yaw, Math.sin(stillTime * 3) * 0.014);
    }
    const count = journal?.strokes || journal?.dragonLeg || 0;
    if (count !== prevStroke) {
      if (count > prevStroke) {
        stroke = t;
        audio();
        if (journal?.dragon) effects.drums();
      }
      prevStroke = count;
    }
    const loaded = frame(t, dt);
    const key = journal?.dragon ? "dragon" : (journal?.id ?? api.workshop?.id ?? "walk");
    const shifted = key !== viewKey;
    viewKey = key;
    if (shifted) water.userData.fresh = true;
    if (
      shifted ||
      t - dayCheck > 1.38 ||
      shade === null ||
      Math.hypot(cam.position.x - sun.target.position.x, cam.position.z - sun.target.position.z) >
        10
    ) {
      illuminate();
      dayCheck = t;
    }
    for (const { pivot, sign } of oars) {
      const a = still ? 0 : Math.min(1, (t - stroke) / 1.56) * Math.PI * 2;
      pivot.rotation.z = sign * (-0.24 + 0.32 * Math.cos(a));
      pivot.rotation.y = sign * 0.51 * Math.sin(a);
    }
    idle.forEach((b, i) => {
      b.visible = !skiff.visible && b.position.distanceTo(cam.position) < 65;
      b.position.y = 0.04 * Math.sin(stillTime + i);
    });
    const u = water.material.uniforms;
    u.tm.value = stillTime;
    u.wake.value.set(
      skiff.position.x,
      skiff.position.z,
      -skiff.rotation.y,
      skiff.visible && !still ? Math.max(0, 1 - (t - stroke) * 0.43) : 0,
    );
    const local = walk(cam, p, dt, t, still, !boat && !locked);
    animateMarket(cam, stillTime, night, still);
    swim(cam, stillTime);
    mist(journal, stillTime, dt, still);
    drift(stillTime, night, p, cam);
    if (t - shadowCheck > (compact ? 0.26 : 0.132)) {
      sun.shadow.needsUpdate = true;
      shadowCheck = t;
    }
    if ((t - tick > 0.14 || shifted || tick < 0) && !journal) {
      const shop = shopAt(p);
      port = nearPier();
      const close = onIsland(p)
        ? 6
        : locations.findIndex((pt, i) => dist(p, pt) < (i === 6 ? 33 : 10));
      const west = boat
        ? -1
        : westStops.findIndex((s) => dist(p, s.p) < (s.name === "茅家埠茶径" ? 11 : 7));
      const state = { p, yaw, local, port, boat, close, goal, shade, shop, route, west };
      update((old) => (old && Object.keys(state).every((k) => old[k] === state[k]) ? old : state));
      api.saved = { p, yaw, pitch, boat };
      tick = t;
    }
    flames.forEach(({ m, pos }, i) => {
      m.visible = night && !still;
      if (!m.visible) return;
      const age = (t + i * 2.4) % 7.2,
        cycle = Math.floor((t + i * 2.4) / 7.2),
        k = Math.min(1, age / 2.3);
      m.position.set(
        82 * Math.cos(cycle * 2.3 + i * 2),
        24 + 5 * i,
        76 * Math.sin(cycle * 2.3 + i * 2),
      );
      m.material.opacity = 1 - k * k;
      for (let j = 0; j < 180; j++) {
        const a = j * 2.4,
          b = Math.acos(j / 90 - 1),
          d = 20 * (1 - Math.exp(-age * 1.54)) * (0.88 + 0.12 * Math.cos(j));
        pos.setXYZ(
          j,
          d * Math.cos(a) * Math.sin(b),
          d * Math.cos(b) - 3.4 * age * age,
          d * Math.sin(a) * Math.sin(b),
        );
      }
      pos.needsUpdate = true;
    });
    renderScene();
    if (journal && loaded) api.shown?.(loaded);
    sun.shadow.autoUpdate = false;
  }
  render.setAnimationLoop((ms) => {
    try {
      animate(ms);
    } catch (e) {
      console.error("West Lake", e);
      render.setAnimationLoop(null);
      api.unavailable?.();
    }
  });
  signal.addEventListener("abort", () => {
    render.setAnimationLoop(null);
    sound.pause();
    sound.removeAttribute("src");
    sound.load();
    keys.clear();
    presses.clear();
    for (const prop of [
      "board",
      "guide",
      "stop",
      "greet",
      "snapshot",
      "splash",
      "press",
      "release",
      "retryDragon",
    ])
      delete api[prop];
    const resources = new Set();
    for (const root of [scene, kit])
      root.traverse((o) => {
        if (o.geometry) resources.add(o.geometry);
        if (o.isInstancedMesh) resources.add(o);
        if (o.material) resources.add(o.material);
      });
    for (const o of resources) o.dispose();
    water.getRenderTarget?.().dispose();
    haloTexture.dispose();
    labels.forEach((t) => t.dispose());
    sun.shadow.dispose();
    foliage.dispose();
    surf.dispose();
    render.dispose();
  });
}
