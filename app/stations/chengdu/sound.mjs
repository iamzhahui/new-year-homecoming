// Only local, non-musical foley. Begin inside a user gesture on mobile.
export function soundscape(muted){
  const cache=new Map();
  let area="main",active=false,paused=document.hidden,flow=false,quiet=false,wet=false;
  function file(key){
    if(!cache.has(key)){
      const a=new Audio("/places/chengdu/"+key+".wav");
      a.preload="auto";cache.set(key,a);
    }
    return cache.get(key);
  }
  const safePlay=a=>{if(a.paused)a.play()?.catch(()=>{});};
  function sync(){
    if(!active||muted||paused){for(const a of cache.values())a.pause();return;}
    const room=area==="river"?"river":area==="main"?"fair":"leaves";
    const a=file(room);
    a.loop=true;
    a.volume=area==="river"?.53:quiet?.042:area==="main"?.117:.168;
    for(const [id,b] of cache){
      if((id==="fair"||id==="leaves"||id==="river")&&id!==room)b.pause();
    }
    if(wet){
      a.volume*=.54;
      const rain=file("rain");
      rain.loop=true;rain.volume=quiet?.085:.297;safePlay(rain);
    }else cache.get("rain")?.pause();
    safePlay(a);
    if(flow){
      const f=file("pour");
      f.loop=true;f.volume=.39;
      safePlay(f);
    }else cache.get("pour")?.pause();
  }
  function play(key,volume=.49){
    if(muted||paused||!active)return;
    const a=file(key);
    a.volume=volume;
    a.currentTime=0;safePlay(a);
  }
  return {
    play,
    start(){if(!active){active=true;sync();}},
    room(id){area=id;sync();},
    shower(v){if(v!==wet){wet=v;sync();}},
    hush(v){quiet=v;sync();},
    mute(v){muted=v;sync();},
    pause(v){paused=v;sync();},
    pour(v){if(flow!==v){flow=v;sync();}},
    dispose(){
      for(const a of cache.values()){a.pause();a.removeAttribute("src");a.load();}
      cache.clear();active=false;
    },
  };
}
