export const places = [
  { id: "0", title: "望江茶席", npc: "茶博士", line: "慢慢来，先温盖碗，再请客喝茶。", group: "城区", kind: "sequence", prompt: "为来客沏一碗茶", steps: ["温盖碗", "置茶", "注水", "奉茶"] },
  { id: "1", title: "喜神年笺", npc: "写笺先生", line: "写一句团圆祝福，盖印带回家。", group: "城区", kind: "sequence", prompt: "制作新春年笺", steps: ["铺纸", "研墨", "书喜", "盖印"] },
  { id: "2", title: "蓉城年饭", npc: "小院掌勺人", line: "客人快到了，一起备好年饭吧。", group: "城区", kind: "sequence", prompt: "准备团圆年饭", steps: ["洗菜", "切配", "下锅", "摆盘"] },
  { id: "3", title: "望江飞花令", npc: "竹下诗友", line: "以春为令，接出一句带春字的诗。", group: "城区", kind: "poem", prompt: "接一句带“春”的诗", steps: ["春眠不觉晓"], options: ["明月松间照", "春眠不觉晓", "白日依山尽"] },
  { id: "4", title: "熊猫静观", npc: "基地讲解员", line: "保持安静和距离，看看熊猫正在做什么。", group: "基地", kind: "observe", prompt: "记住观察卡上的动作", steps: ["吃竹"], options: ["休息", "吃竹", "行走"] },
  { id: "5", title: "川剧变脸", npc: "川剧班师傅", line: "听着锣鼓的节拍，看演员亮相、拂袖与变脸。", group: "城区", kind: "rhythm", prompt: "跟着锣鼓完成四拍", steps: ["咚", "锵", "咚", "锵"] },
];

export const storageKey = "chengdu-festival-experience-v1";
export function readProgress(raw) {
  try {
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list) ? [...new Set(list.filter(id => places.some(p => p.id === id)))] : [];
  } catch { return []; }
}
export function addCompletion(done, id) {
  return places.some(p => p.id === id) ? [...new Set([...done, id])] : done;
}
export function advance(place, step, choice) {
  if (step >= place.steps.length) return { step, correct: true, complete: true };
  const correct = choice === place.steps[step];
  const next = correct ? step + 1 : 0;
  return { step: next, correct, complete: next === place.steps.length };
}
export function routePoints(zone) {
  return zone.spots.map(spot => ({ ...spot, ...places.find(p => p.id === spot.id) }));
}
