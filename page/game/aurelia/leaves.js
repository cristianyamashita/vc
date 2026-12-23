import * as T from 'three';
import { TAU, random } from './world.js';

// Small groups of leaves are drawn into an alpha-tested atlas. Each group is
// attached to a branch in 3D, so turning the map exposes the other side of the tree.
export function leafTexture() {
  const canvas = document.createElement('canvas'),
    n = 384;
  canvas.width = canvas.height = n * 2;
  const c = canvas.getContext('2d'),
    rng = random(2179);
  function ink(k) {
    const shade = Math.round(255 * Math.min(1, k));
    return 'rgb(' + shade + ',' + shade + ',' + shade + ')';
  }
  function line(x, y, u, v, w, lit) {
    c.strokeStyle = ink(lit);
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function ellipse(x, y, w, h, a, lit) {
    c.fillStyle = ink(lit);
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, TAU);
    c.fill();
  }
  c.lineCap = 'round';
  // Broadleaf rosettes, from shaded inner branches to the bright outermost tips.
  for (let j = 0; j < 35; j++) {
    const a = j * 2.399;
    const rad = 135 * Math.sqrt(rng());
    const x = n / 2 + Math.cos(a) * rad,
      y = n * 0.515 + Math.sin(a) * rad;
    line(n * 0.5, n * 0.58, x, y, 4, 0.53);
    for (let i = 0; i < 15; i++) {
      const r = rng() * 37,
        t = rng() * TAU;
      const u = x + Math.cos(t) * r,
        v = y + Math.sin(t) * r;
      ellipse(u, v, 7 + rng() * 5, 14 + rng() * 7, t + 1.07, 0.53 + rng() * 0.41 + (1 - v / n) * 0.16);
    }
  }
  // A drooping fir bough with alternating, tapered side shoots.
  c.save();
  c.translate(n, 0);
  line(192, 12, 183, 347, 6, 0.65);
  for (let i = 0; i < 34; i++) {
    const f = i / 34,
      x = 192 - 11 * f,
      y = f * 315 + 16,
      side = i % 2 ? 1 : -1;
    const span = (78 + 86 * Math.sin(f * 2.84)) * (0.69 + rng() * 0.39) * (1 - f * 0.39);
    const u = x + side * span,
      v = y + (98 + 61 * rng()) * (1 - f * 0.71);
    line(x, y, u, v, 4, 0.69);
    for (let j = 0; j < 31; j++) {
      const t = j / 31,
        a = x + (u - x) * t,
        b = y + (v - y) * t,
        dx = (rng() - 0.22) * side * (41 - 18 * t);
      line(a, b, a + dx, Math.min(n - 7, b + 19 + rng() * 39), 2.5 + rng() * 3, 0.57 + 0.38 * rng() + 0.11 * t);
    }
  }
  c.restore();
  // Individual wheat stalks with paired awns. Rooted on a common baseline.
  c.save();
  c.translate(0, n);
  for (let i = 0; i < 32; i++) {
    const x = 55 + rng() * 274,
      y = 37 + rng() * 128,
      dx = (rng() - 0.5) * 91;
    const brightness = 0.63 + 0.32 * rng();
    line(x, n - 5, x + dx, y + 24, 4.7, brightness);
    for (let j = 0; j < 5; j++) {
      const s = j % 2 ? 1 : -1,
        base = n - 21 - rng() * (n - y - 93);
      line(
        x + (dx * (n - base)) / (n - y),
        base,
        x + (dx * (n - base)) / (n - y) + s * 26,
        base - 45,
        4.3,
        brightness * 0.75,
      );
    }
    for (let j = 0; j < 8; j++) {
      const k = j % 2 ? 1 : -1;
      ellipse(x + dx * (1 - j * 0.019) + k * 4.3, y + j * 5.5, 4.7, 9.1, k * 0.445, brightness + 0.11);
      line(x + dx + k * 7, y + j * 5.5, x + dx + k * 11, y + j * 5.5 - 21, 1.4, 1);
    }
    ellipse(x + dx, y - 4, 4.1, 9.3, -dx / 100, 0.94);
  }
  c.restore();
  c.save();
  c.translate(n, n);
  for (let i = 0; i < 86; i++) {
    const x = rng() * 264 + 60,
      y = rng() * 217 + 22,
      dx = (rng() - 0.5) * 113;
    c.beginPath();
    c.moveTo(x - 6, n - 5);
    c.quadraticCurveTo(x - 7, n * 0.43, x + dx, y);
    c.quadraticCurveTo(x + 9, n * 0.61, x + 6, n - 5);
    c.fillStyle = ink(0.63 + rng() * 0.37);
    c.fill();
  }
  c.restore();
  const tex = new T.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}
