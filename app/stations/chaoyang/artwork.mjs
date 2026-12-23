import { PATTERNS, WISHES, yearLabel } from "./score.mjs";

const paper = "#fff0c8", gold = "#f3c875", ink = "#893423", green = "#19483f";
const song = '"Songti SC", "Noto Serif CJK SC", STSong, Georgia, serif';

function stroke(ctx, color, w, shape, fill) {
  const path = new Path2D(shape);
  if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
  if (w) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(path); }
}
function disk(c, x, y, r, fill, line, w = 2) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); }
}
function type(c, text, x, y, size, color, max, align = "center") {
  c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle";
  c.font = "bold " + size + "px " + song;
  c.fillText(text, x, y, max);
}

function seal(c, x, y, radius, word) {
  c.save();
  c.translate(x, y); c.rotate(-.12);
  c.fillStyle = "#af3220"; c.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  c.strokeStyle = paper; c.lineWidth = 2;
  c.strokeRect(4 - radius, 4 - radius, 2 * radius - 8, 2 * radius - 8);
  type(c, word, 0, 0, 1.38 * radius, paper, radius * 1.48);
  c.restore();
}

function fibres(ctx) {
  let seed = 2931;
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  for (let i = 0; i < 4900; i++) {
    ctx.fillStyle = i % 2 ? "#fff2c927" : "#4b0a1214";
    ctx.fillRect(random() * 800, random() * 1020, 1 + random() * 4, 1.1 + random() * 1.4);
  }
}

function ornament(c, design) {
  c.save();
  c.translate(400, 411);
  disk(c, 0, 0, 259, null, gold, 3);
  disk(c, 0, 0, 249, null, gold, 1.4);
  for (let i = 0; i < 48; i++) {
    c.rotate(Math.PI / 24);
    disk(c, 0, -231, i % 4 ? 4.2 : 7.1, gold);
  }
  if (design === 0) {
    for (let i = 0; i < 8; i++) {
      stroke(c, gold, 4, "M0 -116 Q-92 -146 0 -209 Q92 -146 0 -116Z");
      disk(c, 0, -174, 14, gold);
      c.rotate(Math.PI / 4);
    }
    disk(c, 0, 0, 110, null, gold, 5);
    disk(c, 0, 0, 97, null, gold, 2);
    for (let i = 0; i < 3; i++) {
      stroke(c, gold, 8, "M0 0 C-92 -36 10 -116 34 -40 C40 -18 17 -8 0 0Z");
      c.rotate(2 * Math.PI / 3);
    }
    disk(c, 0, 0, 14, gold);
  } else if (design === 1) {
    for (let i = 0; i < 12; i++) {
      stroke(c, gold, 4, "M-42 -165Q0 -241 42 -165Q0 -192 -42 -165Z");
      c.rotate(Math.PI / 6);
    }
    for (const dir of [-1, 1]) {
      c.save();
      c.rotate(dir * .77);
      stroke(c, gold, 5, "M-12 179L-20 -141Q-23 -173 0 -174Q23 -173 20 -141L12 179Z", ink);
      for (const y of [-143,-130,-119,85,97,109,162]) {
        c.fillStyle = gold;c.fillRect(-17, y, 34, 6);
      }
      stroke(c, gold, 4, "M0 176Q-52 185-21 202Q-9 186 0 176Q43 187 23 204Q9 188 0 176");
      c.restore();
    }
    disk(c, 0, 0, 48, gold);
    type(c, "鼓", 0, 0, 59, ink, 75);
  } else {
    for (const dir of [-1, 1]) {
      c.save(); c.scale(dir, 1);
      stroke(c, gold, 8, "M0 0Q-81 -194 -178 -78C-238 84 -5 112 -47 -31C-82 -106 -178 -10 -111 18Q-82 21 -91 -6");
      stroke(c, gold, 4, "M-11 87C-51 143 -193 87 -203 7Q-103 136 -13 43");
      stroke(c, gold, 4, "M0 -104Q-155 -217 -200 -95Q-129 -240 0 -179Z");
      disk(c, -93, 136, 9, gold);
      c.restore();
    }
    stroke(c, gold, 7, "M-44 143Q0 104 44 143Q0 233 -44 143Z");
  }
  c.restore();
}

export const patches = [[313,298],[484,304],[276,446],[520,442],[398,542],[397,402]];
export function drawCard(canvas, gift, t, rubbed = null, stamped = true) {
  if (!canvas || !gift) return;
  canvas.width = 800;
  canvas.height = 1020;
  const ctx = canvas.getContext("2d");
  const base = [ink, green, "#9c4329"][gift.pattern];
  ctx.fillStyle = "#f2deae"; ctx.fillRect(0, 0, 800, 1020);
  ctx.fillStyle = base; ctx.fillRect(24, 24, 752, 972);
  ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.strokeRect(44, 44, 712, 932);
  ctx.lineWidth = 1.35; ctx.strokeRect(54, 54, 692, 912);
  for (const [x,y] of [[55,55],[745,55],[55,965],[745,965]]) {
    ctx.save();ctx.translate(x,y);ctx.scale(x > 400 ? -1 : 1, y > 500 ? -1 : 1);
    stroke(ctx, gold, 4, "M0 85H24V42H65V0M0 64H43V81H64V22H83V0M0 22H24V0");
    ctx.restore();
  }
  type(ctx, t("汕 頭  ·  潮 陽|CHAOYANG  /  SHANTOU"), 400, 98, 31, gold, 420);
  if (rubbed && rubbed.length < patches.length) {
    ctx.globalAlpha = .19;
    ornament(ctx, gift.pattern); ctx.globalAlpha = 1;
    ctx.save(); ctx.beginPath();
    for (const i of rubbed) {
      const [x, y] = patches[i];
      ctx.moveTo(x+151, y); ctx.arc(x, y, 151, 0, Math.PI * 2);
    }
    ctx.clip(); ornament(ctx, gift.pattern); ctx.restore();
    patches.forEach(([x,y],i) => {
      if (rubbed.includes(i)) return;
      disk(ctx,x,y,24,"#fff2d339",paper,2); disk(ctx,x,y,8,paper);
    });
  } else ornament(ctx, gift.pattern);
  type(ctx, t(WISHES[gift.wish]), 400, 748, 83, paper, 576);
  stroke(ctx, gold, 2, "M142 821H658");
  type(ctx, t(PATTERNS[gift.pattern]) + "   ·   " + t(yearLabel), 400, 867, 27, gold, 422);
  const notes = gift.beats;
  notes.forEach((m, i) => {
    const x = 285 + i * 33;
    if (m & 1) disk(ctx, x, 915, 8, gold);
    if (m & 2) disk(ctx, x, 936, 5, paper);
  });
  if (stamped) seal(ctx, 675, 888, 48, "春");
  fibres(ctx);
}

// Re-render both framing choices here. Only five numbers per angle are
// exchanged in a room. The image data never leaves either browser.
export function pairedPhoto(engine, views, time, t) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const gap = 9;
  views.forEach((view, i) => {
    const image = engine.capture(view);
    const wide = image.width >= image.height;
    const scale = Math.min(1.3, 1350 / Math.max(image.width, image.height));
    const w = Math.round(scale*image.width), h = Math.round(scale*image.height);
    if (i === 0) {
      canvas.width = wide ? w : 2*w + gap;
      canvas.height = wide ? 2*h + gap : h;
      ctx.fillStyle = "#ffe7bc";
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    ctx.drawImage(image, wide ? 0 : i*(w+gap), wide ? i*(h+gap) : 0, w, h);
  });
  engine.capture();
  return takePhoto(canvas, "同游 · 双机位|Two views", time, t);
}

export function takePhoto(source, title, time, t) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1.5, 1440 / Math.max(source.width, source.height));
  const w = Math.round(source.width * scale), h = Math.round(source.height * scale);
  const size = Math.min(w, h);
  const margin = Math.round(size * .031), caption = Math.round(size * .176);
  canvas.width = w + margin * 2;
  canvas.height = h + margin * 2 + caption;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffefd0"; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(source, margin, margin, w, h);
  ctx.strokeStyle = "#aa8151"; ctx.strokeRect(margin,margin,w,h);
  const y = h + margin + caption * .57;
  type(ctx, t(title), margin * 1.26, y, size * .068, ink, w * .48, "left");
  type(ctx, t("潮阳|Chaoyang") + " · " + time, w - margin * 3, y, size * .041, green, w * .32, "right");
  seal(ctx, w - margin * .6, y, size * .045, "年");
  const photo = canvas.toDataURL("image/jpeg", .86);
  return photo.length < 860000 ? photo : canvas.toDataURL("image/jpeg", .68);
}

export function saveImage(src, filename) {
  const link = document.createElement("a");
  link.download = "chaoyang-" + filename;
  link.href = src;
  link.click();
}
