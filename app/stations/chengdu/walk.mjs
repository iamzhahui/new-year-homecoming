import {nightShells} from "../../station-ui/night-shells.mjs";
import { lanternModels } from "../../station-ui/lantern-models.mjs";
import { walkAxes } from "../../station-ui/travel-controls.mjs";
import * as T from "three";
import {ensureLive,loadSculpture,release} from "./assets.mjs";
import {season} from "./environment.mjs";
import {bloomById,bloomEye,centredBloom,nearbyBloom} from "./blooms.mjs";
import {pots} from "./pitch.mjs";
import {egretPose} from "./flight.mjs";
import {boatPose} from "./river.mjs";
import {lightWalk,paradeStep,refreshTrail,paradeStart} from "./brocade.mjs";
import {scenery} from "./scenery.mjs";
import {clamp,smooth} from "./daylight.mjs";
import {blank} from "./art.mjs";
import {byId,routePoints} from "./experience.mjs";
import {degree,bearing,distance,toward,guidedWalk,visible,floorGoal,slide,nearSpot,lookouts,
  bankHeight,standingHeight,touchGround,onStairs,
  canSnap,towerView,liftDuration,along,lengthOf,followView} from "./navigation.mjs";

const height=1.62;
const {sin,cos,atan,PI}=Math;
const lerp=(a,b,t)=>a+(b-a)*t;
const zero=[0,0];
const frameOf=(x,y,yaw,z=height,pitch=4,fov=61)=>[x,y,yaw,z,pitch,fov];

function focusPose(action,aspect,screenHeight){
  const narrow=aspect<.83;
  switch(action.id){
    case "0":return frameOf(-4.28,0,-90,2.147,-34,narrow?88:64);
    case "egret":return action.flight?egretPose(action.flight,aspect,action.still).view:
      frameOf(narrow?25.31:25.794,.04,86,2.165,-4,narrow?87:57);
    case "boat":return action.river?boatPose(action.river,action.still).view:frameOf(2.244,-.217,59,1.74,-11,66);
    case "pitch":{
      const run=action.pitch,wide=aspect>1.9;
      const base=frameOf(-18.3,14.131,0,2.42,wide?-18:-13,Math.max(56,2*atan(.393/aspect)/degree));
      if(!run||action.still||run.phase!=="fly")return base;
      const shot=run.shots.at(-1),pot=pots[shot.index];
      // Ease to the rim at impact and return before the next player takes over.
      const u=smooth(.092,shot.impact,run.elapsed)*(1-smooth(shot.impact+.18,shot.impact+.821,run.elapsed));
      const side=shot.index===2?-1:1;
      const close=frameOf(pot.x+side*1.18,pot.n-2.733,-side*23.36,2.114,wide?-24:-21,narrow?62:47);
      return base.map((v,i)=>lerp(v,close[i],u));
    }
    case "loom":return frameOf(-4.774,19.769,0,1.667,-9,narrow?81:58);
    case "parade":{
      const trip=action.parade;
      if(!trip)return frameOf(4.774,19.926,0,1.68,2,narrow?83:51);
      if(trip.finish==null)return null;
      return frameOf(0,narrow?-.83:1.916,0,1.736,6,narrow?65:48);
    }
    case "tiles":return frameOf(-7.459,-2.239,-90,1.817,-47,narrow?83:55);
    case "1":return frameOf(2.945,-8,90,1.53,-1,narrow?67:56);
    case "2":return frameOf(-5.399,-.90,-90,2.22,-36,Math.max(62,2*atan(.532/aspect)/degree));
    case "3":return frameOf(-.202,4.135,narrow?-52:-47,1.502,3,narrow?84:56);
    case "5":{
      const turn=action.still?0:sin(PI*clamp(action.turn||0));
      const shoulder=turn*((action.count||0)%2?-.472:.472);
      return frameOf(shoulder,4.19+.35*turn,-shoulder*13,1.688+.104*turn,1.34+turn*.43,Math.max(narrow?56:50,2*atan(.265/aspect)/degree)+turn*1.45);
    }
    case "school":{
      const side=screenHeight<=508&&aspect>=1.5;
      const playing=action.lesson&&action.lesson.phase!=="won";
      const yaw=side&&playing?Math.min(10,aspect*5.616):0;
      return frameOf(0,3.72,yaw,1.855,-2.19,Math.max(side?50:46,2*atan(.417/aspect)/degree));
    }
    case "duet":return frameOf(0,3.947,0,1.971,-.73,Math.max(45,2*atan(.379/aspect)/degree));
    case "6":{
      if(!action.drawing)return frameOf(-3.296,-8,-90,1.61,-4,narrow?71:54);
      // A perpendicular camera keeps the syrup on the physical marble slab.
      const imageHeight=Math.min(.56,.695*aspect);
      return frameOf(-4.664,-8,-90,2.121,-89.999,2*atan(.947/(2*1.01*imageHeight))/degree);
    }
    case "ink0":return frameOf(-1.73,-16.30,-154,1.546,-10,59);
    case "ink1":return frameOf(4.017,4.52,90,1.546,-10,59);
    case "ink2":return frameOf(-6.45,10.072,-13,1.546,-10,59);
    case "snack":return frameOf(-3.06,-15.1,-90,1.99,-28,Math.max(57,2*atan(.645/aspect)/degree));
    default:return null;
  }
}
const floating={
  "5":[0,8.69,3.92],"1":[4.406,-8,2.41],"6":[-4.406,-8,2.43],"2":[-4.85,-.9,2.33],
  pitch:[-18.3,19.921,2.06],loom:[-4.774,21.88,2.31],parade:[4.774,22.22,2.82],
  snack:[-4.406,-15.1,2.42],toGrove:[4.62,-15.1,2.43],toGarden:[4.62,-.9,2.415],
  egret:[28.56,0,3.13],boat:[4.713,1.501,1.667],tiles:[-7.78,-2.386,1.855],"0":[-4.57,0,2.31],"3":[-2.017,6.867,1.98],"4":[-4.21,-7,2.241],
  tower:[3.48,1.746,2.79],stars:[4.21,13,2.601],
};

function sceneMarkers(){
  // Following dots are placed on the ground along the same path as the feet.
  const ring=new T.InstancedMesh(new T.RingGeometry(.058,.087,18),
    new T.MeshBasicMaterial({color:0xffde7f,depthWrite:false,transparent:true,opacity:.91,side:T.DoubleSide}),42);
  ring.frustumCulled=false;
  ring.count=0;
  const obj=new T.Object3D();
  obj.rotation.set(-PI/2,0,0);
  function draw(path,t,zone){
    if(path.length<2){ring.count=0;return;}
    const length=lengthOf(path);
    let i=0;
    for(let d=.51;d<length&&i<42;d+=.67){
      const [x,y]=along(path,d);
      const raised=standingHeight(zone,x,y);
      const r=.843+.227*sin(t*3.33-d*1.85);
      obj.position.set(x,raised+.026,-y);obj.scale.setScalar(r);
      obj.updateMatrix();ring.setMatrixAt(i++,obj.matrix);
    }
    ring.count=i;ring.instanceMatrix.needsUpdate=true;
  }
  return {ring,draw};
}

function setView(camera,pose){
  camera.position.set(pose[0],pose[3],-pose[1]);
  camera.rotation.set(pose[4]*degree,-pose[2]*degree,0,"YXZ");
  if(Math.abs(camera.fov-pose[5])>.001){
    camera.fov=pose[5];camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
}

// All interaction cameras use the same scene and actual local character poses.
// Only the active district is resident, plus the shared articulated cast.
export async function walk(canvas,callbacks,signal,options,assets){
  const {low,still,clockOffset}=options;
  const renderer=new T.WebGLRenderer({canvas,antialias:!low,powerPreference:"high-performance",alpha:false});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.11;
  const camera=new T.PerspectiveCamera(61,1,.038,190);
  const ray=new T.Raycaster();
  const plane=new T.Plane(new T.Vector3(0,1,0),0);
  const vec=new T.Vector3();
  const keys=new Set(),listeners=new Set();
  let book=options.book,zones,world,library,area,points=[],loading=false,paused=false,lost=false;
  let pos=[0,0],yaw=0,pitch=5,fov=61,held=zero,step=0,elapsed=0,frameId,last=0;
  let action={},pose,custom=null,transition,auto=[],destination=null,arrival,showUntil=0;
  const avatar={pos,heading:yaw,stride:0,phase:0,visible:false};
  let boom=Infinity;
  let tickLight=0,reportAfter=0,hidden=document.hidden,stable=0;
  let lastReport="",lastPixelRatio=0,renderScale=1,frameCost=0,frames=0;
  const route=sceneMarkers();
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const limit=low?810000:2260000;
    const dpr=Math.min(devicePixelRatio||1,low?1.12:2,Math.sqrt(limit/(w*h)))*renderScale;
    if(Math.abs(lastPixelRatio-dpr)>.001){renderer.setPixelRatio(dpr);lastPixelRatio=dpr;}
    renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);resize();
  function stopTrack(){
    destination=null;auto=[];arrival=null;route.ring.count=0;
  }
  function resetKeys(){held=zero;keys.clear();}
  function free(){
    return !paused&&!loading&&!action.id&&!lost;
  }
  function racing(){
    return !!action.parade&&action.parade.finish==null;
  }
  function roaming(){
    return !paused&&!loading&&!lost&&(!action.id||racing());
  }
  function timeLight(){
    if(!world)return;
    tickLight=elapsed+30;
    const info=world.env.refresh((action.river||action.parade)&&book.mode!=="rain"?"night":book.mode);
    callbacks.light(info);
  }
  function destroyWorld(obj,retain=false){
    if(!obj)return;
    if(!retain)obj.scene.remove(route.ring);
    obj.cast?.dispose();
    obj.env?.dispose();
    release(obj.scene,retain);
  }
  function cleanup(){
    observer.disconnect();cancelAnimationFrame(frameId);
    resetKeys();listeners.clear();
    destroyWorld(world);
    if(library)release(library);
    route.ring.geometry.dispose();route.ring.material.dispose();route.ring.dispose();
    renderer.dispose();
  }
  signal.addEventListener("abort",cleanup,{once:true});
  document.addEventListener("visibilitychange",()=>{
    hidden=document.hidden;last=0;resetKeys();
    callbacks.pause(hidden||lost);
  },{signal});
  window.addEventListener("blur",resetKeys,{signal});
  canvas.addEventListener("webglcontextlost",e=>{
    e.preventDefault();
    lost=true;last=0;resetKeys();callbacks.pause(true);
    // Release GPU registrations while the old context is still lost.
    // Three.js re-uploads the retained CPU buffers on the first fresh frame.
    // Keeping old dispose listeners across restore deletes the wrong VAOs.
    destroyWorld(world,true);
    callbacks.status("lost",area?.id);
  },{signal});
  canvas.addEventListener("webglcontextrestored",()=>{
    lost=false;last=0;
    resize();timeLight();callbacks.pause(hidden);
    callbacks.status(loading||!area?"loading":"ready",area?.id);
  },{signal});

  function updateBook(next){
    const skyChanged=book.mode!==next.mode;
    if(book.follow!==next.follow){boom=Infinity;transition=null;}
    book=next;
    if(area)points=routePoints(area,book);
    world?.cast.update(book);
    if(skyChanged)timeLight();
    reportAfter=0;
  }
  function beginView(){
    if(pose&&!still)transition={from:[...pose],start:elapsed};
  }
  function focus(id){
    stopTrack();resetKeys();stable=0;
    action={id,still};custom=null;
    if(id==="boat"||id==="parade")timeLight();
    if(lookouts[id]){
      custom=[...lookouts[id].pose];
      if(id==="tower"&&!still)action.lift=elapsed;
      if(id!=="tower"){custom[2]+=(id==="4"?10:-10);custom[4]+=3;custom[5]=46;}
    }
    if(bloomById[id])custom=frameOf(...bloomEye(pos,bloomById[id]),yaw,height,pitch,camera.aspect<.75?66:52);
    if(id==="photo")custom=frameOf(...pos,yaw,height,pitch,fov);
    if(id==="tower"||id==="school"||id==="duet"||action.id==="photo"||book.follow)transition=null;
    else beginView();
  }
  function restore(){
    const previous=action.id;
    if(previous==="photo"&&custom){yaw=custom[2];pitch=custom[4];}
    custom=null;action={};resetKeys();
    if(previous==="boat"||previous==="parade")timeLight();
    if(!book.follow&&!["tower","6","boat","egret","parade","duet","school"].includes(previous))beginView();
    else transition=null;
    reportAfter=0;
  }
  function enter(id,returningFrom){
    const portalId=returningFrom==="grove"?"toGrove":returningFrom==="garden"?"toGarden":null;
    const portal=id==="main"&&area.spots.find(s=>s.id===portalId);
    const spawn=portal?[portal.pos[0]-.386,portal.pos[1],-90]:area.spawn;
    pos=spawn.slice(0,2);yaw=spawn[2];pitch=id==="grove"?3:6;fov=61;
    action={};custom=null;transition=null;showUntil=0;
    resetKeys();stopTrack();route.ring.count=0;
    Object.assign(avatar,{pos,heading:yaw,stride:0,phase:0,stairs:false});
    boom=Infinity;
    pose=currentView(0,0);setView(camera,pose);
    points=routePoints(area,book);
    world.cast.update(book);
    timeLight();world.cast.frame(elapsed,.016,action,camera,false,avatar);
    world.env.frame(elapsed,false);
    world.trailLights(camera,still?0:elapsed,1-world.env.uniforms.day.value);
    renderer.render(world.scene,camera);
    callbacks.area(area,zones);
    reportAfter=0;lastReport="";last=0;
  }
  async function travel(id,cached){
    if(loading||signal.aborted)return false;
    const zone=zones.find(z=>z.id===id);
    if(!zone)return false;
    loading=true;
    callbacks.status("loading",id);
    stopTrack();resetKeys();
    let next;
    const old=world,prev=area,oldPose=pose;
    const before={pos,yaw,pitch,fov};
    try{
      const model=await loadSculpture(zone.model,signal,cached);
      const scene=new T.Scene();
      next={scene};
      scene.add(model);
      const env=season(scene,id,low,still,clockOffset);
      next.env=env;
      env.dress(model);
      next.cast=scenery(scene,zone,model,library,env,low,still);
      // Portals and temporary print clues have their own markers.
      next.trailLights=lanternModels(scene,"chengdu",{zone,byId,standingHeight},low);
      next.showShells=nightShells(scene,callbacks.firework);
      ensureLive(signal);
      next.architecture=zone;
      world=next;area={...zone,blocks:[...zone.blocks,...next.cast.people]};
      world.scene.add(route.ring);
      enter(id,prev?.id);
      destroyWorld(old);
      callbacks.status(lost?"lost":"ready",id);
      return true;
    }catch(e){
      if(next&&!signal.aborted)destroyWorld(next);
      world=old;area=prev;
      if(!signal.aborted){
        console.error("Chengdu scene:",e);
        if(world){
          world.scene.add(route.ring);
          ({pos,yaw,pitch,fov}=before);
          pose=oldPose;setView(camera,pose);points=routePoints(area,book);timeLight();
        }
        callbacks.status(world?"travelError":"error",id);
      }
      return false;
    }finally{loading=false;}
  }

  function go(idOrPoint){
    if(!area||action.id&&!racing()||loading)return false;
    const p=typeof idOrPoint==="string"?points.find(s=>s.id===idOrPoint):{pos:idOrPoint,id:"ground"};
    if(!p)return false;
    const steps=guidedWalk(area,pos,p);
    if(!steps.length)return false;
    stopTrack();resetKeys();auto=[...steps];destination=p;
    reportAfter=0;
    return true;
  }
  function startParade(west){
    if(action.id!=="parade")return;
    const trip=lightWalk(west);
    action.parade=trip;
    stopTrack();resetKeys();
    pos=paradeStart.slice();avatar.heading=0;
    yaw=bearing(pos,trip.gates[0].pos);pitch=-4;fov=70;
    refreshTrail(trip,area,pos,yaw);
    transition=null;timeLight();
    return trip;
  }
  function followLamp(held){
    if(!racing())return;
    const trip=action.parade;
    if(!held){
      if(trip.following)stopTrack();
      trip.following=false;return;
    }
    if(trip.following||!go(trip.gates[trip.index].pos))return;
    if(trip.assistAt!==trip.index){trip.assisted++;trip.assistAt=trip.index;}
    trip.following=true;
  }
  function move(dt){
    let {right:dx,forward:dy,turn:lookH}=walkAxes(k=>keys.has(k),held[0],held[1]);
    const mag=Math.hypot(dx,dy);
    // In close-up activities keep the original tilt controls; free roam uses Up/Down to walk.
    const lookV=roaming()?0:Number(keys.has("ArrowUp"))-Number(keys.has("ArrowDown"));
    if(lookH||lookV)turn(lookH*dt*(custom?54:99),lookV*dt*66);
    if(!roaming())return 0;
    const stairs=area.id==="garden"&&onStairs(...pos);
    if(mag>.05){
      stopTrack();
      if(racing())action.parade.following=false;
      const v=clamp(mag,0,1)*(stairs?2.23:keys.has("ShiftLeft")||keys.has("ShiftRight")?5.43:3.424);
      dx/=mag;dy/=mag;
      const a=yaw*degree;
      const before=pos;
      pos=slide(area,pos,(dx*cos(a)+dy*sin(a))*v*dt,(dy*cos(a)-dx*sin(a))*v*dt);
      return distance(before,pos);
    }
    if(auto.length){
      const look=along([pos,...auto],1.742);
      const heading=bearing(pos,look);
      yaw=toward(yaw,heading,1-Math.exp(-dt*7.08));
      const slope=area.id==="garden"?bankHeight(...look)-bankHeight(...pos):0;
      pitch=lerp(pitch,Math.atan2(slope,1.742)/degree*(book.follow?.292:.713),1-Math.exp(-dt*3.8));
      const budget=dt*(stairs?2.23:4.66);
      let left=budget;
      while(left>0&&auto.length){
        const end=auto[0],range=distance(pos,end);
        if(range<=left){pos=end.slice();auto.shift();left-=range;}
        else{
          pos=[lerp(pos[0],end[0],left/range),lerp(pos[1],end[1],left/range)];
          left=0;
        }
      }
      if(!auto.length){
        if(destination?.yaw!=null)arrival={yaw:destination.yaw,time:elapsed,pitch:destination.pitch==null?1.024:destination.pitch+(book.follow?15:0)};
        callbacks.arrived(destination?.id);destination=null;
      }
      return budget-left;
    }
    if(arrival){
      yaw=toward(yaw,arrival.yaw,1-Math.exp(-dt*9.53));
      pitch=lerp(pitch,arrival.pitch,1-Math.exp(-dt*5.13));
      if(elapsed-arrival.time>.74)arrival=null;
    }
    return 0;
  }

  function turn(x,y){
    if(loading||paused||lost)return;
    if(custom){
      action.lift=null;
      custom[2]+=x;
      if(action.id==="tower")custom[2]=clamp(custom[2],-167,-24);
      if(action.id==="4"||action.id==="stars"){
        const a=lookouts[action.id].pose[2];
        custom[2]=clamp(custom[2],a-26,a+26);
      }
      custom[4]=clamp(custom[4]+y,action.id==="tower"?-72:-54,action.id==="tower"?-8:73);
    }else if(!action.id||racing()){
      if(racing())action.parade.following=false;
      stopTrack();yaw+=x;pitch=clamp(pitch+y,-67,72);
    }
  }
  function zoom(by){
    if(paused||loading)return;
    if(custom){
      action.lift=null;
      const [lo,hi]=lookouts[action.id]?.zoom||[22,90];
      custom[5]=clamp(custom[5]+by,lo,hi);
    }else if(!action.id)fov=clamp(fov+by,43,77);
  }
  function target(index){
    const q=canSnap(custom,action.id,index);
    return {...q,fov:custom[5],settled:stable,lifting:action.lift!=null,transition:!!transition};
  }
  function assist(index){
    if(!custom||!lookouts[action.id])return;
    action.lift=null;
    const q=target(index);
    custom[2]+=q.dx;custom[4]+=q.dy;
    custom[5]=action.id==="tower"?51:32;
    stable=0;
  }
  function tap(clientX,clientY){
    if(!roaming())return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),camera);
    if(area.id==="garden"){
      const goal=touchGround(area,ray.ray.origin,ray.ray.direction);
      if(goal&&distance(pos,goal)>.28&&visible(area,pos,goal))go(goal);
    }else if(ray.ray.intersectPlane(plane,vec)&&vec.distanceTo(camera.position)<20.1){
      const goal=floorGoal(area,pos,[vec.x,-vec.z]);
      if(distance(pos,goal)>.28&&visible(area,pos,goal))go(goal);
    }
  }
  function nearby(){
    return nearSpot(area,points,pos)||nearbyBloom(area,pos,book);
  }
  function flowerTarget(){
    return centredBloom(custom,camera.aspect,action.id);
  }
  function tryOn(){
    const front=bearing(pos,bloomById[action.id].target);
    // Find a clear shoulder view even when the player is against a wall.
    let best=0;
    for(const a of [17,-17,0,37,-37,58,-58,78,-78,102,-102,140,-140,180]){
      const eye=frameOf(...pos,front+a,height,1,58);
      const {range}=followView(world.architecture,eye);
      if(range>best){best=range;custom=eye;}
      if(best>2.74)break;
    }
    action.fitted=true;
    boom=Infinity;
    transition=null;
  }
  function report(){
    const near=nearby();
    const markers=[];
    for(const p of points){
      const dist=distance(pos,p.pos);
      if(dist>18.91||p.id===near?.id||destination&&destination.id!==p.id)continue;
      if(!visible(area,pos,p.pos))continue;
      const [x,y,z]=floating[p.id]||(p.lamp?[...p.lamp,2.26]:area.id==="garden"?[-2.427,-10.82,2.62]:[0,-17.37,2.535]);
      vec.set(x,z,-y).project(camera);
      const u=(vec.x+1)*50,v=(1-vec.y)*50;
      if(vec.z>=1||vec.z<=0||u<5||u>95||v<14||v>74)continue;
      if(distance(pos,p.pos)<1.2)continue;
      if(markers.some(m=>Math.abs(m.u-u)*camera.aspect<.153*100&&Math.abs(m.v-v)<8))continue;
      markers.push({id:p.id,u:Math.round(u*10)/10,v:Math.round(v*10)/10,distance:Math.round(dist)});
    }
    const data={area:area.id,near:near?.id||null,route:destination?.id||null,
      path:auto.length?Math.ceil(lengthOf([pos,...auto])):0,
      pos:pos.map(v=>Math.round(v*100)/100),yaw:Math.round(yaw),
      markers:markers.sort((a,b)=>a.distance-b.distance).slice(0,3)};
    const key=JSON.stringify(data);
    if(key!==lastReport){callbacks.report(data);lastReport=key;}
  }
  function currentView(moved,dt){
    const following=action.fitted||book.follow&&(!action.id||action.id==="photo");
    const sway=still||following||avatar.stairs||moved<=0?0:.023*sin(step*4.31);
    let wanted=custom?[...custom]:focusPose(action,camera.aspect,canvas.clientHeight)||frameOf(...pos,yaw,height+sway,pitch,fov);
    avatar.visible=false;
    if(action.lift!=null)return towerView(elapsed-action.lift);
    if(following){
      const chase=followView(world.architecture,wanted,boom,dt);
      wanted=chase.view;
      boom=chase.range;
      avatar.visible=chase.visible;
      if(action.fitted&&chase.visible){
        const d=Math.max(.1,distance(wanted,pos));
        wanted[4]=-Math.atan2(wanted[3]-1.056,d)/degree;
        wanted[5]=clamp(2*atan(1.42/d)/degree,43,86);
      }
    }
    if(area.id==="garden"&&(!action.id||action.id==="photo"))wanted[3]+=bankHeight(...pos);
    if(lookouts[action.id]&&action.id!=="tower"&&camera.aspect<.714){
      // Framing the whole bear (including ears and paws) is a horizontal constraint.
      wanted[5]=2*atan(Math.tan(wanted[5]*degree/2)*.714/camera.aspect)/degree;
    }
    if(!transition)return [...wanted];
    const u=smooth(0,.508,elapsed-transition.start);
    const mix=wanted.map((v,i)=>i===2?toward(transition.from[i],v,u):lerp(transition.from[i],v,u));
    if(u>=1)transition=null;
    return mix;
  }
  function snap(){
    if(lost||!world)return null;
    renderer.render(world.scene,camera);
    const ratio=Math.min(1,1100/Math.max(canvas.width,canvas.height));
    const copy=blank(Math.max(1,Math.round(canvas.width*ratio)),Math.max(1,Math.round(canvas.height*ratio)));
    copy.getContext("2d").drawImage(canvas,0,0,copy.width,copy.height);
    return copy;
  }
  function frame(now){
    if(signal.aborted)return;
    frameId=requestAnimationFrame(frame);
    if(loading||hidden||lost||!world)return;
    const duration=last?(now-last)*.001:1/60;
    if(last&&duration<(low?.032:paused?.063:.015))return;
    const dt=clamp(duration,0,.072);
    last=now;elapsed+=dt;
    if(elapsed>=tickLight)timeLight();
    // Reduce fill rate if the live GPU misses its budget consistently.
    if(!paused&&duration<.4&&duration>0){
      frameCost+=duration;
      if(++frames>=90){
        if(frameCost/frames>.042&&renderScale>.719){
          renderScale=Math.max(.709,renderScale*.882);
          resize();
        }
        frames=0;frameCost=0;
      }
    }
    const was=pos;
    const moved=move(dt);step+=moved;
    avatar.pos=pos;
    if(moved>.001)avatar.heading=toward(avatar.heading,bearing(was,pos),1-Math.exp(-dt*16));
    else if(arrival)avatar.heading=toward(avatar.heading,arrival.yaw,1-Math.exp(-dt*9));
    avatar.stairs=area.id==="garden"&&onStairs(...pos);
    avatar.phase+=moved*(avatar.stairs?Math.PI/.3125:4.943);
    avatar.stride=lerp(avatar.stride,clamp(moved/Math.max(.001,dt*2.4)),1-Math.exp(-dt*18));
    if(!paused){
      if(action.parade){
        const event=paradeStep(action.parade,area,pos,yaw,dt);
        if(event){
          stopTrack();
          callbacks.chime(event);
          if(event==="finish"){
            resetKeys();beginView();
            yaw=0;pitch=6;fov=61;action.celebrate=true;
          }
        }
      }
      if(lookouts[action.id]){
        const fd=canSnap(custom,action.id,action.index||0);
        if(action.lift!=null&&elapsed-action.lift>=liftDuration)action.lift=null;
        stable=action.lift==null&&fd.centered&&fd.zoomed&&fd.wide&&!transition?stable+dt:0;
      }
      for(const fn of listeners)fn(dt,elapsed);
    }
    pose=currentView(moved,dt);
    setView(camera,pose);
    const cheer=area.id==="main"&&(showUntil>elapsed||action.celebrate);
    world.env.frame(elapsed,!!cheer,action);
    world.trailLights(camera,still?0:elapsed,1-world.env.uniforms.day.value,!action.id);
    world.showShells(camera,still?0:elapsed,1-world.env.uniforms.day.value,!action.id);
    world.cast.frame(elapsed,dt,action,camera,!!cheer,avatar);
    const trail=racing()?action.parade.trail:auto;
    route.draw(trail.length?[pos,...trail]:[],still?0:elapsed,area);
    if(free()&&elapsed>=reportAfter){reportAfter=elapsed+.064;report();}
    renderer.render(world.scene,camera);
  }
  const api={
    focus,restore,go,turn,zoom,tap,travel,updateBook,target,assist,snap,stopTrack,startParade,followLamp,
    patch(data){
      Object.assign(action,data);
      if(data.river){transition=null;timeLight();}
      if("flight" in data)transition=null;
    },
    key(code,value){
      if(value){
        if(action.lift!=null&&code.startsWith("Arrow"))action.lift=null;
        keys.add(code);
      }else keys.delete(code);
    },
    resetKeys,
    suspended(){return lost||hidden||loading||paused;},
    stick(x,y){held=[x,y];},
    stop(){stopTrack();resetKeys();reportAfter=0;},
    pause(value){paused=value;resetKeys();last=0;},
    listen(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    celebrate(){showUntil=elapsed+5.4;},
    flowerTarget,tryOn,
    near(){return area&&nearby()?.id;},
  };
  callbacks.bind(api);
  try{
    zones=assets.zones;
    library=await loadSculpture("players.bin",signal,assets.players);
    ensureLive(signal);
    const entered=await travel("main",assets.street);
    if(entered&&!signal.aborted)frameId=requestAnimationFrame(frame);
  }catch(error){
    if(!signal.aborted){
      signal.removeEventListener("abort",cleanup);
      cleanup();
    }
    throw error;
  }
  return api;
}
