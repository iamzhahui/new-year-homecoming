import { newLamp,playLamp,restoreLamp,teaReady } from "./lamp.mjs";

export const SAVE_KEY="nian-guangzhou-2027-v1";
export const SETTINGS_KEY="nian-guangzhou-options-v1";
export const ALBUM="nian-guangzhou-photos-v1";
export const options = {
  leaf:["墨绿|Jade","嫩绿|Lime","青碧|Mint"],
  fruit:["金黄|Golden","橘红|Tangerine","双色|Mixed"],
  pot:["朱砂|Cinnabar","孔雀青|Teal","米白|Ivory"],
  stem:["桃花|Peach","木棉|Kapok","金菊|Mum","水仙|Narcissus","春兰|Orchid","银柳|Pussy willow"],
  vase:["天青|Celadon","胭脂|Rose","象牙|Ivory"],
  pattern:["水波|Waves","如意|Clouds","木棉|Kapok"],
  seal:["卷角羊|Ram","羊衔花|Flower ram","双羊|Twin rams"],
  words:["花开富贵|May flowers bring fortune","大吉大利|Good luck","春满人间|Spring everywhere","岁岁平安|Peace every year"],
  recipe:["红金|Red & gold","淡粉|Blush","青绿|Fresh green"],
};
export const recipes=[[1,2,3],[0,4,5],[3,4,5]];
export const stamps=["westgate","kumquat","flower","scroll","tea","portrait","crossing","bouquet","orchid","blessing","print","home"];
export const defaultItem=Object.freeze({
  tree:{kind:"tree",leaf:0,fruit:0,pot:0},
  flowers:{kind:"flowers",stems:[0,1,2],vase:0,pattern:0},
  paper:{kind:"paper",words:0,seal:0,side:0},
});
export function cleanItem(item) {
  const allowed=(k,v)=>Number.isInteger(v) && v>=0 && v<options[k].length;
  if(item?.kind==="tree" && ["leaf","fruit","pot"].every(k=>allowed(k,item[k]))) {
    return {kind:"tree",leaf:item.leaf,fruit:item.fruit,pot:item.pot};
  }
  if(item?.kind==="flowers" && Array.isArray(item.stems) && item.stems.length===3 &&
    item.stems.every(i=>allowed("stem",i)) && allowed("vase",item.vase) && allowed("pattern",item.pattern)) {
    return {kind:"flowers",stems:[...item.stems],vase:item.vase,pattern:item.pattern};
  }
  if(item?.kind==="paper" && allowed("words",item.words) && allowed("seal",item.seal) && [0,1].includes(item.side)) {
    return {kind:"paper",words:item.words,seal:item.seal,side:item.side};
  }
  return null;
}
export function itemName(item,tr){
  if(!item)return "";
  if(item.kind==="paper")return tr(options.words[item.words]);
  if(item.kind==="flowers")return tr(options.stem[item.stems[1]])+tr("花束| bouquet");
  return tr(options.fruit[item.fruit])+tr("年桔| kumquat");
}

const inList=(value,allowed)=>allowed.includes(value)?value:null;
const subset=(values,allowed)=>Array.isArray(values)?[...new Set(values.filter(v=>allowed.includes(v)))]:[];
const plant=item=>["tree","flowers"].includes(item?.kind)?cleanItem(item):null;
const scroll=item=>item?.kind==="paper"?cleanItem(item):null;
export const homeLayout=value=>({
  left:plant(value?.left),window:plant(value?.window),table:plant(value?.table),
  paper:scroll(value?.paper),fu:value?.fu===true,
  glass:inList(value?.glass,[1,2,3])??0,
});
// A camera close-up is never a destination for a physical gift.
export function arrange(home,item,slot){
  const gift=cleanItem(item);
  if(!gift)return home;
  const seats=["left","table","window"];
  const dest=gift.kind==="paper"?"paper":seats.includes(slot)?slot:"window";
  const next={...home};
  for(const id of seats)if(JSON.stringify(gift)===JSON.stringify(next[id]))next[id]=null;
  next[dest]=gift;
  return next;
}
export function restore(data) {
  const seals=subset(data?.seals,stamps);
  const home=homeLayout(data?.home);
  if(seals.length!==stamps.length)home.glass=0;
  if(!seals.includes("print"))home.fu=false;
  const game={
    lamp:restoreLamp(data?.lamp),
    route:inList(data?.route,["kumquat","flower"]),
    seals,
    tree:data?.tree?.kind==="tree"?cleanItem(data.tree):null,
    flowers:data?.flowers?.kind==="flowers"?cleanItem(data.flowers):null,
    paper:scroll(data?.paper),sharedPaper:scroll(data?.sharedPaper),guest:cleanItem(data?.guest),
    shared:data?.shared?.kind==="flowers"?cleanItem(data.shared):null,
    carry:inList(data?.carry,["tree","flowers","guest","shared"]),
    home,
    vase:inList(data?.vase,[0,1,2])??0, pattern:inList(data?.pattern,[0,1,2])??0,
    trail:data?.trail===true, petals:subset(data?.petals,["north","west","south"]),
    tea:inList(data?.tea,[0,1,2]), recipe:inList(data?.recipe,[0,1,2]),
    postcard:inList(data?.postcard,[0,1,2]),
    visits:Number.isSafeInteger(data?.visits)&&data.visits>0?data.visits:0,
  };
  if(game.lamp.stage==="settle"&&(!game.tree||!game.flowers||!game.paper)){
    game.lamp=newLamp(game.lamp.run,!game.tree?"pot":!game.flowers?"stems":"words");
  }
  return game;
}

// A seal is the consequence of a valid craft or visit, never of travel alone.
export function play(state,event){
  function award(id,fields) {
    return {...state,...fields,seals:[...new Set([...state.seals,id])]};
  }
  switch(event.type){
    case "lantern":return playLamp(state,event);
    case "route":
      return ["kumquat","flower"].includes(event.id)?{...state,route:event.id}:state;
    case "craft": {
      const item=cleanItem(event.item);
      if(!item)return state;
      if(item.kind==="tree")return award("kumquat",{tree:item,carry:"tree"});
      if(item.kind==="paper")return award("scroll",{paper:item});
      if(event.from==="bouquet") {
        if (!Number.isInteger(event.recipe)||!recipes[event.recipe]?.every(v=>item.stems.includes(v)))return state;
        return award("bouquet",{flowers:item,carry:"flowers",recipe:event.recipe});
      }
      return award("flower",{flowers:item,carry:"flowers"});
    }
    case "cooperate": {
      const shared=cleanItem(event.item);
      if(shared?.kind==="paper")return award("scroll",{sharedPaper:shared});
      return shared?.kind==="flowers"?award("flower",{shared,carry:"shared"}):state;
    }
    case "vase": {
      const {vase,pattern}=event;
      if(![vase,pattern].every(v=>[0,1,2].includes(v)))return state;
      return award("orchid",{vase,pattern,flowers:state.flowers?{...state.flowers,vase,pattern}:null});
    }
    case "photo":
      return ["portrait","westgate"].includes(event.id)&&[0,1,2].includes(event.frame)?
        award(event.id,{postcard:event.frame}):state;
    case "tea":
      return [0,1,2].includes(event.tea)&&teaReady(event.fill)?
        award("tea",{tea:event.tea}):state;
    case "rub":
      return event.tiles===511 ? award("print",{}):state;
    case "match":
      return event.pairs===4 ? award("blessing",{}):state;
    case "trail":
      return {...state,trail:true,petals:[]};
    case "petal": {
      if(!state.trail||state.petals.includes(event.id)||!["north","south","west"].includes(event.id))return state;
      const petals=[...state.petals,event.id];
      return petals.length===3?award("crossing",{petals,trail:false}):{...state,petals};
    }
    case "gift": {
      const guest=cleanItem(event.item);
      const carry=guest?.kind==="paper"?(state.carry==="guest"?null:state.carry):"guest";
      return guest?{...state,guest,carry}:state;
    }
    case "hold":
      return event.key===null || (["guest","tree","flowers","shared"].includes(event.key)&&plant(state[event.key]))?
        {...state,carry:event.key}:state;
    case "place": {
      const home=homeLayout(event.home);
      const matches=(item)=>!item || [state.tree,state.flowers,state.paper,state.sharedPaper,state.guest,state.shared,...Object.values(state.home)]
        .some(v=>JSON.stringify(item)===JSON.stringify(v));
      if([home.left,home.window,home.table,home.paper].some(item=>!matches(item)))return state;
      if(home.fu&&!state.seals.includes("print"))return state;
      if(home.glass&&state.seals.length!==stamps.length)return state;
      if(!Object.values(home).some(Boolean))return {...state,home};
      return award("home",{home,visits:state.visits+1});
    }
    default:return state;
  }
}
export function nextStop(s) {
  if((s.guest||s.shared||s.sharedPaper)&&!s.seals.includes("home"))return "home";
  if(!s.route&&!s.tree&&!s.flowers&&!s.shared)return s.seals.includes("westgate")?"kumquat":"westgate";
  if(!s.tree&&!s.flowers&&!s.shared)return s.route;
  if(!s.seals.includes("home"))return "home";
  return ["scroll","westgate","crossing","tea","portrait","flower","kumquat","bouquet","orchid","blessing","print"]
    .find(id=>!s.seals.includes(id))??"home";
}

export function readLocal(key){
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
export function saveLocal(key,data){
  try{localStorage.setItem(key,JSON.stringify(data)); return true;}catch{return false;}
}
