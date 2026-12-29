import { lanternModels } from "./station-ui/lantern-models.mjs";
import { walkAxes, editableOrModified, WALK_KEYS } from "./station-ui/travel-controls.mjs";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { sky, lake, PALETTES } from "./HangzhouView";
import { westLakePhase, westLakeSolarTimes } from "./hangzhou-scenes.mjs";
import { surfaces } from "./lake-surfaces";
import { festival, bench, pavilions } from "./lake-festival";
import { contactShadows } from "./lake-pose.mjs";
import { stageView } from "./lake-stage.mjs";
import { fireworks, displayView } from "./lake-fireworks";
import { lawns, bellLights } from "./lake-layout.mjs";
import { lotusPond, feeding, waterLight } from "./lake-pond";
import { newRun, row } from "./lake-regatta.mjs";
import { shores } from "./lakeside";
import { loadLibrary } from "./lake-library.mjs";
import { library } from "./lake-instances";
import { mountains, gardens, lakeLife, ridgeMist } from "./lake-terrain";
import { director } from "./lake-shots";
import { market } from "./lake-market";
import { groundSounds } from "./lake-audio";
import { westShore } from "./lake-west-bank";
import { westStops } from "./lake-west.mjs";
import { walkers } from "./lake-people";
import { guidedPath } from "./lake-guides.mjs";
import { watch, move } from "./lake-journey.mjs";
import {
  pagoda,
  woodenPath,
  walkable,
  spans,
  dist,
  atRoute,
  project,
  bridges,
  height,
  moorings,
  lotusBank,
  blossoms,
  shoals,
  stupas,
  walkField,
  landing,
  ports,
  locations,
  stops,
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
      if (["Stone", "Wood", "Tile", "Bark"].includes(o.material.name))
        surf.apply(o.material, o.material.name);
      if (o.material.name.startsWith("Glow")) {
        glowing.add(o.material);
        o.material.emissive.set(o.material.name === "GlowRed" ? 0xff691e : 0xffab36);
        if (o.material.name === "GlowRed") {
          // Thin silk transmits most light at the centre, darkening at grazing angles.
          o.material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <emissivemap_fragment>",
              "totalEmissiveRadiance *= 0.24 + 1.32 * pow(abs(dot(normal, normalize(vViewPosition))), 2.4);",
            );
          };
        }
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
  const foliage = shores(scene, rand, surf);
  mountains(scene, surf);
  const mist = ridgeMist(scene);
  const bridgeAt = (v) => bridges.some((b) => Math.abs(v - b) < 12);
  const gates = [
    8,
    50,
    119,
    spans[7].start + 16,
    spans[8].start + 16,
    spans[12].start + 16,
    spans[14].start + 14,
  ];
  for (const [i, s] of spans.entries()) {
    const bank = i >= 7;
    if (bank) {
      const [u, v] = s.point(s.length / 2, -44);
      solid(u, -1, v, 85, 3.51, s.length + 45, grass, s.angle);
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
    if (!bridgeAt(s.start)) {
      solid(s.a[0], -0.35, s.a[1], 4.8, 2.1, 4.8, 0x9e988a, 0, round);
      // The tangent gaps at the outside of a turning path expose the lawn.
      // Lay the round corner stone just under the individual paving slabs.
      solid(s.a[0], 0.715, s.a[1], 3.69, 0.12, 3.69, 0xb7af9e, 0, round);
    }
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
        if (
          t < 4 ||
          t > s.length - 4 ||
          project([u, w]).d < 4.04 ||
          gates.some((g) => Math.abs(g - v) < 5.7) ||
          bridges.some((b) => Math.abs(v - b) < 14)
        )
          continue;
        // One verge slot per column. Keep a clear bay at gates, ramps and berths.
        if (j % 6 !== 3 || walkable([u, w])) continue;
        if ((Math.floor(j / 6) + i) % 3 === 1) add("Beacon", [u, w], 0.76, s.angle);
        else add(l > 0 ? "Willow" : "Plum", [u, w], 0.76, rand() * 6, 0.82 + rand() * 0.22);
      }
    }
  }
  // Alternate pairs of peach and willow in the clearings between Su bridges.
  for (let i = 1; i < bridges.length - 1; i++) {
    const mid = bridges[i] + 15;
    for (const side of [-1, 1])
      add(side > 0 ? "Willow" : "Plum", atRoute(mid, side * 4.21), 0.76, i, 0.93);
  }
  const suGate = project(locations[2]).v + 6;
  // Suspend the note from a slim cord strung on the bridge parapets.
  const axis = project(locations[2]).s;
  const cordY = height(atRoute(suGate)) + 3.7;
  for (const side of [-1, 1]) {
    const [x, z] = atRoute(suGate, side * 3.79);
    solid(x, cordY - 1.85, z, 0.052, 3.84, 0.052, 0x812c25, 0, round);
    solid(x, cordY + 0.09, z, 0.08, 0.118, 0.08, 0xe9b147, 0, round);
  }
  const [cx, cz] = atRoute(suGate);
  solid(cx, cordY, cz, 7.6, 0.022, 0.022, 0xdb9151, axis.angle);
  for (const v of gates) {
    const q = atRoute(v);
    add("FestivalSpan", q, height(q), project(q).s.angle);
    for (const side of [-1, 1]) {
      const [x, z] = atRoute(v, side * 3.18);
      beacons.push({ position: new T.Vector3(x, height(q), z) });
    }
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
      const u = x + Math.cos(a) * (r - 0.54),
        w = z + Math.sin(a) * (r - 0.54);
      if (
        x !== 37 &&
        !(x === 137 && w < 86) &&
        project([u, w]).d > 4.8 &&
        !walkable([u, w]) &&
        ports.every((pt) => dist(pt, [u, w]) > 6)
      )
        add(j % 2 ? "Plum" : "Willow", [u, w], 0.78, a);
    }
  }
  westShore({ add, solid, round, rand });
  const flowers = lotusPond({ scene, add, still }),
    food = feeding(scene, still);
  const swim = gardens({ add, solid, round, rand, scene, surf });
  for (const p of pavilions.slice(0, 4)) add("Pavilion", p);
  add("BellHall", [0, 151], 0.78, Math.PI);
  for (const point of bellLights) add("Beacon", point, 0.754);
  for (const { root, theta } of moorings) add("Dock", root, 0.68, theta + Math.PI);
  add("Pagoda", [37, 152], 0.78, 0, 1.22);
  const labels = [];
  const occlusion = contactShadows(scene);
  const fair = festival({ scene, add, solid, round, labels, still, contact: occlusion.put });
  const flakes = new T.BufferGeometry();
  const driftSnow = Array.from({ length: 460 }, () => [
    rand() * 17,
    rand() * 7,
    rand() * 10,
    rand() * 0.73 + 0.56,
  ]);
  const crystals = new T.BufferAttribute(new Float32Array(driftSnow.length * 3), 3);
  flakes.setAttribute("position", crystals);
  const flurry = new T.Points(
    flakes,
    new T.PointsMaterial({
      color: 0xf4fcff,
      size: 0.044,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  flurry.frustumCulled = false;
  scene.add(flurry);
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
  const walk = walkers(add, rand, api, occlusion.put);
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
  const idle = moorings.map(({ berth, theta }) => add("Skiff", berth, 0, theta));
  const indoor = [
    [4, 3.52, -103.6],
    [-8, 3.52, -103.6],
    [0.45, 3.86, 148.59],
  ].map((q) => {
    const lamp = new T.PointLight(0xffcb86, 0, 9);
    lamp.position.set(...q);
    scene.add(lamp);
    return lamp;
  });
  const nearby = new T.PointLight(0xffcc92, 0, 9);
  scene.add(nearby);
  const lights = Array.from({ length: 4 }, () => {
    const l = new T.PointLight(0xff963f, 0, 9);
    scene.add(l);
    return l;
  });
  const cull = prepare();
  const trailLights = lanternModels(scene, "hangzhou", { stops, height }, compact);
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
  const skyShow = fireworks(scene, compact, haloTexture);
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
  const lightCourse = waterLight(scene, labels, haloMat, still);
  let race = null;
  const towers = [stupas[0], stupas[2], stupas[1]];
  const windows = towers.map(([x, z]) => {
    const star = new T.Sprite(haloMat.clone());
    star.position.set(x, 1.03, z + 0.88);
    star.scale.set(4.2, 4.2, 1);
    const ring = new T.Mesh(
      new T.RingGeometry(1.08, 1.16, 56),
      new T.MeshBasicMaterial({
        color: 0xffd58e,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.82,
      }),
    );
    ring.position.set(x, 0.07, z);
    ring.rotation.x = -Math.PI / 2;
    scene.add(star, ring);
    return { star, ring };
  });
  const byInvite = api.activity?.id === "three-pools";
  let p = api.saved?.p || (byInvite ? ports[3] : [106, -95]),
    yaw = api.saved?.yaw ?? (byInvite ? Math.PI : -Math.PI / 2),
    pitch = api.saved?.pitch ?? 0.02,
    boat = api.saved?.boat || false;
  let tap,
    drag,
    arrival = null,
    goal = null,
    route = [],
    last = 0,
    tick = -1,
    stroke = -5,
    port = -1,
    night = false,
    shade = null;
  let sitting = null,
    finale = -20,
    displayViewpoint = null,
    clearing = -20;
  const presses = new Map();
  const stick = { right: 0, forward: 0 };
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
  function stand() {
    if (!sitting) return;
    ({ p, yaw, pitch } = sitting);
    sitting = null;
  }
  function face(q, tilt = 0) {
    yaw = Math.atan2(q[0] - p[0], p[1] - q[1]);
    pitch = tilt;
  }
  const onDeck = () => pagoda(p).terrace;
  const atPools = () => boat && dist(p, [-30, 94]) < 22;
  const venue = () => (boat ? { cat: -1, act: -1, seat: -1 } : fair.focus(p));
  function transfer(i, sail) {
    stand();
    boat = sail;
    p = boat ? landing(i) : ports[i];
    stroke = last;
    yaw = boat ? Math.PI - moorings[i].theta : [-1.57, 0, 1.1, Math.PI][i];
    pitch = -0.067;
    audio();
  }
  const paused = () => api.map || api.bookOpen;
  function board() {
    if (race || port < 0 || api.activity || api.workshop || paused()) return;
    stop();
    transfer(port, !boat);
    port = -1;
  }
  Object.assign(api, {
    board,
    stop,
    stick(right, forward) {
      stick.right = right;
      stick.forward = forward;
    },
    endRace() {
      if (race?.score) pitch = -0.083;
      race = null;
      keys.clear();
      presses.clear();
    },
    splash: audio,
    note(index) {
      if (venue().act !== 0) return;
      fair.note(index, last);
      effects.note(index);
    },
    turnTo(q, at, focus = 0) {
      if (boat || !q) return;
      face(q, Math.atan2(at - 1.61, Math.max(0.5, dist(q, p))));
      api.focusUntil = focus ? last + focus : 0;
    },
    rest() {
      if (sitting) {
        stand();
        return;
      }
      const { seat } = venue();
      if (seat < 0) return;
      stop();
      keys.clear();
      presses.clear();
      sitting = { p, yaw, pitch };
      p = bench(seat, true);
      face(pavilions[seat], -0.045);
    },
    pet() {
      const { cat } = venue();
      if (cat < 0) return;
      const q = fair.play("cat", last, effects.cue, cat);
      api.turnTo(q, 0.27, 3.9);
      return cat;
    },
    bindDance(listener) {
      stageLawn = lawns[venue().stage];
      keys.clear();
      presses.clear();
      api.dance = listener;
      return () => {
        if (api.dance === listener) delete api.dance;
      };
    },
    sweep(direction) {
      const { act, stage } = venue();
      if (act !== 1 || api.activity || api.workshop || paused() || goal !== null) return false;
      fair.sweep(direction, last, stage);
      effects.cue("silk");
      return true;
    },
    perform(i) {
      if (venue().act !== i) return false;
      const { stage } = venue();
      const q = lawns[stage].acts[i];
      api.turnTo(q, [0.96, 1.07, 0.65, 0.94][i]);
      fair.play(["zither", "dance", "crackle", "ink"][i], last, effects.cue, stage);
      return true;
    },
    celebrate() {
      if (still) return;
      finale = last;
      api.focusUntil = 0;
      displayViewpoint = displayView(p, cam.aspect);
      face(displayViewpoint.center, displayViewpoint.tilt);
    },
    enjoy(i, which = 1, point) {
      if (goal !== null) return false;
      api.focusUntil = 0;
      if (
        (i === 7 && !onDeck()) ||
        (i === 8 && dist(p, [0, 151]) > 6.1) ||
        (i === 5 && dist(p, [-146, 77]) > 6) ||
        (i === 3 && dist(p, lotusBank) > 4.2) ||
        (i === 0 && dist(p, [83, -95]) > 3.5)
      ) {
        api.guide(i);
        return false;
      }
      if (i === 6 && !atPools()) {
        api.guide(6, "pools");
        return false;
      }
      if (i === 0) {
        face([108, -95], -0.19);
        api.snow = last;
      }
      if (i === 1) {
        face([37, 152], -0.045);
        api.focusUntil = last + 4;
      }
      if (i === 2 || i === 9) {
        const q = atRoute(i === 2 ? suGate : spans[12].start + 16, i === 2 ? 2.84 : 0.53);
        api.ribbon = [...q, Math.atan2(p[0] - q[0], p[1] - q[1]), i === 2 ? cordY - 1.08 : 3.97];
        face(q, 0.107);
        if (i === 9) effects.cue("warble");
      }
      if (i === 3) {
        flowers.bloom(which, last);
        if (!point) face(blossoms[1], -0.37);
      }
      if (i === 4) {
        clearing = last;
        face(watch[4], 0.25);
        api.focusUntil = last + 4;
      }
      if (i === 5) {
        if (!point) face(shoals[1], -0.47);
        cam.rotation.set(pitch, -yaw, 0, "YXZ");
        food.scatter(cam, last, point || shoals[which], which);
        effects.cue("feed");
      }
      if (i === 6) {
        api.lit = true;
        face([-30, 91], -0.064);
      }
      if (i === 7) face([0, 0], 0.145);
      if (i === 8) {
        face(watch[8], 0.13);
        fair.play("bell", last, effects.cue);
      }
      if (i !== 8 && i !== 9 && i !== 5) effects.cue("seal");
      return true;
    },
    press(code) {
      stop();
      // A tap gives one full paddle stroke. Holding still works for a long leg.
      const paddle = race && (code === "KeyW" || code === "KeyS");
      presses.set(code, { remaining: paddle ? 0.42 : 0.106, held: true });
    },
    release(code, cancel = false) {
      const down = presses.get(code);
      if (!down) return;
      if (cancel) presses.delete(code);
      else down.held = false;
    },
    guide(index, via) {
      stand();
      stop();
      keys.clear();
      presses.clear();
      try {
        arrival = guidedPath(p, boat, index, via);
        route = arrival.steps;
        if (!route.length) return false;
        race = null;
        goal = index;
        return true;
      } catch {
        return false;
      }
    },
  });
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  on(window, "keydown", (e) => {
    if (api.activity || paused() || api.workshop || e.defaultPrevented || editableOrModified(e)) return;
    if (api.dance && e.code.startsWith("Arrow")) {
      e.preventDefault();
      if (!e.repeat) api.dance.key(e.code.slice(5));
      return;
    }
    if (api.dance) return;
    if (e.code === "Space" && !e.repeat) {
      if (e.target?.matches("button")) return;
      e.preventDefault();
      board();
      return;
    }
    if (WALK_KEYS.includes(e.code) || e.code === "ShiftLeft" || e.code === "ShiftRight") {
      e.preventDefault();
      keys.add(e.code);
    }
  });
  on(window, "keyup", (e) => keys.delete(e.code));
  function clearInput() {
    keys.clear();
    presses.clear();
    stick.right = stick.forward = 0;
    drag = tap = null;
  }
  on(window, "blur", clearInput);
  on(document, "visibilitychange", () => {
    clearInput();
    sound.pause();
  });
  function trace(e, kind) {
    const rect = canvas.getBoundingClientRect();
    api.dance.trace(
      e.clientX - rect.left,
      e.clientY - rect.top,
      kind,
      Math.min(rect.width, rect.height),
    );
  }
  on(canvas, "pointerdown", (e) => {
    if (api.activity || api.workshop || paused() || drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    tap = [e.clientX, e.clientY];
    drag = [e.clientX, e.clientY, e.pointerId];
    stop();
    if (api.dance) trace(e, "start");
  });
  on(canvas, "pointermove", (e) => {
    if (!drag || drag[2] !== e.pointerId) return;
    if (api.dance) {
      trace(e, "move");
      return;
    }
    if (tap && Math.hypot(tap[0] - e.clientX, tap[1] - e.clientY) > 7) tap = null;
    yaw += (drag[0] - e.clientX) * 0.005;
    pitch = T.MathUtils.clamp(pitch + (e.clientY - drag[1]) * 0.005, -1.14, 1.27);
    drag = [e.clientX, e.clientY, e.pointerId];
  });
  on(canvas, "pointerup", (e) => {
    if (race || !tap || !drag || drag[2] !== e.pointerId || api.activity || api.workshop || paused() || sitting) return;
    tap = null;
    if (api.dance) {
      trace(e, "end");
      return;
    }
    const bounds = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - bounds.left) * 2) / bounds.width - 1,
        1 - ((e.clientY - bounds.top) * 2) / bounds.height,
      ),
      cam,
    );
    const hit = (x, y, z, r) => ray.ray.intersectsSphere(new T.Sphere(new T.Vector3(x, y, z), r));
    if (boat) {
      if (atPools()) {
        const index = towers.findIndex(([x, z]) => hit(x, 1.27, z, 1.36));
        if (index >= 0) api.touchScene?.(6, index);
      }
      return;
    }
    if (goal === null && fair.pickCat(p, ray.ray)) {
      api.touchCat?.();
      return;
    }
    if (goal === null && venue().act === 0) {
      const index = fair.pickString(p, ray.ray);
      if (index >= 0) {
        if (api.challenge === "score") api.answerNote?.(index);
        else api.note(index);
        return;
      }
    }
    if (dist(p, [0, 151]) < 6.1 && (hit(0, 3, 151, 1.42) || hit(1.83, 2.27, 149.98, 0.64)))
      api.touchScene?.(8);
    if (dist(p, lotusBank) < 4.2) {
      const index = blossoms.findIndex(([x, z]) => hit(x, 0.51, z, 0.68));
      if (index >= 0) api.touchScene?.(3, index, blossoms[index]);
    }
    if (dist(p, shoals[1]) < 6.2) {
      const q = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3());
      if (q && q.x > -149.32 && q.x < -142.68 && q.z > 74.28 && q.z < 78.91)
        api.touchScene?.(5, q.x < -147 ? 0 : q.x < -145 ? 1 : 2, [q.x, q.z]);
    }
  });
  for (const event of ["pointercancel", "lostpointercapture"])
    on(canvas, event, e => { if (drag?.[2] === e.pointerId) drag = tap = null; });
  let lastLight, realShade;
  function illuminate() {
    const date = new Date(Date.now()+(api.clockOffset||0)), solar = westLakeSolarTimes(date);
    const {sunrise,sunset}=solar;
    const replay=!api.activity&&Number.isInteger(api.replayPhase)?api.replayPhase:null;
    const idx=replay??westLakePhase(date);
    const minutes=replay===null?solar.minutes:[sunrise+10,solar.noon,sunset-8,1380][replay];
    const a = Math.PI * Math.max(0.08, Math.min(0.92, (minutes - sunrise) / (sunset - sunrise)));
    const boundaries = [sunrise - 30, sunrise + 45, sunset - 45, sunset + 30];
    const distance = minutes - boundaries[idx];
    const blend = replay!==null?1:distance >= 0 ? Math.min(1, distance / 24) : 1;
    const old = (idx + 3) % 4;
    const mix = (f) => T.MathUtils.lerp(f(old), f(idx), blend);
    const color = (f) => new T.Color(f(old)).lerp(new T.Color(f(idx)), blend);

    // A standalone photo override uses the same materials, without changing
    // Hangzhou's clock. When hosted, defer to the atlas replay control.
    lastLight = api.activity ? null : api.light;
    const realPhase = westLakePhase(date);
    if (realShade !== realPhase) api.phaseChanged?.(realPhase);
    realShade = realPhase;
    if (lastLight == null || "replayPhase" in api) applyDaylight(idx, a, mix, color);
    else
      applyDaylight(
        lastLight,
        [0.08, 0.5, 0.92, 0.92][lastLight] * Math.PI,
        (f) => f(lastLight),
        (f) => new T.Color(f(lastLight)),
      );
  }
  function applyDaylight(idx, a, mix, color) {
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
    const evening = mix((k) => [0.34, 0.05, 0.57, 1][k]);
    indoor.forEach((l) => (l.intensity = 10 + evening * 32));
    const sites = [
      ...pavilions,
      ...lawns[0].acts,
      ...lawns[1].acts,
      [-111.25, -71.55],
      [-146, 79],
      [37, 139],
      [37, 144],
      [-52, -104],
    ];
    const nearest = sites.reduce((a, b) => (dist(p, a) < dist(p, b) ? a : b));
    nearby.position.set(
      nearest[0],
      nearest[0] === 37 ? 6.6 : 3.61,
      nearest[1] + (nearest[0] === -105 ? 1.39 : 0),
    );
    nearby.intensity = 7 + evening * (nearest[0] === -105 ? 16 : 26);
    lights.forEach((l, i) => {
      l.position.copy(beacons[i].position);
      l.position.y += 2.47;
      l.intensity = 48 * evening;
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
    foliage.update(cam);
    cull(cam);
    trailLights(cam, still ? 0 : last, dome.material.uniforms.night.value, !api.activity && !api.workshop && !race);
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
      face(arrival.aim, arrival.tilt);
      if (arrival.race) race = newRun();
      stop();
    }
  }
  let stageLawn,
    stageAmount = 0;
  const stagePoint = new T.Vector3(),
    stageAngle = new T.Euler(0, 0, 0, "YXZ"),
    stageRotation = new T.Quaternion();
  function animate(ms) {
    if (document.hidden || contextLost) return;
    if (api.mute && !sound.paused) sound.pause();
    effects.hush();
    const t = ms * 0.001,
      dt = T.MathUtils.clamp(t - last, 0, 0.105);
    // Avoid paying the full rendering cost behind a map or on an idle phone.
    const resting = !keys.size && !presses.size && !stick.right && !stick.forward && !drag && goal === null;
    const period = paused() ? 0.24 : compact || resting ? 0.03 : 0.015;
    if (t - last < period && !api.shown) return;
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
      locked = !!(journal || api.workshop || paused());
    if (locked) {
      clearInput();
      if (!paused()) {
        stop();
        race = null;
      }
    }
    // Pointer taps can begin and end between frames. Consume the short
    // movement over the next few frames, with no timer or stale held key.
    for (const [code, down] of presses) {
      if (!down.held && down.remaining <= 0) presses.delete(code);
      else down.remaining -= dt;
    }
    const hit = (k) => +(keys.has(k) || presses.has(k));
    const {forward:f,right:r,turn}=walkAxes(hit, stick.right, stick.forward);
    if (f || r || turn) stop();
    if (f || r) stand();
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
    if (race && !race.score && !locked && dx > 0) {
      const before = race.lit;
      race = row(race, p);
      if (race.lit !== before) {
        presses.clear();
        keys.clear();
        effects.cue("seal");
        if (race.score) {
          api.finishRace?.(race.score);
          if (!still) api.celebrate();
        }
      }
    }
    lightCourse(t, journal || api.workshop ? null : race, p);
    advance += dx;
    if (!locked && !boat && dx > 0 && dx < 2) {
      effects.step(dx, t, woodenPath(p));
    }
    if (
      !night &&
      !paused() &&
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
      const walkY = height(p);
      const bob = dx && !still && !boat ? 0.016 * Math.sin(advance * 7) : 0;
      const seat = boat ? (cam.aspect < 0.85 ? 0.94 : 0.56) : 0;
      cam.position.set(
        p[0] - Math.sin(yaw) * seat,
        boat ? 1.65 + 0.039 * Math.sin(stillTime * 2) : walkY + (sitting ? 1.09 : 1.61) + bob,
        p[1] + Math.cos(yaw) * seat,
      );
      cam.rotation.set(pitch, -yaw, 0, "YXZ");
      const dancing = !!api.dance && !!stageLawn && !locked;
      stageAmount = still
        ? +dancing
        : T.MathUtils.clamp(stageAmount + ((dancing ? 1 : -1) * dt) / 0.44, 0, 1);
      if (stageAmount > 0) {
        const { x, z, yaw, tilt } = stageView(stageLawn, cam.aspect);
        const eased = T.MathUtils.smoothstep(stageAmount, 0, 1);
        cam.position.lerp(stagePoint.set(x, 2.38, z), eased);
        cam.quaternion.slerp(stageRotation.setFromEuler(stageAngle.set(tilt, yaw, 0)), eased);
      }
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
    api.walkFov =
      goal === null
        ? walkField(
            cam.aspect,
            p,
            api.dance
              ? "dance"
              : (api.challenge ??
                  (cam.aspect < 0.86 && lawns.some((lawn) => dist(p, lawn.mark(1, 0, 5.8)) < 2.25)
                    ? "audience"
                    : null)),
          )
        : 65;
    const loaded = frame(t, dt);
    const key = journal?.dragon ? "dragon" : (journal?.id ?? api.workshop?.id ?? "walk");
    const shifted = key !== viewKey;
    viewKey = key;
    if (shifted) water.userData.fresh = true;
    if (
      shifted ||
      t - dayCheck > (dx > 0 ? 0.36 : 1.38) ||
      shade === null ||
      lastLight !== (api.activity ? null : api.light) ||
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
    // These are boarding markers. While rowing, leave the arrival berths
    // empty for our skiff instead of making another boat pop out at 8 m.
    idle.forEach((b, i) => {
      b.visible =
        !boat && !skiff.visible && !api.dragonPosition && b.position.distanceTo(cam.position) < 65;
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
    occlusion.begin();
    const local = walk(cam, p, dt, t, still, !boat && !locked);
    animateMarket(cam, stillTime, night, still);
    const snowAge = t - (api.snow ?? -10);
    flurry.visible = !still && snowAge < 8 && dist(p, locations[0]) < 23;
    if (flurry.visible) {
      flurry.material.opacity = Math.min(0.92, (8 - snowAge) * 0.55);
      driftSnow.forEach(([x, y, z, speed], j) =>
        crystals.setXYZ(
          j,
          81 + x + 0.46 * Math.sin(t + j),
          2.31 + ((y + 14 - snowAge * speed) % 7),
          -100 + z + 0.23 * Math.cos(t + z),
        ),
      );
      crystals.needsUpdate = true;
    }
    windows.forEach(({ star, ring }, i) => {
      star.visible = !!api.litTowers?.includes(i) && !journal;
      ring.visible = api.challenge === "pools" && !star.visible && !locked;
      if (star.visible) star.scale.setScalar(4.72 + 0.38 * Math.sin(stillTime + i));
    });
    fair.frame(t, p, api.versePieces);
    occlusion.end();
    effects.concert(locked || boat ? 0 : fair.focus(p).volume);
    flowers.frame(cam, t, api.challenge === "lotus" && !locked, api.pieces);
    swim(cam, stillTime, food.frame(t, api.challenge === "feed" && !locked, api.pieces));
    mist(
      journal || (dist(p, locations[4]) < 13 ? { id: "twin-peaks", fog: t - clearing > 6 } : null),
      stillTime,
      dt,
      still,
    );
    drift(stillTime, night, skiff.visible ? skiff.position : null, api.dragonPosition, cam, dt);
    if (t - shadowCheck > (compact ? 0.26 : 0.132)) {
      sun.shadow.needsUpdate = true;
      shadowCheck = t;
    }
    if ((t - tick > 0.14 || shifted || tick < 0) && !journal) {
      const shop = shopAt(p);
      port = nearPier();
      const close =
        onIsland(p) || atPools() || (boat && dist(p, landing(3)) < 9)
          ? 6
          : boat
            ? -1
            : dist(p, [37, 152]) < 17
              ? 7
              : dist(p, [0, 151]) < 9
                ? 8
                : dist(p, lotusBank) < 6.35
                  ? 3
                  : dist(p, [-146, 77]) < 10
                    ? 5
                    : dist(p, [137, 81]) < 14
                      ? 9
                      : locations.findIndex((pt, i) => i !== 6 && dist(p, pt) < 10);
      const west = boat
        ? -1
        : westStops.findIndex((s) => dist(p, s.p) < (s.name === "茅家埠茶径" ? 11 : 7));
      const state = {
        p,
        yaw,
        local,
        port,
        boat,
        hasClock: "replayPhase" in api,
        race,
        close,
        goal,
        shade,
        shop,
        route,
        west,
        ...venue(),
        sitting: !!sitting,
        high: onDeck(),
        pools: atPools(),
      };
      update((old) => (old && Object.keys(state).every((k) => old[k] === state[k]) ? old : state));
      api.saved = sitting ? { ...sitting, boat } : { p, yaw, pitch, boat };
      tick = t;
    }
    skyShow(
      t,
      !still && night,
      !still && t - finale < 10 ? displayViewpoint : null,
      () => effects.cue("boom"),
      api.display,
      cam.position,
      t - finale,
    );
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
    api.stageMusic?.(false);
    sound.removeAttribute("src");
    sound.load();
    keys.clear();
    presses.clear();
    for (const prop of [
      "bindDance",
      "sweep",
      "dance",
      "rest",
      "turnTo",
      "pet",
      "perform",
      "celebrate",
      "enjoy",
      "note",
      "board",
      "endRace",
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
        if (o.name === "Leaf sprays") resources.add(o.material.map);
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
