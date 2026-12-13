// audio.js: the train's own sounds, made with the Web Audio API — no files,
// no network. A soft chime for a card, a low thud for a hit, a whistle for
// victory. Created lazily on the first user gesture; the mute button silences it.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, ac.currentTime + when);
      amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
      osc.connect(amp).connect(ac.destination);
      osc.start(ac.currentTime + when);
      osc.stop(ac.currentTime + when + dur + 0.02);
    } catch {
      // Audio is decoration; a failure never breaks the game.
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    card() { tone(520, 0.09, 'triangle', 0.06); tone(780, 0.07, 'triangle', 0.04, 0.05); },
    hit() { tone(140, 0.16, 'sawtooth', 0.07); tone(90, 0.2, 'square', 0.05, 0.02); },
    block() { tone(340, 0.1, 'square', 0.04); },
    draw() { tone(660, 0.06, 'sine', 0.04); },
    gold() { tone(880, 0.08, 'sine', 0.05); tone(1174, 0.12, 'sine', 0.05, 0.07); },
    whistle() { tone(1200, 0.18, 'sine', 0.05); tone(1500, 0.22, 'sine', 0.05, 0.12); },
    victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.06, i * 0.12)); },
    defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.06, i * 0.16)); },
  };
}
