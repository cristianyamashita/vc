// The shape of every building of Central. Plain data without Three.js: the room
// server also needs it, because drones and shots pass over the setbacks.
//
// The footprint, the height and the door of a building never change, since they
// are in saved games. What changes is what stands inside that box: `volumes` are
// prisms between two storeys, and `tops`, `door` and `trim` are drawn by
// tower-view.js. Across the front runs `u`, and `f` points at the street.
import { buildings, hospital, policeStation, random } from './world.js';
import { bays, footing } from './addresses.js';
import { approach } from './roadside.js';

const { PI, abs, max, min, round, floor, hypot } = Math;
const pick = (list, r) => list[floor(r() * list.length)];

// Outlines, counter-clockwise from the back left corner
export const rect = (u0, u1, f0, f1) => [[u0, f0], [u1, f0], [u1, f1], [u0, f1]];
// `back` and `front` cut the corners of that side.
const cut = (u0, u1, f0, f1, front, back = front) => [
  ...(back ? [[u0, f0 + back], [u0 + back, f0], [u1 - back, f0], [u1, f0 + back]] : [[u0, f0], [u1, f0]]),
  ...(front ? [[u1, f1 - front], [u1 - front, f1], [u0 + front, f1], [u0, f1 - front]] : [[u1, f1], [u0, f1]]),
];
const arc = (u, f, r, from, to, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [u + r * Math.cos(a), f + r * Math.sin(a)];
  });
const rounded = (u0, u1, f0, f1, r, back = 0) => [
  ...(back ? [...arc(u0 + r, f0 + r, r, PI, PI * 1.5, 4), ...arc(u1 - r, f0 + r, r, PI * 1.5, PI * 2, 4)] : [[u0, f0], [u1, f0]]),
  ...arc(u1 - r, f1 - r, r, 0, PI / 2, 4),
  ...arc(u0 + r, f1 - r, r, PI / 2, PI, 4),
];
const circle = (r, n) => arc(0, 0, r, 0, 2 * PI - (2 * PI) / n, n - 1);

// Colours of the walls, by the kind of wall
const bricks = [0x9a4a36, 0x6f3b30, 0xb87c50, 0xc7a878, 0xd9d1c4, 0x58504c, 0x86583f, 0xa8603f];
const stones = [0xcfc3ab, 0xa5a49e, 0xb59a8b, 0xc9ab80, 0xe2dbcc, 0x7f8285];
const paints = [0xc9785a, 0xd9ab62, 0x93a88c, 0xeadfc9, 0xdcaea0, 0xa2bac4, 0xf0ece4, 0xb9694f, 0x7d95a0, 0xd8c08a];
const panels = [0xeeece6, 0x6a5747, 0x474d54, 0x86a0b0, 0x7aa294, 0xb9b4a8, 0xd9d3c6];
const metals = [0xc7ced2, 0x5a6066, 0x8d7455, 0x3c4348];
// Tints of the glass
export const glazes = { clear: [1, 1, 1], blue: [0.7, 0.92, 1.22], green: [0.78, 1.08, 0.94], bronze: [1.2, 0.95, 0.72], smoke: [0.62, 0.64, 0.7] };

const vol = (poly, from, to, face, tone, more) => ({ poly, from, to, face, tone, rim: 'parapet', deck: 'gravel', ...more });

// `t` has the half width `w`, the half depth `d` and the number of storeys `F`.
const kinds = {
  // Two to four old houses side by side, each with its own height and colour
  row: {
    floors: [2, 7], weight: 1.1, homes: true, doors: ['stoop', 'arch', 'awning'],
    build({ w, d, F, front }, r) {
      const n = max(2, min(4, round((2 * w) / 11))), wide = (2 * w) / n, tall = floor(r() * n), volumes = [], tops = [];
      let last = -1;
      for (let i = 0; i < n; i++) {
        const u0 = -w + i * wide, u1 = u0 + wide, to = i === tall ? F : max(2, F - 1 - (r() < 0.3 && F > 4 ? 1 : 0) + (r() < 0.25 ? 1 : 0));
        let tone;
        do tone = floor(r() * (bricks.length + 3));
        while (tone === last);
        last = tone;
        const painted = tone >= bricks.length, face = painted ? pick(['square', 'slim'], r) : r() < 0.75 ? 'sash' : 'brick';
        const back = i === floor(n / 2) || (n === 2) ? 0 : pick([0, 0.35, 0.7], r);
        volumes.push(vol(rect(u0, u1, -d, d - back), 0, to, face, painted ? pick(paints, r) : bricks[tone], {
          rim: pick(['bracket', 'cornice', 'parapet'], r), blank: { left: i > 0, right: i < n - 1 },
          bands: r() < 0.5 ? [{ every: 1, from: 1, out: 0.1, h: 0.2 }] : [{ at: [1], out: 0.22, h: 0.3 }],
        }));
        const u = (u0 + u1) / 2;
        tops.push({ type: 'chimney', u: u0 + 0.9, f: -d * 0.35, at: to }, { type: 'stairs', u, f: -d * 0.5, at: to });
        if (i === tall) tops.push({ type: 'tank', u, f: d * 0.25, at: to });
        else if (r() < 0.6) tops.push({ type: 'garden', u, f: d * 0.3, w: wide * 0.7, d: d * 0.6, at: to });
      }
      const i = (tall + 1) % n;
      return { volumes, tops, escapes: front ? [{ u: -w + (i + 0.5) * wide, to: volumes[i].to, f: volumes[i].poly[2][1] }] : [], units: true, plinth: 'stone' };
    },
  },
  // A factory turned into studios
  loft: {
    floors: [2, 9], weight: 1, doors: ['steel', 'awning', 'steel'],
    build({ w, d, F, front }, r) {
      const tone = pick(bricks, r), low = F > 4 && r() < 0.6, side = r() < 0.5 ? -1 : 1;
      const split = low ? side * w * 0.36 : 0, tops = [], volumes = [];
      const fins = [{ every: 2, out: 0.34, w: 0.62, tone: true, over: 0.7 }];
      const main = side > 0 ? [-w, split || w] : [split || -w, w];
      volumes.push(vol(rect(...main, -d, d), 0, F, 'loft', tone, { fins, rim: 'corbel', blank: low ? { right: side > 0, left: side < 0 } : {}, bands: [{ at: [1], out: 0.16, h: 0.34 }] }));
      if (low) volumes.push(vol(rect(...(side > 0 ? [split, w] : [-w, split]), -d, d), 0, F - 2, 'loft', tone, { fins, rim: 'corbel', bands: [{ at: [1], out: 0.16, h: 0.34 }] }));
      const u = (main[0] + main[1]) / 2, W = main[1] - main[0];
      if (F < 6) tops.push({ type: 'sawtooth', u, f: 0, w: W - 2.4, d: 2 * d - 2.4, at: F });
      else tops.push({ type: 'tank', u: u - W * 0.22, f: -d * 0.3, at: F }, { type: 'plant', u: u + W * 0.16, f: -d * 0.2, w: W * 0.35, d: d * 0.6, h: 2.6, at: F });
      if (low) tops.push({ type: 'garden', u: (split + side * w) / 2, f: d * 0.2, w: w * 0.5, d: d, at: F - 2 }, { type: 'stairs', u: (split + side * w) / 2, f: -d * 0.6, at: F - 2 });
      return { volumes, tops, escapes: front && r() < 0.6 ? [{ u: main[0] + W * 0.78, to: F, f: d }] : [], mural: r() < 0.7, plinth: 'brick' };
    },
  },
  // Storeys that step back, with gardens on the ledges
  terraces: {
    floors: [4, 12], weight: 1, homes: true, doors: ['vestibule', 'canopy', 'portal'],
    build({ w, d, F }, r) {
      const n = min(4, F - 1), tone = pick(paints, r), volumes = [], tops = [], lean = pick([-1, 0, 1], r);
      let from = 0, at = [w, w, d, d];
      for (let i = 0; i < n; i++) {
        const to = i === n - 1 ? F : max(from + 1, round((F * (i + 1)) / n)), [l, rr, b, fr] = at;
        volumes.push(vol(rect(-l, rr, -b, fr), from, to, { front: 'doors', back: 'doors', left: 'render', right: 'render' }, tone, {
          rim: 'glass', deck: 'tiles', balconies: i || to > 1 ? [{ side: 'front', from: max(1, from + 1), mode: 'full', depth: 1.1, rail: 'glass' }] : [],
        }));
        if (i < n - 1) tops.push({ type: 'hedges', at: to, outer: [-l, rr, -b, fr], inner: null });
        from = to;
        const step = min(3.4, (d * 1.1) / n);
        at = [l - (lean < 0 ? 2.4 : lean ? 0 : 1.3), rr - (lean > 0 ? 2.4 : lean ? 0 : 1.3), b - (F > 7 ? 1.2 : 0), fr - step];
        if (tops.length && i < n - 1) tops.at(-1).inner = [-at[0], at[1], -at[2], at[3]];
      }
      const [l, rr, b, fr] = [volumes.at(-1).poly[0][0], volumes.at(-1).poly[1][0], volumes.at(-1).poly[0][1], volumes.at(-1).poly[2][1]];
      tops.push({ type: 'pergola', u: (l + rr) / 2, f: fr - 3.2, w: (rr - l) * 0.55, d: 3.6, at: F }, { type: 'stairs', u: (l + rr) / 2 + 2, f: b + 3, at: F }, { type: 'solar', u: (l + rr) / 2 - 3, f: b + 3, w: 6, d: 3.4, at: F });
      return { volumes, tops, plinth: 'stone' };
    },
  },
  // A courtyard above the ground floor, open to the street or to one side
  court: {
    floors: [4, 16], weight: 1, homes: true, doors: ['portal', 'canopy', 'arch'],
    build({ w, d, F }, r) {
      const face = pick(['slim', 'render', 'square', 'stone'], r), tone = pick(face === 'stone' ? stones : paints, r), other = pick(stones, r);
      const p = F > 7 ? 2 : 1, n = w * (0.3 + r() * 0.12), m = d * (0.8 + r() * 0.25), arm = r() < 0.5 ? max(p + 2, F - 1 - floor(F / 5)) : F, side = r() < 0.5 ? -1 : 1;
      const volumes = [vol(rect(-w, w, -d, d), 0, p, 'stone', other, { rim: 'rail', deck: 'tiles', bands: [{ at: [p], out: 0.25, h: 0.35 }] })];
      const more = { bands: [{ every: 2, from: p + 2, out: 0.12, h: 0.22 }], rim: 'cornice' };
      const wing = (s) => (s > 0 ? rect(n, w, d - m, d) : rect(-w, -n, d - m, d));
      volumes.push(vol(rect(-w, w, -d, d - m), p, F, face, tone, more));
      for (const s of [-1, 1]) volumes.push(vol(wing(s), p, s === side ? arm : F, face, tone, { ...more, open: 'back', balconies: [{ side: s > 0 ? 'left' : 'right', from: p + 1, mode: 'stagger', depth: 1.2, rail: 'bars' }] }));
      const tops = [
        { type: 'garden', u: 0, f: d - m / 2, w: 2 * n - 1.6, d: m - 1.6, at: p, trees: true },
        { type: 'plant', u: -w * 0.4, f: -d * 0.62, w: w * 0.45, d: d * 0.4, h: 2.4, at: F },
        { type: 'solar', u: w * 0.4, f: -d * 0.6, w: w * 0.6, d: d * 0.45, at: F },
      ];
      if (arm < F) tops.push({ type: 'pergola', u: (side * (n + w)) / 2, f: d - m * 0.4, w: (w - n) * 0.7, d: m * 0.5, at: arm });
      return { volumes, tops, plinth: 'stone' };
    },
  },
  // Flats with a balcony each
  flats: {
    floors: [4, 32], weight: 1.5, homes: true, doors: ['canopy', 'vestibule', 'portal', 'awning'],
    build({ w, d, F }, r) {
      const tone = pick(paints, r), accent = pick([0xc9785a, 0x2f6f73, 0xd9a24a, 0x54616b, 0x8a4a3c, 0x6f8f6a], r);
      const p = F > 9 ? 2 : 1, inset = F > 9 ? 1.6 : 0.5, W = w - inset, D = d - inset - (F > 9 ? 1 : 0.6);
      const mode = pick(['full', 'stagger', 'pairs', 'corner'], r), rail = pick(['glass', 'bars', 'solid'], r), depth = 1.5;
      const balconies = ['front', 'back'].map((side) => ({ side, from: p + 1, mode, rail, depth, accent }));
      const body = vol(F > 9 && r() < 0.5 ? cut(-W, W, -D, D, 2.4) : rect(-W, W, -D, D), p, F, { front: 'doors', back: 'doors', left: 'render', right: 'render' }, tone, {
        balconies, rim: 'parapet', deck: 'tiles', stripes: r() < 0.6 ? { color: accent, w: 2.2 } : null,
      });
      const tops = [
        { type: 'plant', u: 0, f: -D * 0.35, w: W * 0.6, d: D * 0.5, h: 3.4, at: F, color: accent },
        { type: r() < 0.5 && F > 7 ? 'pool' : 'pergola', u: W * 0.4, f: D * 0.42, w: W * 0.75, d: D * 0.6, at: F },
        { type: 'solar', u: -W * 0.55, f: D * 0.4, w: W * 0.6, d: D * 0.5, at: F },
      ];
      return { volumes: [vol(rect(-w, w, -d, d), 0, p, r() < 0.5 ? 'stone' : 'curtain', pick(stones, r), { rim: 'rail', deck: 'tiles' }), body], tops, plinth: 'stone', edge: inset > 1 };
    },
  },
  // Dressed stone under a slate roof with dormers
  mansard: {
    floors: [4, 9], weight: 1, homes: true, doors: ['portal', 'arch'],
    build({ w, d, F }, r) {
      const tone = pick(stones, r), c = r() < 0.6 ? 3.2 : 0, face = pick(['slim', 'stone', 'sash'], r), ledge = [{ at: [1], out: 0.3, h: 0.36 }, { at: [F - 1], out: 0.2, h: 0.28 }];
      const outline = cut(-w, w, -d, d, c, 0);
      return {
        volumes: [
          vol(outline, 0, 1, 'stone', tone, { rim: 'none', deck: 'none', grooves: true }),
          vol(outline, 1, F - 1, face, tone, { rim: 'none', deck: 'none', bands: ledge, balconies: [{ side: 'front', from: 2, to: 3, mode: 'full', depth: 0.7, rail: 'bars' }, ...(F > 5 ? [{ side: 'front', from: F - 2, to: F - 1, mode: 'full', depth: 0.6, rail: 'bars' }] : [])] }),
        ],
        tops: [{ type: 'mansard', outline, at: F - 1, h: 1, color: pick([0x4b545c, 0x5a4a45, 0x59706b], r) }, { type: 'chimney', u: -w * 0.6, f: -d * 0.3, at: F, tall: 2.6 }, { type: 'chimney', u: w * 0.55, f: d * 0.1, at: F, tall: 2.6 }, ...(c ? [{ type: 'lantern', u: (r() < 0.5 ? -1 : 1) * (w - 2.6), f: d - 2.6, at: F }] : [])],
        plinth: 'stone',
      };
    },
  },
  // Long white bands with rounded corners and a stair tower
  ribbon: {
    floors: [2, 14], weight: 1, doors: ['canopy', 'vestibule', 'marquee'],
    build({ w, d, F, avenue }, r) {
      const tone = pick([0xf0ece4, 0xe9dcc4, 0xd9b9a2, 0xb9cdd0, 0xeeece6], r), side = r() < 0.5 ? -1 : 1, c = min(5.5, w * 0.34), u = side * w * 0.42;
      return {
        volumes: [
          vol(rounded(-w, w, -d, d, c), 0, F, 'ribbon', tone, { rim: 'band', bands: [{ every: 1, from: 1, out: 0.42, h: 0.12, front: true }] }),
          vol(rect(u - 2.6, u + 2.6, d - 7, d + (avenue ? 0.5 : 0.7)), avenue ? 0.35 : 1, F + 0.9, { front: 'curtain', back: null, left: null, right: null }, pick([0xc9785a, 0x2f5f63, 0xd9a24a, 0x3c4b57], r), { rim: 'none', deck: 'zinc', under: true, extra: true }),
        ],
        tops: [{ type: 'plant', u: -side * w * 0.35, f: -d * 0.3, w: w * 0.6, d: d * 0.6, h: 2.6, at: F }, { type: 'units', u: u, f: -d * 0.45, n: 4, at: F }, { type: 'mast', u: u, f: d - 4, h: 7, at: F + 0.9 }],
        door: { u: 0 }, plinth: 'dark',
      };
    },
  },
  // Two sheds with pitched roofs and a glass hall between them
  gables: {
    floors: [2, 7], weight: 0.8, doors: ['vestibule', 'steel', 'marquee'],
    build({ w, d, F }, r) {
      const tone = pick([0x3f4347, 0x7a4a38, 0xe6e0d4, 0x5d7168, 0x9b7b56], r), n = w > 17 ? 3 : 2, hall = w * 0.16, wide = (2 * w - (n - 1) * 2 * hall) / n;
      const volumes = [], tops = [], face = pick(['slim', 'loft', 'sash'], r);
      for (let i = 0; i < n; i++) {
        const u0 = -w + i * (wide + 2 * hall), to = i === 1 && n === 3 ? F : max(2, F - (r() < 0.5 && n === 3 ? 1 : 0));
        volumes.push(vol(rect(u0, u0 + wide, -d, d), 0, to, face, tone, { rim: 'none', deck: 'none' }));
        tops.push({ type: 'gable', u: u0 + wide / 2, f: 0, w: wide, d: 2 * d, h: min(5, wide * 0.42), at: to, color: tone, zinc: pick([0x6f787c, 0x3c4246], r) });
        if (i < n - 1) volumes.push(vol(rect(u0 + wide, u0 + wide + 2 * hall, -d + 1.4, d - 1.2), 0, max(1, F - 1), 'curtain', 0xc7ced2, { rim: 'none', deck: 'zinc', glaze: 'clear' }));
      }
      if (!volumes.some((o) => o.to === F && o.face === face)) (volumes[0].to = F), (tops[0].at = F);
      return { volumes, tops, door: { u: 0, back: n === 2 ? 1.2 : 0 }, plinth: 'dark' };
    },
  },
  // An old skyscraper with vertical piers and setbacks
  setback: {
    floors: [9, 45], weight: 1.4, doors: ['portal', 'marquee'],
    build({ w, d, F }, r) {
      const tone = pick([0xcfc3ab, 0xb59a8b, 0xc9ab80, 0xa5a49e, 0x9a5f45, 0xe2dbcc], r), n = F > 16 ? 4 : 3;
      const shares = n === 4 ? [0.2, 0.55, 0.82, 1] : [0.3, 0.72, 1], widths = n === 4 ? [1, 0.84, 0.66, 0.46] : [1, 0.8, 0.56];
      const volumes = [], tops = [];
      let from = 0;
      shares.forEach((share, i) => {
        const to = i === n - 1 ? F : max(from + 1, round(F * share)), k = widths[i];
        volumes.push(vol(cut(-w * k, w * k, -d * k, d * k, i ? 1.3 : 0), from, to, 'piers', tone, {
          rim: 'steps', deck: 'gravel', fins: [{ every: 2, out: 0.3, w: 0.7, tone: true, over: 1.7 }], lit: i > 0,
        }));
        from = to;
      });
      tops.push({ type: 'spire', u: 0, f: 0, w: w * widths.at(-1) * 1.1, h: min(22, 5 + F * 0.42), at: F, color: tone, crown: pick([0x6fa394, 0xc9a24f, 0x8a9499], r) });
      return { volumes, tops, plinth: 'dark' };
    },
  },
  // Glass on a stone base, with a sloping top
  curtain: {
    floors: [7, 45], weight: 1.4, doors: ['vestibule', 'marquee', 'canopy'],
    build({ w, d, F, avenue }, r) {
      const p = avenue ? 1 : 2, c = pick([0, 3, 5], r), i = F > 14 ? 2.2 : 1, glaze = pick(['blue', 'green', 'smoke', 'clear', 'bronze'], r), tone = pick(metals, r);
      const tilt = pick([[0, 1.6], [1.6, 0], [0, 0]], r);
      return {
        volumes: [
          vol(rect(-w, w, -d, d), 0, p, 'curtain', pick(stones, r), { rim: 'rail', deck: 'tiles', bands: [{ at: [p], out: 0.35, h: 0.45 }] }),
          vol(cut(-w + i, w - i, -d + i, d - i, c), p, F, 'curtain', tone, { glaze, rim: tilt[0] || tilt[1] ? 'none' : 'screen', deck: 'zinc', tilt, bands: F > 12 ? [{ every: 8, from: p + 8, out: 0.12, h: 0.5 }] : [] }),
        ],
        tops: [...(tilt[0] || tilt[1] ? [] : [{ type: 'plant', u: 0, f: 0, w: w * 0.8, d: d * 0.7, h: 2.6, at: F }]), ...(F > 14 ? [{ type: 'mast', u: w * 0.4, f: tilt[1] ? d * 0.5 : -d * 0.5, h: 11, at: F + (tilt[0] || tilt[1] ? 1 : 0), red: true }] : [])],
        plinth: 'dark', edge: true, sign: F > 14,
      };
    },
  },
  // Two slabs of different height around a dark core
  twins: {
    floors: [10, 45], weight: 1.2, doors: ['marquee', 'vestibule'],
    build({ w, d, F }, r) {
      const tone = pick(panels, r), second = pick(panels, r), p = 2, short = max(p + 3, round(F * (0.68 + r() * 0.14))), s = r() < 0.5 ? -1 : 1, face = pick(['panel', 'glass', 'ribbon'], r), glaze = pick(['blue', 'smoke', 'clear'], r);
      const half = (k) => (k > 0 ? [w * 0.1, w - 0.8] : [-w + 0.8, -w * 0.1]);
      const fins = [{ every: 2, out: 0.42, w: 0.16, over: 0.4 }];
      return {
        volumes: [
          vol(rect(-w, w, -d, d), 0, p, 'curtain', 0x5a6066, { rim: 'rail', deck: 'tiles', bands: [{ at: [p], out: 0.3, h: 0.4 }] }),
          vol(rect(...half(s), -d + 0.8, d - 4), p, F, face, tone, { fins, glaze, rim: 'screen' }),
          vol(rect(...half(-s), -d + 4, d - 0.8), p, short, face, second, { fins, glaze, rim: 'screen' }),
          vol(rect(-w * 0.1, w * 0.1, -d + 5, d - 5), p, short + 1, 'curtain', 0x3c4348, { glaze: 'smoke', rim: 'none', deck: 'zinc', extra: true }),
        ],
        tops: [{ type: 'plant', u: s * w * 0.5, f: -1.6, w: w * 0.55, d: d * 0.8, h: 3, at: F }, { type: 'mast', u: s * w * 0.72, f: -d * 0.5, h: 12, at: F, red: true }, { type: 'units', u: -s * w * 0.52, f: 1.5, n: 6, at: short }],
        plinth: 'dark', edge: true, sign: true,
      };
    },
  },
  // A drum of glass
  round: {
    floors: [7, 45], weight: 1.1, doors: ['vestibule', 'marquee'],
    build({ w, d, F, avenue }, r) {
      const p = avenue ? 1 : 2, R = min(w, d) - 0.7, long = max(w, d) - 0.7 - R, face = pick(['curtain', 'ribbon', 'curtain'], r), tone = pick(face === 'ribbon' ? [0xf0ece4, 0xe9dcc4, 0xc9d2d2] : metals, r);
      const across = w > d, poly = [];
      for (const [x, y] of circle(R, 32)) poly.push(across ? [x + Math.sign(round(x * 1e3)) * long, y] : [x, y + Math.sign(round(y * 1e3)) * long]);
      return {
        volumes: [
          vol(rounded(-w, w, -d, d, 4), 0, p, face === 'ribbon' ? 'ribbon' : 'curtain', pick(stones, r), { rim: 'rail', deck: 'tiles', bands: [{ at: [p], out: 0.35, h: 0.45 }] }),
          vol(poly, p, F, face, tone, { glaze: pick(['blue', 'green', 'bronze', 'smoke'], r), rim: 'screen', bands: face === 'ribbon' ? [{ every: 1, from: p + 1, out: 0.55, h: 0.16 }] : [{ every: 4, from: p + 4, out: 0.4, h: 0.3 }] }),
        ],
        tops: [{ type: 'drum', u: 0, f: 0, w: R * 1.1, h: 3.4, at: F }, { type: 'halo', u: 0, f: 0, poly, at: F }],
        plinth: 'dark', edge: true,
      };
    },
  },
  // Dark glass behind steel crosses
  braced: {
    floors: [10, 45], weight: 1, doors: ['marquee', 'canopy'],
    build({ w, d, F }, r) {
      const dark = r() < 0.65, i = 0.9, tone = dark ? 0x3c4348 : 0xd9d3c6;
      return {
        volumes: [vol(rect(-w, w, -d, d), 0, 1, 'curtain', tone, { rim: 'none', deck: 'gravel' }), vol(rect(-w + i, w - i, -d + i, d - i), 1, F, dark ? 'glass' : 'panel', tone, { glaze: dark ? 'smoke' : 'blue', rim: 'screen', braces: { color: dark ? 0x6b7378 : 0xb5493a, w: 0.55 } })],
        tops: [{ type: 'plant', u: 0, f: 0, w: w * 1.1, d: d * 1.1, h: 3.6, at: F, color: tone }, { type: 'mast', u: -w * 0.35, f: 0, h: 15, at: F, red: true }, { type: 'mast', u: w * 0.35, f: 0, h: 12, at: F, red: true }],
        plinth: 'dark',
      };
    },
  },
  // Open storeys with trees in the middle of the tower
  garden: {
    floors: [11, 45], weight: 1.2, homes: true, doors: ['vestibule', 'canopy'],
    build({ w, d, F }, r) {
      const i = 1.6, gaps = F > 22 ? 2 : 1, tone = pick([0xeeece6, 0xb9b4a8, 0xd9b9a2, 0x86a0b0], r), W = w - i, D = d - i, volumes = [vol(rect(-w, w, -d, d), 0, 2, 'curtain', pick(stones, r), { rim: 'rail', deck: 'tiles' })], tops = [], gardens = [];
      let from = 2;
      const run = (F - 2 - gaps * 2) / (gaps + 1), rail = pick(['glass', 'bars'], r), mode = pick(['pairs', 'stagger', 'corner'], r);
      for (let k = 0; k <= gaps; k++) {
        const to = k === gaps ? F : round(from + run);
        volumes.push(vol(rect(-W, W, -D, D), from, to, { front: 'doors', back: 'doors', left: 'slim', right: 'slim' }, tone, { rim: k === gaps ? 'parapet' : 'none', deck: 'tiles', under: k > 0, balconies: ['front', 'back'].map((side) => ({ side, from: from + (k ? 0 : 1), mode, rail, depth: 1.4 })) }));
        if (k < gaps) {
          volumes.push(vol(rect(-W * 0.45, W * 0.45, -D * 0.5, D * 0.5), to, to + 2, 'curtain', 0x5a6066, { rim: 'none', deck: 'none' }));
          gardens.push({ at: to, outer: [-W, W, -D, D], inner: [-W * 0.45, W * 0.45, -D * 0.5, D * 0.5] });
        }
        from = to + 2;
      }
      for (const g of gardens) tops.push({ type: 'skygarden', ...g });
      tops.push({ type: 'plant', u: 0, f: -D * 0.3, w: W * 0.7, d: D * 0.5, h: 3, at: F }, { type: 'garden', u: 0, f: D * 0.45, w: W * 1.4, d: D * 0.6, at: F });
      return { volumes, tops, plinth: 'stone', edge: true };
    },
  },
  // Blocks piled up out of line
  stack: {
    floors: [4, 40], weight: 1.2, doors: ['vestibule', 'canopy', 'steel'],
    build({ w, d, F }, r) {
      const n = F > 15 ? 5 : F > 7 ? 4 : 3, off = min(2.6, w * 0.17), volumes = [], dark = r() < 0.5;
      const tones = dark ? [0x474d54, 0xd9a24a, 0x474d54, 0xeeece6, 0x474d54] : [0xeeece6, pick([0xc9785a, 0x7aa294, 0x86a0b0], r), 0xeeece6, 0x6a5747, 0xeeece6];
      let from = 0, su = r() < 0.5 ? 1 : -1, sf = 1, middle;
      for (let i = 0; i < n; i++) {
        const to = i === n - 1 ? F : max(from + 1, round((F * (i + 1)) / n + (r() - 0.5) * 0.6));
        const u = i ? su * off : 0, f = i ? sf * off * 0.7 : 0, W = i ? w - off : w, D = i ? d - off * 0.7 : d;
        volumes.push(vol(rect(u - W, u + W, f - D, f + D), from, to, ['panel', 'slim', 'curtain', 'ribbon', 'slim'][(i + (dark ? 2 : 0)) % 5], tones[i], { rim: 'glass', deck: 'tiles', under: i > 0, glaze: 'smoke' }));
        middle = [u, f];
        from = to;
        if (i % 2) sf = -sf;
        else su = -su;
      }
      const [u, f] = middle;
      return { volumes, tops: [{ type: 'plant', u: u + w * 0.2, f: f - d * 0.2, w: w * 0.6, d: d * 0.5, h: 2.6, at: F }, { type: 'pergola', u: u - w * 0.4, f: f + d * 0.35, w: w * 0.7, d: d * 0.5, at: F }], plinth: 'dark' };
    },
  },
  // The hospital and the police station
  clinic: {
    build({ w, d, F }) {
      return {
        volumes: [
          vol(rounded(-w, w, -d, d, 3), 0, F, 'ribbon', 0xf2f4f2, { rim: 'band', bands: [{ every: 1, from: 1, out: 0.34, h: 0.12, front: true }], glaze: 'green' }),
          vol(rect(-w * 0.2, w * 0.2, d - 6, d + 0.6), 0.3, F + 0.8, { front: 'curtain', left: null, right: null, back: null }, 0x147571, { rim: 'none', deck: 'zinc', extra: true, under: true }),
        ],
        tops: [{ type: 'helipad', u: 0, f: -d * 0.25, w: min(w, d) * 1.15, at: F }, { type: 'cross', u: 0, f: d + 0.66, at: F - 0.35 }, { type: 'units', u: -w * 0.72, f: d * 0.4, n: 4, at: F }], plinth: 'stone',
      };
    },
  },
  precinct: {
    build({ w, d, F }) {
      return {
        volumes: [vol(cut(-w, w, -d, d, 2.4, 0), 0, F, 'piers', 0xc3c6c8, { rim: 'steps', fins: [{ every: 2, out: 0.3, w: 0.7, tone: true, over: 1 }], bands: [{ at: [1], out: 0.3, h: 0.4, color: 0x153357 }] })],
        tops: [{ type: 'plant', u: 0, f: -d * 0.3, w: w * 0.8, d: d * 0.5, h: 2.8, at: F, color: 0x31465c }, { type: 'mast', u: w * 0.6, f: -d * 0.4, h: 14, at: F, red: true }, { type: 'dish', u: -w * 0.6, f: -d * 0.4, at: F }, ...[-1, 1].map((s) => ({ type: 'flag', u: s * w * 0.55, f: d - 1.4, h: 6, at: F, color: s < 0 ? 0x153357 : 0xe0ad57 }))], plinth: 'stone',
      };
    },
  },
};

const names = [
  'Aurora', 'Edifício Ipê', 'Solar Nove', 'Kawa House', 'Casa Âmbar', 'Linho', 'Portal Sete', 'Mirante',
  '青葉ビル', '汐見タワー', 'Orquídea', 'Harbor One', 'Jacarandá', 'Vitral', 'Cedro', 'Nimbo',
  'Prisma', 'Lagoa', 'Boreal', '月見荘', '港ビル', 'Vila Flora', 'Trama', 'Quartzo',
  'Quay House', 'Cais 12', 'Meridiano', 'Orbe', 'Kanso', 'Volta Alta', 'Salina', 'Estúdio Norte',
  'Garoa', 'Edifício Umê', 'Pátio Azul', 'Hoshi', 'Vila Serena', 'Compasso', 'Ladeira', 'Farol',
  '桜坂ビル', '風見タワー', 'Magnólia', 'Pier Nine', 'Araucária', 'Cobogó', 'Tamarindo', 'Bruma',
  'Hélice', 'Manacá', 'Austral', '星ヶ丘荘', '川端ビル', 'Vila Tereza', 'Tear', 'Basalto',
  'Mill House', 'Doca 5', 'Paralelo', 'Lume', 'Sereno', 'Ponte Alta', 'Areia', 'Estúdio Sul',
];
export { names as buildingNames };

const near = 260;
function plan() {
  const list = [], solids = buildings.filter((b) => b.style !== 'house' && !b.kind);
  const shopping = new Set(bays.map((o) => o.b)), counts = {}, called = new Array(names.length).fill(0);
  for (const [id, b] of solids.entries()) {
    const { low, sill: base, roof, floors: F } = footing(b), avenue = abs(b.z) <= 85 && abs(b.x) < 565;
    const civic = avenue && b.z < 0 && (b.x === hospital.x ? 'clinic' : b.x === policeStation.x ? 'precinct' : null);
    const way = approach(b), sign = avenue ? -Math.sign(b.z) : way.sign, alongX = avenue ? false : way.alongX;
    const nx = alongX ? sign : 0, nz = alongX ? 0 : sign, r = random(9173 + id * 7919);
    for (let i = 0; i < 4; i++) r();
    const w = (alongX ? b.d : b.w) / 2, d = (alongX ? b.w : b.d) / 2;
    const t = { id, b, avenue, civic, nx, nz, w, d, F, low, base, roof, step: (roof - base) / F, x: b.x, z: b.z };
    // Room for fire stairs and balconies on each side
    const gap = (dx, dz) =>
      min(40, ...solids.filter((o) => o !== b).map((o) => {
        const ax = (o.x - b.x) * dx + (o.z - b.z) * dz, across = abs((o.x - b.x) * dz - (o.z - b.z) * dx);
        return ax > 0 && across < ((dz ? o.w + b.w : o.d + b.d) / 2) ? ax - (dx ? o.w + b.w : o.d + b.d) / 2 : 40;
      }));
    t.free = { front: gap(nx, nz), back: gap(-nx, -nz), right: gap(nz, -nx), left: gap(-nz, nx) };
    t.front = t.free.front > 4;
    // Neighbours are of another kind, and every kind is used as often as the others.
    const around = list.map((o) => [o, hypot(o.x - b.x, o.z - b.z)]).filter(([, far]) => far < near);
    let kind = civic, best = -Infinity;
    if (!civic)
      for (const [name, o] of Object.entries(kinds)) {
        if (!o.floors || F < o.floors[0] || F > o.floors[1] || (avenue && o.floors[0] > 8) || (name === 'round' && min(w, d) < 11)) continue;
        let score = -((counts[name] || 0) + 1) / o.weight + r() * 1.5;
        for (const [q, far] of around) if (q.kind === name) score -= 26 * (1 - far / near);
        if (score > best) (best = score), (kind = name);
      }
    counts[kind] = (counts[kind] || 0) + 1;
    // Of a few drafts, keep the one whose colour is furthest from the neighbours'.
    let made, clash = Infinity;
    for (let i = 0; i < (civic ? 1 : 5); i++) {
      const draft = kinds[kind].build(t, r), color = draft.volumes.at(-1).tone;
      let n = 0;
      for (const [q, far] of around) {
        const c = q.volumes.at(-1).tone, diff = abs((c >> 16) - (color >> 16)) + abs(((c >> 8) & 255) - ((color >> 8) & 255)) + abs((c & 255) - (color & 255));
        n += (1 - far / near) * max(0, 1 - diff / 130);
      }
      if (n < clash) (clash = n), (made = draft);
    }
    const spec = kinds[kind];
    const tower = { ...t, kind, homes: !!spec.homes, ...made };
    tower.door = { type: spec.doors ? pick(spec.doors, r) : 'civic', u: 0, back: 0, ...made.door };
    for (const [q, far] of around) if (far < 90 && q.door.type === tower.door.type && spec.doors) tower.door.type = pick(spec.doors, r);
    tower.number = 10 + ((id * 37) % 480);
    if (!avenue && (F > 5 || r() < 0.45)) {
      const start = floor(r() * names.length), least = min(...called);
      for (let i = 0; i < names.length && tower.name === undefined; i++) {
        const n = (start + i) % names.length;
        if (called[n] === least && !around.some(([q]) => q.name === n)) (tower.name = n), called[n]++;
      }
    }
    tower.accent = pick([0x7a3b2e, 0x24484a, 0x2f3b52, 0x8a5a34, 0x4a5a3c, 0x6b2f3a, 0x33383c], r);
    list.push(tower);
  }
  return list;
}

export const towers = plan();
export const towerOf = new Map(towers.map((t) => [t.b, t]));
// From the front of a building to the map
export const toMap = (t, u, f) => ({ x: t.x + t.nz * u + t.nx * f, z: t.z - t.nx * u + t.nz * f });
export const storeyAt = (t, n) => t.base + n * t.step;
// The kind of windows on the street side of a storey, for the rooms inside
export function faceAt(b, n) {
  const v = towerOf.get(b)?.volumes.filter((v) => !v.extra && v.face && v.from <= n && v.to > n).sort((p, q) => max(...q.poly.map((o) => o[1])) - max(...p.poly.map((o) => o[1])))[0];
  return typeof v?.face === 'string' ? v.face : v?.face.front;
}

// The solid part of each volume, for whatever flies between the setbacks, and
// whether addresses.js furnishes homes or offices above the ground floor.
for (const t of towers) {
  if (t.homes) t.b.homes = true;
  const boxes = [[-t.w, t.w, -t.d, t.d, -20, 0]];
  for (const { poly, from, to } of t.volumes) {
    const u = poly.map((p) => p[0]), f = poly.map((p) => p[1]), k = poly.length > 20 ? 0.9 : 1;
    boxes.push([min(...u) * k, max(...u) * k, min(...f) * k, max(...f) * k, from, to]);
  }
  for (const { type, u, f, w, d, h, at } of t.tops)
    if (type === 'plant') boxes.push([u - w / 2, u + w / 2, f - d / 2, f + d / 2, at, at + h / t.step]);
    else if (type === 'spire') boxes.push([-w / 2, w / 2, -w / 2, w / 2, at, at + (h * 0.45) / t.step]);
  t.b.parts = boxes.map(([u0, u1, f0, f1, from, to]) => {
    const { x, z } = toMap(t, (u0 + u1) / 2, (f0 + f1) / 2);
    return { x, z, w: t.nx ? f1 - f0 : u1 - u0, d: t.nx ? u1 - u0 : f1 - f0, from: storeyAt(t, from), to: storeyAt(t, to) };
  });
}

// How wide each floor of an office building, the hospital and the police station is, and
// whether its walls are mostly glass, for work-rooms.js.
const wideGlass = new Set(['curtain', 'glass', 'ribbon', 'doors']);
for (const t of towers) {
  if (t.homes) continue;
  t.b.plates = Array.from({ length: t.F + 1 }, (_, level) => {
    const n = t.avenue ? max(0, level - 1) : level, u = t.volumes.filter((v) => !v.extra && v.from < n + 1 && v.to > n).flatMap((v) => v.poly.map((p) => p[0]));
    return { width: 2 * min(t.w, max(t.w * 0.72, 10.2, u.length ? min(max(...u), -min(...u)) : 0)), glass: wideGlass.has(faceAt(t.b, n)) || (t.avenue && !level) };
  });
}

// Pots and pillars beside the door. footing.js makes them solid.
export function porch(b) {
  const t = towerOf.get(b);
  if (!t || t.avenue) return [];
  const list = [], put = (kind, u, f, w, d, h) => list.push({ kind, u, f, w, d, h });
  for (const s of [-1, 1]) {
    if (t.door.type === 'portal') put('pillar', s * 2.75, 0.75, 0.62, 0.62, 3.6);
    else if (t.door.type === 'marquee' || t.door.type === 'vestibule') put('trough', s * 4.1, 0.75, 2.1, 0.7, 0.62);
    else if (t.door.type !== 'steel') put('pot', s * 3, 0.7, 0.72, 0.72, 0.66);
  }
  return list.map((o) => {
    const at = toMap(t, o.u, t.d + o.f);
    return { ...o, ...at, nx: t.nx, nz: t.nz, long: o.w, deep: o.d, w: t.nx ? o.d : o.w, d: t.nx ? o.w : o.d };
  });
}
