import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp,smooth } from "./daylight.mjs";
import { blooms,bloomById,cinnabar } from "./blooms.mjs";
import { masks } from "./opera.mjs";
import { randomSeed } from "./environment.mjs";

const {sin,cos,PI}=Math;
const skin = new Set(["Coat","Skirt","Skin","Cotton","Fur","Silk","Wood","Ink","Pearl","Stone","Tile","Brass","Paper","Light","Leaf","China"]);
const parentOf={eyes:"head",lids:"head",smile:"head",shinL:"legL",shinR:"legR",wristL:"armL",wristR:"armR",palmL:"wristL",palmR:"wristR",fan:"palmR",bamboo:"armR"};

// The panels are original stylised motifs. No actual troupe's stage mask or
// specific character is reproduced. UVs wrap a convex facial shell.
export function maskArt(index){
  const canvas=document.createElement("canvas");
  canvas.width=512;canvas.height=544;
  const c=canvas.getContext("2d");
  const m=masks[index%masks.length],dark="#150f1c",paper="#fff3cc",gold="#ffbc42";
  c.fillStyle=m.color;c.fillRect(0,0,512,544);
  c.lineJoin="round";c.lineCap="round";
  function path(d,fill,stroke,w=4){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p);}
  }
  function dot(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }
  c.translate(256,0);
  for(const side of [1,-1]) {
    c.save();c.scale(side,1);
    path("M3 190 Q31 90 102 44 Q164 6 229 19 Q155 38 124 101 Q64 110 3 190Z",dark,gold);
    path("M27 145 Q98 68 158 43 Q103 104 27 145Z",paper);
    path("M41 254 C52 162 144 165 221 90 Q218 144 177 200 Q235 174 245 154 Q233 260 156 292 C120 319 54 276 41 254Z",dark,paper,7);
    path("M45 256 Q98 211 165 218 Q154 259 106 270 Q66 278 45 256Z",paper,gold,4);
    dot(101,247,21,dark);dot(94,239,6,"white");
    path("M33 252 Q62 183 118 173 Q165 154 184 135 Q146 197 97 201 Q55 216 33 252Z",m.accent);
    if(index%2===0){
      path("M213 259 C130 353 92 273 71 335 Q62 375 109 368 Q164 315 190 343 C246 377 152 440 112 463 Q134 419 129 393 Q83 434 61 390 Q31 344 66 302 Q85 285 118 292 Q166 304 213 259Z",dark,gold,5);
      path("M135 365 Q203 311 177 385 Q154 417 135 427 Q166 377 135 365Z",paper);
      dot(92,335,16,paper);dot(92,335,8,m.accent);
    }else{
      path("M73 290 C124 308 189 308 221 249 Q202 336 121 374 Q181 352 207 331 Q164 456 59 481 Q136 411 69 347 Q104 336 73 290Z",paper,gold,6);
      path("M112 321 Q165 332 199 285 Q162 345 112 357Z",dark);
      path("M100 381 Q156 384 172 369 L100 446 Q137 403 100 381Z",dark);
    }
    path("M0 178 Q18 220 28 281 C49 313 60 340 36 350 L0 326Z",m.accent,paper);
    path("M5 350 Q24 320 44 346 Q21 355 5 350Z",dark);
    path("M5 457 Q55 451 91 424 Q71 510 9 516Z",dark,gold,4);
    path("M5 476 Q34 459 63 455 L4 502Z",paper);
    c.restore();
  }
  path("M-81 393 Q-41 397 -18 380 L0 390 L18 380 Q41 398 81 393 Q41 440 0 433 Q-41 440 -81 393Z","#92162a",dark,7);
  path("M-54 401 Q0 406 54 401 Q0 420 -54 401Z",paper);
  if(index===0||index===3)path("M0 148 Q-62 106 0 26 Q62 106 0 148Z",paper,gold,5);
  else path("M0 150 L-51 67 L0 93 L51 67Z",m.accent,paper,6);
  dot(0,107,15,dark);dot(0,107,8,gold);
  return canvas;
}

function faceShell(textures){
  const verts=[],uv=[],idx=[],n=34;
  const rows=[[.004,.061,.128],[.037,.128,.166],[.106,.173,.186],[.165,.183,.188],[.245,.188,.171],[.303,.176,.154]];
  for(let i=0;i<rows.length;i++){
    const [h,w,d]=rows[i];
    for(let j=0;j<=n;j++){
      const u=j/n,t=(u-.5)*2.885;
      verts.push(w*sin(t),h,.036+d*cos(t)+.017*Math.exp(-t*t*68-i*.121));
      uv.push(u,h/.303);
      const a=i*(n+1)+j;
      if(i&&j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  const maps=textures||masks.map((_,i)=>{
    const tex=new T.CanvasTexture(maskArt(i));
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    return tex;
  });
  const mat=new T.MeshStandardMaterial({map:maps[0],roughness:.44,side:T.DoubleSide,
    emissive:0xffffff,emissiveMap:maps[0],emissiveIntensity:.27});
  const mesh=new T.Mesh(geo,mat);
  return {mesh,maps,set(i){
    mesh.visible=i>=0;
    if(mesh.visible)mat.map=mat.emissiveMap=maps[i%maps.length];
  },dispose(){if(!textures)maps.forEach(t=>t.dispose());}};
}

// Same rig, different winter clothes. Only an explicitly marked panel receives
// dye. Hair, jewellery, silk borders and the original skin colours stay intact.
const coats=[0x973138,0x33405b,0x76507e,0x21635c,0x9d552a,0x625982,0x463638,0xc35438];
const originals={Bai:0x594139,Yu:0xbb2720,Mei:0x247f79,Shu:0x33465d};
function dyed(part,who,variant){
  if(!variant||!part.patches.length||!originals[who])return part.geometry;
  const base=new T.Color(originals[who]),tint=new T.Color(coats[(variant-1)%coats.length]);
  const g=part.geometry.clone(),col=g.attributes.color,c=new T.Color();
  for(const [start,end] of part.patches)for(let i=start;i<end;i++){
    c.fromBufferAttribute(col,i);
    const brightness=(c.r+c.g+c.b)/(base.r+base.g+base.b);
    col.setXYZ(i,Math.min(1,tint.r*brightness),Math.min(1,tint.g*brightness),Math.min(1,tint.b*brightness));
  }
  return g;
}

// Area-weighted sampling on the actual fur meshes. The tufts are attached to
// the corresponding bone so the silhouette follows every nod and breath.
function softCoat(mesh,density,random){
  const geometry=mesh.geometry;
  const {position,normal,color}=geometry.attributes;
  const index=geometry.index.array;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),p=new T.Vector3(),n=new T.Vector3();
  const s=new T.Vector3(),axis=new T.Vector3(),tone=new T.Color(),raw=new T.Color();
  const vertex=[],rgba=[],normals=[];
  for(let i=0;i<index.length;i+=3){
    const ia=index[i],ib=index[i+1],ic=index[i+2];
    a.fromBufferAttribute(position,ia);b.fromBufferAttribute(position,ib);c.fromBufferAttribute(position,ic);
    const size=s.crossVectors(b.sub(a),c.sub(a)).length()*.5;
    const count=Math.floor(size*density+random());
    for(let j=0;j<count;j++){
      const r=Math.sqrt(random()),u=r*random(),v=r-u,w=1-r;
      p.copy(a).addScaledVector(b,u).addScaledVector(c,v);
      n.fromBufferAttribute(normal,ia).multiplyScalar(w);
      n.addScaledVector(s.fromBufferAttribute(normal,ib),u).addScaledVector(s.fromBufferAttribute(normal,ic),v).normalize();
      tone.fromBufferAttribute(color,ia).multiplyScalar(w);
      tone.add(raw.fromBufferAttribute(color,ib).multiplyScalar(u)).add(raw.fromBufferAttribute(color,ic).multiplyScalar(v));
      const light=tone.r>.19;
      const length=(.0123+.013*random())*(light?1:.8);
      const width=.0017+random()*.0018;
      axis.set(random()-.5,random()-.5,random()-.5);
      s.crossVectors(n,axis).normalize().multiplyScalar(width);
      const gain=.76+random()*.36;
      // The roots are embedded in the underlying surface, tips comb downward.
      p.addScaledVector(n,-.0016);
      vertex.push(p.x+s.x,p.y+s.y,p.z+s.z,p.x-s.x,p.y-s.y,p.z-s.z);
      p.addScaledVector(n,length*.661).addScaledVector(axis,.0071);
      vertex.push(p.x,p.y-length*.483,p.z);
      for(let k=0;k<3;k++){
        const f=gain*(k===2?1.28:.87);
        rgba.push(Math.min(255,255*tone.r*f),Math.min(255,255*tone.g*f),Math.min(255,255*tone.b*f));
        normals.push(n.x,n.y,n.z);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(vertex,3));
  g.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
  g.setAttribute("color",new T.Uint8BufferAttribute(rgba,3,true));
  return g;
}

// Bake each resident's rigid sections into a single skinned draw. The Blender
// pivots become real bones. Each vertex follows exactly one bone, including
// the eyelids and the panda bag; no CPU geometry rewrites on each step.
function bindCoat(who,variant,root,joints,parts){
  const sections=[],bones=Object.values(joints),fabric=[];
  let offset=0;
  for(const [index,[name,part]] of Object.entries(parts).entries()){
    const dyedGeo=dyed(part,who,variant);
    const geo=dyedGeo===part.geometry?dyedGeo.clone():dyedGeo;
    const pivot=new T.Vector3().subVectors(part.origin,parts.body.origin);
    geo.translate(pivot.x,pivot.y,pivot.z);
    const count=geo.attributes.position.count;
    const ids=new Uint8Array(count*4),weights=new Uint8Array(count*4);
    for(let v=0;v<count;v++){ids[4*v]=index;weights[4*v]=255;}
    geo.setAttribute("skinIndex",new T.Uint8BufferAttribute(ids,4));
    geo.setAttribute("skinWeight",new T.Uint8BufferAttribute(weights,4,true));
    if(who==="Lan"){
      for(const [start,end,key] of part.patches)fabric.push([start+offset,end+offset,key]);
    }
    offset+=count;
    sections.push(geo);
    joints[name].name=who+"_"+name;
  }
  const geometry=mergeGeometries(sections);
  for(const g of sections)g.dispose();
  const mesh=new T.SkinnedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true}));
  mesh.name=who+"_costume__Cotton";
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.341);
  root.add(mesh);
  root.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(bones));
  if(who!=="Lan")return;
  // The authored panels preserve the trim and per-vertex shadow gradients.
  const colour=geometry.attributes.color,original=colour.clone(),tone=new T.Color();
  const base={cloth:new T.Color(cinnabar.cloth),skirt:new T.Color(cinnabar.skirt)};
  let current=cinnabar.id;
  return style=>{
    if(current===style.id)return;
    const tint={cloth:new T.Color(style.cloth),skirt:new T.Color(style.skirt)};
    for(const [start,end,key] of fabric){
      const {r,g,b}=tint[key];
      for(let i=start;i<end;i++){
        tone.fromBufferAttribute(original,i);
        const shade=tone.r/base[key].r;
        if(style===cinnabar)colour.setXYZ(i,tone.r,tone.g,tone.b);
        else colour.setXYZ(i,Math.min(r*shade,1),Math.min(g*shade,1),Math.min(b*shade,1));
      }
    }
    colour.needsUpdate=true;
    current=style.id;
  };
}

export function marionettes(library,env,zone,low) {
  const source=new Map(),rigs=[],faceMaps=[];
  const groups=new Map(),random=randomSeed(2206);
  library.traverse(o=>{
    if(!o.isMesh)return;
    const [joint,mat]=o.name.split("__");
    if(!skin.has(mat))return;
    if(!groups.has(joint))groups.set(joint,[]);
    groups.get(joint).push(o);
  });
  // Merge the trim and beads at each pivot before binding the clothing.
  for(const [key,meshes] of groups){
    const [who,joint]=key.split("_");
    if(who==="Panda"&&zone!=="grove"||who==="Dan"&&zone!=="main")continue;
    const merged=mergeGeometries(meshes.map(m=>m.geometry));
    let offset=0,fur;
    const patches=[];
    for(const mesh of meshes){
      const end=offset+mesh.geometry.attributes.position.count;
      if(mesh.name.endsWith("__Coat"))patches.push([offset,end,"cloth"]);
      if(mesh.name.endsWith("__Skirt"))patches.push([offset,end,"skirt"]);
      if(!low&&who==="Panda"&&["body","head","armL","armR"].includes(joint)&&mesh.name.endsWith("__Fur")){
        fur=softCoat(mesh,joint==="head"?6617:4037,random);
      }
      offset=end;
    }
    if(!source.has(who))source.set(who,{});
    source.get(who)[joint]={geometry:merged,patches,fur,origin:meshes[0].position.clone()};
  }
  function cast(who,x,y,yaw=0,scale=1,z=0,variant=0){
    const parts=source.get(who);
    const root=new T.Group(),joints={};
    const clothed=who!=="Panda"&&who!=="Dan";
    for(const [joint,part] of Object.entries(parts)){
      if(clothed){joints[joint]=new T.Bone();continue;}
      const name=who==="Panda"?"Fur":"Silk";
      const node=new T.Mesh(part.geometry,new T.MeshBasicMaterial({vertexColors:true}));
      if(part.fur){
        const hair=new T.Mesh(part.fur,new T.MeshBasicMaterial({vertexColors:true}));
        hair.name="Tuft__Fur";
        node.add(hair);
      }
      node.name=who+"_"+joint+"__"+name;
      joints[joint]=node;
    }
    for(const [joint,part] of Object.entries(parts)){
      const parent=parentOf[joint]||"body";
      if(joint==="body"){root.add(joints.body);continue;}
      joints[joint].position.subVectors(part.origin,parts[parent].origin);
      joints[parent].add(joints[joint]);
    }
    const dye=clothed&&bindCoat(who,variant,root,joints,parts);
    root.position.set(x,z,-y);
    root.rotation.y=yaw;
    root.scale.setScalar(scale);
    env.dress(root,true);
    const face=who==="Dan"||who==="Lan"&&zone==="main"?faceShell(faceMaps[0]?.maps):null;
    if(face){joints.head.add(face.mesh);faceMaps.push(face);}
    const rig={who,root,j:joints,face,scale,x,y,z,yaw,dye};
    rigs.push(rig);
    return rig;
  }
  function embroider(scene,traveller){
    const {flower,medallion}=source.get("Bloom");
    const stitch=(part,tag)=>{
      const mesh=new T.Mesh(part.geometry,new T.MeshBasicMaterial({vertexColors:true}));
      mesh.name="Hibiscus__"+tag;
      env.dress(mesh,true);
      return mesh;
    };
    const pins=[1,-1].map(s=>{
      const bloom=stitch(flower,"Brass");
      bloom.position.set(.181*s,.374,s>0?-.042:-.197);
      bloom.rotation.set(-.205,s>0?.946:-2.568,s*.251,"YXZ");
      bloom.scale.setScalar(.312);
      traveller.j.head.add(bloom);
      return bloom;
    });
    const parts=source.get("Prize"),band=stitch(parts.band,"Silk");
    const feathers=[parts.left,parts.right].map(part=>{
      const feather=stitch(part,"Silk");
      feather.position.subVectors(part.origin,parts.band.origin);
      band.add(feather);
      return feather;
    });
    traveller.j.head.add(band);
    traveller.nod=(t,pace)=>{
      if(!band.visible)return;
      for(const [i,p] of feathers.entries()){
        p.rotation.x=.029*cos(t*1.21+i)+.132*sin(t*6.74+i*.43)*pace;
        p.rotation.z=.038*sin(1.67*t+i*.47)+.07*pace*cos(3.77*t);
      }
    };
    const mounts=[];
    for(const b of blooms.filter(s=>s.area===zone)){
      const [x,n,h]=b.target;
      const bracket=stitch(medallion,"Brass");
      bracket.position.set(x,h,-n);bracket.rotation.y=b.yaw*PI/180;
      bracket.add(stitch(flower,"Brass"));
      const outline=new T.Mesh(new T.TorusGeometry(.323,.01,6,48),
        new T.MeshBasicMaterial({color:0xffdb76}));
      outline.position.z=.015;bracket.add(outline);
      scene.add(bracket);
      mounts.push({id:b.id,outline});
    }
    return book=>{
      band.visible=!!book.crown;
      for(const pin of pins)pin.visible=!!book.hairpin&&!band.visible;
      for(const {id,outline} of mounts)outline.visible=!!book.blooms?.includes(id);
      traveller.dye(bloomById[book.coat]||cinnabar);
    };
  }
  function carry(rig,shade,side="R"){
    const parts=source.get("Parasol"),group=new T.Group();
    const leaf=new T.Mesh(parts.cane.geometry,new T.MeshBasicMaterial({vertexColors:true}));
    leaf.name="BambooRibs__Parasol";
    const paper=parts.cloth.geometry.clone();
    const base=new T.Color(0xb52823),colour=paper.attributes.color,original=parts.cloth.geometry.attributes.color;
    let tint;
    function paint(next){
      if(tint===next)return;
      tint=next;
      const dye=new T.Color(next||0xb52823);
      for(let i=0;i<colour.count;i++){
        const light=original.getX(i)/base.r;
        colour.setXYZ(i,Math.min(1,dye.r*light),Math.min(1,dye.g*light),Math.min(1,dye.b*light));
      }
      colour.needsUpdate=true;
    }
    const cloth=new T.Mesh(paper,new T.MeshBasicMaterial({vertexColors:true}));
    cloth.name="PaperParasol__Parasol";
    group.add(leaf,cloth);
    env.dress(group,true);rig.j.body.add(group);
    const sign=side==="R"?1:-1;
    const hand=armReach(rig,side),grip=new T.Vector3();
    return (open,t,silk)=>{
      group.visible=open;
      if(!open)return;
      paint(shade||silk||null);
      group.position.set(sign*.345,1.263+.017*sin(t*2.43),.281);
      group.rotation.set(-.23+.024*sin(2.28*t),t*.096,sign*.057+.018*sin(t*2.72),"ZXY");
      hand(rig.j.body.localToWorld(grip.copy(group.position)));
    };
  }
  return {cast,rigs,embroider,carry,dispose(){
    for(const face of faceMaps)face.dispose();
    for(const parts of source.values())for(const part of Object.values(parts)){part.geometry.dispose();part.fur?.dispose();}
  }};
}

// A sleeve anticipates the turn, fan crosses the face, then the hips settle
// before the fan opens. Mask changes only after the occluding gesture.
export function perform(rig,t,{count=0,turn=-1,active=false,bow=0,still=false,duet=false,stance=0}={}){
  const {j,face,root}=rig;
  const u=active||duet?clamp(turn):clamp((t%5.45-2.45)/1.32);
  const sway=still?0:sin(t*1.65);
  const pose=duet?stance:active?count:Math.floor(t/5.45);
  const figure=pose%4;
  const spin=smooth(.15,.89,u);
  const cover=smooth(0,.34,u)*(1-smooth(.62,1,u));
  const step=still?0:sin(spin*PI);
  const pass=still?0:sin(2*PI*spin)*step;
  const tilt=figure===1?-.12:figure===2?.14:0;
  const reach=figure===1?.42:figure===3?.22:0;
  const lift=step*(figure===2?.741:figure===3?.418:0);
  // A lateral cross-step, a reverse turn, a high knee and a low final bow.
  // The face switch happens on the back-facing part of each turn.
  const sign=figure%2?-1:1;
  face.set(Math.max(0,pose+(u>=.46?1:0))%4);
  root.position.x=duet?.536:rig.x+.16*sway*(1-cover)+[.252,-.283,.09,.174][figure]*step;
  root.rotation.y=duet?-.124:0;
  j.body.rotation.y=(duet?.06:.216)*sway+(still?0:sign*spin*PI*2);
  j.body.rotation.z=.031*sway+(.05+tilt)*step;
  j.body.rotation.x=bow*.294+(figure===3?.126*step:0);
  j.head.rotation.y=-.224*sway+step*.206*sign;
  j.head.rotation.x=.04+.036*cos(t*1.8)+.19*bow-.141*lift;
  j.cape.rotation.x=.04+(.52+reach)*step+.03*sway;
  j.cape.rotation.z=-.12*sway-sign*.42*pass;
  j.armL.rotation.y=j.armR.rotation.y=0;
  j.wristL.rotation.y=j.wristR.rotation.y=0;
  j.armL.rotation.z=-(.79+.36*sway+(.52+reach)*step);
  j.armL.rotation.x=-.179-.13*cos(t*2);
  j.wristL.rotation.x=-.55-.172*sway;
  j.wristL.rotation.z=-.286;
  j.armR.rotation.z=.38+.29*sway+.78*cover;
  j.armR.rotation.x=-.61-.88*cover;
  j.wristR.rotation.x=-1.32-.42*cover+.24*cos(t);
  j.wristR.rotation.z=-.63-cover*.41;
  j.fan.rotation.set(1.62+cover*.745,-.106+cover*.38,1.41+.343*sway+cover*1.37);
  j.legL.rotation.z=-.13-.12*step;
  j.legR.rotation.z=.193+.08*step;
  j.legL.rotation.x=.23*step;
  j.shinL.rotation.x=.39*step;
  j.legR.rotation.x=-.158*step-lift;
  j.shinR.rotation.x=lift*.854;
  j.body.position.y=-.026*step-.029*bow;
  if(duet){
    j.armL.rotation.z=stance===2?-1.313:-.614;
    j.armR.rotation.z=[.441,1.043,.791,.324][stance];
    j.armR.rotation.x=-.49;
    j.wristR.rotation.x=[-1.73,-.971,-1.247,-.91][stance];
    j.fan.rotation.z=1.343+.079*sway+.238*stance;
    j.head.rotation.z=stance===2?.111:0;
  }else j.head.rotation.z=0;
}

export function resident(rig,t,{walking=0,stairs=false,wave=0,seated=false,look=0,work=0,phase=t*5.68}={}){
  const {j,root,scale,z}=rig;
  const beat=sin(phase), lift=1-Math.abs(beat);
  root.position.y=z+scale*((stairs?0:.037*lift-.03)*walking-(seated?.399:0));
  j.body.position.y=0;
  j.body.rotation.z=0;
  j.head.rotation.z=0;
  j.body.rotation.x=.034*walking+.039*work+.018*sin(t*1.6);
  j.body.rotation.y=.043*sin(t*.813)+beat*.074*walking;
  j.head.rotation.y=look*.58+.12*sin(t*.716);
  j.head.rotation.x=work*.27+.06*cos(1.813*t);
  j.eyes.scale.y=.09+.91*clamp(Math.abs((t+.358)%4.1-2.0)*13);
  j.smile.scale.y=1+.49*wave+.26*work*(1+sin(t*9));
  if(j.purse)j.purse.rotation.set(.039+.17*walking*lift,0,.151*walking*beat+.019*sin(2*t));
  for(const [i,s] of [[-1,"L"],[1,"R"]]){
    const pace=beat*i*walking*(stairs?.51:1);
    j["leg"+s].rotation.z=0;
    j["leg"+s].rotation.x=seated?-1.50:-.407*pace-.089*Math.max(0,cos(phase)*i)*walking;
    j["shin"+s].rotation.x=seated?1.501:.581*Math.max(0,cos(phase)*i)*walking;
    // An IK pose can leave a twist on Y. Restore the full pose before blending.
    j["palm"+s].rotation.set(0,0,i>0?wave*.137*sin(t*7):0);
    j["arm"+s].rotation.y=0;
    j["wrist"+s].rotation.y=0;
    j["arm"+s].rotation.x=.306*pace-.321*work-(seated?.29:0);
    j["arm"+s].rotation.z=i*(.134+.13*work+(i>0?wave*1.274:0));
    j["wrist"+s].rotation.x=-.165-work*(.78+.27*sin(t*2.36+i))-(seated?.94:0);
    j["wrist"+s].rotation.z=i*(i>0?wave*(1.081+.491*sin(t*5)):0);
  }
}

// The bamboo is modelled relative to the right paw in Blender. Solve its
// local orientation against the moving muzzle rather than a world-space point.
const stalk=new T.Vector3(-.336,.477,.049);
const stalkLength=stalk.length();
stalk.normalize();
const bite=new T.Vector3(),inverse=new T.Quaternion();
export function pandaPose(rig,t,rest) {
  const {j}=rig;
  const breathe=sin(t*1.321);
  const blink=rest?smooth(.78,.91,cos(t*.531)):clamp(Math.abs((t+.291)%4.577-1.99)*10);
  j.eyes.scale.y=.01+blink*.99;
  j.eyes.visible=blink>.024;
  j.lids.visible=blink<.351;
  j.smile.position.y=rest?.082-.003*breathe:.077+.008*sin(t*4.71);
  j.smile.scale.y=rest?.82:1.21+.48*sin(t*4.71);
  j.body.scale.set(1+.011*breathe,1+.013*breathe,1+.006*breathe);
  j.head.rotation.y=.18*sin(t*.664);
  j.head.rotation.x=(rest?.299:.058)+(rest?.038:.082)*cos(t*(rest?.736:3.17));
  j.head.rotation.z=.119*sin(t*.831);
  j.armR.rotation.x=rest?.089:-.136+.088*sin(t*2.6);
  j.armL.rotation.x=rest?.072:-.236+.119*sin(t*1.746);
  if(!rest){
    const stop=.5+.5*cos(.616*t);
    const reach=smooth(.19,.79,stop);
    bite.set(.013+.012*sin(t*1.33),.068+.009*sin(t*4.71),.427)
      .applyQuaternion(j.head.quaternion).add(j.head.position)
      .sub(j.armR.position).applyQuaternion(inverse.copy(j.armR.quaternion).invert())
      .sub(j.bamboo.position);
    bite.x-=.097*(1-reach);
    bite.z+=.098*(1-reach);
    bite.y-=.038*(1-reach);
    j.bamboo.scale.setScalar(bite.length()/stalkLength);
    j.bamboo.quaternion.setFromUnitVectors(stalk,bite.normalize());
  }
  j.bamboo.visible=!rest;
  j.body.rotation.z=rest?.204+.014*breathe:0;
  j.body.rotation.x=rest?.228:-.037+.021*breathe;
}


// Resolve one hand to a moving world-space grip. Both bones retain their
// modelled lengths; the elbow bends down and out, away from the torso.
export function armReach(rig,side){
  const arm=rig.j["arm"+side],lower=rig.j["wrist"+side];
  const upperRest=lower.position.clone(),palm=new T.Vector3(0,-.378,.039);
  const wrist=rig.j["palm"+side],link=wrist?.position.clone().normalize();
  const palmOffset=new T.Vector3(0,-.078,.014);
  const a=upperRest.length(),reach=palm.length();
  upperRest.normalize();palm.normalize();
  const direction=new T.Vector3(),pole=new T.Vector3(),joint=new T.Vector3(),inverse=new T.Quaternion();
  const fromArm=new T.Quaternion(),fromLower=new T.Quaternion(),fromWrist=new T.Quaternion();
  return (target,weight=1,orientation=null)=>{
    if(weight<=0)return;
    const hinge=wrist&&orientation;
    const b=hinge?wrist.position.length():reach;
    if(weight<1){
      fromArm.copy(arm.quaternion);fromLower.copy(lower.quaternion);
      if(hinge)fromWrist.copy(wrist.quaternion);
    }
    arm.parent.worldToLocal(direction.copy(target));
    direction.sub(arm.position);
    if(hinge)direction.sub(joint.copy(palmOffset).applyQuaternion(orientation));
    const length=clamp(direction.length(),Math.abs(a-b)+.001,a+b-.001);
    direction.normalize();
    const along=(length*length+a*a-b*b)/(2*length);
    pole.set(side==="L"?-.43:.43,-1,-.193);
    pole.addScaledVector(direction,-pole.dot(direction)).normalize();
    joint.copy(direction).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    direction.multiplyScalar(length).sub(joint);
    arm.quaternion.setFromUnitVectors(upperRest,joint.normalize());
    direction.applyQuaternion(inverse.copy(arm.quaternion).invert()).normalize();
    lower.quaternion.setFromUnitVectors(hinge?link:palm,direction);
    if(hinge)wrist.quaternion.copy(arm.quaternion).multiply(lower.quaternion).invert().multiply(orientation);
    if(weight<1){
      arm.quaternion.slerp(fromArm,1-weight);lower.quaternion.slerp(fromLower,1-weight);
      if(hinge)wrist.quaternion.slerp(fromWrist,1-weight);
    }
  };
}
