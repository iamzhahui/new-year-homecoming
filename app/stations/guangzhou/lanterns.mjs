import * as T from "three";
import { clay, softDisc } from "./clay.mjs";
import { makePlant } from "./objects.mjs";
import { isLit, active, caseOf, flowerOrder, litBit, pairWords } from "./lamp.mjs";
import { drawScroll } from "./paper.mjs";
import { TRAIL } from "./navigation.mjs";
import { potStall, flowerStall, packetPos, slipPos, hunting, lampPos } from "./sights.mjs";

const gold=0xffbc4b,silk=0xdd2717;
const toWorld=([x,n,h])=>[x,h,-n];
function thread(f,at,l){
  const [x,y,z]=at;
  f.ball(gold,at,l*.091);
  f.ball(silk,[x,y-.18*l,z],l*.103);
  for(let j=-4;j<=4;j++)f.tube(j%2?0xff5926:silk,[x+j*l*.014,y-.269*l,z],[x+j*l*.031,y-l,z-.037*l],l*.016,l*.023,4);
}
export function tassel(grip){
  const f=clay();
  f.tube(0x834420,[-.08,-.146,-.058],[.346,.578,.188],.022);
  f.tube(gold,[.297,.493,.161],[.349,.581,.189],.03);
  f.tube(gold,[.317,.536,.181],[.317,.38,.181],.009);
  for(const angle of [0,Math.PI/2]){
    f.box(silk,[.317,.28,.181],[.18,.18,.05],[0,0,angle+.785]);
    f.box(gold,[.317,.28,.212],[.115,.115,.015],[0,0,angle]);
  }
  thread(f,[.317,.134,.181],.51);
  const knot=f.mesh(grip);
  knot.material.emissive.setHex(0x612704);
  return knot;
}

// The thin ribs and the pollen tubes stay visible when the paper goes dark.
// Local +Z faces down the street, toward a player entering from the east.
function buildLamp(parent){
  const group=new T.Group();parent.add(group);
  group.rotation.y=Math.PI/2;
  const petals=[],frame=clay();
  const glow=new T.Sprite(new T.SpriteMaterial({map:softDisc(96,2.2),color:0xff953e,
    blending:T.AdditiveBlending,transparent:true,opacity:.49,depthWrite:false}));
  group.add(glow);
  glow.position.z=.21;glow.scale.set(3.7,3.7,1);
  for(let k=0;k<5;k++){
    const f=clay();
    const joint=new T.Group();
    joint.rotation.z=-k*Math.PI*.4;
    group.add(joint);
    f.ball(0xd32b16,[0,.535,0],[.314,.43,.119],[0,0,0],18);
    f.ball(0xfe4b15,[0,.321,.042],[.177,.27,.087],[0,0,0],15);
    const ribs=clay();
    for(const sign of [-1,1]){
      ribs.arc(gold,Array.from({length:15},(_,i)=>{
        const a=i*Math.PI/14;
        return [sign*Math.sin(a)*.314,.535-Math.cos(a)*.43,.015];
      }),.014);
      ribs.arc(0xff8a33,[[0,.16,.095],[sign*.097,.32,.127],[sign*.112,.54,.131],
        [sign*.086,.79,.105],[0,.958,.038]],.008);
      for(const size of [.19,.265,.345]){
        const x=sign*(.39-size)*.57;
        ribs.tube(gold,[0,0,.145],[x,size,.178],.01,.008,5);
        ribs.ball(0xffde67,[x,size,.178],.027);
      }
    }
    ribs.mesh(joint).material.emissive.setHex(0x431900);
    petals.push(f.mesh(joint));
  }
  frame.ball(gold,[0,0,.15],[.167,.167,.086]);
  frame.ball(0xffef9e,[0,0,.237],.067);
  frame.arc(gold,[[-.334,-.824,.02],[0,-1.04,.02],[.334,-.824,.02]],.014);
  thread(frame,[0,-1.04,.02],.496);
  frame.mesh(group).material.emissive.setHex(0x71320a);
  const cord=new T.Mesh(new T.CylinderGeometry(.014,.014,1,6),new T.MeshLambertMaterial({color:0xa32613}));
  parent.add(cord);
  return {group,glow,petals,cord};
}

function redPacket(parent,i){
  const f=clay();
  const root=new T.Group();
  root.position.set(...toWorld(packetPos(i)));
  root.rotation.y=Math.PI/2;
  parent.add(root);
  f.box(i%2?0xaf1e1c:0xca2919,[0,0,0],[.56,.668,.041]);
  for(const s of [-1,1]){
    f.box(gold,[s*.261,0,.022],[.009,.626,.011]);
    f.box(gold,[0,s*.313,.022],[.533,.009,.011]);
    f.tube(gold,[s*.27,.26,.021],[0,.125,.021],.009);
  }
  for(let j=0;j<5;j++){
    const a=j*Math.PI*.4;
    f.ball(0xffbc50,[Math.sin(a)*.08,Math.cos(a)*.08,.039],[.043,.075,.016],[0,0,-a]);
  }
  f.ball(0xfff4cf,[0,0,.057],.044);
  const tie=clay();
  tie.tube(0x893721,[0,.3,0],[0,i<4?.885:.475,0],.009);
  tie.mesh(root);
  const back=f.mesh(root);
  const paper=document.createElement("canvas");
  paper.width=160;paper.height=192;
  const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.PlaneGeometry(.51,.61),new T.MeshBasicMaterial({map}));
  face.visible=false;
  face.position.z=.025;
  root.add(face);
  let last="";
  return (word,pair)=>{
    face.visible=!!word;back.visible=!word;
    const tag=word+":"+pair;
    if(!word||tag===last)return;
    last=tag;
    const c=paper.getContext("2d");
    c.fillStyle=pair?"#1a6355":"#ffedbd";c.fillRect(0,0,160,192);
    c.fillStyle=pair?"#fff1b4":"#9d291c";c.font='bold 71px "Songti SC",serif';
    c.textAlign="center";c.textBaseline="middle";
    [...word].forEach((ch,j)=>c.fillText(ch,80,58+80*j));
    map.needsUpdate=true;
  };
}

function paperStand(root) {
  const canvas=document.createElement("canvas");
  // The first draw happens before the save has been read. Allocate at
  // final resolution before Three can upload the default 300 × 150 canvas.
  canvas.width=384;canvas.height=1000;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const roll=new T.Group();roll.visible=false;root.add(roll);
  roll.rotation.y=Math.PI;
  roll.position.set(6.61,1.81,4.46);
  const paper=new T.Mesh(new T.PlaneGeometry(.57,1.47),new T.MeshBasicMaterial({map}));
  roll.add(paper);
  const mount=clay();
  for(const s of [-1,1]){
    mount.tube(0x692916,[-.34,s*.737,0],[.34,s*.737,0],.024);
    mount.tube(gold,[s*.325,-.737,0],[s*.365,-.737,0],.029);
    mount.tube(gold,[s*.325,.737,0],[s*.365,.737,0],.029);
    mount.tube(0xa32a17,[s*.29,.75,0],[s*.29,1.285,0],.012);
  }
  mount.mesh(roll);
  return (q,saved)=>{
    const inProgress=q?.stage==="words"||q?.stage==="stamp";
    const item=inProgress||q?.stage==="settle"||q?.stage==="light"||q?.stage==="lit"?caseOf(q):saved;
    roll.visible=!!item;
    if(!item)return;
    const printing=q?.stage==="words";
    drawScroll(canvas,item,printing?q.cursor:4,printing?false:q?.stage==="stamp"?"guide":true);
    map.needsUpdate=true;
  };
}

export function hangSlip(parent,id,i){
  const root=new T.Group();
  const [x,y,z]=toWorld(slipPos(id));
  root.position.set(x,y,z);parent.add(root);
  // A bamboo pick stands in the flower bed and a paper tag hangs from it.
  const dx=(-18-x)*.161,dz=-z*.161;
  const stand=clay();
  stand.tube(0x9a5d23,[dx,-1.18,dz],[dx,.59,dz],.028);
  stand.tube(gold,[dx,.53,dz],[0,.53,0],.022);
  stand.tube(gold,[0,.53,0],[0,.291,0],.01);
  stand.mesh(root);
  const f=clay();
  const colors=[0xff938c,0xffb122,0xdc371b];
  for(let j=0;j<5;j++){
    const a=j*Math.PI*.4;
    f.ball(colors[i],[Math.cos(a)*.142,Math.sin(a)*.142,0],[.15,.107,.056],[0,0,a]);
  }
  f.ball(0xffdb78,[0,0,.04],.097);
  thread(f,[0,-.258,0],.313);
  const bloom=f.mesh(root);
  bloom.rotation.y=Math.atan2(x+18,z);
  bloom.material.emissive.setHex([0x763b43,0x774500,0x761605][i]);
  return {root,bloom};
}

export function marketProps(scene,dispose){
  const root=new T.Group();scene.add(root);
  const lamp=buildLamp(root);
  const slips=TRAIL.map(({id},i)=>hangSlip(root,id,i));
  const packets=Array.from({length:8},(_,i)=>redPacket(root,i));
  const scroll=paperStand(root);
  function place(item,at,size,rotation){
    const p=makePlant(item,root);
    p.position.set(...toWorld(at));p.scale.setScalar(size);
    p.rotation.y=rotation;
    return p;
  }
  for(let i=0;i<3;i++){
    place({kind:"tree",pot:i,leaf:0,fruit:2},potStall(i),.814,0);
    place({kind:"flowers",stems:[i,i,i],vase:[2,0,1][i],pattern:1},flowerStall(i),.861,Math.PI);
  }
  for(const k of [-1,1])place({kind:"flowers",stems:k<0?[5,0,4]:[3,1,2],vase:k<0?0:2,pattern:0},
    [-22.42,-16+k*1.08,.849],.689,Math.PI/2);
  let flowers,lastBouquet="",last="",celebrate=-1,wasPlaying=false,solving=false;
  const lights=Array.from({length:30},(_,i)=>{
    const dot=new T.Mesh(new T.OctahedronGeometry(.021+i%5*.005),new T.MeshBasicMaterial({
      color:i%3?0xffcf68:0xff6338,transparent:true,depthWrite:false,
    }));
    root.add(dot);dot.visible=false;return dot;
  });
  function paint(game,house){
    const q=game.lamp;
    const playing=active(q),site=playing?q.stage:null;
    const inRoom=house===game.home||house==null;
    const key=JSON.stringify([q,game.trail,game.petals,game.paper,inRoom]);
    if(key===last)return;
    last=key;
    if(wasPlaying&&q.stage==="lit")celebrate=performance.now();
    wasPlaying=site==="light";
    solving=wasPlaying&&inRoom;
    const visible=solving||isLit(q)&&inRoom;
    lamp.group.visible=lamp.cord.visible=visible;
    if(visible)lamp.petals.forEach((petal,i)=>{
      const on=!solving||litBit(q.lights,i);
      petal.material.color.setHex(on?0xffffff:0x522e33);
      petal.material.emissive.setHex(on?0xf04c0d:0x130605);
    });
    for(const [i,update] of packets.entries()){
      const paired=site==="pairs"&&litBit(q.found,q.deck[i]);
      const word=site==="pairs"&&(paired||q.flips.includes(i))?pairWords[q.deck[i]].split("|")[0]:null;
      if(site!=="rub")update(word,paired);
    }
    scroll(playing||q.stage==="lit"?q:null,game.paper);
    for(const [i,{id}] of TRAIL.entries()){
      slips[i].root.visible=site==="hunt"?hunting(q,id):!playing&&game.trail&&!game.petals.includes(id);
    }
    const stems=site==="stems"?flowerOrder(q).map((n,i)=>i<q.cursor?n:null):
      site==="glaze"||isLit(q)?flowerOrder(q):[0,1,2];
    if(lastBouquet!==stems.join(".")){
      if(flowers){flowers.removeFromParent();dispose(flowers);}
      lastBouquet=stems.join(".");
      flowers=place({kind:"flowers",stems,vase:1,pattern:2},[-22.42,-16,.849],.948,Math.PI/2);
    }
  }
  function tick(now,still){
    for(const [i,{root:tag,bloom}] of slips.entries())if(tag.visible){
      // The string stays pinned to the bamboo when the visitor looks up.
      bloom.rotation.z=still?0:.055*Math.sin(now*.002+i*2);
    }
    const elapsed=celebrate<0||still?9:Math.max(0,(now-celebrate)*.001);
    const t=solving?0:Math.max(0,Math.min(1,(elapsed-1.1)/1.48));
    const k=t*t*(3-2*t);
    if(lamp.group.visible){
      const [x,y,z]=toWorld(lampPos),s=1-.48*k;
      const anchor=y+.646*k;
      lamp.group.position.set(x-.44*k,anchor,z-1.53*k);
      lamp.group.scale.setScalar(s);
      const height=4.20-(anchor+.926*s);
      lamp.cord.position.copy(lamp.group.position);lamp.cord.position.y=4.20-height*.5;
      lamp.cord.scale.y=height;
      lamp.glow.material.opacity=(solving?.16:.58)+(still?0:.045*Math.sin(now*.0023));
      lamp.glow.material.color.setHex(solving?0xea6926:0xffa236);
    }
    lights.forEach((dot,i)=>{
      const v=(elapsed-i%4*.111)/2.4;
      dot.visible=lamp.group.visible&&!solving&&v>0&&v<1;
      if(!dot.visible)return;
      const a=i*2.4+v*.86,r=v*(1.95+i%5*.42);
      dot.position.set(-45.57+v*(i%3-.62),2.35+Math.sin(a)*r-v*v*.49,r*Math.cos(a));
      dot.material.opacity=1-v*v;
      dot.rotation.x=v*7;
    });
  }
  return {paint,tick};
}
