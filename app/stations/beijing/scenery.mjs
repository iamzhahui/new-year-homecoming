import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { texture,softSpot } from "./surface.mjs";
import { signs,pieces,lights,buildings,homes,trees,local,rad,distance,PI,yearDrum } from "./plan.mjs";
import { randomStream } from "./season.mjs";

export async function loadTown(signal) {
  const res=await fetch("/places/beijing/hutong.glb",{signal});
  if(!res.ok) throw new Error("hutong.glb "+res.status);
  const data=await res.arrayBuffer();
  signal.throwIfAborted();
  const asset=await new GLTFLoader().parseAsync(data,"/places/beijing/");
  clearWillowTips(asset.scene.getObjectByName("Willow_Base").geometry);
  return asset.scene;
}

// Lift the lowest hanging shoots above the camera on the small trees. Shorten the
// strands in the shared kit once, so the camera never snaps forward for a thin twig.
export function clearWillowTips(geometry){
  const {position,color}=geometry.attributes;
  const tint=new T.Color();
  for(let i=0;i<position.count;i++){
    const y=position.getY(i);
    if(y>=4.11)continue;
    const bark=tint.fromBufferAttribute(color,i).getHex();
    if(bark===0x998060||bark===0x6a5846)position.setY(i,4.11-(4.11-y)*.153);
  }
  position.needsUpdate=true;
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
}

function plaque(text,style,w,h) {
  return texture(Math.max(128,Math.round(w*158)),Math.max(96,Math.round(h*158)),(c,width,height)=>{
    const bg=({blue:"#103758",stone:"#a59b80",gate:"#842216",tower:"#172629",fu:"#c72b1b"})[style]||"#243637";
    const fg=style==="stone"?"#544539":"#ffe1a0";
    const tall=height>width;
    if(style==="fu"){
      c.translate(width/2,height/2);c.rotate(PI/4);c.scale(.71,.71);c.translate(-width/2,-height/2);
    }
    c.fillStyle=bg;c.fillRect(0,0,width,height);
    c.lineWidth=5;c.strokeStyle="#8c4928";c.strokeRect(2,2,width-4,height-4);
    c.lineWidth=3;c.strokeStyle=fg;
    c.strokeRect(7,7,width-14,height-14);
    for(const x of [15,width-15]) for(const y of [15,height-15]){
      c.strokeRect(x-5,y-5,10,10);
    }
    if(style==="fu") {
      c.translate(width/2,height/2);c.rotate(-PI/4);c.translate(-width/2,-height/2);
    }
    const symbols=Array.from(text);
    const size=Math.min((tall?width:height)*.76,(tall?height:width)*.83/symbols.length);
    c.font='900 '+size+'px "STKaiti","Kaiti SC","Songti SC",serif';
    c.textAlign="center";c.textBaseline="middle";c.fillStyle=fg;
    c.shadowColor="#270f06";c.shadowOffsetY=3;
    symbols.forEach((s,i)=>{
      const off=(i-(symbols.length-1)/2)*size*1.06;
      c.fillText(s,width/2+(tall?0:off),height*.53+(tall?off:0));
    });
  });
}

export function board(scene,tex,[x,z],y,w,h,angle,lit=true) {
  const Type=lit?T.MeshBasicMaterial:T.MeshLambertMaterial;
  const plane=new T.Mesh(new T.PlaneGeometry(w,h),new Type({map:tex,transparent:true,alphaTest:.08}));
  plane.position.set(x,y,z);plane.rotation.y=angle*rad;
  scene.add(plane);
  return plane;
}

function drumFaces(scene) {
  const skin=texture(384,384,c=>{
    c.translate(192,192);
    c.strokeStyle=c.fillStyle="#a02b1a";
    for(const r of [182,158]){
      c.beginPath();c.arc(0,0,r,0,2*PI);
      c.lineWidth=r===182?7:3;c.stroke();
    }
    for(let i=0;i<28;i++){
      c.rotate(PI/14);
      c.beginPath();c.ellipse(170,0,4,i%2?4:11,0,0,2*PI);c.fill();
    }
    c.rotate(-.09);
    c.font='900 226px "STKaiti","Kaiti SC","Songti SC",serif';
    c.textAlign="center";c.textBaseline="middle";
    c.fillText("春",0,12);
  });
  const {at,angle,y,face}=yearDrum;
  return [-1,1].map(side=>board(scene,skin,local(at,angle,0,side*(face+.008)),y,1.26,1.26,angle+(side<0?180:0)));
}


function snowBanks(scene,low) {
  const rng=randomStream(1014);
  const banks=[];
  function bank(at,sx,sz,h,angle){
    const ob=new T.Object3D();
    ob.position.set(at[0],-.048,at[1]);ob.scale.set(sx,h,sz);
    ob.rotation.y=angle*rad;ob.updateMatrix();
    banks.push(ob.matrix);
  }
  for(const b of buildings) {
    for(const s of [-1,1])for(let j=0;j<5;j++){
      const at=local(b.at,b.angle,s*(1.61+rng()*(b.width*.5-1.88)),b.depth*.5+.16+rng()*.19);
      bank(at,.26+rng()*.64,.13+rng()*.26,.09+rng()*.19,b.angle);
    }
  }
  for(const [x,z,s] of trees) {
    bank([x,z],1.12*s,.83*s,.26,360*rng());
    for(let j=0;j<4;j++)bank([x+rng()-.5,z+rng()-.5],rng()+.3,.54,.19+rng()*.23,rng()*360);
  }
  for(const p of pieces.filter(o=>o.kind==="Wall")) {
    for(const s of [-1,1])bank(local(p.at,p.angle,0,s*.21),1.91*p.sx,.25+rng()*.34,.24,p.angle);
  }
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,low?7:10,low?4:6),
    new T.MeshStandardMaterial({color:0xf3f8ff,roughness:.99}),banks.length);
  mesh.receiveShadow=true;banks.forEach((m,i)=>mesh.setMatrixAt(i,m));
  scene.add(mesh);
}


const partsOf=(asset,kind)=>asset.children.filter(c=>c.name.startsWith(kind+"_"));
function matrix({at,y=0,angle=0,sx=1,sy=1,sz=1}) {
  const m=new T.Matrix4();
  m.makeRotationY(angle*rad);m.scale(new T.Vector3(sx,sy,sz));m.setPosition(at[0],y,at[1]);
  return m;
}
function pool(asset,scene,mat,paper,lanterns,tower) {
  const classes=new Map();
  for(const p of [...pieces,...lights.map(({at,y,scale:s,home})=>({at,y,kind:"Lantern",sx:s,sy:s,sz:s,home}))]) {
    const step=p.kind==="Lantern"?22:36;
    const id=p.kind+"/"+p.home+"/"+Math.floor(p.at[0]/step)+"/"+Math.floor(p.at[1]/step);
    if(!classes.has(id))classes.set(id,[]);
    classes.get(id).push(p);
  }
  const groups=[];
  for(const batch of classes.values()){
    const {kind,home}=batch[0];
    const max=kind==="Lantern"?49:kind==="Cable"?45:kind==="Tower"||kind==="Pavilion"?190:kind==="Row"?132:100;
    for(const model of partsOf(asset,kind)){
      const lit=model.name.endsWith("_Paper");
      const material=kind==="Tower"?(lit?tower.windows:tower.walls):lit?(kind==="Lantern"?lanterns[home]:paper):mat;
      const mesh=new T.InstancedMesh(model.geometry,material,batch.length);
      batch.forEach((p,i)=>mesh.setMatrixAt(i,matrix(p)));
      mesh.castShadow=!lit && kind!=="Cable" && kind!=="Lantern";
      mesh.receiveShadow=!lit;
      mesh.computeBoundingSphere();
      scene.add(mesh);
      groups.push({mesh,max});
    }
  }
  return groups;
}

function contactShadows(scene,spot) {
  const shadows=[];
  const add=(at,w,d,angle)=>{
    const m=new T.Matrix4().makeRotationY(angle*rad).multiply(new T.Matrix4().makeRotationX(-PI/2));
    m.scale(new T.Vector3(w,d,1));m.setPosition(at[0],.014,at[1]);shadows.push(m);
  };
  for(const b of buildings) {
    for(const s of [-1,1]) {
      add(local(b.at,b.angle,0,b.depth*.5*s),b.width*1.55,3.5,b.angle);
      add(local(b.at,b.angle,s*b.width*.5,0),3,b.depth*1.42,b.angle);
    }
  }
  for(const p of pieces) {
    if(["Jujube","Willow","Stall","Post","Bicycle","Bench","Gate","Drum"].includes(p.kind))add(p.at,p.kind==="Post"?1.6:4,2.91,p.angle);
    if(p.kind==="Wall") add(p.at,p.sx*5.62,2,p.angle);
  }
  const base=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:spot,color:0x26191b,transparent:true,opacity:.62,depthWrite:false}),shadows.length);
  shadows.forEach((m,i)=>base.setMatrixAt(i,m));scene.add(base);
}

function lampLight(scene,spot,low) {
  const points=Array.from({length:low?1:3},()=>{
    const light=new T.PointLight(0xff984a,0,6.8,1.7);
    scene.add(light);return light;
  });
  const glows=lights.map(l=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({color:0xff6927,map:spot,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    sprite.position.set(l.at[0],l.y,l.at[1]);sprite.scale.setScalar(3.85*l.scale);
    scene.add(sprite);
    return {...l,sprite,dist:0};
  });
  const rooms=buildings.map(b=>({at:b.at,y:2.6,indoor:true,dist:0}));
  const candidates=[...glows,...rooms];
  return (pos,light,time,awake)=>{
    for(const l of candidates) {
      // The high eaves glow but do not take point lights away from the pavement.
      l.dist=distance(l.at,pos);
      if(l.indoor){l.dist*=.68;continue;}
      if(l.home && !awake(l.home))l.dist=Infinity;
      l.sprite.visible=l.dist<(l.y>8?45:32);
      if(l.sprite.visible)l.sprite.material.opacity=(.065+.61*light)*(.94+.06*Math.sin(time*2+l.at[0]));
      if(l.y>8)l.dist=Infinity;
    }
    candidates.sort((a,b)=>a.dist-b.dist);
    points.forEach((o,i)=>{
      const c=candidates[i];
      o.position.set(c.at[0],c.y,c.at[1]);
      o.intensity=Math.min(1,Math.max(0,(11-c.dist)*.29))*(c.indoor?8+light*8:1.55+light*11);
    });
  };
}

export function street(scene,asset,low) {
  const spot=softSpot();
  contactShadows(scene,spot);
  const base=new T.MeshLambertMaterial({vertexColors:true});
  const paper=new T.MeshBasicMaterial({vertexColors:true});
  const lanterns=Object.fromEntries(["","home",...homes.map(h=>h.id)].map(id=>[id,paper.clone()]));
  const tower={windows:paper.clone(),walls:base.clone()};
  const batches=pool(asset,scene,base,paper,lanterns,tower);
  const lightUp=lampLight(scene,spot,low);
  const boards=signs.map(s=>board(scene,plaque(s.text,s.style,s.w,s.h),s.at,s.y,s.w,s.h,s.angle));
  boards.push(...drumFaces(scene));
  snowBanks(scene,low);
  const wind=[];
  for(const p of pieces.filter(o=>o.kind==="Windmill")){
    for(const y of [1.06,1.67,2.29])for(const i of [-1,0,1]){
      const obj=new T.Mesh(asset.getObjectByName("Pinwheel_Base").geometry,base);
      const at=local(p.at,p.angle,.52*i,.116);
      obj.position.set(at[0],y,at[1]);obj.rotation.y=p.angle*rad;
      scene.add(obj);wind.push(obj);
    }
  }
  return (pos,{light,darkness},t,progress)=>{
    const awake=id=>id==="home"?!!progress.paper:!!progress[id];
    paper.color.setRGB(.92+.51*light,.84+.42*light,.76+.36*light);
    tower.windows.color.setRGB(.12+1.08*light,.095+.8*light,.085+.48*light);
    tower.walls.emissive.setRGB(.079*light,.011*light,.0018*light);
    for(const [id,mat] of Object.entries(lanterns)){
      mat.color.setScalar(!id || awake(id)?1.11+2.25*light:.39);
    }
    for(const {mesh,max} of batches){
      const {center,radius}=mesh.boundingSphere;
      mesh.visible=Math.hypot(center.x-pos[0],center.z-pos[1])<max+radius;
    }
    for(const b of boards) {
      b.visible=Math.hypot(b.position.x-pos[0],b.position.z-pos[1])<65;
      b.material.color.setScalar(1-.155*darkness);
    }
    lightUp(pos,light,t,awake);
    wind.forEach((obj,i)=>{obj.rotation.z=(1.75+.12*i)*t+Math.sin(.9*t)*1.4+i;});
  };
}
