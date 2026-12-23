import * as T from "three";
import { joints, shadow, tint, mitten } from "./figures.mjs";
import { ground, clearLine, distance, mix, clamp, step, route, smooth } from "./valley.mjs";
import { turn } from "./journey.mjs";
import { meshIn } from "./art.mjs";

export const pack = [
  { name: "奶盖|Milkcap", coat: 0xffe9c6, scarf: 0xc62e27, home: [-1.9, 42.28], size: 1.03 },
  { name: "松塔|Pinecone", coat: 0x534e53, scarf: 0xe29633, home: [29.1, 19.85], size: 1.09 },
  { name: "杏仁|Almond", coat: 0xae592b, scarf: 0x156066, home: [-30, -25], size: 0.94 },
];

function dogModel(parent, kit, config, i) {
  const body = kit.parts.Shepherd.clone();
  tint(body, "DogCoat", config.coat);
  tint(body, "DogScarf", config.scarf);
  const p = joints(body);
  const root = new T.Group();
  root.name = "HemuCompanion" + i;
  root.add(body);
  parent.add(root);
  const shade = shadow(root, 0.92);
  shade.scale.set(0.798, 1.812, 1);
  shade.material.opacity = 0.76;
  shade.position.z = 0.05;
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  root.scale.setScalar(config.size);
  let cycle = 0;
  const dog = {
    body,
    root,
    p,
    i,
    pos: [...config.home],
    a: 0.64,
    home: config.home,
    route: [],
    time: 0,
    tail: 0,
  };
  dog.frame = (dt, t, speed, pat = 0, dive = 0) => {
    const moving = Math.min(1, speed / 2.3);
    cycle += dt * speed * 3.87;
    const stride = Math.sin(cycle) * moving;
    const bob = (1 - Math.cos(cycle * 2)) * 0.041 * moving;
    dog.tail = Math.max(0, dog.tail - dt);
    const happy = pat || dog.tail > 0;
    root.position.set(dog.pos[0], ground(...dog.pos), dog.pos[1]);
    const [x, z] = dog.pos,
      dx = Math.sin(dog.a) * 0.418,
      dz = Math.cos(dog.a) * 0.418;
    const incline = Math.atan2(ground(x - dx, z - dz) - ground(x + dx, z + dz), 0.836);
    const cross = Math.atan2(ground(x + dz, z - dx) - ground(x - dz, z + dx), 0.836);
    root.rotation.set(clamp(incline, -0.563, 0.563), dog.a, clamp(cross, -0.187, 0.187), "YXZ");
    body.position.y = bob - dive * 0.08;
    body.rotation.x = dive * 0.23 + moving * 0.03 * Math.cos(cycle);
    p.Plume.rotation.set(
      0.03 + 0.08 * Math.cos(t * 2.57),
      0.51 * Math.sin(t * (happy ? 12 : 4.7)),
      0.15 * Math.sin(t * 5),
    );
    p.Snout.rotation.set(
      0.042 * Math.sin(t * 1.74) - pat * 0.21 + dive * 0.89,
      Math.sin(t * 1.79 + i) * 0.17,
      pat * Math.cos(6 * t) * 0.132 + 0.055 * Math.sin(t * 2.5),
    );
    p.Blink.scale.y = pat > 0.26 || (t + i * 2.5) % 3.95 < 0.13 ? 0.065 : 1;
    p.Tongue.scale.y = dive > 0.55 ? 0.1 : 1 + 0.21 * Math.sin(t * 8.45);
    for (const [s, side] of [
      [-1, "L"],
      [1, "R"],
    ]) {
      p["Ear" + side].rotation.z = -s * (0.29 + pat * 0.62 + Math.sin(t * 3.2 + s) * 0.08);
      p["Ear" + side].rotation.x = 0.12 + Math.sin(t * 11) * moving * 0.22;
      const phase = cycle + (s < 0 ? 0 : Math.PI);
      p["Chest" + side].rotation.x = -s * stride * 0.67 - 0.27 * dive;
      p["Chest" + side + "Paw"].rotation.x = Math.max(0, Math.cos(phase)) * 0.81 * moving;
      p["Haunch" + side].rotation.x = s * stride * 0.61;
      p["Haunch" + side + "Paw"].rotation.x = -Math.max(0, -Math.cos(phase)) * 0.87 * moving;
    }
  };
  return dog;
}

export function trot(dog, to, dt, speed) {
  const d = distance(to, dog.pos);
  if (d < 0.038) return 0;
  const k = Math.min(d, speed * dt) / d;
  const dx = (to[0] - dog.pos[0]) * k,
    dz = (to[1] - dog.pos[1]) * k;
  dog.a += turn(dog.a, Math.atan2(dx, dz)) * Math.min(1, dt * 12);
  const pos = step(dog.pos, dx, dz);
  const delta = distance(pos, dog.pos);
  dog.pos = pos;
  return delta / dt;
}
export function face(dog, target, dt) {
  const a = Math.atan2(target[0] - dog.pos[0], target[1] - dog.pos[1]);
  dog.a += turn(dog.a, a) * Math.min(1, dt * 6.8);
}
export function planWalk(dog, to) {
  dog.route = clearLine(dog.pos, to) ? [to] : route(dog.pos, to).slice(1);
}

export function villageDogs(root, kit) {
  const dogs = pack.map((c, i) => dogModel(root, kit, c, i));
  let companion = null,
    playing = null,
    leader = null;
  const walk = (dt, t, j, show) => {
    for (const d of dogs) {
      if (d === playing || d === leader) continue;
      const follower = d === companion;
      const to = follower ? j.pos : d.home;
      const gap = distance(d.pos, to);
      d.root.visible = show && distance(d.pos, j.pos) < 43;
      if (!d.root.visible && !follower) continue;
      d.time -= dt;
      let speed = 0;
      if (follower || gap > 2.2) {
        if (gap > (follower ? (j.ride ? 2.65 : 1.73) : 0.15)) {
          if (d.time < 0 || !d.route.length) {
            planWalk(d, to);
            d.time = 0.45;
          }
        } else d.route = [];
      } else if (distance(d.pos, j.pos) < 3.24) {
        d.route = [];
        face(d, j.pos, dt);
      } else if (d.time < 0) {
        const pt = [to[0] + 1.16 * Math.sin(t * 0.73 + d.i), to[1] + 0.69 * Math.cos(t * 0.85)];
        if (clearLine(d.pos, pt)) d.route = [pt];
        d.time = 3.1 + d.i;
      }
      if (d.route.length) {
        speed = trot(d, d.route[0], dt, follower ? clamp(gap * 1.75, 2.1, 11) : 1.46);
        if (distance(d.pos, d.route[0]) < 0.1 || !speed) d.route.shift();
      } else face(d, j.pos, dt);
      if (d.root.visible) d.frame(dt, t, speed);
    }
  };
  return {
    dogs,
    walk,
    near(j, reach = 4.9) {
      return dogs.find((d) => distance(d.pos, j.pos) < reach && clearLine(d.pos, j.pos, 0.13))?.i;
    },
    hit(ray, j) {
      return dogs.find(
        (d) =>
          d.root.visible &&
          distance(d.pos, j.pos) < 8 &&
          clearLine(d.pos, j.pos, 0.13) &&
          ray.intersectObject(d.body, true).length,
      )?.i;
    },
    get companion() {
      return companion?.i;
    },
    focus(dog) {
      playing = dog;
    },
    lead(dog) {
      leader = dog;
    },
    follow(dog) {
      if (companion) companion.route = [];
      companion = dog;
    },
    jump() {
      for (const d of dogs) {
        d.pos = [...d.home];
        d.route = [];
      }
      companion = null;
    },
  };
}

// Find a clear strip in the actual village, long enough for a return run.
// A dog's lane is never allowed to cross a fence or frozen river bank.
export function playLane(origin) {
  let best = -Infinity,
    result;
  for (let i = 0; i < 16; i++) {
    const a = ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 8;
    const vec = (x, z) => [
      origin[0] + Math.cos(a) * x + Math.sin(a) * z,
      origin[1] - Math.sin(a) * x + Math.cos(a) * z,
    ];
    let reach = 0;
    if (!clearLine(origin, vec(0, 3.55), 0.14)) continue;
    for (let k = 1; k <= 7; k++) {
      if (![-1, 0, 1].every((x) => clearLine(origin, vec(x * 0.13 * k, -k)))) break;
      reach = k;
    }
    // Prefer traversing the hillside, so the player's eye never sits under the slope.
    const h = ground(...origin);
    const score =
      reach - 0.82 * Math.abs(ground(...vec(0, 3.45)) - h) - 0.51 * Math.abs(ground(...vec(0, -reach)) - h);
    if (reach && score > best) {
      best = score;
      result = { vec, reach, a };
    }
  }
  return result;
}

export function playDog({ cam, deck, mode, dogs, root, kit, audio, say, action, book, save }) {
  const d = dogs.dogs[mode];
  dogs.focus(d);
  d.root.visible = true;
  d.route = [];
  const config = pack[d.i];
  let lane = playLane(d.pos);
  if (!lane) {
    d.pos = [...config.home];
    lane = playLane(d.pos);
  }
  const home = d.pos;
  const { vec, reach, a } = lane;
  const eye = vec(0.18, 3.45),
    rest = vec(0.65, 0.61);
  const pos = (xy, h) => [xy[0], h + ground(...xy), xy[1]];
  const ball = new T.Group();
  const yarn = new T.MeshStandardMaterial({ color: 0xe22e22, roughness: 0.71 });
  const braid = new T.MeshStandardMaterial({ color: 0xffce71 });
  root.add(ball);
  meshIn(ball, new T.SphereGeometry(0.156, 24, 17), yarn);
  for (let i = -1; i <= 1; i++) {
    const hoop = meshIn(ball, new T.TorusGeometry(0.156, 0.009, 6, 26), braid);
    hoop.rotation.set(0.74 * i, 0.34 * i, 0);
  }
  const paw = mitten(root, kit, [1, 0.54, 0.715], 2.534);
  paw.rotateOnWorldAxis(new T.Vector3(0, 1, 0), a);
  const fill = new T.PointLight(0xffedd3, 7.2, 5);
  fill.position.set(...pos(vec(-0.9, 1.68), 2.62));
  root.add(fill);
  let viewRun = 0,
    phase = "idle",
    time = 0,
    pat = 0,
    aim = 0,
    strength = 0,
    target,
    miss = false;
  const point = new T.Vector3();
  const update = (state) => {
    phase = state;
    time = 0;
  };
  function greet() {
    d.tail = 2.4;
    audio.cue("woof");
    if (!book.dogs.includes(mode)) save(null, { dogs: [...book.dogs, mode] });
  }
  function toss() {
    for (let k = 0; k < 4; k++) {
      target = vec(aim * reach * 0.13, -(reach - 0.32) * strength);
      if (clearLine(home, target)) break;
      aim *= 0.35;
      strength *= 0.76;
    }
    update("fly");
    audio.cue("throw");
  }
  return {
    frame(dt, t) {
      time += dt;
      let speed = 0,
        dive = 0;
      const run = phase === "fly" || phase === "catch" || phase === "return";
      const narrow = cam.aspect < 0.74;
      viewRun = mix(viewRun, run ? 1 : 0, 1 - Math.exp(-dt * 5));
      const look = vec(0, -reach * 0.22 * viewRun);
      cam.position.set(eye[0], Math.max(ground(...eye) + 0.977, ground(...home) + 1.42) + viewRun * 0.73, eye[1]);
      cam.lookAt(...pos(look, 0.64));
      cam.zoom = narrow ? Math.min(1.045, cam.aspect * 2.31) : 1.235;
      cam.updateProjectionMatrix();
      const reached = phase === "return" && distance(d.pos, home) < 0.12;
      if (phase === "fly") {
        const k = clamp(time / 0.86, 0, 1);
        const end = pos(target, 0.163);
        const from = pos(rest, 0.25);
        ball.position.set(
          mix(from[0], end[0], k),
          mix(from[1], end[1], k) + Math.sin(k * Math.PI) * 1.57,
          mix(from[2], end[2], k),
        );
        if (time > 0.12) speed = trot(d, target, dt, 5.16);
        if (k === 1 && distance(d.pos, target) < 0.2) update("catch");
      } else if (phase === "catch") {
        dive = Math.sin(clamp(time / 0.52, 0, 1) * Math.PI);
        if (time > 0.52) {
          update("return");
          audio.cue("bell");
        }
      } else if (phase === "return") {
        speed = trot(d, home, dt, 5.17);
        if (reached) {
          update("drop");
          greet();
        }
      } else {
        face(d, eye, dt);
        ball.position.set(...pos(rest, 0.168));
        if (phase === "aim")
          ball.position.set(...pos(vec(0.54 + aim * 0.59, 0.54 - strength * 0.4), 0.225 + strength * 0.68));
      }
      ball.rotation.x += dt * (run ? 8 : 0);
      pat = mix(pat, phase === "pet" ? 1 : 0, 1 - Math.exp(-dt * 8));
      if (phase === "pet" && !deck.held && time > 1.19) update("idle");
      d.frame(dt, t, speed, pat, dive);
      if (phase === "return" || (phase === "catch" && time > 0.23) || phase === "drop") {
        point.set(0, 0.046, 0.499);
        d.p.Snout.localToWorld(point);
        ball.position.copy(point);
        if (phase === "drop") {
          const k = clamp(time / 0.51, 0, 1);
          ball.position.lerp(point.set(...pos(rest, 0.164)), k);
          ball.position.y += 0.17 * Math.sin(k * Math.PI);
          if (k === 1) update("idle");
        }
      }
      paw.visible = pat > 0.02;
      if (paw.visible) {
        const x = deck.held
          ? clamp((deck.held.x / deck.width - 0.5) * 1.31, -0.153, 0.174)
          : Math.sin(t * 7) * 0.112;
        point.set(x + 0.068, 0.558 + 0.271 * (1 - pat) - x * x * 0.75, 0.176);
        d.p.Snout.localToWorld(point);
        paw.position.copy(point);
      }
      if (!run && phase !== "drop") {
        point.set(0, 0.39, 0.16);
        d.p.Snout.localToWorld(point);
        deck.mark("pet", point, "摸摸头|Pet", {
          mesh: d.body,
          style: pat > 0.1 ? "clear" : "tag",
          radius: 75,
          oy: -64,
        });
        deck.mark("ball", ball, "抛球|Fetch", { mesh: ball, oy: 37, radius: 49 });
      }
      const follow = dogs.companion === mode;
      say({
        title: config.name,
        back: "回村|Back",
        hint:
          phase === "pet"
            ? "它眯起眼睛，把头靠了过来|A contented nuzzle"
            : run
              ? phase === "return"
                ? "叼回来啦！|Here comes the ball!"
                : "追着毛线球跑远了|Off after the ball!"
              : phase === "aim"
                ? "向远处划，松手抛球|Swipe up, release to throw"
                : phase === "drop"
                  ? "再玩一次吧！|One more?"
                  : miss
                    ? "抓住红球往上抛|Start at the red ball and swipe up"
                    : "揉揉它的头，或把红球往远处抛|Rub its head or flick the ball away",
        actions: run
          ? []
          : [
              [
                "search",
                book.lambs.includes(mode) ? "再找一次小羊|Find the lamb again" : "一起找小羊|Find a lamb",
              ],
              ["friend", follow ? "回家等我|Wait at home" : "跟我逛村|Walk with me", follow],
            ],
      });
    },
    touch(e) {
      if (!["idle", "pet", "aim"].includes(phase)) return;
      if (e.type === "cancel") {
        update("idle");
        return;
      }
      if (e.type === "start") {
        miss = false;
        if (e.name === "pet") {
          update("pet");
          greet();
        } else if (e.name === "ball") {
          update("aim");
          aim = 0;
          strength = 0.72;
        } else miss = true;
      }
      if (phase === "aim" && !e.tap) {
        aim = clamp(((e.x - e.startX) / e.width) * 4, -1, 1);
        strength = clamp(((e.startY - e.y) / e.height) * 2.48, 0.21, 1);
      }
      if (e.type === "end" && phase === "aim") {
        if (!e.tap && e.startY - e.y < 14) {
          update("idle");
          miss = true;
        } else toss();
      }
    },
    command(name) {
      if (name === "search") {
        greet();
        action("search", mode);
        return true;
      }
      if (name !== "friend") return false;
      const follow = dogs.companion !== mode;
      dogs.follow(follow ? d : null);
      if (follow) greet();
      action(follow, config.name);
      return true;
    },
    dispose() {
      dogs.focus(null);
      d.pos = [...home];
      d.route = [];
    },
  };
}

// For a portrait, borrow the visible rigs only. The dogs' trail positions,
// follower and any in-progress search are left untouched when the lens closes.
export function portraitPack(dogs, player, audio) {
  let age = 0,
    wave = 0,
    guests = [];
  const reaction = [0, 0, 0];
  function reset() {
    wave = 0;
    age = 0;
    guests = [];
    reaction.fill(0);
  }
  function touch(ray) {
    for (const d of guests) {
      if (d.root.visible && ray.intersectObject(d.body, true).length) {
        d.tail = 1.92;
        reaction[d.i] = 1.92;
        audio.cue("woof");
        return true;
      }
    }
    if (
      ray.intersectObject(player.body, true).length ||
      (player.horse.visible && ray.intersectObject(player.horse, true).length)
    ) {
      wave = 2.28;
      audio.cue("bell");
      return true;
    }
    return false;
  }
  function frame(dt, t, ids, ride, still) {
    age += dt;
    wave = Math.max(0, wave - dt);
    const p = player.skeleton,
      gain = smooth(0, 0.23, wave) * smooth(0, 0.23, 2.28 - wave);
    const count = ids.length;
    const offsets =
      count === 3
        ? [ride ? 0.74 : 0.56, ride ? 1.978 : 1.651, ride ? -0.803 : -0.523, ride ? -1.96 : -1.616]
        : count === 2
          ? [0, ride ? 1.463 : 1.136, ride ? -1.383 : -1.111]
          : count === 1
            ? [ride ? -0.625 : -0.575, ride ? 0.74 : 0.533]
            : [0];
    player.group.position.x += offsets[0];
    p.Head.rotation.x -= ride ? 0.193 : 0.318;
    p.Head.rotation.z = -0.147 * gain;
    p.Head.rotation.y = offsets[0] * 0.146 - (ride ? 0.51 : 0.08);
    p.Eyes.scale.y = 1;
    p.ArmL.rotation.z = mix(p.ArmL.rotation.z, -2.63 + 0.399 * Math.sin(t * 9), gain);
    p.ArmL.rotation.x = mix(p.ArmL.rotation.x, 0.426, gain);
    guests = ids.map((i) => dogs.dogs[i]);
    guests.forEach((d, k) => {
      reaction[d.i] = Math.max(0, reaction[d.i] - dt);
      const lean = smooth(0, 0.36, reaction[d.i]) * smooth(0, 0.36, 1.92 - reaction[d.i]);
      const entry = still ? 1 : smooth(0.193 * k, 1.03 + 0.193 * k, age);
      const px = offsets[k + 1],
        side = Math.sign(px);
      const pz = Math.abs(px) > 0.95 ? 0.783 : 0.164;
      const pace = 4.62 * Math.sin(entry * Math.PI);
      d.frame(dt, still ? 0 : t, pace);
      d.root.visible = true;
      d.root.position.set(-2 + px + side * 4.52 * (1 - entry), 18.18, -51 + pz + 0.316 * (1 - entry));
      d.root.rotation.set(0, Math.PI + side * 1.5 * (1 - entry) + px * 0.15, 0, "YXZ");
      d.p.Snout.rotation.x -= 0.319 * entry;
      d.p.Snout.rotation.y *= 0.22;
      d.p.Plume.rotation.z = side * (0.352 + 0.117 * Math.sin(t * 4.2));
      d.p.Snout.rotation.z += side * 0.488 * lean;
      d.p.Blink.scale.y = 1;
      d.p.ChestL.rotation.x -= lean * 0.72;
      d.p.ChestLPaw.rotation.x += lean * 0.56;
    });
  }
  return { reset, frame, touch };
}
