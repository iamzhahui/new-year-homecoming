// Original foley inspired by JJ's short, filtered-noise firework boom.
// One reusable sample per variation, no timers or pitched oscillator.
export function synthShell(rate, variant=0) {
  const samples=new Float32Array(Math.ceil(rate*1.4));
  let seed=9357+variant*943;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function pop(start,level,decay,cutoff,high=0) {
    let low=0,base=0;
    const a=1-Math.exp(-2*Math.PI*cutoff/rate), b=1-Math.exp(-2*Math.PI*high/rate);
    const offset=Math.floor(start*rate), end=Math.min(samples.length-offset,Math.ceil(decay*rate*7));
    for(let i=0;i<end;i++){
      low+=a*(random()*2-1-low);
      base+=b*(low-base);
      samples[offset+i]+=level*(low-base)*Math.min(1,i/(rate*.0007))*Math.exp(-i/(rate*decay));
    }
  }
  // JJ's low-pass noise burst supplies the body; a brief bright snap and
  // staggered sparks make the shared nine-city cue clearer in busy scenes.
  pop(0,.42+variant*.025,.011,7800,900);
  pop(.004,.37,.25,650,65);
  pop(.036,.13,.07,3100,510);
  pop(.15,.12,.20,620,75);
  for(const start of [.08,.23,.41,.57]){
    for(let i=0;i<4+variant;i++){
      pop(start+random()*.13,.07+random()*.11,.005+random()*.012,4300+random()*4400,1300);
    }
  }
  return samples;
}

const banks=new WeakMap();
export function burstSound(ctx,bus,level=1){
  if(!ctx||!bus||ctx.state!=='running'||globalThis.document?.hidden||!(level>0))return;
  let bank=banks.get(ctx);
  if(!bank){bank={last:-1,index:0,buffers:[]};banks.set(ctx,bank);}
  const gap=ctx.currentTime-bank.last;
  if(gap<.18)return;
  bank.last=ctx.currentTime;
  const variant=bank.index++%3;
  if(!bank.buffers[variant]){
    const data=synthShell(ctx.sampleRate,variant);
    const buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);
    buffer.getChannelData(0).set(data);
    bank.buffers[variant]=buffer;
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=bank.buffers[variant];
  gain.gain.value=Math.min(1,level)*(gap<.52?.44:.74);
  source.connect(gain).connect(bus);
  source.start();
}
