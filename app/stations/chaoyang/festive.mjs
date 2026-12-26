import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { drawLantern } from "./paint.mjs";
import { lanternOrder } from "./errand.mjs";
import { rack } from "./district.mjs";

// A small street counter under the existing 红桃粿 sign in the Blender street.
// Bake the wood, cane, fruit and cakes into one static draw call.
export function counter(scene) {
  const parts = [];
  function add(g, col, x,y,z,w,h,d,turn=0) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.scale(w,h,d); geo.rotateY(turn); geo.translate(x,y,z);
    geo.deleteAttribute("uv");
    const values = new Float32Array(geo.attributes.position.count*3);
    const c = new T.Color(col);
    for (let i=0;i<values.length;i+=3) c.toArray(values,i);
    geo.setAttribute("color",new T.BufferAttribute(values,3));
    parts.push(geo);
  }
  const bar = (...a) => add(new T.BoxGeometry(),...a);
  const bun = (...a) => add(new T.SphereGeometry(1,12,8),...a);
  const rim = (x,y,z,r,col) => add(new T.TorusGeometry(r,.011,5,30).rotateX(Math.PI/2),col,x,y,z,1,1,1);
  const timber=0x792e25, red=0xb52c21, gold=0xf9bb51;
  bar(0x863426,0,.437,0,2.98,.85,.77);
  bar(0x472524,0,.917,0,3.08,.12,.87);
  bar(0x165657,0,.646,.409,2.86,.518,.029);
  for (const y of [.4,.809,.852]) bar(gold,0,y,.429,2.82,.019,.016);
  for (const s of [-1,1]) {
    bar(timber,1.426*s,1.681,-.315,.082,3.346,.089);
    bar(gold,1.426*s,1.91,-.315,.096,.046,.098);
    for (let i=0;i<6;i++) bar(gold,s*(.49+i*.15),.608,.43,.044,.132-i*.012,.022);
  }
  bar(0x782120,0,3.311,-.18,3.28,.093,1.03);
  for (let i=-6;i<=6;i++) {
    const color=i%2 ? 0xdd492e : red;
    bar(color,i*.246,3.198,.296,.246,.24,.086);
    bun(color,i*.246,3.075,.296,.124,.106,.044);
    bar(gold,i*.246,3.07,.34,.073,.019,.009);
  }
  for(let j=-1;j<=1;j++){
    const x=.922*j, z=.002, layers = j===-1?2:1;
    for(let k=0;k<layers;k++){
      const h=1.06+.15*k;
      add(new T.CylinderGeometry(.36,.348,.151,32),0xd38a43,x,h,z,1,1,1);
      for (const dy of [-.07,.04,.07]) rim(x,h+dy,z,.36,dy>.05?0xffc968:0x8a4019);
      for(let i=0;i<22;i++){
        const a=i*Math.PI/11;
        bar(0xebaf5c,x+.354*Math.sin(a),h,z+.354*Math.cos(a),.023,.122,.011,a);
      }
    }
    const h=1.067+.15*(layers-1);
    add(new T.CylinderGeometry(.343,.343,.023,28),0x406441,x,h+.074,z,1,1,1);
    for (let i=0;i<5;i++){
      const a=i*2*Math.PI/5+.83;
      const dx=x+Math.sin(a)*.196,dz=z+Math.cos(a)*.196;
      if(j===1) {
        bun(0xfd8722,dx,h+.167,dz,.107,.089,.107);
        bun(0x467c3c,dx+.04,h+.253,dz,.067,.014,.026,a);
      } else {
        const pink=i%2?0xff908a:0xeb726e;
        bun(pink,dx,h+.128,dz,.094,.044,.107,a);
        for(const s of [-1,1]) bun(pink,dx+s*.037,h+.138,dz+.023,.061,.037,.063);
        bun(0xfac2a5,dx,h+.174,dz,.028,.008,.029);
      }
    }
  }
  // Lacquered diamond plaque.
  add(new T.BoxGeometry().rotateZ(Math.PI/4),gold,0,.629,.447,.282,.282,.022);
  add(new T.BoxGeometry().rotateZ(Math.PI/4),red,0,.629,.462,.234,.234,.016);
  for (let i=0;i<5;i++) bun(gold,.051*Math.sin(i*1.2566),.63+.051*Math.cos(i*1.2566),.481,.033,.035,.01);
  const geo=mergeGeometries(parts);
  parts.forEach(g=>g.dispose());
  const stand=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true, emissive:0x341305,emissiveIntensity:.33}));
  stand.position.set(-9.085,0,-16.8);
  stand.rotation.y=Math.PI/2;
  scene.add(stand);
}

function makeLantern(id) {
  const g = new T.Group();
  const cloth = new T.MeshStandardMaterial({color:0xe73e17,emissive:0xe6270a,emissiveIntensity:.28,roughness:.78});
  const gilt = new T.MeshBasicMaterial({color:0xffc25f});
  const wood = new T.MeshLambertMaterial({color:0x813825});
  function add(geo, mat, x,y,z) {
    const piece = new T.Mesh(geo,mat); piece.position.set(x,y,z);
    g.add(piece); return piece;
  }
  const globe = add(new T.SphereGeometry(.494,32,22),cloth,0,0,0);
  globe.scale.set(1,1.14,.89);
  const hoop = new T.TorusGeometry(.497,.006,4,42);
  for (let i=0;i<6;i++) {
    const bar=add(hoop,gilt,0,0,0);
    bar.scale.y=1.14; bar.rotation.y=Math.PI/6*i;
  }
  for (const d of [-1,1]) {
    add(new T.CylinderGeometry(.242,.242,.098,20),wood,0,d*.534,0);
    add(new T.CylinderGeometry(.258,.258,.037,20),gilt,0,d*.511,0);
    add(new T.CylinderGeometry(.229,.229,.022,20),gilt,0,d*.593,0);
  }
  add(new T.CylinderGeometry(.009,.011,8.2,6),gilt,0,4.64,0);
  add(new T.CylinderGeometry(.028,.074,.264,10),cloth,0,-.794,0);
  add(new T.SphereGeometry(.066,10,7),gilt,0,-.642,0);
  const canvas = document.createElement("canvas");
  canvas.width=canvas.height=192;
  const ctx=canvas.getContext("2d");
  let gate=-1;
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  add(new T.CircleGeometry(.274,36),new T.MeshBasicMaterial({map}),0,0,.48);
  add(new T.TorusGeometry(.281,.016,8,30),wood,0,0,.48);
  add(new T.TorusGeometry(.307,.01,8,30),gilt,0,0,.48);
  function paintGate(n) {
    if (n===gate) return;
    gate=n;
    ctx.save();
    ctx.fillStyle="#ffdfa2";ctx.fillRect(0,0,192,192);
    ctx.translate(96,96);ctx.scale(3,3);
    drawLantern(ctx,n,id);
    ctx.restore();
    map.needsUpdate=true;
  }
  return { root:g,cloth,paintGate };
}

// Suspended above the actual road, with the same centre projection as the
// accessible hit targets. No bitmap of a street is moved behind the puzzle.
export function lanterns(scene) {
  const lamps=[0,1,2].map(makeLantern);
  const group=new T.Group();
  lamps.forEach(l=>group.add(l.root));
  group.visible=false;scene.add(group);
  return function update(cam,show,reduced) {
    group.visible=show?.id==="lights" && !show.travel;
    if (!group.visible) return;
    const depth=4.32;
    const halfHeight=depth*Math.tan(cam.fov*Math.PI/360);
    const scale=Math.min(.33*halfHeight,.419*halfHeight*cam.aspect);
    group.position.copy(cam.position);
    group.quaternion.copy(cam.quaternion);
    group.translateZ(-depth);group.translateY(halfHeight*.105);
    lanternOrder(show.seed,show.gate).forEach((id,i)=>{
      const {root,cloth,paintGate}=lamps[id];
      paintGate(show.gate);
      const lit=show.lit===i;
      root.position.set((i-1)*.54*halfHeight*cam.aspect,0,0);
      root.scale.setScalar(scale*(lit ? 1.075 : 1));
      root.rotation.y=Math.atan2(-root.position.x,depth);
      root.rotation.z=reduced ? 0 : Math.sin(i*1.8+show.elapsed*1.9)*.035;
      cloth.emissiveIntensity=lit?1.35:.36;
    });
  };
}

// The original Blender instruments stay in place. The beater pivots at its
// handle towards one brass boss, then rebounds while the halo fades.
export function gongStriker(scene) {
  const carrier=new T.Group();
  const stick=new T.Group();
  const handle=new T.Mesh(new T.CylinderGeometry(.034,.051,.95,12),new T.MeshLambertMaterial({color:0xf6a04f}));
  const felt=new T.Mesh(new T.SphereGeometry(.143,16,12),new T.MeshLambertMaterial({
    color:0xd72b19,emissive:0x651305
  }));
  const gilt=new T.MeshBasicMaterial({color:0xffd060});
  const collar=new T.Mesh(new T.CylinderGeometry(.071,.06,.1,10),gilt);
  collar.position.y=.835;
  handle.position.y=.475;
  felt.position.y=.998;
  stick.add(handle,collar,felt);
  const rim=new T.Mesh(new T.RingGeometry(.932,1,52),
    new T.MeshBasicMaterial({color:0xffdf79,transparent:true,depthWrite:false}));
  rim.rotation.y=Math.PI/2;
  carrier.add(rim,stick);carrier.visible=false;
  scene.add(carrier);
  return (show,reduced)=>{
    const hit=show?.id==="echo" && show.impact;
    const t=hit ? (performance.now()-hit.time)/612 : 1;
    carrier.visible=t<1;
    if (!carrier.visible) return;
    const g=rack[hit.index];
    carrier.position.set(g.x+.04,g.h,-g.y);
    rim.scale.setScalar((reduced ? .965 : .45+.64*Math.sqrt(t))*g.radius);
    rim.material.opacity=reduced ? .94 : Math.min(1,1.85*(1-t));
    stick.visible=!reduced;
    if (reduced) return;
    const recoil=Math.sin(Math.min(1,t*1.8)*Math.PI);
    stick.rotation.set(.31,-.1,.52-.47*recoil+.36*t);
    stick.position.set(.62,-.79,-.36);
    // Let the handle disappear below the camera once the hit has registered.
    stick.position.y-=Math.pow(t,3)*4.2;
  };
}
