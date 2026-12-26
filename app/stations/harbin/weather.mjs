import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seeded } from "./materials.mjs";
import { lerp, turn } from "./paths.mjs";
import { lighting } from "./light.mjs";

const skyShader = `
  varying vec3 ray;
  uniform vec3 top, edge, sun, sunInk;
  uniform float day, dusk, clockTime, reunion;
  float hash(vec2 p) {
    vec3 n=fract(p.xyx*vec3(.1031,.103,.0973));
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }
  float noise(vec2 p) {
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main() {
    vec3 d=normalize(ray);
    float up=max(d.y,0.);
    vec3 c=mix(edge,top,1.-exp(-up*4.4));
    float forwardLight=clamp(dot(d,sun)*.5+.5,0.,1.);
    float sunDist=distance(d,sun);
    vec2 p=d.xz/(up+.075)*2.4+vec2(clockTime*.002,0.);
    p.y*=2.1;
    float vapour = noise(p)*.50+noise(p*2.1)*.27+noise(p*4.6)*.14+noise(p*9.63)*.09;
    float cloud=smoothstep(.55,.84,vapour)*smoothstep(.02,.21,up);
    c=mix(c,mix(vec3(.95,.95,.97),vec3(1.,.49,.39),dusk),cloud*(.035+day*.28+dusk*.17));
    c+=sunInk*(.22+day*.31)*pow(forwardLight,13.);
    c+=sunInk*.28*pow(forwardLight,190.);
    // The blue fill lights the snow, but the lunar surface reflects warm light.
    float night=max(reunion,1.-smoothstep(.04,.4,day+dusk));
    c+=sunInk*(1.-smoothstep(.013,.017,sunDist))*1.16*(1.-night);
    vec2 stars=d.xz/(1.+d.y)*365.;
    float lum=hash(floor(stars));
    float dotLight=1.-smoothstep(.09,.37,length(fract(stars)-.5));
    c+=.83*step(.988,lum)*dotLight*(.63+.37*sin(clockTime*1.05+lum*1824.))*
      smoothstep(.1,.34,up)*(1.-day);
    if(night>0. && sunDist<.26){
      float radius=mix(.027,.069,reunion);
      float r=sunDist/radius;
      c+=night*(1.-smoothstep(.135,.26,sunDist))*vec3(.94,.75,.43)*(.24*exp(-r*.9)+.15*exp(-abs(r-1.)*3.));
      if(r<1.07){
        vec3 east=normalize(cross(vec3(0.,1.,0.),sun));
        vec2 uv=vec2(dot(d,east),dot(d,cross(sun,east)))/radius;
        float plains=.64*noise(uv*2.4+3.)+.36*noise(uv*6.);
        float shade=.135*smoothstep(.37,.7,plains)+.07*r*r;
        vec3 moon=mix(vec3(1.,.954,.775),vec3(1.,.768,.454),smoothstep(.48,1.,r))-shade;
        c=mix(c,moon,night*(1.-smoothstep(.950,1.04,r)));
      }
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }
`;

function environment(scene, light) {
  const uniforms = {
    reunion:{value:0}, top:{value:new T.Color()}, edge:{value:new T.Color()}, sun:{value:new T.Vector3()},
    sunInk:{value:new T.Color()}, day:{value:0}, dusk:{value:0}, clockTime:{value:0}
  };
  const sky = new T.Mesh(new T.SphereGeometry(300,40,20),new T.ShaderMaterial({
    uniforms, side:T.BackSide, depthWrite:false,
    vertexShader:`varying vec3 ray;
    void main(){ray=position; gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);}`,
    fragmentShader:skyShader,
  }));
  sky.renderOrder=-50;
  const sun = new T.DirectionalLight(0xffeecc,2);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-86,right:86,top:72,bottom:-72,near:2,far:345});
  sun.shadow.normalBias=.068;
  sun.shadow.bias=-.00027;
  sun.shadow.radius=2.5;
  sun.target.position.set(-15,0,-5);
  const ambient=new T.HemisphereLight();
  const fill=new T.DirectionalLight(0xb8ddff,.38);
  fill.position.set(25,24,21);
  scene.add(sky,sun,sun.target,ambient,fill);
  const windowLight = new T.PointLight(0xffa94c,17,11,1.78);
  windowLight.position.set(-68,3.15,-24.39);
  scene.add(windowLight);
  scene.fog = new T.FogExp2(0x97caef,.006);
  const mix = (a,b,c) => new T.Color(a).lerp(new T.Color(b),light.day).lerp(new T.Color(c),light.warm);
  let previousDirection = -500;
  function paint(camera,t,renderer,moon) {
    const {day,warm,angle,sunHeight,altitude} = light;
    sky.position.copy(camera.position);
    const horizon = mix(0x364f89,0xdaedff,0xffbb83);
    const zenith = mix(0x030929,0x236cc4,0x59539e);
    uniforms.edge.value.copy(horizon);
    uniforms.top.value.copy(zenith);
    uniforms.day.value=day;
    uniforms.dusk.value=warm;
    uniforms.clockTime.value=t;
    const theta=lerp(.34,altitude*Math.PI/180,Math.min(1,day+warm));
    uniforms.sun.value.set(Math.sin(angle)*Math.cos(theta),Math.sin(theta),-Math.cos(angle)*Math.cos(theta));
    uniforms.reunion.value=moon?1:0;
    if(moon){
      const span=Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect);
      uniforms.sun.value.set(0,.36*.79*span,-1).normalize().applyQuaternion(camera.quaternion);
    }
    uniforms.sunInk.value.copy(mix(0x4f69ae,0xffffdf,0xff9246));
    scene.fog.color.copy(horizon).lerp(zenith,.19);
    scene.fog.density=.0059+.0017*(1-day);
    sun.color.copy(mix(0x90c0ff,0xffefd8,0xffb15c));
    sun.intensity=.38+day*2.51+warm*.73;
    ambient.color.copy(mix(0x6891d9,0xf4fcff,0xffdacd));
    ambient.groundColor.copy(mix(0x455792,0x9cb8cf,0xa593be));
    ambient.intensity=.91+1.05*day;
    fill.intensity=.22+.24*day;
    windowLight.intensity=22+15*(1-day);
    if (Math.abs(previousDirection-(angle+sunHeight*4))>.033) {
      previousDirection=angle+sunHeight*4;
      sun.position.copy(sun.target.position).addScaledVector(new T.Vector3(
        Math.sin(angle)*Math.cos(sunHeight),Math.sin(sunHeight),-Math.cos(angle)*Math.cos(sunHeight)),158);
      renderer.shadowMap.needsUpdate=true;
    }
    return horizon;
  }
  return {paint, dispose:()=>sun.shadow.dispose()};
}


function firsAndSkyline(scene,plan) {
  const rng=seeded(271);
  const makeMesh = (geoms,mat,transforms) => {
    const geo = mergeGeometries(geoms);
    for (const g of geoms) g.dispose();
    const m=new T.InstancedMesh(geo,mat,transforms.length);
    const u=new T.Object3D();
    transforms.forEach(([x,y,h,w=h,d=h,z=0,angle=0],i)=>{
      u.position.set(x,z,-y);u.scale.set(w,h,d);u.rotation.y=angle;
      u.updateMatrix();m.setMatrixAt(i,u.matrix);
    });
    scene.add(m);
    return m;
  };
  const pines=plan.pines.map(([x,y,h])=>[x,y,h,h,h,0,rng()*6.28]);
  const trunk=[], tips=[];
  // Distinct, downward-bending clusters with heavy opaque caps.
  trunk.push(new T.CylinderGeometry(.013,.036,.73,7).translate(0,.36,0));
  for (let k=0;k<6;k++) {
    const y=.31+k*.117;
    const r=.22-k*.023;
    for (let i=0;i<8;i++) {
      const a = (i/8)*Math.PI*2+k*1.13;
      for (const [which,up] of [[trunk,0],[tips,.035]]) {
        const part = new T.ConeGeometry(r*.41,r*1.09,5).rotateZ(1.02)
          .translate(r*.44,y+up,0).rotateY(a);
        which.push(part);
      }
    }
  }
  tips.push(new T.ConeGeometry(.098,.29,7).translate(0,.87,0));
  for (const [g,color] of [[trunk,0x184251],[tips,0xddeefe]]) {
    const m=makeMesh(g,new T.MeshStandardMaterial({color,flatShading:true}),pines);
    m.castShadow=m.receiveShadow=true;
  }
  // Lit rooms in the distance, built into one instanced facade. Windows
  // dim gradually in daylight. The distant skyline is illustrative.
  const towers=[],roofs=[],spires=[],finials=[];
  for (let k=0;k<210;k++) {
    const a=k*.096, r=131+rng()*86;
    const x=Math.sin(a)*r-15,y=Math.cos(a)*r,h=6+Math.pow(rng(),3)*28;
    const w=5+rng()*9,d=6+rng()*6;
    towers.push([x,y,h,w,d]);
    roofs.push([x,y,.27,w+.22,d+.22,h]);
    if (h>17 && k%2) {
      const cap=w*.53;
      spires.push([x,y,cap,w*.65,d*.65,h+.18]);
      finials.push([x,y,.51,.37,.37,h+cap+.23]);
    } else if (k%3===1) {
      towers.push([x,y,3.6,w*.68,d*.68,h+.16]);
      roofs.push([x,y,.19,w*.7,d*.7,h+3.77]);
    }
  }
  const dusk={value:0};
  const facade=new T.MeshLambertMaterial({color:0x7496af});
  facade.onBeforeCompile=shader=>{
    shader.uniforms.hbCityNight=dusk;
    shader.vertexShader="varying vec3 hbBlock;\n"+shader.vertexShader.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\n hbBlock=(instanceMatrix*vec4(position,1.)).xyz;"
    );
    shader.fragmentShader="varying vec3 hbBlock;uniform float hbCityNight;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",`
      vec2 room=vec2((hbBlock.x+hbBlock.z)*.57,hbBlock.y*.47);
      vec2 tile=abs(fract(room)-.5);
      vec2 edge=smoothstep(vec2(.10,.15),vec2(.28,.31),tile);
      float pane=(1.-edge.x)*(1.-edge.y);
      float roll=fract(sin(dot(floor(room),vec2(51.99,31.7)))*4619.81);
      vec3 light=mix(vec3(1.,.46,.1),vec3(.3,.66,1.),step(.82,roll));
      outgoingLight*=1.-.42*pane;
      outgoingLight+=light*(.13+1.59*hbCityNight)*pane*step(.48,roll);
      #include <opaque_fragment>
      `
    );
  };
  const roofMat=new T.MeshLambertMaterial({color:0xd3ecff});
  makeMesh([new T.BoxGeometry().translate(0,.5,0)],facade,towers);
  makeMesh([new T.BoxGeometry().translate(0,.5,0)],roofMat,roofs);
  makeMesh([new T.ConeGeometry(.68,1,8).translate(0,.5,0)],roofMat,spires);
  makeMesh([new T.OctahedronGeometry(1)],new T.MeshBasicMaterial({color:0xffc96f}),finials);
  return day=>{dusk.value=1-day;};
}


function air(scene,plan) {
  const rng=seeded(768);
  const count=1040;
  const particles=new T.BufferGeometry();
  const pos=new Float32Array(count*3);
  for (let i=0;i<pos.length;i++) pos[i]=rng()*36;
  particles.setAttribute("position",new T.BufferAttribute(pos,3));
  const snow = new T.Points(particles,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{ uTime:{value:0}, ratio:{value:1} },
    vertexShader:`
      uniform float uTime, ratio;
      varying float shade;
      void main(){
        vec3 origin = position+vec3(-uTime*.43+sin(position.y*4.+uTime*.85)*.36,
                                    -uTime*(.69+.4*fract(position.x)),uTime*.27);
        vec3 local = mod(origin-cameraPosition+18.,36.)-18.;
        vec4 mv = viewMatrix * vec4(cameraPosition+local,1.);
        gl_Position = projectionMatrix * mv;
        shade=smoothstep(.6,2.,-mv.z)*(1.-smoothstep(9.,18.,length(local)));
        gl_PointSize=clamp(ratio*(9.+fract(position.y)*12.)/max(1.,-mv.z),1.,7.);
      }`,
    fragmentShader:`
      varying float shade;
      void main(){
        float a=1.-smoothstep(.12,.49,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.99,.97,a*shade*.75);
      }`
  }));
  snow.frustumCulled=false;
  snow.renderOrder=40;
  scene.add(snow);
  const gp = new T.BufferGeometry(), vertices = [], colors = [], sizes=[];
  for (const [x,y,z,r,tint] of plan.glows) {
    vertices.push(x,z,-y);
    sizes.push(r);
    const color = new T.Color(tint==="red" ? 0xff681c : tint==="gold" ? 0xffb957 : 0x80ceff);
    colors.push(...color.toArray());
  }
  gp.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  gp.setAttribute("size",new T.Float32BufferAttribute(sizes,1));
  gp.setAttribute("glowInk",new T.Float32BufferAttribute(colors,3));
  const glows = new T.Points(gp,new T.ShaderMaterial({
    uniforms:{power:{value:1},pixels:{value:600}},
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float size;
      attribute vec3 glowInk;
      varying vec3 ink;
      uniform float pixels;
      void main(){
        ink=glowInk;
        vec4 mv = modelViewMatrix*vec4(position,1.);
        mv.xyz -= normalize(mv.xyz)*min(length(mv.xyz)*.23,size*.23);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(size*pixels/(-mv.z),2.,290.);
      }`,
    fragmentShader:`
      varying vec3 ink;
      uniform float power;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float a=pow(max(0.,1.-r),2.75);
        gl_FragColor=vec4(ink,a*power);
        #include <colorspace_fragment>
      }`
  }));
  glows.renderOrder=12;
  scene.add(glows);
  return (camera,renderer,t,day,options)=>{
    const u=snow.material.uniforms;
    u.uTime.value=t;
    u.ratio.value=renderer.getPixelRatio();
    snow.visible=!options.still && (camera.position.z > -20.5 ||
      camera.position.x < -74 || camera.position.x > -62 || camera.position.z < -29);
    particles.setDrawRange(0,options.low ? 340 : count);
    glows.material.uniforms.power.value=.09+.56*(1-day);
    glows.material.uniforms.pixels.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.62;
  };
}

export function winter(scene,plan) {
  const current=lighting(Date.now());
  const env=environment(scene,current);
  const city=firsAndSkyline(scene,plan);
  const skyEffects=air(scene,plan);
  let mode=-1, nextUpdate=0, target=current;
  function draw(camera, renderer, now, t, dt, options, show, moon) {
    const lightingMode=show || moon?4:options.mode;
    if (mode!==lightingMode || now>=nextUpdate || now<nextUpdate-30000) {
      mode=lightingMode;
      target=lighting(now,mode);
      nextUpdate=now+10000;
    }
    const s=options.still || show || moon ? 1 : 1-Math.exp(-dt*3.2);
    for (const key of ["day","warm","sunHeight","altitude","light"]) current[key]=lerp(current[key],target[key],s);
    current.angle+=s*turn(current.angle,target.angle);
    const horizon=env.paint(camera,options.still?0:t,renderer,moon);
    city(current.day);
    skyEffects(camera,renderer,t,current.day,options);
    return {day:current.day,warm:current.warm,horizon,time:target.time,phase:target.phase};
  }
  return {draw,dispose:env.dispose};
}
