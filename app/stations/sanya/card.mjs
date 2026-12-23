import { TAU } from './atlas.mjs';
import { captions, edition } from './journal.mjs';

const inks = [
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
  const c = canvas.getContext('2d');
  const h = Math.max(514, Math.min(2140, Math.round((1056 * img.height) / img.width)));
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
  const scale = Math.max(1056 / img.width, h / img.height);
  c.save();
  c.beginPath();
  c.rect(42, 45, 1056, h);
  c.clip();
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
  stamp(c, 1006, 659, color);
  return canvas.toDataURL('image/jpeg', 0.89);
}
