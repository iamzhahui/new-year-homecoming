import * as T from "three";

// Build articulated toys, flowers and crockery from batches of coloured
// triangles. One draw per moving joint instead of one per button or petal.
const yAxis = new T.Vector3(0,1,0);
const unit = new Map();
const white = new T.Color();
const orient = (x,y,z) => new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const vec = v => new T.Vector3(...v);
function shape(id,build) {
  if(!unit.has(id))unit.set(id,build());
  return unit.get(id);
}
export function clay() {
  const points=[],normals=[],colors=[],indices=[];
  const p = new T.Vector3(), n = new T.Vector3(), m = new T.Matrix4(), normal = new T.Matrix3();
  function add(geometry,color,at,scale,rotation) {
    const index=points.length/3;
    m.compose(vec(at),Array.isArray(rotation)?orient(...rotation):rotation,vec(scale));
    normal.getNormalMatrix(m);
    const a = geometry.getAttribute("position"), b=geometry.getAttribute("normal");
    const c=white.set(color);
    for(let j=0;j<a.count;j++){
      p.fromBufferAttribute(a,j).applyMatrix4(m);
      n.fromBufferAttribute(b,j).applyNormalMatrix(normal);
      points.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
      const soft = .86+.14*Math.max(-1,Math.min(1,a.getY(j)));
      colors.push(c.r*soft,c.g*soft,c.b*soft);
    }
    if (geometry.index)for(const j of geometry.index.array)indices.push(index+j);
    else for(let j=0;j<a.count;j++)indices.push(index+j);
  }
  function ball(c,at,size,rot=[0,0,0],res=10) {
    const g=shape("s"+res,()=>new T.SphereGeometry(1,res,Math.max(4,Math.floor(res*.65))));
    add(g,c,at,Array.isArray(size)?size:[size,size,size],rot);
  }
  function tube(c,a,b,r,r2=r,res=8) {
    const start=vec(a),d=vec(b).sub(start);
    const h=d.length(),tip=Math.round(r2/r*100)/100;
    const g=shape("c"+res+"."+tip,()=>new T.CylinderGeometry(tip,1,1,res));
    add(g,c,start.addScaledVector(d,.5).toArray(),[r,h,r],new T.Quaternion().setFromUnitVectors(yAxis,d.normalize()));
  }
  function box(c,at,size,rot=[0,0,0]) {
    add(shape("box",()=>new T.BoxGeometry(1,1,1)),c,at,size,rot);
  }
  function arc(c,points,r,res=5) {
    for(let i=1;i<points.length;i++)tube(c,points[i-1],points[i],r,r,res);
  }
  function lathe(c,at,rings,depth=1,res=18) {
    const g=new T.LatheGeometry(rings.map(([r,y])=>new T.Vector2(r,y)),res);
    add(g,c,at,[1,1,depth],[0,0,0]);
    g.dispose();
  }
  function mesh(parent,at=[0,0,0]) {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
    geometry.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
    geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    const o = new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    o.position.set(...at);
    o.receiveShadow=true;
    parent.add(o);
    return o;
  }
  return {ball,tube,box,lathe,arc,mesh};
}

export function softDisc(size=64,falloff=1.5) {
  const n=size,pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
    const d=Math.hypot((x+.5)*2/n-1,(y+.5)*2/n-1);
    pixels.set([255,255,255,Math.round(Math.pow(Math.max(0,1-d*d),falloff)*255)],(x+y*n)*4);
  }
  const texture=new T.DataTexture(pixels,n,n);
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
  return texture;
}
