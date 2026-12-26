import { validRecording, PHRASES } from "./score.mjs";

// An errand follows the family, not the old sightseeing stamps. Returning
// visitors keep every previous print, photo and recording without skipping clues.
export const errands = [
  ["call", "square", "塔下对暗号|Answer the call", "阿澄|Cheng",
    "你阿姐跟队出发啦！听我敲，照着把鼓和槌声还回来，我就告诉你她留了什么话。|Your sister has gone ahead. Echo my drum and clappers to hear her message."],
  ["swap", "tea", "拣大桔拜年|Choose the mandarins", "惠姨|Auntie Hui",
    "阿嬷来拜年，总把一对「大吉」放在篮底。你也来找找？我拿自家的跟你换。|Grandma always puts a pair of lucky mandarins in the basket. Pick them out and I’ll swap you a pair."],
  ["pour", "tea", "坐低食茶|Pour the tea", "惠姨|Auntie Hui",
    "坐下喝杯工夫茶。先绕着三杯轮流洒茶，再把壶底浓的几滴分匀。|Take a seat. Pour round the three cups, then share the last rich drops evenly."],
  ["bake", "kueh", "印一枚红桃粿|Press a peach cake", "粿婶|Auntie Lin",
    "她最爱我做的咸粿。照着篮里的小笺配馅，印好花，才好认出自家这一个。|She loves a savoury rice cake. Match the filling and the carved mould to the note in your basket."],
  ["echo", "gong", "照粿笺寻锣|Sound the gongs", "阿胜|Sheng",
    "粿婶又把约好的锣声写在衬纸上了。敲一遍给我听，猜错了再接着来。|Lin left a gong call on the paper under the cake. Play it back. Try again from any missed note."],
  ["drum", "drum", "合一段年鼓|Play the New Year drums", "阿胜|Sheng",
    "上场前留段节拍。你敲鼓，我踏步，也能对调。等你把年篮送到，她就听得见了。|Let’s make a beat for your sister. I can drum or step. We’ll play your take when the basket arrives."],
  ["lights", "turn", "循花灯追队|Follow the lanterns", "阿澄|Cheng",
    "先找粿印上的花纹，再猜两道灯谜。转角、桥头、场外各点一盏，就能追上队伍。|Match the cake first, then solve two riddles. Light one lantern at the turn, bridge and field."],
  ["give", "finale", "把年篮交给阿姐|Find your sister", "小林|Lin",
    "大家都上了妆，认准腰带颜色和腰牌的花纹，再把年篮交给她。|Everyone is in stage paint. Match the sash colour and the badge before handing over the basket."],
].map(([id, place, title, speaker, line]) => ({ id, place, title, speaker, line }));

export const marks = ["梅花|Plum flower", "双鱼|Twin fish", "如意|Ruyi knot"];
export const bands = ["孔雀青|Jade", "栀子黄|Gold", "靛蓝|Indigo"];
export const dyes = ["#0e837c", "#f5b533", "#3852a0"];
export const ingredients = ["香菇|Mushroom", "花生|Peanuts", "虾米|Dried shrimp", "腊肠|Sausage"];
export const foodHints = [
  "晒干还撑一把伞|A dried umbrella", "红衣裹白仁|White hearts in red jackets",
  "从海里捞的小弯钩|Little curls from the sea", "腌肉灌成一串红|Cured meat tied in links",
];
export const chimes = ["低|Low","中|Mid","高|High"];
export const calls = ["鼓|Drum","槌|Clack"];
export const lanternStops = ["中华路转角|Zhonghua bend", "新华路桥头|Xinhua bridge", "体育中心外|Outside the field"];
export const receipts = [
  "阿澄把阿姐的口信带到了。去塔西的茶铺替阿嬷拜个年，惠姨手里有个信物。|Cheng passed on your sister’s note. Visit Hui at the tea shop west of the tower. She has a token for you.",
  "惠姨回赠一对大桔，轻轻掀起桔叶一角。「瞧，底下藏了张纸。来，先坐低食茶。」|Hui gives you two mandarins in return. “See that bit of paper under the leaves? Come, sit for tea.”",
  "茶汤一样浓了。惠姨从桔叶下取出一张粿笺。往北找红桃粿铺，那里的木印和腰牌是一对。|The tea is even. A note under the leaves leads north to the cake stall. Its mould matches her badge.",
  "粿婶把热粿放进篮里。「阿胜说，大圆点敲大锣，小圆点敲小锣。快去锣鼓铺试试！」|Lin packs the cake. “Big dots go with big gongs, little dots with little ones. Try it at Sheng’s shop!”",
  "锣声对上了！阿胜从针线匣里找出给阿姐做腰带剩下的布。带着它去合鼓堂。|That’s the call! Sheng found a scrap of her sash. Take it to the drum hall.",
  "这八拍给你收好了。阿澄在中华路转角等你，路上挂了跟粿印一样的花灯。|Eight beats for your sister. Cheng is waiting at the bend. Look for lanterns that match the cake.",
  "三盏灯都亮了。听，最后一排收槌了。腰牌和粿印一样，腰带和布样同色。|Three lanterns lit. Match her badge to the cake, and her sash to the scrap of cloth.",
  "阿姐咬开热乎乎的红桃粿，掰了一半递给你。「走，回家给阿嬷拜年！」|Your sister breaks the warm cake in two. “Half for you. Let’s go wish Grandma a Happy New Year!”",
];

// A second pour into one cup has to wait until all its neighbours have tea.
export function pourCup(cups, index) {
  if (cups[index] !== Math.min(...cups) || cups[index] >= 3) return cups;
  return cups.map((n,i) => i === index ? n+1 : n);
}
export function fruitTray(seed) {
  const pair = [[0,3],[2,4],[1,3],[0,2],[1,4],[2,3]][seed];
  return Array.from({length:5},(_,i)=>pair.includes(i) ? "mandarin" : (i+seed)%2 ? "pear" : "apple");
}

const variants = 6;
export const currentErrand = run => run ? errands[run.step] : null;
// Exiting a receipt should point to the next errand instead of advertising
// the activity the player just finished. Other stops remain explorable.
export function justLeft(run,near) {
  return !!near && !!currentErrand(run) && errands[run.step-1]?.place===near && currentErrand(run).place!==near;
}
export const delivered = run => run?.step === errands.length;
export function beginErrand(previous, random = Math.random) {
  const seed = previous ? (previous.seed + [1,2,4,5][Math.floor(random() * 4)]) % variants
    : Math.floor(random() * variants);
  return { v: 1, seed, step: 0, lights: 0, take: null };
}
export function clues(seed) {
  const mark = seed % 3, band = (Math.floor(seed / 3) + mark + 1) % 3;
  const filling = [[0,1],[1,2],[0,3],[0,2],[2,3],[1,3]][seed];
  const call = [[0,1,1],[1,0,1],[0,0,1],[1,1,0],[0,1,0],[1,0,0]][seed];
  const gongs = [[0,2,1,0],[2,0,1,2],[1,2,0,1],[1,0,2,2],[0,1,2,0],[2,1,0,2]][seed];
  return { mark, band, filling, call, gongs };
}
export function candidates(seed) {
  const { mark, band } = clues(seed);
  const trio = [{ mark, band }, { mark, band: (band + 1) % 3 }, { mark: (mark + 1) % 3, band }];
  const first = [1,2,0,2,1,0][seed];
  return [...trio.slice(first), ...trio.slice(0, first)];
}
export const lanternTarget = (seed,gate) => (clues(seed).mark + gate) % 3;
export const lanternNames = [
  marks, ["大桔|Mandarin","工夫茶|Tea","红桃粿|Cake"],
  ["英歌槌|Sticks","鼓|Drum","锣|Gong"],
];
// Original riddles use the things the player has handled on the way here.
export const riddles = [
  [],
  [
    "进门成双，回家成双。\n换了一对，还是大吉。|A pair comes in, a new pair goes home. Good luck both ways.",
    "小壶先巡城，末了点点兵。\n三只小杯一样浓。|A little pot circles, then counts drops. Three cups are equally rich.",
    "木印里压，蒸笼里躺。\n桃子没核，糯米喷香。|Pressed in wood, steamed in a tray. A peach with rice instead of a stone.",
  ],
  [
    "左右各一根，跟着鼓点走。\n相逢打个响，队伍齐抬头。|One in each hand. They meet with a clack as the dancers step.",
    "肚里空空蒙张皮，\n咚咚两下催人起。|A hollow belly under a skin. I boom to get the line moving.",
    "大的一响沉，小的一响亮。\n阿胜铺里排成行。|Deep when large, bright when small. We hang in a row in Sheng’s shop.",
  ],
];
export const traditions = [
  "潮阳英歌把舞蹈、武术和戏剧揉在一起。队员各执一对木槌，边走边舞。|Yingge combines dance, martial arts and theatre. Dancers carry a wooden stick in each hand.",
  "潮汕人拜年常提一对大桔。主人也从自家挑一对回礼，彼此互祝「大吉」。|During New Year visits, families trade their own pairs of mandarins to wish each other good luck.",
  "洒茶来回走，叫「关公巡城」。最后几滴逐杯点匀，叫「韩信点兵」。|The circling pour and the last drops are named for Guan Yu and Han Xin.",
  "过年做红桃粿，把糯米馅包进粉红粿皮里，用粿印压出桃形，取长寿的好意头。|A rice filling, a pink wrapper and a peach mould make a festive wish for long life.",
  "听着锣鼓，英歌队员边踏步边相击双槌。游戏里的这串锣声是阿胜编的暗号。|The sticks strike to gongs and drums. Sheng’s four-note signal belongs to this story.",
  "潮阳英歌按节奏大致分慢板、中板和快板。你录下的八拍是送给阿姐的游戏小样。|Chaoyang Yingge has slow, medium and fast styles. Your eight beats are a personal greeting.",
  "英歌脸谱常以白色打底，再用红、黑、绿等颜色画出不同角色的性格。|White is often the base of Yingge face paint. Reds, greens and blacks give roles their character.",
  "潮阳也有女子英歌队。阿姐是故事里的人，过年在广场上舞英歌的姑娘们却真有其人。|Chaoyang also has women’s troupes. Your sister is fictional, but women really do perform at New Year.",
];
export function lanternOrder(seed, gate) {
  const first = (2 * seed + gate * 2 + 1) % 3;
  return [first, (first + 1) % 3, (first + 2) % 3];
}

export function restoreErrand(data) {
  if (data?.v !== 1 || !Number.isInteger(data.seed) || data.seed < 0 || data.seed >= variants ||
      !Number.isInteger(data.step) || data.step < 0 || data.step > errands.length ||
      !Number.isInteger(data.lights) || data.lights < 0 || data.lights > 3 ||
      (data.step < 6 && data.lights) || (data.step === 6 && data.lights === 3) ||
      (data.step > 6 && data.lights !== 3)) return null;
  if (data.step >= 6 && !suitableTake(data.take)) return null;
  return { v: 1, seed: data.seed, step: data.step, lights: data.lights,
    take: data.step < 6 ? null : copyTake(data.take) };
}
function suitableTake(take) {
  // Only a human strike has a time offset, including zero in slow practice.
  // Steps contributed by Sheng must not unlock the next chapter on reload.
  if (!validRecording(take) || take.kind!=="drum" || !take.offsets) return false;
  let human=0;
  for (let i=0;i<8;i++) {
    const beat=take.beats[i];
    if (beat & ~PHRASES[take.phrase].notes[i]) return false;
    const [drum,step]=take.offsets[i];
    if ((drum!==null && !(beat&1)) || (step!==null && !(beat&2))) return false;
    if (drum!==null || step!==null) human++;
  }
  return human>=3;
}
function copyTake({ phrase, beats, offsets }) {
  return { kind: "drum", phrase, beats: beats.slice(), offsets:offsets.map(p=>p.slice()) };
}

const same = (a,b) => Array.isArray(a) && a.length === b.length && b.every((n,i) => n === a[i]);
export function complete(run, id, reply) {
  if (!run || currentErrand(run)?.id !== id) return run;
  const clue = clues(run.seed);
  const next = { ...run, step: run.step + 1 };
  switch (id) {
    case "call": return same(reply, clue.call) ? next : run;
    case "swap": return same(reply, ["mandarin","mandarin"]) ? next : run;
    case "pour":
      return same(reply, [3,3,3]) ? next : run;
    case "bake":
      return reply?.mark === clue.mark && Array.isArray(reply.filling) && same(reply.filling.slice().sort(),clue.filling) &&
        reply.folded === 6 && same(reply.slip,clue.gongs) ? next : run;
    case "echo": return same(reply, clue.gongs) ? next : run;
    case "drum": return suitableTake(reply) ? { ...next, take: copyTake(reply) } : run;
    case "lights":
      if (reply?.gate !== run.lights || reply.mark !== lanternTarget(run.seed, run.lights)) return run;
      return { ...run, lights: run.lights + 1, step: run.step + Number(run.lights === 2) };
    case "give": return reply?.mark === clue.mark && reply.band === clue.band ? next : run;
    default: return run;
  }
}
