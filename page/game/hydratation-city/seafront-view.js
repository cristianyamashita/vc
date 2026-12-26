import * as T from 'three';
import { bank, height, random } from './world.js';
import { sea } from './shore.js';
import { resortPier } from './harbor.js';
import {
  accessRoads, avenue, blockPoint, blocks, circles, crossings, house, kiosks, lamps, plant, promenade, resorts, seats, storeys,
} from './seafront.js';
import { plan } from './resort-rooms.js';
import { landmarks } from './roadside.js';
import { snaps } from './thrown.js';
import { strings } from './strings.js';
import { entrance, palm as palmTree, parasol, prototypeFor } from './shore-models.js';

// Everything at the seafront: the avenue with its promenade, the outside of the
// two resorts with their pools and gardens, and the marina. resort-view.js draws
// the inside of the buildings.
const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math;
const white = 0xf7f3ea, stone = 0xe3d6bf, timber = 0x9a6a42, dark = 0x26323a, steel = 0xbfc8ca;
const section = 330;

export function seafrontView({ scene, add, flush, label, canvas, white: light, asphalt, cylinder, breakable, place, lawn }) {
  const rng = random(4826), cube = new T.BoxGeometry(), disk = new T.CylinderGeometry(0.5, 0.5, 1, 56);
  const flat = new T.PlaneGeometry().rotateX(-PI / 2), fan = new T.ConeGeometry(0.5, 1, 4, 1).rotateY(PI / 4);
  const picture = (w, h, draw, more) => {
    const map = canvas(w, h, draw);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 8;
    return new T.MeshStandardMaterial({ map, roughness: 0.82, ...more });
  };
  // Black and white stones laid in waves, 6 m by 6 m
  const waves = picture(512, 512, (c) => {
    c.fillStyle = '#d3cdbf';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#2b2d30';
    for (let k = -1; k < 5; k++) {
      c.beginPath();
      for (let x = 0; x <= 512; x += 8) c.lineTo(x, k * 128 + 42 * sin((x / 512) * 2 * PI));
      for (let x = 512; x >= 0; x -= 8) c.lineTo(x, k * 128 + 58 + 42 * sin((x / 512) * 2 * PI + 0.55));
      c.fill();
    }
    // The joints between the little stones
    const r = random(71);
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = r() < 0.5 ? '#ffffff1c' : '#0000001f';
      c.fillRect(r() * 512, r() * 512, 5, 4);
    }
  });
  const tiles = (tones, size, joint) => picture(256, 256, (c) => {
    const r = random(tones[0]);
    for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
      c.fillStyle = '#' + tones[floor(r() * tones.length)].toString(16).padStart(6, '0');
      c.fillRect((i * 256) / size, (j * 256) / size, 256 / size, 256 / size);
      c.strokeStyle = joint;
      c.lineWidth = 2;
      c.strokeRect((i * 256) / size, (j * 256) / size, 256 / size, 256 / size);
    }
  });
  const curb = tiles([0xb9b4a8, 0xc3beb1, 0xaeaa9f], 4, '#8b877c'), deck = tiles([0xc4b498, 0xb9a88b, 0xcdbea3], 4, '#a08f73');
  const boards = picture(256, 256, (c) => {
    const r = random(19);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ['#a9794b', '#b48453', '#9c6d42', '#b98d5d'][floor(r() * 4)];
      c.fillRect(0, i * 32, 256, 31);
      c.fillStyle = '#00000022';
      for (let k = 0; k < 14; k++) c.fillRect(r() * 256, i * 32 + r() * 30, 20 + r() * 60, 1);
      c.fillStyle = '#4e3520';
      c.fillRect(0, i * 32 + 30, 256, 2);
    }
  });
  const cycle = new T.MeshStandardMaterial({ color: 0xa5432f, roughness: 0.9 }), paint = new T.MeshStandardMaterial({ color: 0xf4efdf, roughness: 0.7 });
  const amber = new T.MeshStandardMaterial({ color: 0xf0b63a, roughness: 0.7 }), court = new T.MeshStandardMaterial({ color: 0x2f6f9f, roughness: 0.9 });
  const green = new T.MeshStandardMaterial({ map: lawn.map, color: 0xaedc9c, roughness: 0.95 });
  // Windows: those of the empty rooms, and those with somebody at home, which
  // light up in the evening
  const glass = new T.MeshStandardMaterial({ color: 0x4d7388, roughness: 0.12, metalness: 0.72 });
  const lived = new T.MeshStandardMaterial({ color: 0x597a88, roughness: 0.16, metalness: 0.55, emissive: 0xffc47a, emissiveIntensity: 0 });
  const clear = new T.MeshStandardMaterial({ color: 0xbfe3ea, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.34, depthWrite: false });
  const water = picture(256, 256, (c) => {
    c.fillStyle = '#2fb3cc';
    c.fillRect(0, 0, 256, 256);
    const r = random(33);
    c.lineWidth = 2.4;
    for (let i = 0; i < 46; i++) {
      const x = r() * 256, y = r() * 256, q = 12 + r() * 20;
      c.strokeStyle = r() < 0.6 ? '#9fe9ee66' : '#1890b255';
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        c.beginPath();
        c.ellipse(x + dx, y + dy, q, q * 0.6, r.length + i, 0, 2 * PI);
        c.stroke();
      }
    }
  }, { roughness: 0.14, metalness: 0.12, emissive: 0x0f7f9c, emissiveIntensity: 0.12 });
  const lanterns = new T.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffd79a, emissiveIntensity: 0 });

  // --------------------------------------------------------------- Surfaces
  // Pieces of ground follow the height that people walk on. One geometry for
  // each material and place.
  let sheets = new Map();
  function sheet(material) {
    if (!sheets.has(material)) sheets.set(material, { p: [], uv: [], index: [] });
    return sheets.get(material);
  }
  function quad(material, corners, lift, unit = 15) {
    const s = sheet(material), n = s.p.length / 3;
    for (const [x, z, y = height(x, z)] of corners) {
      s.p.push(x, y + lift, z);
      s.uv.push(x / unit, z / unit);
    }
    s.index.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const rect = (material, x0, x1, z0, z1, lift, unit, y) => quad(material, [[x0, z0, y], [x1, z0, y], [x1, z1, y], [x0, z1, y]], lift, unit);
  const around = (material, o, grow, lift, unit, y) => rect(material, o.x - o.w / 2 - grow, o.x + o.w / 2 + grow, o.z - o.d / 2 - grow, o.z + o.d / 2 + grow, lift, unit, y);
  function round_(material, x, z, r, lift, unit, inner = 0, parts = 40, y) {
    const rings = r - inner > 8 ? 3 : 1;
    for (let k = 0; k < rings; k++) for (let i = 0; i < parts; i++) {
      const [a, b] = [i, i + 1].map((j) => (j * 2 * PI) / parts), [p, q] = [k, k + 1].map((j) => inner + ((r - inner) * j) / rings);
      quad(material, [[x + p * cos(a), z + p * sin(a), y], [x + q * cos(a), z + q * sin(a), y], [x + q * cos(b), z + q * sin(b), y], [x + p * cos(b), z + p * sin(b), y]], lift, unit);
    }
  }
  // The rounded corner where two roads meet: (x, z) is the corner itself.
  function fillet(x, z, sx, sz, r, lift = 0.012) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (k * PI) / (2 * n));
      const at = (t) => [x + sx * r * (1 - sin(t)), z + sz * r * (1 - cos(t))];
      const c = [[x, z], at(a), at(b), [x, z]];
      quad(asphalt, sx * sz > 0 ? c : c.reverse(), lift);
    }
  }
  const zones = [];
  function zone(x, z, range) {
    const parts = new T.Group();
    scene.add(parts);
    flush(parts);
    for (const [material, { p, uv, index }] of sheets) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(index);
      g.computeVertexNormals();
      const o = new T.Mesh(g, material);
      o.receiveShadow = true;
      if (material === asphalt) o.layers.enable(1);
      parts.add(o);
    }
    sheets = new Map();
    zones.push({ x, z, range, parts });
    return parts;
  }
  // The same words in the three languages, one of them shown at a time
  const signs = [];
  const sign = (words, x, y, z, w, h, bg, fg, a = 0) => signs.push(words.map((text) => label(scene, text.toUpperCase(), x, y, z, w, h, bg, fg, a)));

  // ----------------------------------------------------------------- Avenue
  const palm = prototypeFor(add, palmTree);
  const props = landmarks.filter((o) => o.seafront);
  const { z: Z, half } = avenue, roads = [...accessRoads.map((f) => ({ x: f.gate.x, half: f.half, south: false })),
    ...[0, -1].map((i) => ({ x: resorts[0].drive.road.at(i).x, half: 4 }))];
  const mouths = roads.map((f) => [f.x - f.half - 7, f.x + f.half + 7]);
  function cut(x0, x1, gaps) {
    let parts = [[x0, x1]];
    for (const [a, b] of gaps) parts = parts.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([u, v]) => v - u > 0.05)));
    return parts;
  }
  for (let from = promenade.west; from < promenade.east; from += section) {
    const to = min(promenade.east, from + section), inside = (x) => x >= from && x < to;
    const [w, e] = [max(from, avenue.west), min(to, avenue.east)];
    rect(asphalt, w, e, Z - half, Z + half, 0.012);
    // Three lanes on each side
    for (const s of [-1, 1]) {
      const open = [...crossings.map((x) => [x - 3, x + 3]), ...(s < 0 ? roads.map((f) => [f.x - f.half - 4, f.x + f.half + 4]) : [])];
      for (const [a, b] of cut(max(w, avenue.west + 17), min(e, avenue.east - 17), open)) rect(paint, a, b, Z + s * (half - 0.32), Z + s * (half - 0.32) + 0.13, 0.03);
      for (const v of [4.87, 7.93]) for (let x = ceil(w / 10) * 10; x + 4 < e; x += 10) {
        if (x < avenue.west + 17 || x + 4 > avenue.east - 17 || crossings.some((c) => abs(c - x - 2) < 5) || accessRoads.some((f) => abs(f.gate.x - x - 2) < 11)) continue;
        rect(paint, x, x + 4, Z + s * v - 0.07, Z + s * v + 0.07, 0.03);
      }
    }
    // Where the access roads give way
    for (const f of accessRoads) if (inside(f.gate.x)) rect(paint, f.gate.x - 6.2, f.gate.x - 0.4, 4812.2, 4812.65, 0.03);
    for (const x of crossings.filter(inside)) for (let v = -10; v <= 10; v += 1.25) rect(paint, x - 1.9, x + 1.9, Z + v - 0.31, Z + v + 0.31, 0.031);
    // Kerb, bicycle lane and waves of stone
    rect(curb, from, to, Z + half, 4839, 0.03, 3);
    rect(cycle, from, to, 4839, 4841.4, 0.034);
    rect(waves, from, to, 4841.4, promenade.to, 0.03, 6);
    for (let x = ceil(from / 6) * 6; x + 2 < to; x += 6) rect(paint, x, x + 2, 4840.14, 4840.26, 0.045);
    for (let x = ceil(from / 60) * 60 + 20; x < to; x += 60) {
      // A bicycle: two wheels and the frame
      for (const k of [-0.55, 0.55]) round_(paint, x + k, 4839.7, 0.36, 0.045, 15, 0.27, 14);
      quad(paint, [[x - 0.55, 4839.66], [x + 0.5, 4839.22], [x + 0.5, 4839.32], [x - 0.55, 4839.76]], 0.045);
    }
    // The path on the side of the land
    for (const [a, b] of cut(max(from, -4744), min(to, -144), mouths)) if (b > a) rect(curb, a, b, 4811.9, Z - half, 0.026, 3);
    for (const s of seats.filter((o) => inside(o.x))) {
      const y = height(s.x, s.z);
      add(0x2b4049, s.x, y + 0.39, s.z, 2.51, 0.15, 0.68);
      for (let j = 0; j < 6; j++) add(0x92552e, s.x, y + 0.48, s.z - 0.29 + j * 0.119, 2.57, 0.08, 0.106);
      for (const j of [-1, 1]) add(0x2b4049, s.x + j, y + 0.21, s.z, 0.12, 0.45, 0.62);
      add(0x00796b, s.x + 2.6, y + 0.52, s.z + 0.3, 0.56, 1.04, 0.56, disk);
      add(dark, s.x + 2.6, y + 1.07, s.z + 0.3, 0.6, 0.07, 0.6, disk);
    }
    for (const k of kiosks.filter((o) => inside(o.x))) kiosk(k);
    for (const o of props.filter((o) => o.shore && inside(o.x))) plantOrLamp(o);
    zone((from + to) / 2, Z + 8, 900);
  }
  function plantOrLamp(o) {
    if (o.kind !== 'tree') return place(o);
    const a = (o.x * 1.7 + o.z) % (2 * PI), grow = () => palm(o.x, o.y, o.z, a, o.palm);
    if (snaps(o)) breakable(o, grow);
    else grow();
  }
  // The strip where a car turns around at each end
  for (const c of circles) {
    round_(asphalt, c.x, c.z, c.r, 0.016);
    round_(paint, c.x, c.z, 5.2, 0.034, 15, 4.9);
    round_(paint, c.x, c.z, 4.6, 0.034, 15, 4.3);
    zone(c.x, c.z, 1100);
  }
  for (const f of roads) for (const s of [-1, 1]) {
    const x = f.x + s * f.half, z = Z - half;
    fillet(x, z, s, -1, 6.5);
    // A road that arrives at an angle leaves a gap beside the corner.
    rect(asphalt, Math.min(x, x - 3 * s), Math.max(x, x - 3 * s), z - 6.5, z, 0.0125);
  }
  const [, quiet] = resorts;
  for (const [i, s] of [[0, 1], [0, -1], [3, 1], [3, -1]]) {
    const q = quiet.drive.road[i];
    fillet(q.x + 7.2, q.z + s * 4, 1, s, 5);
  }
  zone(-1800, Z, 4000);

  // A hut that sells coconut water, with stools and an umbrella on each side
  function kiosk({ x, z, w, d }) {
    const y = height(x, z);
    add(white, x, y + 0.55, z, w, 1.1, d);
    add(0x00897b, x, y + 0.2, z, w + 0.06, 0.4, d + 0.06);
    add(timber, x, y + 1.13, z, w + 0.4, 0.09, d + 0.4);
    add(0x4a3a2c, x, y + 1.9, z, w - 0.5, 1.5, d - 0.6);
    for (const s of [-1, 1]) {
      add(timber, x, y + 1.95, z + s * (d / 2 - 0.22), w - 0.9, 0.05, 0.26);
      for (let i = 0; i < 9; i++) add([0xe4577c, 0x3f9a6a, 0xf0b63c, 0x3a8fc0, 0xf4502a][(i * 2 + s + 1) % 5], x - 1.55 + i * 0.39, y + 2.12, z + s * (d / 2 - 0.2), 0.15, 0.3, 0.15, disk);
    }
    for (const s of [-1, 1]) for (const k of [-1, 1]) add(white, x + s * (w / 2 - 0.1), y + 1.5, z + k * (d / 2 - 0.1), 0.14, 2.9, 0.14, cylinder);
    add(0xc9a35c, x, y + 3.2, z, w + 1.9, 1.1, d + 1.9, fan);
    add(0xb48d49, x, y + 2.72, z, (w + 1.8) * 0.71, 0.14, (d + 1.8) * 0.71);
    add(light, x, y + 2.6, z - d / 2 - 0.1, 1.8, 0.08, 0.1);
    for (let i = 0; i < 5; i++) add(0x5f9a3f, x - 1.4 + i * 0.7, y + 1.3, z - d / 2 + 0.1, 0.26, 0.28, 0.26, disk);
    for (const s of [-1, 1]) {
      const u = x + s * 4.4;
      add(steel, u, y + 1.3, z, 0.05, 2.6, 0.05, cylinder);
      add([0xf4502a, 0x008f7d][(1 + s) / 2], u, y + 2.55, z, 2.9, 0.5, 2.9, fan);
      add(white, u, y + 0.74, z, 0.9, 0.05, 0.9, disk);
      for (const k of [-1, 1]) add(timber, u, y + 0.24, z + k * 0.85, 0.42, 0.48, 0.42, disk);
    }
  }

  // --------------------------------------------------------------- Buildings
  const suites = (n) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (plan.width / n));
  function hotel(b) {
    const { resort, levels, nx, nz } = b, warm = resort.id === 'beach', back = -house.d, wide = house.w;
    const wall = warm ? 0xf6efe2 : 0xddd0ba, trim = warm ? 0xb98a55 : 0x6a4a34, slabs = warm ? 0xffffff : 0xf0e8da, accent = warm ? 0x0f8d86 : 0x3e5a3f;
    // `u` along the front, `f` out of it
    const put = (c, u, y, f, w, h, d, geo = cube, kind = '') => {
      const { x, z } = blockPoint(b, u, f);
      add(c, x, y, z, nx && geo === cube ? d : w, h, nx && geo === cube ? w : d, geo, 0, kind);
    };
    const level = (n) => (n ? storeys.ground + (n - 1) * storeys.floor : 0), top = b.h;
    // Whether another building stands against this part of the front
    const hidden = (u) => { const p = blockPoint(b, u, 1.2); return blocks.some((o) => o !== b && abs(p.x - o.x) < o.w / 2 && abs(p.z - o.z) < o.d / 2); };
    put(wall, 0, top / 2, (back - 2) / 2, wide, top, -back - 2);
    put(trim, 0, 0.3, back / 2, wide + 0.12, 0.6, -back + 0.12);
    // The ground floor: glass between columns, all the way to the front
    put(slabs, 0, level(1) - 0.3, -1, wide, 0.6, 2.2);
    put(lived, 0, 2.05, -0.55, wide - 0.6, 3.9, 0.3);
    for (let i = 0; i <= 14; i++) {
      const u = (i / 14 - 0.5) * (wide - 0.8);
      if (abs(u) < 2) continue;
      put(i % 2 ? dark : wall, u, 2.1, -0.36, i % 2 ? 0.12 : 0.62, 4.2, i % 2 ? 0.2 : 0.66);
    }
    for (const y of [0.3, 3.1]) put(dark, 0, y, -0.38, wide - 0.8, y < 1 ? 0.6 : 0.1, 0.16);
    door(0, 0, 1);
    // Balconies of the suites
    for (let n = 1; n < levels; n++) {
      const y = level(n), last = n === levels - 1, list = suites(last ? 3 : 7), w = plan.width / list.length;
      put(slabs, 0, y - 0.13, -1, wide, 0.3, 2.3);
      for (const [i, u] of list.entries()) {
        if (hidden(u)) continue;
        const own = (i * 7 + n * 5 + b.index * 3) % 5 < 3;
        put(dark, u, y + 1.45, -2.0, w - 0.5, 2.7, 0.08);
        for (let k = 0; k < (last ? 6 : 4); k++) {
          const step = (w - 0.7) / (last ? 6 : 4), at = u - (w - 0.7) / 2 + step * (k + 0.5);
          put(own ? lived : glass, at, y + 1.44, -1.95, step - 0.09, 2.55, 0.06);
        }
        if (own) put(0xf3ead8, u - w / 2 + 0.75, y + 1.44, -1.9, 0.9, 2.5, 0.05);
        put(clear, u, y + 0.58, -0.07, w - 0.34, 0.92, 0.04, cube, 'plate');
        put(steel, u, y + 1.07, -0.07, w - 0.3, 0.06, 0.09);
        put(timber, u - w * 0.16, y + 0.34, -0.95, 0.7, 0.1, 1.5);
        put(white, u - w * 0.16, y + 0.42, -0.95, 0.62, 0.08, 1.4);
        put(accent, u + w / 2 - 0.55, y + 0.25, -0.5, 0.5, 0.5, 0.5, disk);
        put(0x4c8742, u + w / 2 - 0.55, y + 0.85, -0.5, 0.85, 0.9, 0.85, disk);
      }
      for (let i = 0; i <= list.length; i++) put(i % list.length ? wall : trim, -plan.width / 2 + i * w, y + 1.6, -1, i % list.length ? 0.16 : 0.6, 3.36, 2.1);
    }
    // The deep eave of the top floor, with wooden battens below
    put(slabs, 0, top - 0.12, -1.2, wide + 0.3, 0.26, 3.4);
    for (let i = 0; i < 30; i++) put(trim, (i / 29 - 0.5) * (wide - 1), top - 0.32, 0.05, 0.18, 0.16, 0.9);
    // The other sides
    const sides = [-1, 1];
    for (let n = 0; n < levels; n++) {
      const y = level(n) + (n ? 1.75 : 2.2);
      for (const s of sides) for (const k of [0.5, 1.5]) {
        const u = s * (plan.core + 11 * k);
        if (!n && abs(u - (b.rear ?? 99)) < 5) continue;
        put(trim, u, y, back - 0.03, 4.4, 2.1, 0.1);
        put((n + k * 2 + s) % 3 ? glass : lived, u, y, back - 0.08, 4.2, 1.9, 0.06);
        put(slabs, u, y - 1.12, back - 0.16, 4.8, 0.14, 0.4);
        put(dark, u, y, back - 0.12, 0.08, 1.9, 0.06);
      }
      // The window at each end of the corridor
      for (const s of sides) {
        const p = blockPoint(b, s * (wide / 2 + 0.05), -10.7), w = nx ? 1.7 : 0.12, d = nx ? 0.12 : 1.7;
        add(n % 2 ? lived : glass, p.x, y, p.z, w, 2.1, d);
      }
    }
    // The ends of the building: glass at the corners, and plants that climb up
    // the wall between them
    for (const s of sides) {
      const outside = blockPoint(b, s * (wide / 2 + 1), -4), free = !blocks.some((o) => o !== b && abs(outside.x - o.x) < o.w / 2 && abs(outside.z - o.z) < o.d / 2);
      if (!free) continue;
      const at = (c, f, y, out, w, h, d, geo = cube) => {
        const p = blockPoint(b, s * (wide / 2 + out), f);
        add(c, p.x, y, p.z, nx && geo === cube ? w : d, h, nx && geo === cube ? d : w, geo);
      };
      for (let n = 0; n < levels; n++) {
        const y = level(n) + (n ? 1.7 : 2.1);
        for (const [i, f] of [-5.2, -16.4].entries()) {
          at(trim, f, y, 0.04, 4.9, 2.5, 0.1);
          at((n + i + b.index) % 3 ? lived : glass, f, y, 0.1, 4.6, 2.2, 0.06);
          at(dark, f, y, 0.14, 0.08, 2.2, 0.06);
          at(slabs, f, y - 1.34, 0.3, 5.3, 0.18, 0.75);
          if (n) for (const k of [-1.6, 0, 1.6]) at([0x4c8742, 0x5d9a4c, 0x3f7a3a][(n + i + k + 3) % 3 | 0], f + k, y - 1.08, 0.36, 0.95, 0.5, 0.95, disk);
        }
      }
    }
    // Stairs behind a tall window
    put(trim, -1, (level(1) + top) / 2 - 0.4, back - 0.04, 5.6, top - level(1) - 1.4, 0.12);
    for (let i = 0; i < 4; i++) put(glass, -3.1 + i * 1.4, (level(1) + top) / 2 - 0.4, back - 0.1, 1.28, top - level(1) - 1.7, 0.08);
    for (const s of sides) for (let i = 0; i < 9; i++) {
      if (i < 3 || i > 5 || abs(i - 4.4) < 0.9) continue;
      const p = blockPoint(b, s * (wide / 2 + 0.09), -2.6 - i * 2.2);
      add(trim, p.x, top / 2 + 0.6, p.z, nx ? 0.24 : 0.18, top - 1.4, nx ? 0.18 : 0.24);
    }
    // Roof: parapet, gravel and machines, see roofs.js
    put(0xbdb6a6, 0, top + 0.01, back / 2, wide - 0.4, 0.04, -back - 0.4);
    for (const s of sides) {
      put(wall, s * (wide / 2 - 0.12), top + storeys.parapet / 2 - 0.1, back / 2, 0.24, storeys.parapet + 0.2, -back);
      put(wall, 0, top + storeys.parapet / 2 - 0.1, s > 0 ? -0.12 : back + 0.12, wide, storeys.parapet + 0.2, 0.24);
    }
    for (const [i, o] of plant(b).entries()) {
      add(i ? steel : wall, o.x, o.h / 2 + top, o.z, o.w, o.h, o.d);
      add(i ? 0x8f999c : slabs, o.x, top + o.h - 0.05, o.z, o.w + 0.16, 0.14, o.d + 0.16);
    }
    if (b.rear !== undefined) door(b.rear, back, -1);
    function door(u, f, s) {
      put(trim, u, 1.9, f + s * 0.02, 4.4, 3.8, 0.3);
      put(lived, u, 1.62, f + s * 0.14, 3.5, 3.2, 0.12);
      for (const k of [-1, 1]) {
        put(steel, u + k * 0.87, 1.62, f + s * 0.22, 0.07, 3.1, 0.06);
        put(0xd3a463, u + k * 0.16, 1.4, f + s * 0.27, 0.05, 1.1, 0.07);
      }
      put(0x6b2d36, u, 0.035, f + s * 1.5, 3, 0.03, 3);
    }
  }
  const boardOf = (b, u, f, y, w, h, words, bg, fg, turn = 0) => {
    const { x, z } = blockPoint(b, u, f);
    sign(words, x, y, z, w, h, bg, fg, Math.atan2(b.nx, b.nz) + turn);
  };

  // ----------------------------------------------------------------- Grounds
  const parasols = [0xf4502a, 0x008f7d, 0xeca638, 0xf4efe2].map((c) => prototypeFor(add, parasol, c));
  function hedge({ x, z, w, d }) {
    const long = max(w, d), n = ceil(long / 1.5);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * long, h = 0.92 + 0.05 * sin(i * 2.3);
      add([0x3f7038, 0x477a3d, 0x386633][i % 3], x + (w > d ? u : 0), h / 2, z + (w > d ? 0 : u), w > d ? long / n + 0.02 : w, h, w > d ? d : long / n + 0.02);
      if (i % 2) for (let k = 0; k < 3; k++) add([0xe4577c, 0xf3c13f, 0xf7f3ea][(i + k) % 3], x + (w > d ? u + k * 0.4 - 0.4 : (k - 1) * 0.35), h + 0.03, z + (w > d ? (k - 1) * 0.35 : u + k * 0.4 - 0.4), 0.17, 0.14, 0.17, disk);
    }
  }
  function grounds(r) {
    const { ground: g, terrace, pool, parking, canopy: c, drive, bar, sign: s } = r, main = r.blocks[0], a = Math.atan2(main.nx, main.nz);
    add(green, g.x, -0.24, g.z, g.w, 0.46, g.d);
    around(green, g, 0, 0.001, 9);
    around(deck, terrace, 0, 0.03, 4);
    // The water comes up to the edge of the stone
    for (const o of pool.parts) {
      if (o.r) round_(curb, o.x, o.z, o.r + 0.75, 0.042, 2.2, o.r - 0.6, 48, 0), round_(water, o.x, o.z, o.r, 0.07, 6, 0, 48, 0);
      else around(curb, o, 0.75, 0.042, 2.2), around(water, o, 0, 0.07, 6, 0);
    }
    const { bridge: q } = pool, alongX = q.w > q.d;
    add(boards, q.x, 0.02, q.z, q.w, 0.2, q.d);
    around(boards, q, 0, 0.124, 2.4);
    for (const k of [-1, 1]) for (let i = 0; i <= 6; i++) {
      const u = (i / 6 - 0.5) * (max(q.w, q.d) - 5), v = k * (min(q.w, q.d) / 2 - 0.08);
      add(lanterns, q.x + (alongX ? u : v), 0.2, q.z + (alongX ? v : u), 0.12, 0.18, 0.12);
    }
    for (const [i, o] of r.loungers.entries()) parasols[(i * 3 + 1) % 4](o.x, 0.03, o.z, Math.atan2(o.fx, o.fz));
    r.hedges.forEach(hedge);
    // Car park: white lines and a P
    around(asphalt, parking, 0, 0.012);
    for (const side of [-1, 1]) {
      const n = r.bays.length / 2;
      for (let i = 0; i <= n; i++) {
        const z = r.bays[0].z - 1.5 + i * 3, x = parking.x + side * (parking.w / 2 - 2.9);
        rect(paint, x - 2.6, x + 2.6, z - 0.06, z + 0.06, 0.03);
      }
    }
    const [px0, px1] = r.id === 'beach' ? [r.drive.road[0].x + 3.5, parking.x - parking.w / 2 + 0.5] : [parking.x + parking.w / 2 - 0.5, -193.5];
    for (const z of r.id === 'beach' ? [4712, 4784] : [4424, 4496]) rect(asphalt, px0, px1, z - 3.2, z + 3.2, 0.013);
    // The drive of the entrance and what covers it
    const stoneWay = { ...c, w: c.w + 0.6, d: c.d + 0.6 };
    around(deck, stoneWay, 0, 0.02, 4);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, k]) => [c.x + i * (c.w / 2 - 0.6), c.z + k * (c.d / 2 - 0.6)])) {
      add(0xc9b08a, x, 2.35, z, 0.7, 4.7, 0.7);
      add(dark, x, 0.25, z, 0.86, 0.5, 0.86);
      add(lanterns, x, 3.5, z, 0.78, 0.5, 0.78);
    }
    add(white, c.x, 4.98, c.z, c.w + 1.4, 0.56, c.d + 1.4);
    add(timber, c.x, 4.66, c.z, c.w + 0.6, 0.1, c.d + 0.6);
    for (let i = -2; i <= 2; i++) for (const k of [-1, 1]) add(light, c.x + i * c.w * 0.18, 4.6, c.z + k * c.d * 0.2, 0.9, 0.05, 0.5);
    // A bar with a roof of straw, beside the water
    const [bw, bd] = bar.a ? [3.2, 6] : [6, 3.2];
    add(timber, bar.x, 0.54, bar.z, bw, 1.08, bd);
    add(0x3a2a20, bar.x, 1.11, bar.z, bw + 0.3, 0.08, bd + 0.3);
    for (const i of [-1, 1]) for (const k of [-1, 1]) add(0x7b5434, bar.x + i * (bw / 2 - 0.2), 1.8, bar.z + k * (bd / 2 - 0.2), 0.18, 3.6, 0.18, cylinder);
    add(0x3a2a20, bar.x, 1.75, bar.z, bw * 0.4, 1.2, bd * 0.4);
    for (let i = 0; i < 9; i++) add([0xd8506a, 0x3f9a6a, 0xf0b63c, 0x3a6fb0][i % 4], bar.x + (bar.a ? 0 : (i - 4) * 0.24), 2.47, bar.z + (bar.a ? (i - 4) * 0.24 : 0), 0.11, 0.32, 0.11, disk);
    for (const [k, y] of [[1.5, 3.9], [1.05, 4.6]]) add(k > 1.2 ? 0xc6a05a : 0xd3b06c, bar.x, y, bar.z, (bw + 1.6) * k, 1.3, (bd + 1.6) * k, fan);
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) {
      const v = (i - 1.5) * 1.5, out = k * 2.3;
      add(timber, bar.x + (bar.a ? out : v), 0.4, bar.z + (bar.a ? v : out), 0.4, 0.8, 0.4, disk);
    }
    // The name at the gate
    const [sw, sd] = s.a ? [0.7, 7] : [7, 0.7], words = strings[r.name];
    add(r.id === 'beach' ? 0x0f5f66 : 0x3e4b3a, s.x, 1.05, s.z, sw, 2.1, sd);
    add(0xd3a463, s.x, 2.13, s.z, sw + 0.12, 0.08, sd + 0.12);
    for (const k of [-1, 1]) sign(words, s.x + (s.a ? k * 0.37 : 0), 1.22, s.z + (s.a ? 0 : k * 0.37), 6.3, 1.2, r.id === 'beach' ? '#0f5f66' : '#3e4b3a', '#ffe9bf', s.a ? (k * PI) / 2 : k > 0 ? 0 : PI);
    // And up on the roof, towards the water
    boardOf(main, 0, -0.9, main.h + 2.35, 21, 2.5, words, r.id === 'beach' ? '#0f5f66' : '#3e4b3a', '#ffe9bf');
    boardOf(main, 0, -1.02, main.h + 2.35, 21, 2.5, words, r.id === 'beach' ? '#0f5f66' : '#3e4b3a', '#ffe9bf', PI);
    for (const u of [-9, -3, 3, 9]) { const p = blockPoint(main, u, -0.96); add(dark, p.x, main.h + 1.4, p.z, 0.12, 2.8, 0.12); }
    boardOf(main, main.rear, -house.d - 0.3, 3.95, 5.6, 0.8, words, '#24343a', '#ffe9bf', PI);
    boardOf(main, 0, 0.24, 3.95, 5.6, 0.8, words, '#24343a', '#ffe9bf');
    for (const o of props.filter((o) => o.garden && abs(o.x - g.x) < g.w / 2 + 2 && abs(o.z - g.z) < g.d / 2 + 2)) {
      plantOrLamp(o);
      // Flowers around the trunk
      round_(curb, o.x, o.z, 1.25, 0.034, 2.2, 1.05, 14);
      for (let i = 0; i < 9; i++) add([0xe4577c, 0xf3c13f, 0x5a8f45, 0xf7f3ea][i % 4], o.x + 0.8 * cos(i * 0.7), 0.16, o.z + 0.8 * sin(i * 0.7), 0.24, 0.32, 0.24, disk);
    }
    if (r.court) tennis(r.court);
    if (r.marina) marina(r);
    zone(g.x, g.z, 1500);
  }
  function tennis({ x, z }) {
    rect(court, x - 9.1, x + 9.1, z - 18.3, z + 18.3, 0.02);
    const line = (x0, x1, z0, z1) => rect(paint, x + x0, x + x1, z + z0, z + z1, 0.034);
    for (const s of [-1, 1]) {
      for (const u of [4.115, 5.485]) line(s * u - 0.04, s * u + 0.04, -11.9, 11.9);
      line(-5.5, 5.5, s * 11.85 - 0.05, s * 11.85 + 0.05);
      line(-4.1, 4.1, s * 6.4 - 0.04, s * 6.4 + 0.04);
      add(dark, x + s * 6.1, 0.55, z, 0.12, 1.1, 0.12, cylinder);
      // The fence at both ends
      for (let i = -3; i <= 3; i++) add(0x3d5a4c, x + i * 3, 1.5, z + s * 18.2, 0.08, 3, 0.08, cylinder);
      add(0x3d5a4c, x, 2.98, z + s * 18.2, 18.2, 0.06, 0.06);
      add(clear, x, 1.5, z + s * 18.2, 18, 2.9, 0.02, cube, 'plate');
    }
    line(-0.04, 0.04, -6.4, 6.4);
    add(clear, x, 0.5, z, 12.2, 0.9, 0.03, cube, 'plate');
    add(white, x, 0.95, z, 12.2, 0.08, 0.05);
  }

  // ------------------------------------------------------------------ Marina
  function marina(r) {
    const { arm, moored, z: mid } = resortPier, edge = (z) => bank(z, -1), y = 0, low = sea + 0.75;
    // Wood along the bank, with a railing that opens at the pier
    for (let z = 4430; z < 4504; z += 2) {
      quad(boards, [[-100, z], [edge(z) - 0.4, z], [edge(z + 2) - 0.4, z + 2], [-100, z + 2]], 0.034, 2.4);
      if (abs(z + 1 - mid) < 4) continue;
      const x = edge(z) - 0.8;
      add(steel, x, 0.52, z, 0.07, 1.04, 0.07, cylinder);
      const next = edge(z + 2) - 0.8, turn = Math.atan2(next - x, 2);
      for (const h of [0.5, 1.02]) add(steel, (x + next) / 2, h, z + 1, 0.05, 0.05, hypot(2, next - x) + 0.02, cube, turn);
    }
    // Down to the water, then along the arm
    const from = edge(mid) - 1.6, to = arm.x - arm.w / 2, steps = ceil((to - from) / 0.6);
    const drop = (x) => y + (low - y) * min(1, max(0, (x - from) / (to - from - 6)));
    for (let i = 0; i < steps; i++) add(i % 2 ? 0xb07041 : 0xbf8350, from + (i + 0.5) * 0.6, drop(from + i * 0.6) + 0.02, mid, 0.61, 0.2, 3.8);
    for (const s of [-1, 1]) for (let x = from + 1; x < to; x += 3.4) {
      add(timber, x, drop(x) - 1.2, mid + s * 1.84, 0.2, 4.4, 0.2, cylinder);
      add(light, x, drop(x) + 1.06, mid + s * 1.84, 0.22, 0.12, 0.22, cylinder);
    }
    for (let z = arm.z - arm.d / 2; z < arm.z + arm.d / 2; z += 0.6) add(round(z / 0.6) % 2 ? 0xb07041 : 0xbf8350, arm.x, low + 0.02, z + 0.3, arm.w, 0.2, 0.61);
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) add(timber, arm.x + s * 1.15, low - 1, arm.z - arm.d / 2 + (i * arm.d) / 8, 0.24, 3.4, 0.24, cylinder);
    // Fingers between the boats
    for (const o of moored) for (const s of [-1, 1]) add(0xb07041, arm.x + 4.6, low, o.z + s * 2.6, 7, 0.14, 0.7);
    for (let i = -2; i <= 2; i++) {
      add(white, arm.x - 0.8, low + 0.6, arm.z + i * 9, 0.24, 1.1, 0.24);
      add(lanterns, arm.x - 0.8, low + 1.2, arm.z + i * 9, 0.26, 0.14, 0.26);
    }
    moored.forEach((o, i) => yacht(o.x, sea, o.z, o.big, i));
    const gate = prototypeFor(add, entrance), x = edge(mid) - 5;
    gate(x, 0, mid, PI / 2);
    for (const s of [-1, 1]) sign(strings.serenoPier, x + s * 0.132, 3.18, mid, 4.21, 0.729, '#163842', '#ffedc3', (s * PI) / 2);
  }
  // A white motor yacht. The bow looks to +x.
  function yacht(x, y, z, big, i) {
    const L = big ? 9.4 : 7.6, w = big ? 3.2 : 2.6, tone = [0xf8f5ec, 0x1f3a56, 0xf8f5ec, 0x7a2f35][i];
    const hull = new T.BufferGeometry(), p = [], index = [], n = 14;
    for (let k = 0; k <= n; k++) {
      const t = k / n, half = (w / 2) * (t < 0.55 ? 1 : cos(((t - 0.55) / 0.45) * PI * 0.5) ** 0.7 + 0.02), up = 1.15 + 0.5 * t * t;
      for (const [q, h] of [[-1, up], [-0.72, 0.1], [0, -0.45], [0.72, 0.1], [1, up]]) p.push((t - 0.5) * L, h, q * half);
      if (k) for (let j = 0; j < 4; j++) { const c = k * 5 + j; index.push(c - 5, c, c - 4, c - 4, c, c + 1); }
    }
    index.push(0, 1, 2, 0, 2, 4, 2, 3, 4);
    hull.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    hull.setAttribute('uv', new T.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2));
    hull.setIndex(index);
    hull.computeVertexNormals();
    add(new T.MeshStandardMaterial({ color: tone, roughness: 0.3, side: T.DoubleSide }), x, y, z, 1, 1, 1, hull);
    add(0xc79a62, x - L * 0.1, y + 1.12, z, L * 0.76, 0.06, w * 0.9);
    add(0xf8f5ec, x + L * 0.02, y + 1.7, z, L * 0.42, 1.15, w * 0.68);
    add(glass, x + L * 0.02, y + 1.84, z, L * 0.43, 0.5, w * 0.7);
    add(0xf8f5ec, x - L * 0.02, y + 2.34, z, L * 0.5, 0.14, w * 0.76);
    if (big) add(0xf8f5ec, x - L * 0.04, y + 3.35, z, L * 0.24, 0.1, w * 0.62), [-1, 1].forEach((s) => add(steel, x - L * 0.12, y + 2.85, z + s * w * 0.27, 0.07, 1, 0.07, cylinder));
    add(steel, x + L * 0.02, y + (big ? 3.9 : 2.95), z, 0.05, 1.1, 0.05, cylinder);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) add(steel, x + L * (0.1 + k * 0.09), y + 1.7, z + s * w * (0.42 - k * k * 0.03), 0.04, 0.7, 0.04, cylinder);
    add(0x2f6f9f, x - L * 0.36, y + 1.36, z, 0.7, 0.42, w * 0.7);
  }

  for (const r of resorts) {
    r.blocks.forEach(hotel);
    for (const b of r.blocks) if (b.index) boardOf(b, 0, 0.24, 3.95, 5.6, 0.8, strings[b.use === 'spa' ? 'resortSpa' : 'resortDining'], '#24343a', '#ffe9bf');
    zone(r.ground.x, r.ground.z, 2400);
    grounds(r);
  }

  let language;
  return (q, day, t) => {
    const next = document.documentElement.lang.slice(0, 2);
    if (language !== next) {
      language = next;
      const lang = max(0, ['en', 'pt', 'ja'].indexOf(language));
      for (const options of signs) options.forEach((o, i) => (o.visible = i === lang));
    }
    const near = q.z > 2300 && q.x < 2600;
    for (const o of zones) o.parts.visible = near && hypot(o.x - q.x, o.z - q.z) < o.range;
    if (!near) return;
    const night = 1 - day;
    lived.emissiveIntensity = 0.85 * night;
    lanterns.emissiveIntensity = 0.15 + 2.2 * night;
    water.emissiveIntensity = 0.1 + 0.75 * night;
    water.map.offset.set(sin(t * 0.21) * 0.06 + t * 0.012, cos(t * 0.17) * 0.06);
  };
}
