// The villa next to the player, hollow and furnished, with real walls, glass
// and stairs. All of them have the same plan, so there is one model, which moves
// to the nearest villa. Its stone, roof and balcony, and the block that stands
// for the others, are in homes.js.
import * as T from 'three';
import { leafView } from './leaf-view.js';
import { ceilings, doors, half, high, items, manorNear, outdoors, outer, rise, roof, slabs, stair, veranda } from './manor-plan.js';
import { villaKey, wallUnit } from './properties.js';
import { stucco } from './relief.js';
import { hotelKit } from './resort-view.js';
import { fittings } from './villa-view.js';

const { PI, abs, atan2, cos, hypot, max, min, round, sign, sin } = Math;
const reach = 72;
// The feet are drawn that much above the floor.
const lift = 0.028;
// The colours of the walls outside, in the order of `style`
export const tones = [0xece5d8, 0xdcc9b4, 0xc7cfca, 0xe3d2a8, 0xcfd0cc];

export function manorView(scene) {
  const lamp = { value: 0.3 }, indoors = hotelKit.softLight(lamp), { solids } = hotelKit;
  const finish = { ...hotelKit.finishes(indoors), plain: new T.MeshStandardMaterial({ roughness: 0.82 }) };
  const wood = hotelKit.woodFloor(indoors, 'river'), deck = new T.MeshStandardMaterial({ roughness: 0.78, map: hotelKit.woodFloor(indoors, 'beach').map });
  const tiled = (metres, n, tones, grout, rest) => indoors({ ...rest, map: hotelKit.picture(512, 512, metres, (c, rng) => {
    const size = 512 / n;
    c.fillStyle = grout;
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      c.fillStyle = tones[Math.floor(rng() * tones.length)];
      c.fillRect(i * size + 1, j * size + 1, size - 2, size - 2);
      // Veins
      c.strokeStyle = '#ffffff40';
      for (let v = 0; v < (n < 4 ? 7 : 0); v++) {
        c.lineWidth = 0.6 + rng() * 1.6;
        c.beginPath();
        const x = i * size + rng() * size, y = j * size + 2;
        c.moveTo(x, y);
        c.lineTo(min((i + 1) * size - 2, max(i * size + 2, x + (rng() - 0.5) * size)), (j + 1) * size - 2);
        c.stroke();
      }
    }
  }) });
  const marble = tiled(2.4, 2, ['#cfc7b8', '#c9c0b0', '#d4cdbf'], '#a49b8b', { roughness: 0.24 });
  const tiles = tiled(1.2, 4, ['#a9bcbd', '#b3c4c4', '#9fb4b6'], '#7f9193', { roughness: 0.3 });
  const models = new Map();
  let shown, skin;

  // `decor`: the colours that the owner has chosen, see properties.js
  function build(decor) {
    const root = new T.Group(), leaves = [leafView(), leafView()], ink = 0x24292c, brass = 0xc9a062, white = 0xf6f2e8, steel = 0xc3cacc;
    const look = { ...hotelKit.look, wall: 0xf0eadf, wood: decor.oak ?? 0x8a5c3a, dark: 0x3d2b21, accent: decor.artwork ?? 0x2f5f63, second: 0xc08a55, sheet: 0xf5f2ea };
    const batches = new Map(), place = new T.Matrix4(), local = new T.Matrix4(), q = new T.Quaternion(), euler = new T.Euler(), at = new T.Vector3(), size = new T.Vector3(), tone = new T.Color();
    const k = (paint, x, y, z, w, h, d, shape = 'box', mat = 'matte', rx = 0, ry = 0, rz = 0) => {
      const key = shape + mat;
      if (!batches.has(key)) batches.set(key, { shape, mat, list: [] });
      local.compose(at.set(x, y, z), q.setFromEuler(euler.set(rx, ry, rz)), size.set(w, h, d));
      batches.get(key).list.push([new T.Matrix4().multiplyMatrices(place, local), paint]);
    };
    const lay = (material, x0, x1, z0, z1, y) => {
      const g = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), { uv, position } = g.attributes;
      for (let i = 0; i < 4; i++) uv.setXY(i, position.getX(i), -position.getZ(i));
      const o = new T.Mesh(g, material);
      o.receiveShadow = true;
      root.add(o);
    };

    // ------------------------------------------------------------ The shell
    for (const { level, axis, at: line, from, to, holes } of outer) {
      const base = level * high, tall = level ? roof - 0.35 - high : high, side = sign(line);
      const piece = (a, b, y0, y1) => {
        if (b - a < 0.001 || y1 - y0 < 0.001) return;
        for (const [mat, off] of [['skin', 0.05], ['matte', -0.05]]) {
          const z = line + side * off, x = (a + b) / 2, y = base + (y0 + y1) / 2, paint = mat === 'skin' ? 0xffffff : look.wall;
          axis === 'x' ? k(paint, x, y, z, b - a, y1 - y0, 0.1, 'box', mat) : k(paint, z, y, x, 0.1, y1 - y0, b - a, 'box', mat);
        }
      };
      const strip = (paint, along, y, long, h, thick, mat = 'plain') => (axis === 'x' ? k(paint, along, base + y, line, long, h, thick, 'box', mat) : k(paint, line, base + y, along, thick, h, long, 'box', mat));
      let a = from;
      for (const [i, [x0, x1, y0, y1, what]] of holes.entries()) {
        piece(a, x0, 0, tall);
        piece(x0, x1, 0, y0);
        piece(x0, x1, y1, tall);
        a = x1;
        const mid = (x0 + x1) / 2, long = x1 - x0, n = max(1, round(long / 1.4));
        if (what === 'door') {
          const frame = y1 < 2.5 ? look.dark : ink;
          for (const x of [x0, x1]) strip(frame, x, y1 / 2, 0.07, y1, 0.24);
          strip(frame, mid, y1, long, 0.07, 0.24);
          continue;
        }
        if (what === 'glass') strip(0xffffff, mid, (y0 + y1) / 2, long, y1 - y0, 0.015, 'glass');
        for (let i = 0; i <= n; i++) strip(ink, x0 + (long * i) / n, (y0 + y1) / 2, 0.06, y1 - y0, 0.09);
        for (const y of [y0 + 0.03, y1 - 0.03]) strip(ink, mid, y, long, 0.06, 0.1);
        if (y0 > 0.5) strip(white, mid, y0 - 0.02, long + (n > 1 ? 0.14 : 0), 0.05, 0.34, 'matte');
        // Light curtains gathered at the outer ends of the window
        if (y1 - y0 > 1.2) for (const s of [-1, 1]) {
          const next = holes[i + s];
          if (next && abs(s > 0 ? next[0] - x1 : next[1] - x0) < 0.01) continue;
          for (let j = 0; j < 4; j++) {
            const along = (s > 0 ? x1 : x0) - s * (0.07 + j * 0.1), depth = line - side * (0.17 + (j % 2) * 0.03), h = y1 - max(0.03, y0 - 0.4) + 0.1, y = base + y1 + 0.1 - h / 2;
            axis === 'x' ? k(0xf7f0e2, along, y, depth, 0.11, h, 0.06, 'cylinder') : k(0xf7f0e2, depth, y, along, 0.06, h, 0.11, 'cylinder');
          }
        }
      }
      piece(a, to, 0, tall);
    }
    // Floors: marble below and boards above, with the opening over the hall
    const W = half.x - 0.2, D = half.z - 0.2;
    lay(marble, -W, W, -D, D, lift);
    lay(wood, -W, -5, -D, -2, lift + 0.003);
    lay(deck, -half.x + 0.05, half.x - 0.05, half.z + 0.11, veranda.to - 0.03, high + lift - 0.01);
    const cream = 0xf8f3e8;
    for (const [x0, x1, z0, z1] of slabs) {
      lay(wood, x0, x1, z0, z1, high + lift);
      k(cream, (x0 + x1) / 2, ceilings[0] - 0.01, (z0 + z1) / 2, x1 - x0, 0.03, z1 - z0, 'box', 'ceiling');
      k(0xffffff, (x0 + x1) / 2, (ceilings[0] + high) / 2, (z0 + z1) / 2, x1 - x0, high - ceilings[0] - 0.04, z1 - z0);
    }
    k(cream, 0, ceilings[1] - 0.02, 0, 2 * W, 0.04, 2 * D, 'box', 'ceiling');
    const spots = [
      [-11, 5.4, 0], [-11, 0, 0], [-8.3, 2.2, 0], [-1, 2, 0], [-1, 7, 0], [-6.5, 8.6, 0], [3.6, 0.6, 0], [9.5, -2.6, 0], [12, -2.6, 0], [12.4, 4, 0], [6, 7.5, 0], [-11.6, -6, 0], [-7.2, -6, 0], [7.4, -7.4, 0], [11.6, -7.4, 0], [6.8, -3.6, 0],
      [-4.2, -1.2, 1], [1.4, -1.8, 1], [6.6, -0.8, 1], [0, 4.2, 1], [0, 8.4, 1], [-6, 3, 1], [-11, 3, 1], [-11, 8, 1], [-6, 8.4, 1], [-7, -2.6, 1], [-7, -7, 1], [-11.4, -2.6, 1], [-11.4, -7, 1], [5.6, 5.6, 1], [11.4, 5.6, 1], [7.6, -6.6, 1], [12, -7, 1], [10.9, -0.8, 1],
    ];
    for (const [x, z, level] of spots) k(0xfff1d2, x, ceilings[level] - 0.035, z, 0.22, 0.03, 0.22, 'cylinder', 'lit');

    // ------------------------------------------------------------ The stairs
    const { foot, top, steps, x: middle } = stair, tread = (top - foot) / steps, up = high / steps, open = middle + stair.half + 0.06;
    for (let i = 0; i < steps; i++) {
      const z = foot + (i + 0.5) * tread, y = (i + 1) * up + lift;
      k(white, middle, y / 2 - 0.02, z, 2 * stair.half, y - 0.04, tread);
      k(look.wood, middle, y - 0.02, z - 0.015, 2 * stair.half, 0.04, tread + 0.03);
      k(0xf3eee3, open, y / 2 + 0.03, z, 0.12, y + 0.06, tread);
      if (i % 5 === 0 || i === steps - 1) k(ink, open, y + 0.48, z, 0.035, 0.96, 0.035, 'cylinder', 'metal');
    }
    const slope = atan2(high, top - foot), long = hypot(high, top - foot), z = (foot + top) / 2;
    k(look.wood, open, rise(z) + 1.06, z, 0.07, 0.06, long, 'box', 'matte', -slope);
    k(0xffffff, open, rise(z) + 0.62, z, 0.014, 0.72 * cos(slope), long, 'box', 'glass', -slope);

    // ------------------------------------------------------------- Furniture
    const extra = {
      ...fittings({ k, look, white, ink, brass }),
      // The low side of the flight is drawn with it.
      flank() {},
      tiles(w, d, h, { x, z }, level) {
        lay(tiles, x - w / 2, x + w / 2, z - d / 2, z + d / 2, level * high + lift + 0.005);
      },
      rail(w, d, h) {
        const along = w > d, long = max(w, d), n = max(1, round(long / 1.5));
        const bar = (paint, u, y, l, t, thick, mat) => (along ? k(paint, u, y, 0, l, t, thick, 'box', mat) : k(paint, 0, y, u, thick, t, l, 'box', mat));
        bar(0xffffff, 0, h / 2, long, h - 0.1, 0.014, 'glass'), bar(look.wood, 0, h, long, 0.06, 0.07);
        for (let i = 0; i <= n; i++) bar(ink, (i / n - 0.5) * (long - 0.04), h / 2, 0.035, h, 0.035, 'metal');
        bar(white, 0, -0.16, long, 0.38, 0.1);
      },
      bookcase(w, d, h) {
        k(look.dark, 0, h / 2, -d / 2 + 0.03, w, h, 0.05);
        const bays = max(1, round(w / 1.1)), rows = 5, tint = [0x7a3b2e, 0x2f4d5c, 0xb8955a, 0x46604a, 0xe6dcc6, 0x5b4668, 0x9c5a36];
        for (let i = 0; i <= bays; i++) k(look.wood, (i / bays - 0.5) * (w - 0.05), h / 2, 0, 0.05, h, d);
        for (let j = 0; j <= rows; j++) k(look.wood, 0, 0.05 + (j * (h - 0.08)) / rows, 0, w, 0.04, d);
        for (let i = 0; i < bays; i++) for (let j = 0; j < rows; j++) {
          const x0 = (i / bays - 0.5) * w + 0.08, wide = w / bays - 0.16, y = 0.07 + (j * (h - 0.08)) / rows, tall = (h - 0.08) / rows - 0.1;
          if ((i * 3 + j * 5) % 7 === 2) k([brass, white, look.accent][(i + j) % 3], x0 + wide / 2, y + 0.14, 0.04, 0.2, 0.28, 0.2, 'sphere', 'polished');
          else for (let n = 0, x = 0; x < wide * (0.62 + 0.09 * ((i + j) % 5)); n++) {
            const t = 0.035 + 0.012 * ((n * 7 + i + j) % 4), high = tall * (0.72 + 0.07 * ((n * 5 + j) % 4));
            k(tint[(n * 3 + i * 2 + j) % 7], x0 + x + t / 2, y + high / 2, 0.02, t - 0.005, high, d * 0.62);
            x += t;
          }
        }
      },
      // Fireplace with a television above it
      hearth(w, d, h) {
        k(0x77706a, 0, h / 2, -0.06, w, h, d - 0.12), k(0x5f5954, 0, 0.17, 0.02, w + 0.1, 0.34, d);
        for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) if (j !== 1 || abs(i - 3) > 1) k([0x837b73, 0x6e6761, 0x7d766f][(i * 2 + j) % 3], (i - 3) * (w / 7), 0.62 + j * 0.42 + (j === 2 ? 1.1 : 0), d / 2 - 0.115, w / 7 - 0.02, 0.4, 0.03);
        k(0x15110f, 0, 0.72, d / 2 - 0.1, 2, 0.62, 0.04, 'box', 'polished'), k(brass, 0, 1.05, d / 2 - 0.08, 2.08, 0.04, 0.06, 'box', 'metal'), k(brass, 0, 0.4, d / 2 - 0.08, 2.08, 0.04, 0.06, 'box', 'metal');
        for (let i = 0; i < 9; i++) k([0xff9a3d, 0xffc861, 0xff6f2b][i % 3], (i - 4) * 0.19, 0.55 + 0.05 * ((i * 3) % 4), d / 2 - 0.07, 0.13, 0.22 + 0.09 * ((i * 5) % 4), 0.03, 'sphere', 'lit');
        k(look.wood, 0, 1.2, 0.04, w, 0.09, d + 0.06);
        k(ink, 0, 2.02, d / 2 - 0.07, 2.2, 1.24, 0.06, 'box', 'polished'), k(0x27506b, 0, 2.02, d / 2 - 0.036, 2.12, 1.16, 0.01, 'box', 'lit');
        k(0xe7a55a, 0.5, 1.94, d / 2 - 0.03, 0.5, 0.5, 0.004, 'sphere', 'lit'), k(0x17303d, 0, 1.6, d / 2 - 0.03, 2.12, 0.32, 0.005, 'box', 'lit');
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k(i % 2 ? look.wood : look.dark, s * (w / 2 - 0.08 - i * 0.14), 2.2, d / 2 - 0.1, 0.09, h - 2, 0.06);
        k(white, -w / 2 + 0.5, 1.36, 0.08, 0.16, 0.24, 0.16, 'sphere', 'polished'), k(brass, w / 2 - 0.5, 1.38, 0.08, 0.07, 0.28, 0.07, 'cylinder', 'metal');
      },
      billiards(w, d, h) {
        const frame = 0x4a2c1c, felt = decor.artwork ?? 0x1f6b4d;
        k(frame, 0, h - 0.17, 0, w - 0.1, 0.24, d - 0.1), k(felt, 0, h - 0.03, 0, w - 0.24, 0.03, d - 0.24);
        for (const s of [-1, 1]) k(frame, 0, h, s * (d / 2 - 0.06), w, 0.09, 0.12, 'rounded', 'polished'), k(frame, s * (w / 2 - 0.06), h, 0, 0.12, 0.09, d, 'rounded', 'polished');
        for (const x of [-1, 1]) for (const z of [-1, 1]) k(frame, x * (w / 2 - 0.22), (h - 0.28) / 2, z * (d / 2 - 0.2), 0.16, h - 0.28, 0.16, 'cylinder', 'polished');
        for (const x of [-1, 0, 1]) for (const z of [-1, 1]) k(0x0b0b0b, x * (w / 2 - 0.13), h - 0.008, z * (d / 2 - 0.13), 0.12, 0.02, 0.12, 'cylinder');
        const balls = [0xf2c230, 0x1f4fa3, 0xd2362c, 0x5a2f82, 0xe67a22, 0x1c6b3a, 0x7a1f1f, 0x111111, 0xf2c230, 0x1f4fa3];
        for (let i = 0, n = 0; i < 4; i++) for (let j = 0; j <= i; j++) k(balls[n++], 0.55 + i * 0.056, h + 0.015, (j - i / 2) * 0.064, 0.058, 0.058, 0.058, 'sphere', 'polished');
        k(0xffffff, -0.7, h + 0.015, 0.06, 0.058, 0.058, 0.058, 'sphere', 'polished'), k(0xc79a5c, -0.35, h + 0.05, 0.42, 1.45, 0.022, 0.022, 'cylinder', 'matte', 0, 0.2), k(0xc79a5c, -0.35, h + 0.05, 0.42, 1.45, 0.022, 0.022, 'box', 'matte', 0, 0.2);
        // The lamp over it
        k(brass, 0, 2.16, 0, w * 0.62, 0.035, 0.035, 'box', 'metal');
        for (const s of [-1, 1]) k(brass, s * w * 0.24, 2.68, 0, 0.018, 1.04, 0.018, 'cylinder', 'metal');
        for (const s of [-1, 0, 1]) k(0x1f4d3c, s * w * 0.26, 2.06, 0, 0.42, 0.18, 0.42, 'cylinder', 'polished'), k(0xfff0c8, s * w * 0.26, 1.965, 0, 0.36, 0.02, 0.36, 'cylinder', 'lit');
      },
      // A cabinet with the amplifier, a record player and two speakers
      hifi(w, d, h) {
        k(look.wood, 0, 0.25, 0, w - 0.72, 0.42, d), k(look.dark, 0, 0.03, 0, w - 0.8, 0.06, d - 0.06);
        for (const s of [-1, 1]) k(look.dark, s * 0.3, 0.25, d / 2 + 0.005, 0.56, 0.34, 0.012), k(brass, s * 0.06, 0.25, d / 2 + 0.018, 0.015, 0.14, 0.015, 'box', 'metal');
        // Amplifier with its display and knobs
        k(steel, -0.3, 0.53, 0.01, 0.5, 0.14, d - 0.08, 'box', 'metal'), k(0x57d6c2, -0.36, 0.545, d / 2 - 0.024, 0.2, 0.05, 0.008, 'box', 'lit');
        for (const x of [-0.17, -0.1]) k(ink, x, 0.53, d / 2 - 0.02, 0.05, 0.05, 0.03, 'sphere', 'polished');
        // Record player
        k(look.dark, 0.32, 0.5, 0, 0.48, 0.07, d - 0.04, 'box', 'polished'), k(steel, 0.27, 0.542, 0, 0.32, 0.015, 0.32, 'cylinder', 'metal'), k(0x101214, 0.27, 0.553, 0, 0.3, 0.008, 0.3, 'cylinder', 'polished'), k(0xd2362c, 0.27, 0.559, 0, 0.1, 0.006, 0.1, 'cylinder');
        k(steel, 0.48, 0.58, 0.02, 0.014, 0.014, 0.22, 'box', 'metal', 0, 0.35), k(steel, 0.51, 0.565, -0.09, 0.05, 0.06, 0.05, 'cylinder', 'metal');
        for (const s of [-1, 1]) {
          const x = s * (w / 2 - 0.16);
          k(look.wood, x, h / 2, 0, 0.32, h, d - 0.04), k(ink, x, h / 2, d / 2 - 0.015, 0.28, h - 0.05, 0.015);
          for (const [y, r] of [[0.28, 0.23], [0.55, 0.23], [0.8, 0.13], [0.94, 0.07]]) k(0x3a4145, x, y, d / 2 - 0.006, r, r, 0.02, 'sphere', 'polished'), k(steel, x, y, d / 2 + 0.002, r * 0.35, r * 0.35, 0.02, 'sphere', 'metal');
        }
      },
      chandelier(w) {
        const y = 4.55;
        k(brass, 0, (ceilings[1] + y) / 2, 0, 0.03, ceilings[1] - y, 0.03, 'cylinder', 'metal'), k(brass, 0, ceilings[1] - 0.05, 0, 0.3, 0.05, 0.3, 'cylinder', 'metal');
        for (const [r, up, n] of [[w, 0, 16], [w * 0.62, 0.42, 10], [w * 0.3, 0.8, 6]]) {
          k(brass, 0, y + up, 0, r, 0.5, r, 'ring', 'metal');
          for (let i = 0; i < n; i++) {
            const t = (i * 2 * PI) / n, x = (r * 0.46) * cos(t), z = (r * 0.46) * sin(t);
            k(0xffe9b8, x, y + up - 0.12, z, 0.07, 0.2, 0.07, 'cylinder', 'lit'), k(0xffffff, x, y + up - 0.28, z, 0.05, 0.1, 0.05, 'sphere', 'glass');
          }
          for (let i = 0; i < 3; i++) { const t = (i * 2 * PI) / 3; k(brass, r * 0.23 * cos(t), y + up + 0.12, r * 0.23 * sin(t), r * 0.48, 0.015, 0.015, 'box', 'metal', 0, -t, -0.5); }
        }
      },
      grill(w, d, h) {
        k(steel, 0, h / 2 - 0.04, 0, w, h - 0.08, d - 0.06, 'box', 'metal'), k(0x2b2f31, 0, h, 0, w + 0.06, 0.06, d, 'box', 'polished');
        k(ink, -0.25, h + 0.2, -0.04, 0.95, 0.34, d - 0.16, 'rounded', 'polished'), k(steel, -0.25, h + 0.2, d / 2 - 0.08, 0.6, 0.03, 0.04, 'cylinder', 'metal'), k(steel, -0.25, h + 0.2, d / 2 - 0.09, 0.6, 0.03, 0.03, 'box', 'metal');
        for (let i = 0; i < 4; i++) k(ink, -0.6 + i * 0.22, h - 0.14, d / 2 - 0.01, 0.07, 0.07, 0.05, 'sphere');
        for (const s of [-1, 1]) k(0xb9c1c3, s * 0.4, h / 2 - 0.12, d / 2 - 0.02, 0.76, h - 0.42, 0.02, 'box', 'metal');
        k(white, 0.55, h + 0.05, 0.05, 0.3, 0.02, 0.24), k(0x9c3b2a, 0.52, h + 0.08, 0.05, 0.16, 0.05, 0.1, 'sphere');
      },
    };
    // What the owner has chosen goes on the sofas, the beds and the tables.
    const palette = { sofa3: { accent: decor.couch ?? 0x2f5f63 }, hallsofa: { accent: decor.couch ?? 0x2f5f63 }, kingbed: { accent: decor.duvet ?? 0x9a5b45 }, deckchair: { accent: 0x2f7d84 } };
    const kit = (kind) => hotelKit.furniture({ k, c: { ...look, ...palette[kind] }, brass, white, green: 0x3f7a3d, ink, level: 0 });
    const plain = kit(), own = Object.fromEntries(Object.keys(palette).map((kind) => [kind, kit(kind)[kind]]));
    for (const [level, list] of [[0, items[0]], [1, items[1]], [0, outdoors]])
      for (const o of list) {
        const draw = extra[o.kind] ?? own[o.kind] ?? plain[o.kind];
        const across = abs(o.fx) > abs(o.fz);
        place.makeRotationY(atan2(o.fx, o.fz)).setPosition(o.x, level * high + lift, o.z);
        draw(across ? o.d : o.w, across ? o.w : o.d, o.h, o, level);
      }
    // The piece on the wall of the hall
    place.makeTranslation(4.92, 2.1, -5.4);
    wallUnit(decor.wallUnit, (c, x, y, z, w, h, d, shape) => k(c, x, y, z, w, h, d, shape === 'cylinder' ? 'cylinder' : shape === 'round' ? 'sphere' : 'box'));
    place.identity();
    if (decor.wallUnit === undefined) {
      k(look.dark, 4.9, 1.95, -5.4, 0.05, 1.5, 1.5), k(0xa9c2c6, 4.865, 1.95, -5.4, 0.02, 1.38, 1.38, 'box', 'metal');
    }
    // The hall is two floors high: timber slats on one wall, a big picture on the other.
    for (let i = 0; i < 22; i++) k(i % 2 ? look.wood : look.dark, 4.87, 4.95, -9.4 + i * 0.27, 0.07, 2.9, 0.1, 'box', 'plain');
    k(look.dark, -4.86, 5, -6.2, 0.05, 1.7, 2.8), k(0xeee4cf, -4.83, 5, -6.2, 0.02, 1.56, 2.66), k(look.accent, -4.815, 4.62, -6.2, 0.01, 0.8, 2.66), k(look.second, -4.805, 5.25, -5.6, 0.01, 0.72, 0.72, 'sphere'), k(0x9a5b45, -4.8, 4.72, -6.8, 0.012, 0.7, 1.3, 'sphere');
    // Rough stone on both sides of the front door, over the smooth panels of homes.js
    const rocks = [0x9b8a74, 0x857562, 0xa6967f, 0x776a59, 0x8f8272];
    for (const s of [-1, 1]) for (let row = 0; row < 8; row++) {
      const high = 0.37, shift = row % 2 ? 0.3 : 0;
      for (let n = 0; n < 6; n++) {
        const from = max(0, n * 0.62 - shift), to = min(3.4, (n + 1) * 0.62 - shift + (n === 5 ? 0.62 : 0));
        if (to - from > 0.05) k(rocks[(n * 3 + row * 7) % 5], s * 4.25 - 1.7 + (from + to) / 2, 0.14 + (row + 0.5) * high, -half.z - 0.1, to - from - 0.02, high - 0.02, 0.08 + 0.025 * ((n * 5 + row * 3) % 3), 'box', 'plain');
      }
    }
    // A mat at the door
    k(0x54402f, 0, 0.045, -10.6, 1.4, 0.02, 0.7, 'box', 'plain');

    let walls;
    for (const { shape, mat, list } of batches.values()) {
      const o = new T.InstancedMesh(solids[shape], mat === 'skin' ? stucco(tones[0]) : finish[mat], list.length);
      list.forEach(([matrix, paint], i) => (o.setMatrixAt(i, matrix), mat === 'skin' || o.setColorAt(i, tone.set(paint))));
      o.castShadow = o.receiveShadow = mat !== 'lit' && mat !== 'glass';
      if (mat === 'glass') o.renderOrder = 3;
      if (mat === 'skin') walls = o;
      root.add(o);
    }
    const looks = { panel: look.wood, inset: new T.Color(look.wood).multiplyScalar(0.84).getHex(), handle: brass, frame: ink, trim: look.dark, wall: look.wall };
    leaves.forEach((leaf, level) => {
      leaf.build({ doors: doors.filter((o) => o.level === level) }, finish, looks, 2.27);
      leaf.group.position.y = level * high + lift;
      root.add(leaf.group);
    });
    root.visible = false;
    scene.add(root);
    return { root, leaves, walls };
  }
  function drop(model) {
    scene.remove(model.root);
    model.root.traverse((o) => (o.isInstancedMesh ? o.dispose() : o.isMesh && o.geometry.dispose()));
  }

  return {
    // Behind the loading screen, so that arriving at the first villa is smooth
    prepare() {
      if (!models.has('{}')) models.set('{}', build({}));
      return models.get('{}').root;
    },
    // The villa that is drawn here at the moment
    near: (q) => manorNear(q.x, q.z, reach),
    update(b, open = 0, decor, day, delta) {
      const colors = (b && decor?.[villaKey(b)]) || {}, key = JSON.stringify(colors);
      if (b && !models.has(key)) {
        // The plain one stays. Of the others only the last is kept.
        for (const [old, model] of models) if (old !== '{}') drop(model), models.delete(old);
        models.set(key, build(colors));
      }
      const model = b && models.get(key);
      if (shown && shown !== model) shown.root.visible = false;
      shown = model;
      if (!model) return;
      lamp.value = 0.5 - 0.24 * day;
      const { root, leaves, walls } = model;
      root.visible = true;
      root.position.set(b.x, b.y, b.z);
      root.rotation.y = b.turn > 0 ? 0 : PI;
      if (skin !== b.style || walls.userData.style !== b.style) walls.material = stucco(tones[(walls.userData.style = skin = b.style)]);
      leaves.forEach((leaf, level) => {
        const list = doors.filter((o) => o.level === level);
        // Another villa: its doors are as they are, without moving.
        leaf.update(list.flatMap((o, i) => (open & o.bit ? [i] : [])), model.lot === b.lot ? delta : 9);
      });
      model.lot = b.lot;
    },
  };
}
