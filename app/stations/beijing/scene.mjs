import * as T from "three";
import { buildDisplays } from "./workshops.mjs";
import { street,loadTown } from "./scenery.mjs";
import { people } from "./people.mjs";
import { carryGifts } from "./gifts.mjs";
import { flight } from "./pigeons.mjs";
import { rink } from "./rink.mjs";
import { createWeather } from "./surface.mjs";
import { places, entrance, buildings, relative, height, bearing, distance, turn, PI, rad, ice, yearDrum,
  nearby, clamp, signWalk } from "./plan.mjs";
import { hit, route, move, free } from "./walk.mjs";
import { startRide, advance, speed, thrust } from "./ice.mjs";
import { strikeAt } from "./drum.mjs";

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
  const cast=people(scene);
  const iceShow=rink(scene,cast,kit);
  const display=buildDisplays(scene,cast);
  const gifts=carryGifts(cast,kit);
  const flock=flight(scene,cast.mat,events.cue);
  const keys=new Set(),pad={x:0,y:0},ray=new T.Raycaster();
  const up=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();
  let pos=entrance,yaw=0,tilt=.024,facing=0,pace=0,zoom=5.38,arm=5.38;
  const restore=options.current.restore;
  if(restore && free(restore.pos)){pos=restore.pos;facing=yaw=restore.yaw;tilt=-.113;}
  let path=[],target=null,drag=null,ride=null,focus=null,routeIndex=0,goalYaw=0;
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
    path=[];target=null;pips.count=0;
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


  function approach(at,id,yawDeg) {
    const trail=route(pos,at);
    if(!trail){events.blocked();return false;}
    path=trail;target=id;goalYaw=yawDeg;drawPath();
    lastReport=-1;return true;
  }
  function visit(id,immediate=false) {
    const s=places[id];
    if(!s || ride)return;
    resetHeld();stopPath();focus=null;
    if(immediate) {
      pos=s.at;yaw=facing=s.yaw*rad;tilt=id==="drum"?.024:-.141;
      lastReport=-1;events.arrive(id);
    } else approach(s.at,id,s.yaw);
  }
  function nextSign(i) {
    routeIndex=i;return approach(signWalk[i],"clue",-30);
  }
  function finishRoute() {
    const id=target;
    if(goalYaw!=null){yaw=goalYaw*rad;facing=yaw;tilt=id==="drum"?.024:-.131;}
    stopPath();lastReport=-1;
    if(id)events.arrive(id,routeIndex);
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
    const actor=cast.locals.filter(p=>p.id && distance(p.at,pos)<14).find(p=>{
      const q=p.actor.model.position.clone();q.y+=.98;q.project(cam);
      return q.z>=-1 && q.z<=1 && Math.hypot((q.x-ndc.x)*rect.width*.5,(q.y-ndc.y)*rect.height*.5)<44;
    });
    if(actor && !options.current.track) {
      if(path.length)events.manual();
      if(near?.id===actor.id)events.interact(near.id);
      else visit(actor.id);
      return;
    }
    if(!ray.ray.intersectPlane(up,point))return;
    const dest=[point.x,point.z];
    if(distance(pos,dest)>35 || !free(dest))return;
    if(path.length)events.manual();
    approach(dest,"",null);
  }
  function rotate(dx,dy) {
    if(ride)return;
    yaw+=dx;tilt=clamp(tilt+dy,-.83,.86);
  }
  function setFocus(type) {
    focus=type;resetHeld();stopPath();
    flock.reset();
    if(type==="lens") {yaw=-48*rad;tilt=-.058;}
  }
  function launch(course) {
    stopPath();resetHeld();focus=null;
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
  const codes=["KeyW","KeyS","KeyA","KeyD","KeyQ","KeyE","ArrowLeft","ArrowRight","ArrowUp",
    "ArrowDown","ShiftLeft","ShiftRight","Space","KeyF","KeyR","KeyM","KeyB","KeyC"];
  on(window,"keydown",e=>{
    if(e.code==="Escape"){events.escape();return;}
    if(e.metaKey||e.altKey||e.ctrlKey||options.current.paused || !codes.includes(e.code))return;
    if(e.target.closest?.("input,select,textarea") || (e.code==="Space" && e.target.closest?.("button")))return;
    e.preventDefault();
    if(e.repeat)return;
    if(e.code==="KeyF" || (e.code==="Space" && !ride)) {
      if(options.current.track)events.collect();
      else if(focus==="lens")events.shutter();
      else if(near)events.interact(near.id);
    } else if(e.code==="KeyR")recenter();
    else if(["KeyM","KeyB","KeyC"].includes(e.code) && !ride && !focus && !options.current.track)events.shortcut(e.code);
    else key(e.code,true);
  });
  on(window,"keyup",e=>key(e.code,false));
  on(window,"blur",resetHeld);
  on(document,"visibilitychange",()=>{
    resetHeld();asleep=document.hidden;prev=0;
    events.visibility(asleep);
  });
  on(canvas,"pointerdown",e=>{
    if(options.current.paused || drag || !e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};
  });
  on(canvas,"pointermove",e=>{
    if(!drag || e.pointerId!==drag.id)return;
    const dx=drag.x-e.clientX,dy=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);
    rotate(dx*.0054,dy*.0046);
  });
  on(canvas,"pointerup",e=>{
    if(e.pointerId!==drag?.id)return;
    if(drag.moved<8 && !options.current.paused && !focus && !ride)clickWalk(e.clientX,e.clientY);
    drag=null;
  });
  on(canvas,"lostpointercapture",()=>{drag=null;});
  on(canvas,"wheel",e=>{
    if(options.current.paused || ride || focus)return;
    e.preventDefault();zoom=clamp(zoom+e.deltaY*.006,2.7,7.6);
  },{passive:false});
  on(canvas,"webglcontextlost",e=>{e.preventDefault();asleep=true;events.lost();});

  const held=(...keysToCheck)=>Number(keysToCheck.some(code=>keys.has(code)));
  function step(dt) {
    if(options.current.paused){resetHeld();return 0;}
    const f=held("KeyW","ArrowUp")-held("KeyS","ArrowDown")+pad.y;
    const s=held("KeyD")-held("KeyA")+pad.x;
    const spin=held("ArrowRight","KeyE")-held("ArrowLeft","KeyQ");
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
    if((d>.07 || spin) && path.length){stopPath();events.manual();}
    yaw+=dt*spin*2.03;
    const start=pos;
    if(path.length)walkTo(dt);
    else if(d>.07) {
      const stride=(held("ShiftLeft","ShiftRight")?6.7:4.55)*dt/Math.max(1,d);
      const dx=stride*(Math.sin(yaw)*f+Math.cos(yaw)*s);
      const dz=stride*(-Math.cos(yaw)*f+Math.sin(yaw)*s);
      pos=move(pos,dx,dz);
      facing=Math.atan2(dx,-dz);
    }
    const delta=distance(start,pos);
    const before=pace;
    pace+=delta*2.67;
    if(Math.floor(before/PI)!==Math.floor(pace/PI))events.foot(pos);
    return Math.min(1,delta/(.001+dt*4));
  }

  function camera(dt,inside) {
    const y=ride?-.22:height(pos);
    const first=!ride && (focus==="lens" || options.current.first);
    const goal=first?0:ride?4.68:inside?3.12:zoom;
    const rise=inside?.406:ride?.35:.252;
    let bound=goal;
    if(!ride && !first) {
      for(let s=.24;s<=goal;s+=.14) {
        const check=[pos[0]-Math.sin(yaw)*s,pos[1]+Math.cos(yaw)*s];
        if(hit(check,.21,1.22+rise*s) || height(check)>y+1.14) {bound=Math.max(0,s-.22);break;}
      }
    }
    arm=Math.min(bound,arm+(bound-arm)*(1-Math.exp(-dt*6)));
    const lens=first || arm<1.76;
    const dy=lens?(focus==="lens"?1.61:1.52):1.29+rise*arm;
    const pull=lens?0:arm;
    cam.position.set(pos[0]-Math.sin(yaw)*pull,y+dy,pos[1]+Math.cos(yaw)*pull);
    const pitch=inside?.206:0;
    cam.rotation.set(lens?tilt:tilt-pitch-(1-clamp((pull-1.8)/2,0,1))*.13,-yaw,0,"YXZ");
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
    // The scene under a modal only needs repainting on resize or a change to its settings or gifts.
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
    const moveSpeed=step(dt);
    if(!conf.still && !conf.paused)time+=dt;
    const indoor=!ride && buildings.find(b=>{
      const [x,z]=relative(pos,b);
      return Math.abs(x)<b.width/2 && Math.abs(z)<b.depth/2;
    });
    const lens=camera(dt,indoor);
    const light=climate.update(cam,pos,time,dt,conf,indoor);
    flock.update(cam,pos,time,conf.still,focus==="lens",conf.track?.site==="bridge");
    view(pos,light,time,conf.progress);
    display(pos,conf.progress,time,light);
    cast.update(pos,time,conf.still,focus==="lens");
    cast.player.model.position.set(pos[0],height(pos)+(indoor?.059:.016),pos[1]);
    cast.player.pose(time,ride?ride.cooldown*7:pace,facing,conf.still?0:moveSpeed,0,!!ride);
    gifts(conf.progress,time,moveSpeed,!!ride,conf.still,light.light);
    iceShow(ride,time,distance(pos,ice.at)<54,conf.still);
    near=ride?null:nearby(pos);
    if(lastReport<0 || ms-lastReport>100 || lastSpot!==near?.id) {
      lastSpot=near?.id;lastReport=ms;
      if(path.length)drawPath();
      events.status({pos,yaw,tilt,near,lens,inside:indoor?.id,target,travelling:path.length>0,
        birds:flock.caught(),watch:flock.watching(),
        remaining:path.reduce((n,p,i)=>n+distance(p,path[i-1]||pos),0),time:light.time,
        riding:ride?{count:ride.gates.length,target:ride.target,strokes:ride.strokes,
          angle:ride.finished?0:turn(bearing(pos,ride.gates[ride.target])-yaw),
          speed:speed(ride),assist:ride.assist,course:ride.course}:null});
    }
    engine.render(scene,cam);
    if(!ready) {ready=true;events.ready();}
  }
  engine.setAnimationLoop(render);
  signal.addEventListener("abort",()=>{
    engine.setAnimationLoop(null);
    climate.dispose();dispose(scene);dispose(kit);engine.dispose();
  },{once:true});
  return {visit,stopPath,resetHeld,launch,leaveIce,rotate,setFocus,nextSign,recenter,key,snapshot,faceSound,
    followSound(track){resetHeld();return approach(places[track.site].at,"echo",null);},
    movePad(x,y){pad.x=x;pad.y=y;},
    toggleAssist(){if(ride)ride.assist=!ride.assist;},
    aim(){yaw=-71*rad;tilt=-.056;},
    waitBirds(){if(focus==="lens")flock.wait(time);},
    birds:flock.caught,
    framed(){return Math.abs(turn(yaw+71*rad))<.22 && Math.abs(tilt+.056)<.135;}
  };
}
