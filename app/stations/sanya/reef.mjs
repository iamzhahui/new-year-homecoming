import * as T from 'three';
import { TAU, random, clamp, turn, heading, lerp } from './atlas.mjs';
import { mesh, group, workshop } from './props.mjs';
import { tidepool } from './tidepool.mjs';
import { fish } from './journal.mjs';

function coralGarden(art) {
  const rng = random(482),
    { instance, ball, beam } = art;
  // Layer the reef ledges around the clear swimming and camera corridor.
  const rock = new T.IcosahedronGeometry(1, art.low ? 3 : 6);
  const pos = rock.attributes.position;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const fold = Math.sin(x * 9 + z) * Math.cos(y * 12 + z * 4) * 0.096 + 0.06 * Math.sin(z * 15 + y);
    const r = 1 + fold;
    pos.setXYZ(i, x * r, y * r, z * r);
    new T.Color(0x36757a)
      .lerp(new T.Color(0xe5cb89), clamp(0.28 + y * 0.41 + fold * 2 + rng() * 0.18))
      .toArray(colors, i * 3);
  }
  rock.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  rock.computeVertexNormals();
  art.shapes.Ledge = rock;
  for (let j = 0; j < 3; j++) {
    const a = j * 2.4;
    art.prop('Acropora', 2.31 + 0.53 * Math.cos(a), 0.14, -3 + 0.45 * Math.sin(a), 1.03 + 0.17 * j, a);
  }
  instance('Ledge', 0xffffff, 2.31, -0.19, -3, 1.84, 0.59, 1.45);
  art.shade(2.31, 0.15, -3, 2.6, 2);
  instance('Ledge', 0xffffff, -2.89, -0.15, -2, 1.41, 0.67, 1.06);
  const tendril = new T.TubeGeometry(
    new T.CatmullRomCurve3(
      [
        [0, 0, 0],
        [0.12, 0.36, 0.07],
        [0.05, 0.74, 0.16],
        [0.33, 1, 0.14],
      ].map((p) => new T.Vector3(...p))
    ),
    14,
    0.047,
    7,
    false
  );
  art.shapes.Tendril = tendril;
  for (let i = 0; i < 188; i++) {
    const a = i * 2.4,
      r = 0.89 * Math.sqrt(i / 188);
    const x = -2.89 + r * Math.cos(a),
      z = -2 + r * Math.sin(a),
      h = 0.47 + rng() * 0.43;
    const scale = 0.54 + rng() * 0.47;
    instance('Tendril', i % 3 ? 0xca427a : 0xff7552, x, 0.27, z, scale, h, scale, -a);
    ball(
      i % 3 ? 0xffbb9d : 0xffdb73,
      x + scale * (0.33 * Math.cos(a) - 0.14 * Math.sin(a)),
      0.27 + h,
      z + scale * (0.33 * Math.sin(a) + 0.14 * Math.cos(a)),
      0.045,
      0.071,
      0.045
    );
  }
  for (let i = 0; i < (art.low ? 108 : 189); i++) {
    const x = rng() * 42 - 21,
      z = 5 - rng() * 31;
    if (Math.abs(x) < 5.35 && z > -14) continue;
    const a = rng() * TAU,
      r = 0.5 + rng() * 1.85;
    const h = r * (0.37 + 0.47 * rng()) + Math.max(0, -z - 13) * 0.24;
    instance('Ledge', 0xffffff, x, -0.28, z, r, h, r * 0.93, a);
    if (i % 2 === 0) {
      const branch = i % 10 === 0;
      instance(
        branch ? 'Acropora' : 'Montipora',
        [0xfffcef, 0xfa72da, 0x90ffce, 0xffb545][(i / 2) % 4],
        x,
        h * 0.86 - 0.39,
        z,
        r * 0.72,
        r * 0.69,
        r * 0.72,
        a
      );
    }
    if (i % 3 === 0)
      for (let k = 0; k < 9; k++) {
        const b = k * 2.4;
        instance(
          'cone',
          k % 2 ? 0x38b891 : 0x249873,
          x + r * Math.cos(b),
          0.32,
          z + r * Math.sin(b),
          0.049,
          0.6 + rng(),
          0.12,
          a,
          0.61 * rng(),
          rng() - 0.5
        );
      }
  }
  for (let i = 0; i < 12; i++) {
    const x = (i % 2 ? 1 : -1) * (4.4 + rng() * 1.5),
      z = 2 - i * 1.22;
    instance('Ledge', 0xffffff, x, -0.22, z, 1.06, 0.62, 0.89, i);
    art.prop(i % 4 === 0 ? 'Acropora' : 'Montipora', x, 0.02, z, 0.78 + rng() * 0.52, i);
  }
  for (let i = 0; i < 580; i++) {
    const r = 0.015 + rng() ** 4 * 0.19;
    ball(i % 2 ? 0x518987 : 0xe2c090, rng() * 17 - 8.5, 0.013, 4 - rng() * 16, r, r * 0.48, r * 0.77, i);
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
      if (k % 3 === 1) art.prop('Acropora', x, 1.45, z, 0.39, k);
    }
  }
  for (let k = 0; k < 8; k++)
    beam(0x317567, [-6 + k * 0.59, 0.095, -10.78], [-6 + k * 0.59, 0.095, -9.23], 0.13);
  beam(0x85674e, [-4, 0, -10], [-4, 2.95, -10], 0.073);
  beam(0x72694e, [-5, 2.37, -10], [-3, 2.37, -10], 0.074);
}

function shoal(root, low, kit) {
  const sphere = new T.SphereGeometry(1, 28, 19);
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
  // Pigment bands follow the tapered body rather than overlapping discs.
  const body = new T.SphereGeometry(1, 192, 96),
    pigment = [];
  for (let i = 0; i < body.attributes.position.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(body.attributes.position, i);
    const u = v.x + 0.066 * Math.cos(v.y * 4) * Math.max(0, -v.x);
    const d = Math.min(Math.abs(u - 0.34), Math.abs(u + 0.28) * 0.74, Math.abs(u + 0.79) * 1.55);
    new T.Color(0xfff9df)
      .lerp(new T.Color(0x190f25), clamp((d - 0.078) * 38))
      .lerp(new T.Color(0xff590a), clamp((d - 0.129) * 36))
      .multiplyScalar(0.92 + 0.14 * v.y)
      .toArray(pigment, i * 3);
    body.attributes.position.setXYZ(i, 0.67 * v.x, 0.35 * v.y * (1 + 0.26 * v.x), 0.188 * v.z);
  }
  body.setAttribute('color', new T.Float32BufferAttribute(pigment, 3));
  body.computeVertexNormals();
  mesh(clown, body, new T.MeshPhongMaterial({ vertexColors: true, shininess: 34 }));
  oval(clown, black, -0.109, 0.264, 0, 0.385, 0.16, 0.035, 0.1);
  oval(clown, orange, -0.11, 0.258, 0, 0.357, 0.14, 0.04, 0.1);
  const tail = group(clown, -0.48, 0, 0);
  oval(tail, black, -0.213, 0.041, 0, 0.231, 0.245, 0.042, 0.72);
  oval(tail, orange, -0.21, 0.041, 0, 0.204, 0.225, 0.046, 0.72);
  for (const s of [-1, 1]) {
    oval(clown, ivory, 0.453, 0.069, s * 0.136, 0.069, 0.069, 0.024);
    oval(clown, black, 0.468, 0.069, s * 0.156, 0.047, 0.051, 0.023);
    oval(clown, ivory, 0.483, 0.089, s * 0.179, 0.015, 0.015, 0.009);
    oval(clown, orange, -0.089, -0.053, s * 0.18, 0.22, 0.102, 0.063, 0.61);
    oval(clown, black, -0.16, -0.228, s * 0.045, 0.24, 0.088, 0.095, 0.19);
  }
  const fishMesh = kit.Silverjack;
  const count = low ? 89 : 172;
  const school = new T.InstancedMesh(
    fishMesh,
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 72, side: T.DoubleSide, emissive: 0x102731 }),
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
        dummy.rotation.set(0.01, Math.PI + a - Math.PI / 2 + 0.18 * Math.cos(t * 9 + i), 0.21 * Math.cos(a));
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
        vec2 v=spot*5.+.55*sin(spot.yx*3.1);
        float grain=fract(sin(dot(floor(spot*189.),vec2(25.31,57.53)))*42753.);
        float ripple=sin(spot.x*9.+sin(spot.y*3.1)+.4*sin(spot.y*5.));
        float shimmer=0.;
        for(int i=0;i<4;i++){
          v+=vec2(cos(v.y*.96+at*.5), sin(v.x+at*.42));
          shimmer+=abs(cos(v.x+v.y));
        }
        float caustic=1.-smoothstep(.22,1.07,shimmer*.45);
        float shadow=min(length(spot-vec2(-2.89,-2.)),length(spot-vec2(2.31,-3.)));
        float ao=(.23+.77*smoothstep(.61,2.27,shadow))*(1.-.62*smoothstep(3.5,6.,abs(spot.x)));
        float light=pow(max(0.,1.-abs(sin(v.x*.68+v.y*.39))),9.);
        vec3 sand=vec3(.17,.39,.33)*(.78+.21*grain+.12*ripple)+vec3(.23,.43,.32)*(.38*caustic*caustic+.56*light);
        sand*=ao;
        float d=distance(cameraPosition,vec3(spot.x,0.,spot.y));
        gl_FragColor=vec4(mix(sand,vec3(.007,.105,.18),smoothstep(3.,24.,d)),1.);
        #include <colorspace_fragment>
      }`,
  });
  mesh(root, new T.PlaneGeometry(80, 80, 80, 80).rotateX(-Math.PI / 2), sand);
  // Moving surface highlights continue from the sandy bed over reef and fish.
  root.traverse((o) => {
    const mat = o.material;
    if (!mat || !(mat.isMeshLambertMaterial || mat.isMeshPhongMaterial)) return;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.at = uniforms.at;
      shader.vertexShader =
        'varying vec3 reefPos;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
        vec4 rp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          rp=instanceMatrix*rp;
        #endif
        reefPos=(modelMatrix*rp).xyz;`
        );
      shader.fragmentShader =
        'uniform float at; varying vec3 reefPos;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec2 p=(reefPos.xz+reefPos.y*vec2(.46,.33))*6.;
        p+=sin(p.yx*.81+at*.63)+.6*cos(p*.58-at*.79);
        float flare=pow(1.-abs(sin(p.x+p.y*.63)),10.);
        outgoingLight*=.97+.54*flare+.13*sin(p.y*.65);
        #include <opaque_fragment>`
        );
    };
  });
  const beams = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float at;
    void main(){float a=sin(v.x*3.14159);float b=.66+.34*cos(v.x*36.+at*.52);
    gl_FragColor=vec4(.45,.92,1.,.105*a*a*b*smoothstep(.21,.69,v.y));}`,
    transparent: true,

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
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying float alpha;
       void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(14./max(.2,-eye.z),1.,14.);
        alpha=.74*smoothstep(.29,1.5,-eye.z);
       }`,
      fragmentShader: `varying float alpha;
       void main(){
         vec2 p=gl_PointCoord*2.-1.;
         float r=length(p);
         float rim=exp(-46.*(r-.8)*(r-.8));
         float glint=exp(-17.*dot(p+.41,p+.41));
         gl_FragColor=vec4(.65,.96,1.,alpha*(.12+.47*rim+glint)*(1.-smoothstep(.79,1.,r)));
         #include <colorspace_fragment>
       }`,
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

export function dive(context) {
  const { root, world, scene, cam, kit, options, update, focus, audio, start, shot } = context;
  const art = workshop(root, 'reef', kit, world.art.low);
  coralGarden(art);
  art.finish();
  const adventure = context.options.choice === 1 ? null : tidepool(context);
  const school = shoal(root, art.low, kit),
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
  scene.background = new T.Color(0x053963);
  scene.fog = new T.FogExp2(0x085379, 0.059);
  if (adventure) {
    const previousFog = world.sky?.fog;
    return {
      ...adventure,
      dispose() {
        scene.background = previousBackground;
        scene.fog = previousFog ?? null;
      },
      frame(dt, t, input) {
        motion(t, dt);
        school.frame(t);
        adventure.frame(dt, t, input);
        this.result = adventure.result;
      },
    };
  }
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
        Math.abs(view.x * cam.aspect) > Math.abs(view.y) ? (view.x > 0 ? '→' : '←') : view.y > 0 ? '↑' : '↓';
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
