import * as T from 'three';
import { clamp, smooth, TAU } from './atlas.mjs';
import { inks, paintCard } from './card.mjs';
import { captions } from './journal.mjs';
import { sculpt } from './people.mjs';
import { group, mesh } from './props.mjs';
import { shadowPatch, tag } from './table.mjs';

const v = (...p) => new T.Vector3(...p);
const glaze = () => new T.MeshPhongMaterial({ vertexColors: true, shininess: 58 });
const brass = 0xe7ac54,
  teak = 0x65301c,
  cream = 0xfff2cb,
  jade = 0x146560;
const names = ['朱砂|Vermilion', '椰青|Jade', '靛蓝|Indigo'];
const flat = -Math.PI / 2;

// The wells, the handle and the registration mark are all in counter
// space. A touch on either the top of the handle or its foot picks it up.
function seals(stage, art, en) {
  const tray = sculpt(stage, glaze());
  tray.box(0x4e271f, -0.297, 0.014, 0.661, 1.425, 0.032, 0.456);
  tray.box(0x915437, -0.297, 0.031, 0.661, 1.395, 0.012, 0.429);
  tray.box(brass, -0.297, 0.032, 0.874, 1.403, 0.012, 0.008);
  tray.box(brass, -0.297, 0.032, 0.448, 1.403, 0.012, 0.008);
  for (const side of [-1, 1]) tray.box(brass, side * 0.702 - 0.297, 0.032, 0.661, 0.008, 0.012, 0.426);
  const wells = inks.map(([color], i) => {
    const home = group(stage, -0.301 + 0.454 * (i - 1), 0.038, 0.66);
    home.name = 'ink-' + i;
    const w = sculpt(home, glaze());
    w.lathe(cream, [
      [0, 0],
      [0.137, 0],
      [0.151, 0.012],
      [0.168, 0.052],
      [0.167, 0.086],
      [0.16, 0.093],
      [0.14, 0.089],
      [0.135, 0.063],
      [0, 0.058],
    ]);
    w.loop(brass, 0, 0.092, 0, 0.156, 0.007, flat);
    w.loop(jade, 0, 0.018, 0, 0.154, 0.005, flat);
    w.roll(new T.Color(color), 0, 0.074, 0, 0.14, 0.133, 0.023);
    w.finish();
    shadowPatch(stage, art, home.position.x, 0.041, 0.661, 0.449);
    const n = tag(home, String(i + 1), 0.171, 0.007, 0.136, 0.064, 0.07, en);
    n.rotation.x = flat;
    return v(home.position.x, 0.123, 0.66);
  });
  // Lacquered cradle and a stack of tied envelopes.
  tray.box(jade, 0.796, 0.035, 0.027, 0.39, 0.065, 0.413);
  tray.box(brass, 0.796, 0.07, 0.027, 0.36, 0.009, 0.38);
  tray.box(teak, 0.796, 0.079, 0.027, 0.336, 0.015, 0.353);
  for (let i = 0; i < 3; i++) {
    const x = 0.81 - 0.016 * i,
      y = 0.013 + i * 0.019;
    tray.box(i === 2 ? 0xfff2ce : 0xeac48c, x, y, -0.505, 0.44, 0.016, 0.285, 0, -0.075 * i);
  }
  tray.box(0xb23729, 0.859, 0.064, -0.5, 0.037, 0.011, 0.31, 0, -0.15);
  tray.roll(0xc84237, 0.86, 0.077, -0.505, 0.064, 0.064, 0.022);
  tray.loop(brass, 0.86, 0.091, -0.505, 0.046, 0.005, flat);
  tray.finish();
  const tool = group(stage, 0.796, 0.088, 0.027);
  tool.name = 'postmark';
  const grip = sculpt(tool, glaze());
  grip.roll(0x421f14, 0, 0.009, 0, 0.114, 0.113, 0.018);
  grip.lathe(0x922d1c, [
    [0.112, 0.016],
    [0.128, 0.026],
    [0.127, 0.062],
    [0.106, 0.083],
    [0.068, 0.092],
    [0.05, 0.124],
    [0.047, 0.206],
    [0.065, 0.239],
    [0.072, 0.276],
    [0.066, 0.296],
    [0.041, 0.315],
    [0, 0.326],
  ]);
  for (const [r, y] of [
    [0.124, 0.033],
    [0.126, 0.056],
    [0.066, 0.093],
    [0.05, 0.142],
    [0.067, 0.25],
  ])
    grip.loop(brass, 0, y, 0, r, 0.005, flat);
  grip.oval(brass, 0, 0.317, 0, 0.043, 0.012, 0.043);
  grip.oval(jade, 0, 0.33, 0, 0.028, 0.021, 0.027);
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14;
    grip.oval(brass, 0.111 * Math.cos(a), 0.073, 0.111 * Math.sin(a), 0.005, 0.007, 0.005);
  }
  grip.finish();
  const shade = shadowPatch(stage, art, 0.796, 0.091, 0.027, 0.419);
  return { wells, tool, shade };
}

export function postOffice({ stage, art, prefs, options, invoke, view, cursor, audio }, hold) {
  const { wells, tool, shade } = seals(stage, art, prefs.en);
  const pictures = [...(options.pictures || [])];
  // Place the bay illustration next to the newest picture even in a full album.
  pictures.splice(1, 0, null);
  const page = document.createElement('canvas');
  const tr = (s) => s.split('|')[prefs.en ? 1 : 0];
  const mount = group(stage, -0.216, 0.027, -0.216);
  const stack = mesh(
    mount,
    new T.BoxGeometry(1, 0.022, 1),
    new T.MeshPhongMaterial({ color: 0xffde9d }),
    0,
    -0.012,
    0
  );
  const paper = mesh(mount, new T.PlaneGeometry(1, 1).rotateX(flat), new T.MeshBasicMaterial());
  paper.name = 'postcard';
  const guide = mesh(
    mount,
    new T.RingGeometry(0.108, 0.118, 44).rotateX(flat),
    new T.MeshBasicMaterial({ color: 0xffae23, transparent: true, depthWrite: false })
  );
  guide.name = 'seal-guide';
  const rest = tool.position.clone(),
    start = v(),
    aim = v(),
    hover = v(0.639, 0.205, -0.059),
    finger = v(),
    target = v();
  let phase = 'choose',
    ink = 0,
    caption = 0,
    picture = 0,
    elapsed = 0,
    down = -1,
    drag = false,
    queue = false,
    madeContact = false,
    posted = null;
  let busy = false,
    last = '',
    miss = 0;
  function draw(stamped = false) {
    paintCard(page, pictures[picture], ink, caption, options.cut, tr, options.palm, stamped);
    const w = Math.min(1.51, (1.206 * page.width) / page.height),
      h = (w * page.height) / page.width;
    stack.scale.set(w, 1, h);
    paper.scale.set(w, 1, h);
    guide.position.set(w * (1006 / page.width - 0.5), 0.006, h * (0.5 - 129 / page.height));
    target.copy(guide.position).add(mount.position);
    // Textures cannot be resized in place when switching portrait and
    // landscape sources. Discard the previous upload before rebinding.
    const texture = new T.CanvasTexture(page);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    paper.material.map?.dispose();
    paper.material.map = texture;
    paper.material.needsUpdate = true;
  }
  draw();
  function move(next, point) {
    phase = next;
    busy = true;
    madeContact = false;
    elapsed = 0;
    miss = 0;
    start.copy(tool.position);
    aim.copy(point);
  }
  function dip(i, commit = false) {
    queue = commit;
    ink = i;
    draw();
    move('dip', wells[i]);
  }
  function press() {
    move('press', target);
  }
  function change(what) {
    if (busy || drag) return;
    if (what === 'caption' || what === 'picture' || what === 'previous') {
      if (what === 'caption') caption = (caption + 1) % captions.length;
      else picture = (picture + (what === 'previous' ? -1 : 1) + pictures.length) % pictures.length;
      audio.cue('tick');
      draw();
    } else if (phase === 'ready') press();
    else dip(ink);
  }
  const padAt = (p) => wells.findIndex((p2) => Math.hypot(p.x - p2.x, p.z - p2.z) < 0.222);
  const onMark = (p) => Math.hypot(p.x - target.x, p.z - target.z) < 0.222;
  const onPaper = (p) =>
    Math.abs(p.x - mount.position.x) < paper.scale.x * 0.5 &&
    Math.abs(p.z - mount.position.z) < paper.scale.z * 0.5;
  function handle(x, y) {
    const p = cursor(x, y, tool.position.y + 0.207);
    if (p && Math.hypot(p.x - tool.position.x, p.z - tool.position.z) < 0.182) return true;
    const base = cursor(x, y, tool.position.y);
    return base && Math.hypot(base.x - tool.position.x, base.z - tool.position.z) < 0.188;
  }
  function release() {
    drag = false;
    down = -1;
  }
  function command(type, x, y) {
    if (type === 'cancel') {
      release();
      return;
    }
    if (busy) return false;
    if (type === 'down') {
      drag = !!handle(x, y);
      const p = cursor(x, y, 0.094);
      if (p) down = padAt(p);
      if (drag) finger.copy(tool.position);
      return true;
    }
    const p = cursor(x, y, 0.028);
    if (!p) {
      release();
      return;
    }
    if (type === 'move') {
      if (drag) finger.set(clamp(p.x, -1.04, 0.95), 0.223, clamp(p.z, -0.824, 0.75));
      return;
    }
    const pad = padAt(p),
      dest = onMark(p),
      touch = down,
      held = drag;
    release();
    if (touch >= 0 || pad >= 0) dip(pad >= 0 ? pad : touch, dest);
    else if (dest && phase === 'ready') press();
    else if (!held && onPaper(p) && !dest) change(pictures.length > 1 ? 'picture' : 'caption');
    else if (held || dest) {
      miss = 1.32;
      audio.cue('miss');
    }
  }
  function publish() {
    const key = [phase, ink, caption, picture, !!miss, !!posted].join('/');
    if (key === last) return;
    last = key;
    const ready = phase === 'ready';
    const hint = posted
      ? '羊纹落印，年笺收进手账了|Sealed and saved in your journal'
      : phase === 'press'
        ? '按紧，抬章|Press, then lift'
        : phase === 'dip'
          ? '轻蘸印泥|Inking the seal'
          : ready
            ? miss
              ? '再靠近金圈一些|Aim inside the gold ring'
              : '把印章拖到金圈，或点金圈|Drag the seal to the gold ring or tap it'
            : '点印泥，或把章拖进色碟|Tap an ink pad or dip the handle';
    invoke({
      hint,
      status: busy ? names[ink] : captions[caption],
      progress: posted ? 1 : phase === 'choose' ? 0 : 0.5,
      actions: busy
        ? []
        : [...(pictures.length > 1 ? [['picture', '换画面|Picture']] : []), ['caption', '换一句|Greeting']],
      action: busy ? null : ready ? '盖邮戳|Stamp' : '蘸朱砂|Use red ink',
      lit: ready,
    });
  }
  return {
    point: command,
    key(code, repeat) {
      if (code === 'ArrowLeft' || code === 'ArrowRight') {
        if (!repeat && pictures.length > 1) change(code === 'ArrowLeft' ? 'previous' : 'picture');
        return true;
      }
      if (!/^Digit[123]$/.test(code)) return false;
      if (!repeat && !busy && !drag && down < 0) dip(+code.slice(-1) - 1);
      return true;
    },
    action: change,
    frame(dt, t) {
      view(2.17, 0.871, 1.116, 0.03, -0.014);
      elapsed += dt;
      miss = Math.max(0, miss - dt);
      guide.visible = !posted && phase !== 'choose';
      guide.material.opacity = 0.77 + (prefs.still ? 0 : 0.22 * Math.sin(t * 6));
      let grasp = 1;
      if (busy) {
        const stamping = phase === 'press';
        const speed = prefs.still ? 1.9 : 1;
        const age = elapsed * speed;
        const slide = smooth(0, 0.354, age);
        const returnHome = smooth(0.546, 0.983, age);
        tool.position.lerpVectors(start, aim, slide);
        tool.position.y += 0.195 * Math.sin(Math.PI * slide);
        if (age >= 0.354 && !madeContact) {
          madeContact = true;
          if (stamping) {
            draw(true);
            posted = {
              id: 'post',
              src: page.toDataURL('image/jpeg', 0.89),
              when: Date.now(),
              ink,
              caption,
              palm: !!options.palm,
            };
          }
          audio.cue(stamping ? 'lock' : 'tick');
        }
        tool.position.lerp(stamping ? rest : hover, returnHome);
        tool.position.y += 0.183 * Math.sin(Math.PI * returnHome);
        if (stamping) grasp = 1 - smooth(0.84, 1.14, age);
        if (age >= 1.007 && !stamping) {
          phase = 'ready';
          busy = false;
          if (queue) press();
        }
        if (posted && age >= 1.75) this.result = this.saved();
      } else {
        const goal = drag ? finger : phase === 'ready' ? hover : rest;
        tool.position.lerp(goal, clamp(dt * 28));
        grasp = drag || phase === 'ready' ? 1 : 0;
      }
      tool.rotation.z = prefs.still ? 0 : 0.084 * clamp(tool.position.y - 0.126) * Math.cos(t * 3);
      shade.position.set(tool.position.x, 0.035, tool.position.z);
      if (Math.hypot(tool.position.x - rest.x, tool.position.z - rest.z) < 0.16) shade.position.y = 0.092;
      else if (tool.position.z > 0.45 && tool.position.x < 0.41) shade.position.y = 0.13;
      hold(tool, grasp);
      publish();
    },
    saved() {
      return posted ? { title: '羊纹年笺|Year of the Goat', detail: captions[caption], card: posted } : null;
    },
  };
}
