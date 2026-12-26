import {beijingDaylight,beijingClock} from "./station-ui/beijing-clock.mjs";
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

// The atlas uses a common Beijing solar day for every station.
export function westLakeSolarTimes(now=new Date()) {return beijingDaylight(now);}
export function westLakePhase(now=new Date()) {return {dawn:0,day:1,dusk:2,night:3}[beijingClock(now).phase];}
