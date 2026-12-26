import { clamp, lerp } from "./paths.mjs";
import {beijingDaylight,beijingClock} from "../../station-ui/beijing-clock.mjs";

// Shared Beijing sunrise, sunset and UTC+8 clock. Preserve local ice shading.
const deg=Math.PI/180;
export function solar(ms) {
  const {sunrise,sunset,noon,minutes,lat,dec}=beijingDaylight(ms);
  const ha=(minutes-noon)*deg/4;
  const height=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha);
  const azimuth=Math.atan2(-Math.sin(ha),Math.tan(dec)*Math.cos(lat)-Math.sin(lat)*Math.cos(ha));
  return {sunrise,sunset,minutes,azimuth,altitude:Math.asin(clamp(height,-1,1))/deg};
}

export const times = ["此刻|Live", "朝阳|Dawn", "白昼|Day", "黄昏|Dusk", "灯夜|Night"];
export function lighting(ms, mode=0) {
  const {minutes,sunrise,sunset,azimuth,altitude} = solar(ms);
  const m = Math.floor(minutes);
  const time = String(Math.floor(m/60)).padStart(2,"0") + ":" + String(m%60).padStart(2,"0");
  const phase={dawn:1,day:2,dusk:3,night:4}[beijingClock(ms).phase];
  const angle = [azimuth, 1.84, 2.52, -2.25, -1.79][mode];
  const above = [altitude, 4, 28, -1.2, -22][mode];
  const blend = clamp((above+7)/17, 0, 1);
  const day = blend*blend*(3-2*blend);
  const warm = Math.max(0,1-Math.abs(above - .7)/11);
  return {time, phase:mode || phase, angle, altitude:above, day, warm, light:clamp((5-above)/9,0,1),
    sunHeight:lerp(21,clamp(above,9,76),day)*deg};
}
