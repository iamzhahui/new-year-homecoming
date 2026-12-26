import * as T from 'three';
import { clamp, smooth, TAU } from './atlas.mjs';
import { group, mesh } from './props.mjs';
import { sculpt } from './people.mjs';
import { postOffice } from './post.mjs';
import { bowl, tag, topping, shadowPatch } from './table.mjs';
import { toppings, orderFor, taste } from './kitchen.mjs';

const v = (...a) => new T.Vector3(...a);
const enamel = () => new T.MeshPhongMaterial({ vertexColors: true, shininess: 48 });
const ruby = 0xcb3f26,
  brass = 0xf9c158,
  wood = 0x80412b,
  blue = 0x0c8888,
  ivory = 0xfff7de;
const half = Math.PI / 2;

// All hits are resolved against a local work surface, independent of FOV and
// screen orientation. The actor never has to turn to click an external menu.
export function playMarket(ctx) {
  const { root, actor, art, start, cam, focus, update } = ctx;
  actor.body.visible = false;
  const bells = start.id === 'bridge',
    paper = start.id === 'paper';
  const x = bells ? 10.55 : paper ? -8.7 : start.id === 'post' ? -209.7 : -208.55;
  const stage = group(root, x, bells ? 2.55 : art.height(x, start.z) + 1.14, start.z, half);
  const eye = v(),
    target = v(),
    ray = new T.Raycaster(),
    mouse = new T.Vector2(),
    hit = v();
  const plane = new T.Plane();
  const invoke = (data) => update({ title: start.name, stick: false, ...data });
  function view(height, z, span, aimY, aimZ = 0) {
    const fov = cam.aspect < 0.9 ? 65 : 55;
    const distance = Math.hypot(height - aimY, z - aimZ);
    // Open the lens in portrait instead of moving behind the kiosk roof.
    const lens = Math.max(fov, (Math.atan(span / (cam.aspect * distance)) * 360) / Math.PI);
    if (cam.fov !== lens) {
      cam.fov = lens;
      cam.updateProjectionMatrix();
    }
    stage.updateWorldMatrix(true, true);
    cam.position.copy(stage.localToWorld(eye.set(0, height, z)));
    focus.copy(stage.localToWorld(target.set(0, aimY, aimZ)));
    cam.lookAt(focus);
    cam.updateMatrixWorld();
  }
  function cursor(x, y, level = 0) {
    ray.setFromCamera(mouse.set(x, y), cam);
    plane.normal.set(bells ? 1 : 0, bells ? 0 : 1, 0);
    plane.constant = -(bells ? stage.position.x : stage.position.y) - level;
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return stage.worldToLocal(hit);
  }
  const kit = { ...ctx, stage, view, cursor, invoke };
  if (bells) return chimes(kit);
  const light = new T.PointLight(0xffefd7, 2.18, 4.1);
  light.position.set(-0.62, 1.62, 0.32);
  stage.add(light);
  const counter = sculpt(stage, enamel());
  const w = paper ? 2.42 : 2.8,
    d = paper ? 1.96 : 1.94;
  counter.box(wood, 0, -0.087, 0, w, 0.148, d);
  for (let i = 0; i < 10; i++)
    counter.box(i % 3 ? 0xcc8946 : 0xd89956, 0, -0.017, ((i - 4.5) * d) / 10, w, 0.034, d / 10 - 0.003);
  for (const side of [-1, 1]) {
    counter.box(brass, side * (w / 2 - 0.03), 0.004, 0, 0.015, 0.01, d);
    counter.box(brass, 0, 0.004, side * (d / 2 - 0.03), w, 0.01, 0.015);
    counter.box(wood, side * (w / 2 - 0.18), -0.55, 0.71, 0.1, 1, 0.1);
  }
  counter.finish();
  if (start.id === 'post') return postOffice(kit, counterHand(stage));
  return paper ? rosette(kit) : dessert(kit);
}

function chimes({ stage, view, cursor, invoke, audio, prefs, options }) {
  const mount = sculpt(stage, enamel());
  for (const k of [-1, 1]) {
    mount.roll(wood, 1.27 * k, -0.3, 0, 0.062, 0.085, 2.45);
    mount.roll(brass, 1.27 * k, 0.92, 0, 0.061, 0.085, 0.093);
    mount.oval(ruby, 1.27 * k, 0.994, 0, 0.061, 0.064, 0.061);
    mount.roll(brass, 1.27 * k, 0.585, 0, 0.074, 0.074, 0.047);
  }
  mount.roll(wood, 0, 0.749, 0, 0.076, 0.076, 2.88, 0, 0, half);
  mount.roll(brass, 0, 0.78, 0.058, 0.011, 0.011, 2.69, 0, 0, half);
  mount.finish();
  const bars = Array.from({ length: 6 }, (_, i) => {
    const x = (i - 2.5) * 0.39,
      h = 0.94 - i * 0.077;
    const bar = group(stage, x, 0.704, 0);
    bar.name = 'bell-' + i;
    const paint = enamel(),
      p = sculpt(bar, paint);
    paint.emissive.setHex(0xffb03a);
    p.roll(wood, 0, -0.113, 0, 0.008, 0.008, 0.225);
    p.loop(brass, 0, -0.133, 0, 0.033, 0.007);
    p.oval(ruby, 0, -0.198, 0, 0.047, 0.039, 0.047);
    p.roll(i % 2 ? 0x23a8a1 : 0xe69c38, 0, -0.217 - h / 2, 0, 0.066, 0.061, h);
    for (const y of [-0.221, -0.272, -0.182 - h, -0.217 - h]) p.roll(brass, 0, y, 0, 0.071, 0.071, 0.019);
    p.roll(wood, 0, -0.3 - h, 0, 0.006, 0.006, 0.17);
    p.oval(brass, 0, -0.343 - h, 0, 0.035, 0.043, 0.035);
    p.box(i % 2 ? ruby : blue, 0, -0.485 - h, 0, 0.115, 0.205, 0.012);
    p.box(brass, 0, -0.57 - h, 0, 0.115, 0.01, 0.014);
    p.finish();
    const number = tag(bar, String(i + 1), 0, -0.405, 0.066, 0.132, 0.132, prefs.en);
    number.name = 'pluck-' + i;
    return { bar, h, paint, age: 10 };
  });
  let held = -1,
    play = -1,
    delay = 0,
    last = '';
  let notes = [...(options.tune || [])];
  function ring(i, save = true) {
    if (i < 0 || i >= 6) return;
    if (save) {
      notes = [...notes.slice(-7), i];
      play = -1;
    }
    bars[i].age = 0;
    audio.note(i);
  }
  function pluck(x, y) {
    const p = cursor(x, y);
    if (!p) return;
    const i = Math.floor(p.x / 0.39 + 3);
    if (!bars[i] || p.y > 0.65 || p.y < 0.025 - bars[i].h) {
      held = -1;
      return;
    }
    if (i !== held) {
      const dir = Math.sign(i - held);
      // A rapid swipe can cross several tubes in one input frame.
      if (held >= 0) for (let j = held + dir; j !== i; j += dir) ring(j);
      ring(i);
      held = i;
    }
  }
  return {
    point(type, x, y) {
      if (type === 'up' || type === 'cancel') {
        held = -1;
        return;
      }
      pluck(x, y);
      return true;
    },
    key(code, repeat) {
      if (!/^Digit[1-6]$/.test(code)) return false;
      if (!repeat) ring(+code.slice(-1) - 1);
      return true;
    },
    action(value) {
      if (value === 'clear') {
        notes = [];
        play = -1;
      } else if (value === 'listen') {
        play = 0;
        delay = 0;
      } else if (notes.length >= 4)
        this.result = {
          tune: notes,
          title: '一串海风铃|Island melody',
          detail: '回到窗边，可以让海风把它再吹响。|Hear it again at the seaside window.',
        };
    },
    frame(dt, t) {
      view(0, 2.53, 1.35, -0.015);
      if (play >= 0 && (delay -= dt) <= 0) {
        if (play < notes.length) ring(notes[play++], false);
        else play = -1;
        delay = 0.325;
      }
      for (const [i, b] of bars.entries()) {
        const a = (b.age += dt);
        const swing = Math.sin(a * 9) * Math.exp(-a * 2.6);
        b.bar.rotation.z = prefs.still ? 0 : 0.022 * Math.sin(t * 1.73 + i * 0.29) + swing * 0.163;
        b.bar.rotation.x = prefs.still ? 0 : swing * 0.11;
        b.paint.emissiveIntensity = 0.82 * Math.exp(-a * 4);
      }
      const key = notes.join('') + ':' + play;
      if (last !== key) {
        last = key;
        invoke({
          hint: '划过风铃，或按 1–6 拨响|Swipe the chimes or press 1–6',
          progress: notes.length / 8,
          status: notes.length
            ? notes.map((n, i) => (i === play - 1 ? '[' + (n + 1) + ']' : n + 1)).join('  ')
            : '至少拨四声，最多留八声|Play 4–8 notes',
          actions: notes.length
            ? [
                ['clear', '重来|Reset'],
                ['listen', '听一遍|Listen'],
              ]
            : [],
          action: notes.length >= 4 ? '收好风铃|Keep tune' : null,
        });
      }
    },
  };
}

// The gripping hand follows the handle in counter space, while the wrist
// continues towards the player. The forearm never rotates with the utensil.
function counterHand(stage) {
  const hand = group(stage),
    arm = group(stage);
  hand.name = 'kitchen-hand';
  const palm = sculpt(hand, enamel()),
    sleeve = sculpt(arm, enamel());
  const skin = 0xeab083,
    shade = 0xdc9063;
  palm.oval(skin, 0.014, 0.041, 0.048, 0.085, 0.039, 0.078, 0.38, -0.12, 0.08);
  palm.oval(skin, 0.034, 0.025, 0.095, 0.06, 0.039, 0.056);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.035;
    palm.oval(skin, x, 0.04, -0.008, 0.019, 0.024, 0.055, -0.09, 0.053 * (1 - i), 0);
    palm.oval(skin, x, 0.006, -0.05, 0.018, 0.041, 0.019, -0.14, 0, 0.07);
    palm.oval(shade, x, -0.028, -0.029, 0.017, 0.016, 0.034);
  }
  palm.oval(skin, -0.047, 0.039, 0.051, 0.06, 0.022, 0.029, 0.12, 0.82, 0.11);
  palm.oval(skin, -0.074, 0.057, 0.014, 0.021, 0.018, 0.045, -0.31, -0.44);
  palm.oval(0xffc5a2, -0.081, 0.073, -0.004, 0.013, 0.005, 0.016, -0.31, -0.44);
  palm.finish();
  sleeve.roll(skin, 0, 0.51, 0, 0.092, 0.045, 1.05);
  sleeve.roll(blue, 0, 0.054, 0, 0.061, 0.059, 0.031);
  sleeve.roll(brass, 0, 0.037, 0, 0.06, 0.059, 0.008);
  sleeve.roll(ruby, 0, 0.716, 0, 0.116, 0.084, 0.567);
  sleeve.roll(brass, 0, 0.43, 0, 0.088, 0.087, 0.022);
  sleeve.finish();
  const vec = v(),
    axis = v(0, 1, 0);
  return (tool, reach) => {
    hand.visible = arm.visible = reach > 0.01;
    if (!hand.visible) return;
    const pot = tool.name === 'milk-jug';
    const seal = tool.name === 'postmark';
    if (seal) hand.position.set(0.053, 0.214, 0.012);
    else if (pot) hand.position.set(0.231, 0.18, 0);
    else hand.position.set(0.39, 0.071, 0);
    hand.position.applyQuaternion(tool.quaternion).add(tool.position);
    hand.position.y += 0.14 * (1 - reach);
    hand.position.lerp(vec.set(0.78, 0.362, 1.59), 1 - reach);
    hand.rotation.set(pot ? 0.17 : 0, seal ? 0.51 : 0, tool.rotation.z + (pot || seal ? -half : 0.19));
    hand.scale.setScalar(seal ? 1.47 : 1);
    arm.position.set(0.035, 0.03, 0.097).applyQuaternion(hand.quaternion).add(hand.position);
    vec.set(pot ? 1.45 : 1.18, 0.44, 1.63).sub(arm.position);
    arm.scale.y = vec.length();
    arm.quaternion.setFromUnitVectors(axis, vec.normalize());
  };
}

function dessert({ stage, view, cursor, invoke, audio, prefs, options, art }) {
  const order = orderFor(options.visits);
  const tray = group(stage),
    tokens = [];
  const picks = toppings.map((name, i) => {
    const x = ((i % 3) - 1) * 0.79,
      z = i < 3 ? -0.677 : -0.073;
    shadowPatch(tray, art, x, 0.002, z, 0.62, 0.55);
    const bin = bowl(tray);
    bin.position.set(x, 0.005, z);
    bin.name = 'topping-' + i;
    const pile = topping(bin, i, 16);
    pile.position.y = 0.121;
    const check = group(bin, 0.218, 0.19, 0.071);
    const glyph = sculpt(check, enamel());
    glyph.oval(0x116d55, 0, 0, 0, 0.061, 0.061, 0.011);
    glyph.box(0xffea9c, -0.017, -0.009, 0.013, 0.042, 0.013, 0.009, 0, 0, -0.86);
    glyph.box(0xffea9c, 0.013, 0.004, 0.013, 0.066, 0.013, 0.009, 0, 0, 0.94);
    glyph.finish();
    check.rotation.x = -0.96;
    check.visible = false;
    pile.scale.setScalar(1.22);
    const card = tag(
      bin,
      i + 1 + ' ' + name.replace('|', '|' + (i + 1) + ' '),
      0,
      0.095,
      0.24,
      0.576,
      0.128,
      prefs.en
    );
    card.rotation.x = -1.03;
    const token = topping(stage, i, 9);
    token.visible = false;
    tokens.push(token);
    return { x, z, pile, check };
  });
  shadowPatch(stage, art, -0.12, 0.002, 0.626, 0.81, 0.67);
  const jugShadow = shadowPatch(stage, art, 0.792, 0.002, 0.578, 0.57, 0.49);
  const spoonShadow = shadowPatch(stage, art, -0.905, 0.002, 0.6, 0.81, 0.24);
  const ceramic = bowl(stage);
  ceramic.position.set(-0.12, 0.01, 0.626);
  ceramic.scale.setScalar(1.44);
  const milk = mesh(
    ceramic,
    new T.CylinderGeometry(1, 1, 0.005, 48),
    new T.MeshPhongMaterial({ color: ivory, shininess: 88 }),
    0,
    0.162,
    0
  );
  const jug = group(stage);
  jug.name = 'milk-jug';
  const p = sculpt(jug, enamel());
  p.lathe(blue, [
    [0, 0.006],
    [0.127, 0.006],
    [0.151, 0.024],
    [0.157, 0.07],
    [0.153, 0.151],
    [0.138, 0.22],
    [0.118, 0.259],
    [0.11, 0.284],
    [0, 0.284],
  ]);
  p.lathe(ivory, [
    [0.145, 0.197],
    [0.14, 0.22],
    [0.126, 0.25],
    [0.118, 0.282],
    [0.12, 0.296],
    [0, 0.296],
  ]);
  p.loop(brass, 0, 0.052, 0, 0.155, 0.004, half);
  p.loop(ivory, 0.136, 0.183, 0, 0.1, 0.025);
  p.roll(brass, 0, 0.296, 0, 0.126, 0.123, 0.022);
  p.oval(blue, 0, 0.31, 0, 0.123, 0.046, 0.123);
  p.loop(brass, 0, 0.346, 0, 0.074, 0.004, half);
  p.roll(brass, 0, 0.36, 0, 0.021, 0.033, 0.028);
  p.oval(wood, 0, 0.384, 0, 0.034, 0.023, 0.034);
  p.roll(ivory, -0.108, 0.271, 0, 0.048, 0.069, 0.172, 0, 0, 0.73);
  p.roll(0x633621, -0.167, 0.337, 0, 0.039, 0.039, 0.004, 0, 0, 0.73);
  p.oval(ruby, 0, 0.128, 0.155, 0.032, 0.063, 0.009, 0, 0, 0.55);
  p.oval(brass, 0, 0.128, 0.155, 0.034, 0.064, 0.009, 0, 0, -0.55);
  p.finish();
  const flow = mesh(
    stage,
    new T.CylinderGeometry(0.017, 0.027, 1, 12),
    new T.MeshPhongMaterial({ color: ivory })
  );
  const rings = [0, 1].map(() => {
    const ripple = mesh(
      stage,
      new T.TorusGeometry(1, 0.047, 5, 32),
      new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })
    );
    ripple.rotation.x = half;
    return ripple;
  });
  const spoon = group(stage);
  const q = sculpt(spoon, enamel());
  q.lathe(0xe9ebd9, [
    [0, -0.031],
    [0.046, -0.028],
    [0.091, -0.009],
    [0.112, 0.014],
    [0.11, 0.021],
    [0.084, 0.002],
    [0.04, -0.013],
    [0, -0.016],
  ]);
  q.loop(brass, 0, 0.018, 0, 0.111, 0.004, half);
  q.roll(0xdba35d, 0.235, 0.043, 0, 0.023, 0.018, 0.315, 0, 0, 1.366);
  q.roll(wood, 0.406, 0.08, 0, 0.034, 0.024, 0.19, 0, 0, 1.366);
  q.finish();
  const reach = counterHand(stage);
  const a = v(-1.08, 0.04, 0.6),
    end = v(),
    pourPoint = v(),
    base = v(0.792, 0.019, 0.578);
  const ingredients = [],
    pending = [];
  let motion,
    previous = '',
    feedback = '',
    amount = 0,
    moving = false,
    show = 0,
    tilt = 0,
    reset = false,
    pressTime = 0,
    pressed = false;
  function start(i) {
    if (show || moving || tilt > 0.01) return;
    // Fast taps wait for the spoon instead of being dropped mid-scoop.
    if (motion) {
      if (pending.length < 2 && !pending.includes(i) && i !== motion.i) pending.push(i);
      return;
    }
    feedback = '';
    reset = false;
    amount = 0;
    const index = ingredients.indexOf(i);
    if (index >= 0) {
      ingredients.splice(index, 1);
      tokens[i].visible = false;
      audio.cue('tick');
      return;
    }
    if (ingredients.length >= 3) {
      feedback = '再点一次配料可以换掉它|Tap an ingredient to put it back';
      return;
    }
    motion = { i, t: 0, from: spoon.position.clone() };
    audio.cue('tick');
  }
  function clear() {
    if (show) return;
    ingredients.length = pending.length = 0;
    tokens.forEach((o) => {
      o.visible = false;
    });
    moving = false;
    motion = null;
    amount = 0;
    feedback = '';
    reset = false;
  }
  function pour() {
    if (motion || pending.length || show) return;
    if (!moving) {
      if (taste(order, ingredients, amount) === 'ingredients') {
        feedback = '选三样，记得加上客人点的两样|Use three toppings including both requests';
        audio.cue('miss');
        return;
      }
      if (reset) amount = 0;
      moving = true;
      feedback = '';
      reset = false;
      audio.cue('bubble');
    } else {
      moving = false;
      const check = taste(order, ingredients, amount);
      if (check === 'ready') {
        show = 0.001;
        audio.cue('arrive');
      } else {
        reset = check === 'less';
        feedback = reset ? '椰奶太满，重新倒一次|Too full · pour again' : '还差一点，再添些|A little more';
        audio.cue(reset ? 'miss' : 'tick');
      }
    }
  }
  function send(x, y) {
    const p = cursor(x, y, 0.16);
    if (!p) return;
    if (p.z > 0.3 && p.x > 0.45 && p.x < 1.25) {
      pour();
      return;
    }
    for (const [i, o] of picks.entries()) {
      if (Math.abs(p.x - o.x) < 0.343 && p.z - o.z > -0.264 && p.z - o.z < 0.383) {
        start(i);
        return;
      }
    }
  }
  return {
    tap: send,
    key(code, repeat) {
      if (!/^Digit[1-6]$/.test(code)) return false;
      if (!repeat) start(+code.at(-1) - 1);
      return true;
    },
    action(value) {
      if (value === 'clear') clear();
      else if (value !== 'release') pour();
    },
    frame(dt, t, input) {
      view(1.98, 1.18, 1.57, 0.079, 0);
      // A tap toggles the pour. Holding E or the action button gives
      // proportional control and stops the stream on release.
      if (input.press) {
        pressTime += dt;
        if (!pressed && pressTime > 0.24) {
          pressed = true;
          if (!moving) pour();
        }
      } else {
        if (pressed && moving) pour();
        pressed = false;
        pressTime = 0;
      }
      tilt = clamp(tilt + (moving ? 1 : -1) * dt * 3.4);
      const weight = smooth(0, 1, tilt);
      jug.rotation.z = 1.17 * weight;
      jug.position.copy(base).lerp(pourPoint.set(0.274, 0.561, 0.621), weight);
      jugShadow.scale.setScalar(1 - weight);
      spoonShadow.visible = !motion;
      flow.visible = moving && tilt > 0.94;
      if (flow.visible) {
        const nozzle = jug.localToWorld(pourPoint.set(-0.166, 0.336, 0));
        stage.worldToLocal(nozzle);
        const level = ceramic.position.y + milk.position.y * ceramic.scale.y;
        flow.position.copy(nozzle);
        flow.position.y = (nozzle.y + level) / 2;
        flow.scale.y = Math.max(0.01, nozzle.y - level);
        amount = Math.min(100, amount + dt * 31);
        if (amount >= 100) pour();
      }
      milk.visible = amount > 0;
      const level = amount / 100;
      milk.position.y = 0.052 + 0.105 * level;
      const radius = 0.084 + 0.104 * Math.sqrt(level);
      milk.scale.set(radius, 1, radius);
      rings.forEach((ripple, i) => {
        const u = (t * 3 + i * 0.5) % 1;
        ripple.visible = flow.visible;
        if (!ripple.visible) return;
        ripple.position.set(
          flow.position.x,
          ceramic.position.y + 1.44 * milk.position.y + 0.005,
          flow.position.z
        );
        ripple.scale.setScalar(0.017 + 0.097 * u);
        ripple.material.opacity = 0.91 * (1 - u);
      });
      const count = ingredients.length;
      ingredients.forEach((id, i) => {
        const angle = (TAU * i) / 3 - 1.52;
        tokens[id].position
          .copy(ceramic.position)
          .add(
            end.set(
              0.109 * Math.cos(angle),
              Math.max(0.117, milk.position.y * 1.44 - 0.004),
              0.109 * Math.sin(angle)
            )
          );
      });
      if (!motion && pending.length) start(pending.shift());
      if (motion) {
        const o = picks[motion.i],
          token = tokens[motion.i];
        const u = clamp((motion.t += dt) / 0.71);
        const pick = end.set(o.x, 0.156, o.z);
        const lift = smooth(0.11, 0.416, u);
        spoon.position.copy(motion.from).lerp(pick, lift);
        spoon.position.y += Math.sin(lift * Math.PI) * 0.235;
        spoon.rotation.z = 0.124 * lift;
        if (u > 0.416) {
          const w = smooth(0.416, 0.844, u);
          spoon.position.lerp(end.copy(ceramic.position).setY(0.321), w);
          spoon.position.y += Math.sin(w * Math.PI) * 0.177;
          spoon.rotation.z += smooth(0.638, 0.866, u) * 0.68;
          token.visible = true;
          token.position.copy(spoon.position);
          token.position.y += 0.015 - smooth(0.785, 1, u) * 0.216;
          const withdraw = smooth(0.872, 1, u);
          spoon.position.x -= 0.18 * withdraw;
          spoon.position.y += 0.067 * withdraw;
        }
        reach(spoon, smooth(0, 0.143, u) * (1 - smooth(0.855, 1, u)));
        if (u === 1) {
          ingredients.push(motion.i);
          motion = null;
          audio.cue('tick');
        }
      } else {
        spoon.position.lerp(a, clamp(dt * 11));
        spoon.rotation.z *= 1 - clamp(dt * 12);
        reach(jug, smooth(0, 0.37, tilt));
      }
      for (let i = 0; i < picks.length; i++) {
        const chosen = ingredients.includes(i);
        picks[i].pile.scale.setScalar(chosen ? 0.92 : 1.22);
        picks[i].check.visible = chosen;
      }
      if (show) {
        show += dt;
        ceramic.position.y = 0.01 + 0.147 * smooth(0.24, 0.78, show);
        if (show > 1.34)
          this.result = {
            title: '一碗清补凉|Coconut dessert',
            dessert: ingredients.slice(),
            score: 3,
            detail: '椰奶刚刚好！|Just the right amount of coconut milk!',
          };
      }
      const ready = ingredients.length === 3 && !pending.length;
      const hint = ready
        ? '椰奶倒到 ' + order.line + '% 时停手|Stop at ' + order.line + '% milk'
        : '点选三样 · 记得' +
          order.likes.map((i) => toppings[i].split('|')[0]).join('和') +
          '|Pick three · include ' +
          order.likes.map((i) => toppings[i].split('|')[1]).join(' + ');
      const status = show
        ? '清补凉做好啦|Ready to serve'
        : feedback ||
          (ready
            ? '椰奶 ' + Math.floor(amount) + '%|Milk ' + Math.floor(amount) + '%'
            : '配料 ' + count + '/3 · 可按 1–6|Toppings ' + count + '/3 · keys 1–6');
      const key = status + hint + moving;
      if (previous !== key) {
        previous = key;
        invoke({
          hint,
          status,
          progress: ready ? amount / 100 : count / 3,
          target: ready ? order.line / 100 : null,
          actions: show ? [] : [['clear', '重做|Reset']],
          action:
            ready && !show
              ? moving
                ? '停手|Stop'
                : reset
                  ? '重倒椰奶|Pour again'
                  : '倒椰奶|Pour milk'
              : null,
        });
      }
    },
  };
}

function rosette({ stage, view, cursor, invoke, audio, options, prefs }) {
  const radius = 1.45;
  const slots = Array.from({ length: 12 }, (_, i) => {
    const a = (((i % 3) - 1) * 14 * Math.PI) / 180,
      r = (21 + Math.floor(i / 3) * 13) * 0.021;
    return new T.Vector2(r * Math.sin(a), r * Math.cos(a));
  });
  const paper = group(stage, 0, 0.022, 0.745);
  paper.name = 'eight-fold';
  const stock = new T.MeshPhongMaterial({ color: 0xd82f24, side: T.DoubleSide, shininess: 12 });
  const back = new T.MeshPhongMaterial({ color: 0xb82218, side: T.DoubleSide, shininess: 16 });
  const leaves = Array.from({ length: 8 }, (_, i) => {
    const holder = group(paper);
    const sheet = mesh(holder, new T.BufferGeometry(), i % 2 ? back : stock);
    sheet.rotation.x = -half;
    return { holder, sheet };
  });
  function petal(center, i) {
    const angle = (-((i % 3) - 1) * 14 * Math.PI) / 180;
    const shape = new T.Shape(),
      w = i < 3 ? 0.042 : 0.06;
    shape.moveTo(0, -0.098);
    shape.bezierCurveTo(w * 0.26, -0.057, w * 1.95, 0.022, 0, 0.098);
    shape.bezierCurveTo(-w * 1.95, 0.022, -w * 0.26, -0.057, 0, -0.098);
    return shape.getPoints(10).map((p) => p.rotateAround(new T.Vector2(), angle).add(center));
  }
  const dots = group(paper);
  dots.rotation.x = -half;
  dots.position.y = 0.011;
  const ink = new T.LineDashedMaterial({ color: 0xffefaa, dashSize: 0.028, gapSize: 0.014 });
  const markings = slots.map((p, i) => {
    const line = new T.LineLoop(new T.BufferGeometry().setFromPoints(petal(p, i)), ink);
    line.computeLineDistances();
    dots.add(line);
    const target = group(dots, p.x, p.y, 0);
    target.name = 'snip-' + i;
    return line;
  });
  const stamp = tag(paper, '春|春', 0, 0.029, 0, 0.332, 0.332, prefs.en);
  stamp.rotation.x = -half;
  stamp.rotation.z = Math.PI / 4;
  stamp.visible = false;
  const scissors = group(stage, 0.639, 0.07, 0.31);
  scissors.rotation.y = 0.675;
  const blades = [-1, 1].map((side) => {
    const part = group(scissors);
    const p = sculpt(part, enamel());
    p.box(0xe6ebec, 0.008 * side, 0, -0.14, 0.027, 0.014, 0.292);
    p.box(0x8c9fa6, 0.012 * side, 0, -0.038, 0.048, 0.018, 0.16);
    p.roll(brass, 0, 0, 0, 0.028, 0.028, 0.034);
    p.box(brass, 0.018 * side, 0, 0.103, 0.026, 0.019, 0.208);
    p.loop(brass, 0.046 * side, 0, 0.233, 0.067, 0.016, half);
    p.finish();
    return part;
  });
  let cuts = [...new Set(options.cut || [])],
    unfold = 0,
    last = '',
    age = 1,
    previous = -1;
  const goal = v(),
    rest = scissors.position.clone(),
    tip = v();
  const scrap = mesh(stage, new T.PlaneGeometry(0.074, 0.138), stock);
  scrap.rotation.x = -half;
  scrap.visible = false;
  function rebuild() {
    const shape = new T.Shape();
    const edge = radius * Math.tan(Math.PI / 8);
    shape.moveTo(0, 0);
    shape.lineTo(-edge, radius);
    shape.quadraticCurveTo(-edge * 0.46, 1.726, 0, 1.516);
    shape.quadraticCurveTo(edge * 0.46, 1.726, edge, radius);
    shape.lineTo(0, 0);
    for (let i = 0; i < slots.length; i++) {
      markings[i].visible = !cuts.includes(i);
      if (!markings[i].visible) shape.holes.push(new T.Path(petal(slots[i], i)));
    }
    const geometry = new T.ShapeGeometry(shape, 12);
    for (const old of new Set(leaves.map((o) => o.sheet.geometry))) old.dispose();
    leaves.forEach((o) => {
      o.sheet.geometry = geometry;
    });
  }
  rebuild();
  function snip(i) {
    if (i < 0 || i >= 12 || unfold) return;
    const p = slots[i];
    if (cuts.includes(i)) {
      cuts = cuts.filter((k) => k !== i);
      audio.cue('tick');
    } else {
      cuts.push(i);
      tip.set(p.x, 0.05, paper.position.z - p.y);
      age = 0;
      audio.cue('snap');
    }
    rebuild();
  }
  function pick(x, y) {
    const h = cursor(x, y, 0.035);
    if (!h) return -1;
    let d = 0.133,
      index = -1;
    slots.forEach((p, i) => {
      const delta = Math.hypot(p.x - h.x, p.y + h.z - paper.position.z);
      if (delta < d) {
        d = delta;
        index = i;
      }
    });
    return index;
  }
  return {
    point(type, x, y) {
      if (type === 'up' || type === 'cancel') {
        previous = -1;
        return;
      }
      const i = pick(x, y);
      if (i >= 0 && i !== previous) {
        snip(i);
        previous = i;
      }
      return true;
    },
    key(code, repeat) {
      const i = [
        'Digit1',
        'Digit2',
        'Digit3',
        'Digit4',
        'Digit5',
        'Digit6',
        'Digit7',
        'Digit8',
        'Digit9',
        'Digit0',
        'Minus',
        'Equal',
      ].indexOf(code);
      if (i < 0) return false;
      if (!repeat) snip(i);
      return true;
    },
    action(code) {
      if (unfold) return;
      if (code === 'clear') {
        cuts = [];
        rebuild();
      } else if (code === 'undo') {
        cuts.pop();
        rebuild();
      } else if (cuts.length >= 3) {
        unfold = 0.001;
        audio.cue('arrive');
      }
    },
    frame(dt) {
      view(2.13, 0.764, 1.025, 0.023, 0.016);
      age += dt;
      const phase = clamp(age / 0.56);
      const w = smooth(0, 0.22, phase) * (1 - smooth(0.56, 1, phase));
      goal.copy(tip);
      goal.x += 0.146;
      goal.z += 0.185;
      scissors.position.lerpVectors(rest, goal, w);
      scissors.position.y += 0.056 * Math.sin(Math.PI * w);
      for (let i = 0; i < 2; i++)
        blades[i].rotation.y =
          (1 - 2 * i) * (0.078 + 0.23 * (1 - w) + 0.165 * Math.cos(Math.PI * phase * 4) * w);
      scrap.visible = age < 0.49 && !prefs.still && !unfold;
      if (scrap.visible) {
        scrap.position.copy(tip);
        scrap.position.x -= age * 1.3;
        scrap.position.y += age * (0.99 - age * 2);
        scrap.rotation.z = age * 9;
        scrap.rotation.x = age * 10 - half;
      }
      if (unfold) {
        unfold += dt;
        if (unfold > 2.75)
          this.result = {
            title: '一朵团圆花|Reunion rosette',
            cut: cuts.slice(),
            score: cuts.length,
            detail: '你的团花可以印上年笺了。|This design is ready to print.',
          };
      }
      const open = prefs.still && unfold ? 1 : smooth(0, 1.22, unfold);
      paper.position.z = 0.745 * (1 - open);
      paper.scale.setScalar(1 - 0.452 * open);
      dots.visible = !open;
      stamp.visible = open > 0.95;
      for (const [i, { holder }] of leaves.entries()) {
        holder.rotation.y = ((i * TAU) / 8) * open;
        holder.position.y = -i * 0.0014 + Math.sin(Math.PI * open) * 0.045 * i;
        holder.rotation.x = Math.sin(Math.PI * open) * i * 0.028;
      }
      const key = cuts.length + ':' + !!unfold;
      if (last !== key) {
        last = key;
        invoke({
          hint: unfold
            ? '八折团花 · 春到崖州|Eight folds in bloom'
            : '沿金线点剪或划过，至少三处|Tap or swipe across 3 gold marks',
          status: unfold ? '春|Spring' : cuts.length + ' / 12',
          progress: cuts.length / 12,
          actions:
            cuts.length && !unfold
              ? [
                  ['undo', '撤一剪|Undo'],
                  ['clear', '重剪|Reset'],
                ]
              : [],
          action: cuts.length >= 3 && !unfold ? '展开团花|Unfold' : null,
        });
      }
    },
  };
}
