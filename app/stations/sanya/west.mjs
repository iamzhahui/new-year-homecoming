import * as T from 'three';
import { TAU, random, shore } from './atlas.mjs';
import { group, mesh, canvasMap } from './props.mjs';
import { kiosk, umbrella } from './village.mjs';
import { setTable } from './table.mjs';
import { hills, flock } from './bay.mjs';

function engravedRock(art, x, z, w, h, d, text, angle) {
  const stone = new T.DodecahedronGeometry(1, 6);
  const pos = stone.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i),
      b = pos.getY(i),
      c = pos.getZ(i);
    const rough = 1 + 0.045 * Math.cos(a * 9 + b * 6 + c * 7) + 0.013 * Math.sin(b * 31 - a * 17);
    pos.setXYZ(
      i,
      Math.sign(a) * Math.abs(a) ** 0.69 * rough * w,
      Math.sign(b) * Math.abs(b) ** 0.69 * rough * h,
      Math.sign(c) * Math.abs(c) ** 0.7 * rough * d
    );
    const tint = new T.Color(0xcab198).multiplyScalar(0.7 + 0.25 * b + 0.3 * Math.cos(a * 2 + b * 5));
    colors.push(...tint.toArray());
  }
  stone.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  stone.computeVertexNormals();
  const letter = canvasMap(512, 512, (ctx) => {
    ctx.fillStyle = '#e02516';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 183px "STKaiti","Kaiti SC",serif';
    [...text].forEach((char, i) => ctx.fillText(char, 256, 146 + i * 217));
  });
  const stoneMat = new T.MeshLambertMaterial({ vertexColors: true });
  // Project the inscription into local space; the strokes follow the rock.
  stoneMat.onBeforeCompile = (s) => {
    s.uniforms.ink = { value: letter };
    s.vertexShader =
      'varying vec3 rock;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n rock = position;');
    s.fragmentShader =
      'uniform sampler2D ink; varying vec3 rock;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p = rock.xy/vec2(${(1.6 * w).toFixed(2)},${(0.94 * h).toFixed(2)}) + vec2(.5,.065);
      vec3 cell=floor(rock*116.);
      float fleck=fract(sin(dot(mod(cell,27.),vec3(7.92,19.11,32.27)))*927.5);
      float grain=sin(rock.y*6.+sin(rock.z*4.+rock.x)*.72);
      diffuseColor.rgb*=.87+.24*fleck+.049*grain;
      diffuseColor.rgb*=mix(.54,1.,smoothstep(-.83,.24,rock.y));
      vec4 dye=texture2D(ink,p);
      if(rock.z>0.)diffuseColor.rgb=mix(diffuseColor.rgb,dye.rgb,dye.a);`
      );
  };
  stoneMat.customProgramCacheKey = () => text;
  stoneMat.addEventListener('dispose', () => letter.dispose());
  const boulder = mesh(art.root, stone, stoneMat, x, 1.05, z);
  boulder.rotation.y = angle;
  boulder.name = text;
  // A low band of weathered granite breaks up the wet sand at the foot.
  // Use the same frame as the lettering so that no stone covers a stroke.
  const rng = random(text === '天涯' ? 126 : 257);
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.347;
    const side = Math.sin(a) * w * (0.96 + 0.16 * rng());
    const face = Math.cos(a) * d * (0.98 + 0.13 * rng());
    const px = x + side * Math.cos(angle) + face * Math.sin(angle);
    const pz = z + face * Math.cos(angle) - side * Math.sin(angle);
    const tall = 0.16 + Math.abs(j) * 0.122 + rng() * 0.105;
    const size = 0.41 + rng() * 0.74;
    const level = Math.max(0.04, art.height(px, pz) - 0.022);
    art.instance(
      'pebble',
      j % 2 ? 0xa18a76 : 0x92745d,
      px,
      level,
      pz,
      size,
      tall,
      0.61 * size,
      angle + 0.43 * rng(),
      0.07,
      0.08
    );
    if (tall > 0.49) art.block(px, pz, size, size, tall);
    art.shade(px, level, pz, size * 0.89, size * 1.14);
  }
  art.block(x, z, d * 2, w * 2, h + 1);
}

export function buildCape(art) {
  const rng = random(660);
  hills(art, 150);
  const birds = flock(art.root);
  engravedRock(art, -6, 10, 3.35, 4.72, 2.36, '天涯', 1.85);
  engravedRock(art, -16, 14, 2.7, 3.17, 2.22, '海角', 1.91);
  for (let i = 0; i < 75; i++) {
    const x = -40 + 80 * rng(),
      z = -27 + 32 * rng();
    if (z < -18 || Math.abs(x) > 26)
      art.plant(i % 3 === 0 ? 'FarPalm' : 'SeaAlmond', x, z, 0.71 + rng() * 1.22, TAU * rng());
    if (z < -5 && i % 3 === 0) art.plant('BeachHibiscus', x, z, 1.2);
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 5.38;
    art.plant('CoconutPalm', x, -3.68 + Math.sin(i) * 2, 1 + rng() * 0.44, 5.36);
    if (i % 2 === 0) umbrella(art, x + 1.3, 1.7, i === 0, 0.92);
    for (let j = 0; j < 4; j++) {
      const z = 13 - shore('cape', x, 13) * -1 + rng() * 4;
      if ((x > -11 && x < 18) || (x > -22 && x < -11 && z > 9)) continue;
      art.instance(
        'pebble',
        0x926b53,
        x + rng() * 3,
        0.15,
        z,
        1 + rng() * 2,
        0.31 + rng() * 1.35,
        0.88 + rng(),
        rng(),
        0.18
      );
    }
  }
  for (const x of [-14, -10]) {
    art.beam(0x82442d, [x, 0.8, -15.86], [x, 4.1, -15.86], 0.108);
    art.block(x, -15.86, 0.24, 0.24);
    art.lantern(x, 3.1, -15.57);
  }
  art.sign('天涯海角', -12, 3.65, -15.86, 3.39, 0.94);
  const sail = group(art.root);
  const fabric = new T.BufferGeometry();
  fabric.setAttribute(
    'position',
    new T.Float32BufferAttribute([-2, 0.61, 0, 0, 6.1, 0, 0, 0.61, 0, 0.18, 1, 0, 0.18, 5.8, 0, 2.4, 1, 0], 3)
  );
  fabric.computeVertexNormals();
  mesh(sail, fabric, new T.MeshLambertMaterial({ color: 0xffd089, side: T.DoubleSide }));
  mesh(
    sail,
    new T.SphereGeometry(1, 12, 8).scale(3.15, 0.4, 0.8),
    new T.MeshLambertMaterial({ color: 0xad3325 }),
    0,
    0.26,
    0
  );
  mesh(
    sail,
    new T.CylinderGeometry(0.042, 0.06, 6, 6),
    new T.MeshLambertMaterial({ color: 0x773021 }),
    0,
    3.1,
    0
  );
  return {
    update(t) {
      birds(t);
      sail.position.set(26 * Math.sin(t * 0.091), 0.066 * Math.cos(t * 1.5), 29);
      sail.rotation.y = 0.63;
    },
  };
}

function gate(art) {
  const { box, beam, lantern, block } = art;
  const z = 10,
    brick = 0x976956,
    white = 0xf7d19b;
  // South facade with a walk-through arch and overhanging tile eaves.
  for (const s of [-1, 1]) {
    box(brick, 15.45 * s, 3.48, z, 25.7, 5.85, 4.95);
    block(15.45 * s, z, 25.7, 4.95, 6);
    for (let i = 0; i < 17; i++) {
      box(0xa47658, s * (3.02 + i * 1.51), 6.96, z + 2.25, 0.934, 1.12, 0.55);
    }
    for (let j = 0; j < 15; j++) {
      const a = ((j + 0.5) * Math.PI) / 30;
      const x = Math.sin(a) * 2.58 * s;
      box(white, x, 3.17 + Math.cos(a) * 2.58, z, 0.296, 0.46, 5.12, 0, 0, -s * a);
      const lo = 3.18 + Math.cos(a) * 2.68;
      box(brick, x, (6.49 + lo) * 0.5, z, 0.298, 6.49 - lo, 4.95);
    }
    for (let j = 0; j < 10; j++) box(white, s * 2.59, 0.7 + j * 0.262, z, 0.419, 0.25, 5.11);
    for (let i = 0; i < 18; i++) {
      const a = 3.3 + i * 1.34;
      for (let j = 0; j < 11; j++)
        box(
          i % 3 ? 0x9e6e58 : 0x92644e,
          s * (a + (j % 2) * 0.47),
          0.85 + j * 0.51,
          z + 2.48,
          1.313,
          0.489,
          0.056
        );
    }
    for (let i = 0; i < 3; i++) {
      const x = (1.59 + 3.12 * i) * s;
      beam(0xa02e1a, [x, 6.34, z + 2.1], [x, 9.77, z + 2.1], 0.164);
      lantern(x, 8.47, z + 2.34, 0.375);
    }
  }
  box(0x842e1d, 0, 7.86, z, 16.18, 3.03, 3.91);
  for (let x = -7.9; x < 8; x += 0.42) box(0xe4a34b, x, 8.12, z + 1.99, 0.082, 1.96, 0.06);
  for (const s of [-1, 1])
    for (let i = -33; i < 34; i++) {
      const x = i * 0.279,
        lift = Math.pow(Math.abs(i / 33), 7) * 1.03;
      const point = (k) => [x, 9.21 + 2.51 * (1 - k / 4) ** 2 + lift, z + s * k * 1.16];
      for (let j = 0; j < 4; j++) beam(i % 2 === 0 ? 0x40505a : 0x303f47, point(j), point(j + 1), 0.167);
    }
  art.sign('文明门', 0, 6.44, z + 2.57, 2.51, 0.887, 0, '#69372b');
}

function courtyard(art) {
  const { box, beam, block, lantern, sign, plant } = art;
  const white = 0xffe4b4,
    tile = 0x32575b,
    wood = 0x81412b,
    red = 0xb12b17;
  // The western lane leads through an open gate, across a stone-paved
  // courtyard and into the veranda of a tiled family house.
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 14; j++) {
      const x = 6.73 + i * 0.765,
        z = -20.85 + j * 0.899;
      box((i + j) % 3 ? 0xc89c72 : 0xdeba8b, x, 0.626, z, 0.759, 0.043, 0.892);
    }
  for (const s of [-1, 1]) {
    const side = -15 + s * 6.12;
    box(white, 11.56, 1.98, side, 10.68, 2.83, 0.26);
    block(11.56, side, 10.68, 0.26, 2.98);
    box(wood, 11.56, 1.03, side, 10.7, 0.58, 0.38);
    for (let j = 0; j < 44; j++) {
      const x = 6.29 + j * 0.243;
      beam(j % 2 ? tile : 0x497277, [x, 3.27, side - 0.36], [x, 3.47, side], 0.13);
      beam(tile, [x, 3.47, side], [x, 3.27, side + 0.36], 0.13);
    }
    for (const x of [8.1, 14.6]) {
      plant('CoconutPalm', x, side - s * 1.06, 0.83, s * 1.61);
      plant('BeachHibiscus', x + 0.7, side - s * 1.21, 0.87, 1.4);
      plant('BeachHibiscus', x - 0.44, side - s * 1.4, 0.66, 0.79);
    }
    const wing = -15 + s * 3.8;
    box(white, 6.35, 2.05, wing, 0.35, 2.93, 4.75);
    block(6.35, wing, 0.35, 4.75, 3);
    box(wood, 6.35, 0.92, wing, 0.46, 0.58, 4.81);
    box(tile, 6.35, 3.49, wing, 0.72, 0.19, 4.9);
    for (let j = 0; j < 19; j++) {
      const z = wing + (j - 9) * 0.251;
      beam(0x427176, [5.99, 3.51, z], [6.71, 3.51, z], 0.111);
    }
    const pillar = -15 + s * 1.44;
    box(red, 6.32, 2.28, pillar, 0.389, 3.44, 0.405);
    box(0xe6c79b, 6.32, 0.85, pillar, 0.49, 0.52, 0.54);
    for (const h of [1.24, 3.49]) box(0xffba4d, 6.32, h, pillar, 0.424, 0.084, 0.428);
    lantern(5.83, 3.2, pillar, 0.263);
    sign(s > 0 ? '家' : '福', 5.99, 2.722, pillar + s * 0.94, 0.53, 0.59, -Math.PI / 2, '#b22615');
    box(wood, 7.01, 2.04, pillar, 0.997, 2.8, 0.123);
    for (let i = 0; i < 4; i++) box(0xe5ae4b, 6.65 + i * 0.248, 2.38, pillar - s * 0.072, 0.033, 1.52, 0.031);
    block(7.01, pillar, 0.997, 0.123, 2.8);
    const post = -15 + s * 3.14;
    beam(red, [14.97, 0.64, post], [14.97, 4.32, post], 0.14);
    block(14.97, post, 0.31, 0.31, 4);
    lantern(14.85, 3.49, post, 0.33);
    art.garland([7.14, 4.2, pillar], [15.08, 4.41, post], 6, 0.78);
  }
  box(wood, 6.35, 4.03, -15, 0.44, 0.86, 4.31);
  block(17.51, -15, 2.6, 12.47, 5.2);
  box(white, 17.51, 2.81, -15, 2.6, 4.41, 12.47);
  for (let j = -2; j <= 2; j++) {
    const z = -15 + j * 2.32;
    box(wood, 16.12, 2.1, z, 0.19, 2.96, 2.23);
    box(0x18464a, 16.01, 2.45, z, 0.04, 1.76, 1.91);
    for (let k = -3; k <= 3; k++) box(0xc48755, 15.98, 2.45, z + k * 0.25, 0.07, 1.79, 0.04);
    for (const h of [1.89, 2.36, 2.91]) box(0xdb9b59, 15.98, h, z, 0.069, 0.047, 1.92);
    if (!j) sign('春', 15.88, 3.247, z, 0.697, 0.697, -Math.PI / 2, '#b52d18');
  }
  for (const s of [-1, 1]) {
    for (let i = -26; i <= 26; i++) {
      const z = -15 + i * 0.248,
        rise = 0.34 * (i / 26) ** 6;
      beam(i % 2 ? tile : 0x487276, [17.4, 5.9 + rise, z], [17.4 + s * 3.22, 4.24 + rise, z], 0.136);
      if (Math.abs(i) < 11) beam(tile, [6.33, 4.92 + rise, z], [6.33 + s * 0.95, 4.47 + rise, z], 0.139);
    }
  }
  box(wood, 14.58, 4.14, -15, 0.34, 0.33, 12.45);
  sign('团圆小院', 6.04, 4, -15, 2.43, 0.71, -Math.PI / 2, '#862711');
  return setTable(art);
}
export function buildTown(art) {
  gate(art);
  hills(art);
  kiosk(art, -9.4, -4, '迎春剪纸', 'paper');
  const yard = courtyard(art);
  const rng = random(221);
  for (const s of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const z = i * 7;
      art.plant('FarPalm', s * 19, z, 1.23 + rng() * 0.79, rng() * TAU);
      if (s > 0 && z <= -7) continue;
      art.plant('BeachHibiscus', s * 17.8, z + 1, 0.8 + rng() * 0.56);
      if (z > 6) continue;
      const x = s * 14.77;
      art.box(i % 2 ? 0xdeb27f : 0xfed69b, x, 3.59, z, 4.97, 6.09, 6.91);
      art.block(x, z, 4.97, 6.91, 6.25);
      for (let j = 0; j < 3; j++) {
        const at = z - 2.15 + j * 2.12;
        art.box(0x225058, x - s * 2.5, 4.83, at, 0.13, 1.79, 1.42);
        art.box(0x863318, x - s * 2.58, 4.83, at, 0.15, 1.82, 0.094);
        art.box(0xffe3ab, x - s * 2.63, 5.91, at, 0.51, 0.24, 1.9);
      }
      art.box(0xfad59a, x - s * 2.48, 6.83, z, 0.63, 0.43, 7);
    }
    for (let i = 0; i < 5; i++) {
      const z = i === 3 ? -12.23 : 3.8 - i * 6.32,
        x = 4.34 * s;
      art.beam(0x85442e, [x, 0.61, z], [x, 5.07, z], 0.075);
      art.block(x, z, 0.16, 0.16);
      if (s === 1) art.garland([-x, 5, z], [x, 5, z], 6);
    }
    for (let j = 0; j < 6; j++) {
      const x = (7 + j * 2.68) * s;
      art.plant(j % 2 ? 'CoconutPalm' : 'SeaAlmond', x, 17 + rng() * 7, 0.85 + rng() * 0.54, j);
    }
  }
  for (let j = -23; j < 23; j++)
    for (let i = -3; i <= 3; i++) {
      art.box(j % 2 ? 0xb7a58e : 0xae9b81, i * 1.16 + (j % 2) * 0.31, 0.608, j * 1.14, 1.147, 0.061, 1.126);
    }
  const birds = flock(art.root);
  return {
    yard,
    update(t) {
      birds(t);
      yard.update(t);
    },
  };
}
