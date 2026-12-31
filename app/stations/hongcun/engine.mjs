import {nightShells} from "../../station-ui/night-shells.mjs";
import { lanternModels } from "../../station-ui/lantern-models.mjs";
import { walkAxes, editableOrModified, WALK_KEYS } from "../../station-ui/travel-controls.mjs";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { bridge, byId, heightAt, parade, spawn, waterTrail } from "./village.mjs";
import { move, nearby, free, route, itinerary, wallAt, belowEaves, distance } from "./walk.mjs";
import { noiseMap, patina, vec, lampField, canvasMap } from "./matter.mjs";
import { landscape } from "./landscape.mjs";
import {turnBlessings} from "./bazaar.mjs";
import { inStreet,stallAt,stallStop } from "./street.mjs";
import { innView } from "./postcards.mjs";
import { oxWalk } from "./ox.mjs";
import { newTrip, flow, scoreboard, steer } from "./river.mjs";
import { riverView } from "./river-view.mjs";
import { villageLife } from "./life.mjs";
import {hand} from "./props.mjs";
import {encounterView,fieldCamera} from "./encounter-view.mjs";
import { disposeGroup, fish } from "./models.mjs";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const rad=Math.PI/180;
const portraitBearing=(camera,subject)=>Math.atan2(camera.x-subject.x,camera.z-subject.z);
const bearing=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);

// Count the bytes before inflating the GLB. Don't guess a percentage if
// the host streams without a length, or applies its own transport encoding.
export async function readVillage(request,signal,report){
  signal.throwIfAborted();
  if(!request.ok) throw Error("Cannot load waterside.bin ("+request.status+")");
  const total=request.headers.get("Content-Encoding")?0:Number(request.headers.get("Content-Length"))||0;
  let received=0,last=-1;
  const meter=new TransformStream({
    transform(chunk,controller){
      signal.throwIfAborted();
      received+=chunk.byteLength;
      const mark=total?Math.floor(received/total*20):Math.floor(received/524288);
      if(mark!==last){
        last=mark;
        report({received,total:received>total?0:total});
      }
      controller.enqueue(chunk);
    },
  });
  const bytes=await new Response(request.body.pipeThrough(meter).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  signal.throwIfAborted();
  report({preparing:true});
  return bytes;
}
async function buildings(signal,emit){
  const response=await fetch("/places/hongcun/waterside.bin",{signal});
  const bytes=await readVillage(response,signal,progress=>emit("loading",progress));
  const model=await new GLTFLoader().parseAsync(bytes,"/places/hongcun/");
  return model.scene;
}

function routeMarks(scene){
  const marks=new T.InstancedMesh(new T.CircleGeometry(.105,12).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffcd65,transparent:true,opacity:.86}),18);
  marks.frustumCulled=false;
  marks.count=0;
  const outline=new T.Shape();
  outline.moveTo(.19,0);
  outline.bezierCurveTo(.13,.1,0,.115,-.084,.024);
  outline.lineTo(-.178,.088);outline.lineTo(-.15,0);outline.lineTo(-.178,-.088);
  outline.lineTo(-.084,-.024);outline.bezierCurveTo(0,-.115,.13,-.1,.19,0);
  const smallFish=new T.ShapeGeometry(outline,5).rotateX(-Math.PI/2);
  const circle=marks.geometry;
  scene.add(marks);
  const dot=new T.Matrix4();
  marks.addEventListener("dispose",()=>{(marks.geometry===circle?smallFish:circle).dispose();});
  return (pos,path,level)=>{
    marks.geometry=level>=2?smallFish:circle;
    marks.count=0;
    let p=pos;
    for(const q of path){
      const d=distance(p,q);
      for(let i=.85;i<d;i+=.91) {
        const x=p[0]+(q[0]-p[0])*i/d, y=p[1]+(q[1]-p[1])*i/d;
        dot.makeRotationY(Math.atan2(q[1]-p[1],q[0]-p[0]));
        dot.setPosition(x,heightAt(x,y)+.126,-y);
        marks.setMatrixAt(marks.count++,dot);
        if(marks.count===18) break;
      }
      p=q;
      if(marks.count===18) break;
    }
    marks.instanceMatrix.needsUpdate=true;
  };
}

function fireflies(scene){
  const dots=new T.BufferAttribute(new Float32Array(54),3);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",dots);
  const map=canvasMap(32,(ctx,n)=>{
    const g=ctx.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,"#fffffc");g.addColorStop(.22,"#ffed8e");g.addColorStop(.3,"#ffc85499");g.addColorStop(1,"#ffe26800");
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
  });
  const motes=new T.Points(geometry,new T.PointsMaterial({map,size:.116,transparent:true,depthWrite:false}));
  motes.frustumCulled=false;
  scene.add(motes);
  return (visible,pos,t)=>{
    motes.visible=visible;
    if(!visible)return;
    for(let i=0;i<dots.count;i++){
      const a=2.4*i+t*.23,r=1.15+.63*Math.sin(i*3.2+t*.45);
      dots.setXYZ(i,r*Math.cos(a),.95+.76*Math.sin(i+t*.82),r*Math.sin(a));
    }
    dots.needsUpdate=true;
    motes.position.copy(vec(...pos,heightAt(...pos)));
  };
}

// Static buildings and trees use a cached directional shadow. A single
// instanced soft patch stays under each moving pair of feet without stale
// silhouettes left behind in the shadow map.
function footShadows(scene,actors){
  const map=canvasMap(64,(ctx,n)=>{
    const halo=ctx.createRadialGradient(32,32,3,32,32,32);
    halo.addColorStop(0,"#161427aa");halo.addColorStop(.46,"#26141758");halo.addColorStop(1,"#23110e00");
    ctx.fillStyle=halo;ctx.fillRect(0,0,n,n);
  });
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  const disks=new T.InstancedMesh(new T.PlaneGeometry(1.16,.76).rotateX(-Math.PI/2),material,actors.length);
  disks.frustumCulled=false;
  const up=new T.Vector3(0,1,0),normal=new T.Vector3(),stamp=new T.Object3D();
  for(const actor of actors)actor.body.traverse(child=>{child.castShadow=false;});
  scene.add(disks);
  return ()=>{
    disks.count=0;
    for(const {body} of actors){
      if(!body.visible)continue;
      const x=body.position.x,y=-body.position.z;
      const sx=heightAt(x+.05,y)-heightAt(x-.05,y),sy=heightAt(x,y+.05)-heightAt(x,y-.05);
      normal.set(-sx,.1,sy).normalize();
      stamp.quaternion.setFromUnitVectors(up,normal);
      stamp.position.copy(body.position);
      stamp.position.y+=.028;
      stamp.updateMatrix();
      disks.setMatrixAt(disks.count++,stamp.matrix);
    }
    disks.instanceMatrix.needsUpdate=true;
  };
}

export async function enter(canvas,signal,options,emit) {
  const model=await buildings(signal,emit);
  if(signal.aborted){disposeGroup(model);return;}
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(60,1,.045,240);
  const low=options.low;
  const renderer=new T.WebGLRenderer({
    canvas,antialias:!low,alpha:false,powerPreference:low?"low-power":"high-performance",
  });
  let outdoors, closed=false, closeup=null, encounter=null;
  function dispose(){
    if(closed) return;
    closed=true;
    renderer.setAnimationLoop(null);
    closeup?.dispose();
    outdoors?.dispose();
    disposeGroup(scene);
    renderer.dispose();
  }
  signal.addEventListener("abort",dispose,{once:true});
  const grain=noiseMap();
  signal.addEventListener("abort",()=>grain.dispose(),{once:true});
  const life=villageLife(scene,low);
  const contacts=footShadows(scene,[life.player,life.visitor,...life.team,...life.people]);
  const field=lampField(life.sources);
  signal.addEventListener("abort",()=>field.map.value.dispose(),{once:true});
  const windows=new Set();
  model.traverse(o=>{
    if(o.name==="SpringMarket")o.visible=false;
    if(!o.isMesh)return;
    turnBlessings(o.name,o.geometry.attributes.position);
    o.receiveShadow=o.castShadow=true;
    const m=o.material;
    if(m.name==="Window") windows.add(m);
    if(["Roof","Metal","Wood","Plaster"].includes(m.name))m.side=T.DoubleSide;
    if(["Stone","Wood","Plaster","Roof","Metal","Porcelain","Grain","Cloth"].includes(m.name))patina(m,grain,field);
  });
  scene.add(model);
  outdoors=landscape(scene,renderer,grain,low);
  patina(outdoors.ground.material,grain,field);
  const trail=routeMarks(scene),motes=fireflies(scene);
  const trailLights=lanternModels(scene,"hongcun",{byId,heightAt},low);
  const showShells=nightShells(scene,()=>emit("firework"));
  const keys=new Set();
  const lensTarget=new T.Vector3();
  let waveStart=-100,trip=null,river=null,previousRiver="",waterClock=0;
  const opening=(canvas.clientWidth<.8*canvas.clientHeight?-35:spawn[2])*rad;
  const state={
    pos:spawn.slice(0,2),yaw:opening,heading:opening,
    pitch:-.16,moving:false,firstPerson:false,parading:false,leg:0,finale:false,photo:null,
    save:options.save, path:[], goal:null, pause:false,look:false,
  };
  const on=(el,name,fn,extra={})=>el.addEventListener(name,fn,{...extra,signal});
  let drag, stick=[0,0], lastStatus="",lastUi=0, lastMotion=0, stepMeters=0;
  let queue=[], fullLength=0, tracking=null, view=null;
  let clock=performance.now(), elapsed=0, lastRender=-Infinity;
  let overrideLamp, priorLamp="";
  const resetInput=()=>{keys.clear();stick=[0,0];drag=null;};
  function endRiver(finished=false){
    if(!trip)return;
    const result=finished?scoreboard(trip):null;
    river.dispose();
    camera.up.set(0,1,0);
    trip=river=null;
    outdoors.water.forceUpdate=true;
    emit("riverEnd",result);
  }
  const stop=(announce=false)=>{
    endRiver();
    if(announce&&tracking) emit("stopped",tracking);
    state.stallYaw=null;state.path=[];state.goal=null;state.parading=false;state.finale=false;state.leg=0;
    state.moving=false;tracking=null;queue=[];fullLength=0;
    resetInput();
  };
  function jump(id) {
    const p=byId[id];
    if(!p)return;
    stop();
    state.pos=[p.x,p.y];
    state.yaw=state.heading=p.yaw*rad;
    state.pitch=-.16;
    state.needsView=true;
    lastRender=-Infinity;
    outdoors.water.forceUpdate=true;
    lastStatus="";
  }
  function go(id,walk=null) {
    const place=byId[id];
    if(!place)return;
    const waterLeg=walk?.startsWith("water-")?Number(walk.at(-1)):-1;
    const points=walk==="parade"?parade:walk==="ox"?oxWalk:waterLeg>=0?waterTrail.slice(waterLeg,waterLeg+2):[[place.x,place.y]];
    const path=itinerary(state.pos,points);
    if(!path){emit("blocked");return;}
    stop();
    state.path=path;
    state.goal=id;
    state.parading=walk==="parade";
    tracking=walk;
    queue=points.slice();
    fullLength=queue.length;
    state.pitch=-.19;
    lastMotion=-Infinity;
  }
  function aim(p) {
    const path=route(state.pos,p);
    if(!path)return;
    stop(true);
    state.path=path;
    lastMotion=-Infinity;
  }
  function compose(id) {
    stop();
    state.photo=id;
    view=id?{pan:id==="bridge"||id==="moon"?.15:0,tilt:0,zoom:1}:null;
    outdoors.water.forceUpdate=true;
  }
  function faceFriend(id){
    const npc=id==="peer"?life.visitor:life.people.find(n=>n.id===id);
    if(!npc)return;
    const {x,z}=npc.body.position;
    state.yaw=state.heading=bearing(state.pos,[x,-z]);
    state.pitch=-.27;
  }
  const ctl={
    go,jump,stop,compose,faceFriend,
    inReach(id){return nearby(...state.pos)?.id===id;},
    focus(task){
      if(closed)return;
      if(task?.id!==encounter?.id){
        stop();
        closeup?.dispose();
        closeup=null;
        try{if(task)closeup=encounterView(task,options.save.lamp,elapsed,scene);}
        catch(error){encounter=null;emit("error",error);return;}
        outdoors.water.forceUpdate=true;
        lastRender=-Infinity;
      }
      encounter=task;
    },
    greet(id){
      if(!id||id!==state.friend)return false;
      stop();faceFriend(id);life.greet(id,elapsed);waveStart=-100;
      state.greetingUntil=elapsed+2.6;
      return true;
    },
    atStall(i){return !state.path.length&&stallAt(state.pos)===i;},
    stall(i){
      const [x,y,yaw]=stallStop(i);
      const path=route(state.pos,[x,y]);
      if(!path)return;
      stop();state.path=path;state.goal="market";state.stallYaw=yaw;lastMotion=-Infinity;
    },
    findFriend(pos){
      if(free(...pos))aim(pos);
    },
    startRiver(gentle){
      if(!options.save.lamp)return;
      stop();
      trip=newTrip(gentle,Math.floor(Math.random()*16));
      river=riverView(scene,trip,options.save.lamp);
      waterClock=0;previousRiver="";
      outdoors.water.forceUpdate=true;
      emit("river",scoreboard(trip));
    },
    endRiver:()=>endRiver(),
    steer(side){steer(trip,side);},
    pauseRiver(){
      if(!trip)return;
      trip.paused=!trip.paused;
      clock=performance.now();
      emit("river",scoreboard(trip));
    },
    wave(){if(elapsed-waveStart>.68){waveStart=elapsed;emit("drum");}},
    routePhoto(){
      state.photo="parade";
      view={pan:0,tilt:0,zoom:1};
      outdoors.water.forceUpdate=true;
    },
    unfreeze(){state.photo=null;view=null;},
    set(patch){
      const paused=options.paused;
      Object.assign(options,patch);
      if(options.paused)resetInput();
      if(paused!==options.paused){clock=performance.now();outdoors.water.forceUpdate=true;}
    },
    joystick(x,y){stick=[x,y];},
    turn(amount){state.yaw+=amount;lastMotion=elapsed;},
    center(){state.yaw=state.heading;state.pitch=-.16;lastMotion=elapsed;},
    view(patch){if(view) Object.assign(view,patch);},
    pose:()=>({
      pos:[...state.pos],yaw:state.moving?state.heading:state.yaw,walking:state.moving&&!options.paused,
      lamp:options.save.carry?options.save.lamp:null,writing:options.save.couplet!==null,
      celebrating:state.parading||state.finale,
    }),
    capture(pair=false){
      outdoors.water.forceUpdate=true;
      // Render the keepsake at a higher resolution than a narrow live view.
      const oldRatio=renderer.getPixelRatio(),originalPhase=options.phase;
      const at=performance.now();
      const printRatio=Math.min(2.55,Math.max(oldRatio,(pair?1460:1820)/Math.max(width,height)));
      try{
        if(printRatio>oldRatio)renderer.setPixelRatio(printRatio);
        const take=phase=>{
          options.phase=phase;
          outdoors.water.forceUpdate=true;
          draw(at,true);
          return canvas.toDataURL("image/jpeg",.93);
        };
        return pair?[take(2),take(4)]:[take(originalPhase)];
      }finally{
        options.phase=originalPhase;
        if(printRatio>oldRatio)renderer.setPixelRatio(oldRatio);
        if(pair||printRatio>oldRatio)draw(at,true);
      }
    },
  };
  const bindings=[...WALK_KEYS,"ShiftLeft","ShiftRight"];
  on(window,"keydown",e=>{
    if(options.paused||encounter||state.photo||e.defaultPrevented||editableOrModified(e)||!bindings.includes(e.code))return;
    e.preventDefault();
    if(trip){
      if(e.code==="KeyA"||e.code==="ArrowLeft")steer(trip,-1);
      if(e.code==="KeyD"||e.code==="ArrowRight")steer(trip,1);
      return;
    }
    keys.add(e.code);
  });
  on(window,"keyup",e=>keys.delete(e.code));
  on(window,"blur",()=>{
    resetInput();
    if(trip&&!trip.paused)ctl.pauseRiver();
  });
  on(document,"visibilitychange",()=>{resetInput();clock=performance.now();});
  on(canvas,"webglcontextlost",e=>{
    e.preventDefault();
    renderer.setAnimationLoop(null);
    emit("lost");
  });
  on(canvas,"pointerdown",e=>{
    if(options.paused||encounter||drag||e.button!==0)return;
    if(trip){
      const rect=canvas.getBoundingClientRect();
      steer(trip,e.clientX-rect.left<rect.width/2?-1:1);
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0};
  });
  on(canvas,"pointermove",e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.moved+=Math.abs(dx)+Math.abs(dy);
    drag.x=e.clientX;drag.y=e.clientY;
    if(view){
      view.pan=clamp(view.pan-dx*.003,-.65,.65);
      view.tilt=clamp(view.tilt+dy*.002,-.27,.27);
    }else{
      state.yaw-=dx*.005;
      state.pitch=clamp(state.pitch+dy*.004,-.82,.59);
      lastMotion=elapsed;
    }
  });
  const ray=new T.Raycaster(), groundPlane=new T.Plane(new T.Vector3(0,1,0),0);
  on(canvas,"pointerup",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(drag.moved<9&&!state.photo&&!options.paused){
      const rect=canvas.getBoundingClientRect();
      ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
      groundPlane.constant=-heightAt(...state.pos);
      const p=ray.ray.intersectPlane(groundPlane,new T.Vector3());
      if(p&&p.distanceTo(camera.position)<36){
        // Refine the hit on the bridge and stairs and reject clicks straight
        // through a wall. Map guidance can still navigate around the building.
        for(let i=0;i<3;i++){
          groundPlane.constant=-heightAt(p.x,-p.z);
          if(!ray.ray.intersectPlane(groundPlane,p))return;
        }
        const target=[p.x,-p.z],steps=Math.ceil(distance(state.pos,target)*5);
        let accessible=free(...target);
        for(let i=1;i<steps&&accessible;i++){
          if(wallAt(state.pos[0]+(target[0]-state.pos[0])*i/steps,
            state.pos[1]+(target[1]-state.pos[1])*i/steps))accessible=false;
        }
        if(accessible&&!state.parading&&!state.finale)aim(target);
      }
    }
    drag=null;
  });
  for(const event of ["pointercancel","lostpointercapture"])
    on(canvas,event,e=>{if(e.pointerId===drag?.id)drag=null;});

  function advance(dt) {
    const held=k=>Number(keys.has(k));
    const {right:side,forward,turn}=walkAxes(held,stick[0],stick[1]);
    if(turn) {
      state.yaw+=dt*turn*2.34;
      lastMotion=elapsed;
    }
    const input=Math.hypot(side,forward);
    const was=state.pos;
    if(input>.06) {
      state.finale=false;
      if(state.path.length){
        // Preserve the held key or finger while cancelling a guided walk.
        const heldKeys=[...keys],currentStick=stick;
        stop(true);
        heldKeys.forEach(k=>keys.add(k));stick=currentStick;
      }
      const speed=(keys.has("ShiftLeft")||keys.has("ShiftRight")?6.6:4.55)*dt/Math.max(input,1);
      const dx=speed*(Math.cos(state.yaw)*side+Math.sin(state.yaw)*forward);
      const dy=speed*(Math.cos(state.yaw)*forward-Math.sin(state.yaw)*side);
      state.heading=Math.atan2(dx,dy);
      state.pos=move(state.pos,dx,dy);
    }else if(state.path.length){
      const goal=state.path[0],d=distance(state.pos,goal);
      const step=dt*(state.parading?3.18:tracking&&!tracking.startsWith("quest:")?3.56:5.15);
      if(d<.001||d<=step) {
        state.pos=goal;
        state.path.shift();
        if(queue.length && distance(goal,queue[0])<.05) {
          queue.shift();
          if(state.parading)state.leg=fullLength-queue.length;
          if(tracking)emit("checkpoint",{kind:tracking,index:fullLength-queue.length,total:fullLength});
        }
        if(!state.path.length) {
          const id=state.goal,kind=tracking,stallYaw=state.stallYaw;
          stop();
          if(id){
            state.finale=kind==="parade";
            state.yaw=state.heading=(stallYaw??(kind==="water-0"?90:kind==="parade"?180:byId[id].yaw))*rad;
            state.pitch=-.15;
            emit("arrive",{id,kind});
          }
        }
      }else{
        state.heading=bearing(state.pos,goal);
        if(elapsed-lastMotion>1.65){
          const turn=angleDiff(state.heading,state.yaw);
          state.yaw+=turn*(1-Math.exp(-dt*5.4));
        }
        state.pos=was.map((x,i)=>x+(goal[i]-x)*step/d);
      }
    }
    const walked=distance(was,state.pos);
    state.moving=walked>.001;
    stepMeters+=walked;
    if(stepMeters>.92){
      stepMeters%=.92;
      emit("footstep",{pos:state.pos,parade:state.parading});
    }
  }

  let shoulder=0,adjusting=false;
  function placeCamera() {
    const {yaw,pitch,pos:[x,y]}=state;
    const h=heightAt(x,y);
    const portrait=camera.aspect<.8;
    const framing=state.photo;
    let first=false;
    adjusting=false;
    const leg=state.finale?parade.length:state.leg;
    const pageant=(state.parading&&leg>0)||state.finale;
    state.cinema=options.cinema&&!options.firstPerson;
    const fromWater=pageant&&state.cinema;
    if(fromWater&&((leg>=3&&leg<=11)||leg>=15)) {
      // Hold the lens above open water. Aim between the leader and the
      // last follower, keeping the row of lights and its reflection in view.
      lensTarget.copy(vec(x,y,h+1.04));
      const partner=life.team.at(-1).body;
      if(partner.visible)lensTarget.lerp(partner.position.clone().add(new T.Vector3(0,1.02,0)),.48);
      if(leg<=11)camera.position.copy(vec(0,12.7,2.61));
      else if(leg===15)camera.position.copy(vec(Math.max(4,x+3.6),-33.5,3.1));
      else {
        const midY=state.finale?-40.1:Math.min(-26,y+3.55);
        camera.position.copy(vec(portrait?12.6:9.1,midY-1.7,2.78));
        if(state.finale)lensTarget.copy(vec(bridge.x,-40.1,1.63));
      }
      camera.lookAt(lensTarget);
      camera.rotation.reorder("YXZ");
      camera.rotation.y-=view?.pan||0;
      camera.rotation.x+=view?.tilt||0;
      const coverage=Math.atan((life.team.length*.97+1.15)/(camera.position.distanceTo(lensTarget)*camera.aspect))*2/rad;
      const targetFov=clamp(coverage,portrait?70:50,portrait?105:65)/(view?.zoom||1);
      camera.fov+=(targetFov-camera.fov)*(1-Math.exp(-12*state.dt));
    }else if(framing==="bridge"||framing==="moon"||framing==="home"||framing==="trees"||framing==="window"||framing==="rain"){
      // Off-axis cameras are on the bank, at the inn door and upstairs.
      const preset={
        bridge:[[portrait?16.3:10,-45.6,2.03],[bridge.x,-39.83,1.52],portrait?61:47],
        moon:[[0,3.8,1.86],[0,21,1.36],portrait?65:47],
        home:innView(camera.aspect),
        trees:[[-34,20.7,2.07],[-36.86,27.31,2.39],portrait?83:66],
        rain:[[-9.26,-9.95,2.31],[-9,-6,.99],portrait?83:64],
        window:[[17.35,13,4.89],[0,13,1.13],portrait?63:53],
      }[framing];
      camera.position.copy(vec(...preset[0]));
      camera.lookAt(vec(...preset[1]));
      camera.rotation.reorder("YXZ");
      camera.rotation.y-=view.pan;
      camera.rotation.x+=view.tilt;
      camera.fov=Math.min(138,preset[2]/view.zoom);
    }else{
      const street=inStreet(state.pos);
      const stall=street&&!framing?stallAt(state.pos):-1;
      const facing=stall<0?0:clamp((Math.cos(stallStop(stall)[2]*rad-yaw)-.48)*2,0,1);
      // Let the player look over one shoulder to see the vendor across the counter.
      shoulder+=((state.moving?0:facing)-shoulder)*(options.still?1:1-Math.exp(-10*state.dt));
      if(!street||framing)shoulder=0;
      adjusting=Math.abs(shoulder-(state.moving?0:facing))>.002;
      let range=street?3.22:portrait?5.68:5.14;
      const sin=Math.sin(yaw),cos=Math.cos(yaw);
      for(let t=.16;t<=range;t+=.12){
        if(wallAt(x-sin*t,y-cos*t)||(pageant&&t>2&&belowEaves(x-sin*t,y-cos*t))){range=Math.max(0,t-.27);break;}
      }
      if(range<1.52||options.firstPerson||framing==="free") {range=0;first=true;}
      const shift=first?0:shoulder*(portrait?1.25:2.08);
      const backX=x-sin*range+cos*shift,backY=y-cos*range-sin*shift;
      const bow=first&&!framing&&!options.still?(state.salute?.[1]||0):0;
      const lift=first?1.59-bow*.085:1.52+range*(pageant?.287:.218);
      const at=Math.max(h+lift,heightAt(backX,backY)+1.05);
      camera.position.copy(vec(backX,backY,at));
      camera.rotation.set((first?pitch+.086-bow*.069:pageant?-.225:pitch+shoulder*(portrait?.005:.078))+(view?.tilt||0),-yaw+Math.atan2(shift,range+2.25)-(view?.pan||0),0,"YXZ");
      camera.fov=(portrait?67:59)/(view?.zoom||1);
    }
    camera.updateProjectionMatrix();
    state.firstPerson=first;
  }
  const palms=[hand(),hand()],grip=hand();
  scene.add(...palms,grip);
  function foreground(save) {
    const pov=!encounter&&!trip&&state.firstPerson&&!state.photo;
    const [clasp,bow]=state.salute;
    for(const [i,wrist] of palms.entries()){
      wrist.visible=pov&&clasp>.001;
      if(!wrist.visible)continue;
      const sign=i?1:-1;
      const a=options.still?1:clasp,size=Math.min(.37,camera.aspect*.58);
      wrist.scale.set(sign*size,size,size);
      wrist.position.set(sign*(.034+.17*(1-a))*size/.37,-.54+.37*a-.025*bow,-.7+i*.025);
      wrist.position.applyQuaternion(camera.quaternion).add(camera.position);
      wrist.quaternion.copy(camera.quaternion);
      wrist.rotateZ(sign*(.23+.52*a));
    }
    const enabled=pov&&save.carry&&save.lamp&&stallAt(state.pos)<0&&!(elapsed<state.greetingUntil);
    const key=JSON.stringify(save.lamp);
    if(priorLamp!==key) {
      priorLamp=key;
      if(overrideLamp)disposeGroup(overrideLamp);
      overrideLamp=save.lamp?fish(save.lamp,true):null;
      if(overrideLamp)scene.add(overrideLamp);
    }
    grip.visible=!!enabled;
    if(!overrideLamp)return;
    overrideLamp.visible=!!enabled;
    if(!enabled)return;
    const size=camera.aspect<.8?Math.min(.124,.263*camera.aspect):.18;
    const up=state.waveTime>1.55?0:options.still?1:Math.sin(state.waveTime*Math.PI/1.55);
    const bob=options.still?0:Math.sin(elapsed*2.2)*.005;
    const x=.26*Math.min(camera.aspect,1.82)-up*size*.3;
    const y=-.191-size+bob+up*.244;
    overrideLamp.scale.setScalar(size);
    overrideLamp.quaternion.copy(camera.quaternion);
    overrideLamp.position.set(x,y,-.78);
    overrideLamp.position.applyQuaternion(camera.quaternion).add(camera.position);
    grip.scale.setScalar(size*1.52);
    grip.position.set(x+.018,y+.016,-.778);
    grip.position.applyQuaternion(camera.quaternion).add(camera.position);
    grip.quaternion.copy(camera.quaternion);
    grip.rotateZ(.34);
  }

  let width=0,height=0;
  function draw(time,force=false) {
    if(closed||signal.aborted)return;
    if(!force&&(document.hidden||options.paused&&!state.needsView))return;
    state.needsView=false;
    const live=!!encounter&&!options.still||drag||state.path.length||state.moving||keys.size||stick[0]||stick[1]||
      adjusting||elapsed<state.greetingUntil||options.room?.partner?.walking||state.waveTime<3||(trip&&!trip.waiting&&!trip.paused);
    const delay=live?(low?32:15):options.still?125:low?75:50;
    if(!force&&time-lastRender<delay-.6)return;
    const dt=clamp((time-clock)*.001,0,.075);
    lastRender=clock=time;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(w!==width||h!==height) {
      width=w;height=h;
      renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.25:1.65,Math.sqrt(2350000/(w*h))));
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      outdoors.water.forceUpdate=true;
    }
    state.dt=dt;
    elapsed+=dt;
    if(trip) {
      if(!trip.paused&&!trip.waiting)waterClock+=dt;
      const event=flow(trip,dt);
      if(event==="hit"||event==="miss")emit("petal",event);
      if(event==="finish")endRiver(true);
      else{
        river.update(waterClock,camera,options.still,event);
        const current=scoreboard(trip);
        const key=JSON.stringify(current);
        if(previousRiver!==key){emit("river",current);previousRiver=key;}
        state.firstPerson=false;
      }
    }
    if(encounter){
      state.firstPerson=true;
      fieldCamera(camera,encounter.id,encounter.leg);
    }else if(!trip){
      if(!options.paused&&!state.photo&&!force)advance(dt);
      placeCamera();
    }
    state.save=options.save;
    state.room=options.room;
    state.waveTime=elapsed-waveStart;
    state.serverTime=Date.now()+(options.offset||0);
    const night=trip||encounter?.id==="moon"||encounter?.id==="stars";
    const light=outdoors.animate(elapsed,trip?camera.position:vec(...state.pos,0),night?4:options.phase,options.still,state.serverTime);
    field.glow.value=.03+light.night*.96;
    trailLights(camera,options.still?0:elapsed,light.night,!trip&&!encounter&&!state.photo&&!state.finale);
    showShells(camera,options.still?0:elapsed,light.night,!trip&&!encounter&&!state.photo&&!state.finale);
    for(const m of windows){
      m.emissive.setHex(0xff912b);
      m.emissiveIntensity=light.night*.89;
    }
    state.arranging=["post","serve"].includes(encounter?.id)?encounter.id:null;
    life.tick(elapsed,state,light.night,options.still);
    if(state.parading||state.finale){
      for(const companion of life.team){
        // Near clipping should not remove a walker from the path used to frame the next shot.
        for(const part of companion.body.children)part.visible=camera.position.distanceTo(companion.body.position)>(state.firstPerson?1.5:3.15);
      }
    }
    if(state.photo==="bridge"){
      life.player.body.position.copy(vec(bridge.x,bridge.center,heightAt(bridge.x,bridge.center)+.035));
    }
    if(state.photo==="moon"){
      // The NPC takes the lens on the south bank while you pose at the
      // opposite edge, so your fish and the north gate really reflect together.
      life.player.body.position.copy(vec(2.38,19.47,.035));
    }
    if(["bridge","moon","home","trees"].includes(state.photo)){
      const peer=state.room?.partner,subject=life.player.body,other=life.visitor.body;
      const paired=!!peer&&!peer.away&&peer.near===(state.photo==="home"?"inn":state.photo);
      if(state.photo==="home")subject.position.copy(vec(paired?-8.46:-9,-10.84,.03));
      if(state.photo==="trees")subject.position.copy(vec(-36.73,26.4,.035));
      subject.rotation.y=portraitBearing(camera.position,subject.position);
      if(paired){
        other.visible=true;
        if(state.photo==="bridge"){
          subject.position.copy(vec(-3,-40.99,heightAt(-3,-40.99)+.03));
          other.position.copy(vec(-3,-39.04,heightAt(-3,-39.04)+.03));
        }
        if(state.photo==="moon")other.position.copy(vec(.23,19.56,.035));
        if(state.photo==="home")other.position.copy(vec(-9.52,-10.77,.03));
        if(state.photo==="trees")other.position.copy(vec(-35.52,26.64,.035));
        subject.rotation.y=portraitBearing(camera.position,subject.position);
        other.rotation.y=portraitBearing(camera.position,other.position);
        life.visitor.pose(elapsed,false,options.still,true);
      }
    }
    if(encounter){
      // Do not let a bystander's coat fill the lens while kneeling at the water.
      for(const {body} of life.people)if(body.position.distanceTo(camera.position)<3.5)body.visible=false;
    }
    if(trip||encounter){life.player.body.visible=life.visitor.body.visible=false;}
    life.positionLight();
    contacts();
    foreground(state.save);
    trail(state.pos,options.paused||state.photo||!options.marks?[]:state.path,options.level);
    motes(options.level>=6&&!trip&&!encounter,state.pos,options.still?0:elapsed);
    closeup?.update?.(elapsed,options.still,encounter,camera);
    renderer.render(scene,camera);
    closeup?.draw?.(renderer,camera.aspect);
    if(time-lastUi>125||!lastStatus||force){
      const [x,y]=state.pos;
      const place=nearby(x,y);
      const status={
        near:place?.id||null,friend:state.friend,goal:state.goal,tracking,walking:!!state.path.length,
        finale:state.finale,leg:state.leg,sky:light.sky, minutes:Math.floor(light.minutes),
        pos:state.moving?[x,y]:state.pos.slice(), yaw:Math.round(state.yaw*36)/36,
        pan:view?.pan||0,tilt:view?.tilt||0,zoom:view?.zoom||1,
        path:state.path.slice(),first:state.firstPerson,
      };
      const key=JSON.stringify(status);
      if(key!==lastStatus){lastStatus=key;emit("status",status);}
      lastUi=time;
    }
  }
  draw(performance.now(),true);
  renderer.setAnimationLoop(t=>{
    try{draw(t);}catch(error){dispose();emit("error",error);}
  });
  return ctl;
}
