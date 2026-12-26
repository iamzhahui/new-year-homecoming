import { floorClear, waysAround, pavilions } from "./lake-layout.mjs";
// West-bank side trip. Same metre grid as the rest of the lake. The lane
// follows the water's edge; two spurs pass through the garden and the tea fields.
export const westPath = [
  [-98, -82],
  [-111, -85],
  [-136, -83],
  [-158, -71],
  [-171, -57],
  [-171, -32],
  [-171, -11],
  [-171, 15],
  [-171, 41],
  [-164, 58],
  [-157, 70],
  [-155, 87],
  [-148, 94],
  [-138, 98],
];
const guo = [westPath[5], [-166, -32], [-159, -32], [-155.96, -27.4], pavilions[4].slice(0, 2)];
const mao = [westPath[7], [-181, 15], [-187, 9], [-197, 9], [-204, 2], [-212, 2]];
const reed = [westPath[9], [-157, 54], [-151, 54]];
export const westLines = [westPath, guo, mao, reed];

export const westStops = [
  {
    name: "西里湖",
    en: "West Inner Lake",
    p: westPath[2],
    aim: [-107, -40],
    caption: "水面向南展开，隔着西里湖望苏堤。",
    action: "听橹看船",
  },
  {
    name: "郭庄水榭",
    en: "Guo Garden",
    p: guo[1],
    aim: [-154, -32],
    caption: "从洞门望进去，把一枝梅和一角飞檐框在一起。",
    action: "隔窗寻梅",
  },
  {
    name: "杨公堤",
    en: "Yang Causeway",
    p: [-171, 2],
    aim: [-171, 42],
    caption: "过桥往西走，沿着水边古道就到茅家埠。",
    action: "桥头听水",
  },
  {
    name: "茅家埠茶径",
    en: "Maojiabu Tea Trail",
    p: mao[4],
    aim: [-209, -4],
    caption: "冬日茶垄常绿，从石板路回望来时的水路。",
    action: "茶山迎春",
  },
  {
    name: "芦苇湾",
    en: "Reed Inlet",
    p: reed[1],
    aim: [-146, 46],
    caption: "风吹芦花，这片游戏里的浅湾常有白鹭飞过。",
    action: "静候白鹭",
  },
];
export const guoWall = -162.7;
export const westInteriors = [
  [-166.8, -149, -39, -22],
  [-216, -194, -6, 19],
];
export function onDeck([x, z]) {
  return (
    (x > -193.56 && x < -174.42 && z > 6 && z < 18) || (x > -161.23 && x < -149 && z > 51 && z < 57)
  );
}
export function distance(p, a, b) {
  const x = b[0] - a[0],
    y = b[1] - a[1];
  const f = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y)));
  return Math.hypot(p[0] - a[0] - x * f, p[1] - a[1] - y * f);
}
export const westBridges = [-44.5, 2, 28];
export function westWalk(p) {
  const [x, z] = p;
  if (x > -94 || z < -89 || x < -217 || z > 101 || !floorClear(p)) return false;
  // The garden lawn touches the flank of the first arch. Enter it
  // through a landing, never sideways through the stone parapet.
  const across = Math.abs(x + 171);
  if (across > 2.34 && across < 4.18 && westBridges.some((h) => Math.abs(z - h) < 12.16))
    return false;
  if (
    x > -166 &&
    x < -160 &&
    z > -42 &&
    z < -19 &&
    Math.abs(x - guoWall) < 0.4 &&
    Math.abs(z + 32) > 1.02
  )
    return false;
  if (x < -194 && z < 0.15 && z > -6) return false;
  if (x < -194 && z > 11.12 && z < 19 && (x < -204 || x > -196)) return false;
  if (westInteriors.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)) return true;
  return westLines.some((line, i) =>
    line.some((q, k) => k > 0 && distance(p, q, line[k - 1]) < (i === 0 ? 2.34 : 1.39)),
  );
}
export const westNodes = [...westLines.flat(), ...waysAround[4], ...waysAround[5]].filter(westWalk);
export function westRise([x, z]) {
  if (Math.abs(x + 171) > 3.45) return 0;
  return Math.max(0, ...westBridges.map((center) => 1.55 * (1 - ((z - center) / 12) ** 2)));
}

export function reedClear(p, scale) {
  // Keep seed heads clear even when the clump leans over the water.
  const margin = 1.65 * scale + 0.24;
  return (
    westLines.every((line, j) =>
      line.every(
        (q, k) => k === 0 || distance(p, q, line[k - 1]) > (j === 0 ? 3.46 : 1.61) + margin,
      ),
    ) &&
    !westInteriors.some(
      ([a, b, c, d]) =>
        p[0] > a - margin && p[0] < b + margin && p[1] > c - margin && p[1] < d + margin,
    )
  );
}
