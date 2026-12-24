const rad = Math.PI / 180;
export const clamp = (v,lo=0,hi=1) => Math.max(lo,Math.min(hi,v));
export function smooth(a,b,n) {
  const t=clamp((n-a)/(b-a));
  return t*t*(3-2*t);
}

// Solar elevation at Chengdu, not the clock or location of the browser.
// The equation of time and declination use the short annual Fourier series.
export function sunlight(epoch, mode = "local", area = "main") {
  const date = new Date(epoch + 8 * 3600000);
  const day = Math.floor((date.getTime()-Date.UTC(date.getUTCFullYear(),0,1))/86400000);
  const year = date.getUTCFullYear();
  const days = (Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
  const minutes = date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
  const phase = 2*Math.PI/days*(day+minutes/1440-.5);
  const equation = 229.18*(.000075+.001868*Math.cos(phase)-.032077*Math.sin(phase)
    -.014615*Math.cos(2*phase)-.040849*Math.sin(2*phase));
  const dec = .006918-.399912*Math.cos(phase)+.070257*Math.sin(phase)
    -.006758*Math.cos(2*phase)+.000907*Math.sin(2*phase)
    -.002697*Math.cos(3*phase)+.00148*Math.sin(3*phase);
  const lat = 30.66*rad;
  const hour = ((minutes+equation+4*(104.06-120))/4-180)*rad;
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
