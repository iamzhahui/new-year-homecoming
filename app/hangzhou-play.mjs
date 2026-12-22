// Pure client-side activities. Room membership, remote peers, and legacy city stamps
// are deliberately not represented here. Distances are visual staging, not a survey.
export const HANGZHOU_SEALS_KEY = "west-lake-ten-seals-v1";
const scene = (id, title, district, goal) => Object.freeze({ id, title, district, goal });
export const HANGZHOU_SCENES = Object.freeze([
  scene("broken-bridge", "断桥残雪", "白堤北线", "走到桥脊，回身将桥坡和冬湖收入同一张明信片。"),
  scene("autumn-moon", "平湖秋月", "白堤北线", "沿水榭找到倒影，手动对焦，记录这一刻的湖面。"),
  scene("su-causeway", "苏堤春晓", "苏堤西岸", "沿堤走完两段，把年笺送到桥头。"),
  scene("lotus-garden", "曲院风荷", "苏堤西岸", "在春节虚拟摊位依次摆好荷梗、荷叶和荷瓣，拼出窗花。"),
  scene("twin-peaks", "双峰插云", "西部山脊", "把南、北两峰一起框住，待雾带移开后取景。"),
  scene("fish-harbor", "花港观鱼", "苏堤西岸", "沿岸观察鱼群，找出红白锦鲤，完成一张虚拟拓印卡。不投喂。"),
  scene("three-pools", "三潭印月", "湖心船线", "划到观景水域，挂好春节灯，再把三座石塔与倒影同框。"),
  scene("leifeng", "雷峰夕照", "南岸", "沿地面步道到户外观景位，把保护塔和湖山剪影收入手账。"),
  scene("evening-bell", "南屏晚钟", "南岸", "在寺外安静聆听钟声演绎，待音尾淡去，写一句新年祝愿。"),
  scene("willow-shore", "柳浪闻莺", "东岸", "用左右声道或屏幕提示辨方向，到柳岸找到一枚新春灯签。"),
]);
const byId = new Map(HANGZHOU_SCENES.map(s => [s.id, s]));
const phases = ["朝", "昼", "暮", "夜"];
const sealFor = new Map([
  ["broken-bridge", "冬湖明信片"], ["autumn-moon", "平湖倒影页"], ["su-causeway", "双桥年笺"],
  ["lotus-garden", "荷纹窗花"], ["twin-peaks", "双峰取景签"], ["fish-harbor", "年年有余拓印卡"],
  ["three-pools", "三塔倒影页"], ["leifeng", "雷峰湖山剪影"], ["evening-bell", "迎新祝愿"],
  ["willow-shore", "柳岸灯签"],
]);
const option = (id, label) => ({ id, label });
const sequence = ["stem", "leaf", "petal"];
const lensLabels = ["看桥面", "桥坡与湖面同框", "只看湖面"];
const focusLabels = ["近岸", "倒影", "远山"];
const peakLabels = ["偏北", "两峰同框", "偏南"];
const leiLabels = ["塔身特写", "塔影与湖山", "远山特写"];
const opts = (prefix, labels) => labels.map((label, i) => option(prefix + i, label));
const fishLabels = ["朱红", "红白相间", "墨黑"];
// Values for CSS overlays and camera hand-off are region-local, not source GIS.
export function initHangzhouPlay(id, context = {}) {
  const info = byId.get(id);
  if (!info) throw new RangeError("Unknown Hangzhou scene: " + String(id));
  return {
    id, stage: 0, complete: false, reward: null, feedback: info.goal,
    phase: phases.includes(context.phase) ? context.phase : "昼",
    snow: context.snow === true, findSide: context.findSide === "left" ? "left" : "right",
    view: { walk: 0, lens: 0, focus: 0, pier: 0, strokes: 0, lamp: false, fog: true, paper: [], side: "", bell: "idle" },
  };
}
export function hangzhouControls(state) {
  if (!byId.has(state?.id)) return [];
  if (state.complete) return [option("reset", "重玩本景")];
  const { stage, id } = state;
  switch (id) {
    case "broken-bridge":
      return stage < 2 ? [option("walk", stage === 0 ? "走上桥坡" : "走到桥脊")] : [...opts("lens:", lensLabels), option("capture", "拍明信片")];
    case "autumn-moon":
      return stage === 0 ? [option("walk", "走到滨水观景位")] : [...opts("focus:", focusLabels), option("capture", state.phase === "夜" ? "记录月影" : "记录山影")];
    case "su-causeway": return [option("walk", stage === 0 ? "走第一段堤岸" : stage === 1 ? "走第二段堤岸" : "在桥头交年笺")];
    case "lotus-garden": return [option("stem", "放荷梗"), option("leaf", "放荷叶"), option("petal", "放荷瓣"), option("reset", "重新摆放")];
    case "twin-peaks": return [...opts("lens:", peakLabels), option("wait", "等雾带移过"), option("capture", "记录两峰")];
    case "fish-harbor":
      return stage === 0 ? [option("walk", "沿栏走到观鱼位")] : stage === 1 ? opts("fish:", fishLabels) : [option("print", "制作拓印卡")];
    case "three-pools":
      return stage < 3 ? [option("row", "划一桨")] : stage === 3 ? [option("lamp", "挂上春节灯")] :
        [...opts("lens:", ["面朝小瀛洲", "三座石塔与倒影", "背向石塔"]), option("capture", "记录三塔")];
    case "leifeng":
      return stage < 2 ? [option("walk", stage === 0 ? "沿夕照山外步道前行" : "到户外观景位")] : [...opts("lens:", leiLabels), option("capture", "收进手账")];
    case "evening-bell":
      return stage === 0 ? [option("listen", "聆听钟声演绎")] : stage === 1 ? [option("settle", "等钟声淡去")] : [option("wish", "写下祝愿")];
    case "willow-shore":
      return stage === 0 ? [option("listen", "辨方向（含文字提示）")] : stage === 1 ? [option("side:left", "向左沿柳岸"), option("side:right", "向右沿柳岸")] : [option("collect", "翻看灯签")];
    default: return [];
  }
}
function patch(state, feedback, changes = {}, stage = state.stage) {
  return {...state, stage, feedback, view: {...state.view, ...changes} };
}
function complete(state, feedback, changes = {}) {
  return {...patch(state, feedback, changes), complete: true, reward: sealFor.get(state.id) };
}
function cannotCapture(s, msg) { return patch(s, msg); }
export function applyHangzhouAction(state, action) {
  if (!byId.has(state?.id)) throw new TypeError("Invalid Hangzhou state");
  const act = typeof action === "string" ? {id: action} : action;
  if (!act || typeof act.id !== "string") return state;
  if (act.id === "reset") return initHangzhouPlay(state.id, state);
  if (!hangzhouControls(state).some(x => x.id === act.id)) return state;
  const s = state;
  const index = Number(act.id.split(":")[1]);
  const capture = act.id === "capture";
  switch (s.id) {
    case "broken-bridge":
      if (act.id === "walk") return patch(s, s.stage === 0 ? "沿缓坡走向桥脊。" : "已到桥脊；转向，让桥坡和湖面同时进入取景框。", {walk: s.stage + 1}, s.stage + 1);
      if (!capture) return patch(s, lensLabels[index] + "；再按快门。", {lens: index});
      return s.view.lens === 1 ? complete(s, s.snow ? "桥坡、雪痕和湖面已收入明信片。" : "冬湖明信片已完成；无雪也可以取景。") : cannotCapture(s, "现在只取到局部，请选择能同时看见桥坡和湖面的角度。");
    case "autumn-moon":
      if (act.id === "walk") return patch(s, "来到滨水一侧；将焦点从岸边移到倒影。", {walk: 1}, 1);
      if (!capture) return patch(s, index === 1 ? "倒影进入焦点。" : "倒影还未对焦。", {focus: index});
      return s.view.focus === 1 ? complete(s, s.phase === "夜" ? "记录了一页平湖月影。" : "记录了一页平湖山影。") : cannotCapture(s, "请先对准湖中倒影。");
    case "su-causeway":
      return s.stage === 2 ? complete(s, "年笺已送到桥头，两段步行均已完成。") :
        patch(s, s.stage === 0 ? "第一段已过，沿堤继续。" : "两段已走完，在桥头交年笺。", {walk: s.stage + 1}, s.stage + 1);
    case "lotus-garden": {
      if (act.id !== sequence[s.stage]) return patch(s, ["先摆支撑荷叶的荷梗。", "这一层需要荷叶。", "最后摆上荷瓣。"][s.stage]);
      const paper = [...s.view.paper, act.id];
      return s.stage === 2 ? complete(s, "春节荷纹窗花拼好了。", {paper}) : patch(s, s.stage === 0 ? "荷梗摆好了；接着放荷叶。" : "荷叶摆好了；最后放荷瓣。", {paper}, s.stage + 1);
    }
    case "twin-peaks":
      if (act.id === "wait") return patch(s, "雾带已经移开。", {fog: false});
      if (!capture) return patch(s, peakLabels[index] + "。", {lens: index});
      if (s.view.lens !== 1) return cannotCapture(s, "取景框里还没有同时包含南、北两峰。");
      return s.view.fog ? cannotCapture(s, "雾还遮住山脊，等雾带移过再记录。") : complete(s, "南高峰和北高峰已经一起收入取景签。");
    case "fish-harbor":
      if (act.id === "walk") return patch(s, "请观察色形：虚拟拓印卡需要红白相间的锦鲤。", {walk: 1}, 1);
      if (act.id === "print") return complete(s, "完成「年年有余」虚拟拓印，不接触或投喂鱼群。");
      return index === 1 ? patch(s, "找到了红白相间的锦鲤，可制作拓印卡。", {fish: index}, 2) : patch(s, "这条颜色不对，试着找同时带红、白色斑的锦鲤。", {fish: index});
    case "three-pools":
      if (act.id === "row") return patch(s, s.stage === 2 ? "进入虚拟观景水域，停桨挂灯；这不是现实航线。" : "船向前划了一段。", {strokes: s.stage + 1}, s.stage + 1);
      if (act.id === "lamp") return patch(s, "春节灯挂好了，转向三塔和它们的倒影。", {lamp: true}, 4);
      if (!capture) return patch(s, index === 1 ? "三座石塔和湖面倒影已同框。" : "这一角度看不全三座石塔。", {lens: index});
      return s.view.lens === 1 ? complete(s, "三潭印月倒影页已写进手账。") : cannotCapture(s, "请转向三座石塔；小瀛洲不是石塔本体。");
    case "leifeng":
      if (act.id === "walk") return patch(s, s.stage === 0 ? "沿室外步道继续，不进入未复原的内部。" : "已到户外观景位；选一个能同时看到塔和湖山的构图。", {walk: s.stage + 1}, s.stage + 1);
      if (!capture) return patch(s, leiLabels[index] + "。", {lens: index});
      return s.view.lens === 1 ? complete(s, "现代保护塔与西湖山影一同收入手账。") : cannotCapture(s, "取景尚未同时包含塔影和湖山。");
    case "evening-bell":
      if (act.id === "listen") return patch(s, "在寺外静听游戏原创的钟声演绎；本环节不敲钟。", {bell: "sounding"}, 1);
      if (act.id === "settle") return patch(s, "余音淡去，可以写一句自己的祝愿。", {bell: "faded"}, 2);
      {
        const wish = typeof act.value === "string" ? act.value.trim() : "";
        return wish && wish.length <= 70 ? complete(s, "祝愿已写入本机手账，不公开展示。", {wish}) : patch(s, "写一句 1–70 字的祝愿即可。");
      }
    case "willow-shore":
      if (act.id === "listen") return patch(s, "静音提示：声音来自" + (s.findSide === "left" ? "左" : "右") + "侧柳岸。", {audioCue: s.findSide}, 1);
      if (act.id === "collect") return complete(s, "翻开灯签：愿新年平安，常有归人。");
      return act.id === "side:" + s.findSide ? patch(s, "走到声音那一侧；岸边有一枚虚拟灯签。", {side: s.findSide, walk: 1}, 2) : patch(s, "这里声音更远，回到原处试试另一侧。", {side: act.id.split(":")[1]});
    default: return state;
  }
}
export function hangzhouSealIds(value) {
  const saved = typeof value === "string" ? (() => {try {return JSON.parse(value);} catch {return [];} })() : value;
  const idSet = new Set(Array.isArray(saved) ? saved : []);
  return HANGZHOU_SCENES.map(x => x.id).filter(id => idSet.has(id));
}
export function recordHangzhouSeal(ids, state) {
  return hangzhouSealIds(state?.complete === true && state.reward === sealFor.get(state.id) ? [...hangzhouSealIds(ids), state.id] : ids);
}
