// What car-lots.js, garage-plan.js and home-parking.js measure: the garages of
// the rich houses with a door that folds up under the roof, the paved places and
// drives of the residents, the two shops for used cars with a price beside every
// car, and the corner of each scrapyard where burnt cars are rebuilt.
import * as T from 'three';
import { pavilion, rebuildBays, usedLots, usedWalls, yardSize } from './car-lots.js';
import { display } from './car-market.js';
import { ceiling, garages, gate, inner, size, skin, slab } from './garage-plan.js';
import { pads } from './home-parking.js';
import { tones } from './manor-view.js';
import { stucco } from './relief.js';
import { height, yards } from './world.js';

const { PI, abs, ceil, cos, hypot, max, min, round, sin } = Math;
const leaves = 5, leaf = gate.h / leaves, opens = 8.5; // metres before the door
const doorColors = [0xf1eee6, 0x7b5a40, 0x5d666b, 0xd9d2c0, 0x3f4a50];

export function carLotsView({ scene, add, flush, label, canvas, white, asphalt, cylinder, entries, names }) {
  // ---------------------------------------------------------------- Paving
  // Follows the ground, with a skirt all around. Metres are the texture's units.
  const tile = (metres, draw) => {
    const map = canvas(256, 256, draw);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(1 / metres, 1 / metres);
    return new T.MeshStandardMaterial({ map, roughness: 0.93 });
  };
  const speckle = (c, tone, n, seed) => {
    c.fillStyle = tone;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < n; i++) {
      const k = (i * 7919 + seed) % 65536;
      c.fillStyle = i % 2 ? '#ffffff14' : '#00000016';
      c.fillRect(k % 256, k >> 8, 2 + (i % 3), 2);
    }
  };
  const floor = tile(3, (c) => {
    speckle(c, '#a9a8a2', 1500, 11);
    c.fillStyle = '#0000002e';
    c.fillRect(0, 0, 256, 2), c.fillRect(0, 0, 2, 256);
  });
  const pavers = tile(1.6, (c) => {
    speckle(c, '#7d766b', 300, 3);
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 4; i++) {
        const tint = ['#b7a88f', '#a99a83', '#c0b199', '#ad9c82'][(i * 5 + j * 3 + 8) % 4];
        c.fillStyle = tint;
        c.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28);
      }
  });
  function carpet(list, material, rise) {
    const at = [], uv = [], index = [];
    for (const { x, z, w, d } of list) {
      const m = max(1, ceil(w / 1.1)), n = max(1, ceil(d / 1.1)), first = at.length / 3;
      const put = (X, Z, y) => (at.push(X, y, Z), uv.push(X, Z), at.length / 3 - 1);
      for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) put(x + w * (i / m - 0.5), z + d * (j / n - 0.5), height(x + w * (i / m - 0.5), z + d * (j / n - 0.5)) + rise);
      const p = (i, j) => first + j * (m + 1) + i;
      for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) index.push(p(i, j), p(i, j + 1), p(i + 1, j), p(i + 1, j), p(i, j + 1), p(i + 1, j + 1));
      const edge = [...Array(m).keys()].map((i) => p(i, 0)).concat([...Array(n).keys()].map((j) => p(m, j)), [...Array(m).keys()].map((i) => p(m - i, n)), [...Array(n).keys()].map((j) => p(0, n - j)));
      const low = edge.map((k) => put(at[k * 3], at[k * 3 + 2], at[k * 3 + 1] - 0.4));
      edge.forEach((k, i) => {
        const next = (i + 1) % edge.length;
        index.push(k, edge[next], low[i], edge[next], low[next], low[i]);
      });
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

  // --------------------------------------------------------------- Garages
  const steel = 0x2d3436, trim = 0xece7da, timber = 0x8a5f3c, glow = new T.MeshBasicMaterial({ color: 0xffe9bd });
  // North and south of the city, each one hidden while it is far away
  const regions = [];
  const region = (o) => {
    const key = round(o.x / 700) + ',' + round(o.z / 700);
    let r = regions.find((q) => q.key === key);
    if (!r) {
      r = { key, root: new T.Group(), garages: [], pads: [], x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
      scene.add(r.root);
      regions.push(r);
    }
    (r.x0 = min(r.x0, o.x - 20)), (r.x1 = max(r.x1, o.x + 20)), (r.z0 = min(r.z0, o.z - 40)), (r.z1 = max(r.z1, o.z + 40));
    return r;
  };
  for (const g of garages) region(g).garages.push(g), entries.push(g, g.drive);
  for (const p of pads) region(p).pads.push(p), entries.push(p, p.drive);
  function garage(g) {
    const { x, z, facing: f, low, high, top, front, b } = g, wall = stucco(tones[b.style]);
    for (const o of g.walls) add(wall, o.x, (o.y + top - slab) / 2, o.z, o.w, top - slab - o.y, o.d);
    // Above the gate, and its frame
    const gateTop = sill(g) + gate.h;
    add(wall, x, (gateTop + top - slab) / 2, front - (f * skin) / 2, gate.w + 0.02, top - slab - gateTop, skin);
    add(trim, x, gateTop + 0.05, front + f * 0.03, gate.w + 0.3, 0.12, 0.08);
    for (const s of [-1, 1]) add(trim, x + s * (gate.w / 2 + 0.07), (low + gateTop) / 2, front + f * 0.03, 0.14, gateTop - low, 0.08);
    // A flat roof with a wide edge, like that of the house
    add(trim, x, top - slab / 2, z + f * 0.25, size.w + 0.6, slab, size.d + 1.1);
    add(timber, x, top - slab - 0.015, front + f * 0.4, size.w + 0.5, 0.03, 0.76);
    add(0x9b9d98, x, top + 0.008, z + f * 0.25, size.w + 0.2, 0.016, size.d + 0.7, undefined, 0, 'flat');
    // Lamps outside and one below the ceiling, which is also the light there
    for (const s of [-1, 1]) add(steel, x + s * (gate.w / 2 + 0.5), gateTop - 0.35, front + f * 0.09, 0.14, 0.32, 0.14), add(glow, x + s * (gate.w / 2 + 0.5), gateTop - 0.35, front + f * 0.1, 0.08, 0.22, 0.14);
    add(white, x, high + ceiling - 0.07, z + f * 1.4, 1.5, 0.07, 0.24, undefined, 0, 'flat');
    // A long shelf at the back with what is in every garage
    const back = z - f * (inner.d / 2 - 0.17), shelf = high + 1.62;
    add(timber, x, shelf, back, inner.w - 1, 0.05, 0.32);
    add(timber, x, shelf + 0.52, back, inner.w - 1, 0.05, 0.32);
    [0xb5452e, 0x3d6f8e, 0x8d8f86, 0xd0a23a, 0x4d6b4a, 0x6b4f7a].forEach((color, i) => {
      const u = -2.4 + i * 0.94, w = 0.34 + ((i * 3 + b.style) % 3) * 0.12, h = 0.2 + ((i + b.style) % 4) * 0.06;
      add(color, x + u, shelf + 0.03 + h / 2, back, w, h, 0.24);
      if (i % 2) add(color, x + u - 0.3, shelf + 0.65, back, 0.2, 0.22, 0.2, cylinder);
    });
    // Tyres in the corner and a ladder on the wall
    for (let i = 0; i < 3; i++) add(0x1d1f20, x - 3, height(x - 3, back) + 0.15 + i * 0.22, back + f * 0.2, 0.62, 0.2, 0.62, cylinder);
    for (const v of [-0.18, 0.18]) add(0xc6cbcd, x + inner.w / 2 - 0.05, high + 1.35 + v, z, 0.05, 0.05, 3);
    for (let i = 0; i < 9; i++) add(0xc6cbcd, x + inner.w / 2 - 0.05, high + 1.35, z - 1.35 + i * 0.34, 0.04, 0.36, 0.04);
  }
  const sill = (g) => g.sill ?? (g.sill = height(g.x, g.front));
  for (const r of regions) {
    r.garages.forEach(garage);
    flush(r.root);
    const plain = carpet(r.garages.map((g) => ({ x: g.x, z: g.z, w: size.w - 0.1, d: size.d })), floor, 0.045);
    r.root.add(plain, carpet([...r.garages.map((g) => g.drive), ...r.pads.flatMap((p) => [p, p.drive])], pavers, 0.04));
  }
  // The doors: leaves that run up and then back below the ceiling
  const panel = canvas(256, 64, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#0000001f', c.fillRect(6 + i * 63, 9, 55, 46);
      c.fillStyle = '#ffffff', c.fillRect(9 + i * 63, 13, 49, 40);
      c.fillStyle = '#0000000d', c.fillRect(11 + i * 63, 15, 45, 36);
    }
    c.fillStyle = '#00000059', c.fillRect(0, 0, 256, 2);
  });
  const doorGeo = new T.BoxGeometry(gate.w, leaf - 0.012, 0.06);
  const doors = new T.InstancedMesh(doorGeo, new T.MeshStandardMaterial({ map: panel, roughness: 0.6, metalness: 0.1 }), garages.length * leaves);
  doors.castShadow = doors.receiveShadow = true;
  const m = new T.Matrix4(), q = new T.Quaternion(), at = new T.Vector3(), one = new T.Vector3(1, 1, 1), axis = new T.Vector3(1, 0, 0), color = new T.Color();
  const opened = new Float32Array(garages.length);
  function hang(i) {
    const g = garages[i], t = opened[i] ** 2 * (3 - 2 * opened[i]), base = sill(g), inside = g.front - g.facing * (skin + 0.05);
    for (let k = 0; k < leaves; k++) {
      const s = (k + 0.5) * leaf + t * (gate.h - 0.12), over = min(1, max(0, (s - gate.h + leaf / 2) / leaf));
      // Around the bend each leaf tilts, further on it lies flat.
      at.set(g.x, base + min(s, gate.h + 0.12 + 0.05 * over), inside - g.facing * max(0, s - gate.h));
      q.setFromAxisAngle(axis, (-g.facing * over * PI) / 2);
      doors.setMatrixAt(i * leaves + k, m.compose(at, q, one));
    }
  }
  garages.forEach((g, i) => {
    hang(i);
    for (let k = 0; k < leaves; k++) doors.setColorAt(i * leaves + k, color.setHex(doorColors[(g.b.style + (i % 3)) % doorColors.length]));
  });
  doors.computeBoundingSphere();
  scene.add(doors);

  // ------------------------------------------------------------ Used cars
  const signs = [];
  const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
  const ink = 0x1d2b30;
  const shops = usedLots.map((l) => {
    const root = new T.Group(), { y, toStreet: f, office: o } = l, yaw = f > 0 ? 0 : PI;
    scene.add(root);
    const box = (c, u, h, v, w, t, d, geo, kind) => {
      const p = l.at(u, v);
      return add(c, p.x, y + h, p.z, w, t, d, geo, 0, kind);
    };
    const text = (words, u, h, v, w, t, bg, fg, turn = 0) => {
      const p = l.at(u, v);
      return label(root, words, p.x, y + h, p.z, w, t, bg, fg, yaw + turn);
    };
    const { w: W, d: D } = yardSize, front = D / 2;
    // Paved up to the street, with a line of the shop's colour around it
    add(asphalt, l.x, y - 0.22, l.z, W, 0.44, D, undefined, 0, 'flat');
    root.add(carpet([l.way], pavers, 0.03));
    for (const s of [-1, 1]) box(l.color, s * (W / 2 - 0.12), 0.05, 0, 0.24, 0.14, D), box(l.color, s * (W / 4 + 1.9), 0.012, front - 0.35, W / 2 - 3.8, 0.02, 0.2, undefined, 'flat');
    box(l.color, 0, 0.05, 0.12 - front, W, 0.14, 0.24);
    // Lines between the places: they all look at the street.
    for (const b of l.bays) for (const s of [-1, 1]) add(0xf2eedf, b.x + s * 1.6, y + 0.012, b.z, 0.1, 0.02, 5.6, undefined, 0, 'flat');
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) add(0xf2eedf, l.x + s * 0.45, y + 0.012, l.z + f * (front - 5 - i * 2.4), 1.2, 0.02, 0.2, undefined, s * f * 0.7, 'flat');

    // The office: open to the yard, a counter below a wide roof
    const { w, d, h, wall } = pavilion, v0 = 4.4 - front, walls = usedWalls(l);
    for (const q of walls.slice(0, 3)) add(q === walls[0] ? 0x33454c : 0xe9e4d6, q.x, y + h / 2, q.z, q.w, h, q.d);
    box(0x9a938a, 0, 0.02, v0, w - 0.1, 0.05, d, undefined, 'flat');
    box(ink, 0, h + 0.17, v0 + 0.5, w + 1.6, 0.34, d + 2);
    box(l.color, 0, h + 0.17, v0 + d / 2 + 1.52, w + 1.7, 0.5, 0.1);
    for (const s of [-1, 1]) box(ink, s * (w / 2 + 0.5), h / 2, v0 + d / 2 + 1.2, 0.14, h, 0.14);
    text(l.sign, 0, h + 1, v0 + d / 2 + 1.42, 8, 1.2, css(ink), css(l.color));
    for (const s of [-1, 1]) box(ink, s * 3.2, h + 0.6, v0 + d / 2 + 1.36, 0.1, 0.8, 0.08);
    box(white, 0, h - 0.08, v0 + 0.8, 4, 0.08, 0.3, undefined, 'flat');
    box(0x7c5636, 0, 0.52, v0 + 1.5, 4.4, 1.04, 0.7);
    box(l.color, 0, 0.5, v0 + 1.86, 4.42, 0.12, 0.04);
    box(0xd8cbb2, 0, 1.08, v0 + 1.5, 4.6, 0.08, 0.9);
    // Papers, a screen and the board with the keys
    box(0x20282b, -1.1, 1.36, v0 + 1.42, 0.62, 0.4, 0.05), box(0x20282b, -1.1, 1.15, v0 + 1.42, 0.12, 0.1, 0.12);
    box(0xf4f1e6, 0.6, 1.13, v0 + 1.6, 0.3, 0.02, 0.42), box(0xe2573d, 1.6, 1.2, v0 + 1.45, 0.14, 0.16, 0.14, cylinder);
    box(0x6d4b2f, -2.2, 1.75, v0 - d / 2 + 0.26, 2.2, 1.2, 0.08);
    for (let i = 0; i < 24; i++) box([0xd9b13b, 0xc9ced0, 0xc0392b][i % 3], -3.05 + (i % 8) * 0.245, 2.1 - ((i / 8) | 0) * 0.36, v0 - d / 2 + 0.32, 0.05, 0.16, 0.03);
    box(0x4d6b4a, 3.6, 0.7, v0 - d / 2 + 0.8, 0.7, 0.9, 0.7), box(0x8b5a3a, 3.6, 0.2, v0 - d / 2 + 0.8, 0.45, 0.4, 0.45, cylinder);
    for (const s of [-1, 1]) box(l.color, s * 3.4, 0.45, v0 + 0.4, 0.6, 0.08, 0.6), box(steel, s * 3.4, 0.22, v0 + 0.4, 0.08, 0.44, 0.08), box(l.color, s * 3.66, 0.78, v0 + 0.4, 0.08, 0.6, 0.6);

    // A gate of steel with the name, and pennants to both corners
    const v1 = front - 0.4, high = 5.6;
    for (const s of [-1, 1]) box(ink, s * l.post, high / 2, v1, 0.26, high, 0.26);
    box(l.color, 0, high - 0.1, v1, l.post * 2 + 0.5, 0.22, 0.3);
    box(ink, 0, 4.95, v1, l.post * 2 - 0.2, 1.02, 0.14);
    text(l.sign, 0, 4.95, v1 + 0.08, 7, 0.96, css(ink), css(l.color)), text(l.sign, 0, 4.95, v1 - 0.08, 7, 0.96, css(ink), css(l.color), PI);
    box(white, 0, 4.38, v1, 3, 0.08, 0.2, undefined, 'flat');
    signs.push(names.usedCars.map((name) => text(name.toUpperCase(), 0, h - 0.42, v0 - d / 2 + 0.3, 4.4, 0.62, css(l.color), css(ink))));
    signs.push(names.usedCars.map((name) => text(name.toUpperCase(), 0, 6.1, v1 + 0.04, 5.2, 0.74, css(l.color), css(ink))));
    signs.push(names.usedCars.map((name) => text(name.toUpperCase(), 0, 6.1, v1 - 0.04, 5.2, 0.74, css(l.color), css(ink), PI)));
    const flags = [];
    for (const s of [-1, 1]) {
      const end = s * (W / 2 - 0.3);
      box(steel, end, 2.3, v1, 0.09, 4.6, 0.09);
      const n = 22, u0 = s * l.post, long = end - u0;
      const sag = (t) => high - 0.15 + (4.5 - high + 0.15) * t - 1.1 * sin(PI * t);
      for (let i = 0; i < n; i++) {
        const t = i / n, t1 = (i + 1) / n, p = l.at(u0 + long * t, v1), r = l.at(u0 + long * t1, v1), k = l.at(u0 + long * (t + t1) / 2, v1);
        flags.push([p.x, y + sag(t), p.z, r.x, y + sag(t1), r.z, k.x, y + sag((t + t1) / 2) - 0.46, k.z, [l.color, 0xf4f1e6, 0xc8442f][i % 3]]);
      }
    }
    const cloth = new T.BufferGeometry(), tint = new T.Color();
    cloth.setAttribute('position', new T.Float32BufferAttribute(flags.flatMap((q) => q.slice(0, 9)), 3));
    cloth.setAttribute('color', new T.Float32BufferAttribute(flags.flatMap((q) => (tint.setHex(q[9]), [1, 2, 3].flatMap(() => [tint.r, tint.g, tint.b]))), 3));
    cloth.computeVertexNormals();
    root.add(new T.Mesh(cloth, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9 })));
    flush(root);

    // One picture with the prices of all places, four by four
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.canvas.width = 1024, ctx.canvas.height = 512;
    const map = new T.CanvasTexture(ctx.canvas);
    map.colorSpace = T.SRGBColorSpace, map.anisotropy = 4;
    const face = new T.MeshStandardMaterial({ map, roughness: 0.7, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 });
    const stand = new T.MeshStandardMaterial({ color: ink, roughness: 0.6 });
    const boards = l.bays.map((b, i) => {
      const g = new T.Group(), dx = cos(b.a), dz = sin(b.a);
      g.position.set(b.x + dx * 2.35 - dz * 1.42, y, b.z + dz * 2.35 + dx * 1.42);
      g.rotation.y = yaw;
      const plane = new T.PlaneGeometry(0.92, 0.46), uv = plane.attributes.uv;
      for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 4) + uv.getX(k)) / 4, 1 - (((i / 4) | 0) + 1 - uv.getY(k)) / 4);
      for (const s of [-1, 1]) {
        const o = new T.Mesh(plane, face);
        o.position.set(0, 1.28, s * 0.031);
        if (s < 0) o.rotation.y = PI;
        g.add(o);
      }
      const part = (w, h, d, Y) => {
        const o = new T.Mesh(new T.BoxGeometry(w, h, d), stand);
        o.position.y = Y, o.castShadow = true;
        g.add(o);
      };
      part(0.98, 0.52, 0.055, 1.28), part(0.06, 1.05, 0.05, 0.53), part(0.4, 0.04, 0.3, 0.02);
      root.add(g);
      return g;
    });
    return { l, root, ctx, map, boards, drawn: '' };
  });
  function prices(s, w) {
    const list = Array(display).fill(0);
    for (const c of w.cars) if (c.sale?.shop === s.l.id) list[c.sale.bay] = c.sale.price;
    const key = list.join();
    if (key === s.drawn) return;
    s.drawn = key;
    const { ctx } = s;
    list.forEach((price, i) => {
      s.boards[i].visible = !!price;
      if (!price) return;
      const x = (i % 4) * 256, y = ((i / 4) | 0) * 128;
      ctx.fillStyle = '#fbf7ea', ctx.fillRect(x, y, 256, 128);
      ctx.fillStyle = css(s.l.color), ctx.fillRect(x, y, 256, 22), ctx.fillRect(x, y + 118, 256, 10);
      ctx.fillStyle = '#1d2b30', ctx.font = '900 62px system-ui', ctx.textAlign = 'center', ctx.textBaseline = 'middle';
      ctx.fillText('$' + price.toLocaleString('en-US'), x + 128, y + 72, 236);
    });
    s.map.needsUpdate = true;
  }

  // ----------------------------------------------- Where burnt cars go
  const repair = new T.Group();
  scene.add(repair);
  for (const yard of yards) {
    const y = height(yard.x, yard.z), wall = yard.z + 20.4;
    for (const b of rebuildBays(yard)) {
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) add(i % 2 ? 0x23292b : 0xf2b01e, b.x + s * 1.75, y + 0.03, b.z - 2.9 + i * 0.725, 0.18, 0.024, 0.725, undefined, 0, 'flat');
      add(0x23292b, b.x, y + 0.03, b.z + 3.2, 3.68, 0.024, 0.18, undefined, 0, 'flat');
      // Behind each car: a frame with a hoist, a cabinet and gas for welding
      for (const s of [-1, 1]) add(0xf2b01e, b.x + s * 1.9, y + 1.7, b.z + 3.7, 0.16, 3.4, 0.16);
      add(0xf2b01e, b.x, y + 3.42, b.z + 3.7, 4.1, 0.18, 0.2);
      add(steel, b.x + 0.4, y + 2.75, b.z + 3.7, 0.03, 1.2, 0.03), add(steel, b.x + 0.4, y + 3.22, b.z + 3.7, 0.3, 0.26, 0.3), add(0xc0392b, b.x + 0.4, y + 2.1, b.z + 3.7, 0.12, 0.16, 0.08);
      add(0xb5302a, b.x - 0.9, y + 0.62, wall - 0.3, 1.3, 1.16, 0.55), add(steel, b.x - 0.9, y + 1.22, wall - 0.3, 1.36, 0.05, 0.6);
      for (let i = 0; i < 4; i++) add(0xd9dcdc, b.x - 0.9, y + 0.24 + i * 0.27, wall - 0.59, 0.9, 0.03, 0.03);
      add(0x2f6f8e, b.x + 0.5, y + 0.75, wall - 0.25, 0.26, 1.46, 0.26, cylinder), add(0x9a3b2a, b.x + 0.85, y + 0.65, wall - 0.25, 0.28, 1.26, 0.28, cylinder);
      for (let i = 0; i < 4; i++) add(0x1d1f20, b.x + 1.7, y + 0.15 + i * 0.22, wall - 0.4, 0.66, 0.2, 0.66, cylinder);
    }
    [0x8e2f2b, 0x2f5f8a, 0xd9d4c5, 0x35543f, 0xb98a3a].forEach((c, i) => add(c, yard.x - 0.9 + i * 0.4, y + 0.98, wall - 0.35, 0.28, 0.3, 0.28, cylinder));
    add(0x7c5636, yard.x - 0.1, y + 0.78, wall - 0.35, 2.3, 0.08, 0.5);
    for (const s of [-1, 1]) add(steel, yard.x - 0.1 + s * 1.05, y + 0.38, wall - 0.35, 0.06, 0.76, 0.4);
  }
  flush(repair);

  // --------------------------------------------------------------- Update
  const active = new Set();
  function update(w, p, delta, reach) {
    for (const r of regions) {
      const dx = max(0, r.x0 - p.x, p.x - r.x1), dz = max(0, r.z0 - p.z, p.z - r.z1);
      r.root.visible = hypot(dx, dz) < reach;
    }
    for (const s of shops) {
      s.root.visible = abs(p.x - s.l.x) < reach && abs(p.z - s.l.z) < reach;
      if (abs(p.x - s.l.x) < 160 && abs(p.z - s.l.z) < 160) prices(s, w);
    }
    // A door opens for whoever walks or drives up to it.
    const wanted = new Set();
    const comes = (o) => {
      for (const [i, g] of garages.entries()) if (abs(o.x - g.x) < g.w / 2 + 1 && abs(o.z - g.z) < g.d / 2 + opens && (o.z - g.z) * g.facing > -g.d / 2) wanted.add(i);
    };
    for (const o of Object.values(w.players)) if (o.online && !o.drone && abs(o.x - p.x) < 200 && abs(o.z - p.z) < 200) comes(o);
    for (const i of wanted) active.add(i);
    let from = Infinity, to = -1;
    for (const i of active) {
      const goal = wanted.has(i) ? 1 : 0, step = delta / 1.1;
      opened[i] = goal ? min(1, opened[i] + step) : max(0, opened[i] - step);
      hang(i);
      from = min(from, i), to = max(to, i);
      if (!goal && !opened[i]) active.delete(i);
    }
    if (to >= 0) {
      doors.instanceMatrix.clearUpdateRanges();
      doors.instanceMatrix.addUpdateRange(from * leaves * 16, (to - from + 1) * leaves * 16);
      doors.instanceMatrix.needsUpdate = true;
    }
  }
  return { signs, update };
}
