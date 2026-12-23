import * as T from "three";
import { clamp, ground, mix, random, smooth } from "./valley.mjs";
import { meshIn, staticArt, texture, surface } from "./art.mjs";

const names = ["马蹄|Horse", "雪靴|Boot", "雪兔|Hare"];
const hints = [
  "弯弯的蹄铁印，像半个月亮|A horseshoe leaves a crescent",
  "鞋底的前掌和后跟是分开的|Look for a sole and a separate heel",
  "两枚长印后面跟着两枚小印|Two long tracks and two small ones",
];
const middle = -32;
function print(s, kind, x, y, z, colour, scale = 1) {
  function patch(a, b, w, d) {
    s.shape(
      "sphere",
      colour,
      x + a * scale,
      y + 0.012,
      z + b * scale,
      w * scale,
      0.018 * scale,
      d * scale,
      0,
      false,
      false,
    );
  }
  if (kind === 0) {
    for (let j = 0; j < 16; j++) {
      const a = Math.PI * (0.23 + j * 0.101);
      patch(0.131 * Math.cos(a), -0.144 * Math.sin(a), 0.047, 0.048);
    }
  } else if (kind === 1) {
    patch(0, -0.076, 0.114, 0.141);
    patch(0, 0.148, 0.093, 0.064);
    for (let j = -2; j < 3; j++) patch(0.039 * j, -0.216 + 0.019 * Math.abs(j), 0.016, 0.029);
  } else {
    patch(-0.115, -0.134, 0.059, 0.156);
    patch(0.115, -0.134, 0.059, 0.156);
    patch(-0.054, 0.072, 0.051, 0.065);
    patch(0.061, 0.175, 0.052, 0.068);
  }
}

function stamp(root, kit, x, z, kind) {
  const block = new T.Group();
  root.add(block);
  const timber = new T.MeshLambertMaterial({ color: 0x985c3c });
  meshIn(block, new T.CylinderGeometry(0.317, 0.282, 0.115, 24), timber, 0, 0.078, 0, false);
  meshIn(
    block,
    new T.CylinderGeometry(0.304, 0.311, 0.025, 24),
    new T.MeshLambertMaterial({ color: 0xe9b570 }),
    0,
    0.145,
    0,
    false,
  );
  const s = staticArt(block, kit);
  print(s, kind, 0, 0.156, 0, 0x513333, 0.861);
  s.finish();
  block.position.set(x, ground(x, z) + 0.102, z);
  return block;
}

// Close focus snow replaces the metre-scale path texture only at this spot.
// Follow the slope so the little shadows, twigs and hoof marks stay grounded.
function clearing(root, kit, z, rnd) {
  const geo = surface(58, 58, (u, v) => {
    const x = middle + (u - 0.5) * 12,
      b = z + (v - 0.5) * 11;
    return [x, ground(x, b) + 0.041, b];
  });
  const map = texture(1024, 1024, (g, w, h) => {
    g.fillStyle = "#f3faff";
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 1000; j++) {
      const x = rnd() * w,
        y = rnd() * h,
        r = 5 + rnd() * 33;
      const grad = g.createRadialGradient(x, y, 0.01, x, y, r);
      grad.addColorStop(0, "#9ebbd541");
      grad.addColorStop(1, "#96b3cd00");
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let j = 0; j < 19000; j++) {
      g.fillStyle = j % 3 ? "#77aec32d" : "#ffffff";
      g.fillRect(rnd() * w, rnd() * h, rnd() * 1.89, rnd() * 1.619);
    }
  });
  meshIn(root, geo, new T.MeshLambertMaterial({ map }), 0, 0, 0, false);
  const s = staticArt(root, kit);
  const pt = (x, v, h = 0) => [middle + x, ground(middle + x, z + v) + h + 0.05, z + v];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const v = -2.33 + i * 0.86;
      const u = (1.647 + rnd() * 0.633) * side;
      for (let k = 0; k < 11; k++) {
        const x = u + side * (rnd() - 0.2),
          b = v + rnd() * 0.83;
        s.shape(
          "sphere",
          0xdcefff,
          ...pt(x, b, -0.018),
          0.18 + rnd() * 0.313,
          0.115 + rnd() * 0.174,
          0.27,
          0,
          false,
          false,
        );
      }
      for (let k = 0; k < 3; k++) {
        const x = u + side * 0.319 * k,
          b = v + 0.302 * k;
        const tip = x - side * (0.36 + rnd() * 0.758);
        const high = 0.22 + rnd() * 0.25;
        s.rail(0x664337, pt(x, b), pt(tip, b - 0.34, high), 0.014, false);
        for (let j = 1; j < 7; j++) {
          const a = pt(mix(x, tip, j / 7), b - (0.34 * j) / 7, (high * j) / 7);
          const c = pt(
            mix(x, tip, j / 7) - side * 0.175,
            b - (0.34 * j) / 7 + (j % 2 ? 0.166 : -0.183),
            (high * j) / 7 + 0.082,
          );
          s.rail(0x80563d, a, c, 0.008, false);
          if (i % 2 === 0) {
            s.shape("sphere", 0xd84529, ...c, 0.036, 0.037, 0.036, 0, false, false);
            s.shape("sphere", 0x982633, c[0] + 0.047, c[1] - 0.02, c[2], 0.031, 0.038, 0.037, 0, false, false);
          } else {
            for (let n = 0; n < 3; n++) {
              s.shape(
                "sphere",
                n === 1 ? 0x365a52 : 0x205059,
                c[0],
                c[1],
                c[2] + (n - 1) * 0.05,
                0.137,
                0.029,
                0.042,
                side * (n - 1) * 0.39,
                false,
                false,
              );
            }
            if (j % 3) s.shape("sphere", 0xf8fdff, c[0], c[1] + 0.038, c[2], 0.11, 0.041, 0.066, 0, false, false);
          }
        }
      }
    }
  }
  s.finish();
  const lamp = new T.PointLight(0xffdc9b, 1.75, 4);
  lamp.position.set(middle - 1.06, ground(middle, z) + 1.78, z + 0.15);
  root.add(lamp);
}
export function tracks({ kit, root, cam, deck, book, audio, say, save, state }) {
  const seen = new Set(book.prints);
  const rnd = random(981);
  const z = -23.91;
  clearing(root, kit, z, rnd);
  const rows = Array.from({ length: 4 }, (_, i) => {
    const x = middle + (i % 2 ? -0.129 : 0.15),
      v = z - 0.624 * i + 0.233;
    const y = ground(x, v),
      point = new T.Vector3(x, y + 0.061, v);
    const caps = new T.Group();
    root.add(caps);
    caps.position.copy(point);
    const bank = staticArt(caps, kit);
    for (let j = 0; j < 13; j++) {
      const dx = (rnd() - 0.5) * 0.436,
        dz = (rnd() - 0.5) * 0.391;
      bank.shape(
        "sphere",
        j % 3 ? 0xd5ecff : 0xe8f5ff,
        dx,
        ground(x + dx, v + dz) - y + 0.043,
        dz,
        0.171 + rnd() * 0.114,
        0.118 + rnd() * 0.083,
        0.235,
        0,
        false,
        false,
      );
    }
    bank.finish();
    const paths = names.map((_, k) => {
      const path = new T.Group();
      root.add(path);
      path.position.copy(point);
      path.rotation.x = Math.atan((ground(x, v - 0.15) - ground(x, v + 0.15)) / 0.3);
      const s = staticArt(path, kit);
      print(s, k, 0, 0, 0, 0x485f7f);
      s.finish();
      return path;
    });
    return { caps, point, paths, cover: 1, target: 1 };
  });
  const stamps = names.map((_, i) => {
    const obj = stamp(root, kit, middle + (i - 1) * 0.859, z + 1.22, i);
    return { obj, rest: obj.position.clone() };
  });
  const broom = new T.Group();
  root.add(broom);
  const broomArt = staticArt(broom, kit);
  broomArt.rail(0xa4673a, [0, 0, 0], [0.506, 0.42, 0.55], 0.042, false);
  for (let i = -8; i <= 8; i++) {
    broomArt.rail(
      i % 3 ? 0xe6ad52 : 0xf3d280,
      [0.029 * i, -0.022, -0.161 - i * 0.016],
      [0.103 + i * 0.008, 0.1, 0.114],
      0.028,
      false,
    );
  }
  for (const d of [0.072, 0.116])
    broomArt.rail(0xc63924, [d, d, d], [d + 0.023, d + 0.023, d + 0.023], 0.088, false);
  broomArt.finish();
  const particles = new T.BufferGeometry(),
    snow = new Float32Array(54 * 3);
  particles.setAttribute("position", new T.BufferAttribute(snow, 3));
  const spray = new T.Points(
    particles,
    new T.PointsMaterial({ color: 0xe4f6ff, size: 0.048, transparent: true }),
  );
  spray.frustumCulled = false;
  root.add(spray);
  let picked,
    hand,
    choice,
    phase,
    age,
    reply = "",
    dust = 10;
  const origin = new T.Vector3(),
    aim = new T.Vector3();
  function restart() {
    const missing = [0, 1, 2].filter((v) => !seen.has(v));
    const list = missing.length ? missing : [0, 1, 2].filter((v) => v !== choice);
    choice = list[Math.floor(Math.random() * list.length)];
    picked = -1;
    phase = "brush";
    reply = "";
    hand = null;
    age = 0;
    for (const row of rows) {
      row.cover = row.target = 1;
      row.paths.forEach((p, i) => (p.visible = i === choice));
    }
  }
  restart();
  function clear(row, point) {
    if (row.target === 0) return;
    row.target = 0;
    origin.copy(row.point);
    dust = 0;
    if (!state.still) broom.position.copy(point || row.point);
    audio.cue("snow");
  }
  function touch(e) {
    if (e.type === "cancel") {
      hand = null;
      picked = -1;
      return;
    }
    if (phase === "brush") {
      for (const [i, row] of rows.entries()) {
        const p = deck.project(row.point),
          d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < clamp(e.width * 0.078, 40, 77) || e.name === "pile" + i || e.over === "pile" + i) clear(row);
      }
      return;
    }
    if (phase !== "compare" || !e.name?.startsWith("sign")) return;
    const id = Number(e.name.at(-1));
    if (e.type === "start") {
      picked = id;
      reply = "";
    }
    if (e.type === "move") {
      hand = deck.through(e, "y", rows[0].point.y + 0.257);
      if (hand) {
        hand.x = clamp(hand.x, middle - 1.313, middle + 1.313);
        hand.z = clamp(hand.z, z - 1.604, z + 1.327);
        hand.y = ground(hand.x, hand.z) + 0.397;
      }
    }
    if (e.type === "end") {
      hand = null;
      const near = rows.some((row) => {
        const p = deck.project(row.point);
        return Math.hypot(e.x - p.x, e.y - p.y) < clamp(deck.width * 0.128, 57, 122);
      });
      if (!e.tap && !near) {
        picked = -1;
        return;
      }
      age = 0;
      picked = id;
      phase = "check";
      audio.cue("weave");
    }
  }
  function frame(dt, t) {
    age += dt;
    dust += dt;
    const y = ground(middle, z);
    cam.position.set(middle, y + 3.705, z + 1.932);
    cam.lookAt(middle, y, z - 0.205);
    cam.zoom = cam.aspect < 1 ? clamp(cam.aspect * 1.347, 0.388, 0.67) : 0.853;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const rate = 1 - Math.exp(-dt * 14);
    let clean = 0;
    for (const [i, row] of rows.entries()) {
      row.cover = mix(row.cover, row.target, rate);
      row.caps.visible = row.cover > 0.043;
      row.caps.scale.setScalar(row.cover);
      if (row.target === 0) clean++;
      else if (phase === "brush")
        deck.mark("pile" + i, row.point, "扫雪 " + (i + 1) + "|Brush " + (i + 1), {
          radius: 54,
          style: clean === 0 && i === 0 ? "spot" : "clear",
          mesh: row.caps,
        });
    }
    if (clean === rows.length && phase === "brush") {
      phase = "compare";
      audio.cue("bell");
    }
    broom.visible = dust < 0.39 && !state.still;
    spray.visible = dust < 0.55 && !state.still;
    if (spray.visible) {
      broom.position.copy(origin);
      broom.position.x += dust * 1.511 - 0.213;
      broom.position.y += 0.142;
      broom.rotation.y = 0.433 * Math.sin(dust * 8);
      for (let i = 0; i < snow.length; i += 3) {
        const v = dust * (1.49 + 0.75 * Math.cos(i));
        snow[i] = origin.x + v * Math.sin(i * 1.3) + dust * 0.53;
        snow[i + 1] = origin.y + 0.124 + dust * (1.65 + Math.cos(i * 6.81)) - 4.15 * dust * dust;
        snow[i + 2] = origin.z + v * Math.cos(i * 1.3);
      }
      spray.material.opacity = 1 - smooth(0.12, 0.523, dust);
      particles.attributes.position.needsUpdate = true;
    }
    if (phase === "check" && age > 0.531) {
      if (choice === picked) {
        phase = "done";
        seen.add(choice);
        save("birch", { prints: [...seen] });
        audio.cue("win");
      } else {
        phase = "compare";
        reply = hints[choice];
        picked = -1;
        audio.cue("snow");
      }
    }
    stamps.forEach(({ obj, rest }, i) => {
      obj.visible = phase !== "brush";
      if (!obj.visible) return;
      aim.copy(rest);
      if (picked === i) {
        if (hand) aim.copy(hand);
        else if (phase === "check" || phase === "done") aim.copy(rows[0].point).addScalar(0.055);
      }
      obj.position.lerp(aim, rate);
      obj.rotation.x = Math.atan(
        (ground(obj.position.x, obj.position.z - 0.15) - ground(obj.position.x, obj.position.z + 0.15)) / 0.3,
      );
      obj.rotation.y = 0.081 * Math.sin(t * 1.73 + i) * (picked === i ? 1 : 0);
      if (phase === "compare")
        deck.mark("sign" + i, obj, names[i], {
          mesh: obj,
          radius: 54,
          oy: 32,
          style: picked === i ? "clear" : "tag",
        });
    });
    const done = phase === "done";
    say({
      title: "白桦林 · 雪迹|Snow tracks",
      count: seen.size + " / 3",
      hint: done
        ? hints[choice]
        : phase === "brush"
          ? "用手指扫开四处浮雪，找找脚印|Sweep away four patches of powder"
          : reply || "把相同的木印拖到脚印上|Drag the matching stamp onto a track",
      actions: done
        ? [
            ["again", "再找一串|More tracks"],
            ["close", "回林间|Walk on", true],
          ]
        : [],
    });
  }
  return {
    hideDogs: true,
    hideLocal: 3,
    touch,
    frame,
    command(id) {
      if (id === "again") restart();
    },
  };
}
