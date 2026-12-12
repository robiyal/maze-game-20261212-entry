// audio-synth.js — every sound is synthesized with WebAudio: footsteps on
// stone, the gear-grind of shifting walls, key chimes, the Warden's sting.
// No audio files, no network.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, lowpass = 800, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  step() { noise(0.05, 0.035, 500); },
  bump() { tone(90, 0.08, 'triangle', 0.08, 60); },
  key() { tone(880, 0.12, 'sine', 0.14); tone(1318, 0.2, 'sine', 0.12, null, 0.09); },
  flask() { tone(520, 0.16, 'sine', 0.12, 780); tone(1040, 0.14, 'sine', 0.08, null, 0.1); },
  shift() { noise(0.7, 0.16, 300); tone(55, 0.7, 'sawtooth', 0.07, 38); tone(220, 0.3, 'square', 0.03, 160, 0.15); },
  gateOpen() { tone(392, 0.2, 'triangle', 0.14); tone(587, 0.25, 'triangle', 0.14, null, 0.14); tone(784, 0.4, 'triangle', 0.14, null, 0.28); },
  caught() { tone(700, 0.35, 'sawtooth', 0.13, 140); noise(0.3, 0.12, 1200); },
  heartbeat() { tone(58, 0.12, 'sine', 0.16); tone(52, 0.1, 'sine', 0.12, null, 0.16); },
  depthClear() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.13, null, i * 0.13)); },
  win() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, null, i * 0.16)); },
  click() { tone(660, 0.06, 'sine', 0.08); },
};
