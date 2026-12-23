// Metres. East = +x, north = +y. The Blender assembly, map and navigator all
// use these same footprints. Distances are compressed for a walk, not a survey.
export const bounds = [-43, -55, 43, 43];
export const spawn = [8, -50.5, -22];
export const bridge = { x: -3, center: -40, radius: 5.4, width: 3.2, lift: 1.56 };
export const lake = [
  [-38, -23], [38, -23], [39, -26], [38, -31], [35, -36],
  [30, -40], [22, -44], [14, -46], [5, -48], [-9, -48],
  [-18, -46], [-28, -42], [-35, -36], [-39, -30],
];
export const pond = [
  [-12, 19], [12, 19], [12.3, 16], [12, 13], [10.6, 10],
  [8, 7.5], [5, 5.9], [2, 5.1], [0, 5], [-3, 5.3],
  [-6, 6.3], [-9, 8.2], [-11, 10.5], [-12, 13], [-12.4, 16],
];
// Downstream order. Only one branch of the real water network is portrayed.
export const channels = [
  [[-45, 34], [-31, 34], [-31, 17], [-14.5, 17], [-14.5, 13], [-11, 13]],
  [[0, 6], [0, 0], [-17, 0], [-17, -12], [-10, -12], [-10, -24]],
];
export const ditch = 1.12;
// Crossing centres, width, depth. Wider decking over the two ends of the pond.
export const slabs = [
  [-38, 34, 2, 1.85], [-31, 30, 1.84, 2.6], [-31, 22, 1.84, 1.8],
  [-23, 17, 2.4, 1.84], [-16.5, 17, 1.8, 1.84], [-14.5, 15, 1.84, 1.8],
  [-13.3, 13, 1.7, 1.84], [0, 3, 1.84, 2.25], [-4, 0, 1.9, 1.84],
  [-10, 0, 2.6, 1.84], [-17, -3, 1.84, 2.2], [-17, -9, 1.84, 1.9],
  [-14, -12, 2.2, 1.84], [-10, -16, 1.84, 2], [-10, -21, 1.84, 2.2],
];

// Front threshold, size and rotation about the vertical. Zero faces the lake.
// Passage houses have through doors. Upper galleries have a climbable stair.
export const rooms = [
  ["academy", -24, -19, 12, 10, 0, "南湖书院"],
  ["inn", -9, -10, 10, 8, 0, "归燕客栈", "loft"],
  ["paper", -24, 3, 10, 9, 0, "春联铺", "through"],
  ["carving", -22, 21, 12, 10, 0, "承志堂"],
  ["hall", 0, 22, 12, 10, 0, "乐叙堂"],
  ["breakfast", 25, -19, 10, 7, 0, "徽味早点", "through"],
  ["lantern", 18, -5, 10, 10, -90, "鱼灯工坊", "through"],
  ["window", 16, 13, 10, 9, -90, "月沼小楼", "loft"],
  ["tea", 18, 31, 11, 9, 0, "听泉茶庄", "through"],
].map(([id, x, y, w, d, rotation, sign, kind]) => ({
  id, x, y, w, d, rotation, sign, through: kind === "through" || id === "inn", loft: kind === "loft",
  // The inn has a ground-level passage beneath the gallery. Its upstairs
  // walk ends at a return rail on the east side of the through entrance.
  galleryMin: id === "inn" ? 1.35 : -w/2,
}));

// Closed neighbouring dwellings. Coordinates give outer bounds, eaves and aspect.
export const homes = [
  [-43,-19,-38,-10,5.1,0], [-38,-19,-31,-10,6.6,0],
  [-17.5,-18.8,-12,-14,4.7,0], [-8,-19.25,-1,-14.2,5.3,0],
  [-1,-18.8,6,-12.7,7.0,0], [6,-19,12,-13.4,5.8,0],
  [12,-18.5,17.3,-12.5,4.4,0], [32,-19,39,-11.8,6.4,0],
  [39,-18.8,47,-11.5,5.2,0], [-42,-7,-33,1,5.7,90],
  [-42,1,-33,8,4.2,90], [-42,8,-33,15,6.2,90],
  [-43,15,-36,21,4.8,90], [-29,-6.5,-20,-1.2,4.6,90],
  [-1.5,-10,5.4,-3.2,6.4,180], [5.4,-10,10.9,-3.2,4.4,180],
  [10.9,-10,14.4,-3.2,5.7,90], [31,-9.5,39,-3,5.1,-90],
  [31,-3,39,3,6.2,-90], [2,1.8,8,3.9,4.4,180],
  [8,1.8,14,4.7,5.4,180], [-14,2,-8.6,4.8,4.6,180],
  [-8.6,2,-3.5,3.9,5.3,180], [-18.8,7,-16.7,14.8,5.4,90],
  [-14.5,22,-6.2,29,6.4,0], [6.2,22,11.8,29.5,5.2,0],
  [11.8,22,16.2,27.1,6.7,0], [16.2,22,23.9,27.1,4.7,0],
  [27.2,6.2,32,13.7,4.7,90], [27.2,13.7,32,20,6.3,90],
  [38,6,45,13,5.6,-90], [38,13,45,21,4.3,-90],
  [38,21,45,29,6.3,-90], [38,29,45,37,4.8,-90],
  [26,34,31.1,42,5.3,0], [31.1,35,37.7,42,6.2,0],
  [-29,34,-20,41,4.7,0], [-20,34,-11,42,6.0,0],
  [-11,34,-4,42,5.2,0], [-4,35,3,42,5.8,0], [3,34,10,43,5.1,0],
];
export const trees = [
  [-39,29,2.15,"old"], [-34.8,30,1.7,"old"], [-38,24,1.2,"pine"],
  [-34,-20.6,1.22,"pine"], [-19,-20.3,1.17,"plum"], [-11.7,-20.6,1.28,"pine"],
  [9,-20.8,1.1,"plum"], [18.7,-18.9,1.3,"pine"], [32,-20.6,1.16,"plum"],
  [-8.5,-50.9,1.7,"pine"], [1.35,-49.66,.96,"plum"], [-23,-46,1.15,"plum"], [13.7,-48.5,1.55,"plum"],
  [28,-44.4,1.5,"pine"], [-33,-39.7,1.6,"pine"], [36,-39,1.3,"plum"],
  [-15.8,8,1.1,"plum"], [14.6,6.2,0.91,"pine"], [10.8,21.2,0.83,"plum"],
  [-28.5,15,1.12,"pine"], [25,30.5,1.12,"plum"], [10,31,1.25,"pine"],
  [-29.9,-8,1,"plum"], [30,4.8,1.27,"pine"], [-34,37.2,1.5,"pine"],
];
export const stands = [
  [29, 22.8, "年糕"], [29, 26.9, "桔子"], [29, 31, "春糖"],
  [36.5, 24.8, "烧饼"], [36.5, 29.1, "干笋"],
];
export const room = (id) => rooms.find((item) => item.id === id);
export function world(r, u, v) {
  const a = r.rotation * Math.PI / 180;
  return [r.x + u*Math.cos(a) - v*Math.sin(a), r.y + u*Math.sin(a) + v*Math.cos(a)];
}
export function inside(r, x, y) {
  const a = r.rotation * Math.PI / 180;
  return [(x-r.x)*Math.cos(a) + (y-r.y)*Math.sin(a), (y-r.y)*Math.cos(a) - (x-r.x)*Math.sin(a)];
}
export const stairHeight = 3.08;
export function heightAt(x, y) {
  if (Math.abs(x-bridge.x) < bridge.width/2 && Math.abs(y-bridge.center) < bridge.radius) {
    const t = (y-bridge.center)/bridge.radius;
    return bridge.lift*(1-t*t);
  }
  for (const r of rooms) {
    if (!r.loft) continue;
    const [u,v] = inside(r,x,y);
    if (Math.abs(u)>r.w/2 || v<1 || v>r.d) continue;
    if (v >= r.d-2) return u>r.galleryMin?stairHeight:0;
    if (u > r.w/2-2.1) return (v-1)/(r.d-3)*stairHeight;
  }
  return 0;
}

// Place action anchors and approach bearings. The right-hand column is the
// resident's invitation, also used as a hint on the illustrated wayfinder.
export const places = [
  ["bridge","南湖画桥|Painted Bridge",-3,-40,0,"画桥留影|Frame the arch","阿望|Wang","走到桥顶，我在岸边替你掌镜。|Climb to the crest. I’ll take a picture from shore."],
  ["shore","南湖岸|South Lake",-3,-21,0,"认一认湖岸|Read the shore","采苓|Ling","从湖边望过去，哪一重是马头墙？|Can you pick out the stepped gables?"],
  ["academy","南湖书院|South Lake Academy",-24,-14,0,"写藏书笺|Brush a bookplate","方先生|Mr Fang","沿着笔画写个字，夹进新年的第一本书。|Trace a character for your first book of the year."],
  ["canal","水圳窄巷|Water Lane",-15.2,-7,0,"逆水寻月|Trace the current","小满|Xiaoman","认准漂来的梅花，逆着水走，两道弯就见月沼。|Follow the plum petals upstream around two bends."],
  ["moon","月沼南岸|Moon Pond",0,3.6,0,"拍月沼倒影|Catch a reflection","阿望|Wang","我把灯举高些，你来找水里的另一条鱼。|I’ll lift the lantern. Find its twin in the water."],
  ["corner","临水转角|Waterside Bend",14,12.7,158,"檐下听鼓|Find the drums","小满|Xiaoman","哪边敲起了鼓？看檐下的灯穗也能认路。|Where are the drums? The tassels give it away."],
  ["hall","乐叙堂|Lexu Hall",0,25.5,0,"看门楼|Study the gate","汪伯|Uncle Wang","留意头顶的梁架，再回望门楼。|Look up at the beams, then back at the gate."],
  ["carving","承志堂|Chengzhi Hall",-22,26,0,"提灯寻三朵梅花|Find three plum blossoms","程师傅|Cheng","提灯照亮木雕，找齐三朵五瓣梅，拓一枚书签。|Light up the carving. Find three blossoms to print a bookmark."],
  ["trees","古树村口|Old Trees",-36.8,26.8,0,"相约树下|Mark a meeting place","桂婶|Aunt Gui","两棵古树像牛角。把相约的地方留在路牌上吧。|Two old trees like ox horns. Leave a sign for a friend."],
  ["market","年货街|New Year Market",31.38,26.95,-90,"逛摊买年货|Shop the stalls","桂婶|Aunt Gui","走近摊主就能买。用十二张券，挑三样带回家。|Walk up to each vendor. Pick three treats with twelve vouchers."],
  ["breakfast","徽味早点铺|Breakfast Kitchen",25,-15.5,0,"买份年早点|Order breakfast","蒋阿婆|Granny Jiang","烧饼刚出炉，给你包几个？|The cakes are hot. How many shall I wrap?"],
  ["lantern","鱼灯工坊|Fish Lantern Studio",22.5,-5,90,"扎一盏鱼灯|Make a fish lantern","篾匠阿竹|A-Zhu","弯竹作骨，糊纸点鳞。今晚你来领灯。|Bend the hoops, colour the scales and lead our walk."],
  ["paper","春联铺|Couplet Shop",-24,7.3,0,"挥毫写春联|Brush couplets","方先生|Mr Fang","蘸一笔金墨，写一副春联，盖上福印。|Use gold ink and seal your couplets."],
  ["window","月沼小楼|Pond Café",23.8,13,-90,"窗边盲品|Taste by the window","采苓|Ling","进门靠右上木梯，推开格窗，坐下尝一口。|Take the stairs on the right. Open the window and have a sip."],
  ["tea","听泉茶庄|Tea Courtyard",18,35.3,0,"试两泡茶|Brew two infusions","汪婆婆|Granny Wang","头泡闻香，二泡回甘。慢慢喝，也能盖团圆章。|Try two infusions at your own pace for the reunion seal."],
  ["inn","天井民宿|Skywell Inn",-9,-7.74,180,"挂灯贴春联|Dress the courtyard","桂婶|Aunt Gui","来，把带回家的年味都摆在天井里。|What shall we put up in the courtyard?"],
].map(([id,name,x,y,yaw,action,host,line],index) => ({
  id,name,x,y,yaw,action,host,line,number:index+1,indoor:!!room(id),
  real:["bridge","shore","academy","canal","moon","hall","carving","trees"].includes(id),
}));
export const byId = Object.fromEntries(places.map(p => [p.id,p]));
export const waterTrail = [[-15.2,-7],[-15.2,-1.4],[0,-1.4],[0,3.6]];
export const parade = [
  [16,-5],[16,0],[15.7,5.4],[12,8.4],[14,13],[13.8,20.4],
  [0,20.4],[-13.3,20.4],[-13.3,13],[-10,7],[-6,5.3],[0,3.6],
  [0,-1.4],[16,-1.4],[16,-20.8],[-3,-21],[-3,-44.5],
];

// The footprint is also used to place the actual furniture in the model.
export const furniture = [
  ["academy", -2.9,6.7,2.3,1,"desk"], ["academy",2.9,6.7,2.3,1,"desk"],
  ["academy",0,8.6,3.3,1,"books"], ["lantern",0,7.6,3.7,1.1,"craft"],
  ["lantern",-3.85,3.5,1,3.2,"paper"], ["inn",-3.3,2.1,1.15,1.15,"jar"],
  ["inn",-3.3,4.8,1.65,1.6,"table"], ["tea", -3.5,4.6,2.2,2.2,"tea"],
  ["tea",3.6,5,2,2,"tea"], ["window",-3.4,3,1.45,3.4,"cafe"],
  ["carving",0,8.7,5,1,"screen"], ["paper",-3.5,4.6,1.5,4,"paper"],
  ["paper",3.5,4.6,1.5,4,"desk"], ["breakfast",-3.25,3.5,2,3,"stove"],
  ["breakfast",3.25,3.5,2,2,"table"], ["hall",-4,7,0.4,0.4,"column"],
  ["hall",4,7,0.4,0.4,"column"],
];
