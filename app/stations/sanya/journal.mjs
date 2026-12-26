import { BY_ID, transfers, TIMES, clamp } from './atlas.mjs';
export const JOURNAL_KEY = 'nian:sanya:journal:v1';
export const PREF_KEY = 'nian:sanya:settings:v1';
export const edition = { year: 2027, animal: '羊', name: '丁未新春|Spring 2027' };
export const fish = {
  clown: [
    '肉桂小丑鱼|Cinnamon clownfish',
    '橙红的身子，眼后有一道浅色的竖带。|A bright band just behind the eyes.',
  ],
  silver: ['银色鱼群|Silver shoal', '银光一闪，整群鱼同时转过礁石。|A flash of silver as the school turns.'],
  antler: [
    '鹿角珊瑚|Staghorn coral',
    '看起来像树枝，枝上的小点是珊瑚虫生活的地方。|Tiny polyps live on these branching forms.',
  ],
  reefhouse: [
    '船型鱼礁|Boat reef',
    '船型人工鱼礁为小鱼留出躲藏的缝隙。|Small fish shelter in the openings of this artificial reef.',
  ],
  shark: [
    '鲨鱼剪影|Shark silhouette',
    '隔着水世界隧道，看它从头顶游过去。|A silhouette glides above the glass tunnel.',
  ],
};
export const captions = [
  '新年，把第一缕阳光带给你。|The first light of the year, for you.',
  '海有潮汐，家有归期。|The tide turns. I’ll be home soon.',
  '愿你岁岁欢喜，日日有晴。|May your year be warm and bright.',
  '等你来，椰子留了两颗。|Two coconuts, one waiting for you.',
];
const initial = () => ({
  done: {},
  fish: [],
  portraits: {},
  photos: [],
  card: null,
  dessert: [],
  reef: [0, 0, 0],
  cut: [],
  tune: [],
  best: {},
  ghost: {},
  stamp: false,
});
export function readSettings(storage, defaults) {
  let raw;
  try {
    raw = JSON.parse(storage.getItem(PREF_KEY));
  } catch {
    /* Session only. */
  }
  const num = (k, d) => (Number.isFinite(raw?.[k]) ? clamp(raw[k]) : d);
  return {
    ...defaults,
    phase: 'live',
    ambience: num('ambience', 0.65),
    music: num('music', 0.38),
    first: raw?.first !== false,
    still: defaults.still || raw?.still === true,
    low: defaults.low || raw?.low === true,
    mute: defaults.mute || raw?.mute === true,
    en: defaults.en ?? raw?.en === true,
  };
}
const validPhoto = (photo) =>
  photo &&
  (Object.hasOwn(BY_ID, photo.id) || photo.id === 'camera') &&
  /^data:image\/jpeg;base64,/.test(photo.src) &&
  Number.isFinite(photo.when);
export function readJournal(storage) {
  const raw = initial();
  try {
    const b = JSON.parse(storage.getItem(JOURNAL_KEY));
    if (!b) return raw;
    for (const id of Object.keys(BY_ID)) {
      if (!transfers[id] && Number.isFinite(b.done?.[id]) && b.done[id] > 0) raw.done[id] = b.done[id];
      if (Number.isFinite(b.best?.[id])) raw.best[id] = b.best[id];
    }
    raw.stamp = Object.keys(raw.done).length > 0;
    raw.photos = Array.isArray(b.photos) ? b.photos.filter(validPhoto).slice(0, 8) : [];
    for (const k of ['surf', 'jet', 'surf-in']) {
      if (Number.isFinite(b.best?.[k])) raw.best[k] = b.best[k];
      const trail = b.ghost?.[k];
      if (
        Array.isArray(trail) &&
        trail.length <= 181 &&
        trail.every((n) => Number.isFinite(n) && Math.abs(n) <= 6)
      )
        raw.ghost[k] = trail;
    }
    if (Array.isArray(b.reef))
      raw.reef = [6, 3, 1].map((max, i) => (Number.isInteger(b.reef[i]) ? clamp(b.reef[i], 0, max) : 0));
    if (Array.isArray(b.fish)) raw.fish = Object.keys(fish).filter((k) => b.fish.includes(k));
    for (const k of raw.fish)
      if (/^data:image\/jpeg;base64,/.test(b.portraits?.[k])) raw.portraits[k] = b.portraits[k];
    for (const [key, max, len] of [
      ['cut', 11, 12],
      ['tune', 5, 8],
    ]) {
      if (Array.isArray(b[key]))
        raw[key] = b[key].filter((n) => Number.isInteger(n) && n >= 0 && n <= max).slice(0, len);
    }
    if (
      Array.isArray(b.dessert) &&
      b.dessert.length === 3 &&
      new Set(b.dessert).size === 3 &&
      b.dessert.every((i) => Number.isInteger(i) && i >= 0 && i < 6)
    )
      raw.dessert = b.dessert;
    if (
      validPhoto(b.card) &&
      Number.isInteger(b.card.caption) &&
      captions[b.card.caption] &&
      [0, 1, 2].includes(b.card.ink)
    ) {
      raw.card = b.card;
    }
  } catch {
    /* A malformed or disabled store must not block the trip. */
  }
  return raw;
}
export function record(old, result, when = Date.now()) {
  const { id, photo, score, found = [], cut, tune, card, track, ghost } = result;
  const valid = Object.hasOwn(BY_ID, id) && !transfers[id] && result.earned !== false;
  const next = { ...old };
  if (valid) {
    next.done = { ...old.done, [id]: (old.done[id] || 0) + 1 };
    next.stamp = true;
    const key = track || id;
    if (!result.duo && Number.isFinite(score) && score >= (old.best[key] ?? 0)) {
      next.best = { ...old.best, [key]: score };
      if (ghost && track) next.ghost = { ...old.ghost, [track]: ghost };
    }
  }
  if (photo) next.photos = [{ src: photo, id, when }, ...old.photos].slice(0, 8);
  if (found.length) {
    next.fish = [...new Set([...old.fish, ...found])];
    next.portraits = { ...old.portraits, ...result.photos };
    if (found.includes('shark') && photo) next.portraits.shark = photo;
  }
  if (result.reef) next.reef = old.reef.map((n, i) => Math.max(n, result.reef[i]));
  if (cut) next.cut = cut;
  if (tune) next.tune = tune;
  if (result.dessert) next.dessert = result.dessert;
  if (card) next.card = card;
  return next;
}
export function persist(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function loadLocal() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
export function validPhase(value) {
  return Object.hasOwn(TIMES, value) ? value : 'live';
}
