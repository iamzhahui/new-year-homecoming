import * as T from "three";
import { dist, lotusBank, shoals } from "./lake-route.mjs";

// Instances share Blender buffers and materials. All other props keep their own
// transforms, e.g. articulated walkers, movable boats and the tea service.
const bands = {
  BridgeSnow: [68, 0, 13],
  MoonGate: [100, 0, 11],
  TeaRow: [16, 39, 4],
  TeaBasket: [29, 0, 2],
  Reeds: [23, 73, 3],
  Willow: [24, 120, 8],
  Plum: [25, 126, 9],
  Beacon: [34, 137, 4],
  Pagoda: [71, 520, 48],
  Pavilion: [57, 260, 8],
  FestivalSpan: [29, 117, 7],
  StoneBridge: [44, 256, 15],
  Dock: [128, 0, 7],
  MoonStupa: [160, 0, 4],
  CrossPavilion: [225, 0, 8],
  LakeRock0: [58, 0, 4],
  LakeRock1: [58, 0, 4],
  BellHall: [64, 245, 17],
};
export function library(scene, kit, low) {
  const groups = new Map(),
    beacons = [];
  const add = (name, [x, z], y = 0.78, angle = 0, k = 1) => {
    if (!bands[name]) {
      const obj = kit.getObjectByName(name).clone();
      obj.position.set(x, y, z);
      obj.rotation.y = angle;
      obj.scale.setScalar(k);
      scene.add(obj);
      return obj;
    }
    if (!groups.has(name)) groups.set(name, []);
    const position = new T.Vector3(x, y, z);
    // Keep the trunk base on its pad, vary crown width separately from height.
    const tree = name === "Willow" || name === "Plum";
    const width = tree ? 1 + 0.108 * Math.sin(x * 3.63 + z) : 1;
    const depth = tree ? 1 + 0.124 * Math.cos(x + z * 1.71) : 1;
    const matrix = new T.Matrix4()
      .makeRotationY(angle)
      .scale(new T.Vector3(k * width, k, k * depth))
      .setPosition(position);
    const prop = { matrix, position };
    groups.get(name).push(prop);
    if (name === "Beacon") beacons.push(prop);
    return prop;
  };
  kit.updateMatrixWorld(true);
  function prepare() {
    // Reserve the lamp envelope first, also at the seams between garden generators.
    const occupied = [
      ...beacons,
      ...(groups.get("FestivalSpan") || []),
      ...(groups.get("Pavilion") || []),
    ];
    for (const kind of ["Plum", "Willow"]) {
      if (!groups.has(kind)) continue;
      groups.set(
        kind,
        groups.get(kind).filter((tree) => {
          const p = [tree.position.x, tree.position.z];
          if (dist(p, lotusBank) < 5.5 || dist(p, shoals[1]) < 8.5) return false;
          if (
            (groups.get("Pavilion") || []).some(
              (hall) => hall.position.distanceTo(tree.position) < 7.25,
            )
          )
            return false;
          if (occupied.some((other) => other.position.distanceTo(tree.position) < 4.8))
            return false;
          occupied.push(tree);
          return true;
        }),
      );
    }
    const layers = [];
    for (const [name, items] of groups) {
      const [near, far, radius] = bands[name];
      const threshold = low && far && name !== "Pagoda" ? near * 0.77 : near;
      for (const distant of far ? [false, true] : [false]) {
        const model = kit.getObjectByName(name + (distant ? "Far" : ""));
        model.traverse((part) => {
          if (!part.isMesh) return;
          const batch = new T.InstancedMesh(part.geometry, part.material, items.length);
          batch.name = model.name + " / " + part.material.name;
          batch.frustumCulled = false;
          batch.castShadow = !distant && part.castShadow;
          batch.receiveShadow = !distant;
          batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
          const instances = items.map((o) => ({
            world: o.position,
            transform: new T.Matrix4().multiplyMatrices(o.matrix, part.matrixWorld),
          }));
          layers.push({
            instances,
            batch,
            radius,
            name,
            ordering: [],
            min: distant ? threshold : 0,
            max: distant ? far : threshold,
          });
          scene.add(batch);
        });
      }
    }
    const frustum = new T.Frustum(),
      pv = new T.Matrix4(),
      sphere = new T.Sphere();
    const prior = new T.Matrix4();
    return (cam) => {
      cam.updateMatrixWorld();
      pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      if (prior.equals(pv)) return;
      prior.copy(pv);
      frustum.setFromProjectionMatrix(pv);
      for (const { instances, batch, radius, min, max, name, ordering } of layers) {
        let count = 0,
          dirty = false;
        for (const { world, transform } of instances) {
          const d =
            world.distanceTo(cam.position) *
            ((name === "Pagoda" || name === "BellHall") && cam.fov < 40 ? 0.29 : 1);
          if (d < min || d >= max) continue;
          // Extra margin for reflected geometry and objects casting nearby shadows.
          sphere.center.copy(world);
          sphere.radius = radius * 1.5 + 4;
          if (d > 16 && !frustum.intersectsSphere(sphere)) continue;
          if (ordering[count] !== transform) {
            ordering[count] = transform;
            batch.setMatrixAt(count, transform);
            dirty = true;
          }
          count++;
        }
        batch.count = count;
        batch.visible = count > 0;
        if (dirty) batch.instanceMatrix.needsUpdate = true;
      }
    };
  }
  return { add, prepare, beacons };
}
