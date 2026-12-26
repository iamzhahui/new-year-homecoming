// One metre per unit in the game. X runs east, Z runs south. The crossing and
// footpaths are compressed for play. They are not directions for the real sites.
export const TAU = 2 * Math.PI;
export const clamp = (a, l = 0, h = 1) => Math.max(l, Math.min(h, a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const heading = (dx, dz) => Math.atan2(dx, -dz);
export const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
export function random(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223;
    return (seed >>> 0) / 4294967296;
  };
}

export const REGIONS = {
  coast: { name: '海棠湾|Haitang Bay', scene: 'bay', home: 'pier', bounds: [-223, -37, -178, 37] },
  island: { name: '蜈支洲岛|Wuzhizhou', scene: 'bay', home: 'landing', bounds: [-8, -34, 65, 30] },
  park: {
    name: '亚特兰蒂斯水世界|Aquaventure',
    scene: 'park',
    home: 'parkGate',
    bounds: [-43, -43, 43, 43],
  },
  cape: { name: '天涯海角|Tianya Haijiao', scene: 'cape', home: 'capeGate', bounds: [-36, -28, 36, 26] },
  town: { name: '崖州古城|Yazhou', scene: 'town', home: 'townGate', bounds: [-28, -34, 28, 34] },
};

// [id, district, interaction point, facing in degrees, title, verb, guide, line]
const places = [
  [
    'pier',
    'coast',
    -36,
    0,
    90,
    '海棠湾码头|Bay pier',
    '乘船上岛|Set sail',
    '船长阿海|Captain Hai',
    '头班船给你留了靠窗的位置。海上转个身，还能看见这条栈桥。|I saved you a window seat. Look back for this pier as we sail.',
  ],
  [
    'cooler',
    'coast',
    -46,
    -10,
    -90,
    '阿婆的清补凉|Grandma’s dessert',
    '调一碗清补凉|Mix a bowl',
    '秀兰阿婆|Lan',
    '椰奶给你备好了。红豆、绿豆、通心粉，今天给谁多舀一勺？|The coconut milk is ready. Who gets an extra scoop today?',
  ],
  [
    'post',
    'coast',
    -47,
    11,
    -90,
    '海风邮局|Sea breeze post',
    '印羊纹年笺|Make a card',
    '小椰|Ye',
    '给我一张你拍的海，我来替你盖个羊年邮戳。|Bring me a photo of the sea for a Year of the Goat postmark.',
  ],
  [
    'veranda',
    'coast',
    -40,
    21,
    82,
    '椰影海岸|Coconut beach',
    '坐下听海|Rest by the sea',
    '阿珊|Shan',
    '挑个椰子，在这儿坐会儿。潮退了，沙上会留下细细一条银边。|Pick a coconut and sit down. Look for the silver rim left by the tide.',
  ],
  [
    'shuttle',
    'coast',
    -46,
    -25,
    0,
    '海棠湾接驳站|Bay shuttle',
    '去水世界|Visit Aquaventure',
    '阿满|Man',
    '想看鲨鱼就坐慢筏。要比速度，直接去找六条彩虹滑道。|Take the slow tube for sharks, or look for six bright racing lanes.',
  ],
  [
    'west',
    'coast',
    -48,
    28,
    180,
    '西行车站|Westbound stop',
    '去山海年市|Explore the west',
    '阿梨|Li',
    '往西去天涯海角看落日，再到崖州剪张窗花带回家。|Head west for sunset, then fold a paper cutting in Yazhou.',
  ],
  [
    'landing',
    'island',
    11,
    -8,
    -90,
    '登岛栈桥|Island pier',
    '坐船回海棠湾|Sail back',
    '船员小舟|Zhou',
    '沿白沙滩往东去玩水，想看日出就往东南的岩顶走。|Follow the northern beach for watersports or head southeast for sunrise.',
  ],
  [
    'reef',
    'island',
    24,
    14,
    151,
    '珊瑚海底花园|Coral garden',
    '潜入海底|Dive in',
    '潜导阿珊|Shan',
    '船型鱼礁旁常有鱼群。把它们拍进图鉴，珊瑚留在海里。|Watch for fish beside the boat reef. Take photos and leave the coral in place.',
  ],
  [
    'rock',
    'island',
    49,
    11,
    108,
    '观日岩|Sunrise Rock',
    '框住第一束光|Frame the dawn',
    '阿黎|Li',
    '你瞧，脚下那块石头像不像一只游向朝阳的海龟？|Can you spot a turtle swimming into the sun in the rocks below?',
  ],
  [
    'jet',
    'island',
    20,
    -18,
    0,
    '摩托艇|Jet ski',
    '绕浪送年信|Deliver sea mail',
    '阿勇|Yong',
    '沿着金色浮标送信。见到红浪先松油门，别让海水打湿信封。|Slalom through the buoys. Ease off at red waves to keep the mail dry.',
  ],
  [
    'fly',
    'island',
    33,
    -22,
    0,
    '海天飞舞|Flyboard',
    '水花写福|Paint with spray',
    '小夏|Xia',
    '跟着水柱起落，给海面上这个福字添三笔。|Rise with the jets and add three strokes to the blessing.',
  ],
  [
    'surf',
    'island',
    47,
    -18,
    0,
    '动力冲浪板|Power surf',
    '追浪穿灯门|Surf the gates',
    '阿浪|Lang',
    '走外线能兜个大弯。想玩急转就选内线，错过灯门也能继续。|Try wide turns outside or tight cuts inside. Missed gates are fine.',
  ],
  [
    'bridge',
    'island',
    13,
    4,
    -90,
    '情人桥|Lovers’ Bridge',
    '系一对风铃|Tune wind chimes',
    '阿宁|Ning',
    '这边是海风，那边是潮声。敲一串挂在桥头的风铃，带回去给家里人听。|Play the chimes between the breeze and the tide. Keep a tune for home.',
  ],
  [
    'parkGate',
    'park',
    0,
    32,
    0,
    '水世界入口|Park entrance',
    '返回海棠湾|Back to the bay',
    '阿满|Man',
    '两座塔中间是戏水区。所有滑道都能选平稳视角。|Find the splash area between the towers. Every slide has a steady view.',
  ],
  [
    'drop',
    'park',
    -23,
    7,
    0,
    '放手一搏|Free fall',
    '进入发射舱|Enter capsule',
    '小满|Man',
    '先站进透明舱。等倒数结束，脚下的活板会突然抽开。出水时可以抓拍浪花。|Stand in the capsule. The floor retracts after the countdown. Capture your splash.',
  ],
  [
    'race',
    'park',
    20,
    6,
    0,
    '章鱼竞速|Six-lane race',
    '并排竞速|Race together',
    '阿健|Jian',
    '和我比一趟。滑过金色加速带时，按准节拍就能冲到我前面。|Race me. Tap on the gold stripes to pull ahead.',
  ],
  [
    'shark',
    'park',
    -8,
    -13,
    0,
    '鲨鱼穿越|Shark tunnel',
    '坐筏看鲨鱼|Drift with sharks',
    '阿蓝|Lan',
    '筏子慢下来时，抬头找玻璃上的影子。|When the raft slows, look up through the tunnel.',
  ],
  [
    'funnel',
    'park',
    10,
    -14,
    0,
    '旋风大喇叭|Tornado',
    '压弯漂筏|Ride the funnel',
    '阿澜|Lan',
    '看筏子左右摇摆，跟着亮起的浪标压弯。|Lean toward each lit marker as the raft swings.',
  ],
  [
    'river',
    'park',
    -29,
    17,
    -90,
    '极速漂流河|River rapids',
    '沿河拾灯影|Trace reflections',
    '阿清|Qing',
    '缓流里有三处灯影，左右划到金色水纹里试试。|Paddle into the golden ripples in the slow sections.',
  ],
  [
    'wave',
    'park',
    0,
    12,
    0,
    '造浪池|Wave pool',
    '踩浪合拍|Catch the crests',
    '小贝|Bei',
    '浪尖到了脚边，轻轻跳一下。|Hop when the foam reaches your feet.',
  ],
  [
    'splash',
    'park',
    29,
    20,
    90,
    '嬉水童趣|Splash garden',
    '点亮彩虹水幕|Make a rainbow',
    '豆豆|Dou',
    '按亮左边的水阀，再赶到右边。两边同时出水才有彩虹！|Light both valves together to make a rainbow!',
  ],
  [
    'capeGate',
    'cape',
    -12,
    -13,
    180,
    '天涯驿站|Cape shuttle',
    '去崖州年市|Visit Yazhou',
    '阿梨|Li',
    '看完礁石，去崖州城门下逛逛年市吧。|After the coast, visit the market at Yazhou Gate.',
  ],
  [
    'horizon',
    'cape',
    4,
    7,
    -125,
    '天涯石畔|Edge of the sky',
    '给山海写年笺|Frame the cape',
    '阿远|Yuan',
    '站到浪边，等一叶帆从石头边经过。给远方的家人留个念想。|Wait for a sail to pass the rock. Send the moment home.',
  ],
  [
    'townGate',
    'town',
    0,
    22,
    0,
    '文明门外|City gate',
    '乘车回海棠湾|Back to the bay',
    '阿梨|Li',
    '穿城门走到灯笼底下，阿婆在教人剪窗花。|Pass through the gate and look beneath the lanterns for the paper stall.',
  ],
  [
    'paper',
    'town',
    -6,
    -4,
    -90,
    '崖州年市|Yazhou fair',
    '剪一张团花|Cut a rosette',
    '玉兰姨|Aunt Lan',
    '在折好的红纸上剪几个小口，展开看看能变出几朵花。|Snip the folded paper. How many flowers will you see when it opens?',
  ],
  [
    'supper',
    'town',
    7,
    -15,
    90,
    '团圆小院|Reunion courtyard',
    '摆年夜甜品|Serve dessert',
    '阿春|Chun',
    '这一桌人里有人爱吃红豆，有人爱通心粉。你来掌勺？|Some like beans, some like macaroni. Will you serve dessert?',
  ],
];

export const STOPS = places.map(([id, region, x, z, degrees, name, verb, host, greeting]) => ({
  id,
  region,
  x: region === 'coast' ? x - 160 : x,
  z,
  yaw: (degrees * Math.PI) / 180,
  name,
  verb,
  host,
  greeting,
}));
export const BY_ID = Object.fromEntries(STOPS.map((p) => [p.id, p]));
export const transfers = {
  pier: 'landing',
  landing: 'pier',
  shuttle: 'parkGate',
  parkGate: 'shuttle',
  west: 'capeGate',
  capeGate: 'townGate',
  townGate: 'west',
};
export const dock = {
  coast: [-203, -2.45, -182, 2.45],
  island: [-6, -10.3, 16, -5.7],
  bridge: [1, 2.6, 14, 5.4],
};
export const inside = ([a, b, c, d], x, z, margin = 0) =>
  x >= a - margin && z >= b - margin && x <= c + margin && z <= d + margin;
export const dockAt = (x, z) =>
  inside(dock.coast, x, z) || inside(dock.island, x, z) || inside(dock.bridge, x, z);

export const mainland = (z) => -196.5 + 1.68 * Math.sin(0.16 * z) + 0.91 * Math.cos(0.32 * z);
export function islandEdge(x, z) {
  const dx = (x - 32) / 27.8,
    dz = (z + 2) / 23.7;
  const a = Math.atan2(dz, dx);
  return (
    24 * (1 - Math.hypot(dx, dz)) + 0.97 * Math.sin(3 * a) + 0.73 * Math.cos(5 * a) + 0.32 * Math.sin(9 * a)
  );
}
export function shore(scene, x, z) {
  if (scene === 'cape') return 13 - z + Math.sin(x * 0.22) * 1.6 + Math.sin(x * 0.09) * 3;
  if (scene === 'park') return 39 - Math.hypot(x, z);
  if (scene === 'town') return 80;
  return Math.max(mainland(z) - x, islandEdge(x, z));
}
export function terrain(scene, x, z) {
  if (scene === 'town') return 0.6;
  if (scene === 'park') return 0.34;
  const d = shore(scene, x, z);
  if (d < 0) return Math.max(-3, d * 0.27);
  const sand = 0.83 * smooth(-0.25, 4.2, d) + 0.055 * Math.sin(x * 1.2) * Math.cos(z * 0.63);
  if (scene !== 'bay' || x < 0) return sand;
  const cliff = smooth(30, 48, x) * smooth(-7, 8, z) * smooth(0, 2.8, d);
  const hill = Math.exp(-(((x - 36) / 9.5) ** 2 + ((z + 2) / 7.5) ** 2));
  return sand + 5.6 * cliff + (6.4 + 0.3 * Math.sin(x * 0.8) + 0.32 * Math.cos(z)) * hill;
}
export function floorAt(scene, x, z) {
  if (scene === 'bay' && dockAt(x, z)) return 1.06;
  return terrain(scene, x, z);
}
export function canStand(scene, x, z, blocks) {
  if (scene === 'bay') {
    if (x < -219 || x > 61 || Math.abs(z) > 33) return false;
    if (!(
      inside(dock.coast, x, z, -0.19) ||
      inside(dock.island, x, z, -0.19) ||
      inside(dock.bridge, x, z, -0.19)
    )) {
      if (shore(scene, x, z) < 0.54 || (x > 39 && z > 1 && islandEdge(x, z) < 3)) return false;
    }
  } else if (scene === 'cape' && (Math.abs(x) > 31 || z < -23 || shore(scene, x, z) < 0.55)) return false;
  else if (scene === 'town' && (Math.abs(x) > 23 || Math.abs(z) > 28)) return false;
  else if (scene === 'park' && Math.hypot(x, z) > 35.8) return false;
  return !blocks.some((b) => inside(b, x, z, 0.29));
}

// Intersect a segment with a wall expanded by the visitor's radius. A shortcut
// can otherwise shave a corner even when both endpoints are walkable.
function crossesWall(a, b, rect) {
  let lo = 0,
    hi = 1;
  for (const [k, axis] of [
    ['x', 0],
    ['z', 1],
  ]) {
    const span = b[k] - a[k],
      min = rect[axis] - 0.29,
      max = rect[axis + 2] + 0.29;
    if (Math.abs(span) < 1e-8) {
      if (a[k] < min || a[k] > max) return false;
      continue;
    }
    const s = (min - a[k]) / span,
      e = (max - a[k]) / span;
    lo = Math.max(lo, Math.min(s, e));
    hi = Math.min(hi, Math.max(s, e));
    if (lo > hi) return false;
  }
  return true;
}

// A* over half-metre steps. A short walk should not scan an entire beach.
// Use the same rectangular footprint for steering and for route shortening.
function frontier() {
  const heap = [];
  function push(point) {
    let index = heap.length;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (heap[parent].priority <= point.priority) break;
      heap[index] = heap[parent];
      index = parent;
    }
    heap[index] = point;
  }
  function shift() {
    const first = heap[0],
      last = heap.pop();
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let child = i * 2 + 1;
        if (child + 1 < heap.length && heap[child + 1].priority < heap[child].priority) child++;
        if (heap[child].priority >= last.priority) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return first;
  }
  return {
    push,
    shift,
    get length() {
      return heap.length;
    },
  };
}
export function footpath(start, goal, free, blocks = []) {
  const size = 2;
  if (!free(goal.x, goal.z)) return null;
  const line = (a, b) => {
    if (blocks.some((box) => crossesWall(a, b, box))) return false;
    const n = Math.ceil(distance(a, b) * 20);
    for (let i = 1; i <= n; i++) if (!free(lerp(a.x, b.x, i / n), lerp(a.z, b.z, i / n))) return false;
    return true;
  };
  if (line(start, goal)) return [goal];
  const first = { x: Math.round(start.x * size) / size, z: Math.round(start.z * size) / size };
  if (!line(start, first)) {
    first.x = start.x;
    first.z = start.z;
  }
  const key = (x, z) => Math.round(x * size) * 512 + Math.round(z * size);
  const queue = frontier(),
    costs = new Map();
  function add(x, z, cost, from) {
    const index = key(x, z);
    if (costs.has(index) && costs.get(index) <= cost) return;
    if (!free(x, z)) {
      costs.set(index, -1);
      return;
    }
    costs.set(index, cost);
    const remaining = Math.abs(x - goal.x) + Math.abs(z - goal.z);
    // Break Manhattan ties in favour of points closer to the target.
    const priority = cost + remaining + 0.0001 * Math.hypot(x - goal.x, z - goal.z);
    queue.push({ x, z, priority, index, cost, from });
  }
  add(first.x, first.z, 0, null);
  for (let i = 0; queue.length && i < 58000; i++) {
    const p = queue.shift();
    if (costs.get(p.index) !== p.cost) continue;
    if (distance(p, goal) < 0.9 && line(p, goal)) {
      const path = [goal];
      for (let node = p; node; node = node.from) path.push(node);
      const route = [];
      let origin = start;
      for (let j = path.length - 1; j > 0; j--) {
        if (!line(origin, path[j - 1])) {
          origin = path[j];
          route.push({ x: origin.x, z: origin.z });
        }
      }
      return [...route, goal];
    }
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const x = p.x + dx / size,
        z = p.z + dz / size;
      add(x, z, p.cost + 1 / size, p);
    }
  }
  return null;
}

// Fractional-year solar approximation. Use the civil day in China even when
// the browser is elsewhere. Replay substitutes solar time, never the calendar.
export const TIMES = {
  live: '随当地时间|Local time',
  dawn: '朝阳|Sunrise',
  day: '晴昼|Day',
  dusk: '落日|Sunset',
  night: '灯夜|Night',
};
export function sunshine(at, phase = 'live') {
  const date = new Date(at + 8 * 3600000);
  const y = date.getUTCFullYear();
  const n = (Date.UTC(y, date.getUTCMonth(), date.getUTCDate()) - Date.UTC(y, 0, 1)) / 86400000;
  const rad = Math.PI / 180;
  const lat = 18.31 * rad,
    lon = 109.76;
  const g = (TAU * n) / ((Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 86400000);
  const eq =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  const limb = Math.acos(
    Math.cos(90.833 * rad) / (Math.cos(lat) * Math.cos(decl)) - Math.tan(lat) * Math.tan(decl)
  );
  const noon = 720 - 4 * lon - eq + 480,
    rise = noon - (4 * limb) / rad,
    set = noon + (4 * limb) / rad;
  const clock = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const minutes = { dawn: rise + 15, day: noon - 84, dusk: set - 17, night: 1260 }[phase] ?? clock;
  const h = ((minutes - noon) * rad) / 4;
  const x = -Math.cos(decl) * Math.sin(h);
  const up = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(h);
  const z = Math.sin(lat) * Math.cos(decl) * Math.cos(h) - Math.cos(lat) * Math.sin(decl);
  return {
    rise,
    set,
    minutes,
    x,
    up,
    z,
    heading: heading(x, z),
    night: 1 - smooth(-0.15, 0.044, up),
    day: smooth(0.045, 0.38, up),
    clock: [Math.floor(minutes / 60), Math.floor(minutes % 60)]
      .map((a) => String(a).padStart(2, '0'))
      .join(':'),
  };
}
