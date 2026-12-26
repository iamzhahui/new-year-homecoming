import { dist, landing } from "./lake-route.mjs";

// Boat-centre positions, in open water between the sightseeing lanes. No timer
// runs while someone is looking for the next light or consulting their book.
export const lamps = [
  { p: [7, -70], word: ["春", "Spring"] },
  { p: [-11, -65], word: ["安", "Peace"] },
  { p: [-23, -45], word: ["乐", "Joy"] },
  { p: [-10, -29], word: ["喜", "Delight"] },
  { p: [-21, -13], word: ["福", "Fortune"] },
];
export const radius = 3.75;
export const medals = [
  { name: ["铜桨", "Bronze"], limit: Infinity, xp: 20, coins: 8 },
  { name: ["银桨", "Silver"], limit: 112, xp: 15, coins: 6 },
  { name: ["金桨", "Gold"], limit: 94, xp: 20, coins: 8 },
];
// Even a straight line to the last lamp takes over 74 m.
export const validDistance = (n) => Number.isSafeInteger(n) && n >= 75;
export const earned = (n) => (validDistance(n) ? medals.filter((m) => n <= m.limit) : []);
// The world frame that starts a run can include the transfer from the
// pier (11 m), or the last segment of a guided return. Neither is rowing.
export const newRun = () => ({ lit: 0, metres: 0, score: null, last: landing(0) });

export function bearing(run, p, yaw) {
  const target = lamps[run.lit].p;
  const distance = dist(target, p);
  const turn = Math.atan2(target[0] - p[0], p[1] - target[1]) - yaw;
  const angle = Math.atan2(Math.sin(turn), Math.cos(turn));
  // Leave a margin for holding a direction between updates.
  const aligned =
    Math.abs(angle) < Math.asin(Math.min(1, (radius - 0.5) / Math.max(0.01, distance)));
  return { angle, distance, aligned };
}

// Intersect the entire swept path with the gold ring. The last metre costs
// the same at 15 and 120 fps, and a glancing stroke cannot skip the light.
export function row(run, to) {
  const from = run.last;
  const length = dist(from, to);
  if (run.score || length < 1e-7) return run;
  const q = lamps[run.lit].p;
  const x = q[0] - from[0],
    z = q[1] - from[1];
  const along = (x * (to[0] - from[0]) + z * (to[1] - from[1])) / length;
  const d2 = x * x + z * z - radius * radius;
  const root = along * along - d2;
  const entry = along - Math.sqrt(Math.max(0, root));
  if (d2 > 0 && (root < 0 || entry < 0 || entry > length))
    return { ...run, last: to, metres: run.metres + length };
  const lit = run.lit + 1;
  const finish = lit === lamps.length;
  const metres = run.metres + (finish ? Math.max(0, entry) : length);
  return { lit, metres, last: to, score: finish ? Math.ceil(metres) : null };
}
