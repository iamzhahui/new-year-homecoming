import * as T from 'three';
import { clamp, smooth, TAU } from './atlas.mjs';
import { mesh, group } from './props.mjs';

const X = -23,
  Z = -13.55,
  HEIGHT = 24.34;
const v = (x, y, z) => new T.Vector3(x, y, z);

// The centreline is shared by the casing, sight line and feet. The first
// metre is vertical, followed by the steep chute and a long tangent runout.
export function buildCapsule(art) {
  const path = new T.CatmullRomCurve3(
    [
      [0, 0],
      [1.4, 0],
      [4, 0.56],
      [14, 3.24],
      [18, 4.52],
      [21, 6.2],
      [22.82, 8.68],
      [23.33, 11.35],
      [23.48, 13.64],
      [23.58, 17.65],
    ].map(([d, z]) => v(X, HEIGHT - d, Z + z))
  );
  const deck = group(art.root, X, HEIGHT, Z);
  const metal = new T.MeshPhongMaterial({ color: 0xd9e9eb, shininess: 90 });
  const rubber = new T.MeshPhongMaterial({ color: 0x132f43 });
  const amber = new T.MeshPhongMaterial({ color: 0xf6a32c, emissive: 0x602805 });
  const glass = new T.MeshPhongMaterial({
    color: 0x94f5ff,
    opacity: 0.15,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    shininess: 130,
  });
  const door = group(deck);
  for (const s of [-1, 1]) {
    const pivot = s === 1 ? door : deck;
    const panel = mesh(
      pivot,
      new T.CylinderGeometry(0.86, 0.86, 2.55, 56, 1, true, s === 1 ? -Math.PI / 2 : Math.PI / 2, Math.PI),
      glass,
      0,
      1.28
    );
    panel.castShadow = false;
    for (const y of [0.055, 2.5]) {
      mesh(pivot, new T.TorusGeometry(0.86, 0.049, 10, 64, Math.PI), metal, 0, y).rotation.x =
        (s * Math.PI) / 2;
    }
    mesh(deck, new T.CylinderGeometry(0.046, 0.046, 2.62, 20), metal, s * 0.866, 1.28, 0);
    for (let i = 0; i < 12; i++)
      mesh(deck, new T.BoxGeometry(0.024, 0.073, 0.055), amber, s * 0.804, 0.46 + i * 0.095, 0.065);
    art.box(0x256578, X + s * 1.28, HEIGHT - 0.09, Z - 0.96, 0.68, 0.22, 3.83);
    art.beam(0xc5e8db, [X + s * 1.52, HEIGHT, Z + 0.89], [X + s * 1.52, HEIGHT + 1.1, Z + 0.89], 0.05);
    for (const y of [0.58, 1.11])
      art.beam(0xd0edee, [X + s * 1.52, HEIGHT + y, Z + 0.89], [X + s * 1.52, HEIGHT + y, Z - 2.46], 0.04);
  }
  art.box(0x246275, X, HEIGHT - 0.08, Z - 1.69, 1.9, 0.16, 1.52);
  mesh(deck, new T.CylinderGeometry(0.99, 0.99, 0.14, 64), rubber, 0, 2.62);
  // Recess for the retracting plate, open on the shaft side.
  for (const y of [0.03, -0.13]) art.box(0x245269, X + 1.97, HEIGHT + y, Z, 2.08, 0.05, 1.94);
  for (const s of [-1, 1]) art.box(0xf6a32c, X + 1.97, HEIGHT - 0.05, Z + s * 0.94, 2.08, 0.15, 0.05);
  const floor = group(deck);
  mesh(floor, new T.CylinderGeometry(0.878, 0.878, 0.066, 64), rubber, 0, -0.033);
  for (let i = 0; i < 3; i++)
    mesh(floor, new T.TorusGeometry(0.68 + i * 0.065, 0.012, 8, 80), amber, 0, 0.004).rotation.x =
      Math.PI / 2;
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      mesh(floor, new T.BoxGeometry(0.14, 0.011, 0.023), metal, s * 0.139, 0.007, 0.044 * j - 0.067);
    }
    for (let j = 0; j < 3; j++)
      mesh(
        floor,
        new T.BoxGeometry(0.197, 0.012, 0.046),
        amber,
        s * 0.08,
        0.008,
        0.31 + j * 0.106
      ).rotation.y = s * 0.46;
  }
  // Front glazing rails move with the hatch and frame the view from inside.
  for (const side of [-1, 1]) {
    const upright = group(door);
    upright.rotation.y = side * 0.394;
    mesh(upright, new T.BoxGeometry(0.026, 2.45, 0.033), metal, 0, 1.28, 0.852);
    for (const y of [0.43, 1.86]) mesh(upright, new T.BoxGeometry(0.057, 0.14, 0.056), amber, 0, y, 0.85);
  }
  const lamps = [];
  for (let j = 0; j < 3; j++) {
    const light = new T.MeshBasicMaterial({ color: 0xff5a18 });
    lamps.push(light);
    mesh(deck, new T.SphereGeometry(0.044, 18, 12), light, (j - 1) * 0.119, 0.31, 0.755);
  }
  mesh(deck, new T.BoxGeometry(0.45, 0.153, 0.047), rubber, 0, 0.31, 0.81);
  // A sealed flume with glazed inspection panels, gasket seams and speed bands.
  const tube = new T.TubeGeometry(path, 168, 0.895, 40, false);
  tube.setDrawRange(0, Math.floor(168 * 0.86) * 40 * 6);
  const shell = mesh(
    art.root,
    tube,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;void main(){
      float segment=fract(q.x*13.);
      float strip=sin(q.y*6.28318*6.+q.x*4.);
      vec3 c=mix(vec3(.015,.105,.19),vec3(.016,.47,.57),.48+.39*strip);
      c+=.24*pow(max(0.,strip),12.);
      c=mix(c,vec3(.98,.36,.052),1.-smoothstep(.048,.055,segment));
      c=mix(c,vec3(.005,.02,.04),1.-smoothstep(.008,.012,segment));
      c+=vec3(.6,.91,1.)*(1.-smoothstep(.004,.017,abs(segment-.09)));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    })
  );
  const hoops = new T.TorusGeometry(0.9, 0.048, 10, 48);
  for (let i = 0; i <= 11; i++) {
    const t = i / 13;
    const hoop = mesh(art.root, hoops, i % 2 ? metal : amber);
    hoop.position.copy(path.getPointAt(t));
    hoop.lookAt(hoop.position.clone().add(path.getTangentAt(t)));
    if (i % 2 === 1 && i < 9) {
      const { x, y, z } = hoop.position;
      for (const s of [-1, 1]) art.beam(0x527580, [x + s * 0.94, y, z], [x + s * 1.95, y - 1.17, -16], 0.087);
    }
  }
  const end = path.getPointAt(0.84);
  for (const side of [-1, 1]) {
    const span = 5 - end.z,
      mid = (end.z + 5) / 2;
    art.box(0x196b82, X + side * 0.96, 0.96, mid, 0.16, 0.77, span);
    art.box(0xffc658, X + side * 0.96, 1.34, mid, 0.192, 0.054, span);
    for (let i = 0; i < 26; i++) {
      const z = end.z + (span * (i + 0.5)) / 26;
      art.box(i % 2 ? 0x54c6d7 : 0xf9f3cc, X + side * 0.877, 1.202, z, 0.021, 0.195, span / 26 - 0.012);
      art.box(i % 3 ? 0x27acbf : 0x349bb5, X + side * 0.877, 0.847, z, 0.021, 0.49, span / 26 - 0.012);
    }
  }
  function reset() {
    door.rotation.y = 0;
    floor.position.x = 0;
    shell.visible = true;
    lamps.forEach((l) => l.color.setHex(0xff5a18));
  }
  reset();
  return { path, door, floor, lamps, shell, reset };
}

export function plunge({ world, root, actor, cam, focus, options, audio, shot, start, update }) {
  const { path, door, floor, lamps, shell, reset } = world.set.capsule;
  reset();
  const steady = options.steady,
    length = path.getLength();
  const fallTime = 2.12,
    speed = 9.55 * fallTime,
    free = 0.5 * fallTime * speed;
  const braking = (2 * (length - free)) / speed,
    total = fallTime + braking;
  let elapsed = null,
    picture,
    last = '',
    tilt = 0.57,
    yaw = 0,
    progress = 0;
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(0.046, 6, 5),
    new T.MeshPhongMaterial({
      color: 0xc7faff,
      transparent: true,
      opacity: 0.69,
      depthWrite: false,
      shininess: 125,
    }),
    140
  );
  root.add(spray);
  spray.frustumCulled = false;
  const particle = new T.Object3D();
  const initial = cam.fov;
  const publish = (stage, status, action) => {
    const key = stage + status + Math.floor(progress * 80) + !!picture;
    if (key === last) return;
    last = key;
    update({
      stage,
      title: start.name,
      stick: false,
      progress,
      status,
      action,
      hint:
        stage === 'ready'
          ? '站在脚印上，拖动环顾塔下|Look around from the platform'
          : stage === 'count'
            ? '抱臂站稳 · 等待活门收回|Fold arms and brace'
            : stage === 'splash'
              ? '出水时抓拍浪花|Catch the splash'
              : '放手一搏 · 直降|Trapdoor plunge',
    });
  };
  actor.shade.visible = false;
  actor.head.visible = !!steady;
  publish('ready', '透明发射舱 · 24 米|Launch capsule · 24 m', '准备开舱|Arm hatch');
  function snap() {
    if (!picture) {
      picture = shot();
      audio.cue('snap');
    }
  }
  return {
    action() {
      if (elapsed === null) {
        elapsed = -3.8;
        audio.cue('lock');
      } else if (progress > 0.83) snap();
    },
    look(dx, dy) {
      if (elapsed === null && !steady) {
        tilt = clamp(tilt + 0.004 * dy, -0.33, 1.52);
        yaw = clamp(yaw + 0.004 * dx, -1.4, 1.4);
      }
    },
    dispose() {
      reset();
      cam.fov = initial;
      cam.updateProjectionMatrix();
      actor.head.visible = true;
      actor.body.rotation.set(0, 0, 0);
    },
    frame(dt, t) {
      const prev = elapsed ?? -4;
      if (elapsed !== null) elapsed += dt;
      const e = elapsed ?? -4;
      door.rotation.y = Math.PI * (1 - smooth(-3.8, -3.13, e));
      for (let i = 0; i < 3; i++) {
        if (prev < -3 + i && e >= -3 + i) audio.cue('tick');
        lamps[i].color.setHex(e >= -3 + i ? 0x56ffda : 0xe44315);
      }
      if (prev < 0 && e >= 0) audio.cue('release');
      floor.position.x = 1.91 * smooth(0, 0.115, e);
      const time = Math.max(0, e - 0.085),
        brake = clamp((time - fallTime) / braking);
      const dist = time < fallTime ? 4.775 * time * time : free + (length - free) * brake * (2 - brake);
      progress = clamp(dist / length);
      const foot = path.getPointAt(progress),
        axis = path.getTangentAt(progress);
      const angle = Math.atan2(Math.max(0, axis.z), -axis.y) * smooth(0.12, 0.34, time);
      actor.body.position.copy(foot);
      actor.body.rotation.set(-angle, 0, 0);
      actor.pose(t, 0, 'brace');
      focus.copy(foot);
      if (steady) {
        shell.visible = false;
        cam.position.set(-12, 14, cam.aspect < 1 ? 20 : 12);
        cam.lookAt(X, 12, -8);
      } else {
        const down = smooth(-2.9, -0.52, e);
        cam.position.copy(foot).add(v(0, 1.42, 0.515).applyAxisAngle(v(1, 0, 0), -angle));
        const pitch =
          (tilt * (1 - down) + 1.46 * down) * (1 - smooth(1.34, 2.61, time)) +
          0.015 * smooth(1.34, 2.61, time);
        const a = yaw * (1 - down);
        cam.lookAt(
          cam.position
            .clone()
            .add(v(Math.sin(a) * Math.cos(pitch), -Math.sin(pitch), Math.cos(a) * Math.cos(pitch)))
        );
        cam.fov = 74 + 10 * smooth(0.16, 1.58, time) - 12 * brake;
        cam.updateProjectionMatrix();
      }
      if (e < 0)
        publish(
          elapsed === null ? 'ready' : 'count',
          elapsed === null
            ? '透明发射舱 · 24 米|Launch capsule · 24 m'
            : e < -3
              ? '舱门锁定|Interlock'
              : String(Math.ceil(-e)),
          elapsed === null ? '准备开舱|Arm hatch' : null
        );
      else if (progress < 0.83) publish('fall', time < 1.65 ? '失重下坠|Free fall' : '冲出滑道|Runout', null);
      else
        publish(
          'splash',
          picture ? '已定格|Captured' : '浪花来了！|Splash!',
          picture ? null : '抓拍|Capture'
        );
      spray.visible = progress > 0.82;
      if (spray.visible) {
        if (prev >= 0 && !this.splashed) {
          audio.cue('splash');
          this.splashed = true;
        }
        for (let i = 0; i < spray.count; i++) {
          const u = (t * (1.32 + 0.24 * Math.cos(i)) + i * 0.618) % 1;
          const scatter = Math.cos(i * 13.61);
          particle.position.set(
            X + (i % 2 ? -1 : 1) * (0.15 + 0.47 * u + 0.19 * scatter),
            0.69 + Math.sin(Math.PI * u) * (1 + 0.55 * Math.cos(i * TAU * 0.38)),
            foot.z + 0.31 + u * 0.92 + 0.35 * scatter
          );
          particle.scale.set(0.31 + u * 0.46, 0.49 + Math.abs(1 - 2 * u), 0.32 + u * 0.34);
          particle.rotation.z = (i % 2 ? -1 : 1) * (u - 0.5);
          particle.updateMatrix();
          spray.setMatrixAt(i, particle.matrix);
        }
        spray.instanceMatrix.needsUpdate = true;
      }
      if (options.assist && progress > 0.91) snap();
      if (time > total + 1.54)
        this.result = {
          title: '落水一瞬|A perfect splash',
          earned: true,
          photo: picture,
          score: picture ? 1 : 0,
          detail: picture
            ? '抓到落水浪花了！|You caught the splash!'
            : '直降成功，下次试试出水抓拍。|Try capturing the splash next time.',
        };
    },
  };
}
