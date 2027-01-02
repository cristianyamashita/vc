// What stands inside the residential buildings, floor by floor: the lobby and the
// apartments of a tower, its penthouse, the small blocks, the townhouses and the little
// houses. Coordinates as in addresses.js: the origin is the middle of the front wall, -z
// runs into the building, and each piece faces (fx, fz). Pieces with `air` are in
// nobody's way. A floor is only worked out when somebody asks for it, see visit().
// No Three.js here, the room server runs it too.
const { abs, floor, max, min, round, sin } = Math;

export const tall = 3.1;
// The stairs take the last 2.2 m. In front of them lies the landing.
const landing = 4.6, across = 4.5, beside = 6.55;
// A tower, from the front: balcony, apartments, corridor, apartments beside the landing
export const tower = { depth: 22.4, balcony: 1.7, front: 11.9, hall: 13.8, most: 34 };
const thick = 0.14, doorway = 1.15;

export const dice = (...list) => {
  let n = 7.3;
  for (const k of list) n = (n * 31.7 + k * 12.9898 + 0.37) % 9973;
  const x = sin(n + 1.7) * 43758.5453;
  return x - floor(x);
};

// -------------------------------------------------------------------- A floor
// Walls and pieces in the coordinates of the building. A room is { x0, x1, z0, z1 }.
// Its sides are `f`, towards the street, `b`, `l` (-x) and `r`.
const ways = { f: [0, -1], b: [0, 1], l: [1, 0], r: [-1, 0] };
export const shrink = (r, by = thick / 2 + 0.01) => ({ ...r, x0: r.x0 + by, x1: r.x1 - by, z0: r.z0 + by, z1: r.z1 - by });
const around = (x, z, w, d) => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
const meets = (p, q, e = 0.005) => p.x0 < q.x1 - e && p.x1 > q.x0 + e && p.z0 < q.z1 - e && p.z1 > q.z0 + e;
const within = (p, r, e = 0.005) => p.x0 > r.x0 - e && p.x1 < r.x1 + e && p.z0 > r.z0 - e && p.z1 < r.z1 + e;

// work-rooms.js furnishes the shops' neighbours, offices and stations with it.
export function sheet() {
  const items = [], floors = [], windows = [], units = [];
  // What is solid, what must stay free, and where nothing may hide the glass
  const solid = [], keep = [], glazed = [];
  let owner; // the apartment that is being furnished
  const push = (o) => {
    items.push(owner ? { ...o, unit: owner.index, ...(!owner.own && { other: true }) } : o);
    if (!o.air) solid.push({ ...around(o.x, o.z, o.w, o.d), h: o.h });
    return items.at(-1);
  };
  const put = (kind, x, z, w, d, h, face = [0, 1], more) => push({ kind, x, z, w, d, h, fx: face[0], fz: face[1], ...more });
  const clear = (x0, x1, z0, z1) => keep.push({ x0: min(x0, x1), x1: max(x0, x1), z0: min(z0, z1), z1: max(z0, z1) });
  const ground = (what, r) => floors.push({ what, x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, ...(owner && { unit: owner.index }) });

  // A wall along x or z at `line`, from `a` to `b`, with openings { at, w, leaf }. The
  // leaf swings to the side `leaf` (-1 or 1); without one it is a wide passage. `kind` may
  // be 'glass' or 'bars' instead.
  function wall(along, line, a, b, openings = [], deep = thick, kind = 'wall') {
    if (a > b) [a, b] = [b, a];
    const piece = (from, to) => to - from > 0.02 && (along ? put(kind, (from + to) / 2, line, to - from, deep, kind === 'glass' ? 2.9 : tall) : put(kind, line, (from + to) / 2, deep, to - from, kind === 'glass' ? 2.9 : tall, kind === 'wall' ? [0, 1] : [1, 0]));
    let u = a;
    for (const o of [...openings].sort((p, q) => p.at - q.at)) {
      const w = o.w ?? doorway, from = o.at - w / 2, to = o.at + w / 2;
      piece(u, from);
      u = to;
      const [x, z, iw, id] = along ? [o.at, line, w, deep] : [line, o.at, deep, w];
      if (o.leaf) {
        const hinge = o.hinge ?? 1;
        push({ kind: 'leaf', x, z, w: along ? w : 0.12, d: along ? 0.12 : w, h: 2.16, air: true, frame: true, ...(kind === 'glass' && { glass: true }), hinge: along ? [hinge, 0] : [0, hinge], swing: along ? [0, o.leaf] : [o.leaf, 0] });
        if (o.number) push({ kind: 'plate', x: along ? x - hinge * 0.95 : line + o.out * (deep / 2), z: along ? line + o.out * (deep / 2) : z - hinge * 0.95, w: 0.4, d: 0.05, h: 0, fx: along ? 0 : o.out, fz: along ? o.out : 0, air: true, number: o.number });
      } else push({ kind: 'header', x, z, w: iw, d: id, h: tall, low: 2.4, fx: along ? 0 : 1, fz: along ? 1 : 0, air: true });
      const room = o.leaf ? 1.1 : 0.8;
      along ? clear(from, to, line - room, line + room) : clear(line - room, line + room, from, to);
    }
    piece(u, b);
  }
  // A window in an outer wall: `side` of the building, `at` along it
  function pane(side, at, w, low = 0.85, high = 2.55, r) {
    windows.push({ side: { f: 'front', b: 'back', l: 'left', r: 'right' }[side], at, w, low, high });
    const long = side === 'f' || side === 'b', line = { f: r.z1, b: r.z0, l: r.x0, r: r.x1 }[side];
    glazed.push(long ? { x0: at - w / 2, x1: at + w / 2, z0: line - 0.75, z1: line + 0.75 } : { x0: line - 0.75, x1: line + 0.75, z0: at - w / 2, z1: at + w / 2 });
  }
  // Nothing hangs beside the front door or stands in front of it.
  const entrance = () => (clear(-0.9, 0.9, -2.3, 0), glazed.push(around(0, -0.5, 2.6, 1)));
  // One or two windows in the middle of a side of a room
  function light(r, sides, small) {
    for (const side of sides) {
      const long = side === 'f' || side === 'b', [from, to] = long ? [r.x0, r.x1] : [r.z0, r.z1], span = to - from, n = !small && span > 6.4 ? 2 : 1;
      for (let i = 0; i < n; i++) pane(side, from + (span * (i + 0.5)) / n, small ? 0.8 : min(2.3, span / n - 0.9), small ? 1.5 : 0.85, small ? 2.3 : 2.55, r);
    }
  }

  // Puts a piece against a side of the room if there is space for it and `reach` metres
  // in front of it. `w` goes along the wall.
  function place(r, kind, side, t, w, d, h, { reach = 0.72, out = 0, ...more } = {}) {
    const [nx, nz] = ways[side], long = nz !== 0, off = d / 2 + out;
    const x = long ? t : side === 'l' ? r.x0 + off : r.x1 - off, z = long ? (side === 'b' ? r.z0 + off : r.z1 - off) : t;
    const box = long ? around(x, z, w, d) : around(x, z, d, w);
    if (!within(box, r) || solid.some((o) => meets(box, o)) || keep.some((o) => meets(box, o))) return;
    if (h > 1.3 && glazed.some((o) => meets(box, o))) return;
    const front = long ? around(x, z + nz * (d / 2 + reach / 2), w, reach) : around(x + nx * (d / 2 + reach / 2), z, reach, w);
    if (reach && (!within(front, r) || solid.some((o) => meets(front, o)))) return;
    if (reach) keep.push(front);
    return put(kind, x, z, long ? w : d, long ? d : w, h, [nx, nz], more);
  }
  // In the open, if nothing else stands or passes there
  function stand(r, kind, x, z, w, d, h, face = [0, 1], more) {
    const box = around(x, z, w, d);
    if (within(box, r) && ![...solid, ...keep].some((o) => meets(box, o)) && !(h > 1.3 && glazed.some((o) => meets(box, o)))) return put(kind, x, z, w, d, h, face, more);
  }
  const span = (r, side) => (side === 'f' || side === 'b' ? [r.x0, r.x1] : [r.z0, r.z1]);
  const stops = (r, side, w, where = 'corner') => {
    const [from, to] = span(r, side).map((v, i) => v + (i ? -w / 2 : w / 2)), list = [];
    if (to < from - 0.01) return [];
    for (let t = from; t < to; t += 0.2) list.push(t);
    list.push(to);
    const mid = (from + to) / 2;
    if (where === 'ends') return [from, to];
    return list.sort((p, q) => (where === 'middle' ? abs(p - mid) - abs(q - mid) : where === 'high' ? q - p : where === 'low' ? p - q : abs(q - mid) - abs(p - mid)));
  };
  // The first place on any of these sides
  function fit(r, kind, sides, w, d, h, { where, ...more } = {}) {
    for (const side of sides) for (const t of stops(r, side, w, where)) {
      const o = place(r, kind, side, t, w, d, h, more);
      if (o) return o;
    }
  }
  // These have something on the wall above them.
  const hung = ['tv', 'counter', 'kingbed', 'singlebed'];
  const picture = (r, sides, w = 1.5) => {
    for (const side of sides) for (const t of stops(r, side, w, 'middle')) {
      const [nx, nz] = ways[side], long = nz !== 0, x = long ? t : side === 'l' ? r.x0 + 0.03 : r.x1 - 0.03, z = long ? (side === 'b' ? r.z0 + 0.03 : r.z1 - 0.03) : t;
      const box = long ? around(x, z, w, 0.06) : around(x, z, 0.06, w);
      if (keep.some((o) => o.door && meets(box, o)) || items.some((o) => (o.h > 1 || hung.includes(o.kind)) && o.kind !== 'leaf' && !o.air && meets(box, around(o.x, o.z, o.w, o.d))) || glazed.some((o) => meets(box, o)) || doorsNear(box)) continue;
      return put('painting', x, z, long ? w : 0.06, long ? 0.06 : w, 0, [nx, nz], { air: true });
    }
  };
  const doorsNear = (box) => items.some((o) => (o.kind === 'leaf' || o.kind === 'header') && meets(box, around(o.x, o.z, o.w + 0.5, o.d + 0.5)));
  // In the middle of the free part of a room, `ring` metres from everything
  function centre(r, kind, w, d, h, { ring = 0.8, near, turn = true, ...more } = {}) {
    const [cx, cz] = near ?? [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2], list = [];
    for (const [iw, id, face] of turn && w !== d ? [[w, d, [0, 1]], [d, w, [1, 0]]] : [[w, d, [0, 1]]])
      for (let x = r.x0 + iw / 2 + ring; x <= r.x1 - iw / 2 - ring + 0.01; x += 0.25)
        for (let z = r.z0 + id / 2 + ring; z <= r.z1 - id / 2 - ring + 0.01; z += 0.25) list.push({ x, z, iw, id, face, score: abs(x - cx) + abs(z - cz) });
    list.sort((p, q) => p.score - q.score);
    for (const { x, z, iw, id, face } of list) {
      const box = around(x, z, iw, id), wide = around(x, z, iw + 2 * ring, id + 2 * ring);
      if (solid.some((o) => meets(wide, o)) || keep.some((o) => meets(box, o))) continue;
      keep.push(wide);
      return put(kind, x, z, iw, id, h, face, more);
    }
  }

  // ------------------------------------------------------------------ Furniture
  // A television, and a sofa that looks at it over a low table
  function lounge(r, sides, { wide = 2.5, chair = true } = {}) {
    for (const side of sides) for (const t of stops(r, side, max(2, wide), 'middle')) {
      const [nx, nz] = ways[side], long = nz !== 0, deep = long ? r.z1 - r.z0 : r.x1 - r.x0;
      if (deep < 3.8) continue;
      let far = min(deep, 4.4);
      if (deep - far < 1) far = min(deep, 5.4);
      if (deep - far > 0 && deep - far < 0.85) continue;
      const wallAt = { f: r.z1, b: r.z0, l: r.x0, r: r.x1 }[side], at = (v, u = 0) => (long ? [t + u, wallAt + nz * v] : [wallAt + nx * v, t + u]);
      const box = (v, w, d, u) => { const [x, z] = at(v, u); return long ? around(x, z, w, d) : around(x, z, d, w); };
      const table = far - 0.95 - 0.84 - 0.35, boxes = [box(0.24, 2, 0.48), box(far - 0.475, wide, 0.95), box(table, 1.2, 0.7)];
      if (boxes.some((b) => !within(b, r) || solid.some((o) => meets(b, o)) || keep.some((o) => meets(b, o))) || glazed.some((o) => meets(boxes[0], o))) continue;
      const way = (s) => box((far + 0.48) / 2, 0.8, far - 0.48, s * (wide / 2 + 0.4)), side1 = [1, -1].find((s) => within(way(s), r) && !solid.some((o) => meets(way(s), o)));
      if (!side1) continue;
      const add = (kind, v, w, d, h, face, u, more) => { const [x, z] = at(v, u); return put(kind, x, z, long ? w : d, long ? d : w, h, face, more); };
      add('tv', 0.24, 2, 0.48, 0.55, [nx, nz]);
      add('sofa3', far - 0.475, wide, 0.95, 0.9, [-nx, -nz]);
      add('coffee', table, 1.2, 0.7, 0.42, [nx, nz]);
      add('rug', table, 3, 2.3, 0, [0, 1], 0, { air: true });
      if (chair) {
        const s = -side1, b = box(table, 0.9, 0.9, s * 1.85), face = long ? [-s, 0] : [0, -s];
        if (!(!within(b, r) || solid.some((o) => meets(b, o)) || keep.some((o) => meets(b, o)))) add('armchair', table, 0.86, 0.86, 0.9, face, s * 1.85);
      }
      keep.push(box(far / 2, wide, far), way(side1));
      return true;
    }
  }
  function kitchen(r, sides, island) {
    for (const side of sides) for (const long of [3.2, 2.8, 2.4]) for (const end of ['low', 'high']) for (const t of stops(r, side, long + 0.78, end)) {
      const s = end === 'low' ? 1 : -1, sink = place(r, 'counter', side, t + s * 0.39, long, 0.64, 0.92, { reach: 0.9, sink: true, stove: true });
      if (!sink) continue;
      const spot = around(sink.x, sink.z, sink.w, sink.d);
      if (glazed.some((o) => meets(spot, o))) sink.bare = true;
      place(r, 'fridge', side, t - s * (long / 2), 0.74, 0.7, 1.92, { reach: 0.7 }) ?? fit(r, 'fridge', [side, ...sides, 'l', 'r', 'b', 'f'], 0.74, 0.7, 1.92, { reach: 0.7 });
      if (island) {
        const [nx, nz] = ways[side], x = sink.x + nx * 1.98, z = sink.z + nz * 1.98, b = nz ? around(x, z, 1.9, 0.7) : around(x, z, 0.7, 1.9);
        const seat = nz ? around(x, z + nz * 0.72, 1.9, 0.6) : around(x + nx * 0.72, z, 0.6, 1.9), past = nz ? around(x, z + nz * 1.2, 1.9, 1.6) : around(x + nx * 1.2, z, 1.6, 1.9);
        if (within(b, r) && within(past, r) && ![b, seat].some((q) => solid.some((o) => meets(q, o)) || keep.some((o) => meets(q, o)))) {
          put('island', x, z, b.x1 - b.x0, b.z1 - b.z0, 0.92, [nx, nz]);
          for (const u of [-0.55, 0.55]) put('stool', x + nx * 0.66 + (nz ? u : 0), z + nz * 0.66 + (nx ? u : 0), 0.44, 0.44, 0.78, [-nx, -nz]);
          keep.push(past);
        }
      }
      return sink;
    }
  }
  function dining(r, near) {
    return centre(r, 'dining6', 2.1, 2.6, 0.76, { near, turn: false }) ?? centre(r, 'table4', 2.1, 2.1, 0.76, { near });
  }
  // `sides` are those for the head of the bed. The hips are 1.23 m
  // from there (places.js) and the toes of the tallest people 1.03 m further.
  const bedLong = 2.35;
  function bedroom(r, sides, { best, kid, desk } = {}) {
    const area = (r.x1 - r.x0) * (r.z1 - r.z0), wide = kid ? 1.05 : best && area > 15 ? 1.95 : 1.65;
    let bed;
    for (const row of kid ? [wide] : [wide + 1.56, wide + 1.06]) for (const side of bed ? [] : sides) {
      for (const t of stops(r, side, kid ? wide : row, kid ? 'corner' : 'middle')) {
        bed = place(r, kid ? 'singlebed' : 'kingbed', side, t, wide, bedLong, kid ? 0.6 : 0.75, { slim: true, reach: kid ? 0.5 : 0.78 });
        if (!bed) continue;
        // No picture over it when there is a window
        if (glazed.some((o) => meets(o, around(bed.x, bed.z, bed.w, bed.d)))) bed.bare = true;
        for (const k of [-1, 1]) place(r, 'nightstand', side, t + k * (wide / 2 + 0.27), 0.46, 0.44, 0.55, { reach: 0.4 });
        // The way around it
        if (!kid) {
          const foot = { x: bed.x + bed.fx * (bedLong / 2 + 0.425), z: bed.z + bed.fz * (bedLong / 2 + 0.425) };
          keep.push(bed.fx ? around(foot.x, foot.z, 0.85, row) : around(foot.x, foot.z, row, 0.85));
        }
        // Past the foot of a narrow bed to what is beside it
        else {
          const long = ways[side][1] !== 0, k = (long ? bed.x * 2 < r.x0 + r.x1 : bed.z * 2 < r.z0 + r.z1) ? 1 : -1, off = k * (wide / 2 + 0.42), on = 0.8;
          keep.push(long ? around(bed.x + off, bed.z + bed.fz * on, 0.84, bedLong) : around(bed.x + bed.fx * on, bed.z + off, bedLong, 0.84));
        }
        // One gets in from both sides, or from one of a narrow bed.
        for (const k of kid ? [] : [-1, 1]) {
          const long = ways[side][1] !== 0, off = wide / 2 + 0.38;
          keep.push(long ? around(bed.x + k * off, bed.z, 0.76, bedLong) : around(bed.x, bed.z + k * off, bedLong, 0.76));
        }
        break;
      }
      if (bed) break;
    }
    if (!bed) return;
    put('rug', bed.x + bed.fx * 0.7, bed.z + bed.fz * 0.7, bed.fx ? 2.2 : 2.6, bed.fx ? 2.6 : 2.2, 0, [0, 1], { air: true });
    // A shallow one leaves room to walk past the bed.
    for (const [w, deep] of [[best ? 2.2 : 1.8, 0.6], [1.5, 0.6], [best ? 2.2 : 1.8, 0.46], [1.5, 0.46], [1.2, 0.46]]) if (fit(r, 'wardrobe', ['l', 'r', 'b', 'f'], w, deep, 2.3, { reach: 0.6 })) break;
    if (desk || kid) fit(r, 'desk', ['l', 'r', 'b', 'f'], 1.3, 0.62, 0.76, { reach: 0.95 });
    if (kid) fit(r, 'shelf', ['l', 'r', 'b', 'f'], 1.1, 0.34, 1.9, { reach: 0.5 });
    else if (best) fit(r, 'armchair', ['l', 'r', 'b', 'f'], 0.86, 0.84, 0.9, { reach: 0.74 });
    picture(r, sides.length > 1 ? ['l', 'r', 'b', 'f'] : ['l', 'r'], 1.3);
    if (area > 15) fit(r, 'potplant', ['f', 'b', 'l', 'r'], 0.5, 0.5, 1.2, { reach: 0, where: 'ends' });
    return bed;
  }
  function bath(r, tub) {
    ground('bath', r);
    // Small rooms only work out in some orders, so it tries them until everything
    // fits and can be reached from the door.
    const marks = [items, solid, keep].map((list) => list.length), back = () => [items, solid, keep].forEach((list, i) => (list.length = marks[i]));
    const sides = [['l', 'r', 'b', 'f'], ['b', 'l', 'f', 'r'], ['r', 'f', 'l', 'b'], ['f', 'b', 'r', 'l'], ['r', 'l', 'b', 'f'], ['b', 'r', 'f', 'l'], ['l', 'f', 'r', 'b']];
    const sizes = {
      toilet: [[0.45, 0.72, 0.8, 0.6], [0.45, 0.66, 0.8, 0.45]],
      vanity: [[1.4, 0.52, 0.88, 0.7], [0.9, 0.48, 0.88, 0.6], [0.7, 0.42, 0.88, 0.55], [0.55, 0.4, 0.88, 0.45]],
      shower: [[1, 1, 2.1, 0.6], [0.8, 0.8, 2.1, 0.5]],
      tub: [[1.7, 0.8, 0.58, 0.6]],
    };
    const orders = [['toilet', 'vanity', 'shower'], ['shower', 'toilet', 'vanity'], ['vanity', 'shower', 'toilet'], ['shower', 'vanity', 'toilet'], ['toilet', 'vanity']];
    const attempt = (order, turn, small) => {
      back();
      let score = 0;
      for (const [n, kind] of order.entries()) for (const [w, d, h, reach] of sizes[kind].slice(small ? -1 : 0)) {
        if (!fit(r, kind, sides[(turn + n * (1 + (turn >> 2))) % sides.length], w, d, h, { reach })) continue;
        score += { toilet: 4, vanity: 3, shower: 2, tub: 1 }[kind];
        break;
      }
      return reached(r, marks[0]) ? score : 0;
    };
    let best = 0, choice;
    search: for (const wet of tub ? [true, false] : [false]) for (const small of [false, true]) for (const list of orders) for (let turn = 0; turn < 28; turn++) {
      const order = wet ? ['tub', ...list] : list, score = attempt(order, turn, small);
      if (score > best) best = score, choice = [order, turn, small];
      if (best === (wet ? 10 : 9)) break search;
    }
    choice ? attempt(...choice) : back();
  }
  // Whether one gets from the door of a small room to everything from items[first] on
  function reached(r, first) {
    const step = 0.1, nx = floor((r.x1 - r.x0) / step), nz = floor((r.z1 - r.z0) / step), edge = 0.3;
    const things = solid.filter((o) => meets(o, r)), seen = new Uint8Array(nx * nz);
    const free = (i, j) => {
      const x = r.x0 + (i + 0.5) * step, z = r.z0 + (j + 0.5) * step;
      return !things.some((o) => x > o.x0 - 0.35 && x < o.x1 + 0.35 && z > o.z0 - 0.35 && z < o.z1 + 0.35);
    };
    const cellAt = (x, z) => [floor((x - r.x0) / step), floor((z - r.z0) / step)], inside = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz;
    const doors = items.filter((o) => (o.kind === 'leaf' || o.kind === 'header') && meets(around(o.x, o.z, o.w + 0.1, o.d + 0.1), r, 0));
    if (!doors.length) return true;
    const starts = doors.map((o) => {
      const long = o.w > o.d, mid = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
      return long ? cellAt(o.x, o.z + 0.72 * (mid[1] > o.z ? 1 : -1)) : cellAt(o.x + 0.72 * (mid[0] > o.x ? 1 : -1), o.z);
    });
    if (starts.some(([i, j]) => !inside(i, j) || !free(i, j))) return false;
    const queue = [starts[0]];
    seen[starts[0][0] + starts[0][1] * nx] = 1;
    while (queue.length) {
      const [i, j] = queue.pop();
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        const m = edge / step;
        if (a < m - 0.5 || b < m - 0.5 || a > nx - m - 0.5 || b > nz - m - 0.5 || seen[a + b * nx] || !free(a, b)) continue;
        seen[a + b * nx] = 1, queue.push([a, b]);
      }
    }
    const at = ([i, j]) => inside(i, j) && seen[i + j * nx];
    if (!starts.every(at)) return false;
    // A toilet in the corner is nearer to the wall than a person can be.
    const near = ([i, j]) => [-2, -1, 0, 1, 2].some((a) => [-2, -1, 0, 1, 2].some((b) => at([i + a, j + b])));
    return items.slice(first).every((o) => near(cellAt(o.x + o.fx * (o.w / 2 + 0.4), o.z + o.fz * (o.d / 2 + 0.4))));
  }
  function study(r) {
    fit(r, 'desk', ['l', 'r', 'f', 'b'], 1.6, 0.65, 0.76, { reach: 0.95, where: 'middle' });
    fit(r, 'shelf', ['b', 'l', 'r', 'f'], 1.6, 0.36, 2.1, { reach: 0.55 }) ?? fit(r, 'shelf', ['b', 'l', 'r', 'f'], 1, 0.36, 2.1, { reach: 0.5 });
    fit(r, 'armchair', ['l', 'r', 'f', 'b'], 0.86, 0.84, 0.9, { reach: 0.74 });
    fit(r, 'potplant', ['f', 'b', 'l', 'r'], 0.5, 0.5, 1.3, { reach: 0, where: 'ends' });
    picture(r, ['l', 'r', 'b'], 1.2);
  }
  function laundry(r) {
    ground('bath', r);
    const all = ['b', 'l', 'r', 'f'];
    for (let i = 0; i < 2; i++) fit(r, 'washer', all, 0.64, 0.64, 0.88, { reach: 0.6, dryer: i > 0 });
    fit(r, 'shelf', all, 1, 0.36, 2, { reach: 0.5 });
  }
  function closet(r) {
    for (const side of ['l', 'r', 'b', 'f']) fit(r, 'wardrobe', [side], 1.9, 0.6, 2.3, { reach: 0.6, where: 'middle' }) ?? fit(r, 'wardrobe', [side], 1.2, 0.6, 2.3, { reach: 0.55 });
  }
  function gym(r) {
    put('mat', (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, r.x1 - r.x0 - 0.3, r.z1 - r.z0 - 0.3, 0, [0, 1], { air: true });
    fit(r, 'treadmill', ['l', 'r', 'b'], 0.95, 2, 1.25, { reach: 0.6 });
    fit(r, 'bike', ['b', 'l', 'r'], 0.7, 1.4, 1.25, { reach: 0.6 });
    fit(r, 'dumbbells', ['r', 'l', 'b'], 1.8, 0.6, 1.2, { reach: 0.7 });
  }
  const plants = (r, n, sides = ['f', 'l', 'r', 'b']) => { for (let i = 0; i < n; i++) fit(r, 'potplant', [...sides.slice(i % sides.length), ...sides.slice(0, i % sides.length)], 0.55, 0.55, 1.1 + 0.25 * (i % 3), { reach: 0, where: 'ends' }); };
  // The wall unit that one can buy for a home hangs here, see wallUnit() in properties.js.
  function gallery(r, sides) {
    if (!owner.own) return;
    for (const side of sides) for (const t of stops(r, side, 1.95, 'middle')) {
      const [nx, nz] = ways[side], long = nz !== 0, x = long ? t : side === 'l' ? r.x0 : r.x1, z = long ? (side === 'b' ? r.z0 : r.z1) : t;
      const box = long ? around(x, z + nz * 0.17, 1.95, 0.34) : around(x + nx * 0.17, z, 0.34, 1.95);
      if (solid.some((o) => o.h > 1.2 && meets(box, o)) || glazed.some((o) => meets(box, o)) || doorsNear(box)) continue;
      if (items.some((o) => (o.kind === 'painting' || hung.includes(o.kind)) && meets(box, around(o.x, o.z, o.w, o.d)))) continue;
      glazed.push(box);
      return put('hanging', x, z, long ? 1.95 : 0.34, long ? 0.34 : 1.95, 0, [nx, nz], { air: true });
    }
  }
  // Whoever comes from (x, z) gets to every door, bed, seat and appliance. What is in
  // the way goes: first the plants, in the end the piece itself.
  const loose = ['potplant', 'nightstand', 'armchair', 'console', 'shelf', 'wardrobe', 'washer', 'bistro', 'desk', 'minibar', 'hallsofa', 'island', 'stool', 'shower', 'vanity', 'dining6', 'table4', 'coffee'];
  const body = 0.34, cell = 0.1;
  function tidy(W, D, x, z, more = []) {
    const moved = [...loose, ...more];
    const nx = Math.ceil(W / cell), nz = Math.ceil(D / cell);
    const targets = (o) => {
      const [fx, fz] = [o.fx ?? 0, o.fz ?? 0], deep = (fx ? o.w : o.d) / 2, wide = (fx ? o.d : o.w) / 2, front = (v, u = 0) => [o.x + fx * (deep + v) + fz * u, o.z + fz * (deep + v) + fx * u];
      if (o.kind === 'leaf') return [1, -1].map((s) => [o.x + s * o.swing[0] * 0.75, o.z + s * o.swing[1] * 0.75]);
      if (o.kind === 'kingbed') return [front(0.4, -wide * 0.5), front(0.4, wide * 0.5)];
      if (['dining6', 'table4'].includes(o.kind)) return (o.kind === 'table4' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 0], [-1, 0], [1, 0.45], [-1, 0.45], [1, -0.45], [-1, -0.45]]).map(([u, v]) => [o.x + u * (o.w / 2 + 0.38), o.z + (o.kind === 'table4' ? v * (o.d / 2 + 0.38) : v * o.d)]);
      if (o.kind === 'desk') return [front(0.8)];
      if (o.kind === 'bistro' && more.length) return [-1, 1].map((s) => front(0.4, s * (wide - 0.25)));
      if (o.kind === 'sofa3' && more.length) return [-1, 0, 1].map((s) => front(0.45, s * (wide - 0.45)));
      return ['sofa3', 'armchair', 'singlebed', 'counter', 'fridge', 'wardrobe', 'bistro', 'washer', 'tv', 'hallsofa', 'frontdesk', 'waitrow', 'wardbed', 'stall'].includes(o.kind) ? [front(0.4)] : ['pod', 'meeting'].includes(o.kind) ? [-1, 1].flatMap((s) => [front(0.4, s * (wide - 0.55)), front(-2 * deep - 0.4, s * (wide - 0.55))]) : [];
    };
    const lost = new Set();
    for (let turns = 0; turns < 40; turns++) {
      const grid = new Uint8Array(nx * nz);
      for (const o of items) if (!o.air) {
        const i0 = max(0, Math.ceil((o.x - o.w / 2 - body + W / 2) / cell - 0.5)), i1 = min(nx - 1, floor((o.x + o.w / 2 + body + W / 2) / cell - 0.5));
        const j0 = max(0, Math.ceil((-o.z - o.d / 2 - body) / cell - 0.5)), j1 = min(nz - 1, floor((-o.z + o.d / 2 + body) / cell - 0.5));
        for (let j = j0; j <= j1; j++) grid.fill(1, j * nx + i0, j * nx + i1 + 1);
      }
      const edge = Math.ceil(body / cell);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (i < edge || j < edge || i >= nx - edge || j >= nz - edge) grid[i + j * nx] ||= 1;
      const index = (u, v) => floor((u + W / 2) / cell) + floor(-v / cell) * nx, queue = [index(x, z)];
      grid[queue[0]] = 2;
      while (queue.length) {
        const n = queue.pop();
        for (const m of [n - 1, n + 1, n - nx, n + nx]) if (grid[m] === 0) grid[m] = 2, queue.push(m);
      }
      const there = ([u, v]) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => grid[index(u, v) + i + j * nx] === 2));
      let wrong, at;
      for (const o of items) if (!lost.has(o) && (at = targets(o).find((t) => !there(t)))) { wrong = o; break; }
      if (!wrong) return;
      let best, least = Infinity;
      for (const o of items) {
        const rank = moved.indexOf(o.kind), far = Math.hypot(max(0, abs(o.x - at[0]) - o.w / 2), max(0, abs(o.z - at[1]) - o.d / 2));
        if (o.air || o === wrong || rank < 0 || far > 0.95 || o.unit !== wrong.unit || (rank > (wrong.kind === 'leaf' ? 99 : ['dining6', 'kingbed'].includes(wrong.kind) ? 12 : 8))) continue;
        // What is behind the door is not what blocks it.
        if (wrong.kind === 'leaf' && (wrong.swing[0] ? (o.x - wrong.x) * (at[0] - wrong.x) : (o.z - wrong.z) * (at[1] - wrong.z)) < 0) continue;
        const score = rank + far * 3;
        if (score < least) least = score, best = o;
      }
      // Nothing to move: the piece itself
      best ??= wrong.kind === 'leaf' ? undefined : wrong;
      if (!best) { lost.add(wrong); continue; }
      items.splice(items.indexOf(best), 1);
      if (best.kind === 'island') for (let i = items.length - 1; i >= 0; i--) if (items[i].kind === 'stool' && Math.hypot(items[i].x - best.x, items[i].z - best.z) < 1.2) items.splice(i, 1);
    }
  }
  return {
    tidy, stairs: (D) => items.push({ kind: 'stairs', x: 0, z: -D + 1.1, w: 5.3, d: 2.3, h: 1 }), items, floors, windows, units, put, stand, clear, entrance, ground, wall, pane, light, place, fit, centre, picture, lounge, kitchen, dining, bedroom, bath, study, laundry, closet, gym, plants, gallery,
    // Everything that `work` adds belongs to this apartment.
    within(unit, work) {
      owner = { index: units.length, ...unit };
      units.push(owner);
      work();
      owner = undefined;
    },
  };
}

// --------------------------------------------------------------- An apartment
// `w` metres along the outer wall and `d` deep, from there to the wall with its door.
// Everything is given as u, along, and v, away from the glass; `s` mirrors it and `out`
// tells at which wall of the building it is: 1 for the front.
function apartment(c, { x, line, s, out, w, d, number, style, own = false, balcony = 0, ends = [], plan }) {
  const X = (u) => x + s * (u - w / 2), Z = (v) => line - out * v;
  const room = (u0, u1, v0, v1) => shrink({ x0: min(X(u0), X(u1)), x1: max(X(u0), X(u1)), z0: min(Z(v0), Z(v1)), z1: max(Z(v0), Z(v1)) });
  const glass = out > 0 ? 'f' : 'b', inner = out > 0 ? 'b' : 'f', near = s > 0 ? 'l' : 'r', far = s > 0 ? 'r' : 'l'; // u = 0 and u = w
  const open = (list, swing) => list.map((o) => ({ ...o, leaf: o.leaf && o.leaf * swing }));
  const walls = {
    u: (v, u0, u1, list = []) => c.wall(true, Z(v), X(u0), X(u1), open(list, -out).map((o) => ({ ...o, at: X(o.at), hinge: s * (o.hinge ?? 1) }))),
    v: (u, v0, v1, list = []) => c.wall(false, X(u), Z(v0), Z(v1), open(list, s).map((o) => ({ ...o, at: Z(o.at), hinge: -out * (o.hinge ?? 1) }))),
  };
  const start = balcony, D = d - balcony, bounds = { x0: min(X(0), X(w)), x1: max(X(0), X(w)), z0: min(Z(0), Z(d)), z1: max(Z(0), Z(d)) };
  const lit = (r, u0, u1) => {
    // Without a balcony the rooms have windows. At the end of the building there are some in the side as well.
    if (!balcony) c.light(r, [glass]);
    if (ends[0] && u0 === 0) c.light(r, [near]);
    if (ends[1] && u1 === w) c.light(r, [far]);
  };
  c.within({ number, own, style, ...bounds }, () => {
    c.ground('wood', room(0, w, start, d));
    let entry, parlour;
    // A stack of rooms behind each other, with doors to the living room at `u`
    const stack = (u0, u1, at, swing, list) => {
      let v = start;
      const doors = [];
      const total = list.reduce((n, o) => n + o.long, 0), rooms = list.map((o) => ({ ...o, long: (o.long * D) / total }));
      for (const [i, o] of rooms.entries()) {
        const end = v + o.long;
        doors.push({ at: o.low ? v + 0.9 : end - 0.9, leaf: swing, hinge: o.low ? -1 : 1 });
        if (i < rooms.length - 1) walls.u(end, u0, u1);
        o.r = room(u0, u1, v, end);
        v = end;
      }
      walls.v(at, start, d, doors);
      for (const [i, o] of rooms.entries()) {
        const sideways = [u0 === 0 && ends[0] && near, u1 === w && ends[1] && far].filter(Boolean);
        if (!i && !balcony) c.light(o.r, [glass]);
        if (sideways.length) c.light(o.r, sideways, o.kind === 'bath');
        fill(o, i, at === u0 ? far : near);
      }
    };
    const fill = ({ kind, r }, i, back) => {
      const opposite = back === far ? near : far;
      if (kind === 'bed') c.bedroom(r, [back, inner, opposite], { best: !i, desk: i > 0 });
      else if (kind === 'kid') c.bedroom(r, [back, inner, opposite], { kid: true });
      else if (kind === 'bath') c.bath(r, (r.x1 - r.x0) * (r.z1 - r.z0) > 7.5);
      else c[kind](r);
    };
    if (plan === 'studio') {
      const b = 2.7, deep = 2.7;
      walls.u(d - deep, w - b, w);
      walls.v(w - b, d - deep, d, [{ at: d - 0.85, leaf: 1 }]);
      entry = w - b - 1;
      c.clear(X(entry - 0.6), X(entry + 0.6), Z(d), Z(d - 1.5));
      const main = room(0, w, start, d - deep), nook = room(0, w - b, start + 1, d);
      lit(main, 0, w);
      c.bath(room(w - b, w, d - deep, d));
      c.kitchen({ ...nook, ...(out > 0 ? { z1: Z(d - 4.4) } : { z0: Z(d - 4.4) }) }, [near]);
      c.bedroom(main, [far, near]);
      c.lounge(main, [near, far, inner], { wide: 2, chair: false }) || c.fit(main, 'armchair', [near, far], 0.86, 0.84, 0.9);
      parlour = main;
    } else if (plan === 'pair') {
      // Two bedrooms side by side at the glass, a little passage and the wet rooms behind it
      const a = w - 2 * max(3.3, min(3.8, w * 0.28)), m = (a + w) / 2, f = min(4.6, D * 0.44), way = f + 1.25;
      walls.u(start + f, a, w, [{ at: m - 0.95, leaf: -1 }, { at: m + 0.95, leaf: -1, hinge: -1 }]);
      walls.u(start + way, a, w, [{ at: m - 0.95, leaf: 1 }, { at: m + 0.95, leaf: 1, hinge: -1 }]);
      walls.v(a, start, d, [{ at: start + f + 0.625, w: 1.05 }]);
      walls.v(m, start, start + f);
      walls.v(m, start + way, d);
      const one = room(a, m, start, start + f), two = room(m, w, start, start + f), wet = room(a, m, start + way, d), back = room(m, w, start + way, d);
      if (!balcony) c.light(one, [glass]), c.light(two, [glass]);
      if (ends[1]) c.light(two, [far]), c.light(back, [far], true);
      c.bedroom(one, [near, far], { best: true });
      c.bedroom(two, [far, near], { kid: dice(number, 3) < 0.5, desk: true });
      c.bath(wet, true);
      dice(number, 5) < 0.45 ? c.laundry(back) : dice(number, 5) < 0.75 ? c.study(back) : c.bath(back);
      parlour = room(0, a, start, d);
      entry = a - 1;
      lit(parlour, 0, a);
    } else if (plan === 'wings') {
      // The living room in the middle, with rooms on both sides
      const a = min(3.9, w * 0.29), b = w - a, rest = D > 9.4;
      stack(0, a, a, -1, [{ kind: 'bed', long: 4.3 }, ...(rest ? [{ kind: 'closet', long: 2.3 }] : []), { kind: 'bath', long: 2.7 }]);
      stack(b, w, b, 1, [{ kind: dice(number, 7) < 0.5 ? 'kid' : 'bed', long: 4 }, { kind: dice(number, 9) < 0.6 ? 'study' : 'laundry', long: 2.8 }, ...(rest ? [{ kind: 'bath', long: 2.4 }] : [])]);
      parlour = room(a, b, start, d);
      entry = a + 1;
      if (!balcony) c.light(parlour, [glass]);
    } else {
      // The living room on one side, the other rooms on the other
      const a = max(4.3, min(6, w * 0.56)), side = ends[1];
      const middle = D > 10.4 ? [{ kind: side ? (dice(number, 2) < 0.5 ? 'kid' : 'bed') : 'study', long: 3.3 }] : D > 9 && w > 8 ? [{ kind: 'closet', long: 2 }] : [];
      stack(a, w, a, 1, [{ kind: 'bed', long: 4 }, ...middle, { kind: 'bath', long: 2.6 }]);
      parlour = room(0, a, start, d);
      entry = max(1, a - 2);
      lit(parlour, 0, a);
    }
    walls.u(d, 0, w, [{ at: entry, leaf: -1, hinge: entry > w / 2 ? -1 : 1, number, out: -out }]);
    c.units.at(-1).door = { x: X(entry), z: Z(d) };
    if (balcony) {
      // Glass from wall to wall, and a door that slides in front of the living room
      const u = plan === 'wings' ? w / 2 : plan === 'studio' ? w * 0.42 : plan === 'pair' ? (w - 2 * max(3.3, min(3.8, w * 0.28))) / 2 : max(4.3, min(6, w * 0.56)) / 2, half = 0.85;
      for (const [p, q] of [[0, u - half], [u + half, w]]) c.put('glass', X((p + q) / 2), Z(start), q - p, 0.1, 2.9);
      c.put('leaf', X(u), Z(start), 2 * half, 0.1, 2.9, [0, -out], { air: true, glass: true, hinge: [s, 0], swing: [0, -out] });
      c.clear(X(u - half), X(u + half), Z(start - 1.2), Z(start + 1.02));
      const deck = room(0, w, 0, start);
      deck.z0 += 0.02;
      for (const t of [0.15, 0.85]) c.place(deck, 'bistro', glass, X(w * t + (t < 0.5 ? 0.5 : -0.5)), 1.7, 0.7, 0.75, { reach: 0.72 });
      for (const p of [0.35, w - 0.35, w * 0.62]) c.place(deck, 'potplant', glass, X(p), 0.45, 0.45, 1.05, { reach: 0, where: 'ends' });
    }
    if (plan !== 'studio') {
      const deep = abs(parlour.z1 - parlour.z0), back = { ...parlour }, front = { ...parlour };
      // The kitchen is at the door, the sofa at the glass.
      if (out > 0) back.z1 = parlour.z0 + deep * 0.52, front.z0 = parlour.z1 - min(5.4, deep * 0.62);
      else back.z0 = parlour.z1 - deep * 0.52, front.z1 = parlour.z0 + min(5.4, deep * 0.62);
      c.kitchen(back, plan === 'wings' ? [inner, far, near] : [near, inner], parlour.x1 - parlour.x0 > 4.9);
      c.lounge(front, plan === 'wings' ? [near, far] : [near, far, inner]) || c.lounge(parlour, [near, far, inner], { wide: 2.1, chair: false });
      c.dining(parlour, [(parlour.x0 + parlour.x1) / 2, (parlour.z0 + parlour.z1) / 2 - out * 0.6]);
    }
    c.fit(parlour, 'console', [near, far, inner], 1.2, 0.36, 0.85, { reach: 0.6 });
    c.gallery(parlour, [near, far, inner]);
    c.picture(parlour, [far, near], 1.5);
    c.picture(parlour, [near, inner], 1.2);
    c.plants(parlour, 2, [glass, near, far]);
  });
}
// A plan that fits into the space
function planOf(w, seed) {
  if (w < 7.9) return 'studio';
  const list = w >= 12.4 ? ['pair', 'wings', 'wings'] : w >= 11.3 ? ['pair', 'line'] : w < 9 ? ['line', 'line', 'studio'] : ['line'];
  return list[floor(seed * list.length)];
}

// What one finds in front of the elevator
function hallway(c, x0, x1, z0, z1, { window = true } = {}) {
  const r = { x0, x1, z0, z1 };
  c.clear(-1.3, 1.3, z0, z1);
  c.clear(-3.9, beside - 0.1, z0, z0 + 1.1);
  c.fit(r, 'hallsofa', ['l'], 1.9, 0.85, 0.85, { reach: 0.7 });
  c.fit(r, 'potplant', ['l', 'r'], 0.6, 0.6, 1.5, { reach: 0, where: 'ends' });
  c.fit(r, 'console', ['r'], 1.3, 0.4, 0.85, { reach: 0.6 });
  c.picture(r, ['r', 'l'], 1.5);
}

// ------------------------------------------------------------------ The floors
// `seed` is the number of the address. The number of an apartment starts with what the
// panel of the elevator calls the floor.
function towerFloor(c, W, D, level, seed) {
  const L = W / 2, { front, hall, balcony } = tower, n = max(2, floor(W / 11.2)), span = W / n, first = (level + 1) * 100;
  let number = first;
  // Two sets of plans take turns, and every third floor is mirrored.
  const turn = level % 2, flip = level % 3 === 2 ? -1 : 1;
  const style = () => floor(dice(seed, number, 1) * 60);
  for (let i = 0; i < n; i++) {
    number++;
    apartment(c, { x: (i - (n - 1) / 2) * span, line: 0, s: (i % 2 ? -1 : 1) * flip, out: 1, w: span, d: front, number, balcony, style: style(), plan: planOf(span, dice(seed, i, turn)) });
    if (i) c.wall(false, (i - n / 2) * span, -front, 0);
  }
  for (const s of [-1, 1]) {
    const from = s < 0 ? across : beside, w = L - from;
    number++;
    apartment(c, { x: s * (from + w / 2), line: -D, s: s * flip, out: -1, w, d: D - hall, number, style: style(), plan: planOf(w, dice(seed, s + 5, turn)) });
    c.wall(false, s * from, -D, -hall);
  }
  c.ground('carpet', { x0: -L, x1: L, z0: -hall, z1: -front });
  c.ground('carpet', { x0: -across, x1: beside, z0: -D, z1: -hall });
  hallway(c, -across + 0.08, beside - 0.08, -D + 2.2, -hall);
  for (const s of [-1, 1]) c.put('console', s * (L - 0.25), -(front + hall) / 2, 0.4, 1.2, 0.85, [-s, 0]), c.put('painting', s * (L - 0.04), -(front + hall) / 2, 0.06, 1.3, 0, [-s, 0], { air: true });
}

function lobby(c, W, D) {
  const L = W / 2, r = { x0: -L, x1: L, z0: -D + 2.2, z1: 0 };
  c.ground('stone', { ...r, z0: -D });
  c.clear(-1.5, 1.5, -D + 2.2, 0);
  c.clear(-3.9, 6.5, -D + 2.2, -D + 3.5);
  c.put('frontdesk', -L + 4.4, -7.4, 4.4, 0.9, 1.15);
  c.put('backdrop', -L + 4.4, -9.5, 5.4, 0.24, 2.9);
  c.clear(-L + 1, -L + 7.4, -7, -5.6);
  // Two sofas that look at each other
  for (const [x, z] of [[L - 4.6, -5.2], [L - 4.6, -12.2]]) {
    c.put('rug', x, z, 5, 4.4, 0, [0, 1], { air: true });
    for (const s of [-1, 1]) c.put('sofa3', x, z + s * 2, 2.6, 0.95, 0.9, [0, -s]);
    c.put('armchair', x + 2.2, z, 0.86, 0.86, 0.9, [-1, 0]);
    c.put('coffee', x, z, 1.5, 0.8, 0.42);
  }
  c.put('mailboxes', -L + 0.2, -3.2, 0.36, 2.8, 1.9, [1, 0]);
  for (const x of [-L + 2.4, -L + 5.6]) c.put('table4', x, -12.8, 2.1, 2.1, 0.76);
  c.put('shelf', -L + 0.22, -15.8, 0.4, 2.4, 2.1, [1, 0]);
  for (const x of [-2.6, 2.6]) for (const z of [-4.2, -10.4, -16.4]) c.put('column', x, z, 0.6, 0.6, 3.2);
  for (const [x, z] of [[-2.3, -0.7], [2.3, -0.7], [L - 0.6, -0.7], [L - 0.6, -8.7], [-L + 0.6, -0.7]]) c.put('potplant', x, z, 0.75, 0.75, 1.7);
  c.put('painting', L - 0.04, -12.2, 0.06, 2, 0, [-1, 0], { air: true });
  for (const s of [-1, 1]) c.pane('b', s * (L - 2.2), 2.2, 0.9, 2.6, { ...r, z0: -D });
}

// The whole top floor of a tower
function penthouse(c, W, D, seed) {
  const L = W / 2, { hall } = tower, deck = 2.6, left = -L + 6.2, right = L - 5.2, style = floor(dice(seed, 99) * 60), m = -deck - 6.3;
  const rect = (x0, x1, z0, z1) => shrink({ x0, x1, z0, z1 });
  c.within({ own: true, style, x0: -L, x1: L, z0: -D, z1: 0, whole: true }, () => {
    c.ground('wood', { x0: -L, x1: L, z0: -hall, z1: -deck });
    for (const [x0, x1] of [[-L, -across], [beside, L]]) c.ground('wood', { x0, x1, z0: -D, z1: -hall });
    c.ground('stone', { x0: -across, x1: beside, z0: -D, z1: -hall });
    c.wall(true, -hall, -L, L, [{ at: -across - 1, leaf: -1 }, { at: 0, leaf: 1 }, { at: beside + 1, leaf: -1 }]);
    const rooms = D - tower.depth > 2.6 ? max(1, round((D - tower.depth) / 7)) : 0, entries = (leaf) => Array.from({ length: rooms }, (_, i) => ({ at: -hall - ((D - tower.depth) * (i + 1)) / rooms - 1, leaf }));
    c.wall(false, -across, -D, -hall, entries(-1)), c.wall(false, beside, -D, -hall, entries(1));
    // The bedrooms of guests beside the landing, each with its bathroom
    const wet = [-L + 2.7, L - 2.5], more = D - tower.depth, line = -hall - more;
    c.wall(false, wet[0], -D, line, [{ at: line - 3, leaf: -1 }]), c.wall(false, wet[1], -D, line, [{ at: line - 3, leaf: 1 }]);
    const guest = rect(wet[0], -across, -D, line), other = rect(beside, wet[1], -D, line);
    c.light(guest, ['b']), c.light(other, ['b']);
    for (const r of [rect(-L, wet[0], -D, line), rect(wet[1], L, -D, line)]) c.light(r, ['b'], true), c.bath(r, true);
    // On top of an office building there is more of it, with windows in the sides
    const extra = more > 2.6 ? max(1, round(more / 7)) : 0;
    for (const s of [-1, 1]) for (let i = 0; i < extra; i++) {
      const z1 = -hall - (more * i) / extra, z0 = -hall - (more * (i + 1)) / extra, r = rect(s < 0 ? -L : beside, s < 0 ? -across : L, z0, z1), side = s < 0 ? 'l' : 'r';
      c.wall(true, z0, s * L, s < 0 ? -across : beside), c.light(r, [side]);
      if ((i + (s > 0)) % 2) c.study(r), c.lounge(r, ['f', 'b', s < 0 ? 'r' : 'l']);
      else if (i) c.lounge(r, ['f', 'b'], { wide: 3 }), c.fit(r, 'minibar', ['b', 'f', s < 0 ? 'r' : 'l'], 2.6, 0.6, 1.1, { reach: 0.9 });
      else c.gym(r);
      c.picture(r, ['b', 'f'], 1.6), c.plants(r, 2);
    }
    c.bedroom(guest, ['r', 'l', 'b'], { best: true, desk: true }), c.bedroom(other, ['l', 'r', 'b'], { kid: dice(seed, 4) < 0.4, desk: true });
    // The owners: bedroom at the glass, bathroom and dressing room behind it
    const between = left - 3.1;
    c.wall(false, left, -hall, -deck, [{ at: m + 0.9, leaf: -1 }]);
    c.wall(true, m, -L, left, [{ at: -L + 1.5, leaf: -1 }, { at: between + 1.7, leaf: -1 }]);
    c.wall(false, between, -hall, m);
    c.bath(rect(-L, between, -hall, m), true), c.closet(rect(between, left, -hall, m));
    c.bedroom(rect(-L, left, m, -deck), ['l', 'r'], { best: true });
    // The kitchen, open, and a study at the glass
    const k = -deck - 4.4;
    c.wall(true, k, right, L), c.wall(false, right, k, -deck, [{ at: k + 0.95, leaf: 1 }]);
    c.study(rect(right, L, k, -deck));
    const great = rect(left, right, -hall, -deck), cook = rect(right - 1.6, L, -hall, k);
    c.kitchen(cook, ['r', 'b'], true);
    c.clear(-1.1, 1.1, -hall, -hall + 2.4);
    c.lounge({ ...great, z0: -deck - 5.6 }, ['l', 'r'], { wide: 3 });
    c.centre({ ...great, x0: 1 }, 'dining6', 2.2, 2.6, 0.76, { near: [right - 3.4, -hall + 3.4], turn: false });
    c.centre({ ...great, x0: 0 }, 'piano', 2.3, 1.9, 1.1, { near: [right - 2.6, -deck - 3.2], turn: false, ring: 1.15 });
    // A second place to sit, towards the glass
    const sit = c.centre(great, 'rug', 4.8, 4, 0, { near: [(left + right) / 2, -deck - 5.4], turn: false, air: true });
    if (sit) {
      c.put('sofa3', sit.x, sit.z - 1.5, 2.6, 0.95, 0.9, [0, 1]), c.put('coffee', sit.x, sit.z + 0.2, 1.2, 0.7, 0.42, [0, 1]);
      for (const s of [-1, 1]) c.put('armchair', sit.x + s * 1.85, sit.z + 0.2, 0.86, 0.86, 0.9, [-s, 0]);
    }
    c.fit({ ...great, x1: -1.5 }, 'minibar', ['b', 'l'], 2.6, 0.6, 1.1, { reach: 0.9 });
    c.fit(great, 'shelf', ['b', 'l', 'r'], 2, 0.38, 2.1, { reach: 0.6 });
    for (const s of ['r', 'l']) c.fit(great, 'armchair', [s], 0.86, 0.84, 0.9, { reach: 0.7 });
    c.gallery(great, ['b', 'l', 'r']);
    c.picture(great, ['b'], 1.9), c.picture(great, ['l', 'b'], 1.6);
    c.plants(great, 4);
    // Glass from one end to the other, with two doors
    const doors = [(left + right) / 2 - 2.6, (left + right) / 2 + 2.6];
    let u = -L;
    for (const x of [...doors, null]) {
      const to = x === null ? L : x - 1;
      c.put('glass', (u + to) / 2, -deck, to - u, 0.1, 2.9);
      if (x === null) break;
      c.put('leaf', x, -deck, 2, 0.1, 2.9, [0, -1], { air: true, glass: true, hinge: [1, 0], swing: [0, 1] });
      c.clear(x - 1, x + 1, -deck - 1, -deck + 1.2);
      u = x + 1;
    }
    const out = { x0: -L + 0.05, x1: L - 0.05, z0: -deck + 0.06, z1: -0.1 };
    c.put('jacuzzi', -L + 1.4, -0.95, 2.3, 1.6, 0.6);
    for (const x of [-L + 3.9, -L + 5.5]) c.put('deckchair', x, -0.9, 0.72, 1.5, 0.5, [0, -1]);
    c.place(out, 'bistro', 'f', L - 2.2, 1.7, 0.7, 0.75, { reach: 0.72 });
    for (const x of [-L + 2.95, 0, right, L - 0.5]) c.place(out, 'potplant', 'f', x, 0.5, 0.5, 1.2, { reach: 0, where: 'ends' });
  });
  hallway(c, -across + 0.08, beside - 0.08, -D + 2.2, -hall);
}

// Two apartments on each floor, and a landing with the things that all of them share
function flatsFloor(c, W, D, level, seed) {
  const L = W / 2, d = D - landing, way = level ? 0 : 1.25, balcony = level ? 1.6 : 0, first = (level + 1) * 100;
  for (const [i, s] of [-1, 1].entries()) {
    const w = L - way, number = first + i + 1;
    apartment(c, { x: s * (way + w / 2), line: 0, s, out: 1, w, d, number, balcony, style: floor(dice(seed, number) * 60), own: ownFlat(seed, level) === i, ends: [false, true], plan: 'line' });
  }
  if (way) for (const s of [-1, 1]) c.wall(false, s * way, -d, 0);
  else c.wall(false, 0, -d, 0);
  c.ground('stone', { x0: -L, x1: L, z0: -D, z1: -d });
  if (way) c.ground('stone', { x0: -way, x1: way, z0: -d, z1: 0 });
  const r = { x0: -L, x1: L, z0: -D, z1: -d };
  c.clear(-3.9, beside, -D, -d - 1.2);
  c.pane('b', -L + 2.1, 1.9, 0.85, 2.5, r);
  // The laundry of the house on one side, bicycles on the other
  for (let i = 0; i < 3; i++) c.place(r, 'washer', 'l', -D + 0.5 + i * 0.72, 0.66, 0.66, 0.88, { reach: 0.6, dryer: i === 2 });
  c.fit(r, 'hallsofa', ['b'], 1.8, 0.85, 0.85, { reach: 0.6, where: 'low' });
  for (const t of [0.55, 1.2]) c.put('bicycle', L - 0.95, -D + t, 1.7, 0.5, 1, [0, 1]);
  c.fit(r, 'potplant', ['r', 'l'], 0.55, 0.55, 1.4, { reach: 0, where: 'ends' });
  if (!level) c.put('mailboxes', -way + 0.14, -1.9, 0.2, 1.1, 1.9, [1, 0], { air: true });
}
// Which of the two is for sale
export const ownFlat = (seed, level) => (seed + level) % 2;

function townFloor(c, W, D, level, levels, seed) {
  const L = W / 2, F = D - landing, style = floor(dice(seed, 1) * 60), flip = seed % 2 ? 1 : -1, edge = levels > 2 ? beside : across;
  const rect = (x0, x1, z0, z1) => shrink({ x0: min(x0, x1), x1: max(x0, x1), z0, z1 });
  c.within({ own: true, style, x0: -L, x1: L, z0: -D, z1: 0, whole: true }, () => {
    c.ground('wood', { x0: -L, x1: L, z0: -D, z1: 0 });
    // Beside the stairs: a toilet or the laundry, and a corner behind the elevator
    c.wall(false, -across, -D, -F, [{ at: -F - 1, leaf: -1 }]);
    const aside = rect(-L, -across, -D, -F), nook = rect(edge, L, -D, -F);
    c.light(aside, ['l'], true);
    const small = L - edge;
    if (small > 2.1) c.wall(false, edge, -D, -F, [{ at: -F - 1, leaf: 1 }]), c.light(nook, ['r'], true);
    c.clear(-3.9, edge, -D, -D + 3.5), c.clear(-1.3, 1.3, -D, -F);
    if (!level) {
      c.bath(aside), small > 2.1 ? c.laundry(nook) : c.plants(nook, 1, ['r']);
      const way = 1.4, ss = flip, sl = flip > 0 ? 'r' : 'l', sr = flip > 0 ? 'l' : 'r', cut = F > 9 ? min(6.6, F - 3) : F;
      c.clear(-way, way, -F, 0);
      // The living room on one side of the hall, with a study behind it, and the
      // dining room with the kitchen on the other
      const inside = rect(ss * way, ss * L, -cut, 0), work = rect(ss * way, ss * L, -F, -cut), eat = rect(-ss * way, -ss * L, -F, 0);
      c.wall(false, ss * way, -F, 0, [{ at: -cut / 2, w: 2.4 }, ...(cut < F ? [{ at: -cut - 1, leaf: ss }] : [])]);
      c.wall(false, -ss * way, -F, 0, [{ at: -F * 0.45, w: 2.4 }]);
      for (const s of [-1, 1]) c.wall(true, -F, s * way, s * L);
      if (cut < F) c.wall(true, -cut, ss * way, ss * L), c.light(work, [sl]), c.study(work);
      c.light(inside, ['f', sl]), c.light(eat, ['f', sr]);
      c.lounge(inside, ['b', sr, sl], { wide: 2.7 }) || c.lounge(inside, ['b', 'f', sr, sl], { wide: 2.3, chair: false });
      c.fit(inside, 'shelf', [sr, 'b', sl], 1.6, 0.36, 2.1, { reach: 0.6 });
      c.gallery(inside, ['b', sr, sl]), c.picture(inside, [sr, 'b'], 1.5), c.plants(inside, 2);
      c.kitchen({ ...eat, z1: -F * 0.45 }, ['b', sr], true);
      c.dining(eat, [(eat.x0 + eat.x1) / 2, -2.6]);
      c.fit(eat, 'console', [sr, sl, 'f'], 1.4, 0.4, 0.85, { reach: 0.6 }), c.picture(eat, [sl, sr], 1.3), c.plants(eat, 2);
      c.put('console', ss * (way - 0.3), -1, 0.34, 1.1, 0.85, [-ss, 0]);
      return;
    }
    const top = level > 1, f = min(5.4, F * 0.47), b = f + 1.35, gap = 1;
    dice(seed, level) < 0.5 ? c.laundry(aside) : c.closet(aside);
    small > 2.1 ? c.closet(nook) : c.plants(nook, 1, ['r']);
    // Bedrooms at the street, a corridor, and two rooms on each side of the way to the stairs
    const n = W > 17.4 ? 3 : 2, span = W / n, doors = [];
    for (let i = 0; i < n; i++) doors.push({ at: -L + span * (i + 0.5) + (n === 2 ? (i ? -2 : 2) : 0), leaf: 1 });
    c.wall(true, -f, -L, L, doors);
    for (let i = 1; i < n; i++) c.wall(false, -L + span * i, -f, 0);
    const back = [];
    for (const s of [-1, 1]) {
      const split = s * (gap + 2.9);
      c.wall(false, s * gap, -F, -b), c.wall(false, split, -F, -b), c.wall(true, -F, s * gap, s * L);
      c.wall(true, -b, s * gap, s * L, [{ at: s * (gap + 1.45), leaf: -1 }, { at: split + s * 1.2, leaf: -1 }]);
      back.push([rect(s * gap, split, -F, -b), rect(split, s * L, -F, -b), s > 0 ? 'r' : 'l', s]);
    }
    for (let i = 0; i < n; i++) {
      const r = rect(-L + span * i, -L + span * (i + 1), -f, 0), ends = [!i && 'l', i === n - 1 && 'r'].filter(Boolean);
      c.light(r, ['f', ...ends]);
      if (top && i === n - 1) c.gym(r);
      else if (top && !i) c.lounge(r, ['r', 'l', 'b'], { wide: 2.3 }), c.plants(r, 2), c.fit(r, 'shelf', ['b', 'r', 'l'], 1.6, 0.36, 2.1, { reach: 0.6 });
      else c.bedroom(r, i === n - 1 ? ['l', 'r', 'b'] : ['r', 'l', 'b'], { best: !i, kid: i === 1 && n === 3 && dice(seed, 3) < 0.6, desk: i > 0 });
    }
    for (const [wet, other, side, s] of back) {
      c.light(other, [side]);
      s === flip ? c.bath(wet, true) : top ? c.closet(wet) : c.bath(wet);
      s === flip && !(top && dice(seed, 8) < 0.5) ? c.bedroom(other, [side, 'b', side === 'l' ? 'r' : 'l'], { kid: dice(seed, 6) < 0.5, desk: true }) : c.study(other);
    }
    c.picture({ x0: -L, x1: L, z0: -b, z1: -f }, ['l', 'r'], 1);
  });
}

// One floor: a living room with the kitchen at the street, bedrooms at the garden
function houseFloor(c, W, D, seed) {
  const L = W / 2, f = max(5, D * 0.5), flip = seed % 2 ? 1 : -1, style = floor(dice(seed, 1) * 60);
  const rect = (u0, u1, z0, z1) => shrink({ x0: min(flip * u0, flip * u1), x1: max(flip * u0, flip * u1), z0, z1 });
  const near = flip > 0 ? 'l' : 'r', far = flip > 0 ? 'r' : 'l';
  c.within({ own: true, style, x0: -L, x1: L, z0: -D, z1: 0, whole: true }, () => {
    c.ground('wood', { x0: -L, x1: L, z0: -D, z1: 0 });
    c.entrance();
    const extra = W > 12.6, wet = 2.5, rest = W - wet - (extra ? 2.5 : 0), one = -L + rest * 0.53, two = one + wet, three = extra ? two + 2.5 : two;
    const doors = [{ at: one - 0.85, leaf: -1 }, { at: (one + two) / 2, leaf: -1 }, ...(extra ? [{ at: (two + three) / 2, leaf: -1 }] : []), { at: three + 0.85, leaf: -1 }];
    c.wall(true, -f, -L, L, doors.map((o) => ({ ...o, at: flip * o.at })));
    for (const u of new Set([one, two, three])) c.wall(false, flip * u, -D, -f);
    const main = rect(-L, L, -f, 0), first = rect(-L, one, -D, -f), second = rect(three, L, -D, -f), wash = rect(one, two, -D, -f);
    for (const s of [-1, 1]) c.pane('f', s * W * 0.27, min(2.3, W * 0.2), 0.85, 2.5, main);
    c.light(main, ['l', 'r']), c.light(first, ['b', near]), c.light(second, ['b', far]), c.light(wash, ['b'], true);
    c.bedroom(first, [near, far, 'b'], { best: true }), c.bedroom(second, [far, near, 'b'], { kid: dice(seed, 2) < 0.6, desk: dice(seed, 3) < 0.5 });
    c.bath(wash, D - f > 5.6);
    if (extra) { const r = rect(two, three, -D, -f); c.light(r, ['b'], true); dice(seed, 4) < 0.5 ? c.laundry(r) : c.study(r); }
    const sitting = rect(-L, -0.6, -f, 0), cooking = rect(0.6, L, -f, 0);
    c.kitchen(cooking, [far, 'b', near], false) ?? c.kitchen(main, [far, 'b', near, 'f'], false);
    c.lounge(sitting, ['b', 'f', near, far], { wide: 2.2, chair: W > 12 }) || c.lounge(main, [near, 'b', 'f', far], { wide: 2, chair: false }) || c.fit(main, 'sofa3', [near, 'f', 'b'], 2.1, 0.95, 0.9);
    c.dining(cooking, [(cooking.x0 + cooking.x1) / 2, -f / 2]) ?? c.fit(main, 'bistro', ['f', far, 'b'], 1.7, 0.7, 0.75, { reach: 0.7 });
    c.gallery(main, ['b', near, far, 'f']) ?? c.gallery(first, ['l', 'r', 'f', 'b']) ?? c.gallery(second, ['l', 'r', 'f', 'b']);
    c.fit(main, 'shelf', ['b', near, far], 1.1, 0.34, 1.9, { reach: 0.55 }), c.picture(main, ['b', near], 1.2), c.plants(main, 2);
  });
}

// The plan of one floor: { width, depth, items, floors, windows, units, balcony }.
// `units` are the apartments; one that is `whole` is the entire floor. `kind` is
// 'lobby', 'tower', 'penthouse', 'flats', 'town' or 'compact'.
// `office` is a penthouse on top of an office building, as deep as the floors below it.
export function homeFloor(kind, { width, depth, level, levels, seed, office }) {
  const c = sheet();
  const W = ['tower', 'penthouse'].includes(kind) ? min(width, tower.most) : kind === 'lobby' ? min(width, 24) : width;
  const D = office ? depth : ['tower', 'penthouse', 'lobby'].includes(kind) ? tower.depth : kind === 'flats' ? depth + 4.4 : depth;
  if (kind === 'lobby') lobby(c, W, D);
  else if (kind === 'tower') towerFloor(c, W, D, level, seed);
  else if (kind === 'penthouse') penthouse(c, W, D, seed);
  else if (kind === 'flats') flatsFloor(c, W, D, level, seed);
  else if (kind === 'town') townFloor(c, W, D, level, levels, seed);
  else houseFloor(c, W, D, seed);
  // From the front door, or from the landing
  if (kind === 'compact') c.tidy(W, D, 0, -0.9);
  else c.stairs(D), c.tidy(W, D, 0, -D + 3.1), c.items.pop();
  return { home: kind, width: W, depth: D, items: c.items, floors: c.floors, windows: c.windows, units: c.units, balcony: kind === 'penthouse' ? 2.6 : kind === 'tower' ? tower.balcony : kind === 'flats' && level ? 1.6 : 0 };
}
// The apartment around a point of a floor, in its own coordinates
export const unitAt = (units, x, z) => units?.find((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
