import * as T from "three";
import {clamp,bearing,distance,height,local,rooms,sites,roomAt,yearDrum,turn,lane,homes,snowAt,snowLine,pieces,relative,rad} from "./plan.mjs";
import {hit,sight} from "./walk.mjs";
import {counterTop,hosts} from "./neighbours.mjs";

export function clearCamera(a,b,h,y) {
  const n=Math.ceil(distance(a,b)/.092);
  for(let i=1;i<=n;i++){
    const k=i/n;
    if(hit([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])],.14,h+(y-h)*k,true))return false;
  }
  return true;
}

// Prefer an actual sleeve, face or hat hit. A small touch allowance around the
// projected body helps when someone is waving from the far side of a doorway.
export function tapNeighbour(locals,cam,ray,ndc,width,height) {
  const eye=[cam.position.x,cam.position.z],v=new T.Vector3();
  let best,depth=Infinity,nearby,gap=23;
  for(const resident of locals){
    const {actor,at,scale}=resident;
    if(!actor.model.visible||!sight(eye,at))continue;
    const exact=ray.intersectObject(actor.waist,true)[0];
    if(exact && exact.distance<depth){best=resident;depth=exact.distance;}
    if(best)continue;
    for(const h of [.45,.95,1.53]){
      v.copy(actor.model.position);v.y+=scale*h;v.project(cam);
      if(Math.abs(v.z)>1)continue;
      const delta=Math.hypot((v.x-ndc.x)*width*.5,(v.y-ndc.y)*height*.5);
      if(delta<gap){nearby=resident;gap=delta;}
    }
  }
  return best||nearby;
}

export function portraitAngle(aspect) {
  return clamp((.89-aspect)/.49,0,1);
}

// Walk around to the side of the two actors so the visitor's own arms are visible.
// Test the view from both shoulders. A wall between the actors must not become a camera.
export function pairView(pos,other,yaw,aspect,kind) {
  const p=portraitAngle(aspect), mid=[(pos[0]+other[0])*.5,(pos[1]+other[1])*.5];
  const axis=bearing(pos,other),space=distance(pos,other);
  const h=height(pos),v=height(other),level=.5*(h+v);
  // Stay above the merchandise while still seeing the visitor's profile.
  const room=roomAt(pos),desk=room&&!room.through&&roomAt(other)===room;
  const angles=desk?[.81,-.81,.68,-.68,1.05,-1.05,1.27,-1.27]:[1.26,-1.26,.98,-.98,.74,-.74,1.53,-1.53];
  let best=Infinity,view;
  for(const diff of angles){
    const a=axis+diff;
    for(const f of [1,.84,.69]){
      const d=(2.19+space*.35+p*(space*.46+.48))*f;
      const eye=[mid[0]-Math.sin(a)*d,mid[1]+Math.cos(a)*d];
      const y=desk?2.585:level+1.48+(f<1?.77:.53);
      if(!clearCamera(pos,eye,h+1.28,y)||!clearCamera(other,eye,v+1.31,y))continue;
      const cost=(desk&&kind==="wave"&&diff<0?.25:0)+Math.abs(turn(a-yaw))*.27+(1-f)*2+Math.abs(angles[0]-Math.abs(diff));
      if(cost<best){
        best=cost;view={eye,y,at:mid,aim:level+.96};
      }
      break;
    }
  }
  return view;
}

// Ease the camera through the doorway before moving it sideways. The guide stands
// to one side of the worktop, so looking over the wrong shoulder hides their face.
const fade=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
export function counterView(room,pos,yaw,pull,y,aspect,side){
  const [u,v]=relative(pos,room);
  const focus=fade((.68-Math.abs(turn(yaw+room.angle*rad)))/.36)*fade((2.06-Math.abs(u))/.99);
  if(!focus||v>1.6)return;
  const host=hosts[({east:"paper",west:"home",hall:"dinner"})[room.id]||room.id];
  const p=portraitAngle(aspect);
  const through=focus*fade((1.6-v)/.89);
  const hall=room.id==="hall";
  const amount=focus*(hall?fade((1.6-v)/.78):fade((1.21-v)/.92));
  const back=pull+through*(Math.min(pull,room.depth*.5-.57-v,hall?1.73+.53*clamp(v,0,1):Infinity)-pull);
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  const offset=side*(hall?3.14:1.89+p*.24)*amount;
  const eye=[pos[0]-dx*back+dz*offset,pos[1]+dz*back+dx*offset];
  if(through===0 || !clearCamera(pos,eye,1.38,y) || !clearCamera(host.at,eye,1.49,y))return;
  const at=hall?[32+u*.33,-1.08]:[pos[0]+(host.at[0]-pos[0])*.392,pos[1]+(host.at[1]-pos[1])*.392];
  const angle=turn(bearing(eye,at)-yaw);
  const pitch=Math.atan2(y-1.159,distance(eye,at));
  return {eye,angle:angle*fade(amount*6),pitch,weight:through};
}

export function workView(id,aspect,index=0) {
  const b=rooms[id],p=portraitAngle(aspect);
  if(id==="dinner")return {eye:[34.228+p*.32,1.68+p*.38],y:2.567+p*.23,at:[31.976,-1.36],aim:1.201};
  if(b&&!b.through){
    const top=counterTop(b);
    return {eye:local(b.at,b.angle,2.54+p*.61,top+1.43+p*.54),
      y:2.45+p*.34,at:local(b.at,b.angle,0,top+.04),aim:1.035+p*.04};
  }
  if(id==="lane"){
    const x=[44,33,21][index];
    return {eye:lane(x-1.35,-.44),y:2.64,at:lane(x+.9,-3.1),aim:1.67};
  }
  if(id==="stone"){
    const z=homes[index].at[1];
    return {eye:[51.84,2.96+z+p*.91],y:1.84,at:[53.52,z+1.43],aim:.92};
  }
  if(id==="ice")return {eye:[14.56,14.8-p*1.32],y:2.15,at:[16,17.83],aim:1.08};
  if(id==="sound")return {eye:[-26.81,27.19+p],y:2.04,at:[-26.87,23.62],aim:.99};
  if(id==="drum"){
    const d=yearDrum;
    return {eye:local(d.at,d.angle,2.38,3.56+p*1.84),y:2.26,at:local(d.at,d.angle,.39,.46),aim:1.17};
  }
  if(id==="stage")return {eye:[28.825,-5.25+p*.43],y:2.02,at:[28.41,-9.66],aim:1.46};
  if(id==="tea")return {eye:[4.05+p*.52,3.66],y:2.07,at:[1.25,5.13],aim:.98};
  if(id==="jian"||id==="snow"||id==="pitch"){
    const z=id==="jian"?14:1;
    if(id==="snow")return {eye:snowLine(-.24,3.45+p*.6),y:1.946,at:snowAt,aim:.89};
    if(id==="pitch")return {eye:[60.42,z+4.78+p*.92],y:2.26,at:[60.19,1.25],aim:.962};
    return {eye:[59.773,z-3.73-p*1.68],y:2.19,at:[60,z-.23],aim:.91};
  }
  return null;
}

const target=new T.Vector3();
// Give a portrait phone a minimum horizontal field for a pair, the prop and their shoulders.
export function shotFov(aspect,id) {
  const base=aspect<.85?68:61;
  if(!id)return base;
  const span=id==="stage"?.536:id==="dinner"?.485:id==="tea"?.423:id==="pitch"?.395:id==="desk"?.546:id==="pair"?.396:.357;
  return Math.max(base,Math.atan(span/aspect)*360/Math.PI);
}
// A regular portrait crop cuts off the neighbour beside a courtyard gate.
export function streetFov(aspect,pos) {
  const base=shotFov(aspect);
  if(aspect>.95)return base;
  const near=Math.min(...homes.map(h=>Math.hypot(pos[0]-clamp(pos[0],53.16,60.35),pos[1]-h.at[1])));
  const wide=Math.max(base,Math.atan(.53/aspect)*360/Math.PI);
  return base+(wide-base)*clamp((4.7-near)/3.48,0,1);
}
export function frameView(cam,view) {
  cam.position.set(view.eye[0],view.y,view.eye[1]);
  cam.lookAt(target.set(view.at[0],view.aim,view.at[1]));
}

const gates=pieces.filter(p=>p.kind==="Gate");
// Walking through an open gate is collision-free, but a long boom leaves the
// camera outside looking down a tunnel between the leaves. Pull in on approach,
// then let the trailing eye clear the inner edge before restoring the user's zoom.
export function gateZoom(pos,yaw,goal,aspect) {
  const close=3.02+1.52*fade((1.165-aspect)/.56);
  if(goal<=close)return goal;
  for(const gate of gates){
    if(distance(pos,gate.at)>goal+2.5)continue;
    const [x,z]=relative(pos,gate);
    const back=Math.cos(yaw+gate.angle*rad);
    const align=fade((Math.abs(back)-.57)/.35)*fade((2.21-Math.abs(x))/1.53);
    if(!align)continue;
    const depth=-Math.sign(back)*z;
    const enter=fade((depth+1.58)/3.98);
    const clear=(depth-(back>0?1.55:.69))/Math.abs(back);
    return goal-align*enter*Math.max(0,goal-Math.max(close,clear));
  }
  return goal;
}

export function threshold(pos) {
  for(const gate of gates){
    if(distance(pos,gate.at)>1.4)continue;
    const [x,z]=relative(pos,gate);
    if(Math.abs(x)<1.064)return .092*clamp((.49-Math.abs(z))/.23,0,1);
  }
  return 0;
}
export function followArm(pos,yaw,goal,inside=false,riding=false) {
  const rise=inside?.406:riding?.35:.252;
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  const y=riding?-.22:height(pos);
  const gap=.286,step=.106,probe=goal+gap+step;
  let limit=goal,cap=inside?2.36:Infinity;
  // Lower the boom as the visitor crosses a gate. Its centre is open, but not above the lintel.
  for(const gate of gates){
    if(distance(pos,gate.at)>goal+3.14)continue;
    const [x,z]=relative(pos,gate),[u,v]=local([0,0],-gate.angle,-sn,cs);
    const s=Math.abs(v)<.001?0:clamp(-z/v,0,probe);
    if(Math.abs(x+u*s)<2.35 && Math.abs(z+v*s)<2.1){
      cap=Math.min(cap,2.025+Math.max(0,Math.abs(z+v*s)-.74));
    }
  }
  const blocked=s=>{
    const point=[pos[0]-sn*s,pos[1]+cs*s];
    return hit(point,.245,Math.min(cap,1.29+rise*s),true)||height(point)>y+1.14;
  };
  // Probe the whole safety margin. Otherwise passing a wall can release the
  // entire margin in one frame, particularly when backing out of Swallow yard.
  for(let s=.176;goal>0&&s<=probe;s+=step){
    if(!blocked(s))continue;
    let lo=s-step,hi=s;
    for(let i=0;i<3;i++){
      const mid=(lo+hi)/2;
      if(blocked(mid))hi=mid;else lo=mid;
    }
    limit=clamp(lo-gap,0,goal);
    break;
  }
  return {limit,cap,rise};
}

// A straight-on return from a wave can hide the other face behind the tiger hat.
// Keep the turning room on the visitor's shoulder and stay on this side of walls.
export function meetingYaw(pos,who,aspect,zoom,first) {
  const axis=bearing(pos,who.at);
  if(first||roomAt(pos))return axis;
  if(who.role==="gate"||who.role==="play")return sites[who.id].yaw*rad;
  const gap=distance(pos,who.at),tan=aspect*Math.tan(streetFov(aspect,pos)*rad/2);
  let chosen=axis,cost=Infinity;
  for(const offset of [-1.1,1.1,-.92,.92,-.74,.74,-.57,.57,-.41,.41]){
    const angle=axis+offset;
    const {limit,cap,rise}=followArm(pos,angle,gateZoom(pos,angle,zoom,aspect));
    const reach=limit+gap*Math.cos(offset),across=gap*Math.abs(Math.sin(offset));
    if(limit<1.85||across+.35>tan*reach)continue;
    const eye=[pos[0]-Math.sin(angle)*limit,pos[1]+Math.cos(angle)*limit];
    if(!clearCamera(who.at,eye,height(who.at)+1.38,height(pos)+Math.min(cap,1.29+rise*limit)))continue;
    const score=Math.abs(across*limit/reach-1.23)+.21*(zoom-limit)+(offset>0?.14:0);
    if(score<cost){cost=score;chosen=angle;}
  }
  return chosen;
}

export function exchanges(kind,elapsed,still,space=1) {
  const duration=still?.96:kind==="wave"?2.08:2.34;
  const u=elapsed/duration;
  const make=(action,phase)=>({action,space,phase:clamp(phase,0,1),weight:still?Number(phase>=0 && phase<1):undefined});
  if(kind==="give"){
    const player=make("offer",u/.96),reply=make("take",(u-.13)/.75);
    player.lean=.166;reply.lean=.192;
    return {done:u>=1,pass:clamp(u,0,1),player,reply};
  }
  return {done:u>=1,player:make(kind,u/.78),reply:make(kind,(u-.2)/.8)};
}
