// The drawn lean of a motorcycle and the steering wheel move little by little.
import assert from 'node:assert/strict';
import { bikeLean, glide, wheelTurn } from '../../../page/game/hydratation-city/glide.js';

// Seconds until `state` is within 5% of the whole way from `target`.
function time(state, target, spec, fps) {
  for (let i = 1; i < fps * 20; i++) {
    const at = glide(state, target, 1 / fps, spec);
    assert(Math.abs(at) <= spec.full * 1.01, 'passes the end');
    if (Math.abs(at - target) < spec.full * 0.05) return i / fps;
  }
  assert.fail('never arrives');
}
for (const fps of [30, 60, 120]) for (const side of [-1, 1]) {
  for (const [name, spec, low, high, home] of [['lean', bikeLean, 3, 4, 2], ['wheel', wheelTurn, 1, 3, 1.8]]) {
    const state = { at: 0 }, out = time(state, side * spec.full, spec, fps), back = time(state, 0, spec, fps);
    assert(out >= low && out <= high, `${name} takes ${out} s`);
    assert(back < home && back < out, `${name} returns in ${back} s`);
    if (fps === 60 && side > 0) console.log(name, out.toFixed(2), back.toFixed(2));
  }
}
assert.equal(glide({}, 0.4, 1 / 60, wheelTurn), 0.4);
console.log('PASS gradual lean and steering wheel');
