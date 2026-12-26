import * as T from "three";
import { mitten } from "./figures.mjs";
import { meshIn } from "./art.mjs";
import { clamp, ground, mix, smooth } from "./valley.mjs";

// A separate lens keeps close-up tools, the chase camera and saved photo
// compositions independent. The view models live in the same lit scene.
export function firstPerson(scene, kit, player, chase) {
  const eyes = new T.PerspectiveCamera(74, 1, 0.046, chase.far);
  const tools = new T.Group();
  scene.add(tools);
  const grip = [-1, 1].map(() => mitten(tools, kit, [0, 1, 0], 0, 0.6));
  const leather = new T.MeshLambertMaterial({ color: 0x542e20 });
  const reins = grip.map(() =>
    meshIn(tools, new T.CylinderGeometry(0.013, 0.013, 1, 7), leather, 0, 0, 0, false),
  );
  const point = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  let active = false;
  let grade = 0;
  function reset() {
    if (!active) grade = 0;
    active = false;
    tools.visible = false;
    player.body.visible = true;
  }
  reset();

  function activate(fov) {
    active = true;
    player.body.visible = false;
    // A little more vertical room in portrait keeps the hands in sight.
    const angle = Math.min(110, fov + 10 * (1 - smooth(0.44, 1, chase.aspect)));
    if (eyes.fov !== angle || eyes.aspect !== chase.aspect) {
      eyes.aspect = chase.aspect;
      eyes.fov = angle;
      eyes.updateProjectionMatrix();
    }
  }
  function hands(frame, driving = false) {
    tools.visible = true;
    tools.position.copy(frame.position);
    tools.quaternion.copy(frame.quaternion);
    for (const rein of reins) rein.visible = driving;
    for (const hand of grip) hand.visible = true;
  }
  // The cart faces +Z while skis and the camera face -Z. Mirror the thumb
  // and roll the glove so that its snowflake stays on the back of the hand.
  function poseHand(hand, side, x, y, z) {
    hand.scale.x = side * Math.sign(z) * 0.6;
    hand.quaternion.setFromUnitVectors(up, point.set(x, y, z).normalize());
    if (z > 0) hand.rotateY(Math.PI);
  }
  function roam(j, yaw, pitch, floor, dt, still) {
    activate(72);
    const ride = !!j.ride;
    const [x, z] = j.pos;
    const ahead = ground(x + 2.5 * Math.sin(yaw), z - 2.5 * Math.cos(yaw));
    // Follow the long uphill trail without pitching over every bridge lip.
    const incline = j.guided && z < -13 ? clamp(Math.atan2(ahead - floor, 2.5), -0.55, 0.6) : 0;
    grade = mix(grade, incline, 1 - Math.exp(-dt * 6));
    eyes.position.set(x, floor + (ride ? 2.99 : 1.59), z);
    eyes.rotation.set(clamp(grade - pitch - 0.082, -1.24, 1.1), -yaw, 0, "YXZ");
    if (ride) {
      player.group.visible = true;
      // Manual movement is relative to the gaze. The horse faces ahead
      // when backing up, and can be looked away from on a guided ride.
      if (!j.guided) player.group.rotation.y = Math.PI - yaw;
      if (!still) eyes.position.y += player.horse.position.y * 0.3;
    } else player.group.visible = false;
  }
  function ski(skis, run, turn, still, brake) {
    activate(76);
    const climb = run.phase === "climb";
    const push = climb ? Math.sin((run.brace / 0.34) * Math.PI) : 0;
    const tuck = smooth(0, 13, run.v) * (climb || still ? 0 : 1);
    eyes.position.set(0, 1.35 - 0.101 * tuck, 0.128);
    skis.localToWorld(eyes.position);
    // Look along the fall line. The boards cut harder across the slope
    // than the head does, so the next gate stays visible during a turn.
    eyes.rotation.set(skis.rotation.x - 0.216, skis.rotation.y + turn * 0.227, still ? 0 : -turn * 0.026, "YXZ");
    hands(skis);
    const reach = mix(0.226, 0.465, smooth(0.38, 1, eyes.aspect));
    for (const [i, hand] of grip.entries()) {
      const sign = i ? 1 : -1;
      poseHand(hand, sign, sign * 0.4, -0.62, 1);
      const plant = i ? push : 0;
      const edge = brake && run.phase === "ski" ? 1 : 0;
      hand.position.set(
        sign * (reach + edge * 0.029),
        0.827 - 0.078 * tuck + 0.081 * plant + sign * turn * 0.09 + edge * 0.093,
        -0.544 - 0.125 * plant - sign * turn * 0.042,
      );
    }
    return grip;
  }
  function drive(cart, orbit) {
    activate(74);
    eyes.position.set(0, 1.83, 0.034);
    cart.localToWorld(eyes.position);
    eyes.rotation.set(-0.115, cart.rotation.y + Math.PI + orbit, 0, "YXZ");
    hands(cart, true);
    // Keep the reins in the driver's hands even when looking sideways.
    const width = mix(0.204, 0.336, smooth(0.4, 1, eyes.aspect));
    for (const [i, hand] of grip.entries()) {
      const side = i ? -1 : 1;
      const rein = reins[i];
      const p = hand.position.set(side * width, 1.373, 0.688);
      point.set(side * 0.28, 1.79, 4.365);
      rein.position.lerpVectors(p, point, 0.5);
      point.sub(p);
      rein.scale.y = point.length();
      rein.quaternion.setFromUnitVectors(up, point.normalize());
      poseHand(hand, -side, side * 0.33, -0.52, -1);
    }
  }
  function throwHand(reach, lower, origin) {
    hands(eyes);
    const hand = grip[1];
    grip[0].visible = false;
    const spread = mix(0.18, 0.428, smooth(0.39, 1, eyes.aspect));
    hand.position.set(spread * (1 - 0.55 * reach), -0.412 + reach * 0.277 - lower, -0.797 - reach * 0.097);
    poseHand(hand, 1, 0.39, -0.56, 1);
    if (origin) {
      origin.copy(hand.position);
      origin.y += 0.096;
      origin.z -= 0.067;
      tools.localToWorld(origin);
    }
  }
  function fight(duck, remaining, still, ball) {
    // Fit the full 4.54 m opponent lane even on tall phone displays.
    activate(Math.max(66, T.MathUtils.radToDeg(2 * Math.atan(0.372 / chase.aspect)) - 10));
    const cover = smooth(0, 0.15, duck) * (1 - smooth(0.84, 0.99, duck));
    eyes.position.set(14, still ? 1.59 : 1.59 - cover * 0.955, 29);
    eyes.lookAt(22, 1.023, 29);
    const swing = smooth(0.22, 0.56, remaining);
    throwHand(swing, 0.25 * cover + 0.119 * Math.sin((remaining / 0.62) * Math.PI), ball);
  }
  return {
    reset,
    roam,
    ski,
    drive,
    fight,
    throwHand,
    get camera() {
      return active ? eyes : chase;
    },
  };
}
