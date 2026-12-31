import {burstSound} from "../../station-ui/firework-sound.mjs";
import { distance, bearing, turn,clamp } from "./plan.mjs";
import { randomStream } from "./season.mjs";

export const beijingScore="/places/beijing/hutong-spring.mp3";

export function soundscape(standalone=true) {
  let audio,noise,master,fx,music,wind,config={},paused=false;
  let lastChirp=-8,voice=null,score=null,listening=false,soft=false;
  function unlock(settings) {
    config=settings;
    if(settings.mute || paused)return;
    if(!audio){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      audio=new Context();
      master=audio.createGain();master.connect(audio.destination);
      fx=audio.createGain();fx.connect(master);
      music=audio.createGain();music.connect(master);
      score=new Audio(beijingScore);
      score.loop=true;
      audio.createMediaElementSource(score).connect(music);
      const rng=randomStream(4928);
      noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=rng()*2-1;
      const breeze=audio.createBufferSource();
      breeze.buffer=noise;breeze.loop=true;
      const filter=audio.createBiquadFilter();filter.type="bandpass";filter.frequency.value=527;filter.Q.value=.78;
      wind=audio.createGain();wind.gain.value=0;
      breeze.connect(filter).connect(wind).connect(fx);breeze.start();
      update(settings);
    }
    if(audio.state==="suspended")audio.resume().catch(()=>{});
    if(score?.paused && settings.music>0)score.play().catch(()=>{});
  }
  function update(c) {
    config=c;
    if(!audio)return;
    const t=audio.currentTime;
    master.gain.setTargetAtTime(c.mute||paused?0:.67,t,.04);
    fx.gain.setTargetAtTime(c.effects??.8,t,.05);
    music.gain.setTargetAtTime((c.music??.38)*(listening?.15:soft?.37:1),t,.17);
    if(c.mute || paused)stopVoice();
    if(score) {
      if(c.mute || paused || !c.music)score.pause();
      else if(score.paused)score.play().catch(()=>{});
    }
  }
  function note(hz,end,duration,gain,kind="sine",delay=0,pan=0,bus=fx) {
    if(!audio || config.mute || paused)return;
    const t=audio.currentTime+delay;
    const env=audio.createGain();
    let src;
    if(kind==="noise") {
      const filter=audio.createBiquadFilter();
      filter.type="bandpass";filter.frequency.value=hz;filter.Q.value=.69;
      filter.frequency.exponentialRampToValueAtTime(end,t+duration);
      src=audio.createBufferSource();src.buffer=noise;
      src.connect(filter).connect(env);
    } else {
      src=audio.createOscillator();src.type=kind;
      src.frequency.setValueAtTime(hz,t);
      src.frequency.exponentialRampToValueAtTime(end,t+Math.min(.32,duration));
      src.connect(env);
    }
    env.gain.setValueAtTime(.0001,t);
    env.gain.exponentialRampToValueAtTime(gain,t+(kind==="noise"?.025:.009));
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    if(audio.createStereoPanner) {
      const p=audio.createStereoPanner();p.pan.value=clamp(pan,-1,1);env.connect(p).connect(bus);
    } else env.connect(bus);
    src.start(t);src.stop(t+duration+.02);
  }
  function hit(kind,delay=0,pan=0,level=1) {
    if(kind==="firework")return burstSound(audio,fx);
    const sound=(f,g,d,a,type,t=0)=>note(f,g,d,a*level,type,t+delay,pan);
    switch(kind) {
      case "drum":
        sound(156,69,.88,.45);sound(242,128,.41,.17);sound(1700,420,.135,.19,"noise");break;
      case "rim":
        sound(462,344,.18,.23,"triangle");sound(763,697,.13,.125);sound(2750,830,.081,.21,"noise");break;
      case "gong":
        [231,341,509,801,1259].forEach((f,i)=>sound(f,f*.954,2.12-i*.19,.18/(i+1),"sine",i*.012));
        sound(5800,480,.42,.28,"noise");break;
      case "push":
        sound(1700,3710,.27,.14,"noise");sound(782,341,.083,.09);break;
      case "whistle":
        sound(528,910,.44,.081);sound(702,992,.72,.04,"sine",.12);sound(1040,613,.82,.049,"sine",.34);break;
      case "wind":sound(440,1150,1.26,.28,"noise");sound(763,372,1.1,.18,"noise",.27);break;
      case "foot":sound(1110,387,.21,.16,"noise");sound(115,68,.103,.086);break;
      case "chop":sound(443,151,.12,.16,"triangle");sound(1516,1278,.08,.1,"noise");break;
      case "snip":sound(4892,2322,.128,.22,"noise");sound(2775,4720,.13,.14,"noise",.052);break;
      case "knock":sound(273,183,.183,.23,"triangle");sound(164,121,.182,.14,"sine",.21);break;
      case "success":
        [392,493.88,587.33,783.99].forEach((f,i)=>sound(f*1.02,f,.88,.138,"sine",i*.119));break;
      case "bell":case "gate":sound(987.77,985,1,.124);sound(1479,1473,.68,.055);break;
      case "click":sound(680,471,.176,.067,"triangle");break;
      default:break;
    }
  }


  function position({pos,yaw,inside,riding,quiet}) {
    if(!audio || config.mute || paused || audio.state!=="running")return;
    const t=audio.currentTime;
    const shore=clamp(1-Math.min(distance(pos,[-18,12]),distance(pos,[15,44]))/25,0,1);
    wind.gain.setTargetAtTime(inside?.004:.019+.037*shore+(riding?.speed||0)*.007,t,.21);
    if(quiet || listening || t-lastChirp<5.4)return;
    lastChirp=t;
    const sources=[[[41,-40],"drum",28],[[23,8],"chop",12],[[-21,16],"whistle",24],[[11,19],"push",13],
      [[14,-19],"bell",23],[[29,-10],"gong",9],[[50,4],"whistle",14]];
    for(const [at,kind,r] of sources) {
      const gain=1-distance(pos,at)/r;
      if(gain<.04 || riding)continue;
      const pan=Math.sin(turn(bearing(pos,at)-yaw));
      hit(kind,0,pan,gain*.51);
      if(kind==="drum"||kind==="chop")hit(kind,.37,pan,gain*.36);
      if(kind==="chop")hit(kind,.68,pan,gain*.31);
    }
  }
  function stopVoice() {
    if(voice)window.speechSynthesis?.cancel();
    voice=null;
  }
  function tell(words,en) {
    const synth=window.speechSynthesis;
    if(!synth || config.mute || paused || !window.SpeechSynthesisUtterance)return false;
    const speaker=synth.getVoices().find(v=>v.localService && v.lang.toLowerCase().startsWith(en?"en":"zh"));
    if(!speaker)return false;
    stopVoice();
    voice=new SpeechSynthesisUtterance(words);
    voice.voice=speaker;voice.lang=speaker.lang;voice.rate=.94;voice.volume=config.effects??.8;
    const line=voice;
    line.onend=line.onerror=()=>{if(voice===line)voice=null;};
    synth.speak(voice);return true;
  }
  return {unlock,update,position,hit,tell,stopVoice,speaking:()=>!!voice,
    enter(settings){
      // A user gesture in the atlas may already have unlocked playback on this page.
      // Otherwise the first in-town pointer or key will retry under browser policy.
      if(!standalone && window.navigator?.userActivation?.hasBeenActive && !document.hidden)unlock(settings);
    },
    soften(value){soft=value;update(config);},
    listen(value){listening=value;update(config);},
    drum(taps,echo=false){
      taps.forEach((stroke,i)=>hit(stroke?"rim":"drum",(echo?.29:0)+i*.34,echo?-.73:-.16,echo?.54:.9));
    },
    replay(notes){notes.forEach((n,i)=>hit(["foot","wind","push","whistle","bell","drum"][n],i*.62,i*.46-.46));},
    pause(flag){paused=flag;update(config);},
    dispose(){
      stopVoice();
      if(score){score.pause();score.removeAttribute("src");score.load();score=null;}
      audio?.close().catch(()=>{});audio=null;paused=false;soft=false;listening=false;lastChirp=-8;
    }
  };
}
