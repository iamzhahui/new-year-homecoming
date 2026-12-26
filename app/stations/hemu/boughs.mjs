import * as T from "three";
import { boxes, buildings, clamp, ground, mix, random, smooth } from "./valley.mjs";
import { turn } from "./journey.mjs";
import { glowTexture } from "./weather.mjs";

// A diversion on the walking trail. The snowball leaves a moving hand,
// strikes the selected branch and releases clumps and windborne powder.
const roofs = boxes.slice(0, buildings.length).map(([x, z, x1, z1]) => {
  const y = ground((x + x1) / 2, (z + z1) / 2);
  return new T.Box3(new T.Vector3(x, y - 0.28, z), new T.Vector3(x1, y + 4.66, z1));
});
const release = 0.33;
export function snowToss(root, land, player, dogs, audio) {
  const snow = new T.MeshLambertMaterial({ color: 0xf6fbff, emissive: 0x243447 });
  const ball = new T.Mesh(new T.SphereGeometry(0.136, 14, 10), snow);
  const spray = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), snow, 124);
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const fog = new T.BufferGeometry();
  const dust = new T.BufferAttribute(new Float32Array(13 * 3), 3).setUsage(T.DynamicDrawUsage);
  fog.setAttribute("position", dust);
  const mist = new T.Points(
    fog,
    new T.PointsMaterial({
      transparent: true,
      opacity: 0,
      size: 1.2,
      depthWrite: false,
      map: glowTexture(),
      color: 0xcfe7fc,
    }),
  );
  ball.visible = spray.visible = mist.visible = false;
  mist.frustumCulled = spray.frustumCulled = false;
  root.add(ball, spray, mist);
  const origin = new T.Vector3(),
    check = new T.Vector3(),
    pose = new T.Object3D();
  const aim = new T.Ray();
  const rng = random(9922);
  let hit,
    age = 0,
    flight = 0,
    landed = false,
    flakes = [];
  function clear() {
    hit?.bend(0);
    hit = null;
    ball.visible = spray.visible = mist.visible = false;
  }
  function shoot(pointer, floorDistance) {
    const target = land.treeHit(pointer, player.group.position, floorDistance);
    if (!target) return false;
    if (hit && (!landed || age - flight - release < 0.39)) return true;
    const p = player.group.position;
    aim.origin.copy(p);
    aim.origin.y += 1.52;
    aim.direction.subVectors(target.point, aim.origin).normalize();
    for (const ray of [aim, pointer.ray]) {
      const d = ray.origin.distanceToSquared(target.point);
      if (roofs.some((box) => ray.intersectBox(box, check) && check.distanceToSquared(ray.origin) < d))
        return false;
    }
    clear();
    hit = target;
    age = 0;
    flight = 0;
    landed = false;
    return true;
  }
  function burst(low) {
    audio.cue("bough");
    const p = hit.point;
    flakes = Array.from({ length: low ? 61 : 124 }, (_, i) => {
      const angle = rng() * Math.PI * 2;
      const r = rng() ** 1.5 * 0.72;
      const x = p.x + Math.cos(angle) * r,
        z = p.z + Math.sin(angle) * r;
      const y = p.y + r * (rng() - 0.43);
      const speed = 0.49 + rng() * 2.24;
      const dx = Math.cos(angle) * speed,
        dz = Math.sin(angle) * speed;
      const v = 0.51 + rng() * 2.23,
        weight = 7.5 + rng() * 4;
      // Refine the ground intersection on the steep northern bank.
      let fall = 1,
        floor;
      for (let j = 0; j < 3; j++) {
        floor = ground(x + dx * fall, z + dz * fall);
        fall = (v + Math.sqrt(v * v + 2 * weight * Math.max(y - floor, 0.01))) / weight;
      }
      return {
        x,
        y,
        z,
        dx,
        dz,
        v,
        weight,
        floor,
        fall,
        delay: r * 0.36,
        size: i % 6 === 0 ? 0.091 + rng() * 0.075 : 0.021 + rng() * 0.041,
      };
    });
  }
  function frame(dt, state, pov) {
    if (!hit) return;
    if (state.still || state.paused) {
      clear();
      return;
    }
    const prev = age;
    age += dt;
    const { group, skeleton: p } = player;
    const contact = hit.point;
    const turnTo = Math.atan2(contact.x - group.position.x, contact.z - group.position.z);
    const throwPose = smooth(0, 0.151, age) * (1 - smooth(0.437, 0.869, age));
    const swing = smooth(0.17, release, age);
    group.rotation.y += turn(group.rotation.y, turnTo) * throwPose;
    p.Head.rotation.x -= 0.284 * throwPose;
    p.ArmR.rotation.x = mix(p.ArmR.rotation.x, mix(-3.55, -1.98, swing), throwPose);
    p.ArmR.rotation.z += throwPose * 0.28;
    p.ArmL.rotation.z -= throwPose * 0.67;
    player.body.rotation.x += (-0.189 + 0.323 * swing) * throwPose;
    if (pov && prev >= release && age < 0.77)
      pov.throwHand(1 - smooth(release, 0.69, age), 0.48 * smooth(release, 0.77, age));
    if (!landed) {
      ball.visible = true;
      if (prev < release) {
        if (pov) pov.throwHand(swing, 0, origin);
        else {
          origin.set(0.122, -0.59, 0.09);
          p.ArmR.localToWorld(origin);
        }
        flight = clamp(origin.distanceTo(contact) / 12.45, 0.36, 1.23);
        if (age >= release) audio.cue("throw");
      }
      const u = clamp((age - release) / flight, 0, 1);
      ball.scale.setScalar(pov ? mix(0.69, 1, smooth(0, 0.3, u)) : 1);
      ball.position.lerpVectors(origin, contact, u);
      ball.position.y += 4.905 * flight * flight * u * (1 - u);
      if (u < 1) return;
      landed = true;
      ball.visible = false;
      burst(state.low);
    }
    const t = age - flight - release;
    hit.bend(0.069 * Math.sin(t * 16) * Math.exp(-3.56 * t));
    for (const d of dogs.dogs) {
      if (!d.root.visible || d.root.position.distanceToSquared(contact) > 175) continue;
      const jump = clamp((t - 0.132) / 0.46, 0, 1);
      const spring = Math.sin(Math.PI * jump);
      d.body.position.y += 0.238 * spring;
      const look = Math.sin(Math.PI * clamp(t / 1.12, 0, 1));
      const toBough = Math.atan2(contact.x - d.pos[0], contact.z - d.pos[1]);
      d.p.Snout.rotation.x -= 0.437 * look;
      d.p.Snout.rotation.y += clamp(turn(d.a, toBough), -0.74, 0.74) * look;
      d.p.ChestL.rotation.x -= 0.59 * spring;
      d.p.ChestR.rotation.x -= 0.56 * spring;
      if (t < 0.44) d.tail = 1.06;
    }
    spray.count = 0;
    for (const f of flakes) {
      const a = t - f.delay;
      if (a < 0 || a > f.fall + 0.34) continue;
      const b = Math.max(0, a - f.fall);
      const scale = f.size * (1 - smooth(f.fall - 0.27, f.fall + 0.34, a));
      const y = b ? f.floor + 1.78 * b - 5.3 * b * b : f.y + f.v * a - 0.5 * f.weight * a * a;
      pose.position.set(f.x + f.dx * a, Math.max(y, f.floor) + scale, f.z + f.dz * a);
      pose.rotation.set(a * f.dx * 3.5, a * f.dz * 4, a * 7);
      pose.scale.set(scale, scale * 0.81, scale * 1.08);
      pose.updateMatrix();
      spray.setMatrixAt(spray.count++, pose.matrix);
    }
    spray.visible = !!spray.count;
    spray.instanceMatrix.needsUpdate = true;
    mist.visible = t < 1.45;
    mist.material.opacity = 0.413 * (1 - smooth(0.057, 1.43, t));
    mist.material.size = 1.331 + 1.802 * t;
    for (let i = 0; i < dust.count; i++) {
      const f = flakes[i];
      dust.setXYZ(i, f.x + f.dx * 0.68 * t, f.y + 0.43 * t - 1.49 * t * t, f.z + f.dz * 0.68 * t);
    }
    dust.needsUpdate = true;
    if (!spray.count && t > 1.56) clear();
  }
  return { frame, shoot, clear };
}
