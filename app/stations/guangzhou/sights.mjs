import { distance, tasselPos, TRAIL } from "./navigation.mjs";
import { placeOf, caseOf, lines, wordTiles, flowerOrder, slips, arrangement } from "./lamp.mjs";

// A point is [east, north, height]. Anchor the controls to the same props as
// the renderer, including on tall screens and when the player looks around.
export function eyeHeight([x,y]){
  if(x< -40)return 1.68;
  const shop=Math.abs(y)>11.3&&x> -10&&Math.abs(y)<16.15;
  const inside=shop&&(Math.abs(x-(y>0?.5:-6.5))<3.4||Math.abs(x-(y>0?21.5:28.5))<3.4);
  return inside||x> -7.3&&Math.abs(Math.abs(y)-21)<3.39?1.67:1.59;
}
export function fieldOfView(aspect,pos) {
  const base=aspect<.75?Math.min(101,Math.max(78,2*Math.atan(.49/aspect)*180/Math.PI)):Math.max(55,Math.min(73,88-16*aspect));
  // A phone must be able to see both halves of the studio couplet.
  const studio=Math.max(0,1-Math.max(0,distance(pos,[-6.5,-13.73])-.34)/1.51);
  const room=Math.max(0,1-Math.max(0,distance(pos,[-42.32,0])-.24)/1.35);
  // Step back optically around the parterre. Its characters sit above
  // the flower slips and must both fit between the clue and the controls.
  const garden=Math.max(0,Math.min(1,(9.5-distance(pos,[-18,0]))/2.75));
  const portrait=Math.max(0,Math.min(1,(1.21-aspect)/.42));
  return base+garden*portrait*(104-base)
    +studio*Math.max(0,Math.min(129,2*Math.atan(.84/aspect)*180/Math.PI)-base)
    +room*Math.max(0,Math.min(127,2*Math.atan(.70/aspect)*180/Math.PI)-base);
}

export function project([x,y,h],{pos,yaw,pitch=0},w,height){
  if(!w||!height)return null;
  const dx=x-pos[0],dy=y-pos[1],dh=h-eyeHeight(pos);
  const horizontal=dx*Math.cos(yaw)-dy*Math.sin(yaw);
  const forward=dx*Math.sin(yaw)+dy*Math.cos(yaw);
  const depth=forward*Math.cos(pitch)+dh*Math.sin(pitch);
  if(depth<.12)return null;
  const scale=height/(2*Math.tan(fieldOfView(w/height,pos)*Math.PI/360)*depth);
  return [w*.5+horizontal*scale,height*.5-(dh*Math.cos(pitch)-forward*Math.sin(pitch))*scale,scale];
}

export const flowerStall=i=>[-.24-(i-1)*1.08,-4.62,.849];
export const potStall=i=>[6.61+(i-1)*1.08,4.62,.849];
export const packetPos=i=>[-22.32,16+(i%4-1.5)*.756,1.98-Math.floor(i/4)*.756];
export const lampPos=[-45.74,0,2.34];
export const lampRadius=.618;
export const ringPos=i=>[lampPos[0]+.07,lampPos[1]+Math.sin(i*Math.PI*.4)*lampRadius,lampPos[2]+Math.cos(i*Math.PI*.4)*lampRadius];
export const slipPos=id=>{
  const {pos:[x,y]}=TRAIL.find(p=>p.id===id);
  // Hang at the inner face of the stone rim. The visitor stands farther
  // back on the path, while the full flower stays inside the planter.
  const r=2.67;
  return [-18+Math.sign(x+18)*r,Math.sign(y)*r,1.5];
};
export function goalFor(q,zone){
  const id=placeOf(q);
  return zone.spots.find(s=>s.id===id)??TRAIL.find(s=>s.id===id);
}
export function aimPitch(id){
  if(id==="home")return .196;
  if(id==="westgate")return .17;
  if(id==="crossing")return .125;
  if(id==="south"||id==="north"||id==="west")return -.04;
  if(id==="portrait")return -.074;
  return .07;
}
// A stop is the best viewing position, not the only place to stand.
// Cover the approach to the object as well as the original stopping point,
// without reaching through an obstruction or into the opposite aisle.
function withinReach(q,goal,pos,nav){
  const radius=q.stage==="gate"?5.84:q.stage==="hunt"?2.25:1.58;
  const runway=q.stage==="gate"?0:q.stage==="couplet"?.52:q.stage==="hunt"?1.24:1.68;
  const yaw=goal.yaw*Math.PI/180,dx=Math.sin(yaw),dy=Math.cos(yaw);
  const x=pos[0]-goal.pos[0],y=pos[1]-goal.pos[1];
  const t=Math.max(0,Math.min(runway,x*dx+y*dy));
  return Math.hypot(x-t*dx,y-t*dy)<radius&&nav.clear(pos,goal.pos);
}
export function nearGoal(q,zone,pos,nav){
  return withinReach(q,goalFor(q,zone),pos,nav);
}
// In the garden, only the face the visitor actually walked to can be
// sampled. The guide brings them to the junction, never to the answer.
export function gardenAt(q,zone,pos,nav){
  if(q.stage!=="hunt")return null;
  const slip=TRAIL.find(s=>hunting(q,s.id)&&withinReach(q,s,pos,nav));
  const garden=zone.spots.find(s=>s.id==="crossing");
  return {inside:distance(pos,[-18,0])<9.4,slip,goal:slip??garden};
}
export function pointSet(q,at){
  const each=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const onTop=([x,y,z],h)=>[x,y,z+h];
  switch(q.stage){
    case "gate":return [tasselPos];
    case "pot":return each(3,i=>onTop(potStall(i),.18));
    case "tea":return each(3,i=>[.5+(i-1)*.936,15.005,2.031]);
    case "glaze":return each(3,i=>[-3.59,-21-(i-1)*.861,1.76]);
    case "couplet":return each(4,i=>[-6.5+(i>=2?1:-1)*1.536,-11.548,1.37-i%2*.395]);
    case "bud":return each(3,i=>onTop(flowerStall(i),1.08));
    case "hunt":return [slipPos(at??placeOf(q))];
    case "pairs":return each(8,packetPos);
    case "settle":return [[-47.35,-2.88,1.1],[-48.26,0,2.28],[-47.35,2.88,1.1]];
    case "light":return each(5,ringPos);
    default:return [];
  }
}

export function valuesFor(q){
  switch(q.stage){
    case "gate":return ["tassel"];
    case "hunt":return [placeOf(q)];
    case "couplet":return [...lines[0].slice(2),...lines[1].slice(2)];
    case "words":return wordTiles(q);
    case "stamp":return q.cursor?[0,1]:[0,1,2];
    case "settle":return ["left","paper","window"];
    case "light":return [0,1,2,3,4];
    case "pairs":return Array.from({length:8},(_,i)=>i);
    case "rub":return Array.from({length:9},(_,i)=>i);
    case "pour":return [];
    default:return [0,1,2];
  }
}
export function collected(q,index) {
  if(q.stage==="settle")return arrangement(q).slice(0,q.cursor).includes(valuesFor(q)[index]);
  if(q.stage==="pairs")return !!(q.found&(1<<q.deck[index]));
  if(q.stage==="couplet")return q.cursor&&index===caseOf(q).couplet*2;
  if(q.stage==="words")return q.placed.includes(index);
  if(q.stage==="stems")return flowerOrder(q).slice(0,q.cursor).includes(index);
  return false;
}
export function hunting(q,id){
  if(q.stage!=="hunt")return false;
  return flowerOrder(q).slice(q.cursor).some(i=>slips[i]===id);
}
