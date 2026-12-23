// Short, gesture-unlocked effects. Only one noise buffer for all contacts.
// No continuous noise bed so the spring soundtrack and the bell stay distinct.
export function groundSounds(api, signal) {
  let ctx,
    master,
    noise,
    lastStep = -Infinity,
    foot = 0,
    nextBird = 0;
  function open() {
    if (api.mute || document.hidden) return;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 1;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.18), ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    } catch {}
  }
  for (const name of ["pointerdown", "keydown"])
    window.addEventListener(name, open, { passive: true, signal });
  function hush() {
    const volume = api.mute || document.hidden ? 0 : 1;
    if (master && master.gain.value !== volume) master.gain.value = volume;
  }
  document.addEventListener("visibilitychange", hush, { signal });
  signal.addEventListener(
    "abort",
    () => {
      if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
    },
    { once: true },
  );
  function pulse(node, t, duration, volume) {
    const v = ctx.createGain();
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(volume, t + 0.005);
    v.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    node.connect(v);
    v.connect(master);
  }
  function tone(t, duration, from, to, volume) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + duration * 0.72);
    pulse(o, t, duration, volume);
    o.start(t);
    o.stop(t + duration);
  }
  function brush(t, frequency, volume) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    source.connect(filter);
    pulse(filter, t, 0.125, volume);
    source.start(t);
  }
  function ready() {
    return ctx?.state === "running" && !!master && !!noise && !document.hidden && !api.mute;
  }
  function step(metres, t, wood) {
    if (!ready() || metres <= 0) return;
    foot += metres;
    if (foot < 0.79 || t - lastStep < 0.256) return;
    foot %= 0.79;
    lastStep = t;
    const now = ctx.currentTime,
      timbre = 0.94 + Math.random() * 0.12;
    brush(now, wood ? 924 : 1850, wood ? 0.081 : 0.104);
    tone(now, 0.12, (wood ? 316 : 181) * timbre, wood ? 138 : 91, wood ? 0.045 : 0.028);
    if (wood) tone(now + 0.012, 0.165, 466 * timbre, 321, 0.019);
  }
  function drums() {
    if (!ready()) return;
    for (const gap of [0, 0.194, 0.534]) {
      const t = ctx.currentTime + gap;
      tone(t, 0.39, 174, 77, 0.128);
      tone(t, 0.19, 281, 178, 0.048);
      brush(t, 1404, 0.12);
    }
  }
  function bird(t) {
    if (!ready() || t < nextBird) return;
    nextBird = t + 8 + Math.random() * 6;
    const now = ctx.currentTime;
    tone(now, 0.149, 1560, 2370, 0.021);
    tone(now + 0.153, 0.174, 2140, 1780, 0.017);
    tone(now + 0.385, 0.232, 1490, 2025, 0.013);
  }
  return { step, drums, bird, hush };
}
