// Local metres, in the same east / north frame as the Blender source.
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const bearing = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
export const turn = (a, b) => Math.atan2(Math.sin(b-a), Math.cos(b-a));
export function nearSpot(park, point) {
  let id = "", best = Infinity;
  for (const [key, [pos,,range]] of Object.entries(park.stops)) {
    const d = distance(pos, point);
    if (d < range && d < best) { id = key; best = d; }
  }
  if (distance(point, [-68,24]) < 5.9 && point[1] >= 20) return "house";
  if (distance(point, [-74,-12]) < 11.5) return "waltz";
  if (distance(point, [-54,-21]) < 6.6) return "top";
  if (point[0] >= -45 && point[0] < -23 && Math.abs(point[1]-15) < 3) return "bells";
  if (point[0]<-6 && point[0]>-82 && point[1]>30.4 && point[1]<48.3) return "slide";
  if (distance(point,park.wheel) < 13.8) return "wheel";
  if (park.seats.some(s => distance(point,s) < 3.8)) return "tree";
  return id;
}

// Straight segments and manual control use the same clearance. Only build
// the walk grid on demand, and simplify the result for smooth auto-walk.
export function trails({bounds:[west,south,east,north], blocks, circles}) {
  const margin = .37;
  const rectangles = blocks.map(([a,b,c,d]) => [a-margin,b-margin,c+margin,d+margin]);
  const disks = circles.map(([x,y,r]) => [x,y,(r+margin)**2]);
  const width = east - west + 1, height = north - south + 1;
  const cache = new Int8Array(width*height);
  // The park is static. A grid edge is shared by both directions and by
  // all later walks, even when the player changes the destination mid-way.
  const links = new Int8Array(width*height*2);
  const directions = [1,-1,width,-width];
  function free(x,y) {
    if (!(x >= west && x <= east && y >= south && y <= north)) return false;
    for (const r of rectangles) {
      if (x > r[0] && x < r[2] && y > r[1] && y < r[3]) return false;
    }
    for (const c of disks) {
      if ((x-c[0])**2 + (y-c[1])**2 < c[2]) return false;
    }
    return true;
  }
  function straight(a,b) {
    // Clip the entire segment against the expanded footprints. Sampling
    // only along the line can miss a corner between two sample points.
    const [x,y]=a, dx=b[0]-x,dy=b[1]-y;
    if (Math.min(x,b[0])<west || Math.max(x,b[0])>east ||
        Math.min(y,b[1])<south || Math.max(y,b[1])>north) return false;
    if (!dx && !dy) return free(x,y);
    const x0=Math.min(x,b[0]),x1=Math.max(x,b[0]),y0=Math.min(y,b[1]),y1=Math.max(y,b[1]);
    const length2=dx*dx+dy*dy;
    for (const r of rectangles) {
      if (x1<=r[0] || x0>=r[2] || y1<=r[1] || y0>=r[3])continue;
      if (!dx || !dy) return false;
      const u=(r[0]-x)/dx,v=(r[2]-x)/dx,p=(r[1]-y)/dy,q=(r[3]-y)/dy;
      if (Math.max(0,Math.min(u,v),Math.min(p,q)) < Math.min(1,Math.max(u,v),Math.max(p,q)))return false;
    }
    for (const c of disks) {
      const t=clamp(((c[0]-x)*dx+(c[1]-y)*dy)/length2,0,1);
      if ((x+dx*t-c[0])**2+(y+dy*t-c[1])**2<c[2])return false;
    }
    return true;
  }
  function cell(i) { return [i % width + west, Math.floor(i/width)+south]; }
  function index(x,y) { return Math.round(x)-west+(Math.round(y)-south)*width; }
  function open(i) {
    if (!cache[i]) cache[i] = free(...cell(i)) ? 1 : -1;
    return cache[i] === 1;
  }
  function linked(i,j) {
    const key=Math.min(i,j)*2+Number(Math.abs(i-j)===width);
    if (!links[key]) links[key]=straight(cell(i),cell(j))?1:-1;
    return links[key]===1;
  }
  function entrance(point) {
    const center = index(...point);
    let best = -1, d = Infinity;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
      const id = center + dx + dy*width;
      if (id < 0 || id >= cache.length || distance(cell(id),point) >= d) continue;
      if (open(id) && straight(cell(id),point)) { best = id; d = distance(cell(id),point); }
    }
    return best;
  }
  function route(start,finish) {
    if (!free(...start) || !free(...finish)) return [];
    if (straight(start,finish)) return [finish];
    const begin = entrance(start), end = entrance(finish);
    if (begin < 0 || end < 0) return [];
    const parent = new Int32Array(cache.length).fill(-1);
    const queue = new Int32Array(cache.length);
    queue[0] = begin;
    parent[begin] = begin;
    let read = 0, write = 1;
    while (read < write && parent[end] < 0) {
      const i = queue[read++];
      for (const step of directions) {
        const j = i + step;
        if (j < 0 || j >= cache.length || parent[j] >= 0) continue;
        if ((step === 1 && j%width === 0) || (step === -1 && i%width === 0)) continue;
        if (!open(j) || !linked(i,j)) continue;
        parent[j] = i;
        queue[write++] = j;
      }
    }
    if (parent[end] < 0) return [];
    const raw = [finish];
    for (let v = end; v !== begin; v = parent[v]) raw.push(cell(v));
    raw.push(cell(begin));
    const path = [];
    for (let i = raw.length - 1; i >= 0;) {
      while (i > 0 && straight(path.at(-1) || start,raw[i-1])) i--;
      path.push(raw[i--]);
    }
    return path;
  }
  function move(pos, dx, dy) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx,dy)*6));
    for (let i = 0; i < steps; i++) {
      if (straight(pos,[pos[0]+dx/steps,pos[1]])) pos[0] += dx/steps;
      if (straight(pos,[pos[0],pos[1]+dy/steps])) pos[1] += dy/steps;
    }
  }
  return {free, straight, route, move};
}
