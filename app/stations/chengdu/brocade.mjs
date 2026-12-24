import {bearing,delta,distance,lengthOf,planWalk,visible} from "./navigation.mjs";

export const silks=[
  {name:"芙蓉红|Hibiscus",base:"#9a2029",silk:"#de4237",shade:"#681431",thread:"#ffde8d",leaf:"#8cc7ac"},
  {name:"锦江碧|River jade",base:"#11515a",silk:"#168580",shade:"#14384b",thread:"#f8d293",leaf:"#ff8e5f"},
  {name:"竹影蓝|Bamboo blue",base:"#212f64",silk:"#42669b",shade:"#181643",thread:"#ffd079",leaf:"#b8dfae"},
];

// Press a square to lift that warp and its orthogonal neighbours. This is a
// game inspired by brocade design, not a reconstruction of a historical loom.
export function raiseWarp(bits,index,side){
  const x=index%side,y=Math.floor(index/side);
  let mask=1<<index;
  if(x>0)mask|=1<<(index-1);
  if(x<side-1)mask|=1<<(index+1);
  if(y>0)mask|=1<<(index-side);
  if(y<side-1)mask|=1<<(index+side);
  return bits^mask;
}
const tables=new Map();
function loomTable(side){
  if(![3,4].includes(side))throw new RangeError("Unknown weave size");
  if(tables.has(side))return tables.get(side);
  const queue=[0],steps=new Map([[0,{moves:0,index:-1}]]),sets=[[0]];
  // Search out from finished cloth. Every hint removes exactly one move
  // from the shortest solution, even after the player makes a wrong turn.
  for(let k=0;k<queue.length;k++){
    const v=queue[k],moves=steps.get(v).moves+1;
    for(let index=0;index<side*side;index++){
      const b=raiseWarp(v,index,side);
      if(steps.has(b))continue;
      steps.set(b,{moves,index});
      queue.push(b);(sets[moves]??=[]).push(b);
    }
  }
  const result={steps,sets};
  tables.set(side,result);
  return result;
}
export function warpHint(bits,side){return loomTable(side).steps.get(bits);}
export function warpStart(side,random=Math.random){
  const options=loomTable(side).sets[side===3?3:6];
  return options[Math.floor(random()*options.length)];
}
export function warpScore(side,moves,hints){
  const ideal=side===3?3:6;
  return Math.max(40,(side===3?90:100)-Math.max(0,moves-ideal)*3-hints*5);
}

export const paradeStart=[4.75,20.43];
export function lightWalk(west=false){
  const s=west?-1:1;
  const gates=[
    [8.076*s,15.878,west?"西廊|West walk":"东廊|East walk"],
    [9.079*s,7.106,west?"西茶座|West tables":"东茶座|East tables"],
    [4.381*s,3.034,west?"红梅|Red plum":"白梅|White plum"],
    [2.61*s,-5.821,west?"糖画铺|Sugar stall":"写笺斋|Print shop"],
    [.067,-15.86,"迎春门|South gate"],
    [-2.564*s,-8.721,west?"写笺斋|Print shop":"糖画铺|Sugar stall"],
    [-2.176*s,-.929,west?"望江渡|Ferry stop":"围炉小院|Hotpot"],
    [0,4.67,"锦官戏台|Stage"],
  ].map(([x,n,label])=>({pos:[x,n],label}));
  return {gates,index:0,west,assisted:0,age:0,last:-5,finish:null,score:0,following:false,
    trail:[],origin:null,heading:0,meters:0,assistAt:-1};
}
export function refreshTrail(walk,zone,pos,yaw){
  if(walk.finish!=null)return;
  const {pos:target}=walk.gates[walk.index];
  if(!walk.origin||distance(pos,walk.origin)>.247||!walk.trail.length||!visible(zone,pos,walk.trail[0])){
    walk.trail=planWalk(zone,pos,target);
    walk.origin=[...pos];
  }
  // Remove a passed corner as soon as the next leg clears the wall. Waiting
  // for the distance cache here can point the compass back around the bend.
  while(walk.trail.length>1&&visible(zone,pos,walk.trail[1]))walk.trail.shift();
  if(!walk.trail.length)return;
  walk.meters=lengthOf([pos,...walk.trail]);
  walk.heading=delta(yaw,bearing(pos,walk.trail[0]));
}
export function paradeStep(walk,zone,pos,yaw,dt){
  walk.age+=dt;
  if(walk.finish!=null)return;
  const {pos:target}=walk.gates[walk.index];
  if(distance(pos,target)<1.046&&visible(zone,pos,target)){
    walk.index++;walk.origin=null;walk.following=false;walk.last=walk.age;
    if(walk.index===walk.gates.length){
      walk.trail=[];walk.finish=walk.age;
      const limit=walk.west?27:24;
      walk.score=Math.max(45,100-Math.floor(Math.max(0,walk.age-limit)*.96)-walk.assisted*3);
      return "finish";
    }
    refreshTrail(walk,zone,pos,yaw);
    return "lit";
  }
  refreshTrail(walk,zone,pos,yaw);
}
