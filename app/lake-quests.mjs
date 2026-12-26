import { earned, validDistance } from "./lake-regatta.mjs";

// Progress is a ledger of completed errands and unlocked displays. There is
// deliberately no mutable "add gold" counter, timer gate or login requirement.
export const LEDGER_KEY = "hz-new-year-lights-v1";
export const chapters = [
  {
    id: "ginger",
    stop: 0,
    via: "ginger",
    stamp: "缘",
    title: ["雪爪衔书", "Paw prints in snow"],
    clue: [
      "除夕，湖心的团圆灯还没亮。断桥东头有只橘猫，颈下系着一张红笺。摸摸它，看看笺上写了什么。",
      "The reunion lantern is dark. Pet the ginger cat wearing a red note at the east end of Broken Bridge.",
    ],
    hint: [
      "从起点沿白堤往前走，在雪坡前看左手边。",
      "Walk straight from the start. Look left just before the snow.",
    ],
    gift: ["茶娘的请帖", "Tea invitation"],
    xp: 25,
    coins: 8,
  },
  {
    id: "greet",
    stop: 10,
    stamp: "礼",
    title: ["茶寮拜年", "A New Year greeting"],
    clue: [
      "红笺上画着一只茶盏。进平湖秋月旁的茶寮，先向柜台后的茶娘拜年，问问她守岁喝什么。",
      "The note shows a cup. Greet the tea host behind the counter by Autumn Moon before ordering.",
    ],
    hint: ["走到茶桌前，向茶娘拜年。", "Stand before the tea counter and greet the host."],
    gift: ["一页茶方", "Tea recipe"],
    xp: 25,
    coins: 8,
  },
  {
    id: "tea",
    stop: 10,
    stamp: "香",
    title: ["雪盏桃酥", "Petals in porcelain"],
    clue: [
      "茶娘说，盏要像断桥的雪，点心要像苏堤的桃花。配好这份守岁茶，她就告诉你灯铺的暗号。",
      "Choose a cup white as the bridge snow and a sweet like the peach blossoms of Su Causeway. Finish the tea.",
    ],
    hint: [
      "坐下品茶，选白瓷和桃花酥，等斟好后品茶。",
      "Choose Porcelain and Peach blossom. Pour and drink.",
    ],
    gift: ["灯铺暗号", "Lantern recipe"],
    xp: 35,
    coins: 12,
  },
  {
    id: "lamp",
    stop: 11,
    stamp: "安",
    title: ["系一盏平安", "A lantern for peace"],
    clue: [
      "茶盏下压着灯样。绢取藤黄，穗用石青，绣上平安的最后一个字。把它系在船头，留到湖心点亮。",
      "The slip under the cup calls for gamboge silk, indigo fringe and the last character of 平安. Tie it on the bow.",
    ],
    hint: [
      "灯铺在茶寮隔壁。选藤黄、石青、安。",
      "At the lantern shop choose Gamboge, Indigo and Peace.",
    ],
    gift: ["平安绢灯", "Peace lantern"],
    xp: 40,
    coins: 14,
  },
  {
    id: "lotus",
    stop: 3,
    stamp: "莲",
    title: ["春灯照水", "Lanterns on water"],
    clue: [
      "掌灯人留了三笔颜色。先取灯芯的金，再取桃花的粉，最后取柳叶的青。按顺序点亮近岸三朵荷。",
      "The lantern maker left three colors. Touch the lotus rings in order of wick, peach blossom and willow leaf.",
    ],
    hint: [
      "点水面光圈或下方颜色，顺序是金、粉、青。",
      "Tap the rings or buttons in order. Gold, pink, jade.",
    ],
    sequence: [1, 0, 2],
    gift: ["一包莲子粮", "Lotus fish food"],
    xp: 50,
    coins: 18,
  },
  {
    id: "feed",
    stop: 5,
    stamp: "余",
    title: ["年年有余", "Plenty to share"],
    clue: [
      "把莲子粮分给花港三处鱼群。瞄准水面，往三处不同的金圈撒食，等鱼儿追过来。",
      "Scatter food across the three golden pools. Aim at a different patch of water for each throw.",
    ],
    hint: [
      "点左、中、右三片水面，或用下方撒食键。",
      "Feed the left, middle and right schools by tapping the water or the controls.",
    ],
    gift: ["铜钟纹鳞片", "Scale with a bell"],
    xp: 45,
    coins: 16,
  },
  {
    id: "bell",
    stop: 8,
    stamp: "岁",
    title: ["三响辞岁", "Ring out the year"],
    clue: [
      "鳞片上刻了三道钟纹。到南屏敲第一声，等余音落进金色区间，再接第二、第三声。",
      "Strike the bell at Nanping. Let the echo reach the gold band before each of the next two strokes.",
    ],
    hint: [
      "跟着金色指示敲钟。抢拍可以重来，错过就等下一圈。",
      "Strike in the gold interval. Wait for another pulse if you miss it.",
    ],
    gift: ["乐师的请柬", "Concert invitation"],
    xp: 50,
    coins: 18,
  },
  {
    id: "score",
    stop: 9,
    via: "zheng",
    stamp: "乐",
    title: ["筝前应和", "Echo the zheng"],
    clue: [
      "筝师在柳浪闻莺摆了三枚灯牌。先看她拨弦时灯牌的顺序，再照着回奏四拍。",
      "At Willow Shore, watch the three lit keys as the musician plays. Echo all four notes in order.",
    ],
    hint: [
      "先听示范。关掉声音也能看亮起的灯牌，记错可以重听。",
      "Play the example. Follow the lights with or without sound and replay as needed.",
    ],
    sequence: [0, 2, 1, 2],
    gift: ["上联 · 一湖春水绿", "First verse"],
    xp: 55,
    coins: 20,
  },
  {
    id: "verse",
    stop: 9,
    via: "ink",
    stamp: "春",
    title: ["补全春联", "A couplet for spring"],
    clue: [
      "上联是「一湖春水绿」。去书案前把五个散字排成下联，想想湖有几岸，岸上什么花最红。",
      "Match “One lake of green spring water” at the writing table. Put the five words of the second verse in order.",
    ],
    hint: ["下联是「两岸桃花红」。", "The answer is 两岸桃花红. Two shores, peach blossoms, red."],
    sequence: [3, 1, 4, 0, 2],
    gift: ["团圆灯谜", "Reunion riddle"],
    xp: 50,
    coins: 18,
  },
  {
    id: "pools",
    stop: 6,
    via: "pools",
    stamp: "圆",
    title: ["三潭团圆", "Reunion at Three Pools"],
    clue: [
      "春联背面有一行小字。「先点近处，再照西边，最后东边月才圆。」乘船去三潭水面，按谜面燃灯。",
      "Sail to the towers. The couplet says “Nearest first, then west. Light the east to make the moon whole.”",
    ],
    hint: [
      "到观景水面后，按近塔、西塔、东塔点灯。",
      "From the viewing spot, light the near tower, west tower, then east tower.",
    ],
    sequence: [1, 0, 2],
    gift: ["守岁灯使印", "Keeper’s seal"],
    xp: 80,
    coins: 30,
  },
];

export const shows = [
  {
    id: "gold",
    name: ["碎金流光", "Falling gold"],
    price: 0,
    level: 1,
    colors: [0xff614f, 0xffcb60, 0x73eaff, 0xff94ec, 0x9cff94],
  },
  {
    id: "peach",
    name: ["十里桃花", "Peach blossom"],
    price: 24,
    level: 2,
    colors: [0xff7595, 0xffcbb0, 0xff5982],
  },
  {
    id: "jade",
    name: ["碧湖叠月", "Jade moons"],
    price: 48,
    level: 3,
    colors: [0x52e6ac, 0x95f6ed, 0x63baff],
  },
  {
    id: "plum",
    name: ["金梅贺岁", "Winter plum"],
    price: 78,
    level: 5,
    colors: [0xff531e, 0xffdb71, 0xff3447],
  },
];
export const dayKey = (now = Date.now()) => new Date(now + 28800000).toISOString().slice(0, 10);
const daily = [
  {
    stop: 13,
    title: ["框一枝梅", "Plum blossom"],
    clue: [
      "到郭庄隔窗寻梅，保存一张西岸留影。",
      "Frame the plum at Guo Garden and take a west-bank photo.",
    ],
  },
  {
    stop: 2,
    title: ["苏堤迎春", "Spring wishes"],
    clue: ["到苏堤春晓，给桥头系一张年笺。", "Tie a wish by the bridge at Su Causeway."],
  },
  {
    stop: 16,
    title: ["芦湾白鹭", "An egret in winter"],
    clue: [
      "到芦苇湾静候白鹭，保存一张西岸留影。",
      "Watch the egrets at Reed Inlet and take a west-bank photo.",
    ],
  },
  {
    stop: 7,
    title: ["登高纳福", "A high blessing"],
    clue: [
      "登上雷峰塔石台，在回廊凭栏望湖。",
      "Climb the stone stairs and enjoy the panorama from Leifeng.",
    ],
  },
  {
    stop: 15,
    title: ["茶垄初春", "Rows of tea"],
    clue: [
      "到茅家埠茶径，选好取景角度，保存一张西岸留影。",
      "Visit Maojiabu and take a west-bank photo from the tea trail.",
    ],
  },
];
export const todayTask = (day = dayKey()) =>
  daily[Math.floor(Date.parse(day) / 86400000) % daily.length];
const unique = (values, valid) => (Array.isArray(values) ? [...new Set(values.filter(valid))] : []);
const idx = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
export const activeIndex = (log) => log.replay ?? log.step;
export function replay(log, index) {
  if (log.step !== chapters.length || (index !== null && !idx(index, chapters.length))) return log;
  return { ...log, replay: index, pieces: [] };
}
export function ledger(raw, legacy = []) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {}
  const step = idx(data?.step, chapters.length + 1) ? data.step : 0;
  const log = {
    best: validDistance(data?.best) ? data.best : null,
    step,
    replay: step === chapters.length && idx(data?.replay, step) ? data.replay : null,
    history: unique(
      [...(Array.isArray(data?.history) ? data.history : []), ...legacy],
      (x) => typeof x === "string" && /^(cat[0-5]|act[0-3]|view[0-9])$/.test(x),
    ),
    days: unique(
      data?.days,
      (x) =>
        typeof x === "string" && /^20\d\d-\d\d-\d\d$/.test(x) && Number.isFinite(Date.parse(x)),
    ),
    unlocked: [],
    selected: "gold",
    pieces: [],
  };
  const task = chapters[activeIndex(log)];
  const items = Array.isArray(data?.pieces) ? data.pieces : [];
  if (task?.id === "feed") log.pieces = unique(items, (x) => idx(x, 3)).slice(0, 2);
  else if (task?.sequence) {
    for (const x of items) {
      if (log.pieces.length === task.sequence.length - 1 || task.sequence[log.pieces.length] !== x)
        break;
      log.pieces.push(x);
    }
  }
  for (const id of unique(data?.unlocked, (x) => shows.some((s) => s.id === x)))
    Object.assign(log, purchase(log, id));
  log.selected = log.unlocked.includes(data?.selected) ? data.selected : "gold";
  return log;
}
export function balance(log) {
  const { step, history, days } = log;
  const main = chapters.slice(0, step);
  const seals = history.filter((x) => x.startsWith("view")).length;
  const bonuses = earned(log.best);
  const xp =
    bonuses.reduce((n, m) => n + m.xp, 0) +
    main.reduce((sum, c) => sum + c.xp, 0) +
    history.length * 10 +
    days.length * 25;
  const level = 1 + Math.floor(xp / 100);
  const gross =
    bonuses.reduce((n, m) => n + m.coins, 0) +
    main.reduce((sum, c) => sum + c.coins, 0) +
    history.length * 4 +
    days.length * 12;
  const coins =
    gross - shows.reduce((total, s) => total + (log.unlocked.includes(s.id) ? s.price : 0), 0);
  return { coins, xp, level, seals };
}
export function purchase(log, id) {
  const item = shows.find((s) => s.id === id);
  if (!item) return log;
  if (!item.price || log.unlocked.includes(id)) return { ...log, selected: id };
  const { coins, level } = balance(log);
  if (level < item.level || coins < item.price) return log;
  return { ...log, unlocked: [...log.unlocked, id], selected: id };
}

// Only a successful world interaction may supply an event. An incorrect
// recipe never spends currency and a new scene cannot skip earlier clues.
export function advance(log, event, day = dayKey()) {
  const { kind, value } = event,
    task = chapters[activeIndex(log)];
  let next = log,
    issue = "";
  if (kind === "regatta" && validDistance(value) && (!log.best || value < log.best))
    next = { ...next, best: value };
  if (
    ["cat", "view", "act"].includes(kind) &&
    idx(value, { view: 10, cat: 6, act: 4 }[kind]) &&
    !log.history.includes(kind + value)
  )
    next = { ...next, history: [...next.history, kind + value] };
  if (
    (kind === "view" || kind === "westPhoto") &&
    value === todayTask(day).stop &&
    !log.days.includes(day)
  )
    next = { ...next, days: [...next.days, day] };
  if (!task) return { next, issue };
  let pass = false;
  if (task.id === "ginger") pass = kind === "cat" && value === 0;
  else if (kind === task.id) {
    switch (kind) {
      case "greet":
        pass = value === 27;
        if (!pass) issue = "host";
        break;
      case "tea":
        pass = value?.cup === 0 && value?.pastry === 1;
        if (!pass) issue = "tea";
        break;
      case "lamp":
        pass = value?.silk === 2 && value?.fringe === 1 && value?.wish === 2;
        if (!pass) issue = "lamp";
        break;
      case "feed":
        if (!idx(value, 3) || next.pieces.includes(value)) issue = "repeat";
        else {
          next = { ...next, pieces: [...next.pieces, value] };
          pass = next.pieces.length === 3;
        }
        break;
      case "bell":
        pass = value === 3;
        break;
      default:
        if (!task.sequence) break;
        if (value !== task.sequence[next.pieces.length]) {
          issue = "retry";
          next = { ...next, pieces: [] };
        } else {
          next = { ...next, pieces: [...next.pieces, value] };
          pass = next.pieces.length === task.sequence.length;
        }
    }
  }
  if (pass)
    next = log.replay != null ? replay(next, null) : { ...next, step: log.step + 1, pieces: [] };
  return { next, issue };
}
// No time limit. A single flowing stroke can describe a whole phrase.
export const ribbons = [
  ["Left", "Up", "Right", "Down", "Up"],
  ["Right", "Down", "Left", "Up", "Right"],
  ["Up", "Left", "Down", "Right", "Up"],
];
export function sweepDirection(x, y, minDistance) {
  if (Math.max(Math.abs(x), Math.abs(y)) < minDistance) return null;
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? "Left" : "Right") : y < 0 ? "Up" : "Down";
}

export const inTime = (ms) => ms % 2200 >= 880 && ms % 2200 <= 1980;
