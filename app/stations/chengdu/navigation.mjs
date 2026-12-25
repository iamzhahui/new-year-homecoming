import { clamp,smooth } from "./daylight.mjs";
export const degree=Math.PI/180;
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const bearing=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1])/degree;
export const delta=(a,b)=>((b-a)%360+540)%360-180;
export const toward=(a,b,amount)=>a+delta(a,b)*amount;
// Include shoulders and the space swept by a walking arm.
const radius=.38;
export const actorYaw=(dx,dn)=>Math.atan2(dx,-dn); // model faces +Z, north is −Z

// Step centres describe the line of travel of the hips. Keep the exact
// discontinuous surface for markers and the feet, never for the torso.
export function strideHeight(zone,x,n){
  if(zone.id!=="garden")return standingHeight(zone,x,n);
  if(!onStairs(x,n))return standingHeight(zone,x,n);
  const halfStep=7.5/48;
  return bankHeight(x,Math.sign(n)*(Math.abs(n)+halfStep));
}
export function onStairs(x,n){
  return ((x>=.677&&x<=3.336)||(x>=24.9&&x<=27.609))&&Math.abs(n)>10.32-7.5/48&&Math.abs(n)<17.82;
}

// Pre-lift a shoe near a vertical edge instead of snapping the joint by
// a whole riser. On descent this lowers the heel after it clears the edge.
export function bootSupport(zone,x,n){
  const tread=standingHeight(zone,x,n);
  if(zone.id!=="garden"||!onStairs(x,n))return tread;
  const ahead=standingHeight(zone,x,n+Math.sign(n)*.128);
  const progress=(Math.abs(n)-10.32)/.3125;
  const remaining=(Math.ceil(progress)-progress)*.3125;
  return tread+(ahead-tread)*(1-smooth(.018,.128,remaining));
}

// Metres in the garden mesh. A true step tread is used for footprints
// and ground markers. The lens travels on the continuous pitch line.
export function bankHeight(x,n,steps=false){
  const north=Math.abs(n);
  const base=x>=24.887?.72:0;
  if(x<.677||x>27.609||north<10.32||north>20.61)return base;
  if(x>3.336&&x<24.9)return north>=17.645?4.16:0;
  const progress=clamp((north-10.32)/7.5);
  const rise=steps?Math.ceil(progress*24)/24:progress;
  return base+rise*(4.16-base);
}

export function standingHeight(zone,x,n){
  if(zone.id==="garden")return x< -3.25&&Math.abs(n)<3.72?.062:bankHeight(x,n,true);
  if(zone.id!=="main")return 0;
  if(n>20&&Math.abs(Math.abs(x)-4.774)<3.82)return .055;
  return Math.abs(x)>4.69&&n<2.55?.062:0;
}

// Project a tap onto the first surface hit by the ray. A single y=0 plane
// would put the cursor well beyond the steps when pointing downhill.
export function touchGround(zone,origin,dir){
  const x=d=>origin.x+dir.x*d,n=d=>-origin.z-dir.z*d;
  const height=d=>origin.y+dir.y*d-bankHeight(x(d),n(d));
  for(let t=.085;t<=20.1;t+=.085){
    if(height(t)>0)continue;
    let lo=t-.085,hi=t;
    for(let i=0;i<9;i++){
      const mid=(lo+hi)/2;
      if(height(mid)>0)lo=mid;else hi=mid;
    }
    const goal=[x(hi),n(hi)];
    if(clear(zone,...goal))return goal;
    return null;
  }
  return null;
}

export function clear(zone,x,y){
  const [l,b,r,t]=zone.bounds;
  if(!(x>l&&x<r&&y>b&&y<t))return false;
  for(const [x0,y0,x1,y1] of zone.blocks){
    if(x>x0-radius&&x<x1+radius&&y>y0-radius&&y<y1+radius)return false;
  }
  return true;
}

// Clip a segment against each obstacle dilated by the walker's radius.
// This is continuous, even if a slow frame spans a thin post or wall.
export function visible(zone,start,end) {
  const [x,y]=start,dx=end[0]-x,dy=end[1]-y;
  for(const [x0,y0,x1,y1] of zone.blocks) {
    const l=x0-radius,r=x1+radius,b=y0-radius,t=y1+radius;
    if((x<=l&&end[0]<=l)||(x>=r&&end[0]>=r)||(y<=b&&end[1]<=b)||(y>=t&&end[1]>=t))continue;
    const xIn=dx?(dx>0?l-x:r-x)/dx:0,xOut=dx?(dx>0?r-x:l-x)/dx:1;
    const yIn=dy?(dy>0?b-y:t-y)/dy:0,yOut=dy?(dy>0?t-y:b-y)/dy:1;
    if(Math.max(0,xIn,yIn)<Math.min(1,xOut,yOut))return false;
  }
  return true;
}

export function slide(zone,from,dx,dy){
  const v=[...from];
  const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/.098);
  for(let i=0;i<n;i++){
    if(clear(zone,v[0]+dx/n,v[1]))v[0]+=dx/n;
    if(clear(zone,v[0],v[1]+dy/n))v[1]+=dy/n;
  }
  return v;
}

const networks=new WeakMap();
function graph(zone){
  if(networks.has(zone))return networks.get(zone);
  const nodes=[];
  for(const [l,b,r,t] of zone.blocks){
    const offset=radius+.055;
    for(const x of [l-offset,r+offset])for(const y of [b-offset,t+offset]){
      if(clear(zone,x,y))nodes.push([x,y]);
    }
  }
  const edges=nodes.map(()=>[]);
  for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
    if(!visible(zone,nodes[i],nodes[j]))continue;
    const cost=distance(nodes[i],nodes[j]);
    edges[i].push([j,cost]);
    edges[j].push([i,cost]);
  }
  const g={nodes,edges};
  networks.set(zone,g);
  return g;
}

// Shortest clear polyline around the actual shop tables and screens.
// A destination is a place to stand. It never collects a souvenir.
export function planWalk(zone,from,to){
  if(!clear(zone,...from)||!clear(zone,...to))return [];
  if(visible(zone,from,to))return [to];
  const {nodes,edges}=graph(zone);
  const cost=nodes.map(p=>visible(zone,from,p)?distance(from,p):Infinity);
  const closed=new Set(),prev=nodes.map(()=>-1);
  let best=Infinity,last=-1;
  while(closed.size<nodes.length){
    let q=-1,d=best;
    for(let i=0;i<cost.length;i++)if(cost[i]<d&&!closed.has(i)){q=i;d=cost[i];}
    if(q===-1)break;
    closed.add(q);
    const total=d+distance(nodes[q],to);
    if(total<best&&visible(zone,nodes[q],to)){best=total;last=q;}
    for(const [k,w] of edges[q])if(d+w<cost[k]){cost[k]=d+w;prev[k]=q;}
  }
  if(last===-1)return [];
  const steps=[to];
  while(last!==-1){steps.unshift(nodes[last]);last=prev[last];}
  return steps;
}

// Route along the centre of the two spans. A raw shortest path would
// hug the parapet and turn sharply around the carved terminal posts.
function crossGarden(zone,from,dest){
  const eastward=from[0]<3.3&&dest[0]>24.98;
  if(!eastward&&!(from[0]>24.98&&dest[0]<3.3))return;
  const options=[];
  for(const s of [-1,1]){
    const arc=[[2.015,10.01],[2.015,17.962],[2.162,18.535],[2.601,18.983],
      [3.241,19.14],[25.007,19.14],[25.62,18.983],[26.072,18.535],
      [26.22,17.962],[26.22,10.01]].map(([x,y])=>[x,y*s]);
    if(!eastward)arc.reverse();
    if(s*from[1]>10.01)arc.shift();
    // Guide the entire 3.56 m camera boom off the stairs before aiming
    // toward the teahouse. Turning at the last riser hits the parapet.
    const landing=arc.at(-1);
    landing[1]=s*clamp(s*dest[1],6.47,10.01);
    const start=planWalk(zone,from,arc[0]);
    const end=planWalk(zone,arc.at(-1),dest);
    const path=[...start,...arc.slice(1),...end];
    if(!start.length||!end.length||path.some((p,i)=>!clear(zone,...p)||!visible(zone,i?path[i-1]:from,p)))continue;
    options.push({path,cost:lengthOf([from,...path])});
  }
  return options.sort((a,b)=>a.cost-b.cost)[0]?.path;
}

// Approaching from the theatre, guide visitors down the red wall rather than
// skipping it via the backstage shortcut. Both exits stay open to free walking.
export function guidedWalk(zone,from,stop){
  if(zone.id==="garden")return crossGarden(zone,from,stop.pos)||planWalk(zone,from,stop.pos);
  if(zone.id!=="main"||stop.id!=="pitch"||from[1]>8.5||from[0]< -10.29){
    return planWalk(zone,from,stop.pos);
  }
  const gate=[-9.472,4.817];
  const path=planWalk(zone,from,gate);
  if(!path.length)return planWalk(zone,from,stop.pos);
  for(let i=0;i<=9;i++){
    const angle=i*Math.PI/18;
    path.push([-17.4-5.6*Math.sin(angle),10.4-5.6*Math.cos(angle)]);
  }
  path.push([-22.935,13.075],[-22.617,14.335]);
  const tail=planWalk(zone,path.at(-1),stop.pos);
  if(!tail.length||path.some((p,i)=>!clear(zone,...p)||!visible(zone,i?path[i-1]:from,p))){
    return planWalk(zone,from,stop.pos);
  }
  return [...path,...tail];
}

export function floorGoal(zone,from,target){
  const [l,b,r,t]=zone.bounds;
  const goal=[clamp(target[0],l+.12,r-.12),clamp(target[1],b+.12,t-.12)];
  if(clear(zone,...goal))return goal;
  const n=Math.ceil(distance(goal,from)*10);
  for(let i=1;i<n;i++){
    const q=goal.map((v,j)=>v+(from[j]-v)*i/n);
    if(clear(zone,...q))return q;
  }
  return from;
}
export function nearSpot(zone,points,pos){
  let nearest=null,range=Infinity;
  for(const p of points){
    const dist=distance(p.pos,pos);
    if(dist>p.r||dist>=range||!visible(zone,pos,p.pos))continue;
    nearest=p;range=dist;
  }
  return nearest;
}
export function along(path,travel){
  let remaining=travel;
  for(let i=1;i<path.length;i++){
    const d=distance(path[i-1],path[i]);
    if(d>remaining)return path[i-1].map((v,j)=>v+(path[i][j]-v)*remaining/d);
    remaining-=d;
  }
  return path.at(-1);
}
export const lengthOf=path=>path.slice(1).reduce((v,p,i)=>v+distance(path[i],p),0);

export const lookouts={
  "4":{pose:[-2.38,-7,-90,1.72,-6,32],target:[-6.95,-7,1.216],zoom:[19,54]},
  stars:{pose:[2.429,13,90,1.72,2,32],target:[7.122,13.159,1.954],zoom:[19,54]},
  tower:{pose:[8.85,6.97,-104,16.34,-36,66],targets:[[0,-17.55,3.5],[0,17.55,3.5]],zoom:[36,77]},
};

// Rise just outside the woven cage. Let the eye clear the treetops
// before looking down, so the boardwalk remains a point of reference.
export const liftDuration=2.94;
export function towerView(seconds){
  const rise=smooth(0,liftDuration,seconds);
  const pan=smooth(.41,liftDuration,seconds);
  const from=[8.65,6.97,-91,2.47,1,65];
  return lookouts.tower.pose.map((v,i)=>from[i]+(v-from[i])*(i===2||i===4?pan:rise));
}

export function cameraError(pose,target){
  const [x,y,yaw,h,pitch]=pose;
  const aim=Math.atan2(target[2]-h,distance([x,y],target))/degree;
  return [delta(yaw,bearing(pose,target)),aim-pitch];
}

export function canSnap(pose,id,index=0){
  const config=lookouts[id];
  const [dx,dy]=cameraError(pose,config.target||config.targets[index]);
  const tower=id==="tower";
  return {dx,dy,centered:Math.abs(dx)<(tower?7:3.66)&&Math.abs(dy)<(tower?6:3.88),
    zoomed:tower||pose[5]<=36,wide:tower||pose[5]>=24};
}


// A retracting camera boom. The full eye-to-traveller segment must stay
// clear, even when the eye itself has swept past a very narrow pillar.
export function followView(zone,eye,previous=Infinity,dt=1){
  const [x,n,yaw,h,pitch,fov]=eye;
  const pan=yaw*degree;
  const elevation=clamp(17.5-.71*pitch,-10,62)*degree;
  const reach=3.56*Math.cos(elevation);
  const at=d=>[x-d*Math.sin(pan),n-d*Math.cos(pan)];
  const fits=d=>{
    const q=at(d);
    return clear(zone,...q)&&visible(zone,eye,q);
  };
  let range=reach;
  if(!fits(range)){
    let lo=0,hi=range;
    for(let i=0;i<10;i++){
      const mid=(lo+hi)/2;
      if(fits(mid))lo=mid;
      else hi=mid;
    }
    range=lo;
  }
  // Retract immediately. Ease back out only after clearing a door.
  if(previous<range)range-=(range-previous)*Math.exp(-8.32*dt);
  const blend=smooth(.19,1.74,range);
  const point=at(range*blend);
  const ceiling=zone.id==="main"&&Math.abs(point[0])>3.45||zone.id==="garden"&&point[0]<-3.1?2.42:4.79;
  let raised=Math.min(ceiling,1.31+range*Math.tan(elevation));
  if(zone.id==="garden"){
    const slope=bankHeight(...point)-bankHeight(x,n);
    // Keep the traveller in frame during a descent and never let the
    // camera pass through the next riser while looking back uphill.
    raised=Math.max(raised+slope*.384,slope+1.09);
  }
  const tilt=Math.atan2(1.31-raised,range)/degree+6.52+Math.max(0,pitch-38)*.91;
  return {range,visible:range>1.24,
    view:[...point,yaw,h+(raised-h)*blend,pitch+(tilt-pitch)*blend,fov]};
}
