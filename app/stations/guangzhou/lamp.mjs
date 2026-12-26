// The five petals are earned by interacting with the market. A visit, a
// photo or a pre-existing set of twelve seals cannot advance this story.
export const stages = [
  // id, place, number of petals on entry, seal on completion
  ["gate","westgate",0,"westgate"],
  ["pot","kumquat",0,"kumquat"],
  ["tea","tea",1],["pour","tea",1,"tea"],
  ["couplet","portrait",1,"portrait"],
  ["bud","flower",2,"flower"],["hunt","crossing",2,"crossing"],
  ["stems","bouquet",2,"bouquet"],["glaze","orchid",2,"orchid"],
  ["pairs","blessing",3,"blessing"],["rub","print",3,"print"],
  ["words","scroll",4],["stamp","scroll",4,"scroll"],
  ["settle","home",5],["light","home",5,"home"],["lit","home",5],
];
const stageIndex=id=>stages.findIndex(s=>s[0]===id);
const count=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max?x:0;
export const stageOf=q=>stages[stageIndex(q.stage)];
export const petals=q=>stageOf(q)[2];
export const finished=q=>q.stage==="lit";
export const active=q=>!!q&&!q.paused&&!finished(q);
export const isLit=q=>q?.run>0||q?.stage==="lit";
const clues=[
  {pot:1,tea:1,couplet:0,bud:0,glaze:0,words:2,seal:2,side:0,start:10},
  {pot:2,tea:2,couplet:1,bud:1,glaze:2,words:0,seal:0,side:1,start:19},
  {pot:0,tea:0,couplet:0,bud:2,glaze:1,words:3,seal:1,side:1,start:27},
];
export const caseOf=q=>clues[q.run%clues.length];
export const flowerOrder=q=>[[0,2,1],[1,0,2],[2,1,0]][caseOf(q).bud];
export const slips=["south","north","west"];
export const guideTo=q=>stageOf(q)[1];
export const placeOf=q=>q.stage==="hunt"?slips[flowerOrder(q)[q.cursor]]:stageOf(q)[1];
export const teaLow=.64,teaHigh=.84;
export const teaReady=fill=>Number.isFinite(fill)&&fill>=teaLow&&fill<=teaHigh;
export const lines=["花城春色","岭南新岁"];
export const wishes=["花开富贵","大吉大利","春满人间","岁岁平安"];
export function wordTiles(q){
  const phrase=wishes[caseOf(q).words];
  const order=[[2,0,3,1],[1,3,2,0],[2,1,3,0]][q.run%3];
  return order.map(i=>phrase[i]);
}
export const pairWords=["花开|Bloom","大吉|Luck","如意|Wish","平安|Peace"];
export const arrangement=q=>caseOf(q).side?["window","left","paper"]:["left","window","paper"];
export const switches=[19,7,14,28,25];
export const litBit=(mask,i)=>!!(mask&(1<<i));

// This five-switch ring is reversible. Find the shortest path to all lit.
// Give only the first move when a player requests a hint.
export function lightTip(mask){
  const seen=new Set([mask]),queue=[[mask,[]]];
  for(const [m,path] of queue){
    if(m===31)return path[0];
    switches.forEach((s,i)=>{
      if(!seen.has(m^s)){seen.add(m^s);queue.push([m^s,[...path,i]]);}
    });
  }
  return null;
}
export function newLamp(run=0,stage="gate"){
  const q={stage,run,paused:false,cursor:0};
  if(stage==="pairs")Object.assign(q,{found:0,flips:[],deck:[0,1,2,0,3,2,3,1]});
  if(stage==="rub")q.ink=0;
  if(stage==="words")q.placed=[];
  if(stage==="light")q.lights=caseOf(q).start;
  return q;
}
export function dealPackets(){
  const deck=[0,0,1,1,2,2,3,3];
  for(let i=7;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}
const validDeck=a=>Array.isArray(a)&&a.length===8&&[0,1,2,3].every(i=>a.filter(k=>i===k).length===2);
export function restoreLamp(data){
  if(stageIndex(data?.stage)<0)return newLamp();
  const q=newLamp(count(data.run,999999),data.stage);
  q.paused=!finished(q)&&data.paused===true;
  q.cursor=count(data.cursor,({couplet:1,hunt:2,stems:2,words:3,stamp:1,settle:2})[q.stage]??0);
  if(q.stage==="rub")q.ink=count(data.ink,510);
  if(q.stage==="words"){
    // Keep the exact block chosen for repeated characters such as 岁岁.
    // A save from before tile positions were stored still has its prefix.
    const tiles=wordTiles(q),phrase=wishes[caseOf(q).words];
    for(let i=0;i<q.cursor;i++){
      const k=data.placed?.[i];
      const valid=j=>Number.isInteger(j)&&tiles[j]===phrase[i]&&!q.placed.includes(j);
      q.placed.push(valid(k)?k:tiles.findIndex((_,j)=>valid(j)));
    }
  }
  if(q.stage==="light"&&count(data.lights,30)===data.lights)q.lights=data.lights;
  if(q.stage==="pairs"&&validDeck(data.deck)){
    q.deck=[...data.deck];q.found=count(data.found,14);
    if(Array.isArray(data.flips)){
      const flips=[...new Set(data.flips.filter(i=>Number.isInteger(i)&&i>=0&&i<8&&!litBit(q.found,q.deck[i])))].slice(0,2);
      if(flips.length<2||q.deck[flips[0]]!==q.deck[flips[1]])q.flips=flips;
    }
  }
  return q;
}

function advance(game,q,event){
  const [, , ,seal]=stageOf(q);
  const stage=stages[stageIndex(q.stage)+1][0];
  // Nobody has to dismantle their own room to finish (or replay) a clue.
  const keepLayout=stage==="settle"&&(game.visits>0||Object.values(game.home).some(Boolean));
  const lamp=newLamp(q.run,keepLayout?"light":stage);
  if(lamp.stage==="pairs"&&validDeck(event.deck))lamp.deck=[...event.deck];
  const next={...game,lamp};
  if(seal&&!game.seals.includes(seal))next.seals=[...game.seals,seal];
  const c=caseOf(q);
  // A first-time visitor can take these back and arrange them. A returning
  // player never loses their own flowers, inscription, gifts, or room.
  if(q.stage==="pot"&&!game.tree){
    next.tree={kind:"tree",leaf:0,fruit:2,pot:c.pot};
    if(!game.carry)next.carry="tree";
  }
  if(q.stage==="glaze"&&!game.flowers){
    next.vase=[1,2,0][c.glaze];
    next.pattern=2;
    next.flowers={kind:"flowers",stems:flowerOrder(q),vase:next.vase,pattern:next.pattern};
    if(!game.carry)next.carry="flowers";
  }
  if(q.stage==="stamp"&&!game.paper)next.paper={kind:"paper",words:c.words,seal:c.seal,side:c.side};
  if(q.stage==="pour"&&game.tea==null)next.tea=c.tea;
  return next;
}
export function playLamp(game,event){
  const q=game.lamp;
  if(event.step!==q.stage)return game;
  if(event.action==="pause"&&!finished(q))return {...game,lamp:{...q,paused:!q.paused}};
  if(event.action==="again"&&finished(q))return {...game,lamp:newLamp(q.run<999999?q.run+1:1)};
  if(!active(q)||event.site!==placeOf(q))return game;
  const c=caseOf(q),value=event.value;
  const edit=delta=>({...game,lamp:{...q,...delta}});
  const done=()=>advance(game,q,event);
  const take=(valid,n)=>!valid?game:q.cursor+1===n?done():edit({cursor:q.cursor+1});
  switch(q.stage){
    case "gate":return value==="tassel"?done():game;
    case "pot":case "tea":case "bud":case "glaze":return value===c[q.stage]?done():game;
    case "pour":return teaReady(value)?done():game;
    case "couplet":return take(value===lines[c.couplet][q.cursor+2],2);
    case "hunt":return take(value===placeOf(q),3);
    case "stems":return take(value===flowerOrder(q)[q.cursor],3);
    case "pairs":{
      if(!Number.isInteger(value)||value<0||value>7||(q.flips.length===1&&q.flips.includes(value))||litBit(q.found,q.deck[value]))return game;
      if(q.flips.length!==1)return edit({flips:[value]});
      if(q.deck[q.flips[0]]!==q.deck[value])return edit({flips:[...q.flips,value]});
      const found=q.found|(1<<q.deck[value]);
      return found===15?done():edit({flips:[],found});
    }
    case "rub":{
      if(!Number.isInteger(value)||value<0||value>8||litBit(q.ink,value))return game;
      const ink=q.ink|1<<value;
      return ink===511?done():edit({ink});
    }
    case "words":{
      if(value!==wishes[c.words][q.cursor])return game;
      const tiles=wordTiles(q);
      const i=event.tile??tiles.findIndex((ch,j)=>ch===value&&!q.placed.includes(j));
      if(!Number.isInteger(i)||tiles[i]!==value||q.placed.includes(i))return game;
      return q.cursor===3?done():edit({cursor:q.cursor+1,placed:[...q.placed,i]});
    }
    case "stamp":return take(value===(q.cursor?c.side:c.seal),2);
    case "settle":{
      const slot=arrangement(q)[q.cursor],gift=["tree","flowers","paper"][q.cursor];
      if(value!==slot||!game[gift])return game;
      // The player can pause, decorate elsewhere and come back mid-step.
      // Never replace an occupied slot or clone an item placed meanwhile.
      const next=take(true,3);
      const placed=["left","window","table"].some(k=>JSON.stringify(game.home[k])===JSON.stringify(game[gift]));
      if(!game.home[slot]&&!placed)next.home={...game.home,[slot]:{...game[gift]}};
      if(q.cursor===2){
        if(!game.home.paper&&game.seals.includes("print"))next.home={...next.home,fu:true};
        next.visits=game.visits+1;
      }
      return next;
    }
    case "light":{
      if(value==="reset")return edit({lights:c.start});
      if(!Number.isInteger(value)||value<0||value>=5)return game;
      const lights=q.lights^switches[value];
      return lights===31?done():edit({lights});
    }
    default:return game;
  }
}
