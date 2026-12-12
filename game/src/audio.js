// Synthesised sound: paper, tide and lamplight. No audio files, so the
// game stays a handful of static files that play offline.

let context = null;
let enabled = true;

export function setSoundEnabled(value) {
  enabled = value;
}

export function soundEnabled() {
  return enabled;
}

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, seconds, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noise(seconds, gain = 0.05, delay = 0) {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(start);
}

export const sfx = {
  draw() { noise(0.08, 0.03); },
  play() { tone(520, 0.12, "triangle", 0.07, 780); noise(0.06, 0.025); },
  hit() { tone(160, 0.16, "square", 0.06, 70); noise(0.12, 0.06); },
  burn() { noise(0.3, 0.05); tone(300, 0.25, "sawtooth", 0.025, 620); },
  block() { tone(240, 0.14, "sine", 0.09, 180); },
  hurt() { tone(220, 0.22, "sawtooth", 0.06, 110); },
  coin() { tone(990, 0.09, "sine", 0.06); tone(1320, 0.14, "sine", 0.06, null, 0.07); },
  reward() { [523, 659, 784].forEach((f, i) => tone(f, 0.18, "triangle", 0.07, null, i * 0.09)); },
  turn() { tone(392, 0.12, "triangle", 0.05, 523); },
  death() { tone(330, 0.5, "triangle", 0.08, 82); noise(0.4, 0.04, 0.05); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, "triangle", 0.08, null, i * 0.13)); },
};
