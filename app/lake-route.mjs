import { westStops, westWalk, westRise, onDeck } from "./lake-west.mjs";
// X east, Z south. Metres in the compressed game layout.
export const ring = [
  [108, -95],
  [26, -95],
  [-42, -95],
  [-98, -82],
  [-108, -37],
  [-118, 8],
  [-128, 53],
  [-138, 98],
  [-82, 124],
  [-24, 137],
  [27, 135],
  [75, 112],
  [126, 74],
  [155, 24],
  [157, -43],
  [139, -79],
];
export const locations = [
  [83, -95],
  [13, -95],
  [-114, -10],
  [-98, -82],
  [-124, 35],
  [-138, 98],
  [-28, 46],
  [27, 135],
  [0, 136],
  [126, 74],
];
export const ports = [
  [13, -95],
  [126, 74],
  [-138, 98],
  [-28, 46],
];
export const island = [-28, 61];
// The tea grower in Maojiabu and the scholar at Guo Garden stay in place.
export const visitorType = (i) => (i === 32 ? 0 : i === 33 ? 1 : i % 3);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const spans = ring.map((a, i) => {
  const b = ring[(i + 1) % ring.length],
    length = dist(a, b),
    dx = (b[0] - a[0]) / length,
    dz = (b[1] - a[1]) / length;
  return {
    a,
    b,
    length,
    dx,
    dz,
    angle: Math.atan2(dx, dz),
    point: (t, l = 0) => [a[0] + dx * t + dz * l, a[1] + dz * t - dx * l],
  };
});
let total = 0;
for (const s of spans) {
  s.start = total;
  total += s.length;
}
export const lap = total;
export function atRoute(v, l = 0) {
  v = ((v % lap) + lap) % lap;
  const s = spans.findLast((s) => s.start <= v);
  return s.point(v - s.start, l);
}
export function project(p) {
  let min = Infinity,
    out;
  for (const s of spans) {
    const t = Math.max(0, Math.min(s.length, (p[0] - s.a[0]) * s.dx + (p[1] - s.a[1]) * s.dz));
    const pt = s.point(t),
      d = dist(p, pt);
    if (d < min) {
      min = d;
      out = { d, pt, v: s.start + t, s };
    }
  }
  return out;
}
export const bridges = [25, ...Array.from({ length: 6 }, (_, i) => spans[3].start + 15 + i * 30)];
// Local dimensions match the eight-sided stone plinth and its four flights.
export function pagoda(p) {
  const x = Math.abs(p[0] - 37) / 1.22,
    z = Math.abs(p[1] - 152) / 1.22;
  const r = Math.max(x, z, (x + z) * Math.SQRT1_2),
    side = Math.min(x, z);
  const terrace = r > 6.68 && r < 7.59;
  const flight = side < 1.37 && r >= 7.59 && r <= 12.5;
  const outside = r > 8.87 && (side > 2.06 || r > 12.5);
  return {
    walk: terrace || flight || outside,
    terrace,
    rise: terrace ? 3.66 : flight ? 3.66 * Math.min(1, Math.max(0, (12.26 - r) / 4.27)) : 0,
  };
}
export function height(p) {
  if (dist(p, [37, 152]) < 17) return 0.78 + pagoda(p).rise;
  if (westRise(p) > 0) return 0.78 + westRise(p);
  let v = project(p).v;
  return 0.78 + Math.max(0, ...bridges.map((b) => 1.55 * (1 - ((v - b) / 12) ** 2)));
}
export const gardens = [
  [-105, -87, 13],
  [-148, 94, 14],
  [37, 152, 16],
  [137, 81, 13],
  [-52, -109, 21],
];
// The shop front, table clearances and the island boardwalk use the same
// dimensions as the rendered models. The two workshops are optional, not seals.
export const shops = [
  [4, -104],
  [-8, -104],
];
export const stops = [
  ...locations,
  ...shops.map(([x, z]) => [x, z + 1.67]),
  ...westStops.map((item) => item.p),
];
export const stupas = [
  [-35.4, 86],
  [-24.6, 89],
  [-31, 97],
];
export const gardenPaths = [
  [
    [-28, 46],
    [-28, 49.5],
    [-30.6, 52.1],
    [-30.6, 54.5],
    [-28, 57.1],
    island,
    [-28, 64.9],
    [-25.4, 67.5],
    [-25.4, 69.9],
    [-28, 72.5],
    [-28, 76],
  ],
  [[-43, 61], island, [-13, 61]],
];
export const rim = Array.from({ length: 32 }, (_, i) => {
  const a = (i * Math.PI) / 16;
  return [island[0] + 15 * Math.sin(a), island[1] - 15 * Math.cos(a)];
});
export const onIsland = (p) => dist(p, island) < 17;
export function passage(p, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const k = Math.min(
    1,
    Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)),
  );
  return Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dz * k);
}
export function gardenWalk(p) {
  const r = dist(p, island);
  if (r >= 13.36 && r <= 16.14) return true;
  if (r < 2.04) return true;
  return gardenPaths.some((path) =>
    path.some((q, i) => i > 0 && passage(p, path[i - 1], q) < 1.12),
  );
}
export function shopAt(p) {
  return shops.findIndex(
    ([x, z]) => Math.abs(p[0] - x) < 4.4 && p[1] > z - 2.42 && p[1] < z + 3.55,
  );
}
export function woodenPath(p) {
  return (
    dist(p, island) < 13.42 ||
    onDeck(p) ||
    shopAt(p) >= 0 ||
    (p[0] >= -150.28 && p[0] <= -141.72 && p[1] >= 79.68 && p[1] <= 85.64)
  );
}
function terrace([x, z]) {
  if (x < -13.84 || x > 9.84 || z < -106.1 || z > -98) return false;
  if (z > -100.37) return true;
  for (const [cx, cz] of shops) {
    const u = Math.abs(x - cx),
      v = z - cz;
    if (u > 4.22) continue;
    if (v > 2.75) return u < 1.21;
    if (u < 2.01 && v > -1.36 && v < 0.37) return false;
    if (u > 2.21 && u < 4.21 && v > -0.86 && v < 0.55) return false;
    if (u > 2.05 && u < 4.1 && v > 1.05 && v < 2.16) return false;
    return true;
  }
  return false;
}
export function walkable(p) {
  if (Math.abs(p[0] + 105) < 1.27 && Math.abs(p[1] + 87) < 0.56) return false;
  if (dist(p, [37, 152]) < 16.65) return pagoda(p).walk;
  if (Math.abs(p[0]) < 1.45 && p[1] > 145 && p[1] < 148.52) return true;
  if (onIsland(p)) return gardenWalk(p);
  if (terrace(p) || westWalk(p)) return true;
  return (
    project(p).d < 3.43 ||
    (p[0] > -150 && p[0] < -142 && p[1] > 80 && p[1] < 85) ||
    (p[0] > 22 && p[0] < 43 && p[1] >= 127 && p[1] < 146 && dist(p, [37, 152]) > 10) ||
    gardens.some((q) => dist(p, q) < q[2] && dist(p, [37, 152]) > 10) ||
    (p[0] > -16 && p[0] < 16 && p[1] >= 135 && p[1] <= 146)
  );
}
export const navigable = (p) =>
  dist(p, island) > 18.6 &&
  stupas.every((q) => dist(p, q) > 2.65) &&
  project(p).d > 6.35 &&
  spans.reduce(
    (inside, { a, b }) =>
      a[1] > p[1] !== b[1] > p[1] && p[0] < a[0] + ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1])
        ? !inside
        : inside,
    false,
  );
// Choose a tangent around the island or a stone pagoda. Also handle a
// manually steered boat already between two obstacles.
const obstacles = [[island, 19.35, 24.75], ...stupas.map((q) => [q, 3.1, 4.85])];
export function steer(p, dest) {
  const n = dist(p, dest);
  if (n === 0) return dest;
  const dx = (dest[0] - p[0]) / n,
    dz = (dest[1] - p[1]) / n;
  let hit = n,
    via = dest;
  for (const [center, clearance, radius] of obstacles) {
    const x = center[0] - p[0],
      z = center[1] - p[1],
      along = x * dx + z * dz;
    const cross = x * dz - z * dx;
    if (along <= 0 || along >= hit || Math.abs(cross) >= clearance) continue;
    hit = along;
    const angle = Math.atan2(-z, -x) + (cross > 0 ? -0.62 : 0.62);
    via = [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
  }
  return via;
}
export const landing = (i) =>
  i === 3 ? [-28, 40] : i === 0 ? [13, -86] : i === 1 ? [119, 68] : [-129, 94];
export function direction(v, target) {
  return ((target - v + lap * 1.5) % lap) - lap / 2;
}
// The Blender face points toward -Y, which the glTF exporter maps to +Z.
export function travelHeading(from, to) {
  return Math.atan2(to[0] - from[0], to[1] - from[1]);
}
