// Two real participants per room. Local preview and the optional station
// route use the same Request/Response contract and a single process store.
import {cleanLamp,newBook,readBook} from "./journal.mjs";
import {byId,spawn} from "./village.mjs";
import {free,nearby,clear,distance} from "./walk.mjs";

export const roomPath="/stations/hongcun/room";
const alphabet="23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>alphabet[b%32]).join("");
const error=(reason,status=400)=>({status,body:{error:reason}});
const expire=10*60*1000, rejoin=3*60*1000;
function describe(data){
  const [x,y]=Array.isArray(data?.pos)?data.pos:[];
  const pos=Number.isFinite(x)&&Number.isFinite(y)&&free(x,y)?[x,y]:spawn.slice(0,2);
  return {
    pos,near:nearby(...pos)?.id??null,
    yaw:Number.isFinite(data?.yaw)?data.yaw%(2*Math.PI):0,
    lamp:cleanLamp(data?.lamp),writing:data?.writing===true,
    walking:data?.walking===true,celebrating:data?.celebrating===true,
  };
}
function member(token,data,now){
  return {token,pose:describe(data),seen:now,wave:0,serial:0};
}
function present(room){
  const home={...newBook().home,...room.home};
  return readBook(JSON.stringify({home})).home;
}
function arrange(room,change,player,now){
  if(change.type==="greet"){
    const peer=room.host===player?room.guest:room.host;
    if(!peer||now-peer.seen>20000||distance(player.pose.pos,peer.pose.pos)>=3.45||!clear(player.pose.pos,peer.pose.pos))return false;
    player.greetAt=now;return true;
  }
  if(change.type==="wave"){player.wave++;return true;}
  if(change.type==="meet"&&[null,"moon","shore","trees","inn"].includes(change.id)){
    room.meet=change.id;return true;
  }
  if(player.pose.near!=="inn")return false;
  if(change.type==="lamp"&&[1,-1].includes(change.side)&&cleanLamp(change.lamp)){
    room.home.lamp=cleanLamp(change.lamp);room.home.side=change.side;return true;
  }
  if(change.type==="couplet"&&present({home:{couplet:change.id}}).couplet!==null){
    room.home.couplet=change.id;return true;
  }
  if(change.type==="basket"){
    const basket=present({home:{basket:change.items}}).basket;
    if(basket.length){room.home.basket=basket;return true;}
  }
  return false;
}

export function createRooms() {
  const all=new Map();
  return function exchange(payload,now=Date.now()){
    for(const [key,room] of all){
      if(now-room.host.seen>expire)all.delete(key);
      else if(room.guest&&now-room.guest.seen>rejoin)room.guest=null;
    }
    if(!payload||typeof payload!=="object")return error("invalid");
    const {action,token,pose,change}=payload;
    if(typeof token!=="string"||!/^[a-f0-9-]{36}$/.test(token))return error("invalid");
    let key=payload.code,room;
    if(action==="open"){
      if(all.size>=128)return error("busy",503);
      do{key=code();}while(all.has(key));
      room={host:member(token,pose,now),guest:null,home:present({home:payload.home}),meet:"trees"};
      all.set(key,room);
    }else{
      if(typeof key!=="string"||key.length!==8)return error("invalid");
      room=all.get(key);
      if(!room)return error("expired",404);
      if(action==="join"&&room.host.token!==token){
        if(!room.guest)room.guest=member(token,pose,now);
        else if(room.guest.token!==token)return error("full",409);
      }
    }
    const host=room.host.token===token;
    const player=host?room.host:room.guest;
    if(!player||player.token!==token)return error("expired",403);
    if(action==="leave"){
      if(host)all.delete(key);else room.guest=null;
      return {status:200,body:{left:true}};
    }
    if(!["open","join","sync"].includes(action))return error("invalid");
    player.seen=now;
    if(pose)player.pose=describe(pose);
    if(change&&action==="sync"){
      if(!Number.isSafeInteger(change.serial)||change.serial<1)return error("invalid");
      // A retry after a lost response cannot wave twice or revert another
      // player's later contribution. Each change touches just one object.
      if(change.serial>player.serial){
        if(!arrange(room,change,player,now))return error("position",422);
        player.serial=change.serial;
      }
    }
    const peer=host?room.guest:room.host;
    const partner=peer?{...peer.pose,greetAt:peer.greetAt,wave:peer.wave,id:host?1:0,away:now-peer.seen>20000}:null;
    return {status:200,body:{
      code:key,host,partner,serial:player.serial,home:present(room),
      meet:Object.hasOwn(byId,room.meet)?room.meet:null,now,
    }};
  };
}
const store=createRooms();
export async function roomResponse(request,exchange=store){
  const origin=request.headers.get("origin");
  const send=(body,status)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
  if(origin&&origin!==new URL(request.url).origin)return send({error:"origin"},403);
  if(request.method!=="POST")return send({error:"method"},405);
  if(!request.headers.get("content-type")?.startsWith("application/json"))return send({error:"invalid"},415);
  if(+request.headers.get("content-length")>4096)return send({error:"invalid"},413);
  let data;
  try{
    const stream=request.body.getReader();
    const decoder=new TextDecoder();
    let size=0,raw="";
    for(;;){
      const {done,value}=await stream.read();
      if(done)break;
      size+=value.byteLength;
      if(size>4096){await stream.cancel();return send({error:"invalid"},413);}
      raw+=decoder.decode(value,{stream:true});
    }
    data=JSON.parse(raw+decoder.decode());
  }catch{return send({error:"invalid"},400);}
  const {body,status}=exchange(data);
  return send(body,status);
}
