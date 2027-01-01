// The sound of a grand piano. audio/piano.pack has the recording of each fourth
// semitone. Without it, and until it is there, the same strings are worked out here:
// slightly out of tune with each other and with their own overtones, high ones that
// fade first, and the felt of the hammer.
import { broken, need, sound } from './sound-bank.js';

const { PI, exp, max, min, sin, sqrt } = Math;
const step = 3, lowest = 21;
const made = new Map();
// A seeded noise, so a note is always the same
function noise(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1;
}
export function samplesOf(note, rate) {
  const f0 = 440 * 2 ** ((note - 69) / 12), high = (note - 21) / 87;
  const seconds = 7 - 5 * high, n = Math.floor(seconds * rate), out = new Float32Array(n);
  const stiff = 0.00012 * 2 ** ((note - 48) / 11), strings = note < 34 ? [0] : [-0.00022, 0.00003, 0.00027];
  // The hammer hits at one eighth of the string, which silences some overtones.
  for (let k = 1; k <= 34; k++) {
    const f = k * f0 * sqrt(1 + stiff * k * k);
    if (f > min(rate * 0.45, 11000)) break;
    const loud = (Math.abs(sin((PI * k) / 8.3)) + 0.08) * exp(-k * (0.13 + 0.24 * high)) * (k === 1 && note < 40 ? 0.6 : 1);
    const quick = (0.55 + 2.6 * high + 0.00052 * f) * 1.05, slow = quick * 0.2;
    for (const [i, off] of strings.entries()) {
      // A turning pair of numbers instead of a sine for every sample
      const w = (2 * PI * f * (1 + off)) / rate, c = Math.cos(w), s = sin(w);
      let x = 0, y = loud / strings.length, a = 0.72, b = 0.28 * (i === 1 ? 1.3 : 0.85);
      const fadeA = exp(-quick / rate), fadeB = exp(-slow / rate);
      for (let j = 0; j < n; j++) {
        out[j] += x * (a + b);
        const next = x * c + y * s;
        y = y * c - x * s;
        x = next;
        a *= fadeA;
        b *= fadeB;
      }
    }
  }
  const random = noise(note * 7919);
  let soft = 0, top = 0;
  for (let j = 0; j < min(n, rate * 0.05); j++) {
    soft += (random() - soft) * (0.08 + 0.2 * high);
    out[j] += soft * 0.5 * exp(-j / (rate * 0.009));
  }
  for (let j = 0; j < n; j++) {
    // No click at the start or at the end
    out[j] *= min(1, j / (rate * 0.0016)) * min(1, (n - j) / (rate * 0.25));
    top = max(top, Math.abs(out[j]));
  }
  for (let j = 0; j < n; j++) out[j] *= 0.9 / top;
  return out;
}
const recorded = (note) => String(max(28, min(96, 28 + Math.round((note - 28) / 4) * 4)));
const nearest = (note) => lowest + Math.round((note - lowest) / step) * step;
function bufferOf(ctx, note) {
  const id = recorded(note), real = sound(ctx, 'piano', id);
  if (real) return { buffer: real, pace: 2 ** ((note - id) / 12), real };
  const key = nearest(note);
  if (!made.has(key)) {
    const data = samplesOf(key, ctx.sampleRate), buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    made.set(key, buffer);
  }
  return { buffer: made.get(key), pace: 2 ** ((note - key) / 12) };
}

export function pianoSound() {
  let out, room, of;
  const ringing = new Set();
  function connect(ctx) {
    if (of === ctx) return;
    of = ctx;
    out = ctx.createGain();
    const squeeze = ctx.createDynamicsCompressor();
    squeeze.threshold.value = -14;
    squeeze.ratio.value = 4;
    out.connect(squeeze).connect(ctx.destination);
    // The room answers softly.
    room = ctx.createConvolver();
    const n = Math.floor(ctx.sampleRate * 1.5), echo = ctx.createBuffer(2, n, ctx.sampleRate);
    for (const side of [0, 1]) {
      const data = echo.getChannelData(side), random = noise(11 + side);
      for (let i = 0; i < n; i++) data[i] = random() * exp((-5.5 * i) / n) * (1 - i / n);
    }
    room.buffer = echo;
    const wet = ctx.createGain();
    wet.gain.value = 0.16;
    out.connect(room).connect(wet).connect(squeeze);
  }
  return {
    // One key at a time, between two frames, so that opening the piano does not stall.
    prepare(ctx, notes) {
      need('piano');
      const waits = notes.filter((note) => !sound(ctx, 'piano', recorded(note)));
      const next = waits.find((note) => broken(ctx, 'piano', recorded(note)) && !made.has(nearest(note)));
      if (next !== undefined) bufferOf(ctx, next);
      return waits.every((note) => made.has(nearest(note)));
    },
    volume: (ctx, v) => (connect(ctx), out.gain.setTargetAtTime(v, ctx.currentTime, 0.03)),
    // Returns the function that lifts the finger.
    strike(ctx, note, level = 0.6, when = ctx.currentTime, long) {
      connect(ctx);
      const { buffer, pace, real } = bufferOf(ctx, note), source = ctx.createBufferSource(), gain = ctx.createGain(), tone = ctx.createBiquadFilter(), side = ctx.createStereoPanner();
      source.buffer = buffer;
      source.playbackRate.value = pace;
      // A soft touch is darker, not only quieter.
      tone.type = 'lowpass';
      tone.frequency.value = (real ? 2200 + 14000 * level * level : 900 + 8200 * level * level) + 12 * note;
      side.pan.value = max(-0.5, min(0.5, (note - 62) / 60));
      gain.gain.value = level;
      source.connect(tone).connect(gain).connect(side).connect(out);
      source.start(when);
      const voice = { source, lift: (at = ctx.currentTime) => { gain.gain.setTargetAtTime(0, at, 0.09); source.stop(at + 0.8); } };
      ringing.add(voice);
      source.onended = () => ringing.delete(voice);
      if (long) voice.lift(when + long);
      return voice.lift;
    },
    silence() {
      for (const voice of ringing) voice.lift();
      ringing.clear();
    },
  };
}
