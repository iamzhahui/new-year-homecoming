import * as T from "three";
import { printArt } from "./prints.mjs";
import { threadIds, recovered } from "./quest.mjs";
import { kit } from "./figures.mjs";
import { clamp, lerp } from "./paths.mjs";
import { shelf } from "./cameras.mjs";
import { padTargets, matched, sledHeight, sledPoint, slideStart, laps, iceWindow, haulRig, showBeat } from "./play.mjs";
import { tones } from "./stops.mjs";
import { seeded } from "./materials.mjs";

const gold=0xfbd173, ink=0x412535, scarlet=0xd6281c, ivory=0xffeed0, aqua=0x97eaff;
const tau=Math.PI*2;
function basic(color) { return new T.MeshBasicMaterial({color}); }
function place(parent,object,x=0,z=0,y=0) {
  parent.add(object);
  object.position.set(x,y,-z);
  return object;
}
function shape(parent,geometry,material,...pos) {
  return place(parent,new T.Mesh(geometry,material),...pos);
}
function glyph(parent,word,color,width,height,cut=0) {
  const c=document.createElement("canvas");
  c.width=320; c.height=320;
  const ctx=c.getContext("2d");
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font='bold 244px "Kaiti SC","STKaiti","Songti SC",serif';
  if (cut) {ctx.beginPath();ctx.rect(cut===1?0:160,0,160,320);ctx.clip();}
  ctx.lineWidth=9;
  ctx.lineJoin="round";
  ctx.strokeStyle="#fff3ad";
  ctx.fillStyle=color;
  ctx.strokeText(word,160,173);
  ctx.fillText(word,160,173);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
  const panel=shape(parent,new T.PlaneGeometry(width,height),mat);
  panel.renderOrder=6;
  return panel;
}

function sticker(parent,index,width,wrap=false) {
  const map=new T.CanvasTexture(printArt(index));
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const geo=new T.PlaneGeometry(width,width,wrap?22:1,wrap?18:1);
  if(wrap){
    // Bend the paper across the actual ribs. Keep the printed outline out
    // of the glass instead of placing a rectangular sign in front of it.
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i);
      pos.setZ(i,.233*Math.sqrt(Math.max(.03,1-(x/.242)**2-(y/.182)**2)));
    }
  }
  const mesh=shape(parent,geo,new T.MeshBasicMaterial({map,transparent:true,
    depthWrite:false,side:T.DoubleSide}));
  mesh.renderOrder=7;
  return mesh;
}

function lamp(parent) {
  const body=place(parent,new T.Group());
  const k=kit();
  for(const side of [-1,1]) {
    k.cylinder(ink,0,side*.443,0,.354,.335,.092,8);
    k.cylinder(gold,0,side*.391,0,.345,.345,.038,8);
    k.cylinder(gold,0,side*.477,0,.294,.314,.046,8);
  }
  k.cord(gold,[[-.267,.448,0],[-.22,.76,0],[0,.85,0],[.22,.76,0],[.267,.448,0]],.022);
  for (let j=0;j<8;j++) {
    const a=(j+.5)*tau/8;
    k.cylinder(gold,.35*Math.sin(a),0,.35*Math.cos(a),.012,.012,.82,5);
  }
  k.cylinder(ink,0,-.551,0,.264,.285,.14,8);
  k.cylinder(scarlet,0,-.569,0,.284,.287,.104,8);
  k.cylinder(gold,0,-.64,0,.307,.315,.05,8);
  body.add(k.join());
  const glass=shape(body,new T.CylinderGeometry(.347,.347,.78,8),new T.MeshPhongMaterial({
    color:aqua,shininess:91,specular:0xffffff,transparent:true,opacity:.49,depthWrite:false
  }));
  glass.rotation.y=Math.PI/8;
  const core=shape(body,new T.CylinderGeometry(.181,.233,.7,12),basic(0x84eaff));
  const prints=[0,1,2].map(i=>sticker(body,i,.656));
  prints.forEach(o=>o.position.z=.369);
  // The guest's chosen inscription stays on a vertical tag in the lodge.
  const tag=place(body,new T.Group(),.54,-.26,.12);
  shape(tag,new T.BoxGeometry(.205,.779,.025),basic(0xb22019));
  shape(tag,new T.CylinderGeometry(.012,.012,.18,6),basic(gold),0,0,.476);
  const string=shape(tag,new T.BoxGeometry(.425,.021,.021),basic(gold),-.202,0,.565);
  string.rotation.z=.04;
  const lettering=["岁岁平安","年年有余","喜乐团圆"].map(phrase=>[...phrase].map((ch,i)=>{
    const letter=glyph(tag,ch,"#ffdd89",.179,.179);
    letter.position.set(0,.26-i*.176,.019);
    return letter;
  }));
  const jewel=shape(body,new T.OctahedronGeometry(.12),basic(0xeafcff),0,0,.56);
  const pads=shelf.map(x=>{
    const base=shape(parent,new T.TorusGeometry(.544,.026,6,42),basic(gold),x,26.13,1.14);
    base.rotation.x=Math.PI/2;
    return base;
  });
  function show(value,t,still) {
    const {cut,shelf:pos,tone}=value;
    body.position.set(shelf[pos],1.776,-26.13);
    lettering.forEach((letters,i)=>letters.forEach(o=>{o.visible=i===value.wish;}));
    const making=value.id==="gift" && !value.done;
    const choosing=making && value.stage==="shelf";
    body.rotation.y=making?value.turn:still?-.14:-.14+Math.sin(.78*t)*.18;
    if(choosing) {
      body.position.y+=value.carry==null?.16:.29;
      if(value.carry!=null)body.position.x=lerp(shelf[0],shelf[2],value.carry/2);
    }
    pads.forEach((pad,i)=>{
      pad.visible=choosing;
      pad.material.color.set(i===Math.round(value.carry??pos)?gold:aqua);
    });
    tag.visible=!making || value.tied;
    prints.forEach((o,i)=>{
      o.visible=i===cut && (!making || value.affixed);
      o.scale.setScalar(still||!making?1:1+.09*Math.sin(value.flash*5.5));
    });
    core.material.color.set(tones[tone]);
    jewel.rotation.y=t;
    glass.material.color.set(tones[tone]);
  }
  return {body,show,pads};
}

// Separate depth buffer keeps the grip solid even beside an ice wall.
export function handLamp(layer) {
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,6);
  camera.position.z=3;
  const wrist=place(layer,new T.Group());
  const pivot=place(wrist,new T.Group());
  const body=place(pivot,new T.Group(),0,0,-.434);
  layer.add(new T.HemisphereLight(0xfff4eb,0xc397bb,1.74));
  const light=place(layer,new T.DirectionalLight(0xffe3ae,2.07),-2,-3,2);
  light.castShadow=false;
  const hand=kit();
  // Lacquered stick and a loop bound above the swinging cord.
  hand.cylinder(0x743421,.328,0,0,.024,.024,.79,16,Math.PI/2);
  for(const x of [-.055,0,.668,.698]) hand.cylinder(gold,x,0,0,.029,.029,.021,16,Math.PI/2);
  hand.ring(0xffb44c,0,-.018,0,.033,.008);
  const coat=0x173456, wool=0xa91f2f;
  hand.cylinder(coat,.878,-.344,-.03,.144,.219,.925,18,.93);
  hand.cylinder(0x25476b,.72,-.226,-.03,.159,.17,.035,18,.93);
  hand.cylinder(ivory,.556,-.104,0,.134,.158,.109,18,.93);
  hand.cylinder(wool,.49,-.06,0,.122,.132,.103,18,.93);
  for(const x of [.47,.495]) hand.cylinder(gold,x,-.06-(x-.49)*.73,0,.131,.131,.011,16,.93);
  hand.oval(wool,.378,.004,-.03,.149,.118,.108,-.35);
  // Curled fingers come over the handle, thumb closes from below.
  for(let i=0;i<4;i++) hand.oval(0xcd3436,.276+i*.049,.023-i*.008,.044,.039,.071-i*.004,.042,-.16);
  hand.oval(0xe34437,.395,-.043,.09,.093,.046,.047,-.51);
  wrist.add(hand.join());
  const k=kit();
  k.cylinder(gold,0,.28,0,.007,.007,.302);
  const shade=shape(body,new T.SphereGeometry(1,32,20),
    new T.MeshLambertMaterial({color:scarlet,emissive:0x681400}));
  shade.scale.set(.217,.168,.217);
  for (const d of [-1,1]) {
    k.cylinder(gold,0,d*.146,0,.108,.124,.043);
    k.ring(gold,0,d*.112,0,.162,.008,Math.PI/2);
  }
  for (let i=0;i<12;i++) {
    const a=tau*i/12;
    k.cord(0xffac48,[.114,.2,.219,.2,.114].map((r,j)=>[r*Math.sin(a),.066*(j-2),r*Math.cos(a)]),.0038);
  }
  k.oval(gold,0,-.195,0,.028);
  const tassel=shape(body,new T.CylinderGeometry(.016,.039,.154,12),
    new T.MeshLambertMaterial({color:scarlet}),0,0,-.294);
  body.add(k.join(new T.MeshLambertMaterial({vertexColors:true,emissive:0x581504})));
  const marks=[0,1].map(i=>sticker(body,i,.322,true));
  const horns=place(body,new T.Group());
  for(const d of [-1,1]){
    const horn=shape(horns,new T.TorusGeometry(.046,.016,8,32,5.45),basic(0xffcc58),d*.166,-.021,.103);
    horn.rotation.z=d===1?1.9:-.92;
    shape(horns,new T.SphereGeometry(.018,10,10),basic(0xef7140),d*.166,-.021,.103);
  }
  const charms=[0xffb950,0x81ffe4,0xffaec9].map((color,i)=>{
    const x=(i-1)*.073;
    const jewel=place(body,new T.Group(),x,0,-.176);
    shape(jewel,new T.CylinderGeometry(.004,.004,.082,5),basic(gold),0,0,-.041);
    shape(jewel,new T.OctahedronGeometry(.029),basic(color),0,-.026,-.09);
    return jewel;
  });
  let handY, lastTime;
  return (renderer,aspect,game,t,stride,moving)=>{
    const {round:s,book,options:{still}}=game;
    const which=s?.paper ?? book.paper;
    const panel=s || (game.near && !game.pathActive);
    const dressing=s?.id==="gate" && s.stage==="choose";
    const zoom=dressing?1:s?.stage==="walking"&&!still?Math.max(0,1-s.t*1.64):0;
    camera.left=-aspect;camera.right=aspect;
    camera.updateProjectionMatrix();
    const scale=lerp(Math.min(.69,aspect*.64),Math.min(1.54,aspect*2.36),zoom);
    const pace=still?0:moving;
    wrist.scale.setScalar(scale);
    // Leave the lower third to the guide dialogue on narrow phones.
    const compact=renderer.domElement.clientHeight<705;
    const resting=panel?(compact?.17:-.04):-.18;
    const target=aspect<.85 ? (game.burst?-.36:resting) : -.196;
    handY=still || lastTime==null ? target : lerp(handY,target,1-Math.exp(-12*(t-lastTime)));
    lastTime=t;
    const lift=dressing?s.lift:0;
    const cast=s || game.burst?0:game.glow;
    wrist.position.set((aspect-.91*scale)*(1-zoom),lerp(handY+Math.max(game.charge,cast*.72)*.23+pace*.012*Math.sin(stride*3.82),.434*scale+.065+.22*lift,zoom),0);
    pivot.rotation.z=still?0:.013*Math.sin(t*1.4)+pace*.048*Math.sin(stride*1.91-.64);
    const printed=!dressing || s.affixed;
    horns.visible=printed && which===1;
    shade.material.color.set(horns.visible?0x127482:scarlet);
    shade.material.emissive.set(horns.visible?0x023441:0x761803);
    shade.material.emissiveIntensity=1+1.65*Math.max(game.charge,cast);
    marks.forEach((m,i)=>{
      m.visible=printed && i===which;
      m.scale.setScalar(still || !dressing?1:1+.04*Math.sin(s.flash*5));
    });
    tassel.material.color.set(book.reunited?gold:scarlet);
    const shards=recovered(book);
    charms.forEach((gem,i)=>{
      gem.visible=shards.includes(threadIds[i]);
      gem.rotation.z=still?0:Math.sin(3.5*t+i)*.13;
    });
    const auto=renderer.autoClear;
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(layer,camera);
    renderer.autoClear=auto;
    return {x:.5+body.matrixWorld.elements[12]/(2*aspect),y:.5-body.matrixWorld.elements[13]/2,scale};
  };
}


function sockets(parent,plan) {
  const crystals=plan.seats.map(([x,y],i)=>{
    const body=place(parent,new T.Group(),x,y,1.715);
    body.rotation.y=Math.atan2(x-4,-y);
    const jewel = shape(body,new T.OctahedronGeometry(.354),new T.MeshPhongMaterial({
      color:0x64dcff,emissive:0x164aaa,shininess:90,transparent:true,opacity:.87
    }));
    const rim=shape(body,new T.TorusGeometry(.58,.026,6,48),basic(0xc2f5ff));
    const pointer=place(body,new T.Group());
    shape(pointer,new T.ConeGeometry(.104,.32,6),basic(aqua),0,-.39,.369);
    shape(pointer,new T.BoxGeometry(.031,.33,.025),basic(ivory),0,-.4,.2);
    const target=place(body,new T.Group());
    target.rotation.z=-padTargets[i]*tau/6;
    shape(target,new T.OctahedronGeometry(.094),basic(gold),0,-.38,.655);
    for(let n=0;n<6;n++) {
      const dot=shape(body,new T.OctahedronGeometry(.042),basic(ivory));
      dot.position.set(.59*Math.sin(n*tau/6),.59*Math.cos(n*tau/6),0);
    }
    return {body,jewel,rim,pointer,target};
  });
  return (t,s,book)=>{
    for (const [i,c] of crystals.entries()) {
      const selected=s?.id==="tree" && s.stage==="align" && s.seat===i;
      const on=(s?.id==="tree"?s.active:book.lamps).includes(i);
      c.jewel.rotation.y=t*.76;
      c.jewel.material.emissive.set(on?tones[s?.id==="tree"?s.tone:book.tone]:0x164aaa);
      c.pointer.visible=c.target.visible=selected;
      c.rim.material.color.set(selected&&matched(s)?gold:on?0xa8ffff:0x78b4d8);
      if (selected) c.pointer.rotation.z=-s.rotation[i]*tau/6;
    }
  };
}


function hiddenSeal(parent) {
  const a=glyph(parent,"福","#cb261b",1.55,1.55,1);
  const b=glyph(parent,"福","#cb261b",1.55,1.55,2);
  a.position.set(27.57,2.56,-13.27);
  b.position.set(27.57,2.56,-14.04);
  const resolved=sticker(parent,2,1.4);
  resolved.position.copy(b.position);
  return (s,aspect,book)=>{
    resolved.visible=s?.id!=="fish" && book.done.includes("fish");
    a.visible=b.visible=s?.id==="fish" && !s.ram;
    if (!a.visible) return;
    const range=aspect<.85?13.2:7.62;
    // Split at matching angular size from the marked viewpoint. Parallax
    // separates the two halves as the visitor moves around the fish.
    const k=(range-1.73)/(range-.96);
    a.scale.set(k,k,1);
    a.position.x=28-.43*k;
    a.position.y=2.68-.12*k;
  };
}

function sleighs(parent,cast) {
  const body=place(parent,new T.Group());
  const sleigh=[0,1].map(i=>{
    const group=place(body,new T.Group());
    const k=kit(),c=i===0?0xd54123:0x175595;
    k.oval(c,0,.209,0,.584,.178,.832);
    for (const d of [-1,1]) {
      k.cord(ink,[[.412*d,.045,-.66],[.412*d,.05,.66],[.412*d,.217,.79]],.035);
      k.box(gold,d*.456,.294,.022,.066,.079,1.05);
      k.cylinder(ink,d*.417,.461,.21,.043,.049,.23,7);
    }
    k.oval(c,0,.34,.666,.48,.224,.235);
    group.add(k.join());
    const rider=cast(i);
    group.add(rider.group);
    rider.group.position.set(0,.322,-.074);
    rider.group.scale.setScalar(.86);
    return {group,rider};
  });
  const rings=laps.map(()=>shape(body,new T.TorusGeometry(2.4,.08,6,32,Math.PI),basic(gold)));
  return (s,t)=>{
    body.visible=s?.id==="slide";
    if (!body.visible) return;
    for (const [i,obj] of sleigh.entries()) {
      const [x,y,z]=sledPoint(s,i);
      obj.group.position.set(x,z+.061,-y);
      obj.group.rotation.order="YXZ";
      obj.group.rotation.y=-Math.PI/2;
      obj.group.rotation.x=Math.atan(.384*(1-(-18-x)/62)**1.36);
      obj.rider.pose(t,0,0,"sled");
    }
    for (const [i,o] of rings.entries()) {
      const u=lerp(slideStart(s.long),1,laps[i]);
      const trailing=Math.min(...s.riders.map(r=>r.dist));
      o.material.transparent=true;
      o.material.depthWrite=false;
      o.material.opacity=clamp((laps[i]+.036-trailing)*22,0,1);
      o.visible=o.material.opacity>0;
      o.position.set(-18-62*u,sledHeight(u)+.15,(sleigh[0].group.position.z+sleigh[1].group.position.z)/2);
      o.rotation.y=Math.PI/2;
      o.material.color.set(s.riders[0].beats.includes(i)?0x85fff4:gold);
    }
  };
}

// Segments of the calligraphic 福. Pen lifts move the skaters along
// shallow arcs, leaving the ice clean between separate strokes.
const left=[
  [[[ -5,6],[-4.3,5.1],[-3.88,4.4]], [[-6.8,3.1],[-5.13,3.07],[-3.19,3.22]]],
  [[[-3.19,3.22],[-4.6,.81],[-7.02,-1.37]], [[-4.83,.97],[-4.31,.51],[-3,-.77]]],
  [[[-4.62,1.65],[-4.64,-1.47],[-4.61,-5.49]]],
];
const right=[
  [[[-1.63,5.55],[2.46,5.73],[6.05,5.86]],[[-.82,4],[-.68,1.54],[5.06,1.6],[5.17,4.18],[-.82,4]]],
  [[[-1.62,.19],[5.94,.44],[5.85,-5.43],[-1.39,-5.57],[-1.62,.19]]],
  [[[2,.24],[2.04,-2.51],[2.03,-5.48]],[[-1.51,-2.5],[2.26,-2.47],[5.88,-2.34]]],
];

function iceDance(parent,cast) {
  const base=place(parent,new T.Group(),-74,-12,.083);
  const teams=[left,right].map((pages,i)=>{
    const actor=cast(i);
    base.add(actor.group);
    let previous;
    const trace=pages.map(page=>page.map(line=>{
      const pts=line.map(([x,y])=>new T.Vector3(x,0,-y));
      const curve=new T.CatmullRomCurve3(pts,false,"catmullrom",.23);
      let transfer=null;
      if (previous && previous.distanceTo(pts[0])>.32) {
        const delta=pts[0].clone().sub(previous);
        const middle=previous.clone().lerp(pts[0],.5);
        middle.x+=delta.z*.19;
        middle.z-=delta.x*.19;
        transfer=new T.QuadraticBezierCurve3(previous,middle,pts[0]);
      }
      previous=pts.at(-1);
      const geo=new T.TubeGeometry(curve,36,.166,6);
      const bright=shape(base,geo,basic(i?0xffd171:0xd72b1f));
      const guide=shape(base,new T.TubeGeometry(curve,24,.052,4),basic(0xdafbff));
      guide.position.y=.006;
      return {bright,curve,transfer};
    }));
    return {actor,trace};
  });
  return (s,t)=>{
    base.visible=s?.id==="waltz";
    if (!base.visible) return;
    for (const [i,{actor,trace}] of teams.entries()) {
      const progress=s.marks[i]+s.phase[i];
      let centre, tangent;
      for(const [n,page] of trace.entries()) {
        for(const [j,{bright,curve,transfer}] of page.entries()) {
          const amount=clamp((progress-n)*page.length-j,0,1);
          const lift=transfer?.24:0;
          const fraction=clamp((amount-lift)/(1-lift),0,1);
          bright.geometry.setDrawRange(0,Math.floor(fraction*36)*36);
          if (!centre || amount>0) {
            const path=amount<lift?transfer:curve;
            const at=amount<lift?amount/lift:fraction;
            centre=path.getPointAt(at);
            tangent=path.getTangentAt(at);
          }
        }
      }
      actor.group.position.copy(centre);
      actor.group.rotation.y=Math.atan2(tangent.x,tangent.z);
      actor.pose(t,1,0,"skate");
    }
  };
}


function drums(parent) {
  // Add brass studs and lacing directly to the three barrels on the stage.
  const rack=place(parent,new T.Group(),-82,24.35);
  const detail=kit();
  for(let i=0;i<3;i++) {
    const x=(i-1)*2;
    for(const [r,y] of [[.53,1.68],[.46,1.16]]) {
      detail.ring(ink,x,y,0,r,.038,Math.PI/2);
      for(let j=0;j<20;j++) {
        const a=j*tau/20;
        detail.oval(gold,x+r*Math.sin(a),y,r*Math.cos(a),.04);
      }
    }
    const paper=sticker(rack,[0,1,3][i],.385);
    paper.position.set(x,1.43,.555);
  }
  rack.add(detail.join(new T.MeshBasicMaterial({vertexColors:true})));
  const shine=place(rack,new T.Group(),0,0,1.866);
  const halo=shape(shine,new T.TorusGeometry(.601,.044,7,44),basic(gold));
  halo.rotation.x=Math.PI/2;
  const ringGold=new T.MeshBasicMaterial({color:ivory,transparent:true,depthWrite:false});
  const wave=shape(shine,new T.TorusGeometry(.54,.026,6,40),ringGold);
  wave.rotation.x=Math.PI/2;
  const mark=shape(shine,new T.OctahedronGeometry(.15),basic(ivory));
  const wood=kit();
  wood.cylinder(0x622518,0,.5,0,.044,.058,1.03);
  for(const y of [.19,.23,.75,.88,.92])wood.cylinder(gold,0,y,0,.061,.061,.032);
  wood.oval(0xe43b25,0,0,0,.136);
  wood.ring(gold,0,0,0,.135,.014);
  const stick=wood.join();
  shine.add(stick);
  return (s,still)=>{
    const hint=s?.stage==="answer" && (s.feedback || s.assist);
    shine.visible=s?.id==="stage" && (hint || s.flash>.01);
    if(!shine.visible)return;
    const index=hint?s.pattern[s.step]:s.pad;
    shine.position.x=(index-1)*2;
    const age=clamp((s.t-s.strike)/.44,0,1);
    halo.material.color.set(hint?gold:aqua);
    mark.visible=!!hint;
    mark.position.y=.52;
    mark.rotation.y=still?0:s.t*2.1;
    const hit=!still && age<1 && s.pad===index;
    wave.visible=stick.visible=hit;
    if(!hit)return;
    wave.scale.setScalar(.14+age*1.22);
    wave.position.y=.025+.34*age;
    ringGold.opacity=1-age;
    stick.position.y=.11+.46*Math.sin(age*Math.PI/2);
    stick.position.z=.09;
    stick.rotation.set(.48,0,(index===2?.86:-.86)+.35*age);
  };
}

function spinningTop(parent) {
  const body=place(parent,new T.Group(),-54,-21,.1);
  const k=kit();
  k.cylinder(ink,0,.112,0,.17,.048,.23);
  k.cylinder(0xbe6032,0,.32,0,.52,.12,.48,24);
  k.cylinder(scarlet,0,.67,0,.51,.52,.28,24);
  k.cylinder(gold,0,.55,0,.54,.54,.071,24);
  k.cylinder(0x4c3548,0,.83,0,.53,.54,.17,24);
  k.cylinder(scarlet,0,.941,0,.19,.26,.09);
  for (let j=0;j<9;j++) {
    const a=tau*j/9;
    k.oval(j===0?aqua:gold,.39*Math.cos(a),.913,.39*Math.sin(a),.053);
  }
  const top=place(body,k.join(new T.MeshBasicMaterial({vertexColors:true})));
  const trail=new T.BufferGeometry();
  const strand=new T.BufferAttribute(new Float32Array(36*3),3);
  trail.setAttribute("position",strand);
  const lash=new T.Line(trail,new T.LineBasicMaterial({color:0xffda88,transparent:true}));
  lash.frustumCulled=false;
  body.add(lash);
  const rings=[0,1,2].map(i=>{
    const ring=shape(body,new T.TorusGeometry(1.41+i*.63,.034,5,96),basic(aqua));
    ring.rotation.x=-Math.PI/2;
    return ring;
  });
  return (s,still)=>{
    body.visible=s?.id==="top";
    if (!body.visible) return;
    const r=Math.min(1,s.spin/3)*.61;
    top.position.set(Math.cos(s.angle*.084)*r,0,Math.sin(s.angle*.084)*r);
    top.rotation.order="ZXY";
    top.rotation.z=Math.cos(s.angle*.42)*.1;
    top.rotation.x=Math.sin(s.angle*.42)*.1;
    top.rotation.y=s.angle;
    const delay=s.t-(s.strike??-1);
    lash.visible=!still && delay<.34;
    if (lash.visible) {
      const progress=delay/.34;
      for (let j=0;j<strand.count;j++) {
        const p=j/(strand.count-1);
        const theta=s.stroke*(progress*2.9-.87-1.6*p);
        const radius=.46+5*p*p;
        strand.setXYZ(j,top.position.x+radius*Math.sin(theta),.21+.86*p*p,
          top.position.z+radius*Math.cos(theta));
      }
      strand.needsUpdate=true;
      lash.material.opacity=1-progress*progress;
    }
    for (const [i,ring] of rings.entries()) {
      ring.geometry.setDrawRange(0,Math.round(clamp(s.spin/4-i,0,1)*96)*30);
      ring.material.color.set(s.spin<(i+1)*4?aqua:gold);
    }
  };
}


function iceHaul(parent,cast) {
  const group=place(parent,new T.Group(),-26,-29,.18);
  const ice=shape(group,new T.BoxGeometry(2.6,.82,1.79),new T.MeshPhongMaterial({
    color:0x79d4ed,emissive:0x164575,specular:0xfffaff,shininess:110,transparent:true,opacity:.88
  }));
  const up=new T.Vector3(0,1,0), start=new T.Vector3(), end=new T.Vector3();
  const crew=[-1,1].map((d,i)=>{
    const rope=shape(group,new T.CylinderGeometry(.049,.049,1,7),
      new T.MeshStandardMaterial({color:0xb97435}));
    rope.rotation.x=Math.PI/2;
    const ring=shape(ice,new T.TorusGeometry(.199,.044,6,16),basic(ink));
    ring.position.set(d*.86,.29,-.91);
    const player=cast(i+2);
    group.add(player.group);
    player.group.rotation.y=-d*.53;
    const braid=shape(group,new T.CylinderGeometry(.081,.081,.34,8),basic(gold));
    return {rope,player,d,i,braid};
  });
  const landed={line:1,tension:0,t:0};
  const pulse=shape(group,new T.TorusGeometry(1.18,.038,6,48),basic(gold));
  pulse.rotation.x=Math.PI/2;
  const stamp=glyph(ice,"福","#a62921",.69,.69);
  stamp.rotation.y=Math.PI;
  stamp.position.z=-.903;
  return (s,t,book)=>{
    const hauling=s?.id==="river";
    group.visible=hauling || (!s && book.done.includes("river"));
    if (!group.visible) return;
    pulse.visible=hauling;
    for(const {player,rope,braid} of crew)player.group.visible=rope.visible=braid.visible=hauling;
    const {ice:point,ropes}=haulRig(hauling?s:landed);
    ice.position.set(0,point[2]-.18,-29-point[1]);
    if(!hauling)return;
    const together=Math.abs(iceWindow(s)-.61)<.19;
    pulse.material.color.set(together?gold:aqua);
    pulse.position.z=ice.position.z;
    pulse.position.y=.083;
    pulse.scale.setScalar(1.13+.57*iceWindow(s));
    for (const {rope,player,d,i,braid} of crew) {
      const [a,b]=ropes[i];
      start.set(a[0]+26,a[2]-.18,-29-a[1]);
      end.set(b[0]+26,b[2]-.18,-29-b[1]);
      rope.position.lerpVectors(start,end,.5);
      braid.position.lerpVectors(start,end,.24+.52*(s.tension || (t?iceWindow(s):.5)));
      rope.scale.y=start.distanceTo(end);
      rope.quaternion.setFromUnitVectors(up,end.sub(start).normalize());
      braid.quaternion.copy(rope.quaternion);
      rope.material.emissive.set(together?0xbe711b:0x361c08);
      braid.material.color.set(together?0xfff1a2:0xffb43e);
      player.group.position.set(1.95*d,0,-4.58-.59*s.line);
      player.pose(t,0,0,"pull");
    }
  };
}

function pearBowl(parent) {
  const group=place(parent,new T.Group(),-68,25.59,1.116);
  const k=kit();
  k.cylinder(0x356392,0,.095,0,.47,.31,.19,24);
  k.ring(ivory,0,.204,0,.466,.029,Math.PI/2);
  k.cylinder(0x99d2f2,0,.204,0,.456,.448,.011,24);
  const cup=k.join();group.add(cup);
  k.oval(0x51232b,0,0,0,.288,.264,.288);
  k.oval(0x51232b,0,.19,0,.209,.176,.209);
  k.cylinder(0x6f4829,.024,.377,0,.016,.022,.145,6,-.27);
  k.oval(0xa95b37,0,.22,.17,.047,.081,.022,.15);
  const fruit=place(group,k.join());
  const shells=Array.from({length:5},(_,i)=>{
    const piece=shape(fruit,new T.SphereGeometry(.335,9,11,i*tau/5,tau/5-.029),
      new T.MeshPhongMaterial({color:0xb5edff,emissive:0x315677,transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false}));
    return piece;
  });
  const tea=[0,1].map(i=>{
    k.cylinder(ivory,0,.14,0,.184,.145,.28,18);
    k.ring(gold,0,.272,0,.183,.016,Math.PI/2);
    k.cylinder(i?0x941526:0xbe7e38,0,.286,0,.167,.167,.01,18);
    k.ring(ivory,.19,.149,0,.092,.021);
    return place(group,k.join(),(i===0?-1:1)*.74,-.02,0);
  });
  return s=>{
    group.visible=s?.id==="house";
    if (!group.visible) return;
    fruit.position.set(0,.424+.38*(1-s.dip),0);
    for(const [i,p] of shells.entries()) {
      p.material.opacity=s.soak*.77;
      p.visible=s.soak>.02 && !s.cracks.includes(i);
      const r=.013;
      p.position.set(-Math.cos((i+.5)*tau/5)*r,.037,Math.sin((i+.5)*tau/5)*r);
      p.scale.y=1.1;
    }
    tea.forEach((o,i)=>{ o.visible=s.stage==="serve" || (s.done && s.drink===i); });
  };
}

function portraitTeam(camera,cast) {
  const team=[cast(0),cast(2)];
  team.forEach(c=>camera.add(c.group));
  return (s,t,aspect,clean)=>{
    const active=s?.id==="wheel" && s.portrait;
    const span=Math.tan(camera.fov*Math.PI/360);
    for(const [i,c] of team.entries()) {
      c.group.visible=!!active;
      if (!active) continue;
      const k=Math.min(span*.92,span*aspect*1.26);
      const centre=clean?.695:aspect<.85?.568:.554;
      c.group.position.set((i-.5)*.857*k,-span*1.44*(centre*2-1)-1.46*k,-1.44);
      c.group.scale.setScalar(k);
      c.group.rotation.set(0,(.5-i)*.46,0);
      c.pose(t,0,i===1?1:0);
    }
  };
}


// Six three-dimensional ice fronds grow in opposing pairs as each plinth
// lights. At the last chime the paper cut becomes the heart of the crystal.
function crown(parent) {
  const star=place(parent,new T.Group(),4,0,28.88);
  star.rotation.y=Math.PI/2;
  const k=kit();
  k.cylinder(0xffffff,0,1.83,0,.059,.092,3.47,6);
  for (const d of [-1,1]) {
    k.cylinder(0xffffff,d*.44,2.23,0,.07,.074,1.38,6,-d*Math.PI/4);
    k.cylinder(0xffffff,d*.32,1.42,0,.051,.067,.94,6,-d*Math.PI/4);
    k.oval(0xffffff,d*.935,2.72,0,.111);
  }
  k.part(new T.OctahedronGeometry(.21).scale(1,1.66,1),0xffffff,0,3.61,0);
  const piece=k.join(basic(aqua));
  const arms=Array.from({length:6},(_,i)=>{
    const o=i===0?piece:piece.clone();
    if (i) o.material=basic(aqua);
    o.rotation.z=-i*tau/6;
    star.add(o);
    return o;
  });
  const centre=shape(star,new T.OctahedronGeometry(.49),basic(ivory));
  const prints=[0,1,2].map(i=>{
    const form=sticker(star,i,2.15);
    form.position.z=.91;
    return form;
  });
  const wash=new T.Color(), white=new T.Color(0xfffbec);
  return (s,book,t,still)=>{
    const plinth=s?.id==="tree"?s:null;
    const active=plinth?.active ?? book.lamps;
    star.visible=active.length>0;
    if (!star.visible) return;
    const finale=s?.id==="finale"?s:null;
    const revealed=finale && finale.heard===6;
    const hue=finale?.tone ?? plinth?.tone ?? book.tone;
    const close=!!plinth && plinth.stage!=="align";
    star.scale.setScalar(finale?1.47:close?.93:.82);
    star.rotation.z=still?0:Math.sin(t*.51)*.102;
    centre.scale.setScalar(revealed?1.85:1);
    centre.rotation.y=t;
    for (const [i,arm] of arms.entries()) {
      const n=i%3;
      arm.visible=active.includes(n);
      const growth=close && n===plinth.seat && !still ? clamp((plinth.t-plinth.lift-.67)*2.3,0,1) : 1;
      const glow=finale && ((i===finale.heard || revealed) && !still) ?
        .5-.5*Math.cos(tau*(finale.t%showBeat)/showBeat) : 0;
      arm.scale.setScalar(Math.max(.001,growth)*(1+.23*glow));
      const begun=!finale || finale.heard>=i;
      arm.material.color.copy(wash.set(begun?tones[hue]:0x40779d)).lerp(white,.36*glow);
    }
    prints.forEach((o,i)=>{o.visible=!!revealed && i===finale.cut;});
  };
}

function fireworks(parent) {
  let previous=-1;
  const count=241;
  const rng=seeded(38);
  const geometry=new T.BufferGeometry();
  const data=new Float32Array(count*3);
  const ink=new Float32Array(count*3);
  const paths=Array.from({length:count},(_,i)=>{
    const color=new T.Color([0xff7455,0xffdc75,0xa2e5ff][i%3]);
    color.toArray(ink,i*3);
    return [rng()*tau,rng()*.64+.36,rng()];
  });
  geometry.setAttribute("position",new T.BufferAttribute(data,3));
  geometry.setAttribute("color",new T.BufferAttribute(ink,3));
  const sparks=place(parent,new T.Points(geometry,new T.PointsMaterial({
    vertexColors:true, size:.21,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  })));
  sparks.frustumCulled=false;
  return (s,still,fire)=>{
    const show=s?.id==="finale" && s.stage!=="choose";
    const age=show ? s.t%(showBeat*3) : s?.done ? s.t-s.finish:9;
    sparks.visible=(show || s?.id==="stage" && age<5.1) && !still;
    if (!sparks.visible) {previous=-1;return;}
    const beat=Math.floor(age/(show?showBeat:.67));
    if(beat!==previous&&beat<3)fire?.();
    previous=beat;
    for (let i=0;i<count;i++) {
      const group=i%3;
      const a=Math.max(0,age-(show?showBeat:.67)*group);
      const [phase,speed,depth]=paths[i];
      const r=(1-Math.exp(-a*2.83))*6.7*speed;
      data[3*i]=show ? -9-depth*5 : -82+(group-1)*12+Math.sin(phase)*r;
      data[3*i+1]=a>0 && a<3.3 ? (show?22:11)+Math.cos(phase)*r-.87*a*a+2*group:-8;
      data[3*i+2]=show ? 19*(group-1)+Math.sin(phase)*r : -42+depth*r*.51;
    }
    sparks.material.opacity=clamp((4.8-age)/2.2,0,.94);
    geometry.attributes.position.needsUpdate=true;
  };
}


function footprints(scene) {
  const pool=24;
  const geo=new T.CircleGeometry(1,10).rotateX(-Math.PI/2);
  const marks=new T.InstancedMesh(geo,new T.MeshBasicMaterial({
    color:0x385574,opacity:.31,transparent:true,depthWrite:false
  }),2*pool);
  marks.frustumCulled=false;
  const ring=new T.Mesh(new T.RingGeometry(.31,.39,36).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xf6b542,depthWrite:false}));
  scene.add(marks,ring);
  const step=new T.Object3D(), prints=[];
  let last=null, side=1;
  return (game,eye,t,clean)=>{
    const target=game.target;
    ring.visible=!!target && !clean;
    marks.visible=!clean && !game.round;
    if (target) {
      ring.position.set(target[0],.095,-target[1]);
      ring.scale.setScalar(game.options.still?1:1+.16*Math.sin(5*t));
    }
    if (!marks.visible) {last=null;return;}
    const dx=last?eye[0]-last[0]:0,dy=last?eye[1]-last[1]:0;
    const stride=Math.hypot(dx,dy);
    if (!last || stride>1.4) last=eye;
    else if (stride>.61) {
      side=-side;
      prints.push({x:eye[0]+side*.14*dy/stride,y:eye[1]-side*.14*dx/stride,
        yaw:-Math.atan2(dx,dy)-side*.1,at:t});
      last=eye;
    }
    while(prints.length>pool || prints[0]?.at<t-11)prints.shift();
    let n=0;
    for(const p of prints) {
      const amount=Math.min(1,(p.at+11-t)/3);
      for(const heel of [0,1]) {
        const z=heel?.122:-.036;
        step.position.set(p.x+Math.sin(p.yaw)*z,.084,-p.y+Math.cos(p.yaw)*z);
        step.rotation.y=p.yaw;
        step.scale.set(.072*amount,1,(heel?.051:.112)*amount);
        step.updateMatrix();
        marks.setMatrixAt(n++,step.matrix);
      }
    }
    marks.count=n;
    marks.instanceMatrix.needsUpdate=true;
  };
}

export function props(scene,camera,plan,cast) {
  scene.add(camera);
  const table=lamp(scene), align=sockets(scene,plan);
  const fish=hiddenSeal(scene), slid=sleighs(scene,cast), dance=iceDance(scene,cast);
  const top=spinningTop(scene), river=iceHaul(scene,cast), pear=pearBowl(scene);
  const portrait=portraitTeam(camera,cast), fire=fireworks(scene), bloom=crown(scene);
  const tracks=footprints(scene), stage=drums(scene);
  return function animate(game,t,clean,eye) {
    tracks(game,eye,t,clean);
    const s=game.round, still=game.options.still, time=still?0:t;
    const gift=s?.id==="gift"?s:game.book.gift;
    table.body.visible=!!gift && s?.id!=="house";
    if (gift) table.show(gift,time,still);
    else for(const pad of table.pads)pad.visible=false;
    align(time,s,game.book);
    fish(s,camera.aspect,game.book);
    slid(s,time);dance(s,time);top(s,still);river(s,time,game.book);pear(s);stage(s,still);
    portrait(s,time,camera.aspect,clean);fire(s,still,game.audio.firework);
    bloom(s,game.book,time,still);
  };
}
