import { makePiste } from "./piste.mjs";
import { dispose } from "./art.mjs";
import { startRun, launch, push, recover, advanceRun, runResult } from "./course.mjs";

export function loadSession({ scene, kit, low, cam, player, audio }, id, assist, previous, report) {
  const run = startRun(id, assist);
  const piste = makePiste(kit, run, low, previous);
  scene.add(piste.group);
  const input = {
    left: false,
    right: false,
    brake: false,
    pole: false,
    steer: 0,
    dragBrake: false,
    dragPole: false,
    tilt: 0,
    paused: false,
  };
  const shared = new Set();
  kit.scene.traverse((o) => {
    if (o.isMesh) {
      shared.add(o.material);
      shared.add(o.geometry);
    }
  });
  let timer = 0,
    last = "";
  function update(dt, t, keys, still, pov) {
    const steer =
      Number(input.right || keys.has("ArrowRight") || keys.has("KeyD")) -
      Number(input.left || keys.has("ArrowLeft") || keys.has("KeyA"));
    const brake =
      input.brake || input.dragBrake || keys.has("ArrowDown") || keys.has("KeyS") || keys.has("Space");
    const pole = input.pole || input.dragPole || keys.has("KeyW") || keys.has("ArrowUp");
    const prev = run.next;
    const phase = run.phase;
    if (!input.paused) advanceRun(run, dt, { steer: steer || input.steer || input.tilt, brake, pole });
    if (run.next !== prev) audio.cue(run.feedback === "hit" ? "bell" : "snow");
    if (phase !== run.phase && run.phase === "finish") audio.cue("win");
    piste.update(cam, player, input.paused ? 0 : dt, t, still, pov, brake);
    timer += dt;
    const key = [run.phase, run.next, input.paused, run.assist, run.notice > 0].join("/");
    if (last !== key || (timer > 0.082 && !input.paused && (run.phase === "ski" || run.phase === "climb"))) {
      timer = 0;
      last = key;
      report({
        ...run,
        trace: undefined,
        gate: run.gates[run.next],
        result: run.phase === "finish" ? runResult(run) : null,
      });
    }
    return input.paused || run.phase !== "ski" ? 0 : run.v;
  }
  function clear() {
    Object.assign(input, {
      left: false,
      right: false,
      brake: false,
      pole: false,
      steer: 0,
      dragBrake: false,
      dragPole: false,
      tilt: 0,
    });
  }
  return {
    input,
    run,
    update,
    clear,
    hold(action, on) {
      input[action] = on;
    },
    launch: () => launch(run),
    push: () => push(run),
    recover: () => recover(run),
    assist(value) {
      run.assist = value;
    },
    stop() {
      clear();
      scene.remove(piste.group);
      dispose(piste.group, shared);
      player.group.rotation.set(0, 0, 0);
      player.body.rotation.set(0, 0, 0);
    },
  };
}
