import * as T from "three";
import { printArt } from "./prints.mjs";

// Fixed sites beyond the promenades. Each trio fires in a rolling sequence.
const sites=[
  [-95,54,-57],[-99,67,25],[-104,44,-24],
  [-53,45,-96],[26,58,-105],[65,32,-86],
  [108,38,-31],[117,59,15],[95,35,59],
  [34,39,93],[-32,54,109],[-85,37,84]
];
const palette=[0xffc458,0xff6473,0x61dfff,0xff9850,0xd79cff,0xffe6aa].map(c=>new T.Color(c));
const period=7.8;

export function nightSky(scene,fire=()=>{}) {
  let previous;
  const count=84, tail=9;
  const geometry=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(sites.length*count*tail*3),3);
  const ink=new T.BufferAttribute(new Float32Array(pos.array.length),3);
  geometry.setAttribute("position",pos);
  geometry.setAttribute("color",ink);
  const stars=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
    uniforms:{pixels:{value:1}},
    vertexShader:`
      varying vec3 tint;
      uniform float pixels;
      void main(){
        tint=color;
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(pixels/max(1.,-p.z),2.6,14.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(tint,max(0.,1.-r)*(.48+1.4*exp(-8.*r*r)));
        #include <colorspace_fragment>
      }`
  }));
  stars.frustumCulled=false;
  scene.add(stars);
  const rays=Array.from({length:count},(_,i)=>{
    const y=(2*i+1)/count-1, r=Math.sqrt(1-y*y), a=i*2.399963;
    return [r*Math.cos(a),y,r*Math.sin(a)];
  });
  return (phase,time,options,round,height)=>{
    stars.visible=phase===4 && !options.still && !["finale","stage","house","gift","moon"].includes(round);
    if(!stars.visible){previous=null;return;}
    const dt=previous==null?0:Math.min(.25,time-previous);previous=time;
    stars.material.uniforms.pixels.value=height*.87;
    let n=0;
    for(let j=0;j<sites.length;j++) {
      const tick=time+1.8+(j%3)*period/3+Math.floor(j/3)*.61;
      const age=tick%period-.87;
      if(age>=0&&age<dt)fire();
      if(age>3.44)continue;
      const [x,y,z]=sites[j];
      const cycle=Math.floor(tick/period);
      const hue=palette[(cycle+j)%palette.length];
      const willow=(cycle+j)%3===1;
      const trails=options.low?5:tail;
      for(let i=0;i<(age<0?1:count);i++){
        const [u,v,w]=rays[i];
        const c=i%5?hue:palette[5];
        for(let k=0;k<trails;k++){
          const fade=1-k/trails;
          const a=age-k*(options.low?.071:.041);
          if(age>=0 && a<0)break;
          const r=age<0?0:(1-Math.exp(-a*1.78))*(i%5?16:9);
          const h=age<0?y+23*a-10*a*a:y+v*r-(willow?2.15:1.15)*a*a;
          const f=fade*fade*Math.min(1,(3.44-age)*.85)*(age<0?1:1+.16*Math.cos(a*12+i));
          pos.setXYZ(n,x+u*r,h,z+w*r);
          ink.setXYZ(n++,f*c.r,f*c.g,f*c.b);
        }
      }
    }
    geometry.setDrawRange(0,n);
    pos.needsUpdate=ink.needsUpdate=true;
  };
}

// Sample the very same cutout the player stuck onto the lamp. Dark ink becomes
// negative space. Each ember has an outward velocity, drag and a falling tail.
export function paperFirework(scene,fire=()=>{}) {
  let sounded;
  const n=60, distance=35;
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(n*n*3),3);
  const dye=new T.BufferAttribute(new Float32Array(n*n*3),3);
  geo.setAttribute("position",pos);
  geo.setAttribute("color",dye);
  const params={age:{value:0},pixels:{value:1}};
  const group=new T.Points(geo,new T.ShaderMaterial({
    uniforms:params,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float age, pixels;
      varying vec3 tint;
      varying float opacity;
      void main(){
        float t=max(0.,age);
        float seed=fract(31.47*position.z);
        float drag=1.-exp(-3.7*t);
        float drift=max(0.,t-1.55);
        vec3 p=vec3(position.xy*drag,position.z*.012*t);
        p.y-=.038*t*t+.06*drift*drift*seed;
        p.x+=drift*drift*.032*position.z;
        float fade=(1.-smoothstep(2.+.54*seed,3.66,t))*(.82+.18*sin(t*9.+position.z*56.));
        opacity=1.-smoothstep(2.6,3.66,t);
        tint=color*fade;
        if(age<0.){
          p=vec3(position.x*.01,age*.97-.31*seed,0.);
          tint=vec3(1.,.68,.18)*.47*(1.-seed);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=max(2.6,pixels*(.92+.19*seed));
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float opacity;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(tint,opacity*max(0.,1.-d)*(.44+1.7*exp(-7.*d*d)));
        #include <colorspace_fragment>
      }`,
  }));
  group.visible=false;group.frustumCulled=false;
  scene.add(group);
  let current, count=0;
  function pattern(index) {
    const c=document.createElement("canvas");
    c.width=c.height=n;
    const g=c.getContext("2d");
    g.drawImage(printArt(index),0,0,n,n);
    const samples=g.getImageData(0,0,n,n).data;
    const tint=new T.Color();
    count=0;
    for(let i=0;i<n*n;i++) {
      const j=i*4;
      if(samples[j+3]<90 || Math.max(samples[j],samples[j+1])<108)continue;
      const seed=Math.sin(i*286.39);
      pos.setXYZ(count,((i%n)+.5+.14*seed)/n-.5,.5-(Math.floor(i/n)+.5)/n,seed);
      tint.setRGB(samples[j]/255,samples[j+1]/255,samples[j+2]/255,T.SRGBColorSpace);
      dye.setXYZ(count++,tint.r,tint.g,tint.b);
    }
    pos.needsUpdate=dye.needsUpdate=true;
    current=index;
  }
  return (shell,time,still,camera,height,day)=>{
    group.visible=!!shell;
    if(!shell)return;
    group.material.blending=day>.25?T.NormalBlending:T.AdditiveBlending;
    if(shell.paper!==current)pattern(shell.paper);
    const {pos:[x,y],yaw,pitch}=shell;
    const size=.57*Math.min(1,camera.aspect);
    const span=2*distance*Math.tan(camera.fov*Math.PI/360)*size;
    const age=still?1.08:time-shell.t-.81;
    if(!still&&age>=0&&age<.35&&sounded!==shell){sounded=shell;fire();}
    group.rotation.set(pitch,-yaw,0,"YXZ");
    group.position.set(x,1.8,-y).add(new T.Vector3(0,span*.05,-distance).applyQuaternion(group.quaternion));
    group.scale.setScalar(span);
    geo.setDrawRange(0,age<0?96:count);
    params.age.value=age;
    params.pixels.value=height*size/n*1.92;
  };
}
