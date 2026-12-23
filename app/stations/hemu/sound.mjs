// Short, locally synthesised cues. The AudioContext starts only on a gesture.
export function soundscape() {
  let audio, master, buffer, breeze;
  let stepAt = 0,
    left = 1;
  function rustle(duration, level, cut, start = audio.currentTime, loop = false) {
    const noise = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain();
    noise.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = cut;
    filter.Q.value = 0.78;
    noise.connect(filter).connect(gain).connect(master);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.018);
    if (!loop) gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    noise.loop = loop;
    noise.start(start, Math.random());
    if (!loop) noise.stop(start + duration + 0.05);
    return gain;
  }
  function wake(mute) {
    if (mute || !window.AudioContext) return;
    if (!audio) {
      try {
        audio = new AudioContext();
        master = audio.createGain();
        master.connect(audio.destination);
        buffer = audio.createBuffer(1, 2 * audio.sampleRate, audio.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        breeze = rustle(1, 0.074, 375, audio.currentTime, true);
      } catch {
        audio = null;
        return;
      }
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
  }
  function tone(freq, duration, volume, delay = 0, drop = 1) {
    if (!audio) return;
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + delay;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * drop, t + duration);
    osc.connect(gain).connect(master);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.start(t);
    osc.stop(t + duration + 0.015);
  }
  return {
    wake,
    frame(muted, inside, speed, ride, bridge, volume) {
      if (!audio) return;
      const t = audio.currentTime;
      master.gain.setTargetAtTime(muted ? 0 : volume, t, 0.044);
      breeze.gain.setTargetAtTime(inside ? 0.016 : 0.048 + speed * 0.004, t, 0.25);
      if (muted || speed < 0.4 || inside || t < stepAt) return;
      left *= -1;
      stepAt = t + (ride ? 0.154 + 0.025 * left : 0.31);
      if (ride || bridge) {
        tone((bridge ? 182 : 117) + left * 14, 0.131, 0.145, 0, 0.52);
        tone(301 + left * 13, 0.083, 0.049, 0.018, 0.57);
      }
      rustle(ride ? 0.12 : 0.23, bridge ? 0.06 : 0.145, 982 + left * 91);
    },
    cue(name) {
      if (!audio) return;
      if (name === "pour") {
        rustle(0.35, 0.092, 1760);
        tone(475, 0.138, 0.026, 0, 1.33);
        tone(625, 0.161, 0.019, 0.108, 1.14);
      } else if (name === "tea") {
        tone(1282, 0.347, 0.056);
        tone(1764, 0.47, 0.039, 0.07);
      } else if (name === "weave") {
        rustle(0.21, 0.086, 619);
        tone(239, 0.127, 0.094, 0, 0.66);
      } else if (name === "lamb") {
        for (const [i, f] of [534, 561, 558, 521, 486].entries()) {
          tone(f, 0.136, 0.032, i * 0.067, 0.96);
          tone(f * 1.96, 0.101, 0.013, i * 0.067, 0.97);
        }
      } else if (name === "woof") {
        tone(227, 0.18, 0.079, 0, 0.51);
        tone(388, 0.22, 0.047, 0.014, 0.45);
        rustle(0.16, 0.19, 606);
        rustle(0.18, 0.12, 340, audio.currentTime + 0.098);
      } else if (name === "bough") {
        tone(146, 0.18, 0.042, 0, 0.54);
        rustle(0.48, 0.22, 770);
        for (let i = 1; i < 6; i++) rustle(0.47, 0.075, 1700 + i * 212, audio.currentTime + i * 0.113);
      } else if (name === "bloom") {
        rustle(0.98, 0.22, 93);
        rustle(0.39, 0.115, 386);
        tone(91, 0.67, 0.1, 0, 0.39);
        for (let i = 0; i < 6; i++) rustle(0.12, 0.026, 1980 + i * 310, audio.currentTime + 0.21 + i * 0.058);
      } else if (name === "throw" || name === "snow") rustle(0.3, 0.28, 1260);
      else
        (name === "win" ? [523, 659, 784, 1047] : name === "bell" ? [880, 1320] : [587, 784]).forEach((f, i) =>
          tone(f, 0.63, 0.048, i * 0.093),
        );
    },
    close() {
      audio?.close().catch(() => {});
    },
  };
}
