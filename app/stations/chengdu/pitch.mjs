import {clamp} from "./daylight.mjs";

const {sin,cos,PI}=Math;

// Match each lantern on the curved plaster walls in wuhou.py.
export const fairLights=[];
for(const [r,side,count] of [[7.4,1,6],[3.8,-1,4]]){
  const arc=r*PI/2;
  for(let j=0;j<count;j++){
    const s=(j+.64)*(7.2+arc+2.27)/count;
    const a=clamp((s-7.2)/r,0,PI/2),d=r-.554*side;
    const x=-10.2-Math.min(7.2,s)-d*sin(a);
    const n=10.4-d*cos(a)+Math.max(0,s-7.2-arc);
    fairLights.push([x,n,2.203,2.14]);
  }
}
for(const s of [-1,1]){
  for(const n of [4.817,17.116])fairLights.push([-9.699,n+1.412*s,2.909,1.81]);
  fairLights.push([-22.935+1.412*s,12.058,2.909,1.81]);
  for(let i=0;i<5;i++){
    for(const d of [-.466,.466])fairLights.push([-18.3+5.835*s+d,14.124+i*2.046,2.769,1.66]);
  }
  for(let i=1;i<=3;i++)fairLights.push([-18.3+(i*2.632-.647)*s,23.978,3.297,2.97]);
}
for(const y of [14.111,18.196,22.287]){
  for(let j=-6;j<=6;j++){
    const u=j/6.751;
    fairLights.push([-18.3+5.833*u,y+.115*u,4.441+.938*u*u,1.44]);
  }
}

// x is east, n is north, h is height above the paving in metres.
export const pitchOrigin={x:-18.3,n:15.64,h:1.18};
export const pots=[
  {name:"青壶|Jade",x:-19.659,n:19.513,h:.927,r:.224,points:2},
  {name:"朱壶|Red",x:-18.3,n:21.08,h:1.057,r:.195,points:3},
  {name:"靛壶|Indigo",x:-16.941,n:19.513,h:.927,r:.224,points:2},
];
const g=9.81,vertical=4.471,minSpeed=2.512,range=4.654,tip=.017;
const dropTime=h=>(vertical+Math.sqrt(vertical**2+2*g*(pitchOrigin.h-h)))/g;
const ground=dropTime(.023);

// The dots, the release meter and the bamboo tip use the same downward
// crossing of the actual pot mouth. No frame-dependent hit tests.
export const targets=pots.map(({x,n,r,h})=>{
  const dx=x-pitchOrigin.x,dn=n-pitchOrigin.n;
  const length=Math.hypot(dx,dn),time=dropTime(h);
  return {dx:dx/length,dn:dn/length,length,time,center:(length/time-minSpeed)/range,
    radius:(r-tip)/(time*range)};
});

export function charge(seconds,slow=false){
  const u=seconds/(slow?3.85:2.23)%2;
  return 1-Math.abs(1-u);
}
export function castDart(index,power,order=0,player=0){
  const target=targets[index],pot=pots[index];
  const speed=minSpeed+range*clamp(power);
  const error=speed*target.time-target.length;
  const hit=Math.abs(error)<=pot.r-tip+1e-8;
  const side=error<0?-1:1;
  const rim=!hit&&Math.abs(error)<pot.r+.055;
  // A short throw can strike the flared body before touching the ground.
  const body=!hit&&!rim&&error<0&&ground*speed>=target.length-.375;
  const impact=hit||rim?target.time:body?Math.max(target.time,(target.length-.367)/speed):ground;
  return {index,order,player,power,speed,error,side,hit,rim,body,impact,
    dx:target.dx,dn:target.dn,points:hit?pot.points:0};
}

export function flyingTip(shot,t){
  const d=shot.speed*t;
  return [pitchOrigin.x+shot.dx*d,pitchOrigin.n+shot.dn*d,pitchOrigin.h+vertical*t-g*t*t*.5];
}

// After contact, move each dart into a different resting slot or let it
// carom away from the vessel. Return a tip and the unit axis to the tail.
export function dartPose(shot,time){
  const {dx,dn,impact,index,order,hit,rim,body,side}=shot;
  const [x,n,h]=flyingTip(shot,Math.min(impact,time));
  const pitch=Math.atan2(vertical-g*Math.min(impact,time),shot.speed);
  const axis=[-dx*cos(pitch),-dn*cos(pitch),-sin(pitch)];
  if(time<=impact)return {tip:[x,n,h],axis};
  const t=time-impact,angle=order*PI/3+.39,pot=pots[index];
  let u,end,tail;
  if(hit){
    u=clamp(t/.297);
    const a=1-(1-u)**3;
    end=[pot.x+.049*sin(angle),pot.n+.049*cos(angle),pot.h-.385+.031*sin(u*PI*3)];
    tail=[.269*sin(angle),.269*cos(angle),.963];
    u=a;
  }else{
    const rebound=rim||body;
    u=clamp(t/(rebound?.571:.413));
    const distance=shot.speed*impact;
    const rest=rebound?targets[index].length+side*1.035:side>0?distance+.307:Math.min(distance+.189,targets[index].length-.534);
    end=[pitchOrigin.x+dx*rest,pitchOrigin.n+dn*rest,.023];
    // Fall outward instead of clipping through the ceramic base.
    const drift=.265*sin(2*angle);
    tail=[dx*side+dn*drift,dn*side-dx*drift,0];
  }
  const v=1-u;
  const pos=[x*v+end[0]*u,n*v+end[1]*u,h*v+end[2]*u];
  if(!hit)pos[2]+=(rim?.274:body?.192:.129)*Math.abs(sin(PI*2*u))*v;
  const orientation=axis.map((coord,i)=>coord*v+tail[i]*u);
  const norm=Math.hypot(...orientation)||1;
  return {tip:pos,axis:orientation.map(v=>v/norm)};
}

export function roundScore(shots,player){
  const mine=shots.filter(s=>s.player===player&&s.hit);
  const colours=new Set(mine.map(s=>s.index));
  const trio=colours.size===3;
  const score=mine.reduce((sum,s)=>sum+s.points,0)+(trio?4:0);
  return {count:mine.length,score,trio};
}
export function matchResult(shots,pair){
  const red=roundScore(shots,0),blue=roundScore(shots,1);
  const points=Math.max(red.score,blue.score);
  const title=!pair?(red.trio?"三色满堂|All three colours":"竹筹入壶|In the pot"):
    red.score===blue.score?"旗鼓相当|A tie":red.score>blue.score?"红方胜|Red wins":"蓝方胜|Blue wins";
  return {title,red,blue,points,percent:Math.round(100*points/(pair?11:17))};
}
