// What a face shows: the mood of the moment, the line being said, the blinking and
// where the eyes go. No DOM and no Three.js here. face.js knows how each shape moves.
import { occupiedCar } from './core.js';
import { gestureOf } from './gestures.js';
import { dist } from './world.js';

export const shapes = ['open', 'smile', 'frown', 'pucker', 'wide', 'lift', 'blink', 'squint', 'stare', 'plead', 'raise', 'knit', 'right', 'up'];
const { abs, max, min, sin, exp } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x));

export const moods = {
  calm: { smile: 0.16 },
  friendly: { smile: 0.42, squint: 0.12, raise: 0.14 },
  happy: { smile: 0.82, squint: 0.42, raise: 0.28, lift: 0.3 },
  thrilled: { smile: 1, squint: 0.5, raise: 0.62, lift: 0.75, open: 0.26 },
  wry: { smile: 0.34, knit: 0.22, raise: 0.3, squint: 0.3 },
  worried: { plead: 0.9, frown: 0.5, stare: 0.15 },
  scared: { plead: 0.7, raise: 0.6, stare: 1, frown: 0.35, open: 0.28, wide: 0.35 },
  surprised: { raise: 1, stare: 0.8, open: 0.34, pucker: 0.25 },
  intent: { knit: 0.72, squint: 0.35, frown: 0.16 },
  angry: { knit: 1, squint: 0.3, frown: 0.45, lift: 0.3 },
  hurt: { knit: 0.75, plead: 0.4, squint: 0.9, blink: 0.35, wide: 0.7, lift: 0.5, open: 0.2 },
  tired: { plead: 0.55, frown: 0.28, blink: 0.34, open: 0.16 },
  sleepy: { blink: 0.42, frown: 0.08, raise: 0.2 },
  asleep: { blink: 1 },
};

// The expression of each recorded line, after scripts/hydratation_voices/lines.txt.
const said = {
  friendly: ['tour3', 'tour10', 'tour11', 'tour26', 'tour27', 'tour28', 'you62', 'you63'],
  happy: ['tour1', 'tour4', 'tour5', 'tour8', 'tour12', 'tour14', 'tour24', 'you29', 'you37', 'you43', 'you44', 'you48', 'you50', 'you51', 'you52', 'you53', 'you54', 'you60'],
  thrilled: ['tour2', 'tour6', 'tour7', 'tour9', 'you13', 'you14', 'you38', 'you39', 'you45', 'you46', 'you55', 'you59'],
  wry: ['tour19', 'you4', 'you5', 'you6', 'you8', 'you11', 'you24', 'you26', 'you34', 'you42', 'you49', 'you61'],
  worried: ['tour13', 'tour15', 'tour18', 'tour20', 'tour22', 'you2', 'you9', 'you20', 'you25', 'you27', 'you28', 'you31', 'you32'],
  scared: ['tour16', 'tour17', 'you10', 'you12', 'you56', 'you58'],
  surprised: ['tour23'],
  angry: ['you1', 'you3', 'you7', 'you35', 'you36', 'you47'],
  hurt: ['you15', 'you16', 'you17', 'you21', 'you22', 'you66'],
  tired: ['tour21', 'tour25', 'you18', 'you19', 'you23', 'you30', 'you33', 'you40', 'you41', 'you57', 'you67'],
  intent: ['you64', 'you65'],
};
export const feelings = Object.fromEntries(Object.entries(said).flatMap(([mood, ids]) => ids.map((id) => [id, mood])));

const second = 30;
const lately = (w, at, seconds) => at !== undefined && w.tick >= at && w.tick - at < seconds * second;
// What the moment does to somebody, without a word. `mate` is whoever goes along with
// the player `p`. Without one it is the player.
export function moodOf(w, p, mate, { winded = 0, drives, shoots, posing } = {}) {
  const act = mate ? mate.act : gestureOf(w, p), car = mate ? mate.way !== 'foot' && occupiedCar(w, p) : occupiedCar(w, p);
  if ((mate ? mate.sits?.pose : p.rest?.kind ?? act?.pose) === 'sleep') return 'asleep';
  if (!mate && (p.fall?.fatal || p.hospitalUntil)) return 'asleep';
  if (!mate && (p.fall || lately(w, p.hitAt, 1.6))) return 'hurt';
  if (car && lately(w, car.impact?.tick, 2) && car.impact.speed > 6) return 'scared';
  if (mate && (p.fall || lately(w, p.hitAt, 4))) return 'scared';
  if (['dance', 'cheer'].includes(act?.kind)) return 'thrilled';
  if (shoots || (p.pursuit && drives)) return 'intent';
  if (p.pursuit) return mate ? 'scared' : 'intent';
  if (act?.kind === 'wave') return 'happy';
  if (lately(w, p.missionResult?.at, 5)) return p.missionResult.reward ? 'happy' : 'worried';
  if (mate && car && !drives && abs(car.v || 0) > 36) return 'scared';
  if (mate && (p.harm || 0) > 0.5) return 'worried';
  // Everybody smiles for a photo.
  if (posing) return 'happy';
  if (winded > 0.45) return 'tired';
  if (w.hour >= 1 && w.hour < 5 && !drives && abs(p.v || 0) < 0.3) return 'sleepy';
  return mate && (mate.way !== 'foot' || dist(mate, p) < 5) ? 'friendly' : 'calm';
}

// One face over time. `step` returns the weight of every shape.
export function countenance(random = Math.random) {
  const held = {}, out = new Float32Array(shapes.length);
  let clock = random() * 9, blinkAt = clock + 1 + random() * 2, glanceAt = 0, aim = [0, 0], eyes = [0, 0];
  let winded = 0, mood = 'calm', afterglow = 0, felt = '', jaw = 0, round = 0, spread = 0, twice = false;
  for (const shape of shapes) held[shape] = 0;
  return {
    get mood() {
      return mood;
    },
    get winded() {
      return winded;
    },
    // `pace` in m/s on their own feet. `talk`: { id, level, bright }, both 0 to 1.
    // For a photo: the eyes open, towards the camera, and nothing under way.
    still: (now) => out.map((_, i) => moods[now][shapes[i]] ?? 0),
    step(dt, { now = 'calm', talk, pace = 0 } = {}) {
      // A replay or a photo can stand still.
      dt = clamp(dt, 0, 0.1);
      clock += dt;
      winded = clamp(winded + (pace > 3.2 ? dt / 22 : -dt / 14));
      if (talk) {
        felt = feelings[talk.id] ?? felt;
        afterglow = 1.4;
      } else if ((afterglow -= dt) <= 0) felt = '';
      const still = now === 'asleep' || now === 'hurt';
      mood = still ? now : felt || now;
      const want = { ...moods[mood] };
      // Out of breath, whatever else is going on.
      const breath = still ? 0 : clamp((winded - 0.25) * 1.6);
      if (breath) {
        want.open = max(want.open ?? 0, breath * (0.24 + 0.15 * sin(clock * 5.2)));
        want.plead = max(want.plead ?? 0, 0.5 * breath);
        want.squint = max(want.squint ?? 0, 0.25 * breath);
      }
      for (const shape of shapes) held[shape] += ((want[shape] ?? 0) - held[shape]) * (1 - exp(-dt * (shape === 'open' ? 9 : 6)));

      // Speech: louder opens the jaw, a bright sound spreads the lips, a dark one rounds them.
      const level = talk ? talk.level : 0, bright = talk ? talk.bright : 0.5;
      jaw += (level - jaw) * (1 - exp(-dt * (level > jaw ? 34 : 20)));
      round += (level * clamp((0.42 - bright) * 2.6) - round) * (1 - exp(-dt * 16));
      spread += (level * clamp((bright - 0.45) * 2) - spread) * (1 - exp(-dt * 16));

      // Two blinks in a row now and then. Nobody blinks in the middle of a scare.
      if (clock > blinkAt + 0.2) {
        twice = !twice && random() < 0.14;
        blinkAt = clock + (twice ? 0.08 : (mood === 'scared' ? 4 : mood === 'tired' || mood === 'sleepy' ? 1.6 : 2.2) + random() * 3.4);
      }
      const t = (clock - blinkAt) / (mood === 'tired' || mood === 'sleepy' ? 0.2 : 0.16);
      const shut = mood === 'asleep' || t < 0 || t > 1 ? 0 : t < 0.4 ? t / 0.4 : 1 - (t - 0.4) / 0.6;

      // The eyes jump from one point to the next, and come back to who they look at.
      if (clock > glanceAt) {
        const away = random() < (talk ? 0.3 : 0.45);
        aim = away ? [(random() - 0.5) * 1.3, (random() - 0.55) * 0.6] : [(random() - 0.5) * 0.16, (random() - 0.5) * 0.1];
        glanceAt = clock + (away ? 0.5 + random() * 0.9 : 1.1 + random() * 2.2);
      }
      for (const i of [0, 1]) eyes[i] += ((mood === 'asleep' ? 0 : aim[i]) - eyes[i]) * (1 - exp(-dt * 30));

      shapes.forEach((shape, i) => (out[i] = held[shape]));
      const set = (shape, value) => (out[shapes.indexOf(shape)] = value);
      const at = (shape) => out[shapes.indexOf(shape)];
      // While talking the jaw belongs to the words, and a wide smile leaves room for them.
      set('open', talk || jaw > 0.02 ? at('open') * 0.35 + jaw * 0.62 : at('open'));
      set('smile', at('smile') * (1 - 0.35 * max(jaw, round)));
      set('pucker', clamp(at('pucker') + 0.85 * round));
      set('wide', clamp(at('wide') + 0.6 * spread));
      set('lift', clamp(at('lift') + 0.35 * jaw * (1 - round)));
      set('raise', clamp(at('raise') + 0.3 * max(0, jaw - 0.45)));
      const closed = at('blink') + (1 - at('blink')) * shut;
      set('blink', closed);
      set('stare', at('stare') * (1 - closed));
      set('squint', at('squint') * (1 - closed));
      set('right', eyes[0]);
      set('up', eyes[1] - 0.12 * at('blink') * (mood === 'asleep' ? 0 : 1));
      return out;
    },
  };
}

// The faces on the screen: the player and who goes along. `faces` has the drawn ones
// of each, as visage() in face.js makes them, and `mouth` what voices.js says.
export function company() {
  const own = countenance(), mate = countenance();
  return ({ w, p, tutor, mouth, delta, photo, drives, shoots, covers }, faces) => {
    const wear = (face, now, drawn, more) => {
      const weights = photo ? face.still(now) : face.step(delta, { now, ...more });
      for (const o of drawn) o?.show(weights);
    };
    const mine = occupiedCar(w, p), talk = (who) => (mouth?.who === who ? mouth : null);
    wear(own, moodOf(w, p, null, { winded: own.winded, drives: !!mine && !drives, shoots, posing: photo }), faces.own, {
      talk: talk('you'), pace: mine || p.boat || p.drone || w.skates?.[p.lot] ? 0 : abs(p.v || 0),
    });
    if (tutor && tutor.way !== 'away')
      wear(mate, moodOf(w, p, tutor, { winded: mate.winded, drives, shoots: covers, posing: photo }), faces.mate, {
        talk: talk('guide'), pace: tutor.way === 'foot' && !tutor.gear ? abs(tutor.v || 0) : 0,
      });
  };
}

// How open the mouth is at one moment of a recording: the strength of the sound and
// how many times it crosses zero, which tells an "ee" or an "s" from an "oh".
export function loudness(samples, rate, at) {
  const size = Math.round(rate * 0.03), from = Math.round(at * rate) - (size >> 1);
  let sum = 0, crossings = 0, before = 0;
  for (let i = max(0, from); i < min(samples.length, from + size); i++) {
    const v = samples[i];
    sum += v * v;
    if (v * before < 0) crossings++;
    if (v) before = v;
  }
  const rms = Math.sqrt(sum / size);
  return { level: clamp((rms - 0.012) / 0.15) ** 0.6, bright: clamp(crossings / size * rate / 2 / 2600) };
}
// Without the recording, syllables of about the right length.
export const syllables = (at) => ({ level: clamp(0.45 + 0.5 * sin(at * 27) + 0.25 * sin(at * 11.3)), bright: 0.5 + 0.4 * sin(at * 7.1) });
