export const pavilions = [
  [-105, -90.5],
  [-151, 98.8],
  [137, 81],
  [-52, -109],
  [-153.14, -25.77, Math.PI / 3, 0.83],
  [-200, 16, 0.05, 0.92],
  [-28, 61],
];
export const cats = [
  ["Ginger", 97, -92.5],
  ["InkCat", -5, -99.6],
  ["Calico", 135, 86.1],
  ["Calico", -147, 88],
  ["Ginger", 30, 138],
  ["InkCat", -29, 60.35],
];
export function bench(i, seated = false) {
  const [x, z, angle = 0, k = 1] = pavilions[i];
  const radius = (seated ? 2.46 : 1.89) * k;
  return i === 6
    ? [x + 1.25, z + (seated ? 1.25 : 0.65)]
    : [x + radius * Math.sin(angle + Math.PI / 3), z + radius * Math.cos(angle + Math.PI / 3)];
}
// Coordinates on the lawn are measured along the road (u) and toward it (v).
function lawn(origin, road, layout) {
  const yaw = Math.atan2(road[0] - origin[0], road[1] - origin[1]),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const at = (u, v) => [origin[0] + c * u + s * v, origin[1] - s * u + c * v];
  const acts = layout.map(([u, v]) => at(u, v));
  const mark = (i, x = 0, z = 0) => at(layout[i][0] + x, layout[i][1] + z);
  const lights = [
    [-9, 3.8],
    [-4.75, 3.6],
    [6.68, 3.04],
    [10.94, 1.1],
  ]
    .map(([u, v]) => at(u, v))
    .filter(([x, z]) => [0, 3].every((i) => Math.hypot(acts[i][0] - x, acts[i][1] - z) > 2.35));
  return { origin, yaw, acts, mark, lights };
}
export const lawns = [
  lawn(
    [137, 81],
    [126, 74],
    [
      [-6.35, 5.7],
      [0, 5.85],
      [6.4, 5.94],
      [9.35, 2.2],
    ],
  ),
  lawn(
    [-52, -109],
    [-52, -95],
    [
      [-9.1, 8.3],
      [0, 8.43],
      [9.3, 8.4],
      [14.1, 6.1],
    ],
  ),
];
export const venues = lawns[0].acts.map((_, i) =>
  lawns[0].mark(i, i === 0 ? -2.15 : 0, i === 1 ? 5.9 : i === 0 ? 2.22 : 2.9),
);

// The clearance already includes 22 cm for the visitor. Index the footprint
// once so walking and evaluating a long route only check the current grid cell.
const cells = new Map();
const key = (x, z) => x * 1024 + z;
function barrier([x, z], yaw, width, depth) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const w = width / 2 + 0.22,
    d = depth / 2 + 0.22;
  const size = Math.hypot(w, d);
  const contains = (dx, dz) =>
    Math.abs((dx - x) * c - (dz - z) * s) < w && Math.abs((dx - x) * s + (dz - z) * c) < d;
  for (let i = Math.floor((x - size) / 8); i <= Math.floor((x + size) / 8); i++) {
    for (let j = Math.floor((z - size) / 8); j <= Math.floor((z + size) / 8); j++) {
      if (!cells.has(key(i, j))) cells.set(key(i, j), []);
      cells.get(key(i, j)).push(contains);
    }
  }
}
export function floorClear([x, z]) {
  const group = cells.get(key(Math.floor(x / 8), Math.floor(z / 8)));
  if (!group) return true;
  for (const blocked of group) if (blocked(x, z)) return false;
  return true;
}
export const waysAround = pavilions.slice(0, 6).map(([x, z, yaw = 0, k = 1]) => {
  // Four closed sides of each hexagon carry a bench, its back rail, and
  // a post at either end. The north and south faces stay open.
  const along = (a, r) => [x + k * r * Math.sin(a), z + k * r * Math.cos(a)];
  for (const i of [1, 2, 4, 5]) {
    const a = yaw + (i * Math.PI) / 3;
    barrier(along(a, 2.61), a, 3.36 * k, 0.52 * k);
  }
  const path = [[x, z]];
  for (let i = 0; i < 12; i++) path.push(along(yaw + (i * Math.PI) / 6, 3.95));
  for (const i of [0, 1]) path.push(along(yaw + i * Math.PI, 1.82));
  return path;
});
barrier([-26.75, 62.25], 0, 1.3, 0.43);
export const guoPlums = [
  [-155, -34.9, 0.75, 1.03],
  [-165.27, -36.5, 2, 0.71],
  [-166.15, -23.69, 2.2, 0.91],
  [-160.68, -22.94, 2.9, 0.72],
];
export const guoRocks = [
  [-161, -34.7, 0.4, 0.5],
  [-154.56, -31.26, 0.7, 0.72],
  [-156.35, -35.17, 1, 0.32],
  [-149.56, -31.57, 1.3, 0.64],
];
export const teaPlums = [
  [-216, 2],
  [-213, 7],
  [-199, -6],
  [-211, -5],
];
export const westLamps = [
  [-196, 6.46],
  [-196, 11.52],
  [-178, 17.43],
  [-157, 56.66],
];

export const teaBaskets = [
  [-204.2, -0.26, 0.14],
  [-202.11, -0.51, -0.71],
];
export const shoreRocks = [
  [-111, -88, 1.06, -0.3],
  [-99, -89, 0.83, 1.96],
];
export const bellLights = [
  [-4, 142],
  [4, 142],
];
for (const [x, z, yaw, k] of guoRocks) barrier([x, z], yaw, 2.8 * k, 1.56 * k);
for (const [x, z, k, yaw] of shoreRocks) barrier([x, z], yaw, 2.8 * k, 1.56 * k);
for (const [x, z, yaw] of teaBaskets) barrier([x, z], yaw, 2.16, 0.86);
for (const tree of [...guoPlums, ...teaPlums]) barrier(tree, 0, 0.59, 0.59);
for (const lamp of [...westLamps, ...bellLights]) barrier(lamp, 0, 0.47, 0.47);
barrier([-146, 79.86], 0, 8.2, 0.08);
export const lawnWays = lawns.map(({ acts, mark, yaw, lights }) => {
  for (const q of lights) barrier(q, yaw, 0.4, 0.4);
  const path = [];
  for (const [i, w, d] of [
    [0, 1.97, 0.49],
    [2, 0.72, 0.55],
    [3, 2.46, 0.81],
  ]) {
    barrier(acts[i], yaw, w, d);
    if (i !== 2) barrier(mark(i, 0, -0.53), yaw, i === 0 ? 1.04 : 2.39, 0.62);
    for (const side of [-1, 1]) {
      path.push(mark(i, side * (w / 2 + 0.55), 1.05), mark(i, side * (w / 2 + 0.55), -1.38));
    }
  }
  return path;
});
