import * as T from "three";
import { clamp } from "./district.mjs";

function sparkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "white"); g.addColorStop(.18, "#fff5bfa1");
  g.addColorStop(.53, "#ffaf571a"); g.addColorStop(1, "#ff802500");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}

export function illuminations(scene) {
  const count = 216;
  const positions = new T.BufferAttribute(new Float32Array(3 * count), 3);
  const colours = new T.BufferAttribute(new Float32Array(3 * count), 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colours);
  const points = new T.Points(geometry, new T.PointsMaterial({
    vertexColors: true, size: 2.16, map: sparkTexture(), transparent: true, fog: false,
    depthWrite: false, blending: T.AdditiveBlending,
  }));
  points.frustumCulled = false;
  scene.add(points);
  // Distant, slow blooms. Only used in the player's lantern portrait.
  const bursts = [[-19, 30, -40], [34, 24, -39], [-2, 43, -55]];
  return (time, enabled, still) => {
    points.visible = enabled;
    if (!enabled) return;
    for (let i = 0; i < count; i++) {
      const group = Math.floor(i / 72);
      const [x, y, z] = bursts[group];
      const age = still ? 1.34 : (time + group * 1.57) % 4.7;
      const spread = (1 - Math.exp(-age * 1.9)) * (group === 2 ? 10 : 13.8);
      const angle = i * 2.399963;
      const e = ((i % 72) / 71 - .5) * 1.92;
      const radius = Math.sqrt(1 - e * e) * spread;
      const k = clamp(age * 2, 0, 1) * (1 - clamp((age - 1.3) / 2.6, 0, 1));
      positions.setXYZ(i, x + radius * Math.sin(angle), y + e * spread - age * age * .874,
        z + radius * Math.cos(angle));
      colours.setXYZ(i, 1.62 * k, (group === 1 ? .42 : 1.12) * k, (group === 0 ? .29 : .63) * k);
    }
    positions.needsUpdate = colours.needsUpdate = true;
  };
}
