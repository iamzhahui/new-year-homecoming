import * as T from "three";
import { meshIn, texture } from "./art.mjs";
import { tint, threads } from "./figures.mjs";
import { prop } from "./table.mjs";
import { steam } from "./inn.mjs";
import { clamp, mix } from "./valley.mjs";
import { motifs, paintRibbon } from "./ribbon.mjs";

export function warmRack({ root, kit, deck, say, audio }, finish) {
  const rack = [-1, 1].map((s) => {
    const mitten = prop(root, kit, "Mitten", -2.58 + s * 0.37, 1.925, -1.118, 1.02);
    if (s === 1) mitten.scale.x *= -1;
    const fabric = tint(mitten, "Mitten", 0xcc352e);
    const stand = new T.Group();
    root.add(stand);
    stand.position.set(-2.58 + s * 0.667, 0, -1.06);
    const ash = new T.MeshLambertMaterial({ color: 0x894e31 });
    meshIn(stand, new T.CylinderGeometry(0.035, 0.061, 1.438, 13), ash, 0, 0.72, 0, false);
    meshIn(
      stand,
      new T.SphereGeometry(0.061, 14, 8),
      new T.MeshStandardMaterial({ color: 0xe9aa57 }),
      0,
      1.469,
      0,
      false,
    );
    const vapour = steam(mitten, [new T.Vector3(0, -0.199, 0.027)]);
    return { mitten, s, stand, fabric, vapour, amount: 0, turned: false, hung: false };
  });
  const warm = new T.Color(0xe2331e),
    wet = new T.Color(0x633956),
    goal = new T.Vector3();
  let held = -1,
    hand = null,
    age = 0;
  const reset = () => {
    held = -1;
    age = 0;
    hand = null;
    for (const c of rack) {
      c.amount = 0;
      c.turned = c.hung = false;
    }
  };
  function frame(dt, t, active) {
    const k = 1 - Math.exp(-dt * 13);
    let done = 0;
    for (const [i, c] of rack.entries()) {
      const { mitten, s } = c;
      c.stand.visible = active;
      if (active && c.hung) c.amount = Math.min(c.turned ? 1 : 0.5, c.amount + dt * 0.38);
      if (c.amount === 1) done++;
      const x = -2.58 + s * 0.37;
      goal.set(x, 1.928, -1.114);
      if (active && !c.hung) goal.set(-2.58 + 0.667 * s, 1.398, -0.967);
      if (active && held === i && hand) goal.set(clamp(hand.x, -3.51, -1.596), clamp(hand.y, 1.05, 2.231), -0.97);
      mitten.position.lerp(goal, k);
      mitten.rotation.y = mix(mitten.rotation.y, c.turned ? Math.PI : 0, k);
      mitten.rotation.z = 0.064 * Math.sin(t * 3.03 + i) + 0.061 * s;
      c.fabric.lerpColors(wet, warm, active ? c.amount : 1);
      c.vapour(t, active && c.hung && c.amount < 1);
      if (!active) continue;
      const label = i ? "右手套|Right glove" : "左手套|Left glove";
      if (!c.hung) deck.mark("hook" + i, [x, 1.926, -1.121], "挂钩|Hook", { style: "spot", radius: 50 });
      const tip =
        c.amount === 1 ? "烘好了|Dry" : c.amount === 0.5 ? "翻面|Turn" : !c.hung ? label : "烘暖中|Warming";
      deck.mark("mit" + i, [mitten.position.x, mitten.position.y - 0.234, mitten.position.z], tip, {
        mesh: mitten,
        style: c.amount === 1 ? "done" : c.amount === 0.5 ? "goal" : "tag",
        oy: 65,
        radius: 51,
      });
    }
    if (!active) return;
    let hint = "把手套拖到炉前的铜钩上|Hang both mittens on the brass hooks";
    if (rack.every((c) => c.hung)) hint = "看着水汽升起，等手套变暖|Let the fire warm the wet wool";
    if (rack.some((c) => c.amount === 0.5)) hint = "横划手套，翻另一面烘|Swipe across each mitten to turn it";
    if (done === 2) {
      hint = "水汽散了，手套暖和啦|Ready for the snow";
      age += dt;
      if (age > 1.21) {
        finish({ dry: true });
        return;
      }
    }
    say({ title: "炉边手套|Mittens", back: "炉边|Back", count: done + " / 2", hint });
  }
  function touch(e) {
    if (!e.name?.startsWith("mit")) return;
    const i = +e.name[3];
    const c = rack[i];
    if (e.type === "start") held = i;
    if (e.type === "move" && !c.hung) hand = deck.through(e, "z", -1.11);
    if (e.type === "end") {
      if (
        !c.hung &&
        (e.tap || e.over === "hook" + i || (hand?.y > 1.694 && Math.abs(hand.x + 2.58 - c.s * 0.37) < 0.35))
      ) {
        c.hung = true;
        audio.cue("weave");
      } else if (c.amount === 0.5 && (e.tap || Math.abs(e.x - e.startX) > 26)) {
        c.turned = true;
        audio.cue("snow");
      }
    }
    if (e.type === "end" || e.type === "cancel") {
      held = -1;
      hand = null;
    }
  }
  return { frame, touch, reset, rack };
}

export function loom({ root, deck, say, kit, audio, book }, finish) {
  const tool = prop(root, kit, "ShuttleBobbin", 2.05, 1.25, -1.815, 0.87);
  const yarn = tint(tool, "Yarn", 0xbb3729);
  const map = texture(864, 252, () => {});
  const stripe = meshIn(
    root,
    new T.PlaneGeometry(1.39, 0.476),
    new T.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.32 }),
    2.68,
    1.439,
    -1.94,
    false,
  );
  const weft = meshIn(
    root,
    new T.CylinderGeometry(0.013, 0.013, 1, 8),
    new T.MeshLambertMaterial(),
    0,
    0,
    0,
    false,
  );
  weft.rotation.z = Math.PI / 2;
  const cloth = { ...(book.gift || { colour: 0, motif: 0 }) };
  let row = 0,
    slide = 0,
    cast = false,
    age = 0,
    held = false;
  function reset() {
    row = 0;
    slide = age = 0;
    cast = held = false;
    paintRibbon(map.image.getContext("2d"), cloth);
    map.needsUpdate = true;
    yarn.setHex(threads[cloth.colour][1]);
    weft.material.color.copy(yarn);
  }
  reset();
  const x = 2.68;
  function frame(dt, t, active) {
    if (cast) {
      slide = Math.min(1, slide + dt * 3.36);
      if (slide === 1) {
        row++;
        slide = 0;
        cast = false;
      }
    }
    const line = active ? row : 4;
    const s = row % 2 === 0 ? -1 : 1;
    const y = 1.184 + (line + 1) * 0.116;
    tool.position.set(x + 0.678 * s * (1 - slide * 2), active ? y : 1.173, -1.817);
    tool.rotation.set(0, 0.118 * Math.sin(slide * Math.PI), 0.059 * Math.sin(t * 2.39 + slide * 7));
    const f = line / 4;
    stripe.visible = f > 0;
    stripe.scale.y = f;
    stripe.position.y = 1.189 + 0.238 * f;
    map.repeat.y = f;
    weft.visible = active && slide > 0;
    weft.position.set(x + 0.68 * s * (1 - slide), y, -1.913);
    weft.scale.y = 1.36 * slide;
    if (!active) return;
    if (row >= 4) {
      age += dt;
      if (age > 1.31) {
        finish({ gift: { ...cloth } });
        return;
      }
    } else {
      for (let j = 0; j < 4; j++)
        deck.mark("thread" + j, [x + (j - 1.5) * 0.457, 1.104, -1.638], threads[j][0], {
          style: j === cloth.colour ? "spot" : "clear",
          oy: 0,
          radius: 34,
        });
      deck.mark("pass", tool, s < 0 ? "穿梭 →|Slide →" : "← 穿梭|← Slide", { mesh: tool, radius: 62, oy: -48 });
    }
    say({
      title: "羊纹织机|Ram loom",
      back: "炉边|Back",
      count: row + " / 4",
      hint:
        row === 4
          ? "收好最后一针，挂在窗前|Finished. Hanging by the window"
          : row
            ? "沿箭头来回穿梭，织出花纹|Follow the shuttle across the warp"
            : "点线轴换色，横拖木梭织第一行|Pick a spool. Drag the shuttle across",
      actions: row === 4 ? [] : motifs.map((name, i) => ["motif" + i, name, i === cloth.motif]),
    });
  }
  function touch(e) {
    if (row >= 4 || cast) return;
    if (e.name?.startsWith("thread") && e.type === "end") {
      cloth.colour = +e.name[6];
      reset();
      audio.cue("weave");
      return;
    }
    if (e.name !== "pass") return;
    if (e.type === "start") held = true;
    if (!held) return;
    const pos = deck.through(e, "z", -1.824);
    if (!e.tap && pos) slide = clamp(0.5 + ((pos.x - x) * (row % 2 ? -1 : 1)) / 1.36, 0, 1);
    if (e.type === "end" || e.type === "cancel") {
      held = false;
      if (e.type === "end" && (e.tap || slide > 0.79)) {
        cast = true;
        audio.cue("weave");
      } else slide = 0;
    }
  }
  return {
    reset,
    frame,
    touch,
    command(id) {
      if (!id.startsWith("motif") || row >= 4 || cast) return false;
      cloth.motif = +id[5];
      reset();
      audio.cue("weave");
      return true;
    },
  };
}
