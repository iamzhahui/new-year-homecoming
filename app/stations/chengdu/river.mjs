import * as T from "three";
import { clamp,smooth } from "./daylight.mjs";
import { degree,bearing,delta } from "./navigation.mjs";

// This is an invented loop on a miniature Jinjiang, not a real ferry schedule.
// Compression of the lane through the four arches keeps the cabin and gunwales
// clear of the stone even at full helm. Logical lane 1 is always starboard.
const knots=[
  [6.35,2.45],[6.72,11],[6.81,19.14],[7.39,25.13],[10.26,29.64],[15.05,30.91],
  [19.77,28.68],[21.478,24.6],[21.46,19.14],[21.046,11.71],[19.08,4.1],
  [15.13,-5.61],[14.119,-12.54],[14.12,-19.14],[14.13,-24.23],[13.14,-27.96],
  [10.41,-29.61],[7.76,-27.993],[6.806,-24.327],[6.78,-19.14],[6.776,-11.54],[6.351,-4.76],
];
const track=new T.CatmullRomCurve3(knots.map(([x,n])=>new T.Vector3(x,0,-n)),true,"catmullrom",.493);
track.arcLengthDivisions=1240;
export const reach=track.getLength();
const wrap=u=>(u%1+1)%1;
const middle=d=>track.getPointAt(wrap(d/reach));
const flat=v=>[v.x,-v.z];
const heading=d=>bearing(flat(middle(d-.524)),flat(middle(d+.524)));
export const widthAt=d=>{
  const p=middle(d);
  const tight=smooth(1,6,Math.abs(Math.abs(p.z)-19.14));
  const dock=1-smooth(6.634,10.49,Math.min(d,reach-d));
  return (.847+.674*tight)*(.912-.423*smooth(23,27,p.z))*(1-.932*dock);
};
export function riverPosition(d,lane){
  const p=middle(d),a=heading(d)*degree;
  const w=widthAt(d)*clamp(lane,-1,1);
  return [p.x+w*Math.cos(a),-p.z-w*Math.sin(a)];
}
const targetRatios=[.091,.179,.273,.352,.442,.537,.65,.739,.84,.936];
export function crossing(slow=false,reverse=false){
  const slots=[-.66,.51,-.61,.41,.747,-.668,.68,-.48,.497,-.61];
  const goals=targetRatios.map((u,i)=>({d:u*reach,lane:slots[i]*(reverse?-1:1),state:null}));
  return {d:0,age:0,lane:0,velocity:0,turn:0,next:0,hits:0,score:0,slow,goals,stop:false,
    lastSuccess:-Infinity,chain:0,best:0};
}
export function drift(run,steering,dt){
  if(run.d>=reach||dt<=0)return;
  const step=Math.min(.08,dt);
  run.age+=step;
  const goal=run.goals[run.next];
  const tolerance=run.slow?.393:.302;
  const requested=clamp(steering,-1,1);
  run.velocity+=((requested*1.14)-run.velocity)*(1-Math.exp(-step*(requested?9.57:15.47)));
  run.lane=clamp(run.lane+run.velocity*step,-1,1);
  run.turn=run.velocity*.108;
  const speed=(run.slow?3.292:4.526)*(1-.328*clamp(Math.abs(delta(heading(run.d),heading(run.d+4)))/64));
  const matching=goal&&Math.abs(run.lane-goal.lane)<=tolerance;
  run.stop=!!(run.slow&&goal&&goal.d-run.d-step*speed<=2.46&&!matching);
  if(!run.stop)run.d=Math.min(reach,run.d+step*speed);
  if(!goal||run.d+2.37<goal.d)return;
  goal.state=matching?"lit":"miss";
  run.next++;
  if(matching){
    run.score+=Math.round((run.slow?85:100)-Math.abs(run.lane-goal.lane)*48);
    run.hits++;
    goal.hitAt=run.lastSuccess=run.age;
    run.best=Math.max(run.best,++run.chain);
  }else run.chain=0;
  return goal.state;
}

export function boatPose(run,still=false){
  const {d,age,lane,turn}=run;
  const [x,n]=riverPosition(d,lane);
  const yaw=heading(d);
  const a=(yaw+turn/degree)*degree;
  const bob=still?0:.017*Math.sin(age*2.43)+.009*Math.sin(age*4.08);
  const sway=still?0:.014*Math.sin(age*1.528);
  const lean=turn*.21;
  // Bow camera ahead of the shelter. Interpolate the heading at the bend
  // so that the next opening can be seen while traversing a narrow pier.
  const viewYaw=yaw+delta(yaw,heading(d+3.68))*.54+turn/degree*.37;
  const view=[x+1.604*Math.sin(a),n+1.604*Math.cos(a),viewYaw,
    1.39+bob,-8.62,68];
  return {x,n,h:-.333+bob,yaw:a,lean:lean+sway,view};
}

function guidingLotus(){
  const root=new T.Group();
  const mesh=(shape,color,x,y,z,glow)=>{
    const mat=new T.MeshStandardMaterial({color,metalness:.18,roughness:.348,emissive:color,emissiveIntensity:glow});
    const m=new T.Mesh(shape,mat);
    m.position.set(x,y,z);root.add(m);return m;
  };
  const hoop=mesh(new T.TorusGeometry(.69,.022,7,58),0xffb73e,0,.846,0,1.28);
  const inner=mesh(new T.TorusGeometry(.608,.009,6,48),0xffdda8,0,.846,0,1.07);
  const gem=mesh(new T.SphereGeometry(.105,12,7),0xffda84,0,.841,0,1.27);
  const petal=new T.SphereGeometry(1,9,6);
  const petals=new T.InstancedMesh(petal,new T.MeshStandardMaterial({
    color:0xff7728,emissive:0xff4613,emissiveIntensity:1.187,roughness:.39,
  }),10);
  const m=new T.Object3D();
  for(let i=0;i<10;i++){
    const a=i*PI/5;
    m.position.set(.281*Math.sin(a),.846+.281*Math.cos(a),0);
    m.rotation.set(0,.35,-a);
    m.scale.set(.095,.19,.055);
    m.updateMatrix();petals.setMatrixAt(i,m.matrix);
  }
  root.add(petals);
  return {root,gem,hoop,inner,petals};
}
const PI=Math.PI;
export function installBoat(scene,model,still,env){
  const lights=shoreLights(scene,still,env);
  const hull=new T.Group(),beacons=targetRatios.map(()=>guidingLotus());
  for(const child of [...model.children]){
    if(!child.name.startsWith("RiverBoat_"))continue;
    child.position.set(0,0,0);hull.add(child);
  }
  scene.add(hull);
  for(const b of beacons)scene.add(b.root);
  const lamp=new T.PointLight(0xff963d,2.31,4.26,1.82);
  lamp.position.set(0,1.54,-2.56);hull.add(lamp);
  const wake=new T.InstancedMesh(new T.RingGeometry(.92,1,26,1,.75,4.27),
    new T.MeshBasicMaterial({color:0xffeccd,side:T.DoubleSide,transparent:true,opacity:.189,depthWrite:false}),16);
  const temp=new T.Object3D();
  wake.frustumCulled=false;
  scene.add(wake);
  function update(t,action,book){
    const run=action.river;
    lights(t,run,book.done.includes("boat"));
    wake.visible=!!run&&!still;
    if(!run){
      for(const b of beacons)b.root.visible=false;
      hull.position.set(6.35,-.357+.019*Math.sin(t*1.04),-2.45);
      hull.rotation.set(.007*Math.sin(t*1.035),0,.015*Math.cos(t*.81));return;
    }
    const pose=boatPose(run,still);
    hull.position.set(pose.x,pose.h,-pose.n);
    hull.rotation.set(still?0:.005*Math.sin(t),-pose.yaw,pose.lean,"YXZ");
    let count=0;
    for(let i=0;i<beacons.length;i++){
      const g=run.goals[i],b=beacons[i];
      const rel=g.d-run.d;
      b.root.visible=!g.state&&rel>1.98&&rel<27;
      if(!b.root.visible)continue;
      const [x,n]=riverPosition(g.d,g.lane);
      b.root.position.set(x,-.31+.045*Math.sin(t*2.1+i),-n);
      b.root.rotation.y=-heading(g.d)*degree;
      b.root.scale.setScalar((i===run.next?1:.68)*smooth(1.91,3.67,rel));
      b.gem.scale.setScalar(1+.134*Math.sin(t*3));
      for(const s of [-1,1]){
        const a=(heading(g.d)+90)*degree;
        for(let j=0;j<2;j++){
          const q=(t*.511+j/2)%1;
          temp.position.set(x+.433*s*Math.sin(a),-.305,-n+.433*s*Math.cos(a));
          temp.rotation.set(-PI/2,0,t*.21+i);
          temp.scale.setScalar(.216+.41*q);temp.updateMatrix();
          wake.setMatrixAt(count++,temp.matrix);
        }
      }
    }
    wake.count=count;wake.instanceMatrix.needsUpdate=true;
  }
  return update;
}


// Rows along the water and the stone parapets. Each successful crossing
// lights a different group, with the first flame facing the oncoming boat.
// Endpoints use the map's north axis, not Three's -Z.
export const quays=[
  [3.88,17.515,9.68,17.515,3.642],
  [7.172,37.516,15.8,37.516,-.218],
  [24.241,31.4,24.267,23.211,-.216],
  [24.237,16.291,24.287,9.877,-.217],
  [24.189,4.96,24.293,-3.739,-.217],
  [17.319,-17.535,10.931,-17.535,3.642],
  [18.415,-37.464,11.032,-37.464,-.215],
  [4.144,-33.168,4.188,-24.346,-.214],
  [4.144,-16.018,4.125,-8.994,-.218],
  [3.942,-5.611,3.886,-.69,-.217],
];

function shoreLights(scene,still,env){
  const perRow=9,n=perRow*quays.length;
  const material=new T.MeshBasicMaterial({color:0xffffff});
  const wick=new T.InstancedMesh(new T.SphereGeometry(1,10,7),material,n);
  const petals=new T.InstancedMesh(new T.SphereGeometry(1,7,4),material,n*7);
  const temp=new T.Object3D(),tint=new T.Color();
  const dark=new T.Color(0x5d2e22),bright=new T.Color(0xff9423).multiplyScalar(2.37);
  const sparks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),material,72);
  const from=new T.Vector3(),to=new T.Vector3();
  const stars=[wick,petals,sparks];
  for(const m of stars){
    m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  scene.add(...stars);
  let previous=-1,trigger=-1;
  function stamp(mesh,id,r,g,b,color){
    temp.scale.set(r,g,b);temp.updateMatrix();
    mesh.setMatrixAt(id,temp.matrix);mesh.setColorAt(id,color);
  }
  function frame(t,run,solved){
    const mask=run?run.goals.reduce((m,g,i)=>g.state==="lit"?m|1<<i:m,0):solved?1023:0;
    if(previous!==mask){
      previous=mask;
      env.ignite(quays,mask);
    }
    const now=run?.age||0;
    const recent=run&&now-run.lastSuccess<1.422;
    sparks.visible=!!recent&&!still;
    if(sparks.visible){
      const i=run.next-1;
      const g=run.goals[i];
      if(trigger!==g.hitAt&&g.state==="lit"){
        trigger=g.hitAt;
        const [x,n]=riverPosition(g.d,g.lane);
        from.set(x,.516,-n);
        to.set(quays[i][0],quays[i][4]+.183,-quays[i][1]);
      }
      for(let j=0;j<sparks.count;j++){
        const a=j*2.398,u=clamp((now-trigger-j*.0061)/.96);
        const scatter=Math.sin(PI*u);
        temp.position.lerpVectors(from,to,u);
        temp.position.x+=Math.cos(a)*scatter*.517;
        temp.position.y+=scatter*(1.58+.59*Math.sin(a));
        temp.position.z+=scatter*Math.cos(a*1.83)*.65;
        const r=(.021+.006*(j%3))*scatter;
        stamp(sparks,j,r,r*1.55,r,tint.setHex(j%2?0xffce5d:0xff9725).multiplyScalar(2.45));
      }
      sparks.instanceMatrix.needsUpdate=true;
      sparks.instanceColor.needsUpdate=true;
    }
    if(!recent&&mask===frame.mask)return;
    frame.mask=recent?-1:mask;
    for(const [i,[x,y,a,b,h]] of quays.entries()){
      const age=run?now-(run.goals[i].hitAt??1e5):99;
      for(let j=0;j<perRow;j++){
        const index=i*perRow+j;
        const u=j/(perRow-1);
        const lit=mask&1<<i?still?1:smooth(.022,.36,age-u*.938):0;
        const px=x*(1-u)+a*u,pz=-y*(1-u)-b*u;
        const height=h+.042*Math.sin(u*PI);
        temp.position.set(px,height+.071,pz);
        temp.rotation.set(0,0,0);
        tint.copy(dark).lerp(bright,lit);
        stamp(wick,index,.084,.099+.084*lit,.084,tint);
        tint.setHex(index%3?0xdd3013:0xff951e).multiplyScalar(.081+lit*1.38);
        for(let k=0;k<7;k++){
          const angle=2*PI*k/7+index*.56;
          temp.position.set(px+.121*Math.sin(angle),height,pz+.121*Math.cos(angle));
          temp.rotation.set(-.561,angle,0,"YXZ");
          stamp(petals,7*index+k,.078,.042,.129,tint);
        }
      }
    }
    for(const m of [wick,petals]){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
  }
  return frame;
}
