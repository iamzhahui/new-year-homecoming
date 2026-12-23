import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { sky, lake, PALETTES } from "./HangzhouView";
import { westLakePhase, westLakeSolarTimes } from "./hangzhou-scenes.mjs";
import { surfaces } from "./lake-surfaces";
import { HANGZHOU_SCENES } from "./hangzhou-play.mjs";
import { shores } from "./lakeside";
import {
  travelHeading,
  steer,
  ring,
  spans,
  dist,
  atRoute,
  lap,
  project,
  bridges,
  height,
  walkable,
  navigable,
  landing,
  ports,
  locations,
  direction,
  island,
} from "./lake-route.mjs";
export async function explore(canvas, api, signal, update, still, low) {
  const response = await fetch("/hangzhou/lake-kit.bin", { signal });
  if (!response.ok) throw Error("lake-kit " + response.status);
  const raw = await new Response(
    response.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  const kit = (await new GLTFLoader().parseAsync(raw, "")).scene;
  if (signal.aborted) return;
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
  const water = lake(scene, phase, !low);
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
        o.material.emissive.set(
          o.material.name === "GlowRed" ? 0xff3011 : 0xffab36,
        );
      }
      if (o.material.name === "Leaf") o.castShadow = false;
    }
  });
  const add = (name, [x, z], y = 0.78, angle = 0, k = 1) => {
    const item = kit.getObjectByName(name).clone();
    item.position.set(x, y, z);
    item.rotation.y = angle;
    item.scale.setScalar(k);
    scene.add(item);
    return item;
  };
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
  const hill = new T.SphereGeometry(1, 32, 20);
  const grass = 0x86905e;
  const verts = hill.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i);
    verts.setY(
      i,
      y *
        (0.93 +
          0.081 * Math.sin(9 * x + 3 * z) +
          0.043 * Math.cos(18 * z + 7 * x) +
          0.022 * Math.sin(38 * x - 24 * z)),
    );
  }
  hill.computeVertexNormals();
  for (let i = 0; i < 100; i++) {
    const a = i * 2.4,
      r = 248 + rand() * 130,
      h = (19 + rand() * 54) * (Math.cos(a) > 0.47 ? 0.28 : 1);
    solid(
      Math.cos(a) * r,
      -8,
      Math.sin(a) * r,
      52 + rand() * 58,
      h,
      44 + rand() * 50,
      [0x375952, 0x507261, 0x435e51][i % 3],
      a,
      hill,
    );
  }
  for (let i = 0; i < 2; i++)
    solid(-251, -6, 78 - i * 165, 67, 105 - i * 13, 62, 0x32544a, 0, hill);
  const foliage = shores(scene, rand);
  const trees = [];
  const bridgeAt = (v) => bridges.some((b) => Math.abs(v - b) < 12);
  for (const [i, s] of spans.entries()) {
    const [x, z] = s.point(s.length / 2);
    const bank = i >= 7;
    if (bank) {
      const [u, v] = s.point(s.length / 2, -44);
      solid(u, -1, v, 85, 3.25, s.length + 45, grass, s.angle);
    }
    solid(...[x, -0.37, z], 9.6, 2.1, s.length + 0.2, 0x887f70, s.angle);
    solid(s.a[0], -0.35, s.a[1], 4.8, 2.1, 4.8, 0x9e988a, 0, round);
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
        if (
          j % 9 === 2 &&
          dist([u, w], [106, -95]) > 8 &&
          dist([u, w], ports[0]) > 6
        ) {
          trees.push([
            add(
              (i + j + (l > 0 ? 1 : 0)) % 3 ? "Willow" : "Plum",
              [u, w],
              0.76,
              rand() * 6,
              0.84 + rand() * 0.53,
            ),
            u,
            w,
          ]);
        }
        if (j % 13 === 1) add("Beacon", [u, w], 0.75, s.angle);
      }
    }
  }
  for (const v of [
    7,
    42,
    67,
    108,
    144,
    spans[3].start - 12,
    spans[7].start + 11,
    spans[9].start + 15,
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
  for (const [x, z, r] of [
    [-28, 61, 17],
    [7, -103, 10],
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
      if (project([u, w]).d > 4.8 && ports.every((pt) => dist(pt, [u, w]) > 6))
        trees.push([add(j % 2 ? "Plum" : "Willow", [u, w], 0.78, a), u, w]);
    }
  }
  for (let j = 0; j < 25; j++)
    for (let l = -1; l <= 1; l++)
      solid(
        -28 + l * 0.87,
        0.769,
        46 + j * 1.24,
        0.857,
        0.048,
        1.222,
        new T.Color(0xc7bfab).multiplyScalar(0.8 + rand() * 0.22),
      );
  for (const p of [
    [7, -103],
    [-105, -87],
    [-148, 94],
    [-28, 61],
    [137, 81],
    [-52, -109],
    [-90, -99],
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
  for (const p of [
    [-35.4, 86],
    [-24.6, 89],
    [-31, 97],
  ])
    add("MoonStupa", p, 0, 0, 1.22);
  for (let i = 0; i < 14; i++) {
    const x = -158 + rand() * 15,
      z = 75 + rand() * 10;
    solid(
      x,
      0.17,
      z,
      0.58,
      0.17,
      0.22,
      i % 2 ? 0xdf5a2b : 0xffc058,
      rand() * 6,
      hill,
    );
  }
  for (const [geo, list] of batches) {
    const mat = new T.MeshStandardMaterial({ roughness: 0.93 });
    surf.apply(mat, geo === hill ? "mountain" : "land");
    const m = new T.InstancedMesh(geo, mat, list.length);
    list.forEach(([matrix, color], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
    m.receiveShadow = true;
    scene.add(m);
  }
  const persons = Array.from({ length: 24 }, (_, i) => {
    const name = ["Tea", "Scholar", "Lantern"][i % 3],
      body = add(name, ring[0], 0.78, 0, 0.94 + rand() * 0.12);
    const joints = ["LegL", "LegR", "ArmR", "ArmL"].map((s) =>
      body.getObjectByName(name + s),
    );
    return {
      body,
      joints,
      v: (i * lap) / 24 + 10,
      speed: (i % 2 ? 1 : -1) * (0.72 + rand() * 0.54),
      side: (i % 2 ? 1 : -1) * (1 + rand() * 1.7),
    };
  });
  const skiff = add("Skiff", ports[0], 0);
  const oars = [-1, 1].map((sign) => {
    const pivot = new T.Group();
    skiff.add(pivot);
    pivot.position.set(sign * 0.67, 0.59, -0.91);
    const wood = new T.MeshStandardMaterial({ color: 0x9d5f37 });
    const shaft = new T.Mesh(
      new T.CylinderGeometry(0.026, 0.039, 1.95, 10),
      wood,
    );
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
  const labels = [];
  locations.forEach((q, i) => {
    const v = project(q).v;
    const pos = i === 6 ? [-25, 51] : atRoute(v + 2, -3.49);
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
    Array.from(HANGZHOU_SCENES[i].title).forEach((ch, k) =>
      g.fillText(ch, 72, 124 + k * 106),
    );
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
  const beacons = scene.children.filter((o) => o.name === "Beacon");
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
  beacons.forEach((b) => {
    const h = new T.Sprite(haloMat);
    h.scale.set(3.65, 3.65, 1);
    h.position.y = 2.78;
    b.add(h);
  });
  let p = api.saved?.p || [106, -95],
    yaw = api.saved?.yaw ?? -1.34,
    pitch = api.saved?.pitch ?? -0.025,
    boat = api.saved?.boat || false;
  let drag,
    goal = null,
    last = 0,
    tick = -1,
    stroke = -5,
    port = -1,
    night = false,
    shade = null;
  const keys = new Set(),
    sound = new Audio("/oar.wav");
  function audio() {
    if (api.mute) return;
    sound.currentTime = 0;
    sound.volume = 0.64;
    sound.playbackRate = 0.91 + rand() * 0.16;
    sound.play().catch(() => {});
  }
  function board() {
    if (port < 0 || api.paused || api.pools) return;
    boat = !boat;
    p = boat ? landing(port) : ports[port];
    stroke = last;
    yaw = boat ? [Math.PI, -1, 1, 0][port] : [-1.57, 0, 1.1, Math.PI][port];
    pitch = -0.08;
    goal = null;
    audio();
  }
  Object.assign(api, {
    board,
    keys,
    guide(index) {
      goal = index;
      if (
        !boat &&
        index !== 6 &&
        dist(p, island) < 17 &&
        dist(p, ports[3]) < 5
      ) {
        port = 3;
        board();
        goal = index;
      }
    },
    stop() {
      goal = null;
    },
  });
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  on(window, "keydown", (e) => {
    keys.add(e.code);
    if (e.code === "Space" && !e.repeat) board();
  });
  on(window, "keyup", (e) => keys.delete(e.code));
  on(window, "blur", () => keys.clear());
  on(canvas, "pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
    goal = null;
  });
  on(canvas, "pointermove", (e) => {
    if (drag) {
      yaw += (drag[0] - e.clientX) * 0.005;
      pitch = Math.max(
        -1.14,
        Math.min(1.27, pitch + (e.clientY - drag[1]) * 0.005),
      );
      drag = [e.clientX, e.clientY];
    }
  });
  on(canvas, "lostpointercapture", () => (drag = null));
  function illuminate() {
    const date = new Date(),
      idx = westLakePhase(date),
      { sunrise, sunset, minutes } = westLakeSolarTimes(date);
    const a =
      Math.PI *
      Math.max(0.08, Math.min(0.92, (minutes - sunrise) / (sunset - sunrise)));
    const boundaries = [sunrise - 35, sunrise + 65, sunset - 55, sunset + 40];
    const distance = minutes - boundaries[idx];
    const blend = distance >= 0 ? Math.min(1, distance / 24) : 1;
    const old = (idx + 3) % 4;
    const mix = (f) => T.MathUtils.lerp(f(old), f(idx), blend);
    const color = (f) => new T.Color(f(old)).lerp(new T.Color(f(idx)), blend);
    const col = PALETTES[idx]
      .slice(0, 4)
      .map((_, j) => color((k) => PALETTES[k][j]));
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
    sun.position.set(
      p[0] + Math.cos(a) * 86,
      T.MathUtils.lerp(Math.sin(a) * 88, 57, afterDark),
      p[1] + 39,
    );
    sun.target.position.set(p[0], 0, p[1]);
    sun.shadow.needsUpdate = true;
    shade = idx;
    beacons.sort(
      (a, b) =>
        a.position.distanceTo(cam.position) -
        b.position.distanceTo(cam.position),
    );
    lights.forEach((l, i) => {
      l.position.copy(beacons[i].position);
      l.position.y += 2.47;
      l.intensity = 48 * afterDark;
    });
  }
  let progress = 0,
    prevStroke = 0;
  const lamp = add("Beacon", [-30, 118], 0, 0, 0.41);
  const poolFrame = () => {
    const v = api.pools;
    if (!v) return;
    cam.position.set(
      -30,
      2.55,
      Math.min(
        132,
        Math.max(126, 119 + (12 / Math.max(0.4, cam.aspect)) * 0.48) -
          progress * 2.45,
      ),
    );
    cam.lookAt(-30 + (v.lens === 2 ? 82 : v.lens === 1 ? 0 : -6), 1.13, 91);
    skiff.visible = true;
    skiff.position.set(-30, 0, cam.position.z - 3.54);
    skiff.rotation.set(0, 0, 0);
    lamp.visible = !!v.lamp;
    lamp.position.set(-30.69, 0.37, cam.position.z - 4.48);
    dome.position.copy(cam.position);
  };
  api.snapshot = () => {
    poolFrame();
    render.render(scene, cam);
    return canvas.toDataURL("image/jpeg", 0.92);
  };
  render.setAnimationLoop((ms) => {
    if (api.paused) {
      keys.clear();
      sound.pause();
      return;
    }
    if (api.mute) sound.pause();
    const t = ms * 0.001,
      dt = Math.min(0.11, t - last);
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
    if (api.pools) {
      keys.clear();
      goal = null;
    }
    const hit = (k) => +keys.has(k);
    const f =
        (hit("KeyW") || hit("ArrowUp")) - (hit("KeyS") || hit("ArrowDown")),
      r = hit("KeyD") - hit("KeyA"),
      turn = hit("ArrowRight") - hit("ArrowLeft");
    if (f || r || turn) goal = null;
    yaw += turn * dt * 1.65;
    const speed = boat ? 9 : keys.has("ShiftLeft") ? 10 : 5.4;
    let dest = goal === null ? null : locations[goal];
    if (dest) {
      if (boat) {
        const i =
          goal === 6
            ? 3
            : [0, 1, 2].sort(
                (a, b) => dist(ports[a], dest) - dist(ports[b], dest),
              )[0];
        dest = steer(p, landing(i));
        if (dist(p, dest) < 2) {
          const nextGoal = goal;
          port = i;
          board();
          if (i !== 3) goal = nextGoal;
        } else {
          const line = dist(p, dest),
            next = [
              p[0] + ((dest[0] - p[0]) * dt * 14) / line,
              p[1] + ((dest[1] - p[1]) * dt * 14) / line,
            ];
          yaw = Math.atan2(dest[0] - p[0], p[1] - dest[1]);
          if (navigable(next)) p = next;
          else goal = null;
        }
      } else if (dist(p, island) < 17) {
        const pt = ports[3],
          d = dist(p, pt);
        if (d < 1) {
          port = 3;
          if (goal === 6) goal = null;
          else {
            const destination = goal;
            board();
            goal = destination;
          }
        } else {
          yaw = Math.atan2(pt[0] - p[0], p[1] - pt[1]);
          p = p.map((v, i) => v + ((pt[i] - v) * dt * 6) / d);
        }
      } else {
        if (goal === 6) dest = ports[0];
        const now = project(p).v,
          delta = direction(now, project(dest).v);
        if (Math.abs(delta) < 0.76) {
          const views = [
            [60, -95],
            [0, 40],
            [-119, 12],
            [-105, -87],
            [-251, 78],
            [-148, 94],
            [-28, 61],
            [37, 152],
            [0, 151],
            [137, 81],
          ];
          const aim = views[goal];
          yaw = Math.atan2(aim[0] - p[0], p[1] - aim[1]);
          pitch = goal === 7 ? 0.55 : goal === 4 ? 0.2 : 0.02;
          goal = null;
        } else {
          const q = atRoute(
            now + Math.sign(delta) * Math.min(Math.abs(delta), dt * 12),
          );
          const next = atRoute(now + Math.sign(delta) * 4);
          yaw = Math.atan2(next[0] - p[0], p[1] - next[1]);
          p = q;
          pitch = -0.04;
        }
      }
    } else {
      const dx = (f * Math.sin(yaw) + r * Math.cos(yaw)) * speed * dt,
        dz = (-f * Math.cos(yaw) + r * Math.sin(yaw)) * speed * dt;
      const ok = boat ? navigable : walkable;
      if (ok([p[0] + dx, p[1] + dz])) p = [p[0] + dx, p[1] + dz];
      else if (ok([p[0] + dx, p[1]])) p = [p[0] + dx, p[1]];
      else if (ok([p[0], p[1] + dz])) p = [p[0], p[1] + dz];
    }
    if (!api.pools && boat && (f || r || dest) && t - stroke > 1.56) {
      audio();
      stroke = t;
    }
    const walkY = dist(p, island) < 17 || project(p).d > 4 ? 0.78 : height(p);
    cam.position.set(
      p[0],
      boat ? 1.45 + 0.054 * Math.sin(t * 2) : walkY + 1.61,
      p[1],
    );
    cam.rotation.set(pitch, -yaw, 0, "YXZ");
    skiff.visible = boat;
    skiff.position.set(p[0], Math.sin(t * 2) * 0.042, p[1]);
    skiff.rotation.y = -yaw;
    skiff.rotation.z = still ? 0 : Math.sin(t * 3) * 0.014;
    lamp.visible = false;
    if (api.pools) {
      const count = api.pools.strokes || 0;
      if (count !== prevStroke) {
        stroke = t;
        prevStroke = count;
      }
      progress = still
        ? count
        : progress + (count - progress) * (1 - Math.exp(-dt * 4));
      poolFrame();
    } else {
      progress = prevStroke = 0;
    }
    for (const { pivot, sign } of oars) {
      const a = Math.min(1, (t - stroke) / 1.56) * Math.PI * 2;
      pivot.rotation.z = sign * (-0.24 + 0.32 * Math.cos(a));
      pivot.rotation.y = sign * 0.51 * Math.sin(a);
    }
    idle.forEach((b, i) => {
      b.visible = !boat;
      b.position.y = 0.04 * Math.sin(t + i);
    });
    dome.position.copy(cam.position);
    water.material.uniforms.tm.value = still ? 0 : t;
    for (const [obj, x, z] of trees)
      obj.visible = Math.hypot(x - p[0], z - p[1]) < 92;
    persons.forEach(({ body, joints, v, speed, side }, i) => {
      const k = v + speed * t,
        pt = atRoute(k, side),
        to = atRoute(k + speed * 0.3, side);
      body.visible = dist(pt, p) < 86;
      if (!body.visible) return;
      body.position.set(
        pt[0],
        height(pt) + 0.024 * Math.abs(Math.sin(t * 5 + i)),
        pt[1],
      );
      body.rotation.y = travelHeading(pt, to);
      joints.forEach(
        (o, j) =>
          (o.rotation.x = (j % 2 ? 1 : -1) * 0.34 * Math.sin(t * 5 + i)),
      );
    });
    if (t - tick > 0.15) {
      const local = persons.findIndex(
        ({ body }) =>
          body.visible &&
          Math.hypot(body.position.x - p[0], body.position.z - p[1]) < 4,
      );
      port = ports.findIndex(
        (pt, i) => dist(p, boat ? landing(i) : pt) < (boat ? 8 : 5),
      );
      const close = locations.findIndex(
        (pt, i) => dist(p, pt) < (i === 6 ? 33 : 10),
      );
      if (Math.floor(t / 2) !== Math.floor(tick / 2) || shade === null)
        illuminate();
      update({ p, yaw, local, port, boat, close, goal, shade });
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
    render.render(scene, cam);
    if (api.pools) api.shown?.();
    sun.shadow.autoUpdate = false;
  });
  signal.addEventListener("abort", () => {
    render.setAnimationLoop(null);
    sound.pause();
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    water.getRenderTarget?.().dispose();
    haloTexture.dispose();
    labels.forEach((t) => t.dispose());
    sun.shadow.dispose();
    foliage.dispose();
    surf.dispose();
    render.dispose();
  });
}
