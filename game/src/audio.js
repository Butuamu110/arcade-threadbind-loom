// Audio: tiny WebAudio synth — no audio files, no network. Weave hum,
// cinch snap, shard shimmer, bite thud, boss gong. M toggles mute.
export function createAudio() {
  const audio = { ctx: null, muted: false, ready: false };

  audio.unlock = function unlock() {
    if (audio.ready) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio.ctx = new AC();
      audio.ready = true;
    } catch { /* silent where audio is unavailable */ }
  };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    return audio.muted;
  };

  function tone(freq, dur, type, vol, slideTo) {
    if (!audio.ready || audio.muted || !audio.ctx) return;
    try {
      const t0 = audio.ctx.currentTime;
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); gain.connect(audio.ctx.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch { /* ignore */ }
  }

  audio.weave = function weave() { tone(520, 0.06, 'sine', 0.05, 760); };
  audio.loopClose = function loopClose() {
    tone(660, 0.09, 'triangle', 0.09, 990);
    tone(990, 0.12, 'sine', 0.06, 1320);
  };
  audio.cinch = function cinch(perfect) {
    tone(perfect ? 880 : 440, 0.14, 'square', 0.08, perfect ? 1760 : 220);
    if (perfect) tone(1320, 0.2, 'sine', 0.07, 1980);
  };
  audio.shatter = function shatter(n) {
    for (let i = 0; i < Math.min(n, 6); i++) {
      setTimeout(() => tone(1200 + i * 160, 0.08, 'sine', 0.05), i * 28);
    }
  };
  audio.bite = function bite() { tone(140, 0.22, 'sawtooth', 0.12, 70); };
  audio.snap = function snap() { tone(300, 0.3, 'sawtooth', 0.12, 60); };
  audio.boss = function boss() { tone(98, 0.7, 'triangle', 0.12, 65); tone(196, 0.5, 'sine', 0.06, 130); };
  audio.draft = function draft() { tone(784, 0.1, 'triangle', 0.08); tone(1046, 0.14, 'triangle', 0.07); };
  audio.over = function over() {
    tone(392, 0.25, 'triangle', 0.09, 196);
    tone(262, 0.4, 'triangle', 0.09, 131);
  };
  return audio;
}
