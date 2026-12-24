import * as T from "three";
import {blank,brocade} from "./art.mjs";
import {imprint,texture} from "./decor.mjs";
import {clamp,smooth} from "./daylight.mjs";
import {randomSeed} from "./environment.mjs";

const {PI,cos,sin}=Math;
const tau=PI*2;

function lanternRig(model){
  const root=new T.Group(),joints={};
  const base=model.children.find(m=>m.name.startsWith("Koi_body__")).position.clone();
  for(const mesh of [...model.children]){
    if(!mesh.name.startsWith("Koi_"))continue;
    const joint=mesh.name.split("__")[0].slice(4);
    if(!joints[joint]){
      joints[joint]=new T.Group();
      joints[joint].position.subVectors(mesh.position,base);
      root.add(joints[joint]);
    }
    mesh.position.set(0,0,0);
    mesh.castShadow=false;
    joints[joint].add(mesh);
  }
  const rod=new T.Mesh(new T.CylinderGeometry(.023,.036,2.06,10),
    new T.MeshStandardMaterial({color:0x8a4528,roughness:.51}));
  rod.position.set(.018,-1.253,0);
  root.add(rod);
  return {root,base,rod,...joints};
}

function lightTarget(scene){
  const root=new T.Group();
  const globes=new T.Group();
  const shell=new T.MeshStandardMaterial({color:0xffb42d,emissive:0xff621c,emissiveIntensity:1.28});
  const gold=new T.MeshBasicMaterial({color:0xffde7b});
  const orb=new T.Mesh(new T.SphereGeometry(.219,24,14),shell);
  orb.scale.y=1.11;globes.add(orb);
  for(const y of [-.219,.219]){
    const cap=new T.Mesh(new T.CylinderGeometry(.124,.124,.043,12),gold);
    cap.position.y=y;globes.add(cap);
  }
  const tassel=new T.Mesh(new T.CylinderGeometry(.023,.04,.189,8),shell);
  tassel.position.y=-.334;globes.add(tassel);
  const frame=new T.Mesh(new T.TorusGeometry(.514,.012,6,60),gold);
  globes.add(frame);
  for(let j=0;j<8;j++){
    const a=j*PI/4;
    const jewel=new T.Mesh(new T.OctahedronGeometry(.044),gold);
    jewel.position.set(.513*sin(a),.513*cos(a),0);
    jewel.rotation.z=-a;jewel.scale.y=1.783;
    globes.add(jewel);
  }
  const halo=blank(120),ctx=halo.getContext("2d");
  const g=ctx.createRadialGradient(60,60,2,60,60,60);
  g.addColorStop(0,"#fff199");g.addColorStop(.217,"#ffb42e96");
  g.addColorStop(.638,"#ff7a002f");g.addColorStop(1,"#f0580400");
  ctx.fillStyle=g;ctx.fillRect(0,0,120,120);
  const sheen=new T.Mesh(new T.PlaneGeometry(1.766,1.766),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,map:texture(halo),blending:T.AdditiveBlending,
  }));
  sheen.position.z=.243;globes.add(sheen);
  const base=new T.Mesh(new T.RingGeometry(.79,.827,48),gold);
  base.rotation.x=-PI*.5;base.position.y=.026;
  root.add(base,globes);scene.add(root);
  return (gate,t,camera)=>{
    root.visible=!!gate;
    if(!gate)return;
    root.position.set(gate.pos[0],0,-gate.pos[1]);
    globes.position.y=1.416+.081*sin(t*2.33);
    globes.quaternion.copy(camera.quaternion);
    globes.rotation.z+=sin(t*.74)*.231;
    base.scale.setScalar(1+.043*sin(t*5.14));
  };
}

function festivalLights(scene,low){
  // A burst of petals follows the rim of the round stage window. No strobe
  // or screen flash. The very same lights appear in the wet paving.
  const n=low?132:324,random=randomSeed(4056);
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1,0),
    new T.MeshBasicMaterial({color:0xffffff}),n);
  mesh.frustumCulled=false;
  const parts=Array.from({length:n},(_,i)=>{
    mesh.setColorAt(i,new T.Color([0xffca60,0xf95029,0xffe5a1,0xf69332][i%4]).multiplyScalar(1.75));
    return [random(),random(),random()];
  });
  const dummy=new T.Object3D();
  scene.add(mesh);
  return (on,t)=>{
    mesh.visible=on;
    if(!on)return;
    for(let i=0;i<n;i++){
      const [seed,speed,size]=parts[i];
      const u=(seed+t*(.361+.154*speed))%1;
      const full=sin(PI*u);
      const a=tau*((i%12)/12+.081*u)+t*.087;
      const r=1.687+.638*u+.21*speed;
      if(i%3){
        dummy.position.set(r*cos(a),3.026+r*sin(a)-u*u*.311,-10.302+size*.93);
        dummy.rotation.set(0,a,a+t);
      }else{
        dummy.position.set((i%2?1:-1)*(2.357+sin(u*PI)*speed*.955),.818+4.26*u+size*.17,-7.61+speed*.61);
        dummy.rotation.set(a+size,t,cos(a)*.361);
      }
      const scale=(.009+.019*size)*full;
      dummy.scale.set(scale,scale*(2.33+speed),scale);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
}

export function lanternWorkshop(scene,model,low,still){
  const fish=lanternRig(model),beacon=lightTarget(scene),show=festivalLights(scene,low);
  scene.add(fish.root);
  const shuttle=model.children.filter(m=>m.name.startsWith("Loom_Shuttle__"));
  const cloth=blank(512,256),ctx=cloth.getContext("2d");
  const fabric=imprint(scene,cloth,-4.774,21.932,.797,0,1.503,.725);
  fabric.material.transparent=false;
  const streamer=imprint(fish.root,blank(384),.154,.009,-.473,0,.357,.506);
  streamer.material.side=T.DoubleSide;
  const lamp=new T.PointLight(0xffad56,1.446,4.08,1.88);
  if(!low)fish.root.add(lamp);
  const colors=new Map();
  let last="",oldAction,moveIndex=-1,direction=1,shiftTime=-5;
  const grip=new T.Vector3(),sway=new T.Quaternion(),up=new T.Vector3(0,1,0);
  return (t,action,book,camera,celebrate)=>{
    const w=action.weave,trip=action.parade;
    const key=[w?.bits,w?.side,w?.variant,book.silk,book.done.includes("loom")].join("/");
    if(key!==last){
      last=key;
      const variant=w?.variant??book.silk;
      if(!colors.has(variant))colors.set(variant,brocade(variant));
      const pattern=colors.get(variant);
      ctx.drawImage(pattern,0,0,256,256);ctx.drawImage(pattern,256,0,256,256);
      if(w?.bits){
        const n=w.side;
        for(let i=0;i<n*n;i++)if(w.bits&1<<i){
          ctx.fillStyle="#201523d9";
          for(let j=0;j<=1;j++)ctx.fillRect(256*(i%n)/n+j*256,256*Math.floor(i/n)/n,256/n,256/n);
        }
      }
      fabric.material.map.needsUpdate=true;
      streamer.material.map.image=pattern;
      streamer.material.map.needsUpdate=true;
      streamer.visible=book.done.includes("loom");
    }
    if(oldAction!==action){oldAction=action;moveIndex=-1;}
    if(w&&moveIndex!==w.moves){
      moveIndex=w.moves;direction*=-1;shiftTime=t;
    }
    const slide=still?1:smooth(0,.316,t-shiftTime);
    for(const piece of shuttle)piece.position.x=-4.774+(w?direction*.481*(slide*2-1):.343*sin(t*.84));
    const moving=!!trip&&trip.finish==null;
    beacon(moving?trip.gates[trip.index]:null,t,camera);
    show(celebrate&&!still,t);
    const root=fish.root;
    fish.rod.visible=moving;
    lamp.intensity=moving?.764:2.46;
    if(moving){
      const width=clamp(camera.aspect,.4,1.77);
      const bob=still?0:.025*sin(t*6.91);
      grip.set(.289*width,-.276+bob,-1.024);
      root.position.copy(grip.applyQuaternion(camera.quaternion)).add(camera.position);
      root.quaternion.copy(camera.quaternion).multiply(sway.setFromAxisAngle(up,-.912));
      root.scale.setScalar(Math.min(.291,width*.276));
    }else if(trip){
      const age=trip.age-trip.finish;
      const u=still?1:smooth(0,1.467,age);
      root.position.set(2.14-3.48*u,1.72+1.11*u+.46*sin(u*PI)+.106*sin(t*2.81),-5.89-.904*u);
      root.rotation.set(0,-.213,.029+.082*sin(t*2.89));
      root.scale.setScalar(.921);
    }else{
      root.position.copy(fish.base);
      root.rotation.set(.025*sin(t),.049*cos(t*.91),.034*sin(t*1.881));
      root.scale.setScalar(1);
    }
    streamer.rotation.z=.068*sin(t*2.63);
    fish.tail.rotation.y=(moving?.491:.282)*sin(t*4.7);
    fish.finL.rotation.x=.427*sin(t*4.38);
    fish.finR.rotation.x=-fish.finL.rotation.x;
  };
}
