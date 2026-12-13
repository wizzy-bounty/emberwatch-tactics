// Emberwatch — tiny WebAudio cues, created on first user gesture only.

let ctx = null;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  move:   () => tone(330, 0.12, 'sine', 0.05, 120),
  hit:    () => { tone(180, 0.16, 'square', 0.07, -90); tone(920, 0.1, 'triangle', 0.05); },
  miss:   () => tone(520, 0.18, 'sine', 0.05, -260),
  death:  () => tone(240, 0.4, 'sawtooth', 0.05, -170),
  lantern:() => { tone(880, 0.2, 'sine', 0.06); setTimeout(() => tone(1320, 0.25, 'sine', 0.05), 110); },
  turn:   () => tone(440, 0.14, 'triangle', 0.06, 220),
  win:    () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.07), i * 140)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.07), i * 170)),
};
