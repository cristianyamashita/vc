import * as T from 'three';
import { bank, height, overpass, point, random, terrain } from './world.js';
import { sea } from './shore.js';
import {
  abutments, bounds, box as plotBox, bridge, carportPosts, cell, exitHub, fence, fenceOf, lakeAccess, lakeBed, lakeDistance, lakeLand, lakeRoad, exitRoad, layout,
  mansions, padel, pier, pillarsOf, place as onPlot, plot, porticoOf, spaOf, yacht as berthed, pillows, roundSofa, cinemaRows,
} from './lake.js';
import { landmarks } from './roadside.js';
import { snaps } from './thrown.js';
import { strings } from './strings.js';
import { palm as palmTree, parasol, prototypeFor } from './shore-models.js';

// The lake, its beaches, the road around it with the bridge, and everything around
// the five mansions. homes.js and manor-view.js draw the houses themselves.
const { PI, abs, cos, floor, hypot, max, min, round, sin } = Math;
const white = 0xf7f3ea, stone = 0xe3d6bf, timber = 0x9a6a42, dark = 0x26323a, steel = 0xbfc8ca, leaf = 0x3c6a35, gold = 0xd3a463;
const wet = (v) => max(0, min(1, v));

// ------------------------------------------------------------------- Ground
// The coarse terrain of the countryside is lowered near the water, and this finer
// piece of land with its beach covers the gap.
export const lowered = 36;
const covered = 82;
export const sunk = (x, z) => z > 2780 && z < 4040 && x < 60 && x > -1800 && lakeDistance(x, z) < lowered;
export function lakeGround(material) {
  const nodes = new Map(), at = [], colors = [], index = [], shore = [];
  const grass = new T.Color(0x648652), sand = new T.Color(0xf5ce90), damp = new T.Color(0xb08d5c), rng = random(3377);
  const node = (i, j) => {
    const key = i * 4000 + j;
    if (nodes.has(key)) return nodes.get(key);
    const z = bounds.z0 + j * cell, own = bounds.x0 + i * cell, x = min(own, bank(z, -1)), d = lakeDistance(x, z);
    // Everywhere at the height that people walk on, without the piers. Away from
    // the beach it sinks a little below the lawns and the roads.
    const y = d <= 0 ? lakeBed(d) : lakeLand(x, z, 0) - 0.3 * wet((d - 12) / 10);
    const c = grass.clone().lerp(sand, wet((17 - d) / 5)).lerp(damp, 0.8 * wet((3.2 - d) / 2.4));
    c.multiplyScalar(0.88 + 0.15 * rng());
    at.push(x, y, z);
    colors.push(c.r, c.g, c.b);
    nodes.set(key, at.length / 3 - 1);
    return at.length / 3 - 1;
  };
  const columns = (bounds.x1 - bounds.x0) / cell, rows = (bounds.z1 - bounds.z0) / cell;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const x = bounds.x0 + i * cell, z = bounds.z0 + j * cell, edge = bank(z, -1), next = bank(z + cell, -1);
      const d = lakeDistance(x + cell / 2, z + cell / 2);
      if (d > covered || d < -16 || x >= max(edge, next)) continue;
      const [a, b, c, e] = [node(i, j), node(i + 1, j), node(i, j + 1), node(i + 1, j + 1)];
      index.push(a, c, b, b, c, e);
      // Where the river has cut it off, down to the bed
      if (x + cell >= min(edge, next)) shore.push([b, e]);
    }
  const land = at.length / 3;
  for (const [a, b] of shore) {
    const n = at.length / 3;
    for (const y of [0, -7.5]) for (const k of [a, b]) {
      at.push(at[3 * k], y || at[3 * k + 1], at[3 * k + 2]);
      colors.push(colors[3 * k], colors[3 * k + 1], colors[3 * k + 2]);
    }
    index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  const g = new T.BufferGeometry(), count = at.length / 3;
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(2 * count), 2));
  g.setAttribute('snow', new T.Float32BufferAttribute(new Float32Array(count), 1));
  g.setIndex(index);
  g.computeVertexNormals();
  // This edge gets the same light as the rest of the bank, which is as steep.
  for (let i = land; i < count; i++) g.attributes.normal.setXYZ(i, 0.28, 0.96, 0);
  const o = new T.Mesh(g, material);
  o.receiveShadow = true;
  o.layers.enable(1);
  return o;
}
// The surface. `uv` tells the shader of the river how green and how deep it is:
// see landscape.js.
export function lakeSurface() {
  const size = 10, at = [], uv = [], index = [], nodes = new Map();
  const node = (x, z) => {
    const key = x + ',' + z;
    if (nodes.has(key)) return nodes.get(key);
    const X = min(x, bank(z, -1) + 0.4), d = lakeDistance(X, z);
    at.push(X, sea, z);
    uv.push(-12.5 - 10 * wet(-d / 34), -wet((-170 - X) / 260));
    nodes.set(key, at.length / 3 - 1);
    return at.length / 3 - 1;
  };
  for (let x = bounds.x0; x < bounds.x1; x += size)
    for (let z = bounds.z0; z < bounds.z1; z += size) {
      if (lakeDistance(x + size / 2, z + size / 2) > 9 || x > max(bank(z, -1), bank(z + size, -1))) continue;
      const [a, b, c, d] = [node(x, z), node(x + size, z), node(x, z + size), node(x + size, z + size)];
      index.push(a, c, b, b, c, d);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

// ------------------------------------------------------------------- Roads
// The asphalt and its paint, with the lines open at every junction
export function lakePaving(ribbons, strip, asphalt) {
  const joints = [lakeRoad.road.find((q) => q.x === exitRoad.road[0].x), ...lakeAccess.map((f) => f.gate)];
  const gates = mansions.flatMap((h) => h.sweep.road.filter((_, i) => i === 0 || i === 4));
  for (const f of [lakeRoad, exitRoad]) {
    const line = [];
    for (const { a, dx, dz, len } of f.segments) {
      const n = Math.ceil(len / 4);
      for (let i = 0; i < n; i++) line.push({ x: a.x + (dx * i) / n, z: a.z + (dz * i) / n, y: 0 });
    }
    line.push({ x: f.gate.x, z: f.gate.z, y: 0 });
    strip(ribbons, line, -f.half, f.half, 0.012, asphalt);
    for (const s of [-1, 1]) strip(ribbons, line, s * f.half, s * (f.half + 0.9), 0.008, 0xb9b2a4);
    const runs = (apart) => {
      const list = [[]];
      for (const q of line) {
        if (apart(q)) list.at(-1).push(q);
        else if (list.at(-1).length) list.push([]);
      }
      return list.filter((r) => r.length > 1);
    };
    const near = (q, list, r) => list.some((o) => hypot(o.x - q.x, o.z - q.z) < r);
    for (const run of runs((q) => !near(q, joints, 11))) strip(ribbons, run, -0.095, 0.095, 0.042, 0xffc451);
    for (const side of [-1, 1]) for (const run of runs((q) => !near(q, joints, 13) && !near(q, gates, 5))) strip(ribbons, run, side * 6.45 - 0.09, side * 6.45 + 0.09, 0.04, 0xf9f6db);
  }
}

export function lakeView({ scene, add, flush, label, canvas, white: light, cylinder, breakable, place, tree, spray, lawn }) {
  const rng = random(8816), cube = new T.BoxGeometry(), disk = new T.CylinderGeometry(0.5, 0.5, 1, 48), ball = new T.SphereGeometry(0.5, 18, 12);
  const bowl = new T.CylinderGeometry(0.5, 0.3, 1, 32), cone = new T.ConeGeometry(0.5, 1, 20, 1, true), lie = new T.PlaneGeometry().rotateX(-PI / 2);
  const picture = (w, h, draw, more) => {
    const map = canvas(w, h, draw);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 8;
    return new T.MeshStandardMaterial({ map, roughness: 0.8, ...more });
  };
  const slabs = (tones, n, joint, more) => picture(512, 512, (c) => {
    const r = random(tones[0]), s = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      c.fillStyle = '#' + tones[floor(r() * tones.length)].toString(16).padStart(6, '0');
      c.fillRect(i * s, j * s, s, s);
      // Veins
      c.strokeStyle = '#ffffff30';
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.moveTo(i * s + r() * s, j * s + r() * s);
        c.lineTo(i * s + r() * s, j * s + r() * s);
        c.stroke();
      }
      c.strokeStyle = joint;
      c.lineWidth = 3;
      c.strokeRect(i * s, j * s, s, s);
    }
  }, more);
  const marble = slabs([0xcfc7b8, 0xc5bcab, 0xd6cfc2, 0xcac1b1], 4, '#9c917d', { roughness: 0.42 }), cobble = slabs([0xbcae97, 0xa99c87, 0xc8bca6, 0xb2a48e], 12, '#8d8170');
  const granite = slabs([0x56606a, 0x4d565f, 0x606a73], 5, '#363d44', { roughness: 0.5 });
  const green = new T.MeshStandardMaterial({ map: lawn.map, color: 0xb6e59f, roughness: 0.95 }), mown = new T.MeshStandardMaterial({ map: lawn.map, color: 0x9fd288, roughness: 0.95 });
  const planks = picture(256, 256, (c) => {
    const r = random(29);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ['#a9794b', '#b48453', '#9c6d42', '#b98d5d'][floor(r() * 4)];
      c.fillRect(0, i * 32, 256, 31);
      c.fillStyle = '#00000022';
      for (let k = 0; k < 14; k++) c.fillRect(r() * 256, i * 32 + r() * 30, 20 + r() * 60, 1);
      c.fillStyle = '#4e3520';
      c.fillRect(0, i * 32 + 30, 256, 2);
    }
  });
  const paint = new T.MeshStandardMaterial({ color: 0xf8f4e8, roughness: 0.7 }), blue = new T.MeshStandardMaterial({ color: 0x23669b, roughness: 0.9 });
  const raked = picture(256, 256, (c) => {
    c.fillStyle = '#bdb39c';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 32; i++) c.fillStyle = i % 2 ? '#a99f88' : '#c9bfa9', c.fillRect(0, i * 8, 256, 4);
  });
  const clear = new T.MeshStandardMaterial({ color: 0xbfe3ea, roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.3, depthWrite: false });
  const glass = new T.MeshStandardMaterial({ color: 0x31485a, roughness: 0.1, metalness: 0.75 });
  const water = new T.MeshStandardMaterial({ color: 0x35b9cf, roughness: 0.12, metalness: 0.1, emissive: 0x0f8fae, emissiveIntensity: 0.15 });
  const jet = new T.MeshStandardMaterial({ color: 0xe9fbff, roughness: 0.3, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide, emissive: 0x9fdcec, emissiveIntensity: 0.1 });
  const lanterns = new T.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffd79a, emissiveIntensity: 0 });
  const flame = new T.MeshStandardMaterial({ color: 0xffa23c, emissive: 0xff7a1a, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 });
  const fabric = new T.MeshStandardMaterial({ color: 0xfaf6ec, roughness: 0.95, side: T.DoubleSide });
  const palm = prototypeFor(add, palmTree);
  const accents = [0xe0a33a, 0x2f8f8a, 0xe2694f, 0xc98f4e, 0x6a6fb5], shades = accents.map((c) => prototypeFor(add, parasol, c));

  // --------------------------------------------------------------- Surfaces
  let sheets = new Map();
  function quad(material, corners, lift, unit = 6) {
    if (!sheets.has(material)) sheets.set(material, { p: [], uv: [], index: [] });
    const s = sheets.get(material), n = s.p.length / 3;
    for (const [x, z, y = height(x, z)] of corners) s.p.push(x, y + lift, z), s.uv.push(x / unit, z / unit);
    s.index.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const rect = (m, o, lift, unit, y) => quad(m, [[o.x - o.w / 2, o.z - o.d / 2, y], [o.x + o.w / 2, o.z - o.d / 2, y], [o.x + o.w / 2, o.z + o.d / 2, y], [o.x - o.w / 2, o.z + o.d / 2, y]], lift, unit);
  function round_(m, x, z, r, lift, unit, inner = 0, parts = 44) {
    for (let i = 0; i < parts; i++) {
      const [a, b] = [i, i + 1].map((j) => (j * 2 * PI) / parts);
      quad(m, [[x + inner * cos(a), z + inner * sin(a)], [x + r * cos(a), z + r * sin(a)], [x + r * cos(b), z + r * sin(b)], [x + inner * cos(b), z + inner * sin(b)]], lift, unit);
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
      parts.add(o);
    }
    sheets = new Map();
    zones.push({ x, z, range, parts });
    return parts;
  }
  const signs = [];
  const sign = (words, x, y, z, w, h, bg, fg, a = 0) => signs.push({ x, z, all: words.map((text) => label(scene, text.toUpperCase(), x, y, z, w, h, bg, fg, a)) });

  // -------------------------------------------------------- Trees and lamps
  const props = landmarks.filter((o) => o.lake);
  function grow(o) {
    if (o.kind !== 'tree') return place(o);
    const a = (o.x * 1.7 + o.z) % (2 * PI), draw = () => (o.palm ? palm(o.x, o.y, o.z, a, o.palm) : tree(o.x, o.z, o.y - 0.25, o.k, o.flower));
    if (snaps(o)) breakable(o, draw);
    else draw();
  }
  const groves = new Map();
  for (const o of props) {
    const key = floor(o.x / 320) + ',' + floor(o.z / 320);
    if (!groves.has(key)) groves.set(key, []);
    groves.get(key).push(o);
  }
  for (const list of groves.values()) {
    list.forEach(grow);
    zone(list.reduce((s, o) => s + o.x, 0) / list.length, list.reduce((s, o) => s + o.z, 0) / list.length, 1000);
  }

  // ------------------------------------------------------------------ Bridge
  {
    const half = bridge.width / 2, pale = 0xe9e4d8;
    const masonry = picture(512, 256, (c) => {
      const r = random(61);
      c.fillStyle = '#8f8471', c.fillRect(0, 0, 512, 256);
      for (let j = 0; j < 4; j++) for (let i = -1; i < 5; i++) {
        c.fillStyle = ['#cfc4ae', '#c4b8a1', '#d8cebb', '#bcb09a'][floor(r() * 4)];
        c.fillRect(i * 112 + (j % 2) * 56 + 2, j * 64 + 2, 108, 60);
      }
    }, { side: T.DoubleSide });
    const walls = { p: [], uv: [], index: [] };
    sheets.set(masonry, walls);
    const sides = (near, far, x, under) => {
      const n = walls.p.length / 3;
      for (const [z, y] of [[near, -0.5], [far, -0.5], [far, under(far)], [near, under(near)]]) walls.p.push(x, y, z), walls.uv.push(z / 6, y / 3);
      walls.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    for (const s of [-1, 1]) {
      const x = bridge.x + s * (half - 0.05);
      // Closed sides of stone where the ramps are low, up to the slope of the deck
      for (const o of abutments()) {
        const under = (z) => point(overpass, z - bridge.z0).y - 1.2, X = bridge.x + s * (half - 0.4);
        const from = o.z - o.d / 2, to = o.z + o.d / 2, [near, far] = s > 0 ? [to, from] : [from, to];
        sides(near, far, X, under);
      }
      // An arch on each side carries the level part of the deck.
      const span = 68, rise = 13, n = 30, X = bridge.x + s * (half + 0.55);
      const arc = (i) => { const u = (2 * i) / n - 1; return [bridge.mid + (u * span) / 2, bridge.top - 1.4 + rise * (1 - u * u)]; };
      for (let i = 0; i < n; i++) {
        const [z, y] = arc(i), [Z, Y] = arc(i + 1);
        add(pale, X, (y + Y) / 2, (z + Z) / 2, 0.7, 1.05, hypot(Z - z, Y - y) + 0.16, cube, new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.atan2(Y - y, Z - z)));
        if (i > 1 && i < n - 1 && i % 2 === 0) add(steel, X, (y + bridge.top - 0.6) / 2, z, 0.09, y - bridge.top + 0.6, 0.09, cylinder);
      }
      for (let z = bridge.mid - 120; z <= bridge.mid + 120; z += 24) {
        const y = point(overpass, z - bridge.z0).y, u = bridge.x + s * (half - 0.35);
        add(dark, u, y + 2.7, z, 0.13, 5.4, 0.13, cylinder);
        add(dark, u - s * 0.75, y + 5.4, z, 1.6, 0.1, 0.12);
        add(light, u - s * 1.15, y + 5.32, z, 0.8, 0.08, 0.28);
      }
    }
    // Ties between the two arches, high above the cars
    for (const u of [-0.24, 0, 0.24]) add(pale, bridge.x, bridge.top - 1.4 + 13 * (1 - 4 * u * u) - 0.1, bridge.mid + u * 68, bridge.width + 1.1, 0.4, 0.4);
    for (const s of [-1, 1]) sign(strings.lake, bridge.x, 15.7, bridge.mid + s * 16.6, 9, 1.7, '#0c5b57', '#ffedc3', s > 0 ? 0 : PI);
    zone(bridge.x, bridge.mid, 2200);
  }

  // ---------------------------------------------------------------- Mansions
  const fires = [], fountains = [];
  mansions.forEach((h, k) => {
    const accent = accents[k], at = (u, v) => onPlot(h, u, v), b = (u, v, w, d, more) => plotBox(h, u, v, w, d, more);
    // `v` points to the water. A turn of 0 looks there.
    const put = (m, u, y, v, w, H, d, geo = cube, turn = 0, kind = '') => { const q = at(u, v); add(m, q.x, y, q.z, w, H, d, geo, turn.isQuaternion ? turn : h.out * turn, kind); };
    const toWater = h.out > 0 ? 0 : PI;
    const sheet = (m, u, v, w, d, lift, unit) => rect(m, b(u, v, w, d), lift, unit);
    const ring = (m, u, v, r, lift, unit, inner) => { const q = at(u, v); round_(m, q.x, q.z, r, lift, unit, inner); };
    const { court, fountain, gates, drive, bays, spa, fire, bar } = layout;

    // Lawn in stripes between the front wall and the beach
    for (let u = -plot.half; u < plot.half; u += 4) sheet(round((u + plot.half) / 4) % 2 ? green : mown, u + 2, (plot.front + plot.back) / 2, 4, plot.back - plot.front, 0.006, 9);
    // The court, the way in and the apron at the road
    sheet(cobble, court.u, court.v, court.w, court.d, 0.022, 5);
    for (const [u, w] of [[gates[0], 6], [drive.u, drive.w + 1]]) sheet(cobble, u, -47.4, w, 11.2, 0.02, 5);
    for (const s of [-1, 1]) sheet(granite, court.u, court.v + (s * court.d) / 2, court.w, 0.5, 0.03, 4), sheet(granite, court.u + (s * court.w) / 2, court.v, 0.5, court.d, 0.03, 4);
    ring(granite, fountain.u, fountain.v, fountain.island + 2.7, 0.027, 4, fountain.island + 2.2);

    // ------------------------------------------------------------- Fountain
    {
      const { u, v, r, island } = fountain;
      put(stone, u, 0.14, v, island * 2, 0.28, island * 2, disk);
      put(leaf, u, 0.24, v, island * 2 - 0.5, 0.24, island * 2 - 0.5, disk);
      for (let i = 0; i < 44; i++) {
        const a = (i * 2 * PI) / 44, q = r + 0.45 + (i % 2) * 0.55;
        put([accent, 0xf7f3ea, 0xe4577c][i % 3], u + q * cos(a), 0.46, v + q * sin(a), 0.34, 0.3, 0.34, ball);
      }
      put(white, u, 0.42, v, 2 * r, 0.84, 2 * r, disk);
      put(water, u, 0.83, v, 2 * r - 0.5, 0.06, 2 * r - 0.5, disk);
      put(white, u, 1.2, v, 0.7, 1.7, 0.7, cylinder);
      put(white, u, 1.9, v, 2.9, 0.44, 2.9, bowl);
      put(water, u, 2.11, v, 2.6, 0.05, 2.6, disk);
      put(white, u, 2.5, v, 0.34, 0.9, 0.34, cylinder);
      put(white, u, 2.95, v, 1.3, 0.3, 1.3, bowl);
      const q = at(u, v), sprays = new T.Group();
      const one = (x, y, z, w, H) => { const o = new T.Mesh(cone, jet); o.position.set(x, y + H / 2, z); o.scale.set(w, H, w); o.userData = { y, H }; sprays.add(o); };
      one(q.x, 3.05, q.z, 0.34, 1.7);
      for (let i = 0; i < 8; i++) one(q.x + 2.1 * cos((i * PI) / 4), 0.82, q.z + 2.1 * sin((i * PI) / 4), 0.16, 0.85);
      scene.add(sprays);
      fountains.push({ x: q.x, z: q.z, sprays });
    }

    // -------------------------------------------------------- Walls and gates
    for (const o of fenceOf(h)) {
      add(white, o.x, fence.h / 2 - 0.2, o.z, o.w, fence.h + 0.4, o.d);
      add(stone, o.x, fence.h + 0.05, o.z, o.w + 0.16, 0.12, o.d + 0.16);
      // A clipped hedge on the inside
      const long = max(o.w, o.d), alongX = o.w > o.d, inward = alongX ? [0, h.out] : [o.x < h.x ? 1 : -1, 0];
      add(leaf, o.x + inward[0] * 0.75, 0.62, o.z + inward[1] * 0.75, alongX ? long - 0.6 : 0.9, 1.24, alongX ? 0.9 : long - 0.6);
      for (let s = -long / 2 + 1.2; s < long / 2 - 0.8; s += 2.1) spray(o.x + (alongX ? s : inward[0] * 0.75), 1.1, o.z + (alongX ? inward[1] * 0.75 : s), 1.3, 0.8, 1, 2, rng);
    }
    for (const o of pillarsOf(h)) {
      add(stone, o.x, 1.35, o.z, o.w, 2.7, o.d);
      add(white, o.x, 2.76, o.z, o.w + 0.24, 0.14, o.d + 0.24);
      add(dark, o.x, 2.86, o.z, 0.34, 0.08, 0.34);
      add(lanterns, o.x, 3.1, o.z, 0.3, 0.42, 0.3);
      add(dark, o.x, 3.36, o.z, 0.42, 0.1, 0.42);
    }
    // Gates of iron, always open, along the inside of the wall
    for (const u of gates) for (const s of [-1, 1]) {
      const hinge = u + s * (layout.gate / 2 + 0.1);
      for (let i = 0; i <= 9; i++) put(dark, hinge, 1.2, plot.front + 0.6 + i * 0.36, 0.05, 2.1 + 0.25 * sin((i / 9) * PI), 0.05);
      for (const y of [0.25, 1.1, 2.1]) put(dark, hinge, y, plot.front + 2.2, 0.06, 0.07, 3.4);
      put(accent === gold ? 0xffdf9a : gold, hinge, 1.55, plot.front + 2.2, 0.07, 0.5, 0.5, ball);
    }
    {
      // The name of the house between the two gates
      const u = (gates[0] + drive.u) / 2, q = at(u, plot.front - 0.32);
      put(dark, u, 1.35, plot.front - 0.22, 7.4, 1.3, 0.12);
      put(gold, u, 2.04, plot.front - 0.24, 7.6, 0.07, 0.16), put(gold, u, 0.66, plot.front - 0.24, 7.6, 0.07, 0.16);
      sign(strings[h.name], q.x, 1.35, q.z, 7, 1.1, '#26323a', '#f3cf8c', toWater + PI);
      for (const s of [-1, 1]) put(lanterns, u + s * 4.2, 1.35, plot.front - 0.26, 0.16, 0.5, 0.16);
      for (let i = -5; i <= 5; i++) put([accent, 0xe4577c, 0xf7f3ea][(i + 9) % 3], u + i * 0.62, 0.22, plot.front - 0.75, 0.5, 0.44, 0.5, ball);
    }

    // --------------------------------------------------------------- Parking
    {
      const { u, v, w, d, count } = bays, wide = 3.5;
      sheet(granite, u, v, w, d, 0.03, 4);
      for (let i = 0; i <= count; i++) sheet(paint, u, v + (i - count / 2) * wide, w, 0.11, 0.042);
      for (const o of carportPosts(h)) add(dark, o.x, 1.35, o.z, o.w, 2.7, o.d);
      for (const k of [-1, 0, 1]) put(dark, u + 0.2, 2.72, v + k * (d / 2 - 0.2), w + 0.6, 0.2, 0.2);
      for (let i = 0; i <= 15; i++) put(i % 2 ? 0xa9794b : 0xb48453, u - w / 2 + 0.2 + (i * (w + 0.1)) / 15, 2.9, v, 0.14, 0.18, d + 0.5);
      for (let i = 0; i < count; i++) {
        const z = v + (i - (count - 1) / 2) * wide;
        put(light, u, 2.6, z, 1.2, 0.06, 0.2, cube, 0, 'flat');
        // A charger at every other place
        put(stone, u + w / 2 - 0.45, 0.09, z, 0.3, 0.16, 2);
        if (i % 2) continue;
        put(white, u + w / 2 + 0.2, 0.75, z, 0.24, 1.5, 0.4);
        put(0x2dbf8a, u + w / 2 + 0.07, 1.2, z, 0.03, 0.2, 0.26);
        put(dark, u + w / 2 + 0.06, 0.8, z, 0.04, 0.36, 0.1);
      }
    }

    // --------------------------------------------- The roof at the front door
    for (const o of porticoOf(h)) {
      add(white, o.x, 2.1, o.z, 0.46, 4.2, 0.46, cylinder);
      add(stone, o.x, 0.16, o.z, 0.74, 0.32, 0.74), add(stone, o.x, 4.14, o.z, 0.74, 0.16, 0.74);
    }
    put(white, 0, 4.4, -15.4, 13, 0.36, 6.4);
    put(accent, 0, 4.4, -18.66, 13.1, 0.16, 0.06);
    put(0x9a6a42, 0, 4.2, -15.4, 12.6, 0.05, 6);
    for (const u of [-4, 0, 4]) put(light, u, 4.16, -16.4, 0.9, 0.05, 0.9, cube, 0, 'flat');
    sheet(marble, 0, -15.9, 13, 6.2, 0.034, 4);
    for (const s of [-1, 1]) {
      put(white, s * 8, 0.45, -18.4, 1.2, 0.9, 1.2, bowl);
      const q = at(s * 8, -18.4);
      spray(q.x, 1.25, q.z, 1.5, 1.4, 1, 4, rng);
    }

    // --------------------------------------------------------------- Garden
    // Marble around the pool, and a way down to the beach
    sheet(marble, 0, 21.6, 30, 13.4, 0.02, 4);
    sheet(marble, 17.4, 3, 2.4, 26, 0.02, 4), sheet(marble, 21.6, 9.4, 8.4, 2.4, 0.021, 4), sheet(marble, -17.2, 29, 8, 2.2, 0.021, 4), sheet(marble, 16.6, 28, 6, 2.2, 0.021, 4);
    for (let v = 28.3; v < pier.from; v += 1.2) {
      const q = b(0, v + 0.55, 3, 1.02), y = (d) => max(terrain(q.x, at(0, d).z), pier.top) + 0.05;
      const [near, far] = [v, v + 1.06].map((d) => [at(0, d).z, y(d)]);
      quad(planks, h.out > 0 ? [[q.x - 1.5, ...near], [q.x + 1.5, ...near], [q.x + 1.5, ...far], [q.x - 1.5, ...far]] : [[q.x - 1.5, ...far], [q.x + 1.5, ...far], [q.x + 1.5, ...near], [q.x - 1.5, ...near]], 0.02, 2.4);
      if (round(v * 10) % 3 === 0) for (const s of [-1, 1]) put(dark, s * 1.8, y(v) + 0.25, v, 0.1, 0.6, 0.1, cylinder), put(lanterns, s * 1.8, y(v) + 0.58, v, 0.17, 0.12, 0.17);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
      // Flowers on both sides of the pool
      const u = s * 15.6, v = 16 + i * 1.35;
      put(leaf, u, 0.2, v, 1.1, 0.5, 1.2, ball);
      put([accent, 0xe4577c, 0xf7f3ea, 0x9a6fc0][(i + k) % 4], u + 0.2 * sin(i * 3), 0.46, v, 0.5, 0.36, 0.5, ball);
    }

    // ------------------------------------------------------------ Glass spa
    {
      const { u, v, w, d } = spa;
      sheet(planks, u, v, w, d + 1, 0.03, 2.4);
      for (const o of spaOf(h)) {
        add(clear, o.x, 1.5, o.z, o.w, 3, o.d, cube, 0, 'plate');
        const alongX = o.w > o.d, long = max(o.w, o.d);
        for (let i = 0; i <= 4; i++) { const s = (i / 4 - 0.5) * long; add(dark, o.x + (alongX ? s : 0), 1.5, o.z + (alongX ? 0 : s), 0.09, 3, 0.09); }
      }
      put(white, u, 3.2, v + 0.6, w + 1.4, 0.3, d + 2.6);
      put(timber, u, 3.03, v + 0.6, w + 1, 0.05, d + 2.2);
      for (const s of [-3.4, 0, 3.4]) put(light, u + s, 2.98, v, 0.7, 0.05, 0.7, cube, 0, 'flat');
      // The tub, two beds and plants
      put(0xb48453, u + 2, 0.28, v, 3.2, 0.56, 3.2, disk), put(white, u + 2, 0.54, v, 3, 0.1, 3, disk), put(water, u + 2, 0.58, v, 2.5, 0.06, 2.5, disk);
      for (const s of [-1, 1]) put(white, u - 3, 0.4, v + s * 1.6, 2.2, 0.2, 0.9), put(accent, u - 3.8, 0.53, v + s * 1.6, 0.5, 0.1, 0.7), put(timber, u - 3, 0.2, v + s * 1.6, 1.9, 0.3, 0.6);
      for (const s of [-1, 1]) { const q = at(u + s * 4.7, v - 3.6); put(dark, u + s * 4.7, 0.3, v - 3.6, 0.7, 0.6, 0.7, bowl); spray(q.x, 1.15, q.z, 1.3, 1.5, 0, 3, rng); }
    }

    // ------------------------------------------------------------- Fire pit
    {
      const { u, v, r } = fire, q = at(u, v);
      ring(marble, u, v, r, 0.032, 4), ring(granite, u, v, r + 0.35, 0.03, 4, r);
      put(0x6b635a, u, 0.24, v, 1.9, 0.48, 1.9, disk), put(dark, u, 0.46, v, 1.5, 0.08, 1.5, disk);
      const group = new T.Group();
      for (let i = 0; i < 5; i++) {
        const o = new T.Mesh(cone, flame), a = i * 1.26;
        o.position.set(q.x + 0.32 * cos(a), 0.78, q.z + 0.32 * sin(a));
        o.scale.set(0.36, 0.7, 0.36);
        group.add(o);
      }
      scene.add(group);
      fires.push({ x: q.x, z: q.z, group });
      // A round sofa, open to the house
      for (let i = 0; i < roundSofa.count; i++) {
        const a = roundSofa.at(i), R = roundSofa.r, x = u + R * cos(a), z = v + R * sin(a), turn = h.out * (PI / 2 - a) + (h.out > 0 ? 0 : PI);
        const Q = at(x, z), back = at(u + (R + 0.42) * cos(a), v + (R + 0.42) * sin(a));
        add(0xe8dfcd, Q.x, 0.27, Q.z, 1.12, 0.42, 0.9, cube, turn);
        add(0xddd2bd, back.x, 0.56, back.z, 1.24, 0.62, 0.24, cube, turn);
        // Between two places, so that there is room on each
        if (i % 3 === 1) {
          const m = (a + roundSofa.at(i + 1)) / 2, q = at(u + (R + 0.16) * cos(m), v + (R + 0.16) * sin(m));
          add(accent, q.x, 0.63, q.z, 0.44, 0.36, 0.2, cube, h.out * (PI / 2 - m) + (h.out > 0 ? 0 : PI));
        }
      }
    }

    // ------------------------------------------------- Outdoor kitchen and bar
    {
      const { u, v, w, d } = bar;
      sheet(planks, u, v, w, d, 0.034, 2.4);
      for (const s of [-1, 1]) for (const t of [-1, 1]) put(white, u + s * (w / 2 - 0.2), 1.35, v + t * (d / 2 - 0.2), 0.24, 2.7, 0.24);
      for (const t of [-1, 1]) put(white, u, 2.76, v + t * (d / 2 - 0.2), w + 0.6, 0.2, 0.24);
      for (let i = 0; i <= 14; i++) put(0xb48453, u - w / 2 + (i * w) / 14, 2.94, v, 0.1, 0.16, d + 0.8);
      put(granite, u, 0.52, v - 1.2, w - 1.4, 1.04, 0.8), put(white, u, 1.08, v - 1.2, w - 1.2, 0.09, 1);
      put(steel, u - 2, 1.2, v - 1.2, 1.3, 0.22, 0.6), put(dark, u - 2, 1.34, v - 1.2, 1.2, 0.08, 0.5);
      for (let i = 0; i < 4; i++) put(steel, u - 0.3 + i * 0.95, 0.38, v, 0.07, 0.72, 0.07, cylinder), put(accent, u - 0.3 + i * 0.95, 0.77, v, 0.42, 0.1, 0.42, disk);
      for (let i = 0; i < 6; i++) put([0x2f6f4f, 0x8a2f35, 0xd9b96f][i % 3], u + 1 + i * 0.28, 1.28, v - 1.35, 0.09, 0.32, 0.09, cylinder);
      for (const s of [-1, 1]) put(lanterns, u + s * 2, 2.4, v - 1, 0.3, 0.3, 0.3, ball);
    }
    zone(h.x, h.z, 1500);

    // ------------------------------------------------------ Beach and the pier
    for (const s of [-1, 1]) { const q = at(s * 12.75, 45); shades[k](q.x, height(q.x + 2.5, q.z), q.z, toWater, 1); }
    for (let i = 0; i < 3; i++) {
      // Kayaks on the sand
      const u = 20.5 + i * 1.5, q = at(u, 50), y = height(q.x, q.z);
      const tilt = new T.Quaternion().setFromEuler(new T.Euler(h.out * 0.15, 0, 0));
      add([accent, 0xf0c23a, 0x2f8fb0][i], q.x, y + 0.26, q.z, 0.78, 0.44, 3.9, ball, tilt), add(dark, q.x, y + 0.42, q.z, 0.42, 0.16, 1.1, ball, tilt);
    }
    {
      const top = pier.top, { head, half } = pier, tones = [0xb98d5d, 0xa9794b, 0xb48453];
      for (let v = pier.from, i = 0; v < head.from; v += 0.5, i++) put(tones[i % 3], 0, top - 0.06, v + 0.25, 2 * half, 0.12, 0.47);
      for (let v = head.from, i = 0; v < head.to - 0.01; v += 0.5, i++) put(tones[(i + 1) % 3], 0, top - 0.06, v + 0.25, 2 * head.half, 0.12, 0.47);
      const post = (u, v, up = 0.9) => { put(timber, u, top + up / 2 - 2.6, v, 0.3, 5.2 + up, 0.3, cylinder); put(white, u, top + up + 0.04, v, 0.36, 0.1, 0.36, cylinder); };
      for (let v = pier.from + 3; v < head.from; v += 4.4) for (const s of [-1, 1]) {
        post(s * (half + 0.1), v, 0.75);
        put(lanterns, s * (half + 0.1), top + 0.93, v, 0.2, 0.16, 0.2, cylinder);
        if (v + 4.4 < head.from) put(0xe9dcc0, s * (half + 0.1), top + 0.58, v + 2.2, 0.05, 0.05, 4.4);
      }
      for (const u of [-head.half, -3, 3, head.half]) for (const v of [head.from + 0.1, head.to - 0.1]) if (abs(u) > 4 || v > head.from + 1) post(u, v, abs(u) > 4 ? 0.8 : 0.1);
      // Beams below, seen from a boat
      for (const s of [-1, 1]) put(0x7a5433, s * (half - 0.3), top - 0.24, (pier.from + head.from) / 2, 0.2, 0.24, head.from - pier.from), put(0x7a5433, 0, top - 0.24, head.from + (s + 1) * 4.2 + 0.3, 2 * head.half - 0.3, 0.24, 0.2);
      for (const o of h.ladder) add(0xa9794b, o.x, o.top - 0.02, o.z, o.w, 0.1, o.d - 0.06);
      for (const s of [-1, 1]) put(steel, -5 + s * 1.6, top + 0.1, head.to + 0.5, 0.06, 2, 0.06, cylinder), put(steel, -5 + s * 1.6, top + 1.08, head.to, 0.06, 0.06, 1.1);
      // White cloth over the sun beds
      for (const u of [1.9, 8.4]) for (const v of [84.4, 88.4]) put(white, u, top + 1.25, v, 0.12, 2.5, 0.12);
      put(fabric, 5.15, top + 2.56, 86.4, 7, 0.07, 4.5);
      for (const o of h.loungers.filter((o) => o.y)) {
        add(timber, o.x, top + 0.17, o.z, 0.74, 0.12, 1.9), add(0xfaf6ec, o.x, top + 0.31, o.z, 0.7, 0.16, 1.9);
        add(accent, o.x, top + 0.43, o.z - h.out * 0.7, 0.56, 0.12, 0.34);
      }
      // A table with two chairs, and the lifebuoy
      put(white, -6.6, top + 0.72, 82.5, 1.1, 0.06, 1.1, disk), put(steel, -6.6, top + 0.36, 82.5, 0.08, 0.7, 0.08, cylinder);
      for (const s of [-1, 1]) put(accent, -6.6 + s * 1, top + 0.44, 82.5, 0.55, 0.08, 0.55), put(white, -6.6 + s * 1.25, top + 0.7, 82.5, 0.07, 0.56, 0.55), put(white, -6.6 + s, top + 0.2, 82.5, 0.4, 0.4, 0.4);
      put(white, 2.3, top + 0.7, 80.6, 0.12, 1.4, 0.12), put(0xe3482a, 2.3, top + 1.1, 80.5, 0.7, 0.7, 0.12, disk, new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), PI / 2));
      // The name on the way out
      for (const s of [-1, 1]) put(dark, s * 1.75, top + 1.55, pier.from + 1.2, 0.16, 3.1, 0.16);
      put(dark, 0, top + 3.1, pier.from + 1.2, 3.9, 0.66, 0.12);
      for (const s of [-1, 1]) { const q = at(0, pier.from + 1.2 + s * 0.09); sign(strings['pier_' + h.id], q.x, top + 3.1, q.z, 3.6, 0.56, '#26323a', '#f3cf8c', s > 0 ? toWater : toWater + PI); }
      yacht(h, [0xf8f5ec, 0x17324e, 0xf8f5ec, 0x2b2f35, 0xf8f5ec][k], accent);
      for (const s of [-1, 1]) put(0xe9dcc0, 11, top + 0.45, 84.5 + s * 2, 4.2, 0.05, 0.05);
    }
    extra(h, { put, sheet, ring, at, accent });
    const end = at(0, 68);
    zone(end.x, end.z, 1300);
  });

  // ------------------------------------------------------------------ Yachts
  // 15 metres, with two decks. The bow looks out to the lake.
  function yacht(h, tone, accent) {
    const { x, z, w, d: L } = h.yacht, s = h.out, n = 18, p = [], index = [], W = w * 0.86;
    for (let k = 0; k <= n; k++) {
      const t = k / n, half = (W / 2) * (t < 0.5 ? 1 : cos(((t - 0.5) / 0.5) * PI * 0.5) ** 0.66 + 0.015), up = 1.55 + 0.75 * t * t;
      for (const [q, y] of [[-1, up], [-0.86, 0.5], [-0.6, -0.1], [0, -0.7], [0.6, -0.1], [0.86, 0.5], [1, up]]) p.push(q * half, y, (t - 0.5) * L);
      if (k) for (let j = 0; j < 6; j++) { const c = k * 7 + j; index.push(c - 7, c, c - 6, c - 6, c, c + 1); }
    }
    index.push(0, 1, 6, 1, 5, 6, 1, 2, 5, 2, 4, 5, 2, 3, 4);
    const hull = new T.BufferGeometry();
    hull.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    hull.setAttribute('uv', new T.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2));
    hull.setIndex(index);
    hull.computeVertexNormals();
    const put = (m, u, y, v, a, b, c, geo = cube) => add(m, x + u, sea + y, z + s * v, a, b, c, geo, s > 0 ? 0 : PI);
    put(new T.MeshStandardMaterial({ color: tone, roughness: 0.25, metalness: 0.1, side: T.DoubleSide }), 0, 0, 0, 1, 1, 1, hull);
    // Decks, cabins with a band of windows, and the bridge on top
    put(0xc79a62, 0, 1.5, -1.9, W * 0.92, 0.08, L * 0.7), put(0xc79a62, 0, 1.72, L * 0.24, W * 0.62, 0.08, L * 0.26);
    put(white, 0, 2.25, -0.3, W * 0.72, 1.5, L * 0.48), put(glass, 0, 2.45, -0.3, W * 0.735, 0.62, L * 0.47), put(glass, 0, 2.35, L * 0.235, W * 0.58, 0.72, 0.5);
    put(white, 0, 3.08, -0.9, W * 0.84, 0.16, L * 0.6);
    put(white, 0, 3.55, 0.2, W * 0.5, 0.85, L * 0.2), put(glass, 0, 3.72, 0.35, W * 0.515, 0.42, L * 0.2);
    put(white, 0, 4.9, -0.9, W * 0.66, 0.12, L * 0.3);
    for (const k of [-1, 1]) for (const v of [-2.9, 0.9]) put(steel, k * W * 0.3, 4.1, v, 0.08, 1.7, 0.08, cylinder);
    put(accent, 0, 3.34, -3.4, W * 0.56, 0.36, 1), put(0xfaf6ec, 0, 1.76, -L * 0.37, W * 0.6, 0.42, 1);
    put(accent, 0, 1.02, -L * 0.5 - 0.02, W * 0.8, 0.14, 0.05);
    put(0xc79a62, 0, 0.35, -L * 0.5 - 0.5, W * 0.84, 0.12, 1.1);
    put(steel, 0, 5.9, -0.6, 0.06, 2, 0.06, cylinder), put(white, 0, 5.3, -0.6, 0.8, 0.26, 0.8, ball);
    for (const k of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const t = 0.52 + i * 0.07, half = (W / 2) * (cos(((t - 0.5) / 0.5) * PI * 0.5) ** 0.66), up = 1.55 + 0.75 * t * t;
        put(steel, k * half * 0.96, up + 0.4, (t - 0.5) * L, 0.04, 0.8, 0.04, cylinder);
      }
      for (let i = 0; i < 4; i++) put(glass, k * (W / 2 + 0.005) * 0.985, 1.02, -4.6 + i * 1.5, 0.05, 0.26, 0.8, ball);
      // Fenders
      for (const v of [-4, 0]) put(0xf7f3ea, k * (W / 2 + 0.14), 0.75, v, 0.26, 0.8, 0.26, ball);
    }
  }

  // ------------------------------------------------ What only one house has
  function extra(h, { put, sheet, ring, at, accent }) {
    const { u, v } = layout.extra;
    if (h.extra === 'padel') {
      const { w, d, h: H } = padel;
      sheet(granite, u, v, w + 1.6, d + 1.6, 0.02, 4), sheet(blue, u, v, w, d, 0.03);
      const line = (a, b, c, e) => sheet(paint, u + a, v + b, c, e, 0.044);
      for (const s of [-1, 1]) line(0, s * 6.95, w, 0.07);
      line(0, 0, 0.07, 13.9);
      for (const s of [-1, 1]) {
        put(clear, u, H / 2, v + (s * d) / 2, w, H, 0.06, cube, 0, 'plate');
        for (let i = 0; i <= 5; i++) put(dark, u - w / 2 + i * 2, H / 2 + 0.3, v + (s * d) / 2, 0.08, H + 0.6, 0.08);
        for (const t of [-1, 1]) {
          put(clear, u + (s * w) / 2, H / 2, v + t * (d / 2 - 4), 0.06, H, 8, cube, 0, 'plate');
          for (let i = 0; i <= 4; i++) put(dark, u + (s * w) / 2, H / 2, v + t * (d / 2 - i * 2), 0.08, H, 0.08);
          put(dark, u + s * (w / 2 + 0.5), 3, v + t * 5, 0.12, 6, 0.12, cylinder), put(light, u + s * (w / 2 - 0.1), 6, v + t * 5, 1.1, 0.1, 0.34);
        }
        put(dark, u + (s * w) / 2, H, v, 0.07, 0.07, d), put(dark, u, H, v + (s * d) / 2, w, 0.07, 0.07);
      }
      put(clear, u, 0.44, v, w, 0.84, 0.03, cube, 0, 'plate'), put(paint, u, 0.88, v, w, 0.07, 0.05);
    } else if (h.extra === 'zen') {
      sheet(raked, u, v, 14, 22, 0.03, 2.2);
      for (const s of [-1, 1]) put(timber, u, 0.1, v + s * 11, 14.3, 0.22, 0.2), put(timber, u + s * 7.1, 0.1, v, 0.2, 0.22, 22.2);
      for (const [a, b, r] of [[-3, -6, 2.2], [2.6, 1, 1.6], [-1.5, 7, 1.9]]) {
        for (let i = 1; i < 5; i++) ring(i % 2 ? paint : raked, u + a, v + b, r * 0.8 + i * 0.34, 0.033 + i * 0.001, 2, r * 0.8 + i * 0.34 - 0.16);
        put(0x6f7470, u + a, 0.5, v + b, r, r * 0.95, r * 0.8, ball, 0.4), put(0x82877f, u + a + r * 0.5, 0.25, v + b + 0.5, r * 0.6, 0.7, r * 0.6, ball), put(0x4f7a3c, u + a - 0.5, 0.1, v + b, r * 1.25, 0.3, r * 1.1, ball);
      }
      // A red gate and a stone lantern
      for (const s of [-1, 1]) put(0xb7342a, u + s * 1.7, 1.6, v - 9.4, 0.3, 3.2, 0.3, cylinder);
      put(0xb7342a, u, 2.7, v - 9.4, 4.2, 0.24, 0.26), put(0xb7342a, u, 3.3, v - 9.4, 5.2, 0.26, 0.36), put(dark, u, 3.5, v - 9.4, 5.6, 0.14, 0.5);
      put(0x8d9088, u + 4.6, 0.5, v + 7, 0.34, 1, 0.34, cylinder), put(0x8d9088, u + 4.6, 1.05, v + 7, 0.9, 0.14, 0.9), put(lanterns, u + 4.6, 1.33, v + 7, 0.46, 0.44, 0.46), put(0x8d9088, u + 4.6, 1.66, v + 7, 1.1, 0.22, 1.1, bowl);
      const q = at(u + 4, v - 5);
      tree(q.x, q.z, 0, 0.55, true, false, rng);
    } else if (h.extra === 'helipad') {
      ring(granite, u + 0.4, v, 9.2, 0.03, 4), ring(paint, u + 0.4, v, 8.4, 0.044, 4, 7.9);
      for (const s of [-1, 1]) sheet(paint, u + 0.4 + s * 2, v, 0.9, 6.4, 0.046);
      sheet(paint, u + 0.4, v, 3.2, 0.9, 0.046);
      for (let i = 0; i < 12; i++) put(i % 3 ? 0x2dbf8a : lanterns, u + 0.4 + 8.8 * cos((i * PI) / 6), 0.1, v + 8.8 * sin((i * PI) / 6), 0.26, 0.16, 0.26, disk);
      put(dark, u - 7.4, 2, v + 12, 0.1, 4, 0.1, cylinder), put(0xe3682a, u - 6.7, 3.8, v + 12, 1.4, 0.4, 0.4);
    } else if (h.extra === 'golf') {
      ring(mown, u, v - 3, 8, 0.02, 4), ring(green, u, v - 3, 5.6, 0.03, 3);
      ring(raked, u + 4.5, v + 9, 3.4, 0.03, 2), ring(raked, u - 4, v + 10.5, 2.6, 0.03, 2);
      for (const [a, b] of [[-2, -6], [2.6, -1.4], [-1, 0.4]]) {
        ring(blue, u + a, v + b, 0.14, 0.05, 2);
        put(white, u + a, 1.05, v + b, 0.04, 2.1, 0.04, cylinder), put(accent, u + a + 0.3, 1.88, v + b, 0.6, 0.36, 0.03);
      }
      for (let i = 0; i < 5; i++) put(white, u - 3 + i * 0.5, 0.08, v + 4 + (i % 2) * 0.3, 0.1, 0.1, 0.1, ball);
      // A little cart
      put(white, u + 6, 0.62, v + 5, 1.2, 0.4, 2.3), put(accent, u + 6, 0.92, v + 4.8, 1.1, 0.2, 0.7), put(white, u + 6, 1.95, v + 5, 1.3, 0.07, 2);
      for (const s of [-1, 1]) for (const t of [-1, 1]) put(dark, u + 6 + s * 0.55, 1.35, v + 5 + t * 0.85, 0.05, 1.2, 0.05), put(dark, u + 6 + s * 0.5, 0.25, v + 5 + t * 0.75, 0.2, 0.48, 0.48, ball);
    } else if (h.extra === 'cinema') {
      sheet(planks, u, v + 4, 10, 13, 0.03, 2.4);
      put(dark, u, 2.9, v - 10, 9, 5.4, 0.3);
      const q = at(u, v - 9.82), map = canvas(768, 432, (c) => {
        // A sunset over the lake
        const sky = c.createLinearGradient(0, 0, 0, 432);
        [[0, '#27235a'], [0.35, '#a13e7a'], [0.56, '#ff9a52'], [0.6, '#ffd28a'], [0.61, '#2f5f7c'], [1, '#0b2b3c']].forEach((o) => sky.addColorStop(...o));
        c.fillStyle = sky, c.fillRect(0, 0, 768, 432);
        c.fillStyle = '#fff0c2', c.beginPath(), c.arc(500, 236, 42, 0, 2 * PI), c.fill();
        c.fillStyle = '#1b1838', c.beginPath(), c.moveTo(0, 262);
        for (let x = 0; x <= 768; x += 24) c.lineTo(x, 236 - 34 * abs(sin(x / 97)) - 16 * abs(sin(x / 31)));
        c.lineTo(768, 262), c.fill();
        c.fillStyle = '#ffd9a055';
        for (let i = 0; i < 26; i++) c.fillRect(470 - i * 2 + 14 * sin(i), 268 + i * 6, 60 + i * 3, 2);
      });
      add(new T.MeshBasicMaterial({ map }), q.x, 3, q.z, 8.4, 4.7, 1, new T.PlaneGeometry(), h.out > 0 ? 0 : PI);
      for (const t of cinemaRows) {
        put(0x6b2f3c, u, 0.28, v + t, 7.6, 0.4, 1), put(0x7d3947, u, 0.66, v + t + 0.45, 7.6, 0.6, 0.24);
        for (const [i, p] of pillows.entries()) put([accent, 0xf7f3ea][i % 2], u + p, 0.63, v + t + 0.2, 0.5, 0.34, 0.2);
      }
      // Lights on a string
      for (const s of [-1, 1]) for (const t of [-2, 10.6]) put(dark, u + s * 5, 1.9, v + t, 0.09, 3.8, 0.09, cylinder);
      for (const s of [-1, 1]) for (let i = 0; i <= 12; i++) put(lanterns, u + s * 5, 3.7 - 0.5 * sin((i * PI) / 12), v - 2 + i * 1.05, 0.13, 0.17, 0.13, ball);
    }
  }

  let language;
  return (q, day, t) => {
    const next = document.documentElement.lang.slice(0, 2), lang = max(0, ['en', 'pt', 'ja'].indexOf(next));
    const near = q.z > 1200 && q.z < 5600 && q.x < 1200 && q.x > -3600;
    for (const o of zones) o.parts.visible = near && hypot(o.x - q.x, o.z - q.z) < o.range;
    for (const o of signs) {
      const on = near && hypot(o.x - q.x, o.z - q.z) < 420;
      if (o.on === on && language === next) continue;
      o.on = on;
      o.all.forEach((m, i) => (m.visible = on && i === lang));
    }
    language = next;
    for (const o of [...fires, ...fountains]) (o.group ?? o.sprays).visible = near && hypot(o.x - q.x, o.z - q.z) < 320;
    if (!near) return;
    const night = 1 - day;
    lanterns.emissiveIntensity = 0.15 + 2.3 * night;
    water.emissiveIntensity = 0.12 + 0.8 * night;
    jet.emissiveIntensity = 0.1 + 0.6 * night;
    for (const { group } of fires) if (group.visible) group.children.forEach((o, i) => (o.scale.y = 0.6 + 0.3 * sin(t * (7 + i) + i * 2), o.position.y = 0.5 + o.scale.y / 2));
    for (const { sprays } of fountains) if (sprays.visible) sprays.children.forEach((o, i) => { const H = o.userData.H * (1 + 0.14 * sin(t * 3.1 + i * 1.7)); o.scale.y = H; o.position.y = o.userData.y + H / 2; });
  };
}
