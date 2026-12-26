import { TAU, random } from './atlas.mjs';
import { captions, edition } from './journal.mjs';

export const inks = [
  ['#b83a27', '#f9de9f'],
  ['#08766e', '#d7efcb'],
  ['#153c66', '#ffdda6'],
];
function stamp(c, x, y, color) {
  c.save();
  c.translate(x, y);
  c.rotate(0.12);
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 61, 0, TAU);
  c.stroke();
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, 0, 55, 0, TAU);
  c.stroke();
  c.lineCap = 'round';
  c.lineWidth = 4;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.beginPath();
    c.moveTo(9, -4);
    c.bezierCurveTo(30, -8, 36, -38, 17, -39);
    c.bezierCurveTo(3, -40, 5, -20, 16, -23);
    c.bezierCurveTo(23, -25, 19, -33, 16, -30);
    c.stroke();
    c.beginPath();
    c.ellipse(27, -4, 10, 4, -0.3, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(15, -5);
    c.bezierCurveTo(12, 5, 9, 14, 0, 14);
    c.stroke();
    c.beginPath();
    c.arc(6, 2, 2.1, 0, TAU);
    c.fill();
    c.restore();
  }
  c.font = 'bold 20px "Songti SC",serif';
  c.textAlign = 'center';
  c.fillText('三 亚', 0, 39);
  c.restore();
}
export function floret(c, x, y, cut, color) {
  c.save();
  c.translate(x, y);
  c.fillStyle = color;
  c.beginPath();
  c.arc(0, 0, 57, 0, TAU);
  for (let i = 0; i < 8; i++) {
    c.rotate(TAU / 8);
    for (const n of cut) {
      const r = 17 + Math.floor(n / 3) * 10;
      c.save();
      c.rotate(((n % 3) - 1) * 0.245);
      c.moveTo(r - 4, 0);
      c.lineTo(r, 2.24);
      c.lineTo(r + 4, 0);
      c.lineTo(r, -2.24);
      c.closePath();
      c.restore();
    }
    c.moveTo(56, -10);
    c.lineTo(47, 0);
    c.lineTo(56, 10);
    c.closePath();
  }
  c.fill('evenodd');
  c.restore();
}

function palms(c, width, height, accent) {
  c.save();
  c.translate(42, 45);
  c.beginPath();
  c.rect(0, 0, width, height);
  c.clip();
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side === 1 ? width : 0, side === 1 ? 0 : height);
    if (side === -1) c.rotate(Math.PI);
    c.fillStyle = '#123a36';
    c.globalAlpha = 0.91;
    for (let j = 0; j < 6; j++) {
      c.save();
      c.rotate(-0.13 - j * 0.265);
      const length = 155 + 51 * Math.sin(j);
      c.beginPath();
      c.moveTo(7, 8);
      c.quadraticCurveTo(-length * 0.42, -25, -length, 9);
      c.quadraticCurveTo(-length * 0.42, -18, 7, 13);
      c.fill();
      for (let n = 0; n < 10; n++) {
        const x = -12 - (n * length) / 12,
          y = 3 - 10 * Math.sin(n * 0.32),
          size = 34 - 1.76 * n;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x - 11, y + 26, x - 29, y + size);
        c.quadraticCurveTo(x - 21, y + 4, x, y);
        c.fill();
      }
      c.restore();
    }
    c.globalAlpha = 1;
    c.fillStyle = accent;
    for (const [x, y] of [
      [16, 41],
      [48, 14],
      [26, 15],
    ]) {
      c.beginPath();
      c.ellipse(-x, y, 11, 14, 0.51, 0, TAU);
      c.fill();
    }
    c.restore();
  }
  c.restore();
}

export async function makeCard(canvas, photo, ink, caption, cut, tr, palm = false) {
  const img = new Image();
  img.src = photo.src;
  await img.decode();
  paintCard(canvas, img, ink, caption, cut, tr, palm);
  return canvas.toDataURL('image/jpeg', 0.89);
}

// Both the journal export and the in-world printing table use the same
// typesetting. Leave a guide ring until the seal actually touches the page.
export function paintCard(canvas, img, ink, caption, cut, tr, palm, sealed = true) {
  const c = canvas.getContext('2d');
  const h = img ? Math.max(514, Math.min(2140, Math.round((1056 * img.height) / img.width))) : 604;
  canvas.width = 1140;
  canvas.height = h + 274;
  const [color, accent] = inks[ink];
  const fill = (v, x, y, w, h) => {
    c.fillStyle = v;
    c.fillRect(x, y, w, h);
  };
  fill('#fff5d9', 0, 0, 1140, canvas.height);
  for (let x = 0; x < 1140 + canvas.height * 0.72 + 70; x += 55) {
    c.save();
    c.translate(x - 32, 0);
    c.transform(1, 0, -0.72, 1, 0, 0);
    for (const y of [0, canvas.height - 11]) {
      fill(color, 0, y, 23, 11);
      fill(accent, 27, y, 24, 11);
    }
    c.restore();
  }
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.strokeRect(20, 24, 1100, canvas.height - 48);
  const scale = img ? Math.max(1056 / img.width, h / img.height) : 1;
  c.save();
  c.beginPath();
  c.rect(42, 45, 1056, h);
  c.clip();
  if (!img) coastPrint(c);
  else
    c.drawImage(
      img,
      570 - img.width * scale * 0.5,
      45 + h * 0.5 - img.height * scale * 0.5,
      img.width * scale,
      img.height * scale
    );
  c.restore();
  if (palm) palms(c, 1056, h, accent);
  fill(color, 42, 45 + h, 1056, 4);
  fill(color, 42, 45, 207, 49);
  c.fillStyle = '#fff6d9';
  c.font = 'bold 24px Georgia,serif';
  c.textAlign = 'center';
  c.fillText('SANYA   ·   05', 145, 78);
  c.translate(0, h - 514);
  c.fillStyle = color;
  c.textAlign = 'left';
  c.font = 'bold 43px "Songti SC",Georgia,serif';
  c.fillText(tr(captions[caption]), 65, 657, 737);
  c.font = '24px "Songti SC",Georgia,serif';
  c.fillText(
    tr('年到万家|A Thousand New Year Lights') + '   /   ' + tr(edition.name) + '   ' + edition.year,
    66,
    716,
    696
  );
  if (cut?.length) floret(c, 861, 661, cut, color);
  if (sealed) stamp(c, 1006, 659, color);
  else {
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.setLineDash([11, 8]);
    c.beginPath();
    c.arc(1006, 659, 65, 0, TAU);
    c.stroke();
  }
}

// A flat relief print for a visitor with an empty photo roll. The sun and
// sky are left clear of the Sanya tab and the optional palm corner blocks.
function coastPrint(c) {
  c.translate(42, 45);
  const rng = random(202705);
  const fillBand = (y, h, ...colors) => {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = g;
    c.fillRect(0, y, 1056, h);
  };
  const disc = (color, x, y, r) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };
  const shape = (color, pts) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = color;
    c.fill();
  };
  fillBand(0, 344, '#236d86', '#89c0ba', '#ffdc96', '#f7985a');
  disc('#fff2b3', 627, 228, 86);
  for (let i = 0; i < 46; i++) {
    const x = rng() * 1056,
      y = 57 + 216 * rng(),
      w = 16 + 126 * rng();
    shape('rgba(255,243,202,.42)', [
      [x - w, y],
      [x, y - 3 - rng() * 5],
      [x + 0.47 * w, y - 1],
      [x + w, y + 2],
    ]);
  }
  shape('#619295', [
    [0, 244],
    [106, 175],
    [145, 174],
    [184, 196],
    [214, 185],
    [250, 188],
    [387, 246],
    [461, 258],
    [573, 327],
    [0, 346],
  ]);
  shape('#347481', [
    [0, 272],
    [78, 206],
    [147, 241],
    [205, 233],
    [280, 296],
    [411, 320],
    [436, 345],
    [0, 345],
  ]);
  shape('#427e87', [
    [682, 346],
    [756, 303],
    [822, 297],
    [902, 254],
    [960, 266],
    [1056, 222],
    [1056, 346],
  ]);
  // Broad, stepped white terraces curve towards the bay.
  for (let n = 0; n < 4; n++) {
    const x = 899 + n * 53,
      h = 78 + rng() * 94;
    for (let j = 0; j < h; j += 9) {
      c.fillStyle = '#19576a';
      c.fillRect(x - j * 0.17, 345 - j, 42, 9);
      c.fillStyle = '#fee9be';
      c.fillRect(x - j * 0.17 - 3, 345 - j, 48, 3);
    }
  }
  shape('#104e55', [
    [773, 345],
    [816, 329],
    [955, 311],
    [1056, 283],
    [1056, 345],
  ]);
  fillBand(344, 260, '#287d86', '#46bab0', '#068587', '#164d5f');
  for (let i = 0; i < 202; i++) {
    const x = rng() * 1056,
      y = 345 + 245 * rng(),
      w = 3 + 48 * rng();
    shape('rgba(248,255,216,.44)', [
      [x - w, y],
      [x, y - 1 - rng() * 2],
      [x + w * 0.55, y + 1],
    ]);
  }
  for (let i = 0; i < 101; i++) {
    const y = i * 2.45,
      x = 623 + (rng() - 0.5) * (56 + 0.85 * y),
      w = 8 + 32 * rng();
    shape(i % 3 ? '#ffe2a0' : '#ffb567', [
      [x - w, 345 + y],
      [x, 342 + y],
      [x + w, 345 + y],
      [x, 347 + y],
    ]);
  }
  for (const [x, y, k] of [
    [390, 392, 0.46],
    [866, 372, 0.28],
    [732, 457, 0.95],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    shape('#823327', [
      [-90, -5],
      [109, -5],
      [79, 11],
      [-57, 11],
    ]);
    shape('#fff4c8', [
      [-80, -13],
      [116, -13],
      [107, -4],
      [-84, -4],
    ]);
    shape('#f25237', [
      [-5, -23],
      [-5, -188],
      [-85, -23],
    ]);
    shape('#ffe5ab', [
      [2, -23],
      [2, -161],
      [95, -23],
    ]);
    shape('#dd432e', [
      [2, -50],
      [75, -50],
      [86, -34],
      [2, -34],
    ]);
    shape('#fff6c9', [
      [-5, -65],
      [-5, -48],
      [-72, -48],
      [-63, -65],
    ]);
    c.restore();
  }
  shape('#f4c287', [
    [0, 409],
    [284, 469],
    [358, 468],
    [526, 555],
    [870, 604],
    [0, 604],
  ]);
  shape('#104452', [
    [0, 420],
    [175, 483],
    [251, 483],
    [356, 561],
    [533, 604],
    [0, 604],
  ]);
  for (const [x, y, lean, k] of [
    [24, 535, 237, 0.92],
    [100, 569, 105, 0.54],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    const dark = '#123c40';
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(-36, 5);
    c.quadraticCurveTo(-16, -346, lean, -435);
    c.lineTo(lean + 11, -419);
    c.quadraticCurveTo(13, -295, 16, 24);
    c.fill();
    c.translate(lean, -424);
    for (let i = 0; i < 11; i++) {
      c.save();
      c.rotate((i * TAU) / 11 + 0.32);
      const length = 152 + rng() * 128;
      c.beginPath();
      c.moveTo(-1, 4);
      c.quadraticCurveTo(length * 0.52, -74, length, 0);
      for (let j = 15; j > 0; j--) {
        const u = j / 16;
        c.lineTo(u * length, -Math.sin(Math.PI * u) * 21 + 14);
        c.lineTo((u - 0.11) * length, -Math.sin(Math.PI * u) * 32);
      }
      c.fill();
      c.restore();
    }
    for (let j = 0; j < 3; j++) disc('#d87b37', -14 + j * 17, 16 + (j % 2) * 14, 10);
    c.restore();
  }
  for (const [x, y, k] of [
    [497, 126, 1],
    [559, 94, 0.61],
    [776, 145, 0.76],
    [827, 137, 0.43],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    shape('#1e5461', [
      [-26, -5],
      [-12, -7],
      [0, -2],
      [14, -13],
      [29, -14],
      [11, -8],
      [0, 5],
      [-12, -3],
    ]);
    c.restore();
  }
  // Slight ink speckle on the uncoated stock.
  c.fillStyle = 'rgba(255,246,197,.27)';
  for (let j = 0; j < 6700; j++) c.fillRect(rng() * 1056, rng() * 604, rng() * 1.94, 0.6 + rng());
}
