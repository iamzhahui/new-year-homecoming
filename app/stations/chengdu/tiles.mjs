import {shuffled} from "./activities.mjs";

export const suits=["万|Characters","筒|Dots","条|Bamboo"];
export const rankNames="一二三四五六七八九";
export const suitOf=x=>Math.floor(x/10);
export const rankOf=x=>x%10;
export function tileName(x){
  return rankNames[rankOf(x)-1]+suits[suitOf(x)].split("|")[0]+"|"+rankOf(x)+" "+suits[suitOf(x)].split("|")[1];
}

// Deliberately a short missing-suit puzzle. No betting, money or scoring
// conventions from table games. Tiles are encoded as suit * 10 + rank.
export function groupTiles(hand){
  if(hand.length%3!==2||hand.some(v=>!Number.isInteger(v)||v<1||v>29||v%10===0))return null;
  const counts=new Uint8Array(30);
  for(const v of hand)if(++counts[v]>4)return null;
  if(new Set(hand.map(suitOf)).size===3)return null;
  function divide(){
    const x=counts.findIndex(v=>v!==0);
    if(x===-1)return [];
    for(const row of [[x,x,x],[x,x+1,x+2]]){
      const triplet=row[1]===x;
      if(triplet?counts[x]<3:x%10>7||!counts[x+1]||!counts[x+2])continue;
      row.forEach(v=>counts[v]--);
      const more=divide();
      row.forEach(v=>counts[v]++);
      if(more)return [row,...more];
    }
    return null;
  }
  for(let v=1;v<30;v++){
    if(counts[v]<2)continue;
    counts[v]-=2;
    const groups=divide();
    counts[v]+=2;
    if(groups)return [...groups,[v,v]];
  }
  return null;
}

export function handForRound(round,random=Math.random){
  const [s,t,missing]=shuffled([0,1,2],random);
  const pick=n=>Math.floor(random()*n);
  const seq=suit=>{
    const a=10*suit+pick(7)+1;
    return [a,a+1,a+2];
  };
  const pong=suit=>Array(3).fill(10*suit+pick(9)+1);
  let tiles;
  for(let i=0;i<18;i++){
    if(round===0)tiles=[...seq(s),...Array(2).fill(10*t+1+pick(9))];
    else if(round===1)tiles=[...pong(s),...seq(t),...Array(2).fill(10*s+1+pick(9))];
    else tiles=[...seq(s),...seq(s),...pong(t),...seq(t),...Array(2).fill(10*s+pick(9)+1)];
    if(groupTiles(tiles))break;
    tiles=null;
  }
  // Bounded fallback also covers a pathological constant source of randomness.
  if(!tiles){
    const values=round===1?[1,2,3,11,11,11,9,9]:[1,2,3,5,5,5,11,12,13,16,17,18,7,7];
    tiles=values.map(x=>x>10?10*t+x%10:10*s+x);
  }
  const [answer]=tiles.splice(round===0?1:pick(tiles.length),1);
  tiles.sort((a,b)=>a-b);
  const others=[s,t].flatMap(u=>Array.from({length:9},(_,i)=>u*10+i+1))
    .filter(x=>tiles.filter(v=>v===x).length<4&&!groupTiles([...tiles,x]));
  const pool=shuffled(others,random).slice(0,2);
  if(round>0)pool.push(missing*10+pick(9)+1);
  return {tiles,options:shuffled([answer,...pool],random),missing,answer};
}
