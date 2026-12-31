import {burstSound} from "../../station-ui/firework-sound.mjs";
import { DRUM, STEP, timing } from "./score.mjs";

export function createSound() {
  let ctx, master, ambient, effects, noise, wind, prefs;
  let replay, songTimer, delayed = [];
  const pending = new Set();

  function apply(next) {
    prefs = next;
    if (!ctx || ctx.state === "closed") return;
    master.gain.setTargetAtTime(next.silent ? 0 : .71, ctx.currentTime, .026);
    effects.gain.setTargetAtTime(next.sound, ctx.currentTime, .026);
    ambient.gain.setTargetAtTime(next.ambience, ctx.currentTime, .03);
  }
  function unlock() {
    if (prefs?.silent) return;
    if (!ctx) {
      const Factory = window.AudioContext || window.webkitAudioContext;
      if (!Factory) return;
      try { ctx = new Factory({ latencyHint: "interactive" }); } catch { return; }
      master = ctx.createGain(); master.connect(ctx.destination);
      effects = ctx.createGain(); effects.connect(master);
      ambient = ctx.createGain(); ambient.connect(master);
      noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
      const a = noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      wind = ctx.createBufferSource();
      wind.buffer = noise; wind.loop = true;
      const filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      filter.type = "lowpass"; filter.frequency.value = 480; gain.gain.value = .27;
      wind.connect(filter); filter.connect(gain); gain.connect(ambient);
      wind.start();
      apply(prefs);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  function ring(freq, end, amplitude, seconds, when, out, type = "sine") {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, when);
    o.frequency.exponentialRampToValueAtTime(end, when + Math.min(seconds * .47, .14));
    const g = ctx.createGain();
    g.gain.setValueAtTime(.00001, when);
    g.gain.linearRampToValueAtTime(amplitude, when + .006);
    g.gain.exponentialRampToValueAtTime(.00001, when + seconds);
    o.connect(g); g.connect(out);
    o.start(when); o.stop(when + seconds + .02);
    pending.add(o); o.onended = () => pending.delete(o);
  }
  function rustle(hz, level, duration, at, out) {
    const source = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    source.buffer = noise;
    f.type = "bandpass"; f.frequency.value = hz; f.Q.value = .85;
    g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(.00001, at + duration);
    source.connect(f); f.connect(g); g.connect(out); source.start(at, .27); source.stop(at + duration);
    pending.add(source); source.onended = () => pending.delete(source);
  }
  function voice(name, delay = 0, volume = 1, dest) {
    if(name==="firework")return burstSound(ctx,effects);
    if (!ctx || prefs.silent || ctx.state !== "running") return;
    const at = ctx.currentTime + Math.max(0, delay);
    const target = dest || (["walk", "bird"].includes(name) ? ambient : effects);
    const note = (f, to, a, d, dt = 0, type) => ring(f, to, a * volume, d, at + dt, target, type);
    if (name === "drum") {
      note(181, 73, .74, .71);
      note(286, 147, .22, .45);
      note(612, 354, .114, .176);
      rustle(1370, volume * .17, .092, at, target);
    } else if (name === "step" || name === "walk") {
      note(124, 72, .33, .22);
      rustle(433, volume * .52, .172, at, target);
      rustle(1640, volume * .14, .095, at + .048, target);
    } else if (name.startsWith("gong")) {
      const base = [212, 314, 454][+name.at(-1)] || 212;
      [1, 1.49, 1.62, 2.71, 3.99, 5.14].forEach((n, i) =>
        note(n * base * .972, n * base, .27 / (1 + i), 2.1 - i * .23));
    } else if (name === "wood") {
      note(761, 655, .23, .168, 0, "triangle");
      note(1109, 959, .11, .093);
    } else if (name === "stamp") {
      rustle(890, volume * .31, .14, at, target);
      note(320, 186, .37, .11);
      [392, 494, 587, 784].forEach((n, i) => note(n, n, .137, 1.16, i * .092 + .134));
    } else if (name === "tea") {
      rustle(2100, volume * .31, .39, at, target);
      note(560, 1034, .105, .14, .021);
      note(600, 876, .08, .17, .11);
    } else if (name === "bird") {
      note(1850, 2780, .062, .19);
      note(2295, 1764, .079, .22, .21);
    }
  }

  function beat(mask, delay = 0, volume = 1, dest) {
    if (mask & DRUM) voice("drum", delay, volume, dest);
    if (mask & STEP) voice("step", delay, volume, dest);
  }

  function stop() {
    if (replay) { replay.disconnect(); replay = null; }
    clearTimeout(songTimer);
    for (const timer of delayed) clearTimeout(timer);
    delayed = [];
  }
  function play(gift, onNote) {
    stop();
    unlock();
    const start = () => {
      if (ctx && ctx.state === "running") {
        replay = ctx.createGain();
        replay.connect(effects);
      }
      gift.beats.forEach((mask, i) => {
        const elapsed = timing(i) + 300;
        for (const part of [DRUM, STEP]) {
          if (!(mask & part)) continue;
          const offset = gift.offsets?.[i]?.[part - 1] ?? 0;
          beat(part, (elapsed + offset) / 1000, 1, replay);
        }
        delayed.push(setTimeout(() => onNote(i), elapsed));
      });
      songTimer = setTimeout(() => { stop(); onNote(-1); }, timing(8) + 690);
    };
    if (ctx?.state === "suspended") songTimer = setTimeout(start, 90);
    else start();
  }
  function visible(yes) {
    if (!ctx) return;
    if (!yes) ctx.suspend().catch(() => {});
    else if (!prefs.silent) ctx.resume().catch(() => {});
  }
  function dispose() {
    stop();
    pending.forEach(node => node.stop());
    pending.clear();
    wind?.stop();
    ctx?.close().catch(() => {});
    ctx = master = ambient = effects = noise = wind = null;
  }
  return { unlock, apply, visible, dispose, voice, beat, play, stop };
}
