// What building-parking.js plans: the drives and ramps of the large buildings, the
// garage below each of them, and the covered places in front of the small ones. The
// inside of a garage is only built for whoever comes close to it.
import * as T from 'three';
import { aisle, bay, carports, drives, port } from './building-parking.js';
import { headroom, pits, ramp } from './garage-pits.js';
import { hotelKit } from './resort-view.js';
import { height } from './world.js';

const { PI, abs, ceil, hypot, max, min, round } = Math;
const near = 75, far = 330; // metres: the inside, and the ramps and roofs

// Cuts the ramps out of the grid of the terrain. Every triangle that touches one is
// replaced by what is left of it outside, on the same plane.
export function openGround(geometry, holes) {
  const { position } = geometry.attributes, names = Object.keys(geometry.attributes), index = geometry.index.array, kept = [], more = names.map(() => []);
  const cell = 40, cells = new Map(), key = (x, z) => Math.floor(x / cell) * 4096 + Math.floor(z / cell);
  const rects = holes.map((o) => [o.x - o.w / 2, o.x + o.w / 2, o.z - o.d / 2, o.z + o.d / 2]);
  for (const r of rects)
    for (let x = Math.floor(r[0] / cell) * cell; x <= r[1]; x += cell)
      for (let z = Math.floor(r[2] / cell) * cell; z <= r[3]; z += cell) cells.set(key(x, z), [...(cells.get(key(x, z)) ?? []), r]);
  let count = position.count;
  // A corner is a list of weights of the three corners of its triangle.
  const clip = (poly, side) => {
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], a = side(p), b = side(q);
      if (a >= 0) out.push(p);
      if (a * b < 0) out.push(p.map((v, k) => v + ((q[k] - v) * a) / (a - b)));
    });
    return out;
  };
  const area = (p) => p.reduce((sum, a, i) => { const b = p[(i + 1) % p.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0);
  for (let i = 0; i < index.length; i += 3) {
    const t = [index[i], index[i + 1], index[i + 2]], xs = t.map((k) => position.getX(k)), zs = t.map((k) => position.getZ(k));
    const x0 = min(...xs), x1 = max(...xs), z0 = min(...zs), z1 = max(...zs), found = new Set();
    if (max(abs(x0), abs(z0)) < 1700) for (let x = Math.floor(x0 / cell); x <= Math.floor(x1 / cell); x++) for (let z = Math.floor(z0 / cell); z <= Math.floor(z1 / cell); z++) for (const r of cells.get(x * 4096 + z) ?? []) if (r[0] < x1 && r[1] > x0 && r[2] < z1 && r[3] > z0) found.add(r);
    if (!found.size) {
      kept.push(...t);
      continue;
    }
    // x, z and the three weights
    let pieces = [t.map((_, k) => [xs[k], zs[k], +(k === 0), +(k === 1), +(k === 2)])];
    for (const [a, b, c, d] of found)
      pieces = pieces.flatMap((p) => {
        const middle = clip(clip(p, (q) => q[0] - a), (q) => b - q[0]);
        return [clip(p, (q) => a - q[0]), clip(p, (q) => q[0] - b), clip(middle, (q) => c - q[1]), clip(middle, (q) => q[1] - d)].filter((o) => o.length > 2 && abs(area(o)) > 1e-4);
      });
    for (const p of pieces) {
      const first = count;
      for (const q of p) {
        names.forEach((name, n) => {
          const o = geometry.attributes[name];
          for (let c = 0; c < o.itemSize; c++) more[n].push(q[2] * o.getComponent(t[0], c) + q[3] * o.getComponent(t[1], c) + q[4] * o.getComponent(t[2], c));
        });
        count++;
      }
      for (let k = 2; k < p.length; k++) kept.push(first, first + k - 1, first + k);
    }
  }
  names.forEach((name, n) => {
    const o = geometry.attributes[name], all = new Float32Array(o.array.length + more[n].length);
    all.set(o.array);
    all.set(more[n], o.array.length);
    geometry.setAttribute(name, new T.BufferAttribute(all, o.itemSize));
  });
  geometry.setIndex(kept);
}

export function buildingParkingView({ scene, add, flush, canvas, white, entries, lamps }) {
  for (const o of [...drives, ...carports, ...pits.map((p) => p.open), ...pits.flatMap((p) => p.bed ?? [])]) entries.push(o);
  const lamp = { value: 0.62 }, indoors = hotelKit.softLight(lamp);
  const grain = (base, n, seed, more) => {
    const map = canvas(256, 256, (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < n; i++) {
        const k = (i * 7919 + seed) % 65536;
        c.fillStyle = i % 2 ? '#ffffff12' : '#00000014';
        c.fillRect(k % 256, k >> 8, 2 + (i % 4), 2);
      }
      more?.(c);
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  };
  const metres = (map, n) => (map.repeat.set(1 / n, 1 / n), map);
  const paving = new T.MeshStandardMaterial({ roughness: 0.94, map: metres(grain('#77797a', 1400, 5, (c) => {
    c.fillStyle = '#0000002a';
    c.fillRect(0, 0, 256, 2), c.fillRect(0, 0, 2, 256);
  }), 2.6) });
  // Grooves across the slope, for the tyres
  const grooved = (turned) => new T.MeshStandardMaterial({ roughness: 0.95, map: metres(grain('#8b8c89', 900, 9, (c) => {
    c.fillStyle = '#00000038';
    for (let i = 0; i < 8; i++) turned ? c.fillRect(i * 32, 0, 5, 256) : c.fillRect(0, i * 32, 256, 5);
  }), 2) });
  const slopes = [grooved(false), grooved(true)];
  const screed = indoors({ roughness: 0.55, map: metres(grain('#8f9294', 1600, 21), 4) });
  const plaster = indoors({ roughness: 0.95 }), paint = indoors({ roughness: 0.7 }), roof = indoors({ roughness: 1 }, 1.25);
  const cement = new T.MeshStandardMaterial({ color: 0xb4b3ad, roughness: 0.92 }), steel = new T.MeshStandardMaterial({ color: 0x39434a, roughness: 0.55, metalness: 0.4 });
  const lit = new T.MeshBasicMaterial({ color: 0xfff6e2 });
  const tinted = new Map();
  const tone = (base, color) => {
    const key = base.id + ':' + color;
    if (!tinted.has(key)) {
      const m = base.clone();
      m.onBeforeCompile = base.onBeforeCompile;
      m.color = new T.Color(color);
      tinted.set(key, m);
    }
    return tinted.get(key);
  };

  // Follows the ground, in the texture's metres
  function carpet(list, material, rise) {
    const at = [], uv = [], index = [];
    for (const { x, z, w, d } of list) {
      const m = max(1, ceil(w / 1.2)), n = max(1, ceil(d / 1.2)), first = at.length / 3;
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= m; i++) {
          const X = x + w * (i / m - 0.5), Z = z + d * (j / n - 0.5);
          // Just inside, where the height is that of the ramp
          at.push(X, height(x + (X - x) * 0.999, z + (Z - z) * 0.999) + rise, Z), uv.push(X, Z);
        }
      const p = (i, j) => first + j * (m + 1) + i;
      for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) index.push(p(i, j), p(i, j + 1), p(i + 1, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1));
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(at, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const o = new T.Mesh(geo, material);
    o.receiveShadow = true;
    return o;
  }

  // ------------------------------------------------------------------ Signs
  const plate = (w, h, draw) => {
    const map = canvas(w, h, draw);
    map.anisotropy = 4;
    return new T.MeshBasicMaterial({ map });
  };
  const word = (c, text, x, y, size, color = '#ffffff') => {
    c.font = `900 ${size}px system-ui, sans-serif`, c.textAlign = 'center', c.textBaseline = 'middle', c.fillStyle = color, c.fillText(text, x, y);
  };
  const parkingSign = plate(128, 128, (c) => { c.fillStyle = '#ffffff', c.fillRect(0, 0, 128, 128), c.fillStyle = '#1457a8', c.fillRect(6, 6, 116, 116), word(c, 'P', 64, 69, 100); });
  const heightSign = plate(512, 64, (c) => {
    c.fillStyle = '#f2c230', c.fillRect(0, 0, 512, 64), c.fillStyle = '#1d2022';
    for (let i = -1; i < 12; i++) for (const s of [0, 1]) c.beginPath(), c.moveTo(s * 340 + i * 40, 64), c.lineTo(s * 340 + i * 40 + 20, 64), c.lineTo(s * 340 + i * 40 + 44, 0), c.lineTo(s * 340 + i * 40 + 24, 0), c.fill();
    c.fillStyle = '#f2c230', c.fillRect(160, 0, 192, 64), word(c, '2.6 m', 256, 35, 50, '#1d2022');
  });
  const arrow = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: 0xd9d9d4, map: canvas(64, 128, (c) => {
    c.clearRect(0, 0, 64, 128), c.fillStyle = '#ffffff', c.fillRect(25, 50, 14, 74), c.beginPath(), c.moveTo(32, 4), c.lineTo(58, 54), c.lineTo(6, 54), c.fill();
  }) });
  const wide = new T.PlaneGeometry(), flat = new T.PlaneGeometry().rotateX(-PI / 2);
  const panel = (root, geo, material, x, y, z, w, h, turn) => {
    const o = new T.Mesh(geo, material);
    o.position.set(x, y, z), o.rotation.y = turn, geo === flat ? o.scale.set(w, 1, h) : o.scale.set(w, h, 1);
    root.add(o);
  };

  // ------------------------------------------------- Ramps, drives and carports
  const regions = new Map();
  const region = (o) => {
    const k = round(o.x / 300) + ',' + round(o.z / 300);
    if (!regions.has(k)) {
      const r = { root: new T.Group(), pits: [], ports: [], x: round(o.x / 300) * 300, z: round(o.z / 300) * 300 };
      scene.add(r.root);
      regions.set(k, r);
    }
    return regions.get(k);
  };
  for (const p of pits) region(p.b).pits.push(p);
  for (const c of carports) region(c.b).ports.push(c);
  const put = (m, o, low, high, kind) => add(m, o.x, (low + high) / 2, o.z, o.w, high - low, o.d, undefined, 0, kind);
  function outside(r, p) {
    for (const [i, o] of p.rails.entries()) {
      // Beside the way in, the walls of the room have the same edge: a little shorter here,
      // or the two faces would flicker.
      const less = i === 1 || i === 3 ? 0.06 : 0;
      put(cement, p.tx ? { ...o, w: o.w - less } : { ...o, d: o.d - less }, o.y - 0.1, o.y + o.h - 0.07);
      put(steel, { ...o, w: o.w + 0.06, d: o.d + 0.06 }, o.y + o.h - 0.07, o.y + o.h);
    }
    const lintel = p.rails.at(-1), lawn = lintel.y + lintel.h - ramp.rail;
    if (p.bed) put(cement, p.bed, p.floor + headroom + 0.1, lawn + 0.35), put(0x4b6b35, { ...p.bed, w: p.bed.w - 0.5, d: p.bed.d - 0.5 }, lawn + 0.3, lawn + 0.8);
    // The edge above the way in, and a sign at the top of the ramp for whoever arrives
    const turn = Math.atan2(p.nx, p.nz), edge = p.box(p.out + ramp.wall + 0.045, p.out + ramp.wall + 0.045, p.middle, p.middle);
    panel(r.root, wide, heightSign, edge.x, lintel.y + 0.16, edge.z, 5.2, 0.5, turn);
    const post = p.box(p.out + ramp.w + 1.5 * ramp.wall, p.out + ramp.w + 1.5 * ramp.wall, p.from + 0.3, p.from + 0.3), rail = p.rails[0], top = rail.y + rail.h;
    add(steel, post.x, top + 0.5, post.z, 0.08, 1, 0.08);
    add(steel, post.x, top + 1.35, post.z, 0.82, 0.82, 0.05, undefined, Math.atan2(-p.tx, -p.tz));
    panel(r.root, wide, parkingSign, post.x - p.tx * 0.035, top + 1.35, post.z - p.tz * 0.035, 0.76, 0.76, Math.atan2(-p.tx, -p.tz));
  }
  function carport(c) {
    const tones = [0xe9e4d8, 0x46535a, 0x8a5f3c, 0xcfd4d2], color = tones[c.b.style % 4];
    for (const o of c.posts) put(steel, o, height(o.x, o.z) - 0.3, c.top);
    add(color, c.x, c.top + 0.08, c.z, c.w + 0.5, 0.16, c.d + 0.5);
    add(steel, c.x, c.top + 0.18, c.z, c.w + 0.56, 0.05, c.d + 0.56);
    add(white, c.x, c.top - 0.03, c.z, 1.3, 0.06, 0.2, undefined, 0, 'flat');
    for (const s of [-1, 0, 1]) add(0xf0eee4, c.x + s * (c.w / 2 - 0.22), height(c.x + s * (c.w / 2 - 0.22), c.z) + 0.05, c.z, 0.1, 0.02, c.d - 0.3, undefined, 0, 'flat');
    for (const o of c.bays) add(cement, o.x, height(o.x, c.z) + 0.1, c.z - c.facing * (port.d / 2 - 0.35), 1.7, 0.13, 0.18);
  }
  for (const r of regions.values()) {
    for (const p of r.pits) outside(r, p);
    for (const c of r.ports) carport(c);
    flush(r.root);
    for (const [turned, material] of [[false, slopes[0]], [true, slopes[1]]]) {
      const list = r.pits.filter((p) => !!p.tx === turned).map((p) => p.open);
      if (list.length) r.root.add(carpet(list, material, 0.02));
    }
    const ways = [...r.pits.map((p) => p.drive), ...new Set(r.ports.flatMap((c) => c.drives))];
    r.root.add(carpet(ways, paving, 0.04), ...(r.ports.length ? [carpet(r.ports, paving, 0.035)] : []));
  }

  // ------------------------------------------------------------- Below the house
  const accents = [0x2f7f79, 0xc9772f, 0x3f6fa8, 0x8f4a5c, 0x6f8a3a];
  function inside(p) {
    const root = new T.Group(), { box, floor: y, middle, back, deep, out, nx, nz, tx, tz } = p, top = y + headroom;
    const color = accents[pits.indexOf(p) % accents.length], first = deep - 1.1, span = p.hall, way = p.gate;
    const block = (m, n0, n1, t0, t1, low, high, kind) => put(m, box(n0, n1, t0, t1), y + low, y + high, kind);
    block(screed, back, out + 0.1, middle - aisle / 2 - bay.d, middle + aisle / 2 + bay.d, -0.1, 0.01, 'flat');
    put(roof, span, top - 0.03, top + 0.22), put(roof, way, top - 0.03, top + 0.22);
    for (const o of p.walls) {
      if (o.pillar) {
        put(plaster, o, y, top);
        put(tone(paint, color), { ...o, w: o.w + 0.03, d: o.d + 0.03 }, y + 0.25, y + 1.15);
        put(tone(paint, 0xe9bd2c), { ...o, w: o.w + 0.03, d: o.d + 0.03 }, y, y + 0.25);
      } else {
        put(tone(plaster, 0xe4e2da), o, y - 0.1, top);
        put(tone(paint, color), { ...o, w: o.w + 0.03, d: o.d + 0.03 }, y + 0.9, y + 1.15);
      }
    }
    // White lines, a stop for the wheels and beams across the ceiling
    const count = p.bays.length / 2, start = back + 0.5, line = tone(paint, 0xf1f0e8);
    for (const s of [-1, 1]) {
      const a = middle + s * (aisle / 2), b = a + s * (bay.d - 0.2);
      for (let i = 0; i <= count; i++) block(line, start + i * bay.w - 0.05, start + i * bay.w + 0.05, min(a, b), max(a, b), 0.012, 0.018, 'flat');
      for (let i = 0; i < count; i++) block(tone(paint, 0x33383b), start + i * bay.w + 0.5, start + (i + 1) * bay.w - 0.5, b - s * 0.5, b - s * 0.32, 0, 0.12);
    }
    for (let i = 3; i < count; i += 3) block(tone(plaster, 0xd2d0c8), start + i * bay.w - 0.18, start + i * bay.w + 0.18, middle - aisle / 2 - bay.d, middle + aisle / 2 + bay.d, headroom - 0.2, headroom - 0.02);
    // Lights over the aisle and the cars, and a pipe along the wall
    for (let n = back + 2.4; n < first; n += 5.4) {
      block(lit, n - 0.75, n + 0.75, middle - 0.09, middle + 0.09, headroom - 0.1, headroom - 0.04, 'flat');
      // The light itself is lower than the lamp, or it would burn a spot into the ceiling.
      const at = box(n, n, middle, middle);
      lamps.register(at.x, y + headroom - 0.9, at.z, undefined, 9);
      for (const s of [-1, 1]) block(lit, n - 0.3, n + 0.3, middle + s * 6.2 - 0.07, middle + s * 6.2 + 0.07, headroom - 0.1, headroom - 0.04, 'flat');
    }
    block(tone(paint, 0xb5382c), back, first, middle + 4.3, middle + 4.42, headroom - 0.34, headroom - 0.22);
    // The door to the elevator, between two lamps
    const turn = Math.atan2(nx, nz), d = (n, t = middle) => box(n, n, t, t), skin = back + 0.15;
    block(steel, skin, skin + 0.05, middle - 0.72, middle + 0.72, 0, 2.25), block(tone(paint, color), skin + 0.05, skin + 0.09, middle - 0.58, middle + 0.58, 0.02, 2.14);
    block(steel, skin + 0.09, skin + 0.15, middle + 0.36, middle + 0.42, 0.95, 1.2), block(lit, skin, skin + 0.12, middle - 0.5, middle + 0.5, 2.36, 2.46);
    const sign = d(skin + 0.04, middle - 1.25);
    flush(root);
    panel(root, wide, parkingSign, sign.x, y + 1.75, sign.z, 0.5, 0.5, turn);
    for (const [n, s] of [[first - 5, 1], [(back + first) / 2 - 1, 1], [first - 5, -1], [(back + first) / 2 - 1, -1]]) {
      // In on one side and out on the other, as in the streets
      const q = box(n, n, middle - s * 1.7 * (tx * nz - tz * nx), middle - s * 1.7 * (tx * nz - tz * nx));
      panel(root, flat, arrow, q.x, y + 0.025, q.z, 0.7, 1.7, Math.atan2(s * nx, s * nz));
    }
    scene.add(root);
    return root;
  }
  const rooms = new Map();
  return {
    update({ x, z }, night) {
      lamp.value = 0.5 + 0.16 * night;
      for (const r of regions.values()) r.root.visible = hypot(r.x - x, r.z - z) < far + 212;
      for (const p of pits) {
        const close = hypot(p.site.x - x, p.site.z - z) < near;
        if (close && !rooms.has(p)) rooms.set(p, inside(p));
        if (rooms.has(p)) rooms.get(p).visible = close;
      }
    },
  };
}
