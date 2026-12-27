// The inside of a trailer, from the plan in trailers.js: board walls with real
// openings for the windows, a small bathroom, a kitchen with cupboards and a
// table between two benches. What one sees through the glass comes from
// `outlook` in resort-view.js.
import * as T from 'three';
import { hotelKit } from './resort-view.js';
import { bands, depth, tall } from './trailers.js';

const { PI, abs, atan2, cos, max, min, round, sin } = Math;
const looks = [
  { wall: 0xf0e8d6, lower: 0xa7794f, second: 0xe0a24a, wood: 0x9c6a42, dark: 0x5a3b26 },
  { wall: 0xf3e9da, lower: 0xb98a5c, second: 0x3f7f86, wood: 0xa87448, dark: 0x64402a },
  { wall: 0xeee9d8, lower: 0x8d6a4a, second: 0xd9a441, wood: 0x8f6340, dark: 0x4f3626 },
  { wall: 0xf4ecd9, lower: 0xc09a6b, second: 0xb4573f, wood: 0xa97a4c, dark: 0x5f432b },
  { wall: 0xebe8dd, lower: 0x94755a, second: 0xd98f4a, wood: 0x94694a, dark: 0x4c3a2e },
].map((o, i) => ({ sheet: 0xf3efe6, accent: bands[i], ...o }));

export function trailerView() {
  const lamp = { value: 0.3 }, indoors = hotelKit.softLight(lamp), finish = hotelKit.finishes(indoors), { picture, solids } = hotelKit;
  const wood = hotelKit.woodFloor(indoors, 'beach');
  const squares = (metres, tones, gap, gloss) => indoors({ roughness: gloss, map: picture(256, 256, metres, (c, rng) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      c.fillStyle = tones[gap ? Math.floor(rng() * tones.length) : (i + j) % 2];
      c.fillRect(i * 64, j * 64, 64 - gap, 64 - gap);
    }
  }) });
  const tiles = squares(0.8, ['#c3d8d6', '#cfe0de', '#b8cfcd'], 2, 0.3), vinyl = squares(1.6, ['#ddd3bd', '#a99f8c'], 0, 0.45);

  function build(parent, room) {
    const look = looks[room.a.b.style], { width, items, windows } = room, L = width / 2;
    const root = new T.Group(), batches = new Map(), place = new T.Matrix4(), local = new T.Matrix4(), q = new T.Quaternion(), euler = new T.Euler(), at = new T.Vector3(), size = new T.Vector3(), tone = new T.Color();
    // resort-view.js clears it like its own rooms.
    root.userData.hotel = true;
    parent.add(root);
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
    const ink = 0x24292c, brass = 0xd0a35d, white = 0xf6f2e8, steel = 0xc3cacc, dim = (color, by) => tone.set(color).multiplyScalar(by).getHex();
    const dado = 0.92;

    // ------------------------------------------------------------- The walls
    // `line` is where the inner face is and `out` the way out of the room.
    const door = [-0.5, 0.5, 0, 2.12, 'door'];
    const holes = (side) => windows.filter((o) => o.side === side).map((o) => [o.at - o.w / 2, o.at + o.w / 2, o.low, o.high, o.frosted ? 'frosted' : 'window']);
    for (const { side, across, line, out, from, to } of [
      { side: 'front', across: true, line: 0, out: 1, from: -L, to: L },
      { side: 'back', across: true, line: -depth, out: -1, from: -L, to: L },
      { side: 'left', across: false, line: -L, out: -1, from: -depth, to: 0 },
      { side: 'right', across: false, line: L, out: 1, from: -depth, to: 0 },
    ]) {
      const strip = (paint, along, y, off, long, h, thick, mat = 'matte', shape = 'box') =>
        across ? k(paint, along, y, line + out * off, long, h, thick, shape, mat) : k(paint, line + out * off, y, along, thick, h, long, shape, mat);
      const list = [...holes(side), ...(side === 'front' ? [door] : [])].sort((a, b) => a[0] - b[0]);
      // Boards below and plain panels with battens above
      const piece = (a, b, y0, y1) => {
        if (b - a < 0.001 || y1 - y0 < 0.001) return;
        if (y0 < dado) strip(look.lower, (a + b) / 2, (y0 + min(y1, dado)) / 2, 0.06, b - a, min(y1, dado) - y0, 0.12);
        if (y1 > dado) strip(look.wall, (a + b) / 2, (max(y0, dado) + y1) / 2, 0.06, b - a, y1 - max(y0, dado), 0.12);
        if (y0 === 0) {
          strip(look.dark, (a + b) / 2, 0.06, -0.01, b - a, 0.12, 0.025);
          strip(look.wood, (a + b) / 2, dado, -0.012, b - a, 0.06, 0.04);
        }
        const step = 0.42;
        for (let i = Math.ceil((a + 0.05) / step); i * step < b - 0.05; i++) {
          if (y0 < dado) strip(dim(look.lower, 0.74), i * step, (y0 + min(y1, dado)) / 2, 0.002, 0.018, min(y1, dado) - y0, 0.012);
          if (y1 > dado) strip(dim(look.wall, 0.9), i * step, (max(y0, dado) + y1) / 2, 0, 0.028, y1 - max(y0, dado), 0.016);
        }
      };
      let a = from;
      for (const [x0, x1, y0, y1, what] of list) {
        piece(a, x0, 0, tall), piece(x0, x1, 0, y0), piece(x0, x1, y1, tall);
        a = x1;
        const mid = (x0 + x1) / 2, long = x1 - x0, high = y1 - y0, y = (y0 + y1) / 2;
        // Frame around the opening
        for (const x of [x0, x1]) strip(white, x, y, 0.05, 0.08, high + 0.08, 0.18);
        for (const v of what === 'door' ? [y1] : [y0, y1]) strip(white, mid, v, 0.05, long + 0.08, 0.08, 0.18);
        if (what === 'door') {
          frontDoor(strip);
          continue;
        }
        if (what === 'frosted') {
          strip(0xe4eeee, mid, y, 0.07, long, high, 0.02, 'polished');
          continue;
        }
        strip(0xffffff, mid, y, 0.07, long, high, 0.012, 'glass');
        for (let i = 1, n = max(1, round(long / 0.9)); i < n; i++) strip(white, x0 + (long * i) / n, y, 0.07, 0.045, high, 0.05);
        const kitchen = side === 'back', drop = kitchen ? 0.34 : high + 0.2;
        if (!kitchen) strip(look.wood, mid, y0 - 0.045, -0.05, long + 0.2, 0.04, 0.16);
        // Curtains on a rod, a short one over the sink
        strip(look.dark, mid, y1 + 0.1, -0.07, long + 0.34, 0.025, 0.025, 'metal');
        const folds = kitchen ? round(long / 0.1) : 5;
        for (const s of kitchen ? [0] : [-1, 1]) for (let i = 0; i < folds; i++) {
          const along = s ? (s > 0 ? x1 : x0) + s * (0.12 - i * 0.085) : x0 + (i + 0.5) * (long / folds);
          strip(i % 2 ? look.accent : dim(look.accent, 1.18), along, y1 + 0.1 - drop / 2, -0.07 - (i % 2) * 0.02, 0.095, drop, 0.05, 'matte', 'cylinder');
        }
      }
      piece(a, to, 0, tall);
      strip(white, (from + to) / 2, tall - 0.05, -0.012, to - from, 0.1, 0.03);
    }
    function frontDoor(strip) {
      const pane = [-0.22, 0.22, 1.32, 1.86];
      strip(look.wood, 0, pane[2] / 2, 0.05, 0.94, pane[2], 0.05), strip(look.wood, 0, (pane[3] + 2.08) / 2, 0.05, 0.94, 2.08 - pane[3], 0.05);
      for (const s of [-1, 1]) strip(look.wood, s * 0.345, (pane[2] + pane[3]) / 2, 0.05, 0.25, pane[3] - pane[2], 0.05), strip(white, s * 0.22, 1.59, 0.03, 0.03, 0.57, 0.03);
      for (const y of [pane[2], pane[3], 1.59]) strip(white, 0, y, 0.03, 0.44, 0.03, 0.03);
      strip(0xffffff, 0, 1.59, 0.05, 0.44, 0.54, 0.01, 'glass');
      strip(dim(look.wood, 0.84), 0, 0.68, 0.022, 0.62, 0.78, 0.012);
      strip(brass, 0.39, 1.03, -0.02, 0.05, 0.16, 0.05, 'metal'), strip(brass, 0.36, 1.03, -0.05, 0.13, 0.03, 0.03, 'metal');
      // Mat, light switch and a row of hooks with a jacket and a cap
      k(0x4f6f52, 0, 0.012, -0.42, 0.9, 0.02, 0.5);
      k(white, 0.64, 1.18, -0.012, 0.09, 0.13, 0.02);
      k(look.wood, -0.86, 1.72, -0.015, 0.5, 0.09, 0.03);
      for (const s of [-1, 0, 1]) k(brass, -0.86 + s * 0.17, 1.69, -0.06, 0.025, 0.03, 0.08, 'box', 'metal');
      k(look.second, -1.03, 1.4, -0.09, 0.3, 0.56, 0.1, 'rounded');
      for (const s of [-1, 1]) k(dim(look.second, 0.86), -1.03 + s * 0.17, 1.36, -0.09, 0.09, 0.5, 0.09, 'rounded', 'matte', 0, 0, s * 0.12);
      k(ink, -1.03, 1.4, -0.145, 0.012, 0.5, 0.01), k(look.accent, -0.69, 1.58, -0.07, 0.19, 0.2, 0.11, 'sphere'), k(dim(look.accent, 0.8), -0.69, 1.5, -0.11, 0.17, 0.025, 0.17, 'rounded', 'matte', 0.5);
    }

    // ------------------------------------------------- Floors, ceiling, rooms
    const floors = { tiles, vinyl };
    lay(wood, -L, L, -depth, 0, 0.004);
    for (const o of items) if (floors[o.kind]) lay(floors[o.kind], o.x - o.w / 2, o.x + o.w / 2, o.z - o.d / 2, o.z + o.d / 2, 0.009);
    k(white, 0, tall + 0.05, -depth / 2, width + 0.24, 0.1, depth + 0.24, 'box', 'ceiling');
    for (let x = -L + 1.25; x < L - 0.3; x += 1.25) k(dim(white, 0.93), x, tall - 0.012, -depth / 2, 0.07, 0.025, depth, 'box', 'ceiling');
    const bath = items.find((o) => o.kind === 'tiles'), rug = items.find((o) => o.kind === 'coffee'), stove = items.find((o) => o.kind === 'galley'), end = items.find((o) => o.kind === 'boothtable');
    const bed = bath.x - bath.w / 2;
    for (const [x, z] of [[(bed - L) / 2, -2], [bath.x, bath.z], [bed + 1.4, -1.6], [rug.x, -1.9], [stove.x, -3.6]]) {
      k(brass, x, tall - 0.02, z, 0.36, 0.04, 0.36, 'cylinder', 'metal'), k(0xfff0d0, x, tall - 0.06, z, 0.3, 0.06, 0.3, 'cylinder', 'lit');
    }
    for (const o of items) if (o.kind === 'partition') {
      const tiled = o.x > bed && o.z < -3, long = max(o.w, o.d), cross = o.w > o.d;
      k(look.wall, o.x, (dado + tall) / 2, o.z, o.w, tall - dado, o.d), k(tiled ? look.wall : look.lower, o.x, dado / 2, o.z, o.w, dado, o.d);
      k(look.wood, o.x, dado, o.z, o.w + (cross ? 0 : 0.03), 0.06, o.d + (cross ? 0.03 : 0)), k(look.dark, o.x, 0.06, o.z, o.w + (cross ? 0 : 0.03), 0.12, o.d + (cross ? 0.03 : 0));
      for (let i = 1; i < long / 0.42; i++) {
        const u = -long / 2 + i * 0.42;
        k(dim(look.wall, 0.9), o.x + (cross ? u : 0), (dado + tall) / 2, o.z + (cross ? 0 : u), cross ? 0.028 : o.w + 0.016, tall - dado, cross ? o.d + 0.016 : 0.028);
      }
    }

    // ------------------------------------------------------------- Furniture
    const kinds = { ...hotelKit.furniture({ k, c: look, brass, white, green: 0x3f7a3d, ink, level: 0 }), ...own() };
    for (const o of items) {
      if (!kinds[o.kind]) continue;
      const across = abs(o.fx) > abs(o.fz);
      place.makeRotationY(atan2(o.fx ?? 0, o.fz ?? 1)).setPosition(o.x, 0, o.z);
      kinds[o.kind](across ? o.d : o.w, across ? o.w : o.d, o.h, o);
    }
    place.identity();
    // A lamp over the table, a clock, a string of lights and a calendar
    k(ink, end.x, (tall + 2.02) / 2, end.z, 0.02, tall - 2.02, 0.02, 'cylinder'), k(look.accent, end.x, 1.99, end.z, 0.44, 0.16, 0.44, 'cylinder', 'polished'), k(0xffe6b5, end.x, 1.9, end.z, 0.36, 0.03, 0.36, 'cylinder', 'lit');
    k(ink, bath.x + 0.7, 2.42, -3.03, 0.36, 0.36, 0.03, 'sphere'), k(white, bath.x + 0.7, 2.42, -3.018, 0.31, 0.31, 0.03, 'sphere'), k(ink, bath.x + 0.7, 2.46, -3, 0.015, 0.11, 0.01), k(ink, bath.x + 0.74, 2.42, -3, 0.09, 0.014, 0.01);
    for (let i = 0, n = 18, from = 0.9, long = L - 1.1; i <= n; i++) {
      const u = from + (long * i) / n, sag = 0.1 * abs(sin((i * PI) / 6));
      k([0xffd98a, 0xff9f6b, 0xfff0cf][i % 3], u, tall - 0.2 - sag, -0.07, 0.05, 0.07, 0.05, 'sphere', 'lit');
      if (i) k(ink, u - long / n / 2, tall - 0.15 - sag, -0.06, long / n, 0.008, 0.008);
    }

    for (const { shape, mat, list } of batches.values()) {
      const o = new T.InstancedMesh(solids[shape], finish[mat], list.length);
      list.forEach(([matrix, paint], i) => (o.setMatrixAt(i, matrix), o.setColorAt(i, tone.set(paint))));
      o.castShadow = o.receiveShadow = mat !== 'lit' && mat !== 'glass';
      if (mat === 'glass') o.renderOrder = 3;
      o.frustumCulled = false;
      root.add(o);
    }
    return { panel: look.wood, inset: dim(look.wood, 0.84), handle: brass, frame: ink, trim: white, wall: look.wall };

    // What only a trailer has. Each piece is drawn with its front towards +z.
    function own() {
      const accent = look.accent, pale = tone.set(accent).lerp(new T.Color(0xffffff), 0.62).getHex();
      const doorsOf = (w, y, h, z, n) => { for (let i = 0; i < n; i++) k(look.wood, (i + 0.5 - n / 2) * (w / n), y, z, w / n - 0.025, h, 0.025), k(brass, (i + 0.5 - n / 2) * (w / n) + (i % 2 ? -1 : 1) * (w / n / 2 - 0.06), y, z + 0.025, 0.02, 0.12, 0.02, 'box', 'metal'); };
      return {
        kingbed(w, d) {
          k(look.dark, 0, 0.13, 0, w, 0.2, d), k(white, 0, 0.35, 0.03, w - 0.04, 0.28, d - 0.08, 'rounded');
          k(look.wood, 0, 0.72, -d / 2 + 0.02, w + 0.1, 1.2, 0.06), k(look.dark, 0, 1.33, -d / 2 + 0.02, w + 0.16, 0.05, 0.09);
          for (const s of [-1, 0, 1]) k(dim(look.wood, 0.84), s * w * 0.32, 0.86, -d / 2 + 0.055, w * 0.28, 0.7, 0.012);
          for (const s of [-1, 1]) k(white, s * w * 0.24, 0.58, -d / 2 + 0.34, w * 0.42, 0.18, 0.42, 'rounded', 'matte', -0.3);
          // A quilt of squares
          const n = 5, m = 5, from = -d / 2 + 0.66, long = d / 2 + 0.02 - from;
          k(accent, 0, 0.44, from + long / 2, w + 0.06, 0.2, long, 'rounded');
          for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k([pale, accent, look.second, white][(i * 3 + j) % 4], (i + 0.5 - n / 2) * ((w - 0.06) / n), 0.545, from + ((j + 0.5) * (long - 0.06)) / m, (w - 0.06) / n - 0.015, 0.012, (long - 0.06) / m - 0.015);
        },
        washstand(w, d, h) {
          k(look.wood, 0, h / 2 - 0.05, -0.02, w, h - 0.1, d - 0.06), k(white, 0, h - 0.02, 0, w + 0.02, 0.05, d, 'box', 'polished');
          doorsOf(w - 0.04, h / 2 - 0.04, h - 0.3, d / 2 - 0.04, 2);
          k(white, 0, h + 0.05, 0.02, 0.44, 0.11, 0.32, 'rounded', 'polished'), k(steel, 0, h + 0.14, -d / 2 + 0.07, 0.03, 0.22, 0.03, 'cylinder', 'metal'), k(steel, 0, h + 0.24, -d / 2 + 0.12, 0.03, 0.025, 0.12, 'box', 'metal');
          k(look.wood, 0, 1.62, -d / 2 + 0.02, w * 0.86, 0.86, 0.03), k(0xc9dfe2, 0, 1.62, -d / 2 + 0.037, w * 0.76, 0.76, 0.012, 'box', 'metal'), k(0xfff2d6, 0, 2.14, -d / 2 + 0.05, w * 0.7, 0.05, 0.06, 'box', 'lit');
          k(accent, -w / 2 + 0.1, h + 0.06, 0.06, 0.07, 0.12, 0.07, 'cylinder', 'polished');
        },
        fridge(w, d, h) {
          k(pale, 0, h / 2 + 0.03, 0, w, h - 0.06, d, 'rounded', 'polished'), k(ink, 0, h * 0.7, d / 2 - 0.004, w - 0.06, 0.015, 0.012);
          for (const [y, long] of [[h * 0.5, 0.42], [h * 0.82, 0.24]]) k(steel, -w / 2 + 0.1, y, d / 2 + 0.03, 0.035, long, 0.035, 'rounded', 'metal');
          for (const [x, y, c] of [[0.1, 1.42, look.second], [0.2, 1.32, white], [0.05, 0.96, accent]]) k(c, x, y, d / 2 + 0.004, 0.09, 0.11, 0.008);
          k(look.wood, -0.1, h + 0.1, 0, 0.36, 0.18, 0.28), k(look.second, 0.22, h + 0.09, 0.02, 0.16, 0.18, 0.16, 'cylinder', 'polished');
        },
        galley(w, d, h) {
          k(white, 0, h / 2, -0.02, w, h - 0.12, d - 0.06), k(ink, 0, 0.05, -0.02, w - 0.03, 0.1, d - 0.12), k(dim(look.wood, 1.12), 0, h - 0.02, 0.01, w, 0.045, d, 'box', 'polished');
          doorsOf(w, h / 2 + 0.01, h - 0.24, d / 2 - 0.04, 6);
          // Tiles on the wall below the cupboards
          for (let i = 0, n = round(w / 0.16); i < n; i++) for (const j of [0, 1]) k((i + j) % 2 ? pale : white, (i + 0.5 - n / 2) * (w / n), h + 0.075 + j * 0.125, -d / 2 + 0.036, w / n - 0.008, 0.117, 0.012, 'box', 'polished');
          const sink = -0.45, hob = w / 2 - 0.62;
          k(steel, sink, h + 0.006, 0.02, 0.66, 0.016, 0.42, 'box', 'metal'), k(0x59666a, sink - 0.06, h + 0.013, 0.02, 0.42, 0.012, 0.32, 'box', 'metal');
          k(steel, sink, h + 0.15, -0.2, 0.03, 0.28, 0.03, 'cylinder', 'metal'), k(steel, sink, h + 0.285, -0.12, 0.028, 0.028, 0.18, 'box', 'metal');
          k(ink, hob, h + 0.01, 0, 0.58, 0.02, 0.48, 'box', 'polished'), k(ink, hob, 0.5, d / 2 - 0.03, 0.54, 0.44, 0.03, 'box', 'polished'), k(steel, hob, 0.69, d / 2 + 0.005, 0.44, 0.025, 0.03, 'box', 'metal');
          for (const s of [-1, 1]) for (const v of [-1, 1]) k(0x51595c, hob + s * 0.14, h + 0.024, v * 0.115, 0.19, 0.01, 0.19, 'cylinder', 'metal');
          k(accent, hob - 0.14, h + 0.1, -0.115, 0.22, 0.14, 0.22, 'cylinder', 'polished'), k(ink, hob - 0.14, h + 0.18, -0.115, 0.05, 0.03, 0.05, 'sphere');
          // Cupboards on both sides of the window, one with the hood
          const left = -w / 2, a = sink - 0.72, b = sink + 0.72;
          const cupboard = (x0, x1, y, high, n) => { const x = (x0 + x1) / 2; k(white, x, y, -d / 2 + 0.17, x1 - x0, high, 0.32); for (let i = 0; i < n; i++) k(look.wood, x0 + ((i + 0.5) * (x1 - x0)) / n, y, -d / 2 + 0.34, (x1 - x0) / n - 0.025, high - 0.04, 0.02), k(brass, x0 + ((i + 0.5) * (x1 - x0)) / n, y - high / 2 + 0.09, -d / 2 + 0.36, 0.1, 0.02, 0.02, 'box', 'metal'); };
          if (a - left > 0.25) cupboard(left, a, 1.95, 0.76, 1);
          if (hob - 0.32 - b > 0.25) cupboard(b, hob - 0.32, 1.95, 0.76, 1);
          cupboard(hob - 0.31, w / 2, 2.09, 0.48, 2), k(steel, hob, 1.78, -d / 2 + 0.2, 0.58, 0.12, 0.38, 'box', 'metal'), k(0xfff0cf, hob, 1.715, -d / 2 + 0.2, 0.3, 0.012, 0.1, 'box', 'lit');
          // On the counter
          k(look.dark, 0.25, h + 0.02, 0.06, 0.34, 0.025, 0.22), k(0xe0a24a, 0.2, h + 0.075, 0.05, 0.1, 0.09, 0.1, 'sphere'), k(0x7fa83f, 0.31, h + 0.075, 0.08, 0.1, 0.09, 0.1, 'sphere');
          k(steel, left + 0.24, h + 0.1, -0.12, 0.28, 0.19, 0.18, 'rounded', 'metal');
          for (let i = 0; i < 3; i++) k([accent, look.second, pale][i], 0.18 + i * 0.13, h + 0.07, -0.2, 0.1, 0.13 + (i % 2) * 0.04, 0.1, 'cylinder', 'polished');
        },
        bookcase(w, d, h) {
          for (const s of [-1, 1]) k(look.dark, s * (w / 2 - 0.02), h / 2, 0, 0.04, h, d);
          k(look.dark, 0, h / 2, -d / 2 + 0.01, w, h, 0.02);
          for (let i = 0; i < 5; i++) {
            const y = 0.06 + (i * (h - 0.1)) / 4;
            k(look.wood, 0, y, 0, w - 0.06, 0.04, d);
            if (i === 4) break;
            for (let x = -w / 2 + 0.1, n = i * 3; x < w / 2 - 0.12 - (i % 2) * 0.3; n++) {
              const t = 0.035 + ((n * 7) % 4) * 0.01, tallest = 0.22 + ((n * 5) % 4) * 0.025;
              k([accent, look.second, pale, 0x5b4a6b, 0xe8dfc8, 0x3c5a48][n % 6], x, y + 0.02 + tallest / 2, 0, t, tallest, d * 0.62), (x += t + 0.006);
            }
            if (i % 2) k(look.second, w / 2 - 0.2, y + 0.12, 0, 0.16, 0.2, 0.16, 'sphere', 'polished');
          }
        },
        tv(w, d, h) {
          k(look.wood, 0, h / 2, 0, w, h - 0.1, d), k(look.dark, 0, h - 0.03, 0, w + 0.03, 0.05, d + 0.02);
          doorsOf(w - 0.04, h / 2 - 0.02, h - 0.2, d / 2 + 0.005, 3);
          k(ink, 0, 1.18, -d / 2 + 0.05, 1.16, 0.68, 0.05, 'box', 'polished'), k(0x2c4d63, 0, 1.18, -d / 2 + 0.078, 1.1, 0.62, 0.008, 'box', 'lit');
          k(0xd98f4a, 0.24, 1.15, -d / 2 + 0.084, 0.32, 0.32, 0.004, 'sphere', 'lit'), k(0x18303f, 0, 0.95, -d / 2 + 0.086, 1.1, 0.16, 0.004, 'box', 'lit');
          k(ink, -0.36, h + 0.03, 0.03, 0.3, 0.05, 0.18), k(look.second, 0.42, h + 0.08, 0.02, 0.12, 0.16, 0.12, 'cylinder', 'polished');
        },
        painting(w) {
          k(look.dark, 0, 1.6, 0, w, 0.62, 0.05), k(0xf3ead8, 0, 1.6, 0.02, w - 0.08, 0.54, 0.03), k(pale, 0, 1.68, 0.03, w - 0.16, 0.3, 0.02);
          k(look.second, w * 0.16, 1.7, 0.035, 0.15, 0.15, 0.02, 'sphere'), k(accent, 0, 1.45, 0.035, w - 0.16, 0.16, 0.02), k(dim(accent, 0.7), -w * 0.14, 1.5, 0.04, w * 0.4, 0.14, 0.02, 'sphere');
        },
        booth(w, d, h) {
          k(look.wood, 0, 0.18, -0.02, w, 0.36, d - 0.06), k(look.wood, 0, h / 2, -d / 2 + 0.04, w, h, 0.08), k(look.dark, 0, h, -d / 2 + 0.05, w + 0.02, 0.04, 0.12);
          for (const s of [-1, 1]) k(accent, (s * w) / 4, 0.42, 0.04, w / 2 - 0.02, 0.13, d - 0.1, 'rounded'), k(accent, (s * w) / 4, 0.72, -d / 2 + 0.12, w / 2 - 0.02, 0.44, 0.1, 'rounded');
          k(look.second, w / 2 - 0.24, 0.6, -0.1, 0.34, 0.3, 0.12, 'rounded', 'matte', -0.3);
        },
        boothtable(w, d, h) {
          k(dim(look.wood, 1.12), 0, h - 0.025, 0, w, 0.05, d, 'rounded', 'polished'), k(steel, 0, h / 2, 0, 0.09, h - 0.05, 0.09, 'cylinder', 'metal'), k(steel, 0, 0.015, 0, 0.5, 0.03, 0.5, 'cylinder', 'metal');
          for (const s of [-1, 1]) for (const v of [-1, 1]) {
            const x = s * w * 0.26, z = v * (d / 2 - 0.16);
            k(pale, x, h + 0.004, z, 0.36, 0.006, 0.26), k(white, x, h + 0.014, z, 0.22, 0.016, 0.22, 'cylinder', 'polished'), k(steel, x + 0.15, h + 0.01, z, 0.014, 0.006, 0.17, 'box', 'metal');
          }
          k(look.second, 0, h + 0.07, 0, 0.09, 0.14, 0.09, 'cylinder', 'polished');
          for (let i = 0; i < 5; i++) k([0xe4577c, 0xf3c13f, white][i % 3], 0.06 * cos(i * 1.3), h + 0.21, 0.06 * sin(i * 1.3), 0.08, 0.08, 0.08, 'sphere');
        },
      };
    }
  }
  return { build, finish, daylight: (day) => (lamp.value = 0.56 - 0.2 * day) };
}
