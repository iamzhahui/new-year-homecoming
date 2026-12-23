// As in the West Lake scene, evaluate a fractional-year solar approximation
// at the station, independent of the visitor's timezone and GPS.
export const PHASES = ["晨光|Morning","白昼|Day","夕照|Sunset","灯夜|Night"];
const rad = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function fade(x) {
  const t = clamp(x, 0, 1);
  return t*t*(3-2*t);
}

export function sunTimes(now) {
  const local = new Date(now.getTime() + 8*3600_000);
  const year = local.getUTCFullYear();
  const d = (Date.UTC(year,local.getUTCMonth(),local.getUTCDate()) - Date.UTC(year,0,1)) / 86400_000;
  const g = 2*Math.PI*d/365;
  const e = 229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec = .006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const lat = 23.123*rad, longitude = 113.267;
  const halfDay = 4*Math.acos(clamp(Math.cos(90.833*rad)/(Math.cos(lat)*Math.cos(dec))-Math.tan(lat)*Math.tan(dec),-1,1))/rad;
  const noon = 720-4*longitude-e+480;
  const minutes = local.getUTCHours()*60+local.getUTCMinutes()+local.getUTCSeconds()/60;
  return { sunrise:noon-halfDay, sunset:noon+halfDay, minutes, noon, dec, lat };
}

export function daylight(now, replay = null) {
  const { sunrise, sunset, minutes, noon, dec, lat } = sunTimes(now);
  const t = [sunrise+30, noon-96, sunset-24, sunset+94][replay] ?? minutes;
  const timeToEdge = Math.min(t-sunrise, sunset-t);
  const phase = timeToEdge < -28 ? 3 : timeToEdge < 72 ? t < noon ? 0 : 2 : 1;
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
