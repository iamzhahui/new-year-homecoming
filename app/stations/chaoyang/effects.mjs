import * as T from "three";
import { clamp } from "./district.mjs";

function sparkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "white"); g.addColorStop(.18, "#fff5bfa1");
  g.addColorStop(.53, "#ffaf571a"); g.addColorStop(1, "#ff802500");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}

export function illuminations(scene) {
  const count = 216;
  const positions = new T.BufferAttribute(new Float32Array(3 * count), 3);
  const colours = new T.BufferAttribute(new Float32Array(3 * count), 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colours);
  const points = new T.Points(geometry, new T.PointsMaterial({
    vertexColors: true, size: 2.16, map: sparkTexture(), transparent: true, fog: false,
    depthWrite: false, blending: T.AdditiveBlending,
  }));
  points.frustumCulled = false;
  scene.add(points);
  // Distant, slow blooms. Only used in the player's lantern portrait.
  const bursts = [[-19, 30, -40], [34, 24, -39], [-2, 43, -55]];
  return (time, enabled, still) => {
    points.visible = enabled;
    if (!enabled) return;
    for (let i = 0; i < count; i++) {
      const group = Math.floor(i / 72);
      const [x, y, z] = bursts[group];
      const age = still ? 1.34 : (time + group * 1.57) % 4.7;
      const spread = (1 - Math.exp(-age * 1.9)) * (group === 2 ? 10 : 13.8);
      const angle = i * 2.399963;
      const e = ((i % 72) / 71 - .5) * 1.92;
      const radius = Math.sqrt(1 - e * e) * spread;
      const k = clamp(age * 2, 0, 1) * (1 - clamp((age - 1.3) / 2.6, 0, 1));
      positions.setXYZ(i, x + radius * Math.sin(angle), y + e * spread - age * age * .874,
        z + radius * Math.cos(angle));
      colours.setXYZ(i, 1.62 * k, (group === 1 ? .42 : 1.12) * k, (group === 0 ? .29 : .63) * k);
    }
    positions.needsUpdate = colours.needsUpdate = true;
  };
}

// Two sprays of red paper from either side of the field. The slips land and
// stop drawing after the greeting, and stay out of the face close-up.
export function paperShower(scene) {
  const amount=144;
  const pieces=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    side:T.DoubleSide, fog:false,
  }),amount);
  const tmp=new T.Object3D(), color=new T.Color();
  pieces.instanceMatrix.setUsage(T.DynamicDrawUsage);
  pieces.frustumCulled=false;
  pieces.visible=false;
  scene.add(pieces);
  const slips=Array.from({length:amount},(_,i)=>{
    const a=i*2.4;
    pieces.setColorAt(i,color.setHex([0xb01813,0xffcf5e,0xfc5235,0xffedaf,0xe43422][i%5]));
    return {sign:i%2?1:-1, a, depth:60.65+(i*3.57)%2, delay:.18+(i*1.618)%2.12,
      force:5.9+1.65*Math.cos(a), speed:1.1+Math.abs(Math.sin(a))*1.54 };
  });
  return function update(show,reduced) {
    const age=show?.id==="homecoming" ? show.elapsed :
      show?.id==="encore" && show.cue?.cheer ? show.elapsed-show.cue.at : -1;
    pieces.visible=!reduced && age>=0 && age<6.5;
    if (!pieces.visible) return;
    pieces.count=0;
    for (const {delay,depth,force,speed,sign,a} of slips) {
      const t=age-delay;
      if (t<0) continue;
      const y=.37+force*t-1.96*t*t;
      if (y<.08) continue;
      const x=sign*(3.9-speed*t+.16*Math.sin(a+t*5.4));
      tmp.position.set(93+x,y,depth+.25*Math.cos(a+2.3*t));
      tmp.scale.set(.023+.016*Math.cos(a)**2,.082,.01);
      tmp.rotation.set(2.85*t+a,4.24*t+a*.6,a+.83*t);
      tmp.updateMatrix();
      pieces.setMatrixAt(pieces.count++,tmp.matrix);
    }
    pieces.instanceMatrix.needsUpdate=true;
  };
}
