import { paintings } from "./activities.mjs";
import { silks } from "./brocade.mjs";
import { wishes,byId,places } from "./experience.mjs";

const tau=2*Math.PI;
const typeface='"Kaiti SC","STKaiti","KaiTi","Songti SC","Noto Serif CJK SC",serif';
export function blank(w,h=w){
  const el=document.createElement("canvas");
  el.width=w;el.height=h;
  return el;
}
export function lettering(name,w,h,color="#ffda7d",vertical=false){
  const canvas=blank(w,h),c=canvas.getContext("2d");
  c.textAlign="center";c.textBaseline="middle";
  const chars=Array.from(name);
  const step=vertical?h/chars.length:w/chars.length;
  const size=Math.min(step*.901,(vertical?w:h)*.91);
  c.font='bold '+size+'px '+typeface;
  c.shadowBlur=2;c.shadowOffsetY=4;c.shadowColor="rgba(49,9,5,.51)";
  c.fillStyle=color;
  chars.forEach((s,i)=>c.fillText(s,vertical?w/2:step*(i+.5),vertical?step*(i+.52):h*.542));
  return canvas;
}
export function sugarCanvas(index){
  const canvas=blank(768,600),c=canvas.getContext("2d");
  c.scale(2.4,2.4);
  c.lineCap="round";c.lineJoin="round";
  for(const [d,b] of [[paintings[index].outline,8],[paintings[index].detail,5.5]]){
    const p=new Path2D(d);
    for(const [weight,col] of [[1,"#a84006"],[.86,"#e76a0a"],[.61,"#ffae13"],[.28,"#ffe180"]]){
      c.lineWidth=b*weight;c.strokeStyle=col;c.stroke(p);
    }
    c.save();c.translate(-.48,-.91);
    c.lineWidth=1;c.strokeStyle="#fffbdc";c.stroke(p);c.restore();
  }
  return canvas;
}
function circle(c,x,y,r,stroke,width=1){
  c.beginPath();c.arc(x,y,r,0,tau);
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}else c.fill();
}
export function paperCut(book){
  const canvas=blank(800),c=canvas.getContext("2d");
  c.translate(400,400);
  const red=["#c62f17","#9b1525","#bd331b"][book.wish];
  circle(c,0,0,347,red,74);circle(c,0,0,292,red,15);
  c.fillStyle=red;
  for(let i=0;i<40;i++){
    c.rotate(tau/40);
    c.fillRect(-6,294,12,24);
    c.save();c.translate(0,347);c.rotate(Math.PI/4);
    c.globalCompositeOperation="destination-out";
    c.fillRect(-15,-15,30,30);
    c.restore();
    if(i%2===0)circle(c,0,379,14);
  }
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    const horn=new Path2D("M-5 -158 Q34 -207 75 -172 C126 -302 283 -188 229 -88 Q202 -41 167 -80 Q122 -133 165 -150 Q200 -161 193 -123 Q176 -146 161 -119 Q167 -79 197 -104 C226 -141 154 -219 109 -145 C144 -115 153 -82 138 -48 Q222 -88 279 -61 Q257 -11 134 -8 C93 32 116 79 36 105 Q14 125 -4 113Z");
    c.fill(horn);
    c.save();c.globalCompositeOperation="destination-out";
    c.fill(new Path2D("M40 -39 Q53 -89 109 -67 Q97 -24 40 -39 M11 36 L44 53 L11 64Z M18 -128 L60 -162 L32 -94Z M166 -37 Q199 -60 233 -52 L204 -39Z"));
    c.restore();
    circle(c,73,-57,13);
    c.strokeStyle=red;c.lineWidth=16;c.lineCap="round";
    c.stroke(new Path2D("M3 -155 Q108 -251 76 -284 M77 56 Q151 90 149 147 Q208 127 223 169 M143 138 Q188 40 284 29 M81 94 Q124 112 104 191 M16 87 Q63 124 0 145"));
    for(const [x,y] of [[152,85],[210,70],[196,152],[87,-224],[24,-265]]){
      c.save();c.translate(x,y);
      for(let i=0;i<5;i++){c.rotate(tau/5);circle(c,0,18,13);}
      c.globalCompositeOperation="destination-out";circle(c,0,0,6);c.restore();
    }
    c.restore();
  }
  c.textAlign="center";c.textBaseline="middle";c.font="bold 75px "+typeface;
  for(const [i,ch] of [...wishes[book.wish].split("|")[0]].entries()){
    const a=(1.5-i)*.361;
    c.save();c.rotate(a);c.fillText(ch,0,220);
    c.fillRect(-5,241,10,49);c.restore();
  }
  return canvas;
}

// The downloadable print is rendered on-device. The camera is the WebGL
// camera only. No device photography, uploads, or external font requests.
export function keepsake({art,image,heading,subheading}){
  const photo=image!=null;
  const w=1440,h=photo&&image.height>image.width?2048:1320;
  const canvas=blank(w,h),c=canvas.getContext("2d");
  const gradient=c.createLinearGradient(0,0,w,h);
  gradient.addColorStop(0,"#fff4d8");gradient.addColorStop(.53,"#fae9ca");gradient.addColorStop(1,"#efd19b");
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  for(const [offset,line,col] of [[22,6,"#ad4929"],[39,2,"#b98042"],[48,1,"#b98042"]]){
    c.strokeStyle=col;c.lineWidth=line;c.strokeRect(offset,offset,w-2*offset,h-2*offset);
  }
  c.textAlign="center";c.textBaseline="middle";
  c.fillStyle="#5a2c23";c.font="bold 60px "+typeface;c.fillText(heading,w/2,130,w-287);
  const source=image||art,fit=Math.min((w-202)/source.width,(h-391)/source.height);
  const sw=fit*source.width,sh=fit*source.height;
  c.drawImage(source,(w-sw)/2,(h-sh)/2-21,sw,sh);
  c.font="49px "+typeface;c.fillStyle="#973d28";c.fillText(subheading,w/2,h-157,w-294);
  c.font="bold 22px serif";c.fillStyle="#966941";c.fillText("成 都     ·     丁 未     ·     年 到 万 家",w/2,h-89);
  return canvas;
}
export function savePrint(canvas,name="年到万家-成都"){
  const a=document.createElement("a");
  a.download=name+".png";a.href=canvas.toDataURL("image/png");a.click();
}


// A repeat woven from one original hibiscus and two mirrored carp.
// The loom, wearable streamer and printed souvenir share the same motif.
export function brocade(variant=0){
  const {base,silk,shade,thread,leaf}=silks[variant];
  const canvas=blank(768),c=canvas.getContext("2d");
  c.lineJoin="round";c.lineCap="round";
  c.fillStyle=base;c.fillRect(0,0,768,768);
  c.globalAlpha=.47;c.fillStyle=silk;
  for(let i=-1;i<25;i++)for(let j=-1;j<25;j++){
    c.save();c.translate(i*32+16,j*32+16);c.rotate(Math.PI/4);
    c.fillRect(-10,-10,20,20);c.restore();
  }
  c.globalAlpha=1;
  for(const [p,w,color] of [[8,15,shade],[18,4,thread],[33,18,silk],[44,4,thread],[51,3,thread]]){
    c.strokeStyle=color;c.lineWidth=w;c.strokeRect(p,p,768-2*p,768-2*p);
  }
  c.translate(384,384);
  const draw=(d,fill,stroke,width=4)=>{
    const path=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(path);}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(path);}
  };
  for(let i=0;i<4;i++){
    c.rotate(tau/4);
    for(let j=-11;j<=11;j++){
      c.save();c.translate(j*30,353);c.rotate(Math.PI*.25);
      c.fillStyle=j%3===0?leaf:thread;c.fillRect(-6,-6,12,12);c.restore();
    }
    draw("M-306 -122 Q-280 -281 -105 -306 Q-192 -306 -274 -311 L-312 -311Z",shade,thread,5);
    draw("M-308 -163 Q-315 -273 -279 -273 Q-254 -272 -272 -235 Q-268 -290 -226 -292 L-163 -310",null,leaf,8);
    c.save();c.translate(-276,-276);
    for(let u=0;u<8;u++){c.rotate(tau/8);c.fillStyle=thread;circle(c,0,17,9);}
    c.fillStyle=base;circle(c,0,0,11);c.restore();
  }
  circle(c,0,0,303,thread,5);circle(c,0,0,294,shade,5);
  for(let j=0;j<2;j++){
    c.rotate(Math.PI);
    draw("M-205 173 Q-290 56 -245 -65 C-215 -133 -135 -202 -49 -186 Q72 -157 119 -203 L104 -174 C-20 -64 -107 -142 -155 -30 Q-189 78 -205 173Z",silk,thread,7);
    draw("M-204 174 C-162 83 -237 54 -180 17 Q-195 116 -116 126 Q-146 172 -204 174Z",leaf,thread,5);
    draw("M-239 13 Q-213 -96 -158 -45 Q-102 -108 -58 -116 L-133 -53 L-168 -21 Q-207 -63 -239 13Z",shade,thread,5);
    draw("M35 -150 C84 -207 96 -267 155 -251 L119 -216 Q181 -224 216 -142 Q170 -174 136 -140 Q97 -169 35 -150Z",leaf,thread,5);
    draw("M-233 28 Q-239 -72 -146 -137 L-76 -154 M-151 87 Q-211 71 -183 43 M-174 114 Q-209 97 -205 68",null,thread,5);
    c.fillStyle=thread;circle(c,-207,-8,16);c.fillStyle=shade;circle(c,-204,-10,9);
    for(let i=0;i<14;i++){
      const a=i*.144-1.69;
      c.fillStyle=i%3===0?leaf:thread;circle(c,266*Math.cos(a),266*Math.sin(a),i%2===0?8:5);
    }
  }
  c.fillStyle=shade;circle(c,0,0,103);circle(c,0,0,109,thread,4);
  for(let k=0;k<8;k++){
    c.rotate(tau/8);
    draw("M0 -8 Q-59 -54 -10 -97 L0 -89 L12 -97 Q58 -53 0 -8Z",k%2?silk:leaf,thread,4);
    draw("M0 -22 L-4 -64 L0 -72 L4 -64Z",thread);
  }
  c.fillStyle=thread;circle(c,0,0,29);c.fillStyle=silk;circle(c,0,0,19);
  c.setTransform(1,0,0,1,0,0);
  // Individual weft filaments with alternating edge glints.
  for(let j=0;j<768;j+=3){
    c.fillStyle="rgba(255,225,174,.16)";c.fillRect(0,j,768,1);
    c.fillStyle="rgba(22,3,10,.11)";c.fillRect(0,j+2,768,1);
  }
  for(let i=0;i<768;i+=7){
    c.fillStyle="rgba(255,232,201,.083)";c.fillRect(i,0,1,768);
  }
  return canvas;
}


export function gatePair(south,north){
  // A diptych keeps both exposures, even if the player rotated their phone.
  const vertical=south.height>south.width;
  const span=image=>vertical?image.width/image.height:image.height/image.width;
  const size=Math.round(1260/Math.max(1,span(south)+span(north)));
  const first=Math.round(span(south)*size),second=Math.round(span(north)*size);
  const length=first+second+6;
  const out=blank(vertical?length:size,vertical?size:length),c=out.getContext("2d");
  c.fillStyle="#dbb97d";c.fillRect(0,0,out.width,out.height);
  c.drawImage(south,0,0,vertical?first:size,vertical?size:first);
  c.drawImage(north,vertical?first+6:0,vertical?0:first+6,vertical?second:size,vertical?size:second);
  return out;
}

export function encodeShot(image,limit=1100,budget=479000){
  let src=image;
  for(let i=0;i<5;i++){
    const k=Math.min(1,limit/Math.max(image.width,image.height));
    if(k<1){
      src=blank(Math.max(1,Math.round(image.width*k)),Math.max(1,Math.round(image.height*k)));
      const c=src.getContext("2d");
      c.imageSmoothingQuality="high";c.drawImage(image,0,0,src.width,src.height);
    }
    const data=src.toDataURL("image/jpeg",i?.769:.884);
    if(data.length<budget)return data;
    limit*=.782;
  }
  return src.toDataURL("image/jpeg",.5);
}

function folio(title,subtitle,ink){
  const canvas=blank(1440,1920),c=canvas.getContext("2d");
  const bg=c.createLinearGradient(0,0,1440,1920);
  bg.addColorStop(0,"#fffae5");bg.addColorStop(.48,"#f8edd1");bg.addColorStop(1,"#e6ce9e");
  c.fillStyle=bg;c.fillRect(0,0,1440,1920);
  c.fillStyle=ink;c.fillRect(0,0,1440,261);
  c.strokeStyle="#d8ad60";c.lineWidth=4;c.strokeRect(31,31,1378,1858);
  c.lineWidth=1;c.strokeRect(43,43,1354,1834);
  // Two ink bamboo sprays flank the hand-lettered heading.
  c.fillStyle="#fae5a9";
  for(const x of [75,1365]){
    c.save();c.translate(x,242);c.scale(x===75?1:-1,1);
    c.globalAlpha=.65;c.strokeStyle=c.fillStyle;c.lineWidth=6;
    c.stroke(new Path2D("M0 0 Q61 -124 220 -175 M44 -65 Q63 -136 92 -194 M78 -94 Q175 -132 240 -116"));
    for(const [a,b,r] of [[72,-141,.7],[70,-142,-.21],[109,-119,.99],[169,-117,2.1],[198,-118,1.58],[43,-65,-.56],[43,-65,1.96],[151,-145,.28]]){
      c.save();c.translate(a,b);c.rotate(r);
      c.fill(new Path2D("M0 0 Q-17 -29 4 -66 Q12 -38 0 0"));c.restore();
    }
    c.restore();
  }
  c.textAlign="center";c.textBaseline="middle";
  c.font="bold 91px "+typeface;c.fillText(title,720,111,828);
  c.font="36px "+typeface;c.fillText(subtitle,720,203,836);
  c.fillStyle=ink;c.font="bold 37px "+typeface;c.fillText("成 都    ·    丁 未    ·    年 到 万 家",720,1818);
  return {canvas,c};
}

export function fieldPrint(shots,stops,t){
  const ink="#144d44";
  const {canvas,c}=folio(t("竹 林 图 鉴|Bamboo diary"),t("成都熊猫基地   ·   静观三景|Three views from the panda walk"),ink);
  for(const [i,s] of stops.entries()){
    const y=317+i*483,photo=shots[i];
    const k=Math.min(770/photo.width,421/photo.height);
    const width=k*photo.width,height=k*photo.height;
    const x=(i%2?952:488)-width/2,top=y+(421-height)/2;
    c.fillStyle="#cfb48b";c.fillRect(x-5,top-4,width+23,height+22);
    c.fillStyle="#fff9eb";c.fillRect(x-10,top-10,width+20,height+20);
    c.drawImage(photo,x,top,width,height);
    const center=i%2?330:1110;
    c.fillStyle="#aa3023";c.fillRect(center-34,y+33,68,77);
    c.strokeStyle="#fff2ca";c.lineWidth=2;c.strokeRect(center-29,y+38,58,67);
    c.fillStyle="#fff1c6";c.font="bold 47px "+typeface;c.fillText("壹贰叁"[i],center,y+73);
    c.fillStyle=ink;c.font="bold 59px "+typeface;
    c.fillText(t(s.name),center,y+194,389);
    c.font="39px "+typeface;c.fillText(t(byId[s.id].title),center,y+281,389);
    c.strokeStyle="#856639";c.lineWidth=2;c.beginPath();
    c.moveTo(center-64,y+342);c.lineTo(center+64,y+342);c.stroke();
  }
  return canvas;
}

export function fullVisit(book,t){
  const {canvas,c}=folio(t("锦 官 城 十 六 印|Sixteen seals"),t("火锅滚，春茶暖，灯影照团圆。|A reunion by lantern light"),"#792620");
  const art=paperCut(book);
  c.drawImage(art,528,262,384,384);
  let start=0;
  for(const [row,count] of [4,4,4,4].entries()){
    for(let j=0;j<count;j++){
      const {mark,title,id}=places[start++];
      const x=720+(j-(count-1)/2)*287,y=736+row*267;
      c.save();c.translate(x,y);c.rotate(Math.sin(start*14)*.078);
      c.fillStyle="#ae3222";c.beginPath();
      c.roundRect(-70,-76,140,151,20);c.fill();
      c.strokeStyle="#ffdfa7";c.lineWidth=3;c.strokeRect(-61,-66,122,130);
      c.fillStyle="#fff4cb";c.font="bold 101px "+typeface;c.fillText(mark,0,4);
      c.restore();
      c.fillStyle="#732c20";c.font="bold 39px "+typeface;c.fillText(t(title),x,y+114,261);
      const score=book.bests[id];
      c.fillStyle="#7b593c";c.font="31px serif";c.fillText(score==null?"✓":score+" / 100",x,y+156);
    }
  }
  return canvas;
}
