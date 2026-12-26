// Metres in a compressed neighbourhood. +x east, +z south. Bearings clockwise from north.
// Shared by the Blender layout, the WebGL scene, walking, the map and the ice course.
export const PI = Math.PI;
export const rad = PI / 180;
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const bearing = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]);
export const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function local([x, z], degrees, u, v) {
  const a = degrees * rad;
  return [x + Math.cos(a)*u + Math.sin(a)*v, z - Math.sin(a)*u + Math.cos(a)*v];
}
export function relative([x,z], { at, angle }) {
  return local([0,0], -angle, x-at[0], z-at[1]);
}
export const lane = (u,v = 0) => local([-18,0],30,u,v);
export const entrance = [41, -25.5];
export const yearDrum = {at:[39.14,-29.59],angle:22,y:1.365,r:.743,face:.458};
export const bridge = [-18, 12];
export const water = [
  [-119,-41],[-92,-37],[-69,-29],[-54,-21],[-44,-12],[-36,-2],[-30,3],[-22,6],
  [-14,6],[-6,10],[6,15],[20,20],[33,26],[40,34],[43,45],[40,57],[31,66],
  [17,72],[4,71],[-7,64],[-11,53],[-9,41],[-8,31],[-12,22],[-15,18],[-22,18],
  [-32,19],[-47,21],[-67,19],[-93,12],[-116,1],[-131,-13],[-131,-29]
];
export const ice = { at:[15,44], rx:22, rz:17.5, start:[14,28.6],
  gates:[[4,32],[-1,43],[5,55],[19,57],[30,48],[29,37],[18,32]] };
export const limits = [-47,-48,70,62];
export function inside([x,z], polygon) {
  let odd = false;
  for (let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [a,b]=polygon[i], [c,d]=polygon[j];
    if ((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) odd=!odd;
  }
  return odd;
}
export function onBridge([x,z], pad=0) {
  return Math.abs(x+18)<3.04-pad && z>=4 && z<=20;
}
export function height([x,z]) {
  return Math.abs(x+18)<3.54 && z>=4 && z<=20 ? 1.4 * Math.cos((z-12)*PI/16)**2 : 0;
}

export const buildings = [], pieces = [], obstacles = [], overhead = [], signs = [], lights = [];
function rect(at,w,d,angle=0,h=3.3) {
  const a = angle*rad;
  obstacles.push({at,w:w/2,d:d/2,angle,h,c:Math.cos(a),s:Math.sin(a)});
}
// Hanging things do not block a person's feet. The camera must still stay below or in front of them.
function raised(at,w,d,angle,bottom,h) {
  const a=angle*rad;
  overhead.push({at,w:w/2,d:d/2,angle,bottom,h,c:Math.cos(a),s:Math.sin(a)});
}
function piece(kind, at, angle=0, sx=1, sz=1, sy=1, y=0) {
  pieces.push({kind,at,angle,sx,sz,sy,y});
}
function sign(text, at, y, w, h, angle=0, style="shop") {
  signs.push({text,at,y,w,h,angle,style});
}
function lamp(at,y=2.5,scale=1,home="") {
  lights.push({at,y,scale,home});
  raised(at,.74*scale,.74*scale,0,y-.51*scale,y+.51*scale);
  if(y-.84*scale<1.82)rect(at,.19*scale,.19*scale,0,1.9);
}

// Rooms are entered through real openings. The shop kit faces south and is 8 × 6 m.
function room(id, title, at, angle=0, kind="Shop", width=8, depth=6) {
  const sx=width/8, sz=depth/6;
  const p=(u,v)=>local(at,angle,u*sx,v*sz);
  const wall=(x,z,w,d,h)=>rect(p(x,z),w*sx,d*sz,angle,h);
  const through = kind==="Tea" || kind==="Stage";
  const open = kind==="Stage";
  buildings.push({id,title,kind,at,angle,width,depth,through});
  piece(kind,at,angle,sx,sz);
  for(const side of [-1,1])raised(p(0,side*3),width,.83,angle,2.85,4.1);
  for (const side of [-1,1]) {
    // The inner wood lining and column bases project beyond the brick shell.
    wall(side*3.84,0,.54,6.17,3.71);
    for(const x of [1.18,3.74])wall(side*x,3.01,.415,.415,3.63);
    if(!through)wall(side*2.54,-2.47,2.14,.59,2.88);
    if(!open)wall(side*2.57,2.88,2.86,.25);
    else {
      wall(side*3.16,2.79,1.34,.5,3.5);
      wall(side*1.18,3.01,.28,.28,3.5);
    }
    if(through) wall(side*2.57,-2.88,2.86,.25);
    lamp(p(side*2.95,3.57),2.48,.88);
  }
  if(!through) wall(0,-2.88,8,.24);
  if(!through) wall(0,-1.47,4.51,1.06,1.05);
  if(kind==="Tea") for(const side of [-1,1]){
    wall(2.46*side,0,1.56,1.56,1.12);
    for(const s of [-1,1])wall(2.46*side,s*1.08,.68,.68,.49);
  }
  if(open) {
    wall(-2.3,-.65,1.26,.9,1.8);
    raised(p(-2.3,-.65),1.26*sx,.16*sz,angle,1.78,2.17);
  }
  sign(title,p(0,3.24),3.23,2.88*sx,.68,angle);
  return p;
}

export const shops=[
  ["ink","福笺年画",44,-1],["sweet","冰糖葫芦",33,-1],["rabbit","彩泥兔儿爷",21,-1],
  ["fan","风车铺",10,-1],["cloth","瑞锦庄",49,1],["cakes","京八件",38,1],
  ["brush","松竹笔庄",27,1],["strings","绒花铺",9,1]
];
for(const [id,name,u,side] of shops) {
  const angle=side<0?30:210;
  room(id,name,lane(u,side*7.05),angle);
}
piece("Paifang",lane(58),120);
for(const s of [-1,1]) {
  rect(lane(58,s*3.5),.7,.7,30,6);
  lamp(lane(58,s*2.82),3.37,1.15);
  sign("烟袋斜街",lane(58+s*.32),4.83,3.65,.9,s>0?120:-60,"blue");
}
piece("Tower",[42,-60]);
rect([42,-60],27,18,0,25);
sign("鼓楼",[42,-52.26],17.67,1.36,2.72,0,"tower");
for(const side of [-1,1]){
  for(const x of [2.113,6.34,10.567])lamp([42+side*x,-51.33],10.53,1.14);
  for(const x of [5.35,8.92])lamp([42+side*x,-53.08],18.04,.92);
}
piece("Drum",yearDrum.at,yearDrum.angle);
rect(yearDrum.at,2.04,1.26,yearDrum.angle,2.26);
piece("Bridge",bridge);
for(const side of [-1,1]) rect([-18+3.29*side,12],.37,15.8,0,1.1);
sign("银锭桥",[-18,4.01],.29,1.76,.38,180,"stone");

room("tea","望桥茶馆",[1.85,5.9],0,"Tea",9,6);
room("stage","春和戏台",[29,-9.1],0,"Stage",9,5.6);
room("hall","团圆堂",[32,.4],0,"Hall",11.6,6);
// The same relatives gather in the hall. Index by dish so the actor and the plate always agree.
export const table=[
  {id:"paper",at:[30.53,-1.955]},{id:"dinner",at:[31.41,-1.955]},
  {id:"home",at:[32.29,-1.955]},{id:"yan",at:[33.17,-1.955]}
];
for(const seat of table)if(seat.id!=="dinner")rect(seat.at,.71,.52,0,.36);
room("west","灶间",[23,8.35],90,"Shop",8.3,5.2);
room("east","剪纸房",[41,8.35],-90,"Shop",8.3,5.2);

function wall(at,length,angle=0) {
  piece("Wall",at,angle,length/4);
  rect(at,length,.41,angle,2.35);
  // Tiles project beyond both faces. The snow cap catches the camera above the bricks.
  raised(at,length+.03,.93,angle,2.24,2.655);
}
export const homes=[
  {id:"qiao",name:"乔奶奶|Granny Qiao",mark:"梅",at:[55,14],panel:"plum"},
  {id:"lu",name:"陆师傅|Master Lu",mark:"鱼",at:[55,1],panel:"fish"},
  {id:"yan",name:"小燕儿|Little Yan",mark:"燕",at:[55,-12],panel:"swallow"}
];
function gate(at, angle, id, label) {
  const p=(x,z)=>local(at,angle,x,z);
  piece("Gate",at,angle);
  raised(at,5.12,.93,angle,2.309,4.21);
  for(const s of [-1,1]) {
    rect(p(1.74*s,0),1.56,.58,angle);
    rect(p(1.046*s,-.72),.15,1.41,angle,2.46);
    rect(p(1.43*s,.63),.71,.91,angle,1);
    rect(p(2.21*s,.42),.28,.28,angle,3.31);
    lamp(p(s*2,.92),2.29,.91,id);
  }
  sign(label,p(0,.359),2.958,1.76,.456,angle,"gate");
}
for(const h of homes) {
  const z=h.at[1];
  gate(h.at,-90,h.id,h.mark+"院");
  for(const s of [-1,1])wall([55,z+s*4.5],4,-90);
  wall([62.5,z-6.5],15);
  room(h.id,h.name.split("|")[0]+"家",[66.5,z],-90,"Hall",9,5.9);
  wall([70,z],13,90);
}
wall([62.5,20.5],15);
export const potAt=[61.36,2.26],snowAt=[60.53,-10.72],teaAt=[1.22,5.05];
// Work diagonally so the finished snowman and Xue are both visible on arriving from the gate.
export const snowAngle=-63;
export const snowLine=(u,v=0)=>local(snowAt,snowAngle,u,v);
rect(potAt,.534,.534,0,.73);
rect(snowAt,.785,.785,0,1.34);
rect(teaAt,.73,.73,0,.89);
gate([38,17],0,"home","团圆院");
wall([44,7.1],19.8,90);
wall([20,7.1],19.8,90);
wall([32,-2.92],24);
wall([27.8,17],15.6);
wall([42.2,17],3.6);
wall([38,14.05],4.75);
sign("福",[38,14.23],1.3,1.36,1.36,0,"fu");
wall([16.6,4.9],10.8,90);
wall([10.7,10.28],12);
wall([7.5,-.5],9);
wall([47.4,-10.2],15,90);
wall([41,-17.7],12.8);
wall(lane(32,-12.2),10,30);
wall([-31,-9.7],14,32);
wall([-31,30],22,-8);
wall([-20,44],18,84);
wall([52,37],27,83);

// Gate-side sellers, bicycles, rails, jingling shop signs and lamps.
for(const [kind,at,angle,w,d,h] of [
  ["Stall",[45,-28],-74,3.1,1.5,2.6],["Windmill",[37,-29],124,1.3,.7,2.5],
  ["Stall",lane(30,3.02),210,2.9,1.38,2.6],["Windmill",lane(12,-3.31),30,1.3,.68,2.5],
  ["Stall",[12.5,15.6],170,3.12,1.4,2.6],["Bicycle",[45,4],90,2,.56,1.1],
  ["Bicycle",[53.9,9],-90,2,.56,1.1],["Bicycle",[-24,1],15,2,.56,1.1],
  ["Bicycle",lane(50,-3.5),30,2,.5,1.1],["Bicycle",[25,18],0,2,.5,1.1],
  ["Bench",[-27,22],180,2.7,.7,1],["Bench",[8,13],12,2.7,.7,1],
  ["Bench",[48,26],-42,2.7,.7,1],["Bench",[31.8,12.6],0,2.7,.7,1]
]){
  piece(kind,at,angle);
  rect(at,w,d,angle,h);
  if(kind==="Stall")raised(local(at,angle,0,.125),3.3,1.58,angle,2.1,2.715);
}
sign("冰糖葫芦",[12.64,14.84],1.967,1.93,.352,170,"blue");
sign("山楂红",[44.28,-27.8],2.006,2,.437,-74,"gate");
for (let u=4;u<58;u+=11) {
  for (const v of [-2,-.68,.68,2]) lamp(lane(u,v),4.36+v*v*.136,.72);
  piece("Cable",lane(u),30);
  for(const s of [-1,1])rect(lane(u,s*3.68),.105,.105,30,5.98);
}
for(const p of [[34,-39],[50,-39],[-23,4],[-13,4],[-23,20],[-13,21],[18,17],[47,18],[53,-21],[18,-5],[-6,8],[48,30],[-34,-4],[-30,24]]) {
  piece("Post",p);
  lamp(local(p,0,0,.71),2.84,1.02);
  rect(p,.36,.36,0,3.7);
}


export const trees=[
  [30,-36,1.08],[51,-35,1.1],[24,-40,1.3],[56,-45,.9],[31,-46,.85],[54,-26,1.2],
  [-12,5,.78],[-27,2,1.16],[-38,-9,1.2],[-22,-11,1.25],[-25,20,1.2],[-33,22,1.25],
  [-40,24,.87],[-12,25,.95],[-11,33,1.2],[-14,43,.91],[-15,49,.9],[-4,9.4,.8],
  [6.8,14,.86],[23,19.5,1.04],[33,23,.82],[42,33,.88],[45,44,.92],[43,56,1.18],
  [47,10,.77],[53,-6,.97],[49,-22,1.1],[53,19,1.1],[29,11.8,.76],[59,18,.78],[61,-4,.8],
  [59,-16,.81],[19,-9,1.08],[-13,-33,.99],[-8.72,-13.6,.8],[-19,-8,.91],[34,-14,.82],
  [7,7,.85],[16.9,13.6,.93],[46,-6,.94],[-29,27,.94],[-44,7+20,1.12]
];
for (const [i,[x,z,s]] of trees.entries()) {
  piece(i%3===1?"Jujube":"Willow",[x,z],137.51*i,s,s,s);
  rect([x,z],s*.86,s*.86,0,4);
  raised([x,z],1.69*s,1.69*s,0,s*2.32,s*4.9);
}
for(let n=0;n<20;n++) {
  const p=[-77+9.8*n,-55+Math.min(0,(n-11)*.3)];
  if(n<11 || n>14) piece("Row",p,0,1.03,1,1+n%4*.1);
  if(n<8) {
    const q=[-51+n*10,-45];
    piece("Row",q,0,1,1,.84); rect(q,9,6,0,4);
  }
  if(n<8){
    const edge=[75,-43+9.7*n];
    piece("Row",edge,-90,1.02,1,1);
    rect(edge,9.16,6,-90,4);
  }
}
for(const [x,z,angle,s=1] of [
  [-24,-19,24],[-15,-23,30],[-5,-28,30],[5,-32,30],[14,-36,30],
  [59,-28,-88],[60,-38,-90],[42,-14,180],[39,-7,180],[12.1,5,180,.8],
  [-60,26,180],[-50,27,180],[-39,34,180],[-30,36,180],[-25,46,90],[-24,56,94],
  [58,28,-90],[58,38,-90],[58,48,-90],[57,58,-90],[-22,67,160],[-12,72,160],
  [-2,78,165],[8,80,180],[28,78,200],[39,72,210],[50,64,230],
  [-38,-21,53],[-49,-32,40],[-63,-39,40],[-77,-42,32],[-90,-49,20],[-103,-50,15]
]) {
  piece("Row",[x,z],angle,s,1,1);
  rect([x,z],8.98*s,6,angle,4);
}

// Set the far shore against layered hills without occupying the play area.
for(let i=0;i<13;i++){
  const x=-55-i*6.1;
  piece("Willow",[x,25-Math.max(0,-x-58)*.255],i*61,1.2,1.2,1.22);
  if(i%2===0)piece("Row",[x,31-Math.max(0,-x-58)*.231],187,1.31,1,1.15);
  piece("Jujube",[x,-27-Math.max(0,-x-51)*.257],i*107,1.31,1.31,1.41);
  if(i!==3 && i!==4)piece("Row",[-136,-40+i*6.7],90,.81,1,.94+i%3*.13);
}
// Staggered roof lines and tree clumps on the two far banks, outside the walking limits.
piece("Pavilion",[18,76.4],178,1.21,1.17,1.21);
piece("Pavilion",[-135,-16.6],91,1.41,1.37,1.47);
for(let i=0;i<9;i++){
  const x=-16+i*9.3;
  piece("Row",[x,86+Math.cos(i)*2],181+i%3*4,1.075,1,1.16+.19*(i%4));
}
for(const [x,z] of [[-18,62],[-8,68],[.5,73],[4.5,75],[11.8,74.4],[23.7,73],[25.7,70.5],
  [33,68.7],[35.4,68.2],[38.2,63.4],[43.4,61.3],[52,54.7],[51.1,44.1],[-126,2.1],[-127,-34.1],[-132,-4.6]]) {
  const scale=1.16+Math.abs(Math.cos(x))* .52;
  piece(Math.floor(x)%2?"Jujube":"Willow",[x,z],x*13,scale,scale,scale);
  if(x>=limits[0]-1 && z<=limits[3]+1) {
    trees.push([x,z,scale]);
    rect([x,z],scale*.66,scale*.66,0,4);
  }
}

const stop=(id,name,activity,at,yaw,npc,line,reach=2.3)=>({id,name,activity,at,yaw,npc,line,reach});
export const stops = [
  stop("drum","鼓楼街口|Drum Tower","听鼓找街口|Follow the drum",entrance,-2,"田大爷|Mr Tian","听，鼓声顺着胡同拐弯儿了。|Hear that drum echo down the lane?",3.4),
  stop("lane","烟袋斜街|Yandai Street","寻三块老幌子|Hunt for shop signs",lane(55),-120,"豆豆|Dou","跟着蓝布幌、红果串和兔耳朵走。|Look for a print, fruit and rabbit ears.",3),
  stop("ink","年画铺|Print shop","套色印年画|Print a door guardian",lane(44,-6.7),-30,"韩掌柜|Han","找准版角儿，再拿手掌匀匀地压。|Line up the corners, then press evenly.",2.05),
  stop("sweet","糖葫芦铺|Candy shop","穿串儿蘸糖|Make tanghulu",lane(33,-6.7),-30,"杏姐|Xing","酸的甜的都给您留着呢。|I saved the tart ones and the sweet ones.",2.05),
  stop("rabbit","兔儿爷铺|Clay workshop","彩绘兔儿爷|Paint Lord Rabbit",lane(21,-6.7),-30,"曹师傅|Master Cao","这位中秋老朋友，咱们过年也请他来坐坐。|Our Mid-Autumn friend is visiting for New Year.",2.05),
  stop("bridge","银锭桥|Yinding Bridge","银锭观山|Frame the Western Hills",bridge,-71,"小堇|Jin","朝西北瞧，桥栏那头就是西山。|Look northwest over the railing for the Western Hills.",3.3),
  stop("sound","后海沿岸|Houhai shore","拾三声过年|Collect three sounds",[-26,24],-40,"听风叔|Uncle Feng","风、冰、脚步，您听哪样先开口？|Wind, ice and footsteps. What starts your tune?",3.1),
  stop("tea","望桥茶馆|Tea house","听一段年书|Finish a tea story",[1.85,5.9],-84,"白先生|Bai","故事短，茶得慢慢喝。|A quick story over a slow cup of tea."),
  stop("stage","春和小戏台|Spring stage","敲锣演皮影|Play shadow puppets",[29,-9.1],0,"燕儿妈|Director Yan","您挑一出戏，咱俩一人一根杆儿。|Choose a scene and work the two rods together."),
  stop("ice","前海冰场|Qianhai rink","撑冰车穿灯门|Ride an ice sled",[15.4,17.57],177,"石头|Shi","两手一撑，松劲儿滑，围着冰场兜个圈。|Push, then glide. Follow the lanterns around.",2.8),
  stop("stone","门墩胡同|Gatepost Lane","认门墩找街坊|Match the gate stones",[50,7],86,"冬冬|Dongdong","咱家门口儿的石头上，藏着什么呀？|Can you match the carved stones by the doors?",3.1),
  stop("home","团圆院|Family courtyard","擀皮包饺子|Fold dumplings",[23.25,8.35],-90,"姥姥|Grandma","皮儿边上薄，中间厚，咱一块儿包。|Keep the centre thick and roll the edges thin."),
  stop("paper","东厢剪纸房|Paper studio","剪羊年窗花|Cut a window flower",[40.68,8.35],90,"小姨|Auntie","把红纸折起来，一剪子就开一圈花儿。|Fold the paper. Every cut makes a ring of petals."),
  stop("dinner","正房年夜饭|Reunion hall","上菜开席|Set the reunion table",[32,.76],0,"舅舅|Uncle","看谁招手，把热菜递过去。|Serve the family member waving to you."),
  ...homes.map(({id,name,at,mark})=>stop(id,mark+"院 · "+name.split("|")[0]+"|"+name.split("|")[1],
    ({qiao:"跟奶奶拉糖瓜|Pull malt candy",lu:"跟师傅扎风车|Make a pinwheel",yan:"陪小燕儿挑灯|Make a lantern"})[id],
    [53.16,at[1]],90,name,({
      qiao:"院里踢毽子，进屋跟奶奶抻麦芽糖。|Kick a shuttlecock outside, then stretch malt sugar with Granny.",
      lu:"院里投壶，进屋给小风车装彩叶。|Toss arrows in the yard, then fit the vanes of a pinwheel.",
      yan:"院里堆雪人，进屋帮小燕儿把灯点起来。|Build a snowman outside, then help Yan light a lantern."
    })[id],2.55))
];
export const places=Object.fromEntries(stops.map(s=>[s.id,s]));
export const signWalk = [44,33,21].map(u=>lane(u,-2.06));

// These short encounters belong to the surrounding shops and yards. No extra stamps are needed.
const counters={
  fan:["风车铺|Pinwheels","试风车|Spin a pinwheel","杨叔|Uncle Yang","试试往两边拨，哪扇转得快？|Flick the wheels both ways. Which spins faster?"],
  cloth:["瑞锦庄|Brocade shop","试围巾|Try a scarf","锦姨|Aunt Jin","湖边风大，挑条围巾再走吧。|Pick a scarf for the wind off the lake."],
  cakes:["京八件|Beijing pastries","装点心盒|Pack pastries","何掌柜|Mr He","给家里人拼盒点心，四样都尝尝。|Pack four kinds of pastries to share at home."],
  brush:["松竹笔庄|Brush shop","落个福印|Stamp a blessing","林师傅|Master Lin","来，沾上朱砂，咱们一块儿按个福。|Ink the seal and press a blessing with me."],
  strings:["绒花铺|Velvet flowers","簪绒花|Wear a flower","红姐|Hong","簪一朵绒花，戴着去串门儿。|Wear a velvet flower to visit your neighbours."]
};
export const rooms=Object.fromEntries(buildings.map(b=>[({west:"home",east:"paper",hall:"dinner"})[b.id]||b.id,b]));
export const yards=[
  stop("jian","梅院 · 毽子|Plum yard","踢毽子|Kick back",[59.44,13.7],90,"小满|Xiaoman","咱俩对着踢，等毽子落到脚边！|Kick it back as it drops by your toe!",2.18),
  stop("pitch","鱼院 · 投壶|Carp yard","投壶|Pitch pot",[59.44,.7],90,"石榴|Shiliu","看准壶口，跟我投两支箭。|Aim for the pot. Can you land two arrows?",2.18),
  stop("snow","燕院 · 堆雪|Swallow yard","堆雪人|Build a snowman",[59.44,-11.37],90,"阿雪|Xue","来搭把手，咱俩滚个大雪球！|Help me roll a big snowball!",2.18)
];
export const shopsWithHosts=Object.keys(counters).map(id=>{
  const b=rooms[id], [name,activity,npc,line]=counters[id];
  return stop(id,name,activity,b.at,-b.angle,npc,line);
});
export function companion(id) {
  const gate=homes.findIndex(h=>h.id===id), side=yards.findIndex(y=>y.id===id);
  if(gate>=0)return yards[gate];
  if(side>=0)return places[homes[side].id];
}
export const sites=Object.fromEntries([...stops,...yards,...shopsWithHosts].map(s=>[s.id,s]));
export function roomAt(pos){
  return buildings.find(b=>{
    const [x,z]=relative(pos,b);
    return Math.abs(x)<b.width/2 && Math.abs(z)<b.depth/2;
  });
}
export function nearby(pos) {
  const inside=roomAt(pos);
  if(inside)return sites[({west:"home",east:"paper",hall:"dinner"})[inside.id]||inside.id];
  for(const [i,h] of homes.entries()){
    if(pos[0]>55 && pos[0]<70 && Math.abs(pos[1]-h.at[1])<6.3){
      const yard=yards[i];
      return distance(pos,yard.at)<yard.reach || distance(pos,[60.95,h.at[1]+(i===2?1.24:-1)])<2 ? yard:places[h.id];
    }
  }
  let nearest, min=Infinity;
  for(const spot of stops) {
    if(rooms[spot.id]&&!homes.some(h=>h.id===spot.id))continue;
    const d=distance(spot.at,pos);
    if(d<spot.reach && d<min) { min=d; nearest=spot; }
  }
  for(const [id,b] of Object.entries(rooms)) {
    const [x,z]=relative(pos,b);
    if(Math.abs(x)<1.36 && z>=b.depth*.5 && z<b.depth*.5+1.5)return sites[id];
  }
  return nearest || (distance(pos,yearDrum.at)<3.5?places.drum:undefined);
}
