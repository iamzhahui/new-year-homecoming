import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { floorAt, TAU, BY_ID, distance } from './atlas.mjs';

export async function loadKit(signal) {
  const response = await fetch('/places/sanya/bay-kit.bin?v=sanya-8ca7b87', { signal });
  if (!response.ok) throw new Error('Sanya prop library ' + response.status);
  const bytes = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { scene } = await new GLTFLoader().parseAsync(bytes, '');
  const models = {};
  scene.traverse((o) => {
    if (!o.isMesh) return;
    models[o.name] = o.geometry;
    o.material.dispose();
  });
  return models;
}

export function group(parent, x = 0, y = 0, z = 0, angle = 0) {
  const m = new T.Group();
  m.position.set(x, y, z);
  m.rotation.y = angle;
  parent.add(m);
  return m;
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geometry, material);
  parent.add(o);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export function canvasMap(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function release(root, keep = new Set()) {
  const trash = new Set();
  root.traverse((o) => {
    if (o.isInstancedMesh) trash.add(o);
    if (o.geometry) trash.add(o.geometry);
    if (o.material)
      for (const m of [o.material].flat()) {
        trash.add(m);
        if (m.map) trash.add(m.map);
        if (m.uniforms)
          for (const { value } of Object.values(m.uniforms)) {
            if (value?.isTexture) trash.add(value);
          }
      }
  });
  trash.forEach((v) => {
    if (!keep.has(v)) v.dispose();
  });
  root.removeFromParent();
}

const up = new T.Vector3(0, 1, 0);
const white = 0xfff2cd,
  red = 0xe43d22,
  gold = 0xfabf46,
  wood = 0x85432e;

// One instanced batch per geometry/material for the static scenery. Keep the
// boats, chimes, actors, fish and other moving parts separate from these batches.
export function workshop(root, scene, kit, low) {
  const shapes = {
    box: new T.BoxGeometry(),
    pole: new T.CylinderGeometry(1, 1, 1, 8),
    egg: new T.SphereGeometry(1, low ? 8 : 12, low ? 6 : 9),
    pebble: new T.DodecahedronGeometry(1, 0),
    cone: new T.ConeGeometry(1, 1, 9),
    ring: new T.TorusGeometry(1, 0.13, 6, 22),
    ...kit,
  };
  const natural = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const paint = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  const light = new T.MeshLambertMaterial({ emissive: 0xff5812, emissiveIntensity: 0.23 });
  const shadow = new T.MeshBasicMaterial({
    map: canvasMap(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
      g.addColorStop(0, 'rgba(42,21,30,.54)');
      g.addColorStop(0.7, 'rgba(49,27,47,.19)');
      g.addColorStop(1, 'rgba(59,30,50,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    }),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  shapes.shade = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const batches = new Map(),
    o = new T.Object3D(),
    col = new T.Color();
  const blocks = [],
    occluders = [],
    emitters = [];
  const height = (x, z) => floorAt(scene, x, z);
  function instance(shape, color, x, y, z, w, h, d, angle = 0, rx = 0, rz = 0, glow = false) {
    const key = glow ? shape + 'Light' : shape;
    const material = glow
      ? light
      : shape === 'shade'
        ? shadow
        : shapes[shape].attributes.color
          ? paint
          : natural;
    if (!batches.has(key)) batches.set(key, { shape, material, list: [] });
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    if (angle?.isQuaternion) o.quaternion.copy(angle);
    else o.rotation.set(rx, angle, rz, 'YXZ');
    o.updateMatrix();
    batches.get(key).list.push([o.matrix.clone(), color]);
  }
  const box = (c, ...v) => instance('box', c, ...v);
  const ball = (c, ...v) => instance('egg', c, ...v);
  const shade = (x, y, z, w, d = w) => instance('shade', 0xffffff, x, y + 0.024, z, w, 1, d);
  const prop = (key, x, y, z, size = 1, angle = 0) =>
    instance(key, 0xffffff, x, y, z, size, size, size, angle);
  function beam(c, a, b, r) {
    const dir = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const mid = a.map((p, i) => (p + b[i]) * 0.5);
    instance('pole', c, ...mid, r, dir.length(), r, o.quaternion.setFromUnitVectors(up, dir.normalize()));
  }
  function block(x, z, w, d, h = 0) {
    blocks.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
    if (h > 0) occluders.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, height(x, z) + h]);
  }
  function sign(label, x, y, z, w, h, angle = 0, bg = '#164e52', ink = '#fff1b3') {
    const map = canvasMap(512, Math.max(96, Math.round((512 * h) / w)), (c, W, H) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.strokeStyle = ink;
      c.lineWidth = 3;
      c.strokeRect(8, 8, W - 16, H - 16);
      c.fillStyle = ink;
      for (const a of [19, W - 19])
        for (const b of [19, H - 19]) {
          c.beginPath();
          c.arc(a, b, 4, 0, TAU);
          c.fill();
        }
      c.font = '800 ' + Math.min(H * 0.68, W / (label.length + 0.6)) + 'px "Songti SC","STKaiti",serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(label, W / 2, H * 0.525, W * 0.9);
    });
    const board = mesh(
      root,
      new T.PlaneGeometry(w, h),
      new T.MeshLambertMaterial({
        map,
        side: T.DoubleSide,
        emissive: 0x191008,
      }),
      x,
      y,
      z
    );
    // A player can walk around a hanging sign and read either face.
    board.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor *= texture2D(map, gl_FrontFacing ? vMapUv : vec2(1.0 - vMapUv.x, vMapUv.y));'
      );
    };
    board.material.customProgramCacheKey = () => 'sanya-lettering';
    board.rotation.y = angle;
    board.castShadow = false;
  }
  function lantern(x, y, z, s = 0.31) {
    instance('egg', red, x, y, z, s, s * 1.06, s, 0, 0, 0, true);
    for (const dir of [-1, 1]) instance('pole', gold, x, y + dir * 0.93 * s, z, 0.53 * s, 0.23 * s, 0.53 * s);
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      beam(
        0xffb03e,
        [x + s * 0.54 * Math.cos(a), y - s * 0.83, z + s * 0.54 * Math.sin(a)],
        [x + s * 1.005 * Math.cos(a), y, z + s * 1.005 * Math.sin(a)],
        s * 0.025
      );
    }
    beam(gold, [x, y - s, z], [x, y - s * 1.38, z], s * 0.045);
    instance('pole', 0xf24016, x, y - s * 1.59, z, 0.105 * s, 0.56 * s, 0.105 * s);
    emitters.push([x, y, z, s]);
  }
  function garland(a, b, n, scale = 1) {
    const last = a.slice();
    for (let j = 1; j <= n + 1; j++) {
      const k = j / (n + 1);
      const p = a.map((v, i) => (1 - k) * v + b[i] * k - (i === 1 ? 0.55 * Math.sin(Math.PI * k) : 0));
      beam(wood, last, p, 0.019);
      if (j <= n) {
        const [x, y, z] = p;
        beam(wood, p, [x, y - 0.24, z], 0.016);
        lantern(x, y - 0.47 * scale, z, 0.237 * scale);
      }
      last.splice(0, 3, ...p);
    }
  }
  function plant(name, x, z, s, a = 0, solid = true) {
    const bush = name === 'BeachHibiscus',
      y = height(x, z);
    if (solid && Object.values(BY_ID).some((p) => distance(p, { x, z }) < (bush ? 1.3 : 2.1))) return;
    prop(name, x, y - 0.06, z, s, a);
    if (solid && !bush) block(x, z, 0.34 * s, 0.34 * s);
    if (solid) shade(x, y, z, s * (bush ? 0.85 : 1.27));
  }
  function moving(name, x = 0, y = 0, z = 0) {
    const model = mesh(root, kit[name], paint, x, y, z);
    model.castShadow = false;
    return model;
  }
  function finish() {
    if (emitters.length) {
      const geo = new T.BufferGeometry();
      geo.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          emitters.flatMap(([x, y, z]) => [x, y, z]),
          3
        )
      );
      geo.setAttribute(
        'radius',
        new T.Float32BufferAttribute(
          emitters.map((p) => p[3]),
          1
        )
      );
      const halo = new T.Points(
        geo,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          uniforms: { night: { value: 0 } },
          vertexShader: `attribute float radius; varying float power;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          power=smoothstep(.5,3.,-p.z)*(1.-smoothstep(55.,130.,-p.z));
          p.z+=radius*1.13;
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(4800.*radius/max(.2,-p.z),3.,238.);
        }`,
          fragmentShader: `varying float power;uniform float night;
        void main(){float r=length(gl_PointCoord-.5)*2.;
          gl_FragColor=vec4(1.,.39,.072,power*night*.44*exp(-6.*r*r));}`,
        })
      );
      root.add(halo);
      light.userData.halo = halo.material.uniforms.night;
    }
    for (const { shape, material, list } of batches.values()) {
      const batch = new T.InstancedMesh(shapes[shape], material, list.length);
      list.forEach(([matrix, color], i) => {
        batch.setMatrixAt(i, matrix);
        if (color !== 0xffffff || batch.instanceColor) batch.setColorAt(i, col.set(color));
      });
      batch.receiveShadow = batch.castShadow = shape !== 'shade';
      if (batch.material === light) batch.castShadow = false;
      root.add(batch);
    }
    batches.clear();
  }
  return {
    root,
    scene,
    low,
    shapes,
    height,
    moving,
    blocks,
    seats: [],
    occluders,
    block,
    box,
    ball,
    beam,
    shade,
    instance,
    sign,
    lantern,
    garland,
    plant,
    prop,
    finish,
    light,
    shadow,
    emitters,
    wood,
    gold,
    white,
    red,
  };
}
