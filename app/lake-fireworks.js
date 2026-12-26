import * as T from "three";

// Keep a fixed launch line across the lake for the entire show. From a
// skiff close to the centre, a ring around the origin can be behind us.
export function displayView([x, z], aspect) {
  const d = Math.hypot(x, z);
  const dx = d > 0.1 ? -x / d : 0,
    dz = d > 0.1 ? -z / d : -1;
  const length = Math.max(88, d);
  const center = [x + dx * length, z + dz * length];
  const width = Math.min(23, aspect * length * 0.184);
  return {
    center,
    tilt: Math.atan2(48, length),
    dx,
    dz,
    width,
    spread: Math.min(1, (aspect * length) / 56),
  };
}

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
  let palette,
    colors = [0xff614f, 0xffcb60, 0x73eaff, 0xff94ec, 0x9cff94].map((c) => new T.Color(c));
  const gold = new T.Color(0xffc576);
  return (time, night, finale, boom, display, eye, elapsed) => {
    if (display && palette !== display.id) {
      colors = display.colors.map((c) => new T.Color(c));
      palette = display.id;
    }
    const rings = palette === "jade",
      flower = palette === "peach" || palette === "plum";
    const angle = finale ? Math.atan2(-finale.dz, -finale.dx) : Math.atan2(eye.z, eye.x);
    const sn = Math.sin(angle),
      cs = Math.cos(angle);
    shells.forEach((s, i) => {
      const { cloud, coords, rgb } = s;
      const cycle = finale ? 4.2 : 9;
      const t = finale ? elapsed - (i * cycle) / 3 : time + (i * cycle) / 3,
        k = Math.floor(t / cycle),
        age = t % cycle;
      cloud.visible = !!(night || finale) && age >= 0 && age < 4;
      if (!cloud.visible) return;
      const a = k * 2.43 + i * 2.09;
      const h = finale ? 56 + 6 * Math.sin(k + i * 2.1) : 57 + 11 * i + 5 * Math.sin(k);
      if (finale) {
        const side = finale.width * [0, -1, 1][i];
        cloud.position.set(
          finale.center[0] + finale.dz * side,
          h,
          finale.center[1] - finale.dx * side,
        );
      } else cloud.position.set(51 * Math.cos(a), h, 46 * Math.sin(a));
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
        // A peach blossom has five rounded, notched petals. Alternate
        // the two whorls of the double winter plum by half a petal.
        const bloom = 0.5 + 0.5 * Math.cos(5 * theta);
        const size =
          palette === "peach"
            ? 0.46 + 0.56 * bloom ** 0.305 - 0.079 * bloom ** 14
            : palette === "plum"
              ? j % 2
                ? 0.49 + 0.51 * bloom ** 0.39
                : 0.36 + 0.38 * (1 - bloom) ** 0.39
              : rings
                ? 0.86 + 0.085 * (j % 3)
                : 1;
        const d =
          (j % 5 === 0 ? 13 : 26) *
          (finale?.spread ?? 1) *
          size *
          (1 + (flower || rings ? 0.029 : 0.09) * Math.cos(15 * j));
        const dx = flower || rings ? -sn * Math.sin(theta) + 0.09 * cs * v : r * Math.sin(theta);
        const dy = flower || rings ? Math.cos(theta) : inclination;
        const dz = flower || rings ? cs * Math.sin(theta) + 0.09 * sn * v : r * Math.cos(theta);
        const c = j % 5 === 0 || launch ? gold : color;
        for (let w = 0; w < tail; w++) {
          const b = j * tail + w,
            u = w / tail;
          const f = age - 1 - u * (launch ? 0.24 : 0.37) - (j % 5 === 0 ? 0.21 : 0);
          const reach = d * (1 - Math.exp(-1.47 * f));
          if (launch)
            coords.setXYZ(b, (age - 1) * 4 + j * 0.06, h * (1 - (1 - age + u * 0.24) ** 2) - h, 0);
          else coords.setXYZ(b, reach * dx, reach * dy - 3.41 * f * f, reach * dz);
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
