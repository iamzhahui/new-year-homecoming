// Original synthesized surf, footsteps, hull horn and pentatonic chimes.
// No audio context or sample is created before the first gesture.
export function soundscape(prefs) {
  let ctx,
    output,
    wash,
    filter,
    music,
    noise,
    muted = prefs.mute;
  let level = prefs.ambience ?? 0.65,
    notes = prefs.music ?? 0.38,
    lastNote = 0,
    bar = 0;
  function adjust() {
    if (!ctx) return;
    output.gain.setTargetAtTime(muted ? 0 : 0.57, ctx.currentTime, 0.045);
    music.gain.setTargetAtTime(notes, ctx.currentTime, 0.048);
  }
  function unlock() {
    if (muted || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      output = ctx.createGain();
      output.connect(ctx.destination);
      music = ctx.createGain();
      music.connect(output);
      const bed = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = bed.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noise = ctx.createBufferSource();
      noise.buffer = bed;
      noise.loop = true;
      wash = ctx.createGain();
      wash.gain.value = 0;
      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 540;
      noise.connect(filter);
      filter.connect(wash);
      wash.connect(output);
      noise.start();
      adjust();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function tone(freq, delay = 0.001, vol = 0.12, duration = 0.6, dest = output, type = 'sine') {
    if (!ctx || muted) return;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    env.gain.setValueAtTime(0.00001, at);
    env.gain.exponentialRampToValueAtTime(vol, at + 0.012);
    env.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    osc.connect(env);
    env.connect(dest);
    osc.start(at);
    osc.stop(at + duration + 0.03);
  }
  return {
    unlock,
    settings(m, a, b) {
      muted = m;
      level = a;
      notes = b;
      unlock();
      adjust();
    },
    firework(kind) {
      if (!ctx || muted || !level) return;
      const now = ctx.currentTime;
      function burst(delay, hz, end, gain, length, type) {
        const source = ctx.createBufferSource(),
          band = ctx.createBiquadFilter(),
          env = ctx.createGain();
        source.buffer = noise.buffer;
        const at = now + delay;
        band.type = type;
        band.Q.value = type === 'bandpass' ? 8 : 0.8;
        band.frequency.setValueAtTime(hz, at);
        band.frequency.exponentialRampToValueAtTime(end, at + length);
        env.gain.setValueAtTime(0.00001, at);
        env.gain.exponentialRampToValueAtTime(gain * level, at + 0.012);
        env.gain.exponentialRampToValueAtTime(0.00001, at + length);
        source.connect(band).connect(env).connect(output);
        source.start(at, Math.random() * 0.5, length);
      }
      if (kind === 'rise') burst(0, 660, 2950, 0.46, 1.08, 'bandpass');
      else {
        burst(0, 1860, 74, 1.36, 1.91, 'lowpass');
        burst(0.19, 420, 60, 0.81, 2.34, 'lowpass');
        tone(72, 0.01, 0.23 * level, 0.85);
        for (let i = 0; i < 13; i++) burst(0.09 + Math.random() * 0.79, 3200, 970, 0.27, 0.13, 'highpass');
      }
    },
    step(wood) {
      tone(wood ? 138 : 82, 0.001, 0.08, 0.113, output, 'triangle');
    },
    cue(kind) {
      if (kind === 'bubble' || kind === 'scatter') {
        if (!ctx || muted || !level) return;
        const count = kind === 'scatter' ? 6 : 1;
        for (let i = 0; i < count; i++) {
          const at = ctx.currentTime + i * 0.046,
            osc = ctx.createOscillator(),
            env = ctx.createGain();
          const pitch = 260 + Math.random() * 380;
          osc.frequency.setValueAtTime(pitch, at);
          osc.frequency.exponentialRampToValueAtTime(pitch * 1.85, at + 0.094);
          env.gain.setValueAtTime(0.0001, at);
          env.gain.exponentialRampToValueAtTime(0.14 * level, at + 0.012);
          env.gain.exponentialRampToValueAtTime(0.0001, at + 0.127);
          osc.connect(env).connect(output);
          osc.start(at);
          osc.stop(at + 0.13);
        }
        return;
      }
      if (kind === 'gust') {
        if (!ctx || muted || !level) return;
        const at = ctx.currentTime,
          part = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter(),
          env = ctx.createGain();
        part.buffer = noise.buffer;
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(387, at);
        filter.frequency.exponentialRampToValueAtTime(1313, at + 0.22);
        filter.frequency.exponentialRampToValueAtTime(239, at + 0.83);
        env.gain.setValueAtTime(0.0001, at);
        env.gain.exponentialRampToValueAtTime(level * 0.23, at + 0.19);
        env.gain.exponentialRampToValueAtTime(0.0001, at + 0.83);
        part.connect(filter).connect(env).connect(output);
        part.start(at, 0, 0.86);
        return;
      }
      if (kind === 'sip') {
        if (!ctx || muted || !level) return;
        const at = ctx.currentTime;
        for (const [offset, frequency, duration] of [
          [0, 1730, 0.38],
          [0.27, 480, 0.22],
          [0.48, 245, 0.17],
        ]) {
          const part = ctx.createBufferSource(),
            filter = ctx.createBiquadFilter(),
            env = ctx.createGain();
          part.buffer = noise.buffer;
          filter.type = 'bandpass';
          filter.Q.value = 4;
          filter.frequency.setValueAtTime(frequency, at + offset);
          filter.frequency.exponentialRampToValueAtTime(frequency * 0.53, at + offset + duration);
          env.gain.setValueAtTime(0.0001, at + offset);
          env.gain.exponentialRampToValueAtTime(level * 0.45, at + offset + 0.048);
          env.gain.exponentialRampToValueAtTime(0.0001, at + offset + duration);
          part.connect(filter).connect(env).connect(output);
          part.start(at + offset, 0.15, duration);
        }
        return;
      }
      if (kind === 'tick') tone(782, 0.002, 0.13, 0.17);
      else if (kind === 'lock' || kind === 'release' || kind === 'splash') {
        if (!ctx || muted) return;
        const water = kind === 'splash',
          len = water ? 1.66 : kind === 'release' ? 0.76 : 0.18;
        const node = ctx.createBufferSource(),
          env = ctx.createGain(),
          bp = ctx.createBiquadFilter();
        node.buffer = noise.buffer;
        const at = ctx.currentTime;
        bp.type = 'lowpass';
        bp.frequency.setValueAtTime(water ? 4600 : 1910, at);
        bp.frequency.exponentialRampToValueAtTime(water ? 310 : 85, at + len);
        env.gain.setValueAtTime(0.48 * level, at);
        env.gain.exponentialRampToValueAtTime(0.0001, at + len);
        node.connect(bp).connect(env).connect(output);
        node.start(at, 0, len);
        tone(water ? 88 : 132, 0.001, 0.16, 0.22, output, 'triangle');
      } else if (kind === 'boat') {
        tone(195, 0.01, 0.13, 1.47, output, 'triangle');
        tone(247, 0.04, 0.09, 1.39);
      } else if (kind === 'snap') {
        tone(888, 0.005, 0.09, 0.081, output, 'triangle');
        tone(440, 0.061, 0.11, 0.09);
      } else if (kind === 'miss') tone(188, 0.012, 0.1, 0.28);
      else
        (kind === 'arrive' ? [392, 494, 587, 784] : [622, 932]).forEach((v, i) =>
          tone(v, i * 0.107, 0.15, 0.67)
        );
    },
    note(i) {
      tone([392, 440, 523.25, 587.33, 659.25, 784][i % 6], 0, 0.21, 1.34);
    },
    update(t, region, game, paused) {
      if (!ctx || muted) return;
      const dive = game === 'reef' || game === 'shark';
      const splash = ['jet', 'surf', 'river', 'funnel', 'drop'].includes(game);
      const f = dive ? 160 : splash ? 1190 : 630 + 324 * Math.sin(t * 1.37);
      filter.frequency.setTargetAtTime(f, ctx.currentTime, 0.21);
      const a = dive ? 0.37 : splash ? 0.29 : region === 'town' ? 0.03 : 0.17 + 0.105 * Math.sin(t * 1.37);
      wash.gain.setTargetAtTime(level * a * (paused ? 0.42 : 1), ctx.currentTime, 0.19);
      if (t - lastNote > 0.53 && !paused) {
        const score = [
          64, 67, 69, 72, 0, 69, 67, 0, 62, 64, 67, 64, 0, 62, 60, 0, 55, 60, 62, 64, 67, 0, 69, 0, 67, 64,
          62, 60, 0, 0, 0, 0,
        ];
        const key = score[bar % score.length];
        if (key) tone(440 * 2 ** ((key - 69) / 12), 0, 0.126, 1.26, music, 'triangle');
        if (bar % 4 === 0) tone(bar % 8 === 0 ? 130.813 : 98, 0, 0.17, 2.5, music);
        bar++;
        lastNote = t;
      }
    },
    visibility(hidden) {
      if (!ctx) return;
      if (hidden) ctx.suspend().catch(() => {});
      else unlock();
    },
    dispose() {
      if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
    },
  };
}
