import * as T from "three";
import { meshIn } from "./art.mjs";
import { fastener } from "./interaction.mjs";
import { threads, shadow, mitten } from "./figures.mjs";
import { guest } from "./guests.mjs";
import { makeSnowman } from "./field.mjs";
import { clamp, smooth } from "./valley.mjs";

const hats = ["绒球帽|Pom-pom", "小礼帽|Top hat"];
export function rollGain(pixels, width) {
  return Math.abs(pixels) / (Math.min(760, width) * 1.12);
}
export function meadow({ root, kit, cam, deck, audio, save, say, action, book, state }) {
  const man = makeSnowman(root, kit);
  const { body, head, arms, footprint, tail, loop, fringe, drape } = man;
  const tie = fastener(deck, "fringe", "loop");
  const glove = mitten(arms, kit, [-0.94, -1, 0.86], 0.86, 0.91);
  const look = { colour: book.snowman?.colour ?? 0, hat: book.snowman?.hat ?? 0 };
  const companion = guest(root, kit, 4);
  const backlight = new T.PointLight(0xfad799, 4.41, 6.4);
  backlight.position.set(14.514, 2.81, 26.913);
  root.add(backlight);
  const base = man.group.position;
  man.group.rotation.y = 0;
  const headShadow = shadow(man.group, 0.92);
  const little = new T.MeshLambertMaterial({ color: 0xe5f4ff });
  const ball = meshIn(companion.p.ArmR, new T.SphereGeometry(0.145, 18, 14), little, 0, -0.621, 0.049, false);
  const sparkle = new T.MeshBasicMaterial({ color: 0xfffcea });
  const crumbs = Array.from({ length: 16 }, (_, i) => {
    const o = meshIn(
      man.group,
      new T.SphereGeometry(0.029 + (i % 4) * 0.01, 8, 6),
      i % 2 ? little : sparkle,
      0,
      0,
      0,
      false,
    );
    return o;
  });
  const src = new T.Vector3(),
    aim = new T.Vector3(),
    pos = new T.Vector3();
  let phase = "welcome",
    size = 0,
    shift = 0,
    travel = 0,
    powder = 0,
    last = 0,
    age = 0,
    lift = null;
  const saved = !!book.snowman;
  function step(next) {
    age = 0;
    phase = next;
    lift = null;
    if (next === "dress") tie.reset();
    if (next === "roll" || next === "head") {
      size = 0;
      travel = 0;
      shift = next === "roll" ? -0.86 : 1.23;
      last = 0;
    }
  }
  function grow(pixels) {
    const inc = rollGain(pixels, deck.width);
    if (!inc) return;
    size = clamp(size + inc, 0, 1);
    travel += (pixels / Math.min(760, deck.width)) * 6.42;
    shift = clamp(shift + (pixels / Math.min(760, deck.width)) * 3.95, phase === "roll" ? -1.54 : -1.325, 1.446);
    powder = 0.26;
    if (size - last > 0.158) {
      last = size;
      audio.cue("snow");
    }
    if (size >= 1) {
      audio.cue("bell");
      step(phase === "roll" ? "centre" : "stack");
    }
  }
  function touch(e) {
    if (phase === "dress" && e.name === "fringe") {
      tie.touch(e);
      return;
    }
    if (e.type === "cancel") {
      lift = null;
      return;
    }
    if (phase === "welcome" && e.type === "end" && e.tap) {
      if (e.name === "build") step("roll");
      if (e.name === "duo") action("fight");
      return;
    }
    if (phase === "roll" || phase === "head") {
      if (e.type === "move") grow(e.dx);
      if (e.type === "end" && e.tap) grow((shift > 0 ? -0.385 : 0.385) * Math.min(760, deck.width));
    } else if (phase === "stack") {
      if (!["small", "lower"].includes(e.name)) return;
      if (e.type === "move") {
        const pt = deck.through(e, "z", base.z + 0.317);
        if (pt) lift = pt.sub(base).clamp(new T.Vector3(-1.617, 0.357, 0), new T.Vector3(1.672, 2.341, 1.381));
      }
      if (e.type === "end") {
        if (e.tap || e.over === "lower" || (lift && Math.abs(lift.x) < 0.957 && lift.y > 0.88)) {
          src.copy(head.position);
          step("raise");
          audio.cue("snow");
        }
        lift = null;
      }
    } else if (phase === "dress" && e.type === "end") {
      if (e.name === "cap") {
        look.hat = 1 - look.hat;
        audio.cue("weave");
      }
      if (e.name === "scarf") {
        look.colour = (look.colour + 1) % threads.length;
        audio.cue("weave");
      }
    }
  }
  function frame(dt, t) {
    age += dt;
    powder -= dt;
    if (phase === "dress" && tie.frame(dt)) {
      save("snow", { snowman: { ...look } });
      step("done");
      audio.cue("win");
    }
    const atStart = phase === "welcome",
      end = phase === "done",
      dressed = phase === "dress";
    const active = phase === "roll" || phase === "head",
      clock = state.still ? 0 : t;
    const rate = 1 - Math.exp(-dt * 11);
    man.group.position.x = atStart ? 15.171 : 15.85;
    const focus = atStart ? 0.81 : 0.02;
    cam.position.set(base.x + focus, atStart ? 2.013 : 2.29, base.z + (atStart ? 5.36 : 4.779));
    cam.lookAt(base.x + focus, atStart ? 1.107 : 1.063, base.z + 0.166);
    cam.zoom = clamp(cam.aspect * (atStart ? 1.392 : 1.539), 0.46, 1.267);
    cam.updateProjectionMatrix();
    const prompt = active || phase === "stack";
    const y = atStart ? 1.617 : -2.055;
    companion.root.position.set(base.x + y, 0, base.z - (atStart ? 0.12 : 1.286));
    companion.root.rotation.y = atStart ? -0.38 : 0.544;
    companion.root.scale.setScalar(0.819);
    companion.update(dt, clock, {
      wave: atStart || end ? 1 : 0.18,
      look: prompt ? -0.26 : 0,
      nod: Math.sin(t * 2.1),
    });
    ball.visible = atStart || end;
    if (atStart) companion.p.ArmR.rotation.x = -1.32;
    man.dress(look);
    arms.visible = (atStart && saved) || dressed || end;
    const big = phase === "roll";
    // A pass through the loop, a small drop, then the fringe settles.
    const pull = dressed ? tie.fraction : 1;
    const fall = end ? smooth(0, 0.575, age) : atStart ? 1 : 0;
    drape(pull, fall, clock);
    glove.visible = dressed && (tie.held || tie.latched);
    if (glove.visible) {
      fringe.getWorldPosition(pos);
      glove.position.copy(arms.worldToLocal(pos));
      glove.position.z += 0.116;
    }
    const bodySize = big ? 0.228 + size * 0.772 : atStart && !saved ? 0.79 : 1;
    body.scale.setScalar(bodySize);
    const dx = big ? shift : phase === "centre" ? shift * (1 - smooth(0, 0.41, age)) : 0;
    body.position.set(dx, 0.606 * bodySize, big ? 0.51 * (1 - size) : 0);
    body.rotation.z = big ? -travel : 0;
    footprint.position.x = dx;
    footprint.scale.setScalar(1.34 * bodySize);
    if (phase === "centre" && age > 0.411) step("head");
    head.visible = !big && phase !== "centre";
    headShadow.visible = phase === "head" || phase === "stack" || phase === "raise";
    const scale = phase === "head" ? 0.32 + 0.68 * size : atStart && !saved ? 0.69 : 1;
    if (atStart && !saved) {
      head.position.set(-0.766, 0.284, 0.693);
    } else if (phase === "head") {
      head.position.set(shift, 0.465 * scale, 1.26);
    } else if (phase === "stack") {
      aim.set(shift > 0.1 ? 1.113 : -1.113, 0.471, 0.66);
      head.position.lerp(lift || aim, rate);
    } else if (phase === "raise") {
      const n = smooth(0, 0.58, age);
      head.position.copy(src).lerp(aim.set(0, 1.65, 0), n);
      head.position.y += 0.518 * Math.sin(Math.PI * n);
      if (n === 1) {
        step("dress");
        audio.cue("bell");
      }
    } else head.position.set(0, 1.652, 0);
    head.scale.setScalar(scale);
    head.rotation.z = phase === "head" ? -travel : 0;
    headShadow.position.set(head.position.x, 0.031, head.position.z);
    headShadow.scale.setScalar(0.89 * scale);
    const moving = big ? body : head;
    crumbs.forEach((p, i) => {
      p.visible = !state.still && powder > 0;
      if (!p.visible) return;
      const a = (0.26 - powder) * 3.845;
      p.position.set(
        moving.position.x + 0.612 * a * Math.cos(i * 1.26),
        0.087 + (i % 5) * a * (1 - a) * 0.41,
        moving.position.z + 0.484 * a * Math.sin(i * 1.26),
      );
      p.scale.setScalar(1 - a * 0.68);
    });
    const title = "雪人空地|Snow meadow";
    if (atStart) {
      deck.mark(
        "build",
        [base.x, saved ? 2.227 : 0.98, base.z],
        saved ? "重堆雪人|Rebuild" : "堆个雪人|Snow friend",
        { mesh: man.group, radius: 83 },
      );
      deck.mark("duo", [base.x + y, 1.65, base.z], "来打雪仗|Snowball fight", {
        mesh: companion.actor,
        radius: 67,
        style: "goal",
      });
      say({ title, hint: "多多　这里的雪又松又厚，来玩呀！|Duoduo   Fresh powder! Come play!" });
      return;
    }
    if (active)
      deck.mark("ball", moving, big ? "滚大雪球|Body" : "滚小雪球|Head", {
        mesh: moving,
        radius: 98,
        style: "spot",
      });
    if (phase === "stack") {
      deck.mark("small", head, "抱起来|Lift", { mesh: head, radius: 66, style: lift ? "clear" : "goal" });
      pos.copy(base);
      pos.y += 1.377;
      deck.mark("lower", pos, "搭在这里|Place here", { mesh: body, radius: 78, style: "spot" });
    }
    if (dressed) {
      deck.mark("cap", [base.x, 2.377, base.z], hats[look.hat], {
        radius: 49,
        mesh: man.hats[look.hat],
        oy: -25,
      });
      tie.mark(fringe, loop, "系好围巾|Tie scarf", "围巾扣|Scarf loop", tail);
      deck.mark("scarf", [base.x - 0.325, 1.234, base.z + 0.28], "换围巾|Scarf", { style: "clear", radius: 32 });
    }
    say({
      title,
      back: "回空地|Meadow",
      hint: end
        ? "围巾系好啦，下次路过还会看见它|Your snow friend will stay in the village"
        : dressed
          ? "点帽子换款式，把左边的穗子拉到右边打结|Tap to change hats. Pull the fringe across to the right"
          : phase === "stack" || phase === "raise"
            ? "把小雪球抱到大雪球上方|Lift the head onto the body"
            : big || phase === "centre"
              ? "在雪地上左右滚，雪球会慢慢变大|Roll from side to side to grow the snowball"
              : "还差小脑袋，再滚一个|Roll a smaller ball for the head",
      actions: dressed
        ? [...threads.map(([name, c], i) => ["colour" + i, name, i === look.colour, c])]
        : end
          ? [
              ["fight", "找多多打雪仗|Snowball fight"],
              ["close", "回村|Return", true],
            ]
          : [],
    });
  }
  function command(id) {
    if (id === "back" && phase !== "welcome") {
      if (phase === "done") return false;
      step("welcome");
      return true;
    }
    if (id.startsWith("colour")) {
      look.colour = +id.at(-1);
      audio.cue("weave");
    }
    if (id === "fight") action("fight");
  }
  return { frame, touch, command, hideLocal: 8, meadow: true, hideDogs: true };
}
