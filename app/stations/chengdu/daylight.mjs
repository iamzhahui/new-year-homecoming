import {beijingDaylight} from "../../station-ui/beijing-clock.mjs";
const rad = Math.PI / 180;
export const clamp = (v,lo=0,hi=1) => Math.max(lo,Math.min(hi,v));
export function smooth(a,b,n) {
  const t=clamp((n-a)/(b-a));
  return t*t*(3-2*t);
}

// The live reference is Beijing, while each district keeps its own visual art.
export function sunlight(epoch, mode = "local", area = "main") {
  const {minutes,noon,lat,dec}=beijingDaylight(epoch);
  const hour = (minutes-noon)*rad/4;
  const altitude = Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour))/rad;
  const angle = Math.atan2(-Math.sin(hour),Math.tan(dec)*Math.cos(lat)-Math.sin(lat)*Math.cos(hour));
  const replay = area === "grove" && (mode==="night" || mode==="rain" || (mode==="local" && altitude < 3));
  const effective = replay ? "morning" : mode;
  const [elev,az] = ({
    local:[altitude,angle], morning:[16,1.90], noon:[46,2.64],
    dusk:[3.8,-1.97], night:[-17,-2.27], rain:[-11,-2.54],
  })[effective] || [altitude,angle];
  const dayMix = smooth(-5.6,12,elev);
  return {
    mode:effective, shower:effective==="rain", replay, altitude:elev, azimuth:az, dayMix,
    gold: smooth(-7,4,elev)*(1-smooth(5,28,elev)),
    lamp:1-smooth(-3,14,elev), minutes:Math.floor(minutes),
  };
}
