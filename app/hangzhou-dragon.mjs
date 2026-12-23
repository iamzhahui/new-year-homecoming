// Original festival cruise, not a real West Lake rental or race. Two to four
// online participants, with a contribution from every occupied seat at each leg.
export const DRAGON_CAPACITY = 4;
export const DRAGON_LEGS = 3;
export const DRAGON_ROLES = ["鼓点", "左舷", "右舷", "掌舵"];
export const DRAGON_WAYPOINTS = [
  "从小瀛洲南岸外侧出发",
  "沿虚拟湖线绕到塔群外侧",
  "抵达望湖回转点",
  "从湖心回望小瀛洲",
];
export const isDragonCode = (code) => typeof code === "string" && /^d-[0-9a-f]{32}$/.test(code);
export const newDragon = () => ({
  revision: 0,
  seats: [null, null, null, null],
  leg: 0,
  ready: [],
});
export function dragonSnapshot(state, { code, member }) {
  const index = state.seats.indexOf(member);
  return {
    code,
    revision: state.revision,
    mode: "dragon",
    role: index < 0 ? null : index + 1,
    participants: state.seats.filter(Boolean).length,
    // Two 4-bit masks place the correct avatars without exposing the
    // other players' member IDs, including when an earlier seat is vacated.
    occupied: index < 0 ? 0 : state.seats.reduce((bits, m, i) => (m ? bits | (1 << i) : bits), 0),
    prepared:
      index < 0
        ? 0
        : state.seats.reduce(
            (bits, m, i) => (m && state.ready.includes(m) ? bits | (1 << i) : bits),
            0,
          ),
    leg: index < 0 ? 0 : state.leg,
    readyCount: index < 0 ? 0 : state.ready.length,
    readyByMe: index >= 0 && state.ready.includes(member),
    complete: index >= 0 && state.leg === DRAGON_LEGS,
  };
}
export function stepDragon(state, { action, member, revision }) {
  const index = state.seats.indexOf(member);
  const report = (error = null, next = state) => ({ state: next, changed: state !== next, error });
  const update = (patch) => report(null, { ...state, ...patch, revision: state.revision + 1 });
  if (action === "leave" && index < 0) return report();
  if (action === "join") {
    if (index >= 0) return report();
    const free = state.seats.indexOf(null);
    if (free < 0) return report("dragon_full");
    const seats = state.seats.slice();
    seats[free] = member;
    return update({ seats, ready: [] });
  }
  if (index < 0) return report("not_joined");
  if (action === "poll") return report();
  if (action === "leave") {
    const seats = state.seats.slice();
    seats[index] = null;
    const stillThere = seats.some(Boolean);
    return update({ seats, ready: [], leg: stillThere ? state.leg : 0 });
  }
  if (revision !== state.revision) return report("stale_revision");
  if (action !== "paddle") return report("wrong_role");
  if (state.seats.filter(Boolean).length < 2) return report("waiting_for_partner");
  if (state.leg >= DRAGON_LEGS) return report("dragon_arrived");
  if (state.ready.includes(member)) return report("awaiting_confirmation");
  const ready = [...state.ready, member];
  return state.seats.filter(Boolean).every((x) => ready.includes(x))
    ? update({ leg: state.leg + 1, ready: [] })
    : update({ ready });
}
