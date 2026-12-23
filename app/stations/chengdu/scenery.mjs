import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function addChengduScenery(scene) {
  const root = new T.Group();
  scene.add(root);
  const materials = new Map();
  function material(color) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.78 }));
    return materials.get(color);
  }
  function mesh(geometry, color, x, h, north, parent = root) {
    const obj = new T.Mesh(geometry, material(color));
    obj.position.set(x, h, -north);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  const box = (x,h,y,a,b,c,color,parent) => mesh(new T.BoxGeometry(a,b,c),color,x,h,y,parent);
  const orb = (x,h,y,a,b,c,color,parent) => {
    const o=mesh(new T.SphereGeometry(1,12,9),color,x,h,y,parent);
    o.scale.set(a,b,c); return o;
  };
  const red=0x96362a, gold=0xd7a74f, jade=0x346850, wood=0x71412a;
  function sign(text,x,h,y,angle=0) {
    const canvas=document.createElement("canvas"); canvas.width=512; canvas.height=128;
    const ctx=canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle="#623326"; ctx.fillRect(0,0,512,128);
    ctx.strokeStyle="#d8ac58"; ctx.lineWidth=6; ctx.strokeRect(6,6,500,116);
    ctx.fillStyle="#ffe6a7"; ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.font='bold 66px "PingFang SC", "Noto Sans CJK SC", sans-serif'; ctx.fillText(text,256,68,470);
    const texture=new T.CanvasTexture(canvas); texture.colorSpace=T.SRGBColorSpace;
    const plaque=new T.Mesh(new T.PlaneGeometry(2.5,0.625),new T.MeshStandardMaterial({map:texture,side:T.DoubleSide}));
    plaque.position.set(x,h,-y); plaque.rotation.y=angle; root.add(plaque);
  }
  // Opera pavilion, facing the central walkway.
  for (const x of [-4.8,4.8]) {
    mesh(new T.CylinderGeometry(.18,.22,3.7,12),red,x,2,16.1);
    orb(x,.22,16.1,.32,.22,.32,gold);
  }
  box(0,3.75,16.1,10.3,.32,.3,red);
  sign("川剧 · 迎春台",0,3.65,15.92);
  for (let i=0;i<12;i++) {
    const x=-4.8+i*9.6/11;
    const rise=.38*Math.pow(Math.abs(x)/4.8,5);
    box(x,4.02+rise,17.2,.86,.16,3.25,jade);
    box(x,4.14+rise,15.61,.86,.1,.12,gold);
  }
  for (const x of [-4,-2.8,2.8,4]) {
    box(x,3.47,15.95,.025,.45,.025,wood);
    orb(x,3.09,15.95,.22,.3,.22,red);
    box(x,2.79,15.95,.13,.1,.13,gold);
  }
  // Bamboo is placed beyond the viewing rail, away from the walking lane.
  for (let i=0;i<32;i++) {
    const x=6.1+(i%8)*1.55+Math.sin(i*2.3)*.3;
    const y=6.2+Math.floor(i/8)*2.5+Math.cos(i*1.7)*.35;
    const h=3.1+(i%5)*.43;
    mesh(new T.CylinderGeometry(.055,.085,h,7),i%2?0x638a47:0x779950,x,h/2,y);
    for (let j=1;j<4;j++) {
      mesh(new T.CylinderGeometry(.09,.09,.04,7),0xa0ad65,x,h*j/4,y);
    }
    for (let j=0;j<3;j++) {
      const leaf=orb(x+Math.sin(i+j*2)*.38,h-.28-j*.3,y+Math.cos(i+j*2)*.35,.48,.09,.19,0x547d40);
      leaf.rotation.z=Math.sin(i+j)*.7;
    }
  }
  sign("熊猫静观",5.2,2.3,4.72);
  // Brass inlays mark the central route.
  for (let y=-19;y<=11;y+=2) for (const x of [-1.85,1.85]) {
    box(x,.035,y,.17,.025,.17,gold).rotation.y=Math.PI/4;
  }
  // Batch stationary meshes by material for mobile rendering.
  const batches = new Map();
  for (const child of [...root.children]) {
    if (!child.isMesh || child.material.map) continue;
    child.updateMatrix();
    const geometry = child.geometry.clone().applyMatrix4(child.matrix);
    if (!batches.has(child.material)) batches.set(child.material, []);
    batches.get(child.material).push(geometry);
    root.remove(child); child.geometry.dispose();
  }
  for (const [mat, geometries] of batches) {
    const merged = mergeGeometries(geometries);
    geometries.forEach(g => g.dispose());
    const obj = new T.Mesh(merged, mat);
    obj.castShadow = obj.receiveShadow = true;
    root.add(obj);
  }
  const lamps = [-3.5,3.5].map(x => {
    const light = new T.PointLight(0xffaa55, 1, 9);
    light.position.set(x, 3, -15.9); root.add(light); return light;
  });
  const updates=[];
  const stalls=[[-11.3,-17,"望江茶席"],[-11.3,-8,"喜神年笺"],[-11.3,1,"蓉城年饭"],[-11.3,10,"望江飞花令"],[4.35,3.7,null]];
  for (const [x,y,label] of stalls) {
    if (label) sign(label,x-.35,2.75,y,Math.PI/2);
    const npc=new T.Group(); root.add(npc);
    npc.position.set(x,0,-y);
    orb(0,1.02,0,.24,.43,.19,jade,npc);
    orb(0,1.56,0,.18,.22,.17,0xdba47c,npc);
    orb(0,1.75,0,.23,.09,.21,wood,npc);
    for (const side of [-1,1]) {
      orb(side*.11,.41,0,.09,.39,.1,wood,npc);
      orb(side*.23,1.02,0,.095,.33,.11,jade,npc);
    }
    const facing = label ? Math.PI/2 : -Math.PI/3;
    npc.rotation.y=facing;
    updates.push(t => { npc.rotation.y=facing+Math.sin(t*.8+y)*.12; });
  }
  return { updates, setNight: night => lamps.forEach(l => { l.intensity = night ? 12 : 1; }) };
}
