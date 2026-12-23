import { PHRASES } from "../score.mjs";

// The URL identifies a room only. Each seat has its own per-tab secret.
// Coordinates are in-game metres. Nothing about the device or profile is stored.
const TTL = 30 * 60 * 1000;
const GRACE = 120000;
const token = value => typeof value === "string" && /^[0-9a-f]{32}$/.test(value);
const validPos = pos => Array.isArray(pos) && pos.length === 3 &&
  pos.every(Number.isFinite) && Math.abs(pos[0]) <= 135 && Math.abs(pos[1]) <= 110 && Math.abs(pos[2]) <= 3.142;
const present = (seat, now) => seat && now - seat.seen < 24000;
const fresh = () => ({ hits: Array(8).fill(0), index: 0, again: [false, false] });
const gathering = () => ({ shared: {}, wanted: [null,null] });
function checkedChoice(scene, value) {
  if (scene === "card") return [0,1,2].includes(value) ? value : null;
  if (!["square","turn","finale","terrace"].includes(scene) || ![0,1].includes(value?.angle)) return null;
  const range = (n,min,max) => Number.isFinite(n) && n >= min && n <= max;
  const { angle, zoom, pan, tilt, view } = value;
  return range(zoom,.9,1.72) && range(pan,-.45,.45) && range(tilt,-.51,.47) && range(view,0,1)
    ? { angle, zoom, pan, tilt, view } : null;
}
const error = (status, problem) => ({ status, data: { problem } });

function project(state, index, now) {
  const other = state.seats[1 - index];
  return { phrase: state.phrase, role: state.drum === index ? 1 : 2, seat: index,
    partner: present(other, now) ? other.position : null,
    reserved: Boolean(other && now - other.seen < GRACE),
    shared: state.shared, wanted: state.wanted[index], receipt: state.seats[index].receipt,
    round: state.round, hits: state.hits, index: state.index, again: state.again, now };
}

export function changeRoom(previous, input, now) {
  if (!token(input?.room) || !token(input.player) || input.room === input.player ||
    !["create","join","sync","tap","swap","again","leave","share","dismiss"].includes(input.action) ||
    !validPos(input.position)) return error(400, "invalid");
  const { player, action, position } = input;
  let state = previous ? structuredClone(previous) : null;
  let changed = false;
  if (!state) {
    if (action !== "create") return error(404, "expired");
    if (!Number.isInteger(input.phrase) || !PHRASES[input.phrase]) return error(400, "invalid");
    state = { seats: [null, null], drum: 0, phrase: input.phrase, round: 1, ...fresh(), ...gathering(), active: now };
    changed = true;
  }
  let n = state.seats.findIndex(s => s?.player === player);
  if (n < 0) {
    if (action !== "join" && !(action === "create" && !previous)) return error(403, "seat");
    n = state.seats.findIndex(s => !s);
    if (n < 0) n = state.seats.findIndex(s => now - s.seen >= GRACE);
    if (n < 0) return error(409, "full");
    if (state.seats[n]) Object.assign(state, fresh(), gathering(), { round: state.round + 1 });
    state.active = now;
    state.seats[n] = { player, seen: now, position };
    changed = true;
  }
  const mine = state.seats[n], other = state.seats[1 - n];
  if (action === "leave") {
    state.seats[n] = null;
    Object.assign(state, fresh(), gathering(), { round: state.round + 1, active: now });
    return { status: 200, data: { left: true }, save: other ? state : null };
  }
  if (position.some((v,i) => v !== mine.position[i])) state.active = now;
  if (now - mine.seen >= 9000 || state.active === now) {
    mine.seen = now;
    mine.position = position;
    changed = true;
  }
  // Every command is conditional on the expected performance and beat.
  // Delayed or duplicate taps read back the latest state without advancing it.
  if (input.round === state.round) {
    const role = state.drum === n ? 1 : 2;
    const beat = state.index;
    const note = PHRASES[state.phrase].notes[beat];
    if (action === "tap" && beat === input.index && role === input.role && present(other, now)
        && note && (role & note) && !(state.hits[beat] & role)) {
      state.hits[beat] |= role;
      if (state.hits[beat] === note) state.index++;
      if (state.index === 8) {
        for (const seat of state.seats) seat.receipt = { round: state.round, phrase: state.phrase };
      }
      changed = true;
    }
    if (action === "swap" && role === input.role && beat === 0 && !state.hits[0]) {
      state.drum = 1 - state.drum;
      changed = true;
    }
    if (action === "share" && present(other, now)) {
      const choice = checkedChoice(input.scene, input.pick);
      if (choice === null) return error(400, "invalid");
      const picks = state.shared[input.scene] ??= [null,null];
      picks[n] = choice;
      if (picks[1-n] === null) state.wanted[1-n] = input.scene;
      if (state.wanted[n] === input.scene) state.wanted[n] = null;
      changed = true;
    }
    if (action === "dismiss" && input.scene === state.wanted[n]) {
      state.wanted[n] = null;
      changed = true;
    }
    if (action === "again" && beat === 8 && !state.again[n]) {
      state.again[n] = true;
      if (state.again.every(Boolean)) {
        state.drum = 1 - state.drum;
        Object.assign(state, fresh(), { round: state.round + 1 });
      }
      changed = true;
    }
  }
  if (changed && !["sync","join"].includes(action)) state.active = now;
  return { status: 200, data: project(state, n, now), ...(changed ? { save: state } : {}) };
}

// A single revision check covers joining the last seat and simultaneous
// double strikes. No SQL runs against any other station's tables.
export function d1Rooms(db) {
  return {
    async read(id) {
      const row = await db.prepare("SELECT state, revision, expires FROM chaoyang_duets WHERE room = ?")
        .bind(id).first();
      if (!row) return null;
      return { ...row, state: JSON.parse(row.state) };
    },
    async write(id, revision, state) {
      if (!state) {
        const result = await db.prepare("DELETE FROM chaoyang_duets WHERE room = ? AND revision = ?")
          .bind(id, revision).run();
        return result.meta.changes === 1;
      }
      const json = JSON.stringify(state);
      const result = revision === null
        ? await db.prepare("INSERT OR IGNORE INTO chaoyang_duets (room, revision, expires, state) VALUES (?, 1, ?, ?)")
          .bind(id, state.active + TTL, json).run()
        : await db.prepare("UPDATE chaoyang_duets SET revision = revision + 1, expires = ?, state = ? WHERE room = ? AND revision = ?")
          .bind(state.active + TTL, json, id, revision).run();
      return result.meta.changes === 1;
    },
    async clean(now) {
      await db.prepare("DELETE FROM chaoyang_duets WHERE expires <= ?").bind(now).run();
    },
  };
}

function respond(status, data) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function handleDuet(req, db, clock = Date.now) {
  if (req.method !== "POST") return respond(405, { problem: "method" });
  const origin = req.headers.get("Origin");
  if (origin && origin !== new URL(req.url).origin) return respond(403, { problem: "origin" });
  if (Number(req.headers.get("Content-Length")) > 1024 ||
      !req.headers.get("Content-Type")?.startsWith("application/json")) return respond(400, { problem: "invalid" });
  let input;
  try {
    const text = await req.text();
    if (text.length > 1024) throw new Error("oversize");
    input = JSON.parse(text);
  } catch { return respond(400, { problem: "invalid" }); }
  if (!token(input?.room)) return respond(400, { problem: "invalid" });
  if (!db) return respond(503, { problem: "offline" });
  try {
    const rooms = d1Rooms(db);
    if (input.action === "create") await rooms.clean(clock());
    for (let i = 0; i < 5; i++) {
      const row = await rooms.read(input.room);
      const now = clock();
      const prev = row?.expires > now ? row.state : null;
      const result = changeRoom(prev, input, now);
      if (result.save === undefined || await rooms.write(input.room, row?.revision ?? null, result.save))
        return respond(result.status, result.data);
    }
    return respond(409, { problem: "busy" });
  } catch {
    return respond(503, { problem: "offline" });
  }
}
