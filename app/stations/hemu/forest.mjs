import * as T from "three";
import { terrain, trunks } from "./valley.mjs";

// The close and medium trees use the same branch skeleton. Instance lists
// change only after a meaningful camera move, with hysteresis at the edges.
export function grove(root, kit, placements = trunks) {
  const layers = {};
  const pose = new T.Object3D();
  const rows = placements.map(([x, z, name, s, r, y = terrain(x, z) - 0.17], i) => {
    const birch = name === "birch";
    const tree = birch ? "Birch" : i % 2 ? "Spruce" : "Cedar";
    pose.position.set(x, y, z);
    pose.rotation.y = r;
    pose.scale.set(s * (1 + 0.082 * Math.cos(i * 18)), s, s * (1 + 0.09 * Math.sin(i * 7)));
    pose.updateMatrix();
    return {
      x,
      z,
      s,
      keys: [tree, tree + "Mid", birch ? "BirchMid" : "Fir"],
      matrix: pose.matrix.clone(),
      tier: 2,
    };
  });
  for (const id of new Set(rows.flatMap((a) => a.keys))) {
    const source = kit.parts[id].children.find((o) => o.isMesh);
    const batch = new T.InstancedMesh(source.geometry, source.material, rows.length);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.castShadow = id !== "Fir";
    batch.receiveShadow = true;
    batch.frustumCulled = false;
    batch.name = "HemuGrove_" + id;
    layers[id] = batch;
    root.add(batch);
  }
  const last = new T.Vector3(Infinity, 0, 0);
  const ahead = new T.Vector3(),
    dir = new T.Vector3();
  let power;
  function update(cam, low) {
    cam.getWorldDirection(dir);
    if (last.distanceToSquared(cam.position) < 0.49 && dir.dot(ahead) > 0.993 && power === low) return;
    last.copy(cam.position);
    ahead.copy(dir);
    power = low;
    for (const batch of Object.values(layers)) batch.count = 0;
    for (const row of rows) {
      row.batch = null;
      const dx = row.x - last.x,
        dz = row.z - last.z;
      const dist = Math.hypot(dx, dz);
      // Leave a broad guard band so trunks at the edge still cast shadows.
      if (dx * dir.x + dz * dir.z < -10 - dist * 0.48) continue;
      const rr = dist / (0.65 + row.s * 0.35);
      row.tier =
        rr < (low ? 9 : 17) + (row.tier === 0 ? 2 : 0)
          ? 0
          : rr < (low ? 26 : 39) + (row.tier === 1 ? 3 : 0)
            ? 1
            : 2;
      const batch = layers[row.keys[row.tier]];
      row.batch = batch;
      row.index = batch.count++;
      batch.setMatrixAt(row.index, row.matrix);
    }
    for (const batch of Object.values(layers)) {
      batch.visible = !!batch.count;
      batch.instanceMatrix.needsUpdate = true;
    }
  }
  // Test only the nearby crown under the pointer. Avoid raycasting a whole
  // InstancedMesh and avoid stale batch bounds after an LOD change.
  let proxy;
  const delta = new T.Vector3();
  function hit(pointer, player, distance = Infinity) {
    let result;
    for (const row of rows) {
      if (!row.batch || Math.hypot(row.x - player.x, row.z - player.z) > 14) continue;
      const y = row.matrix.elements[13];
      delta.set(row.x, y + row.s * 4, row.z);
      if (pointer.ray.distanceSqToPoint(delta) > 25 * row.s ** 2) continue;
      const batch = row.batch;
      proxy ??= new T.Mesh(batch.geometry, batch.material);
      proxy.geometry = batch.geometry;
      proxy.material = batch.material;
      proxy.matrixWorld.copy(row.matrix);
      const touch = pointer.intersectObject(proxy, false)[0];
      if (!touch || touch.distance >= distance || touch.point.y < y + row.s * 0.63) continue;
      const { point } = touch;
      if (point.distanceToSquared(player) > 16 ** 2) continue;
      distance = touch.distance;
      // Keep the root fixed. Only this tree flexes along the impact direction.
      const m = new T.Matrix4();
      const dx = pointer.ray.direction.x,
        dz = pointer.ray.direction.z;
      result = {
        point,
        bend(lean) {
          if (!row.batch) return;
          m.copy(row.matrix);
          m.elements[4] += dx * lean * row.s;
          m.elements[6] += dz * lean * row.s;
          row.batch.setMatrixAt(row.index, m);
          row.batch.instanceMatrix.needsUpdate = true;
        },
      };
    }
    return result;
  }
  return { update, hit };
}
