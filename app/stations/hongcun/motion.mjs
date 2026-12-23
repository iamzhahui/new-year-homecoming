// Metres travelled along a polyline. Always include the live head, even on a slow frame.
export function procession(){
  const points=[];
  let length=0;
  function add([x,y]){
    const last=points.at(-1);
    if(last){
      const d=Math.hypot(last.x-x,last.y-y);
      if(d<1e-6)return;
      length+=d;
    }
    points.push({x,y,s:length});
    while(points.length>2&&length-points[1].s>12)points.shift();
  }
  function sample(gap){
    const s=length-gap;
    if(!points.length||s<points[0].s)return null;
    for(let i=points.length-1;i>0;i--){
      const a=points[i-1],b=points[i];
      if(s<a.s)continue;
      const f=(s-a.s)/(b.s-a.s);
      return [a.x+f*(b.x-a.x),a.y+f*(b.y-a.y)];
    }
    return [points[0].x,points[0].y];
  }
  function follow(gap){
    const pos=sample(gap);
    if(!pos)return null;
    const [x,y]=sample(gap+.46)||pos,[u,v]=sample(gap-.46);
    return {pos,heading:Math.atan2(u-x,y-v),distance:length-gap};
  }
  return {add,follow,reset(){points.length=0;length=0;}};
}
export function turnTo(current,goal,dt,rate=13){
  const delta=goal-current;
  return current+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-rate*dt));
}
export function greetingPose(age,gap=1.6){
  if(age<=0||age>=2.2)return [0,0];
  const ease=n=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,n)));
  // Reserve room for both heads before bending, even in a narrow lane.
  const bend=Math.min(1,Math.max(0,(gap-.62)/.74));
  return [ease(age/.38)*ease((2.2-age)/.38),bend*ease((age-.3)/.58)*ease((1.86-age)/.64)];
}
