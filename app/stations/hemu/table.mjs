import * as T from "three";
import { meshIn } from "./art.mjs";
import { glowTexture } from "./weather.mjs";
import { steam } from "./inn.mjs";
import { mitten } from "./figures.mjs";
import { clamp, mix, smooth } from "./valley.mjs";

export function prop(root, kit, name, x, y, z, s = 1) {
  const model = kit.parts[name].clone();
  model.position.set(x, y, z);
  model.scale.setScalar(s);
  model.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  root.add(model);
  return model;
}

export function contact(root, x, y, z, w, d) {
  const m = meshIn(
    root,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: glowTexture(),
      color: 0x220f14,
      opacity: 0.78,
      transparent: true,
      depthWrite: false,
    }),
    x,
    y,
    z,
    false,
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

// Milk is a surface in a flared cup. Include the actual stream, so only a
// tilted pot can fill it and a short touch cannot complete a serving.
export const pourRange = [0.66, 0.956];
export function poured(level, dt, tilt) {
  return clamp(level + dt * 0.476 * smooth(0.3, 0.64, tilt), 0, 1);
}
export function cupOutcome(level) {
  return level > pourRange[1] ? "spill" : level >= pourRange[0] ? "full" : "low";
}
export function teaTable({ root, kit, audio, deck, say, hearth }, finish) {
  const session = hearth.session;
  const pot = prop(root, kit, "Teapot", 0, 0.834, 0.015);
  const shade = contact(root, 0, 0.838, 0.015, 0.669, 0.63);
  const cups = [-1, 1].map((s) => {
    const model = prop(root, kit, "Bowl", s * 0.616, 0.819, -0.445);
    const tea = meshIn(
      model,
      new T.CircleGeometry(1, 40),
      new T.MeshStandardMaterial({ color: 0xda9952, roughness: 0.27 }),
      0,
      0.041,
      0,
      false,
    );
    tea.rotation.x = -Math.PI / 2;
    const gold = new T.MeshBasicMaterial({ color: 0xffbf3a });
    const ring = meshIn(model, new T.TorusGeometry(0.162, 0.006, 7, 36), gold, 0, 0.133, 0, false);
    ring.rotation.x = Math.PI / 2;
    const foam = meshIn(
      model,
      new T.TorusGeometry(1, 0.026, 6, 36),
      new T.MeshBasicMaterial({ color: 0xffdd92 }),
      0,
      0,
      0,
      false,
    );
    foam.rotation.x = Math.PI / 2;
    const mist = steam(model, [new T.Vector3(0, 0.176, 0)]);
    const foot = contact(root, s * 0.616, 0.823, -0.445, 0.56, 0.51);
    return { model, tea, foam, ring, mist, foot, s, level: 0, ready: false, placed: false };
  });
  const glove = mitten(root, kit, [1, -0.36, 1], 0, 0.67);
  const stream = meshIn(
    root,
    new T.CylinderGeometry(0.012, 0.022, 1, 12),
    new T.MeshStandardMaterial({ color: 0xe2aa69 }),
    0,
    0,
    0,
    false,
  );
  const steamAtSpout = steam(pot, [new T.Vector3(0.378, 0.273, 0)]);
  const start = new T.Vector3(),
    end = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3();
  const rest = pot.position.clone(),
    goal = new T.Vector3();
  let side = -1,
    tilt = 0,
    rotation = 0,
    moving = false,
    point = null,
    serving = -1,
    age = 0,
    hint = "",
    last = -1,
    sound = 0;
  function reset() {
    side = serving = last = -1;
    moving = false;
    age = tilt = rotation = 0;
    hint = "";
    point = null;
    session.drink = [0, 0];
    for (const c of cups) {
      c.level = 0;
      c.ready = false;
      c.placed = false;
    }
  }
  function release() {
    if (side >= 0) {
      const c = cups[side];
      const verdict = cupOutcome(c.level);
      if (verdict === "full") {
        c.ready = true;
        audio.cue("bell");
        hint = "";
      } else if (verdict === "spill") {
        c.level = 0;
        hint = "茶满出来啦，这碗再试一次|Too full. Refill just this bowl.";
      } else if (c.level > 0.005) hint = "茶面还没到金圈，继续倒|Keep pouring to the gold rim";
      else hint = "把壶移到碗上方，按住倒茶|Hold the pot over a bowl";
    }
    moving = false;
    side = -1;
    point = null;
    if (cups.every((c) => c.ready)) {
      session.view = "serve";
      hint = "";
    }
  }
  function serve(i) {
    if (cups[i].placed) return;
    cups[i].placed = true;
    audio.cue("tea");
    if (cups.every((c) => c.placed)) {
      serving = i;
      age = 0;
      hint = "";
    } else
      hint = i
        ? "小禾　再给林叔递一碗吧。|Xiaohe   A bowl for Lin, too!"
        : "林叔　再给小禾递一碗吧。|Lin   One more for Xiaohe!";
  }
  function select(e) {
    let i = Number((e.over || e.name || "").replace("cup", ""));
    if (!e.over?.startsWith("cup") && !(e.tap && e.name?.startsWith("cup"))) {
      i = cups.findIndex((c) => {
        const p = deck.project(c.model);
        return Math.hypot(p.x - e.x, p.y - e.y) < clamp(e.width * 0.119, 49, 96);
      });
    }
    if (!cups[i] || cups[i].ready) i = -1;
    if (i !== side && side !== -1) {
      const c = cups[side];
      if (cupOutcome(c.level) === "full") {
        c.ready = true;
        audio.cue("bell");
      } else if (cupOutcome(c.level) === "spill") {
        c.level = 0;
        hint = "有些满了，重新倒|Try again";
      }
    }
    side = i;
    if (i >= 0) last = i;
  }
  function touch(e) {
    if (serving >= 0) return;
    if (session.view === "serve") {
      if (e.type === "start" && e.name?.startsWith("cup")) last = +e.name[3];
      if (!e.name?.startsWith("cup")) return;
      if (e.type === "move") point = deck.through(e, "y", 1.064);
      if (e.type === "end") {
        if (e.tap || e.over === "guest" + last || (e.startY - e.y > 37 && e.over !== "guest" + (1 - last)))
          serve(last);
        else hint = "把茶碗往对面客人手边推|Slide the cup to a guest";
      }
      if (e.type === "cancel" || e.type === "end") point = null;
      return;
    }
    if (e.type === "start" && (e.name === "pot" || e.name?.startsWith("cup"))) {
      moving = true;
      hint = "";
    }
    if (!moving) return;
    if (e.type === "start" || e.type === "move") {
      point = deck.through(e, "y", 0.99);
      select(e);
    }
    if (e.type === "end" || e.type === "cancel") release();
  }
  function frame(dt, t, active) {
    const taking = session.view === "serve";
    const ready = cups.filter((c) => c.ready).length;
    const k = 1 - Math.exp(-dt * 12);
    if (!active && moving) release();
    const selected = side >= 0 ? cups[side] : null;
    const raised = selected && moving;
    if (raised) {
      rotation = mix(rotation, selected.s < 0 ? Math.PI : 0, k);
      goal.set(0.158 * selected.s, 1.282, -0.445);
      if (pot.position.distanceTo(goal) < 0.08 && Math.abs(Math.sin(rotation)) < 0.19) {
        tilt = mix(tilt, 0.79, k);
        selected.level = poured(selected.level, dt, tilt);
        sound -= dt;
        if (sound < 0) {
          audio.cue("pour");
          sound = 0.33;
        }
      }
    } else {
      tilt = mix(tilt, 0, k);
      if (moving && point) goal.set(clamp(point.x, -0.7, 0.7), 1.207, clamp(point.z, -0.89, 0.159));
      else goal.copy(rest);
    }
    if (!moving) rotation = mix(rotation, 0, k);
    pot.position.lerp(goal, k);
    pot.rotation.set(0, rotation, -tilt, "YXZ");
    shade.position.x = pot.position.x;
    shade.position.z = pot.position.z;
    shade.material.opacity = clamp(1 - (pot.position.y - 0.833) * 1.6, 0.22, 0.84);
    glove.visible = active && moving && !taking;
    if (glove.visible) {
      glove.position.set(0, 0.563, 0);
      pot.localToWorld(glove.position);
      glove.position.z += 0.029;
      // The elbow stays on this side of the table as the spout turns.
      dir.set(1.18 * Math.cos(rotation), -0.375, 1.17);
      glove.quaternion.setFromUnitVectors(up, dir.normalize());
      glove.rotateY(-0.76 * Math.cos(rotation));
    }
    steamAtSpout(t, true);
    stream.visible = !!raised && tilt > 0.25;
    if (stream.visible) {
      start.set(0.382, 0.288, 0);
      pot.localToWorld(start);
      end.copy(selected.model.position);
      end.y += 0.045 + 0.14 * selected.level;
      stream.position.copy(start).lerp(end, 0.5);
      dir.subVectors(end, start);
      stream.scale.y = dir.length();
      stream.quaternion.setFromUnitVectors(up, dir.normalize());
    }
    if (serving >= 0) age += dt;
    cups.forEach((c, i) => {
      const level = c.level,
        r = 0.089 + 0.088 * Math.pow(level, 0.56);
      c.tea.visible = c.foam.visible = level > 0.002;
      c.tea.position.y = 0.043 + 0.139 * level;
      c.tea.scale.setScalar(r);
      c.foam.position.y = c.tea.position.y + 0.002;
      c.foam.scale.setScalar(r * 0.92);
      c.ring.visible = active && !c.ready;
      c.ring.material.color.setHex(level > 0.956 ? 0xff4121 : level >= 0.66 ? 0x86f3ab : 0xe3ad32);
      c.mist(t, level > 0.23);
      goal.set(c.s * 0.616, 0.819, -0.445);
      let tip = 0;
      if (taking && c.placed) goal.set(c.s * 0.651, 0.819, -1.038);
      if (serving === i || (serving === 1 - i && age > 0.26)) {
        const a = age - (serving === i ? 0 : 0.26);
        const progress = smooth(0, 0.68, a) * (1 - smooth(1.72, 2.42, a));
        tip = smooth(0.57, 1.02, a) * (1 - smooth(1.32, 1.81, a));
        session.drink[i] = progress;
        goal.set(c.s * mix(0.651, 0.663, progress), 0.819 + 0.416 * progress, -1.038 - 0.275 * progress);
        c.level = Math.min(c.level, 0.95 - 0.91 * smooth(0.78, 1.49, a));
      } else if (taking && point && last === i) {
        goal.set(clamp(point.x, -0.892, 0.892), 1.064, clamp(point.z, -1.253, -0.199));
      }
      c.model.rotation.x = -tip * 0.5;
      c.model.position.lerp(goal, k);
      c.foot.material.opacity = clamp(0.8 - (c.model.position.y - 0.82) * 3, 0, 0.8);
      if (!active || serving >= 0 || c.placed) return;
      const label = i ? "右碗|Right bowl" : "左碗|Left bowl";
      if (taking)
        deck.mark("guest" + i, [0.66 * c.s, 1.384, -1.528], i ? "给小禾|Xiaohe" : "给林叔|Lin", { oy: -74 });
      deck.mark("cup" + i, c.model, label, {
        mesh: c.model,
        style: c.ready && !taking ? "done" : side === i ? "clear" : "tag",
        oy: 37,
        radius: 56,
      });
    });
    if (!active) return;
    if (serving >= 0 && age > 2.91) {
      reset();
      finish({ tea: true });
      return;
    }
    if (!taking && !moving) deck.mark("pot", pot, "提壶|Lift", { mesh: pot, oy: -95, radius: 69 });
    if (!taking && moving && side < 0 && !point) hint = "把壶嘴对准茶碗|Move over a bowl";
    const tip =
      serving >= 0
        ? "一人一碗，过年好！|A warm bowl each. Happy New Year!"
        : hint ||
          (taking
            ? "把碗推给客人，一起喝茶|Slide a bowl toward the guests"
            : raised
              ? selected.level > 0.956
                ? "满了，松手重倒这碗|Overfull. Release to retry"
                : selected.level >= 0.66
                  ? "刚好，松手！|Just right. Release!"
                  : "茶面到金圈时松手|Release at the gold ring"
              : ready
                ? "另一碗也添上吧|Fill the other bowl"
                : "提壶拖到碗上方，或按住碗倒茶|Drag the pot over a bowl or hold the bowl");
    say({
      title: "客栈奶茶|Milk tea",
      back: "炉边|Back",
      count: taking
        ? cups.filter((c) => c.placed).length +
          " / 2　递茶|" +
          cups.filter((c) => c.placed).length +
          " / 2 served"
        : ready + " / 2",
      hint: tip,
    });
  }
  return { frame, touch, reset, pot };
}
