import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { water, distance, ice, PI, clamp } from "./plan.mjs";
import { phaseColors, sunlight, randomStream } from "./season.mjs";

export function texture(w,h,draw,srgb=true) {
  const canvas=document.createElement("canvas");
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext("2d");
  draw(ctx,w,h);
  const tex=new T.CanvasTexture(canvas);
  tex.anisotropy=4;
  if(srgb)tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

export function softSpot() {
  return texture(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,"#fff");g.addColorStop(.42,"#ffffff60");g.addColorStop(1,"#ffffff00");
    c.fillStyle=g;c.fillRect(0,0,96,96);
  });
}

function paving() {
  const rng=randomStream(329);
  const tex=texture(1024,1024,(c,w,h)=>{
    c.fillStyle="#797977";c.fillRect(0,0,w,h);
    for(let j=0;j<16;j++)for(let i=-1;i<8;i++) {
      const x=128*i+(j%2)*64, y=64*j;
      const k=155+Math.round(rng()*21);
      c.fillStyle="rgb("+k+","+(k+1)+","+(k+4)+")";
      c.beginPath();c.roundRect(x+1,y+1,126,62,2+rng()*3);c.fill();
      c.fillStyle="rgba(255,244,214,.39)";c.fillRect(x+5,y+1,116,1.7);
      c.fillStyle="rgba(56,48,43,.15)";c.fillRect(x+3,y+60,121,3);
      if(rng()<.22) {
        c.strokeStyle="rgba(41,32,28,.19)";c.lineWidth=1;
        c.beginPath();c.moveTo(x+36,y);c.lineTo(x+47,y+16);c.lineTo(x+40,y+22);
        c.lineTo(x+60,y+48);c.stroke();
      }
    }
    for(let i=0;i<1800;i++){
      const x=rng()*w, y=rng()*h, r=1+rng()*57;
      const m=c.createRadialGradient(x,y,0,x,y,r);
      m.addColorStop(0,i%3?"#5c525010":"#e9f9ff24");m.addColorStop(1,"#9ca0a400");
      c.fillStyle=m;c.fillRect(x-r,y-r,2*r,2*r);
    }
    const pixels=c.getImageData(0,0,w,h);
    for(let i=0;i<pixels.data.length;i+=4) {
      const n=(rng()-.5)*25;
      for(let j=0;j<3;j++)pixels.data[i+j]+=n;
    }
    c.putImageData(pixels,0,0);
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return tex;
}

function ground(scene) {
  const boundary=[[-189,-135],[172,-135],[172,142],[-189,142]];
  const pts=loop=>loop.map(([x,z])=>new T.Vector2(x,-z));
  const shape=new T.Shape(pts(boundary));
  shape.holes.push(new T.Path(pts(water)));
  const geom=new T.ShapeGeometry(shape);
  const uv=geom.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/8,uv.getY(i)/8);
  const map=paving();
  const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.022,roughness:.86});
  const road=new T.Mesh(geom,mat);
  road.rotation.x=-PI/2;road.receiveShadow=true;
  scene.add(road);
  return new T.ShapeGeometry(new T.Shape(pts(water)));
}


const noise=`
  float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
      mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
`;
const output=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

function sky(scene) {
  const material=new T.ShaderMaterial({
    uniforms:{ zenith:{value:new T.Color()}, mist:{value:new T.Color()},
      sunAt:{value:new T.Vector3()},night:{value:0},time:{value:0} },
    depthWrite:false, side:T.BackSide,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      uniform vec3 zenith,mist,sunAt;
      uniform float night,time;
      varying vec3 dir;
      ${noise}
      void main(){
        vec3 v=normalize(dir);
        float h=clamp(v.y,0.,1.);
        vec3 col=mix(mist,zenith,smoothstep(.0,.62,pow(h,.72)));
        float sun=max(0.,dot(v,sunAt));
        float stars=step(.9985,hash(floor(v.xy*642.)))*smoothstep(.08,.33,h);
        col+=stars*night*.38;
        col+=vec3(1.,.65,.32)*(pow(sun,16.)*.31+pow(sun,273.)*.57+smoothstep(.99935,.9996,sun)*2.)*(1.-night);
        vec2 uv=v.xz/(h+.14)*vec2(1.1,2.7)+time*.0015;
        float n=noise(uv)*.51+noise(uv*2.18)*.31+noise(uv*5.23)*.18;
        col=mix(col,mix(mist*1.12,vec3(.11,.14,.24),night),smoothstep(.52,.76,n)*smoothstep(0.,.14,h)*.69);
        gl_FragColor=vec4(col,1.);
        ${output}
      }`
  });
  const dome=new T.Mesh(new T.SphereGeometry(248,36,18),material);
  dome.renderOrder=-10;
  scene.add(dome);
  return dome;
}


function lake(scene,geo,low) {
  const shader={
    uniforms:{ color:{value:new T.Color()}, tDiffuse:{value:null}, textureMatrix:{value:new T.Matrix4()},
      waterTone:{value:new T.Color()},mist:{value:new T.Color()},time:{value:0},
      sunlight:{value:new T.Color()},sunAt:{value:new T.Vector3()},mirror:{value:0} },
    vertexShader:`uniform mat4 textureMatrix;
      varying vec3 world;varying vec4 uvMirror;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        uvMirror=textureMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;varying vec4 uvMirror;
      uniform float time,mirror;
      uniform vec3 waterTone,mist,sunlight,sunAt;
      uniform sampler2D tDiffuse;
      ${noise}
      void main(){
        vec3 v=normalize(cameraPosition-world);
        vec2 p=world.xz;
        float frozen=smoothstep(-10.,4.,p.x);
        float depth=length(cameraPosition-world);
        float cracks=noise(p*vec2(2.1,4.7)+noise(p*.44));
        float waves=sin(p.x*.7+sin(p.y*1.4-time*.33)*1.2+time*.58);
        float a=sin(p.x*1.7+p.y*3.4+waves-time*.85), b=sin(p.y*5.6+waves+time*.3);
        vec2 distort=vec2(a,b)*(.56+cracks)*mix(.054,.006,frozen);
        vec3 n=normalize(vec3(distort.x,1.,distort.y));
        float f=pow(1.-max(0.,dot(n,v)),3.);
        float gloss=pow(max(0.,dot(reflect(-sunAt,n),v)),90.);
        vec3 col=mix(waterTone*.72,mist,.15+f*.49);
        col+=sunlight*(gloss*.85+max(0.,a)*.02);
        col*=.98+a*.02+cracks*.039;
        ${low?"":`if(mirror>.0) {
          vec2 q=uvMirror.xy/uvMirror.w+distort*.076;
          vec3 refl=texture2D(tDiffuse,clamp(q,.004,.996)).rgb;
          col=mix(col,refl,mirror*(.31+.45*f));
        }`}
        float scratches=smoothstep(.93,.99,sin(p.x*39.2+sin(p.y*.5)*28.+cracks))*(1.-smoothstep(3.,20.,depth));
        float frost=noise(p*.68)*.73+cracks*.27;
        col=mix(col,waterTone*1.24+mist*(.18*frost+.08*scratches),frozen*(.51+frost*.26));
        gl_FragColor=vec4(col,1.);
        ${output}
      }
    `
  };
  const lakeMesh=low?new T.Mesh(geo,new T.ShaderMaterial(shader)):
    new Reflector(geo,{textureWidth:384,textureHeight:384,multisample:0,clipBias:.003,shader});
  lakeMesh.position.y=-.22;
  lakeMesh.rotation.x=-PI/2;
  scene.add(lakeMesh);
  if(!low) {
    const reflect=lakeMesh.onBeforeRender;
    let skip=0;
    lakeMesh.onBeforeRender=function(...args) {
      if(!lakeMesh.material.uniforms.mirror.value)return;
      if(skip++%2===0)reflect.apply(this,args);
    };
  }
  const curb=new T.InstancedMesh(new T.BoxGeometry(1,.72,.47),
    new T.MeshStandardMaterial({color:0xbdb9af}),water.length);
  const dummy=new T.Object3D();
  water.forEach(([x,z],i)=>{
    const [a,b]=water[(i+1)%water.length];
    dummy.position.set((a+x)/2,-.298,(b+z)/2);
    dummy.scale.x=Math.hypot(a-x,b-z)+.1;
    dummy.rotation.y=Math.atan2(z-b,a-x);
    dummy.updateMatrix();curb.setMatrixAt(i,dummy.matrix);
  });
  curb.receiveShadow=true;
  scene.add(curb);
  return lakeMesh;
}

function hills(scene) {
  const rng=randomStream(77),layers=[];
  for(let j=0;j<4;j++) {
    const geo=new T.BufferGeometry();
    const list=[],idx=[],colors=[];
    let n=0;
    for(let i=0;i<=160;i++) {
      const a=(i/160-.5)*Math.PI*1.13-1.124;
      const r=170+j*12+Math.sin(i*.178+j*6)*7;
      n=n*.65+(rng()-.5)*3.4;
      const h=(10+j*4+Math.sin(i*.23+2*j)*3+Math.sin(i*.067-j)*4+n)*(.65+.56*Math.cos(a+1.2));
      const x=Math.sin(a)*r-12,z=-Math.cos(a)*r+10;
      list.push(x,-3,z,x,h,z,x*.92,-3,z*.92);
      const k=.81+rng()*.19;
      colors.push(.95,.94,.89,k,k,k,.8,.9,1);
      const t=i*3;
      if(i)idx.push(t-3,t-2,t,t,t-2,t+1,t-1,t-2,t+2,t+2,t-2,t+1);
    }
    geo.setAttribute("position",new T.Float32BufferAttribute(list,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);
    const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
    const mesh=new T.Mesh(geo,mat);
    scene.add(mesh);layers.push(mat);
  }
  return layers;
}

function snow(scene,low) {
  const rng=randomStream(221), n=low?160:650, pos=new Float32Array(n*3);
  for(let i=0;i<pos.length;i++)pos[i]=rng()*38-19;
  const seed=pos.slice();
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.BufferAttribute(pos,3));
  const snow=new T.Points(geo,new T.PointsMaterial({color:0xfff9ed,transparent:true,opacity:.78,size:.076,
    alphaTest:.04,map:softSpot(),depthWrite:false}));
  snow.frustumCulled=false;
  scene.add(snow);
  return (camera,t,enabled)=>{
    snow.visible=enabled;
    if(!enabled)return;
    for(let i=0;i<n;i++) {
      const k=i*3;
      const x=seed[k]+t*.184+Math.sin(t*.57+i)*.44;
      const z=seed[k+2]+Math.cos(t*.56+i)*.29;
      pos[k]=x-38*Math.round((x-camera.position.x)/38);
      pos[k+1]=((seed[k+1]-t*(.73+(i%9)*.05))%19+19)%19;
      pos[k+2]=z-38*Math.round((z-camera.position.z)/38);
    }
    geo.attributes.position.needsUpdate=true;
  };
}

export function createWeather(scene,low) {
  const dome=sky(scene), layers=hills(scene);
  const surface=lake(scene,ground(scene),low);
  const flakes=snow(scene,low);
  const sun=new T.DirectionalLight(0xffe0b0,2.2);
  const fill=new T.HemisphereLight(0xc9daef,0xc6a487,1.83);
  const back=new T.DirectionalLight(0xffedd2,.46);
  back.position.set(-11,34,-35);
  scene.add(sun,sun.target,fill,back);
  if(!low) {
    sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-29,right:29,bottom:-29,top:29,near:1,far:165});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias=.026;
    sun.shadow.bias=-.00019;
    sun.shadow.radius=2;
    sun.shadow.autoUpdate=false;
  }
  const table=phaseColors.map(t=>t.map(c=>new T.Color(c)));
  const palette=table[1].map(c=>c.clone()), goal=palette.map(c=>c.clone());
  scene.fog=new T.FogExp2(0xffecd8,.0107);
  let previous=-1, lastTick=-1, climate, lastShadow=-1;
  const focus=new T.Vector3(),dir=new T.Vector3(), current=new T.Vector3(),castFrom=new T.Vector3();
  const skyU=dome.material.uniforms, lakeU=surface.material.uniforms;
  let darkness=0,light=0;
  return {
    update(cam,pos,t,dt,config,indoors) {
      const now=Date.now()+(config.clockOffset||0);
      const first=!climate;
      if(config.phase!==previous || Math.abs(now-lastTick)>10000) {
        climate=sunlight(now,config.phase);lastTick=now;previous=config.phase;
        const {dawn,night,day,x,y,z}=climate;
        goal.forEach((c,i)=>c.copy(table[dawn?0:2][i]).lerp(table[1][i],day).lerp(table[3][i],night));
        dir.set(x,y,z).normalize();
      }
      const k=(first || config.still || config.paused)?1:1-Math.exp(-dt*3.6);
      current.lerp(dir,k);
      darkness+=(climate.night-darkness)*k;
      light+=(climate.lamp-light)*k;
      palette.forEach((c,i)=>c.lerp(goal[i],k));
      const [top,mist,beam,sky,earth,lakeColor,gloss]=palette;
      scene.fog.color.copy(mist);
      scene.fog.density=.0091+.0032*darkness;
      layers.forEach((m,i)=>m.color.copy(top).multiplyScalar(.53).lerp(mist,.28+i*.136));
      dome.position.copy(cam.position);
      skyU.zenith.value.copy(top);skyU.mist.value.copy(mist);skyU.sunAt.value.copy(current);
      skyU.night.value=darkness;skyU.time.value=t;
      lakeU.sunAt.value.copy(current);lakeU.sunlight.value.copy(gloss);lakeU.waterTone.value.copy(lakeColor);
      lakeU.mist.value.copy(mist);lakeU.time.value=t;
      lakeU.mirror.value=low || indoors ? 0 : clamp((47-Math.min(distance(pos,[-20,12]),distance(pos,ice.at)))/10,0,1);
      fill.color.copy(sky);fill.groundColor.copy(earth);
      fill.intensity=1.89-darkness*.7;
      back.intensity=.32+darkness*.15;
      sun.color.copy(beam);sun.intensity=(2.42+.26*clamp(current.y*2,0,1))*(1-darkness)+.56*darkness;
      focus.set(Math.round(pos[0]/6)*6,0,Math.round(pos[1]/6)*6);
      if(first || sun.target.position.distanceToSquared(focus)>.5 || Math.abs(lastShadow-light)>.035 ||
        castFrom.distanceToSquared(current)>.0003) {
        sun.target.position.copy(focus);castFrom.copy(current);
        sun.position.set(current.x,Math.max(.22,current.y)+darkness*.35,current.z).normalize().multiplyScalar(74).add(focus);
        sun.shadow.needsUpdate=true;lastShadow=light;
      }
      flakes(cam,t,config.snow && !config.still && !indoors);
      return {light,darkness,time:climate.time};
    },
    dispose(){
      sun.shadow.dispose();
      surface.getRenderTarget?.().dispose();
    }
  };
}
