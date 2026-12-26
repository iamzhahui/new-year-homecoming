// All nine cities use the same Beijing civil clock and solar day reference.
// Display is based on the instant, not the browser's local timezone.
export const BEIJING_ZONE='Asia/Shanghai';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function beijingDaylight(date=new Date()) {
  const now=date instanceof Date?date:new Date(date);
  const here=new Date(now.getTime()+8*3600000);
  const year=here.getUTCFullYear(), day=Date.UTC(year,here.getUTCMonth(),here.getUTCDate());
  const g=2*Math.PI*(day-Date.UTC(year,0,1))/(Date.UTC(year+1,0,1)-Date.UTC(year,0,1));
  const c=Math.cos,s=Math.sin,rad=Math.PI/180,lat=39.9042*rad,lon=116.4074;
  const eq=229.18*(.000075+.001868*c(g)-.032077*s(g)-.014615*c(2*g)-.040849*s(2*g));
  const dec=.006918-.399912*c(g)+.070257*s(g)-.006758*c(2*g)+.000907*s(2*g)-.002697*c(3*g)+.00148*s(3*g);
  const arc=Math.acos(clamp(c(90.833*rad)/(c(lat)*c(dec))-Math.tan(lat)*Math.tan(dec),-1,1))/rad;
  const noon=720-4*lon-eq+480;
  const minutes=(here.getTime()-day)/60000;
  const sunrise=noon-4*arc,sunset=noon+4*arc;
  return {sunrise,sunset,noon,minutes,lat,dec};
}
export function beijingClock(date=new Date()) {
  const {sunrise,sunset,noon,minutes}=beijingDaylight(date);
  const phase=minutes<sunrise-30||minutes>=sunset+30?'night':minutes<sunrise+45?'dawn':minutes>=sunset-45?'dusk':'day';
  const time=[Math.floor(minutes/60),Math.floor(minutes%60)].map(v=>String(v).padStart(2,'0')).join(':');
  return {time,phase,minutes,sunrise,sunset,noon};
}
