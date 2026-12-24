import {clamp} from "./daylight.mjs";
import {wishes} from "./experience.mjs";
import {silks} from "./brocade.mjs";
import {distance} from "./navigation.mjs";

// Returning residents use the last finished activity, never an abandoned
// selection. References to a nearby shop also give the player a new lead.
export function greeting(place,book,t){
  const seen=id=>book.done.includes(id);
  const best=book.bests[place.id];
  switch(place.id){
    case "5":
      if(seen("5"))return t("老搭档来了！上回那四下，台下的手都拍红咯。|My old partner! After those four turns the audience clapped their hands red.");
      if(seen("parade"))return t("方才那盏锦鲤灯是你提的哇？来，替我打回板。|Was that you carrying the koi just now? Come cue my next turn.");
      break;
    case "6":
      if(seen("6"))return t(`上回你画的${t(paintings[book.pattern].name)}，我还摆在摊上。今儿换个花样？|Your ${t(paintings[book.pattern].name)} is still on display. Try a new design?`);
      break;
    case "2":
      if(seen("2"))return t(`给你留着${t(dips[book.dip])}呢。老规矩，还是换个味儿？|I saved you some ${t(dips[book.dip])}. Same again or fancy a change?`);
      if(seen("snack"))return t("小舒说你替街坊装了点心。来，坐近些，暖暖手。|Shu told me you packed snacks for the neighbours. Come warm your hands.");
      break;
    case "1":
      if(seen("1")&&book.prints.length===3)return t(`上回刻的是「${t(wishes[book.wish])}」。再选一句吧。|Last time you chose “${t(wishes[book.wish])}”. Pick a wish for the new cutting.`);
      if(book.prints.length)return t(`已经有${book.prints.length}枚花印了。剩下的，咱们慢慢找。|You have ${book.prints.length} of the three seals. Here’s where to look next.`);
      break;
    case "pitch":
      if(seen("pitch"))return t("又来比一场？这回拿下三色壶，叫大伙儿开开眼。|Back for a match? Show us how to hit all three colours.");
      break;
    case "egret":
      if(seen("egret"))return t("你的白鹭又来等风了。换条风道，敢不敢再飞一趟？|Your egret is back. Take a new path on the next breeze?");
      if(seen("loom"))return t(`把你织的${t(silks[book.silk].name)}系上咯。白鹭借着江风能越过两座桥。|Your ${t(silks[book.silk].name)} ribbons are on. Fly the egret across the bridges.`);
      break;
    case "loom":
      if(seen("loom"))return t(`上次织的${t(silks[book.silk].name)}系在鱼灯尾巴上了。再织一幅？|Your ${t(silks[book.silk].name)} silk is on the koi. Shall we weave another?`);
      break;
    case "parade":
      if(seen("loom"))return t(`这条${t(silks[book.silk].name)}是你亲手织的。提稳咯，去追八朵灯花！|That ${t(silks[book.silk].name)} is your own weaving. Take the koi through eight lights!`);
      break;
    case "0":
      if(seen("0"))return t("竹椅给你留起了。还记得哪只碗先斟吗？|I saved your bamboo chair. Remember which bowl comes first?");
      if(seen("2"))return t("才吃了火锅嗦？坐下喝口茶，歇个脚。|Just finished hotpot? Pull up a chair for tea.");
      break;
    case "tiles":
      if(seen("0"))return t("茶斟好了，来摆两张牌。先想清楚缺哪一门。|The tea is poured. Pull up a chair and choose the suit to leave out.");
      break;
    case "boat":
      if(seen("boat")&&best===100)return t("上回十朵金花一朵没漏。今夜可敢比一比船速？|You lit all ten last time. Ready to race the current?");
      break;
  }
  return t(place.line);
}

// One continuous syrup line per design. Coordinates are shared by the stone,
// the still-warm sugar on the counter, and the printed souvenir.
export const paintings=[
  {name:"锦鲤|Koi",outline:"M231 126 C211 62 137 56 79 111 Q60 89 24 83 Q54 121 24 169 Q55 166 82 141 C140 195 211 185 231 126 Q278 153 294 100 Q284 144 231 126 M231 126",detail:"M181 76 Q135 66 113 38 Q102 76 95 91 M191 166 Q160 201 126 206 Q132 179 108 163 M181 77 Q140 124 182 170 M109 92 Q144 127 110 162 M82 112 Q94 126 82 140 M191 108 a9 9 0 1 0 18 0 a9 9 0 1 0-18 0 M133 105 q16 9 0 17 q16 8 0 18 M148 114 q14 10 0 19 M203 144 Q215 128 231 127"},
  {name:"春蝶|Butterfly",outline:"M160 115 C105 38 21 12 34 77 Q42 121 98 139 C43 175 73 228 119 202 Q153 175 160 140 Q167 175 201 202 C247 228 277 175 222 139 Q278 121 286 77 C299 12 215 38 160 115",detail:"M160 115 Q155 179 160 184 Q165 179 160 115 M160 112 Q154 62 132 58 Q119 50 126 45 M160 112 Q166 62 188 58 Q201 50 194 45 M98 139 Q131 130 157 135 Q142 124 86 78 Q44 60 69 97 T150 131 M222 139 Q189 130 163 135 Q178 124 234 78 Q276 60 251 97 T170 131 M117 141 Q74 174 105 188 Q129 181 141 149 M203 141 Q246 174 215 188 Q191 181 179 149"},
  {name:"羊咩咩|Year of the Goat",outline:"M160 50 Q131 33 107 60 C43 16 8 106 72 122 Q48 119 28 148 Q62 167 97 147 Q106 179 133 198 Q160 237 187 198 Q214 179 223 147 Q258 167 292 148 Q272 119 248 122 C312 106 277 16 213 60 Q189 33 160 50",detail:"M107 60 C156 84 95 153 68 99 Q53 60 91 67 Q118 78 96 92 Q78 100 80 83 M213 60 C164 84 225 153 252 99 Q267 60 229 67 Q202 78 224 92 Q242 100 240 83 M95 147 Q94 122 104 118 M225 147 Q226 122 216 118 M112 144 Q125 118 140 144 M180 144 Q195 118 208 144 M140 166 Q160 157 180 166 L160 178 Z M160 179 Q149 194 136 184 M160 179 Q171 194 184 184 M160 75 L143 94 L160 112 L177 94 Z"},
];

// Do not award unvisited corners when the pointer jumps across the design.
// Each sample is 3–4 design units apart. A fast move is subdivided first.
export function pourTrace(samples,index,previous,current,tolerance=18){
  const steps=previous?Math.min(128,Math.ceil(distance(previous,current)/3.4)):1;
  let next=index;
  for(let i=1;i<=steps&&next<samples.length;i++){
    const p=previous?current.map((v,j)=>previous[j]+(v-previous[j])*i/steps):current;
    if(distance(samples[next],p)>tolerance)continue;
    for(let j=0;j<6&&next<samples.length&&distance(samples[next],p)<=tolerance;j++)next++;
  }
  return next;
}
export const foods=[
  {name:"藕片|Lotus",duration:5.46,color:"#efd7a1"},
  {name:"豆皮|Tofu skin",duration:4.2,color:"#ffb844"},
  {name:"贡菜|Celtuce",duration:3.03,color:"#9bca57"},
];
export const dips=["蒜泥香油|Garlic oil","红油干碟|Chilli","清香芝麻|Sesame"];
export const snacks=["赖汤圆|Rice balls","钟水饺|Dumplings","叶儿粑|Leaf cakes"];
export const cupGoals=[.57,.77,.66];

export function teaScore(level,goal){
  if(level>1)return {state:"spill",points:0};
  const diff=level-goal;
  return {state:diff<-.117?"low":diff>.117?"high":"just",points:Math.round(clamp(1-Math.abs(diff)*2.24)*100)};
}
export function kitchenTick(t,started,index,slow){
  if(started==null)return 0;
  return Math.max(0,(t-started)/(foods[index].duration*(slow?1.69:1)));
}
export function plateScore(heat){
  if(heat<.618)return {state:"early"};
  if(heat>1.0)return {state:"late"};
  return {state:"done",points:Math.round(100-Math.abs(heat-.809)*163)};
}
export function cue(age,round,slow){
  const duration=[1.98,1.77,1.54,1.38][round%4]*(slow?1.44:1);
  const error=age-duration;
  const ready=Math.abs(error)<=(slow?.545:.329);
  const exact=Math.abs(error)<=(slow?.205:.127);
  return {progress:age/duration,ready,exact,early:error<0,points:exact?100:ready?75:0};
}

export function shuffled(values,random=Math.random){
  const a=[...values];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

// Short original verses written for the garden, not quotations.
export const verses=[
  ["春","春风过锦江","竹影摇窗纸","一盏待归人"],
  ["梅","梅花照小楼","新月上茶烟","长桥落晚霞"],
  ["月","明月入新杯","笙歌绕画楼","锦里看花灯"],
  ["竹","竹露湿青衣","锦水送轻舟","余香留碗底"],
  ["灯","一灯留远客","千家迎晓色","红袖掩新妆"],
  ["茶","暖茶候故人","江风轻叩户","画舫过长桥"],
  ["江","江雾绕春帆","巷口糖丝细","院中岁岁欢"],
  ["花","花雨满归舟","一碗暖蓉城","新年竹报平"],
];
export function poemDeal(){
  return shuffled(verses).slice(0,3).map(([word,answer,...other])=>({
    word,answer,options:shuffled([answer,...other]),
  }));
}
