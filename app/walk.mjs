import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
function actor(scene, opera, i) {
  const body = new T.Group();
  scene.add(body);
  const part = (x, y, z, a, b, c, color, parent = body) => {
    const obj = new T.Mesh(
      new T.SphereGeometry(1, 22, 14),
      new T.MeshStandardMaterial({ color }),
    );
    obj.position.set(x, y, z);
    obj.scale.set(a, b, c);
    parent.add(obj);
    return obj;
  };
  const gold = 0xfac252,
    black = 0x161528,
    red = i % 2 ? 0xb21d24 : 0x203b64;
  part(0, 1, 0, 0.34, 0.54, 0.23, red);
  part(0, 0.84, 0, 0.36, 0.06, 0.25, gold);
  const face = part(0, 1.61, 0.035, 0.224, 0.276, 0.218, 0xb20e10);
  part(0, 1.85, 0, 0.28, 0.15, 0.27, black);
  for (let j = -4; j <= 4; j++)
    part(
      j * 0.069,
      1.98 - j * j * 0.009,
      0,
      0.053,
      0.069,
      0.055,
      j % 2 ? gold : 0xde2329,
    );
  part(0, 1.49, 0.235, 0.07, 0.015, 0.02, black);
  const arms = [],
    feet = [];
  for (const s of [-1, 1]) {
    part(0.09 * s, 1.65, 0.23, 0.089, 0.045, 0.029, black).rotation.z =
      0.48 * s;
    part(0.083 * s, 1.64, 0.252, 0.042, 0.015, 0.01, 0xffffff);
    part(0.137 * s, 1.55, 0.197, 0.027, 0.081, 0.02, gold).rotation.z =
      -s * 0.36;
    if (opera)
      part(0.36 * s, 2.2, -0.12, 0.024, 0.55, 0.026, black).rotation.z =
        -0.35 * s;
    const arm = new T.Group();
    body.add(arm);
    arms.push(arm);
    arm.position.set(s * 0.24, 1.32, 0);
    part(0, -0.29, 0, 0.16, 0.385, 0.17, red, arm);
    part(0, -0.57, 0, 0.166, 0.06, 0.18, gold, arm);
    part(0, -0.67, 0, 0.082, 0.1, 0.085, 0xeaa870, arm);
    if (!opera) part(0, -0.69, 0, 0.031, 0.032, 0.31, 0x84422c, arm);
    feet.push(part(0.146 * s, 0.4, 0, 0.128, 0.43, 0.13, black));
  }
  return (t) => {
    body.position.set(
      opera ? Math.sin(t) * 0.64 : (i % 2 ? 1 : -1) * 1.18,
      (opera ? 1 : 0) + Math.abs(Math.sin(t * 4)) * 0.1,
      opera ? -17 : 5 - Math.floor(i / 2) * 1.75 + Math.sin(t * 0.5) * 2,
    );
    body.rotation.y = opera
      ? Math.max(0, (t % 3) - 2) * Math.PI * 2
      : Math.sin(t * 4) * 0.34;
    if (opera)
      face.material.color.setHex(
        [0xcb1516, 0x056f9a, 0xffce42, 0x158862][
          Math.floor((t + 0.45) / 3) % 4
        ],
      );
    arms.forEach((a, j) => {
      a.rotation.z = (j ? 1 : -1) * (1.32 + Math.sin(t * 4 + j * 2) * 0.96);
      a.rotation.x = -0.7;
      feet[j].position.z = Math.sin(t * 4 + j * Math.PI) * 0.23;
    });
  };
}
export async function walk(canvas, id, signal, api, ready, near) {
  const base = "/places/" + id + "/";
  const zone = (await (await fetch(base + "walk.json", { signal })).json())
    .zones[0];
  const response = await fetch(base + zone.model, { signal });
  const bytes = await new Response(
    response.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  const gltf = await new GLTFLoader().parseAsync(bytes, base);
  if (signal.aborted) return;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(69, 1, 0.06, 170);
  const r = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  r.setPixelRatio(Math.min(1.4, devicePixelRatio));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  scene.add(gltf.scene);
  gltf.scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
    }
  });
  const sun = new T.DirectionalLight(0xffe1af, 2.65);
  sun.position.set(-17, 29, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -38,
    right: 38,
    top: 38,
    bottom: -38,
    far: 100,
  });
  sun.shadow.normalBias = 0.03;
  const sky = new T.HemisphereLight(0xfff6e9, 0x938491, 1.86);
  scene.add(sun, sky);
  const animations = Array.from(
    { length: id === "chengdu" ? 1 : id === "chaoyang" ? 12 : 0 },
    (_, i) => actor(scene, id === "chengdu", i),
  );
  let x,
    y,
    yaw,
    pitch,
    ride,
    night = false;
  function jump(p) {
    [x, y] = p.pos;
    yaw = (p.yaw * Math.PI) / 180;
    pitch = 0;
    ride = null;
  }
  jump({ pos: zone.spawn, yaw: zone.spawn[2] });
  function light() {
    scene.background = new T.Color(night ? 0x233055 : 0xa9d5eb);
    scene.fog = new T.FogExp2(scene.background, 0.016);
    sky.intensity = night ? 0.51 : 1.86;
    sun.intensity = night ? 0.29 : 2.65;
  }
  light();
  for (const [a, b, c] of zone.lights.slice(0, 6)) {
    const l = new T.PointLight(0xff9955, 5, 6);
    l.position.set(a, c, -b);
    scene.add(l);
  }
  const keys = new Set();
  Object.assign(api, {
    jump,
    keys,
    toggle() {
      night = !night;
      light();
    },
    slide() {
      ride = performance.now();
    },
  });
  const on = (o, event, f) => o.addEventListener(event, f, { signal });
  on(window, "keydown", (e) => keys.add(e.code));
  on(window, "keyup", (e) => keys.delete(e.code));
  on(window, "blur", () => keys.clear());
  let drag;
  on(canvas, "pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
  });
  on(canvas, "pointermove", (e) => {
    if (drag) {
      yaw += (drag[0] - e.clientX) * 0.005;
      pitch = Math.max(
        -1.28,
        Math.min(1.28, pitch + (e.clientY - drag[1]) * 0.005),
      );
      drag = [e.clientX, e.clientY];
    }
  });
  on(canvas, "lostpointercapture", () => (drag = null));
  const [a, b, c, d] = zone.bounds;
  const free = (xx, yy) =>
    xx > a &&
    xx < c &&
    yy > b &&
    yy < d &&
    !zone.blocks.some(
      ([l, m, n, o]) =>
        xx > l - 0.19 && xx < n + 0.19 && yy > m - 0.19 && yy < o + 0.19,
    );
  let last = performance.now(),
    previous = null;
  r.setAnimationLoop((now) => {
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    if (
      canvas.width !== Math.floor(canvas.clientWidth * r.getPixelRatio()) ||
      canvas.height !== Math.floor(canvas.clientHeight * r.getPixelRatio())
    ) {
      r.setSize(canvas.clientWidth, canvas.clientHeight, false);
      cam.aspect = canvas.clientWidth / canvas.clientHeight;
      cam.updateProjectionMatrix();
    }
    const held = (k) => Number(keys.has(k));
    yaw += dt * 2 * (held("ArrowRight") - held("ArrowLeft"));
    const f =
        (held("KeyW") || held("ArrowUp")) - (held("KeyS") || held("ArrowDown")),
      s = held("KeyD") - held("KeyA");
    const fin = x + dt * 4 * (f * Math.sin(yaw) + s * Math.cos(yaw)),
      yin = y + dt * 4 * (f * Math.cos(yaw) - s * Math.sin(yaw));
    if (free(fin, y)) x = fin;
    if (free(x, yin)) y = yin;
    let z = 1.59;
    if (ride) {
      const t = Math.min(1, (now - ride) / 6100);
      x = 13;
      y = 23 - t * 44;
      z = 1 + 10 * (1 - t) ** 2;
      yaw = Math.PI;
      pitch = -0.36 * (1 - t);
      if (t === 1) ride = null;
    }
    cam.position.set(x, z, -y);
    cam.rotation.set(pitch, -yaw, 0, "YXZ");
    const p = zone.spots.find(
      (o) => Math.hypot(o.pos[0] - x, o.pos[1] - y) < 1.75,
    );
    if (previous !== p) {
      near(p);
      previous = p;
    }
    animations.forEach((fn) => fn(now * 0.001));
    r.render(scene, cam);
    sun.shadow.autoUpdate = false;
  });
  ready(zone);
  signal.addEventListener("abort", () => {
    r.setAnimationLoop(null);
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    sun.shadow.dispose();
    r.dispose();
  });
}
