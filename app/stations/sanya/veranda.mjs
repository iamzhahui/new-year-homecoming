import * as T from 'three';
import { clamp, random, sunshine, TAU, smooth, lerp } from './atlas.mjs';
import { canvasMap, group, mesh } from './props.mjs';
import { sculpt } from './people.mjs';
import { floret } from './card.mjs';

const red = 0xc9351b,
  gold = 0xffbf45,
  rope = 0xe5bc72,
  rosewood = 0x773824;
const paint = () => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });

function coconut(stage, choice) {
  const cup = group(stage);
  const p = sculpt(cup, paint());
  const rind = [0x88ae21, 0xf9a424, 0x4d972f][choice];
  p.oval(rind, 0, 0.126, 0, 0.133, 0.136, 0.133);
  p.roll(0xe4be83, 0, 0.229, 0, 0.084, 0.122, 0.064);
  p.roll(0xffefbf, 0, 0.267, 0, 0.075, 0.084, 0.016);
  p.roll(0x71371f, 0, 0.276, 0, 0.024, 0.024, 0.004);
  p.roll(0x936b44, 0, 0.279, 0, 0.017, 0.017, 0.002);
  for (let i = 0; i < 13; i++) {
    const a = (i * TAU) / 13;
    p.oval(0xf1d59f, 0.055 * Math.sin(a), 0.275, 0.055 * Math.cos(a), 0.001, 0.0006, 0.011, 0, a + 0.24);
  }
  for (let i = 0; i < 11; i++) {
    const a = (i * TAU) / 11;
    p.oval(
      i % 3 ? rind : 0xa2b12a,
      0.105 * Math.sin(a),
      0.123,
      0.105 * Math.cos(a),
      0.032,
      0.102,
      0.031,
      0.036 * Math.cos(a),
      a,
      0
    );
  }
  p.roll(0xfcf5d6, -0.02, 0.322, 0, 0.006, 0.006, 0.156, 0, 0, 0.35);
  for (let j = 0; j < 5; j++)
    p.roll(red, -0.006 - j * 0.009, 0.286 + j * 0.024, 0, 0.0064, 0.0064, 0.009, 0, 0, 0.35);
  // Bent drinking end. The camera approaches the straw, not the shell.
  const straw = new T.CatmullRomCurve3(
    [
      [-0.04, 0.378, 0],
      [-0.049, 0.402, 0.004],
      [-0.054, 0.409, 0.028],
      [-0.054, 0.406, 0.212],
    ].map((v) => new T.Vector3(...v))
  );
  const tube = new T.TubeGeometry(straw, 48, 0.0058, 12, false);
  const color = [];
  for (let i = 0; i < tube.attributes.uv.count; i++) {
    const u = tube.attributes.uv.getX(i);
    new T.Color((u * 9) % 1 < 0.36 ? red : 0xfff6d6).toArray(color, 3 * i);
  }
  tube.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  mesh(cup, tube, paint());
  p.roll(0xf1d68a, 0.061, 0.288, 0, 0.003, 0.003, 0.131, 0, 0, -0.46);
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8;
    p.oval(
      j % 2 ? 0xeb3c27 : 0xff8d20,
      0.09 + 0.031 * Math.sin(a),
      0.348,
      0.031 * Math.cos(a),
      0.034,
      0.011,
      0.035,
      0.21 * Math.cos(a),
      a,
      -0.31
    );
  }
  p.oval(0xffca43, 0.09, 0.36, 0, 0.009, 0.012, 0.009);
  p.oval(0xfff0b8, 0, 0.114, 0.132, 0.056, 0.056, 0.006);
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5;
    p.oval(red, 0.024 * Math.sin(a), 0.114 + 0.024 * Math.cos(a), 0.139, 0.013, 0.02, 0.006, 0, 0, -a);
  }
  p.oval(gold, 0, 0.114, 0.146, 0.012, 0.012, 0.004);
  p.finish();
  return cup;
}

// A right hand reaches from the edge of the frame. The palm follows
// the rind while the thumb closes on the front and the fingers curl behind.
function drinkingHand(stage) {
  const hand = group(stage);
  hand.name = 'coconut-grip';
  const skin = 0xe4a172,
    warm = 0xd48963;
  const palm = sculpt(hand, paint());
  palm.oval(skin, 0.142, 0.119, 0.029, 0.035, 0.068, 0.069, -0.33);
  palm.oval(skin, 0.109, 0.143, 0.094, 0.026, 0.03, 0.062, 0.15, -0.79, -0.16);
  palm.oval(skin, 0.068, 0.155, 0.129, 0.038, 0.019, 0.018, 0, 0.34, 0.18);
  palm.oval(0xf7c7a8, 0.052, 0.16, 0.143, 0.018, 0.011, 0.004, 0, 0.24, 0.18);
  for (let i = 0; i < 4; i++) {
    const h = 0.175 - i * 0.031;
    palm.oval(skin, 0.128, h, -0.049, 0.024, 0.017, 0.047, 0.05, 0.34);
    palm.oval(i === 3 ? warm : skin, 0.083, h + 0.002, -0.102, 0.059, 0.016, 0.017, 0, -0.53, 0.02);
  }
  palm.finish();
  const arm = group(hand, 0.148, 0.088, 0.061);
  const fore = sculpt(arm, paint());
  fore.roll(skin, 0, 0.225, 0, 0.064, 0.034, 0.48);
  fore.roll(0xd44323, 0, 0.37, 0, 0.074, 0.068, 0.19);
  fore.roll(gold, 0, 0.277, 0, 0.068, 0.068, 0.018);
  fore.roll(0x138f95, 0, 0.077, 0, 0.045, 0.045, 0.025);
  fore.roll(gold, 0, 0.061, 0, 0.044, 0.044, 0.006);
  fore.finish();
  const axis = new T.Vector3(0, 1, 0),
    to = new T.Vector3();
  return (cup, reach, eye) => {
    hand.visible = reach > 0;
    if (!hand.visible) return;
    hand.position.copy(cup.position);
    hand.position.x += 0.51 * (1 - reach);
    hand.position.z += 0.78 * (1 - reach);
    hand.position.y -= 0.07 * (1 - reach);
    hand.quaternion.copy(cup.quaternion);
    to.set(eye.x + 0.4, eye.y - 0.65, eye.z + 0.06)
      .sub(hand.position)
      .applyQuaternion(hand.quaternion.clone().invert())
      .sub(arm.position);
    arm.scale.y = Math.max(0.84, to.length() / 0.44);
    arm.quaternion.setFromUnitVectors(axis, to.normalize());
  };
}
function lantern(stage, x, y, size) {
  const g = group(stage, x, y, 0);
  g.scale.setScalar(size);
  const mat = paint();
  mat.emissive.setHex(0x671501);
  const p = sculpt(g, mat);
  p.oval(0xff411d, 0, -0.2, 0, 0.148, 0.171, 0.148);
  for (const end of [-1, 1]) {
    p.roll(gold, 0, -0.2 + 0.154 * end, 0, 0.078, 0.078, 0.025);
    p.loop(0xffb022, 0, -0.2 + 0.121 * end, 0, 0.108, 0.007, Math.PI / 2);
  }
  for (let i = 0; i < 6; i++) p.loop(0xed691f, 0, -0.2, 0, 0.149, 0.0034, 0, (i * Math.PI) / 6);
  p.roll(gold, 0, -0.39, 0, 0.01, 0.01, 0.068);
  p.roll(red, 0, -0.457, 0, 0.016, 0.031, 0.112);
  p.oval(gold, 0, -0.406, 0, 0.026, 0.026, 0.026);
  p.finish();
  return g;
}

function chimes(stage) {
  const bar = group(stage);
  const p = sculpt(bar, paint());
  p.roll(0x4a4230, 0, -0.06, 0, 0.006, 0.006, 0.12);
  p.roll(0xb94319, 0, -0.13, 0, 0.031, 0.117, 0.071);
  p.roll(gold, 0, -0.167, 0, 0.124, 0.124, 0.012);
  p.roll(rope, 0, -0.34, 0, 0.004, 0.004, 0.34);
  p.oval(red, 0, -0.529, 0, 0.02, 0.023, 0.02);
  p.box(0xf6ceb1, 0, -0.61, 0, 0.043, 0.13, 0.004);
  p.box(red, 0, -0.61, 0.0025, 0.03, 0.112, 0.003);
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6,
      x = 0.086 * Math.cos(a),
      z = 0.086 * Math.sin(a);
    p.roll(rope, x, -0.191, z, 0.002, 0.002, 0.05);
    p.roll([0xfbb642, 0x1da4a1, 0xff781c][j % 3], x, -0.33 + j * 0.003, z, 0.015, 0.015, 0.259 - j * 0.015);
    p.roll(gold, x, -0.448 + j * 0.0105, z, 0.016, 0.016, 0.009);
  }
  p.finish();
  return bar;
}

function windowSeat(stage, options, kit) {
  const hut = group(stage);
  const still = group(hut);
  const wood = sculpt(still, paint());
  for (let i = 0; i < 22; i++) {
    wood.box(i % 2 ? 0x9e5234 : 0x884526, 0, 0.32, -0.55 + i * 0.18, 6, 0.073, 0.176);
  }
  for (const s of [-1, 1]) {
    wood.box(rosewood, s * 2.64, 1.73, 0, 0.16, 3, 0.15);
    wood.box(rope, s * 2.64, 1.08, 0, 0.179, 0.076, 0.17);
    wood.box(rosewood, s * 2.33, 2.48, 0, 0.14, 0.84, 0.127, 0, 0, s * -0.79);
  }
  wood.box(rosewood, 0, 2.89, 0, 5.51, 0.13, 0.17);
  wood.box(0xd59556, 0, 2.953, 0, 5.51, 0.047, 0.202);
  wood.box(0xa55f35, 0, 0.944, 0.71, 5.6, 0.108, 1.39);
  wood.box(gold, 0, 1.001, 0.065, 5.6, 0.012, 0.018);
  for (let i = 0; i < 22; i++)
    wood.box(i % 3 ? 0xbe7740 : 0xb96631, 0, 1.0, 0.106 + i * 0.059, 5.6, 0.013, 0.057);
  wood.finish();
  const left = lantern(hut, -1, 2.51, 1.39);
  const chime = chimes(hut);
  const mat = sculpt(hut, paint());
  mat.roll(0x73391a, 0, 1.012, 0, 0.18, 0.18, 0.011);
  for (let i = 0; i < 12; i++)
    mat.loop(i % 2 ? 0xeaad54 : 0xfac366, 0, 1.019, 0, 0.016 + i * 0.013, 0.005, Math.PI / 2);
  const tray = mat.finish();

  const print = group(hut);
  if (options.print) {
    const map = new T.Texture(options.print);
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    const ratio = options.print.width / options.print.height;
    const w = Math.min(0.36, 0.31 * ratio),
      h = w / ratio;
    const board = sculpt(print, paint());
    board.box(0xffe2a2, 0, h * 0.5 + 0.017, 0, w + 0.018, h + 0.018, 0.012);
    board.box(rosewood, 0, 0.015, 0, 0.411, 0.03, 0.13);
    board.finish();
    mesh(print, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), 0, h * 0.5 + 0.017, 0.008);
    print.rotation.set(-0.14, 0.17, 0);
  } else {
    const blossom = mesh(print, kit.BeachHibiscus, paint());
    blossom.scale.setScalar(0.31);
    const vase = sculpt(print, paint());
    vase.roll(0x147c78, 0, 0.043, 0, 0.089, 0.067, 0.101);
    vase.roll(rope, 0, 0.099, 0, 0.091, 0.091, 0.012);
    vase.finish();
  }
  const paper = canvasMap(256, 256, (c) => {
    c.scale(2, 2);
    floret(c, 64, 64, options.cut?.length ? options.cut : [1, 3, 5, 7, 9, 11], '#ce331c');
  });
  const flower = mesh(
    hut,
    new T.PlaneGeometry(0.32, 0.32),
    new T.MeshBasicMaterial({
      map: paper,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    })
  );
  const cord = mesh(
    hut,
    new T.CylinderGeometry(0.004, 0.004, 0.58, 5),
    new T.MeshLambertMaterial({ color: rope })
  );
  const palm = mesh(hut, kit.CoconutPalm, paint(), -3.65, -0.7, -1.26);
  palm.rotation.y = 2.44;
  const glow = new T.PointLight(0xffac5b, 1.8, 3.74, 1.85);
  hut.add(glow);
  return {
    hut,
    light: glow,
    arrange(t, width, ring) {
      const inner = clamp(width, 0.42, 1.66);
      const sway = Math.sin(t * 1.65);
      left.position.set(-inner * 0.83, 2.69, 0);
      left.rotation.z = sway * 0.049;
      chime.position.set(inner * 0.82, 2.69, 0);
      chime.rotation.z = 0.063 * sway + 0.185 * ring * Math.sin(t * 11);
      chime.rotation.y = 0.33 * Math.sin(t * 0.83);
      const flowerX = -inner * 0.54;
      flower.position.set(flowerX, 2.31, -0.016);
      flower.rotation.y = 0.26 * sway;
      flower.scale.setScalar(Math.min(1, inner / 0.9));
      cord.position.set(flowerX, 2.71, -0.016);
      cord.scale.y = 1.11;
      print.position.set(-inner * 0.334, 1.018, 0.76);
      print.scale.setScalar(Math.min(1, inner / 0.7));
      tray.position.set(inner * 0.251, 0, 0.805);
      glow.position.set(-0.12, 1.89, 1.27);
      return tray.position.x;
    },
  };
}

const colors = [0xffb036, 0x29efa9, 0xff4c56, 0x83cfff, 0xfc73cb, 0xffea6c];

// A note determines a colour, the shape of a burst and its reflection.
// The reflection breaks up as the small waves move through it.
function blooms(stage, low, still) {
  const n = low ? 40 : 76,
    pool = 4,
    glints = 22,
    trail = still ? 0 : low ? 2 : 4,
    count = pool * (n * (1 + trail) + glints);
  const shape = new T.SphereGeometry(1, 5, 4);
  const material = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.85,
  });
  const stars = new T.InstancedMesh(shape, material, count);
  stars.frustumCulled = false;
  stage.add(stars);
  const dummy = new T.Object3D(),
    color = new T.Color(),
    rng = random(2762);
  const bursts = [];
  const seeds = Array.from({ length: n }, (_, j) => {
    const angle = j * 2.39996;
    const polar = Math.acos(1 - (2 * j) / n),
      r = 0.82 + 0.34 * rng();
    return [
      r * Math.sin(polar) * Math.cos(angle),
      r * Math.cos(polar),
      r * Math.sin(polar) * Math.sin(angle),
    ];
  });
  function emit(note, i, width) {
    if (bursts.length >= pool) bursts.shift();
    bursts.push({
      t: 0,
      x: (i % 2 ? 1 : -1) * (2.75 + 0.7 * (i % 3)) * Math.min(width, 1.62),
      y: 7 + (note % 3) * 1.88,
      z: -33 - 2 * (i % 4),
      note,
      c: new T.Color(colors[note]),
    });
  }
  let active = 0;
  function dot(x, y, z, w, h, d, c) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    stars.setMatrixAt(active, dummy.matrix);
    stars.setColorAt(active, c);
    active++;
  }
  function frame(dt, s) {
    active = 0;
    for (const b of bursts) {
      b.t += dt;
      if (b.t > 2.45) continue;
      const t = b.t;
      const u = still ? 1 : 1 - Math.exp(-t * 2.9);
      const radius = 3.7 * u;
      const envelope = clamp(2.37 - t) * clamp(t * 5);
      const light = 1 + 0.47 * clamp(1 - t);
      for (let j = 0; j < n; j++) {
        const angle = (j * TAU) / n;
        let [x, y, z] = seeds[j];
        if (b.note % 3 === 1) {
          x = Math.sin(angle);
          y = Math.cos(angle);
          z = Math.sin(angle * 4) * 0.24;
        } else if (b.note % 3 === 2) {
          const r = 0.72 + 0.28 * Math.sin(5 * angle);
          x = Math.sin(angle) * r;
          y = Math.cos(angle) * r;
          z = Math.sin(angle * 5) * 0.36;
        }
        const fade = still ? 1 : 0.64 + 0.36 * Math.sin(s * 7 + j);
        const scale = (0.087 + fade * 0.056) * envelope;
        const fall = still ? 0 : t * t * 0.8;
        color.copy(b.c).multiplyScalar(light);
        const px = b.x + radius * x,
          py = b.y + radius * y - fall,
          pz = b.z + radius * z;
        dot(px, py, pz, scale, scale * (1 + fall * 0.44), scale, color);
        for (let k = 1; k <= trail; k++) {
          const age = Math.max(0, t - k * 0.046);
          const r = 3.7 * (1 - Math.exp(-age * 2.9));
          color.multiplyScalar(0.65);
          const w = scale * (1 - k * 0.128);
          dot(b.x + r * x, b.y + r * y - age * age * 0.8, b.z + r * z, w, w, w, color);
        }
      }
      for (let j = 0; j < glints; j++) {
        const f = j / glints;
        const x = b.x * (0.96 - f * 0.82) + 0.37 * Math.sin(s * 3.7 + j * 6.1);
        const z = b.z * (0.96 - f * 0.88);
        color.copy(b.c).multiplyScalar(0.36 * envelope);
        dot(x, 0.058, z, (0.1 + 0.37 * Math.sin(j * 0.46 + s) ** 2) * u, 0.019, 0.086, color);
      }
    }
    stars.count = active;
    stars.visible = active > 0;
    if (active) {
      stars.instanceMatrix.needsUpdate = true;
      stars.instanceColor.needsUpdate = true;
    }
  }
  return { emit, frame };
}

function beach(stage, kit) {
  const shore = group(stage);
  const p = sculpt(shore, paint());
  p.oval(0xffdb99, 0, -0.55, 1.98, 12, 0.98, 5.06);
  p.box(0x984e27, 0, 0.669, 0.027, 1.94, 0.092, 0.51);
  // An open seaside bench keeps the traveller's pack and the coconut visible.
  p.box(0xbe7548, 0, 0.613, 0.214, 1.94, 0.09, 0.068);
  p.roll(0x704029, 0.218, 0.834, 0.056, 0.057, 0.057, 0.266);
  p.roll(0xd58d46, 0.218, 0.979, 0.056, 0.206, 0.206, 0.042);
  p.loop(0xffb331, 0.218, 1, 0.056, 0.194, 0.008, Math.PI / 2);
  for (const x of [-0.78, 0.78]) {
    p.box(rosewood, x, 0.738, 0.255, 0.074, 0.77, 0.082);
    p.box(rosewood, x, 0.546, -0.15, 0.074, 0.27, 0.081);
    p.roll(gold, x, 1.125, 0.245, 0.057, 0.057, 0.05);
  }
  for (let j = 0; j < 12; j++) {
    const x = -2.14 + j * 0.39;
    p.oval(j % 2 ? 0xf9eca7 : 0xf49075, x, 0.25, -1.17, 0.046, 0.041, 0.045);
  }
  p.finish();
  for (const s of [-1, 1]) {
    const tree = mesh(shore, kit.CoconutPalm, paint(), s * 2.65, 0.25, -0.66);
    tree.rotation.y = s * 2.57;
    tree.scale.setScalar(s > 0 ? 0.86 : 1.17);
    const bush = mesh(shore, kit.BeachHibiscus, paint(), s * 1.77, 0.3, 0.08);
    bush.scale.setScalar(0.84);
    lantern(shore, s * 0.804, 1.15, 0.32).position.z = 0.394;
  }
  const glow = new T.PointLight(0xffa848, 1.36, 4);
  glow.position.set(-0.47, 1.89, 1.32);
  shore.add(glow);
  return { shore, glow };
}

const flavours = [
  '清甜的青椰|Fresh coconut',
  '金椰有一股奶香|Creamy golden coconut',
  '冰椰，凉快！|Ice-cold coconut',
];
export function veranda({ root, actor, start, cam, kit, options, prefs, audio, focus, update }) {
  const choice = options.choice ?? 0;
  const notes = options.tune?.length ? options.tune : [0, 2, 1, 3, 4, 2, 5];
  const phase = options.phase || 'live';
  const lamp = () => sunshine(Date.now(), phase).night;
  // This is a miniature keepsake looking out to sea, beyond the navigable bay.
  const dir = sunshine(Date.now(), 'dusk').heading;
  const stage = group(root, 0, 0, 115, -dir);
  const deck = windowSeat(stage, options, kit);
  const sand = beach(stage, kit);
  const cup = coconut(stage, choice);
  cup.name = 'coconut';
  const grip = drinkingHand(stage);
  const ray = new T.Raycaster();
  const sparks = blooms(stage, prefs.low, prefs.still);
  const at = new T.Vector3(),
    mouth = new T.Vector3(),
    tip = new T.Vector3(-0.054, 0.406, 0.212);
  const reduced = prefs.still;
  let seat = 0,
    yaw = 0,
    tilt = 0,
    sip = 0,
    wait = 0,
    noteIndex = 0,
    playing = false,
    afterglow = 0,
    now = 0,
    afterSip = 0,
    drank = false;
  let width = 1,
    ring = 0,
    last = '';
  actor.body.visible = false;
  actor.shade.visible = false;
  const mode = () => (playing || afterglow > 0 ? 'night' : phase);
  function announce() {
    const status =
      sip > 0
        ? '端起椰子 · 慢慢喝|A slow sip'
        : playing
          ? options.tune?.length
            ? '你的风铃在海上开花了|Your tune lights up the bay'
            : '海风奏了一支小曲|A tune on the breeze'
          : afterSip > 0
            ? flavours[choice]
            : seat
              ? '沙滩长椅|Beach bench'
              : '窗边木桌|Window seat';
    const key = status + mode() + seat + drank;
    if (key === last) return;
    last = key;
    update({
      title: start.name,
      phase: mode(),
      quiet: true,
      hint: sip > 0 ? '' : '点椰子喝一口 · 拖动环顾|Tap the coconut · Drag to look',
      status,
      stick: false,
      action: sip > 0 ? null : '起身|Get up',
      actions:
        sip > 0
          ? []
          : [
              ['sip', '喝一口|Sip'],
              ['seat', seat ? '回窗边|Window' : '坐沙滩|Beach'],
              ['tune', playing ? '收起花火|End show' : '风铃花火|Chime show'],
            ],
    });
  }
  function action(code) {
    if (sip > 0) return;
    if (code === 'seat') {
      seat = 1 - seat;
      yaw = tilt = sip = 0;
      afterSip = 0;
      audio.cue('mark');
    } else if (code === 'sip') {
      audio.note(1);
      sip = 2.84;
      afterSip = 4.25;
    } else if (code === 'tune') {
      playing = !playing;
      noteIndex = wait = afterglow = 0;
    } else if (code !== 'assist') {
      audio.cue('mark');
      this.result = {
        title: '椰影海风|Coconut breeze',
        score: 1,
        detail:
          '收好这片海色。制作年笺时，可以加上椰影相框了。|Your postcard can now wear a palm-leaf frame.',
      };
    }
    announce();
  }
  announce();
  const dark = lamp();
  return {
    get chimeShow() {
      return playing || afterglow > 0;
    },
    get phase() {
      return mode();
    },
    action,
    tap(x, y) {
      cam.updateMatrixWorld();
      stage.updateMatrixWorld();
      ray.setFromCamera({ x, y }, cam);
      if (ray.intersectObject(cup, true).length) action('sip');
    },
    look(dx, dy) {
      yaw = clamp(yaw + 0.0027 * dx, -0.65, 0.65);
      tilt = clamp(tilt + 0.0028 * dy, -0.44, 0.28);
    },
    frame(dt, t, input) {
      now += dt;
      wait -= dt;
      afterglow = Math.max(0, afterglow - dt);
      afterSip = Math.max(0, afterSip - dt);
      ring = Math.max(0, ring - 1.4 * dt);
      if (sip > 1.61 && sip - dt <= 1.61) {
        drank = true;
        audio.cue('sip');
      }
      sip = Math.max(0, sip - dt);
      if (playing && wait <= 0) {
        const note = notes[noteIndex];
        audio.note(note);
        sparks.emit(note, noteIndex, width);
        ring = 1;
        noteIndex++;
        wait = 0.84;
        if (noteIndex >= notes.length) {
          playing = false;
          afterglow = 3;
        }
      }
      sparks.frame(dt, now);
      yaw = clamp(yaw + input.x * dt * 0.72, -0.65, 0.65);
      tilt = clamp(tilt + input.y * dt * 0.57, -0.44, 0.28);
      width = cam.aspect * 2.12 * Math.tan((cam.fov * Math.PI) / 360);
      deck.hut.visible = !seat;
      sand.shore.visible = !!seat;
      const shade = mode() === 'night' ? 1 : dark;
      deck.light.intensity = 0.37 + 2.4 * shade;
      sand.glow.intensity = 0.39 + 2 * shade;
      const timing = 2.84 - sip;
      const reach = smooth(0, 0.47, timing) * (1 - smooth(2.37, 2.84, timing));
      const lift = smooth(0.45, 1.17, timing) * (1 - smooth(1.83, 2.39, timing));
      const contact = smooth(1.03, 1.25, timing) * (1 - smooth(1.68, 1.92, timing));
      const nod = reduced ? 0 : Math.sin((timing - 1.24) * 13) * 0.011 * contact;
      const x = deck.arrange(reduced ? 0 : now, width, ring);
      const restX = seat ? 0.218 : x,
        restY = seat ? 1.008 : 1.025,
        restZ = seat ? 0.056 : 0.805;
      at.set(0, seat ? 1.55 : 1.57, seat ? 1.33 : 2.124);
      if (!reduced) {
        at.y -= 0.065 * reach - 0.031 * lift;
        at.z -= 0.13 * reach - 0.09 * lift;
        at.x += 0.08 * reach * (1 - lift);
      }
      cup.rotation.set(0.105 * lift + nod, 0, -0.04 * lift);
      // At full lift the tip stays below the bottom of the view. Keep the lens clear
      // of the cup and ease the lift and the return independently.
      mouth.set(0, at.y - 0.109, at.z - 0.046).sub(tip.clone().applyQuaternion(cup.quaternion));
      cup.position.set(restX, restY, restZ).lerp(mouth, lift);
      cup.position.y += 0.06 * Math.sin(lift * Math.PI);
      grip(cup, reach, at);
      const bend = reduced ? 0 : 0.13 * reach;
      cam.rotation.set(
        lerp(-0.115 + tilt, -0.24 - bend + nod, reach),
        -dir - lerp(yaw, 0.13 * (1 - lift), reach),
        0,
        'YXZ'
      );
      cam.position.copy(stage.localToWorld(at));
      focus.copy(cam.position);
      announce();
    },
  };
}
