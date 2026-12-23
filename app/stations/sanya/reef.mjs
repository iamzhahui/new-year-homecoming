import * as T from 'three';
import { TAU, random, clamp, turn, heading, lerp } from './atlas.mjs';
import { mesh, group, workshop } from './props.mjs';
import { fish } from './journal.mjs';

function coralGarden(art) {
  const rng = random(482),
    { instance, ball, beam } = art;
  // A branching colony, a whorl of plates and a carmine anemone form
  // separate silhouettes in the beam of the diver's camera.
  function branch(x, y, z, r, depth, c) {
    const end = [x + r * (rng() - 0.5) * 1.39, y + r * (0.73 + rng() * 0.59), z + r * (rng() - 0.5) * 1.37];
    beam(c, [x, y, z], end, r * 0.158);
    if (!depth) {
      ball(0xffedaa, ...end, r * 0.22, r * 0.23, r * 0.23);
      return;
    }
    for (let i = 0; i < 3; i++) branch(...end, r * (0.51 + rng() * 0.23), depth - 1, c);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    branch(2.31 + Math.cos(a) * 0.52, 0.11, -3 + Math.sin(a) * 0.47, 0.51, 3, i % 2 ? 0xff4935 : 0xff8b38);
  }
  for (let i = 0; i < 85; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 85);
    const x = -2.89 + r * Math.cos(a),
      z = -2 + r * Math.sin(a);
    const tip = [x + 0.16 * Math.sin(a), 0.57 + rng() * 0.47, z + 0.13 * Math.cos(a)];
    beam(0xdb6550, [x, 0.05, z], tip, 0.043);
    ball(0xffce7c, ...tip, 0.068, 0.092, 0.068);
  }
  for (let i = 0; i < (art.low ? 130 : 235); i++) {
    const x = rng() * 32 - 16,
      z = 6 - rng() * 33;
    if (Math.abs(x) < 5 && z > -15) continue;
    const a = rng() * TAU,
      r = 0.32 + rng() * 1.85;
    instance(
      'pebble',
      i % 2 === 0 ? 0x297974 : 0x437784,
      x,
      0.05,
      z,
      r,
      r * (0.28 + rng() * 0.43),
      r * 0.93,
      a,
      0.24,
      a
    );
    if (i % 7 === 0) branch(x, 0.42 * r, z, 0.64, 2, i % 2 ? 0xeda234 : 0xd72e42);
    if (i % 4 === 0) {
      for (let j = 0; j < 5; j++)
        ball(
          i % 3 ? 0xd8af5f : 0x6dd49c,
          x + 0.29 * Math.sin(j),
          r * 0.38 + 0.15 * j,
          z + 0.22 * Math.cos(j),
          0.68 - j * 0.052,
          0.084,
          0.47 - j * 0.02,
          j * 0.93,
          0.18,
          0.085
        );
    } else
      for (let k = 0; k < 5; k++) {
        const ox = x + 0.27 * Math.cos(k * 2.4),
          oz = z + 0.27 * Math.sin(k * 2.4);
        instance(
          'cone',
          k % 2 ? 0x38b891 : 0x249873,
          ox,
          0.44,
          oz,
          0.088,
          0.8 + rng(),
          0.08,
          a,
          0.61 * rng(),
          rng() - 0.5
        );
      }
  }
  // Slatted, open boat-shaped habitat, with gaps for the small shoal.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      const x = -6.2 + k * 0.61;
      const edge = Math.sin((Math.PI * k) / 8);
      const z = -10 + s * (0.27 + edge * 0.92);
      beam(0x639490, [x, 0.05, -10 + 0.62 * (z + 10)], [x, 1.49 + 0.45 * (1 - edge), z], 0.115);
      if (k < 8)
        for (let j = 0; j < 2; j++) {
          const nz = -10 + s * (0.27 + Math.sin((Math.PI * (k + 1)) / 8) * 0.92);
          beam(0x4f7776, [x, 0.7 + j * 0.81, z], [x + 0.63, 0.7 + j * 0.81, nz], 0.108);
        }
      if (k % 3 === 1) branch(x, 1.43, z, 0.27, 1, 0xeb774f);
    }
  }
  for (let k = 0; k < 8; k++)
    beam(0x317567, [-6 + k * 0.59, 0.095, -10.78], [-6 + k * 0.59, 0.095, -9.23], 0.13);
  beam(0x85674e, [-4, 0, -10], [-4, 2.95, -10], 0.073);
  beam(0x72694e, [-5, 2.37, -10], [-3, 2.37, -10], 0.074);
}

function shoal(root, low) {
  const sphere = new T.SphereGeometry(1, 18, 11);
  const orange = new T.MeshStandardMaterial({ color: 0xf44718, roughness: 0.39, emissive: 0x5c1304 });
  const ivory = new T.MeshLambertMaterial({ color: 0xffefce });
  const black = new T.MeshLambertMaterial({ color: 0x24152a });
  const clown = group(root);
  const oval = (parent, mat, x, y, z, w, h, d, rz = 0) => {
    const o = mesh(parent, sphere, mat, x, y, z);
    o.scale.set(w, h, d);
    o.rotation.z = rz;
    return o;
  };
  oval(clown, black, -0.1, 0, 0, 0.62, 0.353, 0.153);
  oval(clown, orange, 0, 0, 0, 0.646, 0.35, 0.186);
  oval(clown, orange, -0.12, 0.26, 0, 0.36, 0.16, 0.05, -0.13);
  oval(clown, black, 0.212, 0, 0, 0.128, 0.356, 0.199);
  oval(clown, ivory, 0.222, 0, 0, 0.086, 0.35, 0.204);
  const tail = group(clown, -0.48, 0, 0);
  oval(tail, orange, -0.21, 0.041, 0, 0.204, 0.225, 0.046, 0.72);
  for (const s of [-1, 1]) {
    oval(clown, ivory, 0.453, 0.069, s * 0.136, 0.069, 0.069, 0.024);
    oval(clown, black, 0.468, 0.069, s * 0.156, 0.047, 0.051, 0.023);
    oval(clown, orange, -0.089, -0.053, s * 0.18, 0.22, 0.102, 0.063, 0.61);
    oval(clown, black, -0.16, -0.228, s * 0.045, 0.24, 0.088, 0.095, 0.19);
  }
  const fishMesh = new T.BufferGeometry();
  const vertices = [
    [0.42, 0, 0],
    [0, 0.115, 0],
    [0, -0.092, 0],
    [-0.32, 0, 0],
    [0, 0.01, 0.096],
    [0, 0.01, -0.092],
    [-0.46, 0.138, 0],
    [-0.46, -0.125, 0],
  ];
  fishMesh.setAttribute('position', new T.Float32BufferAttribute(vertices.flat(), 3));
  fishMesh.setIndex([0, 1, 4, 0, 4, 2, 3, 4, 1, 3, 2, 4, 0, 5, 1, 0, 2, 5, 3, 1, 5, 3, 5, 2, 3, 6, 7]);
  fishMesh.computeVertexNormals();
  const count = low ? 89 : 172;
  const school = new T.InstancedMesh(
    fishMesh,
    new T.MeshPhongMaterial({ color: 0xe4fffc, shininess: 72, side: T.DoubleSide, emissive: 0x285c63 }),
    count
  );
  school.frustumCulled = false;
  root.add(school);
  const lead = new T.Vector3(),
    dummy = new T.Object3D();
  return {
    clown: clown.position,
    silver: lead,
    frame(t) {
      clown.position.set(
        -2.91 + 0.59 * Math.sin(t * 0.85),
        1.56 + Math.sin(t * 2.25) * 0.12,
        -2 + Math.cos(t * 0.85) * 0.38
      );
      clown.rotation.y = 0.48 * Math.sin(t * 1.24);
      tail.rotation.y = 0.62 * Math.cos(t * 8);
      lead.set(3.79 + 1.43 * Math.sin(t * 0.48), 3.11 + 0.36 * Math.cos(t * 0.92), -11.5);
      for (let i = 0; i < count; i++) {
        const a = i * 2.4 + t * 0.84,
          r = 0.47 + (1.38 * (i % 11)) / 11;
        dummy.position.set(
          lead.x + Math.cos(a) * 2.33 * r,
          lead.y + 0.58 * r * Math.sin(a * 2 + i * 0.014),
          lead.z + Math.sin(a) * r * 1.44
        );
        dummy.rotation.set(
          0.01,
          Math.PI + a - Math.PI / 2 + 0.18 * Math.cos(t * 9 + i),
          0.21 * Math.cos(a)
        );
        dummy.scale.setScalar(0.54 + (i % 9) / 15);
        dummy.updateMatrix();
        school.setMatrixAt(i, dummy.matrix);
      }
      school.instanceMatrix.needsUpdate = true;
    },
  };
}

function lagoon(root, low) {
  const uniforms = { at: { value: 0 } };
  const sand = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec2 spot;
      void main(){
        spot=position.xz;
        vec3 q=position;
        q.y+=.14*sin(spot.x*.46)*cos(spot.y*.64);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    fragmentShader: `varying vec2 spot; uniform float at;
      void main(){
        vec2 v=spot*3.;
        float shimmer=0.;
        for(int i=0;i<4;i++){
          v+=vec2(cos(v.y*.96+at*.5), sin(v.x+at*.42));
          shimmer+=abs(cos(v.x+v.y));
        }
        float caustic=1.-smoothstep(.22,1.07,shimmer*.45);
        vec3 sand=vec3(.14,.52,.48)+vec3(.44,.51,.37)*caustic;
        float d=distance(cameraPosition,vec3(spot.x,0.,spot.y));
        gl_FragColor=vec4(mix(sand,vec3(.007,.105,.18),smoothstep(3.,24.,d)),1.);
        #include <colorspace_fragment>
      }`,
  });
  mesh(root, new T.PlaneGeometry(80, 80, 80, 80).rotateX(-Math.PI / 2), sand);
  const beams = new T.MeshBasicMaterial({
    color: 0x79eeff,
    transparent: true,
    opacity: 0.045,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 14; i++) {
    mesh(
      root,
      new T.CylinderGeometry(0.42, 1.96, 21, 8, 1, true),
      beams,
      i * 2.3 - 14,
      6,
      -6 - 7 * Math.cos(i * 2.4)
    ).rotation.z = -0.39;
  }
  const count = low ? 124 : 320,
    positions = new Float32Array(count * 3),
    rng = random(5315);
  for (let j = 0; j < count; j++) {
    positions[3 * j] = rng() * 20 - 10;
    positions[3 * j + 1] = rng() * 12;
    positions[3 * j + 2] = rng() * 22 - 16;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  const bubbles = new T.Points(
    geometry,
    new T.PointsMaterial({
      size: 0.036,
      opacity: 0.68,
      transparent: true,
      color: 0xc1ffff,
      depthWrite: false,
    })
  );
  root.add(bubbles);
  const spot = new T.DirectionalLight(0xbaffff, 2.52);
  spot.position.set(6, 14, 1);
  root.add(spot, new T.HemisphereLight(0xdefcff, 0x44a6af, 1.93));
  return (t, dt) => {
    uniforms.at.value = t;
    for (let i = 1; i < positions.length; i += 3)
      positions[i] = (positions[i] + dt * (0.22 + 0.19 * (i % 5))) % 12;
    geometry.attributes.position.needsUpdate = true;
  };
}

export function dive({ root, world, scene, cam, kit, options, update, focus, audio, start, shot }) {
  const art = workshop(root, 'reef', kit, world.art.low);
  coralGarden(art);
  art.finish();
  const school = shoal(root, art.low),
    motion = lagoon(root, art.low);
  const targets = {
    clown: school.clown,
    antler: new T.Vector3(2.31, 1.03, -3),
    reefhouse: new T.Vector3(-4, 1.57, -10),
    silver: school.silver,
  };
  const list = Object.keys(targets),
    found = [],
    photos = {};
  const previousBackground = scene.background;
  world.root.visible = false;
  scene.background = new T.Color(0x075876);
  scene.fog = new T.FogExp2(0x086481, 0.072);
  let yaw = -0.27,
    pitch = -0.115,
    swim = 0,
    last = '',
    hint = '',
    framed = false,
    help = options.assist;
  let centeredFor = 0,
    done = false;
  const view = new T.Vector3();
  const status = () => found.length + ' / ' + list.length;
  function collect() {
    if (done) return;
    const key = list[found.length];
    if (!framed) {
      help = true;
      hint = 'aim';
      audio.cue('miss');
      return;
    }
    audio.cue('snap');
    photos[key] = shot(410, 0.75);
    found.push(key);
    hint = '';
    centeredFor = 0;
    framed = false;
    help = options.assist;
    if (found.length === list.length) done = true;
  }
  return {
    dispose() {
      scene.background = previousBackground;
    },
    action(which) {
      if (which === 'assist') help = true;
      else if (which === 'keep' && found.length) done = true;
      else collect();
    },
    look(dx, dy) {
      yaw = clamp(yaw + 0.004 * dx, -1.26, 1.26);
      pitch = clamp(pitch + 0.004 * dy, -0.93, 0.59);
      help = false;
    },
    frame(dt, t, input) {
      if (done) {
        this.result = {
          title: '海底拜年图鉴|Reef album',
          found,
          photos,
          score: found.length,
          detail:
            '拍到了 ' +
            found.length +
            ' 种海底景象，照片已贴进图鉴。|' +
            found.length +
            ' reef discoveries added to your album.',
        };
        return;
      }
      const key = list[found.length],
        target = targets[key];
      school.frame(t);
      motion(t, dt);
      const home = found.length < 2 ? 0 : 1;
      swim = clamp(swim + input.y * dt * 0.62, 0, 1);
      if (help || (home && !input.y)) swim = lerp(swim, home, clamp(dt * 1.7));
      cam.position.set(
        0.58 * Math.sin(swim * Math.PI),
        2.62 + Math.sin(t * 0.82) * 0.053,
        4.91 - swim * 6.68
      );
      focus.copy(cam.position);
      const d = view.copy(target).sub(cam.position);
      const desired = heading(d.x, d.z),
        tilt = Math.atan2(d.y, Math.hypot(d.x, d.z));
      yaw = clamp(yaw + input.x * dt * 0.82, -1.31, 1.31);
      if (help) {
        yaw += turn(yaw, desired) * clamp(dt * 3.6);
        pitch = lerp(pitch, tilt, clamp(dt * 3.6));
      }
      cam.rotation.set(pitch, -yaw, 0, 'YXZ');
      cam.updateMatrixWorld();
      view.copy(target).project(cam);
      framed = view.z < 1 && Math.hypot(view.x * cam.aspect, view.y) < 0.165 && Math.abs(view.x) < 0.27;
      centeredFor = framed ? centeredFor + dt : 0;
      const arrow =
        Math.abs(view.x * cam.aspect) > Math.abs(view.y)
          ? view.x > 0
            ? '→'
            : '←'
          : view.y > 0
            ? '↑'
            : '↓';
      const message = framed
        ? hint === 'aim'
          ? '已追上，再拍一次|In focus. Try again.'
          : '对准了，拍照吧|In focus. Take the shot.'
        : help
          ? '正在对准|Framing…'
          : arrow;
      const state = message + key + hint;
      if (last !== state) {
        last = state;
        const [cn, en] = fish[key][0].split('|');
        update({
          title: start.name,
          hint: status() + '　寻找' + cn + '|' + status() + '　Find ' + en,
          status: message,
          action: '拍照|Capture',
          secondary: '帮我对准|Aim for me',
          keep: found.length > 0,
          centered: framed,
          reticle: true,
          progress: found.length / list.length,
        });
      }
      if (options.assist && centeredFor > 1.9) collect();
    },
  };
}
