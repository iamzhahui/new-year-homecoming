import {byId,channels,world,room} from "./village.mjs";

// Traditional names refer to parts of the water system. The illustration
// and walking route use the game coordinates, never a GPS position.
export const riddles=[
  {key:"trees",part:"牛角|Horns",clue:"村口两棵古树，一左一右，抬头才看得全。|A pair of tall old trees guards the entrance."},
  {key:"canal",part:"牛肠|Intestines",clue:"水从家家门前绕过，抬脚跨一块石板就到对岸。|A slender stream winds past doorways. One slab is enough to cross."},
  {key:"moon",part:"牛胃|Stomach",clue:"村心有半个月亮，北岸正对着乐叙堂。|Half a moon in the village centre, with Lexu Hall on its north bank."},
  {key:"shore",part:"牛肚|Belly",clue:"从书院往南望，一弯画桥把白墙和倒影连在一起。|South of the academy, an arched bridge joins the walls to their reflections."},
];
export const oxPoints=[
  ["trees",-36.8,27],["market",32,27],["hall",0,26],["moon",0,13],
  ["canal",-17,-5],["lantern",22,-5],["academy",-24,-15],["shore",-3,-34],
];
const loc=id=>[byId[id].x,byId[id].y];
export const oxWalk=[
  loc("trees"),[-32.28,30],[-32.25,18.12],[-19.6,18.33],[-13.3,13],[-10,7],loc("moon"),
  [0,-1.4],[-15.2,-1.4],loc("canal"),[-15.32,-10.75],world(room("inn"),0,-.86),
  [-10,-16],[-10,-21],loc("shore"),
];
export const discoveries=new Map([[1,0],[7,2],[10,1],[15,3]]);
export const oxFlow=[...channels[0],[0,13],...channels[1],[-10,-34]];
export const bullLine="M30 37 Q14 36 12 16 Q22 28 35 24 Q50 20 65 24 Q78 28 88 16 Q86 36 70 37 L65 68 Q73 78 60 84 H40 Q27 78 35 68 Z M31 41 Q8 34 14 46 Q20 53 31 50 M69 41 Q92 34 86 46 Q80 53 69 50 M35 68 Q50 57 65 68 M39 44 l5 4 M61 44 l-5 4 M45 74 h-1 M55 74 h1 M50 27 v8";
export const nextClue=(step,key)=>key===riddles[step]?.key?Math.min(step+1,riddles.length):step;
