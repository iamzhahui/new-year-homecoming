import { haulRig } from "./play.mjs";
import { shelf } from "./cameras.mjs";
import { bellCentre } from "./spirits.mjs";

export function moonPoint(x,y,w,h) {
  const radius=.395*Math.min(w,h);
  return [(x-w/2)/radius,(y-h/2)/radius];
}
export function onLamp(x,y,w,h,gate) {
  const size=gate?Math.min(h*1.54,w*2.36):Math.min(h*1.28,w*2.5);
  const dx=(x-w*.5)/size,dy=(y-h*(gate?.4675:.41))/size;
  return (dx/.15)**2+(dy/(gate?.133:.236))**2<=1;
}
export function bellHit(x,y,w,h) {
  const a=w/h, r=Math.min(1,a*.68);
  let best=-1, min=Infinity;
  for(let i=0;i<7;i++){
    const [cx,cy]=bellCentre(i,a);
    const dx=Math.abs(x-(w+cx*h)/2),dy=Math.abs(y-(1-cy+.04*r)*h/2);
    if(dx<=Math.max(21,.108*r*h) && dy<=Math.max(29,.182*r*h) && dx<min) {min=dx;best=i;}
  }
  return best;
}
export function closest(points,project,x,y,limit){
  let index=-1,best=limit;
  points.forEach((p,i)=>{
    const hit=project(p),d=Math.hypot(x-hit.x,y-hit.y);
    if(hit.visible && d<best){index=i;best=d;}
  });
  return index;
}
export const drums=[-84,-82,-80].map(x=>[x,24.35,1.58]);
export const cups=[-68.74,-67.26].map(x=>[x,25.57,1.31]);
export function gripsRope(s,x,y,project,tolerance) {
  const {ice,ropes}=haulRig(s);
  if(closest([ice],project,x,y,tolerance*1.6)===0)return true;
  return ropes.some(([from,to])=>{
    const a=project(from), b=project(to);
    const dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/Math.max(1,dx*dx+dy*dy)));
    return (a.visible || b.visible) && Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<tolerance;
  });
}
export function shelfDrop(x,y,project) {
  const left=project([shelf[0],26.13,1.14]),right=project([shelf[2],26.13,1.14]);
  const gap=(right.x-left.x)/2;
  const t=(x-left.x)/gap;
  const valid=t>-.49 && t<2.49 && Math.abs(y-left.y)<Math.max(33,gap*.38);
  return {t,slot:valid?Math.round(Math.max(0,t)):-1};
}
