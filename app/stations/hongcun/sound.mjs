import {burstSound} from "../../station-ui/firework-sound.mjs";
// Original short pentatonic phrases and environmental cues, synthesised locally.
// Audio is initialised only by a gesture. The same cues have text/visual clues.
export function soundscape(){
  let ctx,output,effects,music,stream,loop,bed;
  let beat=0,drum=0,hidden=document.hidden,params={quiet:false,bgm:.35,fx:.72,water:false,rain:false,parade:false};
  const levels=()=>{
    if(!ctx)return;
    const now=ctx.currentTime;
    output.gain.setTargetAtTime(params.quiet||hidden?0:.81,now,.039);
    music.gain.setTargetAtTime(params.bgm,now,.25);
    effects.gain.setTargetAtTime(params.fx,now,.06);
    bed.gain.setTargetAtTime(params.rain?.046:params.water?.027:.003,now,.31);
  };
  function tone(hz,volume,duration,delay=0,to=hz,send=effects,pan=0,shape="sine"){
    if(!ctx||ctx.state!=="running"||hidden||params.quiet)return;
    const start=ctx.currentTime+delay;
    const source=ctx.createOscillator(),g=ctx.createGain();
    source.type=shape;
    source.frequency.setValueAtTime(hz,start);
    source.frequency.exponentialRampToValueAtTime(to,start+duration*.77);
    g.gain.setValueAtTime(.0001,start);
    g.gain.exponentialRampToValueAtTime(volume,start+.016);
    g.gain.exponentialRampToValueAtTime(.0001,start+duration);
    source.connect(g);
    if(pan&&ctx.createStereoPanner){
      const stereo=ctx.createStereoPanner();
      stereo.pan.value=pan;
      g.connect(stereo).connect(send);
    }else g.connect(send);
    source.start(start);source.stop(start+duration+.01);
  }
  const melodies=[
    [0,7,12,14,16,null,14,12,7,null,9,12,7,null,null,null],
    [4,7,9,null,12,7,4,2,0,null,2,4,7,null,null,null],
    [9,12,14,19,16,null,14,9,7,4,2,null,4,null,null,null],
    [4,2,0,null,2,4,7,9,7,null,4,2,0,null,null,null],
  ];
  function cadence(){
    if(hidden||params.quiet||!ctx)return;
    const note=melodies[Math.floor(beat/16)%4][beat%16];
    if(note!==null&&params.bgm>0){
      const hz=293.665*2**(note/12);
      tone(hz,.054,1.6,0,hz*.999,music,-.2);
      tone(hz*2.002,.019,.59,.008,hz*2,music,.19);
      if(beat%4===0)tone(hz/2,.045,2.4,.013,hz/2,music);
    }
    if(params.water||params.rain)tone(684+Math.random()*98,.013,.24,.08,1165);
    beat++;
  }
  function open(){
    if(params.quiet)return;
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return;
      ctx=new AC();
      output=ctx.createGain();output.connect(ctx.destination);
      music=ctx.createGain();music.connect(output);
      effects=ctx.createGain();effects.connect(output);
      bed=ctx.createGain();bed.gain.value=0;bed.connect(effects);
      const raw=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const data=raw.getChannelData(0);
      let last=0;
      for(let i=0;i<data.length;i++){
        last=last*.94+(Math.random()-.5)*.21;
        data[i]=last;
      }
      stream=ctx.createBufferSource();
      stream.buffer=raw;stream.loop=true;
      const filter=ctx.createBiquadFilter();
      filter.type="lowpass";filter.frequency.value=1560;
      stream.connect(filter).connect(bed);
      stream.start();
      loop=setInterval(cadence,638);
      levels();
    }
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
  }
  function play(kind,pan=0){
    if(kind==="firework")return burstSound(ctx,effects);
    if(!ctx)return;
    if(kind==="bell"){
      const f=pan<0?531:pan>0?867:692;
      tone(f,.122,1.15,0,f*.994,effects,pan);
      tone(2.75*f,.044,.42,0,2.71*f,effects,pan);
      tone(3.9*f,.016,.14,0,3.8*f,effects,pan);
    }else if(kind==="pour"){
      for(let i=0;i<6;i++)tone(447+43*i,.049,.14,.27+i*.044,796+69*i,effects,pan);
    }else if(kind==="foot"){
      tone(120,.031,.12,0,65);
      tone(330,.014,.065,.018,250);
    }else if(kind==="stepDrum"){
      drum++;
      tone(drum%4===0?166:130,.15,.39,0,56);
      if(drum%4===0)tone(942,.05,.42,.091,874);
    }else if(kind==="listen"){
      for(const delta of [0,.31,.63,1.21])tone(165,.23,.45,delta,66,effects,pan);
    }else if(kind==="seal"){
      [392,493.88,587.33,783.99].forEach((f,i)=>tone(f,.124,1.16,i*.118));
    }else if(kind==="knot")tone(375,.077,.119,0,143);
    else if(kind==="paper")tone(234,.043,.28,0,545,effects,0,"triangle");
    else if(kind==="ink")tone(648,.064,.28,0,1039);
    else if(kind==="water"){
      for(let i=0;i<15;i++)tone(460+Math.sin(i*21)*148,.023,.14,i*.049,820+i*21,effects,Math.sin(i)*.25);
    }
    else if(kind==="cup"){
      tone(870,.082,.85,0,865);
      tone(1320,.041,.36,.014,1318);
    }else if(kind==="camera"){
      tone(954,.064,.085,0,146);
      tone(220,.07,.137,.075,410);
    }else tone(562,.05,.26);
  }
  function visibility(){hidden=document.hidden;levels();}
  document.addEventListener("visibilitychange",visibility);
  return {
    open,play,
    set(patch){params={...params,...patch};levels();},
    dispose(){
      document.removeEventListener("visibilitychange",visibility);
      clearInterval(loop);stream?.stop();ctx?.close().catch(()=>{});ctx=null;
    },
  };
}
