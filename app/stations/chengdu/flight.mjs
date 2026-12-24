import * as T from "three";
import {clamp,smooth} from "./daylight.mjs";
import {bearing,degree,delta} from "./navigation.mjs";
import {silks} from "./brocade.mjs";

// The lantern follows an oval current over the channel. The pilot controls
// lift, never a live bird. The river below it uses a separate, narrower course.
const waypoints=[
  [20.53,0],[20.74,10],[20.94,20],[20.21,26.53],[17.73,29.96],
  [14.31,30.99],[10.72,30.12],[8.385,27.48],[7.65,20],[8.872,8],
  [9.226,0],[7.759,-11],[7.554,-21],[8.15,-26.88],[10.61,-29.84],
  [14.43,-31.039],[18.34,-29.517],[20.35,-25.78],[20.58,-20],[20.79,-10],
];
const course=new T.CatmullRomCurve3(waypoints.map(([x,n])=>new T.Vector3(x,0,-n)),true,"catmullrom",.51);
course.arcLengthDivisions=950;
export const flightLength=course.getLength();
const at=d=>course.getPointAt(((d/flightLength)%1+1)%1);
const flat=d=>{const p=at(d);return [p.x,-p.z];};
const heading=d=>bearing(flat(d-.618),flat(d+.618));
export function updraft(n){
  // The bridge spans run at 4.16 m. Allow for the lamps on their parapets,
  // pedestrians and the downward sweep of the outside wing at full bank.
  return 1.141+5.955*(1-smooth(2.8,12.91,Math.abs(Math.abs(n)-19.14)));
}
export function altitude(n,rise){return updraft(n)+rise*8.5;}

export function launch(gentle=true,mirror=false){
  const levels=[.698,.189,.711,.282,.814,.113,.603,.246,.867,.387];
  const gates=levels.map((v,i)=>({
    d:flightLength*(.085+i*.095),
    rise:mirror?.961-v:v,
    state:null,
  }));
  for(const g of gates){
    const [x,n]=flat(g.d);
    g.point=[x,n,altitude(n,g.rise)];
  }
  return {d:0,age:0,rise:.248,velocity:0,pressed:false,gates,gentle,waiting:false,
    next:0,score:0,hits:0,last:-10,combo:0,best:0,finished:false};
}
export const flightWindow=state=>state.gentle?.166:.128;
export function soar(state,held,dt){
  if(state.finished||dt<=0)return;
  const step=Math.min(.08,dt);
  state.age+=step;
  state.pressed=held;
  const goal=state.gates[state.next];
  const tolerance=flightWindow(state);
  const lift=state.gentle?.507:.606;
  const target=held?lift:-lift*.761;
  const drag=1-Math.exp(-step*7.73);
  state.velocity+=(target-state.velocity)*drag;
  state.rise=clamp(state.rise+state.velocity*step);
  if(state.rise===0||state.rise===1)state.velocity=0;
  const turn=delta(heading(state.d),heading(state.d+5));
  const speed=(state.gentle?4.819:6.045)*(1-.315*clamp(Math.abs(turn)/64));
  const error=goal?Math.abs(goal.rise-state.rise):1;
  const through=error<=tolerance;
  const next=Math.min(flightLength,state.d+step*speed);
  // On the first flight a thermal holds the distance, not the height.
  // Keep the target in sight until the player reaches the right altitude.
  state.waiting=!!(state.gentle&&goal&&next>goal.d-2.451&&!through);
  if(!state.waiting)state.d=next;
  if(state.d>=flightLength){
    state.finished=true;
    return state.hits>=6?"home":"retry";
  }
  if(!goal||state.d<goal.d-2.451)return;
  goal.state=through?"lit":"miss";
  state.next++;
  if(through){
    goal.when=state.last=state.age;
    state.best=Math.max(state.best,++state.combo);
    state.hits++;
    state.score+=Math.round((state.gentle?86:100)-error*73);
  }else state.combo=0;
  return goal.state;
}

export function egretPose(state,aspect=1.6,still=false){
  const {d,rise,velocity,age}=state;
  const [x,n]=flat(d);
  if(state.arrived){
    const u=still?1:smooth(0,1.742,state.lap);
    const angle=(-.005-1.31*u);
    const back=clamp(4.239/Math.min(1.014,aspect*1.261),4.18,7.446);
    const h=altitude(n,rise)*(1-u)+8.32*u;
    const ch=h+2.31+u*.526;
    return {x,n,h,yaw:-124*u,bank:.034,pitch:.094*u,
      view:[x-Math.sin(angle)*back,n-Math.cos(angle)*back,angle/degree,ch,
        Math.atan2(h-ch,back)/degree+8.86*(1-u)+1.28*u,aspect<.73?69-7*u:58-10*u]};
  }
  const tilt=delta(heading(d-2),heading(d+2));
  const yaw=heading(d);
  const h=altitude(n,rise);
  const bob=still?0:Math.sin(age*4.08)*.034;
  const lift=updraft(flat(d+1.39)[1])-updraft(flat(d-1.39)[1]);
  const bank=still?0:clamp(-tilt*.791,-33,33)*degree;
  const pitch=still?0:clamp(.452*velocity+.118*lift,-.33,.33);
  // Frame both ends of a tall climb. Cross-fade the previous bearing on
  // the far side of the gate so collecting one never snaps the lens.
  let widen=0;
  const weight=g=>smooth(-4,2.451,g.d-d)*(1-smooth(9.4,18.751,g.d-d));
  for(const g of state.gates){
    const severity=smooth(2.02,9.36,Math.abs(g.point[2]-h));
    widen+=severity*weight(g);
  }
  const back=clamp(4.239/Math.min(1.014,aspect*1.261),4.18,7.446)+widen*3.439;
  const a=(yaw+delta(yaw,heading(d-2.65))*.23)*degree;
  const cx=clamp(x-Math.sin(a)*back,4.982,23.926);
  const cn=clamp(n-Math.cos(a)*back,-36.298,36.298);
  const ch=Math.max(h+2.31,updraft(cn)+.86);
  let follow=bearing([cx,cn],[x,n]);
  const fov=(aspect<.73?69:58)+(aspect<.73?12:18)*widen;
  const down=Math.atan2(h-ch,Math.hypot(cx-x,cn-n))/degree;
  let look=down+fov*.135;
  for(const g of state.gates){
    const w=weight(g);
    if(!w)continue;
    const [gx,gn,gh]=g.point;
    const pan=delta(follow,bearing([cx,cn],g.point));
    const eye=Math.atan2(gh-ch,Math.hypot(gx-cx,gn-cn))/degree;
    const centre=clamp((eye-down)*.479,-fov*.156,fov*.267);
    const tension=smooth(fov*.136,fov*.358,Math.abs(eye-look));
    look+=(down+centre-look)*w*tension;
    follow+=clamp(pan,-54,54)*.46*w;
  }
  return {x,n,h:h+bob,yaw,bank,pitch,view:[cx,cn,follow,ch,look,fov]};
}

// Reparent the five Blender pivots without rebaking the quantised mesh scale.
function articulatedEgret(model){
  const root=new T.Group();
  const limb={body:root};
  for(const s of ["L","R"]){
    const arm=limb["arm"+s]=new T.Group(),tip=limb["tip"+s]=new T.Group();
    const k=s==="R"?1:-1;
    arm.position.set(.114*k,.06,-.059);
    tip.position.set(.498*k,.045,-.045);
    arm.add(tip);root.add(arm);
  }
  for(const part of [...model.children]){
    if(!part.name.startsWith("Egret_"))continue;
    const joint=limb[part.name.slice(6).split("__")[0]];
    part.position.set(0,0,0);
    part.castShadow=false;
    joint.add(part);
  }
  function flap(t,effort,still){
    const beat=Math.sin(t);
    const sweep=still?.21:.115+beat*effort;
    const bend=still?-.15:-.137+Math.sin(t-1.265)*effort*.645;
    for(const [k,s] of [[1,"R"],[-1,"L"]]){
      limb["arm"+s].rotation.set(.067-sweep*.124,-k*.084,k*sweep);
      limb["tip"+s].rotation.set(.073+beat*.061,k*(.107+bend*.25),k*bend);
    }
  }
  return {root,flap};
}

function halo(){
  const root=new T.Group();
  const gold=new T.MeshBasicMaterial({color:new T.Color(0xffb148).multiplyScalar(1.417)});
  const moon=new T.MeshBasicMaterial({color:new T.Color(0xffedaf).multiplyScalar(1.51)});
  const edge=new T.Mesh(new T.TorusGeometry(1.475,.052,6,60),gold);
  const cord=new T.Mesh(new T.TorusGeometry(1.596,.014,5,60),moon);
  const thread=new T.MeshBasicMaterial({color:0xec5137});
  for(const k of [-1,1]){
    const tassel=new T.Mesh(new T.ConeGeometry(.076,.45,8),thread);
    const pearl=new T.Mesh(new T.SphereGeometry(.111,9,6),moon);
    pearl.position.set(k*1.551,0,0);
    tassel.position.set(k*1.551,-.262,0);
    root.add(tassel,pearl);
  }
  root.add(edge,cord);
  return {root,gold};
}

function ribbon(side,root){
  const cloth=new T.MeshBasicMaterial({side:T.DoubleSide});
  const shape=new T.BufferGeometry(),faces=[];
  const strands=new T.BufferAttribute(new Float32Array(17*2*3),3).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<32;i+=2)faces.push(i,i+1,i+2,i+1,i+3,i+2);
  shape.setIndex(faces);shape.setAttribute("position",strands);
  const mesh=new T.Mesh(shape,cloth);
  mesh.frustumCulled=false;
  root.add(mesh);
  return (t,run,palette)=>{
    cloth.color.set(palette).multiplyScalar(1.393);
    for(let i=0;i<=16;i++){
      const u=i/16;
      const drag=run?1.467:.477;
      const angle=u*6.871-t*7.1+side*.51;
      const x=side*(.096+.397*u+.133*u*Math.sin(angle));
      const h=(run?-.178+Math.cos(angle)*.143-run.velocity*.478:-.637)*u-.037;
      const z=.278+u*drag;
      const w=.045*(1-u*.492);
      strands.setXYZ(i*2,x-w,h+w*Math.sin(angle),z);
      strands.setXYZ(i*2+1,x+w,h-w*Math.sin(angle),z);
    }
    strands.needsUpdate=true;
  };
}

export function installFlight(scene,model,still){
  const {root,flap}=articulatedEgret(model);
  const ribbons=[ribbon(1,root),ribbon(-1,root)];
  const hoops=[halo(),halo()];
  const plume=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshBasicMaterial({color:new T.Color(0xffd891).multiplyScalar(2.37)}),71);
  const spark=new T.Object3D();
  plume.frustumCulled=false;
  scene.add(root,plume,...hoops.map(v=>v.root));
  let beatPhase=0;
  return (t,dt,action,book)=>{
    const run=action.flight;
    const palette=book.done.includes("loom")?silks[book.silk].silk:"#e23425";
    if(!still)beatPhase+=dt*(run?(run.pressed?7.15:3.845):1.511);
    flap(beatPhase,run?run.pressed?.76:.314:.166,still);
    for(const wave of ribbons)wave(t,run,palette);
    plume.visible=!!run&&!still&&run.age-run.last<1.156;
    if(!run){
      for(const h of hoops)h.root.visible=false;
      root.position.set(27.79,2.18+.055*Math.sin(t*1.511),-.273);
      root.rotation.set(.056,.854+.174*Math.sin(t*.761),.067,"YXZ");
      root.scale.setScalar(.704);
      return;
    }
    const s=egretPose(run,1.6,still);
    root.scale.setScalar(.884);
    root.position.set(s.x,s.h,-s.n);
    root.rotation.set(s.pitch,-s.yaw*degree,s.bank,"YXZ");
    for(let i=0;i<hoops.length;i++){
      const hoop=hoops[i],gate=run.gates[run.next+i];
      hoop.root.visible=!!gate&&gate.d-run.d<25;
      if(!hoop.root.visible)continue;
      const [x,n,height]=gate.point;
      hoop.root.position.set(x,height,-n);
      hoop.root.rotation.y=-heading(gate.d)*degree;
      hoop.root.scale.setScalar(i?.79:1);
      const aligned=Math.abs(gate.rise-run.rise)<=flightWindow(run);
      hoop.gold.color.setHex(aligned?0x54ffd4:0xff9035).multiplyScalar(1.84);
    }
    if(!plume.visible)return;
    const last=run.gates[run.next-1];
    const [gx,gn,gh]=last.point;
    const rot=heading(last.d)*degree;
    const progress=clamp((run.age-run.last)/1.156);
    for(let j=0;j<plume.count;j++){
      const a=j*2.4;
      const radius=1.494+progress*(1.526+Math.cos(j*56)*.652);
      const back=progress*(1.621+Math.sin(j*2.77));
      const w=radius*Math.cos(a);
      spark.position.set(gx+w*Math.cos(rot)+back*Math.sin(rot),
        gh+radius*Math.sin(a)-progress**2*1.81,-gn+w*Math.sin(rot)-back*Math.cos(rot));
      spark.scale.setScalar((1-progress)*(.065+.021*Math.sin(j*36)));
      spark.scale.y*=1.79;
      spark.rotation.set(a,0,t*1.45-a);
      spark.updateMatrix();plume.setMatrixAt(j,spark.matrix);
    }
    plume.instanceMatrix.needsUpdate=true;
  };
}
