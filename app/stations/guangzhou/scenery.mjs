import {nightShells} from "../../station-ui/night-shells.mjs";
import { lanternModels } from "../../station-ui/lantern-models.mjs";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { furnish,turntable } from "./decor.mjs";
import { populate } from "./people.mjs";
import { daylight } from "./light.mjs";
import { eyeHeight, fieldOfView } from "./sights.mjs";

const root = "/places/guangzhou/";
const col = hex => new T.Color(hex);
const mix = (a,b,t) => col(a).lerp(col(b),t);
const up = new T.Vector3(0,1,0);

export function disposeTree(group) {
  const resources = new Set();
  group.traverse(o => {
    if (o.geometry) resources.add(o.geometry);
    if (o.isInstancedMesh) resources.add(o);
    if (o.shadow) resources.add(o.shadow);
    if (o.material) for (const mat of [o.material].flat()) {
      resources.add(mat);
      for (const key of ["map","normalMap","alphaMap","emissiveMap","roughnessMap"])
        if (mat[key]) resources.add(mat[key]);
    }
  });
  for (const resource of resources) resource.dispose();
}

async function loadStreets(response, signal, progress) {
  const size = Number(response.headers.get("content-length"));
  let loaded = 0;
  const stream = response.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      loaded += chunk.length;
      if (size) progress(.08+.64*loaded/size);
      controller.enqueue(chunk);
    },
  }));
  const bytes = await new Response(stream.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  signal.throwIfAborted();
  progress(.79);
  const {scene} = await new GLTFLoader().parseAsync(bytes, root);
  if (signal.aborted) {
    disposeTree(scene);
    signal.throwIfAborted();
  }
  return scene;
}

// A single seamless fibre/grit tile. Use world coordinates because the
// vertex-painted street kit does not need external textures or UV maps.
function gritMap() {
  const n=256, pixels = new Uint8Array(n*n*4);
  let seed = 2162;
  for(let i=0;i<n*n;i++){
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    const k = seed>>>24;
    pixels.set([k,k,k,255],4*i);
  }
  const texture=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

function finishStreet(streets) {
  const noise = gritMap(), lamps = new Map(), seen = new Set();
  streets.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    o.receiveShadow = true;
    o.castShadow = !/GlowSilk|Porcelain|Glass|Leaf/.test(m.name);
    if (seen.has(m)) return;
    seen.add(m);
    if (m.name.startsWith("Glow")) {
      lamps.set(m, {GlowRed:0xff3b0e,GlowSilk:0xffba5c,GlowPane:0xffab52}[m.name]);
      m.roughness = .65;
    }
    if (/Stone|Wood|Tile|Cloth/.test(m.name)) {
      m.onBeforeCompile = shader => {
        shader.uniforms.gzNoise = {value: noise};
        shader.vertexShader = "varying vec3 gzWorld;\n"+shader.vertexShader.replace(
          "#include <begin_vertex>","#include <begin_vertex>\ngzWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
        shader.fragmentShader = "varying vec3 gzWorld;\nuniform sampler2D gzNoise;\n" + shader.fragmentShader.replace(
          "#include <color_fragment>", `#include <color_fragment>
          vec2 grainUV = gzWorld.xz * vec2(.37,.28) + vec2(.05,.71) * gzWorld.y;
          float grain = texture2D(gzNoise,grainUV).r-.5;
          float fleck = texture2D(gzNoise,grainUV*.12).r-.5;
          diffuseColor.rgb *= 1. + grain*.19 + fleck*.105;
          `);
      };
    }
  });
  return {noise,lamps};
}

function skyDome(scene) {
  const sky = new T.Mesh(new T.SphereGeometry(119,32,18), new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, fog:false,
    uniforms:{horizon:{value:col(0xffe1bd)},zenith:{value:col(0x89c0e2)},sunPos:{value:up.clone()},strength:{value:0}},
    vertexShader:`varying vec3 line; void main() {
      line=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec3 line; uniform vec3 horizon,zenith,sunPos; uniform float strength;
      void main() {
        vec3 d=normalize(line);
        float s=max(0.,dot(d,sunPos));
        vec3 color=mix(horizon,zenith,pow(clamp(d.y*1.25,0.,1.),.69));
        color += vec3(1.,.74,.39)*(pow(s,22.)*.31+pow(s,160.)*.63+pow(s,700.)*1.5)*strength;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -5;
  scene.add(sky);
  return sky;
}

function illuminate(scene,zone,renderer,lamps,low,clock) {
  const sky = skyDome(scene);
  scene.fog = new T.FogExp2(0xffdfc5,.016);
  const sun = new T.DirectionalLight(0xffedbf,2.5);
  sun.target.position.set(-6,0,0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:2,far:152});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.037;
  sun.shadow.bias=-.00016;
  sun.shadow.radius=2;
  sun.shadow.autoUpdate=false;
  const hemi = new T.HemisphereLight(0xfff6ed,0xc79b81,1.7);
  const fill = new T.DirectionalLight(0xffdeb5,.76);
  fill.position.set(19,13,5);
  const bulbs = Array.from({length:low?2:4},()=>new T.PointLight(0xffab59,4,8,1.55));
  scene.add(sun,sun.target,hemi,fill,...bulbs);
  // Ring the gate with a soft front wash. These share the small pool of
  // nearest lights so distant stalls never pay for more dynamic lights.
  const points = zone.lights.map(([x,y,z])=>new T.Vector3(x,z,-y));
  points.push(new T.Vector3(20.15,6.62,0),new T.Vector3(28.74,3.19,-.89),
    new T.Vector3(31.92,3.21,.83),new T.Vector3(14.02,6.22,0));
  let lastTime=-1, replay, lighting;
  const last = new T.Vector3(Infinity,0,0);
  return function update(camera,phase,now) {
    sky.position.copy(camera.position);
    if (phase !== replay || lastTime < 0 || now-lastTime > 30000) {
      lastTime=now;
      replay=phase;
      lighting=daylight(clock(),replay);
      const {day,warmth,sun:dir,glow,morning}=lighting;
      const horizon = mix(0x536381,0xfff3dc,day).lerp(col(morning?0xffd2a9:0xffb485),warmth);
      const zenith = mix(0x0c2250,0x74b9e7,day).lerp(col(morning?0x9ecce5:0x8499c8),warmth);
      const uniforms=sky.material.uniforms;
      uniforms.horizon.value.copy(horizon);
      uniforms.zenith.value.copy(zenith);
      uniforms.sunPos.value.set(...dir).normalize();
      uniforms.strength.value=day;
      scene.fog.color.copy(horizon).lerp(zenith,.38);
      scene.fog.density=.014+warmth*.003+glow*.002;
      hemi.color.copy(mix(0xabbdf6,0xfffcf2,day));
      hemi.groundColor.copy(mix(0xbf898e,0xe6b68d,day));
      hemi.intensity=1.07+day*.88;
      fill.intensity=.36+day*.34+glow*.69;
      sun.color.copy(mix(0xaeccff,0xffebce,day).lerp(col(0xffa462),warmth));
      sun.intensity=.54+day*2.05+warmth*.84;
      sun.position.copy(day<.05 ? new T.Vector3(.45,.75,-.55).normalize() : uniforms.sunPos.value)
        .multiplyScalar(74).add(sun.target.position);
      sun.shadow.needsUpdate=true;
      for (const [material,c] of lamps) {
        material.emissive.setHex(c);
        material.emissiveIntensity=(material.name==="GlowRed"?.07:.03)+glow*(material.name==="GlowRed"?.39:material.name==="GlowSilk"?1.2:.81);
      }
      last.set(Infinity,0,0);
      renderer.shadowMap.needsUpdate=true;
    }
    if (camera.position.distanceToSquared(last)>.75) {
      last.copy(camera.position);
      points.sort((a,b)=>a.distanceToSquared(last)-b.distanceToSquared(last));
      bulbs.forEach((bulb,i)=>{
        const p=points[i];
        bulb.position.copy(p);
        bulb.intensity=.17+lighting.glow*(p.y>6?30:p.x>25?12.1:6.5);
      });
    }
    return lighting.glow;
  };
}

export async function makeScenery({firework,canvas,zone,nav,signal,progress,low,clock,loadModel}) {
  const renderer = new T.WebGLRenderer({
    canvas, alpha:false, antialias:!low, powerPreference:"high-performance",
  });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(61,1,.06,154);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  let noise,preview,disposed=false;
  function dispose() {
    if (disposed) return;
    disposed=true;
    noise?.dispose();
    preview?.dispose();
    disposeTree(scene);
    renderer.dispose();
  }
  signal.addEventListener("abort",dispose,{once:true});
  try {
    const streets = await loadModel(response=>loadStreets(response,signal,progress));
    scene.add(streets);
    const finish = finishStreet(streets);
    noise=finish.noise;
    const people=populate(scene,zone,low,nav);
    const decor=furnish(scene,zone,disposeTree);
    const trailLights=lanternModels(scene,"guangzhou",{zone,eyeHeight},low);
    const showShells=nightShells(scene,firework);
    preview=turntable(renderer,disposeTree);
    const lighting=illuminate(scene,zone,renderer,finish.lamps,low,clock);
    let width=0,height=0,ratio=0;
    function resize() {
      const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
      // Preserve small painted characters on a narrow screen. The same
      // absolute pixel budget still caps low detail and large displays.
      const r=Math.min(Math.max(window.devicePixelRatio,w<500?1.5:1),low?1.5:1.65,Math.sqrt((low?850000:2300000)/(w*h)));
      if(width===w && height===h && r===ratio)return;
      width=w; height=h; ratio=r;
      renderer.setPixelRatio(r);
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    }
    function draw({pos,yaw,pitch,view,phase,still},now,fixed=false) {
      if(!fixed)resize();
      const x=pos[0], y=pos[1], eye=eyeHeight(pos);
      const fov = view?.fov ?? fieldOfView(camera.aspect,pos);
      if (camera.fov!==fov) {
        camera.fov=fov;
        camera.updateProjectionMatrix();
      }
      if (view) {
        camera.position.set(...view.eye);
        camera.lookAt(...view.target);
      } else {
        camera.position.set(x,eye,-y);
        camera.rotation.set(pitch,-yaw,0,"YXZ");
      }
      const glow=lighting(camera,phase,now);
      decor.tick(glow,now,still);
      trailLights(camera,still?0:now*.001,glow,!view&&!fixed);
      showShells(camera,still?0:now*.001,glow,!view&&!fixed);
      people.tick(camera,view,now,still);
      renderer.render(scene,camera);
    }
    function stillShot(state,w=900,h=500) {
      renderer.setPixelRatio(1);
      renderer.setSize(w,h,false);
      camera.aspect=w/h;camera.updateProjectionMatrix();
      width=0;
      draw(state,performance.now(),true);
      const out=document.createElement("canvas");
      out.width=w;out.height=h;
      out.getContext("2d").drawImage(canvas,0,0);
      return out;
    }
    const ray = new T.Raycaster(), ground = new T.Plane(up,0);
    function floor(u,v) {
      ray.setFromCamera({x:2*u-1,y:1-2*v},camera);
      const hit=ray.ray.intersectPlane(ground,new T.Vector3());
      if (!hit || hit.distanceTo(camera.position)>28) return null;
      return [hit.x,-hit.z];
    }
    progress(.94);
    return {draw,scene,camera,floor,renderer,dispose,stillShot,companion:people.companion,
      personAt:(u,v)=>people.personAt(u,v,camera),
      dress:item=>people.dress(item,disposeTree),guide:decor.guide,
      turntable:preview.show,paint(game,room){decor.paint(game,room);people.paint(game);},
    };
  } catch(e) {
    dispose();
    throw e;
  }
}
