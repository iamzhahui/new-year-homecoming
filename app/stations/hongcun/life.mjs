import * as T from "three";
import { rooms, world, room, homes, channels, heightAt, stands, byId } from "./village.mjs";
import { batch, canvasMap, randomStream, vec } from "./matter.mjs";
import { sculpt, fish, person, disposeGroup } from "./models.mjs";
import { couplets, sampleLamp } from "./pigments.mjs";
import { clear, distance } from "./walk.mjs";

const residents = [
  ["bridge",-5.6,-49.5,1], ["shore",-4.9,-21,2],
  ["academy",-25.9,-13.3,5], ["canal",-15.9,-5.2,3],
  ["moon",2,4,1],["corner",14.9,14.4,3],
  ["hall",-2,26,5],["carving",-20,26.5,4],
  ["trees",-35.1,26.9,4],["market",30.7,26.8,4],
  ["breakfast",23.3,-15.5,3],["lantern",24.7,-4,1],
  ["paper",-22,8.1,5],["window",24.1,14.9,2],
  ["tea",16.2,36.1,3],["inn",-10.8,-6.5,4],
];

function lamps(scene){
  const cloth=canvasMap(256,(ctx,n)=>{
    const silk=ctx.createLinearGradient(0,0,0,n);
    for(const [at,c] of [[0,"#7d1a0c"],[.22,"#df351b"],[.51,"#ff8e44"],[.8,"#ea401e"],[1,"#781606"]])silk.addColorStop(at,c);
    ctx.fillStyle=silk;ctx.fillRect(0,0,n,n);
    for(let i=0;i<16;i++){
      ctx.fillStyle="#75191199";ctx.fillRect(i*16,0,2,n);
      ctx.fillStyle="#ffd68788";ctx.fillRect(i*16+2,0,1,n);
    }
    ctx.fillStyle="#ffc661";
    for(const y of [49,55,198,204])ctx.fillRect(0,y,n,2);
  });
  const red=new T.MeshLambertMaterial({map:cloth,emissiveMap:cloth,emissive:0xffe6b9,emissiveIntensity:.2});
  const silk=batch(scene,new T.SphereGeometry(1,16,10),red);
  const gold=batch(scene,new T.CylinderGeometry(1,1,1,10),new T.MeshBasicMaterial());
  const line=batch(scene,new T.CylinderGeometry(.5,.5,1,5),new T.MeshLambertMaterial());
  const glowMap=canvasMap(128,(ctx,n)=>{
    const g=ctx.createRadialGradient(64,64,1,64,64,64);
    g.addColorStop(0,"#ffefb4");g.addColorStop(.21,"#f9934b88");g.addColorStop(1,"#fa5b1000");
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
  });
  const sources=[];
  function add(x,y,h,r=.27){
    const p=vec(x,y,h);
    silk.add(p,r,r*.99,r,0xffc6ae);
    for(const s of [-1,1]){
      gold.add(vec(x,y,h+s*r*.935),r*.49,r*.14,r*.49,0xffbd52);
      gold.add(vec(x,y,h+s*r*.77),r*.674,r*.047,r*.674,0xffdc7a);
    }
    line.add(vec(x,y,h+r*1.57),.028,r*1.31,.028,0x452a23);
    gold.add(vec(x,y,h-r*1.37),r*.082,r*.82,r*.082,0xaf251a);
    gold.add(vec(x,y,h-r*1.71),r*.142,r*.51,r*.14,0xf74e1f);
    sources.push(p);
  }
  for(const r of rooms) {
    for (const s of [-1,1]){
      const [x,y]=world(r,s*(r.w/2-1.04),-.67);
      add(x,y,r.loft?3.36:3.39,r.id==="hall"?.34:.316);
      const inside=world(r,s*(r.w*.28),r.d-2.45);
      add(...inside,r.loft?5.32:3.16,.269);
    }
  }
  for(const [l,b,r,t,,rot] of homes) {
    const side=rot===0||rot===180;
    const x=side?(r+l)/2+1.25:rot>0?r+.52:l-.52;
    const y=side?(rot===0?b-.55:t+.55):(b+t)/2;
    const limit=side?3.11:3.08;
    line.join(vec(x,y,limit),vec(x-.54*Math.sin(rot*Math.PI/180),y+.54*Math.cos(rot*Math.PI/180),limit),.057,0x563523);
    add(x,y,2.56,side?.257:.237);
  }
  for(const [x,y] of stands) add(x<32?x+1.07:x-1.07,y+.95,2.21,.208);
  for(const y of [22.6,26.9,31.22]){
    for(let k=0;k<7;k++){
      const height=i=>4.35+.052*(i-3.5)**2;
      const x=29.5+k*1.17;
      line.join(vec(x,y,height(k)),vec(x+1.17,y,height(k+1)),.02,0x352924);
      if(k>0)add(x,y,height(k)-.46,.255);
    }
  }
  silk.build();gold.build();line.build();
  const gp=new T.BufferGeometry().setFromPoints(sources);
  const haze=new T.Points(gp,new T.PointsMaterial({
    color:0xff8031,size:2.4,map:glowMap,transparent:true,opacity:.36,
    blending:T.AdditiveBlending,depthWrite:false,
  }));
  scene.add(haze);
  return {red,haze,sources};
}

function writing(scene,content,x,y,z,w,h,horizontal=false) {
  const map=canvasMap(horizontal?512:96,(ctx,n,d)=>{
    ctx.fillStyle="#a71f16";
    ctx.fillRect(0,0,n,d);
    ctx.lineWidth=4;
    ctx.strokeStyle="#ffbe59";
    ctx.strokeRect(5,5,n-10,d-10);
    ctx.fillStyle="#ffe093";
    ctx.font=`bold ${horizontal?76:68}px "STKaiti","KaiTi",serif`;
    ctx.textAlign="center";ctx.textBaseline="middle";
    [...content].forEach((c,i)=>ctx.fillText(c,horizontal?n*(i+.5)/content.length:n/2,
      horizontal?d/2:d*(i+.5)/content.length));
  },horizontal?96:768);
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  sign.position.copy(vec(x,y,z));
  scene.add(sign);
  return sign;
}

function floatingPlum(scene) {
  const random=randomStream(2027);
  const drifts=[];
  for(const path of channels)for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1], [a,b]=path[i];
    const length=Math.hypot(x-a,y-b);
    for(let j=0;j<length*1.4;j++) drifts.push({
      x,y,dx:a-x,dy:b-y,offset:random(),speed:(.36+.17*random())/length,wander:(random()-.5)*.71,
    });
  }
  const petals=new T.InstancedMesh(new T.CircleGeometry(.069,5),
    new T.MeshBasicMaterial({side:T.DoubleSide}),drifts.length);
  const obj=new T.Object3D();
  drifts.forEach((_,i)=>petals.setColorAt(i,new T.Color(i%3===0?0xffdf9b:0xfd7363)));
  petals.frustumCulled=false;
  scene.add(petals);
  return t=>{
    drifts.forEach(({x,y,dx,dy,offset,speed,wander},i)=>{
      const u=(offset+t*speed)%1;
      obj.position.set(x+u*dx+(dx?0:wander),-.287+Math.sin(i+t)*.009,-y-u*dy+(dy?0:wander));
      obj.rotation.set(-Math.PI/2,0,t*speed+i);
      obj.updateMatrix();petals.setMatrixAt(i,obj.matrix);
    });
    petals.instanceMatrix.needsUpdate=true;
  };
}

function shopDetails(scene) {
  for(const [i,x,y,z] of [[0,19.7,-2.75,2.48],[1,23.6,-7.1,2.51],[2,24.6,-3.35,2.33]]) {
    const f=fish({...sampleLamp,tone:i,shape:i%2,scales:[0,i,2,i]});
    f.position.copy(vec(x,y,z));
    f.rotation.y=-1.3;
    scene.add(f);
  }
  const pole=sculpt(({block})=>{
    block(0x65432b,0,1.18,0,.14,2.37,.14);
    block(0x492e23,0,2,0,2.01,.58,.13);
    block(0x492e23,0,1.28,0,2.01,.58,.13);
  });
  pole.position.copy(vec(-38.4,27.3,0));scene.add(pole);
  writing(scene,"南湖", -38.4,27.22,2,1.91,.51,true);
  writing(scene,"月沼", -38.4,27.22,1.28,1.91,.51,true);
}

export function villageLife(scene,low) {
  const bulbs=lamps(scene);
  const petals=floatingPlum(scene);
  const rain=skywellRain(scene);
  shopDetails(scene);
  const people=residents.map(([id,x,y,skin],i)=>{
    const npc=person(skin);
    const pos=vec(x,y,heightAt(x,y)+.04);
    npc.body.position.copy(pos);
    const spot=byId[id];
    npc.body.rotation.y=Math.atan2(spot.x-x,y-spot.y);
    npc.body.scale.setScalar([.96,.89,1.02][i%3]);
    scene.add(npc.body);
    return {...npc,id,x,y};
  });
  const team=Array.from({length:low?3:5},(_,i)=>{
    const companion=person(i%5+1);
    companion.carry({...sampleLamp,tone:i%4,shape:i%2,scales:[2,i%4,i%4,2]});
    scene.add(companion.body);
    companion.body.visible=false;
    return companion;
  });
  const player=person(),visitor=person(1);
  visitor.body.visible=false;
  scene.add(player.body,visitor.body);
  let friendPose,seenWave=0,waved=-10,now=0;
  function animateFriend(t,state,still){
    const friend=state.room?.partner;
    visitor.body.visible=!!friend&&!friend.away;
    if(!visitor.body.visible){
      friendPose=null;seenWave=0;
      return;
    }
    const {pos,yaw,walking,lamp,wave}=friend;
    visitor.carry(state.photo==="home"&&indoors?null:lamp);
    if(seenWave!==wave){seenWave=wave;waved=t;}
    if(!friendPose||distance(pos,friendPose)>3.8||still||!clear(friendPose,pos))friendPose=pos;
    else {
      const step=1-Math.exp(-Math.min(.13,t-now)*11.5);
      friendPose=friendPose.map((v,i)=>v+(pos[i]-v)*step);
    }
    now=t;
    let [u,v]=friendPose;
    if(distance(state.pos,friendPose)<.79){
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const q=[u+a,v+b];
        if(distance(q,state.pos)>.9&&clear(friendPose,q)){[u,v]=q;break;}
      }
    }
    visitor.body.position.copy(vec(u,v,heightAt(u,v)+.035));
    visitor.body.rotation.y=Math.PI-yaw;
    visitor.pose(t,walking,still,t-waved<2.2,t-waved<1.6?.8:0);
  }
  const carriedLight=new T.PointLight(0xff8836,0,5);
  const lit=new T.PointLight(0xff9945,0,6);
  scene.add(carriedLight,lit);
  const decor=new T.Group();
  scene.add(decor);
  let previous, indoors;
  function dress(save,photo) {
    player.carry(save.carry&&!(photo==="home"&&save.home.lamp)?save.lamp:null);
    const key=JSON.stringify([save.home,save.meet]);
    if(previous===key)return;
    previous=key;
    for(const child of [...decor.children]) disposeGroup(child);
    indoors=null;
    const inn=room("inn");
    const {lamp,side,couplet,basket}=save.home;
    if(lamp) {
      indoors=fish(lamp);
      indoors.position.copy(vec(inn.x+side*2.36,inn.y-.81,2.21));
      indoors.scale.setScalar(.81);
      indoors.rotation.y=side>0?Math.PI:0;
      decor.add(indoors);
    }
    if(couplets[couplet]) {
      const [upper,lower,across]=couplets[couplet];
      writing(decor,upper,inn.x+1.52,inn.y-.305,1.53,.32,2.55);
      writing(decor,lower,inn.x-1.52,inn.y-.305,1.53,.32,2.55);
      writing(decor,across,inn.x,inn.y-.378,2.87,2.54,.408,true);
    }
    if(basket?.length){
      const bowl=sculpt(({rod,orb})=>{
        rod(0xc69658,0,.12,0,.49,.24,.49);
        basket.forEach((kind,i)=>orb([0xf2e2c2,0xff7821,0xe04a32,0xc28545,0x9f703a][kind],
          .23*Math.cos(i*2.1),.28,.23*Math.sin(i*2.1),.176,.157,.182));
      });
      bowl.position.copy(vec(-12.3,-5.72,1.02));
      decor.add(bowl);
    }
    if(save.meet && byId[save.meet]){
      writing(decor,byId[save.meet].name.split("|")[0],-38.4,27.21,2.68,1.93,.56,true);
    }
  }
  const footsteps=[];
  function tick(t,state,night,still) {
    const {pos,yaw,heading,moving,firstPerson,parading,photo,save}=state;
    const [x,y]=pos;
    const h=heightAt(x,y);
    dress(state.room?{...save,home:state.room.home,meet:state.room.meet}:save,photo);
    animateFriend(t,state,still);
    player.body.position.set(x,h+.035,-y);
    player.body.visible=!firstPerson && photo!=="rain" && photo!=="window";
    const onStage=state.finale&&state.cinema;
    player.body.rotation.y=onStage?Math.PI/2:photo==="moon"?0:Math.PI-(moving?heading:yaw);
    const sideways=state.cinema&&parading&&((state.leg>=3&&state.leg<=11)||state.leg>=15);
    player.faceLamp(sideways);
    const raise=delay=>{
      const u=state.waveTime-delay;
      return u<0||u>1.55?0:still?1:Math.sin(u*Math.PI/1.55)**.65;
    };
    player.pose(t,moving,still,!!photo||raise(0)>.6,raise(0));
    const held=save.carry&&save.lamp&&!(photo==="home"&&indoors);
    carriedLight.intensity=held?1.48+night*3:0;
    lit.position.set(-9+(state.room?.home||save.home).side*2.36,2.32,11.24);
    lit.intensity=indoors?2.3+night*5:0;
    if(indoors) indoors.rotation.z=still?0:Math.sin(t*1.7)*.05;
    for(const [i,npc] of people.entries()){
      const d=Math.hypot(x-npc.x,y-npc.y);
      npc.body.visible=d<(low?18:35) && d>.71 &&
        (!photo||npc.id!==photo&&!(photo==="home"&&npc.id==="inn"));
      if(!npc.body.visible) continue;
      if(d<5) npc.body.rotation.y=Math.atan2(x-npc.x,npc.y-y);
      npc.pose(t+i*1.41,false,still,d<3.5);
    }
    if((parading&&state.leg>0)||state.finale) {
      if(!footsteps.length||distance(footsteps[0],pos)>.125) footsteps.unshift([x,y]);
      if(footsteps.length>110)footsteps.length=110;
    }else footsteps.length=0;
    let j=0,behind=0;
    for (const [i,companion] of team.entries()) {
      const gap=1.78*(i+1);
      while(j+1<footsteps.length && behind<gap){
        behind+=distance(footsteps[j],footsteps[j+1]);
        j++;
      }
      companion.body.visible=behind>=gap;
      if(!companion.body.visible) continue;
      const [px,py]=footsteps[j],[a,b]=footsteps[j-1];
      const fraction=(behind-gap)/distance(footsteps[j],footsteps[j-1]);
      const u=px+(a-px)*fraction,v=py+(b-py)*fraction;
      companion.body.position.set(u,heightAt(u,v)+.035,-v);
      companion.body.rotation.y=onStage?Math.PI/2:Math.atan2(a-px,py-b);
      companion.faceLamp(sideways);
      companion.pose(t+i*.47,moving,still,false,raise((i+1)*.21));
    }
    bulbs.red.emissiveIntensity=.38+night*1.69;
    bulbs.haze.material.opacity=.09+.82*night;
    petals(still?0:t);
    rain(still?0:t,!!save.rain);
  }
  // Portraits move the subject after the walking pose. Keep its lantern
  // light with the character even when the camera is across the pond.
  function positionLight(){
    if(carriedLight.intensity)player.body.localToWorld(carriedLight.position.set(.36,2.05,.73));
  }
  return {tick,player,visitor,team,people,positionLight,sources:bulbs.sources};
}

// Skywell rain is a private courtyard effect. Four eaves direct the drops
// inward; each impact widens a ring before the next drop reaches the surface.
function skywellRain(scene){
  const root=new T.Group(),matrix=new T.Matrix4();
  const basin=new T.Mesh(new T.CylinderGeometry(1.12,1.16,.086,40),new T.MeshLambertMaterial({color:0x887457}));
  basin.position.y=.095;
  const pool=new T.Mesh(new T.CircleGeometry(1.03,48).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x4e938c}));
  pool.position.y=.144;
  root.add(basin,pool);
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({color:0xc2eff3}),68);
  const rings=new T.InstancedMesh(new T.RingGeometry(.94,1,19).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xc7fff2}),8);
  root.add(drops,rings);
  // The rain pool is inset in the paving of the walk-through courtyard.
  root.position.copy(vec(-9,-6,-.075));
  scene.add(root);
  return (t,show)=>{
    root.visible=show;
    if(!show)return;
    for(let i=0;i<68;i++){
      const v=(t*.93+i*.233)%1,a=(i%4+.5)*Math.PI/2+Math.sin(77*i)*.089;
      const r=1.93-v*1.43;
      matrix.makeScale(.015,.024+v*.079,.015).setPosition(r*Math.cos(a),.16+5.79*(1-v*v),r*Math.sin(a));
      drops.setMatrixAt(i,matrix);
    }
    for(let i=0;i<8;i++){
      const v=((t*1.35+i*.433)%1)*.42+.031,a=(i%4+.5)*Math.PI/2;
      matrix.makeScale(v,1,v).setPosition(.53*Math.cos(a),.151,.53*Math.sin(a));
      rings.setMatrixAt(i,matrix);
    }
    drops.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true;
  };
}
