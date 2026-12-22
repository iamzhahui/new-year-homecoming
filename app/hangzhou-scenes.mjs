/* Local scene contracts. Blender units are metres; glTF converts to Three's Y-up. */
export const HANGZHOU_ASSETS = Object.freeze({
  "broken-bridge": { path: "/hangzhou/landmarks/broken-bridge.glb", eye: [11,5,14], target: [0,1.5,0], water: true, phase: 0 },
  "autumn-moon": { path: "/hangzhou/gardens/calm-moon.glb", eye: [20.0, 10.1, 30.3], target: [-0.9, 4.3, 2.48], water: true, phase: 3 },
  "su-causeway": { path: "/hangzhou/west-routes/su-causeway.glb", eye: [6,7,54], target: [0,3,-10], phase: 1 },
  "lotus-garden": { path: "/hangzhou/gardens/lotus-garden.glb", eye: [8.3, 4.52, 8.3], target: [-6.9, 2.52, -5.0], phase: 1 },
  "twin-peaks": { path: "/hangzhou/west-routes/twin-peaks.glb", eye: [0,6.3,44], target: [0,7.5,-73], phase: 0 },
  "fish-harbor": { path: "/hangzhou/gardens/flower-harbor.glb", eye: [-22, 6.7, 29], target: [-1.0, 1.6, 7.0], phase: 1 },
  "three-pools": { path: "/hangzhou/three-pools/xiaoyingzhou.glb", eye: [-5,8,89], target: [3,2,-12], water: true, phase: 2 },
  "leifeng": { path: "/hangzhou/landmarks/leifeng-pagoda.glb", eye: [63,19,92], target: [0,27,0], phase: 2 },
  "evening-bell": { path: "/hangzhou/west-routes/nanping-bell.glb", eye: [8.0,6.7,30], target: [0,4.65,0], phase: 2 },
  "willow-shore": { path: "/hangzhou/gardens/willow-orioles.glb", eye: [22.0, 4.8, 8.3], target: [10.4, 2.2, -4.5], phase: 0 },
});
export const HANGZHOU_ASSET_VERSION = "hz-ten-v3";
export const SITE_ASSET_PATHS = Object.freeze(Object.values(HANGZHOU_ASSETS).map(x => x.path));
export const HANGZHOU_LAKE_REGIONS = Object.freeze([
  ["白堤与孤山", "Bai Causeway and Solitary Hill", ["broken-bridge","autumn-moon"]],
  ["苏堤与西岸", "Su Causeway and the west shore", ["su-causeway","lotus-garden","twin-peaks","fish-harbor"]],
  ["湖心", "On the lake", ["three-pools"]],
  ["南岸与东岸", "South and east shores", ["leifeng","evening-bell","willow-shore"]]
]);

// NOAA fractional-year approximation for Hangzhou (the same instant gives
// every player the same phase; it does not model weather or live moon phase).
export function westLakeSolarTimes(now = new Date()) {
  const time = new Date(now.getTime() + 8 * 3600_000);
  const year = time.getUTCFullYear();
  const day = 1 + Math.round((Date.UTC(year,time.getUTCMonth(),time.getUTCDate()) - Date.UTC(year,0,1)) / 86400_000);
  const g = 2*Math.PI/365*(day-1);
  const e = 229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const lat=30.24*Math.PI/180, lon=120.14;
  const angle=Math.acos(Math.max(-1,Math.min(1,Math.cos(90.833*Math.PI/180)/(Math.cos(lat)*Math.cos(dec))-Math.tan(lat)*Math.tan(dec))))*180/Math.PI;
  const noon=720-4*lon-e+480;
  const sunrise=noon-4*angle, sunset=noon+4*angle;
  return {sunrise,sunset,minutes:time.getUTCHours()*60+time.getUTCMinutes()};
}
export function westLakePhase(now=new Date()){
  const {sunrise,sunset,minutes:m}=westLakeSolarTimes(now);
  if(m<sunrise-35||m>=sunset+40)return 3;
  if(m<sunrise+65)return 0;
  return m>=sunset-55?2:1;
}
