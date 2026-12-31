import {burstSound} from "../../station-ui/firework-sound.mjs";
// Original pentatonic motifs and filtered noise. Created by a user gesture.
const pitch=[392,440,523.25,587.33,659.26,784,880];
export function sound(options) {
  let ctx, bus, fx, noise, wind, music, last=-1;
  function resume() {
    if (options.mute) return;
    if (ctx) { if (ctx.state==="suspended") ctx.resume().catch(()=>{});return; }
    const Audio=window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx=new Audio();
    function level(parent) { const g=ctx.createGain();g.connect(parent);return g; }
    bus=level(ctx.destination);fx=level(bus);wind=level(bus);music=level(bus);
    noise=ctx.createBuffer(1,2*ctx.sampleRate,ctx.sampleRate);
    const samples=noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    const breeze=ctx.createBufferSource();
    breeze.buffer=noise;breeze.loop=true;
    const filter=ctx.createBiquadFilter();
    filter.type="lowpass";filter.frequency.value=410;
    breeze.connect(filter).connect(wind);
    breeze.start();
    setLevels();
  }
  function setLevels() {
    if (!ctx) return;
    bus.gain.setTargetAtTime(options.mute || document.hidden ? 0 : .69,ctx.currentTime,.03);
    fx.gain.setTargetAtTime(options.effects,ctx.currentTime,.03);
    music.gain.setTargetAtTime(options.music,ctx.currentTime,.03);
    wind.gain.setTargetAtTime(.088*options.effects,ctx.currentTime,.2);
  }
  function voice(hz,dur,gain,delay=0,kind="sine",end=hz,mix=fx) {
    const start=ctx.currentTime+delay;
    const osc=kind==="noise"?ctx.createBufferSource():ctx.createOscillator();
    let source=osc;
    if (kind==="noise") {
      osc.buffer=noise;
      const band=ctx.createBiquadFilter();
      band.type="bandpass";band.frequency.value=hz;band.Q.value=1.1;
      source=osc.connect(band);
    } else {
      osc.type=kind;
      osc.frequency.setValueAtTime(hz,start);
      osc.frequency.exponentialRampToValueAtTime(end,start+dur*.53);
    }
    const v=ctx.createGain();
    v.gain.setValueAtTime(.0001,start);
    v.gain.exponentialRampToValueAtTime(gain,start+.009);
    v.gain.exponentialRampToValueAtTime(.0001,start+dur);
    source.connect(v).connect(mix);
    osc.start(start);osc.stop(start+dur+.02);
  }
  function hit(k,what="chime") {
    if (!ctx || options.mute || document.hidden) return;
    const f=pitch[k%7];
    switch (what) {
      case "snow":voice(2400,.18,.19,0,"noise");voice(302,.14,.23,.02,"noise");break;
      case "shutter":voice(2200,.073,.42,0,"noise");voice(730,.072,.28,.066,"noise");break;
      case "whip":voice(2870,.19,.39,0,"noise");voice(960,.27,.13,.02,"triangle",227);break;
      case "ice":
        voice(2350,.89,.34,0,"noise");
        for(let i=0;i<9;i++)voice(pitch[(i*2)%7]*2,.73,.044,.049*i);
        break;
      case "crack":voice(4860,.28,.5,0,"noise");voice(f*2,.3,.08,.018,"triangle",f);break;
      case "water":for(let i=0;i<6;i++) voice(310+38*i,.2,.099,i*.086,"sine",699);break;
      case "call":
        // Two low knocks and a rising answer cue the next shared pull.
        if(k<2) {
          voice(150+k*55,.24,.26,0,"triangle",115+k*48);
          voice(440,.14,.22,0,"noise");
        } else {
          voice(196,.42,.17,0,"triangle",294);
          voice(294,.42,.16,.17,"triangle",196);
          voice(585,.24,.098,.17);
        }
        break;
      case "drum":
        voice(184+k*54,.52,.41,0,"sine",75+k*21);
        voice(410+k*304,.27,.39,0,"noise");break;
      case "miss":voice(261,.26,.11,0,"triangle",196);break;
      case "rise":case "finish":
        (what==="rise"?[0,2,4,5]:[1,2,4,6,5]).forEach((i,j)=>voice(pitch[i],1.15,.13,j*.118));
        break;
      default:voice(f,1.09,.22);voice(f*2.007,.57,.042);voice(f*3.01,.26,.02);
    }
  }
  function score(elapsed,walking,quiet) {
    if (!ctx || document.hidden || options.mute) return;
    const beat=Math.floor(elapsed/.57);
    if (beat===last) return;
    last=beat;
    if (walking) hit(0,"snow");
    if (quiet || !options.music) return;
    const melody=[2,4,5,-1,4,2,1,-1,0,1,2,4,1,-1,-1,-1,2,4,5,6,5,4,2,-1,1,0,2,1,0,-1,-1,-1];
    const k=melody[beat%melody.length];
    if (k!==-1) voice(pitch[k]/2,1.38,.132,0,"triangle",pitch[k]/2,music);
    if (beat%4===0) voice(pitch[[0,2,1,0,2,4,1,0][(beat/4)%8]]/4,2.8,.125,0,"sine",98,music);
  }
  function melody(notes) {
    resume();
    if (!ctx || options.mute) return;
    notes.forEach((n,i)=>voice(pitch[n],1.06,.21,i*.48));
  }
  return {firework:()=>burstSound(ctx,fx),resume,setLevels,hit,score,melody,close(){ctx?.close().catch(()=>{});}};
}
