import { smooth, clamp } from "./valley.mjs";

export const lights = [
  ["live", "随系统时间|Local time"],
  ["dawn", "日出|Dawn"],
  ["day", "白昼|Day"],
  ["dusk", "夕照|Sunset"],
  ["night", "雪夜|Night"],
];

// NOAA fractional-year approximation. The user clock supplies an instant,
// not a timezone or a GPS position. The valley is near 48.57 N, 87.44 E.
export function daylight(date) {
  const here = new Date(date.getTime() + 8 * 3600_000);
  const year = here.getUTCFullYear();
  const jan = Date.UTC(year, 0, 1);
  const d = Date.UTC(year, here.getUTCMonth(), here.getUTCDate());
  const g = (2 * Math.PI * (d - jan)) / (Date.UTC(year + 1, 0, 1) - jan);
  const c = Math.cos,
    s = Math.sin,
    rad = Math.PI / 180;
  const eq = 229.18 * (0.000075 + 0.001868 * c(g) - 0.032077 * s(g) - 0.014615 * c(2 * g) - 0.040849 * s(2 * g));
  const dec =
    0.006918 -
    0.399912 * c(g) +
    0.070257 * s(g) -
    0.006758 * c(2 * g) +
    0.000907 * s(2 * g) -
    0.002697 * c(3 * g) +
    0.00148 * s(3 * g);
  const lat = 48.57 * rad;
  const arc = Math.acos(clamp(c(90.833 * rad) / (c(lat) * c(dec)) - Math.tan(lat) * Math.tan(dec), -1, 1)) / rad;
  const noon = 720 - 4 * 87.44 - eq + 480;
  const minutes = (here.getTime() - d) / 60000;
  return { sunrise: noon - 4 * arc, sunset: noon + 4 * arc, noon, minutes, lat, dec };
}
export function sunlight(mode = "live", now = new Date()) {
  const { sunrise, sunset, noon, minutes, lat, dec } = daylight(now);
  const t = { dawn: sunrise + 16, day: noon, dusk: sunset - 9, night: 1380 }[mode] ?? minutes;
  const offset = Math.min(t - sunrise, sunset - t);
  const night = 1 - smooth(-46, 2, offset);
  const day = smooth(4, 102, offset);
  const morning = t < noon;
  const amber = 1 - day - night;
  const phase = night > 0.5 ? "night" : day > 0.5 ? "day" : morning ? "dawn" : "dusk";
  const hour = ((t - noon) * Math.PI) / 720;
  const y = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour);
  const x = -Math.cos(dec) * Math.sin(hour);
  const z = Math.sin(lat) * Math.cos(dec) * Math.cos(hour) - Math.cos(lat) * Math.sin(dec);
  return {
    t,
    phase,
    weights: [night, day, morning ? amber : 0, morning ? 0 : amber],
    direction: [x, Math.max(0.07, y), z],
    lamps: 1 - smooth(-25, 70, offset),
    label: lights.find(([id]) => id === phase)[1],
    time: [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, "0")).join(":"),
  };
}
