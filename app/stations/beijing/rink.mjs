import * as T from "three";
import { ice,PI, bearing } from "./plan.mjs";
import { sculpt } from "./people.mjs";
import { texture } from "./surface.mjs";
import { randomStream } from "./season.mjs";

// The pole tip plants on the ice for a push, then lifts off for recovery.
// Both handles are solved in world space, including the smaller children's sleds.
const grip=new T.Vector3();
export function pushPoles(actor,chair,angle,lift=0) {
  for(const [i,pole] of chair.children.entries()){
    pole.rotation.x=angle;
    pole.position.set(i?.383:-.383,.95*Math.cos(angle)+(.026+lift)/chair.scale.y,.248-.16*angle);
    actor.reach(i,chair.localToWorld(grip.copy(pole.position)),1);
  }
}

export function rink(scene,{mat,player,guest},kit) {
  const frame=sculpt(mat,a=>{
    for(let i=0;i<64;i++){
      const θ=i*PI/32,x=ice.at[0]+Math.cos(θ)*ice.rx,z=ice.at[1]+Math.sin(θ)*ice.rz;
      const p=i*PI/32+PI/32;
      const nx=ice.at[0]+Math.cos(p)*ice.rx,nz=ice.at[1]+Math.sin(p)*ice.rz;
      a("tube",0x654235,x,.39,z,.054,.88,.054);
      a("bud",0xf9c752,x,.84,z,.09);
      for(const y of [.28,.69]) a("box",i%2?0xb93625:0xf6c481,(x+nx)*.5,y,(z+nz)*.5,
        Math.hypot(nx-x,nz-z)+.03,.066,.072,0,0,Math.atan2(z-nz,nx-x));
    }
  });
  frame.position.y=-.22;scene.add(frame);
  const scratch=texture(1024,1024,c=>{
    const random=randomStream(31);
    c.strokeStyle="#d5f5ff33";
    for(let i=0;i<380;i++){
      const x=1024*random(), y=1024*random(),r=130+random()*630;
      const a=random()*PI*2;
      for(const shift of [0,10]){
        c.beginPath();c.arc(x,y,r+shift,a,a+.17+random()*.43);c.stroke();
      }
    }
  });
  const frost=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({transparent:true,map:scratch,depthWrite:false}));
  frost.rotation.x=-PI/2;frost.position.set(ice.at[0],-.206,ice.at[1]);frost.scale.set(ice.rx,ice.rz,1);scene.add(frost);
  const sled=sculpt(mat,a=>{
    for(const s of [-1,1]) {
      a("box",0x497993,s*.29,.13,0,.047,.096,1.29);
      a("box",0x497993,s*.29,.202,.69,.047,.08,.191,0,-.97);
      a("box",0xe95532,s*.29,.301,0,.053,.39,.063);
      a("box",0xa93023,s*.29,.38,-.35,.051,.604,.053);
      a("box",0x914328,s*.326,.47,0,.047,.073,.85);
    }
    a("box",0xbd3021,0,.66,-.39,.66,.277,.112);
    a("box",0xe8a146,0,.425,0,.65,.093,.87);
  });
  scene.add(sled);


  for(const s of [-1,1]){
    const pole=sculpt(mat,a=>{
      a("tube",0x453626,0,-.44,0,.024,.99,.024);
      a("tube",0xffcb77,0,.052,0,.036,.214,.036);
      a("bud",0xadb2b1,0,-.95,0,.031);
    });
    pole.position.set(.383*s,.97,.245);
    sled.add(pole);
  }
  const spare=sled.clone();
  spare.position.set(16.7,-.23,29.1);spare.rotation.y=-1.3;
  scene.add(spare);
  const skaters=[guest(4,.78),guest(1,.95),guest(6,.87)].map((actor,i)=>{
    const chair=sled.clone();
    chair.scale.setScalar(i===0?.87:1);
    scene.add(chair,actor.model);
    return {chair,actor};
  });
  const gateMat=new T.MeshBasicMaterial({color:0xffd37c});
  const inactive=new T.MeshLambertMaterial({color:0x954539});
  const red=new T.MeshBasicMaterial({color:0xff3c1b});
  const runners=new T.Group();
  scene.add(runners);
  const portal=new T.Group();
  for(const s of [-1,1]){
    const post=new T.Mesh(new T.CylinderGeometry(.051,.066,2.46,8),mat);
    post.material=inactive;
    post.position.set(s*2.24,1.23,0);portal.add(post);
    const light=new T.Mesh(kit.getObjectByName("Lantern_Paper").geometry,red);
    light.position.set(2.24*s,2.36,0);portal.add(light);
    const cap=new T.Mesh(kit.getObjectByName("Lantern_Base").geometry,mat);
    cap.position.copy(light.position);portal.add(cap);
  }
  const strip=new T.Mesh(new T.BoxGeometry(4.6,.085,.09),inactive);
  strip.position.y=3.09;portal.add(strip);
  const gates=Array.from({length:9},()=>{const g=portal.clone();runners.add(g);return g;});
  const arrow=new T.Mesh(new T.ConeGeometry(.34,.57,4),gateMat);runners.add(arrow);
  const trail=new T.InstancedMesh(new T.BoxGeometry(.035,.003,.24),new T.MeshBasicMaterial({
    color:0xffffff,transparent:true,opacity:.54,depthWrite:false}),340);
  trail.count=0;trail.frustumCulled=false;runners.add(trail);
  const m=new T.Matrix4();
  let last,head=0;
  return (ride,t,nearRink,still)=>{
    sled.visible=runners.visible=!!ride;
    spare.visible=!ride && nearRink;
    skaters.forEach(({chair,actor},i)=>{
      chair.visible=actor.model.visible=!ride && nearRink;
      if(!chair.visible)return;
      const a=t*(.229+i*.021)+2.1*i;
      const rx=17-i*2.1,rz=13-i*1.46;
      const x=ice.at[0]+Math.sin(a)*rx,z=ice.at[1]-Math.cos(a)*rz;
      const dir=Math.atan2(Math.cos(a)*rx,-Math.sin(a)*rz);
      actor.model.position.set(x,i===0?-.31:-.288,z);
      actor.pose(t,t*3.76+i,dir,still?0:.88,0,true);
      chair.position.set(x,-.228,z);chair.rotation.y=PI-dir;
      const phase=t*3.76+i;
      pushPoles(actor,chair,still?0:Math.sin(phase)*.49,still?0:.085*Math.max(0,-Math.cos(phase)));
    });
    if(!ride){trail.count=0;head=0;last=null;return;}
    const {pos,heading,target,gates:course,cooldown}=ride;
    sled.position.set(pos[0],-.236,pos[1]);sled.rotation.y=PI-heading;
    player.model.position.set(pos[0],-.296,pos[1]);
    const sweep=1-cooldown/.42;
    const recovery=Math.max(0,(sweep-.7)/.3);
    pushPoles(player,sled,still?0:-.46+Math.min(sweep/.7,1)*.96-.96*recovery,still?0:.103*Math.sin(recovery*PI));
    gates.forEach((g,i)=>{
      g.visible=i<course.length && i>=target;
      if(!g.visible)return;
      const p=course[i];
      g.position.set(p[0],-.22,p[1]);
      g.rotation.y=PI-bearing(course[i-1]||ice.start,p);
      const color=i===target?gateMat:inactive;
      for(const j of [0,3,6])g.children[j].material=color;
      for(const j of [1,4])g.children[j].material=i===target?red:color;
    });
    const goal=course[target];
    arrow.visible=!!goal;
    if(goal) {
      arrow.position.set(goal[0],3.54+Math.sin(t*3)*.19,goal[1]);
      arrow.rotation.set(0,t,PI);
    }
    if(!last || Math.hypot(pos[0]-last[0],pos[1]-last[1])>.19){
      for(const s of [-1,1]){
        m.makeRotationY(PI-heading);
        m.setPosition(pos[0]+s*.29*Math.cos(heading),-.197,pos[1]+s*.29*Math.sin(heading));
        trail.setMatrixAt(head,m);head=(head+1)%340;
        trail.count=Math.min(340,trail.count+1);
      }
      trail.instanceMatrix.needsUpdate=true;
      last=pos;
    }
  };
}
