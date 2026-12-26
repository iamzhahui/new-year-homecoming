import { scenes } from "./festival.mjs";

export const footlights=[79,200,321];
const palette=[
  ["#852625","#f99147","#ffedaf","#7f1c25","#ffd359"],
  ["#193e63","#63909e","#ffefd1","#214159","#fbad46"],
  ["#a75124","#f5be67","#fff5be","#753626","#d52d1f"]
];
const red="#b22a1c",tar="#2e1921",paper="#ffedac",gold="#ffbf52";
const tau=Math.PI*2;
function oval(c,x,y,w,h,tint,rot=0) {
  c.beginPath();c.ellipse(x,y,w,h,rot,0,tau);c.fillStyle=tint;c.fill();
}
function path(c,d,fill,edge,w=3){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p);}
}
function lamp(c,x,y,r,lit){
  c.save();c.translate(x,y);c.scale(r/20,r/20);
  if(lit){
    const glow=c.createRadialGradient(0,0,12,0,0,50);
    glow.addColorStop(0,"#ffdc67b9");glow.addColorStop(1,"#ff9e2800");
    oval(c,0,0,50,50,glow);
  }
  c.fillStyle=lit?"#ffa735":"#603132";c.fillRect(-9,-26,18,52);
  path(c,"M0 24L0 39",null,lit?red:tar,4);
  oval(c,0,0,21,22,lit?red:"#663841");
  oval(c,0,0,13,22,lit?"#fb6126":"#844036");
  oval(c,0,0,5,22,lit?"#ffde6a":"#b87951");
  for(const s of [-1,1])oval(c,0,s*20,12,2.5,lit?gold:tar);
  c.restore();
}
function roofs(c,x,y,w,hue){
  c.save();c.translate(x,y);c.scale(w/100,w/100);
  c.fillStyle=hue;c.fillRect(-39,-5,78,40);
  c.fillStyle=gold;for(let i=-2;i<=2;i++)c.fillRect(13*i-4,7,8,18);
  path(c,"M-54 -18 Q-42 -7 -29 -24 L29 -24 Q42 -7 54 -18 L44 -3 H-44 Z",hue,hue,3);
  path(c,"M-48 -16 Q-41 -11 -27 -23 H27 Q41 -11 48 -16",null,paper,2);
  c.restore();
}
function puppet(c,x,y,angle,kind=0) {
  c.save();c.translate(x,y);c.scale(.88,.88);
  // Two pivot rods and pinned, separately articulated limbs, painted like translucent hide.
  path(c,"M-8 -62L-18 130 M44 -68L75 123",null,"#573422a1",2);
  for(const s of [-1,1]){
    c.save();c.translate(s*8,-36);c.rotate(s*.56*angle);
    path(c,"M-6 -11L-6 29Q-6 36 18 33Q24 28 7 24L9 -4Z",tar,tar);
    path(c,"M-7 11H7M-7 15H7",null,gold,2);c.restore();
  }
  c.save();c.translate(-11,-78);c.rotate(.81-angle*.57);
  path(c,"M-11 -6Q-16 22 -11 47L12 48Q9 28 10 -2Z","#156365",tar);
  path(c,"M-8 27L8 42M-10 34L2 45",null,paper,2);c.restore();
  path(c,"M-11 -92Q-27 -79 -34 -24Q-7 -16 31 -26L15 -83Z",red,tar,4);
  path(c,"M-27 -33Q0 -23 26 -34 M-21 -54H19 M-14 -83L11 -63",null,gold,4);
  for(let i=-2;i<=2;i++)oval(c,i*9,-42,3,4,paper);
  c.save();c.translate(8,-76);c.rotate(-1.33-angle*.43);
  path(c,"M-9 0L-12 43L12 43L9 0Z","#15605c",tar,4);
  path(c,"M-10 34H10 M-10 39H10",null,gold,2);
  oval(c,0,46,6,7,paper);c.restore();
  if(kind===0){
    for(const side of [-1,1]) {
      oval(c,side*11,-136,9,26,tar,side*.31);
      oval(c,side*11,-136,6,23,paper,side*.31);
      oval(c,side*11,-136,2.5,16,red,side*.31);
    }
  }
  path(c,"M-21 -110Q-15 -137 12 -124Q23 -122 22 -110L30 -103L20 -99Q17 -84 3 -87L2 -80L-7 -82L-9 -91Q-21 -96 -21 -110Z",paper,tar,4);
  oval(c,4,-103,6,5,"#eb6a39");oval(c,14,-109,4,3,tar);
  path(c,"M-26 -108Q-27 -132 1 -137L22 -120L-9 -115L-8 -92L-23 -95Z",kind===2?red:"#124b4e",tar,4);
  path(c,"M-22 -119L15 -124M-16 -104L-15 -94",null,gold,3);
  if(kind!==0)for(const [dx,dy] of [[-23,-129],[-6,-138],[11,-131]]){
    oval(c,dx,dy,10,10,red);oval(c,dx,dy,4,4,gold);
  }
  path(c,"M-11 -74Q4 -62 14 -76",null,paper,3);
  for(const [px,py] of [[-9,-76],[11,-75],[-7,-34],[7,-34]])oval(c,px,py,3,3,gold);
  c.restore();
}

export function stagePicture(c,{scene=0,tint=2,spots=3,player=212,lean=0,guide=false}={}) {
  c.save();c.lineJoin="round";c.lineCap="round";
  const [edge,mid,sky,hue,accent]=palette[tint??2];
  const fade=c.createRadialGradient(188,193,45,186,209,268);
  fade.addColorStop(0,sky);fade.addColorStop(.66,mid);fade.addColorStop(1,edge);
  c.fillStyle=fade;c.fillRect(0,0,400,400);
  oval(c,284,115,43,43,sky);
  c.globalAlpha=.62;
  path(c,"M0 221L50 160L92 198L160 117L186 159L209 142L256 204L278 191L342 128L408 194V300H0Z",hue);
  path(c,"M114 165L160 117L183 154L159 146L151 161L146 147Z M303 167L342 128L382 165L348 151L343 160L335 147Z",sky);
  c.globalAlpha=1;
  if(scene===1){
    c.fillStyle=mid;c.fillRect(0,226,400,140);
    for(let i=0;i<36;i++){
      c.fillStyle=i%2?sky:hue;c.globalAlpha=.51;
      c.fillRect(400*((i*.37)%1),236+(i*17%69),28-i%7,1.6);
    }
    c.globalAlpha=1;
    roofs(c,42,199,91,hue);roofs(c,327,208,73,hue);
    path(c,"M-24 248Q191 108 426 248V279H312Q200 133 88 279H-24Z",sky,hue,5);
    path(c,"M2 213Q196 81 398 213 M2 203Q196 71 398 203",null,hue,4);
    for(let j=-4;j<=4;j++){
      const z=136+3.68*j*j,x=200+j*45;
      c.fillStyle=hue;c.fillRect(x-3,z,6,48);
      oval(c,x,z,6,8,sky);
    }
    for(let i=0;i<47;i++)oval(c,i*79%400,i*43%252+34,1.9,2.4,"#fffefa");
  } else if(scene===0) {
    roofs(c,81,202,112,hue);roofs(c,336,214,89,hue);
    path(c,"M14 302Q110 206 198 267Q305 181 419 245V374H-8Z",sky);
    path(c,"M-1 171Q57 173 133 69 M70 144L66 67 M86 127L176 110",null,hue,7);
    for(let i=0;i<25;i++){
      const x=32+(i*29)%121,y=185-.68*x+22*Math.sin(13*i);
      for(let k=0;k<5;k++)oval(c,x+5*Math.sin(k*tau/5),y+5*Math.cos(k*tau/5),4,4,red);
      oval(c,x,y,2,2,gold);
    }
  } else {
    roofs(c,54,220,135,hue);roofs(c,173,206,115,hue);roofs(c,284,222,116,hue);roofs(c,372,209,111,hue);
    c.fillStyle=hue;c.fillRect(0,253,400,80);
    path(c,"M0 57Q200 143 400 57",null,tar,3);
    for(let i=-2;i<=2;i++)lamp(c,200+i*72,131-5*i*i,i===0?22:16,true);
  }
  c.fillStyle=hue;c.fillRect(0,306,400,94);
  c.fillStyle=accent;c.fillRect(0,305,400,5);
  for(let j=0;j<12;j++) {
    c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(5+j*33,316,28,18);
    c.fillStyle=red;c.fillRect(13+j*33,321,11,8);
  }
  puppet(c,player,305,lean,scene);
  for(const [i,x] of footlights.entries()){
    if(guide&&i===spots){
      c.strokeStyle=paper;c.lineWidth=5;
      c.beginPath();c.arc(x,356,32,0,tau);c.stroke();
      path(c,`M${x-9} 310l9 -12 9 12Z`,gold);
    }
    lamp(c,x,356,18,i<spots);
  }
  c.fillStyle="#1b3c37";c.fillRect(0,0,400,45);
  c.fillStyle=gold;c.fillRect(0,45,400,3);
  c.font='bold 25px "Songti SC",serif';c.fillStyle=paper;c.textAlign="center";
  c.fillText(scenes[scene??0].split("|")[0],200,32);
  for(const x of [73,327])for(const y of [16,29])oval(c,x,y,3.7,3.7,gold);
  c.restore();
}
