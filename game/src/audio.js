// All sound is synthesised with WebAudio: short oscillator bleeps, no audio
// files, no network. Everything is guarded so a browser without audio (or a
// headless screenshot run) simply stays silent instead of throwing.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Silence is always an acceptable fallback.
    }
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    // The collect pitch climbs the combo ladder, so a hot streak sounds hot.
    collect(combo) {
      const base = 520 * Math.pow(1.059, Math.min(combo, 8));
      tone(base, 0.09, 'sine', 0.16);
      tone(base * 2, 0.06, 'triangle', 0.05);
    },
    nearMiss() {
      tone(900, 0.14, 'sine', 0.1, 1500);
    },
    hit() {
      tone(160, 0.28, 'sawtooth', 0.2, 55);
      tone(90, 0.32, 'square', 0.12, 40);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        window.setTimeout(() => tone(freq, 0.16, 'triangle', 0.14), i * 70);
      });
    },
    gameOver() {
      [392, 311, 233, 175].forEach((freq, i) => {
        window.setTimeout(() => tone(freq, 0.3, 'triangle', 0.14), i * 130);
      });
    },
    start() {
      tone(440, 0.1, 'triangle', 0.12, 880);
    },
  };
}
