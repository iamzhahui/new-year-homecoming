import * as T from "three";
import { dist, height } from "./lake-route.mjs";

export const pavilions = [
  [-105, -87],
  [-148, 94],
  [137, 81],
  [-52, -109],
  [-152.6, -26.14, Math.PI / 3, 0.83],
  [-200, 16, 0.05, 0.92],
  [-28, 61],
];
export const venues = [
  [130, 78],
  [134, 77],
  [140, 77],
  [144, 78],
];
const cats = [
  ["Ginger", 95, -92.5],
  ["InkCat", -5, -99.6],
  ["Calico", 132, 80],
  ["Calico", -147, 88],
  ["Ginger", 30, 138],
  ["InkCat", -29, 60.35],
];
export function bench(i) {
  const [x, z, angle = 0, k = 1] = pavilions[i];
  return i === 6
    ? [x + 1.25, z + 1.25]
    : [x + 2.46 * k * Math.sin(angle + Math.PI / 3), z + 2.46 * k * Math.cos(angle + Math.PI / 3)];
}
export function festival({ scene, add, solid, round, labels, still }) {
  const bronze = 0xd49a47,
    wood = 0x713328,
    red = 0xbb2922;
  solid(-26.75, 1.24, 62.25, 1.3, 0.12, 0.43, wood);
  for (const x of [-27.23, -26.27]) solid(x, 1, 62.25, 0.14, 0.45, 0.38, wood);
  const kittens = cats.map(([name, x, z], i) => {
    const model = add(name, [x, z], i === 5 ? 0.8 : height([x, z]), i * 2, 1.09);
    return { model, tail: model.getObjectByName(name + "Tail"), x, z };
  });
  const swing = new T.Group();
  scene.add(swing);
  swing.position.set(1.815, 5.08, 149.98);
  const bar = new T.CylinderGeometry(0.144, 0.144, 2.05, 28);
  const mallet = new T.Mesh(bar, new T.MeshStandardMaterial({ color: wood }));
  mallet.rotation.z = Math.PI / 2;
  mallet.position.y = -2.81;
  swing.add(mallet);
  for (const sign of [-1, 1]) {
    const rope = new T.Mesh(
      new T.CylinderGeometry(0.017, 0.017, 2.81, 10),
      new T.MeshStandardMaterial({ color: 0xc1995a }),
    );
    rope.position.set(sign * 0.56, -1.405, 0);
    swing.add(rope);
    for (let j = 0; j < 3; j++) {
      const band = new T.Mesh(
        new T.TorusGeometry(0.147, 0.011, 8, 28),
        new T.MeshStandardMaterial({ color: bronze }),
      );
      band.rotation.y = Math.PI / 2;
      band.position.set(sign * (0.81 + 0.06 * j), -2.81, 0);
      swing.add(band);
    }
  }
  const actors = venues.map(([x, z], i) => {
    const name = ["Grandma", "Dancer", "Grandpa", "Scholar"][i];
    const actor = add(name, [x, z + 0.46], 0.8, Math.PI);
    const arms = ["L", "R"].map((s) => actor.getObjectByName(name + "Arm" + s));
    return { actor, arms };
  });
  const instrument = add("Zither", venues[0], 0.78, Math.PI);
  const fan = add("Fan", venues[1]);
  actors[1].arms[0].add(fan);
  fan.position.set(-0.02, -0.56, 0.045);
  fan.rotation.x = 0.42;
  for (const [x, z] of [
    [128, 76],
    [132, 74],
    [138, 74],
    [142, 75],
    [146, 76],
    [-55, -104],
    [-50, -103],
  ]) {
    const n = x % 3 === 0 ? "Child" : x % 4 === 0 ? "Lantern" : "Grandma";
    add(n, [x, z], 0.78, x < 0 ? 0 : Math.PI + 0.19 * Math.cos(x));
  }
  // The improvised stage is assembled from inlaid boards. Leave its front open.
  for (const [x, z] of venues) {
    for (let j = -4; j <= 4; j++)
      solid(x, 0.785, z + j * 0.22, 2.76, 0.038, 0.215, j % 2 ? 0x894a31 : 0x85402a);
    for (const s of [-1, 1]) solid(x + s * 1.27, 0.811, z, 0.02, 0.009, 1.97, bronze);
  }
  for (const x of [128.62, 135.5, 138.5, 145.38]) {
    solid(x, 1.13, 78.8, 0.14, 0.69, 0.14, wood, 0, round);
    solid(x, 1.47, 78.8, 0.18, 0.07, 0.18, bronze, 0, round);
    add("SilkLamp", [x, 78.8], 1.91, 0, 0.63);
  }
  solid(144, 1.63, 78, 2.46, 0.11, 0.81, wood);
  for (const x of [143, 145])
    for (const z of [77.7, 78.3]) solid(x, 1.21, z, 0.095, 0.83, 0.095, wood);
  const paper = document.createElement("canvas");
  paper.width = 1024;
  paper.height = 320;
  const ctx = paper.getContext("2d"),
    ink = new T.CanvasTexture(paper);
  ink.colorSpace = T.SRGBColorSpace;
  labels.push(ink);
  const sheets = new T.Mesh(
    new T.PlaneGeometry(2.36, 0.736),
    new T.MeshBasicMaterial({ map: ink }),
  );
  sheets.rotation.set(-Math.PI / 2, 0, Math.PI);
  sheets.position.set(144, 1.689, 78);
  scene.add(sheets);
  const brush = new T.Mesh(
    new T.CylinderGeometry(0.012, 0.005, 0.32, 12),
    new T.MeshStandardMaterial({ color: 0x27231c }),
  );
  brush.rotation.z = -0.28;
  scene.add(brush);
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4;
    const x = 139.52 + 0.29 * Math.sin(a),
      z = 76.62 + 0.17 * Math.cos(a);
    const y = 0.93 + (i % 4) * 0.074;
    solid(x, y, z, 0.048, 0.23, 0.048, red, 0, round);
    solid(x, y + 0.083, z, 0.049, 0.023, 0.049, bronze, 0, round);
  }
  const sparks = new T.Group();
  scene.add(sparks);
  sparks.position.set(139.52, 1, 76.62);
  const flake = new T.PlaneGeometry(0.042, 0.074);
  const confetti = [0xffcb25, 0xff4826, 0xffefa2].map(
    (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
  );
  for (let j = 0; j < 76; j++) sparks.add(new T.Mesh(flake, confetti[j % 3]));
  const dancers = [-55, -52, -49].map((x, i) => {
    const dancer = add("Dancer", [x, -105], 0.78, 0, 0.97 + i * 0.045);
    const fan = add("Fan", [0, 0]);
    const left = dancer.getObjectByName("DancerArmL");
    const right = dancer.getObjectByName("DancerArmR");
    left.add(fan);
    fan.position.set(-0.02, -0.56, 0.04);
    fan.rotation.x = 0.42;
    return { dancer, left, right };
  });
  const started = {},
    sound = ["zither", "dance", "crackle", "ink"];
  let letters = -1;
  const focus = (p) => ({
    seat: pavilions.findIndex((q) => dist(p, q) < 4.45),
    cat: kittens.findIndex(
      ({ model }) => Math.hypot(p[0] - model.position.x, p[1] - model.position.z) < 3.7,
    ),
    act: venues.reduce(
      (best, q, i) => (dist(p, q) < (best < 0 ? 3.87 : dist(p, venues[best])) ? i : best),
      -1,
    ),
  });
  return {
    focus,
    play(kind, t, cue) {
      started[kind] = t;
      cue(kind);
    },
    frame(t, p, cue) {
      const age = (k) => t - (started[k] ?? -100);
      swing.visible = dist(p, [0, 151]) < 50;
      swing.rotation.z = still
        ? 0
        : -0.155 * Math.sin(age("bell") * 9) * Math.exp(-1.16 * age("bell"));
      kittens.forEach(({ model, tail, x, z }, i) => {
        model.visible = Math.hypot(p[0] - x, p[1] - z) < 36;
        if (!model.visible || still) return;
        const a = t * 0.73 + i;
        const pet = age("cat") < 2 && Math.hypot(p[0] - x, p[1] - z) < 4;
        if (pet) model.rotation.y = Math.atan2(p[0] - model.position.x, p[1] - z);
        else {
          model.position.x = x + Math.sin(a) * (i === 5 ? 0.32 : 0.86);
          model.rotation.y = 1.57 * Math.tanh(6 * Math.cos(a));
        }
        model.position.y =
          (i === 5 ? 0.8 : height([model.position.x, z])) + 0.019 * Math.abs(Math.sin(a * 8));
        tail.rotation.y = Math.sin(a * (pet ? 12 : 3)) * 0.68;
      });
      const close = dist(p, [137, 78]) < 40;
      instrument.visible = brush.visible = sheets.visible = close;
      sparks.visible = close && !still && age("crackle") < 2.64;
      actors.forEach(({ actor, arms }, i) => {
        actor.visible = close;
        if (!close) return;
        if (dist(p, venues[i]) < 5.4 && age(sound[i]) > 13 && i !== 2) {
          started[sound[i]] = t;
          cue(sound[i]);
        }
        const a = still ? 0 : t * (age(sound[i]) < 4 ? 1.8 : 0.77);
        const wave = Math.sin(a * 3);
        arms.forEach((arm, j) => {
          arm.rotation.x =
            i === 1
              ? -1.22 + 0.65 * Math.cos(a * 2 + j * 3)
              : i === 2
                ? -0.32
                : -0.9 + 0.104 * Math.sin(a * 9 + j * 2);
          arm.rotation.z = (j ? 1 : -1) * (i === 1 ? 1 + 0.54 * wave : 0.14 * wave);
        });
        if (i === 1) {
          actor.rotation.y = Math.PI + 1.11 * Math.sin(a * 1.91);
          actor.position.x = 134 + 0.51 * Math.sin(a * 1.3);
          actor.position.y = 0.8 + 0.072 * Math.abs(wave);
          actor.getObjectByName("DancerLegL").rotation.x = 0.32 * wave;
          actor.getObjectByName("DancerLegR").rotation.x = -0.32 * wave;
        }
      });
      const lawn = dist(p, [-52, -105]);
      dancers.forEach(({ dancer, left, right }, i) => {
        dancer.visible = lawn < 42;
        if (!dancer.visible) return;
        const a = still ? 0 : t * 2.11 + i * 0.82;
        dancer.rotation.y = 0.95 * Math.sin(a);
        dancer.position.y = 0.78 + 0.06 * Math.sin(a * 2) ** 2;
        left.rotation.set(-1.2, 0.17, -1.23 + 0.84 * Math.sin(a));
        right.rotation.set(-1.34, -0.12, 1.41 + 0.63 * Math.cos(a));
      });
      if (lawn < 10 && age("dance") > 9) {
        started.dance = t;
        cue("dance");
      }
      if (!close) return;
      const n = still ? 10 : Math.min(10, Math.floor(age("ink") / 0.24) + 1);
      if (n !== letters) {
        letters = n;
        ctx.fillStyle = "#b9231a";
        ctx.fillRect(0, 0, 1024, 320);
        ctx.font = "bold 128px STKaiti, KaiTi, serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe0a2";
        ctx.strokeStyle = "#dfa763";
        ctx.lineWidth = 4;
        for (let j = 0; j < 2; j++) ctx.strokeRect(6, j * 160 + 6, 1012, 148);
        [..."一湖春水绿两岸桃花红"]
          .slice(0, n)
          .forEach((c, i) => ctx.fillText(c, 105 + (i % 5) * 202, 126 + 160 * Math.floor(i / 5)));
        ink.needsUpdate = true;
      }
      brush.position.set(144.94 - ((Math.max(n, 1) - 1) % 5) * 0.462, 1.85, n > 5 ? 77.82 : 78.18);
      if (sparks.visible)
        sparks.children.forEach((bit, i) => {
          const k = (age("crackle") * 2 + i * 0.41) % 1;
          bit.position.set(Math.sin(i) * k * 1.12, 4.8 * k * (1 - k), Math.cos(i) * k * 0.78);
          bit.rotation.set(i, k * 7, t * 9 + i);
        });
    },
  };
}
