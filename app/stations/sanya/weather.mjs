import * as T from 'three';
import { clamp, random, shore, sunshine, terrain, smooth } from './atlas.mjs';
import { fireworks } from './fireworks.mjs';
import { mesh } from './props.mjs';

const color = (v) => new T.Color(v);
const palettes = [
  // high sky, horizon, cloud, shallow, deep, sun, ambient
  [0x519bce, 0xffcf94, 0xffecc8, 0x45cbb8, 0x206386, 0xffb066, 0xffe4cb],
  [0x167bce, 0xc7edee, 0xfffffa, 0x55eccc, 0x086394, 0xfff0cc, 0xe5f8ff],
  [0x385997, 0xffad72, 0xffce97, 0x30b7ad, 0x174366, 0xff9957, 0xffcead],
  [0x061739, 0x314f75, 0x42608b, 0x137b82, 0x092343, 0x9bceff, 0x94c1f7],
].map((row) => row.map(color));

function noiseTexture() {
  const rng = random(7367),
    bytes = new Uint8Array(256 * 256);
  for (let i = 0; i < bytes.length; i++) bytes[i] = rng() * 256;
  const t = new T.DataTexture(bytes, 256, 256, T.RedFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const common = `
uniform float uTime,uDark,uDay;
uniform vec3 uSun,uSky,uAir,uCloud,uShallows,uDeep,uLight;
uniform sampler2D uNoise;
varying vec3 vWorld;
float n(vec2 v){return texture2D(uNoise,v*(1./256.)).r;}
float fbm(vec2 v){return n(v)*.52+n(v*2.09)*.27+n(v*4.21)*.14+n(v*9.13)*.07;}
`;
const output = `
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const skyFragment =
  common +
  `
void main(){
  vec3 ray=normalize(vWorld-cameraPosition);
  float height=max(.001,ray.y);
  float az=max(0.,dot(uSun,ray));
  float edge=pow(height,.58);
  vec3 base=mix(uAir,uSky,smoothstep(.03,.89,edge));
  float glow=pow(az,12.)*(1.-uDay*.72)*(1.-uDark);
  base+=vec3(.82,.28,.04)*glow;
  // Wispy upper shelf and puffs with a dark underside. Both move east.
  vec2 uv=ray.xz/(height+.036);
  vec2 a=uv*2.35+vec2(uTime*.024,0.);
  float billow = fbm(a+vec2(2.*n(a*.62),.3*n(a*1.4)));
  float detail=fbm(a*3.4+vec2(billow,-billow)*4.3);
  billow+=.22*(detail-.5);
  float softness=smoothstep(.43,.75,billow);
  float cloud=smoothstep(.514,.636,billow)*smoothstep(.016,.146,height);
  vec3 puff=mix(uAir*.82,uCloud,softness);
  float rim=smoothstep(.53,.67,billow)*(1.-smoothstep(.67,.76,billow));
  puff*=.81+.28*detail+.18*softness;
  puff+=vec3(1.,.72,.48)*rim*pow(az,6.)*(1.-uDark)*.7;
  base=mix(base,puff,cloud*.93);
  base+=vec3(.32,.49,.85)*uDark*pow(max(0.,dot(ray,normalize(vec3(-.38,.47,-.82)))),23.)*.39;
  base=mix(base,uCloud,smoothstep(.64,.85,fbm(uv*vec2(.93,4.)-uTime*.005))*.34*smoothstep(.02,.19,height));
  float angular=length(ray-uSun);
  vec3 disc=vec3(1.2,1.,.68);
  base+=disc*(1.-smoothstep(.024,.026,angular))*(1.-uDark);
  base+=disc*pow(az,185.)*(.33+.42*(1.-uDay))*(1.-uDark);
  vec3 moon=normalize(vec3(-.38,.47,-.82));
  float lunar=length(ray-moon);
  base+=vec3(.78,.86,1.)*uDark*((1.-smoothstep(.018,.019,lunar))+.13*exp(-lunar*13.));
  vec2 star=uv*68.;
  float stars=smoothstep(.975,.996,n(floor(star)+.5))*(1.-smoothstep(.02,.135,length(fract(star)-.5)));
  base+=stars*uDark*smoothstep(.09,.43,height)*(1.-cloud);
  gl_FragColor=vec4(base,1.);
` +
  output;

const waterFragment =
  common +
  `
uniform sampler2D uCoast;
uniform vec3 uWake,uBurst,uTint; uniform vec2 uStern;
uniform float uPark;
void main(){
  vec2 p=vWorld.xz;
  vec3 look=normalize(cameraPosition-vWorld);
  float farZ=length(cameraPosition.xz-p);
  float shore=texture2D(uCoast,vec2((p.x+80.)/352.,p.y/192.)+.5).r*44.-36.;
  if(abs(p.x+80.)>176.||abs(p.y)>96.)shore=-36.;
  float t=uTime;
  vec2 uv=p*vec2(1.95,3.47);
  float swell=n(p*.39+vec2(-t*.29,t*.12))-.5;
  float wave1=n(uv+vec2(.29*t,-.61*t))-.5;
  float wave2=n(uv.yx*1.67+vec2(.22*t,t*.93))-.5;
  float rip=wave1*.66+wave2*.4+swell*.42;
  vec3 normal=normalize(vec3(.083*rip,1.,.075*(wave2-wave1)+swell*.12));
  vec3 reflection=reflect(-look,normal);
  float depth=smoothstep(.0,23.,-shore+swell*2.85+rip*.59);
  if(uPark>.5)depth=.17;
  vec3 sea=mix(uShallows,uDeep,pow(depth,.62));
  sea*=.92+.12*rip+.19*swell;
  float reef=fbm(p*.62);
  sea*=1.-.38*smoothstep(.54,.67,reef)*(1.-depth);
  float refract=abs(n(p*2.3+rip*.24+t*.07)-n(p.yx*2.7-t*.12));
  sea+=vec3(.23,.3,.255)*(1.-smoothstep(.0,.057,refract))*(1.-depth)*(.8-.72*uDark);
  float fresnel=pow(1.-max(0.,dot(look,normal)),3.7);
  sea=mix(sea,mix(uAir,uSky,.37),.32*fresnel);
  float alignment=max(0.,dot(reflection,uSun));
  float shine=(1.1*pow(alignment,280.)+1.6*pow(alignment,2100.))*(1.-uDark);
  float glitter=pow(max(0.,dot(reflection,normalize(vec3(-.38,.47,-.82)))),460.)*uDark;
  vec2 axis=normalize(uBurst.xz-cameraPosition.xz+vec2(.0001));
  float along=dot(p-cameraPosition.xz,axis);
  float spread=abs(dot(p-cameraPosition.xz,vec2(-axis.y,axis.x))) / max(1.,along);
  sea+=uTint*exp(-spread*9.)*smoothstep(0.,.42,rip+.08)*smoothstep(2.,10.,along)*(1.-smoothstep(65.,100.,along));
  sea+=shine*uLight+glitter*vec3(.4,.66,.8);
  sea+=smoothstep(.4,.65,rip)*(.51-.39*uDark);
  float foam=0.;
  if(uPark<.5){
    float crest=shore+.54*sin(t*1.43+swell)+swell*.75;
    foam=1.-smoothstep(.04,.43,abs(crest+rip*.38+.56));
    foam+=.72*(1.-smoothstep(.01,.17,abs(crest+rip*.82+1.34+sin(t*.8+p.y*.7)*.23)));
    foam+=.5*smoothstep(.22,.49,rip)*smoothstep(-3.,0.,shore);
  }
  vec2 wake=p-uWake.xy;
  foam+=smoothstep(.38,.69,reef+rip)*(1.-smoothstep(.32,2.4,length(wake)))*uWake.z;
  float aft=-dot(uStern,wake);
  float flank=abs(dot(wake,vec2(-uStern.y,uStern.x)));
  float wakeWidth=1.1+aft*.22;
  float waveTrain=1.-smoothstep(.0,.76,abs(flank-wakeWidth+rip));
  foam+=smoothstep(0.,1.,aft)*(1.-smoothstep(1.,21.,aft))*uWake.z*
    (waveTrain+smoothstep(.32,.75,reef+rip)*(1.-smoothstep(.1,wakeWidth+.2,flank)));
  sea=mix(sea,uCloud,min(1.,foam*(.91+wave2)));
  sea=mix(sea,uAir,smoothstep(48.,233.,farZ)*.92);
  gl_FragColor=vec4(sea,1.);
` +
  output;

function coastMap(scene) {
  const size = 512,
    bytes = new Uint8Array(size * size);
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++) {
      const east = ((x + 0.5) / size - 0.5) * 352 - 80,
        south = ((z + 0.5) / size - 0.5) * 192;
      let d = shore(scene, east, south);
      if (scene === 'bay') {
        const dx = east - 70.7,
          dz = south - 19.05;
        const reef =
          3.15 -
          Math.hypot((dx * 0.8525 - dz * 0.5227) * 0.766, dx * 0.5227 + dz * 0.8525) +
          0.29 * Math.sin(dx * 1.41 + dz) * Math.cos(dz);
        d = Math.max(d, reef);
      }
      bytes[z * size + x] = Math.round(clamp((d + 36) / 44) * 255);
    }
  const map = new T.DataTexture(bytes, size, size, T.RedFormat);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function ground(root, scene, low) {
  const width = scene === 'bay' ? 304 : 96,
    depth = scene === 'bay' ? 110 : 96;
  const geo = new T.PlaneGeometry(width, depth, Math.round(width * (low ? 1.36 : 2)), depth * 2).rotateX(
    -Math.PI / 2
  );
  if (scene === 'bay') geo.translate(-80, 0, 0);
  const vertices = geo.attributes.position,
    colors = [];
  const sand = color(0xffe1a7),
    green = color(0x8ebd50),
    moss = color(0x3e964c),
    wet = color(0xc69b69);
  const rng = random(11);
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i);
    const y = terrain(scene, x, z);
    vertices.setY(i, y);
    const d = shore(scene, x, z),
      grain = 0.95 + 0.1 * rng();
    const greenLine = 7 + Math.sin(z * 0.7) + Math.sin(x * 0.45) + rng();
    const c = wet
      .clone()
      .lerp(sand, smooth(0.05, 1.7, d))
      .lerp(green, smooth(greenLine - 1, greenLine + 2, d))
      .lerp(moss, smooth(10, 18, d) * (0.7 + 0.21 * Math.sin(x)));
    if (scene === 'bay' && x < 0)
      c.lerp(sand, 1 - smooth(1.15, 2.18, Math.abs(x + 204 + Math.sin(z * 0.23) * 1.7)));
    if (scene === 'bay' && x > 38 && z > 0)
      c.lerp(color(0x947864), smooth(0.7, 2, y) * (1 - smooth(2, 4.1, d)));
    if (scene === 'town') c.set(0xb59877);
    if (scene === 'park') c.set(0xf3d6ac);
    c.multiplyScalar(grain).toArray(colors, 3 * i);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  const noise = noiseTexture();
  m.map = noise;
  // Use the red channel as a tileable sand / limestone grain mask.
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
      float pat = texture2D(map,vMapUv*5.1).r;
      float grit = texture2D(map,vMapUv*33.1).r;
      diffuseColor.rgb *= .906 + .11*pat + .08*grit;`
    );
  };
  const obj = mesh(root, geo, m);
  obj.castShadow = false;
}

export function weather(root, scene, low) {
  const sun = new T.DirectionalLight(0xffefb7, 2.36);
  const hemi = new T.HemisphereLight(0xfffcf0, 0xf8c89f, 1.65);
  root.add(sun, sun.target, hemi);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 768 : 1536);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 0.1, far: 138 });
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.00028;
  const show = fireworks(root, low);
  const uniforms = {
    uBurst: { value: show.reflection },
    uTint: { value: show.glow },
    uNoise: { value: noiseTexture() },
    uDark: { value: 0 },
    uDay: { value: 1 },
    uTime: { value: 0 },
    uSun: { value: new T.Vector3() },
    uSky: { value: color(0) },
    uAir: { value: color(0) },
    uCloud: { value: color(0) },
    uShallows: { value: color(0) },
    uDeep: { value: color(0) },
    uLight: { value: color(0) },
    uStern: { value: new T.Vector2() },
    uWake: { value: new T.Vector3() },
    uCoast: { value: coastMap(scene) },
    uPark: { value: Number(scene === 'park') },
  };
  const mat = (fragmentShader, water) =>
    new T.ShaderMaterial({
      uniforms,
      fragmentShader,
      side: water ? T.FrontSide : T.BackSide,
      depthWrite: water,
      vertexShader: `
    varying vec3 vWorld;
    uniform float uTime;
    void main(){
      vWorld=(modelMatrix*vec4(position,1.)).xyz;
      ${water ? 'vWorld.y+=.04*sin(vWorld.x*.97+uTime)*cos(vWorld.z*1.3+uTime*.9);' : ''}
      gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
    }`,
    });
  const sky = mesh(root, new T.SphereGeometry(310, 44, 20), mat(skyFragment, false));
  sky.renderOrder = -2;
  sky.castShadow = sky.receiveShadow = false;
  sky.frustumCulled = false;
  const water = mesh(
    root,
    new T.PlaneGeometry(710, 570, low ? 130 : 245, low ? 130 : 245).rotateX(-Math.PI / 2),
    mat(waterFragment, true)
  );
  water.castShadow = water.receiveShadow = false;
  const fog = new T.FogExp2(0xd2ffff, scene === 'bay' ? 0.0053 : 0.0083);
  const lamps = Array.from({ length: low ? 2 : 4 }, () => {
    const l = new T.PointLight(0xff9f47, 0, 6.7, 1.65);
    root.add(l);
    return l;
  });
  let lighting,
    lastTime,
    lastPhase,
    lampTime = -1;
  const shadowAt = new T.Vector3(1000, 0, 0);
  const moonlit = color(0x6e94d5),
    floor = color(0xe6ac80);
  function update({ t, cam, focus, phase, book, wake, clock = Date.now() }) {
    sky.position.copy(cam.position);
    uniforms.uTime.value = t;
    uniforms.uStern.value.set(wake?.nose || 0, wake?.across || 0);
    if (wake) uniforms.uWake.value.set(wake.x, wake.z, wake.speed);
    else uniforms.uWake.value.z = 0;
    if (!lighting || Math.abs(clock - lastTime) > 10000 || lastPhase !== phase) {
      lighting = sunshine(clock, phase);
      lastTime = clock;
      lastPhase = phase;
      const { x, up, z, night, day, minutes } = lighting;
      uniforms.uSun.value.set(x, up, z);
      uniforms.uDark.value = night;
      uniforms.uDay.value = day;
      const palette = minutes < 750 ? palettes[0] : palettes[2];
      const mix = (c, i) => c.copy(palette[i]).lerp(palettes[1][i], day).lerp(palettes[3][i], night);
      ['uSky', 'uAir', 'uCloud', 'uShallows', 'uDeep', 'uLight'].forEach((key, i) =>
        mix(uniforms[key].value, i)
      );
      mix(fog.color, 1);
      mix(sun.color, 5);
      mix(hemi.color, 6);
      hemi.groundColor.copy(floor).lerp(moonlit, night);
      hemi.intensity = 1.89 - 0.37 * night;
      sun.intensity = 2.21 + 0.23 * day - 1.12 * night;
      book.light.emissiveIntensity = 0.24 + night * 1.56;
      if (book.light.userData.halo) book.light.userData.halo.value = night;
      shadowAt.x = 1000;
    }
    const { up, night } = lighting;
    if (shadowAt.distanceToSquared(focus) > 19) {
      shadowAt.copy(focus);
      sun.target.position.copy(focus);
      sun.position.copy(uniforms.uSun.value).setY(Math.max(0.34, up));
      if (night > 0.6) sun.position.set(-0.47, 0.68, -0.76);
      sun.position.normalize().multiplyScalar(60).add(focus);
      sun.shadow.needsUpdate = true;
    }
    if (t - lampTime > 0.32 || lampTime < 0) {
      lampTime = t;
      const score = ([a, , b]) => (a - focus.x) ** 2 + (b - focus.z) ** 2;
      const closest = night > 0.02 ? [...book.emitters].sort((a, b) => score(a) - score(b)) : [];
      lamps.forEach((l, i) => {
        const item = closest[i];
        l.intensity = item ? night * 7 : 0;
        if (item) l.position.set(item[0], item[1] - 0.32, item[2]);
      });
    }
    return lighting;
  }
  return { show, update, sky, water, sun, hemi, fog, dispose: () => sun.shadow.dispose() };
}
