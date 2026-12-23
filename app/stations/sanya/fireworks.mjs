import * as T from 'three';
import { random } from './atlas.mjs';

// A shell is fixed in world space from ignition until its last ember fades.
export function fireworks(root, low) {
  const rng = random(698),
    count = low ? 76 : 151,
    tail = low ? 6 : 11;
  const palette = [0xffbd49, 0xff4368, 0x49ffdb, 0xff8b32, 0xdb87ff, 0xffecac];
  const geometry = new T.BufferGeometry(),
    paths = [],
    vertices = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996,
      h = (2 * i) / count - 1,
      r = Math.sqrt(1 - h * h);
    for (let k = 0; k < tail; k++) {
      vertices.push(r * Math.cos(a), h, r * Math.sin(a));
      paths.push(k / tail, i / count);
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('path', new T.Float32BufferAttribute(paths, 2));
  const shells = Array.from({ length: 3 }, () => {
    const uniforms = {
      age: { value: 0 },
      hue: { value: new T.Color() },
      rise: { value: 19 },
      style: { value: 0 },
    };
    const material = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec2 path;
        uniform float age,rise,style; varying float alpha;
        void main(){
          float a=age-1.05;
          float t=max(0.,a-path.x*.39);
          float randomSpeed=fract(sin(path.y*134.)*1322.4);
          vec3 v=position;
          if(style==1.)v=normalize(vec3(cos(path.y*62.83),sin(path.y*62.83),v.z*.22));
          float spread=(1.-exp(-t*1.84))*(style==1.?9.:6.+randomSpeed*5.);
          vec3 p=v*spread;
          p.y+=rise-2.37*t*t;
          alpha=pow(1.-path.x,2.)*(1.-smoothstep(.52,1.55+randomSpeed*.86,a));
          if(t==0.)alpha=0.;
          if(a<0. && path.y<.065){
            float u=max(0.,age-path.x*.51)/1.05;
            p=vec3(v.x*.16,rise*(1.-pow(1.-u,1.55)),v.z*.13);
            alpha=1.-path.x;
          }
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize=(5.+6.*alpha)*clamp(68./gl_Position.w,.6,1.75);
        }`,
      fragmentShader: `varying float alpha;uniform vec3 hue;
        void main(){float d=length(gl_PointCoord-.5)*2.;
          gl_FragColor=vec4(mix(sqrt(hue),vec3(1.),.7*exp(-15.*d)),alpha*(.31*exp(-3.*d)+exp(-10.*d*d)));}`,
    });
    const points = new T.Points(geometry, material);
    points.visible = false;
    points.frustumCulled = false;
    root.add(points);
    return { points, uniforms, born: -10 };
  });
  const direction = new T.Vector3(),
    reflection = new T.Vector3(),
    glow = new T.Color();
  let next = 0,
    cycle = 0;
  return {
    reflection,
    glow,
    frame(t, cam, active, audio) {
      glow.setRGB(0, 0, 0);
      if (!active) {
        next = t;
        for (const s of shells) {
          s.points.visible = false;
          s.born = -10;
        }
        return;
      }
      if (t >= next) {
        const shell = shells[cycle % 3];
        cam.getWorldDirection(direction);
        direction.y = 0;
        direction
          .normalize()
          .applyAxisAngle(
            T.Object3D.DEFAULT_UP,
            (cycle % 2 ? -1 : 1) * (0.32 + 0.28 * rng()) * Math.min(1, cam.aspect)
          );
        shell.points.position.copy(cam.position).addScaledVector(direction, 67 + rng() * 13);
        shell.points.position.y = 0;
        shell.uniforms.rise.value = 16 + rng() * 5;
        shell.uniforms.style.value = cycle % 3;
        shell.uniforms.hue.value.set(palette[cycle % palette.length]);
        shell.born = t;
        shell.hit = false;
        shell.points.visible = true;
        audio.firework('rise');
        next = t + [1.31, 1.67, 4.9][cycle++ % 3] + rng() * 0.58;
      }
      for (const s of shells) {
        const age = t - s.born;
        if (age > 3.6) {
          s.points.visible = false;
          continue;
        }
        s.uniforms.age.value = age;
        if (age >= 1.22 && !s.hit) {
          audio.firework('boom');
          s.hit = true;
        }
        if (age >= 1.05 && age < 2.36) {
          reflection.copy(s.points.position);
          glow.copy(s.uniforms.hue.value).multiplyScalar(Math.exp(-1.81 * (age - 1.05)));
        }
      }
    },
  };
}
