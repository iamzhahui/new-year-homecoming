import {
  byId,
  clearLine,
  distance,
  free,
  ground,
  mix,
  nearest,
  onBridge,
  rideStops,
  route,
  spawn,
  step,
  through,
} from "./valley.mjs";

export const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const towards = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]);

export function newJourney() {
  return {
    pos: spawn.pos,
    yaw: spawn.yaw,
    heading: spawn.yaw,
    pitch: 0.024,
    radius: 6.23,
    moving: 0,
    ride: null,
    trail: [],
    destination: null,
    guided: false,
    crossed: false,
    longRide: false,
    metres: 0,
    track: [],
  };
}

export function cancelGuide(j) {
  j.trail = [];
  j.destination = null;
  j.guided = false;
}

export function jump(j, id) {
  const place = byId[id];
  if (!place) return;
  cancelGuide(j);
  j.pos = place.pos;
  j.heading = j.yaw = place.yaw;
  j.pitch = id === "haden" ? 0.195 : 0.056;
  j.moving = 0;
  j.crossed = false;
  j.longRide = false;
  j.metres = 0;
  j.track = [];
}

export function guide(j, ids) {
  const path = through(j.pos, ids);
  if (!path.length) return false;
  j.trail = path.slice(1);
  j.guided = true;
  j.destination = ids.at(-1);
  return true;
}

export function walkTo(j, point) {
  if (!free(...point)) return false;
  const path = route(j.pos, point);
  if (path.length < 2) return false;
  j.trail = path.slice(1);
  j.destination = nearest(point)?.id;
  j.guided = true;
  return true;
}

export function mount(j, index, blanket, withGuide) {
  j.ride = { index, blanket };
  j.crossed = false;
  j.longRide = false;
  j.metres = 0;
  j.track = [j.pos];
  cancelGuide(j);
  if (withGuide) guide(j, rideStops);
}

export function advance(j, dt, f, s, orbit, emit) {
  const auto = j.guided && Math.hypot(f, s) < 0.03;
  if (!auto && j.guided) cancelGuide(j);
  const before = j.pos;
  const walking = (j.ride ? 7.2 : 4.72) * (ground(...j.pos) > 2 ? 0.9 : 1);
  let dir = j.heading;
  if (auto) {
    let budget = walking * dt;
    while (j.trail.length && budget > 0) {
      const next = j.trail[0],
        length = distance(j.pos, next);
      if (length > 0.001) dir = towards(j.pos, next);
      const fraction = length < 0.001 ? 1 : Math.min(1, budget / length);
      const pos = j.pos.map((v, i) => mix(v, next[i], fraction));
      if (!clearLine(j.pos, pos)) {
        cancelGuide(j);
        emit("blocked");
        break;
      }
      j.pos = pos;
      budget -= length;
      if (fraction === 1) j.trail.shift();
    }
    if (!orbit) j.yaw += turn(j.yaw, dir) * (1 - Math.exp(-dt * 4.9));
    if (!j.trail.length && j.guided) {
      const id = j.destination;
      cancelGuide(j);
      if (id) {
        j.yaw = byId[id].yaw;
        j.pitch = id === "haden" ? 0.195 : 0.056;
        emit("arrive", id);
      }
    }
  } else {
    const v = (dt * walking) / Math.max(1, Math.hypot(f, s));
    const dx = (Math.sin(j.yaw) * f + Math.cos(j.yaw) * s) * v;
    const dz = (-Math.cos(j.yaw) * f + Math.sin(j.yaw) * s) * v;
    j.pos = step(j.pos, dx, dz);
    if (distance(before, j.pos) > 0.0001) dir = towards(before, j.pos);
  }
  const moved = distance(before, j.pos);
  j.moving = moved / Math.max(0.001, dt);
  j.heading += turn(j.heading, dir) * (1 - Math.exp(-dt * 12));
  j.metres += moved;
  if (moved > 0 && (!j.track.length || distance(j.track.at(-1), j.pos) > 1.6)) {
    j.track.push(j.pos);
    if (j.track.length > 360) j.track.shift();
  }
  if (j.ride) {
    if (onBridge(...j.pos) && j.pos[0] < 0) j.crossed = true;
    if (j.crossed && distance(j.pos, byId.pass.pos) < 5 && !j.longRide) {
      j.longRide = true;
      emit("ridge");
    }
    if (j.crossed && j.metres > 53 && distance(j.pos, byId.haden.pos) < 4) {
      j.crossed = false;
      emit("ride");
    }
  }
}
