import {rooms,homes,sites,table,potAt,snowAt,snowLine,local,lane,yearDrum,rad,clamp,turn,bearing,distance} from "./plan.mjs";

// Everyone who can greet you has a place to stand and a separate place for a visitor.
export const neighbours=[];
function resident(id,style,at,yaw,scale=1,role="host",name=sites[id]?.npc) {
  neighbours.push({id,style,at,heading:yaw*rad,scale,role,name});
}
export const counterTop=b=>-1.48*b.depth/6;
const styles={ink:5,sweet:4,rabbit:3,fan:6,cloth:2,cakes:7,brush:3,strings:5,home:2,paper:5,dinner:7,qiao:2,lu:3,yan:4};
for(const [id,style] of Object.entries(styles)){
  const b=rooms[id];
  const at=id==="dinner"?table.find(seat=>seat.id===id).at:local(b.at,b.angle,.29,-2.355*b.depth/6);
  resident(id,style,at,180-b.angle,id==="yan"?.85:.98);
}
resident("drum",3,local(yearDrum.at,yearDrum.angle,1.56,.86),-129);
resident("lane",4,lane(54,-2.2),124,.77);
resident("bridge",1,[-15.97,10.04],-143,.95);
resident("sound",6,[-27.85,23.39],108,.94);
resident("tea",3,[.58,4.19],132,.97);
resident("stage",5,[30.37,-10.3],-151,.95);
resident("ice",6,[16.91,17.92],-74);
resident("stone",4,[51.65,6.4],-90,.77);
for(const [i,h] of homes.entries()){
  // The person by the gate welcomes guests. The craftsperson works inside.
  resident(h.id,[5,7,1][i],[53.02,h.at[1]-2.09],-149,.91,"gate",["乔婶|Aunt Qiao","小陆|Lu Jr.","燕儿爸|Yan’s dad"][i]);
  resident(["jian","pitch","snow"][i],[1,4,6][i],i===2?snowLine(.886):[i===1?60.48:60.7,h.at[1]-(i===1?1.57:1.72)],i===2?-39:-111,[.78,.85,.75][i],"play");
}
export const hosts=Object.fromEntries(neighbours.filter(p=>p.role!=="gate").map(p=>[p.id,p]));
export const promenades=[
  [1,lane(2,.55),lane(50,.55)], [2,lane(53,-.87),lane(4,-.87)],
  [7,[50.35,-26],[50.35,4.8]], [4,[36,-42],[48,-42]], [5,[-19.34,-2],[-19.34,22]],
  [6,[21,-4],[33.2,-4]], [1,[34,-34],[48,-34]]
];
export function workMark(id) {
  const b=rooms[id];
  if(id==="dinner")return local(b.at,b.angle,-.686,-.505);
  if(b && !b.through) return local(b.at,b.angle,-.28,counterTop(b)+.5*b.depth/6+.46);
  if(id==="drum")return local(yearDrum.at,yearDrum.angle,-.24,1.13);
  if(id==="stage")return [27.635,-8.81];
  if(id==="pitch")return [58.75,1.09];
  if(id==="jian")return [58.89,14.46];
  if(id==="snow")return snowLine(-1.048);
  return sites[id].at;
}
export function lookTarget(id){
  const b=rooms[id];
  if(b && !b.through)return local(b.at,b.angle,0,counterTop(b));
  if(id==="drum")return yearDrum.at;
  if(id==="stage")return local(b.at,b.angle,-2.3*b.width/8,-.51);
  if(id==="pitch")return potAt;
  if(id==="snow")return snowAt;
  return hosts[id]?.at||sites[id].at;
}
export function exitHeading(id,where){
  const i=["jian","pitch","snow"].indexOf(id);
  if(i<0)return;
  const house=rooms[homes[i].id];
  return bearing(where,house.at);
}
export const stoolHeight=id=>id==="yan"?.267:id==="sweet"?.162:.109;
// The name shown for a greeting belongs to the actual visible character, not the map pin.
export function neighbourAt(locals,pos,visible) {
  let partner,best=3.72;
  for(const p of locals) {
    const d=distance(pos,p.at);
    if(d>=best || !visible(pos,p.at))continue;
    partner=p;best=d;
  }
  return partner;
}

export function socialPose(person,pos,t,dt,near,still) {
  const dist=distance(person.at,pos);
  const angle=near?turn(bearing(person.at,pos)-person.heading):0;
  const turnBy=person.route?0:clamp(angle,-2.6,2.6);
  person.look+=turn(turnBy-person.look)*(still?1:1-Math.exp(-dt*6));
  if(dist>5)person.met=false;
  if(near && dist<3.4 && !person.met) {
    person.met=true;person.waveUntil=t+1.65;
  }
  const auto=person.waveUntil>t && !still;
  return {heading:person.heading+person.look*.86,look:clamp(person.look*.16,-.42,.42),
    action:auto?"wave":"",phase:auto?1-(person.waveUntil-t)/1.65:0};
}
