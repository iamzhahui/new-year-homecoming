import * as T from "three";
import { prop } from "./table.mjs";
import { meshIn, staticArt } from "./art.mjs";
import { fastener } from "./interaction.mjs";
import { horseColours, joints, shadow, threads, tint, mitten } from "./figures.mjs";
import { mix, smooth, clamp, ground } from "./valley.mjs";

function brush(root, kit) {
  const tool = new T.Group();
  root.add(tool);
  const b = staticArt(tool, kit);
  b.shape("sphere", 0x8c4429, 0, 0, 0, 0.078, 0.117, 0.192);
  for (let j = -3; j <= 3; j++)
    for (let k = -2; k <= 2; k++) {
      if (Math.abs(j) + Math.abs(k) > 4) continue;
      b.rail(0xffdb88, [0, k * 0.033, j * 0.044], [-0.133, k * 0.037, j * 0.052], 0.018, false);
    }
  for (let k = 0; k < 12; k++) {
    const p = (i) => [0.022 + 0.123 * Math.sin((i / 12) * Math.PI), 0, 0.116 * Math.cos((i / 12) * Math.PI)];
    b.rail(0xd84222, p(k), p(k + 1), 0.026, false);
  }
  b.finish();
  tool.rotation.z = -0.288;
  return tool;
}

function girth(parent, kit) {
  const fixture = new T.Group();
  parent.add(fixture);
  const swivel = new T.Group(),
    catchPoint = new T.Group(),
    tip = new T.Group();
  fixture.add(swivel, catchPoint);
  swivel.add(tip);
  swivel.position.set(0.526, 1.681, 0.105);
  catchPoint.position.set(0.556, 1.092, 0.105);
  tip.position.set(0.018, -0.589, 0);
  const brass = 0xffc262,
    hide = 0x6a3425;
  const strip = staticArt(swivel, kit);
  strip.shape("box", hide, 0, -0.332, 0, 0.033, 0.661, 0.124);
  strip.shape("sphere", hide, 0, -0.666, 0, 0.017, 0.046, 0.061);
  strip.shape("sphere", brass, 0.027, 0, 0, 0.028, 0.049, 0.049);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++)
      strip.shape("box", 0xffcd87, 0.018, -0.075 - i * 0.047, side * 0.046, 0.009, 0.022, 0.007);
  }
  for (let i = 0; i < 4; i++) strip.shape("sphere", 0x30161b, 0.016, -0.59 + i * 0.084, 0, 0.012, 0.013, 0.013);
  strip.finish();
  const ring = staticArt(catchPoint, kit);
  // Paired rails, prong, keeper and a broad leather belly band.
  for (const side of [-1, 1]) {
    ring.rail(brass, [0, -0.083, side * 0.093], [0, 0.083, side * 0.093], 0.018, false);
    ring.rail(brass, [0, side * 0.083, -0.093], [0, side * 0.083, 0.093], 0.018, false);
  }
  ring.rail(brass, [0.007, -0.087, 0], [0.007, 0.002, 0], 0.013, false);
  const strap = meshIn(
    catchPoint,
    new T.TorusGeometry(0.507, 0.046, 10, 28, Math.PI),
    new T.MeshLambertMaterial({ color: hide }),
    -0.556,
    0,
    0,
    false,
  );
  strap.rotation.x = Math.PI;
  strap.scale.set(1, 0.794, 1.79);
  ring.finish();
  const glove = mitten(fixture, kit, [1, -1, -0.5], 0.17, 0.69);
  return { fixture, tip, catchPoint, swivel, glove };
}

export function groom({ cam, deck, ponies, root, kit, audio, mode, say, book, action, state }) {
  const horses = horseColours.map(([, coat], i) => {
    const model = prop(root, kit, "Horse", -24.54, 0, 32 + i * 2.31);
    tint(model, "Horsehair", coat);
    const saddle = tint(model, "Saddle", threads[i][1]);
    model.rotation.y = 1.31 + i * 0.21;
    const foot = shadow(root, 1.3);
    foot.scale.set(0.988, 2.25, 1);
    const p = joints(model);
    return { model, p, foot, saddle, home: model.position.clone(), yaw: model.rotation.y };
  });
  const light = new T.PointLight(0xffc986, 11, 7.44);
  light.position.set(-20.528, 3.44, 35.236);
  root.add(light);
  const curry = brush(root, kit);
  const belt = girth(root, kit),
    clasp = fastener(deck, "belt", "buckle");
  let focus = 0;
  const powder = new T.MeshLambertMaterial({ color: 0xfbfeff });
  const flecks = Array.from({ length: 18 }, (_, k) => {
    const o = meshIn(
      root,
      new T.SphereGeometry(0.048 + 0.011 * Math.cos(k * 2.89), 10, 7),
      powder,
      0,
      0,
      0,
      false,
    );
    o.scale.set(1, 0.72, 1.4);
    return o;
  });
  let stage = "select",
    choice = -1,
    colour = book.horse?.blanket ?? 0,
    age = 0,
    effort = 0,
    reach = 0,
    hand,
    swipe = 0,
    shake = 0;
  const goal = new T.Vector3(-21.58, 0, 34.263),
    spot = new T.Vector3(),
    target = new T.Vector3();
  const neck = new T.Vector3(-20.822, 1.947, 35.225);
  function stageTo(id) {
    stage = id;
    age = 0;
    hand = null;
    swipe = 0;
    if (id === "saddle") clasp.reset();
  }
  function touch(e) {
    if (stage === "saddle" && e.name === "belt") {
      clasp.touch(e);
      return;
    }
    if (e.type === "cancel") {
      hand = null;
      return;
    }
    if (stage === "select") {
      if (e.type === "end" && e.name?.startsWith("pony")) {
        choice = +e.name.at(-1);
        stageTo("walk");
        effort = 0;
        shake = 0;
        audio.cue("bell");
      }
      return;
    }
    if (stage === "brush") {
      if (e.type === "end") {
        hand = null;
        if (e.tap && e.name === "mane") {
          swipe = 0.413;
          effort += 0.376;
          audio.cue("weave");
        }
      } else if (e.name === "mane" || e.over === "mane") {
        const pos = deck.through(e, "x", neck.x);
        if (!pos) return;
        hand = pos;
        const p = deck.project(neck);
        if (e.type === "move" && Math.hypot(e.x - p.x, e.y - p.y) < clamp(e.width * 0.219, 88, 202)) {
          effort += Math.hypot(e.dx, e.dy) / clamp(e.width * 0.352, 151, 356);
          if (shake <= 0) {
            audio.cue("weave");
            shake = 0.184;
          }
        }
      }
    } else if ((stage === "saddle" || stage === "route") && e.type === "end" && e.name === "cloth") {
      if (stage === "route") stageTo("saddle");
      else {
        colour = (colour + 1) % threads.length;
        audio.cue("weave");
      }
    }
  }
  function frame(dt, t) {
    age += dt;
    shake -= dt;
    swipe = Math.max(0, swipe - dt);
    const clock = state.still ? 0 : t;
    const select = stage === "select";
    const forward = select ? 0 : stage === "walk" ? smooth(0, 1.268, age) : 1;
    if (stage === "walk" && age >= 1.268) stageTo("brush");
    if (stage === "brush" && effort >= 1 && swipe < 0.147) {
      stageTo("saddle");
      audio.cue("bell");
    }
    reach = mix(reach, forward, 1 - Math.exp(-dt * 12));
    cam.position.set(mix(-16.639, -17.02, reach), mix(1.826, 1.654, reach), 34.31 + reach * 0.445);
    cam.lookAt(mix(-24.55, -21.541, reach), mix(1.385, 1.213, reach), 34.317);
    cam.zoom = clamp(cam.aspect * (1.016 + reach * 0.222), 0.325, 1.166);
    if (stage === "saddle" && clasp.frame(dt)) {
      stageTo("route");
      audio.cue("bell");
    }
    const securing = stage === "saddle";
    focus = mix(focus, Number(securing), 1 - Math.exp(-dt * 9));
    if (focus > 0.001) {
      cam.position.lerp(target.set(-18.617, 1.576, 34.189), focus);
      cam.lookAt(mix(-21.541, -21.287, focus), mix(1.213, 1.335, focus), mix(34.317, 34.099, focus));
      cam.zoom = mix(cam.zoom, clamp(cam.aspect * 1.739, 0.56, 1.36), focus);
    }
    cam.updateProjectionMatrix();
    ponies.forEach((o) => (o.visible = false));
    horses.forEach(({ model, p, foot, saddle, home, yaw }, i) => {
      const picked = i === choice,
        travel = picked ? forward : 0;
      const walk = Math.sin(travel * Math.PI);
      const cycle = Math.sin(travel * 17.431);
      model.position.lerpVectors(home, goal, travel);
      model.position.y = ground(model.position.x, model.position.z) + 0.072 * walk * Math.abs(cycle);
      model.rotation.y = mix(yaw, 0.307, smooth(0.46, 1, travel)) + (i - 1) * 0.5 * walk;
      p.HorseHead.rotation.x =
        Math.sin(clock * 1.533 + i) * 0.058 + walk * cycle * 0.075 + (picked && hand ? 0.121 : 0);
      p.HorseHead.rotation.y = 0.15 * Math.sin(clock * 1.197 + i) + 0.24 * travel;
      p.Tail.rotation.z = 0.181 * Math.sin(clock * 2.41 + i);
      foot.position.set(model.position.x, 0.04, model.position.z);
      foot.rotation.z = model.rotation.y;
      for (const side of ["L", "R"]) {
        const stride = cycle * (side === "L" ? 1 : -1) * walk;
        p["Fore" + side].rotation.x = stride * 0.462;
        p["Hind" + side].rotation.x = -stride * 0.477;
        p["Fore" + side + "Knee"].rotation.x = -Math.max(
          0,
          walk * 0.467 * Math.cos(travel * 17.431 + (side === "L" ? 0 : Math.PI)),
        );
      }
      saddle.setHex(threads[picked ? colour : i][1]);
      if (select) {
        spot.copy(home);
        spot.y += 0.177;
        deck.mark("pony" + i, spot, horseColours[i][0], { mesh: model, radius: 57, oy: 18 });
      }
    });
    belt.fixture.visible = securing || stage === "route";
    if (belt.fixture.visible) {
      const { fixture, swivel, tip, catchPoint, glove } = belt;
      const horse = horses[choice];
      fixture.position.copy(horse.model.position);
      fixture.rotation.y = horse.model.rotation.y;
      swivel.rotation.x = (1 - clasp.fraction) * (1.035 + 0.035 * Math.cos(clock * 4.1));
      swivel.rotation.z = 0.097 * (1 - clasp.fraction);
      glove.visible = clasp.held || (clasp.latched && clasp.fraction < 1);
      if (glove.visible) {
        tip.getWorldPosition(target);
        glove.position.copy(fixture.worldToLocal(target));
        glove.position.x += 0.07;
      }
      if (securing) clasp.mark(tip, catchPoint, "系紧鞍毯|Fasten", "铜扣|Buckle", swivel);
    }
    const grooming = stage === "brush";
    curry.visible = grooming;
    if (grooming) {
      target.copy(hand || neck);
      target.z = clamp(target.z, 34.948, 35.597);
      target.y = clamp(target.y, 1.483, 2.283);
      if (!hand) target.y += swipe > 0 ? swipe * 1.56 - 0.303 : 0.091 * Math.sin(clock * 3.147);
      curry.position.copy(target);
      curry.rotation.y = 0.27 * Math.sin(clock * 3.19);
      deck.mark("mane", neck, "刷掉积雪|Brush the mane", {
        mesh: horses[choice].model,
        radius: 103,
        style: hand ? "clear" : "spot",
        oy: 1,
      });
    }
    flecks.forEach((o, i) => {
      const drop = smooth(i / 20, i / 20 + 0.18, effort);
      o.visible = grooming && drop < 1;
      if (!o.visible) return;
      const d = i / 18;
      o.position.set(
        -21.057 + d * 0.182 + drop * 0.46,
        1.64 + d * 0.548 - drop * drop * 1.27,
        34.711 + d * 0.427 + 0.108 * Math.sin(i * 2.39),
      );
    });
    const title = select ? "雪地马厩|Snow stables" : horseColours[choice][0];
    const line = {
      select: "阿山　挑一匹合眼缘的，轻轻唤它过来|Tap a horse and call it over",
      walk: "马儿走过来了|Here comes your horse",
      brush: "在鬃毛上来回刷，拂去落雪|Brush back and forth along the mane",
      saddle: "挑好颜色，拖动皮带穿过铜扣|Pick a colour and pull the strap through the buckle",
      route: "鞍毯系好啦，出发！|Saddled up. Let's go!",
    };
    let actions = [];
    if (["saddle", "route"].includes(stage)) {
      deck.mark("cloth", [-21.122, 1.348, 34.115], "鞍毯|Blanket", { style: "clear", radius: 71 });
      if (stage === "saddle") actions = [...threads.map(([name, v], i) => ["dye" + i, name, colour === i, v])];
      else {
        if (mode !== "postRoute")
          actions.push(["free", "自由骑行|Free ride"], ["ride", "跟队上哈登|Ride to Haden", true]);
        if (mode !== "ridgeRoute") actions.push(["post", "马拉爬犁送年礼|Sleigh gifts", mode === "postRoute"]);
      }
    }
    say({ title, back: select ? "回村|Leave" : "重新挑马|Choose again", hint: line[stage], actions });
  }
  return {
    frame,
    touch,
    hideLocal: 1,
    hideDogs: true,
    command(id) {
      if (id === "back" && stage !== "select") {
        choice = -1;
        reach = focus = 0;
        stageTo("select");
        return true;
      }
      if (id.startsWith("dye")) {
        colour = +id.at(-1);
        audio.cue("weave");
      }
      if (["free", "ride", "post"].includes(id)) action(id, choice, colour);
    },
  };
}
