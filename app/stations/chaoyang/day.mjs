import { RAD, clamp, ease } from "./district.mjs";
import {beijingDaylight,beijingClock} from "../../station-ui/beijing-clock.mjs";

export const PHASES = ["实时|Live", "朝阳|Dawn", "白昼|Day", "夕照|Dusk", "灯夜|Night"];

// Beijing is the shared live daylight reference; Chaoyang retains its local
// art and optional manual viewing presets.
export function daylight(ms, mode = 0) {
  const {sunrise:rise,sunset:set,noon,minutes:local,lat,dec}=beijingDaylight(ms);
  const {sin,cos}=Math;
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
    rise, set, minutes, local, phase: mode===0?({dawn:1,day:2,dusk:3,night:4}[beijingClock(ms).phase]):mode,
    sun: [east, Math.max(.19, up), south],
    weights: [morning ? (1 - blue) * light : 0, blue * light,
      morning ? 0 : (1 - blue) * light, 1 - light],
    clock: [Math.floor(minutes / 60), Math.floor(minutes % 60)]
      .map(v => String(v).padStart(2, "0")).join(":"),
  };
}
