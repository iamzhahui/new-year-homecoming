import { validLamp } from "./lake-craft.mjs";
import { isDragonCode } from "./hangzhou-dragon.mjs";
// Server-owned transition model for the Three Pools co-op. No identity or
// participant secrets are ever included in room snapshots.
export const HANGZHOU_ROOM_TTL_MS = 24 * 60 * 60 * 1000;
const ROLES = ["row", "lamp"];
const ACTIVE_ACTIONS = [
  "row",
  "lamp",
  "swap",
  "reset",
  "leave",
  "port",
  "starboard",
  "frame",
  "moor",
];
const tokenPattern = /^[a-f0-9]{32}$/;
export function parseHangzhouRoomRequest(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { code, member, action, revision } = value;
  if (
    typeof code !== "string" ||
    (!tokenPattern.test(code) && !isDragonCode(code)) ||
    typeof member !== "string" ||
    !tokenPattern.test(member) ||
    code === member ||
    !["join", "poll", ...ACTIVE_ACTIONS, "paddle"].includes(action)
  )
    return null;
  if (
    (ACTIVE_ACTIONS.includes(action) || action === "paddle") &&
    (!Number.isSafeInteger(revision) || revision < 0)
  )
    return null;
  if (action === "lamp" && value.design != null) {
    const design = validLamp(value.design);
    return design ? { code, member, action, revision, design } : null;
  }
  return { code, member, action, revision };
}
export function newHangzhouRoom() {
  return {
    revision: 0,
    seats: { row: null, lamp: null },
    strokes: 0,
    lamp: false,
    swap: [],
    reset: [],
  };
}
const roleOf = (state, member) => ROLES.find((role) => state.seats[role] === member) ?? null;
const canCooperate = (state) => ROLES.every((role) => state.seats[role]);
export function hangzhouRoomSnapshot(state, request) {
  const { code, member } = request;
  const role = roleOf(state, member);
  const participants = ROLES.filter((x) => state.seats[x]).length;
  return {
    code,
    revision: state.revision,
    role,
    participants,
    strokes: role ? state.strokes : 0,
    lamp: Boolean(role && state.lamp),
    ...(role && state.lamp && state.design ? { design: state.design } : {}),
    course: role ? state.course || 0 : 0,
    framed: Boolean(role && state.framed),
    moored: Boolean(role && state.moored),
    complete: Boolean(role && state.strokes === 3 && state.lamp),
    swapPending: role ? state.swap.length : 0,
    resetPending: role ? state.reset.length : 0,
    swapRequestedByMe: Boolean(role && state.swap.includes(member)),
    resetRequestedByMe: Boolean(role && state.reset.includes(member)),
  };
}
const result = (state, error = null, next = state) => ({
  state: next,
  changed: next !== state,
  error,
});
export function stepHangzhouRoom(state, request) {
  const { action, member, revision } = request;
  const mine = roleOf(state, member);
  const full = canCooperate(state);
  const update = (patch) =>
    result(state, null, { ...state, ...patch, revision: state.revision + 1 });
  if (action === "join") {
    if (mine) return result(state);
    if (full) return result(state, "room_full");
    return update({ seats: { ...state.seats, [state.seats.row ? "lamp" : "row"]: member } });
  }
  // Leaving is idempotent and only releases the seat still owned by this
  // member. Concurrent departures are safe under the store's CAS retry.
  if (action === "leave")
    return mine
      ? update({ seats: { ...state.seats, [mine]: null }, swap: [], reset: [] })
      : result(state);
  if (!mine) return result(state, "not_joined");
  if (action === "poll") return result(state);
  if (revision !== state.revision) return result(state, "stale_revision");
  if (!full) return result(state, "waiting_for_partner");
  if (action === "row") {
    if (mine !== "row") return result(state, "wrong_role");
    return state.strokes < 3
      ? update({ strokes: state.strokes + 1 })
      : result(state, "already_rowed");
  }
  if (action === "lamp") {
    if (mine !== "lamp") return result(state, "wrong_role");
    if (state.strokes < 3) return result(state, "reach_viewing_water");
    return state.lamp
      ? result(state, "already_lit")
      : update({ lamp: true, design: validLamp(request.design) });
  }
  if (action === "port" || action === "starboard") {
    if (mine !== "row") return result(state, "wrong_role");
    if (state.lamp || state.strokes === 3) return result(state, "already_rowed");
    const course = Math.max(-1, Math.min(1, (state.course || 0) + (action === "port" ? -1 : 1)));
    return course === state.course ? result(state) : update({ course });
  }
  if (action === "frame" || action === "moor") {
    if (!state.lamp || state.strokes < 3) return result(state, "reach_viewing_water");
    if (action === "frame") return state.framed ? result(state) : update({ framed: true });
    if (mine !== "row") return result(state, "wrong_role");
    return update({ moored: !state.moored });
  }
  if (action === "swap" || action === "reset") {
    if (state[action].includes(member)) return result(state, "awaiting_confirmation");
    if (state[action].length === 0) return update({ [action]: [member] });
    return action === "swap"
      ? update({ seats: { row: state.seats.lamp, lamp: state.seats.row }, swap: [], reset: [] })
      : update({
          strokes: 0,
          lamp: false,
          design: null,
          course: 0,
          framed: false,
          moored: false,
          swap: [],
          reset: [],
        });
  }
  return result(state, "invalid_action");
}
