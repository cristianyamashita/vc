// What home-view.js needs to draw the floors of work-rooms.js: the colours of each kind
// of building and the pieces that no home has. Where the view through the windows is
// photographed from is told by `workSite`, also for the shops.
import * as T from 'three';
import { storeyAt, toMap, towerOf } from './towers.js';
import { height } from './world.js';

const { PI, abs, cos, floor, max, min, round, sin } = Math;
const top = 3.1, ink = 0x24292c, steel = 0xc3cacc, white = 0xf6f4ee, paper = 0xfaf5e6;
const offices = [
  { wall: 0xe9e8e3, wood: 0xa97c50, dark: 0x3a4046, accent: 0x2f6f73, second: 0xe0a24a, carpet: 0x59676b },
  { wall: 0xeceae2, wood: 0x8a6242, dark: 0x3d2f26, accent: 0xa8502f, second: 0x3f6f6a, carpet: 0x6d6258 },
  { wall: 0xe6eaec, wood: 0xc49a68, dark: 0x2f3a46, accent: 0x36577e, second: 0xd9a441, carpet: 0x46566a },
  { wall: 0xebece3, wood: 0xb48a5a, dark: 0x3a4436, accent: 0x4f7a55, second: 0xd98a4a, carpet: 0x5c6a5a },
  { wall: 0xeae5e6, wood: 0x7b5a44, dark: 0x33292e, accent: 0x7a3348, second: 0xc7a45a, carpet: 0x5e5560 },
];
const common = { sheet: 0xf7f6f1, cabinet: 0xdfe3e2, worktop: 0xf2f1ec, tiles: 0xdfe6e6, planks: ['#b48a5a', '#bd935f', '#a97f52'] };
const own = {
  clinic: { wall: 0xedf3f1, wood: 0xc9ab82, dark: 0x2f4f4d, accent: 0x147571, second: 0x6fb7a8, carpet: 0x8fb0aa, tiles: 0xcfe6e0 },
  precinct: { wall: 0xe4e6e8, wood: 0x8a6a4c, dark: 0x1e2c3e, accent: 0x183960, second: 0xd9a441, carpet: 0x4a586a },
  terminal: { wall: 0xe9ecec, wood: 0xb48a5a, dark: 0x173043, accent: 0x1f5f78, second: 0xe0a12f, carpet: 0x4a5a66 },
  rental: { wall: 0xeef1f4, wood: 0xc49a68, dark: 0x163c5c, accent: 0x1161b4, second: 0x3da9ff, carpet: 0x4a5a66 },
  racing: { wall: 0xdfe1e2, wood: 0x6a6f73, dark: 0x1e2226, accent: 0xb5272b, second: 0xf0c23a, carpet: 0x4a4f54 },
  mechanic: { wall: 0xd3d9da, wood: 0x6a7378, dark: 0x1c2a33, accent: 0x1f8f9a, second: 0xe08a2f, carpet: 0x4a4f54 },
  cargo: { wall: 0xdcdcd6, wood: 0xa97c50, dark: 0x23303a, accent: 0xd98f2f, second: 0x3a6f8a, carpet: 0x4a4f54 },
  contraband: { wall: 0xa9a499, wood: 0x7a5838, dark: 0x24292c, accent: 0xa8502f, second: 0xc79a3c, carpet: 0x4a4f54 },
};
export const workLook = ({ a, work }) => ({ ...common, ...(own[work] ?? offices[a.id % offices.length]) });

// Where a room really is, for the view through its windows: the height of its floor and
// of the ground, and the place of the camera in front of each side. 0 is the front, 1 the
// back, 2 the left and 3 the right side.
export function workSite({ a, level, width, depth, work, home, windows }) {
  const { b, nx, nz } = a, t = towerOf.get(b), L = width / 2;
  const at = (u, f) => ({ x: a.cx + nz * u + nx * f, z: a.cz - nx * u + nz * f });
  const street = at(0, 2), ground = height(street.x, street.z), story = t?.avenue ? level - 1 : level;
  const real = t && story >= 0 ? storeyAt(t, story) : ground + 0.12;
  const site = { nx, nz, floor: real, ground, middle: { x: a.cx, z: a.cz }, box: [-L, -depth, L, 0], upright: level ? 0 : t && work ? 14 : 8 };
  // A bay of the avenue has glass to the street only.
  if (!work && !home) return { ...site, upright: level ? 24 : site.upright, sides: [0], reach: 0, spot: () => at(0, level ? 0.9 : 0.45) };
  const used = ['front', 'back', 'left', 'right'].flatMap((name, i) => (windows.some((o) => o.side === name) || (home && i < 2) ? [i] : []));
  const here = t?.volumes.filter((v) => !v.extra && v.from < story + 1 && v.to > max(0, story)) ?? [], points = here.flatMap((v) => v.poly);
  const edge = (i, s) => (points.length ? max(...points.map((p) => s * p[i])) : 0), out = (free) => min(1.9, max(0.5, (free ?? 6) / 2));
  const [front, back, lhs, rhs] = t ? [edge(1, 1) - t.d, edge(1, -1) - t.d, edge(0, -1), edge(0, 1)] : [0, 0, L, L];
  return {
    ...site, sides: used, reach: max(0, L - 2), long: max(0, depth / 2 - 2),
    spot(u, i) {
      if (i > 1) {
        const s = i > 2 ? 1 : -1, f = -depth / 2 + u;
        return { ...at(s * ((s < 0 ? lhs : rhs) + out(t?.free[s < 0 ? 'left' : 'right'])), f), seem: at(s * (L + 0.7), f) };
      }
      return { ...at(u, i ? -depth - back - out(t?.free.back) : front + out(t?.free.front)), seem: at(u, i ? -depth - 0.7 : 0.7) };
    },
  };
}

// Drawn like the pieces of resort-view.js: the front towards +z, `w` across, `d` deep.
export function workplace({ k, c }) {
  const dim = (color, by) => new T.Color(color).multiplyScalar(by).getHex(), skin = 0x3a4046;
  const frame = (color, w, h, d, t = 0.05) => { for (const x of [-1, 1]) for (const z of [-1, 1]) k(color, x * (w / 2 - t / 2), h / 2, z * (d / 2 - t / 2), t, h, t, 'box', 'metal'); };
  const wheel = (x, y, z, r, wide = 0.22) => (k(0x1d2022, x, y, z, 2 * r, wide, 2 * r, 'cylinder', 'matte', 0, 0, PI / 2), k(steel, x, y, z, r * 1.1, wide + 0.012, r * 1.1, 'cylinder', 'metal', 0, 0, PI / 2));
  // An office chair at (x, z) that looks to z * s
  const chair = (x, z, s, color = c.accent) => {
    k(color, x, 0.47, z, 0.48, 0.09, 0.46, 'rounded'), k(color, x, 0.82, z - s * 0.22, 0.44, 0.52, 0.07, 'rounded');
    k(skin, x, 0.26, z, 0.06, 0.36, 0.06, 'cylinder', 'metal'), k(skin, x, 0.05, z, 0.5, 0.04, 0.07), k(skin, x, 0.05, z, 0.07, 0.04, 0.5);
  };
  const monitor = (x, y, z, s, w = 0.56) => {
    k(ink, x, y + 0.3, z, w, 0.33, 0.03, 'box', 'polished'), k(0x5f93a6, x, y + 0.3, z + s * 0.018, w - 0.04, 0.29, 0.004, 'box', 'lit');
    k(ink, x, y + 0.08, z, 0.05, 0.16, 0.04), k(ink, x, y + 0.008, z, 0.2, 0.014, 0.16);
    k(0xd9dcdc, x, y + 0.01, z + s * 0.24, 0.4, 0.016, 0.13);
  };
  const boxes = (w, h, d, seed, gap = 0.4) => {
    const n = max(2, round(h / 0.5));
    for (const s of [-1, 1]) for (const f of [-1, 1]) k(skin, s * (w / 2 - 0.02), h / 2, f * (d / 2 - 0.02), 0.04, h, 0.04, 'box', 'metal');
    for (let i = 0; i < n; i++) {
      const y = 0.1 + (i * (h - 0.1)) / n;
      k(steel, 0, y, 0, w, 0.03, d, 'box', 'metal');
      for (let x = -w / 2 + 0.06, j = seed + i * 3; x < w / 2 - 0.2; j++) {
        const wide = min(0.24 + 0.08 * (j % 3), w / 2 - 0.04 - x), tall = min(gap, (h - 0.1) / n - 0.1) * (0.6 + 0.13 * (j % 4));
        if (j % 7 !== 5) k([0xb98d5c, 0xc9a06d, white, c.accent, 0xa87c4e][j % 5], x + wide / 2, y + 0.02 + tall / 2, 0, wide - 0.03, tall, d - 0.1);
        x += wide;
      }
    }
  };
  function car(tone, y, racing) {
    const r = 0.33;
    const roof = racing ? 1.12 : 1.38, back = racing ? -0.35 : -0.3, long = racing ? 1.5 : 1.95;
    k(tone, 0, y + 0.52, 0, 1.78, 0.46, 4.3, 'rounded', 'polished'), k(ink, 0, y + 0.28, 0, 1.68, 0.16, 4.1), k(dim(tone, 0.86), 0, y + 0.74, 1.3, 1.5, 0.1, 1.5, 'rounded', 'polished', 0.05);
    // Windows all around, the roof on its posts
    k(0x26343c, 0, y + (roof + 0.72) / 2, back, 1.48, roof - 0.72, long, 'rounded', 'polished'), k(tone, 0, y + roof, back - 0.05, 1.32, 0.09, long * 0.72, 'rounded', 'polished');
    for (const s of [-1, 1]) {
      for (const [z, lean] of [[long / 2 - 0.02, 0.62], [-long / 2 + 0.02, -0.5]]) k(tone, s * 0.69, y + (roof + 0.74) / 2, back + z * 0.9, 0.07, roof - 0.62, 0.08, 'box', 'polished', -lean);
      k(tone, s * 0.72, y + (roof + 0.74) / 2, back, 0.06, roof - 0.7, 0.08, 'box', 'polished'), k(ink, s * 0.9, y + 0.56, back, 0.01, 0.34, 0.015), k(steel, s * 0.9, y + 0.62, back - 0.25, 0.02, 0.03, 0.16, 'box', 'metal'), k(tone, s * 0.98, y + 0.84, back + long / 2 - 0.1, 0.2, 0.12, 0.1, 'rounded', 'polished');
      for (const z of [-1.35, 1.35]) k(0x15181a, s * 0.83, y + 0.42, z, 0.16, 0.78, 0.84, 'cylinder', 'matte', 0, 0, PI / 2);
    }
    for (const s of [-1, 1]) {
      for (const z of [-1.35, 1.35]) wheel(s * 0.84, y + r, z, r);
      k(0xfff3d6, s * 0.62, y + 0.5, 2.13, 0.34, 0.1, 0.06, 'box', 'lit'), k(0xc4302a, s * 0.62, y + 0.52, -2.13, 0.36, 0.1, 0.06, 'box', 'lit');
    }
    if (!racing) return;
    k(ink, 0, y + 1.02, -1.95, 1.7, 0.04, 0.34, 'box', 'polished'), k(ink, 0, y + 0.2, 2.16, 1.8, 0.04, 0.3);
    for (const s of [-1, 1]) k(ink, s * 0.6, y + 0.82, -1.95, 0.04, 0.4, 0.2), k(white, s * 0.24, y + 0.8, 1.3, 0.2, 0.012, 1.44, 'box', 'matte', 0.05), k(white, s * 0.905, y + 0.52, -0.3, 0.012, 0.32, 0.6);
  }
  const tyre = (x, y, z, tilt) => k(0x1d2022, x, y, z, 0.66, 0.9, 0.66, 'ring', 'matte', tilt ? 0 : 0, 0, tilt ? PI / 2 : 0);
  return {
    // Four places with two screens on each side
    pod(w) {
      const long = w, deep = 1.5;
      k(c.worktop, 0, 0.73, 0, long, 0.04, deep, 'box', 'polished');
      for (const x of [-1, 0, 1]) k(skin, x * (long / 2 - 0.05), 0.36, 0, 0.05, 0.72, deep - 0.1, 'box', 'metal');
      k(c.accent, 0, 0.95, 0, long - 0.1, 0.42, 0.04, 'rounded');
      for (const x of [-0.8, 0.8]) for (const s of [-1, 1]) {
        monitor(x, 0.75, s * 0.24, s), chair(x, s * 1.02, -s);
        k(white, x + 0.52, 0.76, s * 0.45, 0.22, 0.02, 0.3), k([c.second, white, c.accent][round(abs(x * 3 + s)) % 3], x - 0.5, 0.8, s * 0.3, 0.08, 0.1, 0.08, 'cylinder', 'polished');
        k(0xd5d8d6, x + 0.5, 0.3, s * 0.4, 0.38, 0.56, 0.5, 'box', 'polished');
      }
    },
    meeting(w) {
      const n = max(1, floor((w - 0.5) / 0.78));
      k(c.wood, 0, 0.73, 0, w - 0.3, 0.05, 1.25, 'rounded', 'polished'), k(ink, 0, 0.765, 0, min(1.2, w * 0.3), 0.012, 0.16);
      for (const s of [-1, 1]) k(skin, s * (w / 2 - 0.6), 0.36, 0, 0.1, 0.7, 0.8, 'box', 'metal');
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const x = (i - (n - 1) / 2) * 0.78;
        chair(x, s * 0.98, -s);
        if ((i + (s > 0)) % 2) k(0x9aa3a6, x, 0.765, s * 0.38, 0.32, 0.016, 0.22, 'box', 'metal'), k(ink, x, 0.87, s * 0.27, 0.32, 0.2, 0.012, 'box', 'polished');
        else k(white, x, 0.76, s * 0.4, 0.21, 0.01, 0.29);
      }
    },
    bars(w, d, h) {
      const long = max(w, d), n = round(long / 0.13);
      for (let i = 0; i <= n; i++) k(0x59636a, (i / n - 0.5) * (long - 0.03), h / 2, 0, 0.026, h, 0.026, 'cylinder', 'metal');
      for (const y of [0.05, 1.05, h - 0.05]) k(0x59636a, 0, y, 0, long, 0.07, 0.05, 'box', 'metal');
    },
    screen(w) {
      k(ink, 0, 1.6, 0, w, w * 0.56, 0.06, 'box', 'polished'), k(0x3f7f95, 0, 1.6, 0.034, w - 0.07, w * 0.56 - 0.07, 0.004, 'box', 'lit');
      for (let i = 0; i < 4; i++) k([0xe9f3f3, c.second, 0x8fd0c8, 0xe9f3f3][i], (i - 1.5) * w * 0.17, 1.6 - w * 0.2 + w * 0.05 * (i + 1), 0.039, w * 0.1, w * 0.1 * (i + 1), 0.003, 'box', 'lit');
    },
    whiteboard(w) {
      k(0x9aa3a6, 0, 1.55, -0.01, w, 1.1, 0.03, 'box', 'metal'), k(0xffffff, 0, 1.55, 0.01, w - 0.07, 1.03, 0.01, 'box', 'polished'), k(0x9aa3a6, 0, 0.99, 0.05, w * 0.6, 0.02, 0.09, 'box', 'metal');
      for (let i = 0; i < 4; i++) k([0x36577e, 0xa8402f, 0x36577e, 0x4f7a55][i], -w * 0.2 + 0.07 * i, 1.85 - i * 0.14, 0.018, w * (0.42 - 0.07 * (i % 3)), 0.016, 0.002);
      for (let i = 0; i < 5; i++) k([0xf5d76a, 0xf0a3b0, 0x9fd6c0][i % 3], w * 0.3 + 0.13 * (i % 2), 1.85 - 0.15 * (i >> 1), 0.018, 0.1, 0.1, 0.003);
    },
    copier(w, d, h) {
      k(0xe3e6e5, 0, h * 0.42, 0, w * 0.72, h * 0.84, d, 'rounded', 'polished'), k(skin, 0, h * 0.9, 0, w * 0.72, h * 0.14, d * 0.9, 'rounded'), k(0x5f93a6, w * 0.2, h * 0.99, d * 0.3, 0.24, 0.02, 0.14, 'box', 'lit', 0.5);
      for (const y of [0.2, 0.4]) k(0xcfd4d3, 0, y, d / 2, w * 0.66, 0.16, 0.02), k(skin, 0, y + 0.04, d / 2 + 0.012, 0.2, 0.02, 0.02);
      k(0xd5d8d6, -w * 0.43, h * 0.66, 0, w * 0.14, 0.03, d * 0.6), k(white, -w * 0.43, h * 0.69, 0, 0.13, 0.03, 0.3);
    },
    cooler(w, d, h) {
      k(0xeef1f1, 0, h * 0.37, 0, w * 0.84, h * 0.74, d * 0.84, 'rounded', 'polished'), k(0x8ec9e8, 0, h * 0.88, 0, w * 0.7, h * 0.28, d * 0.7, 'cylinder', 'water');
      for (const s of [-1, 1]) k(s < 0 ? 0x3a6fb0 : 0xc4452f, s * 0.07, h * 0.6, d * 0.42, 0.04, 0.06, 0.06);
      k(skin, 0, h * 0.5, d * 0.41, w * 0.5, 0.02, 0.1);
    },
    cabinet(w, d, h) {
      const n = max(1, round(w / 0.46)), rows = 3;
      k(c.cabinet, 0, h / 2, 0, w, h, d - 0.02, 'box', 'polished'), k(c.wood, 0, h + 0.01, 0, w + 0.02, 0.03, d);
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) k(dim(c.cabinet, 0.94), (i + 0.5 - n / 2) * (w / n), (j + 0.5) * (h / rows), d / 2 - 0.005, w / n - 0.03, h / rows - 0.03, 0.02, 'box', 'polished'), k(skin, (i + 0.5 - n / 2) * (w / n), (j + 0.72) * (h / rows), d / 2 + 0.012, 0.14, 0.02, 0.02, 'box', 'metal');
      for (let i = 0; i < 4; i++) k([c.accent, white, c.second, c.dark][i], -w * 0.3 + i * 0.07, h + 0.16, 0, 0.055, 0.28, 0.24);
    },
    stock: (w, d, h) => boxes(w, h, d, round(w * 10)),
    racking(w, d, h) {
      for (const x of [-1, 1]) for (const z of [-1, 1]) k(c.accent, x * (w / 2 - 0.04), h / 2, z * (d / 2 - 0.04), 0.08, h, 0.08, 'box', 'metal');
      for (let i = 0; i < 3; i++) {
        const y = 0.08 + i * 0.95;
        for (const z of [-1, 1]) k(0xd9772f, 0, y, z * (d / 2 - 0.05), w, 0.1, 0.05, 'box', 'metal');
        for (const x of [-0.5, 0.5]) {
          const tall = [0.62, 0.5, 0.56, 0.4][(i * 2 + (x > 0)) % 4];
          k(0xa97c50, x * w * 0.5, y + 0.1, 0, w * 0.44, 0.1, d - 0.08), k([0xc9a06d, 0xb98d5c, 0x8fa6ad][(i + (x > 0)) % 3], x * w * 0.5, y + 0.15 + tall / 2, 0, w * 0.4, tall, d - 0.16), k(0xe9dcc0, x * w * 0.5, y + 0.15 + tall / 2, 0, 0.07, tall + 0.006, d - 0.15);
        }
      }
    },
    rack(w, d, h) {
      k(0x1d2124, 0, h / 2, 0, w - 0.02, h, d, 'box', 'polished');
      for (let i = 0; i < 9; i++) k(0x343b40, 0, 0.2 + i * 0.2, d / 2, w - 0.1, 0.16, 0.02, 'box', 'metal'), k(i % 3 ? 0x4fe08a : 0x4fb4ff, -w * 0.3, 0.2 + i * 0.2, d / 2 + 0.012, 0.03, 0.02, 0.006, 'box', 'lit'), k(0xf0b23a, -w * 0.2, 0.2 + i * 0.2, d / 2 + 0.012, 0.02, 0.02, 0.006, 'box', 'lit');
    },
    locker(w, d, h) {
      const n = max(2, round(w / 0.4));
      k(dim(c.accent, 0.8), 0, h / 2, 0, w, h, d - 0.02);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5 - n / 2) * (w / n);
        k(c.accent, x, h / 2 + 0.03, d / 2 - 0.005, w / n - 0.02, h - 0.12, 0.02, 'box', 'polished'), k(steel, x + w / n / 2 - 0.07, 1.05, d / 2 + 0.014, 0.025, 0.12, 0.02, 'box', 'metal');
        for (const y of [1.7, 1.64, 1.58]) k(dim(c.accent, 0.6), x, y, d / 2 + 0.008, 0.18, 0.014, 0.006);
      }
    },
    vending(w, d, h) {
      k(c.accent, 0, h / 2, 0, w, h, d, 'rounded', 'polished'), k(0xdff0f2, -w * 0.1, h * 0.6, d / 2, w * 0.68, h * 0.6, 0.02, 'box', 'lit');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) k([0xc4452f, 0xe0a24a, 0x3a6fb0, 0x4f8f48, white][(i * 2 + j) % 5], -w * 0.1 + (i - 2) * w * 0.12, h * 0.38 + j * 0.27, d / 2 + 0.014, 0.065, 0.16, 0.02);
      k(ink, w * 0.37, h * 0.6, d / 2 + 0.004, w * 0.14, 0.4, 0.016, 'box', 'polished'), k(ink, -w * 0.1, 0.24, d / 2 + 0.004, w * 0.6, 0.18, 0.016);
    },
    // A cubicle with its door ajar
    stall(w, d, h) {
      for (const s of [-1, 1]) k(c.accent, s * (w / 2 - 0.015), h / 2 + 0.08, 0, 0.03, h - 0.16, d);
      k(dim(c.accent, 1.15), -0.2, h / 2 + 0.08, d / 2 - 0.02, 0.5, h - 0.16, 0.03), k(steel, 0.02, 1, d / 2 + 0.005, 0.03, 0.1, 0.03, 'box', 'metal');
      k(0xffffff, 0, 0.6, -d / 2 + 0.12, 0.42, 0.42, 0.18, 'rounded', 'polished'), k(0xffffff, 0, 0.21, -d / 2 + 0.42, 0.3, 0.4, 0.5, 'rounded', 'polished'), k(0xffffff, 0, 0.43, -d / 2 + 0.45, 0.4, 0.07, 0.52, 'sphere', 'polished');
      k(white, w / 2 - 0.08, 0.75, -d / 2 + 0.5, 0.1, 0.11, 0.11, 'cylinder', 'matte', PI / 2);
    },
    turnstile(w, d, h) {
      k(0xb9c2c5, 0, h / 2, 0, w, h, d, 'rounded', 'metal'), k(0x4fe08a, 0, h + 0.006, d * 0.3, w * 0.5, 0.012, 0.1, 'box', 'lit'), k(0xffffff, 0, h * 0.7, 0, 0.02, h * 0.9, d * 0.5, 'box', 'glass');
    },
    waitrow(w, d) {
      const n = max(1, round(w / 0.6));
      k(skin, 0, 0.36, 0, w - 0.1, 0.06, 0.07, 'box', 'metal');
      for (const s of [-1, 1]) k(skin, s * (w / 2 - 0.3), 0.18, 0, 0.05, 0.36, 0.05, 'box', 'metal'), k(skin, s * (w / 2 - 0.3), 0.02, 0, 0.06, 0.03, d * 0.9, 'box', 'metal');
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.6; k(c.accent, x, 0.43, 0.04, 0.52, 0.06, 0.46, 'rounded', 'polished'), k(c.accent, x, 0.72, -0.21, 0.52, 0.48, 0.05, 'rounded', 'polished', -0.14); }
    },
    wardbed(w, d, h) {
      k(steel, 0, 0.4, 0, w - 0.16, 0.08, d - 0.1, 'box', 'metal'), k(white, 0, 0.56, 0, w - 0.1, 0.2, d - 0.14, 'rounded'), k(c.second, 0, 0.64, 0.3, w - 0.06, 0.08, d - 0.86, 'rounded');
      k(0xffffff, 0, 0.72, -d / 2 + 0.36, w * 0.6, 0.12, 0.36, 'rounded', 'matte', -0.2);
      for (const s of [-1, 1]) { k(c.accent, 0, h / 2 + 0.1, s * (d / 2 - 0.03), w - 0.1, s < 0 ? 0.7 : 0.4, 0.05, 'rounded', 'polished'); for (const x of [-1, 1]) wheel(x * (w / 2 - 0.12), 0.08, s * (d / 2 - 0.15), 0.08, 0.05); k(steel, s * (w / 2 - 0.03), 0.84, -0.3, 0.025, 0.03, 0.9, 'box', 'metal'); }
      // The panel on the wall behind it
      k(0xdfe6e6, 0, 1.5, -d / 2 + 0.03, w + 0.3, 0.16, 0.06, 'box', 'polished'), k(0xfff0cf, 0, 1.6, -d / 2 + 0.05, w, 0.03, 0.06, 'box', 'lit'), k(0x4fe08a, 0.3, 1.5, -d / 2 + 0.065, 0.05, 0.05, 0.01, 'box', 'lit');
    },
    cart(w, d, h) {
      k(steel, 0, h / 2, 0, 0.04, h, 0.04, 'cylinder', 'metal'), k(steel, 0, 0.06, 0, w, 0.04, d, 'box', 'metal'), k(white, 0, h * 0.48, 0, w - 0.06, 0.03, d - 0.06, 'box', 'polished');
      k(ink, 0, h - 0.06, 0.05, w - 0.06, 0.32, 0.07, 'box', 'polished');
      for (let i = 0; i < 3; i++) k([0x4fe08a, 0x4fb4ff, 0xf0d23a][i], 0, h + 0.03 - i * 0.09, 0.088, w - 0.16, 0.014, 0.004, 'box', 'lit');
    },
    medicine(w, d, h) {
      k(white, 0, h / 2, 0, w, h, d - 0.02, 'box', 'polished');
      const n = max(2, round(w / 0.5));
      for (let j = 0; j < 4; j++) for (let i = 0; i < w / 0.13 - 1; i++) k([0x3a8f8a, 0xe07a4a, 0xffffff, 0x4f8fc8, 0xf0c95a][(i * 3 + j) % 5], -w / 2 + 0.12 + i * 0.13, 0.94 + j * 0.25, d / 2 - 0.05, 0.09, 0.15, 0.07);
      for (let i = 0; i < n; i++) k(0xdfe6e6, (i + 0.5 - n / 2) * (w / n), 0.42, d / 2 - 0.004, w / n - 0.03, 0.76, 0.02, 'box', 'polished');
      k(0xffffff, 0, 1.36, d / 2, w - 0.04, 1.02, 0.012, 'box', 'glass');
    },
    scanner(w, d, h) {
      k(white, 0, h / 2, -d * 0.2, w, h, 1.2, 'rounded', 'polished'), k(0x1d2022, 0, 1.06, -d * 0.2 + 0.1, 0.94, 1.08, 0.94, 'cylinder', 'matte', PI / 2), k(c.second, 0, 1.06, -d * 0.2 + 0.58, 1.1, 0.1, 1.1, 'ring', 'lit', PI / 2);
      k(steel, 0, 0.35, d * 0.22, 0.5, 0.7, 1.4, 'rounded', 'metal'), k(white, 0, 0.76, d * 0.1, 0.6, 0.1, 2.5, 'rounded', 'polished'), k(c.accent, 0, 0.83, d * 0.2, 0.5, 0.05, 1.9, 'rounded');
    },
    optable(w, d, h) {
      k(steel, 0, h * 0.35, 0, 0.36, h * 0.7, 0.5, 'rounded', 'metal'), k(steel, 0, 0.04, 0, 0.6, 0.08, 0.9, 'rounded', 'metal'), k(c.accent, 0, h * 0.82, 0, w * 0.66, 0.13, d, 'rounded');
      for (const s of [-1, 1]) { k(steel, s * 0.4, 2.62, 0, 0.05, top - 2.3, 0.05, 'cylinder', 'metal'), k(white, s * 0.4, 2.24, 0, 0.72, 0.1, 0.72, 'disk', 'polished'); for (let i = 0; i < 5; i++) k(0xfffbe8, s * 0.4 + 0.2 * cos(i * 1.257), 2.185, 0.2 * sin(i * 1.257), 0.16, 0.02, 0.16, 'disk', 'lit'); }
    },
    labbench(w, d, h) {
      const n = max(2, round(w / 0.6));
      k(c.cabinet, 0, h / 2, -0.02, w, h - 0.1, d - 0.06), k(c.worktop, 0, h - 0.02, 0, w + 0.02, 0.05, d + 0.02, 'box', 'polished');
      for (let i = 0; i < n; i++) k(dim(c.cabinet, 1.05), (i + 0.5 - n / 2) * (w / n), h / 2, d / 2 - 0.045, w / n - 0.02, h - 0.2, 0.02, 'box', 'polished');
      k(white, -w * 0.3, h + 0.1, -0.05, 0.26, 0.2, 0.3, 'rounded', 'polished'), k(ink, -w * 0.3, h + 0.27, 0, 0.09, 0.24, 0.09, 'cylinder', 'matte', 0.4);
      for (let i = 0; i < 5; i++) k([0x8fd0e0, 0xe89a8a, 0xbfe0a0][i % 3], i * 0.12, h + 0.07, -0.12, 0.06, 0.14, 0.06, 'cylinder', 'polished');
      k(steel, w * 0.34, h + 0.05, 0.02, 0.34, 0.1, 0.24, 'box', 'metal');
    },
    bunk(w, d, h) {
      for (const y of [0.38, h - 0.3]) k(0x59636a, 0, y, 0, w, 0.06, d, 'box', 'metal'), k(0x8a98a3, 0, y + 0.1, 0, w - 0.06, 0.13, d - 0.08, 'rounded'), k(white, -w / 2 + 0.25, y + 0.2, 0, 0.36, 0.1, d * 0.6, 'rounded');
      frame(0x59636a, w, h, d);
    },
    guns(w, d, h) {
      k(0x2b333a, 0, h / 2, -d / 2 + 0.06, w, h, 0.1), k(0x2b333a, 0, 0.3, 0, w, 0.6, d, 'box', 'polished');
      for (let i = 0; i < 6; i++) { const x = (i - 2.5) * (w / 6.6); k(ink, x, 1.24, -d / 2 + 0.2, 0.045, 0.72, 0.06, 'box', 'metal'), k(0x6b4630, x, 0.8, -d / 2 + 0.2, 0.06, 0.26, 0.09); }
      for (let i = 0; i < 3; i++) k(c.accent, (i - 1) * 0.48, 0.72, 0.06, 0.34, 0.2, 0.24, 'rounded');
    },
    // Airport, rental and garages
    checkin(w, d, h) {
      k(c.accent, 0, h / 2, 0.1, w, h, d * 0.6, 'box', 'polished'), k(white, 0, h, 0.06, w + 0.06, 0.05, d * 0.8, 'box', 'polished'), k(c.second, 0, 0.1, 0.1 + d * 0.3 + 0.01, w, 0.05, 0.02, 'box', 'lit');
      for (const s of [-1, 1]) monitor(s * w * 0.25, h + 0.02, -0.16, -1, 0.5), k(0x2b3236, s * w * 0.25, 2.46, 0, 1.1, 0.36, 0.08, 'box', 'polished'), k(s < 0 ? 0xffd66b : 0x8fe0ff, s * w * 0.25, 2.46, 0.045, 0.94, 0.1, 0.006, 'box', 'lit'), k(skin, s * w * 0.25, 2.86, 0, 0.04, 0.48, 0.04);
      k(0x2b3236, 0, 0.3, d * 0.36, 0.7, 0.1, 0.3);
    },
    flights(w) {
      k(ink, 0, 2.22, 0, w, 1.1, 0.08, 'box', 'polished');
      for (let j = 0; j < 6; j++) for (const [x, wide, tone] of [[-0.4, 0.1, 0xffd66b], [-0.2, 0.22, 0xffffff], [0.1, 0.1, 0xffffff], [0.33, 0.2, j % 3 === 1 ? 0xff8a5a : 0x7fe3a0]]) k(tone, x * w, 2.62 - j * 0.16, 0.044, wide * w * (0.75 + 0.08 * ((j * 3) % 4)), 0.055, 0.004, 'box', 'lit');
    },
    keys(w) {
      k(c.dark, 0, 1.72, 0, w, 1.1, 0.05), k(c.wood, 0, 1.72, 0.02, w - 0.1, 1, 0.03);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) if ((i * 5 + j * 3) % 7) k(0xd3a463, (i - 6.5) * (w / 15), 2.06 - j * 0.24, 0.05, 0.02, 0.05, 0.03, 'box', 'metal'), k([c.accent, c.second, 0xc4452f, white][(i + j) % 4], (i - 6.5) * (w / 15), 1.98 - j * 0.24, 0.05, 0.05, 0.09, 0.02);
    },
    rackcards(w, d, h) {
      k(c.accent, 0, h / 2, -d / 2 + 0.05, w, h, 0.06), k(c.dark, 0, 0.05, 0, w, 0.1, d);
      for (let j = 0; j < 4; j++) { k(steel, 0, 0.4 + j * 0.32, 0.02 - j * 0.04, w, 0.02, 0.12, 'box', 'metal'); for (let i = 0; i < 6; i++) k([0x4f8fc8, 0xe0a24a, 0x4f8f48, 0xd0605a, white][(i + j * 2) % 5], (i - 2.5) * (w / 6.3), 0.53 + j * 0.32, 0.02 - j * 0.04, w / 7.6, 0.24, 0.03, 'box', 'matte', -0.15); }
    },
    shutter(w, d, h, o) {
      const dark = 0x6f767a;
      for (let y = 0.09; y < 2.95; y += 0.18) if (!(o.band && y > 1.9 && y < 2.36)) k(round(y / 0.18) % 2 ? dark : 0x7c8488, 0, y, 0, w, 0.17, 0.05, 'box', 'metal');
      for (const s of [-1, 1]) k(ink, s * (w / 2 + 0.05), 1.5, 0.03, 0.12, 3, 0.14, 'box', 'metal');
      k(ink, 0, 2.94, 0.16, w + 0.2, 0.3, 0.34, 'rounded', 'metal'), k(c.second, 0, 0.2, 0.03, w, 0.1, 0.02);
      // The way in is a small door in it.
      if (o.door !== undefined) k(ink, -o.door, 1.08, 0.03, 1.08, 2.16, 0.05), k(c.accent, -o.door, 1.07, 0.045, 0.96, 2.06, 0.05, 'box', 'polished'), k(steel, -o.door + 0.36, 1.05, 0.09, 0.14, 0.035, 0.05, 'box', 'metal');
    },
    hoist(w, d, h, o) {
      for (const s of [-1, 1]) k(c.accent, s * (w / 2 - 0.13), h / 2, 0, 0.24, h, 0.34, 'box', 'polished'), k(ink, s * (w / 2 - 0.13), 0.03, 0, 0.5, 0.06, 0.8, 'box', 'metal'), k(c.second, s * (w / 2 - 0.13), 1.5, 0.18, 0.22, 0.2, 0.02);
      k(c.accent, 0, h + 0.06, 0, w - 0.02, 0.14, 0.24, 'box', 'polished');
      for (const s of [-1, 1]) for (const z of [-1, 1]) k(ink, s * 0.9, 1.42, z * 0.6, 1, 0.08, 0.1, 'box', 'metal', 0, -s * z * 0.9);
      car(o.tone, 1.42);
    },
    racecar: (w, d, h, o) => (k(0x2b3034, 0, 0.03, 0, w + 0.5, 0.06, d + 0.5, 'rounded', 'polished'), k(c.second, 0, 0.065, 0, w + 0.3, 0.01, 0.06, 'box', 'lit'), car(o.tone, 0.06, true)),
    tyres(w, d, h) {
      frame(c.accent, w, h, d, 0.06);
      for (const y of [0.42, 1.2]) { for (const z of [-1, 1]) k(c.accent, 0, y - 0.32, z * 0.16, w, 0.05, 0.05, 'box', 'metal'); for (let i = 0; i < floor(w / 0.3); i++) tyre((i + 0.5 - floor(w / 0.3) / 2) * 0.3, y, 0, true); }
    },
    toolbox(w, d, h) {
      k(0xb5272b, 0, h / 2 + 0.05, 0, w, h - 0.14, d, 'box', 'polished'), k(ink, 0, h, 0, w + 0.03, 0.04, d + 0.03);
      for (let j = 0; j < 5; j++) for (const s of [-1, 1]) k(0xd0393d, s * w * 0.25, 0.24 + j * 0.17, d / 2, w * 0.47, 0.14, 0.02, 'box', 'polished'), k(steel, s * w * 0.25, 0.28 + j * 0.17, d / 2 + 0.016, w * 0.4, 0.02, 0.02, 'box', 'metal');
      for (const x of [-1, 1]) for (const z of [-1, 1]) wheel(x * (w / 2 - 0.12), 0.07, z * (d / 2 - 0.1), 0.07, 0.05);
      for (let i = 0; i < 4; i++) k([steel, c.second, steel, 0x3a6fb0][i], -w * 0.3 + i * 0.2, h + 0.04, 0, 0.05, 0.04, 0.26, 'box', 'metal', 0, i * 0.4);
    },
    workbench(w, d, h) {
      k(c.wood, 0, h - 0.04, 0, w, 0.08, d), frame(skin, w, h - 0.08, d, 0.08), k(skin, 0, 0.3, 0, w - 0.1, 0.04, d - 0.1, 'box', 'metal');
      k(0x3a6f9a, w * 0.32, h + 0.1, 0.1, 0.18, 0.2, 0.3, 'rounded', 'metal'), k(0xc4452f, -w * 0.3, h + 0.09, 0, 0.42, 0.18, 0.22, 'rounded', 'polished'), k(steel, 0, h + 0.015, 0.1, 0.3, 0.03, 0.04, 'box', 'metal', 0, 0.5);
      for (let i = 0; i < 3; i++) k([0xb98d5c, 0x6a7378, 0xc9a06d][i], (i - 1) * 0.6, 0.45, 0, 0.44, 0.26, d * 0.6);
    },
    trophies(w, d, h) {
      k(c.dark, 0, h / 2, -d / 2 + 0.03, w, h, 0.05);
      for (let j = 0; j < 4; j++) {
        const y = 0.06 + j * 0.5;
        k(c.accent, 0, y, 0, w, 0.04, d);
        for (let i = 0; i < 6; i++) { const x = (i - 2.5) * (w / 6.5), gold = (i + j) % 3 ? 0xd9ac45 : 0xc9d0d2, s = 0.8 + 0.1 * ((i * 3 + j) % 4); k(ink, x, y + 0.05, 0, 0.12, 0.06, 0.12), k(gold, x, y + 0.13, 0, 0.03, 0.12, 0.03, 'cylinder', 'metal'), k(gold, x, y + 0.24 * s + 0.02, 0, 0.16 * s, 0.17 * s, 0.16 * s, 'sphere', 'metal'); }
      }
      k(0xffe6b5, 0, h - 0.03, 0.1, w - 0.1, 0.03, 0.05, 'box', 'lit');
    },
    simulator(w, d, h) {
      k(ink, 0, 0.08, 0, w * 0.8, 0.08, d, 'box', 'metal'), k(c.accent, 0, 0.36, -0.28, 0.54, 0.16, 0.6, 'rounded'), k(c.accent, 0, 0.78, -0.58, 0.5, 0.86, 0.14, 'rounded', 'matte', -0.25);
      k(ink, 0, 0.84, 0.22, 0.34, 0.34, 0.34, 'ring', 'matte', PI / 2 - 0.4), k(ink, 0, 0.5, 0.42, 0.08, 0.9, 0.08), k(ink, 0, h - 0.25, 0.68, w, 0.5, 0.05, 'box', 'polished'), k(0x5fa6c4, 0, h - 0.25, 0.65, w - 0.06, 0.44, 0.01, 'box', 'lit'), k(0x6a7378, 0, h - 0.38, 0.642, w * 0.3, 0.18, 0.006, 'box', 'lit');
    },
    crates(w, d, h) {
      for (let i = 0; i < 2; i++) {
        const s = i ? 0.84 : 1, y = h * (i ? 0.77 : 0.27), tall = h * (i ? 0.44 : 0.52), turn = i * 0.25;
        k(0xa97c50, 0, y, 0, w * s, tall, d * s, 'box', 'matte', 0, turn);
        for (const v of [-1, 1]) k(0x7f5a36, 0, y + v * (tall / 2 - 0.06), 0, w * s + 0.03, 0.09, d * s + 0.03, 'box', 'matte', 0, turn);
        for (const v of [-1, 1]) k(0x7f5a36, 0, y, 0, 0.1, tall * 1.02, d * s + 0.035, 'box', 'matte', 0, turn + (v > 0 ? PI / 2 : 0));
      }
    },
    forklift(w, d, h) {
      k(c.accent, 0, 0.62, -0.35, w * 0.86, 0.6, d * 0.5, 'rounded', 'polished'), k(ink, 0, 0.96, -0.35, 0.5, 0.12, 0.5, 'rounded'), k(ink, 0, 1.24, -0.6, 0.46, 0.5, 0.1, 'rounded');
      for (const s of [-1, 1]) { k(ink, s * 0.5, 1.5, 0.15, 0.05, 1.25, 0.05), k(ink, s * 0.5, 1.5, -0.85, 0.05, 1.25, 0.05), k(skin, s * 0.3, h / 2, 0.5, 0.09, h, 0.12, 'box', 'metal'), k(steel, s * 0.28, 0.1, 1, 0.12, 0.05, 1, 'box', 'metal'); for (const z of [0.22, -0.82]) wheel(s * 0.5, 0.25, z, 0.25); }
      k(ink, 0, h, -0.35, 1.06, 0.05, 1.1), k(ink, 0, 1.06, 0.2, 0.3, 0.3, 0.3, 'ring', 'matte', 0.6), k(0xf0a02a, 0.3, h + 0.1, -0.7, 0.12, 0.14, 0.12, 'cylinder', 'lit');
    },
    safe(w, d, h) {
      k(0x3a4a52, 0, h / 2, 0, w, h, d, 'rounded', 'metal'), k(0x4f626b, 0, h / 2, d / 2, w - 0.16, h - 0.2, 0.05, 'box', 'metal'), k(steel, -0.1, h * 0.55, d / 2 + 0.05, 0.24, 0.05, 0.24, 'disk', 'metal', PI / 2), k(0xd3a463, 0.2, h * 0.55, d / 2 + 0.05, 0.05, 0.24, 0.05, 'box', 'metal');
    },
    // The cross of the hospital or the shield of the police
    emblem(w, d, h, o) {
      if (o.what === 'clinic') k(c.accent, 0, 1.75, 0, w, w, 0.08, 'rounded'), k(0xffffff, 0, 1.75, 0.05, w * 0.7, w * 0.22, 0.03, 'box', 'lit'), k(0xffffff, 0, 1.75, 0.052, w * 0.22, w * 0.7, 0.03, 'box', 'lit');
      else {
        k(c.accent, 0, 1.75, 0, w, 0.1, w, 'disk', 'matte', PI / 2), k(c.second, 0, 1.75, 0.04, w * 0.9, 0.05, w * 0.9, 'ring', 'metal', PI / 2);
        for (let i = 0; i < 5; i++) k(c.second, 0.2 * sin(i * 1.257), 1.75 + 0.2 * cos(i * 1.257), 0.07, 0.17, 0.62, 0.03, 'sphere', 'metal', 0, 0, -i * 1.257);
      }
    },
  };
}
