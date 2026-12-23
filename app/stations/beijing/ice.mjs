import { ice, bearing, clamp, distance, turn } from "./plan.mjs";

export const courses = ["迎春环线|Spring circuit","穿花八字|Figure eight"];
const loops=[ice.gates,[[27,35],[31,43],[24,47],[7,39],[0,45],[4,53],[13,55],[22,45],[18,34]]];
export function startRide(course=0) {
  const gates=loops[course]||loops[0];
  return {course,gates,pos:[...ice.start],vx:0,vz:0,heading:bearing(ice.start,gates[0]),
    target:0,strokes:0,elapsed:0,cooldown:0,finished:false,assist:false,usedAssist:false};
}
export const speed=ride=>Math.hypot(ride.vx,ride.vz);
export function thrust(ride) {
  if(ride.finished || ride.cooldown>0)return false;
  ride.cooldown=.42;ride.strokes++;
  const gain=clamp(4.21-speed(ride)*.34,.9,4.2);
  ride.vx+=Math.sin(ride.heading)*gain;ride.vz-=Math.cos(ride.heading)*gain;
  return true;
}
// The skates have much more grip across the runners than along them.
export function advance(ride,input,dt) {
  if(ride.finished)return;
  if(ride.assist)ride.usedAssist=true;
  ride.elapsed+=dt;
  ride.cooldown=Math.max(0,ride.cooldown-dt);
  const goal=ride.gates[ride.target];
  const angle=turn(bearing(ride.pos,goal)-ride.heading);
  const steering=input.steer || (ride.assist?clamp(angle*2,-1,1):0);
  ride.heading=turn(ride.heading+steering*dt*2.38);
  if(input.push || (ride.assist && !input.brake && speed(ride)<5 && Math.abs(angle)<.67))thrust(ride);
  const a=Math.sin(ride.heading),b=-Math.cos(ride.heading);
  const along=(ride.vx*a+ride.vz*b)*Math.exp(-dt*(input.brake?5.7:.37));
  const slip=(ride.vx*b-ride.vz*a)*Math.exp(-dt*(input.brake?7:4.4));
  ride.vx=along*a+slip*b;ride.vz=along*b-slip*a;
  const x=ride.pos[0]+ride.vx*dt,z=ride.pos[1]+ride.vz*dt;
  const nx=(x-ice.at[0])/ice.rx,nz=(z-ice.at[1])/ice.rz;
  const r=Math.hypot(nx,nz);
  if(r>.953) {
    ride.pos=[ice.at[0]+ice.rx*nx*.95/r,ice.at[1]+ice.rz*nz*.95/r];
    const dx=nx/ice.rx,dz=nz/ice.rz;
    const dot=Math.max(0,(ride.vx*dx+ride.vz*dz)/(dx*dx+dz*dz));
    ride.vx-=dx*dot*1.39;ride.vz-=dz*dot*1.39;
  } else ride.pos=[x,z];
  if(distance(goal,ride.pos)<2.16) {
    ride.target++;
    if(ride.target===ride.gates.length)ride.finished=true;
  }
}
