import * as T from 'three';
import { clamp, smooth, TAU } from './atlas.mjs';
import { canvasMap, group, mesh } from './props.mjs';
import { sculpt, traveler } from './people.mjs';
import { tableFor, toppings } from './kitchen.mjs';

const paint = () => new T.MeshPhongMaterial({ vertexColors: true, shininess: 45 });
const v = (...a) => new T.Vector3(...a);
const porcelain = 0xfff2cf,
  rim = 0x137579,
  teak = 0x72361e;
const colors = [0xaf2820, 0x81ac39, 0xffc040, 0xff5141, 0xfffae1, 0xe3c794];
export const joinNames = (items) =>
  [0, 1].map((j) => items.map((i) => toppings[i].split('|')[j]).join(j ? ' + ' : ' · ')).join('|');

export function tag(root, name, x, y, z, width, height, en) {
  const map = canvasMap(Math.round((144 * width) / height), 144, (c, w, h) => {
    c.fillStyle = '#78351e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe3a7';
    c.fillRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#663322';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 95px system-ui';
    c.fillText(name.split('|')[Number(!!en)] || name.split('|')[0], w / 2, h / 2 + 3, w - 36);
  });
  return mesh(
    root,
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
    x,
    y,
    z
  );
}

export function topping(root, type, count = 11) {
  const food = group(root);
  const p = sculpt(food, paint()),
    tint = colors[type];
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i,
      r = 0.118 * Math.sqrt((i + 0.2) / count);
    const x = r * Math.cos(a),
      z = r * Math.sin(a),
      y = 0.024 - 0.12 * r;
    if (type === 3) {
      p.box(tint, x, y, z, 0.058, 0.062, 0.057, 0.16, a, 0.27);
      p.oval(0x521d16, x, y + 0.032, z, 0.004, 0.002, 0.009);
    } else if (type === 2) {
      p.loop(tint, x, y, z, 0.027, 0.011, 1.1, a, 0.37);
    } else if (type === 4) {
      p.box(tint, x, y, z, 0.103, 0.015, 0.019, 0.27, a, -0.14);
    } else p.oval(tint, x, y, z, 0.029, 0.019, 0.021, 0.32, a);
  }
  p.finish();
  return food;
}
// The same foot ring, flared wall and painted rim serve both the serving
// counter and the courtyard. The interior must stay open as the milk rises.
export function shadowPatch(root, art, x, y, z, width, depth = width) {
  const patch = mesh(root, new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), art.shadow, x, y, z);
  patch.receiveShadow = patch.castShadow = false;
  return patch;
}
export function bowl(root, items = []) {
  const dish = group(root);
  dish.name = 'porcelain-bowl';
  const p = sculpt(dish, paint());
  p.roll(rim, 0, 0.017, 0, 0.103, 0.092, 0.034);
  p.lathe(porcelain, [
    [0, 0.029],
    [0.086, 0.028],
    [0.113, 0.035],
    [0.135, 0.051],
    [0.165, 0.082],
    [0.19, 0.124],
    [0.203, 0.156],
    [0.2, 0.16],
    [0.19, 0.16],
    [0.18, 0.129],
    [0.15, 0.088],
    [0.115, 0.061],
    [0.078, 0.05],
    [0, 0.05],
  ]);
  p.lathe(0xf0ae43, [
    [0.202, 0.151],
    [0.205, 0.156],
    [0.201, 0.163],
    [0.192, 0.164],
    [0.188, 0.16],
    [0.188, 0.155],
  ]);
  p.lathe(rim, [
    [0.196, 0.134],
    [0.201, 0.14],
    [0.201, 0.145],
    [0.198, 0.145],
  ]);
  p.lathe(0x259d9a, [
    [0.184, 0.143],
    [0.181, 0.134],
    [0.179, 0.13],
  ]);
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12;
    p.oval(
      i % 2 ? rim : 0xd14324,
      0.171 * Math.sin(a),
      0.101,
      0.171 * Math.cos(a),
      0.013,
      0.021,
      0.014,
      0.5,
      a
    );
  }
  p.finish();
  const milk = mesh(
    dish,
    new T.CylinderGeometry(0.186, 0.182, 0.008, 42),
    new T.MeshPhongMaterial({ color: 0xfffcdf }),
    0,
    0.15
  );
  milk.visible = items.length > 0;
  items.forEach((id, i) => {
    const chunk = topping(dish, id, 8);
    chunk.scale.setScalar(0.7);
    chunk.position.set(i ? 0.078 : -0.078, 0.153, 0);
  });
  return dish;
}

const center = 12.35,
  zone = -15,
  top = 1.51;
const diners = [
  [-1.48, -0.72],
  [0, -1.69],
  [1.48, -0.72],
];
const places = [
  [-1, -0.38],
  [0, -1.08],
  [1, -0.38],
];
export function setTable(art) {
  const table = group(art.root, center, top, zone, -Math.PI / 2);
  table.name = 'courtyard-table';
  const p = sculpt(table, paint());
  p.roll(teak, 0, -0.51, 0, 0.295, 0.41, 0.69);
  p.roll(0x944129, 0, -0.115, 0, 1.49, 1.38, 0.19);
  p.roll(0xc75235, 0, -0.014, 0, 1.461, 1.461, 0.022);
  for (const r of [1.42, 1.38, 0.524]) p.loop(0xffca79, 0, 0.001, 0, r, 0.009, Math.PI / 2);
  p.roll(teak, 0, 0.024, 0, 0.421, 0.39, 0.041);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    p.oval(i % 2 ? 0xff8623 : 0xffb526, 0.24 * Math.sin(a), 0.123, 0.24 * Math.cos(a), 0.113, 0.104, 0.119);
    p.oval(0x50884a, 0.24 * Math.sin(a), 0.229, 0.24 * Math.cos(a), 0.061, 0.014, 0.022, 0.11, a, 0.14);
  }
  art.shade(center, 0.66, zone, 1.94);
  art.block(center, zone, 2.85, 2.85, 1.06);
  const guests = diners.map(([x, z], i) => {
    p.roll(teak, x, -0.67, z, 0.165, 0.224, 0.44);
    p.roll(0xe4974a, x, -0.447, z, 0.321, 0.31, 0.063);
    const [px, pz] = places[i];
    p.roll(0xeaa264, px, 0.012, pz, 0.282, 0.282, 0.022);
    p.loop(porcelain, px, 0.025, pz, 0.253, 0.012, Math.PI / 2);
    for (const k of [-1, 1])
      p.roll(0x441f16, px + 0.29 + k * 0.022, 0.022, pz, 0.009, 0.008, 0.43, Math.PI / 2);
    const guest = traveler(table, art, [1, 4, 2][i], true);
    guest.body.position.set(x, -0.81, z);
    guest.body.rotation.y = Math.atan2(-x, -z) * 0.72;
    guest.body.scale.setScalar(1.14);
    guest.shade.visible = false;
    art.block(center - z, zone + x, 0.65, 0.64, 1.8);
    return guest;
  });
  p.finish();
  const lamp = new T.PointLight(0xffbd70, 1.9, 6);
  lamp.position.set(0, 2, 0.35);
  table.add(lamp);
  const served = [false, false, false];
  const display = group(table);
  display.visible = false;
  tableFor().forEach(({ wants }, i) => {
    const [x, z] = places[i];
    const dish = bowl(display, wants);
    dish.position.set(x, 0.03, z);
    dish.userData.flavor = wants[0];
  });
  function update(t) {
    guests.forEach((g, i) => {
      g.pose(t + i, 0, 'dine', served[i] ? 1 : 0);
    });
    lamp.intensity = 1.9 + Number(served.every(Boolean)) * 1.6;
  }
  return {
    table,
    served,
    display,
    update,
    near(x, z) {
      return (
        (x >= 4.07 && x <= 6.5 && Math.abs(z - zone) < 1.4) ||
        (x > 6.15 && x < 16.08 && Math.abs(z - zone) < 5.35)
      );
    },
  };
}

export function serve({ world, root, start, actor, cam, options, prefs, audio, update }) {
  const { served, display } = world.set.yard;
  actor.body.visible = false;
  const wasServed = display.visible;
  served.fill(false);
  display.visible = false;
  const stage = group(root, center, top, zone, -Math.PI / 2);
  const party = tableFor(options.visits);
  const dishes = [1, 2, 0].map((guest, i) => {
    const origin = v((i - 1) * 0.738, 0.014, i === 1 ? 1.03 : 0.761);
    const recipe = party[guest].wants;
    const model = bowl(stage, recipe);
    model.name = 'table-bowl-' + i;
    model.position.copy(origin);
    const name = tag(stage, joinNames(recipe), origin.x, 0.089, origin.z + 0.25, 0.728, 0.191, prefs.en);
    name.rotation.x = -0.73;
    const shadow = shadowPatch(stage, world.art, origin.x, 0.006, origin.z, 0.54);
    return { model, origin, guest, name, shadow };
  });
  const cards = party.map(({ wants }, i) => {
    const [x, z] = places[i];
    const note = tag(stage, joinNames(wants), x, 0.241, z, 0.919, 0.238, prefs.en);
    note.rotation.x = -0.32;
    note.name = 'order-' + i;
    return note;
  });
  const glow = mesh(
    stage,
    new T.TorusGeometry(0.246, 0.014, 9, 46),
    new T.MeshBasicMaterial({ color: 0xffe98a })
  );
  glow.rotation.x = Math.PI / 2;
  let selected = -1,
    held = false,
    hover = -1,
    flight,
    elapsed = 0,
    completed = 0,
    last = '',
    feedback = '',
    cool = 0,
    dragged = false;
  const cursor = v(),
    current = v(),
    previous = v(),
    from = v(),
    to = v(),
    head = v(),
    aim = v();
  const origin = actor.body.position.clone();
  const seating = prefs.still || origin.x >= 9.7 ? 0 : 1.25;
  const available = (i) => !served[dishes[i].guest];
  function nearest(x, y, guest) {
    let d = 0.246,
      index = -1;
    for (let i = 0; i < 3; i++) {
      if (guest ? served[i] : !available(i)) continue;
      const targets = guest
        ? [cards[i].position, v(diners[i][0], 0.63, diners[i][1]), v(places[i][0], 0.04, places[i][1])]
        : [dishes[i].origin.clone().setY(0.12), dishes[i].name.position];
      for (const p of targets) {
        cursor.copy(p).applyMatrix4(stage.matrixWorld).project(cam);
        const delta = Math.hypot((x - cursor.x) * cam.aspect, y - cursor.y);
        if (delta < d) {
          index = i;
          d = delta;
        }
      }
    }
    return index;
  }
  function take(i) {
    if (i < 0 || !available(i) || flight || completed) return;
    selected = i;
    cool = 0;
    audio.cue('mark');
  }
  function deliver(i) {
    if (i < 0 || served[i] || selected < 0 || flight) return;
    const dish = dishes[selected];
    from.copy(dish.model.position);
    to.set(places[i][0], 0.03, places[i][1]);
    flight = { guest: i, match: dish.guest === i, t: 0 };
    hover = -1;
  }
  function choose(i) {
    if (elapsed < seating || flight || completed) return;
    if (selected < 0) take(i);
    else deliver(i);
  }
  function publish() {
    const total = served.filter(Boolean).length;
    const status = completed
      ? '开席啦！|Dinner is served!'
      : cool > 0
        ? feedback
        : selected < 0
          ? total + ' / 3'
          : joinNames(party[dishes[selected].guest].wants);
    const key = status + selected + total + !!flight;
    if (last === key) return;
    last = key;
    update({
      title: start.name,
      stick: false,
      progress: total / 3,
      status,
      hint: completed
        ? '三碗都送对了|Three perfect matches'
        : selected < 0
          ? '拖动甜品碗，送到客人面前 · 也可按 1–3|Drag each bowl to a guest · 1–3 to choose'
          : '看客人面前的口味牌，再递给他|Match the order and serve',
      action: selected >= 0 && !flight ? '放回桌上|Put back' : null,
    });
  }
  return {
    key(code, repeat) {
      if (!/^Digit[123]$/.test(code)) return false;
      if (!repeat) choose(Number(code.at(-1)) - 1);
      return true;
    },
    action() {
      if (!flight && !held) selected = -1;
    },
    point(type, x, y) {
      if (type === 'cancel') {
        held = false;
        hover = -1;
        return;
      }
      if (type === 'down') {
        if (elapsed < seating || flight || completed) return false;
        if (selected >= 0 && nearest(x, y, true) >= 0) return false;
        const k = nearest(x, y, false);
        if (k < 0) return false;
        take(k);
        held = true;
        dragged = false;
        previous.set(x, y, 0);
        return true;
      }
      if (!held) return;
      if (Math.hypot(previous.x - x, previous.y - y) > 0.04) dragged = true;
      if (dragged) {
        hover = nearest(x, y, true);
        current.set(x, y, 0.5).unproject(cam).sub(cam.position).normalize();
        current.multiplyScalar((top + 0.31 - cam.position.y) / Math.min(-0.15, current.y)).add(cam.position);
        stage.worldToLocal(current);
        current.x = clamp(current.x, -1.42, 1.42);
        current.z = clamp(current.z, -1.3, 1.4);
      }
      if (type === 'up') {
        held = false;
        if (dragged && hover >= 0) deliver(hover);
        hover = -1;
      }
    },
    tap(x, y) {
      if (selected >= 0) deliver(nearest(x, y, true));
    },
    frame(dt) {
      elapsed += dt;
      cool -= dt;
      const u = seating ? smooth(0, seating, elapsed) : 1;
      const dist = Math.min(
        4.72,
        Math.max(3.05, 2.13 / (cam.aspect * Math.tan(((cam.aspect < 0.9 ? 65 : 55) * Math.PI) / 360)))
      );
      head.set(center - dist, top + 1.77 + (dist - 3.05) * 0.17, zone);
      const fov =
        cam.aspect < 0.9 ? Math.max(65, (2 * Math.atan(1.81 / (4.89 * cam.aspect)) * 180) / Math.PI) : 55;
      if (cam.fov !== fov) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
      cam.position
        .copy(origin)
        .add(v(0, 1.45, 0))
        .lerp(head, u);
      cam.lookAt(aim.set(center, top + 0.26, zone));
      cam.updateMatrixWorld();
      stage.updateMatrixWorld();
      if (options.assist && elapsed > seating + 0.41 && !flight && !completed) {
        const k = dishes.findIndex((_, j) => available(j));
        if (k >= 0) {
          take(k);
          deliver(dishes[k].guest);
        }
      }
      glow.visible = selected >= 0 && !flight;
      for (let i = 0; i < 3; i++) {
        const dish = dishes[i];
        if (!available(i)) continue;
        const pos = dish.model.position;
        if (i === selected && flight) {
          flight.t += dt;
          const p = clamp(flight.t / 0.65);
          const w = flight.match ? smooth(0, 1, p) : Math.sin(p * Math.PI) * 0.85;
          pos.copy(from).lerp(to, w);
          pos.y += 0.34 * Math.sin(w * Math.PI);
          if (p >= 1) {
            const k = flight.guest;
            if (flight.match) {
              served[k] = true;
              dish.name.visible = cards[k].visible = false;
              audio.cue('hit');
            } else {
              audio.cue('miss');
              cool = 1.6;
              feedback = joinNames(party[k].wants);
            }
            selected = -1;
            flight = null;
          }
        } else {
          const target =
            i === selected ? (held && dragged ? current : dish.origin.clone().setY(0.28)) : dish.origin;
          pos.lerp(target, clamp(dt * 14));
          if (i === selected) glow.position.copy(hover >= 0 ? cards[hover].position : pos).y += 0.018;
        }
      }
      for (const { model, shadow, guest } of dishes) {
        const { x, y, z } = model.position;
        shadow.position.set(x, served[guest] ? 0.027 : 0.005, z);
        shadow.visible = y < 0.22 && Math.hypot(x, z) < 1.42;
      }
      if (served.every(Boolean)) {
        completed += dt;
        if (completed > 1.36)
          this.result = {
            title: '团圆开席|Reunion dinner',
            score: 3,
            detail: '三碗清补凉，都送到啦。|All three desserts served.',
          };
      }
      publish();
    },
    landing() {
      // Stay by the table after the meal. Leaving partway returns us to
      // the spot where the player accepted the invitation.
      return { ...start, x: this.result ? center - 3.38 : origin.x, z: this.result ? zone : origin.z };
    },
    dispose() {
      if (served.every(Boolean)) {
        display.children.forEach((model) => {
          const guest = party.findIndex(({ wants }) => wants[0] === model.userData.flavor);
          const [x, z] = places[guest];
          model.position.set(x, 0.03, z);
        });
        display.visible = true;
      } else {
        served.fill(wasServed);
        display.visible = wasServed;
      }
    },
  };
}
