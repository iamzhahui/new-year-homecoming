import {
  HANGZHOU_ROOM_TTL_MS, parseHangzhouRoomRequest, newHangzhouRoom,
  hangzhouRoomSnapshot, stepHangzhouRoom,
} from "../../hangzhou-room-state.mjs";

import {isDragonCode, newDragon, dragonSnapshot, stepDragon} from "../../hangzhou-dragon.mjs";

const result = (body, status = 200) => Response.json(body, {
  status, headers: {"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"},
});

export async function handleHangzhouRoom(req, db) {
  const origin = req.headers.get("origin");
  if ((origin && origin !== new URL(req.url).origin) || req.headers.get("sec-fetch-site") === "cross-site")
    return result({error: "invalid_origin"}, 403);
  if (!/^application\/json\b/i.test(req.headers.get("content-type") ?? ""))
    return result({error: "invalid_content_type"}, 415);
  const raw = await req.text().catch(() => "");
  if (raw.length > 512) return result({error: "invalid_request"}, 400);
  let body;
  try { body = parseHangzhouRoomRequest(JSON.parse(raw)); }
  catch { body = null; }
  if (!body) return result({error: "invalid_request"}, 400);
  if (!db) return result({error: "unavailable"}, 503);
  try {
    const now = Date.now(), dragon=isDragonCode(body.code);
    // At most one bounded sweep on a join request; never touches legacy trips.
    if (body.action === "join") {
      await db.prepare("DELETE FROM hangzhou_rooms WHERE code IN (SELECT code FROM hangzhou_rooms WHERE updated < ?1 ORDER BY updated LIMIT 50)")
        .bind(now - HANGZHOU_ROOM_TTL_MS).run();
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await db.prepare("SELECT revision, state, updated FROM hangzhou_rooms WHERE code = ?1")
        .bind(body.code).first();
      if (!current && body.action !== "join") return result({error: "missing_room"}, 404);
      const state = current ? JSON.parse(current.state) : (dragon?newDragon():newHangzhouRoom());
      if (current && current.updated < now - HANGZHOU_ROOM_TTL_MS) return result({error: "missing_room"}, 404);
      const next = dragon?stepDragon(state,body):stepHangzhouRoom(state,body);
      const snapshot = dragon?dragonSnapshot(next.state,body):hangzhouRoomSnapshot(next.state, body);
      if (next.error) return result({snapshot, error: next.error}, 409);
      if (!next.changed) return result({snapshot});
      // Compare-and-swap prevents concurrent joins, role changes, or repeated
      // stale strokes from overwriting the state. Bind all external input.
      const applied = current
        ? await db.prepare("UPDATE hangzhou_rooms SET state = ?1, revision = ?2, updated = ?3 WHERE code = ?4 AND revision = ?5")
          .bind(JSON.stringify(next.state), next.state.revision, now, body.code, current.revision).run()
        : await db.prepare("INSERT OR IGNORE INTO hangzhou_rooms (code, revision, state, updated) VALUES (?1, ?2, ?3, ?4)")
          .bind(body.code, next.state.revision, JSON.stringify(next.state), now).run();
      if (applied.meta.changes > 0) return result({snapshot});
    }
    return result({error: "stale_revision"}, 409);
  } catch {
    return result({error: "unavailable"}, 503);
  }
}
