import * as T from "three";
import { clamp, random, smooth } from "./valley.mjs";

const TAU = Math.PI * 2;
const champagne = [0xffca68, 0xfff3c1, 0xff8032];
const peony = [0xff4653, 0xff8872, 0xffedb4];
const frost = [0x4eded8, 0xa6e8ff, 0xffecbc];
const orchid = [0xff89d9, 0xaaa4ff, 0xffe6b3];
const colours = [champagne, peony, frost, orchid].map((a) => a.map((c) => new T.Color(c)));
const white = new T.Color(0xffedc8);

// Intersect a ray from the spectator with a circle beyond the last cabins.
// Freeze the launch coordinates in the valley even if the lens then rotates.
export function shellSite(eye, azimuth, elevation, scale = 1) {
  const a = Math.sin(azimuth),
    b = Math.cos(azimuth);
  const dot = a * eye.x + b * eye.z;
  const distance = Math.sqrt(Math.max(0, dot * dot + 93 ** 2 - eye.x ** 2 - eye.z ** 2)) - dot;
  const x = eye.x + distance * a,
    z = eye.z + distance * b;
  const y = Math.max(z < -45 ? 39 : 25, eye.y + distance * Math.tan(clamp(elevation, 0.085, 0.72)));
  const size = clamp(distance * 0.114, 5.1, 16) * scale;
  return { x, y, z, size, azimuth };
}

export function sparkField(style, seed, count) {
  const rnd = random(seed);
  const particles = [];
  const color = colours[style];
  for (let i = 0; i < count; i++) {
    const q = i / count;
    const a = 2.39996323 * i + rnd() * 0.08;
    let dy = 2 * q - 1;
    let plane = Math.sqrt(1 - dy * dy);
    let dx = plane * Math.sin(a),
      dz = plane * Math.cos(a);
    let speed = 0.84 + rnd() * 0.36;
    if (style === 2 || (style === 3 && q < 0.37)) {
      const theta = q * TAU * (style === 2 ? 2 : 1 / 0.37);
      dx = Math.sin(theta);
      dy = Math.cos(theta);
      dz = 0.3 * Math.sin(theta + 0.5);
      speed = (style === 2 && q < 0.5 ? 0.68 : 1.1) * (0.92 + rnd() * 0.14);
    }
    if (style === 0) {
      dy += 0.17;
      speed *= 1.03;
    }
    const inner = style === 1 && i % 4 === 0;
    if (inner) speed *= 0.48;
    particles.push({
      dx: dx * speed,
      dy: dy * speed,
      dz: dz * speed,
      life: (style === 0 ? 2.12 : 1.51) * (0.7 + rnd() * 0.48),
      color: color[inner ? 2 : i % 7 === 1 ? 1 : 0],
      phase: rnd() * TAU,
    });
  }
  return particles;
}

const vertexShader = `
attribute vec4 glow;
uniform float pixels;
varying vec3 radiance;
void main() {
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(pixels*projectionMatrix[1][1]*glow.a/max(.1,-p.z),1.4,160.);
  radiance=glow.rgb;
}`;
const fragmentShader = `
varying vec3 radiance;
void main() {
  vec2 d=gl_PointCoord*2.-1.;
  float r=dot(d,d);
  if(r>1.) discard;
  float k=exp(-r*5.)*.28+exp(-r*44.)*1.17;
  gl_FragColor=vec4(pow(radiance,vec3(.69))*k,1.);
}`;

export function skyShow(parent, audio) {
  const capacity = 10600;
  const positions = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage);
  const glow = new T.BufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("glow", glow);
  const pixels = { value: 400 };
  const material = new T.ShaderMaterial({
    uniforms: { pixels },
    vertexShader,
    fragmentShader,
    depthWrite: false,
    blending: T.AdditiveBlending,
    transparent: true,
  });
  const stars = new T.Points(geometry, material);
  stars.frustumCulled = false;
  stars.visible = false;
  stars.renderOrder = 4;
  parent.add(stars);
  const rnd = random(2027),
    forward = new T.Vector3();
  // A short, soft glow in the air and on the snow. Track just the brightest
  // shell, so overlapping bursts cannot stack their light into a white flash.
  const reflection = { colour: new T.Color(0), position: new T.Vector3() };
  let peak = 0;
  let active = false,
    muted = false,
    small = false,
    shells = [],
    next = 0.08,
    seq = 0,
    lock = 0,
    n = 0;
  function dot(x, y, z, col, intensity, size) {
    if (n >= capacity || intensity < 0.0005) return;
    positions.setXYZ(n, x, y, z);
    glow.setXYZW(n, col.r * intensity, col.g * intensity, col.b * intensity, size);
    n++;
  }
  function launch(cam, angle, altitude, lag = 0, scale = 1) {
    if (shells.length >= 6) return;
    const style = seq++ % 4;
    const site = shellSite(cam.position, angle, altitude, scale);
    shells.push({
      ...site,
      style,
      age: -lag,
      flight: 0.89 + rnd() * 0.24,
      heard: false,
      stars: sparkField(style, seq * 5189, small ? 68 : 132),
    });
  }
  function draw(s) {
    const age = s.age - s.flight,
      { x, y, z, size } = s;
    const hx = Math.cos(s.azimuth),
      hz = -Math.sin(s.azimuth);
    const top = colours[s.style][0];
    if (s.age < 0) return;
    if (age < 0.36) {
      for (let j = 0; j < 32; j++) {
        const t = (s.age - j * 0.011) / s.flight;
        if (t < 0 || t > 1) continue;
        const dx = size * (1 - t) * 0.13 + Math.sin(j * 7 + t * 6) * j * 0.005;
        const v = y - (y - 8) * ((1 - t) * 0.42 + 0.58 * (1 - t) ** 2);
        dot(x + hx * dx, v, z + hz * dx, white, (1 - j / 32) ** 3, j < 2 ? 2.8 : 1.1);
      }
    }
    if (age < 0) return;
    const power = smooth(0, 0.125, age) * (1 - smooth(0.133, 1.18, age)) * clamp(size / 9, 0.38, 1);
    if (power > peak) {
      peak = power;
      reflection.colour.copy(top).lerp(white, 0.15).multiplyScalar(power);
      reflection.position.set(x, y, z);
    }
    if (age > 0.19 && !s.heard) {
      if (!muted) audio.cue("bloom");
      s.heard = true;
    }
    dot(x, y, z, white, Math.max(0, 1 - age * 4.7), size * 0.68);
    dot(x, y - 1, z, top, Math.max(0, 1 - age * 0.85) * 0.045, size * 3.5);
    const count = small ? 5 : 11;
    for (const p of s.stars) {
      if (age > p.life + 0.35) continue;
      for (let j = 0; j < count; j++) {
        const a = age - j * (s.style === 0 ? 0.037 : 0.025);
        if (a < 0 || a > p.life) continue;
        const spread = size * (1 - Math.exp(-a * 2.4));
        const dx = spread * p.dx,
          dz = spread * p.dz;
        const yy = y + spread * p.dy - size * a * a * (s.style === 0 ? 0.29 : 0.215);
        const glint = (0.84 + 0.16 * Math.sin(a * 23 + p.phase)) * (1 - smooth(0.29, 1, a / p.life));
        const fade = glint * (j === 0 ? 1.32 : 0.43 * (1 - j / count) ** 2);
        dot(x + hx * dx - hz * dz, yy, z + hz * dx + hx * dz, p.color, fade, size * (j === 0 ? 0.173 : 0.111));
      }
    }
  }
  return {
    touch(cam, ray) {
      if (!active || ray.y < 0.04 || lock > 0) return false;
      const a = Math.atan2(ray.x, ray.z);
      launch(cam, a, Math.asin(ray.y));
      lock = 0.46;
      next = 2.8;
      return true;
    },
    frame(cam, dt, night, state, height) {
      active = state.fireworks && !state.still && night > 0.52;
      muted = state.mute;
      small = state.low;
      if (!active) {
        stars.visible = false;
        shells.length = 0;
        next = 0.08;
        lock = 0;
        return;
      }
      next -= dt;
      lock -= dt;
      if (next <= 0) {
        cam.getWorldDirection(forward);
        const angle = Math.atan2(forward.x, forward.z);
        const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) / cam.zoom);
        const width = Math.min(0.65, half * cam.aspect);
        const alt = clamp(Math.asin(forward.y) + half * 0.6, 0.115, 0.52);
        const side = rnd() > 0.5 ? 1 : -1;
        launch(cam, angle + side * width * (0.13 + 0.35 * rnd()), alt + 0.021);
        if (!small || seq % 3 === 0) launch(cam, angle - side * width * 0.55, alt - 0.017, 0.48, 0.66);
        if (!small && seq % 4 === 2) launch(cam, angle + side * width * 0.03, alt + 0.062, 0.98, 0.84);
        next = 3.6 + 1.6 * rnd();
      }
      n = 0;
      peak = 0;
      for (const s of shells) {
        s.age += dt;
        draw(s);
      }
      shells = shells.filter((s) => s.age < s.flight + 3);
      stars.visible = n > 0;
      if (!n) return;
      pixels.value = height * 0.5;
      geometry.setDrawRange(0, n);
      for (const buffer of [positions, glow]) {
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0, n * buffer.itemSize);
        buffer.needsUpdate = true;
      }
      if (peak > 0) return reflection;
    },
  };
}
