import { useEffect, useRef } from "react";
import { drawHead, drawMark, drawLantern, neighbours, paint, townsfolk } from "./paint.mjs";
import { dyes } from "./errand.mjs";

const gold="#ffcf71", ink="#572719", red="#b42e1f", cream="#fff1cf";
const hex = n => "#"+n.toString(16).padStart(6,"0");
function tint(c, bright, shade, edge=shade) {
  const g=c.createRadialGradient(-24,-28,5,0,0,84);
  g.addColorStop(0,bright);g.addColorStop(.82,shade);g.addColorStop(1,edge);
  return g;
}
function face(c,place) {
  const index = townsfolk[place];
  const { coat, cap, bun, hair, skin } = neighbours[index];
  const { shape, oval, mirror } = paint(c);
  oval(0,0,98,98,"#f3c476");
  c.beginPath(); c.arc(0,0,96,0,Math.PI*2); c.clip();
  if (bun) oval(4,-72,32,29,hair);
  oval(0,-5,66,72,hair);oval(0,92,79,38,hex(coat));
  shape("M-42 63 Q-25 82 0 91 Q25 82 42 63",null,gold,5);
  mirror(()=>{ oval(61,5,11,15,skin); if (bun) oval(64,20,5,5,"#fffabe"); });
  c.save();
  c.scale(.606,.682);c.beginPath();c.ellipse(0,0,100,100,0,0,Math.PI*2);c.clip();
  drawHead(c,index,false);
  c.restore();
  if (cap) {
    shape("M-66 -25Q-66 -80 0 -80Q66 -80 66 -25Q0 -45 -66 -25",hex(cap),ink,2);
    shape("M-65 -27Q0 -43 65 -27",null,gold,7);
    oval(0,-79,9,6,red);
  } else {
    c.save(); c.translate(-43,-56); c.scale(.87,.87);
    drawMark(c,0,"#e42b24",gold); c.restore();
  }
}

function fruit(c,kind) {
  const { oval, shape }=paint(c);
  const apple=kind==="apple", pear=kind==="pear";
  const hue=apple ? ["#ff9670","#cc2a21","#8a2a1a"] : pear ? ["#fff6b4","#f0c05d","#bf6432"] : ["#ffde64","#fa8611","#c04b12"];
  const body = pear ? "M0 -61 C42 -60 17 -38 52 -8 C126 80 -105 110 -62 0 C-43 -31 -24 -69 0 -61Z" :
    apple ? "M0 -43 C84 -97 101 26 43 63 Q17 78 0 65 Q-32 79 -51 51 C-98 -19 -55 -81 0 -43Z" :
    "M0 -42C100 -59 100 65 11 70C-82 77 -112 -48 0 -42Z";
  shape(body,tint(c,...hue),hue[2],3);
  shape("M-13 -35Q1 -25 12 -36 M0 -31Q-2 -61 16 -76",null,ink,5);
  shape("M3 -48Q15 -99 75 -72 Q55 -44 3 -48Z","#29613d","#21432e",3);
  shape("M2 -48Q21 -65 56 -69",null,"#9eae4a",3);
  shape("M-54 4Q-52 -15 -32 -21",null,"#fff4c58c",7);
  if (!apple) for (let i=0;i<45;i++) {
    const f=i*2.4, r=51*Math.sqrt(i/45);
    oval(Math.cos(f)*r,14+Math.sin(f)*r*.82,1.73,1.3,i%3?"#ad481247":"#fff8c9a3");
  }
}

function basket(c) {
  const { oval, shape }=paint(c);
  shape("M-77 18C-80 -121 80 -121 77 18",null,"#8f2b19",13);
  shape("M-77 18C-80 -121 80 -121 77 18",null,gold,3);
  oval(0,16,85,26,"#8b4821");
  for (const side of [-1,1]) {
    c.save();c.translate(side*32,-6);c.rotate(.22*side);c.scale(.52,.52);fruit(c,"mandarin");c.restore();
  }
  shape("M-83 17Q0 46 83 17L66 73Q2 92 -65 73Z","#ac3120",ink,3);
  for (let n=0;n<3;n++) shape("M-"+(82-n*6)+" "+(22+n*21)+"q"+(82-n*6)+" 25 "+(164-12*n)+" 0",null,gold,4);
  c.save();c.translate(0,55); c.scale(.8,.8);oval(0,0,30,30,cream);drawMark(c,0);c.restore();
}

function peach(c,id,wood=false) {
  const { shape, oval }=paint(c);
  const path="M0 -79C-17 -50 -84 -37 -82 13C-79 84 -19 84 0 69C22 84 81 84 82 13C84 -37 17 -50 0 -79Z";
  if (wood) {
    shape("M-63 -79 Q0 -100 63 -79L76 59Q64 74 17 77L13 97H-13L-17 77Q-64 74 -76 59Z","#91451e",ink,4);
    c.scale(.78,.78);
  }
  c.save(); c.translate(0,8); shape(path,wood?"#622a14":"#b84637",ink,2);c.restore();
  shape(path,wood?"#e7a461":tint(c,"#ffdecb","#f58f97","#bf414a"),wood?ink:"#a0433b",3);
  c.scale(.91,.91); shape(path,null,wood?"#874529":"#ffe0c6",4);
  c.scale(.92,.92);c.setLineDash([1,6]);shape(path,null,wood?ink:"#cb5860",3.8);c.setLineDash([]);
  if (id===undefined) return;
  for (let i=0;i<8;i++) {
    const f=(i+1)*Math.PI/5+.3;
    oval(48*Math.cos(f),6+48*Math.sin(f),7,3.3,wood?"#7b2e1d":"#d4595b",f);
  }
  c.scale(1.48,1.48); c.translate(0,3);
  drawMark(c,id,wood?"#702b18":"#b73846",wood?"#ffd78c":"#ffd5bd");
}

function filling(c,id) {
  const { oval, shape }=paint(c);
  if (id===0) {
    shape("M-45 17Q-12 41 -22 76Q3 87 21 66L16 0Z","#f4d49f",ink,4);
    oval(0,-6,85,63,"#ba6c41",-.208);
    oval(0,-16,82,55,"#6b3525",-.23);
    shape("M-60 -34Q-37 -44 -14 -52M-46 -43L22 14M41 -50L-34 14M-4 25L54 -23",null,"#ffdfaf",8);
  } else if (id===1) {
    for (const d of [-1,1]) {
      c.save();c.translate(35*d,-7*d);c.rotate(.52);
      shape("M-23 1C-74 -109 53 -100 22 -12C67 84 -66 108 -23 1Z","#e6ad62","#843f1a",4);
      shape("M-12 -61Q19 30 -21 56 M5 -60Q32 -16 6 69 M-30 -38L18 -56 M-23 31L21 16 M-16 49L22 36",null,"#ab5b23",4);
      c.restore();
    }
  } else if (id===2) {
    for (const d of [-1,1]) {
      c.save();c.translate(d*20,d*26);c.scale(d,d);c.rotate(-.7);
      shape("M-53 15C-91 -87 71 -93 50 -10Q37 29 9 1C27 -33 -43 -32 -35 10L-22 43L-61 30Z","#ee7031","#ac361c",4);
      shape("M-60 3L-34 -2M-59 -25L-33 -12M-34 -52L-18 -22M-6 -59L-4 -26M27 -51L14 -23",null,"#ffcb8b",5);c.restore();
    }
  } else {
    c.rotate(.6);
    for (const s of [-1,1]) {
      oval(31*s,0,25,82,"#8d2118");oval(32*s,-6,21,76,"#be3e28");
      for (let j=-3;j<=3;j++) oval(31*s+10*Math.sin(j*2),19*j,6,5,"#ffc58f");
    }
  }
}

function rice(c, pair) {
  const { oval }=paint(c);
  oval(0,0,99,99,"#c78842");
  // Spiral packing keeps the grains irregular without a flicker on re-render.
  for (let i=0;i<281;i++) {
    const a=i*2.4,r=Math.sqrt(i)*5.57;
    const x=r*Math.sin(a), y=r*Math.cos(a);
    const tilt=Math.cos(i*4.7)*1.68;
    oval(x,y+2,4.7,8.8,"#99582c",tilt);
    oval(x,y,4.7,8.6,["#fcd38a","#ffe6a7","#ecc179","#ffd98f"][i%4],tilt);
    oval(x-1,y-1,2,5,"#ffebc27a",tilt);
  }
  for (let i=0;i<20;i++) {
    const a=2.4*i,r=Math.sqrt(i)*18;
    c.save();
    c.translate(Math.sin(a)*r,Math.cos(a)*r);
    c.rotate(a);c.scale(.142,.142);
    filling(c,i%2?pair%4:Math.floor(pair/4));
    c.restore();
  }
}
function drink(c,n) {
  const { shape, oval }=paint(c);
  const blue="#2d575f";
  oval(0,59,43,13,blue);
  shape("M-89 -23Q-77 71 0 61Q77 71 89 -23Z","#fff4de",blue,4);
  oval(0,-25,89,38,blue);oval(0,-25,85,33,cream);
  oval(0,-20,78,26,"#e0c9a0");
  if (n) {
    oval(0,-6-6*n,60+6*n,17+3*n,["","#ffbf54","#db7523","#ac491b"][n]);
    oval(-25,-8-6*n,18,4,"#ffde88",-.17);
  }
  shape("M-77 8Q0 47 77 8",null,blue,4);
  c.translate(0,42);c.scale(.57,.55);drawMark(c,0,blue);
}
function tile(c,kind,id) {
  const { shape, oval }=paint(c);
  if(kind==="rice") return rice(c,id);
  if(kind==="face") return face(c,id);
  if(kind==="basket") return basket(c);
  if(kind==="cake"||kind==="mould") return peach(c,id,kind==="mould");
  if(kind==="ingredient") return filling(c,id);
  if(kind==="cup") return drink(c,id);
  if(kind==="band") {
    shape("M-62 -35L88 -54L68 -14L89 18L-37 47Z",dyes[id],ink,3);
    shape("M-48 -24L75 -40M-45 35L75 6",null,gold,3);
    oval(-57,2,34,48,dyes[id]);oval(-50,2,25,40,ink);oval(-47,1,19,34,gold);
    return;
  }
  if (kind==="lantern") {
    c.scale(3.3,3.3);drawLantern(c,Math.floor(id/3),id%3);return;
  }
  if (kind==="mark") {
    c.scale(3.54,3.54);drawMark(c,id);return;
  }
  if (kind==="drum") {
    shape("M-80 -24Q-94 10 -70 52Q0 87 70 52Q94 10 80 -24Z",red,ink,4);
    shape("M-73 43Q0 80 73 43",null,gold,5);
    oval(0,-21,83,42,ink); oval(0,-21,78,38,"#ffe2a0");
    oval(0,-21,56,27,"#e9a447");oval(0,-21,52,24,cream);
    for (let j=-3;j<=3;j++) oval(j*21,33-1.53*j*j,4,4,gold);
    c.scale(.78,.76);c.translate(0,-27);drawMark(c,0);return;
  }
  if (kind==="pair") {
    for (const side of [-1,1]) {
      c.save();c.translate(side*42,-side*6);c.scale(.67,.67);c.rotate(side*.2);
      fruit(c,"mandarin");c.restore();
    }
    return;
  }
  if (kind==="clack" || kind==="ribbon") {
    for(const side of [-1,1]) {
      c.save();c.rotate(side*.746);c.translate(0,7);
      shape("M-11 -83H11V81H-11Z","#e9a95d",ink,4);
      shape("M-11 -73H11M-11 29H11M-11 41H11M-11 53H11M-11 65H11",null,red,8);
      c.restore();
      if (kind==="ribbon") {
        c.save();c.scale(side,1);
        shape("M54 57 Q32 41 14 64 L14 77 Q27 62 54 57 Q77 45 85 69 L89 51 Q74 30 54 57Z","#df3220",ink,3);
        oval(54,57,8,8,gold);
        c.restore();
      }
    }
    return;
  }
  fruit(c,kind);
}

export function Goods({ kind, id, className="" }) {
  const ref=useRef(null);
  useEffect(()=>{
    const c=ref.current.getContext("2d");
    c.save();c.clearRect(0,0,256,256);
    c.translate(128,128);c.scale(1.28,1.28);
    tile(c,kind,id);
    c.restore();
  },[kind,id]);
  return <canvas className={"cy-goods " + className} width={256} height={256} ref={ref} aria-hidden="true"/>;
}
