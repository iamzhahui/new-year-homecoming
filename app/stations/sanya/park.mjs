import * as T from 'three';
import { TAU, random } from './atlas.mjs';
import { mesh, group } from './props.mjs';
import { hills, flock } from './bay.mjs';
import { umbrella } from './village.mjs';
import { buildCapsule } from './capsule.mjs';
import { ride } from './rides.mjs';

const WARM = 0xffcb67,
  STONE = 0xdc8d4a,
  BRICK = 0xab562d;
const colors = [0xe84133, 0xff9826, 0xffd730, 0x69c74c, 0x1597d2, 0x2a79a7];
const vec = ([x, y, z]) => new T.Vector3(x, y, z);
const track = (points) => new T.CatmullRomCurve3(points.map(vec), false, 'centripetal');
export const raceX = (i) => 20 + (i - 2.5) * 1.87;
export const riverAt = (t, off = 0) => {
  const r = 37.3 + Math.sin(6 * Math.PI * t) * 1.05 + off;
  const a = 2.6 + TAU * t;
  return new T.Vector3(r * Math.cos(a), 0.63 + 0.08 * Math.sin(t * TAU * 12), r * Math.sin(a));
};
function tower(art, x, z, h, w, title) {
  const { box, beam, instance, lantern, sign } = art;
  const y = 0.33;
  box(BRICK, x, h * 0.5, z, w, h, 6);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const k = x + side * w * 0.491;
      box(i % 2 === 0 ? STONE : WARM, k, y + ((i + 0.5) * h) / 5, z, w * 0.113, h / 5, 6.68);
      box(0x774328, k, y + ((i + 1) * h) / 5, z, w * 0.131, 0.23, 6.79);
    }
    for (let i = -2; i <= 2; i++) {
      box(0xfac06d, x + w * i * 0.18, h * 0.55, z + 3.07 * side, w * 0.053, h * 0.88, 0.31);
    }
    const a = x + side * w * 0.49;
    box(WARM, a, h + 0.5, z, 1.78, 1.84, 2.8);
    instance('cone', 0xf18725, a, h + 2.38, z, 1.62, 2.02, 1.62);
    beam(0xb77028, [a, h + 2, z], [a, h + 4.28, z], 0.065);
    lantern(a, h + 3.51, z, 0.34);
  }
  for (let i = 0; i < 6; i++) {
    box(STONE, x, (h * i) / 6, z, w + 0.85, 0.41, 6.51);
    box(WARM, x, (h * i) / 6 + 0.31, z, w + 0.93, 0.14, 6.79);
  }
  // Recessed turquoise bays, stepped cornices and a wraparound guardrail.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const level = ((j + 0.52) * h) / 6;
      for (const k of [-1.5, -0.5, 0.5, 1.5]) {
        const xx = x + w * k * 0.18;
        box(0x174456, xx, level, z + s * 3.04, w * 0.12, h * 0.1, 0.12);
        box(0x2a888e, xx, level, z + s * 3.12, w * 0.092, h * 0.078, 0.055);
        box(WARM, xx, level - h * 0.05, z + s * 3.18, w * 0.135, 0.102, 0.28);
      }
    }
    const rail = x + s * (w / 2 + 0.57);
    for (let j = -3; j <= 3; j++)
      beam(0x86b5ae, [rail, h + 0.65, z + j * 1.16], [rail, h + 1.73, z + j * 1.16], 0.04);
    for (const dy of [1.13, 1.73]) beam(WARM, [rail, h + dy, z - 3.48], [rail, h + dy, z + 3.48], 0.055);
  }
  box(0x5b4134, x, h + 0.18, z, w + 1.45, 0.75, 7.37);
  box(WARM, x, h + 0.57, z, w + 1.47, 0.16, 7.44);
  sign(title, x, h - 0.63, z + 3.74, 3.51, 0.96, 0, '#204557');
  art.block(x, z, w + 1.26, 7.26, h + 2);
}

// Open U-section swept along the true centerline of the ride. Shared by
// scenery and physics, so the raft stays on its lane even on the steep drop.
function slide(art, path, color, r, braces = true) {
  const positions = [],
    indices = [],
    canopy = [],
    paint = [];
  const N = 72,
    S = 24;
  const light = new T.Color(color),
    water = new T.Color(0x70def0),
    rim = new T.Color(0xffedb5);
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      axis = path.getPointAt(t),
      dir = path.getTangentAt(t);
    const right = new T.Vector3(dir.z, 0, -dir.x).normalize();
    const vertical = new T.Vector3().crossVectors(dir, right).normalize();
    // Extend the rim into a half canopy over the first descent.
    const cover = i < 29 && i % 7 !== 6;
    for (let j = 0; j <= S; j++) {
      const a = (j / S - 0.5) * Math.PI * 2;
      const p = axis
        .clone()
        .addScaledVector(right, r * Math.sin(a))
        .addScaledVector(vertical, r * (1 - Math.cos(a)));
      positions.push(...p.toArray());
      const tint =
        j === 6 || j === 18 || (i % 7 === 0 && i < 29) ? rim : Math.abs(j - S / 2) < 2 ? water : light;
      paint.push(...tint.toArray());
      if (i && j && ((j > 6 && j <= 18) || (cover && i % 7 !== 0))) {
        const k = i * (S + 1) + j;
        (j > 6 && j <= 18 ? indices : canopy).push(k - S - 2, k - 1, k, k - S - 2, k, k - S - 1);
      }
    }
    if (i % 12 === 6 && braces && axis.y > 1.7 && dir.z > 0.59) {
      const [x, y, z] = axis.toArray();
      art.beam(0x338795, [x, 0.21, z], [x, y - 0.46, z], 0.15);
      art.box(0x2b7981, x, y - 0.39, z, r * 1.42, 0.165, 0.26);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(paint, 3));
  geo.setIndex([...indices, ...canopy]);
  geo.computeVertexNormals();
  mesh(art.root, geo, new T.MeshPhongMaterial({ side: T.DoubleSide, vertexColors: true, shininess: 63 }));
  return (visible) => geo.setDrawRange(0, indices.length + (visible ? canopy.length : 0));
}
// The runout is a shallow tiled catch pool. All lanes finish in water,
// with small wavelets travelling into the spillway below the last bend.
function runout(art, x, width, length, extra = 0) {
  const center = (length - extra) / 2 - 0.16;
  length += extra;
  art.block(x, center, width + 0.3, length + 0.25);
  art.box(0x147986, x, 0.387, center, width + 0.23, 0.138, length + 0.21);
  const count = Math.ceil(width / 0.48);
  for (let i = 0; i < count; i++) {
    const east = x - width / 2 + (width * (i + 0.5)) / count;
    art.box(
      i % 2 ? 0xffefc6 : 0x4eabc7,
      east,
      0.488,
      center + length * 0.5,
      width / count - 0.01,
      0.256,
      0.21
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      art.box(
        i % 2 ? 0xeff4e1 : 0x3786a9,
        x + (side * width) / 2,
        0.52,
        ((i + 0.5) * length) / 11 - 0.16 - extra,
        0.22,
        0.34,
        length / 11 - 0.006
      );
    }
  }
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, span: { value: width }, lanes: { value: width > 8 ? 6 : 1 } },
    vertexShader: `varying vec2 v;
    void main(){
      v=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform float clock,span,lanes;
    varying vec2 v;
    void main(){
      vec2 pt=v*vec2(span,6.);
      vec2 a=pt+vec2(0.,clock*1.3);
      float n=sin(4.*a.y+1.43*sin(a.x*4.+clock))*.56+sin(a.x*5.+cos(a.y*3.3))*.38;
      float d=abs(fract(v.x*lanes)-.5);
      float froth=1.-smoothstep(.03,.35,abs(v.y-.21+sin(v.x*42.+clock)*.027)+d*.52+n*.14);
      vec3 water=mix(vec3(.014,.35,.64),vec3(.084,.78,.74),v.y*.27+.47+n*.22);
      water+=.43*smoothstep(.77,.96,n)+.75*froth;
      gl_FragColor=vec4(water,1.);
      #include <colorspace_fragment>
    }`,
  });
  const pond = mesh(
    art.root,
    new T.PlaneGeometry(width, length).rotateX(-Math.PI / 2),
    mat,
    x,
    0.562,
    center
  );
  pond.castShadow = false;
  return (t) => {
    mat.uniforms.clock.value = t;
  };
}

function river(art) {
  const vertices = [],
    idx = [];
  for (let i = 0; i <= 144; i++) {
    for (const off of [-2.22, 2.22]) vertices.push(...riverAt(i / 144, off).toArray());
    const j = i * 2;
    if (i) idx.push(j - 2, j - 1, j, j - 1, j + 1, j);
    if (i % 3 === 0) {
      const a = riverAt(i / 144, 2.5),
        b = riverAt((i + 3) / 144, 2.5);
      art.beam(0x72bed2, a.toArray(), b.toArray(), 0.33);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  mesh(art.root, g, new T.MeshPhongMaterial({ side: T.DoubleSide, color: 0x24c5cc, shininess: 82 }));
  for (const t of [0.2, 0.45, 0.72]) {
    const l = riverAt(t, -2.31),
      r = riverAt(t, 2.31);
    for (const a of [l, r]) art.beam(BRICK, a.toArray(), [a.x, 4, a.z], 0.09);
    art.garland([l.x, 4, l.z], [r.x, 4, r.z], 3, 0.85);
  }
}
function pool(art) {
  art.box(0xeaac69, 0, 0.41, -1, 16.9, 0.35, 20);
  art.block(0, -1, 16.8, 20);
  const plane = new T.PlaneGeometry(16, 19.4, 18, 72).rotateX(-Math.PI / 2);
  const surface = mesh(
    art.root,
    plane,
    new T.MeshPhongMaterial({ color: 0x19c3d5, shininess: 90, side: T.DoubleSide }),
    0,
    0.66,
    -1
  );
  const attr = plane.attributes.position;
  surface.castShadow = false;
  for (let k = 0; k < 2; k++) {
    const s = k ? 1 : -1;
    for (let i = 0; i < 12; i++)
      art.box(i % 2 === 0 ? 0xffffc7 : 0x1476be, s * 8.21, 0.74, i * 1.63 - 10, 0.4, 0.2, 1.62);
  }
  return (t) => {
    for (let i = 0; i < attr.count; i++) {
      const z = attr.getZ(i);
      attr.setY(i, 0.166 * Math.sin(z * 0.76 - t * 2.3) + 0.084 * Math.cos(z * 1.26 - t * 3.3));
    }
    attr.needsUpdate = true;
    plane.computeVertexNormals();
  };
}

function funnel(art) {
  const a = Math.cos((1.63 * Math.PI) / 2.65) * 1.21;
  const entry = track([
    [10.2, 14, -11],
    [7, 13, -11.6],
    [4.36, 8.8, -12.8],
    [4.2, 4.5, -15.7],
    [8 + 6.37 * Math.sin(a), 8.76 - 6.37 * Math.cos(a), -18.09],
  ]);
  const flume = new T.TubeGeometry(entry, 64, 1.36, 32, false);
  flume.setDrawRange(0, 54 * 32 * 6);
  const chute = mesh(
    art.root,
    flume,
    new T.MeshPhongMaterial({ color: 0x148fab, side: T.DoubleSide, shininess: 92 })
  );
  const trim = new T.TorusGeometry(1.35, 0.078, 8, 40);
  const band = new T.MeshPhongMaterial({ color: WARM, emissive: 0x6b3218 });
  for (let i = 0; i < 10; i++) {
    const p = entry.getPointAt(i * 0.093);
    const hoop = mesh(art.root, trim, band);
    hoop.position.copy(p);
    hoop.lookAt(p.clone().add(entry.getTangentAt(i * 0.093)));
    if (i % 4 === 0) {
      art.beam(0x2b8798, [p.x, 0.32, p.z], [p.x, p.y - 1.31, p.z], 0.15);
      art.block(p.x, p.z, 0.34, 0.34, p.y);
    }
  }

  const root = group(art.root, 8, 8.76, -23);
  // Axis points towards +Z. The raft swings inside the tapered shell.
  const shell = new T.CylinderGeometry(7.5, 2.3, 11, 56, 16, true).rotateX(Math.PI / 2);
  const pos = shell.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getY(i), pos.getX(i));
    colors.push(...new T.Color(Math.sin(8 * a + pos.getZ(i) * 0.26) > 0 ? 0xff8c24 : 0xffcf39).toArray());
  }
  shell.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  mesh(root, shell, new T.MeshPhongMaterial({ side: T.DoubleSide, vertexColors: true }));
  for (const dir of [-1, 1]) {
    mesh(
      root,
      new T.TorusGeometry(dir === 1 ? 7.5 : 2.3, 0.22, 8, 56),
      new T.MeshLambertMaterial({ color: 0xb83417 }),
      0,
      0,
      dir * 5.5
    );
  }
  for (let i = 0; i < 4; i++) art.beam(0x2b8798, [4.5 + 2.5 * i, 0.3, -22], [6 + 1.44 * i, 5, -22], 0.243);
  art.block(8, -23, 14.8, 11.3, 16);
  return { entry, chute };
}

function tunnel(art) {
  const glass = new T.MeshPhongMaterial({
    side: T.DoubleSide,
    color: 0x6de8fa,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    shininess: 97,
  });
  mesh(
    art.root,
    new T.CylinderGeometry(2.27, 2.27, 17.6, 32, 1, true).rotateX(Math.PI / 2),
    glass,
    -8,
    3.11,
    -24
  );
  const sea = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec3 pos;
      void main(){
        pos=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec3 pos;uniform float uTime;
      void main(){
        vec2 q=pos.xz*.71+pos.y*.044;
        float t=uTime*.53;
        float band=sin(q.x*.43+sin(q.y*.44+t))*cos(q.x*.79+q.y*.13+t);
        float shaft=smoothstep(-.7,.95,band)*.29;
        float edge=smoothstep(-3.,4.8,pos.y);
        for(int i=0;i<4;i++)q+=vec2(cos(q.y+t),sin(q.x+t))*.81;
        vec3 col=mix(vec3(.004,.066,.143),vec3(.016,.43,.51),edge*.77+shaft);
        float glow=exp(-dot(pos.xz*vec2(.28,.1),pos.xz*vec2(.28,.1)));
        col+=mix(vec3(.014,.05,.12),vec3(.39,.61,.49),glow)*edge;
        col+=.061*pow(.5+.5*sin(7.*pos.x+.8*sin(t*1.5+pos.z)),8.);
        col+=vec3(.105,.21,.22)*smoothstep(.76,.98,abs(sin(q.x)*cos(q.y)))*edge;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const tank = mesh(art.root, new T.BoxGeometry(8.5, 10.7, 22), sea, -8, 5, -25.95);
  tank.castShadow = false;
  // The glass tube runs through the tank; take the south and north end panels
  // off the box to leave both entrances open.
  tank.geometry.setDrawRange(0, 24);
  for (const s of [-1, 1]) {
    art.box(0x326a73, -8 + s * 3.32, 3.14, -15, 1.77, 5.84, 0.54);
    art.box(0xefb765, -8 + s * 3.35, 6.22, -15, 1.88, 0.41, 0.79);
    art.block(-8 + s * 3.32, -24, 1.8, 18, 6.3);
  }
  art.box(0x277276, -8, 8.29, -15, 8.53, 4.42, 0.61);
  art.sign('鲨鱼穿越', -8, 7.82, -14.65, 4.32, 1.2);
  art.box(0x29bed7, -8, 1.15, -24, 3.07, 0.37, 17.73);
  // Carry the glass on two side arches. The middle of the skylight
  // remains clear along the full length of the photo corridor.
  const rib = new T.TorusGeometry(2.27, 0.074, 10, 40, Math.PI * 1.26).rotateZ(0.87 * Math.PI);
  const frame = new T.MeshPhongMaterial({ color: 0x206b79, shininess: 86 });
  for (let j = 0; j < 9; j++) {
    const arc = mesh(art.root, rib, frame, -8, 3.08, -32.52 + j * 2.1);
    arc.name = 'tunnel-rib';
  }
  art.block(-8, -24.61, 4.51, 17.17, 5.4);
  return (t) => {
    sea.uniforms.uTime.value = t;
  };
}

function splash(art) {
  for (let j = 0; j < 6; j++) {
    const x = 24.3 + j * 0.86;
    art.beam(colors[j], [x, 0.42, 14.6], [x, 4.64, 14.6], 0.16);
    art.beam(colors[j], [x, 4.64, 14.6], [x, 4.64, 15.4], 0.17);
    for (const y of [0.65, 3.93, 4.33]) art.instance('pole', 0xfaf7e4, x, y, 14.6, 0.193, 0.085, 0.193);
    art.instance('pole', 0x23516a, x, 4.4, 15.4, 0.244, 0.08, 0.244);
    art.instance('pole', colors[j], x, 4.51, 15.4, 0.29, 0.2, 0.29);
  }
  art.block(26.4, 14.7, 5.1, 0.4, 4.2);
  art.box(0x53ccdc, 26.4, 0.399, 16, 7, 0.12, 4);
  for (const x of [24.2, 28.6]) art.instance('pole', 0xff8545, x, 0.56, 17.6, 0.57, 0.16, 0.57);
}

export function buildPark(art) {
  const rng = random(176),
    birds = flock(art.root);
  hills(art, 6);
  tower(art, -23, -19, 23.69, 6.4, '公主塔');
  tower(art, 20, -22, 13.1, 10.3, '海神塔');
  const capsule = buildCapsule(art);
  const splashdown = runout(art, -23, 3.35, 5.64, 3.42);
  const finishLine = runout(art, 20, 11.94, 4.71);
  art.block(-23, -5.4, 2.43, 19.57);
  const roofs = [];
  const races = colors.map((color, i) => {
    const x = raceX(i);
    const path = track([
      [x, 14.07, -18.37],
      [x, 13.55, -16.34],
      [x, 8.13, -12],
      [x, 7.09, -10],
      [x, 6.98, -8],
      [x, 3.9, -5],
      [x, 2.11, -1],
      [x, 1.16, 1.6],
      [x, 0.76, 3.6],
    ]);
    roofs.push(slide(art, path, color, 0.878, i % 2 === 0));
    return path;
  });
  art.block(20, -7.37, 11.36, 22.25);
  const tank = tunnel(art);
  const horn = funnel(art);
  splash(art);
  river(art);
  const waves = pool(art);
  for (let i = 0; i < 58; i++) {
    const a = (TAU * i) / 58;
    const r = 41.6 + rng() * 2;
    art.plant(
      i % 3 ? 'FarPalm' : 'SeaAlmond',
      Math.cos(a) * r,
      Math.sin(a) * r,
      0.81 + rng() * 0.86,
      a,
      false
    );
    if (i % 2 === 0) art.plant('BeachHibiscus', Math.cos(a) * 34, Math.sin(a) * 34, 1.2, a, false);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = 7.5 + i * 6.2;
      art.plant('CoconutPalm', s * 11.4, z, 0.93 + rng() * 0.29, rng() * TAU);
      art.plant('BeachHibiscus', s * 11.8, z + 0.74, 0.91);
    }
    for (let j = 0; j < 3; j++) umbrella(art, s * (15 + j * 4.5), 12.63, j % 2 === 1, 0.84);
    art.beam(BRICK, [s * 5.82, 0.33, 23.3], [s * 5.82, 6.53, 23.3], 0.294);
    art.block(s * 5.82, 23.3, 0.57, 0.57);
  }
  art.garland([-5.82, 6.51, 23.3], [5.82, 6.51, 23.3], 7);
  art.sign('亚特兰蒂斯水世界', 0, 6.6, 23.46, 6.48, 1.19);
  for (const [x, z, name] of [
    [-20, 6, '放手一搏'],
    [12.6, 6, '章鱼竞速'],
    [13, -15.43, '旋风大喇叭'],
    [-10.9, -13, '鲨鱼穿越'],
    [-26, 18, '极速漂流河'],
    [5, 10, '造浪池'],
    [25.52, 20.26, '嬉水童趣'],
  ]) {
    art.sign(name, x, 2.38, z + 0.084, 2.73, 0.76);
    art.beam(BRICK, [x, 0.36, z], [x, 2, z], 0.068);
    art.block(x, z, 0.21, 0.16);
  }
  return {
    capsule,
    horn,
    races,
    coverLanes(visible) {
      roofs.forEach((show) => show(visible));
    },
    riverAt,
    update(t) {
      waves(t);
      birds(t);
      tank(t);
      splashdown(t);
      finishLine(t);
    },
    game: ride,
  };
}
