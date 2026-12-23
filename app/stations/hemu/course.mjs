import { clamp, mix, smooth } from "./valley.mjs";

// The ski resort is its own terrain. The village fur-ski slope is a shorter
// round trip with a one-way grip uphill, then a free glide back down.
export const courses = {
  pine: {
    name: "松林缓道|Pine trail",
    length: 236,
    rise: 53,
    pace: 10,
    space: 3.55,
    targets: [-1, 4, 1, -4, -3, 2, 4, 0],
  },
  ribbon: {
    name: "红灯回旋|Lantern slalom",
    length: 313,
    rise: 84,
    pace: 14,
    space: 2.62,
    targets: [2, -4, 4, -3, 5, -4, 0, 4, -5, 3, -3, 1],
  },
  fur: { name: "毛皮雪板|Fur skis", length: 69, rise: 13, pace: 6.2, space: 3.31, targets: [1, -3, 2, 0] },
};
export function centre(id, d) {
  if (id === "fur") return 1.7 * Math.sin(d * 0.074);
  return 5.2 * Math.sin(d * 0.029) + 1.45 * Math.sin(d * 0.057);
}
export function snowHeight(id, d) {
  const { length, rise } = courses[id];
  const t = clamp(d / length, 0, 1);
  return rise * (1 - t) - 0.76 * Math.sin(t * Math.PI * 4);
}
// A separate uphill track skirts the gates and bends into the start at the crest.
export const uphillLane = (d) => -8.34 * smooth(0.7, 13.5, d);
export function gatesOf(id) {
  const c = courses[id];
  return c.targets.map((x, i) => ({ x, d: (c.length * (i + 1)) / (c.targets.length + 1), hit: null }));
}

export function startRun(id, assist = false) {
  const c = courses[id];
  return {
    id,
    assist,
    gates: gatesOf(id),
    phase: id === "fur" ? "climb" : "ready",
    d: id === "fur" ? c.length : 0,
    x: id === "fur" ? uphillLane(c.length) : 0,
    v: 0,
    vx: 0,
    clock: 0,
    next: 0,
    points: 0,
    combo: 0,
    bestCombo: 0,
    side: 0,
    pulses: 0,
    brace: 0,
    feedback: null,
    notice: 0,
    trace: [[0, 0]],
  };
}

export function push(run) {
  if (run.phase !== "climb" || run.brace > 0.055) return;
  run.side = run.side === 1 ? -1 : 1;
  run.pulses++;
  run.brace = 0.34;
  run.v = Math.min(10, run.v + 5.6);
}
export function launch(run) {
  if (run.phase === "ready") run.phase = "ski";
}
export function advanceRun(run, seconds, control = {}) {
  // Small integration steps keep gate crossings deterministic on slower devices.
  const n = Math.ceil(seconds * 60);
  for (let i = 0; i < n; i++) integrate(run, seconds / n, control);
}
function integrate(run, dt, { steer = 0, brake = false, pole = false }) {
  const profile = courses[run.id];
  if (run.phase === "climb") {
    run.brace = Math.max(0, run.brace - dt);
    if (pole) push(run);
    run.v = Math.max(0, run.v - 5.3 * dt);
    run.d = Math.max(0, run.d - run.v * dt);
    run.x = uphillLane(run.d);
    if (run.d === 0) {
      run.v = 0;
      run.phase = "ready";
    }
    return;
  }
  if (run.phase !== "ski") return;
  const old = run.d;
  const gate = run.gates[run.next];
  const approaching = gate ? gate.d - old : Infinity;
  const hand = clamp(steer, -1, 1);
  const target = gate ? gate.x : 0;
  const lean =
    run.assist && Math.abs(hand) < 0.08 ? clamp((target - run.x) * 0.42 - run.vx * 0.072, -1, 1) : hand;
  const edge = smooth(8.1, 10.8, Math.abs(run.x));
  const pace = profile.pace * (run.assist ? 0.78 : 1) * (brake ? 0.22 : 1) * (1 - edge * 0.79);
  run.clock += dt;
  run.v = mix(run.v, pace, 1 - Math.exp(-dt * (brake ? 5.1 : 1.24)));
  run.vx = mix(run.vx, lean * (3 + run.v * 0.51), 1 - Math.exp(-dt * 5.45));
  run.x = clamp(run.x + run.vx * dt, -11, 11);
  run.d = Math.min(profile.length, old + run.v * dt);
  if (run.d - run.trace.at(-1)[0] >= 1.5) run.trace.push([+run.d.toFixed(2), +run.x.toFixed(2)]);
  run.notice = Math.max(0, run.notice - dt);
  if (Math.abs(run.x) >= 10.96) {
    run.vx = 0;
    run.v *= 0.28;
    run.phase = "rest";
    return;
  }
  if (gate && approaching <= run.d - old + 1e-6) {
    gate.hit = Math.abs(run.x - gate.x) <= profile.space;
    run.next++;
    run.points += Number(gate.hit);
    run.combo = gate.hit ? run.combo + 1 : 0;
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    run.notice = 0.85;
    run.feedback = gate.hit ? "hit" : "miss";
  }
  if (run.d === profile.length) {
    run.trace.push([profile.length, +run.x.toFixed(2)]);
    run.phase = "finish";
  }
}
export function recover(run) {
  if (run.phase !== "rest") return;
  run.x = Math.sign(run.x) * 6.5;
  run.vx = 0;
  run.combo = 0;
  run.phase = "ski";
}
export function runResult(run) {
  return {
    points: run.points,
    time: +run.clock.toFixed(1),
    combo: run.bestCombo,
    trace: run.trace,
    assist: run.assist,
  };
}
export function isBetter(a, b) {
  return !b || a.points > b.points || (a.points === b.points && a.time < b.time);
}
