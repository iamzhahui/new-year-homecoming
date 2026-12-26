// The physical props and the accessible touch areas share these coordinates.
// One unit occupies the smaller of 25% of the width or 32% of the height.
// The paired couplets and dishes are also present after the challenge.
// Project the permanent scene coordinates with the same upright lens as
// the renderer, so a resize needs no DOM measurements or extra render loop.
export const court={
  post:{eye:[-9,-14.72,1.64],at:[-9,-10.305,1.64],unit:1.35,
    anchors:[[-10.3,-10.292,1.58],[-9,-10.378,2.89],[-7.7,-10.292,1.58]]},
  serve:{eye:[-12.3,-6.45,2.07],at:[-12.3,-5.54,1.07],unit:.47,
    anchors:[[-12.81,-5.02,1.02],[-12.3,-5.835,1.02],[-11.79,-5.02,1.02]]},
};
function project({eye,at,unit,anchors}){
  const dy=at[1]-eye[1],dh=at[2]-eye[2];
  const d=Math.hypot(dy,dh);
  return anchors.map(([x,y,h])=>{
    const scale=d/(unit*((y-eye[1])*dy+(h-eye[2])*dh));
    return [(x-at[0])*d*scale,((h-eye[2])*dy-(y-eye[1])*dh)*scale];
  });
}
export const spots={
  post:project(court.post),serve:project(court.serve),
  drum:[[-.91,-.14],[.91,-.14]],
  letter:[[-1.26,.13],[0,-.22],[1.26,.06]],
  bells:[[-1.24,.02],[0,.12],[1.24,.02]],
  sluice:[[-1.26,-.05],[0,-.05],[1.26,-.05]],
  moon:[[-.9,-.76],[0,-.76],[.9,-.76],[1.04,.26]],
  stars:[[1.58,0],[.85,.54],[.02,.68],[-.8,.203],[-1.56,-.56],[-1.52,.6],[-.8,-.203],[.02,-.68],[.85,-.54]],
};
export const symbols=["梅花|Plum","铜铃|Chime","水纹|Wave"];
export const chimes=["青|Jade","朱|Red","金|Gold"];
export const sizes=[8,5,3];
export function freshField(id,random=Math.random){
  const order=[0,1,2];
  for(let i=2;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  if(id==="post")order.splice(0,3,2,0,1);
  if(id==="moon"&&order[0]===0&&order[1]===1)order.reverse();
  const lead=Number(random()>.5);
  const tune=id==="drum"?[lead,1-lead,Number(random()>.5)]:[...order,order[Math.floor(random()*2)]];
  return {id,order,tune,step:0,done:false,wrong:false,selected:-1,volumes:[8,0,0],moves:[],
    pulse:0,hit:-1,demo:id==="bells"||id==="drum",echo:-1,hint:false,pour:null};
}
export function pour(a,i,j){
  if(i===j||!a[i]||a[j]>=sizes[j])return a;
  const n=Math.min(a[i],sizes[j]-a[j]);
  return a.map((v,k)=>k===i?v-n:k===j?v+n:v);
}
export const split=a=>a[0]===4&&a[1]===4;
// All reachable fills, including mistakes, are reversible. Give only one
// useful pour at a time, computed from the actual contents of the buckets.
export function nextPour(volumes){
  if(split(volumes))return null;
  const queue=[[volumes,null]],seen=new Set([volumes.join()]);
  for(const [v,first] of queue){
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const next=pour(v,i,j);
      if(seen.has(next.join()))continue;
      const move=first||[i,j];
      if(split(next))return move;
      queue.push([next,move]);
      seen.add(next.join());
    }
  }
  return null;
}
export function choose(s,i){
  const {id,step,order,tune,selected,volumes}=s;
  if(s.done||s.demo||!Number.isInteger(i)||!spots[id][i])return s;
  const next={...s,pulse:s.pulse+1,hit:i,wrong:false,hint:false,pour:null};
  if(court[id]){
    if(order.slice(0,step).includes(i))return s;
    if(order[step]!==i)return {...next,wrong:true};
    return {...next,step:step+1,done:step===2};
  }
  if(id==="drum"){
    const ok=i===tune[step],done=ok&&step===2;
    return {...next,step:step+Number(ok),wrong:!ok,echo:-1,demo:!done,done};
  }
  if(id==="sluice"){
    if(selected===-1)return volumes[i]?{...next,selected:i}:{...next,wrong:true};
    if(i===selected)return {...next,selected:-1};
    const water=pour(volumes,selected,i);
    if(volumes===water)return {...next,wrong:true};
    return {...next,volumes:water,selected:-1,moves:[...s.moves.slice(-49),volumes],
      step:step+1,done:split(water),pour:[selected,i]};
  }
  if(id==="moon"&&(step===3?i!==3:i===3||order[i]<step))return s;
  if(id==="stars"&&i<step)return s;
  const target=id==="letter"?order.indexOf(0):id==="bells"?tune[step]:
    id==="moon"&&step<3?order.indexOf(step):step;
  if(i!==target)return {...next,wrong:true,step:id==="bells"?0:step};
  const count=id==="letter"?1:id==="stars"?spots.stars.length:4;
  return {...next,step:step+1,done:step+1===count};
}
export function undoPour(s){
  if(s.done||!s.moves.length)return s;
  return {...s,step:s.step-1,selected:-1,hit:-1,volumes:s.moves.at(-1),moves:s.moves.slice(0,-1),
    pulse:s.pulse+1,pour:null,hint:false,wrong:false};
}
