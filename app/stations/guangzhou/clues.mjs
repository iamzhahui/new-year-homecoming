import { caseOf,flowerOrder,lightTip,lines,wishes } from "./lamp.mjs";
import { options } from "./story.mjs";

export const teas=["普洱|Pu’er","香片|Jasmine","铁观音|Tieguanyin"];
export const glazes=["胭脂|Rose","象牙|Ivory","天青|Celadon"];
export const corners=["左下|Lower left","右下|Lower right"];
const directions=["南边|south","北边|north","西边|west"];
const slipNames=["桃花|Peach","木棉|Kapok","年桔|Citrus"];
export function slipRecord(q,tr){
  const n=q.stage==="hunt"?q.cursor:q.stage==="stems"?3:0;
  return flowerOrder(q).slice(0,n).map(i=>tr(slipNames[i])).join(" → ");
}
const letterTitle=["阿穗|Sui","桔叔|Gat","芬姐|Fan","画社师傅|Artist","阿棠|Tong","小满|Moon",
  "芳姨|Fong","兰姐|Lan","林叔|Lam","周师傅|Chow","梁伯|Leung","阿嫲|Grandma"];
const speaker={gate:0,pot:1,tea:2,pour:2,couplet:3,bud:4,hunt:5,stems:6,glaze:7,pairs:8,rub:9,words:10,stamp:10,settle:11,light:11,lit:11};
const voice=q=>letterTitle[speaker[q.stage]];
const ordered=(q,labels,tr)=>flowerOrder(q).map(i=>tr(labels[i])).join(" → ");
export function wordsFor(q,tr){
  const c=caseOf(q),n=q.cursor;
  const teaLine=[
    "桔盆底下有张茶票。对对底色和字数，换一盅带花香的茶。|A tea ticket under the pot. Match its colour and squares to a floral tea.",
    "桔盆里藏了张旧茶票。一个方框一个字，哪块牌子对得上？|One square for each character on the tea ticket. Which sign matches?",
    "桔盆底的茶票褪了色。还看得出一点朱红和两个字印。|A faded ticket under the pot. Two characters and a trace of red.",
  ][q.run%3];
  const title=tr(voice(q));
  const note=(a,b)=>({title,clue:tr(a),help:tr(b)});
  switch(q.stage){
    case "gate":return note("阿嫲的木棉灯散了。接过灯穗，帮我找回五片灯瓣吧。|Grandma’s lantern fell apart. Take the tassel and find five petals.",
      "点我手边的灯穗，或按下方的接灯穗。|Tap the tassel in my hand or use the button below.");
    case "pot":return note([
      "红纸夹在年桔盆底。挑一只跟孔雀尾巴同色的盆。|Red paper under a pot. Find the colour of a peacock’s tail.",
      "这次红纸藏在年桔下，盆色像刚盛出来的白粥。|Find paper under the pot the colour of rice porridge.",
      "红纸藏在年桔底下，盆色和门上挥春一样。|Look under the pot the colour of New Year scrolls.",
    ][q.run%3],"看年年大吉摊，找"+options.pot[c.pot].split("|")[0]+"色盆。|Pick the "+options.pot[c.pot].split("|")[1].toLowerCase()+" pot at the citrus stall.");
    case "tea":return note(teaLine,"抬头看茶柜，点「"+teas[c.tea].split("|")[0]+"」这块牌。|Choose "+teas[c.tea].split("|")[1]+" on the tea cabinet.");
    case "pour":return note("斟到七分，茶盏底下的暗字才会显出来。|Pour to seven tenths to reveal writing in the cup.",
      "按住斟茶，在两条金线间松手。也能点加减微调。|Hold to pour, release between the lines or use + and −.");
    case "couplet":return note(
      "茶盏显出「"+lines[c.couplet].slice(0,2)+"」。照画社门联，从上往下补两个字。|The cup says "+lines[c.couplet].slice(0,2)+". Finish the studio couplet from top to bottom.",
      (c.couplet?"找右联":"找左联")+"，依次点「"+lines[c.couplet].slice(2).split("").join("」「")+"」。|Read the "+(c.couplet?"right":"left")+" strip. Tap "+lines[c.couplet][2]+" then "+lines[c.couplet][3]+".");
    case "bud":return note([
      "画师送了张花样。找找花档里那枝粉红，花谢了能结甜果。|The artist left a sketch. Find the pink blossom that bears sweet fruit.",
      "画师画了一朵红花，五瓣如火。阿嫲的灯就照它扎的。|Five petals like flames. Which flower inspired Grandma’s lantern?",
      "画师说，照画样找一朵小太阳，细细的花瓣围成一圈。|Match the sketch to a tiny sun with a ring of thin petals.",
    ][q.run%3],"在桃花灼灼摊找"+options.stem[c.bud].split("|")[0]+"。|Choose "+options.stem[c.bud].split("|")[1]+" at the flower stall.");
    case "hunt":{
      const id=flowerOrder(q)[n];
      const name=slipNames[id].split("|"),dir=directions[id].split("|");
      return note([
        "花坛这盏灯，背对北方找「花」字。取粉色花笺，记住顺序。|Face away from north. Take the pink slip under 花.",
        "跟着地图上 N 指的方向，取「羊」字下的红花笺。|Follow N on the map to the red slip below 羊.",
        "日头从哪边落下？在那面灯的「迎」字下，取金色花笺。|Face sunset. Take the gold slip under 迎.",
      ][id],"去花坛"+dir[0]+"，取代表"+name[0]+"的那张。|Go "+dir[1]+" and take the "+name[1]+" slip.");
    }
    case "stems":return note("按花笺顺序插三枝，年桔的金色用菊花替。|Arrange three stems in slip order. Use a gold mum for citrus.",
      "从左到右插入 "+ordered(q,options.stem,tr)+"。|Left to right, "+ordered(q,options.stem,tr)+".");
    case "glaze":return note([
      "花束里夹了块釉样，红得像荔枝皮。柜上哪只瓶和它同色？|A glaze sample tied to the stems. Which vase matches the lychee skin?",
      "花束里夹了块釉样，像雨后的天。找出和它同色的瓶。|Match the sample from your bouquet to the colour of a clearing sky.",
      "花束里夹了块釉样，像刚剥的荔枝肉。该用哪只瓶？|The glaze sample is the colour of peeled lychee. Which vase matches?",
    ][q.run%3],["上层最左边的红瓶。|The red vase on the left.","正中间的白瓶。|The white vase in the middle.","最右边的青瓶。|The teal vase on the right."][c.glaze]);
    case "pairs":return note("桔庆有余的利是乱了。翻出四对祝福，拼回灯纸上的字。|Match four pairs of wishes to restore the missing print.",
      "点柜台上的利是封。记住翻错的两张，再点另一张。|Turn two packets. Remember mismatches and try another.");
    case "rub":return note("把春联铺的红纸擦一遍，福字背后藏着一句挥春。|Rub the paper in the print shop to uncover a New Year wish.",
      "在红纸上划过所有暗格，也可以逐格点亮。|Brush across the dark squares or tap each one.");
    case "words":return note("拓纸显出「"+wishes[c.words]+"」。到挥春摊依次排字。|The print reads "+wishes[c.words]+". Set the characters in that order.",
      "下一个字是「"+wishes[c.words][n]+"」。|Tap "+wishes[c.words][n]+".");
    case "stamp":return note(n?
      "还记得纸样上的印在哪一角吗？照着盖，别盖反喽。|Which corner held the sample seal? Stamp the same side.":
      "看看纸样上的小羊，选出同一枚印。记住它落在哪一角。|Match the ram on the print. Remember which corner it’s in.","先点"+options.seal[c.seal].split("|")[0]+"，再点"+corners[c.side].split("|")[0]+"。|Select "+options.seal[c.seal].split("|")[1]+", then "+corners[c.side].split("|")[1]+".");
    case "settle":return note([
      "还记得羊印落在哪边吗？请把年桔摆到同一侧的窗台。|Remember the ram seal? Place the citrus by the window on that side.",
      "另一扇窗留给你亲手插的花，一左一右才热闹。|Set your bouquet by the opposite window.",
      "两扇窗中间还空着，把挥春和福字贴上去吧。|Hang the scroll and lucky print between the windows.",
    ][n],[
      c.side?"刚才盖在右下，年桔放右窗。|The seal was on the right. Use the right sill.":"刚才盖在左下，年桔放左窗。|The seal was on the left. Use the left sill.",
      c.side?"把花放在左窗。|Use the left window.":"把花放在右窗。|Use the right window.",
      "点两扇窗中间的正墙。|Touch the wall between the windows.",
    ][n]);
    case "light":return note("点一瓣，它和挨着的两瓣都会明暗互换。让五瓣一起亮。|Tap a petal to toggle it and both neighbours. Light all five.",
      "下一步点第 "+(lightTip(q.lights)+1)+" 瓣。最上面是第一瓣，顺时针数。|Try petal "+(lightTip(q.lights)+1)+". Count clockwise from the top.");
    default:return note("盏灯返到屋企喇。灯一亮，就知你哋到家了。|Our lamp is glowing. Now I know you’re home.","到手账可以再解一回，线索会变。|New clues await in the journal.");
  }
}
export const errors={
  pot:"这盆底下只有泥。再比比盆色。|Only soil underneath. Try another colour.",
  tea:"茶香不对。再看看招牌的底色和字数。|Look at the colour and length of the signs again.",
  couplet:"不是这个字。顺着同一边的门联往下读。|Stay on the same side and read down.",
  bud:"花瓣对不上，试试旁边那瓶。|The petals don’t match. Look at the next vase.",
  hunt:"这面灯上的字对不上。换个方向再看看。|The character doesn’t match. Try another side.",
  stems:"顺序不对。金色花笺要配金菊。|Check the order. The golden slip stands for a mum.",
  glaze:"这不是需要的釉色，再看上层三只瓶。|Check the colour of the top row again.",
  words:"字序错了，已排好的字还在。|Check the order. The earlier letters are safe.",
  settle:"想想羊印的方向，桔树和花要分开摆。|Check the seal. Use a different window for each gift.",
  stamp:"对照纸角画的小羊，印章和位置都要合上。|Check the ram and the corner on the paper.",
};
