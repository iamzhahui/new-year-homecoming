// NOAA fractional-year approximation. UNESCO property 1002-002, Hongcun.
// All clients use China Standard Time, independent of the browser's time zone.
const rad=Math.PI/180;
export const phases = ["随时辰|Local time","朝阳|Dawn","白昼|Day","夕照|Dusk","夜景|Night"];
export const palettes = [
  // zenith, horizon, directional light, sky fill, ground bounce, water, haze,
  // key light intensity, hemisphere intensity, windows
  [0x82b2d2,0xfce0c5,0xffd0a3,0xfff0dc,0xb4b7cd,0x7eaaaa,.012,2.25,1.73,.26],
  [0x5f9dcd,0xe3eff1,0xfff0d6,0xf2f9ff,0xbcb4ac,0x527e80,.0085,2.48,1.86,0],
  [0x6688ad,0xffc38f,0xffb473,0xffdfcb,0xc29fa0,0x597884,.011,2.42,1.52,.65],
  [0x071328,0x425f7d,0xa6c9fa,0x91b9ee,0x65789a,0x163d4a,.014,1.02,.92,1],
];
export function sunlight(now=new Date(), phase=0) {
  const t=new Date(+now+8*3600000);
  const year=t.getUTCFullYear();
  const d=(Date.UTC(year,t.getUTCMonth(),t.getUTCDate())-Date.UTC(year,0,1))/86400000;
  const g=2*Math.PI*d/((Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000);
  const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const lat=30.00486*rad, noon=1200-4*117.98408-eq;
  const a=Math.acos(Math.cos(90.833*rad)/(Math.cos(lat)*Math.cos(dec))-Math.tan(lat)*Math.tan(dec))/rad;
  const sunrise=noon-4*a, sunset=noon+4*a;
  const minutes=t.getUTCHours()*60+t.getUTCMinutes()+t.getUTCSeconds()/60;
  const keys=[[0,3],[sunrise-42,3],[sunrise+9,0],[sunrise+95,1],[sunset-83,1],[sunset-9,2],[sunset+36,3],[1440,3]];
  let index=keys.findIndex(([m])=>m>minutes);
  const [start,from]=keys[index-1], [end,to]=keys[index];
  const u=(minutes-start)/(end-start);
  const blend=u*u*(3-2*u);
  const sky=phase?phase-1:blend>.5?to:from;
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
