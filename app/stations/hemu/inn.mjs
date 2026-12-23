import * as T from "three";
import { meshIn, staticArt, texture } from "./art.mjs";
import { glows } from "./weather.mjs";
import { paintRibbon } from "./ribbon.mjs";

const views = {
  entry: [
    [0, 1.94, 2.94],
    [0, 1.32, -1.2],
  ],
  tea: [
    [0, 1.94, 1.97],
    [0, 0.93, -0.7],
  ],
  mittens: [
    [-1.44, 1.66, 0.67],
    [-2.42, 1.29, -2.02],
  ],
  loom: [
    [1.55, 1.65, 0.41],
    [2.76, 1.19, -2.07],
  ],
};
// The only kit instance with a visible interior. The door is behind the camera.
export function inn(kit) {
  const room = new T.Group();
  const shell = kit.parts.Hearth.clone();
  room.add(shell);
  const fill = new T.AmbientLight(0xfce4be, 0.77);
  const stove = new T.PointLight(0xff9a47, 8.4, 6, 1.48);
  const pendant = new T.PointLight(0xffc97e, 11, 7, 1.74);
  stove.position.set(-2.45, 1.22, -1.51);
  pendant.position.set(0.13, 2.92, -0.68);
  room.add(stove, pendant, fill);
  const kitArt = staticArt(room, kit);
  const light = glows(
    room,
    [
      [-2.45, 0.78, -1.8],
      [-2.43, 0.65, -1.8],
    ],
    2.33,
    0xff7d23,
  );
  const dark = 0x563628;
  kitArt.rail(dark, [-3.42, 1.84, -1.63], [-1.57, 1.84, -1.63], 0.041);
  for (const x of [-3.38, -1.62]) kitArt.rail(dark, [x, 1.84, -2.69], [x, 1.84, -1.64], 0.032);
  for (const x of [-3.12, -1.86]) {
    kitArt.rail(0xffd69e, [x, 1.81, -1.63], [x, 1.687, -1.63], 0.012);
    kitArt.shape("sphere", 0xaf2e22, x, 1.542, -1.63, 0.128, 0.225, 0.072);
    kitArt.shape("sphere", 0xbc392e, x + 0.121, 1.57, -1.63, 0.061, 0.105, 0.051);
    kitArt.shape("box", 0xffe1ab, x, 1.699, -1.63, 0.247, 0.149, 0.119);
  }
  kitArt.place("Silk", 0, -0.78, 0, 0.82, 2.787);
  kitArt.finish();
  const fabric = texture(864, 252, () => {});
  const hanging = meshIn(
    room,
    new T.PlaneGeometry(3.18, 0.929),
    new T.MeshBasicMaterial({ map: fabric, transparent: true, alphaTest: 0.4 }),
    0,
    2.07,
    -3.359,
    false,
  );
  const steam = glows(
    room,
    [
      [-0.52, 1.17, -0.405],
      [0.52, 1.17, -0.405],
    ],
    0.59,
    0xfff1dd,
  );
  const pos = new T.Vector3(),
    look = new T.Vector3(),
    goal = new T.Vector3();
  let previous = null,
    decor = "";
  function update(cam, dt, t, settings) {
    const { view = "entry", gift } = settings;
    if (decor !== JSON.stringify(gift)) {
      decor = JSON.stringify(gift);
      hanging.visible = !!gift;
      if (gift) {
        paintRibbon(fabric.image.getContext("2d"), gift);
        fabric.needsUpdate = true;
      }
    }
    const [eye, target] = views[view] || views.entry;
    const rate = previous ? 1 - Math.exp(-dt * 8) : 1;
    const wide = cam.aspect < 1 && view === "entry";
    pos.lerp(goal.fromArray(wide ? [0, 1.98, 3.096] : eye), rate);
    look.lerp(goal.fromArray(target), rate);
    previous = view;
    cam.position.copy(pos);
    cam.lookAt(look);
    const flicker = Math.sin(t * 8.39) * 0.07 + 0.061 * Math.cos(t * 5.7);
    stove.intensity = 8 + flicker * 8;
    light.opacity = 0.4 + flicker;
    steam.opacity = 0.18 + 0.086 * Math.sin(t * 2.36);
  }
  return {
    room,
    update,
    reset() {
      previous = null;
    },
  };
}
