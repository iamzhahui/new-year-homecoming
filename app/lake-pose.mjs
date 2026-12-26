import {
  Box3,
  MathUtils,
  Quaternion,
  Vector3,
  PlaneGeometry,
  Float32BufferAttribute,
  InstancedMesh,
  MeshBasicMaterial,
  DynamicDrawUsage,
  Object3D,
} from "three";

const down = new Vector3(0, -1, 0);
const delta = new Vector3(),
  axis = new Vector3(),
  fore = new Vector3(),
  upper = new Vector3();
const inverse = new Quaternion();
const ease = MathUtils.smoothstep;

// Each clone shares its garment buffers. Three additive shape keys follow
// the leading shin, the trailing shin and the sideways step independently.
// The same deltas move the embroidered hem and its narrow trim.
function hemMotion(body, name) {
  const child = name === "Child",
    dancer = name === "Dancer";
  const wide = child ? 0.85 : 1,
    tall = child ? 0.68 : 1;
  const panels = (body.children ?? []).filter((part) => part.isMesh && name !== "ZhengPlayer");
  for (const panel of panels) {
    const g = panel.geometry;
    if (!g.morphAttributes.position) {
      const p = g.attributes.position;
      const keys = [[], [], []];
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / wide,
          z = p.getZ(i) / wide,
          y = p.getY(i) / tall;
        const weight = 1 - ease(y, dancer ? 0.09 : 0.217, 0.697);
        const lip = weight * wide * (dancer ? 0.181 : 0.142);
        const front = ease(z, 0.001, 0.156),
          back = ease(-z, 0.001, 0.156);
        const side = ease(Math.abs(x), 0.08, 0.259);
        keys[0].push(0, 0.027 * weight * front, lip * front);
        keys[1].push(0, 0.021 * weight * back, -lip * back);
        keys[2].push(0.097 * weight * side * Math.sign(x), 0.028 * side * weight, 0);
      }
      g.morphTargetsRelative = true;
      g.morphAttributes.position = keys.map((k) => new Float32BufferAttribute(k, 3));
    }
    panel.updateMorphTargets();
  }
  return (legs, knees) => {
    let front = 0,
      back = 0,
      side = 0;
    for (let j = 0; j < 2; j++) {
      const hip = legs[j].rotation.x;
      const reach = -(0.59 * Math.sin(hip) + 0.41 * Math.sin(hip + knees[j].rotation.x));
      front = Math.max(front, reach);
      back = Math.max(back, -reach);
      side = Math.max(side, Math.abs(legs[j].rotation.z));
    }
    for (const part of panels) {
      const weights = part.morphTargetInfluences;
      weights[0] = ease(front, 0.025, 0.386);
      weights[1] = ease(back, 0.025, 0.386);
      weights[2] = ease(side, 0, 0.22);
    }
  };
}

// All targets are in torso space relative to the shoulder. Aim the elbow
// outwards and down, then solve the wrist after removing the shoulder rotation.
export function rig(body, name) {
  const part = (suffix) => body.getObjectByName(name + suffix);
  const arms = ["L", "R"].map((side, i) => {
    const arm = part("Arm" + side),
      elbow = part("Elbow" + side),
      hand = part("Hand" + side);
    const a = elbow.position.length(),
      b = hand.position.length() + (name === "ZhengPlayer" ? 0 : a * 0.166);
    const sign = i * 2 - 1;
    function reach(x, y, z, pole = 1) {
      delta.set(x, y, z);
      const d = MathUtils.clamp(delta.length(), Math.abs(a - b) + 0.004, a + b - 0.0001);
      delta.normalize();
      axis.set(sign * pole, -1, -0.12);
      axis.addScaledVector(delta, -axis.dot(delta)).normalize();
      const along = (d * d + a * a - b * b) / (2 * d);
      upper
        .copy(delta)
        .multiplyScalar(along)
        .addScaledVector(axis, Math.sqrt(Math.max(0, a * a - along * along)));
      fore.copy(delta).multiplyScalar(d).sub(upper);
      arm.quaternion.setFromUnitVectors(down, upper.normalize());
      inverse.copy(arm.quaternion).invert();
      elbow.quaternion.setFromUnitVectors(down, fore.normalize()).premultiply(inverse);
    }
    return { arm, elbow, hand, sign, reach };
  });
  return {
    arms,
    hem: hemMotion(body, name),
    torso: part("Torso"),
    head: part("Head"),
    prop: part("Prop"),
  };
}

// Lowest contact on the two ellipsoids in lake-kit.py, in the body's local frame.
// A stationary support foot must stay on the grass when the other knee lifts.
const foot = new Vector3(),
  up = new Vector3();
export function groundFeet(legs, knees, scale = 1, child = false) {
  const w = child ? 0.85 : 1,
    h = child ? 0.68 : 1;
  let low = Infinity;
  for (let j = 0; j < 2; j++) {
    const leg = legs[j],
      knee = knees[j];
    inverse.copy(leg.quaternion).multiply(knee.quaternion).invert();
    up.set(0, 1, 0).applyQuaternion(inverse);
    foot.copy(knee.position).applyQuaternion(leg.quaternion).add(leg.position);
    const x = up.x * w,
      y = up.y * h,
      z = up.z * w,
      base = foot.y + (j ? 1 : -1) * 0.002 * x;
    const sole = base - 0.361 * y + 0.057 * z - Math.hypot(0.081 * x, 0.019 * y, 0.144 * z);
    const upper = base - 0.317 * y + 0.051 * z - Math.hypot(0.079 * x, 0.058 * y, 0.14 * z);
    low = Math.min(low, sole, upper);
  }
  return -low * scale;
}

export function courtesy(pose, remaining, stride, still) {
  const t = 3.9 - remaining;
  const clasp = remaining ? (still ? 1 : ease(t, 0, 0.64) * ease(remaining, 0.42, 1.26)) : 0;
  const bow = remaining ? (still ? 0.48 : ease(t, 0.49, 1.22) * (1 - ease(t, 1.64, 2.42))) : 0;
  const { torso, head, prop, arms } = pose;
  torso.rotation.x = bow * 0.294;
  head.rotation.x = bow * 0.12;
  if (prop) prop.visible = clasp < 0.035;
  for (const { arm, elbow, hand, sign: s, reach } of arms) {
    const k = Math.abs(arm.position.x) / 0.184;
    const h = Math.abs(elbow.position.y) / 0.28;
    if (!clasp) {
      arm.rotation.set(s * stride * 0.29, 0.02 * s, s * 0.08);
      elbow.rotation.set(-0.18, 0, -s * 0.056);
      hand.rotation.set(0, 0, 0);
      continue;
    }
    // One hand cups the other, held a little below the chin. The hands
    // advance together with the bow, then withdraw before the arms unfold.
    const rise = ease(clasp, 0, 0.86);
    reach(
      -s * 0.187 * k * clasp,
      h * (-0.552 + 0.478 * rise + 0.052 * bow),
      h * (0.088 + clasp * (0.253 + s * 0.037) + 0.078 * bow),
      0.46 + 0.42 * clasp,
    );
    hand.rotation.set(-0.11 * clasp, s * 0.54 * clasp, -s * 0.31 * clasp);
  }
}

// The ears must not become the support for the entire kitten while it rolls.
// Tuck the chin and lay a cheek down. Only the active pet needs a vertex-accurate
// contact check; the rigid walking pose has its pivot at the pads.
export function kittenPose(model, name) {
  const part = (s) => model.getObjectByName(name + s);
  const head = part("Head"),
    tail = part("Tail");
  const eyes = [part("EyeL"), part("EyeR")];
  const paws = ["LF", "RF", "LB", "RB"].map((p) => part("Paw" + p));
  const base = head.position.y,
    support = new Box3();
  return (roll, time, phase, floor, still) => {
    const wiggle = still ? 0 : Math.sin(time * 6);
    model.rotation.z = roll * (2.69 + 0.12 * wiggle);
    head.position.y = base - 0.157 * roll;
    head.rotation.set(roll * 0.17, 0.23 * wiggle * roll, -1.33 * roll);
    for (const eye of eyes) eye.scale.y = 1 - roll * (0.79 + 0.1 * wiggle);
    tail.rotation.y = still ? 0.5 : Math.sin(phase * (roll ? 9 : 3)) * 0.68;
    tail.rotation.x = -1.2 * roll;
    paws.forEach((paw, j) => {
      const wave = still ? 0 : Math.sin(time * 10 + j * Math.PI);
      paw.rotation.x = roll * ((j < 2 ? 0.78 : -0.51) + 0.37 * wave);
      paw.rotation.z = (j % 2 ? 1 : -1) * roll * 0.29;
    });
    model.position.y = 0;
    const lift = roll ? -support.setFromObject(model, true).min.y + 0.003 : 0.003;
    model.position.y = floor + lift;
  };
}

export function playStrings(pose, a) {
  const lean = 0.084 + 0.034 * Math.sin(a * 1.93),
    cs = Math.cos(lean),
    sn = Math.sin(lean);
  pose.torso.rotation.x = lean;
  pose.head.rotation.set(0.19 + 0.041 * Math.cos(a * 2.5), -0.13 + 0.086 * Math.sin(a), 0.024);
  // Place each fingertip on its own side of the diagonal movable bridges.
  // The right wrist plucks away, the left presses and releases the string.
  for (const { arm, elbow, reach, hand, sign } of pose.arms) {
    const pluck = sign < 0,
      beat = pluck ? a * 13.1 + 0.63 * Math.sin(a * 9.1) : a * 5.34;
    const lift = pluck ? 0.022 * (1 + Math.sin(beat)) : 0.009 * (1 + Math.cos(beat));
    const x = sign * (0.335 + 0.052 * Math.cos(beat * 0.26)),
      z = 0.069 * Math.sin(a * 1.52 + sign);
    const bridge = (-z * 0.046) / 0.018;
    const surface = 0.778 * (0.965 - (0.052 * Math.abs(x - bridge)) / (0.81 - bridge * sign));
    const curl = 0.49 + 0.144 * Math.cos(beat);
    const y = surface + 0.005 + 0.105 * Math.cos(curl) + lift - 0.628;
    const depth = z + 0.43 - 0.105 * Math.sin(curl);
    reach(x - arm.position.x, y * cs + depth * sn - arm.position.y, depth * cs - y * sn, 0.91);
    inverse.copy(arm.quaternion).multiply(elbow.quaternion).invert();
    hand.rotation.set(-lean - curl, sign * 0.15, sign * 0.07);
    hand.quaternion.premultiply(inverse);
  }
}

// Soft contact occlusion survives sunset and the low-detail shadow setting.
// One dynamic batch for the entire promenade, with no per-actor textures.
export function contactShadows(scene) {
  const g = new PlaneGeometry(1, 1, 12, 12).rotateX(-Math.PI / 2);
  const v = g.attributes.position,
    rgba = [];
  for (let i = 0; i < v.count; i++) {
    const r = 2 * Math.hypot(v.getX(i), v.getZ(i));
    rgba.push(1, 1, 1, Math.max(0, 1 - r * r) ** 3);
  }
  g.setAttribute("color", new Float32BufferAttribute(rgba, 4));
  const material = new MeshBasicMaterial({
    color: 0x24180f,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const marks = new InstancedMesh(g, material, 160);
  marks.name = "Ground contacts";
  marks.frustumCulled = false;
  marks.instanceMatrix.setUsage(DynamicDrawUsage);
  const obj = new Object3D();
  scene.add(marks);
  const put = (body, y, width = 0.97, length = 0.69, tilt = 0, roll = 0) => {
    obj.position.copy(body.position);
    obj.position.y = y + 0.011;
    obj.rotation.set(tilt, body.rotation.y, roll, "XZY");
    obj.scale.set(width, 1, length);
    obj.updateMatrix();
    marks.setMatrixAt(marks.count++, obj.matrix);
  };
  return {
    put,
    begin() {
      marks.count = 0;
    },
    end() {
      marks.visible = marks.count > 0;
      marks.instanceMatrix.needsUpdate = true;
    },
  };
}
