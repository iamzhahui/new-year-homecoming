import {test} from "node:test";
import {strict as assert} from "node:assert";
import {readFileSync} from "node:fs";
import {Readable} from "node:stream";
import {createRooms,serveRoom,activeFor,keepFor} from "../../../scripts/stations/guangzhou/rooms.mjs";

const zone=JSON.parse(readFileSync(new URL("../../../public/places/guangzhou/walk.json",import.meta.url))).zones[0];
const gate={x:31,y:0,yaw:-Math.PI/2};
const shop={x:-.24,y:-1.04,yaw:Math.PI};
function setup() {
  let time=11000;
  const server=createRooms(zone,()=>time);
  const call=(op,params={})=>server.dispatch({op,pose:shop,...params});
  const host=call("host").data,code=host.code;
  const guest=call("join",{code}).data;
  const send=(person,op="sync",params={})=>call(op,{code,key:person.key,round:1,...params});
  return {server,host,guest,call,send,code,advance:dt=>{time+=dt;}};
}

test("two real seats, distinct keys, a third client excluded and no key in the snapshots",()=>{
  const {host,guest,call,send,code}=setup();
  assert.equal(host.seat,0);
  assert.equal(guest.seat,1);
  assert.notEqual(host.key,guest.key);
  assert.equal(call("join",{code}).data.error,"full");
  assert.equal(call("sync",{code}).status,403);
  assert.equal(call("sync",{code,key:"fake"}).status,403);
  assert.equal(send(host,"sync",{pose:gate}).status,200);
  const snapshot=send(guest).data;
  assert.equal(snapshot.partner.at,"westgate");
  assert.deepEqual(snapshot.partner.pos,[31,0]);
  for(const p of [host,guest])assert.equal(JSON.stringify(snapshot).includes(p.key),false);
  assert.equal(send(guest,"stem",{slot:0,value:0,serial:1}).data.error,"meet");
  assert.equal(send(guest,"sync",{pose:{x:-18,y:0,yaw:0}}).status,400);
  assert.equal(send(guest,"sync",{pose:{...shop,pitch:999}}).status,400);
  assert.equal(send(guest,"sync",{pose:{...shop,pitch:.3}}).status,200);
  assert.equal(send(host).data.partner.pitch,undefined);
  assert.equal(send(guest,"resume",{pose:gate}).data.restore.pitch,.3);
});

test("each has a role and changing the bouquet cancels old confirmations",()=>{
  const {host,guest,send}=setup();
  const stem=(person,serial,slot,value)=>send(person,"stem",{serial,slot,value});
  assert.equal(stem(host,1,0,0).data.error,"role");
  assert.equal(stem(guest,1,1,0).data.error,"role");
  assert.equal(send(guest,"vase",{serial:1,value:2}).status,403);
  assert.equal(stem(host,1,1,9).status,400);
  assert.equal(send(host,"tie",{serial:1,revision:0}).data.error,"notready");
  assert.equal(stem(host,1,1,3).status,200);
  assert.equal(stem(host,1,1,4).data.craft.stems[1],3);
  assert.equal(stem(guest,1,0,0).status,200);
  assert.equal(stem(guest,2,2,5).status,200);
  assert.deepEqual(send(guest,"tie",{serial:3,revision:3}).data.craft.tied,[false,true]);
  assert.deepEqual(send(host,"vase",{serial:2,value:1}).data.craft.tied,[false,false]);
  assert.equal(send(host,"tie",{serial:3,revision:3}).data.error,"changed");
  assert.equal(send(guest,"tie",{serial:4,revision:4}).data.craft.done,false);
  const result=send(host,"tie",{serial:3,revision:4});
  assert.equal(result.data.craft.done,true);
  assert.deepEqual(send(guest).data.craft.stems,[0,3,5]);
  assert.equal(stem(guest,5,2,1).data.error,"finished");
  assert.equal(send(host,"take",{serial:4}).status,200);
  assert.equal(send(host,"again",{serial:5}).data.error,"wait");
  assert.equal(send(guest,"take",{serial:5,pose:gate}).status,200);
  assert.equal(send(host,"again",{serial:5}).data.craft.round,2);
  const resumed=send(guest,"resume",{pose:null}).data;
  assert.equal(resumed.here,"westgate");
  assert.deepEqual(resumed.restore.pos,[gate.x,gate.y]);
  assert.deepEqual(resumed.receipt,{round:1,item:{kind:"flowers",stems:[0,3,5],vase:1,pattern:0}});
  assert.deepEqual(resumed.craft.stems,[null,null,null]);
  assert.equal(stem(guest,6,0,3).data.error,"changed");
});

test("a writer sets a wish and a different player stamps it, then they can swap",()=>{
  const {host,guest,send}=setup();
  const pose={x:6.61,y:-1.04,yaw:Math.PI};
  const paper=(person,serial,step,value,revision=0,round=1)=>send(person,"paper",{pose,serial,step,value,revision,round});
  assert.equal(paper(host,1,"words",3).data.error,"paperMeet");
  assert.equal(send(guest,"sync",{pose}).data.here,"scroll");
  assert.equal(paper(host,1,"seal",0).status,403);
  assert.equal(paper(guest,1,"glyph",1).status,403);
  assert.equal(paper(guest,1,"stamp").data.error,"notready");
  assert.equal(paper(host,1,"words",3).data.scroll.words,3);
  assert.equal(paper(host,2,"glyph",2).data.error,"order");
  assert.equal(paper(host,2,"glyph",1).status,200);
  assert.equal(paper(host,2,"glyph",1).data.scroll.placed.length,1);
  assert.equal(paper(host,3,"glyph",1).data.error,"order");
  assert.equal(paper(guest,1,"side",0).status,200);
  assert.equal(paper(guest,2,"seal",2).status,200);
  for(const [i,v] of [0,2,3].entries())assert.equal(paper(host,i+3,"glyph",v).status,200);
  assert.equal(paper(guest,3,"stamp",0,6).data.error,"paperChanged");
  assert.equal(paper(guest,3,"stamp",0,7).data.scroll.done,true);
  assert.equal(paper(host,6,"again").data.error,"waitPaper");
  assert.equal(paper(host,6,"words",2).data.error,"finished");
  const kept=paper(host,6,"take").data.scrollReceipt;
  assert.deepEqual(kept,{round:1,item:{kind:"paper",words:3,seal:2,side:0}});
  assert.equal(paper(guest,4,"take").data.scrollReceipt.item.side,0);
  assert.equal(paper(host,7,"again").data.scroll.writer,1);
  assert.equal(paper(guest,5,"words",2).data.error,"paperChanged");
  assert.equal(paper(guest,5,"words",2,0,2).status,200);
  assert.equal(paper(host,8,"words",1,0,2).status,403);
  assert.deepEqual(send(host).data.scrollReceipt,kept);
  assert.equal(send(guest).data.craft.round,1);
});

test("a returning companion keeps the seat, exiting clears it, stale rooms expire",()=>{
  const {guest,host,code,send,call,advance,server}=setup();
  send(host,"stem",{serial:1,slot:1,value:0});
  advance(activeFor);
  assert.equal(send(guest).data.partner,null);
  assert.equal(send(guest,"stem",{serial:1,slot:0,value:4}).data.error,"away");
  assert.equal(send(host,"resume",{pose:gate}).data.here,"flower");
  assert.equal(send(host).data.craft.stems[1],0);
  assert.equal(send(guest).data.partner.at,"flower");
  assert.equal(send(guest,"leave").data.left,true);
  assert.equal(send(guest).status,403);
  const next=call("join",{code});
  assert.notEqual(next.data.key,guest.key);
  assert.deepEqual(next.data.craft.stems,[null,null,null]);
  advance(keepFor);server.sweep();
  assert.equal(send(host).status,404);
  assert.equal(call("join",{code}).status,404);
});
test("invites expose only an approved layout and disappear when revoked or the guest changes",()=>{
  const {host,guest,call,send,code}=setup();
  const plant={kind:"tree",pot:1,leaf:1,fruit:2};
  const show=(serial,layout)=>send(host,"house",{serial,step:"open",layout});
  assert.equal(send(guest).data.house,null);
  assert.equal(show(1,{photos:["secret"]}).status,400);
  const invitation=show(1,{left:{...plant,text:"private"},glass:2,owner:"name"}).data.invitation;
  assert.deepEqual(invitation.layout,{left:plant,table:null,window:null,fu:false,glass:2,paper:null});
  assert.deepEqual(send(guest).data.house,invitation);
  assert.equal(send(guest).data.invitation,null);
  assert.equal(send(host,"house",{step:"close",serial:2}).status,200);
  assert.equal(send(guest).data.house,null);
  const again=show(3,{table:plant}).data;
  assert.notEqual(again.invitation.ticket,invitation.ticket);
  send(host,"present",{serial:4,step:"send",item:plant});
  send(guest,"leave");
  const replacement=call("join",{code});
  assert.equal(replacement.data.house,null);
  assert.equal(replacement.data.incoming,null);
  assert.equal(send(host).data.invitation,null);
});

test("a gift requires explicit acceptance of the current offer and cannot replace itself",()=>{
  const {host,guest,send}=setup();
  const item={kind:"flowers",stems:[0,1,5],vase:2,pattern:2};
  const wrap=(serial,value=item)=>send(host,"present",{serial,step:"send",item:value});
  const receive=(serial,step,ticket)=>send(guest,"present",{serial,step,ticket});
  assert.equal(wrap(1,{}).status,400);
  assert.deepEqual(wrap(1,{...item,name:"private"}).data.outgoing,item);
  assert.equal(wrap(2).data.error,"pendingGift");
  const first=send(guest).data.incoming;
  assert.deepEqual(first.item,item);
  assert.equal(send(guest).data.giftReceipt,undefined);
  send(host,"present",{step:"withdraw",serial:2});
  assert.equal(send(guest).data.incoming,null);
  wrap(3);
  assert.equal(receive(1,"accept",first.ticket).data.error,"giftGone");
  const second=send(guest).data.incoming;
  assert.equal(receive(1,"decline",second.ticket).data.giftReceipt,undefined);
  assert.equal(send(host).data.outgoing,null);
  wrap(4);
  const {ticket}=send(guest).data.incoming;
  assert.deepEqual(receive(2,"accept",ticket).data.giftReceipt,{round:2,item});
  assert.equal(send(host).data.giftReceipt,undefined);
  assert.equal(send(host).data.outgoing,null);
  assert.deepEqual(send(guest,"resume").data.giftReceipt,{round:2,item});
});

test("the local room adapter accepts same-origin JSON only and bounds inbound data",async()=>{
  const {server}=setup();
  async function request(payload,headers={},method="POST"){
    const req=Readable.from([Buffer.from(payload)]);
    Object.assign(req,{method,headers:{host:"127.0.0.1:5319",origin:"http://127.0.0.1:5319","content-type":"application/json",...headers}});
    const res={writeHead(status){this.status=status;return this;},end(text){this.json=JSON.parse(text);}};
    await serveRoom(req,res,server);
    return res.status;
  }
  const data=JSON.stringify({op:"host",pose:gate});
  assert.equal(await request(data),200);
  assert.equal(await request(data,{},"GET"),405);
  assert.equal(await request(data,{origin:"http://localhost:5318"}),403);
  assert.equal(await request(data,{"content-type":"text/plain"}),415);
  assert.equal(await request("a".repeat(2049)),413);
  assert.equal(await request("{"),400);
});

test("a dropped keep response is recovered on reload without equipping the same gift twice",async t=>{
  const {marketLink}=await import("../../../app/stations/guangzhou/link.mjs");
  const {host,guest,server,send,code}=setup();
  send(host,"stem",{serial:1,slot:1,value:1});
  send(guest,"stem",{serial:1,slot:0,value:0});
  send(guest,"stem",{serial:2,slot:2,value:2});
  send(guest,"tie",{serial:3,revision:3});
  send(host,"tie",{serial:2,revision:3});
  const memory=new Map([["nian-guangzhou-seat-v1",JSON.stringify({code,key:host.key})]]);
  const services=[];
  t.after(()=>services.forEach(service=>service.close()));
  const shim=(name,value)=>{
    const old=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name];});
  };
  shim("document",new EventTarget());
  shim("sessionStorage",{getItem:key=>memory.get(key),setItem:(key,v)=>memory.set(key,v)});
  const operations=[];
  t.mock.method(globalThis,"fetch",async(endpoint,{body})=>{
    const payload=JSON.parse(body);
    operations.push(payload.op);
    const {data,status}=server.dispatch(payload);
    assert.equal(status,200);
    if(payload.op==="take")throw new Error("response dropped");
    return Response.json(data);
  });
  const gifts=[],spawns=[];
  async function connect(){
    const ready=Promise.withResolvers();
    const service=marketLink({
      endpoint:"local",visitor:false,engine:{
        pose:()=>({pos:[31,0],yaw:gate.yaw,pitch:.17}),
        resume:p=>spawns.push(p.pos),companion:()=>{},
      },
      receive:item=>!!gifts.push(item),
      changed:view=>{if(view.room||view.error)ready.resolve(view);},
    });
    services.push(service);
    const state=await ready.promise;
    assert.equal(state.room?.craft.done,true);
    return service;
  }
  const first=await connect();
  assert.deepEqual(spawns,[[shop.x,shop.y]]);
  assert.equal(await first.send("take"),null);
  first.close();
  assert.equal(gifts.length,0);
  assert.equal(send(guest).data.receipt,undefined);
  assert.equal(send(guest).data.craft.taken[0],true);
  (await connect()).close();
  assert.deepEqual(gifts,[{kind:"flowers",stems:[0,1,2],vase:0,pattern:0}]);
  (await connect()).close();
  assert.equal(gifts.length,1);
  assert.deepEqual(operations,["resume","take","resume","resume"]);
});
