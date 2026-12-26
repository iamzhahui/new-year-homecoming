// World and map share Blender's east / north metre coordinates. Only the
// renderer converts [east, north] to [east, height, -north].
export const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const bearing = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
export const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const lengthOf = (path) =>
  path.slice(1).reduce((total, p, i) => total + distance(path[i], p), 0);

export function headingStep(yaw, forward, right, metres) {
  const scale = metres / Math.max(1, Math.hypot(forward, right));
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return [(s * forward + c * right) * scale, (c * forward - s * right) * scale];
}

// Sui holds the paper knot just outside the extent of her sleeves.
export const tasselPos=[26.33,-.85,1.06];
export const TRAIL = [
  { id: "south", pos: [-18, -6.33], yaw: 0, face:"南面|South", name: "灯南·桃花|South · Peach" },
  { id: "west", pos: [-24.24, 0], yaw: 90, face:"西面|West", name: "灯西·年桔|West · Citrus" },
  { id: "north", pos: [-18, 6.33], yaw: 180, face:"北面|North", name: "灯北·木棉|North · Kapok" },
];

// The icon belongs on the stall itself. The walker stops one aisle away,
// so two facing stalls can be shown separately even on a narrow screen.
const fronts={
  westgate:[20.67,0],kumquat:[6.61,5.64],scroll:[6.61,-5.64],flower:[-.24,-5.64],
  crossing:[-18,0],tea:[.5,15.17],portrait:[-6.5,-9.09],home:[-47.43,0],
  bouquet:[-23.12,-16],blessing:[-23.12,16],orchid:[-3.39,-21],print:[-3.39,21],
};
export const mapAnchor=spot=>fronts[spot.id]??spot.pos;

// The stand positions also keep walking paths out of the shopkeepers.
// A fixed lens can be tested with the street actors removed for a portrait.
export const locals=[
  ["westgate",25.87,-1.56,0,1.04],["kumquat",4.92,3.21,1,1.02],["flower",1.45,-3.21,2,1.01],
  ["scroll",7.96,-3.23,3,1.04],["tea",1.83,13.56,4,.99],["portrait",-7.66,-9.1,5,1.01],
  ["crossing",-14.31,1.94,6,.91],["bouquet",-20.99,-17.69,7,1.03],["blessing",-20.99,14.31,8,.98],
  ["print",-5.06,22.34,9,1.04],["orchid",-5.06,-22.34,10,.98],["home",-44.27,-2.59,11,.98],
];

export function createNavigator(zone,{staff=true}={}) {
  const [left, bottom, right, top] = zone.bounds;
  const margin = .31;
  const blocks = zone.blocks.map(([x0, y0, x1, y1]) =>
    [x0 - margin, y0 - margin, x1 + margin, y1 + margin]);
  if(staff){
    for(const [,x,y,,size] of locals){
      const r=.67*size;
      blocks.push([x-r,y-r,x+r,y+r]);
    }
    const [x,y]=tasselPos;
    blocks.push([x-.33,y-.37,x+.33,y+.37]);
  }
  const inside = ([x, y]) => x > left && x < right && y > bottom && y < top;
  const free = (p) => inside(p) && !blocks.some(([x0, y0, x1, y1]) =>
    p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1);

  // Intersect the entire movement segment with every inflated obstacle.
  // Sampling the endpoints alone lets a fast walker cut a thin door jamb.
  function clear(a, b) {
    if (!inside(a) || !inside(b)) return false;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const loX = Math.min(a[0], b[0]), hiX = Math.max(a[0], b[0]);
    const loY = Math.min(a[1], b[1]), hiY = Math.max(a[1], b[1]);
    for (const rect of blocks) {
      if (loX > rect[2] || hiX < rect[0] || loY > rect[3] || hiY < rect[1]) continue;
      if (!dx || !dy) return false;
      const u = (rect[0] - a[0]) / dx, v = (rect[2] - a[0]) / dx;
      const w = (rect[1] - a[1]) / dy, h = (rect[3] - a[1]) / dy;
      if (Math.max(Math.min(u, v), Math.min(w, h)) <= Math.min(Math.max(u, v), Math.max(w, h)))
        return false;
    }
    return true;
  }

  function slide(a, [dx, dy]) {
    const both = [a[0] + dx, a[1] + dy];
    if (clear(a, both)) return both;
    const x = [both[0], a[1]], y = [a[0], both[1]];
    if (Math.abs(dy) > Math.abs(dx) && clear(a, y)) return y;
    return clear(a, x) ? x : clear(a, y) ? y : a;
  }

  // Rasterise the small, static town once. Edges are lazily checked once,
  // even for repeated visits to opposite ends of the market.
  const cell = .5, x0 = Math.ceil(left / cell), y0 = Math.ceil(bottom / cell);
  const width = Math.ceil(right / cell) - x0, height = Math.ceil(top / cell) - y0;
  const count = width * height, closed = new Uint8Array(count);
  const point = (i) => [(i % width + x0) * cell, (Math.floor(i / width) + y0) * cell];
  const index = (x, y) => y * width + x;
  const valid = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const graph = new Array(count);
  for (const [l, b, r, t] of blocks) {
    for (let y = Math.max(0, Math.ceil(b/cell) - y0); y <= Math.min(height-1, t/cell-y0); y++) {
      for (let x = Math.max(0, Math.ceil(l/cell) - x0); x <= Math.min(width-1, r/cell-x0); x++)
        closed[index(x,y)] = 1;
    }
  }
  function neighbours(i) {
    if (graph[i]) return graph[i];
    const list = [];
    const x = i % width, y = Math.floor(i/width);
    for (const [dx, dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const j = index(x + dx, y + dy);
      if (valid(x+dx, y+dy) && !closed[j] && clear(point(i),point(j))) list.push(j);
    }
    return graph[i] = list;
  }
  function connect(p) {
    const x = Math.round(p[0]/cell) - x0, y = Math.round(p[1]/cell) - y0;
    const list = [];
    for (let r = 0; r <= 2; r++) {
      for (let j=y-r; j<=y+r; j++) for (let i=x-r; i<=x+r; i++) {
        if (Math.max(Math.abs(i-x),Math.abs(j-y)) !== r || !valid(i,j)) continue;
        const k = index(i,j);
        if (!closed[k] && clear(p,point(k))) list.push(k);
      }
      if (list.length) break;
    }
    return list;
  }
  function route(start, end) {
    if (!free(start) || !free(end)) return null;
    if (clear(start, end)) return [start, end];
    const targets = new Set(connect(end));
    if (!targets.size) return null;
    const prev = new Int32Array(count).fill(-1), queue = new Int32Array(count);
    let tail = 0;
    for (const i of connect(start)) {
      queue[tail++] = i;
      prev[i] = -2;
    }
    for (let head = 0; head < tail; head++) {
      const i = queue[head];
      if (targets.has(i)) {
        const steps = [end];
        for (let j = i; j >= 0; j = prev[j]) steps.push(point(j));
        steps.push(start);
        // Pull the route taut through the aisle and through door openings.
        const path = [start];
        for (let k = steps.length-1; k > 0;) {
          let j = 0;
          while (j < k-1 && !clear(steps[k],steps[j])) j++;
          path.push(steps[j]);
          k = j;
        }
        return path;
      }
      for (const j of neighbours(i)) if (prev[j] === -1) {
        prev[j] = i;
        queue[tail++] = j;
      }
    }
    return null;
  }

  function nearest(p,yaw) {
    let best = null, score = Infinity;
    for (const spot of zone.spots) {
      const d = distance(p, spot.pos);
      if (d >= 2.25 || !clear(p,spot.pos)) continue;
      // Across the aisle, let a deliberate turn choose the opposite stall.
      const priority=d-(yaw==null?0:.66*Math.cos(yaw-bearing(p,mapAnchor(spot))));
      if (priority < score) {
        best = spot;
        score = priority;
      }
    }
    return best;
  }
  // A finger may land on a shop roof or the tree next to a path. Only
  // snap a short distance, and never turn the outside margin into a road.
  function landing(pos) {
    if(!inside(pos))return null;
    if(free(pos))return pos;
    for(let radius=.25;radius<=1.75;radius+=.25) {
      for(let i=0;i<16;i++) {
        const a=i*Math.PI/8;
        const q=[pos[0]+radius*Math.cos(a),pos[1]+radius*Math.sin(a)];
        if(free(q))return q;
      }
    }
    return null;
  }
  return { free, clear, route, nearest, slide, landing };
}
