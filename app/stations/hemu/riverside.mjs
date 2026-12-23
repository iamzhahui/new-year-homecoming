import * as T from "three";
import { glows } from "./weather.mjs";
import { ground, mix, river, smooth } from "./valley.mjs";
import { staticArt, texture } from "./art.mjs";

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

function prints(kit, kind) {
  const group = new T.Group();
  const s = staticArt(group, kit);
  const patch = (x, z, w, d) => {
    const y = ground(x, z);
    s.shape("sphere", 0x587695, x, y + 0.012, z, w, 0.053, d, 0, false, false);
  };
  for (let i = 0; i < 5; i++) {
    const z = -22.42 - i * 0.74,
      x = -32 + (i % 2 ? -0.162 : 0.162);
    if (kind === 0) {
      for (let j = 0; j < 10; j++) {
        const a = Math.PI * (0.22 + j * 0.173);
        patch(x + 0.123 * Math.cos(a), z - 0.139 * Math.sin(a), 0.043, 0.051);
      }
    } else if (kind === 1) {
      patch(x, z, 0.125, 0.165);
      patch(x, z + 0.231, 0.092, 0.059);
    } else {
      patch(x - 0.116, z - 0.155, 0.07, 0.166);
      patch(x + 0.116, z - 0.155, 0.07, 0.166);
      patch(x - 0.055, z + 0.097, 0.056, 0.071);
      patch(x + 0.067, z + 0.218, 0.053, 0.064);
    }
  }
  s.finish();
  return group;
}
export function riverside(root, kit) {
  const current = leafModel();
  current.visible = false;
  root.add(current);
  const paths = [0, 1, 2].map((i) => prints(kit, i));
  for (const p of paths) {
    p.visible = false;
    root.add(p);
  }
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
  let start, prior;
  return function watch(cam, player, t, puzzle, lit, light) {
    if (puzzle !== prior) {
      prior = puzzle;
      start = t;
    }
    const leaf = puzzle?.id === "bridge";
    current.visible = leaf;
    rows.forEach(({ trail, halo }, i) => {
      trail.visible = puzzle?.id === "east" ? i < puzzle.lights : lit;
      halo.opacity = 0.18 + 0.51 * light;
    });
    paths.forEach((path, i) => {
      path.visible = puzzle?.id === "birch" && puzzle.choice === i;
    });
    if (!puzzle) return;
    player.group.visible = false;
    const age = t - start;
    if (leaf) {
      const r = river(-28);
      const progress = puzzle.solved ? 1 : smooth(0, 3.05, age);
      const passed = puzzle.solved ? smooth(0, 2.7, age) : 0;
      current.position.set(
        mix(-35.1, -31.4, progress) + 9 * passed,
        -0.973,
        r +
          [-3.49, 0.4, 3.49][puzzle.choice] * smooth(0.02, 0.84, progress) +
          Math.sin(age * 2) * (0.34 - 0.27 * progress),
      );
      current.rotation.set(-Math.PI / 2, 0.03 * Math.sin(t), Math.sin(t * 1.42) * 0.22, "YXZ");
      cam.position.set(-39.45, cam.aspect < 0.8 ? 10 : 7.9, r);
      cam.lookAt(-31 + passed * 3.5, -0.65, r);
    } else if (puzzle.id === "birch") {
      cam.position.set(-32, ground(-32, -24) + (cam.aspect < 0.8 ? 5.08 : 4.76), -21.67);
      cam.lookAt(-32, ground(-32, -24), cam.aspect < 0.8 ? -23.68 : -23.39);
    } else if (puzzle.id === "east") {
      cam.position.set(36, cam.aspect < 0.8 ? 4.5 : 3.31, river(36) - (cam.aspect < 0.8 ? 14.33 : 12.56));
      cam.lookAt(36, 1, river(36) + 1);
    }
  };
}
