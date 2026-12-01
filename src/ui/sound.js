// 音：WebAudio でその場で作る。最初に押した時に始める。音量 0〜1、0 なら鳴らさない。
let ctx = null, master = null, vol = 0.5;

export function setVolume(v) {
  vol = Math.max(0, Math.min(1, v));
  if (master) master.gain.value = vol * 0.5;
}
export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = vol * 0.5;
  master.connect(ctx.destination);
}

function tone(freq, { t = 0, dur = 0.15, type = 'sine', gain = 0.25, slide = 0 } = {}) {
  if (!ctx || vol <= 0) return;
  const now = ctx.currentTime + t;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(gain, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g).connect(master);
  o.start(now);
  o.stop(now + dur + 0.02);
}

function noise({ t = 0, dur = 0.2, gain = 0.2, freq = 800 } = {}) {
  if (!ctx || vol <= 0) return;
  const now = ctx.currentTime + t;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start(now);
}

// 塗る：塗ったマスが多いほど高い（ペンタトニック）
const PENTA = [0, 2, 4, 7, 9];
const note = (n) => 392 * Math.pow(2, (Math.floor(n / 5) * 12 + PENTA[n % 5]) / 12);

export const SFX = {
  step(paintCount, fresh) {
    if (fresh) tone(note(Math.min(paintCount - 1, 14)), { dur: 0.12, type: 'triangle', gain: 0.18 });
    else tone(330, { dur: 0.05, type: 'sine', gain: 0.06 });
  },
  cast(size, big) {
    for (let i = 0; i < size; i++) tone(note(i * 2), { t: i * 0.045, dur: 0.35, type: 'triangle', gain: 0.14 });
    if (big) tone(note(size * 2 + 2), { t: size * 0.045, dur: 0.6, type: 'sine', gain: 0.2 });
  },
  hurt() { noise({ dur: 0.25, gain: 0.35, freq: 500 }); tone(120, { dur: 0.25, type: 'square', gain: 0.08, slide: 0.5 }); },
  area() { noise({ dur: 0.35, gain: 0.18, freq: 1800 }); },
  dodge() { tone(660, { dur: 0.08, gain: 0.08 }); tone(880, { t: 0.06, dur: 0.1, gain: 0.08 }); },
  block() { tone(520, { dur: 0.12, type: 'square', gain: 0.06 }); },
  heal() { tone(523, { dur: 0.2, gain: 0.12 }); tone(784, { t: 0.08, dur: 0.25, gain: 0.12 }); },
  fire() { noise({ dur: 0.3, gain: 0.12, freq: 1200 }); },
  rock() { tone(90, { dur: 0.3, type: 'square', gain: 0.1, slide: 0.6 }); },
  blocked() { tone(140, { dur: 0.06, type: 'square', gain: 0.05 }); },
  win() { [0, 2, 4, 7].forEach((n, i) => tone(note(n + 5), { t: i * 0.11, dur: 0.4, type: 'triangle', gain: 0.16 })); },
  lose() { [7, 4, 2, 0].forEach((n, i) => tone(note(n), { t: i * 0.16, dur: 0.45, type: 'sine', gain: 0.14 })); },
  click() { tone(700, { dur: 0.04, gain: 0.05 }); },
  kill() { tone(880, { dur: 0.12, type: 'square', gain: 0.07 }); tone(1175, { t: 0.08, dur: 0.25, type: 'triangle', gain: 0.12 }); noise({ t: 0.02, dur: 0.2, gain: 0.08, freq: 3000 }); },
  rage() { tone(110, { dur: 0.6, type: 'sawtooth', gain: 0.1, slide: 0.7 }); tone(165, { t: 0.05, dur: 0.6, type: 'sawtooth', gain: 0.07, slide: 0.7 }); },
  boss() { [0, -5, -2, -7].forEach((n, i) => tone(196 * Math.pow(2, n / 12), { t: i * 0.18, dur: 0.5, type: 'sawtooth', gain: 0.07 })); noise({ t: 0.7, dur: 0.4, gain: 0.1, freq: 400 }); },
  unlock() { [0, 4, 7, 9, 14].forEach((n, i) => tone(note(n + 3), { t: i * 0.08, dur: 0.5, type: 'triangle', gain: 0.12 })); },
  place() { tone(330, { dur: 0.1, type: 'triangle', gain: 0.15 }); tone(494, { t: 0.07, dur: 0.15, type: 'triangle', gain: 0.15 }); },
};
