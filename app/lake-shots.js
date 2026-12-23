import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { fetchModel } from "./lake-library.mjs";
import { atRoute, height, shops, spans } from "./lake-route.mjs";

// All views are in the exploration world's coordinates, including the island
// and the co-op craft. No new WebGL context when a player opens a journal page.
export function director({ scene, cam, add, api, skiff, signal, still, labels }) {
  const eye = new T.Vector3(),
    focus = new T.Vector3(),
    look = new T.Vector3();
  let last = "",
    dragon = null,
    request,
    failed = false,
    progress = 0;
  let crew = [],
    sticks = [],
    lastLeg = 0,
    push = 0;
  const screen = add("LotusScreen", [-105, -87], 0.84);
  const petals = screen.getObjectByName("LotusPetal");
  const pot = new T.Mesh(
    new T.LatheGeometry(
      [
        [0, 0],
        [0.44, 0],
        [0.46, 0.08],
        [0.42, 0.13],
        [0.61, 0.29],
        [0.63, 0.36],
        [0.615, 0.39],
        [0.573, 0.39],
        [0.57, 0.35],
        [0, 0.34],
      ].map(([x, y]) => new T.Vector2(x, y)),
      64,
    ),
    new T.MeshStandardMaterial({ color: 0x519e91, roughness: 0.21 }),
  );
  screen.add(pot);
  for (const [r, y] of [
    [0.62, 0.38],
    [0.53, 0.222],
    [0.445, 0.08],
  ]) {
    const rim = new T.Mesh(
      new T.TorusGeometry(r, 0.012, 8, 64),
      new T.MeshStandardMaterial({ color: 0xe9b658, metalness: 0.42 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
    screen.add(rim);
  }
  for (const [x, z, s] of [
    [-92, -72, 0.75],
    [-91, -71, 0.94],
    [-91, -73, 0.56],
    [-90, -72, 0.52],
    [-89, -71, 0.82],
    [-92, -70, 0.68],
  ]) {
    add("LotusScreen", [x, z], -0.16, x, s);
  }
  const tag = add("SilkLamp", [125, 74], 2.49, 0, 0.72);
  tag.traverse((o) => {
    if (o.isMesh && ["Shade", "Fringe"].includes(o.material.name)) {
      o.material = o.material.clone();
      o.material.color.set(0xe2391c);
      o.material.emissive.set(0x982707);
    }
  });
  const gold = new T.MeshStandardMaterial({ color: 0xefca72 });
  const cord = new T.Mesh(new T.CylinderGeometry(0.013, 0.013, 1.04, 10), gold);
  cord.position.y = 1.0;
  tag.add(cord);
  const paper = document.createElement("canvas");
  paper.width = 192;
  paper.height = 512;
  const ctx = paper.getContext("2d");
  ctx.fillStyle = "#fff0c3";
  ctx.fillRect(0, 0, 192, 512);
  ctx.strokeStyle = "#a64a1c";
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 176, 496);
  ctx.fillStyle = "#933323";
  ctx.font = 'bold 110px "STKaiti","Songti SC",serif';
  ctx.textAlign = "center";
  Array.from("春归柳岸").forEach((c, i) => ctx.fillText(c, 96, i * 114 + 122));
  const texture = new T.CanvasTexture(paper);
  texture.colorSpace = T.SRGBColorSpace;
  labels.push(texture);
  const strip = new T.Mesh(
    new T.PlaneGeometry(0.31, 0.83),
    new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }),
  );
  strip.position.set(0, -1.174, 0.02);
  tag.add(strip);
  const lane = spans[12];
  api.retryDragon = () => {
    if (!failed) return false;
    request = null;
    failed = false;
    return true;
  };
  async function dragonBoat() {
    try {
      const bytes = await fetchModel("/hangzhou/three-pools/dragon-boat.glb?v=crew-1", signal);
      if (signal.aborted) return;
      const model = (await new GLTFLoader().parseAsync(bytes, "")).scene;
      if (signal.aborted) {
        model.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
        return;
      }
      model.traverse((o) => {
        if (o.isMesh) o.castShadow = o.receiveShadow = true;
      });
      crew = Array.from({ length: 4 }, (_, i) => ({
        seat: model.getObjectByName("Crew" + (i + 1)),
        body: model.getObjectByName("Jacket" + (i + 1)),
        paddle: model.getObjectByName("Oar" + (i + 1)),
      }));
      sticks = [1, 2].map((i) => model.getObjectByName("Stick" + i));
      if (
        crew.some(({ seat, body, paddle }, i) => !seat || !body || (i && !paddle)) ||
        sticks.some((s) => !s)
      ) {
        model.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
        throw Error("Incomplete crew");
      }
      dragon = model;
      dragon.visible = false;
      scene.add(model);
    } catch {
      if (!signal.aborted) failed = true;
    }
  }
  function frame(t, dt, snap = false) {
    const v = api.activity,
      store = api.workshop;
    const id = store ? "shop" + store.id : v?.dragon ? "dragon" : v?.id;
    const changed = id !== last;
    const smooth = changed || snap || still ? 1 : 1 - Math.exp(-dt * 6.35);
    last = id;
    if (dragon) dragon.visible = false;
    screen.visible =
      id === "lotus-garden" || Math.hypot(cam.position.x + 105, cam.position.z + 87) < 68;
    const bloom = still ? 1 : T.MathUtils.smoothstep(t - (api.bloom ?? -9), 0, 1.7);
    petals.scale.x = petals.scale.z = 0.42 + 0.58 * bloom;
    petals.rotation.order = "XYZ";
    petals.rotation.x = 0.66;
    petals.rotation.y = bloom * 0.26;
    if (id !== "dragon" && failed) {
      failed = false;
      request = null;
    }
    tag.visible = !!api.ribbon;
    if (tag.visible) {
      const [x, z] = api.ribbon;
      tag.position.set(x, api.ribbon[3], z);
      tag.rotation.y = api.ribbon[2];
      tag.rotation.z = still ? 0 : Math.sin(t * 2.8) * 0.085;
    }
    let fov = !id && api.focusUntil > t ? 40 : 65;
    const narrow = cam.aspect < 0.85;
    const zoom = (degrees) =>
      Math.min(
        94,
        Math.max(
          degrees,
          T.MathUtils.radToDeg(
            2 *
              Math.atan(
                Math.tan(T.MathUtils.degToRad(degrees / 2)) / 0.99 / Math.max(0.43, cam.aspect),
              ),
          ),
        ),
      );
    function set(a, b, field = 65) {
      eye.set(...a);
      focus.set(...b);
      fov = field;
    }
    const steps = v?.walk || 0;
    const lens = v?.lens || 0;
    const fog = id === "twin-peaks" ? (v.fog ? 0.0052 : 0.0019) : 0.00258;
    scene.fog.density += (fog - scene.fog.density) * smooth;
    if (id !== "three-pools") progress = 0;
    switch (id) {
      case "west": {
        const angles = [
          [
            [[-136, 2.49, -82], [-127, 1.73, -55], 53],
            [[-136, 4.7, -82], [-126, 2.27, 37], 49],
          ],
          [
            [[-169.46, 2.55, -32], [-157, 2.37, -32], 68],
            [[-158, 2.58, -33.3], [-152.13, 2.35, -26.1], 69],
          ],
          [
            [[-171, 4.15, 2], [-171, 2.07, 41], 68],
            [[-171, 4.26, 2], [-114, 1.95, 13], 52],
          ],
          [
            [[-199.91, 3.03, 3.96], [-205.72, 1.63, -1.27], 62],
            [[-210, 2.73, 3], [-179, 1.64, 7], 61],
          ],
          [
            [[-158.93, 2.97, 54.96], [-153.7, 2.52, 44.6], 64],
            [[-157, 3.28, 54], [-128, 3.63, 23], 59],
          ],
        ];
        set(...angles[v.stop][lens]);
        break;
      }
      case "shop0": {
        const [x, z] = shops[0];
        set([x + 0.14, 2.77, z + (narrow ? 1.93 : 1.09)], [x, 1.64, z - 0.46], narrow ? 66 : 55);
        break;
      }
      case "shop1": {
        const [x, z] = shops[1];
        set(
          [x, 2.69, z + (narrow ? 2.06 : 1.35)],
          [x, narrow ? 2.109 : 2.31, z - 0.49],
          narrow ? 63 : 55,
        );
        break;
      }
      case "broken-bridge": {
        const x = [96, 89, 83][steps];
        const target = lens === 1 ? [95, 1.6, -90] : lens === 2 ? [72, 1.4, -45] : [64, 1.25, -95];
        set([x, height([x, -95]) + 1.69, lens === 1 ? -96.45 : -95], target, lens === 1 ? 73 : 62);
        break;
      }
      case "autumn-moon": {
        // View south from Bai Causeway towards Leifeng Pagoda and its reflection.
        const focus = v.focus || 0;
        set(
          steps ? [15.6, 2.31, -88.75] : [14.5, 2.78, -92.73],
          !steps
            ? [13, 0.91, -84]
            : focus === 0
              ? [13, 0.72, -84]
              : focus === 1
                ? [37, -2, 152]
                : [68, 48, 161],
          !steps ? 64 : focus === 1 ? 36 : 48,
        );
        break;
      }
      case "su-causeway": {
        const s = spans[3].start + 45 + steps * 30,
          pt = atRoute(s),
          to = atRoute(s + 38);
        set([pt[0], height(pt) + 1.67, pt[1]], [to[0], 1.35, to[1]], 62);
        break;
      }
      case "lotus-garden":
        set([-105, 2.485, -83.1], [-105, 2.197, -87], narrow ? 69 : 56);
        break;
      case "twin-peaks":
        set([-75, 13.1, 4], [-255, 38, [-68, -3, 65][lens]], lens === 1 ? zoom(54) : 55);
        break;
      case "fish-harbor":
        set(
          steps ? [-146, 3.72, 80.01] : [-146, 2.62, 83.48],
          steps ? [-146.14, 0.02, 77.01] : [-146, 0.49, 77.27],
          steps ? (narrow ? 79 : 61) : 61,
        );
        break;
      case "three-pools": {
        progress += (v.strokes - progress) * smooth;
        const z = (narrow ? 124.5 : 118) - progress * 2.23;
        const x = -30.0 + (v.course || 0) * (1.3 - 0.37 * progress);
        if (v.moored) {
          set([-31.68, 2.56, 37.43], [-28, 1.28, 46], 68);
          skiff.visible = true;
          skiff.position.set(-28, 0.014, 40);
          skiff.rotation.set(0, Math.PI, 0);
          break;
        }
        const target =
          lens === 1 ? [-30, 1.34, 91] : lens === 2 ? [-9, 2.45, 119] : [-24, 2.25, 64];
        set([x, 2.62, z], target, narrow ? 62 : 49);
        skiff.visible = true;
        skiff.position.set(x, 0.011 + (still ? 0 : 0.021 * Math.sin(t * 2)), z - 3.54);
        skiff.rotation.set(0, 0, still ? 0 : 0.009 * Math.sin(t * 2.6));
        break;
      }
      case "leifeng": {
        set(
          lens === 1
            ? [48, 4.45, 89]
            : [
                [70, 2.55, 112],
                [58.54, 2.62, 119.6],
                [45, 2.91, 126.4],
              ][steps],
          lens === 2 ? [2, 31, 224] : lens === 1 ? [34, 17.9, 152] : [37, 24, 152],
          lens === 1 ? (narrow ? 56 : 53) : lens === 2 ? 52 : 65,
        );
        break;
      }
      case "evening-bell":
        set(
          [0.32, 2.84, v.bell === "idle" ? 131 : 141],
          [0, v.bell === "idle" ? 6.2 : 4.46, 151],
          v.bell === "idle" ? (narrow ? 68 : 54) : narrow ? 76 : 65,
        );
        break;
      case "willow-shore": {
        const side = v.findSide === "left" ? 1 : -1;
        const point = lane.point(10, side * 2.02);
        tag.visible = true;
        tag.position.set(point[0], 3.62, point[1]);
        tag.rotation.y = lane.angle + Math.PI;
        tag.rotation.z = still ? 0 : 0.05 * Math.sin(t * 2.31);
        const turn = v.side === "left" ? 1 : v.side === "right" ? -1 : 0;
        const from = lane.point(turn ? 6.76 : 0.51, turn * 1.92);
        const to = lane.point(10, turn * 2.02);
        set([from[0], 2.46, from[1]], [to[0], turn ? 3.13 : 2.69, to[1]], turn ? 51 : 72);
        break;
      }
      case "dragon": {
        if (!request) request = dragonBoat();
        const [x, z, yaw] = [
          [12, 49, -1.18],
          [32, 25, -0.67],
          [8, 8, 1.84],
          [-24, 29, 2.62],
        ][v.dragonLeg || 0];
        if (dragon) {
          const leg = v.dragonLeg || 0;
          if (leg > lastLeg && !changed) push = t;
          lastLeg = leg;
          for (const [i, { seat, body, paddle }] of crew.entries()) {
            seat.visible = !!(v.occupied & (1 << i));
            if (!seat.visible) continue;
            const ready = !!(v.prepared & (1 << i));
            const tempo = still ? 0 : t - push < 2.18 && leg ? 1 : ready ? 0.7 : 0.075;
            const cycle = t * 5.2 + i * 0.028;
            body.rotation.x = (ready ? -0.069 : 0) - 0.173 * Math.sin(cycle) * tempo;
            if (paddle) {
              paddle.rotation.x = 0.51 * tempo * Math.cos(cycle);
              paddle.rotation.z =
                (i === 1 ? -1 : 1) * (0.19 * tempo * Math.sin(cycle) + (ready ? 0.12 : 0));
            } else {
              for (const [k, stick] of sticks.entries()) {
                const beat = Math.sin(cycle + k * Math.PI);
                stick.rotation.x = -0.013 + (ready ? 0.139 : 0) + 0.367 * tempo * (0.84 + beat);
              }
            }
          }
          const blend =
            changed || snap || still || !dragon.userData.placed ? 1 : 1 - Math.exp(-dt * 1.4);
          dragon.visible = true;
          dragon.userData.placed = true;
          dragon.position.x += (x - dragon.position.x) * blend;
          dragon.position.z += (z - dragon.position.z) * blend;
          dragon.position.y = 0.05 + (still ? 0 : Math.sin(t * 1.85) * 0.031);
          dragon.rotation.y +=
            Math.atan2(Math.sin(yaw - dragon.rotation.y), Math.cos(yaw - dragon.rotation.y)) *
            blend;
          dragon.rotation.z = still ? 0 : Math.sin(t * 1.3) * 0.012;
        }
        const a = dragon?.position.x ?? x,
          b = dragon?.position.z ?? z;
        // A three-quarter portrait at the bow keeps the whole craft and faces
        // in view, even when looking back towards the island on the final leg.
        const theta = (dragon?.rotation.y ?? yaw) + (narrow ? 0.68 : 1.09);
        const radius = narrow
          ? Math.max(16.9, 9.74 / cam.aspect)
          : Math.max(14.8, 14.85 / cam.aspect);
        const facing = dragon?.rotation.y ?? yaw;
        const lead = narrow ? 1.94 : 1.68;
        set(
          [a - radius * Math.sin(theta), narrow ? 6.52 : 5.64, b - radius * Math.cos(theta)],
          [a - Math.sin(facing) * lead, 1.27, b - Math.cos(facing) * lead],
          narrow ? 63 : 52,
        );
        break;
      }
      default:
        break;
    }
    if (id) {
      cam.position.lerp(eye, smooth);
      look.lerp(focus, smooth);
      cam.lookAt(look);
    }
    const next = cam.fov + (fov - cam.fov) * (id ? smooth : 1);
    if (Math.abs(next - cam.fov) > 0.001) {
      cam.fov = next;
      cam.updateProjectionMatrix();
    }
    if (!id) return;
    if (id === "dragon" && !dragon) return failed ? "unavailable" : null;
    return "ready";
  }
  return frame;
}
