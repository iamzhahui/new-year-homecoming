import * as T from 'three';
import { clamp, random } from './atlas.mjs';
import { group, mesh } from './props.mjs';

// A continuous bow wave with a broken, aerated lip. The two surfaces are
// swept outwards from the rider. Points only supply the mist above the crest.
const noise = `
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float ripple(vec2 p){
  vec2 a=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
    mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float foam(vec2 p){
  return .55*ripple(p)+.29*ripple(2.31*p+11.)+.16*ripple(5.7*p-6.);
}`;
const sheetVertex = `
uniform float clock,force,push;
varying vec2 q;
varying float edge;
${noise}
void main(){
  float s=position.z, a=uv.x, v=uv.y;
  float seed=a*8.+s*23.;
  float chop=foam(vec2(seed,clock*5.))-0.5;
  float chop2=foam(vec2(seed*2.7+v*1.12,clock*4.-v*1.7))-.5;
  float height=sin(a*3.14159)*(.87+.56*chop+.42*chop2*v+.07*sin(seed*4.-clock*5.));
  float curl=v*v;
  vec3 p=vec3(
    s*(.10+.31*a+(.43+.13*push)*curl+.1*v+chop*v*.35+.12*chop2*curl),
    -.046+force*height*(v*1.57-.67*curl)+.03*chop,
    .98-1.75*a+v*(.3+.37*chop)-.27*curl+.06*sin(seed+clock*4.)
  );
  q=vec2(seed*2.75-v*.48+chop*.47,v*7.4-clock*7.9+chop2*.73);
  edge=v;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const sheetFragment = `
varying vec2 q;
varying float edge;
uniform float force;
${noise}
void main(){
  float f=foam(q),fine=ripple(q*8.+f*3.);
  float bubbles=ripple(q*vec2(19.,27.)+vec2(fine,f));
  float lace=smoothstep(.21,.81,f+.31*fine+.12*bubbles-edge*edge*.26);
  float froth=smoothstep(.47,.91,f+.12*fine+.18*bubbles+.12*edge);
  vec3 color=mix(vec3(.057,.48,.56),vec3(.9,.99,1.),froth);
  color+=.28*smoothstep(.58,.96,bubbles)*lace;
  float opacity=(.17+.64*lace)*smoothstep(.0,.24,force);
  // Tear the sheet into separate wisps before the geometric silhouette.
  opacity*=1.-smoothstep(.51,.96,edge+.87*(.51-f)+.40*(.5-fine)+.18*(.5-bubbles));
  opacity*=1.-smoothstep(.74,.996,edge);
  gl_FragColor=vec4(color,opacity);
  #include <colorspace_fragment>
}`;

// Tiny illuminated droplets and soft plumes travel along separate paths.
// Randomised birth times, launch speeds and finite lifetimes avoid strings
// of uniformly spaced beads. The same geometry is reused throughout a ride.
const mistVertex = `
uniform float clock,force,pixels,push;
attribute float size;
varying float alpha,plume;
void main(){
  float t=fract(clock*(.95+1.14*position.x)+position.y);
  plume=step(.91,size);
  float side=sign(position.z);
  float seed=abs(position.z);
  float lift=(.28+1.03*seed)*force;
  vec3 p=vec3(
    side*(.13+.33*position.x+(.19+.85*size+.21*push)*t),
    .02+lift*4.*t*(1.-t),
    .71-1.15*position.x+t*(1.53*position.y-.62)
  );
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float span=mix(.003+.014*size*size,.19+t*.32,plume);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(span*pixels*projectionMatrix[1][1]/max(.09,-eye.z),1.,168.);
  alpha=smoothstep(0.,.065,t)*(1.-smoothstep(.53,1.,t))*smoothstep(.0,.31,force);
}`;
const mistFragment = `
varying float alpha,plume;
void main(){
  vec2 p=2.*gl_PointCoord-1.;
  float r=dot(p,p);
  if(r>1.)discard;
  float a=mix((.29+.54*r)*(1.-smoothstep(.71,1.,r)),.18*exp(-4.*r),plume);
  vec3 color=mix(vec3(.49,.88,1.),vec3(1.),smoothstep(-.3,.49,-p.y));
  gl_FragColor=vec4(color,a*alpha);
  #include <colorspace_fragment>
}`;
const washFragment = `
varying vec2 q;
uniform float clock,force,push;
${noise}
void main(){
  vec2 p=q*2.-1.;
  float r=length(p);
  float grain=foam(p*vec2(8.,14.)+vec2(0.,clock*3.));
  float ring=.5+.5*cos(r*21.-clock*8.+grain*7.);
  float a=smoothstep(.33,.77,grain+.29*ring)*(1.-smoothstep(.58,1.,r));
  gl_FragColor=vec4(.75,.98,1.,a*min(1.,force*1.6));
  #include <colorspace_fragment>
}`;
export function bowWave(parent, low = false, seed = 21) {
  const root = group(parent);
  root.name = 'bow-wave';
  root.visible = false;
  const uniforms = { clock: { value: 0 }, force: { value: 0 }, push: { value: 0 }, pixels: { value: 450 } };
  const material = (vertexShader, fragmentShader) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
    });
  const sheet = material(sheetVertex, sheetFragment);
  for (const s of [-1, 1]) {
    const g = new T.PlaneGeometry(1, 1, low ? 64 : 118, low ? 12 : 19);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, s);
    const crest = mesh(root, g, sheet);
    crest.frustumCulled = false;
    crest.renderOrder = 3;
  }
  const wash = mesh(
    root,
    new T.PlaneGeometry(1.81, 3.5).rotateX(-Math.PI / 2),
    material(
      'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      washFragment
    ),
    0,
    0.042,
    -0.22
  );
  wash.renderOrder = 2;
  const rng = random(seed),
    count = low ? 540 : 1110;
  const cloud = new T.BufferGeometry();
  const samples = [],
    sizes = [];
  for (let i = 0; i < count; i++) {
    samples.push(rng(), rng(), (i % 2 ? 1 : -1) * (0.02 + 0.98 * rng()));
    sizes.push(rng());
  }
  cloud.setAttribute('position', new T.Float32BufferAttribute(samples, 3));
  cloud.setAttribute('size', new T.Float32BufferAttribute(sizes, 1));
  const drops = new T.Points(cloud, material(mistVertex, mistFragment));
  drops.frustumCulled = false;
  drops.renderOrder = 4;
  const resolution = new T.Vector2();
  drops.onBeforeRender = (renderer) => {
    uniforms.pixels.value = renderer.getDrawingBufferSize(resolution).y * 0.5;
  };
  root.add(drops);
  return (time, force, x, y, z, slope = 0, push = 0) => {
    root.visible = force > 0.005;
    if (!root.visible) return;
    root.position.set(x, y, z);
    root.rotation.x = slope;
    uniforms.push.value = push;
    uniforms.clock.value = time;
    uniforms.force.value = clamp(force, 0, 1.4);
  };
}
