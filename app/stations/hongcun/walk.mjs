import {
  bounds, rooms, homes, trees, furniture, stands, world,
  lake, pond, channels, ditch, slabs, bridge, heightAt, room, places,
} from "./village.mjs";

export const distance = (a,b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const border = 0.3;
const [west, south, east, north] = bounds;
const contains = ([l,b,r,t], x,y, pad=0) => x>=l-pad && x<=r+pad && y>=b-pad && y<=t+pad;
function footprint(r, u,v,w,d) {
  const [x,y] = world(r,u-w/2,v-d/2), [xx,yy] = world(r,u+w/2,v+d/2);
  return [Math.min(x,xx),Math.min(y,yy),Math.max(x,xx),Math.max(y,yy)];
}

// Collide with the walls, not the building's bounding box. Leave the centre
// portals open. Rails keep the player from stepping off the upper gallery.
const walls = homes.map(h=>h.slice(0,4));
for (const r of rooms) {
  const w=r.w/2, d=r.d;
  for (const s of [-1,1]) {
    walls.push(footprint(r,s*w,d/2,.3,d));
    for (const edge of [0,d]) {
      if (edge && !r.through) continue;
      walls.push(footprint(r,s*(w+1.29)/2,edge,w-1.29,.34));
    }
  }
  if (!r.through) walls.push(footprint(r,0,d,r.w,.32));
  if (r.loft) {
    walls.push(footprint(r,w-2.1,(d-1)/2,.13,d-3));
    const start=r.galleryMin;
    walls.push(footprint(r,(start+w-2.1)/2,d-2,w-2.1-start,.14));
    if(start>-w)walls.push(footprint(r,start,d-1,.14,2));
  }
}
export const solids = [
  ...walls, ...furniture.map(([id,...shape]) => footprint(room(id),...shape)),
  ...stands.map(([x,y])=>[x-1,y-1.48,x+1,y+1.48]),
  ...trees.map(([x,y,s])=>[x-.28*s,y-.28*s,x+.28*s,y+.28*s]),
];
const rivers = channels.flatMap(path=>path.slice(1).map(([x,y],i)=>{
  const [a,b]=path[i];
  return [Math.min(x,a)-ditch/2,Math.min(y,b)-ditch/2,Math.max(x,a)+ditch/2,Math.max(y,b)+ditch/2];
}));
export const channelRects = rivers;
const crossings = slabs.map(([x,y,w,d])=>[x-w/2,y-d/2,x+w/2,y+d/2]);

// Limit repeated queries to the few objects in the same 4 m square.
function spatialIndex(rects,pad) {
  const buckets=new Map();
  for(const rect of rects){
    const [left,bottom,right,top]=rect;
    for(let y=Math.floor((bottom-pad)/4);y<=Math.floor((top+pad)/4);y++){
      for(let x=Math.floor((left-pad)/4);x<=Math.floor((right+pad)/4);x++){
        const k=x+64*y;
        if(!buckets.has(k)) buckets.set(k,[]);
        buckets.get(k).push(rect);
      }
    }
  }
  return (x,y)=>{
    const candidates=buckets.get(Math.floor(x/4)+64*Math.floor(y/4));
    if(candidates) for(const b of candidates) if(contains(b,x,y,pad)) return true;
    return false;
  };
}
const obstacle=spatialIndex(solids,border), stream=spatialIndex(rivers,.13);
const crossing=spatialIndex(crossings,-.16);
export const wallAt=spatialIndex(walls,.27);
// In the lanes an upper-storey eave may project a metre beyond its wall.
export const belowEaves=spatialIndex(walls,.92);
function inWaterShape(poly,x,y) {
  let odd=false;
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [ax,ay]=poly[j], [bx,by]=poly[i], dx=bx-ax, dy=by-ay;
    if ((ay>y)!==(by>y) && x < ax+dx*(y-ay)/dy) odd=!odd;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    if ((x-ax-t*dx)**2+(y-ay-t*dy)**2 < .22**2) return true;
  }
  return odd;
}
export function onLand(x,y) {
  if (y < -22.75 && Math.abs(x-bridge.x)<bridge.width/2-.36) return true;
  if (y<-22.75 && inWaterShape(lake,x,y)) return false;
  if (y>4.7 && y<19.3 && inWaterShape(pond,x,y)) return false;
  return !stream(x,y) || crossing(x,y);
}
export function free(x,y) {
  return x>west && x<east && y>south && y<north &&
    !obstacle(x,y) && onLand(x,y);
}

export function nearby(x,y) {
  return places.find(p => Math.hypot(x-p.x,y-p.y)<(p.id==="market"?3.2:2.05) &&
    Math.abs(heightAt(x,y)-heightAt(p.x,p.y))<1.25 &&
    clear([x,y],[p.x,p.y]));
}
// Clip the whole segment. Even a very short diagonal through a slab corner
// counts as water. A fixed interval sampler can miss that gap at normal speed.
function clip(x,y,dx,dy,rect,pad) {
  const l=rect[0]-pad,b=rect[1]-pad,r=rect[2]+pad,t=rect[3]+pad;
  if((x<l&&x+dx<l)||(x>r&&x+dx>r)||(y<b&&y+dy<b)||(y>t&&y+dy>t))return null;
  let lo=0,hi=1;
  if(dx){
    const a=(l-x)/dx,c=(r-x)/dx;
    lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));
  }
  if(dy){
    const a=(b-y)/dy,c=(t-y)/dy;
    lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));
  }
  return lo<=hi?[lo,hi]:null;
}
function closeToEdge(ax,ay,bx,by,x,y){
  const dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
  return (x-ax-t*dx)**2+(y-ay-t*dy)**2<.22**2;
}
function crossesBank(poly,x,y,xx,yy){
  const dx=xx-x,dy=yy-y;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[j],[u,v]=poly[i];
    const det=dx*(v-b)-dy*(u-a);
    if(det){
      const k=((a-x)*(v-b)-(b-y)*(u-a))/det;
      const s=((a-x)*dy-(b-y)*dx)/det;
      if(k>=0&&k<=1&&s>=0&&s<=1)return true;
    }
    if(closeToEdge(x,y,xx,yy,a,b)||closeToEdge(a,b,u,v,x,y)||closeToEdge(a,b,u,v,xx,yy))return true;
  }
  return false;
}
const deck=[bridge.x-bridge.width/2+.36,south,bridge.x+bridge.width/2-.36,-22.75];
export function clear([x,y],[xx,yy]) {
  if(!free(x,y)||!free(xx,yy))return false;
  const dx=xx-x,dy=yy-y;
  if(!dx&&!dy)return true;
  // Adjacent axis-aligned cells are 50 cm apart. All solid barriers are
  // wider with the clearance included, so the endpoints suffice for them.
  if(dx&&dy||Math.abs(dx+dy)>.5){
    for(const solid of solids)if(clip(x,y,dx,dy,solid,border))return false;
  }
  for(const river of rivers){
    const w=clip(x,y,dx,dy,river,.13);
    if(!w)continue;
    if(!crossings.some(slab=>contains(slab,x+dx*w[0],y+dy*w[0],-.16)&&
      contains(slab,x+dx*w[1],y+dy*w[1],-.16)))return false;
  }
  if(Math.max(y,yy)>4.7&&Math.min(y,yy)<19.3&&crossesBank(pond,x,y,xx,yy))return false;
  if(Math.min(y,yy)<-22.75){
    const part=clip(x,y,dx,dy,deck,0);
    if(!part)return !crossesBank(lake,x,y,xx,yy);
    if(part[0]>0&&crossesBank(lake,x,y,x+dx*part[0],y+dy*part[0]))return false;
    if(part[1]<1&&crossesBank(lake,x+dx*part[1],y+dy*part[1],xx,yy))return false;
  }
  return true;
}

// Resolve motion in short steps even when a tab has been in the background.
// Sliding along an edge feels much better than hitting an invisible stop.
export function move([x,y],dx,dy) {
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.12));
  for(let i=0;i<n;i++){
    if(free(x+dx/n,y)) x+=dx/n;
    if(free(x,y+dy/n)) y+=dy/n;
  }
  return [x,y];
}

const stride=(east-west)*2+1, count=stride*((north-south)*2+1);
const point=i=>[west+(i%stride)/2,south+Math.floor(i/stride)/2];
const walkable=new Int8Array(count);
const edges=new Int8Array(2*count);
const navigable=i=>{
  if(!walkable[i]) walkable[i]=free(...point(i))?1:-1;
  return walkable[i]>0;
};
function anchor(p) {
  const cell=Math.round((p[0]-west)*2)+stride*Math.round((p[1]-south)*2);
  let best=-1, dist=Infinity;
  for(let x=-1;x<=1;x++) for(let y=-1;y<=1;y++) {
    const k=cell+x+y*stride;
    if(k<0||k>=count||!navigable(k)) continue;
    const q=point(k), d=distance(p,q);
    if(d<dist && clear(p,q)) {best=k;dist=d;}
  }
  return best;
}
export function route(start,end) {
  if(!free(...start)||!free(...end)) return null;
  if(clear(start,end)) return [end];
  const first=anchor(start), last=anchor(end);
  if(first<0||last<0) return null;
  const prev=new Int32Array(count).fill(-1);
  prev[first]=first;
  const queue=[first];
  for(let j=0;j<queue.length && prev[last]===-1;j++) {
    const a=queue[j];
    for(const b of [a-1,a+1,a-stride,a+stride]){
      if(prev[b]!==-1 || !navigable(b)) continue;
      // A narrow corner of the curved bank can graze two valid grid cells.
      const k=Math.min(a,b)+(Math.abs(a-b)===1?0:count);
      if(!edges[k]) edges[k]=clear(point(a),point(b))?1:-1;
      if(edges[k]<0) continue;
      prev[b]=a;
      queue.push(b);
    }
  }
  if(prev[last]===-1) return null;
  const back=[end];
  for(let i=last;i!==first;i=prev[i]) back.push(point(i));
  back.push(point(first));
  // Keep a turn only where the character cannot see around an obstruction.
  const result=[];
  let from=start;
  for (let i=back.length-1;i>=0;){
    let next=i;
    // Look far ahead first on long straight lanes, then refine at a corner.
    while(next>8 && clear(from,back[next-8])) next-=8;
    while(next>0 && clear(from,back[next-1])) next--;
    from=back[next];
    if(!result.length||distance(result.at(-1),from)>.001) result.push(from);
    i=next-1;
  }
  return result;
}
export function itinerary(start, waypoints) {
  let here=start;
  const path=[];
  for(const end of waypoints) {
    const part=route(here,end);
    if(!part) return null;
    path.push(...part);
    here=end;
  }
  return path;
}
