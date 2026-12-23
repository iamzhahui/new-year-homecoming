import * as T from "three";
import { daylight } from "./day.mjs";

const noise = `
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .103, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noiseAt(vec2 p) {
  vec2 f = fract(p), i = floor(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}`;

function firmament(scene) {
  const uniforms = {
    upper: { value: new T.Color() }, rim: { value: new T.Color() },
    sunDir: { value: new T.Vector3() }, night: { value: 0 }, time: { value: 0 },
  };
  const dome = new T.Mesh(new T.SphereGeometry(294, 36, 22), new T.ShaderMaterial({
    uniforms, depthWrite: false, side: T.BackSide, fog: false,
    vertexShader: `
      varying vec3 skyPos;
      void main() {
        skyPos=position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 upper, rim, sunDir;
      uniform float time, night;
      varying vec3 skyPos;
      ${noise}
      void main() {
        vec3 d=normalize(skyPos);
        float y=max(0.,d.y);
        float edge=smoothstep(.0,.77,pow(y,.71));
        vec3 col=mix(rim,upper,edge);
        float scatter=max(0.,dot(d,sunDir));
        col+=vec3(1.,.76,.43)*(.24*pow(scatter,8.)+.49*pow(scatter,160.)+
            2.*pow(scatter,1600.))*(1.-night);
        vec2 st = (d.xz*vec2(2.1,3.1))/(y+.16)+vec2(time*.004,1.);
        float f = noiseAt(st)*.52+noiseAt(st*1.96)*.26+noiseAt(st*4.1)*.14+noiseAt(st*8.25)*.08;
        float band = smoothstep(.08,.24,y)*(1.-smoothstep(.54,.99,y));
        vec3 cloud = mix(rim*1.01,vec3(1.,.95,.84),.44)*(1.-night*.88);
        col=mix(col,cloud,band*smoothstep(.46,.7,f)*.73);
        vec2 zone=vec2(atan(d.x,d.z),asin(y))*148.;
        float star=smoothstep(.982,.998,hash(floor(zone)))*
                  (1.-smoothstep(0.,.148,length(fract(zone)-.5)));
        col+=vec3(star*.5*smoothstep(.11,.33,y)*night);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder = -2;
  dome.frustumCulled = false;
  scene.add(dome);
  return dome;
}

// Procedural metre-scale surfaces keep the Blender vertex colours and avoid
// repeating one large photo across every facade.
const surfaces = {
  Paving: `
    vec2 tile = p.xz * vec2(.81, 1.46);
    tile.x += mod(floor(tile.y), 2.) * .48;
    vec2 edgeDist = min(fract(tile), 1.-fract(tile));
    vec2 aa = max(fwidth(tile),vec2(.0001));
    vec2 edge = smoothstep(vec2(.0), vec2(.012,.018)+aa*.55, edgeDist);
    float joint = 1.-(1.-min(edge.x,edge.y))*(1.-smoothstep(.038,.42, max(aa.x,aa.y)));
    float tint = hash(floor(tile));
    diffuseColor.rgb *= (.82 + .22*tint + .1*noiseAt(p.xz*5.)) * (.64+.36*joint);
    diffuseColor.rgb += .017*noiseAt(p.xz*37.);
    float road = min(abs(p.x), abs(p.z - 45.));
    diffuseColor.rgb *= mix(vec3(.8,.83,.87),vec3(1.),smoothstep(3.96,4.11,road));`,
  Masonry: `
    vec2 uv = vec2(abs(vCyNormal.x) > abs(vCyNormal.z) ? p.z : p.x, p.y);
    vec2 tile = uv * vec2(2.87, 7.36);
    tile.x += mod(floor(tile.y),2.)*.5;
    vec2 d = min(fract(tile),1.-fract(tile));
    float line = min(d.x*2.3, d.y);
    diffuseColor.rgb *= .85 + .13*hash(floor(tile)) + .13*noiseAt(uv*1.7)
        - .19*(1.-smoothstep(.0,.054+fwidth(line),line));
    diffuseColor.rgb *= .93+.11*noiseAt(uv*12.);`,
  Stone: `
    vec2 uv = vec2(p.x+p.z,p.y+p.z*.16);
    diffuseColor.rgb *= .9+.13*noiseAt(uv*3.)+.08*noiseAt(uv*24.);
    diffuseColor.rgb *= .77+.23*smoothstep(.08,1.75,p.y);`,
  Wood: `
    vec2 uv = vec2(p.x+p.z,p.y);
    diffuseColor.rgb *= .86+.17*noiseAt(uv*vec2(18.,1.4))+.07*noiseAt(uv*52.);`,
  Turf: `
    diffuseColor.rgb *= .78 + .25 * noiseAt(p.xz*35.) + .09*noiseAt(p.xz*2.);`,
  Stucco: `
    vec2 uv = vec2(p.x+p.z,p.y);
    diffuseColor.rgb *= .88+.16*noiseAt(uv*1.27)+.073*noiseAt(uv*8.3);
    diffuseColor.rgb *= .76+.24*smoothstep(.0,2.3,p.y);`,
  Glass: `
    vec2 uv = vec2(p.x+p.z,p.y);
    float reflection = smoothstep(.42,.84,noiseAt(uv*vec2(.33,.64)));
    diffuseColor.rgb += vec3(.13,.18,.17)*reflection*(1.-.6*cyDark);
    diffuseColor.rgb *= .48+.7*smoothstep(.25,.9,fract(p.y*.3));`,
  Window: `
    vec2 uv=vec2(p.x-p.z,p.y);
    float shade=.49+.36*hash(floor(uv/vec2(2.1,3.37)));
    shade+=.14*sin(uv.x*27.)+.1*noiseAt(uv*6.);
    diffuseColor.rgb *= shade;`,
  Glaze: `diffuseColor.rgb += vec3(.11,.014,.002);`,
  Water: `
    vec2 uv = p.xz*vec2(2.,9.);
    float rip = noiseAt(uv + cyTime*.48)*.6 + noiseAt(uv*2. - cyTime*.32)*.4;
    diffuseColor.rgb *= .87 + rip*.5;
    diffuseColor.rgb += smoothstep(.63,.89,rip)*vec3(.32,.39,.35);`,
};
const shine = {
  Stone: true, Masonry: true, Glaze: true,
};
function weather(material, time, darkness) {
  const surface = surfaces[material.name];
  if (!surface) return;
  material.customProgramCacheKey = () => "cy-" + material.name;
  material.onBeforeCompile = shader => {
    shader.uniforms.cyTime = time;
    shader.uniforms.cyDark = darkness;
    shader.vertexShader = `varying vec3 vCyPosition, vCyNormal;\n` + shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vCyPosition = (modelMatrix * vec4(position,1.)).xyz;
      vCyNormal = mat3(modelMatrix) * normal;`,
    );
    shader.fragmentShader = `varying vec3 vCyPosition, vCyNormal;
      uniform float cyTime, cyDark;\n${noise}\n` + shader.fragmentShader.replace(
      "#include <color_fragment>", `#include <color_fragment>
      { vec3 p = vCyPosition; ${surface} }`,
    );
    // Ground uplights and a line of amber light at each storey. Skip light
    // passes on the other buildings by only applying the tower treatment here.
    if (shine[material.name]) shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      {
        vec3 p = vCyPosition;
        vec2 q = p.xz - vec2(14.,-16.);
        if (cyDark > .001 && dot(q,q) < 63.) {
          float base = max(0., p.y);
          float band = min(min(abs(base-7.49),abs(base-13.54)),min(abs(base-19.08),abs(base-24.08)));
          band = min(band,min(abs(base-28.51),min(abs(base-32.39),abs(base-35.78))));
          float ledge = exp(-2.66*band);
          float facing = pow(abs(sin(4.*atan(q.x+.0001,q.y))),3.);
          float glow = .61 + .22*facing + .29*exp(-.3*base) + 1.02*ledge;
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.22,.69,.27) * glow * cyDark;
        }
      }`);
    if (material.name === "Window") shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      totalEmissiveRadiance *= .42 + .63*diffuseColor.r;`);
  };
}

const paint = {
  // Dawn, midday, dusk, night. Lit materials keep a little amber at noon.
  upper: [0x6799bb, 0x418fce, 0x596392, 0x102048],
  horizon: [0xffdeb1, 0xfff6df, 0xf9b886, 0x595275],
  direct: [0xffcc89, 0xffeece, 0xffaa61, 0xa9bef5],
  sky: [0xffeedc, 0xfffaff, 0xfadbcf, 0xb5c7ff],
  bounce: [0xcaa08c, 0xdabfa2, 0xc48f7a, 0xb37d78],
};
const colours = Object.fromEntries(Object.entries(paint)
  .map(([key, values]) => [key, values.map(value => new T.Color(value))]));
const bulbs = {
  GlowRed: [0xe52708, .15, .93], GlowSilk: [0xffae38, .31, 1.6],
  Window: [0xff9332, .05, .77], Flood: [0xffefd7, .02, 1.17],
};
export function lighting(scene, root, renderer, compact) {
  const dome = firmament(scene), u = dome.material.uniforms;
  scene.fog = new T.FogExp2(0xffedd5, .0073);
  const sun = new T.DirectionalLight(), hemi = new T.HemisphereLight();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.autoUpdate = false;
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 183 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .033;
  sun.shadow.bias = -.00029;
  sun.shadow.radius = 2.85;
  const pools = Array.from({ length: 3 }, () => new T.PointLight(0xff9e49, 0, 12.5, 1.77));
  scene.add(hemi, sun, sun.target, ...pools);
  const mats = new Set();
  root.traverse(obj => {
    if (!obj.isMesh) return;
    const m = obj.material;
    obj.receiveShadow = !["GlowSilk", "Window", "GlowRed"].includes(m.name);
    obj.castShadow = !["Leaf", "Water", "Hill", "Distant", "Paving", "Turf", "Track"].includes(m.name);
    if (mats.has(m)) return;
    mats.add(m);
    weather(m, u.time, u.night);
    if (bulbs[m.name]) m.emissive.set(bulbs[m.name][0]);
  });
  const lamps = [
    [-14.7, -4, 2.92], [-14.7, -17, 2.92], [-14.7, -30, 2.92], [57, -31, 2.92],
    [5, -10, 3.7], [19, -22.2, 3.5], [1, -27, 3.7], [13, 5, 3.25], [-3, 8, 3.1],
    [-4, -40, 3.73], [7, -44, 3.74], [30, -45, 3.1], [46, -45, 3.3],
    [59, -40, 3.6], [73, -45, 3.52], [93, -56, 3.8], [93, -68, 4], [94, -46, 4],
  ];
  const temp = new T.Color(), lastTarget = new T.Vector3(1e4, 0, 1e4);
  let phase, lastChange = -Infinity, dark = 0, lastLight = -Infinity, view, lastPhoto;
  return {
    update(cam, seconds, mode, reduced, clock, photo) {
      dome.position.copy(cam.position);
      u.time.value = reduced ? 0 : seconds;
      const change = phase !== mode;
      if (change || Math.abs(clock - lastChange) > 12000) {
        view = daylight(clock, mode);
        const w = view.weights;
        dark = w[3];
        const tinted = (target, key) => {
          target.setRGB(0, 0, 0);
          colours[key].forEach((c, i) => target.add(temp.copy(c).multiplyScalar(w[i])));
        };
        const weighted = values => values.reduce((v, k, i) => v + k * w[i], 0);
        tinted(u.upper.value, "upper");
        tinted(u.rim.value, "horizon");
        tinted(hemi.color, "sky");
        tinted(hemi.groundColor, "bounce");
        tinted(sun.color, "direct");
        hemi.intensity = weighted([1.91, 1.84, 1.97, 1.13]);
        sun.intensity = weighted([3.11, 2.86, 3.31, .95]);
        u.sunDir.value.set(...view.sun).normalize().lerp(new T.Vector3(.26, .74, -.43), dark).normalize();
        u.night.value = dark;
        scene.fog.color.copy(u.rim.value);
        scene.fog.density = .0068 + dark * .0025;
        for (const m of mats) {
          const light = bulbs[m.name];
          if (light) m.emissiveIntensity = light[1] + (light[2] - light[1]) * (dark + .42 * w[2] + .14 * w[0]);
        }
        phase = mode;
        lastChange = clock;
        sun.shadow.needsUpdate = true;
      }
      if (change || cam.position.distanceToSquared(lastTarget) > 100 || sun.shadow.needsUpdate) {
        lastTarget.copy(cam.position);
        sun.target.position.copy(cam.position).setY(3.3);
        sun.position.copy(sun.target.position).addScaledVector(u.sunDir.value, 87);
        sun.shadow.needsUpdate = true;
      }
      if (change || lastPhoto !== photo?.[0] || seconds - lastLight > .24) {
        const d2 = p => (p[0] - cam.position.x) ** 2 + (p[1] + cam.position.z) ** 2;
        lamps.sort((a, b) => d2(a) - d2(b));
        pools.forEach((lamp, i) => {
          const [x, y, z] = lamps[i];
          lamp.position.set(x, z, -y);
          lamp.intensity = (z < 3 ? 7.8 : 1.1) + dark * 24 + view.weights[2] * 6;
        });
        if (photo) {
          const [x,y,yaw] = photo;
          const key = pools[2];
          key.position.set(x + Math.sin(yaw) * 2.21, 3.31, -y - Math.cos(yaw) * 2.21);
          key.intensity = 5.7 + dark * 25 + view.weights[2] * 5;
        }
        lastPhoto = photo?.[0];
        lastLight = seconds;
      }
      return view;
    },
    dispose() { sun.shadow.dispose(); },
  };
}
