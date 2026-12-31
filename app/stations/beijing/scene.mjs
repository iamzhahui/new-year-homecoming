import {nightShells} from "../../station-ui/night-shells.mjs";
import { lanternModels } from "../../station-ui/lantern-models.mjs";
import { walkAxes, editableOrModified, travelAction, WALK_KEYS } from "../../station-ui/travel-controls.mjs";
import * as T from "three";
import { buildDisplays } from "./workshops.mjs";
import { street,loadTown } from "./scenery.mjs";
import { people,offerPoint,meetingPoint } from "./people.mjs";
import { carryGifts,shareTreats } from "./gifts.mjs";
import { flight } from "./pigeons.mjs";
import { rink } from "./rink.mjs";
import { createWeather } from "./surface.mjs";
import { places, entrance, roomAt, sites, height, bearing, distance, turn, PI, rad, ice, yearDrum,
  nearby, clamp, signWalk, relative } from "./plan.mjs";
import { hit, route, move, free, sight } from "./walk.mjs";
import { startRide, advance, speed, thrust } from "./ice.mjs";
import { strikeAt } from "./drum.mjs";
import { pairView, workView, counterView, exchanges, frameView, followArm, gateZoom, tapNeighbour, meetingYaw, threshold, shotFov, streetFov } from "./camera.mjs";
import { workMark, lookTarget, exitHeading } from "./neighbours.mjs";
import { poses,stoneAt,taleTime } from "./encounters.mjs";
import { playProps } from "./playprops.mjs";

function dispose(root) {
  const used=new Set();
  root.traverse(obj=>{
    if(obj.isInstancedMesh)obj.dispose();
    if(obj.geometry)used.add(obj.geometry);
    for(const m of Array.isArray(obj.material)?obj.material:[obj.material]) if(m) {
      used.add(m);
      for(const v of Object.values(m)) if(v?.isTexture)used.add(v);
    }
  });
  used.forEach(item=>item.dispose());
}

export async function roam(canvas,signal,options,events) {
  const kit=await loadTown(signal);
  if(signal.aborted){dispose(kit);return;}
  const low=options.current.low;
  const engine=new T.WebGLRenderer({canvas,antialias:!low,alpha:false,powerPreference:low?"low-power":"high-performance"});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.055,286);
  engine.shadowMap.enabled=!low;
  engine.shadowMap.type=T.PCFShadowMap;
  const climate=createWeather(scene,low);
  const view=street(scene,kit,low);
  const trailLights=lanternModels(scene,"beijing",{sites,height,roomAt},low);
  const showShells=nightShells(scene,()=>events.cue("firework"));
  const cast=people(scene);
  const iceShow=rink(scene,cast,kit);
  const display=buildDisplays(scene,cast);
  const gifts=carryGifts(cast,kit),treats=shareTreats(scene,cast);
  const props=playProps(scene,cast,dispose);
  const flock=flight(scene,cast.mat,events.cue);
  const keys=new Set(),pad={x:0,y:0},ray=new T.Raycaster();
  const up=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();
  let pos=entrance,yaw=0,tilt=.024,facing=0,pace=0,zoom=5.38,arm=5.38;
  const restore=options.current.restore;
  if(restore && free(restore.pos)){pos=restore.pos;facing=yaw=restore.yaw;tilt=-.113;}
  let greeting=null,gesture=null,elapsed=0,completed=null,impact=false;
  let path=[],target=null,meeting=null,drag=null,ride=null,focus=null,routeIndex=0,goalYaw=0;
  let time=0,prev=0,lastReport=-1,lastSpot="",near=null,asleep=false,ready=false;
  let quality=low?.92:1.48;
  const pips=new T.InstancedMesh(new T.RingGeometry(.077,.132,10),
    new T.MeshBasicMaterial({color:0xffdf7c,transparent:true,opacity:.91,depthWrite:false}),96);
  pips.frustumCulled=false;pips.count=0;scene.add(pips);
  const mark=new T.Matrix4().makeRotationX(-PI/2);
  const on=(el,key,fn,extra={})=>el.addEventListener(key,fn,{...extra,signal});
  function resetHeld() {
    keys.clear();pad.x=pad.y=0;drag=null;
  }
  function stopPath() {
    path=[];target=null;meeting=null;pips.count=0;
  }
  function drawPath() {
    let count=0,current=pos;
    for(const next of path){
      const d=distance(current,next);
      for(let i=.75;i<d && count<96;i+=.95) {
        const p=[current[0]+(next[0]-current[0])*i/d,current[1]+(next[1]-current[1])*i/d];
        mark.setPosition(p[0],height(p)+.083,p[1]);pips.setMatrixAt(count++,mark);
      }
      current=next;
    }
    pips.count=count;pips.instanceMatrix.needsUpdate=true;
  }


  function approach(at,id,yawDeg,who=null) {
    greeting=null;
    const trail=route(pos,at);
    if(!trail){events.blocked();return false;}
    path=trail;target=id;meeting=who;goalYaw=yawDeg;drawPath();
    lastReport=-1;return true;
  }
  function visit(id,immediate=false) {
    const s=sites[id];
    if(!s || ride)return;
    resetHeld();stopPath();focus=null;greeting=null;
    if(immediate) {
      pos=s.at;yaw=facing=s.yaw*rad;tilt=id==="drum"?.024:-.141;
      lastReport=-1;events.arrive(id);
    } else approach(s.at,id,s.yaw);
  }
  function greet(kind="wave",who=cast.nearest(pos)) {
    if(!who || ride || focus || options.current.play || options.current.track || options.current.paused)return;
    const mark=kind==="give"?offerPoint(pos,who):null;
    if(kind==="give"&&(!options.current.progress.sweet||!mark||greeting?.kind==="give"))return;
    resetHeld();stopPath();events.manual();
    facing=bearing(pos,who.at);
    greeting={kind,who,elapsed:0,mark,origin:pos,view:mark?null:pairView(pos,who.at,yaw,cam.aspect,kind)};
    if(!mark)events.cue(kind==="wave"?"click":"bell",.22,0,.38);
    lastReport=-1;
  }
  function work(id){
    resetHeld();stopPath();focus=null;
    const at=workMark(id);
    return approach(at,"work",["ice","bridge","sound"].includes(id)?sites[id].yaw:bearing(at,lookTarget(id))/rad);
  }
  function nextSign(i,task) {
    resetHeld();stopPath();routeIndex=i;
    return task==="stone"?approach(stoneAt(i),"clue",90):approach(signWalk[i],"clue",-30);
  }
  function finishRoute() {
    const id=target,guest=meeting;
    if(goalYaw!=null){yaw=goalYaw*rad;facing=yaw;tilt=id==="drum"?.024:-.131;}
    stopPath();lastReport=-1;
    if(guest){
      if(distance(pos,guest.at)<3.72 && sight(pos,guest.at)){
        yaw=meetingYaw(pos,guest,cam.aspect,zoom,options.current.first);
        greet("wave",guest);
      }
    }else if(id)events.arrive(id,routeIndex);
  }
  function walkTo(dt) {
    const next=path[0],dist=distance(pos,next);
    const desired=bearing(pos,next);
    if(!isNaN(desired) && dist>.02) {
      facing=desired;
      if(!drag && target)yaw+=turn(desired-yaw)*(1-Math.exp(-dt*4.1));
    }
    if(dist<=dt*5.82) {
      pos=path.shift();
      if(!path.length)finishRoute();
    } else {
      const r=5.82*dt/dist;
      pos=[pos[0]+(next[0]-pos[0])*r,pos[1]+(next[1]-pos[1])*r];
    }
  }


  function clickWalk(x,y) {
    const rect=canvas.getBoundingClientRect();
    const px=x-rect.left,py=y-rect.top;
    const ndc=new T.Vector2(px/rect.width*2-1,1-py/rect.height*2);
    ray.setFromCamera(ndc,cam);
    if(!options.current.track && distance(pos,yearDrum.at)<8){
      const stroke=strikeAt(ray.ray);
      if(stroke!==null){
        if(path.length)events.manual();
        if(near?.id==="drum")events.interact("drum",stroke);
        else visit("drum");
        return;
      }
    }
    // Click the people themselves to approach them, including through open shop fronts.
    const actor=!options.current.track&&tapNeighbour(cast.locals,cam,ray,ndc,rect.width,rect.height);
    if(actor){
      if(distance(pos,actor.at)<3.72 && sight(pos,actor.at))greet("wave",actor);
      else{
        const at=meetingPoint(pos,actor);
        if(!at){events.blocked();return;}
        resetHeld();stopPath();events.manual();
        approach(at,actor.atTable?"dinner":actor.id||"person",bearing(at,actor.at)/rad,actor);
      }
      return;
    }
    if(!ray.ray.intersectPlane(up,point))return;
    const dest=[point.x,point.z];
    if(distance(pos,dest)>35 || !free(dest))return;
    if(path.length)events.manual();
    approach(dest,"",null);
  }
  function rotate(dx,dy) {
    if(ride||options.current.play)return;
    greeting=null;yaw+=dx;tilt=clamp(tilt+dy,-.83,.86);
  }
  function setFocus(type) {
    greeting=null;focus=type;resetHeld();stopPath();
    flock.reset();
    if(type==="lens") {yaw=-48*rad;tilt=-.058;}
  }
  function launch(course) {
    greeting=null;stopPath();resetHeld();focus=null;
    ride=startRide(course);yaw=facing=ride.heading;
    tilt=-.158;lastReport=-1;
  }
  function leaveIce() {
    resetHeld();ride=null;visit("ice",true);
  }
  function key(code,on) {
    if(on) {
      keys.add(code);
      if(ride && (code==="Space" || code==="KeyW" || code==="ArrowUp")) {
        if(thrust(ride))events.cue("push");
      }
    } else keys.delete(code);
  }
  function recenter() {
    const spot=nearby(pos);
    yaw=spot?spot.yaw*rad:facing;
    tilt=spot?.id==="drum"?.024:-.132;
    zoom=5.38;
  }
  function faceSound(track) {
    stopPath();resetHeld();
    yaw=facing=bearing(pos,track.source);
    tilt=track.site==="bridge"?.028:track.site==="tea"?.025:-.15;
    lastReport=-1;
  }
  const movement=[...WALK_KEYS,"ShiftLeft","ShiftRight"];
  function interact() {
    if(options.current.track)events.collect();
    else if(focus==="lens")events.shutter();
    else if(near)events.interact(near.id);
  }
  on(window,"keydown",e=>{
    if(e.defaultPrevented||editableOrModified(e))return;
    if(travelAction(e,{back:events.escape})||options.current.paused)return;
    if(e.code==="Space" && e.target?.closest?.("button"))return;
    if(options.current.play) {
      if(!e.repeat && (e.code==="KeyF" || e.code==="Space")){e.preventDefault();events.act({});}
      else if(!e.repeat && /^Digit[1-6]$/.test(e.code))events.act({choice:Number(e.code.slice(-1))-1});
      return;
    }
    if(movement.includes(e.code) || (ride && ["KeyE","KeyQ","Space"].includes(e.code))){
      e.preventDefault();
      if(!e.repeat)key(e.code,true);
      return;
    }
    if(e.repeat||ride)return;
    if(travelAction(e,{interact,companion:interact}))return;
    if(e.code==="Space"){e.preventDefault();interact();return;}
    if(e.code==="KeyT")greet("give");
    else if(e.code==="KeyG"||e.code==="KeyH")greet(e.code==="KeyH"?"bow":"wave");
    else if(e.code==="KeyR")recenter();
    else if(!focus&&!options.current.track){
      const shortcut=()=>events.shortcut(e.code);
      if(e.code==="KeyB"||e.code==="KeyC")shortcut();
      else travelAction(e,{map:shortcut,journal:shortcut,photo:shortcut,view:shortcut});
    }
  });
  on(window,"keyup",e=>key(e.code,false));
  on(window,"blur",resetHeld);
  on(document,"visibilitychange",()=>{
    resetHeld();asleep=document.hidden;prev=0;
    events.visibility(asleep);
  });
  function touchProp(x,y){
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,1-2*(y-rect.top)/rect.height),cam);
    return props.pick(ray);
  }
  on(canvas,"pointerdown",e=>{
    if(options.current.paused || drag || e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:0,job:options.current.play};
    if(drag.job?.id==="stage" && drag.job.step>=3 && !drag.job.beat){
      drag.stageX=touchProp(e.clientX,e.clientY).stageX;
    }
  });
  on(canvas,"pointermove",e=>{
    if(!drag || e.pointerId!==drag.id)return;
    const dx=drag.x-e.clientX,dy=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);
    if(drag.stageX!=null)drag.stageX=touchProp(e.clientX,e.clientY).stageX??drag.stageX;
    else rotate(dx*.0054,dy*.0046);
  });
  on(canvas,"pointerup",e=>{
    if(e.pointerId!==drag?.id)return;
    if(drag.job && drag.job===options.current.play && !drag.job.beat){
      const hit=drag.stageX!=null?touchProp(e.clientX,e.clientY):touchProp(drag.sx,drag.sy);
      const id=drag.job.id,stroke=id==="drum"&&drag.job.step<3?strikeAt(ray.ray):null;
      const onStage=id==="stage"&&drag.job.step>=3;
      if(!(id==="drum"&&drag.job.step<3&&stroke===null) && (!onStage||drag.stageX!=null&&hit.stageX!=null)){
        events.act({canvas:true,dx:e.clientX-drag.sx,dy:e.clientY-drag.sy,...hit,stroke});
      }
    } else if(!drag.job && !options.current.play && drag.moved<8 && !options.current.paused && !focus && !ride)clickWalk(e.clientX,e.clientY);
    drag=null;
  });
  for(const event of ["pointercancel","lostpointercapture"])
    on(canvas,event,e=>{if(e.pointerId===drag?.id)drag=null;});
  on(canvas,"wheel",e=>{
    if(options.current.paused || ride || focus || options.current.play)return;
    e.preventDefault();zoom=clamp(zoom+e.deltaY*.006,2.7,7.6);
  },{passive:false});
  on(canvas,"webglcontextlost",e=>{e.preventDefault();asleep=true;events.lost();});

  const held=(...keysToCheck)=>Number(keysToCheck.some(code=>keys.has(code)));
  function step(dt) {
    if(options.current.paused){resetHeld();return 0;}
    if(options.current.play){greeting=null;keys.clear();pad.x=pad.y=0;return 0;}
    const {forward:f,right:s,turn:roamTurn}=walkAxes(held,pad.x,pad.y);
    const spin=ride?held("ArrowRight","KeyE")-held("ArrowLeft","KeyQ"):roamTurn;
    if(ride) {
      const last=ride.target, strokes=ride.strokes;
      advance(ride,{steer:clamp(spin+s,-1,1),push:f>.25 || held("Space"),brake:f<-.19},dt);
      if(ride.strokes!==strokes)events.cue("push");
      if(last!==ride.target) {
        events.cue("gate");
        if(ride.finished) {
          events.finishIce({course:ride.course,strokes:ride.strokes,assisted:ride.usedAssist});
          return 0; // The finish handler has already returned the skater to shore.
        }
      }
      yaw+=turn(ride.heading-yaw)*(1-Math.exp(-dt*6.3));
      facing=ride.heading;pos=ride.pos;
      return clamp(speed(ride)/4,0,1);
    }
    if(focus==="lens"){
      rotate((spin+s)*dt*.84,f*dt*.55);
      return 0;
    }
    const d=Math.hypot(f,s);
    if(d>.07 || spin)greeting=null;
    if((d>.07 || spin) && path.length){stopPath();events.manual();}
    yaw+=dt*spin*2.03;
    const start=pos;
    if(greeting?.mark){
      // Walk the final metres in the street. The person stops and turns for the handoff.
      const mark=greeting.mark,left=distance(pos,mark);
      const k=Math.min(1,3.65*dt/Math.max(.001,left));
      const candidate=pos.map((x,i)=>x+(mark[i]-x)*k);
      if(!cast.clear(candidate))greeting=null;
      else{
        pos=candidate;
        if(k===1&&greeting.returning)greeting=null;
        else if(k===1){
          greeting.mark=null;
          greeting.view=pairView(pos,greeting.who.at,yaw,cam.aspect);
          events.cue("bell",.22,0,.41);
        }
      }
    }else if(greeting)greeting.elapsed+=dt;
    if(path.length)walkTo(dt);
    else if(d>.07) {
      const stride=(held("ShiftLeft","ShiftRight")?6.7:4.55)*dt/Math.max(1,d);
      const dx=stride*(Math.sin(yaw)*f+Math.cos(yaw)*s);
      const dz=stride*(-Math.cos(yaw)*f+Math.sin(yaw)*s);
      const candidate=move(pos,dx,dz);
      if(cast.clear(candidate))pos=candidate;
      else {
        const slide=move(pos,dx,0);
        if(dx && cast.clear(slide))pos=slide;
        else if(cast.clear(move(pos,0,dz)))pos=move(pos,0,dz);
      }
      facing=Math.atan2(dx,-dz);
    }
    const delta=distance(start,pos);
    const before=pace;
    pace+=delta*2.67;
    if(Math.floor(before/PI)!==Math.floor(pace/PI))events.foot(pos);
    return Math.min(1,delta/(.001+dt*4));
  }

  let lastRoom,shoulder=1;
  function camera(dt,inside) {
    const y=ride?-.22:height(pos);
    const play=options.current.play;
    const frame=play?workView(play.id,cam.aspect,play.index):greeting?.view;
    const fov=frame?shotFov(cam.aspect,play?.id||"pair"):!inside&&!ride&&!focus&&!options.current.first?
      streetFov(cam.aspect,pos):shotFov(cam.aspect,inside&&!inside.through&&!options.current.first?"desk":null);
    if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
    if(frame){frameView(cam,frame);cast.player.model.visible=true;return false;}
    const first=!ride && (focus==="lens" || options.current.first);
    const goal=first?0:ride?4.68:inside?3.12:gateZoom(pos,yaw,zoom,cam.aspect);
    const {limit,cap,rise}=followArm(pos,yaw,goal,inside,!!ride);
    arm=Math.min(limit,arm+(limit-arm)*(1-Math.exp(-dt*6)));
    const lens=first || arm<1.76;
    const dy=lens?(focus==="lens"?1.61:1.52):Math.min(cap,1.29+rise*arm);
    const pull=lens?0:arm;
    cam.position.set(pos[0]-Math.sin(yaw)*pull,y+dy,pos[1]+Math.cos(yaw)*pull);
    const pitch=inside?.206:Math.min(0,(dy-1.29-rise*pull)*.148);
    cam.rotation.set(lens?tilt:tilt-pitch-(1-clamp((pull-1.8)/2,0,1))*.13,-yaw,0,"YXZ");
    // Choose a shoulder once on entry instead of flipping it while the visitor sidesteps.
    if(inside!==lastRoom){
      lastRoom=inside;
      shoulder=inside&&relative(pos,inside)[0]>.32?-1:1;
    }
    if(inside&&!inside.through&&!lens){
      const desk=counterView(inside,pos,yaw,pull,dy,cam.aspect,shoulder);
      if(desk){
        cam.position.x=desk.eye[0];cam.position.z=desk.eye[1];
        cam.rotation.y-=desk.angle;
        cam.rotation.x+=(tilt+.137-desk.pitch-cam.rotation.x)*desk.weight;
      }
    }
    cast.player.model.visible=!lens;
    return lens;
  }


  function snapshot() {
    engine.render(scene,cam);
    return canvas.toDataURL("image/jpeg",.91);
  }
  let width=0,h=0,frames=0,since=0,pausedFrame=null;
  function render(ms) {
    if(asleep || signal.aborted || !canvas.clientWidth || !canvas.clientHeight)return;
    const conf=options.current;
    // The optional map and journal only need a repaint on resize or preference changes.
    const resize=canvas.clientWidth!==width || canvas.clientHeight!==h;
    if(!resize && conf===pausedFrame)return;
    const period=conf.paused?142:low?32:16;
    if(prev && ms-prev<period-1)return;
    pausedFrame=conf.paused?conf:null;
    const dt=prev?Math.min(.06,(ms-prev)/1000):.016;
    prev=ms;
    if(!conf.paused) {
      if(!since)since=ms;
      frames++;
      if(ms-since>2400) {
        if(frames*1000/(ms-since)<22 && quality>.76) {
          quality=Math.max(.74,quality-.18);width=0;
        }
        frames=0;since=ms;
      }
    } else {since=0;frames=0;}
    if(resize || !width) {
      width=canvas.clientWidth;h=canvas.clientHeight;
      const ratio=Math.min(devicePixelRatio||1,quality,Math.sqrt(2330000/(width*h)));
      engine.setPixelRatio(ratio);engine.setSize(width,h,false);
      cam.aspect=width/h;cam.fov=cam.aspect<.85?68:61;cam.updateProjectionMatrix();
    }
    if(gesture&&!conf.play){
      const towardDoor=exitHeading(gesture.id,pos);
      if(towardDoor!=null){yaw=facing=towardDoor;tilt=-.139;}
    }
    const moveSpeed=step(dt);
    if(!conf.still && !conf.paused)time+=dt;
    const indoor=!ride && roomAt(pos);
    const exchange=greeting&&!greeting.mark?exchanges(greeting.kind,greeting.elapsed,conf.still,
      distance(pos,greeting.who.at)/(.95+greeting.who.scale)):null;
    if(exchange?.done){
      // Leave a clear entrance: retrace the short walk after the neighbour takes the gift.
      if(greeting.kind==="give"){
        greeting.returning=true;greeting.mark=greeting.origin;greeting.view=null;
      }else greeting=null;
    }
    const lens=camera(dt,indoor);
    const light=climate.update(cam,pos,time,dt,conf,indoor);
    flock.update(cam,pos,time,conf.still,focus==="lens",conf.track?.site==="bridge");
    view(pos,light,time,conf.progress);
    trailLights(cam,conf.still?0:time,light.darkness,!conf.play&&!ride&&!focus&&!greeting);
    showShells(cam,conf.still?0:time,light.darkness,!conf.play&&!ride&&!focus&&!greeting);
    const job=conf.play;
    if(gesture!==job){gesture=job;elapsed=0;impact=false;completed=null;}
    const beat=job?.beat;
    const telling=job?.id==="tea"&&!beat&&job.step>=2;
    if(beat||telling||job?.id==="dinner")elapsed+=dt;
    const phase=beat?Math.min(1,elapsed/beat.duration):0;
    if(beat&&!impact && phase>=(beat.action==="throw"?.78:beat.action==="kick"?.17:.41)){
      impact=true;
      if(beat.fx)events.cue(beat.fx);
      if(!beat.miss && beat.action==="kick")events.cue("foot",.69,.46);
    }
    const work=poses(job,phase,conf.still,elapsed);
    const social=greeting?{...(greeting.mark?null:exchange),who:greeting.who}:null;
    const chatOverTable=social?.reply&&indoor&&!indoor.through&&(social.who.id===near?.id||social.who.atTable);
    if(chatOverTable)for(const motion of [social.player,social.reply])motion.counter=motion.rest=true;
    cast.update(pos,time,conf.still,focus==="lens",conf.paused?0:dt,social,work,path[0],meeting);
    // Sidestep along the free strip in front of the hall counter. The last frame is back at the walk mark.
    const shift=work?.step?(32+work.servingX-pos[0])*work.step:0;
    cast.player.model.position.set(pos[0]+shift,height(pos)+(indoor?.059:.016+threshold(pos)),pos[1]);
    const heading=work?.family?facing*(1-work.step):job?.id==="stage" && (job.step>3||job.step===3&&!beat)?bearing(pos,[28.69,-10.94]):facing;
    const stride=work?.family?work.stride:moveSpeed;
    cast.player.pose(time,ride?ride.cooldown*7:pace+shift*5.6,heading,conf.still?0:stride,0,!!ride,work?.player||social?.player);
    display(pos,conf.progress,time,job?.id);
    props.update(job,phase,ms,conf.still,drag?.job===job?drag?.stageX:null);
    gifts(conf.progress,time,moveSpeed,!!ride,conf.still,light.light,!!social||!!conf.play,
      !!indoor || hit(pos,.81,.61,true));
    treats(social,ms,conf.progress.sweet?.fruit,!!job||!!ride||lens);
    iceShow(ride,time,distance(pos,ice.at)<54,conf.still);
    near=ride?null:nearby(pos);
    if(lastReport<0 || ms-lastReport>100 || lastSpot!==near?.id) {
      lastSpot=near?.id;lastReport=ms;
      if(path.length)drawPath();
      const partner=greeting?.who||cast.nearest(pos);
      const canShare=!!(conf.progress.sweet&&greeting?.kind!=="give"&&offerPoint(pos,partner));
      events.status({pos,yaw,tilt,near,lens,partner:partner?.name,canShare,inside:indoor?.id,target,walkingTo:meeting?.name,travelling:path.length>0,
        birds:flock.caught(),watch:flock.watching(),
        remaining:path.reduce((n,p,i)=>n+distance(p,path[i-1]||pos),0),time:light.time,
        riding:ride?{count:ride.gates.length,target:ride.target,strokes:ride.strokes,
          angle:ride.finished?0:turn(bearing(pos,ride.gates[ride.target])-yaw),
          speed:speed(ride),assist:ride.assist,course:ride.course}:null});
    }
    engine.render(scene,cam);
    if(beat && phase>=1 && completed!==job){completed=job;events.settled(job);}
    if(telling && job.step<5 && completed!==job && elapsed>taleTime(job,conf.en) &&
        (!events.speaking()||elapsed>16)){
      completed=job;events.act({});
    }
    if(!ready) {ready=true;events.ready();}
  }
  engine.setAnimationLoop(render);
  signal.addEventListener("abort",()=>{
    engine.setAnimationLoop(null);
    props.dispose();climate.dispose();dispose(scene);dispose(kit);engine.dispose();
  },{once:true});
  return {visit,work,greet,stopPath,resetHeld,launch,leaveIce,rotate,setFocus,nextSign,recenter,key,snapshot,faceSound,
    followSound(track){resetHeld();return approach(places[track.site].at,"echo",null);},
    movePad(x,y){pad.x=x;pad.y=y;},
    toggleAssist(){if(ride)ride.assist=!ride.assist;},
    aim(){yaw=-71*rad;tilt=-.056;},
    waitBirds(){if(focus==="lens")flock.wait(time);},
    birds:flock.caught,
    framed(){return Math.abs(turn(yaw+71*rad))<.22 && Math.abs(tilt+.056)<.135;}
  };
}
