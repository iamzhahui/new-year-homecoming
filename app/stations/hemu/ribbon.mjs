export const wishes = ["岁岁平安|Peace", "喜乐长安|Joy", "山河相逢|Reunion", "暖灯常在|Warmth"];
export const motifs = ["雪山|Peaks", "河流|River", "星光|Stars"];
export const ribbonColours = ["#b73326", "#146d70", "#bc681b", "#804469"];

export function paintRibbon(g, gift, w = 864, h = 252) {
  const scale = w / 864;
  const base = ribbonColours[gift.colour] || ribbonColours[0];
  g.save();
  g.scale(scale, h / 252);
  g.clearRect(0, 0, 864, 252);
  g.beginPath();
  for (const [x, y] of [
    [6, 19],
    [858, 19],
    [826, 126],
    [858, 233],
    [6, 233],
    [38, 126],
  ])
    g.lineTo(x, y);
  g.closePath();
  g.clip();
  g.fillStyle = base;
  g.fillRect(0, 0, 864, 252);
  const gold = "#ffd28a",
    ivory = "#fff4d4";
  function stitch(points, c = gold, width = 5) {
    g.beginPath();
    g.lineWidth = width;
    g.strokeStyle = c;
    g.lineJoin = "round";
    g.lineCap = "round";
    for (const [x, y] of points) g.lineTo(x, y);
    g.stroke();
  }
  function dot(x, y, r, c = gold) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fill();
  }
  for (const y of [32, 219]) {
    stitch(
      [
        [0, y],
        [864, y],
      ],
      gold,
      3,
    );
    for (let x = 6; x < 867; x += 24) {
      const a = y === 32 ? y + 9 : y - 9;
      stitch(
        [
          [x, a],
          [x + 6, a + 4],
          [x + 12, a],
          [x + 6, a - 4],
          [x, a],
        ],
        ivory,
        2.6,
      );
    }
  }
  for (const s of [-1, 1]) {
    g.save();
    g.translate(432, 129);
    g.scale(s, 1);
    for (const x of [132, 228, 324]) {
      if (gift.motif === 1) {
        for (let j = -1; j < 2; j++)
          stitch(
            [
              [x - 42, 18 * j],
              [x - 21, 18 * j - 12],
              [x, 18 * j],
              [x + 21, 18 * j + 12],
              [x + 42, 18 * j],
            ],
            gold,
            5,
          );
      } else if (gift.motif === 2) {
        for (let j = 0; j < 4; j++) {
          g.save();
          g.translate(x, 0);
          g.rotate((j * Math.PI) / 4);
          stitch(
            [
              [0, -34],
              [0, 34],
            ],
            ivory,
            4,
          );
          stitch(
            [
              [-9, -25],
              [0, -16],
              [9, -25],
            ],
            gold,
            4,
          );
          g.restore();
        }
      } else {
        stitch(
          [
            [x - 40, 20],
            [x, -30],
            [x + 40, 20],
          ],
          ivory,
          6,
        );
        stitch(
          [
            [x - 17, -8],
            [x, -16],
            [x + 17, -8],
          ],
          gold,
          5,
        );
        stitch(
          [
            [x - 25, 26],
            [x + 25, 26],
          ],
          gold,
          5,
        );
      }
      dot(x - 47, -42, 3);
      dot(x - 47, 42, 3);
    }
    // Curled horns, ears and wool cap.
    dot(49, 0, 36, gold);
    dot(49, 0, 26, base);
    g.strokeStyle = gold;
    g.lineWidth = 8;
    g.beginPath();
    g.arc(51, 1, 16, -1.1, Math.PI * 1.36);
    g.stroke();
    stitch(
      [
        [27, 4],
        [49, 15],
        [33, 16],
      ],
      ivory,
      8,
    );
    g.restore();
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    dot(432 + 20 * Math.cos(a), 107 + 12 * Math.sin(a), 21, ivory);
  }
  g.fillStyle = ivory;
  g.beginPath();
  g.ellipse(432, 140, 32, 40, 0, 0, Math.PI * 2);
  g.fill();
  dot(419, 135, 4, base);
  dot(445, 135, 4, base);
  stitch(
    [
      [425, 151],
      [432, 155],
      [439, 151],
    ],
    base,
    4,
  );
  stitch(
    [
      [432, 155],
      [432, 162],
    ],
    base,
    3,
  );
  for (let x = 0; x < 864; x += 4) {
    g.fillStyle = "#ffeabb16";
    g.fillRect(x, 0, 1.4, 252);
    g.fillStyle = "#28191614";
    g.fillRect(x + 2, 0, 1, 252);
  }
  for (let y = 0; y < 252; y += 3) {
    g.fillStyle = "#ffe7be10";
    g.fillRect(0, y, 864, 1);
  }
  g.restore();
}
