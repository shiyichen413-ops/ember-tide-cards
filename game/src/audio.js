// Ember Tide — tiny WebAudio chimes, no audio files needed.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", gain = 0.12, when = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* sound is decoration; never break the duel for it */ }
}

const SUIT_NOTES = { ember: 523, tide: 392, bloom: 440, stone: 330 };

export function playSuit(suit, chain = 1) {
  const base = SUIT_NOTES[suit] || 440;
  tone(base * (1 + (chain - 1) * 0.12), 0.22, "triangle", 0.14);
  tone(base * 1.5, 0.3, "sine", 0.07, 0.05);
}
export function playHurt() { tone(160, 0.25, "sawtooth", 0.08); }
export function playShield() { tone(740, 0.18, "sine", 0.1); tone(988, 0.22, "sine", 0.07, 0.06); }
export function playHeal() { tone(587, 0.25, "sine", 0.1); tone(880, 0.35, "sine", 0.09, 0.09); }
export function playTurn() { tone(440, 0.15, "triangle", 0.09); }
export function playWin() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.45, "triangle", 0.13, i * 0.14)); }
export function playLose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, "sine", 0.11, i * 0.17)); }
