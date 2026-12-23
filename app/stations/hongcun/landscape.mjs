import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { lake, pond, channels, ditch, trees, bridge } from "./village.mjs";
import { batch, canvasMap, randomStream, vec } from "./matter.mjs";
import { sunlight, palettes } from "./daylight.mjs";

function paving() {
  const rand=randomStream(139);
  const map=canvasMap(768,(ctx,n)=>{
    ctx.fillStyle="#545c58";
    ctx.fillRect(0,0,n,n);
    for (let row=0;row<12;row++) {
      const y=row*64, offset=-(row%2)*64;
      for(let i=0;i<7;i++){
        const x=offset+128*i;
        const tone=Math.floor(134+rand()*29);
        ctx.fillStyle=`rgb(${tone+3},${tone+3},${tone})`;
        ctx.beginPath();
        ctx.roundRect(x+1,y+1,126,62,2+rand()*3);
        ctx.fill();
        ctx.fillStyle="rgba(255,250,228,.3)";
        ctx.fillRect(x+4,y+1,119,1);
        ctx.fillStyle="rgba(40,46,43,.28)";
        ctx.fillRect(x+4,y+61,119,2);
        if (rand()>.58){
          ctx.beginPath();
          ctx.strokeStyle="rgba(43,45,42,.22)";
          let dx=x+rand()*64;
          ctx.moveTo(dx,y);
          for(let j=1;j<7;j++){
            dx+=rand()*20-6;
            ctx.lineTo(dx,y+j*10);
          }
          ctx.stroke();
        }
      }
    }
    const pixels=ctx.getImageData(0,0,n,n);
    for(let i=0;i<pixels.data.length;i+=4){
      const grain=(rand()+rand()-1)*28;
      for(let c=0;c<3;c++) pixels.data[i+c]+=grain;
    }
    ctx.putImageData(pixels,0,0);
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(1/6.5,1/6.5);
  return map;
}

// Parallel offsets of the orthogonal canals. Join the cut to each lake at
// the shoreline so the flowing water is visible continuously below the slabs.
function bank(path,side) {
  const normal=path.slice(1).map(([x,y],i)=>{
    const [px,py]=path[i];
    return [-Math.sign(y-py)*side*ditch/2,Math.sign(x-px)*side*ditch/2];
  });
  return path.map(([x,y],i)=>[x+(normal[i-1]?.[0]||normal[i]?.[0]||0),
                              y+(normal[i-1]?.[1]||normal[i]?.[1]||0)]);
}
export function shoreline(){
  const lower=channels[1].slice(1,-1);
  const lowerPath=[ [0,5.06],...lower,[-10,-23] ];
  const upperPath=[...channels[0].slice(0,-1),[-12.04,13]];
  return [
    lake[0],...bank(lowerPath,-1).reverse(),
    ...pond.slice(9,13),...bank(upperPath,-1).reverse(),
    ...bank(upperPath,1),...pond.slice(0,3).reverse(),
    ...pond.slice(3,8),...bank(lowerPath,1),...lake.slice(1),
  ];
}
function land(scene) {
  const random=randomStream(693);
  const outline=shoreline();
  const g=new T.Shape([[-85,-85],[-85,76],[85,76],[85,-85]].map(([x,y])=>new T.Vector2(x,y)));
  g.holes.push(new T.Path(outline.map(([x,y])=>new T.Vector2(x,y))));
  const map=paving();
  const ground=new T.Mesh(new T.ShapeGeometry(g).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map,roughness:.89,bumpMap:map,bumpScale:.048}));
  ground.receiveShadow=true;
  scene.add(ground);
  const blocks=batch(scene,new T.BoxGeometry(),new T.MeshLambertMaterial());
  const colors=[0x807f73,0x969483,0xaaa99b,0x8e8d7f,0xa4a294];
  for (let i=0;i<outline.length;i++){
    const [x,y]=outline[i], [a,b]=outline[(i+1)%outline.length];
    const dx=a-x,dy=b-y,d=Math.hypot(dx,dy);
    const n=Math.ceil(d/.71);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      const u=x+dx*t,v=y+dy*t;
      if(Math.abs(u-bridge.x)<1.54 && v<-22) continue;
      // The outline runs clockwise. Offset the cap onto the dry side.
      const pos=vec(u-dy/d*.098,v+dx/d*.098,-.27+random()*.012);
      const angle=Math.atan2(dy,dx);
      blocks.add(pos,d/n-.004,.57,.28,colors[Math.floor(random()*colors.length)],angle);
      if (random()<.63) {
        const moss=vec(u+dy/d*.047,v-dx/d*.047,-.21);
        blocks.add(moss,d/n*.95,.06+random()*.16,.032,0x56663c,angle);
      }
    }
  }
  blocks.build();
  return ground;
}

const rippleShader={
  name:"HongcunWaters",
  uniforms:{
    tDiffuse:{value:null}, textureMatrix:{value:null}, color:{value:null},
    grain:{value:null}, tick:{value:0}, night:{value:0},
  },
  vertexShader:`
    uniform mat4 textureMatrix;
    varying vec4 reflected;
    varying vec3 world;
    void main(){
      reflected=textureMatrix*vec4(position,1.);
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform sampler2D tDiffuse,grain;
    uniform vec3 color;
    uniform float tick,night;
    varying vec4 reflected;
    varying vec3 world;
    void main(){
      vec2 p=world.xz;
      vec3 eye=normalize(cameraPosition-world);
      float farFactor=1.-smoothstep(7.,74.,distance(world,cameraPosition));
      vec2 a=texture2D(grain,vec2(.011,.068)*p+tick*vec2(.002,-.006)).rg-.5;
      vec2 b=texture2D(grain,vec2(.035,.18)*p+tick*vec2(-.006,.004)).rg-.5;
      vec2 wave=(a+.63*b)*vec2(.011,.026)*(.35+.65*farFactor);
      vec2 uv=reflected.xy/reflected.w+wave;
      vec3 image=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
      float fresnel=pow(1.-clamp(eye.y,.0,1.),2.);
      vec3 water=mix(color*.62,image, .42+.44*fresnel);
      water+=vec3(.66,.78,.88)*(.02+.08*(1.-night))*smoothstep(.37,.55,a.y+b.y*.66)*farFactor;
      gl_FragColor=vec4(water,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};
function surface(scene,noise,low){
  const water=new Reflector(new T.PlaneGeometry(105,105),{
    textureWidth:low?384:896,textureHeight:low?384:640, multisample:0,
    clipBias:.001,shader:rippleShader,color:0x54807f,
  });
  water.rotation.x=-Math.PI/2;
  water.position.set(0,-.31,6);
  const u=water.material.uniforms;
  u.grain.value=noise;
  // One reflection pass for the entire connected water system. The texture
  // matrix is kept with its frame when we skip alternate updates on mobile.
  const reflect=water.onBeforeRender;
  let next=0;
  water.onBeforeRender=function(...args) {
    const now=performance.now();
    if(!water.forceUpdate&&now<next) return;
    next=now+(low?95:44);
    reflect.apply(water,args);
  };
  scene.add(water);
  return water;
}

function skyDome(scene,noise) {
  const uniforms={
    zenith:{value:new T.Color()},mist:{value:new T.Color()},sun:{value:new T.Vector3()},
    night:{value:0},grain:{value:noise},tick:{value:0},
  };
  const sky=new T.Mesh(new T.SphereGeometry(240,36,18),
    new T.ShaderMaterial({
      uniforms,side:T.BackSide,depthWrite:false,
      vertexShader:`
        varying vec3 look;
        void main(){
          look=position;
          vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
          gl_Position=p.xyww;
        }`,
      fragmentShader:`
        varying vec3 look;
        uniform vec3 zenith,mist,sun;
        uniform sampler2D grain;
        uniform float night,tick;
        void main(){
          vec3 d=normalize(look);
          float y=clamp(d.y,0.,1.);
          vec3 c=mix(mist,zenith,pow(y,.57));
          vec2 p=d.xz/(.12+y)*.023;
          p.x+=tick*.00006;
          float cloud=texture2D(grain,p).x*.62+texture2D(grain,p*2.8).b*.24
            +texture2D(grain,p*7.).r*.14;
          c=mix(c,mist*1.12, smoothstep(.47,.78,cloud)*.78*(1.-night)*smoothstep(.06,.29,y));
          float disk=length(d-sun);
          c+=vec3(1.,.83,.51)*(.18*exp(-disk*5.)+.42*exp(-disk*22.)+1.-smoothstep(.022,.026,disk))*(1.-night);
          vec2 stars=d.xz/(.16+y)*320.;
          float hash=fract(sin(dot(floor(stars),vec2(12.9898,78.233)))*43758.5453);
          float star=(1.-smoothstep(.02,.27,length(fract(stars)-.5)))*step(.991,hash);
          c+=vec3(.7,.81,.97)*star*night*smoothstep(.09,.26,y);
          float moon=length(d-normalize(vec3(-.23,.285,-.88)));
          c+=vec3(.99,.88,.73)*night*(1.-smoothstep(.029,.031,moon)+.22*exp(-17.*moon));
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
  sky.renderOrder=-10;
  sky.frustumCulled=false;
  scene.add(sky);
  return uniforms;
}

// Sample periodic noise around the village. Each ring closes seamlessly
// even at the north-facing view across South Lake.
function ridge(seed) {
  const random=randomStream(seed);
  const octaves=[7,13,28,61,129,267,511].map(n=>Array.from({length:n},()=>random()-.5));
  return u=>octaves.reduce((sum,a,i)=>{
    const f=(u+2)*a.length,k=Math.floor(f),x=f-k,t=x*x*(3-2*x);
    return sum+(a[k%a.length]*(1-t)+a[(k+1)%a.length]*t)*.54**i;
  },0);
}

function mountains(scene,low) {
  for(let layer=0;layer<3;layer++){
    const n=low?448:896,rows=low?4:7,points=[],faces=[],colors=[];
    const dist=70+layer*29;
    const profile=ridge(311+layer*101),fold=ridge(817+layer*119);
    const shade=new T.Color([0x345549,0x44616a,0x567688][layer]);
    const stone=new T.Color([0x607668,0x718581,0x83969c][layer]);
    for(let i=0;i<=n;i++){
      const az=i/n, a=az*2*Math.PI;
      const h=(18+12.9*layer)*(1+.73*profile(az)+.062*fold(az*5));
      for(let j=0;j<=rows;j++){
        const t=j/rows,u=az+.0075*(1-t)*profile(az);
        const r=dist+t*24+(1.16-.68*t)*fold(u+t*.071)*17;
        const cliff=profile(u-.004+t*.08)-profile(u+.004+t*.08);
        points.push(Math.sin(a)*r,h*t-5.7+fold(u+.07)*t*(1-t)*4,-Math.cos(a)*r);
        const c=shade.clone().lerp(stone,Math.min(1,Math.abs(cliff)*1.8+t*.15));
        c.multiplyScalar(.84+fold(u+t*.075)*.22+.18*t);
        colors.push(c.r,c.g,c.b);
        if(i<n && j<rows){
          const k=i*(rows+1)+j;
          faces.push(k,k+1,k+rows+1,k+1,k+rows+2,k+rows+1);
        }
      }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute("position",new T.Float32BufferAttribute(points,3));
    geom.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geom.setIndex(faces);
    geom.computeVertexNormals();
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    material.onBeforeCompile=shader=>{
      // Mist gathers in the valleys, leaving the crests legible at noon.
      shader.vertexShader="varying float ridgeHeight;\n"+shader.vertexShader.replace(
        "#include <begin_vertex>","#include <begin_vertex>\nridgeHeight=position.y;");
      shader.fragmentShader="varying float ridgeHeight;\n"+shader.fragmentShader.replace(
        "#include <fog_fragment>",
        `float mist=1.-exp(-pow(fogDensity*vFogDepth*.78,2.));
         mist=max(mist, .87*(1.-smoothstep(2.,26.,ridgeHeight)));
         gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mist);`);
    };
    scene.add(new T.Mesh(geom,material));
  }
}

function grove(scene,low) {
  const rand=randomStream(731),choose=v=>v[Math.floor(rand()*v.length)];
  const bark=batch(scene,new T.CylinderGeometry(.34,.53,1,6),new T.MeshLambertMaterial(),true);
  const leaf=batch(scene,new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({flatShading:true}),true);
  const bud=batch(scene,new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial());
  for (const [x,y,s,kind] of trees) {
    const base=vec(x,y,-.08), bend=vec(x+.16*s,y+.06*s,s*1.76);
    const crown=vec(x-.19*s,y,s*2.8);
    const old=kind==="old",plum=kind==="plum";
    const color=old?0x504234:0x594132;
    bark.join(base,bend,(old?.83:.49)*s,color);
    bark.join(bend,crown,(old?.6:.37)*s,color);
    for(let i=0;i<10;i++){
      const a=i*2.4;
      const p=crown.clone().lerp(bend,rand()*.8);
      const r=(1.2+rand()*1.16)*s;
      const q=p.clone().add(new T.Vector3(Math.cos(a)*r,(.91+1.74*rand())*s,Math.sin(a)*r));
      const elbow=p.clone().lerp(q,.5);
      elbow.y+=s*(rand()-.42);
      bark.join(p,elbow,.2*s,color);
      bark.join(elbow,q,.145*s,color);
      for(let j=0;j<(low?3:5);j++){
        const aa=a+(rand()-.5)*2.48;
        const b=q.clone().add(new T.Vector3(Math.cos(aa)*s,(rand()*.94+.14)*s,Math.sin(aa)*s));
        if(x===14.6&&b.z< -7.06)b.z=-7.06;
        bark.join(q,b,.059*s,color);
        if(!plum){
          const tint=choose(old?[0x88763d,0xab8640,0x657145,0x757c48]:[0x264d3b,0x50663c,0x4f6d49,0x334f3e]);
          leaf.add(b,s*(rand()*.56+.69),s*(.29+rand()*.28),s*1.07,tint,aa);
          if(!low) for (let k=0;k<5;k++){
            const f=b.clone().add(new T.Vector3(rand()*2-1,rand()-.52,rand()*2-1).multiplyScalar(s));
            leaf.add(f,.46*s,.28*s,.38*s,tint,rand()*6);
          }
        }else{
          const tip=b.clone().add(new T.Vector3(rand()-.43,rand()*.78,rand()-.49));
          bark.join(b,tip,.032*s,0x472d25);
          for(let k=0;k<(low?6:11);k++){
            const blossom=rand()<.53?q.clone().lerp(b,rand()):b.clone().lerp(tip,rand());
            blossom.x+=rand()*.112-.056;
            blossom.y+=rand()*.164-.082;
            blossom.z+=rand()*.156-.078;
            const size=s*(.042+rand()*.044);
            bud.add(blossom,size,size*.83,size,choose([0xb5262a,0xda3f43,0xea7774,0xefb19a,0x9f1c2b]));
          }
        }
      }
    }
  }
  // Irregular belts of low thickets, trunks and layered pine crowns leave
  // enough gaps for a glimpse of the hills between village roofs.
  for(let i=0;i<(low?248:376);i++){
    const side=i%4, u=rand()*120-60, v=48+rand()*15;
    const x=[u,v,u,-v][side], y=[v,u,-v-11,u][side];
    const h=2.5+rand()*8.7;
    const tint=choose([0x224437,0x395342,0x44644a,0x516443]);
    bark.join(vec(x,y,0),vec(x,y,h),.153+h*.021,0x473a30);
    leaf.add(vec(x,y,.97),2.1,1.15,1.93,tint,rand()*6);
    for(let j=0;j<(low?4:8);j++){
      const a=j*2.4+i, radius=h*(.021+.018*j);
      const p=vec(x+Math.sin(a)*radius,y+Math.cos(a)*radius,h*(.99-.054*j));
      const s=(.54+.055*j)*(h*.198+1.23);
      leaf.add(p,s,s*(.31+rand()*.27),s*.83,tint,a);
    }
  }
  // A light drift of fallen plum petals around the trunk.
  for(const [x,y,s,kind] of trees)if(kind==="plum"){
    for(let j=0;j<(low?32:97);j++){
      const a=rand()*2*Math.PI,r=(.64+rand()**1.6*2.1)*s;
      const at=vec(x+Math.cos(a)*r,y+Math.sin(a)*r,.019);
      bud.add(at,.035+rand()*.028,.007,.023,choose([0xba3224,0xe66e65,0xeeac96]),a);
    }
  }
  for(const [x,y] of [[-8,-43],[7,-46],[24,-40],[-26,-39],[33,-29],[-29,-26]]) {
    for(let i=0;i<48;i++){
      const p=vec(x+rand()*4-2,y+rand()*2,-.39);
      const q=p.clone().add(new T.Vector3(rand()*.3,.32+rand()*.64,rand()*.26));
      bark.join(p,q,.024,0x795838);
      if(rand()<.32) bud.add(q,.089,.064,.085,0x88603e);
    }
  }
  bark.build();leaf.build();bud.build();
}

export function landscape(scene,renderer,noise,low) {
  const sky=skyDome(scene,noise);
  const ground=land(scene);
  const water=surface(scene,noise,low);
  mountains(scene,low);
  grove(scene,low);
  const fill=new T.HemisphereLight(), sun=new T.DirectionalLight();
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(low?1024:2048);
  Object.assign(sun.shadow.camera,{left:-31,right:31,top:31,bottom:-31,near:.5,far:150});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.046;
  sun.shadow.bias=-.0003;
  sun.shadow.autoUpdate=false;
  scene.add(sun,fill,sun.target);
  scene.fog=new T.FogExp2();
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  let clock, lastPhase, lastTime=0, lastPos=new T.Vector3(1000,1000,1000);
  function animate(seconds,pos,phase,still,now) {
    const u=water.material.uniforms;
    sky.tick.value=u.tick.value=still?0:seconds;
    const relight=!clock||phase!==lastPhase||Math.abs(now-lastTime)>10000;
    if(relight){
      clock=sunlight(new Date(now),phase);
      lastPhase=phase;
      lastTime=now;
      const a=palettes[clock.from], b=palettes[clock.to], k=clock.blend;
      const tint=i=>new T.Color(a[i]).lerp(new T.Color(b[i]),k);
      const value=i=>a[i]*(1-k)+b[i]*k;
      sky.zenith.value.copy(tint(0));
      sky.mist.value.copy(tint(1));
      sun.color.copy(tint(2));
      fill.color.copy(tint(3));
      fill.groundColor.copy(tint(4));
      u.color.value.copy(tint(5));
      scene.fog.color.copy(tint(1));
      scene.fog.density=value(6);
      sun.intensity=value(7);
      fill.intensity=value(8);
      sky.night.value=u.night.value=value(9);
      sky.sun.value.set(...clock.direction).normalize();
      water.forceUpdate=true;
    }
    if(relight||lastPos.distanceToSquared(pos)>9){
      lastPos.copy(pos);
      sun.target.position.copy(pos);
      sun.position.copy(pos).addScaledVector(sky.sun.value,67);
      sun.shadow.needsUpdate=true;
    }
    return {sky:clock.sky,night:sky.night.value,minutes:clock.minutes};
  }
  return {water,ground,animate,dispose(){water.dispose();sun.shadow.dispose();}};
}
