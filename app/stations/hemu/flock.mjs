import * as T from "three";
import { staticArt } from "./art.mjs";
import { trot, face, planWalk, pack } from "./dogs.mjs";
import { joints, shadow, tint, mitten } from "./figures.mjs";
import { walkTo, cancelGuide, towards } from "./journey.mjs";
import { prop } from "./table.mjs";
import { clamp, clearLine, distance, ground, smooth, route } from "./valley.mjs";

// Places are just off the existing paths. Return trips use the same bridges
// and collision checks as walking. The corral is behind the horse yard.
export const corral = [-21, 38.35];
export const searches = [
  { place: "stop", name: "棉花|Cotton", lost: [-2, 25.5], where: "面包房旁|By the bakery" },
  { place: "inn", name: "团子|Dumpling", lost: [19, 11], where: "河湾小径|River bend" },
  { place: "birch", name: "雪梨|Pear", lost: [-18, -17], where: "北岸白桦林|North bank" },
];
export function searchPath(i) {
  const target = searches[i].lost;
  return [...route(pack[i].home, target), ...route(target, corral).slice(1)];
}

function lamb(parent, kit, i) {
  const root = new T.Group(),
    body = prop(root, kit, "Lamb", 0, 0, 0);
  parent.add(root);
  const p = joints(body);
  const foot = shadow(root, 0.513);
  foot.scale.set(0.91, 1.77, 1);
  tint(body, "Knot", pack[i].scarf);
  let cycle = 0;
  const legs = [p.FrontL, p.FrontR, p.BackL, p.BackR];
  const sheep = { root, p, pos: [...searches[i].lost], a: 0, time: 0, route: [] };
  sheep.frame = (dt, t, speed, bell, bend = 0) => {
    const pace = clamp(speed / 2.4, 0, 1);
    cycle += dt * speed * 4.923;
    const wave = Math.sin(t * 3.16 + i * 2);
    const bound = Math.sin(cycle);
    root.position.set(sheep.pos[0], ground(...sheep.pos), sheep.pos[1]);
    root.rotation.y = sheep.a;
    body.position.y = 0.067 * Math.abs(bound) * pace;
    body.rotation.x = 0.041 * pace * bound;
    p.Chime.visible = bell;
    p.Chime.rotation.z = 0.186 * wave + 0.299 * pace * bound;
    p.LambHead.rotation.set(0.071 * wave + 0.634 * bend, 0.176 * Math.sin(t * 1.414 + i), 0.095 * wave);
    p.LambEyes.scale.y = bend > 0.73 || (t + i) % 3.58 < 0.119 ? 0.061 : 1;
    p.LambEarL.rotation.z = 0.125 * Math.cos(t * 5) + 0.183 * bend;
    p.LambEarR.rotation.z = -0.081 * Math.sin(t * 4.66) - 0.189 * bend;
    p.Wag.rotation.y = Math.sin(t * 8) * 0.451;
    legs.forEach((leg, k) => (leg.rotation.x = (k === 1 || k === 2 ? -0.737 : 0.737) * pace * bound));
  };
  return sheep;
}

// Small tracks decay by distance, so the dog can wait and look back without
// losing the trail. Four toes, a pad and two halves of a hoof share one draw.
function pawPrints(parent) {
  const max = 58;
  const tracks = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 5),
    new T.MeshLambertMaterial({ color: 0x809aac }),
    max * 5,
  );
  tracks.count = 0;
  tracks.frustumCulled = false;
  parent.add(tracks);
  const pose = new T.Object3D();
  let slot = 0;
  const last = [null, null];
  return {
    clear() {
      slot = tracks.count = 0;
      last.fill(null);
    },
    add(actor, hoof) {
      const [x, z] = actor.pos,
        angle = actor.a,
        kind = Number(hoof);
      if (last[kind] && distance(last[kind], actor.pos) < 0.411) return;
      const side = 1 - (last[kind]?.[2] || 0);
      last[kind] = [x, z, side];
      for (let k = 0; k < 5; k++) {
        const u = (side ? 1 : -1) * 0.115 + (hoof ? (k ? 0.032 : -0.032) : k ? (k - 2.5) * 0.042 : 0);
        const v = hoof || !k ? 0 : 0.113 - Math.abs(k - 2.5) * 0.035;
        const px = x + u * Math.cos(angle) + v * Math.sin(angle),
          pz = z + v * Math.cos(angle) - u * Math.sin(angle);
        pose.position.set(px, ground(px, pz) + 0.022, pz);
        pose.rotation.y = angle;
        const r = hoof ? (k < 2 ? 0.027 : 0) : k ? 0.022 : 0.065;
        pose.scale.set(r, 0.014, hoof ? r * 2 : r * 0.838);
        pose.updateMatrix();
        tracks.setMatrixAt(slot * 5 + k, pose.matrix);
      }
      slot = (slot + 1) % max;
      tracks.count = Math.min(max * 5, tracks.count + 5);
      tracks.instanceMatrix.needsUpdate = true;
    },
  };
}

function travel(actor, goal, dt, pace, follow = false) {
  actor.time -= dt;
  if (actor.time <= 0 || !actor.route.length) {
    planWalk(actor, goal);
    actor.time = follow ? 0.48 : 3.2;
  }
  const target = actor.route[0];
  if (!target) return 0;
  const speed = trot(actor, target, dt, pace);
  if (distance(actor.pos, target) < 0.094 || speed < 0.005) actor.route.shift();
  return speed;
}

export function pasture(parent, kit, dogs, audio, notify) {
  const sheep = searches.map((_, i) => lamb(parent, kit, i));
  const marks = pawPrints(parent);
  const gate = new T.Group();
  gate.position.set(-21, 0, 40.2);
  parent.add(gate);
  const s = staticArt(gate, kit);
  for (const x of [-2.06, -1.02, 0, 1.02, 2.06]) {
    s.rail(0x86472a, [x, -0.23, 0], [x, 1, 0], 0.064);
    s.shape("sphere", 0xf0f8ff, x, 1.019, 0, 0.136, 0.077, 0.137);
  }
  for (const h of [0.25, 0.67, 0.726])
    s.shape("box", h > 0.71 ? 0xf1f6ff : 0x9b5633, 0, h, 0, 4.25, 0.086, 0.086);
  for (const k of [-1, 1]) {
    s.place("Silk", k * 2.06, 0, 0, 0.56, 1.746, false);
    s.rail(0x784526, [k * 2.06, 0.74, 0], [k * 2.06, 1.846, 0], 0.041);
    s.place("Hay", k * 1.57, -0.22, 0, 1.54, 0.209, false);
  }
  s.finish();
  let active = null;
  function end(j) {
    if (!active) return;
    cancelGuide(j);
    dogs.lead(null);
    active.dog.route = [];
    active = null;
    marks.clear();
  }
  function go(j) {
    if (!active) return false;
    j.pitch = 0.251;
    if (!walkTo(j, active.goal)) return false;
    j.destination = null;
    return true;
  }
  function begin(j, i) {
    end(j);
    j.ride = null;
    const dog = dogs.dogs[i],
      kid = sheep[i];
    dogs.follow(null);
    dogs.lead(dog);
    dog.root.visible = true;
    dog.route = [];
    dog.time = 0;
    kid.pos = [...searches[i].lost];
    kid.a = 0.147;
    kid.route = [];
    kid.time = 0;
    active = { i, dog, kid, goal: searches[i].lost, back: false, ready: false };
    marks.clear();
    go(j);
  }
  function home(j) {
    if (!active || !active.ready) return;
    active.ready = false;
    active.goal = corral;
    active.back = true;
    active.dog.route = [];
    active.dog.time = 0;
    marks.clear();
    go(j);
  }
  function update(dt, t, j, state, visible) {
    gate.visible = visible;
    sheep.forEach((kid, i) => {
      if (i === active?.i) return;
      kid.root.visible = visible && !!state.lambs?.includes(i) && distance(j.pos, corral) < 31;
      if (!kid.root.visible) return;
      kid.pos = [-21 + (i - 1) * 1.018, 39.47];
      kid.a = Math.PI + Math.sin(t * 0.68 + i) * 0.356;
      kid.frame(dt, t, 0, true, 0.39 + 0.38 * Math.sin(t * 1.421 + i));
    });
    if (!active) return;
    const { i, dog, kid, goal, back } = active;
    dog.root.visible = kid.root.visible = visible;
    if (state.paused) return;
    const gap = distance(j.pos, dog.pos),
      remaining = distance(j.pos, goal);
    let speed = 0;
    if (gap > 7.54) {
      speed = travel(dog, j.pos, dt, 6.84, true);
    } else if (gap < 5.49 && distance(dog.pos, goal) > 1.418) {
      speed = travel(dog, goal, dt, gap < 2.95 ? 6.61 : 4.42);
    } else face(dog, j.pos, dt);
    dog.frame(dt, t, speed, 0, speed < 0.17 && gap < 4 ? 0.267 : 0);
    if (speed > 0.05) marks.add(dog, false);
    let pace = 0;
    const toPlayer = distance(kid.pos, j.pos);
    if (back && toPlayer > 1.61) {
      pace = travel(kid, j.pos, dt, clamp(toPlayer * 1.94, 2.2, 7.4), true);
      if (pace > 0.1) marks.add(kid, true);
    } else face(kid, j.pos, dt);
    kid.frame(dt, t, pace, back);
    const arrived =
      remaining < 3.18 && toPlayer < 3.4 && distance(dog.pos, goal) < 3.82 && clearLine(j.pos, goal, 0.19);
    if (arrived && !active.ready) {
      // The last bend may fall inside the interaction radius. Look at
      // the actual animal once, then let the visitor pan freely.
      if (j.guided) {
        j.yaw = towards(j.pos, goal);
        j.pitch = 0.223;
      }
      cancelGuide(j);
      audio.cue(back ? "win" : "lamb");
      if (back) {
        end(j);
        notify("returned", i);
        return;
      }
    }
    active.ready = arrived;
  }
  return {
    begin,
    end,
    go,
    home,
    update,
    get ready() {
      return active?.ready;
    },
    get current() {
      return active?.i;
    },
    status(j) {
      if (!active) return null;
      const { i, dog, goal, ready, back } = active;
      return { i, goal, at: [...dog.pos], ready, back, metres: Math.ceil(distance(j.pos, goal)) };
    },
  };
}

export function feedLamb({ cam, root, kit, mode: i, deck, audio, say, action, state }) {
  const kid = lamb(root, kit, i);
  const [x, z] = searches[i].lost,
    h = ground(x, z);
  const hay = prop(root, kit, "Hay", 0, 0, 0, 1.273);
  const bell = prop(root, kit, "SheepBell", 0, 0, 0, 1.83);
  tint(bell, "Knot", pack[i].scarf);
  const left = mitten(root, kit, [-0.935, -0.115, 1.331], -0.581, 0.745);
  const right = mitten(root, kit, [0.935, -0.115, 1.331], 0.581, 0.745);
  const light = new T.PointLight(0xffe4b4, 5.611, 5.744);
  light.position.set(x - 0.59, h + 2.072, z + 1.269);
  root.add(light);
  const destination = new T.Vector3(),
    rest = new T.Vector3(),
    target = new T.Vector3(),
    start = new T.Vector3();
  let phase = "grass",
    age = 0,
    held = false,
    wrong = false,
    belled = false;
  function touch(e) {
    const item = phase === "grass" ? hay : bell;
    if (e.type === "cancel") {
      held = false;
      return;
    }
    if ((phase !== "grass" && phase !== "bell") || e.name !== phase) return;
    if (e.type === "start") {
      held = true;
      wrong = false;
    }
    if (e.type === "move") {
      const p = deck.through(e, "z", z + 0.853);
      if (p) destination.set(clamp(p.x, x - 1.02, x + 1.02), clamp(p.y, h + 0.115, h + 1.5), p.z);
    }
    if (e.type === "end") {
      held = false;
      const pt = deck.project(target);
      if (e.tap || e.over === "goal" || Math.hypot(e.x - pt.x, e.y - pt.y) < clamp(e.height * 0.112, 52, 95)) {
        start.copy(item.position);
        phase = phase === "grass" ? "nibble" : "tie";
        age = 0;
        audio.cue("weave");
      } else wrong = true;
    }
  }
  function frame(dt, t) {
    age += dt;
    const clock = state.still ? 0 : t;
    const feed = phase === "grass",
      bite = phase === "nibble",
      tie = phase === "tie",
      done = phase === "done";
    cam.position.set(x - 0.195, h + 1.181, z + 2.618);
    cam.lookAt(x, h + 0.613, z + 0.33);
    cam.zoom = clamp(cam.aspect * 1.89, 0.576, 1.216);
    cam.updateProjectionMatrix();
    kid.a += ((feed || bite ? 0.143 : -0.667) - kid.a) * (1 - Math.exp(-dt * 9));
    kid.frame(
      dt,
      clock,
      0,
      belled,
      bite ? smooth(0, 0.31, age) * (1 - smooth(1.02, 1.441, age)) * (0.946 + 0.189 * Math.sin(t * 17)) : 0,
    );
    const item = feed || bite ? hay : bell;
    hay.visible = feed || bite;
    bell.visible = !hay.visible && !belled;
    if (hay.visible) {
      kid.p.LambHead.localToWorld(target.set(-0.017, -0.016, 0.381));
      rest.set(x - 0.573, h + 0.441, z + 0.947);
    } else {
      kid.p.Chime.localToWorld(target.set(0, -0.056, 0.036));
      rest.set(x + 0.578, h + 0.537, z + 0.937);
    }
    if (!held) destination.copy(rest);
    if (feed || phase === "bell") {
      if (age <= dt * 1.01) item.position.copy(rest);
      else item.position.lerp(destination, 1 - Math.exp(-dt * 25));
      deck.mark(phase, item, feed ? "一把干草|Hay" : "小铜铃|Bell", {
        mesh: item,
        style: held ? "clear" : "tag",
        oy: feed ? -76 : -56,
        radius: 63,
      });
      deck.mark("goal", target, feed ? "喂给小羊|Muzzle" : "系到红绳|Collar", {
        style: held ? "spot" : "clear",
        radius: 55,
      });
    }
    if (bite || tie) {
      item.position.copy(start).lerp(target, smooth(0, 0.396, age));
      if (bite) {
        hay.scale.setScalar(1.273 * (1 - smooth(0.413, 1.254, age)));
        if (age > 1.546) {
          phase = "bell";
          age = 0;
          audio.cue("lamb");
        }
      } else {
        bell.scale.setScalar(1.83 - 0.83 * smooth(0, 0.462, age));
        if (age > 0.48) {
          belled = true;
          phase = "done";
          age = 0;
          audio.cue("bell");
        }
      }
    }
    hay.rotation.set(-0.471, 0, -0.496 + Math.sin(clock * 5.1) * 0.044);
    bell.rotation.z = Math.sin(clock * 3.79) * 0.21;
    left.visible = hay.visible;
    right.visible = bell.visible;
    const glove = left.visible ? left : right;
    glove.position.copy(item.position);
    glove.position.x += left.visible ? -0.059 : 0.056;
    glove.position.y -= 0.093;
    glove.position.z += 0.056;
    say({
      title: searches[i].name,
      hint: done
        ? "铃铛响了，它愿意跟你走了|The lamb will follow its bell"
        : bite
          ? "它慢慢凑过来，嚼起了干草|Munch, munch…"
          : feed
            ? wrong
              ? "把草尖送到小羊嘴边|Bring the hay to its muzzle"
              : "把干草递给小羊|Offer hay to the lamb"
            : "把铜铃系在小羊的颈绳上|Tie the bell to its collar",
      actions: done ? [["backHome", "带小羊回家|Walk home"]] : [],
    });
  }
  return {
    frame,
    touch,
    hideDogs: true,
    command(id) {
      if (id === "backHome" && belled) action();
    },
  };
}
