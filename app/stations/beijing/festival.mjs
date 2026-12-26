import { places,homes,sites } from "./plan.mjs";
import { validWalk } from "./listening.mjs";
export const saveKey="nian.beijing.shichahai.2027.v1";
export const labels = {
  drum:"鼓楼回声|Drum echo",lane:"老铺幌子|Shop signs",ink:"连年有余|New Year print",
  sweet:"冰糖葫芦|Tanghulu",rabbit:"彩塑兔儿爷|Lord Rabbit",bridge:"银锭观山|Western Hills",
  sound:"后海三声|Houhai soundscape",tea:"一壶年书|Tea tale",stage:"开台锣|Overture gong",
  ice:"冰车灯印|Ice trail",stone:"门墩花边|Stone trim",home:"手包饺子|Dumplings",
  paper:"胡同窗花|Window flower",dinner:"全家福|Family portrait",
  qiao:"梅院糖瓜|Malt candy",lu:"鱼院风车|Pinwheel",yan:"燕院灯笼|Lantern"
};
export const wishes=[
  ["盼老街坊身子骨儿都硬朗。|I wish all the old neighbours good health.","梅开小院人添寿","春到千门福满堂","福寿安康"],
  ["我这鱼铺，年年有余就好！|May the fish stall always have plenty.","一网银鳞添喜气","满堂春色庆丰年","年年有余"],
  ["爸爸要回家了，咱们一起吃年饭。|Dad is coming home for dinner!","燕归旧巷迎新岁","人聚小楼话故乡","阖家团圆"]
];
export const ingredients=["韭菜鸡蛋|Chives & egg","白菜猪肉|Cabbage & pork","香菇青菜|Greens & mushrooms"];
export const sounds=["踏雪|Steps","穿堂风|Wind","冰车|Skates","鸽哨|Pigeon whistle","铜铃|Bell","鼓点|Drum"];
export const households=homes.map(h=>h.id);
export const scenes=["玉兔迎春|Spring rabbit","雪落银锭|Bridge in snow","团圆灯市|Lantern fair"];


export const stampCount=p=>Object.keys(places).filter(id=>p[id]).length;
export const litHouses=p=>households.filter(id=>p[id]).length;
const index=(v,n)=>Number.isInteger(v) && v>=0 && v<n;
const list=(v,n,max)=>Array.isArray(v) && v.length===n && v.every(x=>index(x,max));
const range=(x,min,max)=>Number.isFinite(x) && x>=min && x<=max;
export function valid(id,v) {
  if(!Object.hasOwn(sites,id) || !v || typeof v!=="object" || Array.isArray(v))return false;
  if(!Object.hasOwn(places,id))return v.done===true && index(v.color,5);
  switch(id) {
    case "drum":return v.done===true&&(v.taps===undefined||list(v.taps,3,2));
    case "paper":return index(v.pattern,3)&&index(v.color,5)&&Array.isArray(v.cuts)&&range(v.cuts.length,1,9)&&
      v.cuts.every(item=>Array.isArray(item)&&item.length===3&&range(item[0],85,168)&&range(item[1],0,.79)&&index(item[2],3));
    case "rabbit":return list(v.paints,3,5);
    case "ink":return Array.isArray(v.plates)&&v.plates.length===3&&v.plates.every(a=>Array.isArray(a)&&a.length===2&&a.every(x=>range(x,-5,5)));
    case "sweet":return list(v.fruit,5,4)&&v.spin===100;
    case "sound":return list(v.notes,3,6)&&(v.trail===undefined||validWalk(v.trail));
    case "home":return index(v.stuffing,3)&&v.cooked===true;
    case "stage":return index(v.scene,3)&&index(v.tint,3);
    case "tea":return index(v.story,2);
    case "dinner":return list(v.dishes,4,4)&&new Set(v.dishes).size===4&&
      (v.garment===undefined||index(v.garment,5));
    case "ice":return index(v.course,2)&&Number.isInteger(v.strokes)&&range(v.strokes,1,1e6);
    case "bridge":return typeof v.time==="string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v.time) &&
      (v.birds===undefined || typeof v.birds==="boolean")&&(v.phase===undefined||index(v.phase,5));
    default:return households.includes(id)?v.couplet===households.indexOf(id)&&index(v.gift,3)&&
      (v.tone===undefined||index(v.tone,2)) &&
      (v.parts===undefined||list(v.parts,id==="lu"?4:1,id==="qiao"?3:5)):v.done===true;
  }
}
const paperVersion=({pattern,cuts,color,trim})=>({pattern,cuts,color,trim:trim===true});
const recordFields={
  drum:["done","taps"],
  sweet:["fruit","spin"],rabbit:["paints"],ink:["plates"],bridge:["time","phase","birds"],sound:["notes","trail"],
  tea:["story"],stage:["scene","tint"],home:["stuffing","cooked"],dinner:["dishes","garment"]
};
const bestScore=n=>Number.isInteger(n)&&range(n,1,1e6)?n:null;
function restore(id,value) {
  const visits=Number.isSafeInteger(value.visits)&&value.visits>0?value.visits:1;
  if(id==="paper") {
    const gallery=Array.isArray(value.gallery)?value.gallery.filter(v=>valid(id,v)).slice(0,8).map(paperVersion):[];
    return {...paperVersion(value),gallery,visits};
  }
  if(id==="ice")return {course:value.course,strokes:value.strokes,assisted:value.assisted===true,visits,
    best:[0,1].map(i=>bestScore(value.best?.[i]))};
  if(!Object.hasOwn(places,id))return {visits,done:true,color:value.color};
  const fields=recordFields[id]||(households.includes(id)?["couplet","gift","tone","parts"]:["done"]);
  return {...Object.fromEntries(fields.filter(k=>Object.hasOwn(value,k)).map(k=>[k,value[k]])),visits};
}
export function readBook() {
  try {
    const data=JSON.parse(localStorage.getItem(saveKey)||"{}");
    return Object.fromEntries(Object.entries(data).filter(([id,v])=>valid(id,v))
      .map(([id,v])=>[id,restore(id,v)]));
  } catch {return {};}
}
export function archive(progress,id,item) {
  if(!valid(id,item))return progress;
  const old=progress[id];
  const reward={...item,visits:(Number(old?.visits)||0)+1};
  if(id==="sound" && !item.trail && validWalk(old?.trail))reward.trail=old.trail;
  if(id==="ice") {
    reward.best=[0,1].map(course=>{
      const best=bestScore(old?.best?.[course]);
      if(item.assisted || item.course!==course)return best||null;
      return Math.min(best||Infinity,item.strokes);
    });
  }
  if(id==="paper") {
    const versions=old?[old,...(Array.isArray(old.gallery)?old.gallery:[])]:[];
    const identity=({cuts,color,pattern,trim})=>JSON.stringify([cuts,color,pattern,trim]);
    const seen=new Set([identity(item)]);
    reward.gallery=[];
    for(const v of versions) {
      if(!valid("paper",v) || seen.has(identity(v)) || reward.gallery.length===8)continue;
      seen.add(identity(v));
      reward.gallery.push(paperVersion(v));
    }
  }
  return {...progress,[id]:reward};
}

export function writeBook(book) {
  try {localStorage.setItem(saveKey,JSON.stringify(book));return true;}
  catch {return false;}
}
export function bilingual(en=false) {
  return value=>{
    const [zh,other]=String(value??"").split("|");
    return en && other?other:zh;
  };
}
