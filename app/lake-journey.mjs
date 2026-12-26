import {
  atRoute,
  direction,
  dist,
  gardenPaths,
  gardenWalk,
  island,
  landing,
  lap,
  navigable,
  onIsland,
  ports,
  project,
  rim,
  shops,
  spans,
  stops,
  stupas,
  walkable,
} from "./lake-route.mjs";

import { waysAround, lawnWays } from "./lake-layout.mjs";
import { westStops, westWalk, westNodes } from "./lake-west.mjs";

// Continuous offset lanes, including at the mitres of the causeway.
export function promenade(v, side) {
  const p = atRoute(v),
    a = atRoute(v - 4),
    b = atRoute(v + 4);
  const len = dist(a, b);
  return [p[0] + ((b[1] - a[1]) * side) / len, p[1] - ((b[0] - a[0]) * side) / len];
}

export function move(p, dx, dz, boat) {
  const ok = boat ? navigable : walkable;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
  for (let i = 0; i < n; i++) {
    const x = p[0] + dx / n,
      z = p[1] + dz / n;
    if (ok([x, z])) p = [x, z];
    else if (ok([x, p[1]])) p = [x, p[1]];
    else if (ok([p[0], z])) p = [p[0], z];
  }
  return p;
}

const pondWaypoints = [...rim, ...gardenPaths.flat(), [-27.5, 60.5], [-27.5, 62]];
const marketWaypoints = shops.flatMap(([x, z]) => [
  [x, z + 4.6],
  [x, z + 2.43],
  [x, z + 1.56],
  [x, z + 0.75],
  ...[-1, 1].flatMap((sign) => [
    [x + sign * 1.9, z + 2.48],
    [x + sign * 4.15, z + 2.49],
    [x + sign * 1.94, z + 0.8],
    [x + sign * 2.11, z + 0.72],
    [x + sign * 2.11, z - 1.66],
    [x + sign * 3.91, z - 1.66],
    [x + sign * 4.15, z + 0.81],
  ]),
]);
const waterWaypoints = [island, ...stupas].flatMap(([x, z], i) => {
  const count = i ? 10 : 18,
    r = i ? 4.04 : 21.1;
  return Array.from({ length: count }, (_, k) => {
    const t = (k * Math.PI * 2) / count;
    return [x + Math.sin(t) * r, z + Math.cos(t) * r];
  }).filter(navigable);
});

waterWaypoints.push(
  ...ports.flatMap((_, i) => {
    const [x, z] = landing(i);
    return Array.from({ length: 12 }, (_, j) => [
      x + 7 * Math.cos((j * Math.PI) / 6),
      z + 7 * Math.sin((j * Math.PI) / 6),
    ]).filter(navigable);
  }),
);

// A local visibility graph only where there are obstacles. The long sections on
// the ring use arc length, so auto-walk never takes a shortcut across the lake.
function clear(a, b, ok) {
  const n = Math.ceil(dist(a, b) / (ok === navigable ? 0.46 : 0.14));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (!ok([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) return false;
  }
  return true;
}
function detour(start, end, nodes, ok) {
  const pts = [start, end, ...nodes],
    cost = [0],
    previous = [],
    seen = new Set();
  for (;;) {
    let i = -1,
      best = Infinity;
    for (let k = 0; k < pts.length; k++) {
      if (seen.has(k) || cost[k] == null) continue;
      const d = cost[k] + dist(pts[k], end);
      if (d < best) {
        best = d;
        i = k;
      }
    }
    if (i < 0) throw new Error("No accessible path");
    if (i === 1) {
      const path = [];
      for (; i !== 0; i = previous[i]) path.unshift(pts[i]);
      return path;
    }
    seen.add(i);
    for (let j = 1; j < pts.length; j++) {
      if (seen.has(j)) continue;
      const d = cost[i] + dist(pts[i], pts[j]);
      if (d >= (cost[j] ?? Infinity) || !clear(pts[i], pts[j], ok)) continue;
      previous[j] = i;
      cost[j] = d;
      if (j === 1) break;
    }
  }
}
export function sailTo(p, destination) {
  return detour(p, destination, waterWaypoints, navigable).map((p) => ({ p }));
}
const towerNodes = Array.from({ length: 32 }, (_, i) => {
  const a = (i * Math.PI) / 16;
  const r = (7.12 * 1.22) / Math.cos(a - (Math.round(i / 4) * Math.PI) / 4);
  return [r, 16.2].map((d) => [37 + d * Math.sin(a), 152 + d * Math.cos(a)]);
}).flat();
function byMain(p, stop) {
  const path = [],
    idx = stop - 10;
  const gate = idx >= 0 ? [shops[idx][0], -95] : stops[stop];
  const from = project(p),
    to = project(gate);
  // Use the mouth of each garden. Projecting a lawn or pond orthogonally
  // onto the nearest path can put the visitor halfway up a bridge railing.
  if (from.d > 3.34) {
    const exit = [3, 5, 9].find((i) => dist(p, stops[i]) < 21);
    if (exit !== undefined) from.pt = stops[exit];
    if (dist(p, [-52, -109]) < 22) from.pt = [-42, -95];
  }
  if (p[1] < -98 && p[0] > -14.4 && p[0] < 10.4) {
    const exit = shops.find(([x]) => Math.abs(p[0] - x) <= 4.54);
    const point = [exit?.[0] ?? p[0], -95];
    path.push(...detour(p, point, marketWaypoints, walkable));
  } else if (!clear(p, from.pt, walkable)) {
    path.push(
      ...detour(
        p,
        from.pt,
        [
          [-102.52, -80.35],
          [126, 81.6],
          [127, 86.3],
          ...waysAround.slice(0, 4).flat(),
          ...lawnWays.flat(),
          [27, 135],
          [37, 136],
          ...towerNodes,
          [-146, 84],
          [-141, 87],
          [-138, 98],
        ].filter((q) => dist(q, p) < 37 && walkable(q)),
        walkable,
      ),
    );
  } else path.push(from.pt);
  const start = project(path.at(-1)).v;
  const delta = direction(start, to.v),
    limit = Math.abs(delta);
  const corners = spans
    .map((s) => ({ point: s.a, offset: ((s.start - start) * Math.sign(delta) + lap) % lap }))
    .filter((q) => q.offset > 0 && q.offset < limit)
    .sort((a, b) => a.offset - b.offset);
  path.push(...corners.map((q) => q.point), to.pt);
  if (idx >= 0) path.push(stops[stop]);
  return path;
}
function byLand(p, stop) {
  const west = westWalk(p),
    end = stops[stop];
  if (!west && stop < 12) return byMain(p, stop);
  if (west && stop >= 12) return detour(p, end, westNodes, westWalk);
  // Both ends link to the main loop. Choose the shorter combined approach.
  const origin = west ? p : end,
    mainland = west ? end : p;
  const mainV = project(mainland).v;
  const score = (i) => dist(origin, stops[i]) + Math.abs(direction(mainV, project(stops[i]).v));
  const gate = score(3) <= score(5) ? 3 : 5;
  if (west) return [...detour(p, stops[gate], westNodes, westWalk), ...byMain(stops[gate], stop)];
  return [...byMain(p, gate), ...detour(stops[gate], end, westNodes, westWalk)];
}
const nearestPier = (p) =>
  [0, 1, 2].sort(
    (a, b) =>
      Math.abs(direction(project(p).v, project(ports[a]).v)) -
      Math.abs(direction(project(p).v, project(ports[b]).v)),
  )[0];
export function itinerary(start, boat, stop) {
  if (!stops[stop]) return [];
  const steps = [];
  const leg = (points) => points.forEach((p) => steps.push({ p }));
  let current = start;
  function transfer(i, board) {
    current = board ? landing(i) : ports[i];
    steps.push({ p: current, board, pier: i });
  }
  if (!boat && onIsland(start)) {
    leg(detour(start, ports[3], pondWaypoints, gardenWalk));
    if (stop === 6) return steps;
    transfer(3, true);
  } else if (!boat && stop === 6) {
    const i = nearestPier(start);
    leg(byLand(start, [1, 9, 5][i]));
    transfer(i, true);
  }
  if (boat || steps.at(-1)?.board) {
    const i = stop === 6 ? 3 : nearestPier(stops[stop]);
    leg(detour(current, landing(i), waterWaypoints, navigable));
    transfer(i, false);
    if (stop === 6) return steps;
  }
  leg(byLand(current, stop));
  return steps;
}

export const watch = [
  [55, -95],
  [4, -104],
  [-119, 12],
  [-111.25, -71.55],
  [-256, 5],
  [-149, 88],
  island,
  [37, 152],
  [0, 151],
  [137, 81],
  ...shops,
  ...westStops.map((w) => w.aim),
];
