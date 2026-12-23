// X east, Z south, metres in a compressed, fictional walking map.
// The landscape, map, trail finder and camera all use these coordinates.
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export function random(seed) {
  return () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
}
export const river = (x) => -6 + 2.6 * Math.sin(x / 18 + 0.2) - 0.9 * Math.sin(x / 9);
export const bridges = [-28, 36];
export const bank = 6;
export const bounds = [-58, -58, 58, 53];
export const onBridge = (x, z) => bridges.some((b) => Math.abs(x - b) < 2.55 && Math.abs(z - river(b)) < 7.9);
export const deck = (x, z) => Math.abs(x + 2) <= 7 && Math.abs(z + 51) <= 3.5;
export function terrain(x, z) {
  const d = Math.abs(z - river(x));
  const stream = -2.05 * (1 - smooth(4.2, 6, d));
  const base = 18 * smooth(0, 1, (-z - 16) / 32);
  const edges = Math.max(0, Math.abs(x) - 42, -z - 57, z - 55);
  const wave =
    (0.45 * Math.sin(x * 0.15) + 0.23 * Math.sin(x * 0.43 + z * 0.08)) *
    smooth(-15, -26, z) *
    smooth(-49, -39, z);
  const cut = smooth(4.3, 8.5, Math.max(Math.abs(x - 9), Math.abs(z + 26)));
  const hill = mix(2.2, base + wave, cut);
  return stream + hill + 0.016 * Math.min(24, edges) ** 2;
}
export function ground(x, z) {
  if (onBridge(x, z)) return 0.17;
  if (deck(x, z)) return 18.18;
  return terrain(x, z);
}

// The direction of a view is clockwise from the top of the map.
const place = (id, x, z, yaw, name, action, hint, host, radius = 3.6) => ({
  id,
  pos: [x, z],
  yaw: (yaw * Math.PI) / 180,
  name,
  action,
  hint,
  host,
  radius,
});
export const places = [
  place(
    "stop",
    0,
    44,
    -9,
    "老村站|Old village",
    "坐车去吉克普林|Ride to Jikepulin",
    "雪场在村外。想先逛村子，顺着左手的蹄印就能找到马厩。|The resort is outside the village. Hoofprints on the left lead to the stable.",
    "司机 · 老于|Yu · driver",
    5,
  ),
  place(
    "stable",
    -21,
    34,
    -75,
    "雪地马厩|Stables",
    "挑匹马过年|Choose a horse",
    "河那边的桦树，冬天也能认出来。骑上马，我带你绕上哈登。|Look for the white trunks across the river. Saddle up and I'll show you the trail to Haden.",
    "马倌 · 阿山|Ashan · horse keeper",
    4.5,
  ),
  place(
    "bridge",
    -28,
    river(-28),
    90,
    "禾木桥|Hemu Bridge",
    "竹网捞红叶|Catch a leaf",
    "顺着红叶漂来的水路，移动竹网接住它，再放它穿桥去。|Slide the net into the current to catch a leaf and let it go.",
    "护桥人 · 林叔|Lin · bridge keeper",
    4.3,
  ),
  place(
    "birch",
    -32,
    -24,
    15,
    "白桦林|Birch grove",
    "辨认雪迹|Read the tracks",
    "树梢掉下来的雪盖住了半串脚印。看看留下的几枚，谁走过这儿？|Snow fell from the branches. Can you tell who made these prints?",
    "向导 · 小夏|Xia · trail guide",
  ),
  place(
    "haden",
    -2,
    -51,
    180,
    "哈登观景台|Haden lookout",
    "拍一张雪村全景|Frame the valley",
    "桥左边那缕烟是客栈的。天再暗一点，你还能看见窗前的灯。|Smoke left of the bridge rises from the inn. Watch the windows light up at dusk.",
    "摄影师 · 阿晴|Qing · photographer",
    5,
  ),
  place(
    "slope",
    25,
    -43,
    141,
    "山腰雪坡|Snow slope",
    "踩毛皮雪板|Try fur skis",
    "板底的毛有方向。上坡让它抓住雪，下坡松开，顺着雪面滑回旗门。|The grain holds on the climb. Let go at the crest and glide back through the flags.",
    "雪板师傅 · 巴图|Batu · ski maker",
    4.2,
  ),
  place(
    "east",
    36,
    river(36),
    -85,
    "回村木桥|Lantern bridge",
    "给两岸的灯配对|Pair the lights",
    "把两岸挂着同样花纹的灯配成对，回客栈的路就亮了。|Pair the matching lanterns on both banks to light the way home.",
    "小灯匠 · 阿依|Ayi · lantern maker",
    4.2,
  ),
  place(
    "inn",
    31,
    20,
    0,
    "暖炉客栈|Hearth inn",
    "进屋暖一暖|Warm up inside",
    "手套放在炉边，给你留了碗奶茶。桌上还有做羊纹缎带的彩线。|Leave your mittens by the stove. There’s milk tea and yarn for a ram ribbon.",
    "掌柜 · 娜姐|Na · innkeeper",
    4.5,
  ),
  place(
    "snow",
    14,
    29,
    1,
    "雪人空地|Snow meadow",
    "一起玩雪|Play in the snow",
    "选条喜欢的围巾，堆个雪人陪它过年。还想玩的话，来场雪仗！|Roll up a friend and pick a scarf. Then take me on in a snowball fight!",
    "邻家伙伴 · 多多|Duoduo · neighbour",
    5,
  ),
  place(
    "pass",
    -46,
    -30,
    17,
    "骑行长坡|Ridge trail",
    "沿蹄印上山|Follow the hoofprints",
    "沿着木桩往上走，过了弯就能看到整片村子。|Follow the posts uphill. The whole village opens up around the bend.",
    "领队 · 乔叔|Qiao · trail leader",
    4.8,
  ),
  place(
    "hut",
    9,
    -19,
    0,
    "林边补给屋|Trail cabin",
    "分装暖食|Pack for hikers",
    "把能暖手、暖胃的东西分给路上的朋友。每个人的小篮子能装三份。|Pack something warm for the hikers. Each basket carries three measures.",
    "店主 · 小梅|Mei · trail host",
  ),
  place(
    "oven",
    -8,
    25,
    0,
    "木屋面包房|Village bakery",
    "压花烤面包|Stamp & bake",
    "把面团压上花，等烤成金黄色就出炉。带去山顶，吹着风吃最香。|Press a pattern into the dough and bake it golden. It’s best eaten up on the ridge.",
    "面包师 · 阿兰|Lan · baker",
  ),
];
export const byId = Object.fromEntries(places.map((p) => [p.id, p]));
export const spawn = byId.stop;
export const nearest = (pos) => places.find((p) => distance(pos, p.pos) < p.radius);
export const trails = [
  [
    [0, 52],
    [0, 44],
    [-10, 38],
    [-21, 34],
    [-25, 25],
    [-28, 9],
    [-28, -18],
    [-32, -24],
    [-46, -30],
    [-42, -41],
    [-30, -48],
    [-16, -51],
    [-2, -51],
  ],
  [
    [-2, -51],
    [14, -50],
    [25, -43],
    [33, -29],
    [36, -15],
    [36, 6],
    [38, 17],
    [31, 20],
    [23, 25],
    [14, 29],
    [4, 39],
    [0, 44],
  ],
  [
    [-32, -24],
    [-22, -26],
    [-13, -35],
    [-2, -42],
    [-2, -51],
  ],
  [
    [-28, -18],
    [-17, -17],
    [0, -19],
    [9, -19],
    [22, -17],
    [36, -15],
  ],
  [
    [-28, 9],
    [-12, 7],
    [4, 9],
    [17, 8],
    [20, 17],
    [31, 20],
  ],
  [
    [-25, 25],
    [-8, 25],
    [1, 25],
    [14, 29],
  ],
  [
    [0, 44],
    [1, 25],
    [4, 9],
  ],
];

// Building centres. Kit walls are 8 × 7 m, the front faces +Z.
export const buildings = [
  [-30, 35, 1, 1.1, "stable"],
  [-8, 17, 0, 1, "oven"],
  [31, 12, 0, 1.12, "inn"],
  [9, -26, 0, 0.86, "hut"],
  [-12, 49, 1, 0.88],
  [12, 47, -1, 1.02],
  [19, 39, 0, 0.77],
  [-22, 46, 0, 0.82],
  [-9, 31, 1, 0.76],
  [10, 16, -1, 0.82],
  [-19, 16, 1, 0.86],
  [-39, 15, 1, 1],
  [-39, 28, 1, 0.86],
  [-35, 48, 1, 0.92],
  [-50, 40, 1, 0.98],
  [-50, 21, 1, 0.84],
  [31, 34, 3, 0.89],
  [42, 41, 0, 0.96],
  [35, 50, 0, 0.78],
  [49, 28, 3, 0.89],
  [47, 10, 3, 0.83],
  [-9, 3, 0, 0.79],
  [2, 2, 0, 0.75],
  [-36, 2, 1, 0.7],
  [23, 4, 0, 0.66],
];
export const fences = [
  [-36, 40, -26, 40],
  [-35, 31, -29, 31],
  [-17, 30, -17, 34],
  [-16, 45, -6, 45],
  [7, 41, 13, 41],
  [18, 34, 24, 34],
  [25, 32, 25, 26],
  [25, 16, 25, 10],
  [36, 23, 42, 23],
  [-14, 21, -12, 21],
  [-5, 21, -3, 21],
  [-23, 19, -23, 13],
  [-34, 21, -34, 13],
  [-13, 10, -6, 10],
  [10, 10, 16, 10],
  [5, -22, 1, -22],
  [14, -21, 18, -21],
  [-21, -54, -14, -54],
  [-8, -54, 4, -54],
  [-8, -48, -4, -48],
  [0, -48, 4, -48],
];
export function projection(x, z, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return [a[0] + dx * t, a[1] + dz * t];
}
const segments = trails.flatMap((line) => line.slice(1).map((b, i) => [line[i], b]));
export function pathDistance(x, z) {
  let min = Infinity;
  for (const [a, b] of segments) {
    const [px, pz] = projection(x, z, a, b);
    min = Math.min(min, (x - px) ** 2 + (z - pz) ** 2);
  }
  return Math.sqrt(min);
}
export const boxes = buildings.map(([x, z, turn, scale]) => {
  const w = (turn % 2 ? 3.6 : 4.15) * scale,
    d = (turn % 2 ? 4.15 : 3.6) * scale;
  return [x - w, z - d, x + w, z + d];
});
boxes.push(
  ...fences.map(([x, z, u, v]) => [
    Math.min(x, u) - 0.12,
    Math.min(z, v) - 0.12,
    Math.max(x, u) + 0.12,
    Math.max(z, v) + 0.12,
  ]),
);
// Parked bus, lamps, hitching post and the snowman's spot.
boxes.push([-23.17, 40.12, -18.83, 40.28], [4.8, 42.5, 7.5, 49.8], [14.9, 24.2, 16.8, 26]);
for (const x of bridges) {
  for (const s of [-1, 1]) {
    boxes.push([x + s * 2.48 - 0.1, river(x) - 7.8, x + s * 2.48 + 0.1, river(x) + 7.8]);
  }
}
export function insideBox(x, z, b, pad = 0) {
  return x > b[0] - pad && x < b[2] + pad && z > b[1] - pad && z < b[3] + pad;
}
export const trunks = [];
const rng = random(7026);
for (let i = 0; i < 820; i++) {
  const x = (rng() * 2 - 1) * 72,
    z = rng() * 133 - 71;
  const birch = z < -13 && z > -42 && x < 23;
  if (
    Math.abs(z - river(x)) < 6.7 ||
    pathDistance(x, z) < 3 ||
    boxes.some((b) => insideBox(x, z, b, 1.45)) ||
    places.some((p) => distance([x, z], p.pos) < 5) ||
    (x > -13 && x < 10 && z < -8 && z > -55) ||
    (x > 19 && x < 39 && z < -16 && z > -52) ||
    (x > -34 && x < 33 && z > -6 && z < 53 && rng() < 0.81) ||
    trunks.some((t) => distance(t, [x, z]) < (birch ? 1.6 : 3.2))
  )
    continue;
  trunks.push([x, z, birch ? "birch" : "pine", 0.65 + rng() * 0.7, rng() * Math.PI * 2]);
}
// The overlook needs a clear camera line on the north side, including on horseback.
for (let i = trunks.length - 1; i >= 0; i--) {
  const [x, z] = trunks[i];
  if (Math.abs(x + 2) < 11 && z <= -54 && z > -68) trunks.splice(i, 1);
}
const spatial = new Map();
const cell = (x, z) => Math.floor(x / 5) * 128 + Math.floor(z / 5);
for (const [x, z] of trunks) {
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const k = cell(x + i * 5, z + j * 5);
      if (!spatial.has(k)) spatial.set(k, []);
      spatial.get(k).push([x, z]);
    }
}
export function free(x, z, pad = 0.4) {
  if (!insideBox(x, z, bounds) || (Math.abs(z - river(x)) < bank + 0.1 && !onBridge(x, z))) return false;
  if (boxes.some((b) => insideBox(x, z, b, pad))) return false;
  return !spatial.get(cell(x, z))?.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < (pad + 0.19) ** 2);
}
export function step(pos, dx, dz) {
  const n = Math.ceil(Math.hypot(dx, dz) / 0.18);
  let [x, z] = pos;
  for (let i = 0; i < n; i++) {
    if (free(x + dx / n, z)) x += dx / n;
    if (free(x, z + dz / n)) z += dz / n;
  }
  return [x, z];
}

export function clearLine(a, b, pad = 0.4) {
  const count = Math.max(1, Math.ceil(distance(a, b) / 0.12));
  for (let i = 0; i <= count; i++) {
    if (!free(mix(a[0], b[0], i / count), mix(a[1], b[1], i / count), pad)) return false;
  }
  return true;
}

// Rejoin the marked roads before following them. Flood only the small patch
// around a walker hidden behind a house, never cut across water or a fence.
const nodes = new Map();
function connect(a, b) {
  const key = (p) => p.join(",");
  for (const p of [a, b]) if (!nodes.has(key(p))) nodes.set(key(p), { pos: p, links: new Set() });
  nodes.get(key(a)).links.add(nodes.get(key(b)));
  nodes.get(key(b)).links.add(nodes.get(key(a)));
}
for (const [a, b] of segments) {
  const points = places
    .map((p) => p.pos)
    .filter((p) => distance(p, projection(...p, a, b)) < 0.01 && distance(p, a) && distance(p, b))
    .sort((p, q) => distance(a, p) - distance(a, q));
  let start = a;
  for (const end of [...points, b]) {
    const n = Math.ceil(distance(start, end) / 3);
    let prev = start;
    for (let i = 1; i <= n; i++) {
      const next = i === n ? end : start.map((v, j) => mix(v, end[j], i / n));
      connect(prev, next);
      prev = next;
    }
    start = end;
  }
}
function joinTrail(start) {
  const seen = new Set();
  const queue = [{ pos: start, prev: null }];
  for (const entry of queue) {
    const [x, z] = entry.pos;
    let best = Infinity,
      nearest;
    for (const node of nodes.values()) {
      const d = distance(entry.pos, node.pos);
      if (d < 5 && d < best && clearLine(entry.pos, node.pos)) {
        best = d;
        nearest = node;
      }
    }
    if (nearest) {
      const path = [nearest.pos];
      for (let e = entry; e; e = e.prev) path.push(e.pos);
      return { path: path.reverse(), node: nearest };
    }
    for (const [dx, dz] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]) {
      const p = [x + dx, z + dz],
        key = cellId(p);
      if (seen.has(key) || !clearLine(entry.pos, p)) continue;
      seen.add(key);
      queue.push({ pos: p, prev: entry });
    }
  }
  return null;
}
function cellId(p) {
  return Math.round(p[0]) * 256 + Math.round(p[1]);
}
function simplify(path) {
  const result = [path[0]];
  for (let i = 1; i < path.length;) {
    const prev = result.at(-1);
    let j = i;
    while (
      j + 1 < path.length &&
      distance(prev, path[j + 1]) < 9 &&
      distance(path[j], projection(...path[j], prev, path[j + 1])) < 0.7 &&
      clearLine(prev, path[j + 1])
    )
      j++;
    if (distance(prev, path[j]) > 0.001) result.push(path[j]);
    i = j + 1;
  }
  return result;
}
export function route(start, end) {
  if (distance(start, end) < 8 && clearLine(start, end)) return [start, end];
  const from = joinTrail(start),
    to = joinTrail(end);
  if (!from || !to) return [];
  const via = new Map([[from.node, null]]);
  const queue = [from.node];
  for (const node of queue) {
    if (node === to.node) {
      const walk = [];
      for (let n = node; n; n = via.get(n)) walk.push(n.pos);
      return simplify([...from.path, ...walk.reverse(), ...to.path.reverse()]);
    }
    for (const next of node.links) {
      if (!via.has(next)) {
        via.set(next, node);
        queue.push(next);
      }
    }
  }
  return [];
}

export function through(start, ids) {
  const points = [start];
  for (const id of ids) {
    const path = route(points.at(-1), byId[id].pos);
    if (!path.length) return [];
    points.push(...path.slice(1));
  }
  return points;
}

export const rideStops = ["bridge", "birch", "pass", "haden"];
export const homeStops = ["slope", "east", "inn"];
export const lampPosts = [
  [-3, 39],
  [6, 39],
  [-14, 34],
  [-20, 26],
  [-24, 16],
  [-26, 4],
  [-35, -20],
  [-39, -30],
  [-46, -38],
  [-29, -46],
  [-18, -49],
  [8, -48],
  [19, -43],
  [33, -23],
  [39, 8],
  [35, 21],
  [25, 21],
  [18, 24],
  [10, 36],
  [3, 31],
  [-2, 19],
  [2, 13],
  [-15, 23],
];

for (const [x, z] of lampPosts) boxes.push([x - 0.09, z - 0.09, x + 0.09, z + 0.09]);
