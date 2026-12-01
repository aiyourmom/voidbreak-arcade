// Synthesized sound, no audio files: every blip is an oscillator shaped in
// code. The context is created on the first user gesture (browsers demand
// it), and M toggles mute. Nothing here loads over the network.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqStart, freqEnd, duration, type, volume, when) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  // Noise from a tiny deterministic LFSR, not unseeded randomness: gameplay stays
  // seeded, and the burst texture does not need real randomness.
  let noiseState = 0x12345678;
  function noiseSample() {
    noiseState ^= noiseState << 13;
    noiseState ^= noiseState >>> 17;
    noiseState ^= noiseState << 5;
    noiseState >>>= 0;
    return (noiseState / 4294967296) * 2 - 1;
  }

  function noiseBurst(duration, volume) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = noiseSample() * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    src.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = value ? 0 : 0.22;
    },
    isMuted() {
      return muted;
    },
    fire() {
      tone(920, 320, 0.09, 'square', 0.16);
    },
    kill(pointBlank) {
      noiseBurst(0.14, 0.25);
      tone(420, 90, 0.16, 'sawtooth', 0.2);
      if (pointBlank) tone(1320, 1760, 0.12, 'sine', 0.18, 0.02);
    },
    graze() {
      tone(1560, 2100, 0.07, 'sine', 0.12);
    },
    breach() {
      tone(220, 55, 0.5, 'sawtooth', 0.3);
      tone(110, 40, 0.55, 'square', 0.18, 0.05);
      noiseBurst(0.3, 0.3);
    },
    ram() {
      noiseBurst(0.25, 0.3);
      tone(180, 50, 0.35, 'sawtooth', 0.28);
    },
    wave() {
      tone(523, 523, 0.1, 'sine', 0.16);
      tone(659, 659, 0.1, 'sine', 0.16, 0.09);
      tone(784, 784, 0.16, 'sine', 0.18, 0.18);
    },
    over() {
      tone(392, 392, 0.18, 'triangle', 0.2);
      tone(311, 311, 0.18, 'triangle', 0.2, 0.16);
      tone(233, 180, 0.4, 'triangle', 0.22, 0.32);
    },
  };
}
