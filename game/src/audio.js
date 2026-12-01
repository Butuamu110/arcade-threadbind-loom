// WebAudio synthesiser for THREADBIND LOOM. No audio files, no network:
// every sound is built from oscillators and filtered noise at run time.
// The synth is created lazily on the first user gesture so browsers allow it.
let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  return muted;
}

// Short pluck: a triangle wave with a fast decay. `freq` in Hz.
export function pluck(freq, dur, vol) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.5), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Soft noise burst for a cinch snap or a thread break.
export function snapNoise(dur, vol, lowpass) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export function sfxLoopClose() { pluck(660, 0.12, 0.18); pluck(880, 0.16, 0.14); }
export function sfxCinch(combo) {
  const base = 440 + Math.min(combo, 10) * 55;
  pluck(base, 0.18, 0.22);
  pluck(base * 1.5, 0.22, 0.16);
  snapNoise(0.12, 0.25, 2400);
}
export function sfxBite() { pluck(140, 0.14, 0.2); snapNoise(0.08, 0.12, 900); }
export function sfxLoseLife() { pluck(220, 0.4, 0.25); pluck(110, 0.5, 0.22); }
export function sfxDraft() { pluck(523, 0.1, 0.16); pluck(784, 0.14, 0.16); }
export function sfxBoss() { pluck(98, 0.6, 0.28); pluck(147, 0.6, 0.2); }
export function sfxWaveClear() {
  pluck(523, 0.12, 0.18); pluck(659, 0.12, 0.18); pluck(784, 0.2, 0.18);
}

// A quiet pentatonic loom-drone that steps while the game runs.
// It is a simple timer loop, not a music file.
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
export function startMusic() {
  if (musicTimer || muted) return;
  musicTimer = window.setInterval(() => {
    if (muted) return;
    const note = SCALE[musicStep % SCALE.length];
    musicStep += 1;
    if (musicStep % 4 === 0) pluck(note / 2, 0.5, 0.05);
    else if (musicStep % 2 === 0) pluck(note, 0.25, 0.04);
  }, 420);
}
export function stopMusic() {
  if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
}
