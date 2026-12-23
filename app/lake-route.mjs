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
    const t = Math.max(
      0,
      Math.min(s.length, (p[0] - s.a[0]) * s.dx + (p[1] - s.a[1]) * s.dz),
    );
    const pt = s.point(t),
      d = dist(p, pt);
    if (d < min) {
      min = d;
      out = { d, pt, v: s.start + t, s };
    }
  }
  return out;
}
export const bridges = [
  25,
  ...Array.from({ length: 6 }, (_, i) => spans[3].start + 15 + i * 30),
];
export function height(p) {
  let v = project(p).v;
  return (
    0.78 + Math.max(0, ...bridges.map((b) => 2.25 * (1 - ((v - b) / 12) ** 2)))
  );
}
export const gardens = [
  [7, -103, 9],
  [-105, -87, 13],
  [-148, 94, 14],
  [37, 152, 16],
  [137, 81, 13],
  [-52, -109, 21],
];
export const walkable = (p) =>
  project(p).d < 3.43 ||
  dist(p, island) < 16 ||
  gardens.some((q) => dist(p, q) < q[2] && dist(p, [37, 152]) > 10) ||
  (p[0] > -16 && p[0] < 16 && p[1] >= 135 && p[1] <= 146);
export const navigable = (p) =>
  dist(p, island) > 18 &&
  project(p).d > 6.35 &&
  spans.reduce(
    (inside, { a, b }) =>
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < a[0] + ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1])
        ? !inside
        : inside,
    false,
  );
export function steer(p, dest) {
  const n = dist(p, dest),
    dx = (dest[0] - p[0]) / n,
    dz = (dest[1] - p[1]) / n;
  const d = (island[0] - p[0]) * dx + (island[1] - p[1]) * dz;
  if (d > 0 && d < n && dist([p[0] + d * dx, p[1] + d * dz], island) < 19) {
    const a = Math.atan2(p[1] - island[1], p[0] - island[0]);
    const side = (island[0] - p[0]) * dz - (island[1] - p[1]) * dx;
    const b = a + (side > 0 ? -0.62 : 0.62);
    return [island[0] + 26 * Math.cos(b), island[1] + 26 * Math.sin(b)];
  }
  return dest;
}
export const landing = (i) =>
  i === 3 ? [-28, 40] : i === 0 ? [13, -86] : i === 1 ? [119, 68] : [-129, 94];
export function direction(v, target) {
  return ((target - v + lap * 1.5) % lap) - lap / 2;
}
// The Blender face points toward -Y, which the glTF exporter maps to +Z.
export function travelHeading(from,to){
 return Math.atan2(to[0]-from[0],to[1]-from[1])
}
