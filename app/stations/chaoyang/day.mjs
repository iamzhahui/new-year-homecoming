import { RAD, clamp, ease } from "./district.mjs";

export const PHASES = ["实时|Live", "朝阳|Dawn", "白昼|Day", "夕照|Dusk", "灯夜|Night"];

// Solar position at Chaoyang town, using the fractional-year approximation
// for the equation of time and declination. The OS clock is always read as
// an instant. UTC+8, never the browser time zone or the user's location.
export function daylight(ms, mode = 0) {
  const date = new Date(ms + 28800000);
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const days = (Date.UTC(year + 1, 0, 1) - start) / 86400000;
  const g = Math.PI * 2 * Math.floor((date.getTime() - start) / 86400000) / days;
  const { sin, cos, acos, tan } = Math;
  const correction = 229.18 * (.000075 + .001868 * cos(g) - .032077 * sin(g)
    - .014615 * cos(2 * g) - .040849 * sin(2 * g));
  const dec = .006918 - .399912 * cos(g) + .070257 * sin(g)
    - .006758 * cos(2 * g) + .000907 * sin(2 * g) - .002697 * cos(3 * g) + .00148 * sin(3 * g);
  const lat = 23.26 * RAD;
  const noon = 720 - 4 * 116.6 - correction + 480;
  const hour = acos(cos(90.833 * RAD) / (cos(lat) * cos(dec)) - tan(lat) * tan(dec)) / RAD;
  const rise = noon - 4 * hour, set = noon + 4 * hour;
  const local = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const minutes = [local, rise + 22, noon - 72, set - 19, set + 100][mode] ?? local;
  const morning = minutes <= noon;
  const edge = morning ? minutes - rise : set - minutes;
  const light = ease(clamp((edge + 42) / 54, 0, 1));
  const blue = ease(clamp((edge - 8) / 96, 0, 1));
  const angle = (minutes - noon) * RAD / 4;
  const up = sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(angle);
  const east = -cos(dec) * sin(angle);
  const south = sin(lat) * cos(dec) * cos(angle) - cos(lat) * sin(dec);
  return {
    rise, set, minutes, local, phase: edge < -25 ? 4 : edge > 71 ? 2 : morning ? 1 : 3,
    sun: [east, Math.max(.19, up), south],
    weights: [morning ? (1 - blue) * light : 0, blue * light,
      morning ? 0 : (1 - blue) * light, 1 - light],
    clock: [Math.floor(minutes / 60), Math.floor(minutes % 60)]
      .map(v => String(v).padStart(2, "0")).join(":"),
  };
}
