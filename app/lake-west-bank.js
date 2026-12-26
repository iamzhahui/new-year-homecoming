import { pavilions, guoPlums, guoRocks, teaPlums, westLamps, teaBaskets } from "./lake-layout.mjs";
import { westLines, westBridges, guoWall, onDeck, reedClear } from "./lake-west.mjs";

export function westShore({ add, solid, round, rand }) {
  const grass = 0x8b925b,
    stone = 0x867f6d;
  for (const [j, path] of westLines.entries()) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][1] - z;
      const ang = Math.atan2(dx, dz),
        length = Math.hypot(dx, dz);
      const at = (t, l = 0) => [x + (dx * t + dz * l) / length, z + (dz * t - dx * l) / length];
      const ford =
        j === 0 && x === -171 && westBridges.some((h) => Math.abs(h - z - dz * 0.5) < 0.1);
      const width = j === 0 ? 6.92 : 3.22;
      if (ford) add("StoneBridge", at(length * 0.5), 0.78);
      // The boardwalk starts at the waterline. Its first and last landings
      // are open so that a post cannot block a turn or the walking lane.
      const deck = j === 2 || j === 3;
      const wet = onDeck;
      if (deck) {
        for (const side of [-1, 1]) {
          const start = i === 1 ? 3.61 : 0.65;
          const finish = j === 2 && i === 3 ? length - 3.54 : length - 0.66;
          if (!wet(at((start + finish) / 2)) || finish <= start) continue;
          const [a, b] = at((start + finish) * 0.5, side * 1.51);
          for (const [y, h] of [
            [1.055, 0.048],
            [1.396, 0.085],
          ])
            solid(a, y, b, 0.095, h, finish - start + 0.04, 0x713e2a, ang);
          const posts = Math.ceil((finish - start) / 1.86);
          for (let k = 0; k <= posts; k++) {
            const [m, p] = at(start + ((finish - start) * k) / posts, side * 1.51);
            solid(m, 0.53, p, 0.13, 1.88, 0.13, 0x573327, ang);
            solid(m, 1.476, p, 0.178, 0.063, 0.178, 0xc29557, ang);
          }
        }
      }
      const n = Math.ceil(length / (deck && wet(at(length / 2)) ? 0.26 : 1.1)),
        step = length / n;
      for (let h = 0; h < n; h++) {
        const t = (h + 0.5) * step,
          [u, w] = at(t);
        if (ford && Math.abs(t - length * 0.5) < 11.9) continue;
        if (deck && wet([u, w])) {
          solid(
            u,
            0.644,
            w,
            width,
            0.256,
            step - 0.007,
            [0x956342, 0x935d40, 0x8e573a, 0x835238][h % 4],
            ang,
          );
          continue;
        }
        if (deck) {
          if ((j === 2 && u < -204) || (j === 2 && u > -174.42) || (j === 3 && u < -161.23))
            continue;
          for (const side of [-1, 0, 1]) {
            const [m, p] = at(t, side * 1.013);
            solid(m, 0.728, p, 1.002, 0.092, step - 0.012, 0xaea48e, ang);
          }
          continue;
        }
        solid(u, -0.22, w, width, 1.8, step + 0.03, stone, ang);
        const lanes = j === 1 ? 3 : 5;
        for (let k = 0; k < lanes; k++) {
          const [a, b] = at(t, (k - (lanes - 1) / 2) * 1.06);
          solid(
            a,
            0.72,
            b,
            1.051,
            0.122,
            step - 0.008,
            [0xc3baa4, 0xbcb19e, 0xb7b2a3][(i + h + k) % 3],
            ang,
          );
        }
        if (j !== 0) continue;
        for (const side of [-1, 1]) {
          const [a, b] = at(t, 3.02 * side);
          solid(a, 0.69, b, 0.776, 0.16, step + 0.011, grass, ang);
          if (
            (h === 4 || h === 15) &&
            Math.abs(b + 32) > 7 &&
            Math.abs(b - 15) > 6 &&
            u < -117 &&
            Math.abs(u + 136) > 4 &&
            b < 74
          ) {
            add(
              (h + i + side) % 3 ? "Plum" : "Willow",
              [a, b],
              0.75,
              rand() * 5,
              0.83 + rand() * 0.24,
            );
          }
        }
      }
      if (j === 1 && i < path.length - 1) {
        solid(path[i][0], 0.713, path[i][1], 1.607, 0.12, 1.607, 0xbcb29f, 0, round);
      }
      if (deck && i < path.length - 1 && wet(path[i])) {
        // Round off the outside of each bend instead of leaving a wedge of water.
        solid(path[i][0], 0.612, path[i][1], 1.612, 0.287, 1.612, 0x785339, 0, round);
      }
      if (!j && i < path.length - 1) {
        const [m, n] = path[i];
        solid(m, -0.16, n, 3.39, 1.83, 3.39, 0x978e75, 0, round);
      }
    }
  }
  // Several guide lights sit beyond the deck rail or the end of a bank.
  // Use a stone pile rooted below the waterline at every shore-side light.
  function light(x, z, k, angle = 0) {
    solid(x, -0.081, z, 0.29 * k, 1.58, 0.29 * k, stone, 0, round);
    solid(x, 0.727, z, 0.313 * k, 0.084, 0.313 * k, 0xae9d82, 0, round);
    add("Beacon", [x, z], 0.768, angle, k);
  }
  for (const [x, z] of [
    [-137, -86],
    [-155, -76],
    [-174, -55],
    [-168, -13],
    [-174, 11.8],
    [-167, 41],
    [-165.8, 61.2],
    [-158.92, 80],
  ])
    light(x, z, 0.9);
  // Guo Garden. The gate faces west. Its open circle frames garden, plum and lake.
  // Keep the abutment and end of the white wall behind the parapet.
  solid(-157.46, -0.35, -30.5, 18.72, 2.14, 18.72, grass);
  solid(-167.2, -0.35, -26.71, 0.8, 2.14, 11.14, grass);
  add("MoonGate", [guoWall, -32], 0.78, -Math.PI / 2);
  add("Pavilion", pavilions[4], 0.77, ...pavilions[4].slice(2));
  for (const [x, z, a, k] of guoPlums) add("Plum", [x, z], 0.746, a, k);
  for (const [x, z, a, k] of guoRocks) add(k > 0.5 ? "LakeRock0" : "LakeRock1", [x, z], 0.72, a, k);
  for (let i = 0; i < 13; i++) {
    const x = -150 - i * 1.31;
    solid(x, 1.94, -39.57, 1.32, 2.44, 0.32, 0xe3dcc7);
    solid(x, 3.21, -39.57, 1.32, 0.162, 0.52, 0x394347);
  }
  // The winter tea garden, with a clear stone lane and woven baskets.
  solid(-206, -0.36, 7, 25, 2.14, 31, grass);
  for (let i = 0; i < 19; i++) solid(-195.02 - i * 1.2, 0.738, 2, 1.193, 0.081, 3.05, 0xada393);
  for (const [x, z, yaw] of teaBaskets) add("TeaBasket", [x, z], 0.709, yaw);
  add("Pavilion", pavilions[5], 0.74, ...pavilions[5].slice(2));
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 6; i++) {
        const x = -214.51 + i * 3.64 + 0.35 * Math.sin(j);
        const z = side === 1 ? 12.25 + 2.15 * j : -1.56 - j * 1.54;
        if (side > 0 && x > -205 && x < -195 && z < 20) continue;
        solid(x, 0.72 + j * 0.108, z, 3.65, 0.09 + j * 0.22, 1.52, 0x737849);
        add("TeaRow", [x, z], 0.739 + j * 0.22, Math.sin(j) * 0.07, 1.012);
      }
    }
  }
  for (const [x, z] of teaPlums) add("Plum", [x, z], 0.762, rand() * 6, 0.93);
  for (const [x, z] of westLamps) light(x, z, 0.74, -0.17);
  function reed(q, angle, scale) {
    if (reedClear(q, scale)) add("Reeds", q, -0.076, angle, scale);
  }
  for (let i = 0; i < 58; i++) {
    const a = i * 2.4;
    let x = -156 + Math.sin(a) * (3 + rand() * 6),
      z = 47 + Math.cos(a) * (2 + rand() * 4);
    if (i >= 33) {
      x = -184 + Math.sin(a) * 6;
      z = 18 + rand() * 5;
    }
    reed([x, z], rand() * 6, (z > 48 && x < -149 ? 0.51 : 0.72) + rand() * 0.29);
  }
  for (let i = 0; i < 14; i++)
    reed([-150 + Math.sin(i * 0.42) * 5.5, 54.2 + Math.cos(i * 0.42) * 3.53], rand() * 6, 0.64);
  for (let i = 0; i < 18; i++) {
    const z = -74 + i * 8.2;
    if (Math.abs(z - 11) < 25) continue;
    const x = -195 + Math.cos(i * 0.64) * 10;
    solid(x, -0.87, z, 10.74, 2.79, 10.87, 0x636c48, 0, round);
    add(i % 2 ? "Plum" : "Willow", [x, z], 0.54, i, 0.9 + 0.6 * rand());
  }
}
