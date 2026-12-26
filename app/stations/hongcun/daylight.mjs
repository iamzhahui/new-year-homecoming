// Shared Beijing seasonal time reference; Hongcun retains its own sky art.
// All clients use China Standard Time, independent of the browser's time zone.
import {beijingDaylight,beijingClock} from "../../station-ui/beijing-clock.mjs";
const rad=Math.PI/180;
export const phases = ["北京时间|Beijing time","朝阳|Dawn","白昼|Day","夕照|Dusk","夜景|Night"];
export const palettes = [
  // zenith, horizon, directional light, sky fill, ground bounce, water, haze,
  // key light intensity, hemisphere intensity, windows
  [0x82b2d2,0xfce0c5,0xffd0a3,0xfff0dc,0xb4b7cd,0x7eaaaa,.012,2.25,1.73,.26],
  [0x5f9dcd,0xe3eff1,0xfff0d6,0xf2f9ff,0xbcb4ac,0x527e80,.0085,2.48,1.86,0],
  [0x6688ad,0xffc38f,0xffb473,0xffdfcb,0xc29fa0,0x597884,.011,2.42,1.52,.65],
  [0x071328,0x425f7d,0xa6c9fa,0x91b9ee,0x65789a,0x163d4a,.014,1.02,.92,1],
];
export function sunlight(now=new Date(), phase=0) {
  const {sunrise,sunset,noon,minutes,lat,dec}=beijingDaylight(now);
  // Smoothly blend local pigments around the same Beijing phase boundaries.
  const keys=[[0,3],[sunrise-60,3],[sunrise,0],[sunrise+90,1],[sunset-90,1],[sunset,2],[sunset+60,3],[1440,3]];
  let index=keys.findIndex(([m])=>m>minutes);
  const [start,from]=keys[index-1], [end,to]=keys[index];
  const u=(minutes-start)/(end-start);
  const blend=u*u*(3-2*u);
  const sky=phase?phase-1:({dawn:0,day:1,dusk:2,night:3})[beijingClock(now).phase];
  const sample=phase?[0,sunrise+35,noon-60,sunset-33,0][phase]:minutes;
  const ha=(sample-noon)*.25*rad;
  const e=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha);
  // At night the moonlight is an art light, not a lunar ephemeris.
  const solar=[
    -Math.cos(dec)*Math.sin(ha), Math.max(.26,e),
    Math.sin(lat)*Math.cos(dec)*Math.cos(ha)-Math.cos(lat)*Math.sin(dec),
  ];
  const moon=[-.46,.7,.66];
  const weight=phase?Number(sky===3):Number(from===3)*(1-blend)+Number(to===3)*blend;
  const direction=solar.map((v,i)=>v*(1-weight)+moon[i]*weight);
  return {sunrise,sunset,minutes,sky,direction,from:phase?sky:from,to:phase?sky:to,blend:phase?0:blend};
}
