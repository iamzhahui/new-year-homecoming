import * as T from 'three';
import { clamp, lerp, smooth, turn, TAU } from './atlas.mjs';
import { group, mesh } from './props.mjs';
import { sculpt } from './people.mjs';

const v = (...a) => new T.Vector3(...a);
const bed = (x, z) => 0.14 * Math.sin(x * 0.46) * Math.cos(z * 0.64);
const enamel = () => new T.MeshPhongMaterial({ vertexColors: true, shininess: 36, side: T.DoubleSide });
const modes = ['feed', 'shell', 'crab'];
const names = ['喂鱼|Feed', '捡贝壳|Shells', '抓螃蟹|Crab'];
const hints = [
  '在鱼群旁撒食，每次喂两条|Scatter food near two fish at a time',
  '点沙里的扇贝，捧起来看看|Tap scallops in the sand',
  '瞄准横走的螃蟹，提前下网|Lead the crab and scoop',
];
const jobs = ['撒鱼食|Scatter', '捡起来|Pick up', '下网|Scoop'];
const counts = [6, 3, 1];

function butterfly(root, i) {
  const fish = group(root);
  fish.name = 'butterfly-fish';
  const tint = [0xffaa24, 0x26c6de, 0xff7346][i % 3],
    p = sculpt(fish, enamel());
  p.oval(tint, 0, 0, 0, 0.225, 0.163, 0.074);
  p.oval(0xfff3cc, 0.19, -0.013, 0, 0.074, 0.063, 0.044);
  p.oval(tint, -0.06, 0.13, 0, 0.163, 0.05, 0.026, 0, 0, -0.13);
  p.oval(tint, -0.111, -0.12, 0, 0.112, 0.043, 0.021, 0, 0, 0.24);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const x = 0.119 - 0.119 * k;
      p.oval(
        k === 1 ? 0xfff6ca : 0x192946,
        x,
        0,
        s * (k === 1 ? 0.045 : 0.036),
        0.029,
        k === 1 ? 0.157 : 0.135,
        0.032,
        0,
        0,
        -0.16
      );
    }
    p.oval(0xf9d98c, 0.145, 0.033, 0.049 * s, 0.041, 0.042, 0.017);
    p.oval(0x101827, 0.148, 0.033, 0.065 * s, 0.029, 0.03, 0.009);
    p.oval(0xffffff, 0.157, 0.047, 0.073 * s, 0.008, 0.008, 0.004);
    p.oval(tint, -0.02, -0.045, s * 0.084, 0.075, 0.034, 0.022, 0, 0.45 * s, 0.2);
  }
  p.finish();
  const tail = group(fish, -0.192, 0, 0),
    fin = sculpt(tail, enamel());
  for (const s of [-1, 1]) {
    fin.oval(tint, -0.062, s * 0.039, 0, 0.108, 0.051, 0.017, 0, 0, -s * 0.46);
    fin.oval(0xffefbd, -0.12, s * 0.072, 0, 0.038, 0.038, 0.011);
  }
  fin.finish();
  fish.position.set((i - 2.5) * 0.76, 1 + 0.2 * Math.sin(i), 0.16 - 0.25 * Math.cos(i));
  return { fish, tail, goal: v(), fed: false };
}

// Radiating ribs and a scalloped lip modelled directly on the fan. The
// centre bulges towards the surface, and each band follows the curved lip.
function scallop(root, i) {
  const item = group(root);
  item.name = 'scallop';
  const g = new T.PlaneGeometry(1, 1, 96, 24),
    p = g.attributes.position;
  const paint = new T.Color([0xf37b59, 0xffc753, 0xa173cc][i]);
  const ivory = new T.Color(0xffeed4),
    colors = [];
  for (let k = 0; k < p.count; k++) {
    const angle = (g.attributes.uv.getX(k) - 0.5) * 2.4,
      u = g.attributes.uv.getY(k);
    const rib = Math.cos(angle * 36),
      radius = (0.41 + 0.014 * rib) * u;
    p.setXYZ(
      k,
      Math.sin(angle) * radius,
      0.018 + 0.097 * Math.sin(u * 2.62) + 0.012 * rib * u,
      0.196 - Math.cos(angle) * radius
    );
    paint
      .clone()
      .lerp(ivory, clamp(0.36 + 0.22 * rib + 0.29 * Math.sin(u * 28) + 0.43 * u ** 5))
      .toArray(colors, k * 3);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  mesh(item, g, enamel());
  const hinge = sculpt(item, enamel());
  hinge.oval(0xffdeaa, 0, 0.024, 0.178, 0.129, 0.029, 0.05);
  hinge.finish();
  return item;
}

function sandCrab(root) {
  const body = group(root);
  body.name = 'sand-crab';
  const p = sculpt(body, enamel()),
    legs = [],
    claws = [];
  p.oval(0xec4621, 0, 0.158, 0, 0.236, 0.111, 0.177);
  p.oval(0xffce8d, 0, 0.111, 0.023, 0.215, 0.073, 0.163);
  for (let i = 0; i < 11; i++)
    p.oval(
      0xffa24d,
      0.172 * Math.cos(i * 2.4),
      0.228 + 0.023 * Math.sin(i * 2.4),
      0.087 * Math.sin(i * 2.4),
      0.016,
      0.011,
      0.02
    );
  for (const s of [-1, 1]) {
    p.roll(0xcc4317, s * 0.081, 0.233, 0.106, 0.023, 0.028, 0.091);
    p.oval(0xfff3db, s * 0.08, 0.29, 0.106, 0.045, 0.05, 0.045);
    p.oval(0x172036, s * 0.078, 0.307, 0.133, 0.03, 0.033, 0.025);
    p.oval(0xffffff, s * 0.072, 0.327, 0.144, 0.009, 0.009, 0.011);
    const wrist = group(body, 0.181 * s, 0.15, 0.118),
      hand = sculpt(wrist, enamel());
    hand.oval(0xd33b16, s * 0.071, -0.015, 0.045, 0.096, 0.044, 0.045, 0, -s * 0.59);
    hand.oval(0xf74616, s * 0.153, 0.046, 0.098, 0.096, 0.097, 0.057);
    for (const k of [-1, 1])
      hand.oval(0xff6322, s * (0.14 + k * 0.047), 0.136, 0.096, 0.033, 0.078, 0.039, 0, 0, -s * k * 0.36);
    hand.finish();
    claws.push(wrist);
    for (let j = 0; j < 4; j++) {
      const leg = group(body, 0.152 * s, 0.121, 0.071 - j * 0.059);
      const limb = sculpt(leg, enamel());
      limb.oval(0xe54f16, s * 0.098, 0.023, 0, 0.121, 0.03, 0.029, 0, 0, s * 0.21);
      limb.oval(0xf98b46, 0.235 * s, -0.042, 0, 0.02, 0.106, 0.022, 0, 0, s * 0.53);
      limb.finish();
      leg.rotation.y = s * (j - 1) * 0.45;
      legs.push(leg);
    }
  }
  p.finish();
  const net = group(root);
  net.name = 'dip-net';
  const hoop = sculpt(net, enamel());
  const radius = 0.563;
  hoop.loop(0xffc54c, 0, 0, 0, radius, 0.019, Math.PI / 2);
  hoop.loop(0x936331, 0, -0.009, 0, radius, 0.012, Math.PI / 2);
  hoop.roll(0x734029, 0.629, 0.216, 0.74, 0.031, 0.025, 1.17, 0.94, 0, -0.75);
  for (let i = 0; i < 8; i++) {
    hoop.roll(
      i % 2 ? 0x3f8996 : 0xffdc9d,
      0.455 + i * 0.009,
      0.027 + i * 0.01,
      0.392 + i * 0.018,
      0.034,
      0.034,
      0.021,
      0.94,
      0,
      -0.75
    );
  }
  hoop.finish();
  // Interwoven diagonal strands follow the dome down to the wooden hoop.
  const strands = [];
  const node = (strand, row) => {
    const theta = (TAU * (strand + 0.5 * row)) / 28,
      arc = (halfPi * row) / 9;
    return [
      radius * Math.sin(arc) * Math.cos(theta),
      0.51 * Math.cos(arc),
      radius * Math.sin(arc) * Math.sin(theta),
    ];
  };
  for (let row = 1; row <= 9; row++)
    for (let i = 0; i < 28; i++) {
      strands.push(...node(i, row), ...node(i, row - 1));
      if (row > 1) strands.push(...node(i, row), ...node(i + 1, row - 1));
    }
  const weave = new T.BufferGeometry();
  weave.setAttribute('position', new T.Float32BufferAttribute(strands, 3));
  net.add(
    new T.LineSegments(
      weave,
      new T.LineBasicMaterial({
        color: 0xebfffe,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    )
  );
  net.visible = false;
  return {
    body,
    net,
    animate(t, fast, folded) {
      legs.forEach((leg, j) => (leg.rotation.z = 0.28 * Math.sin(t * (fast ? 24 : 5) + j * Math.PI)));
      claws.forEach((claw, i) => {
        const s = i ? 1 : -1;
        claw.rotation.set(
          0.38 * folded,
          -s * folded * 0.49,
          s * folded * 0.04 + (0.42 - 0.34 * folded) * Math.sin(t * 4 + i * 2.3)
        );
      });
    },
  };
}

function diverGlove(root) {
  const glove = group(root);
  glove.name = 'diving-glove';
  glove.visible = false;
  const p = sculpt(glove, enamel());
  const neoprene = 0x113346,
    grip = 0x129797,
    welt = 0xffb934;
  // The palm carries the shell. The sleeve extends past the bottom of the
  // lens so the player never sees an unattached hand.
  p.oval(neoprene, 0, 0, 0.084, 0.192, 0.074, 0.187);
  p.oval(grip, 0, 0.026, 0.077, 0.175, 0.057, 0.156);
  for (let f = 0; f < 4; f++) {
    const x = (f - 1.5) * 0.083;
    const len = [0.133, 0.149, 0.16, 0.119][f];
    p.oval(neoprene, x, 0.019, -0.103, 0.046, 0.048, len, 0.13, 0.14 * (1.5 - f));
    p.oval(grip, x, 0.045, -0.17, 0.045, 0.039, len * 0.71, 0.24, 0.14 * (1.5 - f));
  }
  p.oval(grip, -0.163, 0.079, 0.116, 0.063, 0.071, 0.112, 0.46, -0.53);
  p.oval(neoprene, -0.19, 0.137, 0.049, 0.059, 0.054, 0.084, 0.52);
  p.roll(neoprene, 0, -0.028, 0.59, 0.146, 0.123, 0.772, Math.PI / 2 + 0.095);
  p.roll(grip, 0, 0, 0.241, 0.128, 0.142, 0.113, halfPi);
  p.roll(welt, 0, -0.004, 0.318, 0.133, 0.134, 0.034, halfPi);
  p.finish();
  return glove;
}
const halfPi = Math.PI / 2;
function contactPatch(root, w, d) {
  const shade = mesh(
    root,
    new T.PlaneGeometry(w, d, 6, 6).rotateX(-halfPi),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 q;
      void main(){
        q=uv*2.-1.;
        vec4 world=modelMatrix*vec4(position,1.);
        world.y=.022+.14*sin(world.x*.46)*cos(world.z*.64);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
      fragmentShader: `varying vec2 q;
      void main(){
        float radial=dot(q,q);
        gl_FragColor=vec4(.016,.13,.166,.56*pow(max(0.,1.-radial),1.6));
        #include <colorspace_fragment>
      }`,
    })
  );
  shade.name = 'bed-shadow';
  return shade;
}

export function tidepool({ root, cam, focus, options, update, audio, start, prefs }) {
  const fishes = Array.from({ length: 6 }, (_, i) => butterfly(root, i));
  const shells = [0, 1, 2].map((i) => scallop(root, i));
  const crab = sandCrab(root),
    glove = diverGlove(root);
  const crabShade = contactPatch(root, 1.12, 0.716);
  const shellShades = shells.map(() => contactPatch(root, 1.02, 0.634));
  const arm = v(),
    spout = v(),
    handFrame = new T.Quaternion(),
    startAngle = new T.Quaternion(),
    palmAngle = new T.Quaternion();
  const motionAngle = new T.Euler();
  const targets = Array.from({ length: 12 }, () => v());
  let tossed = 2;
  const bait = [];
  const crumb = new T.SphereGeometry(0.017, 9, 6);
  for (let i = 0; i < 12; i++) {
    const piece = mesh(root, crumb, new T.MeshPhongMaterial({ color: i % 2 ? 0xffad2c : 0xffe08a }));
    piece.visible = false;
    bait.push(piece);
  }
  const ray = new T.Raycaster(),
    point = v(),
    focusPoint = v(),
    eye = v(),
    base = v(),
    inspect = v(),
    grabAt = v();
  let mode = 0,
    yaw = 0,
    tilt = 0,
    swim = 0,
    strafe = 0,
    elapsed = 0,
    travel = 0;
  let holding = null,
    inspectTime = 0,
    cooldown = 0,
    activeNet = false,
    netTime = 0,
    caught = false,
    releasing = 0;
  let hint = '',
    messageTime = 0,
    previous = '',
    done = false,
    aligned = -1;
  const score = [0, 0, 0];
  const say = (str, sec = 1.45) => {
    hint = str;
    messageTime = sec;
  };
  const complete = () => score.every((n, i) => n >= counts[i]);
  const total = () => score.reduce((a, b) => a + b, 0);
  function switchTo(next) {
    if (holding || activeNet || caught || releasing) return;
    if (mode === next && !(yaw || tilt || strafe || swim)) return;
    mode = next;
    if (mode !== 0) {
      bait.forEach((o) => {
        o.visible = false;
      });
      tossed = 2;
    }
    strafe = swim = yaw = tilt = 0;
    messageTime = 0;
    travel = prefs.still ? 0 : 1;
    aligned = -1;
    audio.cue('mark');
  }
  function scatter(x, y) {
    if (cooldown > 0) return;
    ray.setFromCamera({ x, y }, cam);
    ray.ray.at(3.09, point);
    point.y = clamp(point.y, 0.55, 2.46);
    point.z = clamp(point.z, -0.1, 2.97);
    point.x = clamp(point.x, -2.37, 2.37);
    // The closest unfed fish reserve the two bites. Each fish can only
    // score once and a second handful never cancels an unfinished approach.
    const nearby = fishes
      .map(({ fish, fed }, i) => ({ i, fed, d: fish.position.distanceToSquared(point) }))
      .filter(({ fed, i }) => !fed && !bait[i].visible)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    if (!nearby.length) return;
    const offset = elapsed * 3;
    spout.set(0.086, -0.122, -0.735).applyQuaternion(cam.quaternion).add(cam.position);
    tossed = 0;
    nearby.forEach(({ i }, index) => {
      for (const j of [i, i + 6]) {
        const a = offset + j * 2.4;
        targets[j]
          .copy(point)
          .add(
            v((index ? 1 : -1) * 0.213 + 0.073 * Math.cos(a), 0.194 + 0.124 * Math.sin(a), 0.17 * Math.sin(a))
          );
        bait[j].visible = true;
        bait[j].position.copy(spout);
        bait[j].userData.born = elapsed;
      }
    });
    cooldown = 1.05;
    audio.cue('scatter');
  }
  function pick(x, y) {
    let nearest = -1,
      distance = 0.22;
    shells.forEach((s, i) => {
      if (!s.visible) return;
      const p = point.copy(s.position).project(cam);
      const d = Math.hypot((p.x - x) * cam.aspect, p.y - y);
      if (p.z >= -1 && p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05 && d < distance) {
        nearest = i;
        distance = d;
      }
    });
    return nearest;
  }
  function interact(x = 0, y = 0) {
    if (travel > 0 || holding || activeNet || releasing || done || score[mode] >= counts[mode]) return;
    if (mode === 0) {
      scatter(x, y);
      return;
    }
    if (mode === 1) {
      const k = pick(x, y);
      if (k < 0) {
        say('再靠近扇贝一点|Aim at a scallop');
        return;
      }
      holding = shells[k];
      inspect.copy(holding.position);
      startAngle.copy(holding.quaternion);
      inspectTime = 0;
      audio.cue('mark');
    } else if (caught) {
      caught = false;
      releasing = 1;
      crab.net.visible = false;
      score[2] = 1;
      audio.cue('splash');
      say('松开网，小家伙回家了|Released back to the reef', 2.1);
    } else {
      ray.setFromCamera({ x, y }, cam);
      if (ray.ray.direction.y >= -0.16) {
        say('向下看沙地|Look down at the sand');
        return;
      }
      // Aim through the carapace before lowering the hoop to the sand.
      // Projecting the tap onto the floor itself overshoots the crab.
      ray.ray.at((crab.body.position.y + 0.15 - cam.position.y) / ray.ray.direction.y, grabAt);
      grabAt.y = bed(grabAt.x, grabAt.z) + 0.029;
      netTime = 0;
      activeNet = true;
      crab.net.visible = true;
      audio.cue('scatter');
    }
  }
  function finish() {
    if (done || holding || caught || activeNet || releasing || !total()) return;
    done = true;
  }
  function action(code) {
    if (modes.includes(code)) switchTo(modes.indexOf(code));
    else if (code === 'keep') finish();
    else if (score[mode] >= counts[mode] && !caught) {
      const next = score.findIndex((s, i) => s < counts[i]);
      if (next < 0) finish();
      else switchTo(next);
    } else interact();
  }
  function feeder(dt, t) {
    tossed += dt;
    glove.visible = false;
    if (tossed < 0.83) {
      const cast = smooth(0, 0.21, tossed) * (1 - smooth(0.29, 0.83, tossed));
      glove.visible = true;
      glove.scale.setScalar(0.64);
      glove.position
        .set(0.205, -0.59 + 0.377 * cast, -0.68)
        .applyQuaternion(cam.quaternion)
        .add(cam.position);
      glove.quaternion
        .copy(cam.quaternion)
        .multiply(handFrame.setFromEuler(motionAngle.set(0.46, 0.53, 0.164 * cast)));
    }
    bait.forEach((b, i) => {
      if (!b.visible) return;
      const life = elapsed - b.userData.born;
      if (life < 0.48) {
        b.position.lerpVectors(spout, targets[i], smooth(0, 0.48, life));
        b.position.y += 0.147 * Math.sin((Math.PI * life) / 0.48);
        return;
      }
      b.position.y -= dt * 0.187;
      b.position.x += Math.sin(t * 3 + i) * dt * 0.085;
      if (b.position.y < 0.17) b.visible = false;
    });
    fishes.forEach(({ fish, goal, tail, fed }, i) => {
      const target = bait[i];
      const a = t * 0.72 + (TAU * i) / 6;
      if (target.visible)
        goal.copy(targets[i]).lerp(target.position, smooth(0.28, 0.51, elapsed - target.userData.born));
      else if (mode !== 0) goal.set(Math.sin(a) * 2.2, 2.57 + 0.184 * Math.cos(a), -1.66 + 0.5 * Math.cos(a));
      else if (fed) goal.set(Math.sin(a) * 2.11, 1.16 + 0.44 * Math.sin(a * 3.1), -0.96 + 0.44 * Math.cos(a));
      else goal.set(Math.sin(a) * 1.82, 1.15 + Math.sin(a * 3.1) * 0.39, 0.03 + Math.cos(a) * 1.02);
      const dir = point.subVectors(goal, fish.position);
      const d = dir.length();
      if (d > 0.002) {
        const speed = mode !== 0 ? 3.26 : target.visible ? 1.82 + i * 0.071 : 1.03;
        fish.position.addScaledVector(dir, Math.min(1, (dt * speed) / d));
        fish.rotation.y += turn(fish.rotation.y, Math.atan2(-dir.z, dir.x)) * clamp(dt * 7);
        fish.rotation.z = lerp(fish.rotation.z, Math.asin(clamp(dir.y / d, -0.63, 0.63)), clamp(dt * 5));
      }
      tail.rotation.y = Math.sin(t * (target.visible ? 24 : 13) + i) * 0.59;
      if (target.visible && elapsed - target.userData.born > 0.475 && d < 0.255) {
        target.visible = bait[i + 6].visible = false;
        if (!fed) {
          fishes[i].fed = true;
          score[0]++;
          audio.cue('bubble');
        }
      }
    });
  }
  function shellsAt(dt) {
    const spread = clamp(cam.aspect * 1.31, 0.52, 1);
    shells.forEach((s, i) => {
      const shade = shellShades[i];
      shade.visible = s.visible && s !== holding;
      if (s === holding) return;
      const x = (i - 1) * 1.11 * spread,
        z = -0.58 + (i === 1 ? 0.54 : -0.15);
      s.position.set(x, bed(x, z) + 0.027, z);
      s.rotation.set(0.035, i * 0.77 - 0.76, 0);
      shade.position.copy(s.position);
      shade.rotation.y = s.rotation.y;
    });
    aligned = pick(0, 0);
    if (!holding) return;
    inspectTime += dt;
    const u = smooth(0.185, 0.73, inspectTime),
      putAway = smooth(0.98, 1.34, inspectTime);
    const size = 1 - u * (cam.aspect < 0.74 ? 0.42 : 0.285);
    holding.scale.setScalar(size);
    holding.position.copy(inspect).lerp(
      point
        .set(0.31 * putAway, -0.078 - 1.12 * putAway, -1.18)
        .applyQuaternion(cam.quaternion)
        .add(cam.position),
      u
    );
    palmAngle
      .copy(cam.quaternion)
      .multiply(handFrame.setFromEuler(motionAngle.set(1.02, 0.19 + 0.13 * Math.sin(inspectTime * 5), 0.11)));
    holding.quaternion.copy(startAngle).slerp(palmAngle, u);
    glove.visible = true;
    glove.scale.setScalar(size);
    glove.quaternion.copy(holding.quaternion);
    glove.position.copy(holding.position).add(
      arm
        .set(0.049, -0.098, 0.178 + 0.27 * (1 - u))
        .multiplyScalar(size)
        .applyQuaternion(holding.quaternion)
    );
    glove.position.lerp(
      arm.set(0.34, -0.63, -0.96).applyQuaternion(cam.quaternion).add(cam.position),
      1 - smooth(0, 0.2, inspectTime)
    );
    if (u < 1) {
      const palm = glove.position;
      palm.y = Math.max(palm.y, bed(palm.x, palm.z) + 0.09 * (1 - u));
    }
    if (inspectTime > 1.34) {
      glove.visible = holding.visible = false;
      holding = null;
      score[1]++;
      audio.cue('hit');
    }
  }
  function chase(dt, t) {
    const { body, net } = crab;
    const amplitude = clamp(cam.aspect * 1.51, 0.66, 1.43);
    const a = t * 1.43 + 0.36 * Math.sin(t * 2.8);
    const x = amplitude * Math.sin(a),
      z = -4.67 + 0.21 * Math.sin(t * 2);
    const h = bed(x, z);
    if (!caught && !releasing) {
      body.position.set(x, h + 0.012, z);
      body.rotation.y = 0.27 * Math.sin(a + 0.4);
    }
    crabShade.visible = !caught && !releasing;
    crabShade.position.copy(body.position);
    crab.animate(t, !caught && Math.abs(Math.cos(a)) > 0.3, caught ? smooth(0.21, 0.42, netTime) : releasing);
    if (activeNet) {
      netTime += dt;
      const u = smooth(0, 0.22, netTime);
      net.position.copy(grabAt);
      net.position.y += 1.33 * (1 - u);
      net.position.z += 0.58 * (1 - u);
      if (netTime > 0.22 && !caught && netTime < 0.31) {
        if (Math.hypot(body.position.x - grabAt.x, body.position.z - grabAt.z) < 0.51) {
          caught = true;
          audio.cue('hit');
        } else netTime = 0.31;
      }
      if (caught) {
        net.position.lerp(
          point
            .set(0, -0.18, -Math.max(1.47, 1.115 / Math.max(0.28, cam.aspect)))
            .applyQuaternion(cam.quaternion)
            .add(cam.position),
          smooth(0.26, 0.92, netTime)
        );
        body.position.copy(net.position);
        if (netTime > 0.93) activeNet = false;
      } else if (netTime > 0.31) {
        net.position.y += smooth(0.31, 0.72, netTime);
        if (netTime > 0.72) {
          activeNet = net.visible = false;
          say('扑空啦，往它前面一点下网|Missed! Lead the crab.');
          audio.cue('miss');
        }
      }
    }
    if (net.visible) {
      glove.visible = true;
      glove.position.copy(net.position).add(arm.set(0.503, 0.081, 0.55));
      glove.rotation.set(0.496, 0.482, -0.88);
      glove.scale.setScalar(0.632);
    }
    if (releasing) {
      releasing = Math.max(0, releasing - dt * 0.83);
      net.visible = false;
      body.position.copy(net.position).lerp(point.set(x, h + 0.012, z), smooth(0, 1, 1 - releasing));
      body.rotation.y = -releasing * 1.7;
    }
  }
  function publish() {
    const locked = !!(holding || activeNet || releasing || travel > 0);
    const finished = score[mode] >= counts[mode];
    const prompt = caught
      ? '托稳网兜，松手放生|Keep the net steady and release'
      : releasing
        ? '看它回到沙地|Watch it scuttle home'
        : holding
          ? '看看贝壳的纹路|Look at the ridges'
          : finished
            ? complete()
              ? '三项都完成了，可以上岸啦|All done · Return to shore'
              : '换个玩法，继续潜水|Choose another activity'
            : hints[mode];
    const status =
      messageTime > 0
        ? hint
        : caught
          ? '抓到了！|Caught it!'
          : holding
            ? '贝壳在手心里|A scallop up close'
            : finished
              ? counts[mode] + ' / ' + counts[mode] + '  ✓'
              : score[mode] + ' / ' + counts[mode];
    const key = mode + prompt + status + locked + score.join(',') + aligned;
    if (key === previous) return;
    previous = key;
    const next = score.findIndex((s, i) => s < counts[i]);
    update({
      title: start.name,
      hint: prompt,
      status,
      progress: total() / 10,
      stick: !caught && !holding && !releasing,
      tools: modes.map((k, i) => [k, names[i], mode === i, score[i] >= counts[i]]),
      keep: total() > 0 && !locked && !caught && !complete(),
      reticle: !locked && mode > 0 && !finished && !caught,
      centered: mode === 1 && aligned >= 0,
      action: locked
        ? null
        : caught
          ? '放生|Release'
          : finished
            ? next < 0
              ? '上岸|Surface'
              : names[next]
            : jobs[mode],
    });
  }
  return {
    action,
    tap: interact,
    key(code, repeat) {
      if (!/^Digit[123]$/.test(code)) return false;
      if (!repeat) switchTo(Number(code.at(-1)) - 1);
      return true;
    },
    look(dx, dy) {
      if (caught || holding || releasing || activeNet) return;
      yaw = clamp(yaw + 0.0036 * dx, -0.86, 0.86);
      tilt = clamp(tilt + 0.0035 * dy, -0.41, 0.66);
    },
    frame(dt, t, input) {
      elapsed += dt;
      cooldown -= dt;
      messageTime -= dt;
      travel = Math.max(0, travel - dt * 1.14);
      if (!caught && !holding && !releasing && !activeNet) {
        strafe = clamp(strafe + input.x * dt * 1.57, -1.43, 1.43);
        swim = clamp(swim + input.y * dt * 1.2, -0.87, 0.85);
      }
      const [y, z, aimY, aimZ] = [
        [1.72, 4.27, 1.32, 0.34],
        [2.01, 2.04, 0.07, -0.52],
        [1.54, -1.68, 0.16, -4.66],
      ][mode];
      // Give both claws room at the ends of the run on a narrow phone.
      const distance = mode === 2 ? clamp(0.598 / cam.aspect, 1, 1.52) : 1;
      base.set(
        strafe,
        aimY + (y - aimY) * distance + (prefs.still ? 0 : 0.026 * Math.sin(1.15 * t)),
        aimZ + (z - aimZ) * distance - swim
      );
      const pitch = Math.atan2(aimY - y, z - aimZ) + tilt;
      const weight = travel > 0 ? clamp(dt * 6) : 1;
      eye.copy(cam.position).lerp(base, weight);
      cam.position.copy(eye);
      cam.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(pitch, -yaw, 0, 'YXZ')), weight);
      cam.updateMatrixWorld();
      focus.copy(cam.position);
      feeder(dt, t);
      shellsAt(dt);
      chase(dt, t);
      if (options.assist && !travel && !holding && !activeNet && !releasing) {
        if (caught) interact();
        else if (score[mode] >= counts[mode]) action();
        else if (mode === 0 && !bait.some((b) => b.visible)) scatter(0, 0);
        else if (mode === 1) {
          focusPoint.copy(shells.find((s) => s.visible).position).project(cam);
          interact(focusPoint.x, focusPoint.y);
        } else if (mode === 2 && Math.abs(Math.cos(t * 1.43 + 0.36 * Math.sin(t * 2.8))) < 0.19) {
          focusPoint.copy(crab.body.position).project(cam);
          interact(focusPoint.x, focusPoint.y);
        }
      }
      publish();
      if (done)
        this.result = {
          title: '珊瑚花园探趣|Reef discoveries',
          score: total(),
          reef: [...score],
          detail:
            '喂鱼 ' +
            score[0] +
            ' · 捡贝 ' +
            score[1] +
            ' · 放生 ' +
            score[2] +
            '|Fed ' +
            score[0] +
            ' · Shells ' +
            score[1] +
            ' · Released ' +
            score[2],
        };
    },
  };
}
