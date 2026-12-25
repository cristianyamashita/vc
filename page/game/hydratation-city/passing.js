// How far aside to pass the slower vehicles on a road, at speed. Everything is
// measured along and across the lane that lane-assist.js keeps.
import { halfLength, halfWidth } from './contacts.js';
import { vehicles } from './dispatch.js';
const { abs, ceil, cos, max, min, sign, sin, sqrt } = Math;

// Metres per second to the side, and how quickly that changes.
const quick = 9, hard = 15;
// Over to `place` and no further, from wherever it is going now.
export function sidle(aside, pace, place, dt) {
  const off = place - aside, goal = sign(off) * min(quick, 4 * abs(off), sqrt(1.4 * hard * abs(off)));
  pace += max(-hard * dt, min(hard * dt, goal - pace));
  return [aside + pace * dt, pace];
}
// Where that takes it, every `beat` of a second.
const beat = 0.06, beats = 40;
function track(aside, pace, place) {
  const steps = [aside];
  for (let i = 0; i < beats; i++) steps.push(([aside, pace] = sidle(aside, pace, place, beat))[0]);
  return steps;
}

// The vehicles around the car that matter within `far` metres: how far ahead
// of it, how far to the right of its lane, their pace both ways, and their size.
export function around(w, c, far, onto) {
  const found = [];
  for (const o of vehicles(w)) {
    if (o === c || o.id === c.id || abs(o.x - c.x) > far || abs(o.z - c.z) > far || o.carrier) continue;
    const q = onto(o);
    if (!q || q.ahead < -14 || q.ahead > far) continue;
    // Not one below the bridge, or above it.
    if (abs(o.y - q.y) > 2) continue;
    const a = o.a - q.a, v = o.v || 0;
    found.push({
      ...q,
      along: v * cos(a),
      across: v * sin(a),
      wide: halfWidth(o) * abs(cos(a)) + halfLength(o) * abs(sin(a)) + halfWidth(c) + 0.55,
      long: halfLength(o) + halfLength(c) + 2,
    });
  }
  return found;
}

// The place across the road, between `lo` and `hi`, that is free of them: the
// lane itself if it can, and otherwise the nearest one. Beyond `middle` are the
// lanes of the others, only used if there is nothing else.
export function passing(items, v, aside, pace, lo, hi, middle) {
  const met = [];
  for (const o of items) {
    const closing = v - o.along;
    if (closing < 1 && o.ahead > o.long) continue;
    const enter = max(0, (o.ahead - o.long) / max(1, closing)), leave = (o.ahead + o.long) / max(1, closing);
    if (leave > 0 && enter < beats * beat) met.push({ ...o, enter, leave });
  }
  if (!met.length) return 0;
  let best = 0, least = Infinity;
  const steps = ceil((hi - lo) / 0.6), places = [0];
  for (let i = 0; i <= steps; i++) places.push(lo + ((hi - lo) * i) / steps);
  for (const place of places) {
    if (place < lo - 0.01 || place > hi + 0.01) continue;
    let cost = abs(place) + 0.5 * abs(place - aside) + (place > middle ? 25 + 2 * (place - middle) : 0);
    const way = track(aside, pace, place);
    for (const { enter, leave, right, across, wide } of met) {
      let near = Infinity;
      for (let i = min(beats, enter / beat | 0); i <= beats && i <= ceil(leave / beat); i++) near = min(near, abs(way[i] - right - across * min(i * beat, 1.5)));
      if (near >= wide) continue;
      // The first one counts most: there is time to think again about the rest.
      const bad = 1.4 - near / wide;
      cost += enter < 1.3 ? (300 * bad) / (0.3 + enter) : (20 * bad) / enter;
    }
    if (cost < least - 0.01) {
      least = cost;
      best = place;
    }
  }
  return best;
}
