import * as T from "three";
import { makePlant,makeScroll } from "./objects.mjs";
import { fittedWindows } from "./windows.mjs";
import { clay,softDisc } from "./clay.mjs";
import { TRAIL,distance } from "./navigation.mjs";

export function furnish(scene,zone,dispose) {
  const home=new T.Group();
  scene.add(home);
  const table = [
    ["left",-47.35,.89,2.88,.8],
    ["window",-47.35,.89,-2.88,.8],
    ["table",-46.35,.669,0,.535],
  ];
  let lastHome="",glass;
  function decorate(room){
    const key=JSON.stringify(room);
    if (key===lastHome)return;
    lastHome=key;
    dispose(home);
    home.clear();
    glass=room.glass?fittedWindows(home,room.glass):null;
    for(const [id,x,y,z,s] of table) {
      if(!room[id])continue;
      const p=makePlant(room[id],home);
      p.position.set(x,y,z);
      p.rotation.y=Math.PI/2;
      p.scale.setScalar(s);
    }
    if (room.paper) {
      const hanging=makeScroll(home,room.paper);
      hanging.position.set(-48.32,2.31,0);
      hanging.scale.set(.94,.78,1);
      for(const side of [-1,1]){
        const strip=makeScroll(home,room.paper);
        strip.position.set(-39.66,1.89,side*2.91);
        strip.scale.setScalar(.78);
      }
    }
    if (room.fu) {
      const print=makeScroll(home,null,true);
      print.position.set(-48.31,room.paper?3.54:2.53,0);
      if(room.paper)print.scale.setScalar(.76);
    }
  }
  const slips=TRAIL.map(({pos},i)=>{
    const f=clay();
    const c=[0xff8f7f,0xffb124,0xe3391d][i];
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4;
      f.ball(c,[Math.cos(a)*.173,Math.sin(a)*.173,0],[.166,.117,.056],[0,0,a]);
    }
    f.ball(0xffdc85,[0,0,0],.095);
    f.tube(0xffc275,[0,-.3,0],[0,-.52,0],.031,.062);
    const flower=f.mesh(scene,[pos[0],1.11,-pos[1]]);
    flower.material.emissive.setHex(0x582205);
    flower.visible=false;
    return flower;
  });
  const arrows=new T.InstancedMesh(new T.ConeGeometry(.104,.27,4),
    new T.MeshBasicMaterial({color:0xffcc67,transparent:true,opacity:.94}),90);
  arrows.count=0;
  arrows.frustumCulled=false;
  scene.add(arrows);
  function guide(path){
    const dummy=new T.Object3D();
    arrows.count=0;
    for(let j=1;j<path.length;j++) {
      const a=path[j-1], b=path[j];
      const length=distance(a,b);
      const dir=new T.Vector3(b[0]-a[0],0,a[1]-b[1]).normalize();
      dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);
      for(let d=.63;d<length && arrows.count<90;d+=1.23) {
        const x=a[0]+dir.x*d,y=a[1]-dir.z*d;
        dummy.position.set(x,x< -40 || Math.abs(y)>10?.175:.09,-y);
        dummy.updateMatrix();
        arrows.setMatrixAt(arrows.count++,dummy.matrix);
      }
    }
    arrows.instanceMatrix.needsUpdate=true;
  }

  // Group the soft contact shadows in one draw. Hold a little warmth on
  // paving under the lamps when there is no direct sunlight.
  const halo=softDisc(64,2.8);
  const bulbs=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({map:halo,color:0xff9d3d,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false}),zone.lights.length);
  const dummy=new T.Object3D();
  dummy.rotation.x=-Math.PI/2;
  zone.lights.forEach(([x,y],i)=>{
    dummy.position.set(x,x< -40||Math.abs(y)>11?.12:.025,-y);
    dummy.scale.set(6.14,5.6,1);dummy.updateMatrix();
    bulbs.setMatrixAt(i,dummy.matrix);
  });
  scene.add(bulbs);
  const spots=zone.blocks.filter(([l,b,r,t])=>r-l<=6 && t-b<=5.2);
  const ground=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:halo,color:0x311608,opacity:.41,transparent:true,depthWrite:false,
  }),spots.length);
  spots.forEach(([l,b,r,t],i)=>{
    const x=(l+r)/2,y=(t+b)/2;
    dummy.position.set(x,x< -40?.101:Math.abs(y)>11?.094:.022,-y);
    dummy.scale.set((r-l)*1.7+.97,(t-b)*1.7+.97,1);dummy.updateMatrix();
    ground.setMatrixAt(i,dummy.matrix);
  });
  scene.add(ground);

  const glowMap=softDisc(64,4);
  const glows=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
    color:0xff9d4c,transparent:true,size:2.16,map:glowMap,depthWrite:false,
    blending:T.AdditiveBlending,sizeAttenuation:true,
  }));
  const dots=[];
  for(const x of [-36,-25,-11,-3,4,11,35.35])
    for(let i=1;i<16;i+=3)dots.push(x,4.44-.89*Math.sin(Math.PI*i/16),8-i);
  for (const y of [-24,-17,-9,9,17,24])
    for(let i=1;i<16;i+=3)dots.push(-26+i,4.44-.89*Math.sin(Math.PI*i/16),-y);
  for (const s of [-1,1])for (const k of [-1,1])dots.push(17+.85*s,3.59,2.74*k,17+.76*s,3.19,5.33*k);
  glows.geometry.setAttribute("position",new T.Float32BufferAttribute(dots,3));
  scene.add(glows);
  function paint(game,room=game.home) {
    decorate(room);
    slips.forEach((o,i)=>{o.visible=game.trail&&!game.petals.includes(TRAIL[i].id);});
  }
  function tick(camera,glow,now,still){
    if(glass)glass.emissiveIntensity=.18+glow*.92;
    bulbs.material.opacity=.015+glow*.29;
    glows.material.opacity=.028+.42*glow;
    for(const [i,o] of slips.entries())if(o.visible){
      o.quaternion.copy(camera.quaternion);
      o.position.y=1.23+(still?0:Math.sin(now*.002+i)*.069);
    }
  }
  return {paint,guide,tick};
}

// Draw a turntable preview using the same context as the street. Readback
// is limited to a small craft panel and only occurs on user input.
export function turntable(renderer,dispose) {
  let last="", buffer, plant;
  const studio=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
  const light=new T.DirectionalLight(0xfff2d5,2.16);
  light.position.set(-3,5,4);
  studio.add(light,new T.HemisphereLight(0xfff9ea,0xe5bfa6,2.04));
  camera.position.set(0,1.38,4.26);
  camera.lookAt(0,.765,0);
  function show(canvas,item,angle){
    const key=JSON.stringify(item);
    if(last!==key) {
      if(plant){dispose(plant);plant.removeFromParent();}
      plant=makePlant(item,studio);last=key;
    }
    const n=420;
    if(!buffer){
      buffer=new T.WebGLRenderTarget(n,n,{samples:2,colorSpace:T.SRGBColorSpace});
      buffer.texture.colorSpace=T.SRGBColorSpace;
    }
    plant.rotation.y=angle;
    const clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
    renderer.setClearColor(0,0);
    renderer.setRenderTarget(buffer);
    const rows=new Uint8Array(n*n*4);
    try {
      renderer.render(studio,camera);
      renderer.readRenderTargetPixels(buffer,0,0,n,n,rows);
    } finally {
      renderer.setRenderTarget(null);
      renderer.setClearColor(clear,alpha);
    }
    const pixels=new Uint8ClampedArray(rows.length);
    for(let i=0;i<n;i++)pixels.set(rows.subarray(i*n*4,(i+1)*n*4),(n-i-1)*n*4);
    canvas.width=canvas.height=n;
    canvas.getContext("2d").putImageData(new ImageData(pixels,n,n),0,0);
  }
  return {show,dispose(){dispose(studio);buffer?.dispose();}};
}
