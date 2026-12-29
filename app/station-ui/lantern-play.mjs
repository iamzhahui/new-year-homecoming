// The first motif identifies the local lantern and the start of the trail.
// Other motifs fill the six pairs of paper cuts at this stop.
const themes = {
  hangzhou: [0, 'lotus fish tea moon fan boat', '西湖荷灯|Lotus lanterns', '湖畔对影|Lakeside pairs', '穿柳过桥|Willow trail'],
  hongcun: [1, 'fish moon tea house lotus lantern', '月沼鱼灯|Fish lanterns', '月沼拾影|Moon Pond pairs', '鱼灯游巷|Fish parade'],
  beijing: [2, 'lantern drum dumpling kite fan house', '胡同掌灯|Hutong lights', '年货成双|New Year pairs', '串门拜年|Hutong visits'],
  hemu: [1, 'pine snow house moon tea lantern', '雪村暖灯|Cabin lights', '雪野寻双|Snowfield pairs', '踏雪归家|Snow trail'],
  sanya: [2, 'shell fish palm kite boat sun', '椰湾渔火|Fishing lights', '潮间拾贝|Seashell pairs', '踏浪寻灯|Tide trail'],
  harbin: [0, 'snow moon pine lantern drum house', '冰城点灯|Ice lanterns', '冰雕对影|Ice carving pairs', '冰道追月|Ice trail'],
  chaoyang: [2, 'drum tea fan lantern fish blossom', '锣鼓灯阵|Drum lanterns', '英歌寻伴|Yingge pairs', '英歌巡游|Yingge parade'],
  chengdu: [0, 'tea panda fan dumpling lantern blossom', '锦里茶灯|Tea lanterns', '茶席寻双|Teahouse pairs', '锦巷茶路|Tea trail'],
  guangzhou: [1, 'blossom citrus fan tea fish lantern', '花市亮灯|Flower lights', '花街觅双|Flower pairs', '木棉花径|Kapok trail'],
};
const kinds = ['lights', 'pairs', 'trail'];
const cells = Array.from({ length: 12 }, (_, i) => i);

function seedFor(city, stopId) {
  let seed = 17;
  for (const char of city + '/' + stopId) seed = (Math.imul(seed, 31) + char.codePointAt(0)) >>> 0;
  // Numeric stop ids can differ by one. Mix the high and low bits before shuffling.
  seed = Math.imul(seed ^ (seed >>> 16), 0x85ebca6b);
  return (seed ^ (seed >>> 16)) >>> 0;
}

function themeFor(city, stopId, stopIndex) {
  const theme = Object.hasOwn(themes, city) ? themes[city] : themes.hangzhou;
  const index = Number.isInteger(stopIndex) && stopIndex >= 0 ? stopIndex : seedFor(city, stopId);
  const variant = (theme[0] + index) % kinds.length;
  return { kind: kinds[variant], motifs: theme[1].split(' '), title: theme[2 + variant] };
}

export function lanternTitle(city, stopId, en, stopIndex) {
  return themeFor(city, stopId, stopIndex).title.split('|')[en ? 1 : 0];
}

function shuffle(items, seed) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = Math.floor(seed / 4294967296 * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function distance(a, b, cols) {
  return Math.abs(a % cols - b % cols) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols));
}

// Each cross switch cancels itself. Starting from a solved board and keeping
// the unmatched switches gives a valid hint even after an arbitrary detour.
function lightsFor(remaining) {
  return cells.slice(0, 9).map(i => remaining.filter(p => distance(i, p, 3) <= 1).length % 2 === 0);
}

// Only 124 directed paths visit the 4 × 3 board exactly once. Enumerate on
// first use so alternate solutions are accepted and hints can follow them.
let paths;
function allPaths() {
  if (paths) return paths;
  paths = [];
  function extend(path) {
    if (path.length === cells.length) {
      paths.push(path);
      return;
    }
    for (const i of cells) {
      if (!path.length || (distance(path.at(-1), i, 4) === 1 && !path.includes(i))) extend([...path, i]);
    }
  }
  extend([]);
  return paths;
}

export function newLanternRound(city, stopId, stopIndex) {
  const { kind, motifs } = themeFor(city, stopId, stopIndex);
  const seed = seedFor(city, stopId);
  const base = { kind, motif: motifs[0], won: false, moves: 0, hint: null, notice: '' };
  if (kind === 'pairs') {
    return { ...base, board: shuffle([...motifs, ...motifs], seed), open: [], matched: [] };
  }
  if (kind === 'lights') {
    const remaining = shuffle(cells.slice(0, 9), seed).slice(0, 3 + seed % 3);
    return { ...base, board: lightsFor(remaining), remaining };
  }
  const routes = allPaths();
  const path = routes[seed % routes.length];
  const [start, first, second, end] = [path[0], path[4], path[8], path[11]];
  const solutions = routes.filter(route => route[0] === start && route[11] === end &&
    route.indexOf(first) < route.indexOf(second));
  const board = cells.map(i => i === start ? 'start' : i === end ? 'end' :
    i === first ? 'first' : i === second ? 'second' : 'step');
  return { ...base, board, trail: [start], solutions };
}

function continuation(state, trail) {
  return state.solutions.find(route => trail.every((cell, i) => route[i] === cell));
}

export function lanternHint(state) {
  if (state.won || state.kind === 'pairs') return state;
  if (state.kind === 'lights') return { ...state, hint: state.remaining[0], notice: 'hint' };
  const route = continuation(state, state.trail);
  if (route) return { ...state, hint: route[state.trail.length], notice: 'hint' };
  // Tapping a previous cell rewinds the path. Find the nearest viable fork.
  let length = state.trail.length - 1;
  while (length > 1 && !continuation(state, state.trail.slice(0, length))) length--;
  return { ...state, hint: state.trail[length - 1], notice: 'rewind' };
}

export function playLantern(state, index) {
  if (state.won || !Number.isInteger(index) || index < 0 || index >= state.board.length) return state;
  const next = { ...state, moves: state.moves + 1, notice: '', hint: null };
  if (state.kind === 'lights') {
    const remaining = state.remaining.includes(index)
      ? state.remaining.filter(i => i !== index) : [...state.remaining, index];
    return { ...next, board: lightsFor(remaining), remaining, won: remaining.length === 0 };
  }
  if (state.kind === 'pairs') {
    if (state.matched.includes(index) || (state.open.length === 1 && state.open[0] === index)) return state;
    if (state.open.length !== 1) return { ...next, open: [index] };
    const open = [...state.open, index];
    if (state.board[open[0]] !== state.board[index]) return { ...next, open, notice: 'miss' };
    const matched = [...state.matched, ...open];
    return { ...next, matched, open: [], won: matched.length === state.board.length, notice: 'pair' };
  }
  const prior = state.trail.indexOf(index);
  if (prior === state.trail.length - 1) return state;
  if (prior >= 0) return { ...next, trail: state.trail.slice(0, prior + 1) };
  if (distance(state.trail.at(-1), index, 4) !== 1) return { ...state, notice: 'near' };
  if (state.board[index] === 'second' && !state.trail.includes(state.board.indexOf('first'))) {
    return { ...state, notice: 'order' };
  }
  if (state.board[index] === 'end' && state.trail.length < state.board.length - 1) {
    return { ...state, notice: 'early' };
  }
  const trail = [...state.trail, index];
  return { ...next, trail, won: trail.length === state.board.length,
    notice: continuation(state, trail) ? '' : 'stuck' };
}
