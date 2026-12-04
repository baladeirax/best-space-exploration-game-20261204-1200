// Starfall Survey — tiny synthesized sounds, no audio files: a scan sweep, a
// landing thud, a trade chime, a jump shimmer and a low-fuel alarm. Everything
// is guarded, so a browser without audio (or a headless screenshot run) plays
// on silently.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx || muted) return ctx;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) {
        muted = true;
        return null;
      }
      ctx = new Ctor();
    } catch {
      muted = true;
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp);
      amp.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // A sound that cannot play is not worth stopping the game over.
    }
  }

  return {
    /** Unlock audio on the first real gesture (browsers require one). */
    unlock() {
      ensure();
    },
    play(event) {
      if (event === 'scan') tone(520, 0.5, 'sine', 0.12, 0, 1240);
      else if (event === 'land') {
        tone(140, 0.25, 'triangle', 0.2);
        tone(880, 0.18, 'sine', 0.08, 0.08);
      } else if (event === 'trade') {
        tone(660, 0.12, 'sine', 0.1);
        tone(990, 0.16, 'sine', 0.1, 0.1);
      } else if (event === 'jump') tone(300, 0.6, 'sawtooth', 0.05, 0, 1400);
      else if (event === 'alarm') {
        tone(220, 0.15, 'square', 0.07);
        tone(220, 0.15, 'square', 0.07, 0.2);
      } else if (event === 'over') {
        tone(392, 0.3, 'sine', 0.12);
        tone(523, 0.3, 'sine', 0.12, 0.25);
        tone(659, 0.5, 'sine', 0.12, 0.5);
      }
    },
  };
}
