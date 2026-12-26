import { floorClear } from "./lake-layout.mjs";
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
export const lotusBank = [-109.36, -76.19];
export const blossoms = [
  [-109.49, -70.8],
  [-111.42, -71.14],
  [-113.01, -72.3],
];
export const shoals = [
  [-147.76, 76.55],
  [-146, 76.55],
  [-144.24, 76.55],
];
// Keep the whole interactive area in frame on a vertical phone. The field is
// in vertical degrees and the minimum horizontal span follows the activity.
export function walkField(aspect, p, challenge) {
  const atWater = dist(p, lotusBank) < 4.2 || dist(p, shoals[1]) < 6;
  const halfWidth =
    challenge === "dance"
      ? 0.814
      : challenge === "audience"
        ? 0.67
        : atWater
          ? 0.535
          : challenge === "pools" || dist(p, [-30, 94]) < 22
            ? 0.45
            : challenge === "score" || challenge === "verse"
              ? 0.495
              : 0;
  return Math.max(
    65,
    Math.min(challenge === "dance" ? 112 : 108, (360 / Math.PI) * Math.atan(halfWidth / aspect)),
  );
}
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
  if (Math.abs(p[0]) < 1.45 && p[1] > 146.34 && p[1] < 148.53)
    return 0.78 + Math.min(0.375, (p[1] - 146.34) * 0.5);
  const rise = westRise(p);
  if (rise > 0) return 0.78 + rise;
  // A bridge occupies its deck only. A nearest-point projection has infinite width.
  const { d, v } = project(p);
  if (d > 3.85) return 0.78;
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
  if (!floorClear(p)) return false;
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
  if (!floorClear(p)) return false;
  if (dist(p, [37, 152]) < 16.65) return pagoda(p).walk;
  if (Math.abs(p[0]) < 1.45 && p[1] > 145 && p[1] < 148.52) return true;
  if (onIsland(p)) return gardenWalk(p);
  const { d, v } = project(p);
  if (d > 3.32 && d < 4.23 && bridges.some((b) => Math.abs(v - b) < 12.17)) return false;
  if (terrace(p) || westWalk(p)) return true;
  return (
    d < 3.43 ||
    (p[0] > -150 && p[0] < -142 && p[1] > 80 && p[1] < 85) ||
    (p[0] > 22 && p[0] < 43 && p[1] >= 127 && p[1] < 146 && dist(p, [37, 152]) > 10) ||
    gardens.some((q) => dist(p, q) < q[2] && dist(p, [37, 152]) > 10) ||
    (p[0] > -16 && p[0] < 16 && p[1] >= 135 && p[1] <= 146)
  );
}
// The skiff may pivot while tied up. Reserve the full swept hull around a
// mooring, independently of its yaw. Local Dock extends 4.48 m into the lake.
export const landing = (i) =>
  [
    [13, -84],
    [117, 67],
    [-127, 93],
    [-28, 38],
  ][i];
export const moorings = ports.map((port, i) => {
  const berth = landing(i),
    theta = travelHeading(port, berth);
  const root = [berth[0] - 7.65 * Math.sin(theta), berth[1] - 7.65 * Math.cos(theta)];
  return { port, root, berth, theta };
});
export function pierGap(p, { root, theta }) {
  const x = p[0] - root[0],
    z = p[1] - root[1];
  const u = x * Math.cos(theta) - z * Math.sin(theta);
  const v = x * Math.sin(theta) + z * Math.cos(theta);
  return Math.hypot(Math.max(0, Math.abs(u) - 1.61), Math.max(0, -0.12 - v, v - 4.48));
}
// Keeping the last turn away from the north mooring also clears the long
// stern as the entire dragon boat rotates, even between two room updates.
export const dragonCourse = [
  [12, 49, -1.18],
  [32, 25, -0.67],
  [8, 8, 1.84],
  [-22, 24.5, 2.62],
];
export const cruises = [
  [35, -45, 35, 18],
  [73, 40, 21, 14],
  [-62, -32, 20, 33],
  [-83, 68, 11, 27],
  [-132, -52, 11, 13],
];
// Ease a tour to the side of the approaching skiff, retaining that side
// through a head-on pass. The first four loops all have over 20 m of open
// water. Yang Causeway separates the fifth loop from the player's lake.
export function yieldCourse(state, x, z, skiff, dt) {
  const u = skiff ? x - skiff.x : Infinity;
  const v = skiff ? z - skiff.z : Infinity;
  const d = Math.hypot(u, v);
  if (d >= 42) {
    state.lane = null;
    const length = Math.hypot(state.dx ?? 0, state.dz ?? 0);
    const decay = skiff && length > 6 * dt ? 1 - (6 * dt) / length : 0;
    state.dx = (state.dx ?? 0) * decay;
    state.dz = (state.dz ?? 0) * decay;
  } else {
    if (state.lane == null || state.waitForMotion) {
      // Relative motion, including the boatman's own forward motion.
      const du = u - state.u,
        dv = v - state.v;
      const side = du * v - dv * u < 0 ? -1 : 1;
      const moving = Number.isFinite(du) && Math.hypot(du, dv) > 0.0001;
      state.waitForMotion = !moving && d > 11;
      state.lane = moving ? Math.atan2(side * du, -side * dv) : Math.atan2(v, u);
    }
    // A parallel pass already has a lateral gap. Make up only the shortfall.
    const lateral = u * Math.cos(state.lane) + v * Math.sin(state.lane);
    const k = Math.min(1, (42 - d) / 39);
    const desired = Math.max(0, 9.8 - Math.max(0, lateral)) * k * k * (3 - 2 * k);
    // Keep sideways speed continuous when boarding or after a U-turn.
    let sx = state.dx ?? 0,
      sz = state.dz ?? 0;
    const tx = Math.cos(state.lane) * desired - sx,
      tz = Math.sin(state.lane) * desired - sz;
    const travel = Math.min(1, (6 * dt) / Math.max(0.0001, Math.hypot(tx, tz)));
    sx += tx * travel;
    sz += tz * travel;
    // A sudden turn can carry the skiff into our lane. Slide the tour
    // along the outside of the safety circle, retaining the new course.
    const gap = Math.hypot(u + sx, v + sz);
    if (gap < 9) {
      const out = Math.atan2(v + sz, u + sx);
      sx = 9 * Math.cos(out) - u;
      sz = 9 * Math.sin(out) - v;
      state.lane = Math.atan2(sz, sx);
    }
    // Remain inside the surveyed 14 m corridor even if chased. When
    // the circles overlap, take the nearer intersection, not a jump.
    const limit = 14;
    if (Math.hypot(sx, sz) > limit) {
      const out = Math.atan2(v, u);
      const turn = Math.atan2(u * sz - v * sx, u * sx + v * sz);
      const edge = Math.acos(Math.max(-1, (81 - d * d - limit * limit) / (2 * d * limit)));
      state.lane = out + Math.sign(turn) * Math.min(Math.abs(turn), edge);
      sx = limit * Math.cos(state.lane);
      sz = limit * Math.sin(state.lane);
    }
    state.dx = sx;
    state.dz = sz;
  }
  state.u = u;
  state.v = v;
  return [x + state.dx, z + state.dz];
}
export const navigable = (p) =>
  dist(p, island) > 19.75 &&
  stupas.every((q) => dist(p, q) > 3.3) &&
  project(p).d > 7.65 &&
  moorings.every((pier) => pierGap(p, pier) > 2.77) &&
  spans.reduce(
    (inside, { a, b }) =>
      a[1] > p[1] !== b[1] > p[1] && p[0] < a[0] + ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1])
        ? !inside
        : inside,
    false,
  );
// Choose a tangent around the island or a stone pagoda. Also handle a
// manually steered boat already between two obstacles.
const obstacles = [[island, 20.16, 25.75], ...stupas.map((q) => [q, 3.57, 5.21])];
export function steer(p, dest) {
  // Leave the north pier sideways before setting a south-westerly course.
  const shoulder = [-35, 37.5];
  if (
    (dist(p, landing(3)) < 7 && dest[0] < -35 && dest[1] > 40) ||
    (dist(dest, landing(3)) < 0.1 && p[0] < -32 && p[1] > 37.8 && dist(p, shoulder) > 0.5)
  ) {
    dest = shoulder;
  }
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
export function direction(v, target) {
  return ((target - v + lap * 1.5) % lap) - lap / 2;
}
// The Blender face points toward -Y, which the glTF exporter maps to +Z.
export function travelHeading(from, to) {
  return Math.atan2(to[0] - from[0], to[1] - from[1]);
}
