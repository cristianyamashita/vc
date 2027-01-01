// The inside of the homes, from the plans in home-rooms.js: the lobby, the corridors and
// the apartments of a tower, the small blocks, the townhouses and the little houses.
// Nothing of it exists before somebody goes into one of them. What one sees through the
// windows is the real city: `homeSite` tells resort-view.js where that view is from.
import * as T from 'three';
import { workLook, workplace } from './work-view.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stairwell, storey } from './addresses.js';
import { unitAt } from './home-rooms.js';
import { wallUnit } from './properties.js';
import { hotelKit } from './resort-view.js';
import { smudge } from './shop-rooms.js';
import { storeyAt, toMap, towerOf } from './towers.js';
import { height } from './world.js';

const { PI, abs, atan2, ceil, cos, floor, max, min, round, sin } = Math;
const top = 3.1, brass = 0xd0a35d, white = 0xf6f2e8, ink = 0x24292c, green = 0x3f7a3d, steel = 0xc3cacc;

// Six ways to furnish a home. `style` of an apartment goes from 0 to 59: the last digit
// of its sixth part changes the colour of the sofa and the cushions.
const styles = [
  { wall: 0xf3efe7, wood: 0xc49a6c, dark: 0x5b4634, accent: 0x5f7f8c, second: 0xd9a441, sheet: 0xf7f5ef, cabinet: 0xf1eee6, worktop: 0xcfc8ba, tiles: 0xdfe6e4, planks: ['#c9a67c', '#d1b088', '#c19c70'] },
  { wall: 0xefe3d3, wood: 0x9c6a42, dark: 0x4d3323, accent: 0xb0583a, second: 0x3f6f6a, sheet: 0xf5efe2, cabinet: 0x5d7263, worktop: 0xe9e2d4, tiles: 0xe8d3b5, planks: ['#a8764a', '#b28255', '#9c6b41'] },
  { wall: 0xe8e8e4, wood: 0x7a6552, dark: 0x2c2f33, accent: 0x3c5a78, second: 0xc9884a, sheet: 0xf2f2ef, cabinet: 0x3a4046, worktop: 0xeeeeea, tiles: 0xc8ced0, planks: ['#9a8b7a', '#a39584', '#90816f'] },
  { wall: 0xe9ebdf, wood: 0xb48a5a, dark: 0x4a3a2a, accent: 0x4f7a55, second: 0xe0b04a, sheet: 0xf5f4ea, cabinet: 0xdfe3d3, worktop: 0xb08a5e, tiles: 0xf1efe4, planks: ['#bd935f', '#c69d6a', '#b28753'] },
  { wall: 0xf2e9d8, wood: 0x7b4a2d, dark: 0x3d2418, accent: 0x7a2f3a, second: 0xc7a45a, sheet: 0xf6f0e2, cabinet: 0xe9dfc9, worktop: 0x3a3532, tiles: 0xefe4cc, planks: ['#7d5033', '#875a3b', '#73472c'] },
  { wall: 0xedf2f2, wood: 0xd0ab7c, dark: 0x57636a, accent: 0x2f7f95, second: 0xe8896a, sheet: 0xfbfaf6, cabinet: 0x9fbcc4, worktop: 0xf4f4f0, tiles: 0xffffff, planks: ['#d3b78f', '#dbc19b', '#c9ab82'] },
];
const sofas = [0xd8cdb8, 0x6b7780, 0x8a9a86, 0xb08a68, 0x4a5c70];
// The parts of a building that everybody shares
const halls = [
  { ...styles[1], wall: 0xe9e1d2, accent: 0x2f5f63, second: 0xc79a52, carpet: ['#3d4f58', '#4c616b', '#c9a866'] },
  { ...styles[4], wall: 0xece3d4, accent: 0x6b3038, second: 0xc7a45a, carpet: ['#5b2f35', '#6d3d43', '#c9a866'] },
  { ...styles[3], wall: 0xe6e6da, accent: 0x44664a, second: 0xd6a849, carpet: ['#3f5446', '#4f6656', '#cdb676'] },
];

// Where a home really is: the height of its floor and of the ground in front, and from
// where its view is photographed for both sides. Resorts answer the same in resort-view.js.
export function homeSite({ a, level, width, depth }) {
  const { b } = a, tower = towerOf.get(b);
  if (tower) {
    const t = tower, story = level, here = t.volumes.filter((v) => v.from < story + 1 && v.to > story);
    // The outside of the building at this floor, which may be narrower than its foot
    const edge = (side) => max(...(here.length ? here : t.volumes.slice(0, 1)).flatMap((v) => v.poly.map((p) => side * p[1])));
    const beyond = [edge(1) + min(1.9, max(0.5, t.free.front / 2)), -edge(-1) - min(1.9, max(0.5, t.free.back / 2))];
    const front = toMap(t, 0, t.d + 3);
    return {
      nx: a.nx, nz: a.nz, floor: storeyAt(t, level), ground: height(front.x, front.z), reach: max(0, width / 2 - 2),
      spot: (u, i) => ({ ...toMap(t, u, beyond[i]), seem: { x: a.cx + a.nz * u + a.nx * (i ? -depth - 0.7 : 0.7), z: a.cz - a.nx * u + a.nz * (i ? -depth - 0.7 : 0.7) } }),
    };
  }
  // A house has windows on all sides. Two opposite corners see along two walls each.
  const ground = max(...[-1, 1].flatMap((i) => [-1, 1].map((j) => height(b.x + (i * b.w) / 2, b.z + (j * b.d) / 2)))), { nz } = a;
  const from = { x: a.cx - width / 2, z: nz > 0 ? a.cz - depth : a.cz }, to = { x: from.x + width, z: from.z + depth };
  return {
    nx: 0, nz, floor: ground + 0.18 + 3.15 * level, ground: height(a.cx, a.cz + nz * 2), reach: 0, walls: [from.x, from.z, to.x, to.z],
    spot(u, i) {
      const s = (i ? -1 : 1) * nz;
      return { x: b.x + s * (b.w / 2 + 1), z: b.z + s * (b.d / 2 + 1), seem: { x: s > 0 ? to.x + 0.6 : from.x - 0.6, z: s > 0 ? to.z + 0.6 : from.z - 0.6 } };
    },
  };
}

// The pieces that a resort does not have, or not like this. Drawn like those of
// resort-view.js: the front towards +z, `w` across and `d` deep.
function household({ k, c }) {
  const dim = (color, by) => new T.Color(color).multiplyScalar(by).getHex();
  const books = (w, y, z, seed, full = 0.8) => {
    const tones = [c.accent, c.second, 0xe9dfc9, 0x8b4a3a, 0x35576b, 0x6d7f5a, 0x2f3336];
    for (let x = -w / 2 + 0.05, i = seed; x < w / 2 - 0.05; i++) {
      const wide = 0.03 + 0.012 * ((i * 7) % 4), tall = 0.2 + 0.022 * ((i * 5) % 5);
      if ((i * 11) % 10 < full * 10) k(tones[(i * 3) % 7], x + wide / 2, y + tall / 2, z, wide - 0.004, tall, 0.17);
      else x += 0.09;
      x += wide;
    }
  };
  const handle = (x, y, z, tall = 0.16) => k(steel, x, y, z, 0.018, tall, 0.025, 'box', 'metal');
  return {
    wall(w, d, h) {
      k(c.wall, 0, h / 2, 0, w, h, d);
      const long = w > d;
      k(white, 0, 0.05, 0, w + (long ? 0.004 : 0.03), 0.1, d + (long ? 0.03 : 0.004));
    },
    header: (w, d, h, o) => k(c.wall, 0, (h + o.low) / 2, 0, w, h - o.low, d),
    wardrobe(w, d, h) {
      const n = max(2, round(w / 0.6)), door = w / n;
      k(dim(c.wood, 0.82), 0, h / 2, 0, w, h, d - 0.03), k(ink, 0, 0.04, 0.01, w - 0.02, 0.08, d - 0.04);
      for (let i = 0; i < n; i++) k(c.wood, (i + 0.5 - n / 2) * door, h / 2 + 0.04, d / 2 - 0.01, door - 0.012, h - 0.1, 0.022), k(brass, (i + 0.5 - n / 2) * door + (i % 2 ? -1 : 1) * (door / 2 - 0.06), 1.1, d / 2 + 0.015, 0.016, 0.34, 0.025, 'box', 'metal');
    },
    singlebed(w, d, h, o) {
      k(c.wood, 0, 0.17, 0, w, 0.22, d), k(white, 0, 0.37, 0.03, w - 0.06, 0.2, d - 0.1, 'rounded');
      k(c.accent, 0, 0.47, 0.28, w + 0.03, 0.11, d - 0.66, 'rounded'), k(c.second, 0, 0.53, d / 2 - 0.4, w + 0.05, 0.04, 0.44, 'rounded');
      k(white, 0, 0.54, -d / 2 + 0.33, w * 0.66, 0.15, 0.4, 'rounded', 'matte', -0.25);
      k(c.wood, 0, 0.5, -d / 2 + 0.03, w, 0.9, 0.06);
      // A bear, and a shelf with toys where there is no window
      k(0x9a6a42, w * 0.28, 0.63, -d / 2 + 0.62, 0.17, 0.2, 0.15, 'sphere'), k(0x9a6a42, w * 0.28, 0.79, -d / 2 + 0.62, 0.14, 0.14, 0.14, 'sphere');
      if (o.bare) return;
      k(c.wood, 0, 1.5, -d / 2 + 0.11, w * 0.9, 0.035, 0.2);
      for (let i = 0; i < 5; i++) k([c.accent, c.second, 0xc4452f, 0x3a6fb0, 0x7fa83f][i], (i - 2) * 0.17, 1.58, -d / 2 + 0.11, 0.11, 0.12, 0.11, i % 2 ? 'box' : 'sphere');
    },
    counter(w, d, h, o) {
      k(c.cabinet, 0, h / 2 + 0.01, -0.02, w, h - 0.12, d - 0.06), k(ink, 0, 0.05, 0, w - 0.02, 0.1, d - 0.14);
      k(c.worktop, 0, h - 0.02, 0, w + 0.02, 0.045, d + 0.02, 'box', 'polished');
      const n = round(w / 0.6), wide = w / n, sink = -w / 2 + 0.75, stove = w / 2 - 0.62;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5 - n / 2) * wide;
        if (abs(x - stove) < wide / 2 + 0.02 && i === n - 1) continue;
        k(dim(c.cabinet, 1.06), x, h / 2 + 0.01, d / 2 - 0.045, wide - 0.02, h - 0.2, 0.02), handle(x + (i % 2 ? -1 : 1) * (wide / 2 - 0.07), h - 0.24, d / 2 - 0.02);
      }
      // Tiles behind it
      if (!o.bare) {
        k(c.tiles, 0, 1.19, -d / 2 + 0.01, w, 0.56, 0.02, 'box', 'polished');
        for (let i = 1; i < w / 0.2; i++) k(dim(c.tiles, 0.86), -w / 2 + i * 0.2, 1.19, -d / 2 + 0.021, 0.006, 0.56, 0.003);
        for (const y of [1.05, 1.19, 1.33]) k(dim(c.tiles, 0.86), 0, y, -d / 2 + 0.021, w, 0.006, 0.003);
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5 - n / 2) * wide;
          if (i === n - 1) continue;
          k(c.cabinet, x, 1.83, -d / 2 + 0.18, wide - 0.004, 0.72, 0.34), k(dim(c.cabinet, 1.06), x, 1.83, -d / 2 + 0.355, wide - 0.02, 0.7, 0.015), handle(x + (i % 2 ? -1 : 1) * (wide / 2 - 0.07), 1.58, -d / 2 + 0.375);
        }
        k(steel, stove, 1.62, -d / 2 + 0.24, 0.6, 0.1, 0.46, 'box', 'metal'), k(steel, stove, 1.95, -d / 2 + 0.16, 0.24, 0.62, 0.24, 'box', 'metal');
        k(0xfff0cf, -wide / 2, 1.455, -d / 2 + 0.22, w - wide - 0.1, 0.014, 0.04, 'box', 'lit');
      }
      k(steel, sink, h + 0.006, 0.02, 0.6, 0.016, 0.42, 'box', 'metal'), k(0x59666a, sink, h + 0.012, 0.02, 0.5, 0.014, 0.32, 'box', 'metal');
      k(steel, sink, h + 0.17, -0.22, 0.03, 0.34, 0.03, 'cylinder', 'metal'), k(steel, sink, h + 0.33, -0.13, 0.026, 0.026, 0.2, 'box', 'metal');
      k(ink, stove, h + 0.008, 0, 0.58, 0.018, 0.5, 'box', 'polished');
      for (const s of [-1, 1]) for (const v of [-1, 1]) k(0x51595c, stove + s * 0.14, h + 0.02, v * 0.12, 0.18, 0.008, 0.18, 'cylinder', 'metal');
      k(ink, stove, 0.5, d / 2 - 0.035, 0.56, 0.5, 0.03, 'box', 'polished'), k(steel, stove, 0.71, d / 2, 0.46, 0.025, 0.03, 'box', 'metal');
      k(c.accent, stove + 0.14, h + 0.09, -0.12, 0.2, 0.13, 0.2, 'cylinder', 'polished');
      // A board, fruit and the coffee
      const mid = (sink + stove) / 2;
      k(c.wood, mid, h + 0.012, 0.04, 0.36, 0.022, 0.24);
      for (const [x, tone] of [[-0.06, 0xe0a24a], [0.05, 0x7fa83f], [0.0, 0xc4452f]]) k(tone, mid + x, h + 0.06, 0.04 + x, 0.08, 0.08, 0.08, 'sphere');
      if (w > 2.7) k(ink, mid - 0.34, h + 0.16, -0.16, 0.18, 0.3, 0.22, 'rounded', 'polished');
    },
    fridge(w, d, h) {
      k(0xd5dbdc, 0, h / 2 + 0.02, 0, w - 0.02, h - 0.04, d, 'rounded', 'polished'), k(ink, 0, h * 0.64, d / 2 + 0.002, w - 0.05, 0.015, 0.006);
      for (const [y, tall] of [[h * 0.44, 0.5], [h * 0.8, 0.34]]) k(steel, -w / 2 + 0.09, y, d / 2 + 0.03, 0.025, tall, 0.03, 'box', 'metal');
      for (const [x, y, tone] of [[0.1, 1.5, c.accent], [0.2, 1.38, c.second], [0.02, 1.36, 0xfaf7ee]]) k(tone, x, y, d / 2 + 0.004, 0.09, 0.11, 0.006);
    },
    island(w, d, h) {
      k(c.cabinet, 0, h / 2, -0.05, w - 0.06, h - 0.06, d - 0.24), k(c.worktop, 0, h - 0.02, 0, w + 0.04, 0.05, d + 0.04, 'box', 'polished');
      k(c.second, -0.5, h + 0.05, -0.02, 0.32, 0.06, 0.32, 'cylinder', 'polished');
      for (let i = 0; i < 5; i++) k([0xe0a24a, 0xc4452f, 0x7fa83f][i % 3], -0.5 + 0.08 * cos(i * 1.3), h + 0.11, -0.02 + 0.08 * sin(i * 1.3), 0.085, 0.085, 0.085, 'sphere');
      for (const s of [-1, 1]) k(ink, s * 0.45, 2.62, 0, 0.014, 0.95, 0.014, 'cylinder'), k(c.dark, s * 0.45, 2.1, 0, 0.26, 0.14, 0.26, 'cylinder'), k(0xffe6b5, s * 0.45, 2.02, 0, 0.2, 0.03, 0.2, 'cylinder', 'lit');
    },
    shelf(w, d, h) {
      for (const s of [-1, 1]) k(c.wood, s * (w / 2 - 0.015), h / 2, 0, 0.03, h, d);
      k(dim(c.wood, 0.8), 0, h / 2, -d / 2 + 0.01, w, h, 0.02);
      const rows = round(h / 0.4);
      for (let i = 0; i <= rows; i++) k(c.wood, 0, 0.03 + (i * (h - 0.05)) / rows, 0, w, 0.03, d);
      for (let i = 0; i < rows; i++) {
        const y = 0.045 + (i * (h - 0.05)) / rows;
        if (i % 3 === 2) k(c.second, -w * 0.28, y + 0.1, 0, 0.16, 0.2, 0.16, 'cylinder', 'polished'), k(white, w * 0.05, y + 0.07, 0, 0.3, 0.14, 0.2, 'rounded'), k(green, w * 0.32, y + 0.12, 0, 0.2, 0.22, 0.2, 'sphere');
        else books(w - 0.06, y, 0, i * 9 + round(w * 7));
      }
    },
    washer(w, d, h, o) {
      k(0xf2f4f4, 0, h / 2, 0, w, h, d, 'rounded', 'polished'), k(steel, 0, h * 0.46, d / 2, 0.42, 0.03, 0.42, 'cylinder', 'metal', PI / 2), k(o.dryer ? 0x3a4246 : 0x4f7f96, 0, h * 0.46, d / 2 + 0.012, 0.33, 0.03, 0.33, 'cylinder', 'polished', PI / 2);
      k(0xdfe5e5, 0, h - 0.1, d / 2 + 0.002, w - 0.06, 0.1, 0.01), k(ink, w * 0.25, h - 0.1, d / 2 + 0.01, 0.16, 0.05, 0.01, 'box', 'lit'), k(steel, -w * 0.2, h - 0.1, d / 2 + 0.01, 0.07, 0.03, 0.07, 'cylinder', 'metal', PI / 2);
      if (o.dryer) k(c.second, 0, h + 0.09, 0, 0.44, 0.18, 0.32, 'rounded'), k(white, 0, h + 0.2, 0, 0.36, 0.08, 0.26, 'rounded');
      else k(0x3a6fb0, -0.16, h + 0.12, -0.1, 0.13, 0.24, 0.09, 'rounded', 'polished');
    },
    // A little table between two chairs
    bistro(w, d, h) {
      k(c.worktop, 0, h - 0.015, 0, 0.62, 0.03, 0.62, 'disk', 'polished'), k(ink, 0, h / 2, 0, 0.05, h, 0.05, 'cylinder', 'metal'), k(ink, 0, 0.015, 0, 0.4, 0.03, 0.4, 'disk', 'metal');
      for (const s of [-1, 1]) {
        k(c.accent, s * 0.62, 0.45, 0, 0.42, 0.06, 0.42, 'rounded'), k(c.wood, s * 0.81, 0.72, 0, 0.035, 0.34, 0.42, 'rounded');
        for (const x of [-1, 1]) for (const z of [-1, 1]) k(ink, s * 0.62 + x * 0.18, x === s ? 0.43 : 0.21, z * 0.18, 0.025, x === s ? 0.86 : 0.42, 0.025, 'box', 'metal');
        k(white, s * 0.16, h + 0.04, 0.05, 0.08, 0.08, 0.08, 'cylinder', 'polished');
      }
      k(c.second, 0, h + 0.07, -0.14, 0.1, 0.14, 0.1, 'cylinder', 'polished'), k(green, 0, h + 0.19, -0.14, 0.17, 0.16, 0.17, 'sphere');
    },
    mailboxes(w, d, h) {
      k(c.dark, 0, h / 2 + 0.05, 0, w, h - 0.1, d);
      const n = floor(w / 0.34), rows = 6;
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
        const x = (i + 0.5 - n / 2) * (w / n), y = 0.42 + j * 0.24;
        k(0xb9976a, x, y, d / 2 + 0.005, w / n - 0.03, 0.21, 0.02, 'box', 'metal'), k(ink, x, y + 0.05, d / 2 + 0.016, w / n - 0.12, 0.016, 0.006), k(0xfaf5e6, x, y - 0.04, d / 2 + 0.016, 0.1, 0.04, 0.006);
      }
    },
    bicycle(w) {
      const tone = c.accent, tube = (x0, y0, x1, y1, t = 0.035) => k(tone, (x0 + x1) / 2, (y0 + y1) / 2, 0, Math.hypot(x1 - x0, y1 - y0), t, t, 'box', 'polished', 0, 0, atan2(y1 - y0, x1 - x0));
      for (const s of [-1, 1]) {
        k(ink, s * (w / 2 - 0.34), 0.34, 0, 0.72, 0.5, 0.72, 'ring', 'matte', PI / 2);
        for (let i = 0; i < 4; i++) k(steel, s * (w / 2 - 0.34), 0.34, 0, 0.64, 0.008, 0.008, 'box', 'metal', 0, 0, (i * PI) / 4);
      }
      tube(-0.51, 0.34, -0.1, 0.32), tube(-0.51, 0.34, -0.2, 0.78), tube(-0.1, 0.32, -0.24, 0.9), tube(-0.1, 0.32, 0.36, 0.78), tube(-0.2, 0.78, 0.36, 0.82), tube(0.34, 0.95, 0.51, 0.34);
      k(ink, -0.25, 0.94, 0, 0.26, 0.06, 0.15, 'rounded'), k(steel, 0.33, 0.98, 0, 0.03, 0.03, 0.5, 'box', 'metal');
    },
    // Where the wall unit from the furniture shop goes
    hanging(w, d, h, o) {
      if (c.unit !== undefined) return wallUnit(c.unit, (tone, x, y, z, a, tall, b, shape) => k(tone, z, 1.97 + y, 0.17 - x, b, tall, a, shape === 'cylinder' ? 'cylinder' : shape === 'round' ? 'sphere' : 'box'));
      for (const [x, y, a, b] of [[-0.58, 1.72, 0.5, 0.68], [0, 1.84, 0.46, 0.44], [0, 1.4, 0.46, 0.3], [0.58, 1.72, 0.5, 0.68]]) {
        k(c.dark, x, y, 0.02, a, b, 0.03), k(0xf6f0e2, x, y, 0.036, a - 0.05, b - 0.05, 0.006);
        k(x ? c.accent : c.second, x, y - b * 0.08, 0.041, a * 0.5, b * 0.4, 0.005, 'sphere'), k(c.second, x + a * 0.12, y + b * 0.2, 0.043, 0.1, 0.1, 0.005, 'sphere');
      }
    },
    painting(w, d, h, o) {
      // The first one of a home shows the colours of the furniture shop: never a mirror.
      const turn = floor(abs(o.x * 7.1 + o.z * 3.7)) % (o.shown ? 2 : 4), tones = [c.accent, c.second, dim(c.accent, 1.35), 0xe9d9b4];
      const frame = (x, y, a, b) => (k(c.dark, x, y, 0, a, b, 0.04), k(0xf6f0e2, x, y, 0.02, a - 0.06, b - 0.06, 0.012));
      if (turn === 0) {
        // Hills under the sun
        frame(0, 1.65, w, 0.95), k(tones[3], 0, 1.65, 0.028, w - 0.2, 0.75, 0.004), k(tones[1], w * 0.16, 1.82, 0.032, 0.22, 0.22, 0.004, 'sphere');
        k(tones[2], -w * 0.1, 1.44, 0.034, w * 0.6, 0.3, 0.004, 'sphere'), k(tones[0], 0, 1.35, 0.036, w - 0.2, 0.15, 0.004);
      } else if (turn === 1) {
        for (const s of [-1, 1]) frame(s * w * 0.26, 1.65, w * 0.46, 0.9), k(tones[s > 0 ? 0 : 1], s * w * 0.26, 1.6, 0.03, w * 0.24, 0.42, 0.005, s > 0 ? 'sphere' : 'box'), k(tones[2], s * w * 0.26, 1.82, 0.033, w * 0.13, 0.16, 0.005, 'sphere');
      } else if (turn === 2) {
        // A round mirror
        k(brass, 0, 1.65, 0, 0.96, 0.03, 0.96, 'disk', 'metal', PI / 2), k(0xc9dfe2, 0, 1.65, 0.012, 0.88, 0.02, 0.88, 'disk', 'metal', PI / 2);
      } else {
        frame(0, 1.65, w, 0.95);
        for (let i = 0; i < 5; i++) k(tones[i % 4], (i - 2) * (w * 0.15), 1.65 + 0.06 * ((i * 3) % 4) - 0.1, 0.03, w * 0.12, 0.34 + 0.08 * ((i * 2) % 3), 0.005);
      }
    },
  };
}

export function homeView(shared) {
  const { finish, indoors, stone, bath, tile } = shared, { solids, picture, furniture, woodFloor } = hotelKit;
  const made = new Map(), once = (key, make) => made.get(key) ?? made.set(key, make()).get(key);
  const planks = (i) => once('wood' + i, () => woodFloor(indoors, styles[i].planks));
  const carpet = (i) => once('carpet' + i, () => indoors({ roughness: 0.97, map: picture(256, 256, 1.5, (c, rng) => {
    const [base, soft, gold] = halls[i].carpet;
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 256);
    for (const [tone, wide, gap] of [[soft, 12, 0], [gold, 2, 16]]) {
      c.strokeStyle = tone;
      c.lineWidth = wide;
      for (const x of [0, 128, 256]) for (const y of [0, 128, 256]) c.beginPath(), c.moveTo(x - 64 + gap, y), c.lineTo(x, y - 64 + gap), c.lineTo(x + 64 - gap, y), c.lineTo(x, y + 64 - gap), c.closePath(), c.stroke();
    }
    for (let i = 0; i < 2600; i++) c.fillStyle = rng() < 0.5 ? '#ffffff10' : '#00000014', c.fillRect(rng() * 256, rng() * 256, 2, 2);
  }) }));
  // Squares of carpet, and the floor of a garage
  const squares = (color) => once('squares' + color, () => indoors({ roughness: 0.97, map: picture(256, 256, 2, (c, rng) => {
    for (const x of [0, 1]) for (const y of [0, 1]) {
      c.fillStyle = '#' + new T.Color(color).multiplyScalar((x + y) % 2 ? 1 : 0.9).getHexString();
      c.fillRect(x * 128, y * 128, 128, 128);
    }
    for (let i = 0; i < 5200; i++) c.fillStyle = rng() < 0.5 ? '#ffffff12' : '#00000018', c.fillRect(rng() * 256, rng() * 256, 2, 3);
  }) }));
  const concrete = () => once('concrete', () => indoors({ roughness: 0.6, map: picture(256, 256, 4, (c, rng) => {
    c.fillStyle = '#9a9d9b';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) c.fillStyle = rng() < 0.5 ? '#ffffff08' : '#00000008', c.beginPath(), c.ellipse(rng() * 256, rng() * 256, 10 + rng() * 40, 6 + rng() * 20, rng() * 3, 0, 7), c.fill();
    c.fillStyle = '#6d706f';
    c.fillRect(0, 0, 256, 2), c.fillRect(0, 0, 2, 256);
  }) }));
  // The digits of the apartment numbers, side by side
  const digits = () => once('digits', () => {
    const material = new T.MeshBasicMaterial({ map: picture(640, 96, 1, (c) => {
      c.fillStyle = '#24343a';
      c.fillRect(0, 0, 640, 96);
      c.fillStyle = '#ffe9bf';
      c.font = 'bold 76px Arial';
      c.textAlign = 'center';
      for (let i = 0; i < 10; i++) c.fillText(i, 32 + i * 64, 74);
    }) });
    const shapes = Array.from({ length: 10 }, (_, i) => {
      const g = new T.PlaneGeometry(0.09, 0.14), { uv } = g.attributes;
      for (let n = 0; n < 4; n++) uv.setX(n, (i + uv.getX(n)) / 10);
      return g;
    });
    return { material, shapes };
  });
  const shade = new T.PlaneGeometry().rotateX(-PI / 2), soft = () => once('soft', () => new T.MeshBasicMaterial({ color: 0, map: smudge(), transparent: true, depthWrite: false, opacity: 0.42 }));

  const hallOf = (room) => (room.work ? workLook(room) : halls[room.a.id % halls.length]);
  // The colours of an apartment. What the player bought for it is in `colors`.
  function lookOf(unit, colors) {
    const base = styles[unit.style % 6], n = floor(unit.style / 6), look = { ...base, sofa: sofas[n % 5], ...(n > 4 && { accent: base.second, second: base.accent }) };
    if (!unit.own) return look;
    return { ...look, wood: colors.oak ?? look.wood, sofa: colors.couch ?? look.sofa, art: colors.artwork, duvet: colors.duvet, unit: colors.wallUnit };
  }

  function build(parent, room, colors) {
    const { a, level, width: W, depth: D, stair, lift, home, work, units, balcony } = room, L = W / 2, hall = hallOf(room);
    const root = new T.Group(), hallway = new T.Group(), fine = new T.Group();
    // resort-view.js clears it like its own rooms.
    root.userData.hotel = true;
    root.add(hallway, fine);
    parent.add(root);
    let into = root, batches = new Map(), floors = new Map(), low = [];
    const place = new T.Matrix4(), local = new T.Matrix4(), q = new T.Quaternion(), euler = new T.Euler(), at = new T.Vector3(), size = new T.Vector3(), tone = new T.Color();
    function k(color, x, y, z, w, h, d, shape = 'box', mat = 'matte', rx = 0, ry = 0, rz = 0) {
      const key = shape + mat;
      if (!batches.has(key)) batches.set(key, { shape, mat, list: [] });
      local.compose(at.set(x, y, z), q.setFromEuler(euler.set(rx, ry, rz)), size.set(w, h, d));
      batches.get(key).list.push([new T.Matrix4().multiplyMatrices(place, local), color]);
    }
    const lay = (material, x0, x1, z0, z1, y = 0) => {
      if (x1 <= x0 || z1 <= z0) return;
      const g = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), { uv, position } = g.attributes;
      for (let i = 0; i < 4; i++) uv.setXY(i, position.getX(i), -position.getZ(i));
      if (!floors.has(material)) floors.set(material, []);
      floors.get(material).push(g);
    };
    function finishUp() {
      for (const { shape, mat, list } of batches.values()) {
        const o = new T.InstancedMesh(solids[shape], finish[mat], list.length);
        list.forEach(([matrix, color], i) => (o.setMatrixAt(i, matrix), o.setColorAt(i, tone.set(color))));
        o.castShadow = o.receiveShadow = mat !== 'lit' && mat !== 'glass';
        if (mat === 'glass') o.renderOrder = 3;
        into.add(o);
      }
      for (const [material, list] of floors) {
        const o = new T.Mesh(mergeGeometries(list), material);
        for (const g of list) g.dispose();
        o.receiveShadow = true;
        into.add(o);
      }
      if (low.length) {
        const o = new T.InstancedMesh(shade, soft(), low.length);
        low.forEach(([x, z, w, d], i) => o.setMatrixAt(i, local.makeScale(w * 1.24 + 0.14, 1, d * 1.24 + 0.14).setPosition(x, 0.014 + (i % 40) * 0.0003, z)));
        o.renderOrder = 1;
        into.add(o);
      }
      batches = new Map(), floors = new Map(), low = [];
    }

    const looks = units.map((unit) => lookOf(unit, colors)), lookAt = (x, z) => looks[unitAt(units, x, z)?.index] ?? hall;

    // ---------------------------------------------------- Floors and ceilings
    const hole = stairwell.half, well = stair?.front ?? -D, upper = level && stair, last = level === a.levels - 1;
    // Everything but the opening of the stairs
    const around = (draw, x0, x1, z0, z1) => {
      if (z1 > well) draw(x0, x1, max(z0, well), z1);
      if (z0 < well) for (const [u0, u1] of [[x0, min(x1, -hole)], [max(x0, hole), x1]]) if (u1 > u0) draw(u0, u1, z0, min(z1, well));
    };
    const ground = { wood: (o) => planks(units[o.unit]?.style % 6 || 0), bath: () => bath, stone: () => stone, carpet: () => (work ? squares(hall.carpet) : carpet(a.id % halls.length)), concrete };
    for (const o of room.floors) {
      const material = ground[o.what](o), y = o.over ? 0.008 : o.what === 'bath' ? 0.01 : home === 'penthouse' && o.what === 'stone' ? 0.004 : 0;
      upper ? around((...r) => lay(material, ...r, y), o.x0, o.x1, o.z0, o.z1) : lay(material, o.x0, o.x1, o.z0, o.z1, y);
    }
    if (balcony) lay(tile, -L, L, -balcony, 0, 0.006);
    const slab = (color, y, tall, mat) => (x0, x1, z0, z1) => k(color, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, tall, z1 - z0, 'box', mat);
    if (upper) around(slab(white, -0.14, 0.24, 'matte'), -L, L, -D, 0);
    const roof = slab(0xf4f0e6, top + 0.12, 0.24, 'ceiling'), full = last ? top + 0.2 : storey;
    last ? roof(-L - 0.2, L + 0.2, -D - 0.2, 0.2) : around(roof, -L - 0.2, L + 0.2, -D, 0.2);

    // ------------------------------------------------------- The outer walls
    // `t` goes along the wall and `off` out of the building.
    const sides = {
      front: { from: -L - 0.2, to: L + 0.2, long: true, at: (t, off) => [t, off], look: (t) => lookAt(t, -0.3 - balcony) },
      back: { from: -L - 0.2, to: L + 0.2, long: true, at: (t, off) => [t, -D - off], look: (t) => lookAt(max(-L + 0.1, min(L - 0.1, t)), -D + 0.3) },
      left: { from: -D, to: 0, at: (t, off) => [-L - off, t], look: (t) => lookAt(-L + 0.3, t) },
      right: { from: -D, to: 0, at: (t, off) => [L + off, t], look: (t) => lookAt(L - 0.3, t) },
    };
    const strip = (o, color, t, y, off, long, tall, thick, mat = 'matte', shape = 'box') => { const [x, z] = o.at(t, off); k(color, x, y, z, o.long ? long : thick, tall, o.long ? thick : long, shape, mat); };
    const door = room.entry, entry = door?.half ?? (!level && { compact: 0.55, town: 0.55, flats: 0.55 }[home]), at0 = door?.at ?? 0;
    for (const [name, o] of Object.entries(sides)) {
      if (name === 'front' && (balcony || home === 'lobby')) continue;
      const holes = room.windows.filter((w) => w.side === name).map((w) => [w.at - w.w / 2, w.at + w.w / 2, w.low, w.high]);
      if (name === 'back' && lift) holes.push([lift.x - lift.door / 2, lift.x + lift.door / 2, 0, 2.16, true]);
      if (name === 'front' && entry) holes.push([at0 - entry, at0 + entry, 0, 2.3, true]);
      const cuts = new Set([o.from, o.to, ...holes.flatMap(([x0, x1]) => [x0, x1]), ...units.flatMap((u) => (o.long ? [u.x0, u.x1] : [u.z0, u.z1])).filter((t) => t > o.from && t < o.to)]);
      const list = [...cuts].sort((p, n) => p - n);
      for (let i = 1; i < list.length; i++) {
        const [from, to] = [list[i - 1], list[i]], mid = (from + to) / 2, long = to - from;
        if (long < 0.004) continue;
        const color = o.look(mid).wall, gap = holes.find(([x0, x1]) => mid > x0 && mid < x1), outside = balcony && !o.long && mid > -balcony;
        if (!gap) strip(o, outside ? 0xe9e4da : color, mid, full / 2, 0.1, long, full, 0.2);
        else {
          if (gap[2]) strip(o, color, mid, gap[2] / 2, 0.1, long, gap[2], 0.2);
          strip(o, color, mid, (gap[3] + full) / 2, 0.1, long, full - gap[3], 0.2);
        }
        if (!outside && (!gap || gap[2])) strip(o, white, mid, 0.05, -0.008, long, 0.1, 0.02);
      }
      for (const [x0, x1, y0, y1, open] of holes) {
        if (open) continue;
        const mid = (x0 + x1) / 2, long = x1 - x0, y = (y0 + y1) / 2, n = max(1, round(long / (work ? 1.5 : 1.15))), look = o.look(mid), small = y0 > 1.2, bar = work ? ink : white;
        strip(o, 0xffffff, mid, y, 0.1, long, y1 - y0, 0.015, 'glass');
        for (let i = 0; i <= n; i++) strip(o, bar, x0 + (long * i) / n, y, 0.1, 0.06, y1 - y0, 0.08);
        for (const v of [y0 + 0.03, y1 - 0.03]) strip(o, bar, mid, v, 0.1, long, 0.06, 0.08);
        strip(o, white, mid, y0 - 0.02, 0.02, long + 0.16, 0.04, 0.26);
        if (small) continue;
        if (work) {
          // A blind that is pulled up
          for (let i = 0; i < 4; i++) strip(o, 0xe9e7df, mid, y1 - 0.03 - i * 0.045, -0.03, long - 0.04, 0.02, 0.05);
          continue;
        }
        // A rail with curtains that are drawn aside
        strip(o, look.dark, mid, 2.72, -0.1, long + 0.7, 0.03, 0.03, 'metal');
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) strip(o, i % 2 ? look.sheet : tone.set(look.sheet).multiplyScalar(0.93).getHex(), (s > 0 ? x1 : x0) + s * (0.24 - i * 0.1), 1.39, -0.1, 0.12, 2.64, i % 2 ? 0.1 : 0.06, 'matte', 'cylinder');
      }
    }
    if (door?.glass) {
      // Two leaves of glass in a dark frame
      for (const s of [-1, 1]) {
        k(0xffffff, at0 + (s * entry) / 2, 1.14, 0.08, entry - 0.03, 2.26, 0.02, 'box', 'glass');
        for (const x of [0.03, entry - 0.03]) k(ink, at0 + s * x, 1.14, 0.08, 0.05, 2.28, 0.06);
        for (const y of [0.05, 2.26]) k(ink, at0 + (s * entry) / 2, y, 0.08, entry, 0.09, 0.06);
        k(steel, at0 + s * 0.14, 1.1, 0.02, 0.035, 0.7, 0.035, 'cylinder', 'metal');
      }
      k(0x3c4246, at0, 0.014, -0.8, 2 * entry, 0.02, 1.2);
    } else if (entry) {
      // The front door, seen from the inside
      const look = o0(), wide = 2 * entry;
      function o0() { return lookAt(0, -0.3); }
      k(tone.set(look.accent).multiplyScalar(0.8).getHex(), at0, 1.13, 0.08, wide - 0.1, 2.24, 0.06);
      for (const [y, h] of [[0.6, 0.7], [1.62, 0.9]]) k(look.accent, at0, y, 0.045, wide - 0.4, h, 0.02);
      for (const s of [-1, 1]) k(white, at0 + s * (entry + 0.03), 1.15, 0.03, 0.1, 2.3, 0.16);
      k(white, at0, 2.33, 0.03, wide + 0.16, 0.1, 0.16), k(brass, at0 + entry - 0.16, 1.05, 0.02, 0.14, 0.03, 0.05, 'box', 'metal'), k(brass, at0, 1.6, 0.03, 0.05, 0.05, 0.03, 'sphere', 'metal');
      k(0x6b5138, at0, 0.014, -0.55, 1, 0.02, 0.6);
      for (let i = 0; i < 4; i++) k(0x85694a, at0, 0.026, -0.37 - i * 0.12, 0.84, 0.004, 0.04);
    }
    if (home === 'lobby') {
      // Glass from one side to the other, with a door in the middle
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? 1.75 : -L, x1 = s > 0 ? L : -1.75, n = round((x1 - x0) / 1.9);
        k(0xffffff, (x0 + x1) / 2, top / 2, -0.06, x1 - x0, top, 0.015, 'box', 'glass');
        for (let i = 0; i <= n; i++) k(ink, x0 + ((x1 - x0) * i) / n, top / 2, -0.06, 0.08, top, 0.1);
        for (const y of [0.05, 2.5, top - 0.05]) k(ink, (x0 + x1) / 2, y, -0.06, x1 - x0, 0.07, 0.1);
        k(0xffffff, s * 0.86, 1.25, -0.06, 1.62, 2.46, 0.02, 'box', 'glass');
        for (const f of [-1, 1]) k(brass, s * 0.86 + f * 0.8, 1.25, -0.06, 0.06, 2.46, 0.07, 'box', 'metal');
        for (const y of [0.05, 2.46]) k(brass, s * 0.86, y, -0.06, 1.62, 0.09, 0.07, 'box', 'metal');
        k(brass, s * 0.2, 1.15, -0.15, 0.045, 0.9, 0.045, 'cylinder', 'metal');
      }
      k(hall.dark, 0, 2.82, -0.06, 3.5, 0.6, 0.18), k(0x3c4246, 0, 0.012, -1.2, 2.6, 0.02, 1.7);
      if (full > top) k(hall.wall, 0, (top + full) / 2, 0.1, W + 0.4, full - top, 0.2);
      // A warm ceiling, with light along its edges
      for (const s of [-1, 1]) for (const z of [-4, -9.6, -15]) {
        k(hall.wood, s * L * 0.52, top - 0.02, z, L * 0.72, 0.04, 3.6), k(0xfff0cf, s * L * 0.52, top - 0.045, z, L * 0.72 + 0.12, 0.012, 3.72, 'box', 'lit');
        for (let i = 0; i < 8; i++) k(tone.set(hall.wood).multiplyScalar(i % 2 ? 0.9 : 1).getHex(), s * L * 0.52, top - 0.06, z + (i - 3.5) * 0.44, L * 0.72, 0.03, 0.4);
      }
    }
    if (balcony) {
      const n = round(W / 1.4);
      k(0xe8fbff, 0, 0.56, -0.07, W, 0.94, 0.02, 'box', 'glass'), k(0xc9d1d2, 0, 1.07, -0.07, W, 0.06, 0.09, 'box', 'metal');
      for (let i = 0; i <= n; i++) k(0xc9d1d2, (i / n - 0.5) * W, 0.53, -0.07, 0.04, 1.06, 0.05, 'box', 'metal');
      // Long curtains on both sides of each pane towards it
      for (const o of room.items) if (o.kind === 'glass') {
        const look = lookAt(o.x, o.z - 0.4), ends = [o.x - o.w / 2, o.x + o.w / 2];
        k(look.dark, o.x, 2.78, o.z - 0.17, o.w - 0.1, 0.03, 0.03, 'box', 'metal');
        for (const s of [-1, 1]) for (let i = 0; i < (o.w > 2 ? 5 : 3); i++) k(i % 2 ? look.sheet : tone.set(look.sheet).multiplyScalar(0.93).getHex(), ends[s > 0 ? 1 : 0] - s * (0.14 + i * 0.1), 1.4, o.z - 0.17, 0.12, 2.72, i % 2 ? 0.1 : 0.06, 'cylinder');
      }
    }

    // Tiles on the lower half of the walls of a bathroom
    const gates = room.items.filter((o) => o.kind === 'leaf');
    for (const o of room.floors) if (o.what === 'bath') {
      const color = looks[o.unit]?.tiles ?? hall.tiles, high = 1.25, dull = tone.set(color).multiplyScalar(0.9).getHex();
      for (const [long, line, from, to] of [[true, o.z0, o.x0, o.x1], [true, o.z1, o.x0, o.x1], [false, o.x0, o.z0, o.z1], [false, o.x1, o.z0, o.z1]]) {
        const gaps = gates.filter((g) => abs((long ? g.z : g.x) - line) < 0.2 && (long ? g.w > g.d : g.d > g.w)).map((g) => (long ? [g.x - g.w / 2 - 0.02, g.x + g.w / 2 + 0.02] : [g.z - g.d / 2 - 0.02, g.z + g.d / 2 + 0.02])).filter(([p, n]) => n > from && p < to).sort((p, n) => p[0] - n[0]);
        let t = from;
        for (const [p, n] of [...gaps, [to, to]]) {
          const wide = p - t, mid = (p + t) / 2, part = (paint, along, y, w, h, thick) => (long ? k(paint, along, y, line, w, h, thick, 'box', 'polished') : k(paint, line, y, along, thick, h, w, 'box', 'polished'));
          if (wide > 0.05) {
            part(color, mid, high / 2, wide, high, 0.02), part(dull, mid, high, wide, 0.04, 0.035);
            for (let y = 0.25; y < high - 0.1; y += 0.25) part(dull, mid, y, wide, 0.008, 0.024);
            for (let u = t + 0.25; u < p; u += 0.25) part(dull, u, high / 2, 0.008, high, 0.024);
          }
          t = n;
        }
      }
    }

    // --------------------------------------------------------------- Lamps
    const spot = (x, z, r = 0.17) => k(0xfff1d2, x, top - 0.01, z, r, 0.025, r, 'cylinder', 'lit');
    const walls = room.items.filter((o) => ['wall', 'header', 'glass'].includes(o.kind)), clear = (x, z) => !walls.some((o) => abs(o.x - x) < o.w / 2 + 0.45 && abs(o.z - z) < o.d / 2 + 0.45);
    if (work) {
      // Flat panels of light in rows
      const nx = max(1, round(W / 3.4)), nz = max(1, round(D / 3.2));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = ((i + 0.5) / nx - 0.5) * W, z = -((j + 0.5) / nz) * D;
        if (walls.some((o) => abs(o.x - x) < o.w / 2 + 0.66 && abs(o.z - z) < o.d / 2 + 0.2) || (stair && z < well + 0.3 && abs(x) < hole + 0.8)) continue;
        k(0xfff6e4, x, top - 0.012, z, 1.2, 0.025, 0.3, 'box', 'lit'), k(0xc9cdcc, x, top - 0.006, z, 1.28, 0.02, 0.38);
      }
    } else if (home !== 'lobby') {
      const nx = round(W / 2.3), from = -balcony, nz = round((D - balcony) / 2.3);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = ((i + 0.5) / nx - 0.5) * W, z = from - ((j + 0.5) / nz) * (D - balcony);
        if (clear(x, z) && !(stair && z < well + 0.3 && abs(x) < hole + 0.3)) spot(x, z);
      }
      if (balcony) for (let x = -L + 1.5; x < L; x += 3) spot(x, -balcony / 2, 0.14);
    }

    // ------------------------------------------------------- The furniture
    const sets = new Map();
    const kindsOf = (index) => {
      if (sets.has(index)) return sets.get(index);
      const c = looks[index] ?? hall, tools = { k, brass, white, green, ink, level: 1 }, art = { ...c, accent: c.art ?? c.accent };
      const set = { ...furniture({ ...tools, c }), ...household({ k, c }), ...(work && workplace({ k, c })), painting: household({ k, c: art }).painting, hanging: household({ k, c: art }).hanging };
      if (c.duvet !== undefined) for (const kind of ['kingbed', 'singlebed']) set[kind] = { ...furniture({ ...tools, c: { ...c, accent: c.duvet } }), ...household({ k, c: { ...c, accent: c.duvet } }) }[kind];
      sets.set(index, set);
      return set;
    };
    const flat = new Set(['wall', 'glass', 'rug', 'mat', 'column', 'painting', 'header', 'hanging', 'plate', 'bars', 'whiteboard', 'screen', 'shutter', 'flights', 'keys', 'emblem', 'sign', 'vault', 'backdrop']);
    const shown = room.items.find((o) => o.kind === 'painting' && !o.other && o.unit !== undefined);
    const stage = (o) => (work || ['wall', 'header', 'glass'].includes(o.kind) ? root : o.unit === undefined ? hallway : fine), order = [root, hallway, fine];
    for (const o of [...room.items].sort((p, n) => order.indexOf(stage(p)) - order.indexOf(stage(n)))) {
      const draw = kindsOf(o.unit)[o.kind];
      if (!draw) continue;
      if (into !== stage(o)) place.identity(), finishUp(), (into = stage(o));
      const across = abs(o.fx ?? 0) > abs(o.fz ?? 1);
      place.makeRotationY(atan2(o.fx ?? 0, o.fz ?? 1)).setPosition(o.x, 0, o.z);
      draw(across ? o.d : o.w, across ? o.w : o.d, o.h, o === shown ? { ...o, shown: true } : o);
      if (!flat.has(o.kind)) low.push([o.x, o.z, o.w, o.d]);
    }
    place.identity();
    finishUp();
    into = hallway;
    // The side of an apartment that one sees from the corridor belongs to the house.
    for (const u of units) if (u.door) {
      const s = sides0(u), z = u.door.z + s * 0.076, half = 0.575, long = u.x1 - u.x0;
      for (const [x0, x1] of [[u.x0, u.door.x - half], [u.door.x + half, u.x1]]) k(hall.wall, (x0 + x1) / 2, top / 2, z, x1 - x0, top, 0.012), k(hall.dark, (x0 + x1) / 2, 0.07, z + s * 0.01, x1 - x0, 0.14, 0.016);
      k(hall.wall, u.door.x, (2.26 + top) / 2, z, 2 * half, top - 2.26, 0.012);
      // A lamp beside the door, and a mat in front of it
      const e = u.door.x - u.x0 > long / 2 ? -1 : 1;
      k(brass, u.door.x + e * 1.4, 1.95, z + s * 0.03, 0.05, 0.3, 0.06, 'box', 'metal'), k(0xffe3ad, u.door.x + e * 1.4, 2.02, z + s * 0.08, 0.12, 0.22, 0.12, 'cylinder', 'lit');
      k(hall.accent, u.door.x, 0.012, z + s * 0.42, 0.9, 0.016, 0.5);
    }
    function sides0(u) { return u.door.z < (u.z0 + u.z1) / 2 ? -1 : 1; }
    for (const o of room.items) if (o.kind === 'plate') {
      const { material, shapes } = digits(), text = String(o.number), s = o.fz || 1, n = text.length;
      k(0x24343a, o.x, 1.6, o.z + s * 0.022, 0.09 * n + 0.08, 0.22, 0.02, 'box', 'polished');
      if (!floors.has(material)) floors.set(material, []);
      [...text].forEach((t, i) => floors.get(material).push(shapes[t].clone().rotateY(s > 0 ? 0 : PI).translate(o.x + s * (i - (n - 1) / 2) * 0.09, 1.6, o.z + s * 0.034)));
    }
    finishUp();
    return { root, hallway, fine };
  }
  // The doors, each in the colours of its apartment
  const leaf = (room, colors) => (o) => {
    // The door of the apartment that one can buy has its own colour.
    const unit = room.units[o.unit], look = unit ? lookOf(unit, colors) : hallOf(room), front = unit?.door && abs(unit.door.z - o.z) < 0.02 && abs(unit.door.x - o.x) < 0.02, panel = front ? (unit.own ? hallOf(room).accent : hallOf(room).wood) : room.work === 'clinic' ? 0xd5e6e1 : room.work || look.wood === look.dark ? look.wood : 0xf3efe6;
    return { panel, inset: new T.Color(panel).multiplyScalar(0.88).getHex(), handle: brass, frame: ink, trim: front ? hallOf(room).dark : white, wall: look.wall, deep: 0.14 };
  };
  return { build, leaf };
}
