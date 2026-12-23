import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { meshIn, texture } from "./art.mjs";
import { ground, mix } from "./valley.mjs";

export const horseColours = [
  ["栗子|Chestnut", 0xba6335],
  ["白露|Snowdrop", 0xf5dfc7],
  ["松墨|Pine", 0x543a3a],
];
export const threads = [
  ["朱砂|Red", 0xc6382a],
  ["孔雀青|Teal", 0x217778],
  ["杏黄|Apricot", 0xeaa13f],
  ["葡萄紫|Plum", 0x92557a],
];

export function joints(root) {
  const parts = {};
  root.traverse((o) => {
    if (o.name) parts[o.name] = o;
  });
  return parts;
}

export function tint(model, name, base) {
  return fabric(model, name, base).color;
}
export function fabric(model, name, base) {
  const mat = new T.MeshLambertMaterial({ vertexColors: false, color: base });
  model.traverse((o) => {
    if (o.isMesh && o.material.name === name) o.material = mat;
  });
  return mat;
}

export function shadow(parent, radius = 1) {
  const mesh = meshIn(
    parent,
    new T.PlaneGeometry(2 * radius, 1.36 * radius),
    new T.MeshBasicMaterial({
      color: 0x263454,
      map: texture(64, 64, (ctx) => {
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        // Broad contact patch under shoes and paws, feathered at the edge.
        for (const [p, a] of [
          [0, 1],
          [0.28, 0.905],
          [0.51, 0.53],
          [0.78, 0.102],
          [1, 0],
        ]) {
          gradient.addColorStop(p, "rgba(255,255,255," + a + ")");
        }
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);
      }),
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    }),
    0,
    0.041,
    0,
    false,
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function walker(kit, outfit) {
  const group = new T.Group();
  const body = kit.parts.Walker.clone();
  if (outfit) {
    tint(body, "Parka", outfit.parka);
    tint(body, "Wool", outfit.wool);
  }
  const horse = kit.parts.Horse.clone();
  const hair = tint(horse, "Horsehair", horseColours[0][1]);
  const saddle = tint(horse, "Saddle", threads[0][1]);
  const p = joints(body),
    h = joints(horse);
  const shade = shadow(group);
  group.add(body, horse);
  // The sun shadow atlas is cached. Moving figures use their own contact shadow.
  group.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  const left = [p.ArmL, p.LegL, p.KneeL, h.ForeL, h.ForeLKnee, h.HindL, h.HindLKnee];
  const right = [p.ArmR, p.LegR, p.KneeR, h.ForeR, h.ForeRKnee, h.HindR, h.HindRKnee];
  const hips = [p.LegL.position.x, p.LegR.position.x];
  let cycle = 0,
    gain = 0;
  function animate(dt, t, speed, ride, lean = 0, skis = false, seated = false) {
    const moving = Math.min(1, speed / 2.8);
    gain = mix(gain, moving, 1 - Math.exp(-dt * 13));
    cycle += dt * (ride ? speed * 1.65 : speed * 2.8);
    const stride = Math.sin(cycle) * gain;
    const bob = (1 - Math.cos(2 * cycle)) * 0.032 * gain;
    horse.visible = ride;
    horse.position.y = bob * 0.66;
    shade.scale.set(ride ? 1.3 : 0.9, ride ? 2.2 : 0.88, 1);
    body.position.y = (ride ? 0.978 : skis ? -0.09 : 0) + bob * (ride ? 0.82 : 1);
    body.rotation.set(torsoPitch(skis, ride, gain), 0, lean * 0.32 + stride * 0.029);
    p.Head.rotation.set(-body.rotation.x + 0.041 * Math.sin(t * 1.9), 0.09 * Math.sin(t * 0.93), 0);
    p.Eyes.scale.y = t % 4.6 < 0.127 ? 0.09 : 1;
    p.Scarf.rotation.set(gain * 0.44, 0.14 * Math.cos(t * 4), Math.sin(t * 3) * 0.09);
    h.Tail.rotation.x = 0.15 * Math.sin(t * 2) + gain * 0.35;
    h.Tail.rotation.z = 0.16 * Math.sin(t * 2.7);
    h.HorseHead.rotation.set(
      Math.sin(2 * cycle) * 0.057 * gain + 0.055 * Math.sin(t * 1.8),
      Math.sin(t * 1.31) * 0.055,
      0,
    );
    for (const [i, [arm, leg, knee, fore, fk, hind, hk]] of [left, right].entries()) {
      const s = i === 0 ? -1 : 1;
      arm.rotation.set(
        ride ? -0.99 : skis ? -0.78 + s * 0.22 * lean : s * stride * 0.59 - 0.058,
        0,
        s * (skis ? 0.52 : 0.072),
      );
      leg.position.x = hips[i] + (ride && !seated ? s * 0.077 : 0);
      leg.rotation.set(
        seated ? -1.33 : ride ? -0.75 : skis ? -0.69 : -s * stride * 0.69,
        0,
        seated ? s * 0.11 : ride ? s * 0.865 : skis ? s * 0.126 : 0,
      );
      knee.rotation.x = seated
        ? 1.29
        : ride
          ? 0.973
          : skis
            ? 0.94
            : Math.max(0, s * Math.cos(cycle)) * 0.75 * gain;
      knee.rotation.z = ride && !seated ? -s * 0.565 : 0;
      const phase = cycle + i * Math.PI;
      fore.rotation.x = -Math.sin(phase) * gain * 0.49;
      fk.rotation.x = Math.max(0, Math.cos(phase)) * 0.85 * gain;
      hind.rotation.x = Math.sin(phase + 0.38) * gain * 0.48;
      hk.rotation.x = -Math.max(0, -Math.cos(phase + 0.38)) * 0.65 * gain;
    }
  }
  return { group, body, horse, animate, hair, saddle, skeleton: p };
}
function torsoPitch(skis, ride, gain) {
  return skis ? 0.22 : ride ? 0.043 : 0.087 * gain;
}

// Bake each NPC's outfit and resting pose into a single draw call.
function posed(source, colours) {
  const model = source.clone();
  const p = joints(model);
  if (p.ArmR) p.ArmR.rotation.set(-0.45, 0, 0.22);
  if (p.ArmL) p.ArmL.rotation.set(-0.23, 0, -0.13);
  model.updateMatrixWorld(true);
  const components = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const value = colours[o.material.name];
    if (value) {
      const col = new T.Color(value);
      const attr = geo.attributes.color;
      for (let i = 0; i < attr.count; i++) attr.setXYZ(i, col.r, col.g, col.b);
    }
    components.push(geo);
  });
  const geo = mergeGeometries(components);
  for (const part of components) part.dispose();
  return geo;
}

export function neighbours(root, kit, locals) {
  const colors = [0x357a73, 0xed9c3c, 0xad4733, 0x58405e, 0x3f6591];
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const poses = colors.map((Parka, i) =>
    posed(kit.parts.Walker, { Parka, Wool: colors[(i + 2) % colors.length] }),
  );
  const actors = locals.map(([x, z, yaw, scale = 1, y = ground(x, z)], i) => {
    const person = meshIn(root, poses[i % 5], mat, x, y, z);
    person.rotation.y = yaw;
    person.scale.setScalar(scale);
    const foot = shadow(root, 0.82);
    foot.position.set(x, y + 0.041, z);
    return { person, foot, yaw };
  });
  return (t, x, z, hide) => {
    actors.forEach(({ person, foot, yaw }, i) => {
      person.visible = foot.visible = hide !== i;
      if (!person.visible) return;
      const p = person.position;
      const dx = x - p.x,
        dz = z - p.z;
      const target = Math.hypot(dx, dz) < 5 ? Math.atan2(dx, dz) : yaw + 0.17 * Math.sin(i + t * 0.46);
      person.rotation.y += 0.1 * Math.sin(target - person.rotation.y);
      person.rotation.z = 0.012 * Math.sin(i + t * 1.7);
    });
  };
}

export function stableHorses(root, kit) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  return horseColours.map(([, Horsehair], i) => {
    const x = -24.54,
      z = 32 + i * 2.31;
    const horse = meshIn(
      root,
      posed(kit.parts.Horse, { Horsehair, Saddle: threads[i][1] }),
      mat,
      x,
      ground(x, z),
      z,
    );
    horse.rotation.y = 1.31 + 0.21 * i;
    const foot = shadow(horse, 1.38);
    foot.scale.y = 1.28;
    return horse;
  });
}

// Palm centre is the grip. The sleeve points towards the player's elbow, so
// the thumb and wool cuff can turn with the tool without a loose wrist.
export function mitten(parent, kit, direction, roll = 0, scale = 0.83) {
  const hand = new T.Group(),
    glove = kit.parts.Mitten.clone();
  glove.position.y = 0.24;
  hand.add(glove);
  const sleeve = new T.MeshLambertMaterial({ color: 0x234e6c });
  meshIn(hand, new T.CylinderGeometry(0.22, 0.129, 3.12, 16), sleeve, 0, 1.795, 0, false);
  const trim = new T.MeshStandardMaterial({ color: 0xe8bf71, roughness: 0.693 });
  for (const h of [0.29, 0.342])
    meshIn(hand, new T.CylinderGeometry(0.138, 0.138, 0.016, 16), trim, 0, h, 0, false);
  hand.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...direction).normalize());
  hand.rotateY(roll);
  hand.scale.setScalar(scale);
  hand.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  parent.add(hand);
  return hand;
}
