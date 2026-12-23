import { bearing, clamp, distance, lerp, nearSpot, trails, turn } from "./paths.mjs";
import { act, newRound, result, step } from "./play.mjs";
import { roundCamera } from "./cameras.mjs";
import { tones } from "./stops.mjs";
import { loadBook, saveBook, loadPhotos, savePhoto } from "./journal.mjs";
import { sound } from "./sound.mjs";

export function tour(plan, options, inform) {
  const roads=trails(plan), keys=new Set(), stick=[0,0];
  const pos = [...plan.stops.gate[0]];
  const lights = {held:0,beat:0,rays:[-2,-2,-2],tone:"#c1fbff",chimes:Array(7).fill(0),bellColor:"#ffb03e"};
  const heading = (id) => {
    const [start,end]=plan.stops[id];
    const height=id==="tree"?13.9:id==="wheel"?18.5:end[2];
    return [bearing(start,end),Math.atan2(height-1.75,distance(start,end))];
  };
  let [yaw,pitch]=heading("gate"), lens=0;
  let destination="", path=[], turnTo=null, motion=0, walkTime=0, wheelAngle=0;
  let book=loadBook(), photos=loadPhotos(), round=null, paused=false, lastUpdate=-1, saved=true;
  let entered=0, lastBell=-1, thisTime=0, lastStop="gate";
  const audio=sound(options);
  function steer(x,y) { stick[0]=x;stick[1]=y; }
  function stop() { path=[]; destination=""; turnTo=null; }
  function release() { keys.clear(); stick.fill(0); if (round?.held) round.held.fill(false); }
  function jump(id) {
    if (!plan.stops[id] || round) return;
    stop();
    release();
    pos.splice(0,2,...plan.stops[id][0]);
    [yaw,pitch]=heading(id);
  }
  function go(id) {
    if (!plan.stops[id] || round) return;
    release();
    path=roads.route(pos,plan.stops[id][0]);
    destination=path.length?id:"";
  }
  function drag(x,y) {
    if (round || paused) return;
    turnTo=null;
    yaw-=x*.0043;
    pitch=clamp(pitch+y*.0043,-1.07,1.4);
  }
  function walk(dt) {
    const down=k=>Number(keys.has(k));
    let f=(down("KeyW")||down("ArrowUp"))-(down("KeyS")||down("ArrowDown"))+stick[1];
    let side=down("KeyD")-down("KeyA")+stick[0];
    const steer=down("ArrowRight")-down("ArrowLeft");
    const mag=Math.max(1,Math.hypot(f,side));
    if (f || side || steer) stop();
    f/=mag;side/=mag;
    yaw+=steer*dt*1.97;
    let dist=0;
    if (path.length) {
      const target=path[0], d=distance(pos,target);
      const amount=Math.min(d,dt*7.75);
      if (d>.01) {
        yaw+=turn(yaw,bearing(pos,target))*(1-Math.exp(-dt*5.1));
        pitch=lerp(pitch,.072,1-Math.exp(-dt*4));
        pos[0]=lerp(pos[0],target[0],amount/d);
        pos[1]=lerp(pos[1],target[1],amount/d);
        dist=amount;
      }
      if (d-amount<.01) {
        pos.splice(0,2,...path.shift());
        if (!path.length) {turnTo=plan.stops[destination]?heading(destination):null;destination="";}
      }
    } else if (turnTo) {
      const s=1-Math.exp(-dt*5);
      yaw+=turn(yaw,turnTo[0])*s;
      pitch=lerp(pitch,turnTo[1],s);
      if (Math.abs(turn(yaw,turnTo[0]))+Math.abs(turnTo[1]-pitch)<.004) turnTo=null;
    } else if (f || side) {
      const speed = dt * (keys.has("ShiftLeft") ? 8 : 4.65);
      const old=[...pos];
      roads.move(pos, (f*Math.sin(yaw)+side*Math.cos(yaw))*speed,
        (f*Math.cos(yaw)-side*Math.sin(yaw))*speed);
      dist=distance(pos,old);
    }
    walkTime+=dist;
    motion=lerp(motion,dist>.0001?1:0,1-Math.exp(-dt*10));
  }
  function storeResult() {
    book=result(book,round);
    saved=saveBook(book) && saved;
  }
  function begin(id) {
    stop();release();
    round=newRound(id,book,entered++);
    motion=0;lastUpdate=-1;
    audio.resume();
    return round;
  }
  function leave() {
    if(!round) return;
    const {id,done} = round;
    round=null;release();
    if(id==="slide" && done) {
      pos.splice(0,2,-82,31.4);
      yaw=2.78;pitch=.035;
    }
    if(id==="gate" && done) {
      pos.splice(0,2,35,0);yaw=-Math.PI/2;pitch=.22;
    }
    if(id==="bells" && done) {
      pos.splice(0,2,-41.7,15);yaw=-1.15;pitch=.34;
    }
    lastUpdate=-1;
  }
  function change(action,value) {
    if(!round || paused) return;
    const was=round.done;
    act(round,action,value);
    if (round.id==="frost" && action==="throw" && options.still) act(round,"seek",.642);
    if ((!was && round.done) || (round.id==="tree" && action==="ignite" && round.stage==="radiate")) storeResult();
    lastUpdate=-1;
  }
  function photo(id,url) {
    photos={...photos,[id]:url};
    saved=savePhoto(id,url) && saved;
    audio.hit(4,"shutter");
    lastUpdate=-1;
  }
  function frame(dt,elapsed,aspect) {
    if (paused) dt=0;
    if (!round && !paused) walk(dt);
    if (!options.still) wheelAngle+=dt*.039;
    thisTime=elapsed;
    const height=1.77+(!options.still ? .047*motion*Math.sin(walkTime*3.82) : 0);
    const look=[pos[0]+Math.sin(yaw),pos[1]+Math.cos(yaw),height+Math.tan(pitch)];
    const near=nearSpot(plan,pos);
    if (round && !paused) {
      const was=round.done;
      step(round,dt);
      if (!was && round.done) storeResult();
      for (const note of round.music.splice(0)) audio.hit(...note);
    }
    audio.score(elapsed, motion>.27 && !paused, paused || !!round);
    updateLights(near,dt);
    const special=round && roundCamera(round,plan,aspect,options.still);
    const effective=aspect<.85?75:near==="tree"||near==="wheel"?67:58;
    if (near!==lastStop) {lastStop=near;lastUpdate=-1;}
    if (lastUpdate===-1 || elapsed-lastUpdate>(paused?10:round && !round.done?.055:.126)) {
      inform({now:Date.now(),near,destination,yaw,x:pos[0],y:pos[1],elapsed,path:[...path],
        round:round ? {...round} : null,book,photos,saved});
      lastUpdate=elapsed;
    }
    lens=lens ? lerp(lens,effective,1-Math.exp(-dt*5)) : effective;
    if(Math.abs(lens-effective)<.01)lens=effective;
    return {eye:special?.eye||[...pos,height],look:special?.look||look,lights,
      stride:walkTime,moving:motion,angle:special?.angle??wheelAngle,fov:special?.fov||lens};
  }

  function updateLights(near,dt) {
    lights.held=Number(book.done.includes("gate") || (round?.id==="gate" && round.stage!=="choose"));
    const tree=round?.id==="tree"?round:null;
    const show=round?.id==="finale" ? round : null;
    lights.tone=tones[show?.tone ?? tree?.tone ?? book.tone];
    for (let i=0;i<3;i++) {
      const lit=(tree?.active||book.lamps).includes(i);
      const value=lit?28:-2;
      lights.rays[i]=options.still || !tree ? value : Math.min(lights.rays[i]+dt*22,value);
    }
    const bells=round?.id==="bells" ? round : null;
    lights.bellColor=(bells?.theme ?? book.bellTone) ? "#8bdcff" : "#ff8443";
    const note=Math.round((-23.7-pos[0])/3.38);
    if (!round && near==="bells" && Math.abs(pos[1]-15)<3 && note>=0 && note<7) {
      if (lastBell!==note) {
        audio.hit(book.notes[note]??note);
        lastBell=note;
        lights.chimes[note]=1;
      }
    } else lastBell=-1;
    for(let i=0;i<7;i++) {
      lights.chimes[i]=Math.max(0,lights.chimes[i]-dt*1.4);
      if(show && show.heard>=i) lights.chimes[i]=1;
      if (bells && (bells.heard===i || (bells.stage==="choose" && bells.notes.length>i))) lights.chimes[i]=1;
    }
    lights.beat=round?.id==="stage" ? Math.min(.8,round.flash*1.76) : 0;
  }
  function pointAt(target) {
    if (round || paused || !roads.free(...target)) return false;
    const trail=roads.route(pos,target);
    if (!trail.length) return false;
    path=trail;destination="ground";turnTo=null;
    return true;
  }
  return {jump,go,release,frame,options,keys,steer,drag,stop,change,begin,leave,
    pointAt,photo,audio,get round(){return round;},get book(){return book;},
    get photos(){return photos;},get time(){return thisTime;},
    get target(){return path.at(-1);},
    get pathActive(){return path.length>0;},get paused(){return paused;},set paused(value){paused=value;release();lastUpdate=-1;},
    get near(){return nearSpot(plan,pos);}, dispose(){audio.close();}};
}
