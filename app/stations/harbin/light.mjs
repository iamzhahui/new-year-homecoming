import { clamp, lerp } from "./paths.mjs";

// Fractional-year solar declination (same approximation as the lake). Use
// the park's approximate centre, never the guest's location or time zone.
const deg = Math.PI / 180, latitude = 45.77555 * deg, longitude = 126.55738;
export function solar(ms) {
  const d = new Date(ms + 8*3600e3), y = d.getUTCFullYear();
  const days = (Date.UTC(y+1,0,1) - Date.UTC(y,0,1)) / 864e5;
  const t = (Date.UTC(y,d.getUTCMonth(),d.getUTCDate()) - Date.UTC(y,0,1)) / 864e5;
  const g = Math.PI*2*t / days;
  const eq = 229.18*(.000075 + .001868*Math.cos(g) - .032077*Math.sin(g) - .014615*Math.cos(2*g) - .040849*Math.sin(2*g));
  const dec = .006918 - .399912*Math.cos(g) + .070257*Math.sin(g) - .006758*Math.cos(2*g)
    + .000907*Math.sin(2*g) - .002697*Math.cos(3*g) + .00148*Math.sin(3*g);
  const cosH = Math.cos(90.833*deg)/(Math.cos(latitude)*Math.cos(dec)) - Math.tan(latitude)*Math.tan(dec);
  const noon = 720 - 4*longitude - eq + 480;
  const span = 4 * Math.acos(clamp(cosH,-1,1))/deg;
  const minutes = d.getUTCHours()*60 + d.getUTCMinutes() + d.getUTCSeconds()/60;
  const ha = (minutes - noon) * deg/4;
  const height = Math.sin(latitude)*Math.sin(dec) + Math.cos(latitude)*Math.cos(dec)*Math.cos(ha);
  const azimuth = Math.atan2(-Math.sin(ha), Math.tan(dec)*Math.cos(latitude)-Math.sin(latitude)*Math.cos(ha));
  return { sunrise:noon-span, sunset:noon+span, minutes, azimuth, altitude: Math.asin(height)/deg };
}

export const times = ["此刻|Live", "朝阳|Dawn", "白昼|Day", "黄昏|Dusk", "灯夜|Night"];
export function lighting(ms, mode=0) {
  const {minutes,sunrise,sunset,azimuth,altitude} = solar(ms);
  const m = Math.floor(minutes);
  const time = String(Math.floor(m/60)).padStart(2,"0") + ":" + String(m%60).padStart(2,"0");
  const phase = minutes < sunrise-35 || minutes > sunset+40 ? 4 :
    minutes < sunrise+65 ? 1 : minutes > sunset-55 ? 3 : 2;
  const angle = [azimuth, 1.84, 2.52, -2.25, -1.79][mode];
  const above = [altitude, 4, 28, -1.2, -22][mode];
  const blend = clamp((above+7)/17, 0, 1);
  const day = blend*blend*(3-2*blend);
  const warm = Math.max(0,1-Math.abs(above - .7)/11);
  return {time, phase:mode || phase, angle, altitude:above, day, warm, light:clamp((5-above)/9,0,1),
    sunHeight:lerp(21,clamp(above,9,76),day)*deg};
}
