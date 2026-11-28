// Synthesised sound: every effect is an oscillator shaped in code, so the game
// ships no audio files and stays silent until the player first presses a key
// (browsers only allow sound after a gesture). All of it is guarded — a headless
// screenshot run has no speakers and must never throw.
export function makeAudio() {
  return { ctx: null, muted: false, musicTimer: null, musicStep: 0 };
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
  } catch (err) {
    audio.ctx = null;
  }
  return audio.ctx;
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (err) {
    /* sound is decoration; a failure never stops the game */
  }
}

export function playGobble(audio) {
  // The turkey's war cry: three quick descending gobbles.
  tone(audio, 520, 0.09, 'square', 0.08, 340);
  setTimeout(() => tone(audio, 480, 0.09, 'square', 0.08, 300), 90);
  setTimeout(() => tone(audio, 440, 0.12, 'square', 0.08, 260), 180);
}
export function playJump(audio) {
  tone(audio, 300, 0.16, 'sine', 0.1, 620);
}
export function playCorn(audio) {
  tone(audio, 880, 0.08, 'sine', 0.1);
  setTimeout(() => tone(audio, 1320, 0.12, 'sine', 0.1), 70);
}
export function playFeather(audio) {
  tone(audio, 660, 0.2, 'triangle', 0.1, 1320);
}
export function playHurt(audio) {
  tone(audio, 220, 0.25, 'sawtooth', 0.14, 90);
}
export function playAlarm(audio) {
  // The farmer spots the turkey: two sharp warning blasts.
  tone(audio, 740, 0.12, 'square', 0.1, 740);
  setTimeout(() => tone(audio, 740, 0.12, 'square', 0.1, 740), 160);
}
export function playKnifeWhistle(audio) {
  tone(audio, 1400, 0.35, 'sine', 0.05, 500);
}
export function playOvenHiss(audio) {
  tone(audio, 180, 0.4, 'sawtooth', 0.06, 60);
}
export function playCaught(audio) {
  // Sad slide down: dinner is served.
  tone(audio, 392, 0.5, 'triangle', 0.12, 196);
  setTimeout(() => tone(audio, 330, 0.5, 'triangle', 0.12, 165), 300);
  setTimeout(() => tone(audio, 262, 0.8, 'triangle', 0.12, 131), 600);
}
export function playEscaped(audio) {
  // Freedom fanfare: four rising notes.
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(audio, f, 0.22, 'triangle', 0.11), i * 130));
}
export function playStageClear(audio) {
  [660, 880].forEach((f, i) => setTimeout(() => tone(audio, f, 0.15, 'triangle', 0.1), i * 110));
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
