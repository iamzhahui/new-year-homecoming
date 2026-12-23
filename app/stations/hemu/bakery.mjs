import * as T from "three";
import { meshIn, texture } from "./art.mjs";
import { contact, prop } from "./table.mjs";
import { steam, flames } from "./inn.mjs";
import { guest } from "./guests.mjs";
import { clamp, mix, smooth, random } from "./valley.mjs";

const stamps = ["峰峦|Peaks", "花瓣|Petals", "朝阳|Sunrise"];
const flour = 0xffe2ac,
  caramel = 0xf39b35,
  charcoal = 0x5f2118;
const top = 1.116;

export function crust(heat) {
  return heat < 0.51 ? "pale" : heat <= 0.86 ? "gold" : "dark";
}

// Raised patterns on the stamp and shallow cuts on top of the loaf use the
// same paths. The bread surface is an oblate dome, not a decal on a plane.
function engraving(group, index, colour, dome = 0) {
  const m = new T.MeshLambertMaterial({ color: colour });
  const path = (pts, r = 0.036) => {
    const line = pts.map(([x, z]) => new T.Vector3(x, -dome * (x * x + z * z), z));
    meshIn(
      group,
      new T.TubeGeometry(new T.CatmullRomCurve3(line), Math.max(line.length, 8), r, 6, false),
      m,
      0,
      0,
      0,
      false,
    );
  };
  const circle = (x, z, r) =>
    path(
      Array.from({ length: 26 }, (_, i) => [
        x + r * Math.cos(i * 0.08 * Math.PI),
        z + r * Math.sin(i * 0.08 * Math.PI),
      ]),
    );
  if (index === 0) {
    path(
      [
        [-0.76, 0.28],
        [-0.49, -0.122],
        [-0.24, -0.54],
        [0.1, -0.091],
        [0.47, 0.32],
      ],
      0.074,
    );
    path(
      [
        [0.15, -0.054],
        [0.406, -0.298],
        [0.747, 0.182],
      ],
      0.061,
    );
    path([
      [-0.466, 0.034],
      [-0.318, 0.076],
      [-0.137, -0.032],
      [0.049, 0.095],
    ]);
    path(
      [
        [-0.55, 0.445],
        [0, 0.465],
        [0.53, 0.443],
      ],
      0.05,
    );
  } else if (index === 1) {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * i) / 3;
      const spin = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
      path([spin(0, 0.136), spin(0.184, 0.493), spin(0, 0.78), spin(-0.184, 0.493), spin(0, 0.136)], 0.047);
    }
    circle(0, 0, 0.104);
  } else {
    circle(0, 0, 0.35);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      path(
        [0.466, 0.65, 0.79].map((r) => [r * Math.cos(a), r * Math.sin(a)]),
        0.048,
      );
    }
  }
  return m;
}

// Model the porous interior only on the two faces exposed at Haden.
function crumb(profile) {
  const shape = new T.Shape([
    ...profile,
    ...profile
      .slice()
      .reverse()
      .map((p) => new T.Vector2(-p.x, p.y)),
  ]);
  const geo = new T.ShapeGeometry(shape);
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) / 0.612, uv.getY(i) / 0.165);
  const map = texture(512, 144, (g, w, h) => {
    const rng = random(79);
    const grad = g.createLinearGradient(0, 0, 0, h);
    for (const [pos, colour] of [
      [0, "#d09249"],
      [0.16, "#ffe6b6"],
      [0.74, "#fff0bf"],
      [1, "#c5813b"],
    ])
      grad.addColorStop(pos, colour);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 610; i++) {
      const x = rng() * w,
        y = rng() * h,
        r = 0.78 + Math.pow(rng(), 6) * 8.6;
      const c = g.createRadialGradient(x, y, 0.1, x, y, r);
      c.addColorStop(0, "#a7682f88");
      c.addColorStop(0.63, "#cf8c4b6b");
      c.addColorStop(0.78, "#fff8d98c");
      c.addColorStop(1, "#fff5cd00");
      g.fillStyle = c;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  const mat = new T.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: 0xd4ae75,
    emissiveIntensity: 0.82,
    side: T.DoubleSide,
  });
  return { geo, mat };
}
export function roundLoaf(parent, half = 0) {
  const root = new T.Group();
  parent.add(root);
  const surface = new T.MeshStandardMaterial({ color: flour, roughness: 0.88 });
  const profile = [
    [0, 0.002],
    [0.234, 0.004],
    [0.283, 0.017],
    [0.301, 0.044],
    [0.298, 0.083],
    [0.271, 0.111],
    [0.242, 0.123],
    [0.192, 0.14],
    [0.148, 0.149],
    [0.075, 0.158],
    [0, 0.161],
  ].map(([r, y]) => new T.Vector2(r, y));
  meshIn(
    root,
    new T.LatheGeometry(profile, half ? 32 : 64, half < 0 ? Math.PI : 0, half ? Math.PI : Math.PI * 2),
    surface,
    0,
    0,
    0,
    false,
  );
  if (half) {
    const { geo, mat } = crumb(profile);
    meshIn(root, geo, mat, 0, 0, 0, false).rotation.y = -Math.PI / 2;
  }
  const reliefs = stamps.map((_, i) => {
    const pattern = new T.Group();
    root.add(pattern);
    pattern.position.y = half ? 0.153 : 0.162;
    pattern.position.x = 0.113 * half;
    pattern.scale.setScalar(half ? 0.116 : 0.224);
    pattern.rotation.z = -0.117 * half;
    const colour = engraving(pattern, i, 0xc07c3e, 0.142);
    return { pattern, colour };
  });
  const sesame = new T.SphereGeometry(1, 7, 4),
    honey = new T.MeshLambertMaterial({ color: 0xffda85 });
  const seeds = new T.InstancedMesh(sesame, honey, 40);
  const seed = new T.Object3D();
  seeds.count = 0;
  root.add(seeds);
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4,
      b = 0.243 + 0.011 * Math.cos(i * 2.37);
    if (half * Math.cos(a) < 0) continue;
    seed.position.set(b * Math.cos(a), 0.122 - 0.32 * (b - 0.243), b * Math.sin(a));
    seed.scale.set(0.014, 0.004, 0.006);
    seed.rotation.y = -a + 0.75 * Math.sin(i);
    seed.updateMatrix();
    seeds.setMatrixAt(seeds.count++, seed.matrix);
  }
  const ivory = new T.Color(flour),
    gold = new T.Color(caramel),
    dark = new T.Color(charcoal);
  const line = new T.Color(0x76341d);
  function show(shape, heat) {
    surface.color
      .copy(ivory)
      .lerp(gold, smooth(0, 0.62, heat))
      .lerp(dark, smooth(0.7, 1, heat));
    reliefs.forEach(({ pattern, colour }, i) => {
      pattern.visible = shape === i;
      colour.color.copy(surface.color).lerp(line, 0.67);
    });
  }
  return { root, show };
}

export function baking({ root, kit, deck, hearth, audio, say, save, state }) {
  hearth.session.view = "oven";
  prop(root, kit, "Counter", 0, top, -0.411);
  prop(root, kit, "Bakehouse", 0, top, -0.663);
  const oven = new T.PointLight(0xff7926, 1.7, 2.7);
  oven.position.set(0.06, top + 0.383, -0.931);
  root.add(oven);
  // Real opening in the brickwork, with the fire behind the peel and logs.
  const fire = flames(root, 0, top + 0.364, -1.485, 1.215, 0.59);
  prop(root, kit, "BakeryShelves", 0, 0, 0);
  const baker = guest(root, kit, 4);
  baker.root.position.set(-1.401, 0.023, -1.456);
  baker.root.rotation.y = 0.351;
  baker.root.scale.setScalar(1.071);
  baker.p.Cap.visible = false;
  prop(baker.p.Head, kit, "BakerCap", 0, 0.102, 0.021);
  prop(baker.actor, kit, "Apron", 0, 0, 0);
  const sideLight = new T.PointLight(0xffc998, 1.561, 3.71, 1.43);
  sideLight.position.set(-1.499, 2.433, -0.597);
  root.add(sideLight);
  let greeting = 1.33,
    advice = 0;
  const peel = prop(root, kit, "Peel", 0, top + 0.064, 0);
  const loaf = roundLoaf(peel);
  loaf.root.position.y = 0.05;
  const vapour = steam(
    peel,
    [-0.12, 0.014, 0.097].map((x) => new T.Vector3(x, 0.196, 0)),
  );
  const shade = contact(root, 0, top + 0.003, 0, 1.03, 0.94);
  const goal = new T.Vector3();
  const tools = [
    [-1.006, -0.264],
    [-0.672, 0.175],
    [0.811, 0.118],
  ].map(([x, z], i) => {
    const obj = prop(root, kit, "Seal", x, top, z, 1.07);
    const mark = new T.Group();
    obj.add(mark);
    mark.position.y = 0.296;
    mark.scale.setScalar(0.083);
    engraving(mark, i, 0xffdd83);
    contact(root, x, top + 0.005, z, 0.509, 0.478);
    return { obj, home: obj.position.clone() };
  });
  const basket = prop(root, kit, "Basket", 1.113, top, -0.419, 0.81);
  basket.rotation.y = -0.291;
  for (const s of [-1, 1]) prop(basket, kit, "Loaf", s * 0.108, 0.19, -0.02, 0.77).rotation.z = s * 1.13;
  const bowl = prop(root, kit, "Bowl", -1.209, top, 0.215, 0.946);
  meshIn(
    bowl,
    new T.SphereGeometry(0.143, 20, 9),
    new T.MeshLambertMaterial({ color: 0xffedca }),
    0,
    0.153,
    0,
    false,
  ).scale.y = 0.4;
  let phase = "stamp",
    shape = -1,
    heat = 0,
    pressed = 0,
    held = -1,
    hand = null,
    slide = 0,
    origin = 0,
    hint = "",
    verdict = "";
  function begin(i) {
    held = -1;
    hand = null;
    shape = i;
    phase = "press";
    pressed = 0;
    hint = "";
    audio.cue("weave");
  }
  function endHeat() {
    verdict = crust(heat);
    phase = "out";
    audio.cue("weave");
  }
  function touch(e) {
    if (e.type === "cancel") {
      held = -1;
      hand = null;
      return;
    }
    if (e.name === "baker" && e.type === "end" && e.tap) {
      greeting = 1.427;
      advice = 2.64;
      audio.cue("bell");
      return;
    }
    if (phase === "stamp") {
      if (e.name?.startsWith("seal")) {
        const i = Number(e.name.at(-1));
        if (e.type === "start") held = i;
        if (e.type === "move") {
          hand = deck.through(e, "y", top + 0.266);
          if (hand) {
            hand.x = clamp(hand.x, -1.14, 1.114);
            hand.z = clamp(hand.z, -0.43, 0.37);
          }
        }
        if (e.type === "end") {
          held = -1;
          hand = null;
          const dst = deck.project(loaf.root);
          if (e.tap || e.over === "dough" || Math.hypot(dst.x - e.x, dst.y - e.y) < Math.max(46, e.width * 0.093))
            begin(i);
          else hint = "把木戳对准面团中间|Press the stamp into the centre";
        }
      }
      return;
    }
    if (!["in", "fire"].includes(phase) || !["peel", "mouth"].includes(e.name)) return;
    const up = phase === "in";
    if (e.type === "start") origin = slide;
    const diff = (e.startY - e.y) / clamp(e.height * 0.18, 70, 151);
    if (e.type === "move") slide = clamp(origin + diff, 0, 1);
    if (e.type === "end" && (e.tap || (up ? diff > 0.24 : diff < -0.24))) {
      if (up) {
        phase = "push";
        hint = "";
        audio.cue("weave");
      } else endHeat();
    }
  }
  function frame(dt, t) {
    const clock = state.still ? 0 : t;
    fire.value = clock;
    greeting -= dt;
    advice -= dt;
    const alarm = phase === "fire" && heat >= 0.51;
    const happy = phase === "ready";
    baker.update(dt, clock, {
      wave: alarm || greeting > 0 || happy ? 1 : 0,
      waveHand: 0,
      look: alarm || greeting > 0 || happy ? -0.28 : held === 0 ? -0.035 : 0.31,
      nod: happy ? Math.sin(clock * 6.2) * 1.26 : phase === "fire" ? 1.6 : Math.sin(clock * 1.76) * 0.671,
    });
    if (held < 0 && phase === "stamp")
      deck.mark("baker", baker.p.Head, "问问阿兰|Ask Lan", { style: "clear", mesh: baker.actor, radius: 45 });
    oven.intensity = state.still ? 0.87 : 0.87 + 0.125 * Math.sin(t * 11);
    const rate = 1 - Math.exp(-dt * 14);
    if (phase === "press") {
      pressed += dt;
      if (pressed > 0.71) phase = "in";
    }
    if (phase === "push" || (phase === "fire" && !deck.held)) slide = mix(slide, 1, rate * 0.87);
    if (phase === "push" && slide > 0.974) phase = "fire";
    if ((phase === "in" && !deck.held) || phase === "out") slide = mix(slide, 0, rate);
    if (phase === "fire") {
      const old = heat;
      heat = clamp(heat + dt / 7.7, 0, 1);
      if (old < 0.51 && heat >= 0.51) audio.cue("bell");
      if (heat === 1) endHeat();
    }
    if (phase === "out" && slide < 0.03) {
      phase = verdict === "gold" ? "ready" : "retry";
      if (phase === "ready") {
        save("oven", { bread: { shape, shared: false } });
        audio.cue("win");
      }
    }
    peel.position.z = mix(0.005, -0.879, slide);
    peel.rotation.x = -0.042 * Math.sin(slide * Math.PI);
    shade.position.z = peel.position.z;
    shade.visible = slide < 0.63;
    const flat = smooth(0.231, 0.335, pressed);
    loaf.show(flat > 0.44 ? shape : -1, heat);
    loaf.root.scale.set(
      0.84 + flat * 0.16,
      1.32 - flat * 0.57 + smooth(0, 0.711, heat) * 0.576,
      0.84 + flat * 0.16,
    );
    vapour(t, !state.still && heat > 0.26);
    tools.forEach(({ obj, home }, i) => {
      goal.copy(home);
      if (held === i && hand) goal.copy(hand);
      if (phase === "press" && i === shape) {
        const reach = smooth(0, 0.206, pressed) * (1 - smooth(0.449, 0.695, pressed));
        const stamp = smooth(0.16, 0.315, pressed) * (1 - smooth(0.383, 0.481, pressed));
        goal.lerp(new T.Vector3(0, top + 0.444 - 0.241 * stamp, 0), reach);
      }
      obj.position.lerp(goal, phase === "press" ? 0.79 : rate);
      if (phase === "stamp")
        deck.mark("seal" + i, [home.x, home.y + 0.278, home.z], stamps[i], {
          mesh: obj,
          radius: 40,
          style: held === i ? "clear" : "tag",
          ox: i === 0 ? -21 : 0,
          oy: deck.width < 620 && i === 0 ? 88 : -37,
        });
    });
    const hot = phase === "fire",
      ready = phase === "ready",
      retry = phase === "retry";
    if (phase === "stamp")
      deck.mark("dough", loaf.root, "面团|Dough", {
        mesh: loaf.root,
        style: held < 0 ? "clear" : "spot",
        radius: 70,
      });
    if (phase === "in" || hot) {
      const name = hot ? "拉出木铲|Pull out" : "推铲入炉|Slide in";
      deck.mark("peel", [0, top + 0.162, peel.position.z + 0.374], name, {
        mesh: peel,
        style: !hot || crust(heat) === "gold" ? "goal" : "tag",
        oy: 11,
        radius: 83,
      });
      deck.mark("mouth", [0, top + 0.32, -0.77], name, { style: "clear", radius: 71 });
    }
    const line =
      phase === "stamp" && advice > 0
        ? "阿兰　我招手的时候，赶紧把铲子拉出来！|Lan   Watch for my wave and pull the bread out!"
        : hint ||
          (phase === "stamp"
            ? "挑一枚木戳，拖到面团上压花|Drag a stamp onto the dough"
            : ready
              ? "烤好了！带到哈登，和阿晴分着吃|Take the warm loaf to Qing on Haden"
              : retry
                ? verdict === "pale"
                  ? "面团还白着，再送回炉里烤一会儿|It's pale. Slide it in for longer."
                  : "烤过头啦，换个新面团|A bit too dark. Try a fresh loaf."
                : hot
                  ? crust(heat) === "gold"
                    ? "金黄了，往下拉铲子！|Golden! Pull the peel towards you!"
                    : crust(heat) === "dark"
                      ? "烤焦啦，快取出来|Too hot! Take it out."
                      : "等面包鼓起、烤到金黄色|Watch the dough rise and turn golden"
                  : "往前推木铲，把面团送进砖炉|Push the peel into the oven");
    say({
      title: "面包铺 · 压花|Village bakery",
      hint: line,
      actions: ready
        ? [
            ["again", "再烤一个|Bake again"],
            ["close", "带上面包|Take it", true],
          ]
        : retry
          ? [["again", verdict === "pale" ? "继续烤|Keep baking" : "再试一次|Try again"]]
          : [],
    });
  }
  return {
    indoors: true,
    touch,
    frame,
    command(id) {
      if (id === "again") {
        if (phase === "retry" && verdict === "pale") phase = "in";
        else {
          phase = "stamp";
          shape = -1;
          heat = 0;
          pressed = 0;
        }
        hint = "";
        verdict = "";
      }
    },
  };
}
