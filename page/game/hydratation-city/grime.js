import * as T from 'three';
import { random, clamp } from './world.js';

// Seamless noise for everything that ages. Red: blotches. Green: streaks that
// run down a wall. Blue: small chips. Each channel spreads over the whole
// range, half of it above 0.5.
const S = 256;
function layer(seed, octaves) {
  const field = new Float32Array(S * S);
  for (const [across, down, weight] of octaves) {
    const rng = random(seed++ * 7717);
    const grid = Float32Array.from({ length: across * down }, rng);
    const at = (i, j) => grid[(j % down) * across + (i % across)];
    for (let y = 0; y < S; y++) {
      const v = (y * down) / S, j = Math.floor(v), b = v - j, f = b * b * (3 - 2 * b);
      for (let x = 0; x < S; x++) {
        const u = (x * across) / S, i = Math.floor(u), a = u - i, e = a * a * (3 - 2 * a);
        const top = at(i, j) * (1 - e) + at(i + 1, j) * e, low = at(i, j + 1) * (1 - e) + at(i + 1, j + 1) * e;
        field[y * S + x] += weight * (top * (1 - f) + low * f);
      }
    }
  }
  // Rank the values so that every threshold covers a known share.
  const sorted = Float32Array.from(field).sort();
  const low = sorted[Math.floor(S * S * 0.01)], mid = sorted[(S * S) / 2], high = sorted[Math.floor(S * S * 0.99)];
  return field.map((v) => clamp(v < mid ? (0.5 * (v - low)) / (mid - low) : 0.5 + (0.5 * (v - mid)) / (high - mid), 0, 1));
}

function draw() {
  const blotch = layer(3, [[5, 5, 1], [11, 11, 0.55], [23, 23, 0.3], [64, 64, 0.14]]);
  const streak = layer(17, [[40, 3, 1], [90, 6, 0.7], [128, 12, 0.35]]);
  const chip = layer(29, [[24, 24, 1], [60, 60, 0.8], [128, 128, 0.6]]);
  const data = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) data.set([blotch[i] * 255, streak[i] * 255, chip[i] * 255, 255], i * 4);
  const map = new T.DataTexture(data, S, S);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
export const grime = { value: draw() };
