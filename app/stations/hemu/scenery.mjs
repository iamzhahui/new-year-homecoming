import * as T from "three";
import { grove } from "./forest.mjs";
import { meshIn, sign, staticArt, surface, texture } from "./art.mjs";
import { glows, chimneySmoke, glowTexture } from "./weather.mjs";
import {
  bridges,
  buildings,
  fences,
  ground,
  lampPosts,
  mix,
  onBridge,
  random,
  river,
  terrain,
  trails,
  trunks,
} from "./valley.mjs";

function stroke(g, path, color, width) {
  g.beginPath();
  for (const [x, z] of path) g.lineTo(x, z);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  g.stroke();
}

function wash(g, x, z, w, h, shade) {
  g.save();
  g.translate(x, z);
  g.scale(w, h);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, shade);
  grad.addColorStop(1, "rgba(118,154,174,0)");
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

function snowMap(low) {
  const size = low ? 1024 : 2048;
  const rnd = random(691);
  return texture(size, size, (g, w, h) => {
    g.fillStyle = "#f5fafd";
    g.fillRect(0, 0, w, h);
    g.scale(w / 192, h / 192);
    g.translate(96, 96);
    for (let i = 0; i < 980; i++) {
      wash(g, rnd() * 192 - 96, rnd() * 192 - 96, 2 + rnd() * 5, 1 + rnd() * 2, "rgba(187,213,230,.14)");
    }
    for (const line of trails) {
      stroke(g, line, "#eaf2f8", 4.2);
      stroke(g, line, "#ccdfeb", 3.3);
      stroke(g, line, "#dbe8ed", 2.98);
      for (let i = 1; i < line.length; i++) {
        const [x, z] = line[i - 1],
          [a, b] = line[i];
        let len = Math.hypot(a - x, b - z);
        g.save();
        g.translate(x, z);
        g.rotate(Math.atan2(b - z, a - x));
        for (const sign of [-1, 1]) {
          const c = sign * 0.85;
          stroke(
            g,
            [
              [0, c],
              [len, c],
            ],
            "rgba(113,143,166,.26)",
            0.16,
          );
          stroke(
            g,
            [
              [0, c + 0.08],
              [len, c + 0.08],
            ],
            "rgba(255,255,255,.68)",
            0.045,
          );
          for (let j = 0.2; j < len; j += 0.93) {
            const s = sign * 0.24 + (rnd() - 0.5) * 0.21;
            g.fillStyle = "rgba(88,127,149,.39)";
            g.beginPath();
            g.ellipse(j + (sign + 1) * 0.23, s, 0.143, 0.093, 0, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.restore();
      }
    }
    for (const [x, z, , s] of buildings) wash(g, x, z, 7.82 * s, 7.5 * s, "#648198");
    for (const [x, z] of trunks) wash(g, x, z, 1.96, 1, "#a1bacc");
    for (const [x, z, u, v] of fences)
      stroke(
        g,
        [
          [x, z],
          [u, v],
        ],
        "#bbccda",
        0.48,
      );
    for (const [x, z] of lampPosts) wash(g, x, z, 0.81, 0.62, "#809aad");
    g.resetTransform();
    const pixels = g.getImageData(0, 0, w, h);
    const bytes = pixels.data;
    for (let i = 0; i < bytes.length; i += 4) {
      const c = rnd() * 13 - 6.5;
      bytes[i] += c;
      bytes[i + 1] += c;
      bytes[i + 2] += c;
    }
    g.putImageData(pixels, 0, 0);
  });
}

// Bake overlapping pools of lamplight in ground space, so the light follows
// slopes, remains stable in photographs and costs the same with 200 lamps.
function snowLight(low) {
  const size = low ? 768 : 1536;
  return texture(size, size, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.scale(w / 192, h / 192);
    g.translate(96, 96);
    g.globalCompositeOperation = "lighter";
    function pool(x, z, r, level) {
      const grad = g.createRadialGradient(x, z, 0.01, x, z, r);
      for (const [a, b] of [
        [0, 1],
        [0.23, 0.81],
        [0.56, 0.195],
        [1, 0],
      ])
        grad.addColorStop(a, "rgba(244,138,54," + level * b + ")");
      g.fillStyle = grad;
      g.fillRect(x - r, z - r, r * 2, r * 2);
    }
    for (const [x, z] of lampPosts) pool(x + (x < 0 ? 0.81 : -0.81), z, 4.7, 0.77);
    for (const [x, z, r, s, id] of buildings) {
      const a = (r * Math.PI) / 2;
      for (const d of [-2.2, 2.2]) {
        pool(
          x + (d * Math.cos(a) + 4.37 * Math.sin(a)) * s,
          z + (4.37 * Math.cos(a) - d * Math.sin(a)) * s,
          3.78 * s,
          id ? 0.78 : 0.62,
        );
        pool(
          x + (-4.29 * Math.cos(a) + d * Math.sin(a)) * s,
          z + (d * Math.cos(a) + 4.29 * Math.sin(a)) * s,
          3 * s,
          0.55,
        );
      }
      if (id) pool(x + 4.6 * Math.sin(a) * s, z + 4.6 * Math.cos(a) * s, 5 * s, 0.72);
    }
    for (const [x, z] of [
      [-1, 39],
      [3.7, 39],
      [-11, 22],
      [-6, 20],
    ])
      pool(x, z, 6.2, 0.63);
  });
}

function snowField(root, low) {
  // More samples across the banks and the switchbacks than the distant apron.
  const mesh = surface(low ? 142 : 206, low ? 256 : 380, (a, b) => {
    const x = a * 192 - 96,
      z = b * 192 - 96;
    return [x, terrain(x, z) - 0.022, z];
  });
  const groundMesh = meshIn(
    root,
    mesh,
    new T.MeshLambertMaterial({ map: snowMap(low), emissiveMap: snowLight(low), emissive: 0xffe2ac }),
    0,
    0,
    0,
    false,
  );
  groundMesh.receiveShadow = true;
  return groundMesh;
}

function water(root) {
  const time = { value: 0 },
    night = { value: 0 };
  const mat = new T.ShaderMaterial({
    uniforms: { time, night },
    vertexShader: `
      varying vec2 vMap;
      varying vec3 eye;
      void main(){
        vMap=uv;
        eye=cameraPosition-position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 vMap;
      varying vec3 eye;
      uniform float time,night;
      void main() {
        float u=vMap.x*210., v=vMap.y*13.;
        float q=sin(v*21.+sin(u*2.2-time)*2.+sin(.7*u-time*.8));
        float r=cos(v*5.5+u*.96-time*1.12+q*.53);
        float f=pow(1.-abs(normalize(eye).y),3.);
        vec3 blue=mix(vec3(.017,.148,.194),vec3(.113,.329,.399),.53+.31*q+.16*r);
        blue=mix(blue,vec3(.36,.551,.727),f*.86);
        blue+=smoothstep(.88,1.,q*r)*.29;
        gl_FragColor=vec4(mix(blue,blue*vec3(.18,.22,.32),night),1.);
        #include <colorspace_fragment>
      }`,
  });
  const geo = surface(144, 8, (a, b) => [a * 210 - 105, -1.04, river(a * 210 - 105) + (b - 0.5) * 13]);
  meshIn(root, geo, mat, 0, 0, 0, false);
  return (t, l) => {
    time.value = t;
    night.value = l;
  };
}

function villageDetails(root, kit, low) {
  const { place, shape, rail, finish } = staticArt(root, kit);
  const rnd = random(8310);
  const glints = [],
    smoke = [],
    porches = [];
  const timber = 0x784730,
    frost = 0xf1f7fd;
  for (const [x, z, turn, s, id] of buildings) {
    const yaw = (turn * Math.PI) / 2,
      y = ground(x, z);
    const front = (a, h, b) => [
      x + s * (Math.cos(yaw) * a + Math.sin(yaw) * b),
      y + h * s,
      z + s * (Math.cos(yaw) * b - Math.sin(yaw) * a),
    ];
    place(id === "stable" ? "Shed" : id || (!low && Math.abs(x) < 20) ? "Lodge" : "Distant", x, z, yaw, s, y);
    smoke.push(front(1.84, 7.27, -1.23));
    if (id) {
      const name = { stable: "雪地马厩", oven: "木屋面包房", inn: "暖炉客栈", hut: "林边补给" }[id];
      sign(root, name, ...front(0, 2.9, 3.964), yaw, 2.45 * s);
      for (const side of [-1, 1]) {
        glints.push(front(side * 1.2, 2.53, 4.52));
        porches.push(front(side * 1.26, 0.022, 4.5));
        const p = front(side * 3.3, 0, 3.65);
        shape("sphere", frost, ...p, 1.57, 0.43, 0.98, yaw);
      }
    }
    for (const side of [-1, 1]) glints.push(front(side * 2.2, 1.55, 3.95));
    glints.push(front(0, 3.76, -3.91));
  }
  place("Shuttle", 6.15, 46, Math.PI, 1, 0);
  sign(root, "吉克普林", 6.15, 2.66, 42.26, Math.PI, 1.77);
  for (const bridge of bridges) {
    place("Bridge", bridge, river(bridge), 0, 1, 0);
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        glints.push([bridge + s * 1.94, 2.643, river(bridge) + t * 7.65]);
      }
  }
  for (const [x, z, u, v] of fences) {
    if ((z === -54 || z === -48) && x >= -8) continue;
    const n = Math.ceil(Math.hypot(x - u, z - v) / 2.41);
    for (let i = 0; i <= n; i++) {
      const a = mix(x, u, i / n),
        b = mix(z, v, i / n),
        h = ground(a, b);
      rail(timber, [a, h - 0.36, b], [a, h + 1.17, b], 0.094);
      shape("sphere", frost, a, h + 1.18, b, 0.141, 0.091, 0.145);
      if (i === 0) continue;
      const c = mix(x, u, (i - 1) / n),
        d = mix(z, v, (i - 1) / n),
        p = ground(c, d);
      for (const y of [0.43, 0.96, 1.03])
        rail(y > 1 ? frost : timber, [a, h + y, b], [c, p + y, d], y > 1 ? 0.053 : 0.068);
    }
  }
  place("Lookout", -2, -51, 0, 1, 18.18);
  for (const sign of [-1, 1]) {
    glints.push([-2 + sign * 2.691, 19.933, -48.07]);
    porches.push([-2 + sign * 2.691, 18.24, -48.25]);
  }
  for (const [x, z] of lampPosts) {
    const angle = x < 0 ? 0 : Math.PI;
    const h = ground(x, z);
    place("Lamp", x, z, angle);
    glints.push([x + Math.cos(angle) * 0.81, h + 2.75, z]);
    porches.push([x + Math.cos(angle) * 0.81, h + 0.036, z]);
  }
  for (const [x, z, u, v, h] of [
    [-3, 39, 6, 39, 5.75],
    [-15, 23, -2, 19, 5.63],
  ]) {
    for (const [a, b] of [
      [x, z],
      [u, v],
    ]) {
      rail(0x70432e, [a, -0.15, b], [a, h + 0.19, b], 0.067);
      shape("sphere", frost, a, h + 0.19, b, 0.117, 0.084, 0.11);
    }
    let prev = [x, h, z];
    for (let j = 1; j <= 10; j++) {
      const t = j / 10;
      const p = [mix(x, u, t), h - Math.sin(Math.PI * t) * 0.45, mix(z, v, t)];
      rail(0x452922, prev, p, 0.019);
      if (j % 2) {
        place("Silk", p[0], p[2], 0, 0.58, p[1] - 0.29);
        glints.push([p[0], p[1] - 0.29, p[2]]);
      }
      prev = p;
    }
  }
  // Banks with a narrow strip of open water. Only the decks can be crossed.
  for (let i = 0; i < 365; i++) {
    const x = rnd() * 181 - 90;
    const s = rnd() > 0.5 ? -1 : 1,
      z = river(x) + s * (4.7 + rnd() * 1.21);
    if (onBridge(x, z) || (x > -38 && x < -25 && Math.abs(z - river(-28)) < 5.48)) continue;
    const r = 0.36 + rnd() * 0.91;
    shape("stone", 0x768e9c, x, -0.881, z, r, 0.33 + r * 0.387, r * 0.8, rnd(), false, false);
    shape("sphere", 0xe7f3f7, x, -0.48 + r * 0.16, z, r * 0.969, 0.41 + r * 0.19, r * 0.813, rnd(), false, false);
  }
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 158 - 79,
      z = river(x) + (rnd() - 0.5) * 8;
    shape("stone", 0xc3e0e8, x, -1.061, z, 0.23 + rnd(), 0.064, 0.15 + rnd() * 0.39, rnd(), false, false);
  }
  for (const [x, z, , s] of trunks) {
    const rich = Math.abs(x) < 49 && Math.abs(z) < 54;
    if (rich) shape("sphere", frost, x, terrain(x, z) - 0.093, z, 0.91 * s, 0.35 * s, 0.7 * s, 0, false, false);
  }
  // Timber forest and scattered roofs beyond the walkable village edge.
  for (let i = 0; i < (low ? 265 : 590); i++) {
    const a = rnd() * Math.PI * 2,
      r = 76 + rnd() * 39;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const y = terrain(x, z);
    if (Math.abs(z - river(x)) > 5) place("Fir", x, z, a, 0.48 + rnd() * 0.78, y - 1, false);
  }
  for (let i = 0; i < 15; i++) {
    const x = -61 + i * 8.41,
      z = 57 + rnd() * 9;
    place("Distant", x, z, rnd() * 1.5, 0.53 + rnd() * 0.29, terrain(x, z) - 0.45, false);
  }
  finish();
  const halos = glows(root, glints, 3.3, 0xff882e);
  const flares = glows(root, porches, 3.5, 0xffab63);
  const smokePlumes = chimneySmoke(root, smoke, low);
  return (t, l) => {
    halos.opacity = 0.08 + 0.37 * l;
    flares.opacity = l * 0.085;
    smokePlumes(t, l);
  };
}

export function village(root, kit, low) {
  const floor = snowField(root, low);
  const stream = water(root);
  const update = villageDetails(root, kit, low);
  const trees = grove(root, kit);
  return {
    floor,
    treeHit: trees.hit,
    update(t, l, cam, reduced) {
      trees.update(cam, reduced);
      floor.material.emissiveIntensity = 0.036 + l * 0.79;
      stream(t, l);
      update(t, l);
    },
  };
}

export function footprints(root, low) {
  const n = low ? 68 : 178;
  const mat = new T.MeshBasicMaterial({
    map: glowTexture(),
    color: 0x4075a1,
    transparent: true,
    opacity: 0.63,
    depthWrite: false,
  });
  const tread = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, n);
  tread.frustumCulled = false;
  tread.count = 0;
  root.add(tread);
  const o = new T.Object3D();
  let next = 0,
    previous;
  return (pos, angle, ride, forced = false) => {
    const [x, z] = pos;
    if (previous && !forced && Math.hypot(x - previous[0], z - previous[1]) < (ride ? 1.18 : 0.56)) return;
    previous = pos;
    if (onBridge(x, z) || ground(x, z) > 18) return;
    const s = next % 2 ? 1 : -1,
      gap = ride ? 0.24 : 0.137;
    const px = x + s * Math.cos(angle) * gap,
      pz = z + s * Math.sin(angle) * gap;
    o.position.set(px, ground(px, pz) + 0.026, pz);
    o.rotation.set(-Math.PI / 2 + Math.atan((ground(px, pz + 0.14) - ground(px, pz - 0.14)) / 0.28), 0, -angle);
    o.scale.set(ride ? 0.32 : 0.23, ride ? 0.36 : 0.45, 1);
    o.updateMatrix();
    tread.setMatrixAt(next, o.matrix);
    next = (next + 1) % n;
    tread.count = Math.min(tread.count + 1, n);
    tread.instanceMatrix.needsUpdate = true;
  };
}
