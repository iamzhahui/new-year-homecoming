import * as T from "three";
import { readLit } from "./lantern-trail.mjs";

// Original paper patterns, expressed in metres. The radii run from the lower
// collar to the upper one. A shared brass handle and tassel identify the trail.
const crafts = {
  hangzhou:  { paper: 0xf37b87, trim: 0x24857a, motif: "lotus",   ribs: 8, half: .27, radii: [.14,.26,.33,.36,.36,.34,.29,.21,.14] },
  hongcun:   { paper: 0xf26443, trim: 0x326778, motif: "carp",    ribs: 6, half: .30, radii: [.14,.21,.28,.31,.32,.31,.28,.21,.14] },
  beijing:   { paper: 0xe5352b, trim: 0x2d5171, motif: "window",  ribs: 8, half: .29, radii: [.17,.28,.34,.37,.38,.37,.34,.28,.17] },
  hemu:      { paper: 0xe57836, trim: 0x215960, motif: "pine",    ribs: 6, half: .34, radii: [.14,.24,.28,.29,.29,.29,.28,.24,.14] },
  sanya:     { paper: 0x31b2bc, trim: 0xed6037, motif: "sail",    ribs: 6, half: .28, radii: [.15,.23,.31,.35,.35,.33,.29,.22,.15] },
  harbin:    { paper: 0x69bfee, trim: 0x465a9d, motif: "crystal", ribs: 6, half: .34, radii: [.12,.18,.24,.30,.36,.30,.24,.18,.12] },
  chaoyang:  { paper: 0xed4433, trim: 0x2f594b, motif: "batons",  ribs: 8, half: .27, radii: [.21,.28,.30,.31,.32,.31,.30,.28,.21] },
  chengdu:   { paper: 0xb45987, trim: 0x35576c, motif: "brocade", ribs: 8, half: .32, radii: [.14,.23,.28,.32,.33,.32,.28,.23,.14] },
  guangzhou: { paper: 0xf05835, trim: 0x397951, motif: "kapok",   ribs: 8, half: .28, radii: [.14,.22,.28,.32,.34,.35,.32,.24,.14] },
};
const gold = 0xf4ba50, brass = 0x984c23, ivory = 0xffe8a1, cord = 0xb72c22;
const tau = Math.PI * 2;
const radial = (a, y, r) => [Math.sin(a) * r, y, Math.cos(a) * r];

// Bake the small parts into a vertex-coloured mesh. No material groups,
// canvas textures, shadow casters or point lights per destination.
function surface() {
  const positions = [], colours = [];
  const colour = new T.Color();
  function face(a, b, c, paint) {
    positions.push(...a, ...b, ...c);
    colour.set(paint);
    for (let i = 0; i < 3; i++) colours.push(colour.r, colour.g, colour.b);
  }
  function quad(a, b, c, d, paint) {
    face(a,b,c,paint);
    face(c,d,a,paint);
  }
  function geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  return { face, quad, geometry };
}

// A small folded relief on alternate panels. The centre crease and the edges
// sit at different depths, so the gold picks up light as the viewer turns.
function medallion(frame, craft, angle, rows, low) {
  const { motif, trim, half, ribs } = craft;
  const radius = craft.radii[4] + .013;
  // Follow the faceted skin, including the sharply tapered ice lantern.
  // Project onto the chord between two adjacent silk vertices.
  function at(x,y,lift=0) {
    const delta = x/radius, step = tau/ribs/(low ? 2 : 4);
    const row = (y+half)/(2*half)*(rows.length-1);
    const j = Math.floor(row), fraction = row-j;
    const r = rows[j][1]*(1-fraction)+rows[j+1][1]*fraction;
    const neighbour = r + (low ? 0 : .013*Math.SQRT1_2);
    const t = Math.abs(delta);
    const depth = (r+.013)*neighbour*Math.sin(step) /
      (neighbour*Math.sin(step-t)+(r+.013)*Math.sin(t));
    return radial(angle+delta,y,depth+.015+lift);
  }
  const count = low ? 10 : 16;
  const ring = (i,rise,r) => at(Math.sin(i*tau/count)*r,Math.cos(i*tau/count)*r,rise);
  const middle = at(0,0,.007);
  for(let i=0;i<count;i++) {
    const a=ring(i,.004,.112), b=ring(i+1,.004,.112);
    frame.face(a,middle,b,trim);
    const outer=ring(i,.006,.123), next=ring(i+1,.006,.123);
    frame.quad(a,b,next,outer,i%2?gold:ivory);
    frame.quad(outer,next,ring(i+1,-.016,.123),ring(i,-.016,.123),brass);
  }
  function leaf(x,y,dx,dy,width,paint=gold) {
    const len = Math.hypot(dx,dy);
    const u = -dy * width / len, v = dx * width / len;
    const mx = x + dx * .55, my = y + dy * .55;
    const base = at(x,y,.013), tip = at(x+dx,y+dy,.016), fold = at(mx,my,.029);
    const left = at(mx+u,my+v,.012), right = at(mx-u,my-v,.012);
    frame.face(base,right,fold,paint);
    frame.face(fold,right,tip,paint);
    frame.face(base,fold,left,ivory);
    frame.face(fold,tip,left,ivory);
  }
  if (motif === "carp") {
    leaf(-.066,0,.142,.015,.055);
    leaf(-.039,0,-.069,.066,.022,trim);
    leaf(-.039,0,-.069,-.061,.022,trim);
    leaf(.034,.022,.015,-.012,.011,trim);
  } else if (motif === "sail") {
    frame.face(at(-.08,-.022,.019),at(-.01,-.022,.019),at(-.01,.102,.019),ivory);
    frame.face(at(.004,-.022,.019),at(.076,-.022,.019),at(.004,.071,.019),gold);
    leaf(-.105,-.042,.202,0,.023,trim);
    leaf(-.072,-.08,.126,.012,.009);
  } else if (motif === "pine") {
    leaf(0,-.105,0,.203,.012);
    for (const side of [-1,1]) for(let i=0;i<3;i++)
      leaf(0,.095-i*.049,side*(.046+.017*i),-.072,.017,trim);
  } else if (motif === "batons") {
    for (const side of [-1,1]) {
      leaf(-side*.069,-.082,side*.14,.164,.017);
      leaf(side*.068,.072,side*.021,.028,.018,trim);
    }
  } else if (motif === "window" || motif === "brocade") {
    const offset = motif === "window" ? Math.PI/4 : 0;
    for(let i=0;i<4;i++) {
      const a = offset + i*Math.PI/2;
      const x = .101*Math.cos(a), y = .101*Math.sin(a);
      leaf(x,y,-y-x,x-y,.014);
      leaf(0,0,x*.52,y*.52,.018,trim);
    }
  } else {
    const lotus = motif === "lotus", ice = motif === "crystal";
    const petals = ice ? 6 : 5;
    for(let i=0;i<petals;i++) {
      const a = lotus ? (i-2)*.66 : i*tau/petals;
      const x = Math.sin(a), y = Math.cos(a);
      leaf(0,lotus ? -.051 : 0,x*.099,y*.108,ice ? .012 : .027);
      if (ice) for (const s of [-1,1])
        leaf(x*.049,y*.049,.04*Math.sin(a+s*.77),.04*Math.cos(a+s*.77),.008,trim);
    }
    if(lotus) leaf(-.066,-.074,.132,0,.013,trim);
  }
}

function lanternGeometry(craft, low) {
  const frame = surface();
  const { half, radii, ribs, trim } = craft;
  const bands = low ? 4 : 8, sides = low ? 2 : 4;
  const rows = Array.from({length:bands+1},(_,i) => [half*(i*2/bands-1),radii[i*8/bands]]);
  const paper = new T.BufferGeometry(), positions = [], colours = [], triangles = [];
  const around = ribs*sides;
  // Fold the silk inward beneath each rib. The thinner centre transmits
  // more light than the seams. Shared vertices interpolate the gradation.
  for (let j=0;j<rows.length;j++) {
    const [y,r] = rows[j];
    for (let i=0;i<around;i++) {
      const bulge = Math.sin(Math.PI*(i%sides)/sides);
      const shade = (.54+.46*bulge)*(.55+.45*Math.sin(j*Math.PI/bands));
      positions.push(...radial(i*tau/around,y,r+.013*bulge));
      colours.push(shade,shade**1.22,shade**1.5);
      if(j===bands) continue;
      const p=j*around+i, q=j*around+(i+1)%around;
      triangles.push(p,q,q+around,p,q+around,p+around);
    }
  }
  paper.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  paper.setAttribute("color",new T.Float32BufferAttribute(colours,3));
  paper.setIndex(triangles);
  paper.computeBoundingSphere();

  for (let k=0;k<ribs;k++) {
    const a=k*tau/ribs;
    for(let j=0;j<bands;j++) {
      const [y,r]=rows[j], [y1,r1]=rows[j+1];
      const strip=(angle,h,radius) => radial(angle,h,radius+.005);
      frame.quad(strip(a-.024,y,r),strip(a+.024,y,r),strip(a+.024,y1,r1),strip(a-.024,y1,r1),gold);
    }
    if(k%2===0) medallion(frame,craft,a+Math.PI/ribs,rows,low);
  }
  // Turned collars with contrasting enamel, loop, bead and silk fringe.
  function lathe(points, count=ribs) {
    for (let j=1;j<points.length;j++) {
      const [y,r]=points[j-1], [h,s,paint]=points[j];
      for(let k=0;k<count;k++) {
        const a=k*tau/count,b=(k+1)*tau/count;
        if(r) frame.face(radial(a,y,r),radial(b,y,r),radial(b,h,s),paint);
        if(s) frame.face(radial(b,h,s),radial(a,h,s),radial(a,y,r),paint);
      }
    }
  }
  for (const side of [-1,1]) {
    const end = half*side, r=radii[side<0 ? 0 : 8];
    const cap = [[end-side*.015,r+.037],[end+side*.008,r+.036,gold],
      [end+side*.015,r*.91,brass],[end+side*.045,r*.91,trim],
      [end+side*.051,r,ivory],[end+side*.064,r,gold],[end+side*.087,0,brass]];
    // Lower cap is wound inside-out and shaded on its reverse side.
    lathe(cap,low ? ribs : ribs*2);
  }
  const arc = low ? 9 : 16, wire = low ? 3 : 6;
  function loop(i,j) {
    const a=i*Math.PI/arc, b=j*tau/wire, r=.081+.01*Math.cos(b);
    return [Math.cos(a)*r,half+.077+Math.sin(a)*r,.01*Math.sin(b)];
  }
  for(let i=0;i<arc;i++) for(let j=0;j<wire;j++)
    frame.quad(loop(i,j),loop(i+1,j),loop(i+1,j+1),loop(i,j+1),gold);
  lathe([[-half-.479,0],[-half-.475,.057,brass],[-half-.237,.032,cord],
    [-half-.219,.036,gold],[-half-.193,.012,cord],[-half-.147,.054,trim],
    [-half-.109,.021,ivory],[-half-.079,.016,cord]]);
  if (!low) for(let i=0;i<ribs;i++) {
    const a=i*tau/ribs;
    frame.quad(radial(a-.046,-half-.48,.059),radial(a+.046,-half-.48,.059),
      radial(a+.046,-half-.236,.034),radial(a-.046,-half-.236,.034),i%2 ? gold : 0xf75327);
  }
  return { frame:frame.geometry(), paper };
}

// A depth-tested, camera-facing falloff for lit lamps, using vertex alpha.
// This does not require bloom, an extra render target, or any image asset.
function glowGeometry() {
  const geometry = new T.CircleGeometry(.8,20);
  const colours = [1,.49,.09,.63];
  for (let i=1;i<geometry.attributes.position.count;i++) colours.push(1,.24,.01,0);
  geometry.setAttribute("color",new T.Float32BufferAttribute(colours,4));
  return geometry;
}

// The engines pass their current map, without importing the other eight
// cities into the scene bundle. Each row is [id, east, floor, south, size].
// Keep the small indoor lights below ceilings, above a standing character.
export function lanternAnchors(city, data) {
  switch (city) {
    case "hangzhou":
      return data.stops.map((p,i) =>
        [String(i), p[0], data.height(p), p[1], i === 10 || i === 11 ? .74 : 1.1]);
    case "beijing":
      return Object.values(data.sites).map(({id,at}) =>
        [id, at[0], data.height(at), at[1], data.roomAt(at) ? .64 : 1]);
    case "hemu":
      return data.places.map(({id,pos:[x,z]}) => [id, x, data.ground(x,z), z, 1.09]);
    case "sanya":
      return data.STOPS.filter(p => data.REGIONS[p.region].scene === data.name)
        .map(({id,x,z}) => [id, x, data.floorAt(data.name,x,z), z, id === "supper" ? .68 : 1]);
    // The following maps store north, not Three.js Z.
    case "hongcun":
      return Object.values(data.byId).map(({id,x,y,indoor}) =>
        [id, x, data.heightAt(x,y), -y, indoor ? .65 : 1]);
    case "harbin":
      return Object.entries(data.plan.stops).map(([id,[[x,y]]]) => [id,x,0,-y,1.16]);
    case "chaoyang":
      return Object.values(data.area.stops).map(({id,pos:[x,y]}) =>
        [id, x, 0, -y, ["tea","drum","card","gong"].includes(id) ? .64 : 1]);
    case "chengdu":
      return data.zone.spots.filter(p => data.byId[p.id]).map(({id,pos:[x,y]}) =>
        [id, x, data.standingHeight(data.zone,x,y), -y, data.zone.id === "main" ? .81 : 1]);
    case "guangzhou":
      return data.zone.spots.map(({id,pos:[x,y]}) =>
        [id, x, data.eyeHeight([x,y])-1.59, -y, Math.abs(y)>10 || x< -40 ? .68 : .95]);
  }
  throw new Error("Unknown lantern city: " + city);
}

export function lanternModels(root, city, data, low=false) {
  const anchors = lanternAnchors(city,data);
  const craft = crafts[city];
  const geometry = lanternGeometry(craft,low);
  function batch(name,shape,material) {
    const mesh = new T.InstancedMesh(shape,material,anchors.length);
    mesh.name = "trail-"+name;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // The visible subset changes as the camera travels. Do not reuse the
    // bounding sphere Three computes for the first set of instances.
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    root.add(mesh);
    return mesh;
  }
  const frame = batch("brass",geometry.frame,new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide,emissive:0x5c2509,
  }));
  const paper = batch("silk",geometry.paper,new T.MeshBasicMaterial({vertexColors:true}));
  const glow = batch("light",glowGeometry(),new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  }));
  const silk = new T.Color(craft.paper), lit = new T.Color(0xffc642).multiplyScalar(1.27);
  const transform = new T.Object3D();
  const points = anchors.map(([id,x,y,z,size=1],i)=>({
    id:String(id), x, y:y+2.09+.84*size, z, size, phase:i*2.4,
  }));
  const far = low ? 38 : 58;
  let onLights;
  function listen() {
    const completed = readLit(city);
    for(const p of points) p.lit = completed.has(p.id);
    onLights = ({detail}) => {
      if(detail?.city!==city) return;
      const stop = points.find(p=>p.id===String(detail.stopId));
      if(stop) stop.lit = true;
    };
    window.addEventListener("nyh-lantern-lit",onLights);
  }
  paper.addEventListener("dispose",()=>{
    if(onLights) window.removeEventListener("nyh-lantern-lit",onLights);
    onLights = null;
  });

  return function update(camera, seconds, night, enabled=true) {
    // Context restoration can retain the scene after disposing GPU buffers.
    if(!onLights) listen();
    let count=0, lights=0;
    frame.material.emissiveIntensity = .13+.58*night;
    paper.material.color.setScalar(.83+.24*night);
    glow.material.opacity = .52+.48*night;
    if(enabled) for(const p of points) {
      const dx = p.x-camera.position.x, dy = p.y-camera.position.y, dz = p.z-camera.position.z;
      const d = Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(d<1.38 || d>far) continue;
      const size = p.size*T.MathUtils.smoothstep(d,1.38,2.85)*(1-T.MathUtils.smoothstep(d,far-10,far));
      if(size<.01) continue;
      const t = seconds*1.25+p.phase;
      transform.position.set(p.x,p.y+Math.sin(t)*.045,p.z);
      transform.rotation.set(0,p.phase+.16*Math.sin(t*.55),.035*Math.sin(t));
      transform.scale.setScalar(size);
      transform.updateMatrix();
      frame.setMatrixAt(count,transform.matrix);
      paper.setMatrixAt(count,transform.matrix);
      paper.setColorAt(count,p.lit ? lit : silk);
      count++;
      if(p.lit) {
        transform.quaternion.copy(camera.quaternion);
        transform.updateMatrix();
        glow.setMatrixAt(lights++,transform.matrix);
      }
    }
    frame.visible = paper.visible = count>0;
    glow.visible = lights>0;
    frame.count = paper.count = count;
    glow.count = lights;
    if(count) {
      frame.instanceMatrix.needsUpdate = paper.instanceMatrix.needsUpdate = true;
      paper.instanceColor.needsUpdate = true;
    }
    if(lights) glow.instanceMatrix.needsUpdate = true;
  };
}
