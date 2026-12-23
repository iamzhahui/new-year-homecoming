import {bridge, channels, slabs} from "./village.mjs";

// A ribbon of reflected light follows the *same* cut as the water in the
// walkable world. Chainage is measured along the centreline, in metres.
export const watercourse=[[0,10],...channels[1].slice(1),[-10,bridge.center],[1.5,bridge.center]];
const length=[0];
for(let i=1;i<watercourse.length;i++){
  const [x,y]=watercourse[i], [a,b]=watercourse[i-1];
  length.push(length[i-1]+Math.hypot(a-x,b-y));
}
export const finishLine=length.at(-1);
export const flowers=[2.6,5,11.78,16.88,23,25.38,32.85,38.02,44.51,47.73,52.57,58.69,63.6,68.5,72,76.7];
export const prize=8;
export const stretches=[
  [0,"月沼|Moon Pond"],[5,"出水口|Outlet"],[10,"春联铺后巷|Couplet Lane"],
  [27,"水圳窄巷|Water Lane"],[39,"天井人家|Skywell Inn"],
  [46,"枕水门前|Riverside"],[57,"南湖|South Lake"],[78,"画桥下|Under the arch"],
];

export function laneAt(s) {
  const i=length.findIndex((v,k)=>k>0&&v>=s);
  const k=i<0?length.length-1:i;
  const t=(s-length[k-1])/(length[k]-length[k-1]);
  const [x,y]=watercourse[k-1], [u,v]=watercourse[k];
  return [x+(u-x)*t,y+(v-y)*t];
}
export function courseAt(s,side=0,span=.43){
  const [p,q]=laneAt(s), [a,b]=laneAt(s-span), [h,k]=laneAt(s+span);
  const d=Math.hypot(h-a,k-b), dx=(h-a)/d, dy=(k-b)/d;
  const broad=Math.min(1,Math.max(0,4.7-s,(s-57)*.55));
  const shift=side*(.238+.31*broad);
  const x=p*.56+(a+h)*.22+dy*shift, y=q*.56+(b+k)*.22-dx*shift;
  const covered=slabs.some(([u,v,w,l])=>Math.abs(u-x)<w*.5&&Math.abs(v-y)<l*.5);
  return {x,y,dx,dy,broad,covered};
}
export function newTrip(gentle=false,seed=0) {
  const lanes=[-1,1,1,-1,1,-1,-1,1,-1,1,1,-1,1,1,-1,1];
  return {
    s:0,side:0,aim:0,next:0,score:0,gentle,paused:false,waiting:false,
    lanes:lanes.map((_,i)=>lanes[(i+seed)%lanes.length]*(seed%2?-1:1)),
  };
}
export function steer(trip,side) {
  if(!trip||trip.paused||Math.abs(side)!==1)return;
  trip.aim=side;
  if(trip.waiting)trip.waiting=false;
}
export function flow(trip,dt) {
  if(trip.paused||trip.s>=finishLine)return;
  const next=flowers[trip.next];
  if(!trip.waiting){
    const speed=trip.gentle?1.53:trip.s<6?1.65:trip.s>57?2.77:2.08;
    const step=Math.min(.125,dt)*speed;
    if(trip.gentle&&trip.s<next-.96&&trip.s+step>=next-.96){
      trip.waiting=true;
      trip.s=next-.96;
    }else trip.s=Math.min(finishLine,trip.s+step);
  }
  trip.side+=(trip.aim-trip.side)*(1-Math.exp(-dt*10));
  if(trip.s>=next){
    const hit=trip.side*trip.lanes[trip.next]>.47;
    if(hit)trip.score++;
    trip.next++;
    return hit?"hit":"miss";
  }
  if(trip.s===finishLine)return "finish";
}
export function scoreboard(trip){
  return {
    progress:Math.floor(100*trip.s/finishLine),score:trip.score,next:trip.next,
    turn:trip.lanes[trip.next],approach:flowers[trip.next]-trip.s<3.1,
    stretch:stretches.findLast(([from])=>trip.s>=from)[1],
    paused:trip.paused,waiting:trip.waiting,aim:trip.aim,gentle:trip.gentle,
  };
}
