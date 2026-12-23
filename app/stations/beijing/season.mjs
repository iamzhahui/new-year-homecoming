import { clamp, rad } from "./plan.mjs";
export const phases=["此刻|Live","朝阳|Dawn","白昼|Day","夕照|Sunset","灯夜|Night"];
const colors=[
  [0x426f9f,0xffd4ac,0xffc193,0xd1d9ea,0xb0887b,0x7796ab,0xf8c695],
  [0x3882bd,0xffecd0,0xffedcb,0xe4efff,0xb69e89,0x80aabf,0xe3eaf0],
  [0x545481,0xffaf77,0xff935b,0xebb4a4,0xa5746f,0x806e81,0xff9555],
  [0x101e42,0x586790,0xadc4ff,0x829fda,0x87677d,0x40567b,0x98bdf9]
];
export const phaseColors=colors;

// Fractional-year solar approximation for Shichahai. No location permission required.
export function sunlight(ms, replay=0) {
  const date=new Date(ms+8*3600000);
  const year=date.getUTCFullYear(), first=Date.UTC(year,0,1);
  const days=(Date.UTC(year+1,0,1)-first)/86400000;
  const d=Math.floor((date.getTime()-first)/86400000);
  const u=2*Math.PI*d/days;
  const eq=229.18*(.000075+.001868*Math.cos(u)-.032077*Math.sin(u)-.014615*Math.cos(2*u)-.040849*Math.sin(2*u));
  const dec=.006918-.399912*Math.cos(u)+.070257*Math.sin(u)-.006758*Math.cos(2*u)+.000907*Math.sin(2*u)-.002697*Math.cos(3*u)+.00148*Math.sin(3*u);
  const lat=39.94*rad;
  const noon=720+4*(120-116.38)-eq;
  const half=4/rad*Math.acos(clamp((Math.cos(90.833*rad)-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec)),-1,1));
  const sunrise=noon-half, sunset=noon+half;
  const now=(date.getTime()-first)/60000-d*1440;
  const minutes=[now,sunrise+25,noon+39,sunset-21,sunset+104][replay]??now;
  const hour=(minutes-noon)*rad/4;
  const x=-Math.cos(dec)*Math.sin(hour);
  const y=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour);
  const z=Math.sin(lat)*Math.cos(dec)*Math.cos(hour)-Math.cos(lat)*Math.sin(dec);
  const altitude=Math.asin(y)/rad;
  const transition=(v,a,b)=>{
    const t=clamp((v-a)/(b-a),0,1);
    return t*t*(3-2*t);
  };
  const night=1-transition(altitude,-8,3), day=transition(altitude,3,19);
  const lamp=1-transition(altitude,-3,13);
  const time=String(Math.floor(minutes/60)%24).padStart(2,"0")+":"+String(Math.floor(minutes%60)).padStart(2,"0");
  return {x,y,z,altitude,day,night,lamp,time,sunrise,sunset,minutes,dawn:minutes<noon};
}

export function randomStream(seed) {
  let n=seed>>>0;
  return ()=>{ n=(Math.imul(n,1664525)+1013904223)>>>0; return n/4294967296; };
}
