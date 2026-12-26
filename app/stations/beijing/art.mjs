// All the workshop art uses a 400-unit square. These are also the textures on the player's home.
export const pigment=["#b62724","#1e7a72","#254d80","#e89227","#99384d"];
export const motifs=["如意羊|Ram","六瓣梅|Blossom","团雪|Snowflake"];
export const fruit=["山楂|Haw","橘瓣|Orange","海棠果|Crabapple","山药豆|Yam"];
export const fruitInk=["#b72122","#f69725","#e75f31","#c29162"];
const tau=Math.PI*2;
function oval(c,color,x,y,w,h=w,rot=0) {
  c.beginPath();c.ellipse(x,y,w,h,rot,0,tau);c.fillStyle=color;c.fill();
}
function path(c,d,fill,stroke,width=3) {
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}
function rosette(c,x,y,r,n,tint) {
  c.save();c.translate(x,y);
  for(let i=0;i<n;i++){
    c.rotate(tau/n);oval(c,tint,0,-r*.56,r*.32,r*.46);
  }
  oval(c,"#ffd176",0,0,r*.28);c.restore();
}
const red="#bc2b23",dark="#322225",gold="#f4ae3d",white="#ffefcd";
export function paperArt(c,{pattern=0,cuts=[],color=0,trim=false}={}) {
  c.save();c.translate(200,200);c.lineJoin="round";c.lineCap="round";
  const n=[8,6,4][pattern],ink=pigment[color];
  oval(c,ink,0,0,178);
  for(let k=0;k<n*3;k++) {
    c.rotate(tau/(n*3));oval(c,ink,0,-166,22,26);
  }
  c.globalCompositeOperation="destination-out";
  for(let k=0;k<n;k++) {
    c.rotate(tau/n);
    for(const side of [-1,1]) {
      c.save();c.scale(side,1);
      oval(c,dark,9,-175,4,8,.2);
      path(c,"M17 -158 Q48 -165 43 -144 Q27 -136 17 -158Z",dark);
      for(const [r,angle,type] of cuts) {
        c.save();c.rotate(angle);
        if(type===0) oval(c,dark,0,-r,5,12,.41);
        if(type===1) {
          c.translate(0,-r);c.rotate(.785);c.fillRect(-7,-7,14,14);
        }
        if(type===2)rosette(c,0,-r,11,5,dark);
        c.restore();
      }
      if(trim)oval(c,dark,20,-86,6,3,-.64);
      c.restore();
    }
    c.beginPath();c.arc(0,0,80,.045,tau/n-.045);
    c.lineWidth=5;c.strokeStyle=dark;c.stroke();
    path(c,"M0 -143 Q-12 -128 0 -105 Q12 -128 0 -143",dark);
  }
  if(pattern===0) {
    // Paired spirals around a white ram's face, cut out of the centre.
    path(c,"M-28 -24 Q0 -45 28 -24 L23 18 Q19 47 0 49 Q-19 47 -23 18 Z",dark);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      path(c,"M19 -22 Q30 -67 56 -34 C79 4 33 4 38 -17 Q44 -31 51 -18",null,dark,7);
      path(c,"M24 0 Q49 -5 57 11 Q37 19 24 0Z",dark);c.restore();
    }
    c.globalCompositeOperation="source-over";
    for(const s of [-1,1])oval(c,ink,s*13,3,3,5);
    path(c,"M-6 24 Q0 31 6 24 M0 28V34",null,ink,3);
  } else {
    for(let i=0;i<n;i++) {
      c.rotate(tau/n);
      if(pattern===1)oval(c,dark,0,-37,15,24);
      else path(c,"M0 -15 V-64 M-15 -56 L0 -39 L15 -56 M-13 -32 L0 -22 L13 -32",null,dark,6);
    }
    oval(c,dark,0,0,9);
  }
  c.restore();
}
export function foldCut(x,y,pattern,type) {
  const n=[8,6,4][pattern];
  const r=Math.hypot(x-200,y-200);
  if(r<85 || r>168)return null;
  const a=Math.abs(Math.atan2(x-200,200-y))%(tau/n);
  return [Math.round(r),Math.round(Math.min(a,tau/n-a)*1000)/1000,type];
}

export function lordRabbit(c,{paints=[-1,-1,-1]}={}) {
  const [flag,coat,base]=paints.map(i=>pigment[i]||"#dfc8a6");
  c.save();c.lineJoin="round";c.lineCap="round";
  path(c,"M282 255 L299 55",null,dark,7);
  path(c,"M299 55 Q333 68 375 53 L367 158 Q332 173 292 151Z",flag,gold,7);
  rosette(c,333,109,24,6,gold);
  path(c,"M87 368 Q85 326 112 320 L129 306 H268 L295 322 Q318 327 317 368 Z",base,dark,4);
  path(c,"M99 351 Q200 361 306 351",null,gold,7);
  path(c,"M151 178 Q117 205 108 307 Q188 347 282 308 Q277 226 239 179Z",coat,dark,5);
  for(const s of [-1,1]){
    c.save();c.translate(195,0);c.scale(s,1);
    path(c,"M15 97 Q7 1 39 13 Q60 18 36 108 Z","#fff3df",dark,4);
    oval(c,"#ee8065",32,55,6,29,.14);
    path(c,"M33 191 L74 237 Q108 225 92 206 Q82 183 57 183 Z",gold,dark,4);
    path(c,"M52 197 Q78 190 84 215",null,red,6);
    oval(c,"#fff2d7",66,254,23,20);
    path(c,"M49 272 L58 303 L24 306Z",gold,dark,3);
    c.restore();
  }
  oval(c,dark,195,143,70,59);
  oval(c,"#fff1d8",195,143,66,55);
  path(c,"M118 110 Q125 77 183 75 L194 49 L207 75 Q255 78 269 110 Q230 98 196 110 Q155 98 118 110Z",gold,dark,4);
  oval(c,"#147568",195,89,12);oval(c,"#fff5cf",192,86,4);
  for(const s of [-1,1]) {
    oval(c,red,195+s*28,137,13,8,-s*.21);
    oval(c,dark,195+s*26,137,6);
    oval(c,white,193+s*26,134,2);
    oval(c,"#ed9679",195+s*44,154,9,5);
  }
  path(c,"M188 155 Q195 163 202 155 M195 159 V166 Q186 174 180 168 M195 166 Q204 174 211 168",null,red,3);
  path(c,"M147 198 L195 237 L244 198",null,gold,11);
  rosette(c,195,265,30,8,gold);
  path(c,"M104 181 L145 279",null,dark,13);
  path(c,"M104 181 L145 279",null,"#ac6331",7);
  path(c,"M231 251 Q267 238 302 251 L292 282 H243Z","#88b7a2",dark);
  c.restore();
}


export function candyArt(c,{fruit:skewer=[],spin=0}) {
  c.save();c.translate(200,185);c.rotate(-.28);
  c.lineCap="round";
  path(c,"M0 -140 V200",null,"#9a5822",8);
  path(c,"M-2 -140 V200",null,"#dda55a",3);
  skewer.forEach((type,i)=>{
    const x=Math.sin(i*2.8+spin*.04)*3,y=97-i*54;
    c.save();c.translate(x,y);
    const fill=c.createRadialGradient(-8,-12,0,0,0,32);
    fill.addColorStop(0,["#f96642","#ffda6b","#ff9972","#ffe2a1"][type]);
    fill.addColorStop(.62,fruitInk[type]);fill.addColorStop(1,["#721627","#b73514","#ba2415","#915023"][type]);
    oval(c,fill,0,0,31,29);
    oval(c,"#fff2b9",Math.sin(spin*.033+i*.6)*13,-14,6,3,-.68);
    if(spin>10) {
      c.globalAlpha=spin/100;
      oval(c,"#ffcc6138",0,0,33,32);
      path(c,"M-27 9 Q-32 -21 -10 -27 M12 27 Q28 18 27 1",null,"#fffbd6",4);
      c.globalAlpha=1;
    }
    c.restore();
  });
  c.restore();
}


export function yearPrint(c,{plates=[],mirror=false}={}) {
  c.save();c.lineJoin="round";c.lineCap="round";
  if(mirror){c.translate(400,0);c.scale(-1,1);}
  const fish="M202 269 Q262 201 313 238 L355 201 L347 284 L311 266 Q283 323 202 269Z";
  const robe="M147 166 Q82 158 55 238 L113 261 L84 330 Q185 383 271 328 L241 237 Q295 231 290 184 L247 166Z";
  const cap="M93 107 Q74 64 104 52 Q165 -3 234 48 Q276 68 249 113 L212 106 Q166 54 126 111Z";
  const face="M106 103 C97 223 256 217 241 96 Q171 44 106 103Z";
  const paint=(id,fn)=>{
    if(!plates[id])return;
    c.save();c.translate(plates[id][0],plates[id][1]);fn();c.restore();
  };
  paint(0,()=>{
    path(c,robe,red);path(c,fish,red);
    oval(c,red,141,140,16,9);oval(c,red,210,140,16,9);
    for(const s of [-1,1])rosette(c,175+s*78,73,32,6,red);
    path(c,"M159 151 Q175 169 192 151",red,red,4);
  });
  paint(1,()=>{
    path(c,cap,"#11635f");
    path(c,"M75 226 Q105 217 119 172 L145 194 L112 257Z M132 297 L225 281 L240 324 L119 336Z","#16545c");
    path(c,"M234 214 Q216 232 196 252 M254 215 Q281 198 279 171",null,"#20756a",8);
    for(const x of [130,174,218])rosette(c,x,315,14,6,gold);
    rosette(c,172,232,30,7,gold);
    rosette(c,174,56,22,5,gold);
    oval(c,gold,249,252,17);
  });
  paint(2,()=>{
    for(const line of [cap,face,fish,robe])path(c,line,null,dark,5);
    for(const s of [-1,1]){
      oval(c,dark,175+30*s,122,6,8);
      path(c,s<0?"M129 112 Q144 99 156 109":"M193 109 Q212 99 221 112",null,dark,4);
    }
    path(c,"M158 152 Q175 172 192 152 M107 258 L159 198 L194 197 L217 230 M312 238 L311 266 M178 130 L171 136 L179 137",null,dark,4);
    oval(c,dark,246,250,5);
    path(c,"M204 268 Q218 264 221 277 M115 267 Q164 282 218 252",null,dark,5);
    for(let i=0;i<3;i++) {
      c.translate(15,0);path(c,"M248 241 Q267 252 248 264",null,dark,3);
    }
  });
  c.restore();
}

export function dumplingArt(c,{rolled=0,stuffing=null,folds=[],cooked=false}) {
  c.save();c.translate(200,200);
  const disk=rolled/100;
  const dark="#af7240", pastry=cooked?"#fff6e3":"#ffedc6";
  if(stuffing===null){
    oval(c,"#703d201a",0,16,82+disk*101,56+disk*92);
    oval(c,pastry,0,5,80+disk*101,52+disk*92);
    c.lineCap="round";
    const offset=73*Math.sin(disk*12.56);
    c.translate(0,offset);c.rotate(-.15);
    path(c,"M-176 0 H176",null,dark,27);
    path(c,"M-121 0 H121",null,"#d79852",46);
    path(c,"M-116 -9 H116",null,"#edb674",7);
  } else {
    oval(c,"#6e35161c",0,74,153,46);
    path(c,"M-148 56 Q-4 -181 148 56 Q111 123 0 114 Q-118 121 -148 56Z",pastry,"#cba36e",4);
    if(!cooked && folds.length<5) {
      for(let i=0;i<62;i++) {
        const a=i*2.4,r=66*Math.sqrt(i/62);
        const tones=[["#538649","#f1b738"],["#75804a","#ae5941"],["#a6663d","#74ad52"]];
        oval(c,tones[stuffing][i%2],r*Math.cos(a),-7+r*.47*Math.sin(a),10,7,a);
      }
    }
    for(let i=0;i<5;i++) {
      const t=(i-2)*.465, pinched=folds.includes(i);
      c.save();c.translate(144*Math.sin(t),52-123*Math.cos(t));c.rotate(.78*t);
      if(pinched) {
        path(c,"M-26 38 Q-50 -14 -5 -20 Q18 -21 29 30",pastry,"#ca945d",5);
        path(c,"M-12 -8 Q-6 18 13 28",null,"#dbab70",4);
      } else {
        oval(c,"#bb3326",-1,0,17);oval(c,"#ffe8b3",-1,0,7);
      }
      c.restore();
    }
    if(folds.length===5){
      path(c,"M-140 54 Q-38 17 -30 57 Q-29 92 0 87 Q34 88 30 53 Q37 19 139 55",null,"#e4bc86",4);
      if(cooked)for(const x of [-62,0,62]){
        c.save();c.translate(x,0);path(c,"M0 -110 Q16 -134 0 -152 Q-18 -174 0 -188",null,"#ffffff",7);c.restore();
      }
    }
  }
  c.restore();
}


export const dishes=["年年有鱼|Braised fish","芥末墩|Mustard cabbage","团圆饺子|Dumplings","山楂白菜丝|Haw & cabbage"];
export function dish(c,type,x=200,y=200,r=170) {
  c.save();c.translate(x,y);c.scale(r/90,r/90);
  oval(c,"#34191735",3,4,91);oval(c,"#fcf8ea",0,0,89);
  oval(c,"#26537a",0,0,81);oval(c,"#fff4d6",0,0,76);
  if(type===0){
    oval(c,"#9e4722",0,0,62,44);
    path(c,"M-61 2 Q-31 -49 38 -9 L66 -25 L61 22 L37 11 Q-28 53 -61 2Z","#de863a",dark,2);
    for(const u of [-18,0,18]) {
      c.save();c.translate(u,0);path(c,"M0 -15 L-6 1 L3 14",null,white,4);c.restore();
    }
    oval(c,dark,-40,-6,4);
  } else if(type===1) {
    for(const [a,b] of [[0,0],[-29,28],[23,29],[37,-14],[-7,-37],[-41,-14]]){
      oval(c,"#cc9a40",a,b,21);
      for(let i=0;i<4;i++) oval(c,i%2?"#c49b3a":"#fce391",a,b-4,19-i*4);
    }
  } else if(type===2){
    for(let i=0;i<7;i++){
      c.rotate(tau/7);path(c,"M-26 -46 Q0 -76 27 -46 Q0 -4 -26 -46Z","#fff6dc","#c99556",2);
    }
  } else {
    for(let i=0;i<72;i++){
      c.rotate(2.39);c.fillStyle=["#f2d785","#fff4ca","#a9b45d","#c33121"][i%4];
      c.fillRect(-29+13*Math.sin(i),i*1.45-51,60,6);
    }
  }
  c.restore();
}


export function groupPicture(c,{dishes:menu=[0,1,2,3],garment=0}) {
  c.fillStyle="#efe0c2";c.fillRect(0,0,400,400);
  c.save();c.translate(16,16);c.scale(.92,.89);
  c.fillStyle="#63342b";c.fillRect(0,0,400,400);
  for(let i=0;i<12;i++)for(let j=0;j<5;j++) {
    c.fillStyle=j%2?"#f6ba64":"#ffcf81";c.fillRect(5+i*33,5+j*34,28,29);
  }
  for(const x of [47,352]){
    oval(c,red,x,42,28,36);oval(c,gold,x,11,16,5);oval(c,gold,x,75,16,5);
    path(c,"M"+x+" 77v24",null,red,6);
  }
  for(const [i,x] of [58,150,246,338].entries()){
    const y=i===1?147:i===2?157:187;
    oval(c,[pigment[1],pigment[garment],pigment[2],pigment[3]][i],x,y+83,58,64);
    oval(c,white,x,y+47,40,12);
    oval(c,"#ffcf96",x,y,43,45);
    oval(c,i===2?"#656064":i===1?red:dark,x,y-30,47,23);
    if(i===1)for(const s of [-1,1])oval(c,gold,x+s*25,y-49,12);
    for(const s of [-1,1]){
      oval(c,dark,x+15*s,y+3,3.8,5);oval(c,"#fa8f70",x+24*s,y+14,7,4);
    }
    c.beginPath();c.arc(x,y+8,13,.18*Math.PI,.82*Math.PI);c.lineWidth=3;c.strokeStyle=dark;c.stroke();
  }
  oval(c,"#953320",200,351,241,98);oval(c,"#d6904b",200,341,242,88);
  menu.forEach((d,i)=>dish(c,d,68+i*88,319+Math.cos(i*2)*13,44));
  c.restore();c.font='bold 18px "Songti SC",serif';c.fillStyle="#962f24";
  c.textAlign="center";c.fillText("什 刹 海  ·  一 家 团 圆",200,392);
}


export function emblem(c,index,size,ink="#fff3c3") {
  c.save();c.translate(size*.5,size*.5);c.scale(size/100,size/100);
  c.lineWidth=4;c.strokeStyle=c.fillStyle=ink;c.lineCap="round";
  const ellipse=(x,y,w,h,r=0)=>{c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);c.fill();};
  if(index===0) {
    c.rotate(-.25);c.strokeRect(-24,-9,48,38);c.fillRect(-21,-5,42,20);
    c.fillRect(-27,-17,54,10);ellipse(0,-23,11,9);
  } else if(index===1) {
    c.rotate(.33);c.fillRect(-2,-32,4,73);
    for(const y of [-24,-6,12])ellipse(0,y,10,10);
  } else {
    for(const s of [-1,1])ellipse(s*11,-14,8,24,.24*s);
    ellipse(0,14,22,20);
    c.globalCompositeOperation="destination-out";
    for(const s of [-1,1])ellipse(s*9,9,2.7,4.3);
  }
  c.restore();
}

// Neighbours' gifts use the same choices as the objects on the walk. Old saves get the house colours.
export function keepsake(c,{couplet,parts}){
  const colors=parts||[0,3,1,2];
  c.save();c.translate(200,192);
  oval(c,"#ede0ba",0,15,167,167);
  rosette(c,-121,-106,32,5,red);rosette(c,131,98,27,5,red);
  if(couplet===0){
    oval(c,"#9b6328",1,91,123,29);
    for(let i=-2;i<=2;i++){
      oval(c,"#b8722d",i*42,8,44,103-6*Math.abs(i));
      oval(c,i%2?"#eeab41":"#ffce66",i*42,6,41,100-6*Math.abs(i));
    }
    oval(c,red,0,-82,33,19);rosette(c,0,-83,17,6,white);
    for(let i=0;i<32;i++){
      oval(c,["#804829","#ff9120","#ffe7ab"][colors[0]],Math.cos(i*29)*93,Math.sin(i*17)*63,3,6,i*.14);
    }
  }else if(couplet===1){
    path(c,"M0 -34L0 154",null,"#965420",12);
    c.translate(0,-24);
    for(let i=0;i<4;i++){
      c.rotate(-tau/4);
      path(c,"M0 0Q-64 -9 -74 -129L68 -128Q99 -68 0 0Z",pigment[colors[i]],white,3);
      path(c,"M0 0L68 -128Q109 -57 0 0Z",gold);
      rosette(c,-25,-97,18,5,white);
    }
    oval(c,red,0,0,23);oval(c,gold,0,0,13);
  }else{
    path(c,"M-65 -88Q0 -235 65 -88M0 94L0 147",null,red,7);
    for(let i=-3;i<=3;i++)oval(c,pigment[colors[0]],i*31,0,45,97-i*i*4.8);
    for(let i=-3;i<=3;i++)path(c,"M"+i*19+" -89Q"+i*57+" 0 "+i*19+" 89",null,gold,4);
    for(const y of [-93,79]){c.fillStyle="#813920";c.fillRect(-68,y,136,18);c.fillStyle=gold;c.fillRect(-68,y+4,136,6);}
    for(let i=-2;i<=2;i++)path(c,"M0 119L"+i*8+" 161",null,i%2?red:gold,7);
    c.rotate(Math.PI/4);c.fillStyle=gold;c.fillRect(-39,-39,78,78);c.rotate(-Math.PI/4);
    c.font="bold 49px STKaiti, serif";c.textAlign="center";c.fillStyle=red;c.fillText("福",0,17);
  }
  c.restore();
}
