import { aimPitch } from "./sights.mjs";
import { drawScroll } from "./paper.mjs";
import { createNavigator, distance, bearing, headingStep, lengthOf, turn, TRAIL } from "./navigation.mjs";

const root = "/places/guangzhou/";
const dir = degrees => degrees*Math.PI/180;
const travelKeys = ["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowRight","ArrowLeft","ShiftLeft","ShiftRight"];
const clamp = (v,l,h) => Math.max(l,Math.min(h,v));

// A transient gateway error at the door should leave the illustration
// on screen. Retry only before streaming starts, never for missing files.
async function download(file,signal,request){
  const url=root+file;
  for(let attempt=0;attempt<2;attempt++){
    if(attempt)await new Promise(resolve=>setTimeout(resolve,420));
    signal.throwIfAborted();
    let response;
    try {
      response=await request(url,{signal});
    } catch(error) {
      if(attempt||signal.aborted||!(error instanceof TypeError))throw error;
      continue;
    }
    if(response.ok)return response;
    await response.body?.cancel();
    if(![408,502,503,504].includes(response.status)||attempt){
      throw new Error("Guangzhou "+file+" "+response.status);
    }
  }
}

// Keep fetch and stream failures distinct from WebGL initialization or loss.
export class MarketAssetError extends Error {}
async function readAsset(promise,signal){
  try {return await promise;}
  catch(error){
    signal.throwIfAborted();
    throw new MarketAssetError(error.message,{cause:error});
  }
}
export function requestMarket(file,signal,{request=fetch,read=response=>response}={}){
  return readAsset(download(file,signal,request).then(read),signal);
}

export async function startMarket({canvas,signal,api,progress,onReady,onPose,onInteract,onPick,onFail,low=false}) {
  const data=await requestMarket("walk.json?v=guangzhou-943b24c",signal,{read:r=>r.json()});
  const zone=data.zones[0];
  const nav=createNavigator(zone);
  const { makeScenery } = await readAsset(import("./scenery.mjs"),signal);
  signal.throwIfAborted();
  let clockOffset=0,followed=null,role=null;
  const clock=()=>new Date(Date.now()+clockOffset);
  const loadModel=read=>requestMarket(zone.model+"?v=guangzhou-943b24c",signal,{read});
  const world=await makeScenery({canvas,zone,nav,signal,progress,low,clock,loadModel});
  if(signal.aborted) return;
  const state={
    pos:zone.spawn.slice(0,2),yaw:dir(zone.spawn[2]),pitch:.17,
    phase:null,view:null,blocked:false,still:matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
  const keys=new Set();
  let stick=[0,0],drag=null,goal=null,path=[],aim=null,poseTime=-1,last=-1;
  let frame,dirty=true,arrived=null,steps=0,needsReport=false;
  const on=(object,event,handler)=>object.addEventListener(event,handler,{signal});
  function report(time,force=false) {
    if(!force && time-poseTime<90){needsReport=true;return;}
    needsReport=false;
    poseTime=time;
    const near=nav.nearest(state.pos,state.yaw);
    onPose({pos:state.pos,yaw:state.yaw,pitch:state.pitch,near:near?.id??null,
      destination:goal?.id,remaining:goal?lengthOf([state.pos,...path]):0,arrived,
      route:goal?[state.pos,...path]:[]});
    arrived=null;
  }
  function stop() {
    path=[];
    goal=null;
    aim=null;
    dirty=true;
    world.guide?.([]);
  }
  function reset() {
    keys.clear();
    stick=[0,0];
    drag=null;
    last=-1;
  }
  function go(place) {
    const target=typeof place==="string"?[...zone.spots,...TRAIL].find(p=>p.id===place):place;
    if(!target)return false;
    const route=nav.route(state.pos,target.pos);
    if (!route) return false;
    stop(); reset();
    path=route.slice(1);
    goal=target;
    if(!state.blocked)world.guide?.(route);
    report(performance.now(),true);
    return true;
  }
  function interact() {
    const p=nav.nearest(state.pos,state.yaw);
    onInteract(p?.id??null,true);
  }
  function refresh() {
    dirty=true;
    report(performance.now(),true);
  }
  Object.assign(api,{
    nav,zone,go,stop,interact,clock,
    cancelWalk(){stop();refresh();},
    turntable:world.turntable,drawScroll,
    isPortrait:()=>canvas.clientWidth<canvas.clientHeight,
    roomShot:(view,room,game,phase)=>{
      world.paint({...game,home:room},room);
      const pic=world.stillShot({...state,phase:phase??state.phase,view:{...view,interior:true},still:true});
      world.paint(game);dirty=true;return pic;
    },
    paint(game,room){world.paint(game,room);dirty=true;},
    dress(item){world.dress(item);dirty=true;},
    pose:()=>({pos:state.pos,yaw:state.yaw,pitch:state.pitch}),
    resume({pos,yaw,pitch}){
      if(goal||stick.some(Boolean)||keys.size||drag||!Array.isArray(pos)||pos.length!==2||
        ![...pos,yaw,pitch].every(Number.isFinite)||!nav.free(pos))return;
      // A late reconnect should never move someone already walking.
      if(distance(state.pos,zone.spawn)>.001||Math.abs(state.yaw-dir(zone.spawn[2]))>.001)return;
      state.pos=[...pos];state.yaw=yaw;state.pitch=clamp(pitch,-1.14,1.12);
      refresh();
    },
    companion(peer,seat,offset){
      clockOffset=role==null||seat==null?offset:clockOffset*.85+offset*.15;
      role=seat;
      const id=JSON.stringify([peer,seat]);
      if(id===followed)return;
      followed=id;
      world.companion(peer,seat);
      if(!state.blocked)dirty=true;
    },
    stick(x,y){if(!state.blocked){stick=[x,y]; if(x||y)stop();}},
    block(flag){
      state.blocked=flag;
      // Reading the map or album pauses a walk. Dismissing it continues
      // the exact same route unless the player selected a new destination.
      if(flag){reset();world.guide?.([]);}
      else if(goal)world.guide?.([state.pos,...path]);
      refresh();
    },
    setPhase(phase){state.phase=phase;dirty=true;},
    still(value){state.still=value;dirty=true;},
    frame(view){state.view=view;dirty=true;},
    capture(phase){
      // Compose framed shots at a predictable print resolution, independent
      // of the screen's very wide or tall aspect and the low-power setting.
      if (state.view) {
        const narrow=canvas.clientWidth<canvas.clientHeight;
        const portrait=narrow&&state.view.pair;
        const picture=world.stillShot({...state,phase:phase??state.phase,still:true},portrait?960:1440,portrait?1200:864);
        dirty=true;
        return picture;
      }
      world.draw(state,performance.now());
      const picture=document.createElement("canvas");
      const scale=Math.min(1,1800/Math.max(canvas.width,canvas.height));
      picture.width=Math.round(canvas.width*scale);
      picture.height=Math.round(canvas.height*scale);
      picture.getContext("2d").drawImage(canvas,0,0,picture.width,picture.height);
      return picture;
    },
  });
  on(window,"keydown",e=>{
    if (state.blocked || e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.("input,select,textarea,[contenteditable]"))return;
    if (travelKeys.includes(e.code)) {
      e.preventDefault();
      keys.add(e.code);
      if(!e.code.startsWith("Shift"))stop();
    } else if(e.code==="KeyE"&&!e.repeat)interact();
    else if(e.code==="Escape") {stop();refresh();}
  });
  on(window,"keyup",e=>keys.delete(e.code));
  on(window,"blur",reset);
  on(document,"visibilitychange",()=>{reset();dirty=true;});
  on(window,"resize",()=>{dirty=true;});
  on(canvas,"webglcontextlost",e=>{
    e.preventDefault();
    onFail(new Error("WebGL context lost"));
  });
  on(canvas,"pointerdown",e=>{
    if(state.blocked||drag||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch,moved:false};
  });
  on(canvas,"pointermove",e=>{
    if(!drag||drag.id!==e.pointerId||state.blocked)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy)<5) return;
    if(!drag.moved)stop();
    drag.moved=true;
    const scale=Math.min(.008,3.15/Math.min(canvas.clientWidth,canvas.clientHeight));
    state.yaw=drag.yaw-dx*scale;
    state.pitch=clamp(drag.pitch+dy*scale,-1.14,1.12);
    dirty=true;
  });
  on(canvas,"pointerup",e=>{
    if (!drag || drag.id!==e.pointerId || state.blocked) return;
    const tap=!drag.moved;
    drag=null;
    if(!tap)return;
    const rect=canvas.getBoundingClientRect();
    const u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height;
    const person=world.personAt?.(u,v);
    if(person) {
      const p=zone.spots.find(s=>s.id===person);
      if(p && distance(state.pos,p.pos)<2.55 && nav.clear(state.pos,p.pos))onInteract(p.id);
      else go(person);
      return;
    }
    const hit=world.floor(u,v);
    if (hit && nav.clear(state.pos,hit))go({pos:hit,id:"floor"});
  });
  for(const event of ["pointercancel","lostpointercapture"])on(canvas,event,e=>{
    if(drag?.id===e.pointerId)drag=null;
  });

  function advance(dt) {
    const before=state.pos;
    const held=k=>Number(keys.has(k));
    const forward=Math.max(held("KeyW"),held("ArrowUp"))-Math.max(held("KeyS"),held("ArrowDown"))-stick[1];
    const right=held("KeyD")-held("KeyA")+stick[0];
    const rotate=held("ArrowRight")-held("ArrowLeft");
    if (goal) {
      let left=dt*(state.still?9:6.7);
      while(path.length && left>0){
        const d=distance(state.pos,path[0]);
        if(d>.001) {
          const yaw=bearing(state.pos,path[0]);
          state.yaw+=turn(state.yaw,yaw)*(1-Math.exp(-dt*6.5));
          state.pitch+=(-.044-state.pitch)*(1-Math.exp(-dt*4));
        }
        if(left>=d) {
          state.pos=path.shift();
          left-=d;
        } else {
          const p=state.pos;
          state.pos=[p[0]+(path[0][0]-p[0])*left/d,p[1]+(path[0][1]-p[1])*left/d];
          left=0;
        }
      }
      if (!path.length) {
        const reached=goal;
        stop();
        if(reached.yaw!=null) {
          aim=[dir(reached.yaw),aimPitch(reached.id)];
          arrived=reached.id;
        }
      }
      dirty=true;
    } else if(aim) {
      const angle=turn(state.yaw,aim[0]), lift=aim[1]-state.pitch;
      const s=state.still ? 1 : 1-Math.exp(-dt*10);
      state.yaw+=angle*s; state.pitch+=lift*s;
      if(Math.abs(angle)+Math.abs(lift)<.004)aim=null;
      dirty=true;
    } else if(forward || right || rotate) {
      state.yaw+=rotate*dt*2;
      state.pos=nav.slide(state.pos,headingStep(state.yaw,forward,right,dt*(keys.has("ShiftLeft")||keys.has("ShiftRight")?6.75:4.4)));
      dirty=true;
    }
    if (before!==state.pos) {
      steps+=distance(before,state.pos);
      if(steps>1.77){steps=0;api.sound?.("foot");}
      onPick?.(state.pos);
    }
  }
  let nextDraw=0, lastDraw=-1;
  function tick(now) {
    if(signal.aborted)return;
    frame=requestAnimationFrame(tick);
    if(document.hidden)return;
    const dt=last<0 ? 0:clamp((now-last)/1000,0,.12);
    last=now;
    if(!state.blocked)advance(dt);
    if(!state.blocked && needsReport && !dirty)report(now);
    if((dirty && (lastDraw<0||now-lastDraw>=(low?31:14))) || now>=nextDraw) {
      lastDraw=now;
      if(!state.blocked && (dirty||arrived))report(now,!!arrived);
      world.draw(state,now);
      dirty=false;
      nextDraw=now+((state.still||state.blocked)?30000:1000/(low?9:12));
    }
  }
  signal.addEventListener("abort",()=>{reset();cancelAnimationFrame(frame);},{once:true});
  world.draw(state,performance.now());
  report(performance.now(),true);
  onReady(zone);
  frame=requestAnimationFrame(tick);
}
