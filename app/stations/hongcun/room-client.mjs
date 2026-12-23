// Only the invite code is shared. The private member id stays in the tab
// through reloads and is never included in a link, journal or screenshot.
const SESSION="nian.hongcun.pair.v1";
const endpoint="/stations/hongcun/room";
export const inviteCode=()=>{
  const code=new URLSearchParams(location.hash.slice(1)).get("with");
  return /^[A-Z0-9]{8}$/.test(code||"")?code:"";
};
function previous(){
  try{
    const session=JSON.parse(sessionStorage.getItem(SESSION));
    if(session?.code&&session?.token&&(!inviteCode()||inviteCode()===session.code))return session;
  }catch{/* This tab can still join without automatic resume. */}
  return null;
}
function remember(session){
  try{
    if(session)sessionStorage.setItem(SESSION,JSON.stringify(session));
    else sessionStorage.removeItem(SESSION);
  }catch{/* In-memory membership remains valid. */}
}
async function request(data,signal){
  const res=await fetch(endpoint,{
    method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
    body:JSON.stringify(data),signal,
  });
  const json=await res.json();
  if(!res.ok)throw Object.assign(new Error(json.error),{reason:json.error});
  return json;
}
export function pairClient(enabled=true){
  let session=enabled?previous():null,timer=null,read=null,active=false,serial=session?.serial||0;
  let state={room:null,pending:false,problem:null,offset:0,guest:!!session?.guest},inFlight=null,generation=0;
  const listeners=new Set(),commands=[];
  function change(patch){
    state={...state,...patch};
    for(const fn of listeners)fn();
  }
  function schedule(ms=0){
    clearTimeout(timer);
    if(active&&session&&!inFlight)timer=setTimeout(sync,ms);
  }
  function reset(reason=null){
    ++generation;
    clearTimeout(timer);
    inFlight?.abort();inFlight=null;
    commands.splice(0).forEach(task=>task.done(false));
    session=null;serial=0;remember(null);
    change({room:null,problem:reason,pending:false,offset:0});
  }
  async function sync(mode="sync",home){
    if(inFlight||!session||!active)return;
    const stamp=generation,start=Date.now();
    const cmd=commands[0];
    const controller=inFlight=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),4800);
    const pose=read?.();
    let delay=450;
    try{
      const incoming=await request({
        action:mode,token:session.token,code:session.code,pose,home,change:cmd?.payload,
      },controller.signal);
      if(stamp!==generation||!session||!active)return;
      const {now,...room}=incoming;
      const delta=now-(start+Date.now())*.5;
      const offset=state.room?state.offset*.84+delta*.16:delta;
      serial=Math.max(serial,room.serial);
      if(!session.code||mode!=="sync"||session.serial!==room.serial){
        session={token:session.token,code:room.code,guest:!room.host,serial:room.serial};
        remember(session);
      }
      if(cmd&&room.serial>=cmd.payload.serial){commands.shift();cmd.done(true);}
      change({room,problem:null,pending:false,offset,guest:!room.host});
      delay=document.hidden?5500:!room.partner?1450:pose?.walking||room.partner.walking?230:710;
    }catch(error){
      if(stamp!==generation||!active)return;
      const reason=error.reason||"network";
      if(mode!=="sync"||["expired","invalid","full"].includes(reason)){
        reset(reason);return;
      }
      if(reason==="position"&&cmd){commands.shift();cmd.done(false);}
      change({problem:reason,pending:false});
      delay=1700;
    }finally{
      clearTimeout(timeout);
      if(inFlight===controller){
        inFlight=null;
        schedule(commands.length&&!state.problem?0:delay);
      }
    }
  }
  const focus=()=>schedule(0);
  return {
    initialGuest:enabled&&(!!session?.guest||!!inviteCode()||new URLSearchParams(location.search).get("guest")==="1"),
    invite:!enabled||session?"":inviteCode(),
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    snapshot:()=>state,
    start(provider){
      read=provider;active=true;
      document.addEventListener("visibilitychange",focus);
      schedule();
      return ()=>{
        active=false;generation++;clearTimeout(timer);
        inFlight?.abort();inFlight=null;
        document.removeEventListener("visibilitychange",focus);
      };
    },
    connect(code,home){
      if(!enabled||session||inFlight)return;
      change({pending:true,problem:null});
      session={code,token:crypto.randomUUID()};
      sync(code?"join":"open",code?undefined:home);
    },
    send(intent){
      if(!session||!state.room||commands.length>7)return Promise.resolve(false);
      return new Promise(done=>{
        commands.push({payload:{...intent,serial:++serial},done});
        schedule();
      });
    },
    async leave(){
      if(!session)return;
      const last=session;
      reset();
      if(inviteCode())history.replaceState(null,"",location.pathname+location.search);
      try{await request({...last,action:"leave"},AbortSignal.timeout(3200));}
      catch{/* Timed-out rooms are pruned automatically. */}
    },
    refresh:focus,
  };
}
