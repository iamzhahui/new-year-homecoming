"use client";
import { useEffect, useRef } from "react";
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HANGZHOU_ASSETS, HANGZHOU_ASSET_VERSION } from "./hangzhou-scenes.mjs";

export const PALETTES = [
  ["#a2b6c0", "#d1cabb", "#e9d2b2", "#374e55", 1.65, 1.1, [-30,45,26]],
  ["#2585e2", "#c1e8ff", "#fff1ca", "#208497", 2.68, 1.76, [-25,58,26]],
  ["#635f72", "#d3a581", "#ffc188", "#3a424f", 1.9, .91, [-50,20,-30]],
  ["#263953", "#516378", "#c9daee", "#394c61", 1.22, 1.06, [25,35,-45]],
];
export function sky(scene, top, horizon, phase, place) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { sunny:{value:+(phase===1)}, top: { value: new T.Color(top) }, horizon: { value: new T.Color(horizon) }, dusk:{value:phase===2?1:0}, night:{value:phase===3?1:0}, moon:{value:phase===3&&place==="autumn-moon"?1:0} },
    vertexShader: "varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v; uniform vec3 top;uniform vec3 horizon;uniform float dusk;uniform float night;uniform float moon;uniform float sunny;
      float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
      float noise2(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      void main(){
        vec3 d=normalize(v);float g=clamp(d.y*2.1,0.,1.);
        vec3 tint=mix(horizon,top,pow(g,.68));
        float glow=pow(max(dot(d,normalize(vec3(-.55,.105,-1.))),0.),18.);
        tint+=vec3(.25,.123,.045)*glow*(.28+dusk*.66)*(1.-night);
        vec2 uv=d.xz/max(.14,d.y+.37)*2.5;uv=vec2(uv.x*.73,uv.y*2.1);
        float bands=.49*noise2(uv)+.30*noise2(uv*2.29+1.1)+.14*noise2(uv*5.68-.9)+.07*noise2(uv*11.3);
        float cloud=smoothstep(.44+sunny*.15,.72+sunny*.045,bands)*smoothstep(.04,.26,d.y)*(1.-smoothstep(.60,.97,d.y));
        tint+=sunny*vec3(1.,.92,.64)*pow(max(0.,dot(d,normalize(vec3(.27,.63,.43)))),180.);tint=mix(tint,mix(horizon*1.15,vec3(.078,.105,.149),night),cloud*(.88-night*.49));
        vec3 moonDirection=normalize(vec3(-.50,.145,-.83));
        float mr=length(d-moonDirection);
        float disk=1.-smoothstep(.010,.012,mr);
        float maria=.12*noise2(d.xz*520.);
        tint+=moon*vec3(.95,.93,.77)*(disk*(.85-maria)+.075*exp(-mr*25.))*(1.-cloud*.54);
        gl_FragColor=vec4(tint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  });
  const dome = new T.Mesh(new T.SphereGeometry(620,24,16),m);
  dome.renderOrder = -9; scene.add(dome);
  return dome;
}
export function lake(scene, phase, reflections) {
  const p = PALETTES[phase];
  const shader = {
    uniforms: {
      color:{value:null}, tDiffuse:{value:null}, textureMatrix:{value:new T.Matrix4()}, tm:{value:0},
      base:{value:new T.Color(p[3])}, horizon:{value:new T.Color(p[1])}, gloss:{value:new T.Color(p[2])}
    },
    vertexShader: `uniform mat4 textureMatrix;varying vec3 vWorld;varying vec4 reflected;
    void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;reflected=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
    fragmentShader: `uniform float tm;uniform vec3 base;uniform vec3 horizon;uniform vec3 gloss;uniform sampler2D tDiffuse;
      varying vec3 vWorld;varying vec4 reflected;
      void main(){vec2 x=vWorld.xz;vec3 v=normalize(cameraPosition-vWorld);
      float slow=sin(x.x*.29-x.y*.12+tm*.26)+sin(x.x*.11+x.y*.47-tm*.22)*.58;
      float distanceToView=length(cameraPosition-vWorld);
      float fine=1.-smoothstep(22.,145.,distanceToView);
      float a=sin(1.8*x.x+2.1*x.y-tm*.55+slow*2.0);
      float b=sin(-5.9*x.x+1.6*x.y-tm*.84+slow*1.35)*fine;
      float c=sin(x.x*.34+x.y*.66-tm*.21+slow*.65);
      vec3 n=normalize(vec3(a*.034+b*.017,1.,c*.063+b*.02));
      float f=pow(1.-clamp(dot(v,n),0.,1.),4.0);
      float r=pow(max(0.,dot(reflect(-normalize(vec3(-.45,.25,.43)),n),v)),55.);
      vec3 q=mix(base*(.98+a*.028+b*.028+c*.015),horizon,.14+f*.53)+gloss*r*.19;
      ${reflections ? "vec2 uv=reflected.xy/reflected.w; uv+=vec2(a+b*.32,b+c)*.0018; vec3 mirror=texture2D(tDiffuse,clamp(uv,.004,.996)).rgb; q=mix(q,mirror,.25+f*.30);" : ""}
      q=mix(q,horizon,smoothstep(160.,590.,length(cameraPosition-vWorld))*.63);
      gl_FragColor=vec4(q,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  };
  const geometry=new T.PlaneGeometry(1550,1550);
  const o=reflections ? new Reflector(geometry,{textureWidth:384,textureHeight:384,multisample:0,clipBias:.002,shader})
    : new T.Mesh(geometry,new T.ShaderMaterial(shader));
  o.rotation.x=-Math.PI/2; o.position.y=-.035; scene.add(o);
  return o;
}
function boat(scene){
  const g=new T.Group(), wood=new T.MeshStandardMaterial({color:0x61412c,roughness:.78});
  const hull=new T.Shape();
  hull.moveTo(0,2.2);hull.bezierCurveTo(.58,1.55,.78,.05,.76,-1.1);hull.quadraticCurveTo(.52,-1.94,0,-2.12);
  hull.quadraticCurveTo(-.52,-1.94,-.76,-1.1);hull.bezierCurveTo(-.78,.05,-.58,1.55,0,2.2);
  const bottom=new T.Mesh(new T.ExtrudeGeometry(hull,{depth:.24,bevelEnabled:true,bevelThickness:.07,bevelSize:.07,bevelSegments:2,steps:1,curveSegments:16}),wood);
  bottom.rotation.x=-Math.PI/2;bottom.position.y=.13;bottom.receiveShadow=true;g.add(bottom);
  const lip=new T.MeshStandardMaterial({color:0x322420,roughness:.75});
  hull.getPoints(38).slice(1).forEach((p,i,a)=>{
    const prev=i?a[i-1]:hull.getPoints(38)[0], v0=new T.Vector3(prev.x,.43,-prev.y), v1=new T.Vector3(p.x,.43,-p.y),dv=v1.clone().sub(v0);
    if(dv.length()<.028)return;
    const obj=new T.Mesh(new T.BoxGeometry(.072,.084,dv.length()+.02),lip);
    obj.position.copy(v0).lerp(v1,.5);obj.rotation.y=Math.atan2(dv.x,dv.z);g.add(obj);
  });
  for(const z of [-.42,.68]){
    const seat=new T.Mesh(new T.BoxGeometry(1.20,.08,.27),wood);seat.position.set(0,.49,z);g.add(seat);
  }
  const oar=new T.Mesh(new T.CylinderGeometry(.022,.029,2.3,8),wood);
  oar.rotation.z=1.12;oar.position.set(.78,.47,.12);g.add(oar);
  const lampGroup=new T.Group();lampGroup.position.set(-.50,1.03,-1.19);g.add(lampGroup);
  const mast=new T.Mesh(new T.CylinderGeometry(.025,.028,.65,8),lip);mast.position.y=-.3;lampGroup.add(mast);
  const lamp=new T.Mesh(new T.SphereGeometry(.16,12,8),new T.MeshStandardMaterial({color:0xe46126,emissive:0xfeb049,emissiveIntensity:1.1,roughness:.55}));
  lamp.scale.set(1,1.18,1);lamp.position.y=.03;lampGroup.add(lamp);
  const glow=new T.PointLight(0xffb15e,5.5,4,1.2);glow.position.y=.12;lampGroup.add(glow);
  g.position.set(-3,.03,78);scene.add(g);
  return {g,lampGroup,oar};
}
function disposeTree(object) {
  const textures = new Set(), geometries = new Set(), materials = new Set();
  object.traverse(o=>{
    if (o.geometry) geometries.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) {
      materials.add(m);
      Object.values(m).forEach(v => { if (v?.isTexture) textures.add(v); });
    }
  });
  textures.forEach(x=>x.dispose()); geometries.forEach(x=>x.dispose()); materials.forEach(x=>x.dispose());
}
export default function HangzhouView({ id, phase, adjustment, still = false, onStatus, captureRef }) {
  const dragon=Boolean(adjustment?.dragon);
  const node = useRef(null), view = useRef(adjustment), notify = useRef(onStatus);
  view.current = adjustment; notify.current = onStatus;
  useEffect(()=>{
    const canvasHost=node.current, config=HANGZHOU_ASSETS[id];
    if (!canvasHost || !config) return;
    let cancelled=false, frame=0, renderer, scene, water, ro, vessel, dragonMesh, willowLantern, assetsReady=false, dragonReady=!dragon, shown=false;
    const koi=[];
    const set=(s)=>{ if(!cancelled) notify.current?.(s); };
    set("loading");
    try {
      renderer = new T.WebGLRenderer({antialias:true, alpha:false, powerPreference:"low-power"});
    } catch { set("unavailable");return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.5));
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.06;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden","true");
    canvasHost.appendChild(renderer.domElement);
    scene=new T.Scene();
    const lighting=phase ?? config.phase;
    const p=PALETTES[lighting];
    scene.background=new T.Color(p[1]);scene.fog=new T.FogExp2(p[1],id==="twin-peaks"?.0017:.005);
    const camera=new T.PerspectiveCamera(52,1,.08,780);
    const eye=new T.Vector3(...config.eye), target=new T.Vector3(...config.target);
    camera.position.copy(eye); camera.lookAt(target);
    const dome=sky(scene,p[0],p[1],phase ?? config.phase,id);
    if (config.water) water=lake(scene,phase ?? config.phase,id==="three-pools"||id==="autumn-moon");
    if (id==="three-pools"&&!dragon) vessel=boat(scene);
    if(id==="willow-shore"){
      willowLantern=new T.Group();
      const silk=new T.MeshStandardMaterial({color:0xac3524,emissive:0xff5a21,emissiveIntensity:1.02,roughness:.48});
      const brass=new T.MeshStandardMaterial({color:0xa47239,metalness:.45,roughness:.47});
      const paper=new T.MeshStandardMaterial({color:0xf5cf9b,roughness:.86});
      let globe=new T.Mesh(new T.SphereGeometry(.36,20,14),silk);globe.scale.set(1,1.26,1);willowLantern.add(globe);
      for(const y of [-.43,.43]){const band=new T.Mesh(new T.CylinderGeometry(.17,.17,.063,16),brass);band.position.y=y;willowLantern.add(band);}
      const tag=new T.Mesh(new T.BoxGeometry(.20,.29,.028),paper);tag.position.set(.025,-.69,.04);willowLantern.add(tag);
      willowLantern.visible=false;scene.add(willowLantern);
    }
    scene.add(new T.HemisphereLight(p[0],p[3],p[5]));
    const sun = new T.DirectionalLight(p[2],p[4]);
    sun.position.set(...p[6]); sun.castShadow=id!=="twin-peaks";
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:.5,far:190});
    sun.shadow.bias=-.0005; sun.shadow.normalBias=.085; scene.add(sun);
    if(lighting>=2){
      const fill=new T.DirectionalLight(lighting===3?"#a1c0e1":"#eed0b7",lighting===3?.62:.60);
      fill.position.copy(eye).multiplyScalar(1.1);fill.position.y+=6;scene.add(fill);
      if(id==="autumn-moon"){
        const warm=new T.PointLight(0xffb05d,45,15,2);
        warm.position.set(-.3,5.7,3.65);scene.add(warm);
      }
    }
    new GLTFLoader().load(config.path+"?v="+HANGZHOU_ASSET_VERSION, gltf=>{
      if(cancelled) { disposeTree(gltf.scene); return; }
      gltf.scene.traverse(o=>{
        if(o.isMesh){
          o.castShadow=true;o.receiveShadow=true;
          if(lighting>=2 && id==="autumn-moon"){
            const mats=Array.isArray(o.material)?o.material:[o.material];
            for(const m of mats)if(m.emissive && m.name==="window"){
              m.emissive.setHex(0xc57b39);
              m.emissiveIntensity=lighting===3?.38:.16;
            }
          }
        }
        if(id==="fish-harbor" && /^web koi-/.test(o.name))koi.push({object:o,base:o.position.clone()});
      });
      scene.add(gltf.scene);assetsReady=true;
    },undefined,()=>set("unavailable"));
    if(dragon){
      new GLTFLoader().load("/hangzhou/three-pools/dragon-boat.glb?v="+HANGZHOU_ASSET_VERSION,gltf=>{
        if(cancelled){disposeTree(gltf.scene);return;}
        dragonMesh=gltf.scene;
        dragonMesh.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
        dragonMesh.position.set(3,.06,64);scene.add(dragonMesh);dragonReady=true;
      },undefined,()=>set("unavailable"));
    }
    const resize=()=>{
      const w=Math.max(1,canvasHost.clientWidth), h=Math.max(1,canvasHost.clientHeight);
      renderer.setSize(w,h,false); camera.aspect=w/h;
      camera.fov=w<h?(id==="twin-peaks"?94:61):(id==="twin-peaks"?59:52);camera.updateProjectionMatrix();
    };
    ro=new ResizeObserver(resize);ro.observe(canvasHost);resize();
    const moved=new T.Vector3(), look=new T.Vector3();
    const start=performance.now();
    function loop(ms) {
      if(cancelled)return;
      const v=view.current || {};
      const angle=Math.max(-.37,Math.min(.37,Number(v.yaw)||0));
      const travel=Math.max(0,Math.min(.42,Number(v.travel)||0));
      const zoom=Math.max(0,Math.min(.24,Number(v.zoom)||0));
      moved.copy(eye).sub(target);
      const aspectPad = camera.aspect<.78 ? (id==="three-pools" ? 1.13 : id==="leifeng" ? 1.16 : id==="twin-peaks" ? 1.01 : 1.06) : 1;
      moved.applyAxisAngle(new T.Vector3(0,1,0),id==="three-pools"?angle*.42:angle).multiplyScalar((1-travel-zoom)*aspectPad);
      moved.add(target);
      camera.position.lerp(moved,still?1:.13);
      look.copy(target);
      if (id==="broken-bridge" && v.walk) {
        const dest = v.walk>=2 ? [0,3.45,1.6] : [3.0,3.22,1.9];
        camera.position.lerp(new T.Vector3(...dest),.35);
        look.set(-5,1.7,v.lens===1?4.3:-.8);
      } else if (id==="su-causeway" && v.walk) {
        camera.position.lerp(new T.Vector3(1.2,4.8,v.walk>=2?31:46),.28);
        look.set(0,2.1,v.walk>=2?9:28);
      }
      if (vessel) {
        const stroke = Math.max(0,Math.min(3,Number(v.strokes)||0));
        vessel.g.position.x += (camera.position.x*.64-vessel.g.position.x)*.11;
        vessel.g.position.z += (camera.position.z-8-vessel.g.position.z)*.12;
        vessel.g.position.y = .02 + (still?0:Math.sin(ms*.0015)*.050);
        vessel.g.rotation.z = still?0:Math.sin(ms*.0013)*.016;
        vessel.lampGroup.visible=Boolean(v.lamp);
        vessel.oar.rotation.y = still?0:Math.sin(ms*.005+stroke)*.20;
      }
      if(willowLantern){
        willowLantern.visible=Boolean(v.walk);
        if(v.walk){
          const x=v.side==="left"?9.6:18.6;
          willowLantern.position.set(x,1.73,-2.70);
          willowLantern.rotation.z=still?0:Math.sin(ms*.0024)*.074;
          camera.position.lerp(new T.Vector3(x+4.5,3.24,3.8),.21);
          look.set(x,1.52,-2.70);
        }
      }
      if(dragonMesh){
        const step=Math.max(0,Math.min(3,v.dragonLeg||0));
        const [x,z,yaw]=[[5,61,-1.18],[21,44,-.67],[19,25,1.84],[-3,41,2.62]][step];
        const k=still?1:.042;
        dragonMesh.position.x+=(x-dragonMesh.position.x)*k;
        dragonMesh.position.z+=(z-dragonMesh.position.z)*k;
        dragonMesh.position.y=.05+(still?0:Math.sin(ms*.00185)*.031);
        dragonMesh.rotation.y+=Math.atan2(Math.sin(yaw-dragonMesh.rotation.y),Math.cos(yaw-dragonMesh.rotation.y))*k;
        dragonMesh.rotation.z=still?0:Math.sin(ms*.0013)*.012;
        camera.position.lerp(new T.Vector3(x*.72,8.2, z+27),.27);
        look.set(x*.90,1.75,z-17);
      }
      if (id==="twin-peaks") scene.fog.density += ((v.fog?.0038:.0013)-scene.fog.density)*.1;
      if (!still) koi.forEach(({object,base},i)=>{
        object.position.x=base.x+Math.sin(ms*.00082+i*1.9)*.42;
        object.position.z=base.z+Math.cos(ms*.00070+i*1.3)*.55;
      });
      camera.lookAt(look);
      dome.position.copy(camera.position);
      if(water)water.material.uniforms.tm.value=still?0:(ms-start)/1000;
      try {renderer.render(scene,camera);} catch (error) {console.error("West Lake render",id,error);set("unavailable");return;}
      if(assetsReady&&dragonReady&&!shown){shown=true;set("ready");}
      frame=requestAnimationFrame(loop);
    }
    frame=requestAnimationFrame(loop);
    if(captureRef)captureRef.current=()=>{
      try{
        renderer.render(scene,camera);
        return renderer.domElement.toDataURL("image/jpeg",.88);
      }catch{return "";}
    };
    return () => {
      if(captureRef)captureRef.current=null;
      cancelled=true;cancelAnimationFrame(frame);ro?.disconnect();disposeTree(scene);
      water?.dispose?.();renderer.dispose();renderer.domElement.remove();
    };
  },[id,phase,still,dragon]);
  return <div ref={node} className="hz-scene-view" />;
}
