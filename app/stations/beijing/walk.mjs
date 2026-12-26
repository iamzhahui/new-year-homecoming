import { clamp, distance, inside, limits, obstacles, overhead, onBridge, water } from "./plan.mjs";

import { neighbours } from "./neighbours.mjs";
const bodies=neighbours.map(({at,scale})=>({at,w:.31*scale,d:.31*scale,h:scale*1.88,c:1,s:0,person:true}));
export const clearance=.39;

// Broad phase for continuous movement and the follow camera.
const buckets=new Map(), bin=(x,z)=>Math.floor(x/5)+Math.floor(z/5)*1000;
for(const o of [...obstacles,...overhead,...bodies]) {
  const [x,z]=o.at, r=Math.hypot(o.w,o.d)+1;
  for(let a=Math.floor((x-r)/5);a<=Math.floor((x+r)/5);a++) {
    for(let b=Math.floor((z-r)/5);b<=Math.floor((z+r)/5);b++) {
      const k=a+b*1000;
      if(!buckets.has(k)) buckets.set(k,[]);
      buckets.get(k).push(o);
    }
  }
}
export function hit([x,z],radius=clearance,elevation=0,ignorePeople=false) {
  for(const o of buckets.get(bin(x,z))||[]) {
    if(o.h+radius<elevation || (o.bottom!=null && elevation+radius<o.bottom) || (o.person&&ignorePeople)) continue;
    const dx=x-o.at[0],dz=z-o.at[1];
    if(Math.abs(o.c*dx-o.s*dz)<o.w+radius && Math.abs(o.s*dx+o.c*dz)<o.d+radius) return true;
  }
  return false;
}
// Sight lines pass over worktops but never through a shop wall or a gatepost.
export function sight(a,b) {
  const n=Math.ceil(distance(a,b)/.13);
  for(let i=1;i<n;i++){
    const f=i/n;
    if(hit([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],.03,1.405,true))return false;
  }
  return true;
}
const [left,top,right,bottom]=limits;
const edges=water.map(([x,z],i)=>{
  const [u,v]=water[(i+1)%water.length],dx=u-x,dz=v-z;
  return {x,z,dx,dz,denom:dx*dx+dz*dz};
});
function bank([x,z],radius) {
  for(const e of edges) {
    const u=x-e.x, v=z-e.z;
    const t=clamp((u*e.dx+v*e.dz)/e.denom,0,1);
    if((u-e.dx*t)**2+(v-e.dz*t)**2<radius*radius) return true;
  }
  return false;
}
export function free(pos,r=clearance) {
  const [x,z]=pos;
  if(x<left || z<top || x>right || z>bottom || hit(pos,r)) return false;
  if(z<-25 || x>44 || onBridge(pos,r))return true;
  return !inside(pos,water) && !bank(pos,r+.24);
}

export function move(pos,dx,dz) {
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));
  dx/=n; dz/=n;
  for(let i=0;i<n;i++){
    const [x,z]=pos;
    if(free([x+dx,z+dz]))pos=[x+dx,z+dz];
    else if(free([x+dx,z]) && dx)pos=[x+dx,z];
    else if(free([x,z+dz]) && dz)pos=[x,z+dz];
    else break;
  }
  return pos;
}

const pitch=.5, cols=(right-left)/pitch+1, rows=(bottom-top)/pitch+1;
const size=cols*rows, grid=new Int8Array(size);
const xy=i=>[left+(i%cols)*pitch, top+Math.floor(i/cols)*pitch];
const key=([x,z])=>Math.round((x-left)/pitch)+Math.round((z-top)/pitch)*cols;
function open(i) {
  if(i<0 || i>=size)return false;
  if(!grid[i])grid[i]=free(xy(i),clearance+.018)?1:-1;
  return grid[i]===1;
}
export function clearLine(a,b) {
  const n=Math.max(1,Math.ceil(distance(a,b)/.16));
  for(let i=1;i<=n;i++) {
    if(!free([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n],clearance)) return false;
  }
  return true;
}
function snap(pos) {
  const mid=key(pos);
  for(let r=0;r<5;r++){
    for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++){
      const next=mid+i+cols*j;
      if(open(next) && clearLine(pos,xy(next)))return next;
    }
  }
  return -1;
}

// A* on a cached 50 cm grid. Final segments are checked at walking resolution.
export function route(from,to) {
  if(!free(to))return null;
  if(clearLine(from,to))return [to];
  const start=snap(from), end=snap(to);
  if(start<0 || end<0)return null;
  const cost=new Float64Array(size).fill(Infinity),prev=new Int32Array(size).fill(-1);
  const visited=new Uint8Array(size),heap=[];
  function push(k,h) {
    let i=heap.length;
    while(i>0 && heap[(i-1)>>1].h>h) {
      heap[i]=heap[(i-1)>>1];i=(i-1)>>1;
    }
    heap[i]={k,h};
  }
  function pop() {
    const item=heap[0],tail=heap.pop();
    if(heap.length) {
      let i=0;
      while(i*2+1<heap.length) {
        let j=i*2+1;
        if(j+1<heap.length && heap[j+1].h<heap[j].h)j++;
        if(heap[j].h>=tail.h)break;
        heap[i]=heap[j]; i=j;
      }
      heap[i]=tail;
    }
    return item.k;
  }
  cost[start]=0;
  push(start,0);
  while(heap.length) {
    const u=pop();
    if(visited[u])continue;
    if(u===end) {
      const path=[to];
      for(let p=end;p!==-1;p=prev[p])path.push(xy(p));
      const waypoints=[];
      let current=from;
      for(let i=path.length-1;i>=0;) {
        while(i>0 && clearLine(current,path[i-1]))i--;
        current=path[i--];waypoints.push(current);
      }
      return waypoints;
    }
    visited[u]=1;
    for(const b of [-cols,0,cols]) for(const a of [-1,0,1]) {
      const v=u+a+b;
      if(visited[v] || (a<0 && u%cols===0) || (a>0 && u%cols===cols-1) || !open(v))continue;
      const g=cost[u]+(a && b?Math.SQRT2:1);
      if(cost[v]<=g || (a && b && (!open(u+a) || !open(u+b))))continue;
      if(!clearLine(xy(u),xy(v)))continue;
      cost[v]=g;prev[v]=u;
      push(v,g+Math.hypot(v%cols-end%cols,Math.floor(v/cols)-Math.floor(end/cols)));
    }
  }
  return null;
}
