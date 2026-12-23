// Local preview bridge. One Node process owns all rooms. Only the loopback
// launcher imports this file. There is no persistent database or chat log.
import { randomUUID, randomInt } from "node:crypto";
import { cleanItem,homeLayout,options } from "../../../app/stations/guangzhou/story.mjs";
import { createNavigator } from "../../../app/stations/guangzhou/navigation.mjs";

export const activeFor = 45_000;
export const keepFor = 15 * 60_000;
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const roomCode = () => Array.from({length:8},()=>alphabet[randomInt(alphabet.length)]).join("");
const validCode = code => typeof code==="string" && /^[A-HJ-NP-Z2-9]{8}$/.test(code);

function blank(round) {
  return {round,stems:[null,null,null],vase:0,pattern:0,revision:0,
    tied:[false,false],taken:[false,false],done:false};
}
function newScroll(round,writer=0) {
  return {round,writer,words:0,placed:[],seal:0,side:1,revision:0,done:false,taken:[false,false]};
}
function resetWork(room){
  room.craft=blank(room.craft.round+1);
  room.scroll=newScroll(room.scroll.round+1);
  for(const member of room.members)if(member){member.house=null;member.giving=null;}
}
function newSeat(t,pose) {
  return {key:randomUUID(),seen:t,pose,serial:0};
}
const bounded=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
const fail=(error,status=400)=>({status,data:{error}});

// The paper is shared. Only indices into the four preset wishes are
// accepted, including for the repeated character in 岁岁平安.
function writeScroll(room,i,input,partner){
  const paper=room.scroll;
  const {step,value}=input;
  const {words,seal,side,round,writer}=paper;
  if(step==="take"){
    if(!paper.done)return fail("notready",409);
    paper.taken[i]=true;
    room.members[i].scrollReceipt={round,item:{kind:"paper",words,seal,side}};
    return;
  }
  if(step==="again"){
    if(!paper.taken.every(Boolean))return fail("waitPaper",409);
    room.scroll=newScroll(round+1,1-writer);
    return;
  }
  if(!partner)return fail("away",409);
  if(partner.at!=="scroll"||room.members[i].pose.at!=="scroll")return fail("paperMeet",409);
  if(paper.done)return fail("finished",409);
  if(step==="words"||step==="glyph"){
    if(writer!==i)return fail("role",403);
    if(!bounded(value,4))return fail("format");
    if(step==="words"){
      paper.words=value;
      paper.placed=[];
    }else{
      const chars=options.words[words].split("|")[0];
      if(paper.placed.includes(value)||chars[value]!==chars[paper.placed.length])return fail("order",409);
      paper.placed.push(value);
    }
  }else{
    if(writer===i)return fail("role",403);
    if(step==="stamp"){
      if(paper.placed.length!==4)return fail("notready",409);
      if(input.revision!==paper.revision)return fail("paperChanged",409);
      paper.done=true;
    }else if(step==="seal"&&bounded(value,options.seal.length))paper.seal=value;
    else if(step==="side"&&bounded(value,2))paper.side=value;
    else return fail("format");
  }
  paper.revision++;
}

export function createRooms(zone,now=Date.now) {
  const rooms=new Map(),nav=createNavigator(zone);
  function stance(input) {
    const {x,y,yaw,pitch=0}=input??{};
    if(![x,y,yaw,pitch].every(Number.isFinite)||pitch< -1.14||pitch>1.12||!nav.free([x,y]))return null;
    const angle=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    return {pos:[x,y],yaw:angle,pitch,at:nav.nearest([x,y],angle)?.id??null};
  }
  function expire(t) {
    for(const [code,room] of rooms) {
      if(t-room.members[0].seen>=keepFor)rooms.delete(code);
      else if(room.members[1]&&t-room.members[1].seen>=keepFor) {
        room.members[1]=null;
        resetWork(room);
      }
    }
  }
  function dispatch(input) {
    if(!input || typeof input!=="object" || Array.isArray(input))return fail("format");
    const t=now();
    expire(t);
    const {op,code,key,serial}=input;
    const pose=stance(input.pose);
    if(op!=="leave"&&op!=="resume"&&!pose)return fail("position");
    const publicSeat=m=>m&&t-m.seen<activeFor?{pos:m.pose.pos,yaw:m.pose.yaw,at:m.pose.at}:null;
    const reply=(room,i,issued=false)=>{
      const actor=room.members[i],other=room.members[1-i];
      return {status:200,data:{
        code:room.code,seat:i,...(issued?{key:actor.key}:{}),time:t,serial:actor.serial,
        here:actor.pose.at,partner:publicSeat(other),reserved:!!other,
        invitation:actor.house??null,house:publicSeat(other)?other.house??null:null,
        outgoing:actor.giving?.item??null,incoming:publicSeat(other)?other.giving??null:null,
        ...(actor.giftReceipt?{giftReceipt:actor.giftReceipt}:{}),
        craft:structuredClone(room.craft),scroll:structuredClone(room.scroll),
        ...(actor.scrollReceipt?{scrollReceipt:structuredClone(actor.scrollReceipt)}:{}),
        ...(op==="resume"?{restore:structuredClone(actor.pose)}:{}),
        ...(actor.receipt?{receipt:structuredClone(actor.receipt)}:{}),
      }};
    };
    if(op==="host"){
      if(rooms.size>=32)return fail("busy",429);
      let id=roomCode();
      while(rooms.has(id))id=roomCode();
      const room={code:id,members:[newSeat(t,pose),null],craft:blank(1),scroll:newScroll(1)};
      rooms.set(id,room);
      return reply(room,0,true);
    }
    if(!validCode(code))return fail("code");
    const room=rooms.get(code);
    if(!room)return fail("expired",404);
    if(op==="join"){
      if(room.members[1])return fail("full",409);
      room.members[1]=newSeat(t,pose);
      return reply(room,1,true);
    }
    const i=room.members.findIndex(m=>m&&m.key===key);
    if(i===-1)return fail("expired",403);
    const member=room.members[i],other=room.members[1-i],craft=room.craft;
    if(op==="leave") {
      if(i===0)rooms.delete(code);
      else {
        room.members[1]=null;
        resetWork(room);
      }
      return {status:200,data:{left:true}};
    }
    member.seen=t;
    // A refreshed tab starts at the gate. Read its previous server pose
    // before allowing the next poll to publish the new browser's location.
    if(op==="resume")return reply(room,i);
    member.pose=pose;
    if(op==="sync")return reply(room,i);
    if(!Number.isSafeInteger(serial)||serial<=0)return fail("format");
    // A network retry can observe the latest state, never apply the same
    // edit twice. Each browser sends only one command at a time.
    if(serial<=member.serial)return reply(room,i);
    if(serial!==member.serial+1)return fail("changed",409);
    if(op==="house"||op==="present"){
      // Each invitation is an explicit snapshot, never the other player's
      // profile. Clear the invitation and unclaimed gifts on a change of guest.
      if(!publicSeat(other)&&!["close","withdraw"].includes(input.step))return fail("away",409);
      if(op==="house"){
        if(input.step==="close")member.house=null;
        else if(input.step==="open"){
          const layout=homeLayout(input.layout);
          if(!Object.values(layout).some(Boolean))return fail("format");
          member.house={ticket:randomUUID(),layout};
        }else return fail("format");
      }else if(input.step==="send"){
        const item=cleanItem(input.item);
        if(!item)return fail("format");
        if(member.giving)return fail("pendingGift",409);
        member.giving={ticket:randomUUID(),item};
      }else if(input.step==="withdraw")member.giving=null;
      else if(input.step==="accept"||input.step==="decline"){
        if(!other?.giving||input.ticket!==other.giving.ticket)return fail("giftGone",409);
        if(input.step==="accept")member.giftReceipt={round:serial,item:other.giving.item};
        other.giving=null;
      }else return fail("format");
      member.serial=serial;
      return reply(room,i);
    }
    if(op==="paper"){
      if(input.round!==room.scroll.round)return fail("paperChanged",409);
      const invalid=writeScroll(room,i,input,publicSeat(other));
      if(invalid)return invalid;
      member.serial=serial;
      return reply(room,i);
    }
    if(input.round!==craft.round)return fail("changed",409);
    if(op==="take") {
      if(!craft.done)return fail("notready",409);
      craft.taken[i]=true;
      // Keep this player's last accepted gift across round changes. A lost
      // response must not cost them the bouquet if the host starts again.
      const {round,stems,vase,pattern}=craft;
      member.receipt={round,item:{kind:"flowers",stems:[...stems],vase,pattern}};
    } else if(op==="again") {
      if(i!==0||!craft.taken.every(Boolean))return fail("wait",409);
      room.craft=blank(craft.round+1);
    } else {
      if(!publicSeat(other))return fail("away",409);
      if(pose.at!=="flower"||other.pose.at!=="flower")return fail("meet",409);
      if(craft.done)return fail("finished",409);
      if(op==="stem"||op==="vase"){
        if(op==="stem"){
          if(!bounded(input.slot,3)||!bounded(input.value,6))return fail("format");
          if((input.slot===1)!==(i===0))return fail("role",403);
          craft.stems[input.slot]=input.value;
        } else {
          if(i!==0)return fail("role",403);
          if(!bounded(input.value,3))return fail("format");
          craft.vase=input.value;
        }
        craft.revision++;
        craft.tied=[false,false];
      } else if(op==="tie"){
        if(input.revision!==craft.revision)return fail("changed",409);
        if(craft.stems.includes(null))return fail("notready",409);
        craft.tied[i]=true;
        craft.done=craft.tied.every(Boolean);
      } else return fail("format");
    }
    member.serial=serial;
    return reply(room,i);
  }
  return {dispatch,sweep:()=>expire(now())};
}

// Use the preview's Host allowlist and require a same-origin JSON POST. Read
// only a small bounded payload. Never echo request bodies or player keys.
export async function serveRoom(req,res,rooms) {
  const send=({status,data})=>res.writeHead(status,{"Content-Type":"application/json;charset=utf-8"})
    .end(JSON.stringify(data));
  if(req.method!=="POST")return send(fail("method",405));
  if(req.headers.origin!=="http://"+req.headers.host)return send(fail("origin",403));
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"]??""))return send(fail("format",415));
  const chunks=[];
  let length=0;
  for await(const piece of req) {
    length+=piece.length;
    if(length>2048)return send(fail("size",413));
    chunks.push(piece);
  }
  let input;
  try{input=JSON.parse(Buffer.concat(chunks).toString());}catch{return send(fail("format"));}
  send(rooms.dispatch(input));
}
