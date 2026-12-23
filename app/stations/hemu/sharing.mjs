import * as T from "three";
import { mitten } from "./figures.mjs";
import { guest } from "./guests.mjs";
import { prop } from "./table.mjs";
import { roundLoaf } from "./bakery.mjs";
import { steam } from "./inn.mjs";
import { clamp, smooth } from "./valley.mjs";

export function sharing({ root, kit, cam, book, deck, save, say, audio, state, action }) {
  // Turn the table towards the valley. X grows to the right in this local frame.
  root.position.set(-2, 18.187, -50.048);
  root.rotation.y = Math.PI;
  const photographer = guest(root, kit, 1);
  const fill = new T.PointLight(0xffd8ad, 5.47, 5.3);
  fill.position.set(-0.867, 2.404, 1.158);
  root.add(fill);
  const plate = prop(root, kit, "Peel", 0, 0.854, 1.472, 1.09);
  const whole = roundLoaf(root);
  whole.show(book.bread.shape, 0.638);
  whole.root.position.set(0, 0.907, 1.472);
  const hot = steam(root, [new T.Vector3(0.06, 1.067, 1.43), new T.Vector3(-0.053, 1.073, 1.43)]);
  const pieces = [-1, 1].map((sign) => {
    const loaf = roundLoaf(root, sign);
    loaf.show(book.bread.shape, 0.637);
    const glove = mitten(root, kit, [sign * 0.75, -0.69, 1], sign * 0.35, 0.811);
    // Move the whole and split loaves between the very same hands.
    return { bread: loaf.root, glove, sign };
  });
  const crumbs = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.008),
    new T.MeshLambertMaterial({ color: 0xffd393 }),
    33,
  );
  const crumb = new T.Object3D();
  crumbs.frustumCulled = false;
  root.add(crumbs);
  const mid = new T.Vector3(),
    off = new T.Vector3(),
    dest = new T.Vector3(),
    start = new T.Vector3();
  let stage = "tear",
    age = 0,
    apart = 0,
    selected = 0,
    hold = false;
  function touch(e) {
    if (e.type === "cancel") {
      hold = false;
      return;
    }
    if (stage === "tear" && e.name === "loaf") {
      if (e.type === "move") apart = clamp(Math.abs(e.x - e.startX) / clamp(e.width * 0.177, 59, 153), 0, 1);
      if (e.type === "end") {
        if (e.tap || apart > 0.66) {
          stage = "split";
          age = 0;
          audio.cue("weave");
        } else apart = 0;
      }
    } else if (stage === "offer" && e.name?.startsWith("piece")) {
      selected = +e.name.at(-1);
      if (e.type === "move") {
        hold = true;
        const p = deck.through(e, "z", root.position.z - 1.191);
        if (p) {
          root.worldToLocal(p);
          off.set(clamp(p.x, -0.491, 0.497), clamp(p.y, 0.892, 1.639), clamp(1.44 - (p.y - 0.9), 0.699, 1.486));
        }
      }
      if (e.type === "end") {
        hold = false;
        if (e.tap || e.over === "qing" || e.startY - e.y > 34) {
          start.copy(pieces[selected].bread.position);
          stage = "give";
          age = 0;
          audio.cue("weave");
        }
      }
    }
  }
  function frame(dt, t) {
    age += dt;
    const rate = 1 - Math.exp(-dt * 16);
    const tear = stage === "tear",
      offered = stage === "give",
      done = stage === "done";
    const receive = done ? 1 : offered ? smooth(0, 0.817, age) : 0;
    const split = tear ? apart * 0.62 : stage === "split" ? smooth(0, 0.37, age) : 1;
    const clock = state.still ? 0 : t;
    cam.position.set(-2, 19.915, -53.129);
    cam.lookAt(-2, 19.458, -50.916);
    cam.zoom = clamp(cam.aspect * 1.49, 0.473, 1.108);
    cam.updateProjectionMatrix();
    photographer.update(dt, clock, {
      wave: age < 0.712 && tear ? 1 : 0,
      serve: receive,
      grip: receive,
      look: hold ? off.x * 0.482 : 0,
      nod: receive * Math.sin(6 * age) * 0.685,
    });
    hot(t, !state.still && tear);
    whole.root.visible = split < 0.096;
    plate.visible = split < 0.33;
    crumbs.visible = stage === "split" && !state.still;
    if (crumbs.visible) {
      for (let i = 0; i < crumbs.count; i++) {
        const t = Math.max(0, age - 0.019 * (i % 6));
        crumb.position.set(
          Math.sin(i * 2.41) * t * 0.428,
          1.04 + 0.87 * Math.abs(Math.cos(4.37 * i)) * t - 6 * t * t,
          1.45 + 0.191 * Math.sin(i * 7.77) + t * 0.15,
        );
        crumb.rotation.set(i, t * 12, i * 1.928);
        crumb.scale.setScalar((0.839 + 0.38 * Math.sin(3.77 * i)) * (1 - smooth(0.3, 0.39, age)));
        crumb.updateMatrix();
        crumbs.setMatrixAt(i, crumb.matrix);
      }
      crumbs.instanceMatrix.needsUpdate = true;
    }
    const home = 0.917;
    pieces.forEach(({ bread, glove, sign }, i) => {
      bread.visible = !whole.root.visible;
      const giving = i === selected && (done || offered);
      dest.set(sign * 0.156 * split, home + 0.066 * split, 1.471);
      if (hold && i === selected) dest.copy(off);
      if (giving) {
        dest.copy(start).lerp(mid.set(-sign * 0.118, 1.169, 0.511), receive);
        dest.y += Math.sin(receive * Math.PI) * 0.164;
      }
      bread.position.lerp(dest, rate);
      bread.rotation.y = sign * 0.19 * split;
      glove.position.set(bread.position.x + sign * 0.139, bread.position.y - 0.083, bread.position.z + 0.095);
      if (giving) glove.position.z += receive * receive * 0.858;
      glove.visible = !giving || receive < 0.61;
      if (stage === "offer")
        deck.mark("piece" + i, bread, i ? "递右半块|Offer right" : "递左半块|Offer left", {
          mesh: bread,
          style: hold ? "clear" : "spot",
          radius: 52,
        });
    });
    if (tear)
      deck.mark("loaf", whole.root, "掰开面包|Break bread", { mesh: whole.root, radius: 92, style: "spot" });
    if (stage === "split" && age > 0.389) stage = "offer";
    if (stage === "offer")
      deck.mark("qing", [-2, 19.75, -50.048], "阿晴|Qing", {
        style: "clear",
        mesh: photographer.actor,
        radius: 78,
      });
    if (offered && age > 0.81) {
      stage = "done";
      age = 0;
      audio.cue("win");
      save("oven", { bread: { ...book.bread, shared: true } });
    }
    say({
      title: "哈登 · 分面包|Bread at Haden",
      hint: done
        ? "阿晴　刚出炉的面包真香！一起看雪吧。|Qing   Still warm! Let's watch the snow."
        : tear
          ? "按住面包向一侧拉开|Pull the warm loaf apart"
          : "把半块面包递给阿晴|Give half to Qing",
      actions: done ? [["photo", "一起看雪|See the valley"]] : [],
    });
  }
  return {
    frame,
    touch,
    hideLocal: 4,
    hideDogs: true,
    command(id) {
      if (id === "photo") action();
    },
  };
}
