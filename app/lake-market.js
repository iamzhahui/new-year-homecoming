import * as T from "three";
import { shops, dist } from "./lake-route.mjs";
import { defaultLamp, defaultTea, silks, fringes, wishes } from "./lake-craft.mjs";

export function market({ add, solid, scene, labels, skiff, api }) {
  const wood = 0x57281b,
    gold = 0xd2a55c;
  const [tea, silk] = shops;
  const decor = [];
  function script(text, x, y, z, w, h, bg, ink, vertical = false) {
    const board = document.createElement("canvas");
    board.width = vertical ? 128 : 768;
    board.height = vertical ? 896 : 192;
    const c = board.getContext("2d");
    c.fillStyle = bg;
    c.fillRect(0, 0, board.width, board.height);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = ink;
    c.font = "bold " + (vertical ? 89 : 149) + 'px "STKaiti","KaiTi","Songti SC",serif';
    for (const [k, ch] of Array.from(text).entries()) {
      const f = 0.075 + (0.85 * (k + 0.5)) / text.length;
      c.fillText(ch, vertical ? 64 : board.width * f, vertical ? board.height * f : 99);
    }
    c.strokeStyle = "#f9c281";
    c.lineWidth = 3;
    c.strokeRect(5, 5, board.width - 10, board.height - 10);
    const tex = new T.CanvasTexture(board);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    labels.push(tex);
    const item = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }));
    item.position.set(x, y, z);
    scene.add(item);
    decor.push(item);
  }
  script("南屏晚钟", 0, 5.67, 146.853, 3.11, 0.68, "#27221d", "#fed27b");
  const bellTablet = decor.pop();
  bellTablet.rotation.y = Math.PI;
  solid(-2, -0.23, -103.6, 26, 1.85, 12.2, 0x97866b);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 24; i++)
      solid(
        -14.42 + i * 1.08,
        0.736,
        -98.76 - j * 0.754,
        1.074,
        0.087,
        0.746,
        i % 3 === 0 ? 0xb4ad9c : 0xbeb6a4,
      );
  for (let i = 0; i < shops.length; i++) {
    const [x, z] = shops[i];
    decor.push(add("LakesideHouse", [x, z]));
    script(["湖畔茶寮", "西湖绢灯"][i], x, 3.977, z + 3.673, 2.73, 0.538, "#302522", "#ffdc8b");
    const couplets =
      i === 0 ? ["一盏春茶暖万家", "半窗湖色迎新岁"] : ["千家灯火报春来", "一线金丝牵福至"];
    for (const s of [-1, 1]) {
      script(
        couplets[+(s > 0)],
        x + s * 1.6,
        2.38,
        z + 3.59,
        0.28,
        2.24,
        "#a72316",
        "#ffdb8f",
        true,
      );
      solid(x + s * 1.6, 2.38, z + 3.313, 0.292, 2.29, 0.056, wood);
      for (const h of [1.241, 3.51]) solid(x + s * 1.6, h, z + 3.315, 0.34, 0.039, 0.066, gold);
    }
  }
  for (const x of [-14.2, -2, 10.2]) add("Beacon", [x, -99.62], 0.76);
  decor.push(add("TeaService", tea), add("SilkStock", silk));
  const pot = add("Teapot", tea);
  function shape(geometry, color, kind) {
    const thing = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color, roughness: kind === "water" ? 0.18 : 0.55 }),
    );
    thing.receiveShadow = true;
    thing.castShadow = kind !== "water";
    scene.add(thing);
    return thing;
  }
  const liquid = shape(new T.CylinderGeometry(0.099, 0.097, 0.012, 28), 0xbcad46, "water");
  const stream = shape(new T.CylinderGeometry(0.009, 0.007, 1, 12), 0xe1c768, "water");
  const tray = shape(new T.CylinderGeometry(0.11, 0.089, 0.021, 24), 0xc5b999);
  const treat = shape(new T.CylinderGeometry(0.068, 0.074, 0.068, 12), 0xffd97c);
  const flowers = Array.from({ length: 5 }, () =>
    shape(new T.SphereGeometry(0.012, 8, 4), 0xc8392b),
  );
  const steam = [];
  for (let i = 0; i < 5; i++) {
    const line = new T.BufferGeometry();
    line.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(54), 3));
    const mist = new T.Line(
      line,
      new T.LineBasicMaterial({
        color: 0xfff8e5,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }),
    );
    mist.frustumCulled = false;
    steam.push(mist);
    scene.add(mist);
  }
  function lantern(pos, y, size, parent) {
    const lamp = add("SilkLamp", pos, y, 0, size);
    if (parent) parent.add(lamp);
    const slots = {};
    lamp.traverse((o) => {
      if (o.isMesh && ["Shade", "Fringe"].includes(o.material.name)) {
        const name = o.material.name;
        o.material = slots[name] = o.material.clone();
      }
    });
    const stamp = document.createElement("canvas");
    stamp.width = stamp.height = 256;
    const tex = new T.CanvasTexture(stamp);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    labels.push(tex);
    const face = new T.Mesh(
      new T.CircleGeometry(0.16, 40),
      new T.MeshBasicMaterial({ map: tex, alphaTest: 0.35, side: T.DoubleSide }),
    );
    face.position.z = 0.368;
    lamp.add(face);
    const other = face.clone();
    other.position.z = -0.368;
    other.rotation.y = Math.PI;
    lamp.add(other);
    let key;
    function style(design, night) {
      const { silk, fringe, wish } = design;
      slots.Shade.emissiveIntensity = night ? 0.96 : 0.34;
      slots.Fringe.emissiveIntensity = night ? 0.36 : 0.09;
      const id = [silk, fringe, wish].join();
      if (id === key) return;
      key = id;
      slots.Shade.color.set(silks[silk][2]);
      slots.Shade.emissive.copy(slots.Shade.color);
      slots.Fringe.color.set(fringes[fringe][2]);
      slots.Fringe.emissive.copy(slots.Fringe.color);
      const ctx = stamp.getContext("2d");
      ctx.fillStyle = "#ffe8a7";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "#a4531b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(128, 128, 118, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = silk === 1 ? "#24525c" : "#9e2216";
      ctx.font = 'bold 166px "STKaiti","KaiTi","Songti SC",serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(wishes[wish][0], 128, 139);
      tex.needsUpdate = true;
    }
    return { lamp, style };
  }
  const counter = lantern([silk[0], silk[1] - 0.52], 2.51, 1);
  const bow = lantern([-0.39, -1.46], 1.18, 0.64, skiff);
  const pole = shape(new T.CylinderGeometry(0.014, 0.023, 1.31, 12), wood);
  pole.position.set(-0.62, 0.91, -1.46);
  skiff.add(pole);
  const rail = shape(new T.CylinderGeometry(0.018, 0.018, 0.32, 12), gold);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(-0.505, 1.55, -1.46);
  skiff.add(rail);
  const lampLight = new T.PointLight(0xff9c45, 0, 3.75);
  lampLight.position.set(-0.34, 1.52, -1.45);
  skiff.add(lampLight);

  const tip = new T.Vector3(),
    target = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);
  return function animate(cam, t, night, still) {
    const order = api.workshop;
    const localLamp = api.keepsakes?.lamp;
    const candidate = order?.id === 1 ? order.choice : localLamp || defaultLamp;
    const design = api.activity?.design || localLamp || defaultLamp;
    const lit = api.activity?.id === "three-pools" ? api.activity.lamp : !!localLamp || !!api.lit;
    rail.visible = pole.visible = bow.lamp.visible = lit;
    bow.style(design, night);
    lampLight.intensity = lit && skiff.visible && night ? 3 : 0;
    bow.lamp.rotation.z = still ? 0 : 0.054 * Math.sin(t * 2);
    bellTablet.visible = Math.hypot(cam.position.x, cam.position.z - 151) < 58;
    const nearby = dist([cam.position.x, cam.position.z], tea) < 93;
    for (const o of decor) o.visible = nearby;
    counter.lamp.visible = nearby;
    if (nearby) {
      counter.style(candidate, night);
      counter.lamp.rotation.y = still ? 0 : 0.116 * Math.sin(t * 0.84);
    }
    const { cup, pastry } = order?.id === 0 ? order.choice : api.keepsakes?.tea || defaultTea;
    const age = order?.id === 0 && order.poured ? (performance.now() - order.poured) * 0.001 : -1;
    const dx = cup === 0 ? -0.284 : 0.284;
    const lift =
      age < 0 || still
        ? 0
        : T.MathUtils.smoothstep(age, 0, 0.62) * (1 - T.MathUtils.smoothstep(age, 1.94, 2.51));
    const tilt =
      age < 0 || still
        ? 0
        : T.MathUtils.smoothstep(age, 0.51, 0.91) * (1 - T.MathUtils.smoothstep(age, 1.62, 2.07));
    pot.visible = tray.visible = treat.visible = nearby;
    const tx = tea[0],
      tz = tea[1];
    pot.position.set(
      tx + T.MathUtils.lerp(-0.21, dx * 0.15, lift),
      1.697 + 0.521 * lift,
      tz + T.MathUtils.lerp(-0.786, -0.682, lift),
    );
    // Pour from the back of the table so the pot remains in frame on either cup.
    pot.rotation.set(0, T.MathUtils.lerp(0, dx < 0 ? -2.01 : -1.13, lift), -0.79 * tilt, "YXZ");
    liquid.visible = nearby && (age > 0.94 || (age >= 0 && still));
    const amount = still ? 1 : T.MathUtils.smoothstep(age, 0.78, 1.78);
    liquid.position.set(tx + dx, 1.764 + 0.049 * amount, tz - 0.17);
    liquid.scale.set(0.65 + 0.35 * amount, 1, 0.65 + 0.35 * amount);
    stream.visible = nearby && tilt > 0.45;
    if (stream.visible) {
      tip.set(0.454, 0.346, 0).applyQuaternion(pot.quaternion).add(pot.position);
      target.copy(liquid.position);
      stream.position.copy(target).lerp(tip, 0.5);
      stream.scale.y = tip.distanceTo(target);
      stream.quaternion.setFromUnitVectors(axis, tip.sub(target).normalize());
    }
    for (const [i, line] of steam.entries()) {
      line.visible = liquid.visible && !still;
      if (!line.visible) continue;
      const buffer = line.geometry.attributes.position;
      const k = (t * 0.62 + i * 0.2) % 1;
      for (let j = 0; j < 18; j++) {
        const f = j / 17;
        buffer.setXYZ(
          j,
          tx + dx + 0.03 * Math.sin(i + f * 4 + t * 2) + 0.081 * (k + f * 0.18),
          1.822 + k * 0.27 + f * 0.097,
          tz - 0.17 + 0.03 * Math.cos(i + t + f * 4),
        );
      }
      line.material.opacity = 0.27 * (1 - k);
      buffer.needsUpdate = true;
    }
    tray.position.set(tx + 0.555, 1.697, tz - 0.157);
    treat.position.set(tx + 0.555, 1.74, tz - 0.157);
    treat.material.color.set([0xffdc98, 0xffaca0, 0xbacc84][pastry]);
    for (const [i, petal] of flowers.entries()) {
      petal.visible = nearby;
      petal.position.set(
        tx + 0.555 + 0.02 * Math.sin(i * 1.256),
        1.777,
        tz - 0.157 + 0.02 * Math.cos(i * 1.256),
      );
    }
  };
}
