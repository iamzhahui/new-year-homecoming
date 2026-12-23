import * as T from "three";
import { guest } from "./guests.mjs";
import { prop, contact } from "./table.mjs";
import { meshIn } from "./art.mjs";
import { steam } from "./inn.mjs";
import { clamp, mix, smooth } from "./valley.mjs";

const goods = [
  ["热奶茶|Tea", 2, "Bowl"],
  ["手套|Mittens", 1, "Mitten"],
  ["面包|Bread", 2, "Loaf"],
  ["果酱|Jam", 1, "Jam"],
];
const orders = [
  [
    "阿山|Ashan",
    "赶早班手指都冻僵了，还想喝口热的。|My hands are freezing. A hot drink would help too.",
    [0, 1],
    3,
  ],
  ["阿晴|Qing", "想带点能抹果酱的早饭去哈登。|I'd love breakfast with jam up at Haden.", [2, 3], 1],
  ["老于|Yu", "午饭还没吃，手套落在车站了。|I missed lunch and left my mittens behind.", [2, 1], 0],
];
export function weight(pack) {
  return pack.reduce((a, i) => a + goods[i][1], 0);
}
export function orderFilled(pack, index) {
  return pack.length === 2 && orders[index][2].every((i) => pack.includes(i));
}

export function packing({ root, kit, hearth, deck, audio, say, save, tr, state }) {
  hearth.session.view = "hut";
  const top = 1.113;
  prop(root, kit, "Counter", 0, top, -0.422);
  prop(root, kit, "Outfitter", 0, 0, -0.428);
  const fill = new T.PointLight(0xffc778, 3.1, 4.4, 1.44);
  fill.position.set(-1.69, 2.26, -0.95);
  root.add(fill);
  const basket = prop(root, kit, "Basket", 0, top, -0.613, 1.161);
  const handShadow = contact(root, 0, top + 0.008, -0.633, 1.11, 0.84);
  const customers = orders.map((order) => {
    const npc = guest(root, kit, order[3]);
    npc.root.scale.setScalar(1.126);
    return npc;
  });
  const keeper = guest(root, kit, 2);
  keeper.root.scale.setScalar(1.125);
  const thankYou = prop(root, kit, "ConeChain", 0, top + 0.014, -0.061, 1.4);
  const things = goods.map(([, , name], i) => {
    const obj = new T.Group();
    root.add(obj);
    const pose = [
      [-1.122, -0.133],
      [-0.495, 0.177],
      [0.462, 0.153],
      [1.103, -0.104],
    ][i];
    const home = new T.Vector3(pose[0], top + 0.008, pose[1]);
    const item = prop(obj, kit, name, 0, 0, 0, [1.16, 0.825, 1.225, 0.909][i]);
    if (i === 0) {
      meshIn(
        item,
        new T.CircleGeometry(0.155, 32),
        new T.MeshStandardMaterial({ color: 0xcf8340 }),
        0,
        0.144,
        0,
        false,
      ).rotation.x = -Math.PI / 2;
    }
    if (i === 1) {
      item.rotation.x = -Math.PI / 2;
      item.rotation.y = 0.35;
      item.position.set(-0.053, 0.07, -0.2);
    }
    if (i === 2) item.rotation.y = 0.393;
    const foot = contact(root, home.x, top + 0.006, home.z, 0.657, 0.583);
    obj.position.copy(home);
    return { obj, foot, home };
  });
  const heat = steam(things[0].obj, [new T.Vector3(0.01, 0.156, 0)]);
  // Attach the basket to the midpoint of two animated palms after it leaves the counter.
  const left = new T.Vector3(),
    right = new T.Vector3();
  const aim = new T.Vector3(),
    patron = new T.Vector3(0.042, 1.845, -1.477);
  let pack = [],
    n = 0,
    held = null,
    hand = null,
    hint = "",
    time = 0,
    phase = "ask",
    age = 0;
  const label = (i) => goods[i][0];
  function reply(line) {
    hint = tr(line);
    time = 2.24;
  }
  function add(i) {
    if (pack.includes(i)) {
      pack = pack.filter((v) => v !== i);
    } else if (weight(pack) + goods[i][1] > 3) {
      reply("太沉了，点篮里的东西取出一样|Too heavy. Tap a packed item to remove it.");
      return;
    } else pack.push(i);
    time = 0;
    audio.cue("weave");
  }
  function present() {
    if (!orderFilled(pack, n)) {
      reply("好像少了什么，点错的东西取出来吧|Something's missing. Tap to unpack an item.");
    } else {
      time = 0;
      age = 0;
      phase = "carry";
      audio.cue("bell");
    }
  }
  function touch(e) {
    if (phase !== "ask" || n === 3) return;
    if (e.type === "start") {
      held = e.name || null;
      time = 0;
      return;
    }
    if (e.type === "move" && held && held !== "customer") {
      const p = deck.through(e, "z", mix(0.113, -0.51, clamp(((e.startY - e.y) / e.height) * 2, 0, 1)));
      if (p) hand = p.set(clamp(p.x, -1.304, 1.3), clamp(p.y - 0.108, top, 1.959), p.z);
      return;
    }
    if (e.type === "end") {
      if (held?.startsWith("supply")) {
        const i = +held.at(-1),
          target = deck.project([0, top + 0.254, -0.66]);
        const inBag =
          e.over === "basket" || Math.hypot(e.x - target.x, e.y - target.y) < clamp(e.width * 0.101, 50, 103);
        if (e.tap || pack.includes(i) || inBag) add(i);
        else reply("拖到藤篮里，或轻点放入|Drag into the basket or tap to pack");
      } else if (held === "basket" || held === "customer") {
        if (e.tap || e.over === "customer" || e.y < e.startY - 24) present();
      }
    }
    if (e.type === "end" || e.type === "cancel") {
      held = null;
      hand = null;
    }
  }
  function frame(dt, t) {
    const rate = 1 - Math.exp(-dt * 14),
      clock = state.still ? 0 : t;
    age += dt;
    time -= dt;
    if (phase === "carry" && age > 2.16) {
      n++;
      pack = [];
      age = 0;
      phase = n === 3 ? "done" : "ask";
      if (n === 3) {
        audio.cue("win");
        save("hut");
      }
    }
    const take = phase === "carry",
      end = phase === "done";
    keeper.root.visible = thankYou.visible = end;
    if (end) {
      keeper.root.position.set(1.6 * (1 - smooth(0, 0.51, age)), 0.057, -1.668);
      keeper.update(dt, clock, { wave: age < 2.8 ? 1 : 0, nod: Math.sin(clock * 3) * 0.71 });
    }
    const give = take ? smooth(0, 0.659, age) : 0;
    const leave = take ? smooth(0.871, 2.161, age) : 0;
    const arrive = smooth(0, 0.7, age);
    const x = leave * 3.36 + (1 - arrive) * (take ? 0 : -2.7);
    customers.forEach((person, i) => {
      person.root.visible = i === n;
      if (i !== n) return;
      person.root.position.set(x, 0.058, -1.69 + Math.abs(x) * 0.114);
      person.root.rotation.y = 1.38 * leave + 0.99 * (1 - arrive) * (take ? 0 : 1);
      person.update(dt, clock, {
        wave: !take && age < 1.63 ? 0.993 : 0,
        look: hand ? hand.x * 0.5 : 0,
        serve: give,
        walking: take ? Math.sin(Math.PI * leave) : 1 - arrive,
        nod: take ? Math.sin(Math.PI * give) * 1.7 : Math.sin(clock * 1.64) * 0.5,
      });
    });
    aim.set(0, top, -0.648);
    if (take) {
      const { ArmL, ArmR } = customers[n].p;
      ArmL.localToWorld(left.set(-0.122, -0.466, 0.08));
      ArmR.localToWorld(right.set(0.122, -0.466, 0.08));
      root.worldToLocal(left);
      root.worldToLocal(right);
      const target = left.lerp(right, 0.5);
      target.y -= 0.215;
      aim.lerp(target, give);
      aim.y += Math.sin(give * Math.PI) * 0.171;
    }
    if (held === "basket" && hand) aim.copy(hand);
    basket.position.lerp(aim, take ? mix(rate, 1, give) : rate);
    basket.rotation.y = 1.38 * leave;
    basket.visible = !end;
    handShadow.visible = !end && give < 0.6;
    handShadow.position.x = basket.position.x;
    heat(clock, !state.still && !end);
    const full = pack.length === 2;
    things.forEach(({ obj, foot, home }, i) => {
      const id = "supply" + i,
        slot = pack.indexOf(i),
        inside = slot !== -1;
      const carrying = held === id && hand;
      obj.visible = !end;
      foot.visible = !inside && !end;
      if (end) return;
      aim.copy(home);
      if (inside) {
        const offset = (slot - 0.5) * 0.297;
        aim.copy(basket.position);
        aim.x += offset * Math.cos(basket.rotation.y);
        aim.z += 0.031 - offset * Math.sin(basket.rotation.y);
        aim.y += i === 1 ? 0.31 : i === 2 ? 0.255 : 0.235;
      }
      if (carrying) aim.copy(hand);
      obj.position.lerp(aim, take ? 1 : rate);
      obj.scale.setScalar(mix(obj.scale.x, inside && !carrying ? 0.728 : 1, rate));
      obj.rotation.y = inside ? basket.rotation.y : 0;
      obj.rotation.z = mix(obj.rotation.z, inside && i !== 0 ? (slot ? -0.23 : 0.239) : 0, rate);
      if (!take)
        deck.mark(
          id,
          [obj.position.x, obj.position.y + (inside ? 0.09 : i === 3 ? 0.313 : 0.134), obj.position.z],
          inside ? "取出" + tr(label(i)) + "|Remove " + tr(label(i)) : tr(label(i)) + " · " + goods[i][1],
          {
            mesh: obj,
            style: inside || carrying ? "clear" : "tag",
            radius: inside ? 23 : 51,
            oy: inside ? 0 : deck.width < 530 && (i === 0 || i === 3) ? -66 : -36,
          },
        );
    });
    if (end) {
      say({
        title: "林边补给屋|Trail cabin",
        hint: "三位客人都带上暖食出发了|All three hikers are on their way",
        actions: [
          ["again", "再来一轮|Again"],
          ["close", "去走走|Walk on", true],
        ],
      });
      return;
    }
    const [who, wish] = orders[n];
    if (!take) {
      deck.mark("basket", [basket.position.x, basket.position.y + 0.121, basket.position.z], "藤篮|Basket", {
        style: "clear",
        radius: 64,
        mesh: basket,
      });
      deck.mark("customer", patron, full ? "递给" + tr(who) + "|Give to " + tr(who) : who, {
        style: full ? "goal" : "tag",
        mesh: customers[n].actor,
        oy: -57,
        radius: 68,
      });
    }
    const line = take
      ? tr("谢谢你，路上见！|Thank you! See you on the trail!")
      : time > 0
        ? hint
        : tr(wish) +
          (full ? tr("　把篮子递给我吧|   Hand me the basket.") : tr("　拖进藤篮|   Drag items to the basket."));
    say({
      title: "林边补给屋|Trail cabin",
      hint: line,
      count: n + 1 + " / 3　" + tr("篮重|Load") + " " + weight(pack) + "/3",
      actions: !take && pack.length ? [["undo", "取出上一件|Unpack last"]] : [],
    });
  }
  return {
    indoors: true,
    frame,
    touch,
    command(id) {
      if (id === "undo" && pack.length && phase === "ask") add(pack.at(-1));
      if (id === "again" && phase === "done") {
        n = 0;
        age = 0;
        phase = "ask";
      }
    },
  };
}
