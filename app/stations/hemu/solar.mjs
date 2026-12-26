import { smooth } from "./valley.mjs";
import {beijingDaylight,beijingClock} from "../../station-ui/beijing-clock.mjs";

export const lights = [
  ["live", "随北京时间|Beijing time"],
  ["dawn", "日出|Dawn"],
  ["day", "白昼|Day"],
  ["dusk", "夕照|Sunset"],
  ["night", "雪夜|Night"],
];

// All nine stations refer to the Beijing light cycle. Local scenery stays Hemu.
export const daylight=beijingDaylight;
export function sunlight(mode = "live", now = new Date()) {
  const { sunrise, sunset, noon, minutes, lat, dec } = daylight(now);
  const t = { dawn: sunrise + 16, day: noon, dusk: sunset - 9, night: 1380 }[mode] ?? minutes;
  const offset = Math.min(t - sunrise, sunset - t);
  const night = 1 - smooth(-46, 2, offset);
  const day = smooth(4, 102, offset);
  const morning = t < noon;
  const amber = 1 - day - night;
  const phase = mode === "live" ? beijingClock(now).phase : mode;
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
