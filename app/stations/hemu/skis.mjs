import * as T from "three";
import { staticArt, meshIn } from "./art.mjs";
import { courses } from "./course.mjs";
import { guest } from "./guests.mjs";
import { ground, clamp, smooth } from "./valley.mjs";

// Bend both edges, the laminated core and the inlay together so they
// meet at the tip. Local -Z runs uphill on the rack and forward on snow.
export function skiPair(id) {
  const pair = new T.Group();
  const fur = id === "fur";
  const colour = fur ? 0xbd6330 : id === "pine" ? 0x147e79 : 0xc73924;
  const binding = fur ? 0x5a3125 : 0x253448,
    brass = 0xf6c776;
  const s = staticArt(pair);
  const pos = [],
    rgb = [];
  const white = 0xffefc9;
  const c = new T.Color();
  function quad(a, b, d, e, tint) {
    c.setHex(tint);
    for (const p of [a, b, d, a, d, e]) {
      pos.push(...p);
      rgb.push(c.r, c.g, c.b);
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * 0.184;
    let prev;
    for (let i = 0; i <= 88; i++) {
      const z = -1.22 + i * 0.025;
      const r = fur ? 0.124 : 0.105;
      const w =
        r *
        (0.88 + 0.15 * z * z) *
        (0.34 + 0.66 * smooth(-1.221, -1.119, z)) *
        (1 - 0.2 * smooth(0.925, 0.981, z));
      const y =
        0.082 + Math.pow(Math.max(0, -z - 0.87), 2) * (fur ? 1.8 : 1.39) + 0.037 * smooth(0.813, 0.986, z);
      const row = [
        [-1, -0.054],
        [-1, -0.023],
        [-0.95, -0.004],
        [-0.78, 0],
        [-0.68, 0.001],
        [0.68, 0.001],
        [0.78, 0],
        [0.95, -0.004],
        [1, -0.023],
        [1, -0.054],
      ].map(([u, v]) => [x + u * w, y + v, z]);
      const bands = [
        binding,
        0xab6038,
        brass,
        binding,
        i < 6 ? white : colour,
        binding,
        brass,
        0xab6038,
        binding,
        fur ? 0x674030 : binding,
      ];
      if (prev)
        for (let k = 0; k < row.length; k++) {
          const n = (k + 1) % row.length;
          quad(prev[k], row[k], row[n], prev[n], bands[k]);
        }
      if (i === 0 || i === 88) quad(row[0], row[1], row[8], row[9], binding);
      prev = row;
    }
    for (const z of [-0.664, 0.611]) {
      for (let k = -1; k <= 1; k++) {
        const y = 0.085,
          size = k ? 0.049 : 0.08;
        s.shape("box", k ? white : brass, x, y, z + k * 0.109, size, 0.005, size, 0.7854);
      }
      s.shape("box", colour, x, 0.089, z, 0.041, 0.005, 0.041, 0.7854);
      for (const k of [-1, 1]) s.shape("box", brass, x, 0.086, z + k * 0.191, 0.159, 0.006, 0.016);
    }
    s.shape("box", binding, x, 0.104, 0, 0.173, 0.053, 0.418);
    for (const z of [-0.171, 0.161]) {
      s.shape("box", brass, x, 0.135, z, 0.193, 0.039, 0.044);
      for (const k of [-1, 1]) {
        s.rail(binding, [x + k * 0.09, 0.123, z], [x + k * 0.083, 0.207, z - 0.021], 0.022);
        s.shape("sphere", brass, x + k * 0.081, 0.193, z - 0.018, 0.014, 0.016, 0.016);
      }
      s.rail(binding, [x - 0.087, 0.21, z - 0.021], [x + 0.087, 0.21, z - 0.021], 0.022);
    }
  }
  s.finish();
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  meshIn(pair, geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.55 }));
  return pair;
}

export function skiRack({ kit, root, mode: fur, cam, deck, say, action, audio, state, tr }) {
  const x = fur ? 24.4 : 2.62,
    z = fur ? -43 : 45.41,
    y = ground(x, z);
  root.position.set(x, y, z);
  root.rotation.y = fur ? 0 : -Math.PI / 2;
  const instructor = guest(root, kit, fur ? 0 : 3);
  instructor.root.position.set(fur ? -0.647 : -1.69, 0, 0.28);
  instructor.root.rotation.y = 0.389;
  const span = fur ? 0.55 : 1.25;
  const rack = staticArt(root, kit);
  const centre = fur ? 0.371 : 0;
  for (const k of [-1, 1]) {
    const px = centre + k * span;
    rack.rail(0x6f3e20, [px, -0.29, 0], [px, 1.67, 0], 0.077);
    rack.rail(0xd39652, [px, 0.91, 0], [px, 0.038, -0.54], 0.056);
    rack.shape("sphere", 0xfffaff, px, 1.67, 0, 0.124, 0.077, 0.117);
    rack.shape("sphere", 0xe7f2ff, px, 0, 0.11, 0.291, 0.144, 0.231);
    rack.shape("box", 0xe9a340, px, 1.389, 0.078, 0.116, 0.018, 0.116, 0.123);
  }
  for (const h of [0.19, 1.468]) {
    rack.shape("box", 0x8f4829, centre, h, 0, span * 2 + 0.144, 0.14, 0.139);
    rack.shape("box", 0xd08449, centre, h - 0.042, 0.072, span * 2 + 0.156, 0.019, 0.018);
    rack.shape("box", 0xe9f4fb, centre, h + 0.073, 0, span * 2 + 0.19, 0.041, 0.152);
  }
  rack.finish();
  const fill = new T.PointLight(0xffe4b6, 8.14, 6);
  fill.position.set(-0.512, 2.385, 1.491);
  root.add(fill);
  const pairs = (fur ? ["fur"] : ["pine", "ribbon"]).map((id, i) => {
    const item = skiPair(id);
    root.add(item);
    const offset = fur ? centre : (i ? 1 : -1) * 0.674;
    item.position.set(offset, 1.024, 0.231);
    const label = new T.Object3D();
    label.position.set(0, 0.14, -0.594);
    item.add(label);
    return { id, item, label, offset };
  });
  const target = new T.Vector3();
  let picked = null,
    drag = 0,
    elapsed = 0,
    depart = false,
    assist = false;
  function touch(e) {
    if (depart || !e.name) return;
    if (e.type === "start") {
      picked = e.name;
      drag = 0.14;
    }
    if (e.type === "move") drag = clamp((e.startY - e.y) / clamp(e.height * 0.188, 54, 138), 0.09, 1);
    if (e.type === "cancel" || e.type === "end") {
      if (e.type === "end" && (e.tap || drag > 0.39)) {
        depart = true;
        elapsed = 0;
        audio.cue("bell");
      } else {
        drag = 0;
        picked = null;
      }
    }
  }
  function frame(dt, t) {
    elapsed += dt;
    const lift = depart ? smooth(0, 0.59, elapsed) : 0;
    const shift = fur ? 0 : 0.33 * (1 - smooth(0.5, 1, cam.aspect));
    cam.position.set(x + (fur ? 0 : -3.41), y + 1.572, z + (fur ? 3.41 : 0) - shift);
    cam.lookAt(x, y + 1.09, z - shift);
    cam.zoom = clamp(cam.aspect * (fur ? 1.68 : 1.212), 0.471, 0.983);
    cam.updateProjectionMatrix();
    instructor.update(dt, state.still ? 0 : t, {
      wave: elapsed < 1.14 || depart ? 1 : 0,
      look: picked === "ribbon" ? 0.328 : 0,
    });
    for (const { id, item, label, offset } of pairs) {
      const active = id === picked;
      const draw = active ? Math.max(drag, lift) : 0;
      item.position.lerp(
        target.set(offset * (1 - lift * (active ? 0.871 : 0)), 1.026 + draw * 0.312, 0.243 + 0.638 * draw),
        1 - Math.exp(-dt * 15),
      );
      item.rotation.set(
        1.453 - 0.432 * draw - lift * (active ? 0.902 : 0),
        -0.29 * draw,
        -0.061 * offset + 0.136 * draw,
        "YXZ",
      );
      if (!depart) {
        const profile = courses[id];
        const title = tr(profile.name) + " · " + profile.length + " m";
        deck.mark(id, label, title, { mesh: item, style: active ? "clear" : "tag", oy: -18, radius: 48 });
      }
    }
    say({
      title: fur ? "山腰 · 巴图的毛皮板|Batu's fur skis" : "老村站 · 吉克普林|Jikepulin shuttle",
      hint: depart
        ? fur
          ? "逆毛抓雪，顺毛下滑|Grip up, glide down"
          : "坐上接驳车，去村外雪场|Leaving for the resort"
        : fur
          ? "向上提起雪板，试试逆毛爬坡|Lift the skis to climb against the grain"
          : "上提雪板选道　青板缓坡，红板急弯|Lift a pair   Teal for a gentle run, red for slalom",
      actions: depart
        ? []
        : [["assist", assist ? "辅助寻门已开|Assisted steering" : "开启辅助慢滑|Enable gentle assist", assist]],
    });
    if (depart && elapsed > 0.665 && picked) {
      action(picked, assist);
      picked = null;
    }
  }
  return {
    frame,
    touch,
    hideLocal: fur ? 5 : 0,
    hideDogs: true,
    command(id) {
      if (id === "assist") assist = !assist;
    },
  };
}
