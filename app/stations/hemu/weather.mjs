import * as T from "three";
import { meshIn, texture, surface } from "./art.mjs";
import { mix, random, clamp } from "./valley.mjs";
import { sunlight } from "./solar.mjs";

// Night, midday, sunrise, sunset. Colours are interpolated in linear light.
const palette = {
  high: [0x0a1634, 0x428bc9, 0x497497, 0x4a5e9a],
  horizon: [0x355486, 0xfff7e1, 0xffcc9b, 0xffac83],
  haze: [0x243f68, 0xd0e3f0, 0xd4c6c0, 0xd198a5],
  sky: [0x8eaff1, 0xe0efff, 0xaac6ee, 0xa6b7f0],
  bounce: [0x959cc6, 0xb0c5dd, 0xb0a5b3, 0xc29495],
  direct: [0x9fbaf6, 0xffe6bf, 0xffbe78, 0xff9856],
};
for (const key in palette) palette[key] = palette[key].map((v) => new T.Color(v));

const vertexShader = `
varying vec3 vDir;
void main() {
  vDir=position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  gl_Position=p.xyww;
}`;
const fragmentShader = `
varying vec3 vDir;
uniform vec3 topSky, lowSky, solar;
uniform float night, warmth;
float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  p3+=dot(p3,p3.yzx+19.19);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
`;
const skyMain = `
void main(){
  vec3 d=normalize(vDir);
  float h=max(0.,d.y);
  float sunDist=length(d-solar);
  vec3 colour=mix(lowSky,topSky,smoothstep(.015,.67,h));
  vec2 plane = d.xz / (h+.12);
  vec2 p=plane * vec2(.89,2.2);
  float bands=noise(p)*.58+noise(p*2.73)*.27+noise(p*7.3)*.15;
  float clouds = smoothstep(.46,.8,bands) * smoothstep(.08,.4,h);
  colour=mix(colour, mix(vec3(.95,.96,1.),lowSky,.45),clouds*.52*(1.-night));
  colour+=vec3(1.,.66,.27)*(.31+warmth*.44)*exp(-sunDist*4.8)*(1.-night);
  colour+=vec3(1.,.92,.68)*(.23*exp(-sunDist*24.)+1.-smoothstep(.024,.026,sunDist))*(1.-night);
  if(night>0.001){
    vec2 uv=plane*69.;
    float a=hash(floor(uv));
    float sparkle=1.-smoothstep(.0,.16,length(fract(uv)-.5));
    colour+=night*step(.962,a)*sparkle*smoothstep(.1,.34,h)*vec3(.54,.72,.92);
    float moon=length(d-normalize(vec3(.49,.46,-1.)));
    colour+=night*vec3(.61,.81,.94)*(.15*exp(-moon*10.)+1.-smoothstep(.029,.031,moon));
  }
  gl_FragColor=vec4(colour,1.);
  #include <colorspace_fragment>
}`;

export function skyRig(scene, low, kit) {
  const uniforms = {
    topSky: { value: new T.Color() },
    lowSky: { value: new T.Color() },
    solar: { value: new T.Vector3() },
    night: { value: 0 },
    warmth: { value: 0 },
  };
  const dome = meshIn(
    scene,
    new T.SphereGeometry(100, 32, 16),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: fragmentShader + skyMain,
      side: T.BackSide,
      depthWrite: false,
      depthTest: true,
    }),
    0,
    0,
    0,
    false,
  );
  dome.renderOrder = 2;
  dome.frustumCulled = false;
  scene.fog = new T.FogExp2(0xc1d8ea, 0.006);
  const sun = new T.DirectionalLight();
  const hemi = new T.HemisphereLight();
  sun.castShadow = !low;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.autoUpdate = false;
  Object.assign(sun.shadow.camera, { left: -41, right: 41, top: 41, bottom: -41, near: 0.1, far: 202 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.00024;
  sun.shadow.radius = 2;
  scene.add(sun, hemi, sun.target);
  const temp = new T.Color(),
    dir = new T.Vector3(),
    world = new T.Vector3(),
    moon = new T.Vector3(0.49, 0.66, -1);
  const targetColors = Object.fromEntries(Object.keys(palette).map((k) => [k, new T.Color()]));
  let last,
    state,
    lastMode,
    tick = -1,
    dirty = true,
    light = 0.45;
  const refresh = (mode) => {
    state = sunlight(mode);
    lastMode = mode;
    tick = Date.now();
    const weights = state.weights;
    for (const key in palette) {
      const target = targetColors[key].setRGB(0, 0, 0);
      for (let i = 0; i < 4; i++) target.add(temp.copy(palette[key][i]).multiplyScalar(weights[i]));
    }
    dirty = true;
  };
  function update(cam, mode, dt, inside = false) {
    if (!state || lastMode !== mode || Date.now() - tick > 15000 || Date.now() < tick) refresh(mode);
    const k = last ? 1 - Math.exp(-dt * 3.35) : 1;
    const [night, day, dawn, dusk] = state.weights;
    const c = targetColors;
    dome.visible = !inside;
    dome.position.copy(cam.position);
    uniforms.topSky.value.lerp(c.high, k);
    uniforms.lowSky.value.lerp(c.horizon, k);
    uniforms.solar.value.lerp(dir.fromArray(state.direction).normalize(), k);
    uniforms.night.value = mix(uniforms.night.value, night, k);
    uniforms.warmth.value = mix(uniforms.warmth.value, dawn + dusk, k);
    scene.fog.color.lerp(c.haze, k);
    scene.fog.density = mix(scene.fog.density, 0.0047 + night * 0.0015 + dawn * 0.0012, k);
    hemi.color.lerp(c.sky, k);
    hemi.groundColor.lerp(c.bounce, k);
    hemi.intensity = mix(hemi.intensity, inside ? 1.1 : 1.88 + night * 0.04, k);
    sun.intensity = mix(sun.intensity, inside ? 0 : 2.03 * day + 0.44 * night + 2.26 * (dusk + dawn), k);
    sun.color.lerp(c.direct, k);
    light = mix(light, inside ? 1 : state.lamps, k);
    kit.mats.Window.emissive.setRGB(0.14 + light * 1.04, 0.044 + light * 0.4, 0.005 + light * 0.078);
    kit.mats.Vermilion.emissive.setRGB(0.2 + light * 0.49, 0.009 + light * 0.043, 0.002 + light * 0.008);
    const p = cam.position;
    if (!last || world.distanceToSquared(p) > 225) {
      world.copy(p);
      sun.target.position.set(p.x, Math.max(p.y - 4, 0), p.z);
      dirty = true;
    }
    dir.copy(uniforms.solar.value);
    dir.y = Math.max(0.34, dir.y);
    dir.lerp(moon, uniforms.night.value);
    if (dirty || !last || dir.distanceToSquared(last) > 0.0004) {
      sun.position.copy(sun.target.position).addScaledVector(dir.clone().normalize(), 100);
      sun.shadow.needsUpdate = true;
      dirty = false;
      last = dir.clone();
    }
    return state;
  }
  return {
    update,
    sun,
    get light() {
      return light;
    },
    get sky() {
      return uniforms.lowSky.value;
    },
  };
}

export function mountains(scene, low) {
  const rnd = random(501);
  const group = new T.Group();
  scene.add(group);
  for (let j = 0; j < 2; j++) {
    const n = low ? 196 : 384,
      levels = low ? 10 : 20;
    const profile = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return (
        1 +
        0.19 * Math.sin(5 * a + j) +
        0.17 * Math.cos(9 * a + 2 * j) +
        0.113 * Math.sin(16 * a + 3 * j) +
        0.053 * Math.cos(31 * a - 0.8) +
        0.021 * Math.sin(67 * a) +
        rnd() * 0.04
      );
    });
    const rock = new T.Color(j ? 0x68778c : 0x6d8394);
    const ice = new T.Color(j ? 0xfffaff : 0xd5dfeb);
    const geo = surface(n, levels, (u, v) => {
      const angle = u * Math.PI * 2;
      const a = angle + 0.017 * Math.sin(13 * angle + v * 4);
      const ridge = profile[Math.round(u * n) % n];
      const dist = (j ? 157 : 84) + v * (j ? 120 : 88) + 7 * Math.cos(8 * angle) + 3 * Math.sin(angle * 25);
      const peak = (j ? 68 : 32) * ridge;
      const y =
        -7 +
        v * peak * (1 + 0.14 * Math.sin(23 * a + 2 * v) * (1 - v)) +
        v * (1 - v) * 11 * Math.sin(49 * angle + v * 3) +
        rnd() * 0.85;
      const light = clamp(
        (v - 0.1) * 1.15 + 0.19 * Math.sin(45 * angle) + 0.08 * rnd() + 0.13 * Math.sin(21 * a + v * 4),
        0,
        1,
      );
      return [dist * Math.sin(a), y, dist * Math.cos(a), rock.clone().lerp(ice, light)];
    });
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true });
    meshIn(group, geo, mat, 0, 0, 0, false);
  }
  return group;
}

export function glowTexture() {
  return texture(64, 64, (ctx) => {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [p, alpha] of [
      [0, 1],
      [0.18, 0.75],
      [0.52, 0.25],
      [1, 0],
    ]) {
      gradient.addColorStop(p, "rgba(255,255,255," + alpha + ")");
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  });
}

export function glows(root, positions, size, color) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions.flat(), 3));
  const mat = new T.PointsMaterial({
    size,
    color,
    transparent: true,
    map: glowTexture(),
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const lights = new T.Points(geo, mat);
  root.add(lights);
  return mat;
}

export function blizzard(scene, low) {
  const rnd = random(1027);
  const count = low ? 300 : 1000;
  const points = new Float32Array(count * 3);
  const start = points.map(() => rnd());
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(points, 3));
  const flakes = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xf4faff,
      size: 0.084,
      opacity: 0.8,
      map: glowTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );
  flakes.frustumCulled = false;
  scene.add(flakes);
  const wrap = (v, s) => v - Math.floor(v / s) * s;
  return (t, eye, active) => {
    flakes.visible = active;
    if (!active) return;
    for (let i = 0; i < count * 3; i += 3) {
      points[i] = eye.x + wrap(start[i] * 38 + t * 0.68 + 0.4 * Math.sin(t + start[i + 1] * 21) - eye.x, 38) - 19;
      points[i + 1] = eye.y + wrap(start[i + 1] * 17 - t * (0.69 + start[i] * 0.6) - eye.y, 17) - 6;
      points[i + 2] = eye.z + wrap(start[i + 2] * 38 + t * 0.23 + 0.34 * Math.sin(t * 1.1 + i) - eye.z, 38) - 19;
    }
    geo.attributes.position.needsUpdate = true;
  };
}

export function chimneySmoke(root, origins, low) {
  const n = low ? 4 : 9;
  const coords = new Float32Array(origins.length * n * 3);
  const geo = new T.BufferGeometry();
  const map = glowTexture();
  geo.setAttribute("position", new T.BufferAttribute(coords, 3));
  const mat = new T.PointsMaterial({
    color: 0xf1eff6,
    size: 5,
    opacity: 0.16,
    map,
    transparent: true,
    depthWrite: false,
  });
  const puffs = new T.Points(geo, mat);
  puffs.frustumCulled = false;
  root.add(puffs);
  return (t, light) => {
    mat.opacity = 0.15 - 0.06 * light;
    origins.forEach(([x, y, z], i) => {
      for (let k = 0; k < n; k++) {
        const j = i * n + k,
          h = (t * 0.072 + k / n + i * 0.376) % 1;
        coords[j * 3] = x + h * h * 6 + Math.sin(i + t * 0.43 + h * 6) * h;
        coords[j * 3 + 1] = y + h * 9;
        coords[j * 3 + 2] = z + h * 1.2 + Math.cos(i + h * 6) * h;
      }
    });
    geo.attributes.position.needsUpdate = true;
  };
}
