import { lanternModels } from "../../station-ui/lantern-models.mjs";
import { chimes, spirits } from "./spirits.mjs";
import { nightSky, paperFirework } from "./night.mjs";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { outfit } from "./materials.mjs";
import { winter } from "./weather.mjs";
import { people } from "./figures.mjs";
import { frostPhoto } from "./frost.mjs";
import { props, handLamp } from "./props.mjs";
import { clamp } from "./paths.mjs";

// Seed the loop before applying its frame limit, including after tab changes.
export function frameDelta(now,last,low) {
  if (!last) return .016;
  const dt=clamp((now-last)/1000,0,.1);
  return dt < (low ? .032 : .014) ? 0 : dt;
}

async function asset(path,signal) {
  const value=await fetch("/places/harbin/"+path,{signal});
  if (!value.ok) throw Error("Missing Harbin asset: "+path);
  return value;
}

function release(scene) {
  const geometries=new Set(), materials=new Set();
  scene.traverse(obj=>{
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) for (const m of [obj.material].flat()) materials.add(m);
    if (obj.isInstancedMesh) obj.dispose();
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) {
    m.map?.dispose();
    m.dispose();
  }
}

export async function loadPark(signal) {
  const [plan,model]=await Promise.all([
    asset("park.json",signal).then(v=>v.json()),
    asset("ice-park.bin",signal).then(async response=>{
      const stream=response.body.pipeThrough(new DecompressionStream("gzip"));
      const bytes=await new Response(stream).arrayBuffer();
      return (await new GLTFLoader().parseAsync(bytes,"/places/harbin/")).scene;
    }),
  ]);
  if (signal.aborted) {
    release(model);
    signal.throwIfAborted();
  }
  return {model,plan};
}

export function initView(canvas,{model,plan},signal,game) {
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:!game.options.low,
    powerPreference:"high-performance",preserveDrawingBuffer:false});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(58,1,.065,420);
  scene.add(model);
  const ice=outfit(model,scene,renderer,plan);
  const season=winter(scene,plan);
  let grip;
  const shells=nightSky(scene,game.audio.firework), personal=paperFirework(scene,game.audio.firework), motes=spirits(scene,camera), ring=chimes(camera);
  const crowd=people(scene,plan);
  const layer=new T.Scene(), hold=handLamp(layer);
  const animate=props(scene,camera,plan,crowd.cast);
  const spray=frostPhoto(scene,crowd.cast);
  const trailLights=lanternModels(scene,"harbin",{plan},game.options.low);
  const [cx,cy,h,r,a]=plan.wheel;
  const rim=model.getObjectByName("CrystalWheel"), base=model.getObjectByName("WheelBase");
  const axis=new T.Vector3(Math.sin(a),0,Math.cos(a));
  const support=new T.Group();
  support.position.set(cx,h,-cy);
  support.rotation.y=a;
  scene.add(support);
  const gondolas=[];
  function cabs(geometry, color, dy) {
    const car=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color,
      metalness:.3,roughness:.32,emissive:color,emissiveIntensity:.35}),48);
    support.add(car);
    gondolas.push([car,dy]);
  }
  cabs(new T.CylinderGeometry(.85,.78,1.23,8),0x214f88,-.27);
  cabs(new T.CylinderGeometry(.82,.91,.23,8),0xe4faff,.42);
  cabs(new T.CylinderGeometry(.85,.61,.49,8),0xd94135,-1.12);
  cabs(new T.CylinderGeometry(.86,.86,.083,8),0xffde8a,-.838);
  const matrix=new T.Matrix4();
  function rotate(angle) {
    rim.quaternion.setFromAxisAngle(axis,angle);
    for (let i=0;i<48;i++) {
      const theta=angle+Math.PI*2*i/48;
      for (const [mesh,dy] of gondolas) {
        mesh.setMatrixAt(i,matrix.makeTranslation(Math.cos(theta)*r,Math.sin(theta)*r+dy,0));
      }
    }
    for (const [mesh] of gondolas) {
      mesh.instanceMatrix.needsUpdate=true;
      mesh.frustumCulled=false;
    }
  }
  let width=0,height=0,last=0,elapsed=0,pixelRatio=0;
  function resize(print=false) {
    const portrait=canvas.clientWidth<canvas.clientHeight;
    const w=print?(portrait?1050:1260):canvas.clientWidth, h=print?(portrait?1313:840):canvas.clientHeight;
    const ratio=print ? 1 : Math.min(devicePixelRatio || 1,game.options.low?1.35:1.7,
      Math.sqrt((game.options.low?860000:1980000)/Math.max(1,w*h)));
    if (!w || !h || (w===width && h===height && ratio===pixelRatio)) return;
    width=w;height=h;pixelRatio=ratio;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
  }
  function draw(dt,clean=false,print=false) {
    resize(print);
    const {eye,look,fov,lights,angle,stride,moving} = game.frame(dt,elapsed,camera.aspect);
    // Move the optical centre away from the controls in short windows.
    // The album uses the full lens, without the control-safe inset.
    const s=game.round;
    const wide=width>height && height<=575;
    const side=wide && ["slide","waltz","frost","wheel","finale"].includes(s?.id);
    const shiftX=!clean && side ? Math.min(.25,202/width) : 0;
    const offset=({frost:.084,slide:.1,waltz:.118,house:.092,river:.071,top:.08,stage:.02,fish:.061,gift:.03})[s?.id]||0;
    const shiftY=!clean && !wide ? offset*Math.min(1,730/height) : 0;
    const lens=fov+(!clean && side ? 7 : 0);
    const dx=Math.round(width*shiftX),dy=Math.round(height*shiftY);
    const frame=camera.view;
    if (lens!==camera.fov || frame?.offsetX!==dx || frame?.offsetY!==dy ||
        frame?.fullWidth!==width || frame?.fullHeight!==height) {
      camera.fov=lens;
      camera.setViewOffset(width,height,dx,dy,width,height);
    }
    camera.position.set(eye[0],eye[2],-eye[1]);
    camera.lookAt(look[0],look[2],-look[1]);
    camera.updateMatrixWorld();
    const {horizon,day,warm,phase}=season.draw(camera,renderer,Date.now()+(game.options.clockOffset||0),elapsed,dt,game.options,s?.id==="finale",s?.id==="moon");
    ice.light(day,warm,horizon,eye,lights);
    trailLights(camera,game.options.still?0:elapsed,1-day,!s&&!clean);
    const aboard=s?.id==="wheel";
    rim.visible=support.visible=!aboard;
    if (base) base.visible=!aboard;
    if (!aboard) rotate(angle);
    crowd.paint(elapsed,eye,game.round,game.options.still,game.options.low,day,camera.aspect);
    shells(phase,elapsed,game.options,s?.id,canvas.height);
    personal(game.burst,elapsed,game.options.still,camera,canvas.height,day);
    animate(game,elapsed,clean,eye);
    motes(game,elapsed,eye,clean);
    ring(s,game.options.still);
    spray(s,camera,renderer,game.options.low);
    camera.visible=false;
    ice.reflect(camera,elapsed, game.options.low);
    camera.visible=true;
    renderer.render(scene,camera);
    if (!clean && (s?.id==="gate" || (!s && lights.held))) {
      grip=hold(renderer,camera.aspect,game,elapsed,stride,moving);
    }
  }
  function loop(now) {
    if (document.hidden || !canvas.clientWidth || !canvas.clientHeight) {last=0;return;}
    if (game.paused && now-last<500 && width===canvas.clientWidth && height===canvas.clientHeight) return;
    const dt=frameDelta(now,last,game.options.low);
    if (!dt) return;
    if (!game.paused) elapsed+=dt;
    last=now;
    draw(dt);
  }
  signal.addEventListener("abort",()=>{
    renderer.setAnimationLoop(null);
    game.dispose();
    ice.dispose();
    season.dispose();
    release(layer);
    release(scene);
    renderer.dispose();
  },{once:true});
  draw(0);
  renderer.setAnimationLoop(loop);
  function photo(frame) {
    draw(0,true,!!frame);
    const out=document.createElement("canvas");
    const k=frame?1:Math.min(1,1080/Math.max(canvas.width,canvas.height));
    out.width=Math.round(k*canvas.width);
    out.height=Math.round(k*canvas.height);
    out.getContext("2d").drawImage(canvas,0,0,out.width,out.height);
    if (frame) {draw(0);return frame(out);}
    return out.toDataURL("image/jpeg",.86);
  }
  const ray=new T.Raycaster();
  function point(x,y) {
    const b=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((x-b.left)/b.width*2-1,1-2*(y-b.top)/b.height),camera);
    if (game.near && crowd.tapped(ray,game.near)) {
      game.begin(game.near);
      return true;
    }
    const v=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
    if (!v || v.distanceTo(camera.position)>65) return false;
    return game.pointAt([v.x,-v.z]);
  }
  // Locations are in the same local east, north, height frame as the park.
  function project([x,y,z]){
    const clip=new T.Vector3(x,z,-y).project(camera);
    const b=canvas.getBoundingClientRect();
    return {x:b.left+(1+clip.x)*b.width/2,y:b.top+(1-clip.y)*b.height/2,
      visible:Math.abs(clip.z)<=1 && Math.abs(clip.x)<=1 && Math.abs(clip.y)<=1};
  }
  function onGrip(x,y,w,h) {
    if(!grip || game.round || !game.book.done.includes("gate"))return false;
    const radius=Math.max(29,grip.scale*h*.16);
    return Math.hypot(x-grip.x*w,y-grip.y*h)<radius;
  }
  return {camera,draw,point,photo,project,onGrip};
}
