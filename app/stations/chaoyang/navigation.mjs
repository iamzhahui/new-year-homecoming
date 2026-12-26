import { distance } from "./district.mjs";

// Half-metre grid for searching, continuous swept segments for walking. Use
// the same padded rectangles when taking shortcuts and when moving manually.
export function navigatorFor({ bounds: [left, bottom, right, top], blocks, parade }) {
  const walls = blocks.map(([l, b, r, t]) => [l - .29, b - .29, r + .29, t + .29]);
  const inside = (x, y) => x > left && x < right && y > bottom && y < top;
  const free = (x, y) => inside(x, y) && !walls.some(([l, b, r, t]) =>
    x > l && x < r && y > b && y < t);

  function clear(a, b) {
    const [x, y] = a, dx = b[0] - x, dy = b[1] - y;
    if (!inside(x, y) || !inside(...b)) return false;
    for (const [l, low, r, high] of walls) {
      if (Math.max(x, b[0]) <= l || Math.min(x, b[0]) >= r ||
          Math.max(y, b[1]) <= low || Math.min(y, b[1]) >= high) continue;
      if (!dx || !dy) return false;
      const ax = (l - x) / dx, bx = (r - x) / dx;
      const ay = (low - y) / dy, by = (high - y) / dy;
      if (Math.max(0, Math.min(ax, bx), Math.min(ay, by)) <
          Math.min(1, Math.max(ax, bx), Math.max(ay, by))) return false;
    }
    return true;
  }

  const x0 = Math.floor(left) - 1, y0 = Math.floor(bottom) - 1;
  const width = 2 * (Math.ceil(right) - x0 + 1);
  const count = width * 2 * (Math.ceil(top) - y0 + 1);
  const valid = new Uint8Array(count), previous = new Int32Array(count);
  const queue = new Int32Array(count);
  const point = i => [x0 + (i % width) * .5, y0 + Math.floor(i / width) * .5];
  for (let i = 0; i < count; i++) {
    const [x, y] = point(i);
    valid[i] = Number(inside(x, y));
  }
  for (const [l, b, r, t] of walls) {
    const start = Math.max(0, Math.floor((l - x0) * 2) + 1);
    const end = Math.min(width, Math.ceil((r - x0) * 2));
    for (let j = Math.max(0, 1 + Math.floor((b - y0) * 2));
         start < end && j < (t - y0) * 2 && j * width < count; j++)
      valid.fill(0, j * width + start, j * width + end);
  }
  function nearest(p) {
    const mid = Math.round((p[1] - y0) * 2) * width + Math.round((p[0] - x0) * 2);
    let idx = -1, min = 1.25;
    for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
      const i = mid + j * width + k;
      if (!valid[i]) continue;
      const q = point(i), d = distance(p, q);
      if (d < min && clear(p, q)) { min = d; idx = i; }
    }
    return idx;
  }
  function find(from, to) {
    if (!free(...from) || !free(...to)) return null;
    if (clear(from, to)) return [to];
    const start = nearest(from), end = nearest(to);
    if (start < 0 || end < 0) return null;
    previous.fill(-1);
    previous[start] = start;
    queue[0] = start;
    const steps = [1, -1, width, -width];
    for (let head = 0, tail = 1; head < tail && previous[end] < 0; head++) {
      const i = queue[head];
      for (const step of steps) {
        const j = i + step;
        if (valid[j] && previous[j] < 0) {
          previous[j] = i;
          queue[tail++] = j;
        }
      }
    }
    if (previous[end] < 0) return null;
    const reverse = [to];
    for (let i = end; i !== start; i = previous[i]) reverse.push(point(i));
    reverse.push(point(start));
    const path = [];
    let origin = from;
    for (let i = reverse.length - 1; i >= 0;) {
      let j = 0;
      while (j <= i && !clear(origin, reverse[j])) j++;
      if (j > i) return null;
      origin = reverse[j];
      path.push(origin);
      i = j - 1;
    }
    return path;
  }
  function slide([x, y], dx, dy) {
    if (clear([x, y], [x + dx, y + dy])) return [x + dx, y + dy];
    const nextX = clear([x, y], [x + dx, y]) ? x + dx : x;
    return [nextX, clear([nextX, y], [nextX, y + dy]) ? y + dy : y];
  }
  // Across the canal, lead visitors along the two streets they saw on the
  // map. Reserve free routing for ground taps, meeting a friend and short trips.
  function findStreet(from, to) {
    const eastbound = from[0] < to[0];
    const [west, east] = eastbound ? [from, to] : [to, from];
    if (!parade || west[0] >= 25.5 || east[0] <= 35.5) return find(from, to);
    const via = [];
    if (west[1] > -38 && (west[0] < 10 || west[1] > -25)) {
      // Walk out of a shop facing the street before making the south turn.
      if (west[0] < -11 && west[0] > -19.2) {
        const door = [-4, -17, -30].find(y => Math.abs(west[1] - y) < 4.93);
        if (door !== undefined) via.push([0, door]);
      }
      if (west[0] < -4 && west[1] > 14 && west[1] < 21) via.push([0,16.8]);
      if (west[0] > 12 && west[1] > -21) via.push([6, -19]);
      via.push(...parade.slice(2, 5));
    }
    via.push([25, -45], [36, -45]);
    if (east[0] > 52 && east[0] < 62 && east[1] > -37) via.push([57, -45]);
    if (east[0] > 73 && east[1] < -52) via.push(...parade.slice(5, -1));
    if (!eastbound) via.reverse();
    const path = [];
    for (const goal of [...via, to]) {
      const last = path.at(-1) || from;
      if (goal !== to && distance(last, goal) < .01) continue;
      const section = find(last, goal);
      if (!section) return find(from, to);
      path.push(...section);
    }
    return path;
  }
  return { free, clear, find, findStreet, slide };
}
