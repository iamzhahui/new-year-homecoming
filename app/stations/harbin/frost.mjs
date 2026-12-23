import * as T from "three";
import { kit } from "./figures.mjs";
import { seeded } from "./materials.mjs";
import { clamp } from "./paths.mjs";

// An illustrated ice mist photo booth by the river. Every droplet has its
// own release time, drag, initial velocity, colour and point size. Time can
// be scrubbed in either direction, so no simulation state is accumulated.
const vertex=`
  uniform float clock,direction,power,fan,pixels;
  attribute vec4 spray;
  varying vec4 mist;
  varying float ray;
  void main() {
    float phase=position.x;
    float offset=position.y;
    float seed=position.z;
    float spread=fan<.5?1.19:fan<1.5?.82:1.04;
    float theta=(1.-phase*2.)*spread+offset*.058;
    if (fan>1.5) theta=floor(theta*4.+.5)*.25+offset*.048;
    float age=max(0.,clock-phase*.23);
    float launch=power*(8.9+spray.x*1.95+offset*.71);
    float drag=1.38+.39*seed;
    float flight=(1.-exp(-age*drag))/drag;
    float radius=.65+launch*flight;
    float fall=6.25/drag*(age-flight);
    vec3 p=vec3((.23+sin(theta)*radius)*direction,
       1.33+cos(theta)*radius-fall,
       -.21+spray.y*radius*.19);
    float frost=smoothstep(.18,.72,age);
    p.xz+=vec2(.34*age*age,.063*sin(age*5.+seed*23.))*frost;
    p.y+=.095*spray.y+sin(phase*31.+age*3.)*.084;
    float alpha=smoothstep(.0,.077,age)*(1.-smoothstep(1.19,1.83,age));
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    float cloud=step(.69,spray.z);
    gl_PointSize=clamp((.032+.075*spray.w+.245*cloud)*pixels/max(.1,-eye.z),1.45,66.);
    vec3 cold=mix(vec3(.25,.74,1.),vec3(.93,1.,1.),spray.w);
    vec3 tint=mix(cold,vec3(1.,.73,.32),smoothstep(.58,.99,seed)*.83);
    ray=(1.-cloud)*step(.965,spray.z+spray.w*.41);
    mist=vec4(tint*(1.22+.48*frost),alpha*mix(.88,.126,cloud));
  }`;
const fragment=`
  varying vec4 mist;
  varying float ray;
  void main() {
    vec2 v=gl_PointCoord*2.-1.;
    float r=dot(v,v);
    if(r>1.) discard;
    float star=pow(max(0.,1.-min(abs(v.x),abs(v.y))),10.);
    float opacity=mix((1.-r)*(1.-r),star*(1.-r),ray);
    gl_FragColor=vec4(mist.rgb,mist.a*opacity);
    #include <colorspace_fragment>
  }`;

export function frostPhoto(scene,cast) {
  const root=new T.Group();
  root.position.set(-42.6,.044,38.4);
  root.rotation.y=Math.PI;
  scene.add(root);
  const child=cast(0);
  root.add(child.group);
  const k=kit();
  k.cylinder(0xffe39a,0,0,0,.142,.119,.244,12);
  k.cylinder(0xb8281b,0,.02,0,.15,.124,.168,12);
  k.ring(0xfceacf,0,.13,0,.146,.012,Math.PI/2);
  k.cylinder(0xa4ebff,0,.13,0,.137,.137,.008,12);
  const cup=k.join();
  root.add(cup);
  const shadow=new T.Mesh(new T.CircleGeometry(.56,24).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x102c57,transparent:true,opacity:.34}));
  root.add(shadow);
  const count=6900, rng=seeded(125);
  const path=new Float32Array(count*3),spray=new Float32Array(count*4);
  for (let i=0;i<count;i++) {
    path.set([rng(),rng()+rng()+rng()-1.5,rng()],3*i);
    spray.set([rng()*2-1,rng()*2-1,rng(),rng()],4*i);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.BufferAttribute(path,3));
  geo.setAttribute("spray",new T.BufferAttribute(spray,4));
  const uniform={clock:{value:0},power:{value:1},direction:{value:1},fan:{value:0},pixels:{value:640}};
  const mat=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms:uniform,transparent:true,depthWrite:false
  });
  const cloud=new T.Points(geo,mat);
  root.add(cloud);
  cloud.frustumCulled=false;
  cloud.renderOrder=4;
  const tip=new T.Vector3();
  return (s,camera,renderer,low)=>{
    root.visible=s?.id==="frost";
    if (!root.visible)return;
    const clock=s.mist, arm=child.arms[s.sign>0?1:0];
    child.pose(clock);
    const up=clamp(clock/.24,0,1), ease=up*up*(3-2*up);
    const follow=clamp((clock-.47)/.96,0,1);
    arm.rotation.x=-.76-.52*ease;
    arm.rotation.z=s.sign*(.64+1.64*ease-.72*follow);
    child.head.rotation.z=-s.sign*.18*ease;
    child.head.rotation.x=-.29*ease;
    arm.localToWorld(tip.set(.13*s.sign,-.47,.106));
    cup.position.copy(root.worldToLocal(tip));
    cup.rotation.z=s.sign*(.05+1.36*ease-.83*follow);
    cloud.visible=clock>0;
    uniform.clock.value=clock;
    uniform.power.value=s.power;
    uniform.direction.value=s.sign;
    uniform.fan.value=s.fan;
    uniform.pixels.value=renderer.domElement.height*camera.projectionMatrix.elements[5]*.54;
    geo.setDrawRange(0,low?3850:count);
  };
}
