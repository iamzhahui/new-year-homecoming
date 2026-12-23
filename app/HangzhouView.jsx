"use client";
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
export const PALETTES = [
  ["#a2b6c0", "#d1cabb", "#e9d2b2", "#374e55", 1.65, 1.1, [-30, 45, 26]],
  ["#1677de", "#b7e7ff", "#fff1d6", "#188c99", 2.68, 1.76, [-25, 58, 26]],
  ["#635f72", "#d3a581", "#ffc188", "#3a424f", 1.9, 0.91, [-50, 20, -30]],
  ["#112550", "#405273", "#bcd2fb", "#143651", 1.22, 1.06, [25, 35, -45]],
];
export function sky(scene, top, horizon, phase, place) {
  const m = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      sunDir: { value: new T.Vector3(0.27, 0.63, 0.43).normalize() },
      sunny: { value: +(phase === 1) },
      top: { value: new T.Color(top) },
      horizon: { value: new T.Color(horizon) },
      dusk: { value: phase === 2 ? 1 : 0 },
      night: { value: phase === 3 ? 1 : 0 },
      moon: { value: phase === 3 && place === "autumn-moon" ? 1 : 0 },
    },
    vertexShader:
      "varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v; uniform vec3 top;uniform vec3 horizon;uniform float dusk;uniform float night;uniform float moon;uniform float sunny; uniform vec3 sunDir;
      float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
      float noise2(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      void main(){
        vec3 d=normalize(v);float g=clamp(d.y*2.1,0.,1.);
        vec3 tint=mix(horizon,top,pow(g,.73));
        float glow=pow(max(dot(d,sunDir),0.),18.);
        tint+=vec3(.25,.123,.045)*glow*(.28+dusk*.66)*(1.-night);
        vec2 uv=d.xz/max(.12,d.y+.18)*2.3;
        uv+=vec2(noise2(uv*.71),noise2(uv*.81+.2))*.6;
        float bands=.49*noise2(uv)+.30*noise2(uv*2.29+1.1)+.14*noise2(uv*5.68-.9)+.07*noise2(uv*11.3);
        float cloud=smoothstep(.49+sunny*.082,.70+sunny*.022,bands)*smoothstep(.035,.17,d.y)*(1.-smoothstep(.54,.96,d.y));
        float dSun=max(0.,dot(d,sunDir));
        tint+=(1.-night)*(vec3(1.,.88,.57)*pow(dSun,165.)*.64+vec3(1.,.97,.84)*smoothstep(.9998,.99994,dSun));
        vec3 cloudLight=mix(vec3(1.,.985,.968),vec3(.97,.52,.267),dusk);
        cloudLight*=.82+.18*smoothstep(.2,.7,bands);
        tint=mix(tint,mix(cloudLight,vec3(.056,.076,.124),night),cloud*(.79-night*.52));
        vec3 moonDirection=normalize(vec3(.176,.189,.98));
        vec2 grid=vec2(atan(d.z,d.x),asin(d.y))*285.;
        float star=step(.995,h(floor(grid)))*(1.-smoothstep(.05,.27,length(fract(grid)-.5)));
        tint+=vec3(star)*night*smoothstep(.065,.52,d.y)*.54;
        float mr=length(d-moonDirection);
        float disk=1.-smoothstep(.015,.017,mr);
        float maria=.12*noise2(d.xz*520.);
        tint+=moon*vec3(.95,.93,.77)*(disk*(.85-maria)+.075*exp(-mr*25.))*(1.-cloud*.54);
        gl_FragColor=vec4(tint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(620, 24, 16), m);
  dome.renderOrder = -9;
  scene.add(dome);
  return dome;
}
export function lake(scene, phase, low) {
  const p = PALETTES[phase];
  const shader = {
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: new T.Matrix4() },
      tm: { value: 0 },
      sunDir: { value: new T.Vector3(-0.45, 0.25, 0.43).normalize() },
      wake: { value: new T.Vector4() },
      base: { value: new T.Color(p[3]) },
      horizon: { value: new T.Color(p[1]) },
      gloss: { value: new T.Color(p[2]) },
    },
    vertexShader: `uniform mat4 textureMatrix;varying vec3 vWorld;varying vec4 reflected;
    void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;reflected=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
    fragmentShader: `uniform float tm;uniform vec3 sunDir;uniform vec4 wake;uniform vec3 base;uniform vec3 horizon;uniform vec3 gloss;uniform sampler2D tDiffuse;
      varying vec3 vWorld;varying vec4 reflected;
      void main(){vec2 x=vWorld.xz;vec3 v=normalize(cameraPosition-vWorld);
      float slow=sin(x.x*.29-x.y*.12+tm*.26)+sin(x.x*.11+x.y*.47-tm*.22)*.58;
      float distanceToView=length(cameraPosition-vWorld);
      float fine=1.-smoothstep(22.,145.,distanceToView);
      float a=sin(1.8*x.x+2.1*x.y-tm*.55+slow*2.0);
      float b=sin(-5.9*x.x+1.6*x.y-tm*.84+slow*1.35)*fine;
      float c=sin(x.x*.34+x.y*.66-tm*.21+slow*.65);
      vec2 delta=x-wake.xy;
      float aft=-dot(delta,vec2(sin(wake.z),-cos(wake.z)));
      float side=dot(delta,vec2(cos(wake.z),sin(wake.z)));
      float trail=abs(side)-.3*aft-1.;
      float foam=exp(-trail*trail*5.)*smoothstep(-1.,1.65,aft)*(1.-smoothstep(1.75,10.,aft))*wake.w;
      float ripple=sin(trail*10.-tm*3.+b*.35)*foam;
      a+=ripple*1.37;b+=ripple;
      vec3 n=normalize(vec3(a*.027+b*.014,1.,c*.042+b*.017));
      float f=pow(1.-clamp(dot(v,n),0.,1.),4.0);
      float r=pow(max(0.,dot(reflect(-sunDir,n),v)),55.);
      vec3 q=mix(base*(.98+a*.028+b*.028+c*.015),horizon,.14+f*.53)+gloss*r*.19;
      vec2 uv=reflected.xy/reflected.w;
      uv+=vec2(a+b*.32,b+c)*(.0019+.0008*fine);
      vec3 mirror=texture2D(tDiffuse,clamp(uv,.004,.996)).rgb;
      q=mix(q,mirror,.24+f*.445);
      float koi=1.-smoothstep(3.8,5.8,length(x-vec2(-146.,77.)));
      float pond=1.-smoothstep(10.4,13.,length(x-vec2(-28.,61.)));
      float shallow=max(pond,koi)*(1.-f);
      float caustic=pow(max(0.,sin(x.x*7.+a+b*1.34)+cos(x.y*8.+c+a)-.99),3.);
      q=mix(q,base*.72+vec3(.01,.14,.037)+.09*caustic,shallow*.72);
      q+=vec3(.38,.492,.48)*foam*(.32+.23*a);
      q=mix(q,horizon,smoothstep(160.,590.,length(cameraPosition-vWorld))*.63);
      gl_FragColor=vec4(q,1.-shallow*.655);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  };
  const geometry = new T.PlaneGeometry(1550, 1550);
  const resolution = low ? 256 : 448;
  const o = new Reflector(geometry, {
    textureWidth: resolution,
    textureHeight: resolution,
    multisample: 0,
    clipBias: 0.002,
    shader,
  });
  o.material.transparent = true;
  o.getRenderTarget().texture.type = T.UnsignedByteType;
  // The mirror is projected in world space. Reuse it briefly between frames on
  // phones; force a fresh view for camera changes and every saved photograph.
  const draw = o.onBeforeRender;
  let last = -Infinity;
  const position = new T.Vector3(),
    rotation = new T.Quaternion();
  o.onBeforeRender = function (renderer, world, camera) {
    const now = performance.now();
    if (
      !o.userData.fresh &&
      now - last < (low ? 120 : 58) &&
      position.distanceToSquared(camera.position) < 0.69 &&
      rotation.angleTo(camera.quaternion) < 0.095
    )
      return;
    last = now;
    position.copy(camera.position);
    rotation.copy(camera.quaternion);
    o.userData.fresh = false;
    draw.call(this, renderer, world, camera);
  };
  o.rotation.x = -Math.PI / 2;
  o.position.y = -0.035;
  scene.add(o);
  return o;
}
