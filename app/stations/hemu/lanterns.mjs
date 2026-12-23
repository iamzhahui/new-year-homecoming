import * as T from "three";
import { meshIn, staticArt, texture } from "./art.mjs";
import { fabric } from "./figures.mjs";
import { prop } from "./table.mjs";
import { glows } from "./weather.mjs";
import { river, clamp, smooth } from "./valley.mjs";

const patterns = ["雪花|Snow", "日头|Sun", "月亮|Moon", "星星|Star"];
const pigment = [0x2e9fbe, 0xe24425, 0x7064b8, 0xee9122];
function insignia(index) {
  return texture(192, 192, (g) => {
    g.translate(96, 96);
    g.lineWidth = 5;
    g.fillStyle = "#63211a";
    g.strokeStyle = "#fff4bd";
    g.beginPath();
    g.arc(0, 0, 89, 0, 7);
    g.fill();
    g.stroke();
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = 8;
    g.fillStyle = "#ffebb0";
    if (index === 2) {
      g.beginPath();
      g.arc(0, 0, 57, Math.PI * 0.162, Math.PI * 1.407);
      g.bezierCurveTo(-44, 2, -3, 51, 50, 28);
      g.fill();
      g.stroke();
    } else if (index === 3) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 29 : 63;
        g.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
      }
      g.closePath();
      g.fill();
      g.stroke();
    } else if (index === 1) {
      g.beginPath();
      g.arc(0, 0, 31, 0, 7);
      g.fill();
      for (let i = 0; i < 9; i++) {
        g.rotate((2 * Math.PI) / 9);
        g.beginPath();
        g.moveTo(0, 45);
        g.lineTo(0, 63);
        g.stroke();
      }
    } else
      for (let i = 0; i < 6; i++) {
        g.rotate(Math.PI / 3);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, 66);
        g.moveTo(-17, 53);
        g.lineTo(0, 37);
        g.lineTo(17, 53);
        g.stroke();
      }
  });
}
export function permutation(rnd = Math.random) {
  const values = [0, 1, 2, 3];
  for (let k = 3; k >= 1; k--) {
    const j = Math.floor(rnd() * (k + 1));
    [values[j], values[k]] = [values[k], values[j]];
  }
  if (values.every((v, i) => v === i)) values.reverse();
  return values;
}

export function lanterns({ kit, root, cam, deck, save, say, audio, state, tr }) {
  const z = river(36) - 3.78;
  const rack = new T.Group();
  root.add(rack);
  const f = staticArt(rack, kit);
  for (const x of [33.64, 38.36]) {
    f.rail(0x6c3927, [x, 0.17, z], [x, 4.29, z], 0.078, false);
    for (const y of [1.48, 1.57, 3.88, 4.12])
      f.shape("pole", 0xf9bc68, x, y, z, 0.088, 0.042, 0.088, 0, true, false);
    f.shape("sphere", 0xe1f2fa, x, 4.3, z, 0.15, 0.091, 0.15);
  }
  const rows = [[0, 1, 2, 3], permutation()],
    lamps = [];
  for (let y = 0; y < 2; y++) {
    const h = 3.294 - y * 1.56;
    f.rail(0x914828, [33.54, h + 0.623, z], [38.46, h + 0.623, z], 0.048, false);
    for (let x = 0; x < 4; x++) {
      const u = 36 + (1.5 - x) * 1.183;
      if (!y) f.shape("sphere", 0xe7f7ff, u, h + 0.695, z, 0.678, 0.094, 0.107);
      const i = rows[y][x],
        pivot = new T.Group();
      rack.add(pivot);
      pivot.position.set(u, h + 0.621, z);
      const model = prop(pivot, kit, "Silk", 0, -0.619, 0, 1.31);
      const shade = fabric(model, "Vermilion", pigment[i]);
      shade.emissive.setHex(pigment[i]);
      const patch = meshIn(
        model,
        new T.PlaneGeometry(0.407, 0.407),
        new T.MeshBasicMaterial({
          map: insignia(i),
          transparent: true,
          alphaTest: 0.32,
        }),
        0,
        0.002,
        -0.329,
        false,
      );
      patch.rotation.y = Math.PI;
      const halo = glows(model, [[0, 0, -0.417]], 1.52, 0xfda94e);
      lamps.push({ pivot, model, i, y, shade, halo, name: "lamp" + y + x, age: 0, paired: false });
    }
  }
  f.finish();
  const cordMaterial = new T.MeshBasicMaterial({ color: 0xffc065 });
  const cord = new T.Group(),
    up = new T.Vector3(0, 1, 0);
  root.add(cord);
  const segments = new T.CylinderGeometry(0.016, 0.016, 1, 7);
  const pieces = Array.from({ length: 18 }, () => meshIn(cord, segments, cordMaterial, 0, 0, 0, false));
  const prev = new T.Vector3(),
    dir = new T.Vector3(),
    point = new T.Vector3(),
    start = new T.Vector3();
  function thread() {
    first.model.getWorldPosition(start);
    start.z = z - 0.498;
    prev.copy(start);
    let i = 0;
    for (const bit of pieces) {
      const p = ++i / pieces.length;
      point.lerpVectors(start, hover, p);
      point.y -= Math.sin(Math.PI * p) * 0.117;
      bit.position.lerpVectors(prev, point, 0.5);
      dir.subVectors(point, prev);
      bit.scale.y = dir.length();
      bit.quaternion.setFromUnitVectors(up, dir.normalize());
      prev.copy(point);
    }
  }
  let first,
    hover,
    miss = 0,
    matches = 0,
    live = 0;
  const find = (name) => lamps.find((p) => p.name === name && !p.paired);
  function apply(item) {
    if (!item) return;
    if (!first || item.y === first.y) {
      first = item;
      audio.cue("weave");
      return;
    }
    if (first.i !== item.i) {
      miss = 1.87;
      audio.cue("throw");
      first = null;
      return;
    }
    item.paired = first.paired = true;
    first = null;
    matches += 1;
    live = 0.674;
    miss = 0;
    audio.cue(matches === 4 ? "win" : "bell");
    if (matches === 4) save("east");
  }
  function touch(e) {
    if (e.type === "cancel") {
      first = hover = null;
      return;
    }
    if (e.type === "start") {
      miss = 0;
      const lamp = find(e.name);
      if (!lamp) {
        first = null;
        return;
      }
      if (!first || first.y === lamp.y) apply(lamp);
    } else if (e.type === "move" && first) {
      hover = deck.through(e, "z", z - 0.487);
    } else if (e.type === "end") {
      const other = find(e.tap ? e.name : e.over);
      if (other && other !== first) apply(other);
      hover = null;
    }
  }
  function frame(dt, t) {
    miss -= dt;
    live -= dt;
    const done = matches === 4;
    const back = done
      ? smooth(
          0.096,
          1.761,
          lamps.reduce((v, l) => Math.min(v, l.age), 2),
        )
      : 0;
    cam.position.set(36, 2.478 + 0.408 * back, z - 4.28 - 1.31 * back);
    cam.lookAt(36, 2.47 - 0.271 * back, z);
    cam.zoom = clamp(cam.aspect * 0.908, 0.304, 1.084);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    rack.visible = back < 1;
    for (const l of lamps) {
      const selected = first === l;
      if (l.paired) l.age += dt;
      const k = smooth(0.53, 1.18, l.age);
      l.pivot.rotation.z = state.still
        ? 0
        : (selected ? 0.147 : miss > 0 ? 0.151 : 0.044) * Math.sin(t * (miss > 0 ? 17 : 2.48) + l.i);
      l.model.position.y = (selected ? -0.459 : -0.619) + 0.471 * k;
      l.model.rotation.y = Math.atan2(l.pivot.position.x - 36, 4.28);
      l.model.scale.setScalar((1 - k) * (selected ? 1.49 : 1.307));
      l.model.visible = k < 1;
      const glow = l.paired ? 1 : selected ? 0.644 : 0.113;
      l.shade.emissiveIntensity = glow;
      l.halo.opacity = glow * 0.578;
      if (!l.paired) {
        const name = tr(l.y ? "南岸|South " : "北岸|North ") + tr(patterns[l.i]);
        deck.mark(l.name, l.model, name, {
          style: "clear",
          mesh: l.model,
          radius: clamp(deck.width * 0.109, 37, 73),
        });
      }
    }
    cord.visible = !!(hover && first);
    if (cord.visible) thread();
    say({
      title: "回村木桥|Lantern bridge",
      count: matches + " / 4",
      hint: done
        ? "两岸的灯都亮了，沿着灯火回村吧|The lanterns will guide you home"
        : miss > 0
          ? "纹样不同，再挑一对|Patterns don't match. Try again"
          : live > 0
            ? "桥栏上又亮起了一对|Another pair lit on the bridge"
            : first
              ? "拉线连到另一排相同纹样的灯|Connect to the same pattern on the other rail"
              : "拖动一盏灯，把两排相同花纹连起来|Drag between lamps with the same pattern",
      actions: done ? [["close", "沿灯回村|Walk home"]] : [],
    });
  }
  return { frame, touch, lit: () => matches };
}
