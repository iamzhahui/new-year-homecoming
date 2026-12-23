import * as T from "three";
import { meshIn, texture, staticArt } from "./art.mjs";
import { glows, glowTexture } from "./weather.mjs";
import { paintRibbon } from "./ribbon.mjs";
import { guest } from "./guests.mjs";
import { clamp, mix, random } from "./valley.mjs";

function rug(g, w, h) {
  g.fillStyle = "#882e2e";
  g.fillRect(0, 0, w, h);
  const gold = "#f0b465",
    blue = "#274d52",
    ink = "#562333";
  function shape(x, y, r, c) {
    g.fillStyle = c;
    g.beginPath();
    for (let j = 0; j < 8; j++) {
      const a = (Math.PI * j) / 4,
        b = j % 2 ? r * 0.542 : r;
      g.lineTo(x + b * Math.cos(a), y + b * Math.sin(a));
    }
    g.closePath();
    g.fill();
  }
  for (const [inset, c, sz] of [
    [12, gold, 12],
    [32, ink, 9],
    [67, blue, 58],
    [94, gold, 4],
    [107, ink, 7],
    [118, gold, 3],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = sz;
    g.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  }
  for (let j = 0; j < 16; j++) {
    for (const y of [66, h - 66]) {
      const x = 104 + (j * (w - 208)) / 15;
      for (const [r, c] of [
        [26, gold],
        [18, ink],
        [8, "#feedba"],
      ]) {
        shape(x, y, r, c);
        shape(y, x, r, c);
      }
    }
  }
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 2; i++) {
      const x = w / 2 + i * 144,
        y = h / 2 + j * 144;
      for (const [r, c] of [
        [75, ink],
        [62, gold],
        [55, blue],
        [31, gold],
        [20, "#a33425"],
      ])
        shape(x, y, r, c);
    }
  g.fillStyle = "rgba(251,196,120,.15)";
  for (let k = 0; k < w; k += 3) g.fillRect(k, 0, 1, h);
  g.fillStyle = "rgba(31,20,15,.13)";
  for (let k = 0; k < h; k += 4) g.fillRect(0, k, w, 1);
}

function hearthFloor(room) {
  const carpet = meshIn(
    room,
    new T.PlaneGeometry(4.26, 4.23),
    new T.MeshLambertMaterial({ map: texture(1024, 1024, rug) }),
    0,
    0.009,
    0.017,
    false,
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.receiveShadow = true;
  const shade = new T.MeshBasicMaterial({
    map: glowTexture(),
    color: 0x1a1121,
    opacity: 0.78,
    transparent: true,
    depthWrite: false,
  });
  for (const [x, z, w, d, y = 0.022] of [
    [0, -0.62, 4.03, 2.79],
    [-2.56, -2.14, 3.17, 2.61],
    [2.66, -2.17, 3.66, 2.54],
    [-0.68, -1.75, 1.57, 1.26],
    [0.68, -1.75, 1.57, 1.26],
    [-1.03, -0.151, 0.57, 0.42],
    [1.03, -0.151, 0.57, 0.42],
    [0, -0.94, 1.02, 0.63, 0.84],
    [-0.994, -0.79, 0.51, 0.51, 0.822],
    [0.994, -0.79, 0.51, 0.51, 0.822],
  ]) {
    meshIn(room, new T.PlaneGeometry(w, d), shade, x, y, z, false).rotation.x = -Math.PI / 2;
  }
}

function frostedView(room, kit) {
  const outside = new T.Group();
  room.add(outside);
  const s = staticArt(outside, kit);
  s.place("Distant", -1.12, -9, 0.24, 0.52, -0.37, false);
  s.place("SpruceMid", 2.21, -6.71, 0.4, 0.66, -0.33, false);
  s.place("SpruceMid", -3.28, -7.28, -1, 0.51, -0.45, false);
  s.place("Lamp", -2.04, -5.91, 0, 0.61, -0.22, false);
  s.place("Fir", 4.2, -8.9, 0, 0.94, -0.42, false);
  s.shape("box", 0xb9dcf1, 0, -0.474, -6.4, 17, 0.22, 10, 0, false, false);
  s.finish();
  const back = new T.MeshBasicMaterial({ color: 0x213953 });
  meshIn(outside, new T.PlaneGeometry(33, 25), back, 0, 4, -15, false);
  const blue = new T.PointLight(0x88beff, 21, 9);
  blue.position.set(0, 3.36, -4.8);
  outside.add(blue);
  const rnd = random(2407);
  const coords = new Float32Array(90 * 3);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(coords, 3));
  const flakes = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.044,
      color: 0xfff8e8,
      transparent: true,
      map: glowTexture(),
      opacity: 0.86,
      depthWrite: false,
    }),
  );
  const seeds = coords.map(() => rnd());
  flakes.frustumCulled = false;
  outside.add(flakes);
  const day = new T.Color(0x97c8e4),
    night = new T.Color(0x162d50);
  return (time, light, show) => {
    back.color.copy(day).lerp(night, light);
    flakes.visible = show;
    if (!show) return;
    for (let i = 0; i < coords.length; i += 3) {
      coords[i] = (seeds[i] - 0.5) * 5 + 0.13 * Math.sin(time * 1.7 + i);
      coords[i + 1] = 4 - ((seeds[i + 1] * 4 + time * 0.59) % 4);
      coords[i + 2] = -3.69 - seeds[i + 2] * 3;
    }
    geo.attributes.position.needsUpdate = true;
  };
}

export function steam(root, locations, colour = 0xffecc2) {
  const geo = new T.BufferGeometry();
  const coords = new Float32Array(locations.length * 7 * 3);
  geo.setAttribute("position", new T.BufferAttribute(coords, 3));
  const veil = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.167,
      color: colour,
      map: glowTexture(),
      opacity: 0.146,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  veil.frustumCulled = false;
  root.add(veil);
  return (t, on = true) => {
    veil.visible = on;
    if (!on) return;
    let j = 0;
    for (const pos of locations) {
      for (let i = 0; i < 7; i++) {
        const f = (t * 0.66 + i / 7) % 1;
        coords[j++] = pos.x + 0.04 * Math.sin(4 * t + i * 0.88 + pos.z) + 0.054 * f;
        coords[j++] = pos.y + f * 0.414;
        coords[j++] = pos.z + 0.035 * Math.sin(t * 3 + i);
      }
    }
    geo.attributes.position.needsUpdate = true;
  };
}

export function flames(room, x, y, z, w, h) {
  const time = { value: 0 };
  meshIn(
    room,
    new T.PlaneGeometry(w, h),
    new T.ShaderMaterial({
      uniforms: { time },
      vertexShader: `varying vec2 q;
       void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;
       uniform float time;
       float hash(vec2 p){
         vec3 a=fract(p.xyx*vec3(.103,.101,.097));
         a+=dot(a,a.yzx+19.13);
         return fract((a.x+a.y)*a.z);
       }
       float noise(vec2 p){
         vec2 a=floor(p),b=fract(p);
         b=b*b*(3.-2.*b);
         return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
                    mix(hash(a+vec2(0,1)),hash(a+vec2(1)),b.x),b.y);
       }
       void main(){
         vec2 p=q*vec2(6.,2.4);
         float drift=noise(p-vec2(0.,time*2.5));
         p.x+=.26*sin(q.y*9.-time*3.)+(.3+q.y)*drift;
         float flicker=noise(p-vec2(0.,time*3.3))+.32*noise(p*2.-vec2(0.,time*4.));
         float fuel=.3+.59*flicker-q.y-.23*pow(abs(2.*q.x-1.),2.);
         vec3 c=vec3(.159,.016,.012)+vec3(.56,.057,.001)*smoothstep(-.43,.07,fuel);
         c+=vec3(.44,.244,.012)*smoothstep(-.011,.03,fuel);
         c+=vec3(.28,.52,.09)*smoothstep(.1,.185,fuel);
         c+=vec3(.06,.37,.546)*smoothstep(.31,.46,fuel);
         float bed=1.-smoothstep(.041,.175,q.y+.04*flicker);
         c=mix(c,vec3(.31,.04,.005)+vec3(.991,.286,.016)*noise(p*3.9),bed);
         vec2 g=q*vec2(22.,16.)-vec2(0.,time*4.2);
         c+=step(.932,hash(floor(g)))*(1.-smoothstep(.0,.22,length(fract(g)-.5)))*vec3(1.,.73,.24);
         gl_FragColor=vec4(c,1.);
         #include <colorspace_fragment>
       }`,
    }),
    x,
    y,
    z,
    false,
  );
  return time;
}
function fireplace(room) {
  // All the light sources, embers and the coal bed can be hidden together
  // when the playing area changes to another building.
  const time = flames(room, -2.58, 0.868, -1.614, 0.873, 0.602);
  const flare = glows(room, [[-2.59, 0.88, -1.513]], 2.22, 0xff8320);
  const stove = new T.PointLight(0xff8c3c, 5, 4.9, 1.68);
  stove.position.set(-2.5, 0.89, -1.08);
  room.add(stove);
  const mist = steam(room, [new T.Vector3(-2.258, 1.79, -1.997)]);
  return (t, still) => {
    const flicker = Math.sin(t * 8.31) * 0.061 + 0.049 * Math.cos(t * 5.81);
    flare.opacity = 0.43 + flicker;
    stove.intensity = 6.2 + flicker * 11;
    time.value = t;
    mist(t, !still);
  };
}

const shots = {
  entry: [[0, 1.93, 3.71], [0, 1.31, -1.07], 8.24],
  tea: [[0.036, 2.13, 1.66], [0, 0.996, -0.565], 2.36],
  serve: [[0, 1.66, 2.12], [0, 1.04, -1.011], 2.84],
  mittens: [[-2.145, 1.683, 0.777], [-2.583, 1.498, -1.62], 2.17],
  loom: [[2.57, 1.768, 0.091], [2.68, 1.34, -1.969], 2.398],
  oven: [[0, 2.735, 2.48], [0, 1.398, -0.247], 3.39],
  hut: [[0, 2.323, 2.496], [0, 1.288, -0.641], 3.41],
};

// Dolly from the entrance to tools. On a portrait screen the vertical field
// widens for the close shots and the entry camera pulls past the cutaway wall.
export function inn(kit) {
  const room = new T.Group(),
    shell = kit.parts.Hearth.clone();
  room.add(shell);
  hearthFloor(room);
  const fixtures = shell.getObjectByName("InnFixtures"),
    festoon = shell.getObjectByName("Festoon");
  const outside = frostedView(room, kit),
    fire = fireplace(fixtures);
  const fill = new T.AmbientLight(0xffd9ae, 0.434);
  const key = new T.SpotLight(0xffce95, 20.9, 9, 1.276, 0.79, 1.58);
  key.position.set(0.55, 3.34, 0.64);
  key.target.position.set(-0.34, 0.46, -0.69);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.00065;
  key.shadow.normalBias = 0.009;
  key.shadow.camera.near = 0.12;
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  const clothLight = new T.PointLight(0xffd7a2, 4.7, 4.6, 1.68);
  clothLight.position.set(2.37, 2.324, -1.055);
  const rim = new T.PointLight(0xaccbff, 1.893, 4.5, 1.07);
  rim.position.set(-0.24, 2.61, -2.067);
  const trim = glows(
    festoon,
    Array.from({ length: 21 }, (_, i) => i - 10)
      .filter((i) => i !== 0 && Math.abs(i) !== 4)
      .map((i) => [i * 0.168, 3.034 + 0.27 * (i / 10) ** 2, 1.556]),
    0.341,
    0xffbd5b,
  );
  trim.opacity = 0.53;
  const bulbs = glows(
    room,
    Array.from({ length: 13 }, (_, i) => [(i - 6) * 0.273, 3.14 - 0.298 * Math.sin((i * Math.PI) / 12), -2.79]),
    0.408,
    0xffc070,
  );
  bulbs.opacity = 0.63;
  room.add(fill, key, key.target, clothLight, rim);
  const guests = [guest(room, kit, 0), guest(room, kit, 1)];
  const host = guest(room, kit, 2);
  host.root.position.set(1.68, 0.02, -1.526);
  host.root.scale.setScalar(0.971);
  guests.forEach((c, i) => {
    c.root.position.set(i ? 0.663 : -0.663, 0.017, -1.765);
  });
  const ribbon = texture(864, 252, () => {});
  const cloth = meshIn(
    room,
    new T.PlaneGeometry(1.87, 0.544),
    new T.MeshLambertMaterial({ map: ribbon, transparent: true, alphaTest: 0.5 }),
    0,
    2.498,
    -2.971,
    false,
  );
  cloth.visible = false;
  const camera = new T.Vector3(),
    target = new T.Vector3(),
    temp = new T.Vector3();
  let view = "",
    art = "",
    zoom = 1;
  const session = { gift: null, view: "entry", drink: [0, 0], greet: 0, notice: 0, serve: 0 };
  function reset() {
    view = "";
    session.view = "entry";
    session.drink = [0, 0];
    session.greet = 0;
    session.notice = 0;
    session.serve = 0;
    session.pan = 0;
  }
  function update(cam, dt, t, state, light) {
    const clock = state.still ? 0 : t;
    outside(clock, light, state.flakes && !state.still);
    const customers = session.view !== "hut" && session.view !== "oven";
    if (!view || fixtures.visible !== customers) key.shadow.needsUpdate = true;
    fixtures.visible = customers;
    if (customers) fire(clock, state.still);
    const { gift } = session;
    if (art !== JSON.stringify(gift)) {
      art = JSON.stringify(gift);
      if (gift) {
        paintRibbon(ribbon.image.getContext("2d"), gift);
        ribbon.needsUpdate = true;
      }
    }
    const current = session.view;
    const entry = current === "entry";
    const [eye, aim, w] = shots[current];
    const rate = !view || state.still ? 1 : 1 - Math.exp(-dt * 9.4);
    const portrait = cam.aspect < 1;
    const off = entry && portrait ? 0.198 : 0;
    const pan = entry && portrait ? session.pan || 0 : 0;
    camera.lerp(temp.set(eye[0] + pan * 0.41, eye[1] + off * 0.31, eye[2] + off), rate);
    target.lerp(temp.set(aim[0] + pan, aim[1], aim[2]), rate);
    view = current;
    const fit = (2 * camera.distanceTo(target) * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) / w;
    zoom = mix(
      zoom,
      clamp(entry && portrait ? clamp(cam.aspect * 1.73, 0.683, 1.03) : fit, 0.4, entry ? 1.07 : 1.29),
      rate,
    );
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
    cam.position.copy(camera);
    cam.lookAt(target);
    session.greet = Math.max(0, session.greet - dt);
    session.notice = Math.max(0, session.notice - dt);
    festoon.visible = portrait && entry;
    cloth.visible = customers && !!gift;
    guests.forEach((c, i) => {
      c.root.visible = customers;
      c.update(dt, clock + i, {
        seat: true,
        drink: session.drink[i],
        wave: session.notice > 0 && session.friend === i ? 1 : 0,
        look: session.drink[i] || session.notice > 0 ? 0 : (i ? -1 : 1) * (0.35 + 0.31 * Math.sin(clock * 0.93)),
        nod: Math.sin(clock * 1.81 + i) * 0.56,
      });
    });
    host.root.visible = entry || current === "tea" || current === "serve";
    host.root.rotation.y = -0.62;
    host.update(dt, clock, {
      look: session.greet ? 0.24 : -0.19,
      wave: session.greet > 0 ? 1 : 0,
      nod: Math.sin(clock * 2.6),
    });
  }
  return { room, update, session, reset };
}
