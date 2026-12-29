// The order of a city's lanterns fixes its puzzle sequence across visits and languages.
// Only ids live here. Names, directions and arrival come from each live world.
export const lanternRoutes = Object.freeze({
  hangzhou: Array.from({length: 17}, (_, i) => String(i)),
  hongcun: 'bridge shore academy canal moon corner hall carving trees market breakfast lantern paper window tea inn'.split(' '),
  beijing: 'drum lane ink sweet rabbit bridge sound tea stage ice stone home paper dinner qiao lu yan jian pitch snow fan cloth cakes brush strings'.split(' '),
  hemu: 'stop stable bridge birch haden slope east inn snow pass hut oven'.split(' '),
  sanya: 'pier cooler post veranda shuttle west landing reef rock jet fly surf bridge parkGate drop race shark funnel river wave splash capeGate horizon townGate paper supper'.split(' '),
  harbin: 'gate tree fish bells wheel slide stage house waltz top river'.split(' '),
  chaoyang: 'square turn finale drum card terrace tea gong kueh'.split(' '),
  chengdu: '5 6 1 2 snack pitch loom parade 0 3 boat tiles egret 4 tower stars'.split(' '),
  guangzhou: 'westgate kumquat scroll flower tea portrait crossing bouquet orchid blessing print home'.split(' '),
});

export const sealThreshold = 3;
export const lanternStories = {
  hangzhou: ['涟','西湖水灯|West Lake ripples','把湖上的三道月影，捎给岸边等船的人。|Carry three moon reflections to someone waiting on the shore.','一桨摇开千层月，船头还留一盏春。|A stroke scatters the moon. One light stays on the bow.'],
  hongcun: ['鱼','月沼鱼灯|Moon Pond carp','鱼灯迷了路，沿水圳替它点亮三扇窗。|Light three windows to guide a lost fish lantern home.','鱼尾拂过白墙，天井里落下一轮月。|A paper fish brushes the wall. The moon settles in the courtyard.'],
  beijing: ['鼓','胡同鼓灯|Hutong echoes','街坊在等开席。点亮三盏门灯，把大家请回院里。|Light three doorways to call the neighbours home for dinner.','最后一声鼓落，门帘掀起一阵饺子香。|The last beat fades. A curtain lifts on the scent of dumplings.'],
  hemu: ['雪','白桦雪灯|Birch lanterns','雪盖住了马蹄印，给回村的马队留三盏灯。|Snow has hidden the hoofprints. Leave three lights for the riders.','远处响起马铃，火炉边又添了一把椅子。|Sleigh bells draw close. A chair is pulled up by the stove.'],
  sanya: ['潮','椰风潮灯|Tidal lanterns','海风吹散了三颗信号星，帮邮差找回送信的路。|Restore three signal stars to guide the island post.','浪花在信纸上，盖了一枚海盐的印。|A breaking wave seals the letter with salt.'],
  harbin: ['晶','松江冰灯|Ice crystals','冰灯里少了三点星光，借给冰雕师一双巧手。|Help the carver put three stars back inside the ice.','风雪静了一拍，冰砖深处亮起了银河。|For one quiet beat, a galaxy shines inside the ice.'],
  chaoyang: ['锣','英歌巡灯|Parade lanterns','队伍快过街了，给领舞的孩子点三盏引路灯。|Light three beacons for the child leading the parade.','一声锣穿过街巷，家家把门开大了些。|A gong rings down the lane. Every door opens a little wider.'],
  chengdu: ['锦','蜀锦花灯|Brocade lanterns','织娘的年锦还差三朵灯花，挑喜欢的地方去采。|Gather three flowers of light to finish the weaver’s brocade.','最后一梭落下，春天就穿在了身上。|The shuttle stops. Spring is ready to wear.'],
  guangzhou: ['棉','花街木棉灯|Kapok lights','花市收摊前，替守档的阿婆集齐三朵灯花。|Collect three lantern flowers before the market closes.','木棉落在篮子里，阿婆悄悄添了两只年桔。|A kapok petal lands in the basket beside two lucky tangerines.'],
};

const transient = new Map();
const keyFor = city => 'nyh:lanterns:v1:' + city;
export function readLit(city) {
  const route = lanternRoutes[city];
  if (!Array.isArray(route)) return new Set();
  let stored;
  try { stored = JSON.parse(globalThis.localStorage?.getItem(keyFor(city)) || '[]'); } catch { /* private browsing */ }
  const ids = new Set([...(Array.isArray(stored) ? stored : []), ...(transient.get(city) || [])]);
  return new Set(route.filter(id => ids.has(id)));
}

export function lightLantern(city, stopId) {
  const lit = readLit(city);
  if (!Object.hasOwn(lanternRoutes,city) || !lanternRoutes[city].includes(stopId)) return {lit, fresh:false, saved:false};
  const fresh = !lit.has(stopId);
  lit.add(stopId);
  let saved = false;
  try {
    globalThis.localStorage.setItem(keyFor(city),JSON.stringify([...lit]));
    transient.delete(city);
    saved = true;
  } catch { transient.set(city,new Set(lit)); }
  if (fresh && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nyh-lantern-lit',{detail:{city,stopId}}));
  }
  return {lit, fresh, saved};
}

// Live movement reports several times per second. Reuse the static stop descriptors.
const stopCache = new WeakMap();
export function lanternTrail(city, sites, here, guide, options = {}) {
  let stops=stopCache.get(sites);
  if (!stops) {
    stops = lanternRoutes[city].map((id,index) => {
      const p = sites[id];
      if (!p) return null;
      return {id, index, name:p.name || p.title || p.label, area:p.region || p.area};
    }).filter(p => p?.name);
    stopCache.set(sites,stops);
  }
  return {...options,city,stops,here:here == null ? null : String(here),guide};
}

// Offer the next unlit stop on a district loop, staying in the current area first.
export function nextLantern({stops,here,area}, lit, after = here) {
  const start = stops.findIndex(p=>p.id===after);
  const loop = [...stops.slice(start+1), ...stops.slice(0,start+1)].filter(p=>!lit.has(p.id));
  return (area && loop.find(p=>p.area===area)) || loop[0] || null;
}
