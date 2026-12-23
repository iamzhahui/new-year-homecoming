import * as T from "three";

// A single point cloud per shell. History samples follow the same drag/gravity
// curve as their head, with delayed ignition of a smaller gold centre.
export function fireworks(scene, compact, halo) {
  const n = compact ? 108 : 212,
    tail = compact ? 6 : 10;
  const shells = Array.from({ length: 3 }, () => {
    const geometry = new T.BufferGeometry();
    const coords = new T.BufferAttribute(new Float32Array(n * tail * 3), 3);
    const rgb = new T.BufferAttribute(new Float32Array(n * tail * 3), 3);
    geometry.setAttribute("position", coords);
    geometry.setAttribute("color", rgb);
    const cloud = new T.Points(
      geometry,
      new T.PointsMaterial({
        map: halo,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        size: 2.65,
        blending: T.AdditiveBlending,
        fog: false,
      }),
    );
    cloud.frustumCulled = false;
    scene.add(cloud);
    return { cloud, coords, rgb, burst: -1 };
  });
  const colors = [0xff614f, 0xffcb60, 0x73eaff, 0xff94ec, 0x9cff94].map((c) => new T.Color(c));
  const gold = new T.Color(0xffc576);
  return (time, night, finale, boom) => {
    shells.forEach((s, i) => {
      const { cloud, coords, rgb } = s;
      const cycle = finale ? 4.2 : 9;
      const t = time + (i * cycle) / 3,
        k = Math.floor(t / cycle),
        age = t % cycle;
      cloud.visible = (night || finale) && age < 4;
      if (!cloud.visible) return;
      const a = finale ? i * 2.09 : k * 2.43 + i * 2.09;
      const h = 57 + 11 * i + 5 * Math.sin(k);
      cloud.position.set(51 * Math.cos(a), h, 46 * Math.sin(a));
      if (age > 1 && s.burst !== k) {
        s.burst = k;
        if (age < 1.23) boom();
      }
      const launch = age < 1;
      cloud.geometry.setDrawRange(0, launch ? tail * 3 : n * tail);
      const color = colors[(k + i) % colors.length];
      for (let j = 0; j < (launch ? 3 : n); j++) {
        const v = (2 * j) / n - 1,
          ring = (k + i) % 3 === 1 && j % 5 !== 0;
        const inclination = ring ? 0.32 * Math.sin(j * 2.4) : v;
        const r = Math.sqrt(1 - inclination ** 2),
          theta = j * 2.39996;
        const d = (j % 5 === 0 ? 13 : 26) * (1 + 0.09 * Math.cos(15 * j));
        const c = j % 5 === 0 || launch ? gold : color;
        for (let w = 0; w < tail; w++) {
          const b = j * tail + w,
            u = w / tail;
          const f = age - 1 - u * (launch ? 0.24 : 0.37) - (j % 5 === 0 ? 0.21 : 0);
          const reach = d * (1 - Math.exp(-1.47 * f));
          if (launch)
            coords.setXYZ(b, (age - 1) * 4 + j * 0.06, h * (1 - (1 - age + u * 0.24) ** 2) - h, 0);
          else
            coords.setXYZ(
              b,
              reach * r * Math.sin(theta),
              reach * inclination - 3.41 * f * f,
              reach * r * Math.cos(theta),
            );
          const bright = launch
            ? 1
            : f < 0
              ? 0
              : Math.max(0, 1 - (f / 2.82) ** 2) * (0.84 + 0.16 * Math.sin(19 * f + j));
          const light = bright * (1 - u) ** 2;
          rgb.setXYZ(b, c.r * light, c.g * light, c.b * light);
        }
      }
      coords.needsUpdate = rgb.needsUpdate = true;
    });
  };
}
