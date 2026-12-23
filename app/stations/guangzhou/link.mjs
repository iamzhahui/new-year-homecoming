// One active request per tab. A foreground action can pre-empt a position
// update. A dropped reply is reconciled by the next server snapshot.
export const formatCode=s=>String(s??"").toUpperCase().replace(/[\s-]/g,"").slice(0,8);
export const validCode=s=>/^[A-HJ-NP-Z2-9]{8}$/.test(s);
const ownerTag="nian-guangzhou-host-v1";

function saved(name) {
  try {
    const entry=JSON.parse(sessionStorage.getItem(name));
    if(validCode(entry?.code)&&typeof entry.key==="string")return entry;
  } catch {}
  return null;
}

export function marketLink({endpoint,engine,visitor,invitation,changed,receive,accept}) {
  const storage="nian-guangzhou-seat-v1"+(visitor?"-visitor":"");
  let credentials=saved(storage);
  if(invitation&&credentials?.code!==invitation)credentials=null;
  let room=null,closed=false,working=false,connection=null,timer,lastView="",error=null,lost=false;

  function remember(value) {
    credentials=value;
    try {
      if(value)sessionStorage.setItem(storage,JSON.stringify(value));
      else sessionStorage.removeItem(storage);
    } catch { /* This browser will need a new seat after refresh. */ }
  }
  function show() {
    if(closed)return;
    const view={room,working:working||!!(credentials&&!room&&!lost),error,lost};
    const key=JSON.stringify(view);
    if(key!==lastView){lastView=key;changed(view);}
  }
  function forget() {
    if(room?.seat===0) {
      try{if(localStorage.getItem(ownerTag)===room.code)localStorage.removeItem(ownerTag);}catch{}
    }
    room=null;lost=false;remember(null);
    engine.companion(null,null,0);
  }
  async function send(op,fields={}) {
    if(closed||working)return null;
    const joining=op==="host"||op==="join",sync=op==="sync";
    if(!joining&&!credentials)return null;
    if(!visitor&&op==="join"){
      try{
        if(localStorage.getItem(ownerTag)===fields.code){
          error="same";show();return null;
        }
      }catch{}
    }
    clearTimeout(timer);
    connection?.abort();
    const request=new AbortController();
    connection=request;
    const timeout=setTimeout(()=>request.abort(),6000);
    const {pos,yaw,pitch}=engine.pose();
    const resume=sync&&!room;
    const payload={...(joining?{}:{key:credentials.key,code:credentials.code}),
      op:resume?"resume":op,...(resume?{}:{pose:{x:pos[0],y:pos[1],yaw,pitch}}),...fields};
    if(!joining&&!sync&&room) {
      payload.serial=room.serial+1;
      const work=op==="paper"?room.scroll:room.craft;
      payload.round=work.round;
      payload.revision=work.revision;
    }
    if(!sync){working=true;error=null;}
    if(!sync||resume)show();
    const t0=Date.now();
    try{
      const res=await fetch(endpoint,{method:"POST",signal:request.signal,credentials:"omit",
        cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const data=await res.json();
      if(closed||connection!==request)return null;
      if(op==="leave"){forget();return null;}
      if(!res.ok){
        error=data.error??"offline";
        if(!joining&&["expired","code"].includes(error))forget();
        return null;
      }
      const {key,time,restore,receipt,scrollReceipt,giftReceipt,...next}=data;
      if(joining){
        remember({key,code:next.code});
        if(next.seat===0&&!visitor){
          try{localStorage.setItem(ownerTag,next.code);}catch{}
        }
      }
      if(!sync||lost||error==="offline")error=null;
      if(resume&&restore)engine.resume(restore);
      for(const [name,record] of [["received",receipt],["inscribed",scrollReceipt]]){
        if(record&&record.round>(credentials[name]??0)&&receive(record.item)){
          remember({...credentials,[name]:record.round});
          engine.sound?.("complete");
        }
      }
      if(giftReceipt&&giftReceipt.round>(credentials.accepted??0)&&accept(giftReceipt.item)){
        remember({...credentials,accepted:giftReceipt.round});
        engine.sound?.("complete");
      }
      room=next;
      lost=false;
      engine.companion(room.partner,room.seat,time-(t0+Date.now())/2);
      return room;
    } catch {
      if(closed||connection!==request)return null;
      if(op==="leave")forget();
      else {
        error="offline";
        lost=!!credentials;
        if(lost)engine.companion(null,null,0);
      }
      return null;
    } finally {
      clearTimeout(timeout);
      if(!closed&&connection===request){
        working=false;
        connection=null;
        show();
        if(credentials){
          const delay=lost?2400:document.hidden?2000:room?.partner?340:850;
          timer=setTimeout(()=>send("sync"),delay);
        }
      }
    }
  }
  const resume=()=>{if(!document.hidden&&credentials&&!working)void send("sync");};
  document.addEventListener("visibilitychange",resume);
  if(credentials)void send("sync");
  return {
    send,
    close(){
      closed=true;
      clearTimeout(timer);
      connection?.abort();
      document.removeEventListener("visibilitychange",resume);
    },
  };
}
