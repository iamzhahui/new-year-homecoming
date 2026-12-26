import { itinerary, sailTo, watch } from "./lake-journey.mjs";
import { lotusBank, landing, gardenPaths } from "./lake-route.mjs";
import { lawns, venues as stands, cats } from "./lake-layout.mjs";

import { lamps } from "./lake-regatta.mjs";

// Each arrival has both a standing point and a sight line. Leaving the visitor
// at the ring-road pin made the lawn, koi deck and cat hard to spot on foot.
const { acts } = lawns[0];
const approaches = {
  3: [[-102.52, -80.35], lotusBank],
  5: [
    [-142, 90],
    [-146, 87],
    [-146, 81.34],
  ],
  7: [
    [37, 135],
    [37, 143.29],
  ],
  8: [[0, 146.6]],
  9: [stands[1]],
};
const kittens = [
  [[97, -95]],
  [
    [-8, -99.38],
    [-6.85, -99.38],
  ],
  [[134.43, 88.45]],
  [
    [-142.56, 89],
    [-144.69, 88.75],
  ],
  [[29.42, 135.66]],
  [...gardenPaths[0].slice(1, 5), [-28, 58.1]],
];
const aims = { 5: [-146, 77], 7: [0, 0], 9: acts[1] };
const pitch = {
  3: -0.37,
  4: 0.22,
  5: -0.47,
  6: -0.067,
  7: 0.126,
  8: 0.14,
  9: -0.113,
  10: -0.29,
  11: 0.03,
};
export function guidedPath(p, boat, index, via) {
  if (via === "regatta") {
    const start = landing(0);
    const steps = boat ? sailTo(p, start) : itinerary(p, false, 1);
    if (!boat) steps.push({ p: start, board: true, pier: 0 });
    return { steps, aim: lamps[0].p, tilt: -0.106, race: true };
  }
  let steps = via === "pools" && boat ? [] : itinerary(p, boat, index);
  const tail = (points) => steps.push(...points.map((p) => ({ p })));
  if (via === "pools") {
    if (boat) steps = sailTo(p, [-30, 108]);
    else {
      if (steps.at(-1)?.board === false) steps.pop();
      else steps.push({ p: landing(3), board: true, pier: 3 });
      steps.push(...sailTo(landing(3), [-30, 108]));
    }
    return { steps, aim: [-30, 91], tilt: -0.053 };
  }
  const cat = via === "ginger" ? 0 : /^cat[0-5]$/.test(via) ? Number(via.at(-1)) : -1;
  if (cat >= 0) {
    const points = kittens[cat],
      aim = cats[cat].slice(1);
    if ((cat === 0 || cat === 1) && steps.length > 1) steps.pop();
    tail(points);
    return { steps, aim, tilt: -0.56 };
  }
  const act =
    via === "zheng" ? 0 : via === "ink" ? 3 : /^act[0-3]$/.test(via) ? Number(via.at(-1)) : -1;
  if (act >= 0) {
    if (act === 3) tail([stands[2]]);
    tail([stands[act]]);
    return { steps, aim: acts[act], tilt: [-0.293, -0.113, -0.39, -0.29][act] };
  }
  tail(approaches[index] || []);
  return { steps, aim: aims[index] || watch[index], tilt: pitch[index] ?? 0.017 };
}
