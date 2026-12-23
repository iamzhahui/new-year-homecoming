import { bearing,clamp,distance,places,turn } from "./plan.mjs";

// The walking target is always dry ground. The sound itself can be overhead or offshore.
export const tracks=[
  {site:"bridge",tone:"whistle",note:3,source:[-38,5.3],radius:3.12,
    hint:"桥上朝西山，等鸽哨飞过来。|Face the hills from the bridge."},
  {site:"tea",tone:"bell",note:4,source:[-1.53,4.32],radius:1.44,
    hint:"茶馆里，听西窗边的小铜铃。|Find the brass bell by the west window."},
  {site:"ice",tone:"push",note:2,source:[13.5,31],radius:2.45,
    hint:"站在岸边，听冰车擦着冰面跑。|Listen to the runners from the bank."}
];
export function listenAt({pos,yaw},track) {
  const target=places[track.site].at;
  const metres=distance(pos,target),near=metres<=track.radius;
  const direction=bearing(pos,near?track.source:target);
  const angle=turn(direction-yaw);
  const tuned=near && Math.abs(angle)<=.46;
  const closeness=clamp(1-(metres-track.radius)/33,0,1);
  const level=closeness*(.3+.7*Math.cos(angle*.5));
  return {near,tuned,metres,angle,direction,level,pan:Math.sin(angle)};
}
export function gather(taken,track,state) {
  if(!state.tuned || taken.includes(track.note))return taken;
  return [...taken,track.note];
}
export function validWalk(notes) {
  return Array.isArray(notes) && notes.length===tracks.length && tracks.every(t=>notes.includes(t.note));
}
