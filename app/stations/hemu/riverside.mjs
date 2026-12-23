import * as T from "three";
import { glows } from "./weather.mjs";
import { clamp, mix, river, smooth } from "./valley.mjs";
import { meshIn, staticArt, texture } from "./art.mjs";

function leafModel() {
  // A birch leaf with a toothed edge and a pale central vein.
  const map = texture(192, 256, (g) => {
    g.beginPath();
    g.moveTo(96, 8);
    for (const s of [1, -1])
      for (let i = 0; i <= 38; i++) {
        const t = s === 1 ? i / 38 : 1 - i / 38;
        const r = (i % 2 ? 68 : 78) * Math.sin(Math.PI * t) * (0.65 + 0.65 * t);
        g.lineTo(96 + s * r, t * 205 + 9);
      }
    g.fillStyle = "#ee4a21";
    g.fill();
    g.strokeStyle = "#ffc259";
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(96, 33);
    g.lineTo(96, 250);
    g.stroke();
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(96, 96 + i * 29);
        g.lineTo(96 + s * (24 + i * 6), 58 + i * 29);
        g.stroke();
      }
  });
  return new T.Mesh(new T.PlaneGeometry(1.21, 1.63), new T.MeshBasicMaterial({ map, alphaTest: 0.4 }));
}

// Matched pairs remain part of the walkable bridge after the game ends.
export function riverside(root, kit) {
  const rows = [1, 0, -1, -2].map((j) => {
    const trail = new T.Group(),
      f = staticArt(trail, kit),
      bulbs = [];
    for (const side of [-1, 1]) {
      const x = 36 + side * 2.51,
        z = river(36) + j * 2.55;
      f.place("Silk", x, z, 0, 0.89, 1.84);
      f.rail(0x674835, [x, 1.25, z], [x, 2.32, z], 0.038);
      bulbs.push([x - 0.21 * side, 1.84, z]);
    }
    f.finish();
    root.add(trail);
    return { trail, halo: glows(trail, bulbs, 2.36, 0xffb560) };
  });
  return (lit, light, count) => {
    rows.forEach(({ trail, halo }, i) => {
      trail.visible = count == null ? lit : i < count;
      halo.opacity = 0.18 + 0.51 * light;
    });
  };
}

const lanes = [-3.22, 0.17, 3.194];
export function leafPath(age, choice) {
  const a = clamp(age / 5, 0, 1);
  return [-37.49 + 6.02 * a, lanes[choice] * smooth(0.08, 0.74, a) + Math.sin(age * 2.32) * (0.41 - 0.35 * a)];
}
export function netCatches(side, leaf) {
  return Math.abs(side - leaf) <= 0.96;
}
const amber = 0xf7b858;

export function catching({ root, kit, deck, cam, audio, save, say, book, state }) {
  const leaf = leafModel();
  root.add(leaf);
  const r = river(-28),
    net = new T.Group();
  root.add(net);
  const bamboo = new T.MeshLambertMaterial({ color: 0xb47545 });
  const rim = new T.MeshBasicMaterial({ color: amber });
  const ring = meshIn(net, new T.TorusGeometry(0.984, 0.062, 7, 52), rim, 0, 0, 0, false);
  ring.rotation.x = Math.PI / 2;
  // Handle and bindings project toward the upstream rail.
  for (const [y, length, radius, mat] of [
    [1.84, 2, 0.086, bamboo],
    [1.094, 0.19, 0.104, rim],
    [1.392, 0.055, 0.104, rim],
  ]) {
    const handle = meshIn(
      net,
      new T.CylinderGeometry(radius, radius, length, 14),
      mat,
      -y,
      0.435 * (y - 0.927),
      0,
      false,
    );
    handle.rotation.z = 1.158;
  }
  const mesh = texture(256, 256, (g) => {
    g.strokeStyle = "#f0e3b46e";
    g.lineWidth = 2;
    for (const sign of [-1, 1])
      for (let i = -19; i <= 19; i++) {
        g.beginPath();
        g.moveTo(0, i * 24);
        g.lineTo(256, sign * 256 + i * 24);
        g.stroke();
      }
  });
  meshIn(
    net,
    new T.CircleGeometry(0.97, 52),
    new T.MeshBasicMaterial({ map: mesh, transparent: true, depthWrite: false }),
    0,
    -0.03,
    0,
    false,
  ).rotation.x = -Math.PI / 2;
  const foam = new T.MeshBasicMaterial({ color: 0x9aeaf6, transparent: true, opacity: 0.79, depthWrite: false });
  const ripple = meshIn(root, new T.RingGeometry(0.549, 0.573, 48), foam, 0, -1.012, 0, false);
  ripple.rotation.x = -Math.PI / 2;
  const hoops = lanes.map((v, i) => {
    const f = staticArt(root, kit);
    for (const sign of [-1, 1]) {
      const p = [-30.96, -0.924, r + v + sign * 1.046];
      f.shape("sphere", 0xf9ce75, ...p, 0.126, 0.192, 0.126, 0, true, false);
    }
    f.finish();
    const line = meshIn(
      root,
      new T.RingGeometry(0.99, 1.04, 42),
      new T.MeshBasicMaterial({ color: 0xffdea4, transparent: true, opacity: 0.66 }),
      -31.505,
      -0.988,
      r + v,
      false,
    );
    line.rotation.x = -Math.PI / 2;
    return { line, i };
  });
  let choice = 0,
    age = 0,
    side = 0,
    aim = 0,
    result = "",
    timer = 0,
    moved = false;
  function start(last) {
    choice = last == null ? Math.floor(Math.random() * 3) : (last + 1 + Math.floor(Math.random() * 2)) % 3;
    age = timer = 0;
    side = aim = 0;
    result = "";
    moved = false;
    rim.color.setHex(amber);
  }
  start(book.leaf);
  function touch(e) {
    if (result || e.type === "cancel") return;
    if (e.type === "start" && e.name?.startsWith("lane")) {
      aim = lanes[+e.name.at(-1)];
      moved = true;
      audio.cue("weave");
    } else if (e.type === "move" || e.type === "start") {
      const p = deck.through(e, "y", -0.84);
      if (!p) return;
      aim = clamp(p.z - r, -3.89, 3.89);
      moved = true;
    }
  }
  function frame(dt, t) {
    if (!result) {
      age += dt;
      // Hold the first leaf in the current until the player has taken the net.
      if (!moved) age = Math.min(age, 3.72);
      side = mix(side, aim, 1 - Math.exp(-dt * 14));
    } else timer += dt;
    let [x, z] = leafPath(age, choice);
    if (age >= 5 && !result) {
      result = netCatches(side, z) ? "catch" : "miss";
      if (result === "catch") {
        save("bridge", { leaf: choice });
        audio.cue("bell");
        rim.color.setHex(0x93f9dc);
      } else audio.cue("throw");
    }
    const made = result === "catch",
      fail = result === "miss";
    const up = made ? smooth(0, 0.55, timer) * (1 - smooth(1.39, 2, timer)) : 0;
    const release = result ? smooth(0, 3.4, fail ? timer : timer - 1.786) : 0;
    net.position.set(-31.47, -0.91 + up * 1.263, r + side);
    net.rotation.z = up * -0.273;
    x += release * 9.734;
    leaf.position.set(
      x,
      (made && timer < 2 ? -0.811 : -0.961) + 1.263 * up,
      r + z + Math.sin(timer * 2.81) * 0.154 * release,
    );
    leaf.rotation.set(-Math.PI / 2, 0, -0.235 + Math.sin(t * 1.525) * 0.36 + release * 7, "YXZ");
    ripple.visible = !state.still && up < 0.011;
    ripple.position.set(x, -1.013, r + z);
    ripple.scale.setScalar(0.69 + ((t * 1.51) % 1));
    foam.opacity = 0.79 * (1 - ((t * 1.51) % 1));
    const far = cam.aspect < 0.93;
    cam.position.set(-39.433 + release * 5.2, far ? 11.428 : 7.931, r);
    cam.lookAt(-32.525 + release * 9.51, -0.45, r);
    cam.zoom = far ? clamp(cam.aspect * 1.914, 0.43, 1.3) : 1.051;
    cam.updateProjectionMatrix();
    for (const { line, i } of hoops) {
      line.visible = !result && Math.abs(side - lanes[i]) > 1.22;
      if (!result)
        deck.mark("lane" + i, line, ["左孔|Left", "中孔|Middle", "右孔|Right"][i], {
          style: "clear",
          radius: 46,
        });
    }
    say({
      title: "禾木桥 · 捞红叶|Catch a leaf",
      hint: made
        ? "捞到了！放它顺着水穿过桥洞吧|Caught it! Watch it float under the bridge"
        : fail
          ? "叶子溜走啦，贴着它的水路拦住它|It slipped away. Move the net into its path"
          : "左右拖动竹网，在桥洞前接住红叶|Slide the net to catch the leaf before the bridge",
      actions: result
        ? [
            ["again", fail ? "再试一次|Try again" : "再捞一片|Another leaf"],
            ["close", "回桥上|Return", made],
          ]
        : [],
    });
  }
  return {
    touch,
    frame,
    command(id) {
      if (id === "again") start(choice);
    },
  };
}
