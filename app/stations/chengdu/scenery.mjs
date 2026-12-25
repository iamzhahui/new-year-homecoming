import * as T from "three";
import { marionettes,pandaPose,perform,resident,armReach } from "./cast.mjs";
import { atmosphere,signage,branchlets } from "./decor.mjs";
import { installFlight } from "./flight.mjs";
import { installBoat } from "./river.mjs";
import { castDart,dartPose,flyingTip,pots,targets } from "./pitch.mjs";
import { lanternWorkshop } from "./lanterns.mjs";
import { silks } from "./brocade.mjs";
import { rainScene } from "./rain.mjs";
import { lessonPose } from "./opera.mjs";
import { foods } from "./activities.mjs";
import { clamp,smooth } from "./daylight.mjs";
import { degree,distance,delta,standingHeight,strideHeight,bootSupport,actorYaw,slide } from "./navigation.mjs";

const {PI,cos,sin}=Math;
// Palm normal faces the other hand, fingers extend upwards or forwards.
function palmFacing(sign,bend){
  const y=new T.Vector3(0,-cos(bend),-sin(bend)),z=new T.Vector3(-sign,0,0);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
    new T.Vector3().crossVectors(y,z),y,z));
}

// The lip follows the mouth, then the hand follows the bowl, so a turn of
// the head never pulls the two pieces apart. Only the bowl leaves the table.
function teahouseGuest(scene,model,guest){
  const bowl=model.getObjectByName("Tea_GuestBowl__China");
  const rest=bowl.position.clone(),fingers=new T.Vector3(),sip=new T.Vector3();
  const hand=armReach(guest,"R"),lip=new T.Vector3(),hold=palmFacing(1,.941);
  const support=armReach(guest,"L"),resting=new T.Vector3(-8.455,.852,-2.527);
  const relaxed=new T.Quaternion().setFromEuler(new T.Euler(-PI/2,PI,.054));
  scene.add(bowl);
  return t=>{
    const cycle=t%10.4;
    const lift=smooth(1.45,2.92,cycle)*(1-smooth(4.035,5.194,cycle));
    const tilt=smooth(2.93,3.37,cycle)*(1-smooth(3.65,4.03,cycle));
    const grip=smooth(.55,1.42,cycle)*(1-smooth(5.21,5.979,cycle));
    const {j}=guest;
    j.head.rotation.x-=.141*lift+.114*tilt;
    j.head.rotation.y*=1-.84*lift;
    bowl.rotation.set(-.302*tilt,guest.yaw+j.head.rotation.y*lift,0,"YXZ");
    lip.set(0,.115,-.085).applyQuaternion(bowl.quaternion);
    j.smile.getWorldPosition(sip);
    bowl.position.lerpVectors(rest,sip.sub(lip),lift);
    bowl.position.y+=.073*sin(lift*PI);
    fingers.set(.105,.065,.006).applyQuaternion(bowl.quaternion).add(bowl.position);
    hand(fingers,grip,hold);
    support(resting,1,relaxed);
  };
}

// Spectators answer a finished turn, with a slight delay between neighbours.
function spectators(guests){
  const palms=guests.map(rig=>[armReach(rig,"L"),armReach(rig,"R")]);
  const target=new T.Vector3(),hands=[palmFacing(-1,.511),palmFacing(1,.511)];
  let lastCount=0,cue=-10;
  return (t,action)=>{
    if(action.id==="5"){
      const count=action.count||0;
      if(count>lastCount)cue=t;
      lastCount=count;
    }else{
      lastCount=0;
      cue=t-t%5.45+3.39;
    }
    for(const [i,rig] of guests.entries()){
      const elapsed=t-cue-i*.169;
      const weight=smooth(0,.38,elapsed)*(1-smooth(1.39,1.925,elapsed));
      if(!weight)continue;
      const beat=cos((elapsed-.392)*PI*(5.704+i*.334));
      const spread=.033+.092*(1-beat);
      rig.j.head.rotation.x-=weight*(.091+.048*beat);
      rig.j.head.rotation.y*=1-weight;
      for(const [j,hand] of palms[i].entries()){
        target.set(j?spread:-spread,1.304+.029*beat,.439+.018*beat);
        hand(rig.j.body.localToWorld(target),weight,hands[j]);
      }
    }
  };
}

function teaService(scene,model,host){
  const kettle=new T.Group();
  const parts=model.children.filter(o=>o.name.startsWith("Tea_Kettle__"));
  const rest=parts[0].position.clone();
  kettle.position.copy(rest);
  for(const part of parts){part.position.set(0,0,0);kettle.add(part);}
  scene.add(kettle);
  const tea=new T.MeshPhysicalMaterial({color:0x9c500d,roughness:.176,clearcoat:.8,emissive:0x753000,emissiveIntensity:.234});
  const liquid=[-1,0,1].map(s=>{
    const top=new T.Mesh(new T.CylinderGeometry(1,.98,.002,36),tea);
    top.position.set(-5.633,.926,-s*.397);scene.add(top);
    return top;
  });
  const stream=new T.InstancedMesh(new T.CylinderGeometry(1,.984,1,9),new T.MeshStandardMaterial({
    color:0xffc85b,emissive:0xffde86,emissiveIntensity:.39,transparent:true,opacity:.81,roughness:.16,
  }),12);
  stream.frustumCulled=false;
  const ripple=new T.Mesh(new T.RingGeometry(.93,1,38),
    new T.MeshBasicMaterial({color:0xffdf83,transparent:true,depthWrite:false}));
  ripple.rotation.x=-PI/2;
  scene.add(stream,ripple);
  const hand=armReach(host,"L"),grip=new T.Vector3(),pourPoint=new T.Vector3();
  // Spout and handle share Blender's spout-tip origin in the articulated group.
  const handle=new T.Vector3(-.478,.176,.742);
  const pourAxis=new T.Vector3(-.742,0,-.478).normalize();
  const up=new T.Vector3(0,1,0),rotation=new T.Quaternion(),lift=new T.Quaternion();
  const from=new T.Vector3(),to=new T.Vector3(),step=new T.Vector3(),drop=new T.Object3D();
  let lastTurn=0,raised=0;
  return (t,dt,a,book)=>{
    const playing=a.id==="0"&&a.serve;
    const amount=a.pouring?1:0,i=a.cup||0;
    const tipZ=-(i-1)*.397;
    const blend=1-Math.exp(-dt*13.7);
    lastTurn+=(amount-lastTurn)*blend;
    raised+=((playing&&!a.served?1:0)-raised)*blend;
    if(playing&&!a.served)pourPoint.set(-5.683,1.307-.146*lastTurn+.006*sin(t*4),tipZ);
    else pourPoint.copy(rest);
    kettle.position.lerp(pourPoint,blend);
    lift.setFromAxisAngle(pourAxis,lastTurn*.384);
    const sideways=.286-.72*kettle.position.z;
    const heading=Math.atan2(-handle.x,handle.z)-Math.acos(clamp(sideways/.816,-1,1));
    rotation.setFromAxisAngle(up,heading*raised);
    kettle.quaternion.copy(rotation).multiply(lift);
    hand(grip.copy(handle).applyQuaternion(kettle.quaternion).add(kettle.position));
    const levels=playing?a.levels:book.done.includes("0")?[.68,.8,.74]:[0,0,0];
    liquid.forEach((top,j)=>{
      const v=clamp(levels?.[j]||0);
      top.scale.set(.061+.045*v,1,.061+.045*v);
      top.position.y=.93+.061*v;
    });
    stream.visible=ripple.visible=!!playing&&!!a.pouring&&lastTurn>.26;
    if(stream.visible){
      const surface=liquid[i].position;
      from.copy(kettle.position);
      for(let j=1;j<=stream.count;j++){
        const u=j/stream.count;
        to.lerpVectors(kettle.position,surface,u);
        to.y+=(surface.y-kettle.position.y)*.78*(u*u-u);
        const width=.0076*(1-.29*u+.023*sin(u*7+t*9));
        drop.position.lerpVectors(from,to,.5);
        step.subVectors(from,to);
        drop.scale.set(width,step.length()+.001,width);
        drop.quaternion.setFromUnitVectors(up,step.normalize());
        drop.updateMatrix();stream.setMatrixAt(j-1,drop.matrix);
        from.copy(to);
      }
      stream.instanceMatrix.needsUpdate=true;
      const age=(t*3.168)%1;
      ripple.position.copy(surface);ripple.position.y+=.0017;
      ripple.scale.setScalar((.063+.043*clamp(levels[i]))*(.16+.79*age));
      ripple.material.opacity=(1-age)*.96;
    }
  };
}

function breakfast(scene,model,still){
  const counter=new T.Group();
  const snacks=[0,1,2].map(kind=>model.children.filter(m=>m.name.startsWith("Breakfast_"+kind+"__")));
  const plates=Array.from({length:4},(_,i)=>{
    const stop=new T.Vector3(-4.295,1.182,15.1-(i-1.5)*.331);
    const choices=snacks.map(prototype=>{
      const meal=new T.Group();
      for(const part of prototype){
        const portion=part.clone();portion.position.set(0,0,0);
        portion.castShadow=false;meal.add(portion);
      }
      counter.add(meal);return meal;
    });
    return {stop,choices,kind:null,age:0};
  });
  scene.add(counter);
  const none=[];
  const sample=[0,1,2,1];
  return (dt,a,book)=>{
    const lineup=a.id==="snack"?a.tray||none:book.done.includes("snack")?sample:none;
    counter.visible=lineup.length>0;
    plates.forEach((p,i)=>{
      const k=lineup[i];
      if(k!==p.kind){
        p.age=a.id==="snack"&&!still?0:1;p.kind=k;
        p.choices.forEach((piece,j)=>{piece.visible=j===k;});
      }
      if(k==null||p.age>1)return;
      p.age+=dt*2.5;
      const u=smooth(0,1,p.age),piece=p.choices[k];
      piece.position.lerpVectors(snacks[k][0].position,p.stop,u);
      piece.position.y+=.247*sin(u*PI);
      piece.rotation.y=(1-u)*.8;
      piece.rotation.z=.23*sin(u*PI);
    });
  };
}

function dipBowls(group){
  const sauces=new T.InstancedMesh(new T.CylinderGeometry(.098,.09,.013,26),
    new T.MeshStandardMaterial({roughness:.234}),4);
  const toppings=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
    new T.MeshStandardMaterial({roughness:.39}),180);
  const oil=new T.InstancedMesh(new T.SphereGeometry(1,7,4),new T.MeshStandardMaterial({
    roughness:.16,emissive:0x591600,emissiveIntensity:.41,
  }),121);
  const base=new T.Object3D(),color=new T.Color();
  const palettes=[
    [0xC27219,0xFFE2A1,0xEBBD67,0x88AE34],
    [0x9C170A,0xEB4412,0x8F170B,0xFFBC36],
    [0xBE8443,0xF4CC72,0xFFE6A2,0x594228],
  ];
  for(let j=0;j<oil.count;j++){
    const r=.181+.187*((j*.628)%1),a=j*7.341;
    base.scale.set(.007+.019*(.5+.5*cos(j*2.46)),.002,.008+.008*(j%2));
    base.position.set(r*cos(a),-.015,r*sin(a));
    base.rotation.y=j;
    base.updateMatrix();oil.setMatrixAt(j,base.matrix);
    oil.setColorAt(j,color.setHex([0xFF8229,0xBC1B04,0xE24C0D,0x7B2206][j%4]));
  }
  group.add(oil,sauces,toppings);
  let last=-1;
  return k=>{
    if(k===last)return;
    last=k;
    const palette=palettes[k];
    for(let i=0;i<4;i++){
      const a=.785+i*PI/2,x=-.735*cos(a),z=.735*sin(a);
      base.scale.setScalar(1);base.position.set(x,-.136,z);
      base.rotation.set(0,0,0);base.updateMatrix();
      sauces.setMatrixAt(i,base.matrix);sauces.setColorAt(i,color.setHex(palette[0]));
      for(let j=0;j<45;j++){
        const n=i*45+j,angle=n*2.4,r=.086*Math.sqrt(j/45);
        base.position.set(x+r*cos(angle),-.128+.002*cos(n*2.2),z+r*sin(angle));
        base.rotation.y=angle*.861;
        const size=k===2?.007:k===1?.011:.014;
        base.scale.set(size,.0046,.56*size);
        base.updateMatrix();toppings.setMatrixAt(n,base.matrix);
        toppings.setColorAt(n,color.setHex(palette[1+(j%3)]));
      }
    }
    for(const mesh of [sauces,toppings]){
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    }
  };
}

function chopsticks(group,i){
  const pair=new T.Group(),up=new T.Vector3(0,1,0);
  const stick=new T.MeshStandardMaterial({color:0x502115});
  const gilded=new T.MeshStandardMaterial({color:0xebaf55,metalness:.24});
  const amber=new T.MeshStandardMaterial({color:0xab2612});
  for(const s of [-1,1]){
    const staff=new T.Group();
    staff.position.z=s*.022;staff.rotation.x=.027*s;
    for(const [start,end,r1,r2,mat] of [
      [0,.506,.006,.013,stick],[.507,.651,.013,.014,amber],[.506,.521,.0135,.0135,gilded],[.651,.666,.014,.014,gilded],
    ]){
      const rod=new T.Mesh(new T.CylinderGeometry(r2,r1,end-start,8),mat);
      rod.position.y=(start+end)/2;staff.add(rod);
    }
    pair.add(staff);
  }
  pair.quaternion.setFromUnitVectors(up,new T.Vector3(.77,1,[.48,-.48,.07][i]).normalize());
  group.add(pair);
  return pair;
}

function supper(scene,still){
  const group=new T.Group();
  group.position.set(-6.97,1.027,.9);
  const bits=[],setSauce=dipBowls(group);
  for(let i=0;i<3;i++){
    const set=new T.Group();
    const mat=new T.MeshStandardMaterial({color:foods[i].color,roughness:.48});
    for(let j=0;j<3;j++){
      const shape=new T.Group();
      if(i===0){
        const root=new T.Shape();
        root.absarc(0,0,.058,0,PI*2);
        for(let q=0;q<7;q++){
          const hole=new T.Path();
          const angle=q*PI/3;
          hole.absarc(q===6?0:cos(angle)*.035,q===6?0:sin(angle)*.035,.01,0,2*PI,true);
          root.holes.push(hole);
        }
        const slice=new T.Mesh(new T.ExtrudeGeometry(root,{depth:.009,bevelEnabled:false,curveSegments:8}),mat);
        slice.rotation.x=-PI/2;
        shape.add(slice);
      }else if(i===1){
        for(let k=0;k<5;k++){
          const fold=new T.Mesh(new T.BoxGeometry(.09,.024,.026),mat);
          fold.position.set(.012*sin(k),0,(k-2)*.015);
          fold.rotation.x=.24*(k%2?1:-1);shape.add(fold);
        }
      }else{
        for(let k=-1;k<=1;k++){
          const shoot=new T.Mesh(new T.CylinderGeometry(.011,.008,.108,7),mat);
          shoot.rotation.z=1.11+k*.165;
          shoot.position.z=.019*k;shape.add(shoot);
        }
      }
      const a=i*2.094+.4*j;
      const offset=(j-1)*.057;
      const home=new T.Vector3(i===2?-.684:offset,-.166+.012*j,i===2?offset:i===0?.682:-.682);
      shape.userData={soup:new T.Vector3(.28*sin(a),-.006,.276*cos(a)),home};
      shape.rotation.y=a*.868;
      set.add(shape);
    }
    const pair=chopsticks(group,i);
    bits.push({set,pair,served:false,age:1,mat});group.add(set);
  }
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({
    color:0xff9f25,roughness:.21,transparent:true,opacity:.701,
  }),32);
  group.add(bubbles);scene.add(group);
  const m=new T.Object3D();
  return (t,dt,a,book)=>{
    const playing=a.id==="2";
    setSauce((playing?a.dip:null)??book.dip??0);
    for(let i=0;i<3;i++){
      const item=bits[i],{set,pair}=item;
      const value=a.heat?.[i],cooking=playing&&value!=null;
      const served=playing?!!a.plated?.[i]:book.done.includes("2");
      if(served!==item.served){
        item.served=served;item.age=served&&playing&&!still?0:1;
        item.mat.color.set(foods[i].color).multiplyScalar(served?.794:1);
      }
      item.age=clamp(item.age+dt*1.43);
      const u=served?1-smooth(0,1,item.age):cooking?still?1:smooth(0,.134,value):0;
      const arc=.308*sin(PI*u);
      set.children.forEach((shape,j)=>{
        const {home,soup}=shape.userData;
        shape.position.lerpVectors(home,soup,u);
        shape.position.y+=arc+u*.006*sin(t*4+i+j);
        shape.rotation.z=.677*arc+.097*cos(t*2.9+i+j)*u;
        shape.rotation.x=(1-u)*.164;
      });
      pair.visible=arc>.02;
      if(pair.visible)pair.position.copy(set.children[1].position);
    }
    for(let j=0;j<32;j++){
      const r=.21+.149*((j*.618)%1);
      const u=(t*1.16+j*.09211)%1;
      m.scale.setScalar(.017*sin(PI*u));
      m.position.set(r*cos(j*3.574),-.014+u*.004+.023*u*u,r*sin(j*3.574));
      m.updateMatrix();bubbles.setMatrixAt(j,m.matrix);
    }
    bubbles.instanceMatrix.needsUpdate=true;
  };
}

// The backdrop at n = 11.41 is solid on both sides. Reject an object only
// when the whole of its bounding box projects onto that physical screen.
export function behindTheatre(eye,box){
  const wall=-11.41;
  const {x,y,z}=eye;
  if(z>wall?box.max.z>=wall:box.min.z<=wall)return false;
  for(const face of [box.min.z,box.max.z]){
    const u=(wall-z)/(face-z);
    if(u<=0||u>=1)return false;
    if(x+(box.min.x-x)*u< -5.73||x+(box.max.x-x)*u>5.73)return false;
    if(y+(box.max.y-y)*u>5.31)return false;
  }
  return true;
}

// The plaster end walls and rear walls close each shop on three sides.
// Only reject an entire box when all eight of its corners lie in a wall's
// shadow cone. Keep the openings between the courtyard and the lane clear.
export function behindShops(eye,box){
  if(eye.y>6.32||box.min.y<-.38)return false;
  const onSide=box.min.x>4.83?1:box.max.x< -4.83?-1:0;
  if(!onSide)return false;
  const x=eye.x*onSide;
  const near=onSide>0?box.min.x:-box.max.x,far=onSide>0?box.max.x:-box.min.x;
  const height=box.max.y-eye.y;
  if(x<10.1&&near>10.1){
    const a=(10.1-x)/(near-x),b=(10.1-x)/(far-x);
    if(eye.y+height*a<6.32&&[a,b].every(u=>eye.z+(box.min.z-eye.z)*u> -2.57&&eye.z+(box.max.z-eye.z)*u<18.6))return true;
  }
  for(const z of [-2.58,4.38,4.52,11.48,11.62,18.58]){
    if(eye.z>z?box.max.z>=z:box.min.z<=z)continue;
    const a=(z-eye.z)/(box.min.z-eye.z),b=(z-eye.z)/(box.max.z-eye.z);
    if(a<=0||b<=0||a>=1||b>=1||eye.y+height*Math.max(a,b)>6.32)continue;
    if(Math.min(x+(near-x)*a,x+(near-x)*b)>4.84&&Math.max(x+(far-x)*a,x+(far-x)*b)<10.12)return true;
  }
  return false;
}

// A compact index-only level for distant static details on smaller devices.
// Reuse the original quantised vertices, preserve the source triangles in the
// first range and swap draw ranges without allocating GPU buffers as we walk.
export function distantDetail(mesh){
  const geometry=mesh.geometry,indices=geometry.index?.array;
  // Thin embroidery shares a single plane with the backdrop. Collapsing its
  // vertices can erase a whole gold thread even from the entrance to the lane.
  if(!indices||indices.length<1200||/^Stage_(CarvedGallery|EmbroideredSilk)/.test(mesh.name))return;
  const p=geometry.attributes.position;
  const size=mesh.name.endsWith("__Leaf")?.029:
    /^(Stage_FlyingEaves|Skyline_|Court_Workshops|Quay_)/.test(mesh.name)?.089:.048;
  const scale=mesh.scale.x/size;
  const grid=new Map(),remap=new Uint32Array(p.count);
  for(let i=0;i<p.count;i++){
    const x=Math.round(p.getX(i)*scale),y=Math.round(p.getY(i)*scale),z=Math.round(p.getZ(i)*scale);
    const key=x+65536*y+4294967296*z;
    const known=grid.get(key);
    if(known===undefined){grid.set(key,i);remap[i]=i;}else remap[i]=known;
  }
  const far=new indices.constructor(indices.length);
  let count=0;
  for(let i=0;i<indices.length;i+=3){
    const a=remap[indices[i]],b=remap[indices[i+1]],c=remap[indices[i+2]];
    if(a===b||a===c||b===c)continue;
    far[count++]=a;far[count++]=b;far[count++]=c;
  }
  if(!count||count>indices.length*.708)return;
  const packed=new indices.constructor(indices.length+count);
  packed.set(indices);packed.set(far.subarray(0,count),indices.length);
  geometry.setIndex(new T.BufferAttribute(packed,1));
  geometry.userData.sourceCount=indices.length;
  geometry.setDrawRange(0,indices.length);
  const threshold=size*116;
  return (distance,lens)=>{
    const farEnough=distance>Math.max(5,threshold*lens*(geometry.drawRange.start?.91:1.03));
    geometry.setDrawRange(farEnough?indices.length:0,farEnough?count:indices.length);
  };
}

// Bounding spheres alone are loose for long walls. Keep both the real and
// reflected frusta, and restore all casters on a new solar shadow pass.
function cullArchitecture(zone,model,env,low){
  model.updateMatrixWorld(true);
  const mirror=zone!=="grove";
  const height=zone==="garden"?-.32:0;
  const chunks=model.children.filter(o=>o.isMesh&&!o.name.startsWith("Loom_Shuttle")).map(mesh=>{
    const box=new T.Box3().setFromObject(mesh);
    const reflection=box.clone();
    reflection.min.y=2*height-box.max.y;
    reflection.max.y=2*height-box.min.y;
    return {mesh,box,reflection,detail:low?distantDetail(mesh):null};
  });
  const volume=new T.Frustum(),last=new T.Matrix4(),next=new T.Matrix4();
  let dirty=true;
  return camera=>{
    if(env.shadowPending()){
      for(const {mesh,detail} of chunks){mesh.visible=true;detail?.(0,1);}
      dirty=true;return;
    }
    next.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!dirty&&last.equals(next))return;
    dirty=false;last.copy(next);
    volume.setFromProjectionMatrix(next);
    for(const {mesh,box,reflection,detail} of chunks){
      const inside=volume.intersectsBox(box)||mirror&&volume.intersectsBox(reflection);
      mesh.visible=inside&&!(zone==="main"&&(behindTheatre(camera.position,box)||behindShops(camera.position,box)));
      if(mesh.visible&&detail)detail(box.distanceToPoint(camera.position),camera.projectionMatrix.elements[5]);
    }
  };
}

// A pair of mirrored performers. Each fan pivots about the solved palm,
// including while the body leans or bows. The stage master's normal prop is
// untouched so leaving the lesson restores the freely looping performance.
function rehearsal(rig,sign,original){
  const {j}=rig,side=sign>0?"R":"L",hand=j["palm"+side];
  const reach=armReach(rig,side),other=armReach(rig,sign>0?"L":"R");
  const fan=original.clone(),grip=new T.Vector3(),palm=new T.Vector3(),elbow=new T.Vector3();
  fan.scale.setScalar(sign<0?.878:1);
  fan.visible=false;j.body.add(fan);
  const open=[.644,1.603,.283,.95];
  const sweep=[-.167,1.424,.451,1.948];
  const pose=[.531,.964,.314,-.316];
  const raised=[.323,1.867,.304],hip=[.228,.99,.232];
  const across=[.505,1.406,.332],relaxed=[.341,.889,.243];
  return (active,move,weight)=>{
    fan.visible=active;
    if(sign>0)original.visible=!active;
    if(!active)return;
    const u=move<0?0:weight;
    const goal=move===0?open:move===1?sweep:pose;
    const spare=move===0?hip:move===1?across:raised;
    j.body.rotation.y=sign*(move===1?-.293:move===0?.145:0)*u;
    j.body.rotation.z=sign*(move===2?.144:move===1?-.125:.035)*u;
    j.head.rotation.y=sign*(move===1?-.164:.28)*u;
    j.head.rotation.z=sign*(move===2?-.177:.076)*u;
    j.head.rotation.x=move===0?-.141*u:.064;
    j["leg"+side].rotation.z=sign*(.104+u*(move===2?.283:.062));
    j["leg"+(sign>0?"L":"R")].rotation.z=-sign*.082;
    j.body.position.y=move===2?-.038*u:0;
    j["leg"+side].rotation.x=move===2?-.242*u:0;
    j["shin"+side].rotation.x=move===2?.368*u:0;
    rig.face.set(move>=0&&weight>.273?move:sign>0?3:-1);
    grip.set(sign*(.379+(goal[0]-.379)*u),1.073+(goal[1]-1.073)*u,.302+(goal[2]-.302)*u);
    reach(j.body.localToWorld(grip));
    elbow.fromArray(relaxed).lerp(palm.fromArray(spare),u);elbow.x*=-sign;
    other(j.body.localToWorld(elbow));
    hand.localToWorld(palm.set(0,-.072,.016));
    fan.position.copy(j.body.worldToLocal(palm));
    fan.rotation.set(-.091,sign*(.333-.327*u),PI-sign*(PI/2-(.01+(goal[3]-.01)*u)),"YXZ");
  };
}

// Measure the boot in world space after the gait has bent both joints.
// Raise the leg independently of the body when its toe meets a higher tread.
const sole=new T.Vector3();
function plantBoots(hero,zone){
  hero.root.updateMatrixWorld(true);
  for(const side of ["L","R"]){
    const leg=hero.j["leg"+side],shin=hero.j["shin"+side];
    let raise=-Infinity;
    for(const z of [-.106,.041,.189]){
      sole.set(0,-.39,z).applyMatrix4(shin.matrixWorld);
      raise=Math.max(raise,bootSupport(zone,sole.x,-sole.z)-sole.y);
    }
    // Keep the swinging foot free. The heel can lower onto the next step
    // without dragging the entire coat or the camera down with it.
    leg.position.y+=clamp(raise/hero.scale,-.054,.25);
  }
}

export function scenery(scene,zone,model,library,env,low,still){
  const cast=marionettes(library,env,zone.id,low),inhabitants=[],walkers=[];
  const signs=signage(scene,zone.id,still);
  branchlets(scene,model,low,env.uniforms);
  const air=atmosphere(scene,zone.id,low,still,env.uniforms);
  let book,dan,sun,star,props,lanterns;
  const guest=(name,x,n,yaw,scale=.978,z=0,seated=false,busy=false)=>{
    const rig=cast.cast(name,x,n,yaw*degree,scale,z,busy?0:inhabitants.length%8+1);
    inhabitants.push({rig,seated,busy});return rig;
  };
  const passer=(name,x,n,endX,endN,offset,scale)=>{
    const rig=cast.cast(name,x,n,0,scale,0,[8,4,3,5][walkers.length]);
    walkers.push({rig,x,n,endX,endN,offset,span:distance([x,n],[endX,endN])});
  };
  if(zone.id==="main"){
    dan=cast.cast("Dan",0,8.753,0,1.079,.815);
    guest("Mei",-5.53,-8,90,.934,.062,false,true);
    guest("Bai",5.53,-8,-90,.965,.062,false,true);
    guest("Shu",-5.48,-15.1,90,.997,.063,false,true);
    guest("Yu",-7.99,-1.08,85,.947,.063,false,true);
    guest("Bai",7.82,9.46,0,.95,.008,true);
    guest("Shu",5.12,-15.34,-71,.934,.065);
    guest("Mei",5.21,-1.63,-100,.89,.065);
    // A pair on the apron, one turning to talk to the other.
    const applause=spectators([
      guest("Yu",2.105,3.126,-148,.887),
      guest("Shu",2.907,2.519,-175,.975),
      guest("Bai",-2.72,3.81,157,.946),
    ]);
    passer("Mei",-2.29,-15.74,-1.68,2.61,8.3,.897);
    passer("Shu",1.72,1.04,2.297,-16.55,6.041,.984);
    if(!low){
      passer("Yu",-.82,-16.73,-1.25,-2.69,2.02,.939);
      passer("Bai",.774,-2.05,1.085,-15.46,2.548,.923);
      guest("Yu",-2.78,-13.87,-90,.849);
      guest("Mei",-7.8,7.28,179,.88,0,true);
      guest("Shu",-7.81,9.512,6,.944,0,true);
    }
    guest("Mei",-21.718,18.342,142,.977,.005,false,true);
    guest("Yu",-15.146,19.098,-57,.939,.005);
    guest("Mei",-6.558,22.327,38,.924,.052,false,true);
    guest("Shu",7.643,22.587,-56,.987,.052,false,true);
    if(!low)passer("Yu",-7.941,16.21,7.38,17.163,5.649,.946);
    lanterns=lanternWorkshop(scene,model,low,still);
    const dinner=supper(scene,still),snack=breakfast(scene,model,still);
    const pitch=installPitch(scene,still);
    props=(t,dt,action,book)=>{
      dinner(t,dt,action,book);snack(dt,action,book);
      pitch(t,action.pitch);
      if(!still)applause(t,action);
    };
  }else if(zone.id==="garden"){
    const host=guest("Bai",-6.796,.036,90,.972,.063,false,true);
    guest("Mei",-2.96,5.877,107,.961);
    const patron=guest("Yu",-8.24,3.104,11,.93,.062,true);
    const sip=teahouseGuest(scene,model,patron);
    guest("Shu",-8.24,-3.106,175,.97,.062,true);
    passer("Yu",1.41,8.308,1.13,-3.42,5.383,.916);
    guest("Shu",28.916,-.976,-75,.926,.724,false,true);
    passer("Bai",25.992,-8.83,26.124,8.753,6.18,.991);
    if(!low){
      passer("Mei",3.64,19.14,24.215,19.14,3.62,.926);
      passer("Shu",23.726,-19.14,3.726,-19.14,8.331,.945);
    }
    const tea=teaService(scene,model,host),boat=installBoat(scene,model,still,env);
    const flight=installFlight(scene,model,still);
    props=(t,dt,action,book)=>{
      tea(t,dt,action,book);boat(t,action,book);sip(t);
      flight(t,dt,action,book);
    };
  }else{
    sun=cast.cast("Panda",-6.95,-7,1.37,1.03,.361);
    star=cast.cast("Panda",7.15,13,-1.72,.94,1.186);
    guest("Mei",2.69,-10.89,-81,.93);
    guest("Shu",-2.58,11.37,97,.953);
    passer("Bai",1.38,-13.44,1.13,15.06,9.18,.975);
  }
  const cull=cullArchitecture(zone.id,model,env,low);
  const hero=cast.cast("Lan",0,0,0,.887);
  const hips=[hero.j.legL,hero.j.legR].map(leg=>({leg,rest:leg.position.y}));
  const lead=dan&&rehearsal(dan,1,dan.j.fan);
  const pupil=dan&&rehearsal(hero,-1,dan.j.fan);
  for(const r of cast.rigs)scene.add(r.root);
  const clothe=cast.embroider(scene,hero);
  const underSky=rainScene(scene,zone.id,model,env.uniforms,low,still);
  const covered=new Map();
  function shelter(rig,i,t,exposed){
    if(!exposed&&!covered.has(rig))return;
    if(!covered.has(rig))covered.set(rig,cast.carry(rig,[null,0x14727d,0xeca74d,0xac3d60,0x5165a9][i%5],i%2?"L":"R"));
    covered.get(rig)(!!exposed,t,i===0&&book.done.includes("loom")?silks[book.silk]?.silk:null);
  }
  function update(data){book=data;signs.update(book);clothe(book);}
  function frame(t,dt,action,camera,celebrate,avatar){
    cull(camera);
    const base=still ? .91 : t;
    const x=camera.position.x,n=-camera.position.z;
    const lesson=action.id==="school";
    const duet=action.id==="duet"||lesson;
    const stance=action.stance||0;
    for(const {leg,rest} of hips)leg.position.y=rest;
    hero.root.visible=duet||!!avatar?.visible;
    hero.nod(base,still||duet?0:avatar?.stride||0);
    const [hx,hn]=duet?[lesson?-.682:-.577,8.251]:hero.root.visible?avatar.pos:[x,n];
    hero.face?.set(duet?action.tryMask??-1:-1);
    if(duet){
      hero.z=.815;
      hero.root.position.set(hx,hero.z,-hn);
      hero.root.rotation.y=.173;
      resident(hero,base,{wave:stance===0||stance===3?1:0,work:stance===1?1:0});
      const {armL,armR,wristL,wristR,head}=hero.j;
      if(stance===0){
        armR.rotation.z=.423;wristR.rotation.z=.53;
        armL.rotation.z=-1.28;wristL.rotation.z=-1.156-.39*sin(base*4);
      }
      if(stance===2){
        armL.rotation.z=-1.36;wristL.rotation.z=-.48;
        armR.rotation.z=.81;wristR.rotation.z=.59;
      }
      if(stance===3){armR.rotation.z=.99;wristR.rotation.z=1.37;}
      head.rotation.z=stance===0?-.089:stance===2?.13:0;
    }else if(hero.root.visible){
      hero.j.head.rotation.z=0;
      hero.z=strideHeight(zone,hx,hn);
      hero.root.position.set(hx,hero.z,-hn);
      const waving=action.fitted||action.id==="photo"&&action.portrait;
      hero.root.rotation.y=waving?Math.atan2(x-hx,hn-n):PI-avatar.heading*degree;
      resident(hero,base,{walking:avatar.stride,phase:avatar.phase,stairs:avatar.stairs,wave:waving?1:0});
      if(avatar.stairs)plantBoots(hero,zone);
    }
    const visible=hero.root.visible&&!duet&&!(action.fitted||action.id==="photo"&&action.portrait);
    const outside=underSky(hx,hn,visible);
    shelter(hero,0,base,visible&&outside);
    function inTheWay(px,py,radius=.44){
      const portion=clamp(((px-x)*(hx-x)+(py-n)*(hn-n))/Math.max(.001,(hx-x)**2+(hn-n)**2));
      return Math.hypot(px-x-portion*(hx-x),py-n-portion*(hn-n))<radius;
    }
    if(dan){
      perform(dan,base,{...action,duet,active:action.id==="5",still});
      if(lesson)dan.root.position.x=.641;
      const cue=lessonPose(action.lesson,still);
      lead(lesson,cue.master,cue.weight);
      pupil(lesson,cue.guest,cue.weight);
    }
    if(sun){
      pandaPose(sun,base,false);
      pandaPose(star,base+.59,true);
    }
    for(const [i,{rig,seated,busy}] of inhabitants.entries()){
      const facing=Math.atan2(hx-rig.x,rig.y-hn)/degree;
      const near=clamp(4.058-Math.hypot(hx-rig.x,hn-rig.y));
      const wave=still||seated||action.id?0:near*smooth(.36,.88,sin(i*1.14+base*1.5));
      const look=clamp(delta(rig.yaw/degree,facing)/58,-1,1)*near;
      rig.root.visible=Math.hypot(x-rig.x,n-rig.y)>.641&&!inTheWay(rig.x,rig.y)&&!(action.drawing&&rig.who==="Mei");
      resident(rig,base+.753*i,{look,seated,wave,work:busy?.794*(1-wave):seated?.57:.07});
    }
    const rainy=env.uniforms.rain.value>.5;
    for(const [number,{rig,x:x0,n:n0,endX,endN,offset,span}] of walkers.entries()){
      const trip=span/1.048;
      const cycle=(base+offset)%(trip*2+6);
      const returning=cycle>trip+3;
      const leg=returning?cycle-trip-3:cycle;
      const u=returning?1-clamp(leg/trip):clamp(leg/trip);
      const px=x0+(endX-x0)*u,py=n0+(endN-n0)*u;
      const forward=actorYaw(endX-x0,endN-n0);
      // Use a fixed lateral axis on both legs, including during the turn.
      const dir=forward+(returning?PI:0);
      const side=Math.sign((px-hx)*cos(forward)+(py-hn)*sin(forward))||1;
      const clearance=1-smooth(rainy?.726:.33,rainy?2.116:1.683,Math.hypot(px-hx,py-hn));
      if(!rig.avoid||clearance<.034)rig.side=side;
      rig.avoid=(rig.avoid||0)+(clearance*(rainy?1.074:.638)-(rig.avoid||0))*(1-Math.exp(-dt*9));
      const shift=rig.avoid*rig.side;
      const [wx,wn]=slide(zone,[px,py],shift*cos(forward),shift*sin(forward));
      const s=clamp((trip-leg)*4)*clamp(leg*4);
      const d=Math.hypot(x-wx,n-wn);
      rig.root.visible=d>(rainy?1.29:.61)&&!inTheWay(wx,wn,rainy?1.092:.44)&&(!action.id||action.id==="photo"||!!action.parade);
      rig.root.position.x=wx;
      rig.root.position.z=-wn;
      if(zone.id==="garden")rig.root.position.y=rig.z=standingHeight(zone,wx,wn);
      // Turn while paused, so the very first moving frame faces the destination.
      rig.root.rotation.y=dir+PI*smooth(trip+2.23,trip+2.98,leg);
      resident(rig,base+offset,{walking:still?0:s,look:clamp(2.51-d)*.62,wave:!still&&leg>trip+.58&&leg<trip+2.39?.816:0});
      shelter(rig,number+1,base+offset,rainy&&rig.root.visible);
    }
    signs.frame(base,action);
    lanterns?.(base,action,book,camera,celebrate);
    props?.(base,dt,action,book);
    air.frame(camera,base,cast.rigs.filter(r=>r.root.visible),celebrate);
  }
  // Reserve the space occupied by stationary residents in both keyboard
  // and guided routes. The camera can still see over them.
  const people=inhabitants.map(({rig:{x,y}})=>[x-.18,y-.18,x+.18,y+.18]);
  return {frame,update,people,dispose(){cast.dispose();air.dispose();}};
}


// Instanced bamboo shafts, silk bindings and polished tips. The guide beads
// and the released dart are sampled on the same flight path in metres.
function installPitch(scene,still){
  const root=new T.Group();
  scene.add(root);
  const bead=new T.InstancedMesh(new T.SphereGeometry(1,7,5),
    new T.MeshBasicMaterial({color:0xffedaf,transparent:true,depthWrite:false,opacity:.89}),23);
  const ring=new T.Mesh(new T.RingGeometry(.92,1,64),new T.MeshBasicMaterial({
    color:0xffdf69,side:T.DoubleSide,transparent:true,opacity:.91,depthWrite:false,
  }));
  ring.rotation.x=-PI/2;
  root.add(bead,ring);
  const parts=[];
  for(const [radius,len,y,tone] of [[.016,.836,.419,0xffd07b],[.018,.076,.039,0xa66217],
    [.018,.083,.629,0xbe3315],[.023,.173,.812,0xbe3315],[.026,.018,.744,0xffe596]]){
    const mesh=new T.InstancedMesh(new T.CylinderGeometry(radius,radius*.967,len,10),
      new T.MeshStandardMaterial({color:tone===0xbe3315?0xffffff:tone,roughness:.49,
        emissive:tone,emissiveIntensity:tone===0xbe3315?.19:.29}),6);
    mesh.frustumCulled=false;
    parts.push({mesh,y,binding:tone===0xbe3315});
    root.add(mesh);
  }
  const mat=new T.Matrix4(),offset=new T.Matrix4(),obj=new T.Object3D();
  const up=new T.Vector3(0,1,0),axis=new T.Vector3();
  const tones=[new T.Color(0xff3919),new T.Color(0x19caff)];
  bead.frustumCulled=false;
  return (t,run)=>{
    root.visible=!!run;
    if(!run)return;
    const selected=run.selected,pot=pots[selected],target=targets[selected];
    const flying=run.phase==="fly",active=run.phase==="hold"||run.phase==="pick";
    const arrow=run.shots.at(-1);
    const guide=flying?arrow:castDart(selected,run.phase==="hold"?run.power:target.center);
    const struck=flying&&run.elapsed>=arrow.impact;
    bead.visible=(active||flying)&&!struck;
    if(bead.visible){
      bead.material.color.setHex(guide.hit?0xffde74:0xfff9e1);
      for(let i=0;i<23;i++){
        const time=guide.impact*(i+1)/23;
        const [x,n,h]=flyingTip(guide,time);
        const size=flying&&time>run.elapsed?0:(i===22?.044:.017+.004*i/23);
        mat.makeScale(size,size,size).setPosition(x,h,-n);
        bead.setMatrixAt(i,mat);
      }
      bead.instanceMatrix.needsUpdate=true;
    }
    ring.visible=active||flying;
    if(ring.visible){
      const glow=struck&&arrow.hit?clamp((run.elapsed-arrow.impact)/.558):0;
      ring.position.set(pot.x,pot.h+.028+.54*glow,-pot.n);
      ring.scale.setScalar(pot.r+.092+(still?0:.019*sin(t*5))+.58*glow);
      ring.material.opacity=.96*(1-glow);
      ring.material.color.setHex(guide.hit?0xffe77d:0xffad48);
    }
    for(const [i,shot] of run.shots.entries()){
      const view=dartPose(shot,shot===arrow?run.elapsed:2);
      const [x,n,h]=view.tip,[dx,dn,dh]=view.axis;
      obj.position.set(x,h,-n);
      obj.quaternion.setFromUnitVectors(up,axis.set(dx,dh,-dn));
      obj.updateMatrix();
      for(const {mesh,y,binding} of parts){
        mesh.setMatrixAt(i,mat.multiplyMatrices(obj.matrix,offset.makeTranslation(0,y,0)));
        if(binding)mesh.setColorAt(i,tones[shot.player]);
      }
    }
    for(const {mesh} of parts){
      mesh.count=run.shots.length;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  };
}
