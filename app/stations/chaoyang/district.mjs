// +x east, +y north in the Blender plan and navigation. Three uses (x, height, -y).
export const MAIN = ["square", "turn", "finale", "drum", "card", "terrace"];
export const EXTRAS = ["tea", "gong", "kueh"];
export const ORDER = [...MAIN, ...EXTRAS];
export const RAD = Math.PI / 180;
export const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
export const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const radiansTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t);

const spotIds = ["drum", "card", "tea", "gong", "square", "turn"];
const stories = {
  kueh: {
    action: "做红桃粿|Make a peach cake", label: "红桃粿|Cakes", tilt: -4,
    host: "粿婶|Auntie Lin", prize: "桃粿出笼|Fresh peach cake",
    line: "小碗捏好，包上糯米馅，再压进木印里。你瞧，一枚桃子就出来了。|Cup the dough, add the rice filling and press the wooden mould to shape a peach.",
  },
  square: {
    action: "塔下听头鼓|Hear the first beat", label: "文光塔|Pagoda", tilt: 20,
    host: "阿澄|Cheng", prize: "塔下头鼓|First beat",
    line: "抬头看，塔尖有颗红葫芦。咱们从塔下听四声鼓，等第一排起步。|Look up for the red gourd. Listen for four beats as the front row steps out.",
  },
  turn: {
    action: "跟着鼓声逛街|Follow the troupe", label: "巡游转角|The bend", tilt: 1,
    host: "阿澄|Cheng", prize: "转角跟队|At the bend",
    line: "站在街边，看看前排转弯时，后排是怎么跟上的。|Stand at the kerb and watch how the back rows follow the first pair around the bend.",
  },
  finale: {
    action: "看终场合演|Frame the finale", label: "体育中心|Field", tilt: 2,
    host: "小林|Lin", prize: "终场相会|Reunion",
    line: "把看台和队伍一起拍进去吧。等大家挥手，咱们拍一张！|Fit the stands and the troupe in the frame. Catch the wave!",
  },
  drum: {
    action: "合鼓与踏步|Drum and step", label: "合鼓堂|Drums", tilt: -8,
    host: "阿胜|Sheng", prize: "合鼓小样|Duet recording",
    line: "我来踏步，你来击鼓。想换个位置，或是约朋友一起，都行。|You drum and I’ll step. We can swap roles, or you can play with a friend.",
  },
  card: {
    action: "拓一张锣鼓年笺|Print a card", label: "年礼坊|Prints", tilt: -10,
    host: "惠姨|Auntie Hui", prize: "手作年笺|Handmade card",
    line: "把鼓纹拓上红纸，给家里捎句话。最后这方小印，留给你自己盖。|Rub a pattern onto red paper and choose a wish for home. Leave room for your seal.",
  },
  terrace: {
    action: "年夜合影|Lantern portrait", label: "歇脚台|Terrace", tilt: 20,
    host: "小林|Lin", prize: "年夜留影|Lantern portrait",
    line: "转过身，整座塔都在灯下。白天也能借一晚灯火拍张照。|Turn around and the whole pagoda comes into view. You can borrow the evening light by day.",
  },
  tea: {
    action: "分茶待客|Share the tea", label: "工夫茶|Tea", tilt: -12,
    host: "惠姨|Auntie Hui", prize: "三杯暖茶|Three cups",
    line: "过年好，坐低食茶。三只杯子来回斟，茶色才匀。|Happy New Year. Sit for a cup of tea. Pour a little into each cup in turn.",
  },
  gong: {
    action: "听音寻锣|Echo the gongs", label: "锣鼓铺|Gongs", tilt: -7,
    host: "阿胜|Sheng", prize: "锣声回响|Gong echo",
    line: "大锣低，小锣亮。听我敲一遍，再试着把这句接下去。|The big gong is deep, the small one bright. Listen, then play the phrase back.",
  },
};

// Match instrument_table("gong") in model.py. Each suspended gong has its
// own size and centre, and the front of the brass is just ahead of the stand.
// One projection drives both the hit areas and the mallet contact points.
export const rack = [-2.64,0,2.64].map(offset=>{
  const scale=1-.085*offset;
  return { x:-16.96+.15*scale, y:-30+offset, h:.092+1.03*scale, radius:.68*scale };
});
export function gongView(aspect) {
  const x=-11.78,h=1.12;
  const span=Math.max(4.88,8.94/aspect);
  const slope=span/(2*(x+16.81));
  return {x,h,fov:Math.atan(slope)*360/Math.PI,targets:rack.map(g=>{
    const height=2*(x-g.x)*slope;
    return {left:.5+(g.y+30)/(aspect*height),top:.5+(h-g.h)/height,
      diameter:2*g.radius/height};
  })};
}

export function district(zone) {
  // The cake stall stands under the existing red-peach shop sign. Its serving
  // counter belongs to this station runtime, not the legacy six-spot walk.
  const cake = { id: "kueh", name: "红桃粿铺|Peach cake stall", pos: [-6.52,16.8], yaw: -90,
    hint: "选馅、捏合、压桃印|Fill, fold and stamp" };
  const stops = Object.fromEntries([...zone.spots, ...zone.extra, cake].map(p => {
    const id = spotIds[p.id] ?? p.id;
    return [id, { ...p, id, ...stories[id], yaw: p.yaw * RAD, pitch: stories[id].tilt * RAD }];
  }));
  return { ...zone, stops, blocks: [...zone.blocks, [-10.97,15.24,-8.49,18.36]], route: makeRoute(zone.parade) };
}

export function makeRoute(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]));
  const total = lengths.at(-1);
  const at = value => {
    const s = clamp(value, 0, total);
    const i = Math.max(1, lengths.findIndex(v => v >= s));
    const t = (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
    return points[i].map((x, n) => mix(points[i - 1][n], x, t));
  };
  const heading = s => radiansTo(at(s - 1.5), at(s + 1.5));
  return { lengths, total, at, heading };
}

export const nearby = (stops, pos) => ORDER.find(id =>
  distance(stops[id].pos, pos) < ({ square: 3.3, finale: 4.2, turn: 3.75, terrace: 3 }[id] ?? 1.77));

export function location([x, y]) {
  // Walking past the interactive table still leaves the player inside the room.
  if (Math.abs(x - 57) < 4.93 && y > -35 && y < -26.8) return "年礼坊|Print studio";
  if (x < -11 && x > -19.2) {
    if (Math.abs(y + 4) < 4.93) return "工夫茶|Gongfu tea";
    if (Math.abs(y + 17) < 4.93) return "合鼓堂|Drum hall";
    if (Math.abs(y + 30) < 4.93) return "锣鼓铺|Gong shop";
  }
  if (x < -4.3 && Math.abs(y - 16.8) < 3.5) return "红桃粿铺|Peach cake stall";
  if (x > 73 && y < -51) return "潮阳体育中心|Sports centre";
  if (x > 25.4 && x < 35.6) return "新华路桥头|Xinhua bridge";
  if (x > 23 && y > -38) return "年礼坊街口|Print studio lane";
  if (y < -38) return x > 4 ? "新华路|Xinhua Road" : "中华路转角|Zhonghua bend";
  if (x < -10) return "铺前小巷|Shop lane";
  if (x > 10 && y < -14) return "歇脚台|Viewing terrace";
  if (y > -12 && x > 2) return "文光塔广场|Wenguang Square";
  return "中华路|Zhonghua Road";
}
