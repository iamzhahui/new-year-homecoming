import * as T from "three";
import { guest } from "./guests.mjs";
import { prop, contact } from "./table.mjs";
import { staticArt } from "./art.mjs";
import { deliveries } from "./post.mjs";
import { byId, ground, clamp, smooth, mix } from "./valley.mjs";

const gifts = [
  ["jam", "果酱|Jam", "Jam"],
  ["mittens", "厚手套|Mittens", "Mitten"],
  ["cones", "松果串|Pine cones", "ConeChain"],
];
export function handover({ root, deck, mode, kit, say, cam, audio, action, tr, state }) {
  const task = deliveries[mode],
    final = mode === deliveries.length - 1;
  const [x, z] = byId[task.place].pos;
  const y = ground(x, z - 2.183);
  // A receiving ledge outside the door. Model pivots are relative to the host.
  root.position.set(x, y, z - 2.183);
  const host = guest(root, kit, [4, 2, 1][mode]);
  const light = new T.PointLight(0xffdfad, 4.09, 4.65);
  light.position.set(-0.481, 2.468, 0.987);
  root.add(light);
  const s = staticArt(root, kit);
  for (let i = -2; i <= 2; i++)
    s.shape("box", i % 2 ? 0xa45f31 : 0x975531, 0, 0.755, 1.224 + i * 0.158, 2.36, 0.127, 0.157, 0, false, false);
  s.shape("box", 0x7b3024, 0, 0.591, 1.535, 2.27, 0.238, 0.084, 0, false, false);
  for (const h of [0.492, 0.691]) s.shape("box", 0xf7c068, 0, h, 1.578, 2.27, 0.025, 0.014, 0, false, false);
  for (const a of [-1, 1]) s.shape("box", 0x563323, a * 0.975, 0.34, 1.37, 0.085, 0.757, 0.093, 0, false, false);
  for (let index = -7; index <= 7; index++) {
    for (const sign of [-1, 1])
      s.rail(0xffc876, [index * 0.142, 0.662, 1.584], [index * 0.142 + sign * 0.071, 0.59, 1.584], 0.008, false);
    s.shape("sphere", index % 2 ? 0xf8b742 : 0xbdd9bf, index * 0.142, 0.582, 1.584, 0.021, 0.021, 0.009);
  }
  s.finish();
  const choices = gifts.filter(([id]) => !deliveries.slice(0, mode).some((task) => task.answer === id));
  const presents = choices.map(([id, label, name], i) => {
    const object = new T.Group();
    root.add(object);
    const home = new T.Vector3((i - (choices.length - 1) / 2) * 0.519, 0.825, 1.253);
    const model = prop(object, kit, name, 0, 0, 0, [1, 0.917, 0.777][gifts.findIndex((v) => v[0] === id)]);
    if (id === "mittens") {
      model.position.set(-0.03, 0.053, -0.212);
      model.rotation.x = -Math.PI / 2;
      model.rotation.y = 0.261;
    } else if (id === "cones") model.rotation.z = 0.126;
    object.position.copy(home);
    const shade = contact(root, home.x, home.y, 0.08 + home.z, 0.545, 0.604);
    return { id, label, object, model, home, shade };
  });
  const receive = new T.Vector3(),
    aim = new T.Vector3(),
    hand = new T.Vector3(),
    from = new T.Vector3();
  let stage = "offer",
    picked,
    age = 0,
    since = 0,
    drag = false,
    refuse = 0;
  function touch(e) {
    if (stage !== "offer") return;
    if (e.type === "start") {
      picked = presents.find((p) => p.id === e.name);
      drag = false;
      refuse = 0;
      return;
    }
    if (!picked) return;
    if (e.type === "move") {
      const p = deck.through(e, "z", root.position.z + 1.039);
      if (p) {
        hand.copy(p).sub(root.position);
        hand.x = clamp(hand.x, -0.875, 0.87);
        hand.y = clamp(hand.y - 0.069, 0.826, 1.7);
        hand.z = clamp(1.232 - 1.14 * (hand.y - 0.823), 0.554, 1.24);
        drag = true;
      }
    }
    if (e.type === "end" && (e.tap || e.over === "host" || e.y < e.startY - 42)) {
      from.copy(picked.object.position);
      age = 0;
      stage = "reach";
      drag = false;
    } else if (e.type === "end" || e.type === "cancel") {
      picked = null;
      drag = false;
    }
  }
  function frame(dt, t) {
    since += dt;
    age += dt;
    refuse = Math.max(0, refuse - dt);
    const gave = stage === "thanks";
    const reach = stage === "reach";
    const accept = gave ? 1 : reach ? smooth(0, 0.626, age) : 0;
    const crowd = cam.aspect < 0.82;
    const height = crowd ? 1.79 : 1.822;
    const pull = gave ? smooth(0.11, 1.111, age) : 0;
    const clock = state.still ? 0 : t;
    cam.position.set(x + 0.056, y + height + pull * 0.421, z + 0.778 + pull * 0.849);
    cam.lookAt(x, y + 1.236 + 0.148 * pull, z - 1.189);
    cam.zoom = clamp(cam.aspect * (crowd ? 1.246 : 1.052), 0.413, 1.146);
    cam.updateProjectionMatrix();
    host.root.position.z = -0.336 * (1 - smooth(0, 0.473, since));
    host.update(dt, clock, {
      serve: accept * 0.928,
      grip: accept,
      wave: since < 0.721 && !picked ? 1 : 0,
      look: refuse ? Math.sin(refuse * 13) * 0.422 : picked ? picked.object.position.x * 0.461 : 0,
      nod: accept ? Math.sin(age * 6) : 0.35 * Math.sin(t * 1.283),
    });
    receive.set(0, picked?.id === "mittens" ? 1.214 : 1.033, 0.527);
    for (const gift of presents) {
      const current = gift === picked;
      aim.copy(gift.home);
      if (current && drag) aim.copy(hand);
      if (current && (reach || gave)) {
        aim.copy(from).lerp(receive, accept);
        aim.y += 0.176 * Math.sin(Math.PI * accept);
        if (gift.id === "mittens") {
          aim.y += 0.023 * accept;
          gift.model.rotation.x = mix(-Math.PI / 2, -0.733, accept);
        }
      } else if (gift.id === "mittens") gift.model.rotation.x = -Math.PI / 2;
      gift.object.position.lerp(aim, reach ? 0.923 : 1 - Math.exp(-dt * 16));
      gift.shade.visible = !current;
      if (gave && !current) {
        gift.object.visible = false;
        gift.shade.visible = false;
      }
      if (!gave && !reach) {
        const location = gift.object.position.clone().add(root.position);
        location.y += gift.id === "mittens" ? 0.068 : 0.235;
        deck.mark(gift.id, location, gift.label, {
          mesh: gift.object,
          style: current && drag ? "clear" : "tag",
          radius: 45,
          oy: 39,
        });
      }
    }
    if (!gave && !reach)
      deck.mark("host", [x, y + 1.701, z - 2.183], task.to, { style: "clear", mesh: host.actor, radius: 67 });
    if (reach && age >= 0.691) {
      action("offer", picked.id);
      if (picked.id === task.answer) {
        stage = "thanks";
        age = 0;
      } else {
        stage = "offer";
        refuse = 1.821;
        picked = null;
      }
    }
    const destination = final
      ? "下车逛面包房|Visit the bakery"
      : tr("下一站|Next stop") + " · " + tr(byId[deliveries[mode + 1].place].name);
    say({
      title: tr(byId[task.place].name) + " · " + tr(task.to),
      back: "下车|Leave",
      count: mode + Number(gave) + " / 3",
      hint: gave
        ? task.reply
        : refuse > 0
          ? "这件先收着，看看还有什么|Try a different gift"
          : tr(task.wish) + tr("　向上递出年礼|   Lift the gift"),
      actions: gave ? [[final ? "close" : "depart", destination]] : [],
    });
  }
  return {
    touch,
    frame,
    hideLocal: [10, 7, 11][mode],
    command(id) {
      if (id === "depart" && stage === "thanks") {
        audio.cue("bell");
        action("depart");
      }
    },
  };
}
