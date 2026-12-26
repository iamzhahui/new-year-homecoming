// The live daylight reference is Beijing, independent of visitor timezone.
import {beijingDaylight,beijingClock} from "../../station-ui/beijing-clock.mjs";
export const PHASES = ["晨光|Morning","白昼|Day","夕照|Sunset","灯夜|Night"];
const rad = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function fade(x) {
  const t = clamp(x, 0, 1);
  return t*t*(3-2*t);
}

export function sunTimes(now) { return beijingDaylight(now); }

export function daylight(now, replay = null) {
  const { sunrise, sunset, minutes, noon, dec, lat } = sunTimes(now);
  const t = [sunrise+30, noon-96, sunset-24, sunset+94][replay] ?? minutes;
  const timeToEdge = Math.min(t-sunrise, sunset-t);
  const phase = replay===null?({dawn:0,day:1,dusk:2,night:3}[beijingClock(now).phase]):replay;
  const day = fade((timeToEdge+35)/73);
  const warmth = (1 - fade((timeToEdge-15)/95)) * fade((timeToEdge+51)/48);
  const ha = (t-noon)/4*rad;
  const x = -Math.cos(dec)*Math.sin(ha);
  const y = Math.sin(lat)*Math.sin(dec) + Math.cos(lat)*Math.cos(dec)*Math.cos(ha);
  const z = Math.sin(lat)*Math.cos(dec)*Math.cos(ha)-Math.cos(lat)*Math.sin(dec);
  return { day, warmth, phase, morning:t<noon, glow: 1-fade((timeToEdge+25)/86),
    sun: [x,Math.max(.24, y),z], clock: [Math.floor(minutes/60),Math.floor(minutes%60)]
      .map(v=>String(v).padStart(2,"0")).join(":") };
}
