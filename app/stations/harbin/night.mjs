import * as T from "three";

// Fixed sites beyond the promenades. Each trio fires in a rolling sequence.
const sites=[
  [-95,54,-57],[-99,67,25],[-104,44,-24],
  [-53,45,-96],[26,58,-105],[65,32,-86],
  [108,38,-31],[117,59,15],[95,35,59],
  [34,39,93],[-32,54,109],[-85,37,84]
];
const palette=[0xffc458,0xff6473,0x61dfff,0xff9850,0xd79cff,0xffe6aa].map(c=>new T.Color(c));
const period=7.8;

export function nightSky(scene) {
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
    stars.visible=phase===4 && !options.still && !["finale","stage","house","gift"].includes(round);
    if(!stars.visible)return;
    stars.material.uniforms.pixels.value=height*.87;
    let n=0;
    for(let j=0;j<sites.length;j++) {
      const tick=time+1.8+(j%3)*period/3+Math.floor(j/3)*.61;
      const age=tick%period-.87;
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
