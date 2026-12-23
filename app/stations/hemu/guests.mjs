import * as T from "three";
import { meshIn } from "./art.mjs";
import { joints, shadow, tint } from "./figures.mjs";
import { mix } from "./valley.mjs";

// Same skeleton as the visitor. Indoor poses use independent shoulders,
// elbows suggested by the cuffs, and a seated knee rather than a walk loop.
export function guest(parent, kit, index) {
  const [coat, scarf, hair] = [
    [0x29686a, 0xdc6734, 0x473139],
    [0xb84538, 0xf0bd5d, 0x6f3a28],
    [0x457073, 0xb12e2c, 0x432c2c],
    [0x4c5d89, 0x45998d, 0x583326],
    [0x6b3d61, 0xb45b3e, 0x372f39],
  ][index];
  const actor = kit.parts.Walker.clone(),
    p = joints(actor);
  const root = new T.Group();
  parent.add(root);
  root.add(actor);
  tint(actor, "Parka", coat);
  tint(actor, "Wool", scarf);
  const mane = new T.MeshLambertMaterial({ color: hair });
  const glasses = new T.MeshStandardMaterial({ color: 0x593326, roughness: 0.48 });
  const eye = new T.SphereGeometry(1, 14, 9);
  const hairball = (x, y, z, a, b, c) => meshIn(p.Head, eye, mane, x, y, z, false).scale.set(a, b, c);
  p.Scarf.visible = false;
  if (index === 2 || index === 1) {
    p.Cap.visible = false;
    hairball(0, 0.22, -0.035, 0.263, 0.248, 0.263);
    if (index === 2) hairball(0.012, 0.396, -0.173, 0.151, 0.155, 0.154);
    for (const s of [-1, 1]) {
      hairball(s * 0.209, 0.095, 0.025, 0.094, 0.123, 0.098);
      for (let k = 0; k < (index === 1 ? 6 : 3); k++) {
        hairball(
          s * (0.231 + 0.016 * Math.sin(k * 2.71)),
          0.037 - 0.069 * k,
          0.003 + 0.041 * k,
          0.064 - k * 0.004,
          0.083,
          0.065,
        );
      }
    }
    for (let i = -3; i <= 3; i++)
      hairball(0.055 * i, 0.32 + 0.03 * Math.cos(i * 1.5), 0.175 - 0.01 * i * i, 0.073, 0.081, 0.071);
  }
  if (index % 3 === 0) {
    const rim = new T.TorusGeometry(0.072, 0.006, 6, 28);
    for (const s of [-1, 1]) meshIn(p.Head, rim, glasses, 0.096 * s, 0.148, 0.29, false);
    meshIn(p.Head, new T.BoxGeometry(0.051, 0.012, 0.013), glasses, 0, 0.159, 0.289, false);
  }
  const shade = shadow(root, 0.82);
  const legs = [p.LegL, p.LegR],
    knees = [p.KneeL, p.KneeR],
    arms = [p.ArmL, p.ArmR];
  actor.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  let lift = 0,
    hello = 0,
    step = 0;
  function update(
    dt,
    t,
    { seat = false, drink = 0, wave = 0, waveHand = 1, look = 0, walking = 0, serve = 0, nod = 0, grip = 0 } = {},
  ) {
    const k = 1 - Math.exp(-dt * 10);
    hello = mix(hello, wave, k);
    lift = mix(lift, drink, k);
    step += walking * dt * 6.4;
    const bob = Math.sin(t * 2.31 + index);
    actor.position.y = (seat ? -0.194 : 0) + bob * 0.008 + Math.abs(Math.sin(step)) * 0.028 * walking;
    actor.rotation.x = seat ? 0.043 - lift * 0.093 : serve * 0.084;
    shade.visible = !seat;
    p.Eyes.scale.y = (t + index * 0.742) % 3.67 < 0.129 || lift > 0.82 ? 0.052 : 1;
    p.Head.rotation.set(
      0.035 * bob + 0.11 * nod - lift * 0.18,
      mix(p.Head.rotation.y, look + 0.116 * Math.sin(t * 1.13 + index), k),
      hello * 0.081,
    );
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1,
        stride = Math.sin(step) * walking * sign;
      legs[i].rotation.x = seat ? -1.44 : -0.53 * stride;
      knees[i].rotation.x = seat ? 1.34 : Math.max(0, 0.59 * stride);
      const waveGain = waveHand === i ? hello : 0;
      const raised = waveHand === 0;
      const swing = (raised ? 2.66 : 1.83) + 0.35 * Math.sin(t * 9);
      arms[i].rotation.set(
        (seat ? -1.14 : -0.24) +
          0.36 * stride * (1 - serve) -
          0.75 * lift -
          1.202 * serve +
          waveGain * (raised ? 0.499 : -0.8),
        -sign * 0.337 * grip,
        sign * (0.06 - 0.43 * lift - 0.26 * serve + waveGain * swing),
        "YXZ",
      );
    }
    return lift;
  }
  return { root, actor, p, update };
}
