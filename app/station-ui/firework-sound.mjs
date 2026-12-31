// Original foley. One reusable sample per variation, no timers or pitched oscillator.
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
  pop(0,.53,.016,6700,450);       // sharp opening snap
  pop(.004,.49,.20,620,60);      // distant body
  pop(.045,.19,.054,2300,330);
  pop(.145,.17,.19,490,55);
  for(const start of [.09,.26,.47]){
    for(let i=0;i<5+variant;i++){
      pop(start+random()*.19,.065+random()*.16,.006+random()*.014,3800+random()*5400,1100);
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
