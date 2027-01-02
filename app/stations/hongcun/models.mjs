import * as T from "three";
import { canvasMap } from "./matter.mjs";
import { pigments, sampleLamp } from "./pigments.mjs";

const ball=new T.SphereGeometry(1,14,9).toNonIndexed();
const box=new T.BoxGeometry().toNonIndexed();
const cylinder=new T.CylinderGeometry(1,1,1,12).toNonIndexed();
const ring=new T.TorusGeometry(1,.07,5,24).toNonIndexed();

// Bake a collection of pieces into one mesh per joint, so a whole outfit
// takes a handful of draws instead of a draw per button, ear and sleeve.
export function sculpt(design,luminous=false) {
  const points=[],normals=[],colors=[];
  const object=new T.Object3D(),normalMatrix=new T.Matrix3(),p=new T.Vector3();
  function add(shape,color,x,y,z,w,h,d,rz=0,ry=0,rx=0) {
    object.position.set(x,y,z);
    object.rotation.set(rx,ry,rz);
    object.scale.set(w,h,d);
    object.updateMatrix();
    normalMatrix.getNormalMatrix(object.matrix);
    const shade=new T.Color(color);
    const {position,normal}=shape.attributes;
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(object.matrix);
      points.push(p.x,p.y,p.z);
      p.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix);
      normals.push(p.x,p.y,p.z);
      colors.push(shade.r,shade.g,shade.b);
    }
  }
  design({orb:(...a)=>add(ball,...a),block:(...a)=>add(box,...a),
    rod:(...a)=>add(cylinder,...a),hoop:(...a)=>add(ring,...a)});
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  const mat=luminous?new T.MeshBasicMaterial({vertexColors:true}):
    new T.MeshLambertMaterial({vertexColors:true});
  const part=new T.Mesh(g,mat);
  part.castShadow=!luminous;
  part.receiveShadow=!luminous;
  return part;
}

export function disposeGroup(root){
  const resources=new Set();
  root.traverse(o=>{
    if(o.geometry) resources.add(o.geometry);
    if(o.isInstancedMesh) resources.add(o);
    for(const mat of [o.material].flat()) if(mat) {
      resources.add(mat);
      for(const v of Object.values(mat)) if(v?.isTexture) resources.add(v);
    }
  });
  resources.forEach(o=>o.dispose());
  root.removeFromParent();
}

const coats=[0xc0392c,0x266561,0x455484,0xb96427,0x703f47,0x344257];
const gold=0xf9c86d, skin=0xf2b588,ink=0x241c20;
export function person(variant=0) {
  const coat=coats[variant%coats.length], trim=variant%3===1?0xe58a40:0xf6e3be;
  const body=new T.Group();
  const head=sculpt(({orb,rod,hoop})=>{
    orb(skin,0,0,.024,.239,.268,.215);
    for(const sign of [-1,1]){
      orb(skin,sign*.23,-.018,0,.045,.068,.051);
      orb(ink,sign*.086,.001,.228,.019,.032,.014);
      orb(0xffffff,sign*.084,.012,.24,.006,.008,.004);
      orb(0xea896d,sign*.13,-.065,.20,.042,.021,.012);
      orb(ink,sign*.085,.067,.211,.041,.009,.012,sign*.033);
    }
    for(const sign of [-1,1]){
      orb(0x943325,sign*.019,-.103,.218,.025,.007,.01,sign*.36);
    }
    orb(0xf3ac78,0,-.047,.237,.022,.022,.017);
    orb(ink,0,.058,-.066,.262,.257,.231);
    // Continuous crown bridges the rear hair and fringe without covering the face.
    orb(ink,0,.185,.015,.242,.122,.218);
    orb(ink,-.088,.147,.166,.151,.069,.075,.35);
    orb(ink,.136,.12,.14,.111,.067,.071,-.57);
    if(variant%3===1){
      orb(ink,0,.248,-.086,.143,.148,.143);
      orb(coat,0,.226,-.118,.19,.048,.19);
      orb(0xe26e50,.215,.144,-.023,.06,.06,.061);
    }else{
      orb(coat,0,.194,-.022,.268,.183,.261);
      rod(trim,0,.16,-.016,.269,.079,.253);
      orb(gold,0,.37,-.017,.057,.048,.057);
      hoop(gold,0,.219,.237,.042,.042,.039);
    }
  });
  head.position.y=1.44;
  const torso=sculpt(({orb,rod,block})=>{
    orb(coat,0,.94,0,.267,.394,.202);
    rod(coat,0,.796,0,.26,.232,.198);
    rod(trim,0,.68,0,.267,.052,.201);
    rod(0x532b23,0,.866,0,.269,.057,.204);
    block(gold,0,.86,.212,.093,.058,.022);
    block(trim,.067,1.038,.196,.018,.297,.018);
    for(let i=0;i<3;i++) block(gold,.067,.954+i*.075,.207,.075,.021,.016);
    rod(trim,0,1.215,0,.238,.139,.225);
    block(trim,.11,1.087,-.197,.135,.358,.054,.27);
    block(trim,-.05,1.11,-.218,.122,.307,.047,-.19);
    if(!variant) {
      orb(0x7a4026,0,.936,-.204,.207,.188,.112);
      orb(0xca793e,0,1.022,-.249,.199,.094,.083);
      block(gold,0,.963,-.328,.046,.054,.016);
    }
  });
  body.add(head,torso);
  const legs=[],arms=[];
  for(const s of [-1,1]) {
    const leg=sculpt(({rod,orb})=>{
      rod(0x303544,0,-.252,0,.099,.51,.111);
      rod(0xefe0bd,0,-.476,0,.099,.058,.101);
      orb(ink,0,-.57,.04,.104,.102,.157);
      orb(0x5c4c38,0,-.639,.04,.11,.036,.162);
    });
    leg.position.set(.122*s,.677,0);
    const arm=sculpt(({orb,rod})=>{
      orb(coat,0,-.223,0,.118,.301,.123);
      rod(trim,0,-.448,0,.108,.083,.111);
      orb(skin,0,-.526,.014,.084,.105,.088);
    });
    arm.position.set(s*.233,1.142,0);
    arm.rotation.z=s*.17;
    legs.push(leg);arms.push(arm);body.add(leg,arm);
  }
  const hand=new T.Group();
  hand.position.set(.36,.99,.42);
  body.add(hand);
  let held, signature;
  function carry(lamp) {
    const id=JSON.stringify(lamp);
    if(id===signature)return;
    signature=id;
    if(held) disposeGroup(held);
    held=lamp?fish(lamp,true):null;
    if(held) hand.add(held);
  }
  function pose(time,walking,still=false,wave=false,raise=0,metres=null) {
    const step=walking&&!still?Math.sin(metres===null?time*8.8:metres*3.65):0;
    head.rotation.y=still?0:Math.sin(time*1.65)*.13;
    torso.position.y=Math.abs(step)*.048;
    head.position.y=1.44+torso.position.y;
    legs[0].rotation.x=.57*step;
    legs[1].rotation.x=-.57*step;
    arms[0].rotation.x=wave?-2.36:-.47*step;
    arms[0].rotation.z=wave?-.44+(still?0:Math.sin(time*6)*.19):-.17;
    arms[1].rotation.z=.17;
    arms[1].rotation.x=held?-1.22-1.13*raise:.47*step;
    if(held) {
      hand.position.set(.36+.06*raise,.99+.556*raise,.42-.094*raise);
      held.position.y=still?0:Math.sin(time*2.1)*.045+Math.abs(step)*.055;
      held.rotation.z=still?0:Math.sin(time*2.1)*.055;
      held.getObjectByName("tail").rotation.y=still?0:Math.sin(time*4)*.36;
    }
  }
  function faceLamp(alongLane,dt=1) {
    if(held)held.rotation.y+=((alongLane?-1.20:0)-held.rotation.y)*(1-Math.exp(-dt*7));
  }
  function bow([join,lean],handsFree=false,gap=1.6){
    hand.visible=!handsFree&&join<.12;
    if(handsFree)arms[1].rotation.x=0;
    head.rotation.x=lean*.64;
    head.position.z=.34*lean;
    head.position.y-=lean*.14;
    torso.rotation.x=lean*.35;
    torso.position.z=-.23*lean;
    arms.forEach((a,i)=>{
      a.rotation.order="ZXY";
      a.rotation.x+=(-1.13-a.rotation.x)*join;
      a.rotation.z+=((i?-.92:.92)-a.rotation.z)*join;
      a.position.z=.075*lean-join*Math.max(0,1.19-gap)*.5;
    });
  }
  return {body,carry,pose,faceLamp,bow};
}

function tailFin(color,accent,long) {
  const outline=new T.Shape();
  const length=long?.61:.43;
  outline.moveTo(.03,0);
  outline.bezierCurveTo(-.09,.1,-length*.84,.38,-length,.34);
  outline.quadraticCurveTo(-length*.9,.07,-length*.55,0);
  outline.quadraticCurveTo(-length*.94,-.13,-length,-.34);
  outline.bezierCurveTo(-length*.6,-.34,-.14,-.1,.03,0);
  const g=new T.ExtrudeGeometry(outline,{depth:.05,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:7});
  g.translate(0,0,-.025);
  const tail=new T.Mesh(g,new T.MeshBasicMaterial({color}));
  const ribs=sculpt(({block})=>{
    for(const s of [-1,1]) for(const side of [-1,1]) for(let i=0;i<3;i++){
      block(accent,-length*.44,s*(.072+.037*i),side*.04,length*(.61+i*.093),.014,.008,-s*(.32+.148*i));
    }
  },true);
  tail.add(ribs);
  tail.name="tail";
  return tail;
}

export function fish(lamp=sampleLamp,withPole=false) {
  const root=new T.Group(), head=lamp.tone, long=lamp.shape===1;
  const ink=pigments[head],h=long?.276:.34;
  const map=canvasMap(512,(ctx,n)=>{
    const paper=ctx.createLinearGradient(0,0,0,n);
    paper.addColorStop(0,ink.dark);
    paper.addColorStop(.21,ink.color);
    paper.addColorStop(.51,ink.light);
    paper.addColorStop(.83,"#ffe697");
    paper.addColorStop(1,ink.color);
    ctx.fillStyle=paper;
    ctx.fillRect(0,0,n,n);
    for(let side=0;side<2;side++) {
      ctx.save();
      ctx.translate(side?n:0,0);
      ctx.scale(side?-1:1,1);
      for(let i=0;i<4;i++){
        const p=pigments[lamp.scales[i]];
        const x=62+i*35;
        ctx.lineWidth=4;
        ctx.strokeStyle="#ffe3a0";
        ctx.fillStyle=p.color;
        for(let j=0;j<7;j++){
          const y=76+j*54+(i%2)*27;
          ctx.beginPath();
          ctx.arc(x,y,24,.5*Math.PI,1.5*Math.PI);
          ctx.quadraticCurveTo(x+48,y,x,y+24);
          ctx.fill();ctx.stroke();
          ctx.beginPath();ctx.arc(x,y,15,Math.PI/2,Math.PI*1.5);ctx.stroke();
        }
      }
      ctx.restore();
    }
  });
  const shell=new T.Mesh(new T.SphereGeometry(1,32,24),new T.MeshBasicMaterial({map}));
  shell.scale.set(.55,h,.246);
  const detail=sculpt(({rod,orb,hoop,block})=>{
    for(let i=-2;i<=2;i++){
      const r=Math.sqrt(1-(i*.175/.55)**2);
      hoop(0xf8b24e,i*.175,0,0,.245*r,h*r,.147,0,Math.PI/2);
    }
    orb(ink.light,.39,0,0,.255,h*.78,.231);
    for(const s of [-1,1]){
      orb(ink.color,.42,.055,s*.186,.121,.124,.069);
      orb(0xffefbe,.44,.059,s*.218,.096,.097,.053);
      orb(0x262323,.451,.057,s*.252,.061,.066,.031);
      orb(0xffffff,.473,.081,s*.278,.019,.022,.012);
      orb(ink.color,.17,-.09,s*.246,.157,.058,.05,.42);
      for(let j=0;j<3;j++)block(0xffcc60,.14,-.092+.024*j,s*.293,.22,.009,.009,.42);
    }
    hoop(ink.color,.631,-.022,0,.128,.086,.139,0,Math.PI/2);
    orb(ink.color,-.076,h*.94,0,.246,.092,.045,-.18);
    for(let j=0;j<4;j++)block(0xffd86b,-.23+.075*j,h+.014,.005,.012,.088,.097,-.33);
    if(withPole) {
      rod(0x885332,0,-.881,0,.019,1.24,.019);
      rod(gold,0,-.437,0,.033,.06,.033);
    }
    rod(gold,-.24,-h-.047,0,.008,.232,.008);
    if(lamp.ribbon===2){
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        orb(gold,-.24+.053*Math.sin(a),-h-.08+.053*Math.cos(a),0,.024,.065,.027,-a);
        orb(0xffefae,-.24+.04*Math.sin(a),-h-.08+.04*Math.cos(a),0,.013,.053,.029,-a);
      }
      for(const sign of [-1,1]){
        rod(gold,-.24+sign*.046,-h-.256,0,.012,.185,.012,sign*.19);
        orb(0xffe698,-.24+sign*.065,-h-.35,0,.023,.032,.021);
      }
    }else if(lamp.ribbon){
      for(const s of [-1,1]){
        hoop(0xffdf89,-.24+s*.063,-h-.08,0,.068,.068,.07);
        orb(0xffdf89,-.24+s*.063,-h-.08,0,.015,.015,.02);
      }
      orb(0xc73519,-.24,-h-.146,0,.036,.051,.035);
    }
    rod(0xd33b1e,-.24,-h-.22,0,.029,.24,.026);
    orb(gold,-.24,-h-.159,0,.045,.044,.045);
  },true);
  const tail=tailFin(ink.color,0xffce71,long);
  tail.position.x=-.47;
  const light=new T.Group();
  light.add(shell,detail,tail);
  light.position.y=withPole?1.03:0;
  light.rotation.y=withPole?-.34:0;
  root.add(light);
  return root;
}
