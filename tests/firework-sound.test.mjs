import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,PerspectiveCamera} from 'three';
import {synthShell,burstSound} from '../app/station-ui/firework-sound.mjs';
import {nightShells} from '../app/station-ui/night-shells.mjs';

test('shells have three distinct attacks, a crackling middle and quiet tail',()=>{
  for(const rate of [44100,48000]){
    const peaks=new Set();
    for(let i=0;i<3;i++){
      const sound=synthShell(rate,i);
      const peak=(a,b)=>sound.subarray(rate*a,rate*b).reduce((m,x)=>Math.max(m,Math.abs(x)),0);
      const attack=peak(0,.04);
      peaks.add(attack);
      assert.ok(attack>.2 && peak(0,1.4)<.6);
      assert.ok(peak(.46,.68)>.035 && peak(1.3,1.4)<.004);
    }
    assert.equal(peaks.size,3);
  }
});

test('salvos suppress duplicates, respect audio state and reuse buffers',()=>{
  const buffers=[], bus={};
  const ctx={currentTime:0,state:'running',sampleRate:44100,
    createBuffer:(_,length)=>({getChannelData:()=>new Float32Array(length)}),
    createBufferSource:()=>({connect:n=>n,start(){buffers.push(this.buffer)}}),
    createGain:()=>({gain:{},connect:n=>assert.equal(n,bus)})};
  burstSound(ctx,bus,0);
  for(const t of [0,.1,.3,.65,1.1]){
    ctx.currentTime=t;
    burstSound(ctx,bus);
  }
  ctx.currentTime=2;
  ctx.state='suspended';
  burstSound(ctx,bus);
  assert.equal(buffers.length,4);
  assert.equal(new Set(buffers).size,3);
  assert.equal(buffers[0],buffers[3]);
});

test('outdoor fireworks sound once at bloom, never on launch, daytime or paused frames',()=>{
  const scene=new Scene(),cam=new PerspectiveCamera();
  let pops=0;
  const frame=nightShells(scene,()=>pops++);
  frame(cam,1,0,true);
  assert.equal(scene.children[0].visible,false);
  frame(cam,2,1,true);
  assert.equal(scene.children[0].geometry.drawRange.count,4);
  assert.equal(pops,0);
  frame(cam,3,1,true);
  frame(cam,3.1,1,true);
  assert.equal(pops,1);
  assert.ok(scene.children[0].geometry.drawRange.count>4);
  frame(cam,4,1,false);
  frame(cam,0,1,true);
  assert.equal(scene.children[0].visible,false);
  assert.equal(pops,1);
});
