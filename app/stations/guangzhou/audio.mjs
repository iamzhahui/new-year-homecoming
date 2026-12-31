import {burstSound} from "../../station-ui/firework-sound.mjs";
// All sound is synthesized locally. No media permissions, playback before a
// gesture, external recordings, or ambient audio from the listener's device.
const tune = [
  [62,1],[64,.5],[66,.5],[69,1],[66,.5],[64,.5],
  [62,1],[59,.5],[62,.5],[64,1.5],[0,.5],
  [66,.75],[69,.25],[71,.5],[69,.5],[66,1],[64,.5],[66,.5],
  [69,1.5],[71,.5],[74,1.5],[0,.5],
  [76,.5],[74,.5],[71,1],[69,.5],[66,.5],[64,1],
  [66,1],[69,1],[62,1.5],[0,.5],
  [59,.5],[62,.5],[64,1],[66,.5],[64,.5],[59,1],
  [62,3],[0,2],
];
const frequency=note=>440*2**((note-69)/12);
export function streetAudio(signal,initial) {
  let ctx,fx,music,noise,interval,settings=initial,beat=0,part=0;
  const loudness=(n,fallback)=>Number.isFinite(n)?Math.min(1,Math.max(0,n)):fallback;
  function tone(bus,n,start,seconds,gain,kind="sine",end=0) {
    if(!ctx||!n)return;
    const osc=ctx.createOscillator(),env=ctx.createGain();
    osc.type=kind;
    osc.frequency.setValueAtTime(n,start);
    if(end)osc.frequency.exponentialRampToValueAtTime(end,start+seconds);
    env.gain.setValueAtTime(.0001,start);
    env.gain.exponentialRampToValueAtTime(gain,start+.007);
    env.gain.exponentialRampToValueAtTime(.0001,start+seconds);
    osc.connect(env);env.connect(bus);
    osc.start(start);osc.stop(start+seconds+.01);
  }
  function rustle(seconds,gain,center,time=ctx.currentTime,end=center) {
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
    source.buffer=noise;source.loop=true;
    filter.type="bandpass";filter.Q.value=1.1;
    filter.frequency.setValueAtTime(center,time);
    filter.frequency.exponentialRampToValueAtTime(end,time+seconds);
    env.gain.setValueAtTime(.0001,time);env.gain.linearRampToValueAtTime(gain,time+.008);
    env.gain.exponentialRampToValueAtTime(.0001,time+seconds);
    source.connect(filter);filter.connect(env);env.connect(fx);
    source.start(time);source.stop(time+seconds);
  }
  function pluck(bus,n,start,duration,level){
    const hz=frequency(n);
    tone(bus,hz,start,duration,level,"triangle");
    tone(bus,hz*2.005,start,duration*.56,level*.39);
    tone(bus,hz*3.001,start,duration*.3,level*.16);
  }
  function schedule() {
    if(!ctx||ctx.state!=="running"||settings.mute||!settings.music||document.hidden)return;
    const now=ctx.currentTime;
    if(beat<now)beat=now+.04;
    while(beat<now+.32) {
      const [note,duration]=tune[part];
      if(note){
        const emphasis=part%4===0;
        pluck(music,note,beat,Math.min(2,duration*.74+.47),emphasis?.14:.105);
        if (emphasis) {
          pluck(music,part%8===0?50:45,beat,1.61,.121);
          pluck(music,part%8===0?57:52,beat+.036,1.19,.068);
        }
      }
      beat+=duration*.49;
      part=(part+1)%tune.length;
    }
  }
  function levels(){
    if(!ctx)return;
    const t=ctx.currentTime,off=settings.mute||document.hidden;
    fx.gain.setTargetAtTime(off?0:loudness(settings.fxVolume,.57),t,.025);
    music.gain.setTargetAtTime(off||!settings.music?0:loudness(settings.musicVolume,.26),t,.063);
    if(off)ctx.suspend().catch(()=>{});
    else if(ctx.state==="suspended")ctx.resume().catch(()=>{});
  }
  function unlock(){
    if(settings.mute||document.hidden||signal.aborted)return;
    if(ctx){
      if(ctx.state==="suspended")ctx.resume().catch(()=>{});
      return;
    }
    const Context=window.AudioContext??window.webkitAudioContext;
    if(!Context)return;
    try{ctx=new Context();}catch{return;}
    fx=ctx.createGain();music=ctx.createGain();
    fx.gain.value=music.gain.value=0;
    fx.connect(ctx.destination);music.connect(ctx.destination);
    noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.52),ctx.sampleRate);
    const wave=noise.getChannelData(0);
    for (let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1;
    levels();
    interval=window.setInterval(schedule,170);
    schedule();
  }
  function sound(type) {
    if(type==="firework")return burstSound(ctx,fx);
    if(!ctx||ctx.state!=="running"||settings.mute||document.hidden)return;
    const t=ctx.currentTime;
    switch (type){
      case "foot":rustle(.16,.14,540,t,233);tone(fx,132,t,.11,.055,"sine",71);break;
      case "tea":
        rustle(.69,.175,1410,t,2570);
        for(let i=0;i<7;i++)tone(fx,610+i*60,t+.081*i,.089,.029,"sine",795+86*i);
        break;
      case "photo":rustle(.056,.311,2908);rustle(.091,.24,1437,t+.088);break;
      case "stamp":tone(fx,211,t,.17,.17,"sine",61);rustle(.109,.4,881);break;
      case "paper":rustle(.389,.14,974,t,3029);break;
      case "complete": [62,66,69,74].forEach((v,i)=>pluck(fx,v,t+.084*i,.99,.134));break;
      case "slip": [71,78].forEach((v,i)=>pluck(fx,v,t+.057*i,.62,.095));break;
      case "put": pluck(fx,62,t,.49,.13);break;
      default: pluck(fx,69,t,.204,.071);
    }
  }
  for(const event of ["pointerdown","keydown"])window.addEventListener(event,unlock,{signal,capture:true});
  document.addEventListener("visibilitychange",levels,{signal});
  signal.addEventListener("abort",()=>{
    clearInterval(interval);
    if(ctx)ctx.close().catch(()=>{});
  },{once:true});
  return {sound,configure(next){settings=next;if(!settings.mute)unlock();levels();}};
}
