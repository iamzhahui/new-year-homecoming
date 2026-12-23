import { byId, clamp, mix, distance, smooth } from "./valley.mjs";

// A loop on the same streets and two bridges as the free-roaming village.
// The first four metres leave room for the sleigh behind the horse.
const controls = [
  [-18.6, 39],
  [-21, 34],
  [-24.9, 25],
  [-28, 9],
  [-28, -17.3],
  [-25, -18.5],
  [-17, -17],
  [0, -19],
  [9, -19],
  [22, -17],
  [33, -15],
  [36, -14],
  [36, -9],
  [36, 5],
  [39.25, 13],
  [39, 16],
  [36, 19],
  [31, 20],
  [23, 25],
  [14, 29.7],
  [1, 25],
  [-11.3, 25],
];
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
function rounded(points) {
  const path = [points[0]];
  for (let i = 1; i < points.length; i++) {
    path.push(blend(points[i - 1], points[i], 0.23), blend(points[i - 1], points[i], 0.77));
  }
  path.push(points.at(-1));
  return path;
}
export const sleighTrack = rounded(rounded(rounded(controls)));
const m = [0];
for (let i = 1; i < sleighTrack.length; i++) {
  m.push(m[i - 1] + distance(sleighTrack[i - 1], sleighTrack[i]));
}
export const total = m.at(-1);
export const initialDistance = distance(controls[0], controls[1]);
export function sample(d) {
  const at = clamp(d, 0, total);
  let left = 0,
    right = m.length - 1;
  while (right - left > 1) {
    const mid = (left + right) >> 1;
    if (m[mid] < at) left = mid;
    else right = mid;
  }
  return blend(sleighTrack[left], sleighTrack[right], (at - m[left]) / (m[right] - m[left]));
}

// The seat trails the horse by a fixed drawbar. Find each welcome point
// against the actual path, so smoothing a corner cannot strand a delivery.
export const drawbar = 3.38;
function nearestMetre(point) {
  let best = Infinity,
    at = 0;
  for (let i = 0; i < sleighTrack.length; i++) {
    const d = distance(point, sleighTrack[i]);
    if (d < best) {
      best = d;
      at = m[i];
    }
  }
  return at;
}
export const deliveries = [
  {
    place: "hut",
    to: "小梅|Mei",
    wish: "茶还滚着呢，端碗可烫手了。|The tea is hot and the bowls are hard to hold.",
    answer: "mittens",
    reply: "手套刚好合适！等你回村，给你留一壶奶茶。|They fit! Hot tea will be waiting when you return.",
  },
  {
    place: "inn",
    to: "娜姐|Na",
    wish: "松枝圈编好了，还缺一串棕色的小塔。|My pine wreath needs little brown cones.",
    answer: "cones",
    reply: "挂在炉边，像把林子的味道带进屋了。|By the fire they bring the scent of the forest.",
  },
  {
    place: "oven",
    to: "阿兰|Lan",
    wish: "刚出炉的面包，抹上一勺酸甜的才好。|Fresh bread needs a sweet and tangy spread.",
    answer: "jam",
    reply: "面包配果酱，正好赶上年夜饭！|Bread with jam! Just in time for dinner.",
  },
].map((task) => ({ ...task, metre: Math.min(total, nearestMetre(byId[task.place].pos) + drawbar) }));

export function newPost() {
  return {
    phase: "ride",
    d: initialDistance,
    speed: 0,
    paused: false,
    swift: false,
    index: 0,
    deliveries: [],
    wrong: false,
  };
}
export function advancePost(run, dt) {
  if (run.phase !== "ride" || run.paused) return;
  const stop = deliveries[run.index].metre;
  const left = stop - run.d;
  const target = (run.swift ? 10 : 6.35) * (0.23 + 0.77 * smooth(0.05, 6, left));
  run.speed = mix(run.speed, target, 1 - Math.exp(-dt * 3.16));
  run.d = Math.min(stop, run.d + run.speed * dt);
  if (run.d >= stop) {
    run.phase = "offer";
    run.speed = 0;
  }
}
export function giveParcel(run, parcel) {
  if (run.phase !== "offer") return false;
  const task = deliveries[run.index];
  run.wrong = task.answer !== parcel;
  if (run.wrong) return false;
  run.deliveries.push(task.place);
  run.phase = run.index + 1 === deliveries.length ? "finish" : "thanks";
  return true;
}
export function depart(run) {
  if (run.phase !== "thanks") return;
  run.index++;
  run.phase = "ride";
}

// Take the bearing from both ends of the load. The horse can start to turn
// before the back runners reach the bend.
export function pose(d) {
  const horse = sample(d);
  let lo = d - drawbar - 1.78,
    hi = d - drawbar;
  for (let i = 0; i < 13; i++) {
    const mid = (lo + hi) * 0.5;
    if (distance(sample(mid), horse) > drawbar) lo = mid;
    else hi = mid;
  }
  const cart = sample(hi);
  const ahead = sample(d + 0.56),
    behind = sample(d - 0.56);
  const bearing = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]);
  return { cart, horse, yaw: bearing(cart, horse), horseYaw: bearing(behind, ahead) };
}
