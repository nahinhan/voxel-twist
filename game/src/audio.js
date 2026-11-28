// Loamfall's own sounds, synthesised on the fly with WebAudio: no files, no network. A noise buffer
// gives the earth its dull thuds and its rumble, and a couple of oscillators give stone its ring and
// emberglass its chime. Nothing is created until the first click or key, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let noise = null;
  let muted = false;
  let lastPour = 0;
  let lastTick = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0.42;
    master.connect(ctx.destination);
    const length = Math.floor(ctx.sampleRate * 1.2);
    noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function noiseBurst(duration, filterHz, gain, type = 'lowpass', when = 0) {
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.playbackRate.value = 1;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterHz, start);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(amp).connect(master);
    source.start(start, Math.random() * 0.5, duration + 0.02);
    source.stop(start + duration + 0.03);
  }

  function tone(freq, duration, gain, type = 'sine', when = 0, slideTo = null) {
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp).connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.42;
      return muted;
    },
    /** The scrape of a dig in progress, rate-limited so a held mouse does not machine-gun. */
    digTick(hard) {
      if (!ensure()) return;
      const now = ctx.currentTime;
      if (now - lastTick < 0.11) return;
      lastTick = now;
      noiseBurst(hard ? 0.07 : 0.05, hard ? 1600 : 900, hard ? 0.18 : 0.12);
    },
    /** A block coming free: a thud, with stone's ring on top for slagstone and a chime for a shard. */
    digBreak(id) {
      if (!ensure()) return;
      noiseBurst(0.16, id === 4 ? 2600 : 1100, 0.28);
      if (id === 4) tone(320, 0.14, 0.12, 'triangle', 0, 190);
      else tone(150, 0.12, 0.16, 'sine', 0, 90);
    },
    heartDone() {
      if (!ensure()) return;
      tone(880, 0.5, 0.16, 'sine');
      tone(1320, 0.5, 0.1, 'sine', 0.05);
    },
    shard() {
      if (!ensure()) return;
      tone(660, 0.5, 0.2, 'sine');
      tone(990, 0.6, 0.15, 'sine', 0.06);
      tone(1320, 0.8, 0.11, 'triangle', 0.12);
    },
    /** The pour of collapsing ground, louder the more moved and no more than every few frames. */
    pour(count) {
      if (!ensure()) return;
      const now = ctx.currentTime;
      if (now - lastPour < 0.16) return;
      lastPour = now;
      noiseBurst(0.35 + Math.min(0.5, count * 0.03), 520, Math.min(0.34, 0.1 + count * 0.016));
    },
    hurt() {
      if (!ensure()) return;
      tone(180, 0.3, 0.28, 'sawtooth', 0, 70);
      noiseBurst(0.24, 700, 0.3);
    },
    place() {
      if (!ensure()) return;
      noiseBurst(0.08, 700, 0.14);
      tone(110, 0.09, 0.12, 'sine');
    },
    win() {
      if (!ensure()) return;
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.18, 'triangle', i * 0.13));
    },
    lose() {
      if (!ensure()) return;
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 0.18, 'sawtooth', i * 0.15, f * 0.92));
      noiseBurst(0.9, 420, 0.2);
    },
    start() {
      if (!ensure()) return;
      tone(330, 0.18, 0.14, 'triangle', 0, 494);
      tone(494, 0.3, 0.1, 'sine', 0.1);
    },
  };
}
