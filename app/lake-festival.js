import { kittenPose } from "./lake-pose.mjs";
import { showGround, concertVolume, keyAt } from "./lake-stage.mjs";
import { lawns, pavilions, cats } from "./lake-layout.mjs";
export { venues, pavilions, cats, bench } from "./lake-layout.mjs";
import * as T from "three";
import { dist, height } from "./lake-route.mjs";

export function festival({ scene, add, solid, round, labels, still, contact }) {
  const bronze = 0xd49a47,
    wood = 0x713328;
  solid(-26.75, 1.24, 62.25, 1.3, 0.12, 0.43, wood);
  for (const x of [-27.23, -26.27]) solid(x, 1, 62.25, 0.14, 0.45, 0.38, wood);
  const kittens = cats.map(([name, x, z], i) => {
    const model = add(name, [x, z], height([x, z]), i * 2, 1.09);
    model.rotation.order = "YXZ";
    const pose = kittenPose(model, name);
    const heart = new T.Shape();
    heart.moveTo(0, -0.055);
    heart.bezierCurveTo(-0.17, 0.047, -0.06, 0.136, 0, 0.058);
    heart.bezierCurveTo(0.06, 0.136, 0.17, 0.047, 0, -0.055);
    const hearts = new T.Group(),
      geo = new T.ShapeGeometry(heart);
    for (const color of [0xff5773, 0xffb2a1, 0xff864c]) {
      const bit = new T.Mesh(geo, new T.MeshBasicMaterial({ color, side: T.DoubleSide }));
      hearts.add(bit);
    }
    scene.add(hearts);
    return { model, pose, hearts, x, z };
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
  const stages = lawns.map((lawn) =>
    showGround({ scene, add, solid, round, labels, still, contact }, lawn),
  );
  const started = {};
  let pet = -1,
    selected = -1,
    lastNote = -1,
    gesture = null;
  function focus(p) {
    const stage = lawns.findIndex(({ origin }) => dist(p, origin) < 21);
    const acts = lawns[stage]?.acts || [];
    return {
      seat: pavilions.findIndex((q) => dist(p, q) < 4.45),
      cat: kittens.findIndex(
        ({ model }) => Math.hypot(p[0] - model.position.x, p[1] - model.position.z) < 3.7,
      ),
      act: acts.reduce(
        (best, q, i) =>
          dist(p, q) < (i === 1 ? 6.58 : 4.25) && (best < 0 || dist(p, q) < dist(p, acts[best]))
            ? i
            : best,
        -1,
      ),
      stage,
      volume: concertVolume(p),
    };
  }
  return {
    focus,
    pickCat(p, ray) {
      const { cat } = focus(p);
      if (cat < 0) return false;
      const target = kittens[cat].model.position.clone();
      target.y += 0.29;
      return ray.intersectsSphere(new T.Sphere(target, 0.49));
    },
    pickString(p, ray) {
      const { act, stage } = focus(p);
      return act === 0 ? keyAt(lawns[stage], ray) : -1;
    },
    note(index, t) {
      lastNote = index;
      started.pluck = t;
    },
    sweep(dir, t, stage) {
      gesture = dir;
      selected = stage;
      started.sweep = t;
    },
    play(kind, t, cue, who) {
      started[kind] = t;
      cue(kind);
      if (kind === "cat") {
        pet = who;
        const q = kittens[pet].model.position;
        return [q.x, q.z];
      }
      if (who != null) selected = who;
    },
    frame(t, p, versePieces) {
      const age = (k) => t - (started[k] ?? -100);
      swing.visible = dist(p, [0, 151]) < 50;
      swing.rotation.z = still
        ? 0
        : -0.155 * Math.sin(age("bell") * 9) * Math.exp(-1.16 * age("bell"));
      kittens.forEach(({ model, pose, hearts, x, z }, i) => {
        model.visible = Math.hypot(p[0] - x, p[1] - z) < 36;
        const a = t * 0.73 + i,
          dt = age("cat"),
          happy = i === pet && dt < 4;
        hearts.visible = model.visible && happy;
        if (!model.visible) return;
        const roll = happy
          ? still
            ? 1
            : T.MathUtils.smoothstep(dt, 0.14, 0.95) * (1 - T.MathUtils.smoothstep(dt, 2.93, 3.84))
          : 0;
        if (happy) {
          model.rotation.y = Math.atan2(p[0] - model.position.x, p[1] - z);
          hearts.rotation.y = model.rotation.y;
          hearts.position.copy(model.position);
          hearts.position.y = height([x, z]) + 0.68;
          hearts.children.forEach((h, j) => {
            const k = still ? 0.42 : (dt * 0.83 + j / 3) % 1;
            h.position.set((j - 1) * 0.17 + 0.025 * Math.sin(k * 5), k * 0.42, 0);
            h.scale.setScalar(0.71 * Math.sin(k * Math.PI));
          });
        } else if (!still) {
          const waiting = Math.hypot(p[0] - x, p[1] - z) < 3.6;
          const step = waiting ? 0.08 : i === 5 ? 0.22 : 0.59;
          model.position.x = T.MathUtils.lerp(model.position.x, x + Math.sin(a) * step, 0.1);
          const yaw = waiting
            ? Math.atan2(p[0] - model.position.x, p[1] - z)
            : 1.57 * Math.tanh(6 * Math.cos(a));
          model.rotation.y +=
            0.13 * Math.atan2(Math.sin(yaw - model.rotation.y), Math.cos(yaw - model.rotation.y));
        }
        const floor = i === 5 ? 0.825 : height([model.position.x, z]);
        pose(
          roll,
          dt,
          a,
          floor + (!still && !happy ? 0.013 * Math.abs(Math.sin(a * 8)) : 0),
          still,
        );
        contact(model, floor, 0.63 + 0.16 * roll, 1.08);
      });
      stages.forEach((stage, i) =>
        stage(p, t, age, i === selected, versePieces, lastNote, gesture),
      );
    },
  };
}
