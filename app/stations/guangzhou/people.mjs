import * as T from "three";
import { clay, softDisc } from "./clay.mjs";
import { makePlant } from "./objects.mjs";
import { bearing, distance, turn } from "./navigation.mjs";

export const locals=[
  ["westgate",25.87,-1.56,0,1.04],["kumquat",5.89,3.29,1,1.02],["flower",.46,-3.31,2,1.01],
  ["scroll",7.32,-3.31,3,1.04],["tea",1.19,13.72,4,.99],["portrait",-7.22,-11.54,5,1.01],
  ["crossing",-14.81,.96,6,.88],["bouquet",-21.1,-16.67,7,1.03],["blessing",-21.1,16.65,8,.98],
  ["print",-4.91,21.7,9,1.04],["orchid",-4.91,-21.64,10,.98],["home",-44.27,-2.59,11,.98],
];
const coats=[0xb62522,0x1b6762,0xf07768,0x355577,0xe9a42b,0x215147,0xcd361f,0x9b3145,0x18746e,0x973822,0xb9813c,0xa33b35];
const hair=0x281d20,gold=0xffc75e,pants=0x25323d,cream=0xffe6ac;
const topknot=[0,2,4,6,7,10,11];

function headModel(root,i,skin){
  const h=clay();
  const locks=i===3 || i===11?0x625457:hair;
  h.ball(skin,[0,0,.009],[.214,.225,.196],[0,0,0],20);
  h.ball(locks,[0,.082,-.032],[.242,.216,.22],[0,0,0],20);
  h.ball(locks,[0,.072,-.137],[.224,.22,.115],undefined,14);
  for (const s of [-1,1]){
    h.ball(skin,[s*.213,-.032,.002],[.041,.06,.035]);
    h.ball(locks,[s*.192,.067,.045],[.04,.162,.086],[.1,0,.18*s]);
    h.ball(0x472925,[s*.077,-.012,.19],[.017,.025,.01],undefined,12);
    h.ball(0xffffff,[s*.076,-.005,.2],.0055,undefined,7);
    h.arc(locks,[[s*.047,.042,.192],[s*.079,.053,.185],[s*.113,.047,.16]],.006);
    h.ball(0xee9472,[s*.117,-.065,.16],[.033,.014,.009],[0,.54*s,0]);
    if(topknot.includes(i)){
      h.ball(gold,[s*.215,-.091,.032],.015);
      h.ball(0xe3392e,[s*.215,-.118,.032],[.011,.025,.011]);
    }
  }
  h.ball(skin,[0,-.054,.199],[.017,.013,.011]);
  h.arc(0x813b2b,[[-.041,-.089,.184],[-.019,-.1,.181],[.014,-.101,.181],[.042,-.086,.185]],.005);
  if(topknot.includes(i)){
    h.ball(locks,[-.063,.158,.11],[.179,.102,.095],[.07,-.09,.34],15);
    h.ball(locks,[.123,.143,.117],[.109,.083,.077],[-.01,.13,-.5],12);
    for(const s of i===0||i===6?[-1,1]:[1]){
      const x=s*(i===0||i===6?.171:.03);
      h.ball(locks,[x,.249,-.075],[.118,.117,.122],undefined,13);
      h.ball(0xc0251b,[x,.225,.008],[.111,.028,.085],[.35,0,-s*.24]);
      for(let j=0;j<5;j++){
        const a=j*Math.PI*.4;h.ball(0xe73f35,[x+.041*Math.cos(a),.222+.04*Math.sin(a),.086],[.028,.029,.023]);
      }
      h.ball(gold,[x,.223,.109],.028);
    }
    if(i===2||i===10)for(const s of [-1,1]) for(let j=0;j<4;j++)
      h.ball(locks,[s*(.178-.009*j),-.086-.067*j,.017+j*.027],[.051,.061,.052]);
  }else{
    h.ball(locks,[.019,.172,.09],[.209,.089,.108],[0,0,-.24]);
    if(i===5 || i===8){
      h.ball(coats[i],[0,.21,-.019],[.266,.121,.239]);
      h.ball(0x503633,[0,.143,.184],[.224,.029,.132]);
    }
    if(i===3 || i===9){
      for(const s of [-1,1]){
        h.arc(0x57412b,Array.from({length:15},(_,k)=>[s*.085+.065*Math.cos(Math.PI*k/7),
          -.013+.051*Math.sin(Math.PI*k/7),.212]),.0058);
      }
      h.tube(0x57412b,[-.02,-.012,.214],[.02,-.012,.214],.006);
    }
  }
  return h.mesh(root,[0,1.35,.012]);
}

export function neighbour(parent,variant=0,size=1) {
  const body=new T.Group();
  parent.add(body);
  body.scale.setScalar(size);
  const rig=new T.Group();body.add(rig);
  const i=variant%12,coat=coats[i],skin=[0xffc293,0xe9aa7c,0xffcaa4,0xf1b489][i%4];
  const trunk=clay();
  trunk.lathe(coat,[0,0,0],[[0,.557],[.224,.557],[.23,.585],[.182,.818],[.207,1.014],[.19,1.087],[.111,1.134],[0,1.14]],.745,20);
  trunk.tube(skin,[0,1.084,0],[0,1.2,0],.089);
  trunk.lathe(coat,[0,0,0],[[.117,1.108],[.115,1.179],[.084,1.177],[.082,1.122]],.94,15);
  for(const [y,r] of [[1.153,.119],[.599,.232],[.621,.226]])
    trunk.lathe(gold,[0,0,0],[[r,y],[r-.001,y+.011]],y>1?.95:.76);
  trunk.arc(gold,[[0,.618,.178],[0,.808,.14],[0,1.015,.16],[0,1.13,.092]],.007);
  for(let j=0;j<4;j++){
    const y=1.046-j*.097,z=j===0?.159:.152;
    trunk.tube(cream,[-.043,y,z],[.043,y,z],.007);
    trunk.ball(gold,[.021,y,z+.009],.012);
  }
  // Small cloth flowers with embroidered centres.
  for(const s of [-1,1]){
    const x=s*.124;
    for(let j=0;j<5;j++){
      const a=j*1.257;
      trunk.ball(cream,[x+.023*Math.cos(a),.72+.023*Math.sin(a),.126],[.014,.014,.008]);
    }
    trunk.ball(gold,[x,.72,.134],.012);
  }
  if(i===1||i===4||i===10) {
    const apron=0x21494b;
    trunk.box(apron,[0,.748,.175],[.305,.323,.024]);
    for(const s of [-1,1]){
      trunk.arc(apron,[[s*.12,1.106,.076],[s*.138,.977,.146],[s*.105,.866,.19]],.014);
      trunk.arc(gold,[[s*.105,.791,.19],[s*.105,.693,.19],[0,.68,.19]],.004);
    }
    trunk.box(0x2d6055,[0,.737,.187],[.202,.105,.005]);
    trunk.tube(cream,[-.11,.792,.193],[.11,.792,.193],.006);
    trunk.tube(gold,[-.15,.897,.19],[.15,.897,.19],.007);
  }
  trunk.mesh(rig);
  const head=headModel(rig,i,skin);
  const arms=[],legs=[],hands=[];
  for (const s of [-1,1]) {
    const sleeve=clay();
    sleeve.ball(coat,[0,-.106,0],[.092,.188,.103],undefined,11);
    sleeve.tube(coat,[0,-.125,0],[0,-.367,.041],.084,.093,12);
    sleeve.tube(cream,[0,-.33,.034],[0,-.381,.045],.093,.097,12);
    sleeve.tube(gold,[0,-.319,.032],[0,-.336,.036],.096,.096,12);
    sleeve.ball(skin,[0,-.412,.059],[.062,.084,.062]);
    sleeve.ball(skin,[-s*.047,-.399,.087],[.031,.046,.035]);
    const arm=sleeve.mesh(rig,[s*.196,1.025,0]);
    arms.push(arm);
    const grip=new T.Group();grip.position.set(0,-.44,.098);arm.add(grip);hands.push(grip);
    const leg=clay();
    leg.tube(pants,[0,0,0],[0,-.519,.002],.1,.075,11);
    leg.ball(pants,[0,-.328,.003],[.096,.091,.097]);
    leg.ball(0x241e20,[0,-.54,.051],[.094,.091,.166],undefined,12);
    leg.ball(0xf6d8a4,[0,-.594,.056],[.096,.032,.168],undefined,12);
    leg.ball(coat,[0,-.479,.097],[.077,.023,.077],undefined,9);
    legs.push(leg.mesh(rig,[s*.101,.63,0]));
  }
  function move(t,walking=0,look=0,wave=false,holding=false) {
    const a = Math.sin(t*6.33);
    head.rotation.y=look+Math.sin(t*1.2+i)*.075;
    head.rotation.x=.056*Math.sin(t*1.7+i);
    head.rotation.z=.032*Math.cos(t*1.22);
    rig.position.y=.008*Math.sin(t*2.5)+Math.abs(a)*.048*walking;
    rig.rotation.y=walking*a*.056;
    for(let k=0;k<2;k++){
      const s=k===0?-1:1;
      arms[k].rotation.x=holding&&k===1?-1.27:walking*.45*a*s-.126;
      arms[k].rotation.z=s*(.193+Math.sin(t*2+i)*.034);
      legs[k].rotation.x=-s*walking*a*.476;
      if(wave&&k===0){
        arms[k].rotation.x=-.45;
        arms[k].rotation.z=-2.31+.24*Math.sin(5*t);
      }
    }
  }
  return {body,rig,move,head,hands};
}

const lanes=[
  [[-12.2,1.05],[23.8,1.05]],[[22,-1.06],[-10.25,-1.06]],
  [[-17.51,24.45],[-17.51,4.94]],[[-19.06,-24.3],[-19.06,-4.49]],
  [[-38,.88],[-22.2,.88]],[[-22.1,-1.09],[-38,-1.09]],
  [[-16.74,-4.53],[-16.74,-23]],[[1.77,6.08],[9.12,6.08]],
  [[-18.95,5.46],[-18.95,24.6]],
];
function shadow(texture) {
  const o=new T.Mesh(new T.PlaneGeometry(1.14,.72),new T.MeshBasicMaterial({
    map:texture,transparent:true,color:0x391d0c,opacity:.45,depthWrite:false,
  }));
  o.rotation.x=-Math.PI/2;
  return o;
}
export function populate(scene,zone,low) {
  const group=new T.Group();
  scene.add(group);
  const texture=softDisc(64,1.25);
  const actors=[];
  function add(id,x,y,index,size,route) {
    const npc=neighbour(group,index,size);
    const floor=x < -40?.092:x>-10&&Math.abs(y)>11?.083:.012;
    const pos=[x,y],target=zone.spots.find(p=>p.id===id)?.pos??route[1];
    npc.body.position.set(x,floor,-y);
    npc.body.rotation.y=Math.PI-bearing(pos,target);
    const shade=shadow(texture);
    shade.position.y=.015;
    npc.body.add(shade);
    const walker={...npc,pos,id,index,route,origin:npc.body.rotation.y};
    actors.push(walker);
  }
  for(const a of locals)add(...a);
  lanes.slice(0,low?5:lanes.length).forEach((route,i)=>add(null,...route[0],i+2,i%3===1?.84:1,route));
  const photo=neighbour(group,1,1.04),friend=neighbour(group,0,1.04);
  const guest=neighbour(group,7,1.04);
  for(const actor of [photo,friend,guest]){
    actor.body.visible=false;
    const base=shadow(texture);base.position.y=.016;actor.body.add(base);
  }
  const grandma=actors.find(a=>a.id==="home");
  const ray=new T.Raycaster();
  function personAt(u,v,camera) {
    ray.setFromCamera({x:u*2-1,y:1-v*2},camera);
    let closest=10, chosen;
    const p=new T.Vector3(),hit=new T.Vector3();
    for(const actor of actors) if(actor.id&&actor.body.visible){
      p.copy(actor.body.position);p.y+=.97;
      ray.ray.closestPointToPoint(p,hit);
      const d=hit.distanceTo(camera.position);
      if (d<closest&&Math.hypot(hit.x-p.x,hit.z-p.z)<.45&&Math.abs(hit.y-p.y)<.91) {
        closest=d;chosen=actor.id;
      }
    }
    return chosen;
  }
  let held;
  function dress(item,dispose) {
    if(held){
      dispose(held);held.removeFromParent();held=null;
    }
    if(!item||item.kind==="paper")return;
    held=makePlant(item,photo.hands[1]);
    held.scale.setScalar(.49);held.position.set(0,-.13,.04);
    held.rotation.set(1.27,0,-.2);
  }
  let peer=null,role=null,previous=0;
  function companion(next,seat) {
    if(next&&(!peer||role!==seat)) {
      const body=seat===0?guest.body:photo.body;
      body.position.set(next.pos[0],.02,-next.pos[1]);
      body.rotation.y=Math.PI-next.yaw;
    }
    peer=next;role=seat;
  }
  function tick(camera,view,now,still) {
    const t=still?1:now*.001;
    const at=[camera.position.x,-camera.position.z];
    const shooting=view?.pair;
    for(const actor of actors){
      const {id,route,index,body}=actor;
      if(id==="home"){
        body.position.set(actor.pos[0],.092,-actor.pos[1]);
        body.rotation.y=actor.origin;
        if(view?.interior){body.visible=false;continue;}
      }
      if (route) {
        const [a,b]=route, length=distance(a,b), phase=(t*(.88+index%4*.07)+index*7.74)%(2*length);
        const k=phase<length?phase/length:2-phase/length;
        actor.pos=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
        body.position.x=actor.pos[0];body.position.z=-actor.pos[1];
        body.rotation.y=actor.origin+(phase>length?Math.PI:0);
      }
      const d=distance(at,actor.pos);
      body.visible=d>.69&&d<(low?22:34)&&!(shooting&&(id==="westgate"||id==="portrait"||route&&d<12));
      if(!body.visible)continue;
      const angle=turn(body.rotation.y,Math.PI-bearing(actor.pos,at));
      actor.move(t+index*.892,route&&!still?1:0,route?0:T.MathUtils.clamp(angle,-.63,.63),!route&&d<5.52&&!still);
    }
    const self=role===1?guest:photo;
    const other=role===1?photo:guest;
    const companionInShot=view?.companion&&peer;
    const dt=Math.max(0,Math.min(.17,(now-previous)/1000));
    previous=now;
    for(const person of [photo,friend,guest])person.body.visible=false;
    if(shooting) {
      if(held&&held.parent!==self.hands[1])self.hands[1].add(held);
      const offset=view.interior?.86:.46;
      const partner=companionInShot?other:view.interior?grandma:friend;
      for(const [person,off] of [[self,offset],[partner,-offset]]) {
        person.body.visible=true;
        const [x,y]=view.pair;
        const street=Math.abs(y)<11;
        const xx=street?x:x+off,yy=street?y+off:y;
        person.body.position.set(xx,street&&!view.interior?.014:.092,-yy);
        person.body.rotation.y=Math.PI-bearing([xx,yy],at);
        person.move(t+off,0,0,true,person===self&&!!held);
      }
    } else if(peer&&!view) {
      const {body}=other,[x,y]=peer.pos,p=body.position;
      const gap=Math.hypot(p.x-x,p.z+y);
      const k=still||gap>7?1:1-Math.exp(-dt*9);
      p.x+=(x-p.x)*k;p.z+=(-y-p.z)*k;
      p.y=x< -40?.092:x>-10&&Math.abs(y)>11?.083:.012;
      body.rotation.y+=turn(body.rotation.y,Math.PI-peer.yaw)*k;
      const d=Math.hypot(p.x-at[0],-p.z-at[1]);
      body.visible=d>.74&&d<45;
      const walking=still?0:Math.min(1,gap*1.6);
      other.move(t,walking,0,!still&&gap<.08&&d<4.25);
    }
  }
  return {personAt,dress,tick,companion};
}
