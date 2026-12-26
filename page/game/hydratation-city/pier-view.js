import * as T from 'three';
import { height, random, terrain } from './world.js';
import { sea } from './shore.js';
import {
  X, access, arches, bollards, cabin, carouselAngle, coasterAt, enclosures, freeSeat, gangway, head, horse, lookout, park, pierHeight, pierLamps, pierSeats,
  pillars, pontoon, rails, rideClock, rides, seatPose, shipAngle, stalls, tables, telescopes, top, towerHeight, track, trackLength, train, walkway, wheelAngle,
} from './pier.js';
import { strings } from './strings.js';
import { entrance, prototypeFor } from './shore-models.js';

// The pier with its amusement park. What stands still is one geometry for each
// finish; what moves follows from the tick, like the people who sit in it.
const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
const TAU = 2 * PI;
const ivory = 0xfff4dc, teal = 0x008f7d, deepTeal = 0x006056, navy = 0x16324a, coral = 0xf4573d, amber = 0xf6b52e, sky = 0x3fa7d6, rose = 0xe8568c, steel = 0xc3ccd0, timber = 0x9a6a42;
const bright = [coral, amber, teal, sky, rose];
const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 10, 7), dot = new T.IcosahedronGeometry(1, 0);
const tubes = new Map();
const tube = (n, cone = 1) => {
  const key = n + '-' + cone;
  if (!tubes.has(key)) tubes.set(key, new T.CylinderGeometry(cone, 1, 1, n));
  return tubes.get(key);
};
const matrix = new T.Matrix4(), normals = new T.Matrix3(), v = new T.Vector3(), quat = new T.Quaternion(), euler = new T.Euler(), size = new T.Vector3(), up = new T.Vector3(0, 1, 0);

// Pieces of any shape collected into one geometry for each finish.
class Kit {
  finishes = new Map();
  shape(finish, color, geo, x, y, z, w, h, d, turn) {
    if (geo === dot) w *= 1.35, h *= 1.35, d *= 1.35;
    if (!this.finishes.has(finish)) this.finishes.set(finish, { p: [], n: [], c: [], index: [] });
    const o = this.finishes.get(finish), base = o.p.length / 3, { position, normal } = geo.attributes, tone = new T.Color(color);
    if (turn?.isQuaternion) quat.copy(turn);
    else quat.setFromEuler(euler.set(turn?.x ?? 0, turn?.y ?? 0, turn?.z ?? 0, 'YZX'));
    matrix.compose(v.set(x, y, z), quat, size.set(w, h, d));
    normals.getNormalMatrix(matrix);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrix);
      o.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, i).applyNormalMatrix(normals);
      o.n.push(v.x, v.y, v.z);
      o.c.push(tone.r, tone.g, tone.b);
    }
    for (const i of geo.index?.array ?? position.array.keys()) if (geo.index || i < position.count) o.index.push(base + i);
    return this;
  }
  box(f, c, x, y, z, w, h, d, turn) { return this.shape(f, c, cube, x, y, z, w, h, d, turn); }
  post(f, c, x, y, z, r, h, cone = 1, n = 12, turn) { return this.shape(f, c, tube(n, cone), x, y, z, r, h, r, turn); }
  ball(f, c, x, y, z, w, h = w, d = w) { return this.shape(f, c, ball, x, y, z, w, h, d); }
  bar(f, c, a, b, r, n = 6) {
    const way = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), long = way.length();
    return this.shape(f, c, tube(n), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, long, r, new T.Quaternion().setFromUnitVectors(up, way.divideScalar(long)));
  }
  line(f, c, points, r, n) {
    for (let i = 1; i < points.length; i++) this.bar(f, c, points[i - 1], points[i], r, n);
    return this;
  }
  geometry(finish) {
    const { p, n, c, index } = this.finishes.get(finish), g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.setIndex(index);
    return g;
  }
}

export function pierView({ scene, add, flush, label, canvas, white: lamp, cylinder }) {
  const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const gloss = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25 });
  // At night the park is lit from many lamps. Everything in it keeps a part of
  // its own colour, without a real light for each of them.
  const lights = { value: 0 };
  const floodlit = (m) => {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.parkLights = lights;
      shader.fragmentShader = 'uniform float parkLights;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.56) * parkLights;');
    };
    return m;
  };
  floodlit(matte);
  floodlit(gloss);
  const pane = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.36, depthWrite: false });
  // Bulbs in four groups that take turns
  const bulbs = [0, 1, 2, 3].map(() => new T.MeshBasicMaterial({ vertexColors: true }));
  const finishes = { matte, gloss, pane, lit0: bulbs[0], lit1: bulbs[1], lit2: bulbs[2], lit3: bulbs[3] };
  const root = new T.Group(), near = new T.Group();
  scene.add(root);
  root.add(near);
  function assemble(kit, parent, instances = 0) {
    return [...kit.finishes.keys()].map((key) => {
      const g = kit.geometry(key), lit = key.startsWith('lit');
      const o = instances ? new T.InstancedMesh(g, finishes[key], instances) : new T.Mesh(g, finishes[key]);
      o.castShadow = !lit && key !== 'pane';
      o.receiveShadow = !lit;
      if (instances) o.frustumCulled = false;
      parent.add(o);
      return o;
    });
  }
  const rng = random(5028);
  const lit = (i) => 'lit' + (((i % 4) + 4) % 4);

  // ------------------------------------------------------------------ Decks
  const boards = canvas(512, 512, (c) => {
    const r = random(77);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = ['#a78a68', '#b19472', '#9b7f5f', '#b89d7c', '#a3866a'][floor(r() * 5)];
      c.fillRect(0, i * 32, 512, 32);
      c.fillStyle = '#5a432c38';
      for (let k = 0; k < 16; k++) c.fillRect(r() * 512, i * 32 + 3 + r() * 26, 30 + r() * 110, 1);
      c.fillStyle = '#3d2c1c';
      c.fillRect(0, i * 32 + 30, 512, 2);
      const joint = r() * 512;
      c.fillRect(joint, i * 32, 2, 32);
      c.fillStyle = '#2f261f';
      for (const u of [joint - 7, joint + 7]) for (const w of [8, 22]) c.fillRect(u, i * 32 + w, 3, 3);
    }
  });
  boards.wrapS = boards.wrapT = T.RepeatWrapping;
  boards.anisotropy = 8;
  const planks = floodlit(new T.MeshStandardMaterial({ map: boards, roughness: 0.86 }));
  const blocksMap = canvas(512, 256, (c) => {
    const r = random(91);
    c.fillStyle = '#8b8372';
    c.fillRect(0, 0, 512, 256);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) {
      const tone = 150 + floor(r() * 38);
      c.fillStyle = `rgb(${tone + 12},${tone + 2},${tone - 18})`;
      c.fillRect(i * 128 + (j % 2) * 64 + 3, j * 64 + 3, 122, 58);
    }
    c.fillStyle = '#00000014';
    for (let k = 0; k < 900; k++) c.fillRect(r() * 512, r() * 256, 4, 3);
  });
  blocksMap.wrapS = blocksMap.wrapT = T.RepeatWrapping;
  const masonry = new T.MeshStandardMaterial({ map: blocksMap, roughness: 0.92, side: T.DoubleSide });
  function sheet(material, faces, unit) {
    const p = [], uv = [], index = [];
    for (const [corners, wall] of faces) {
      const n = p.length / 3;
      for (const [x, y, z] of corners) {
        p.push(x, y, z);
        uv.push(...(wall ? [(x + z) / unit, y / unit] : [x / unit, z / unit]));
      }
      index.push(n, n + 2, n + 1, n, n + 3, n + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    const o = new T.Mesh(g, material);
    o.receiveShadow = true;
    root.add(o);
  }
  const lift = 0.006, flat = ({ x0, x1, z0, z1, y }, up_ = lift) => [[[x0, y + up_, z0], [x1, y + up_, z0], [x1, y + up_, z1], [x0, y + up_, z1]]];
  const slope = (s) => (s.axis === 'z' ? [[[s.x0, s.y + 0.02, s.z0], [s.x1, s.y + 0.02, s.z0], [s.x1, s.to + lift, s.z1], [s.x0, s.to + lift, s.z1]]]
    : [[[s.x0, s.y + lift, s.z0], [s.x1, s.to + lift, s.z0], [s.x1, s.to + lift, s.z1], [s.x0, s.y + lift, s.z1]]]);
  sheet(planks, [flat(walkway), flat(park), flat(head), flat(pontoon), slope(access), slope(gangway)], 4.8);
  // On the sand the pier rests on a wall of stone, further out on piles.
  const quay = 5000, faces = [];
  function wall(x0, z0, x1, z1) {
    const n = max(1, round(hypot(x1 - x0, z1 - z0) / 6));
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n].map((t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
      const at = ([x, z]) => pierHeight(x, z) ?? top, under = ([x, z]) => min(terrain(x, min(z, 4999)), at([x, z])) - 0.7;
      faces.push([[[a[0], at(a), a[1]], [b[0], at(b), b[1]], [b[0], under(b), b[1]], [a[0], under(a), a[1]]], true]);
    }
  }
  wall(X - 8, 4849, X - 8, quay);
  wall(X + 8, 4849, X + 8, park.z0);
  wall(X + 8, park.z0, park.x1, park.z0);
  wall(park.x1, park.z0, park.x1, quay);
  wall(X - 8, quay, park.x1, quay);
  sheet(masonry, faces, 4);

  const kit = new Kit(), small = new Kit();
  // Edge beams, and what carries the deck above the water
  for (const s of [walkway, park, head]) {
    const from = max(s.z0, quay);
    kit.box('matte', 0x6d4f35, (s.x0 + s.x1) / 2, top - 0.22, (from + s.z1) / 2, s.x1 - s.x0 - 0.02, 0.4, s.z1 - from);
    const across = max(1, round((s.x1 - s.x0 - 1.6) / 8)), along = max(1, round((s.z1 - from - 1.6) / 8));
    for (let i = 0; i <= across; i++) for (let j = 0; j <= along; j++) {
      const x = s.x0 + 0.8 + ((s.x1 - s.x0 - 1.6) * i) / across, z = from + 0.8 + ((s.z1 - from - 1.6) * j) / along;
      add(0x5d4633, x, (top - 0.4 + sea - 2.6) / 2, z, 0.62, top - 0.4 - sea + 2.6, 0.62, cylinder);
      add(0x3c4a3f, x, sea + 0.25, z, 0.68, 0.9, 0.68, cylinder);
    }
  }
  kit.box('matte', 0xe9e2d2, (pontoon.x0 + pontoon.x1) / 2, pontoon.y - 0.28, (pontoon.z0 + pontoon.z1) / 2, pontoon.x1 - pontoon.x0, 0.56, pontoon.z1 - pontoon.z0);
  for (let x = pontoon.x0 + 3; x < pontoon.x1 - 1; x += 6) for (const z of [pontoon.z0 + 0.14, pontoon.z1 - 0.14])
    small.box('matte', 0x222a30, x, pontoon.y - 0.18, z + (z > 5141 ? 0.2 : -0.2), 1.3, 0.34, 0.16);
  // Fingers between the boats, and the posts they are tied to
  const { berth } = { berth: { z: 5152, xs: [-64, -57, -50, -43, -36] } };
  for (const u of [-67.5, -60.5, -53.5, -46.5, -39.5, -32.5]) {
    kit.box('matte', 0xb48a5e, X + u, pontoon.y - 0.06, 5149.6, 0.9, 0.12, 7.4);
    kit.post('matte', 0x5d4633, X + u, sea + 1.1, 5153.1, 0.17, 6.4, 1, 10);
    kit.post('matte', ivory, X + u, sea + 4.4, 5153.1, 0.21, 0.2, 0.4, 10);
  }
  for (const u of berth.xs) for (const k of [-1.1, 1.1]) small.post('gloss', 0x2c3a44, X + u + k, pontoon.y + 0.16, 5145.6, 0.1, 0.32, 1.3, 8);

  // Railings: posts, a handrail of wood and three bars
  for (const { x, z, w, d, along, ends } of rails) {
    const long = along === 'x' ? w : d, at = (t) => (along === 'x' ? [x + (t - 0.5) * long, z] : [x, z + (t - 0.5) * long]), y = (t) => ends[0] + (ends[1] - ends[0]) * t;
    const point = (t, up_) => { const [px, pz] = at(t); return [px, y(t) + up_, pz]; };
    for (const t of long > 2.6 ? [0, 0.5] : [0]) { const [px, , pz] = point(t, 0); small.box('matte', deepTeal, px, y(t) + 0.5, pz, 0.09, 1, 0.09); }
    small.bar('matte', 0xc08a55, point(0, 1.02), point(1, 1.02), 0.062, 6);
    for (const h of [0.28, 0.52, 0.76]) small.bar('gloss', 0xe7eceb, point(0, h), point(1, h), 0.018, 4);
  }
  for (const { x, z } of bollards) {
    const y = height(x, z);
    small.post('matte', navy, x, y + 0.44, z, 0.15, 0.88, 0.85, 12).ball('matte', navy, x, y + 0.88, z, 0.14).post('matte', amber, x, y + 0.7, z, 0.152, 0.1, 1, 12);
  }
  // Benches, with a bin now and then
  for (const [i, { x, z, a }] of pierSeats.entries()) {
    const y = height(x, z), turn = { y: -a }, C = cos(a), S = sin(a), at = (u, w) => [x + u * C - w * S, z + u * S + w * C];
    for (let k = 0; k < 4; k++) { const [px, pz] = at(-0.2 + k * 0.135, 0); small.box('matte', 0xa9733f, px, y + 0.49, pz, 0.115, 0.06, 2.4, turn); }
    for (let k = 0; k < 3; k++) { const [px, pz] = at(-0.33 - k * 0.03, 0); small.box('matte', 0xa9733f, px, y + 0.66 + k * 0.13, pz, 0.05, 0.1, 2.4, turn); }
    for (const w of [-1, 1]) { const [px, pz] = at(-0.05, w); small.box('gloss', 0x24434a, px, y + 0.23, pz, 0.6, 0.46, 0.08, turn); }
    if (i % 2) continue;
    const [px, pz] = at(-0.1, 1.75);
    small.post('matte', teal, px, y + 0.44, pz, 0.26, 0.88, 1.1, 14).post('matte', ivory, px, y + 0.92, pz, 0.31, 0.09, 1, 14);
  }
  // Lamps. The flat white disc gives light at night.
  const heads = [];
  for (const { x, z } of pierLamps) {
    const y = height(x, z);
    small.post('gloss', deepTeal, x, y + 0.2, z, 0.17, 0.4, 0.7, 10).post('gloss', deepTeal, x, y + 2.2, z, 0.07, 4.2, 0.8, 8);
    small.post('gloss', deepTeal, x, y + 4.46, z, 0.52, 0.34, 0.24, 16).ball('gloss', amber, x, y + 4.7, z, 0.1);
    add(lamp, x, y + 4.26, z, 0.82, 0.1, 0.82, cylinder);
    heads.push({ x, y: y + 4.2, z });
  }
  // Strings of coloured bulbs from lamp to lamp along the walkway
  const rows = [-1, 1].map((s) => heads.filter((o) => abs(o.x - X - s * 7.5) < 0.1));
  let count = 0;
  for (const row of rows) for (let i = 1; i < row.length; i++) {
    const [a, b] = [row[i - 1], row[i]], long = b.z - a.z;
    if (long > 60 || (a.x > X && a.z < 4960 && b.z > 5090)) continue;
    const n = ceil(long / 1.5), at = (t) => [a.x, a.y + (b.y - a.y) * t - 1.3 * 4 * t * (1 - t) * min(1, long / 40) - 0.05, a.z + long * t];
    const wire = Array.from({ length: 13 }, (_, k) => at(k / 12));
    small.line('matte', 0x25303a, wire, 0.014, 3);
    for (let k = 1; k < n; k++) small.shape(lit(count++), [0xffe2a0, 0xff7a5c, 0x7fe0d0, 0xffc94f][k % 4], dot, ...at(k / n).map((q, j) => q - (j === 1 ? 0.09 : 0)), 0.075, 0.095, 0.075);
  }

  // The words in three languages, one of them shown at a time
  const signs = [];
  function sign(words, x, y, z, w, h, bg, fg, a, parent = near) {
    signs.push(words.map((text) => label(parent, text.toUpperCase(), x, y, z, w, h, bg, fg, a)));
  }
  function star(k, finish, color, x, y, z, r, thick, turn) {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = PI / 2 + (i * PI) / 5, q = i % 2 ? 0.52 : 1;
      s[i ? 'lineTo' : 'moveTo'](q * cos(a), q * sin(a));
    }
    const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
    g.translate(0, 0, -0.5);
    k.shape(finish, color, g, x, y, z, r, r, thick, turn);
  }
  // Arch with a name: two striped towers, the panel, bulbs around it and a star
  for (const [n, { posts, h }] of arches.entries()) {
    const [a, b] = posts, along = n ? 'z' : 'x', y = height(a.x, a.z), mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, wide = hypot(b.x - a.x, b.z - a.z) - 0.7, turn = n ? -PI / 2 : 0;
    for (const o of posts) {
      for (let k = 0; k < 8; k++) kit.post('gloss', k % 2 ? ivory : n ? coral : teal, o.x, y + ((k + 0.5) * h) / 8, o.z, 0.32, h / 8, 1, 18);
      kit.post('gloss', navy, o.x, y + h + 0.5, o.z, 0.42, 1, 0.1, 18).post('gloss', amber, o.x, y + h, o.z, 0.44, 0.12, 1, 18);
      star(kit, lit(n), 0xffd86b, o.x, y + h + 1.3, o.z, 0.42, 0.14, { y: turn });
    }
    const high = n ? 1.3 : 1.62, cy = y + h - high / 2 - 0.15;
    kit.box('gloss', navy, mid.x, cy, mid.z, along === 'x' ? wide : 0.3, high + 0.34, along === 'x' ? 0.3 : wide);
    kit.box('gloss', n ? coral : teal, mid.x, cy + high / 2 + 0.28, mid.z, along === 'x' ? wide : 0.42, 0.18, along === 'x' ? 0.42 : wide);
    // The top edge is an arc of stars.
    for (let k = -4; k <= 4; k++) {
      const u = (k / 4.6) * (wide / 2), rise = 1.05 * sqrt(1 - (k / 5) ** 2);
      star(kit, lit(k + 8), k ? [0xffc94f, 0xff8066][abs(k) % 2] : 0xfff0a8, mid.x + (along === 'x' ? u : 0), cy + high / 2 + 0.2 + rise, mid.z + (along === 'x' ? 0 : u), k ? 0.32 : 0.78, 0.16, { y: turn });
      if (k) kit.post('gloss', navy, mid.x + (along === 'x' ? u : 0), cy + high / 2 + 0.2 + rise / 2, mid.z + (along === 'x' ? 0 : u), 0.04, rise, 1, 6);
    }
    for (let k = 0; k < 44; k++) for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const u = -wide / 2 + (wide * (k + 0.5)) / 44, off = s * 0.17;
      small.shape(lit(k), 0xffd98a, dot, mid.x + (along === 'x' ? u : off), cy + e * (high / 2 + 0.08), mid.z + (along === 'x' ? off : u), 0.05, 0.05, 0.05);
    }
    for (const s of [-1, 1]) sign(strings[n ? 'starfishPark' : 'mareAlta'], mid.x + (along === 'x' ? 0 : s * 0.156), cy, mid.z + (along === 'x' ? s * 0.156 : 0), wide - 0.3, high - 0.1, n ? '#a3233d' : '#0b5a66', '#fff3c4', along === 'x' ? (s > 0 ? 0 : PI) : (s * PI) / 2, root);
  }

  // ------------------------------------------------------------------ Stalls
  const wares = { hotdog: coral, candy: rose, soda: sky, toss: amber, darts: teal };
  for (const s of stalls) {
    const { x, z, a, kind, h } = s, tone = wares[kind], C = cos(a), S = sin(a), turn = { y: -a }, front = 1.5, wide = 4.4;
    // u to the front, w to the side
    const put = (finish, c, u, y, w, l, t, b) => small.box(finish, c, x + u * C - w * S, top + y, z + u * S + w * C, l, t, b, turn);
    put('matte', ivory, -1.42, h / 2, 0, 0.14, h, wide);
    for (const w of [-1, 1]) {
      put('matte', ivory, 0, h / 2, w * (wide / 2 - 0.07), 2.96, h, 0.14);
      put('matte', tone, 0, 0.55, w * (wide / 2 - 0.02), 2.98, 1.1, 0.1);
    }
    put('matte', tone, front - 0.1, 0.52, 0, 0.16, 1.04, wide);
    for (let k = -4; k <= 4; k++) put('matte', ivory, front - 0.01, 0.5, k * 0.48, 0.05, 0.86, 0.16);
    put('matte', 0xc99a63, front - 0.12, 1.08, 0, 0.7, 0.08, wide + 0.1);
    put('matte', tone, 0, h + 0.05, 0, 3.1, 0.12, wide + 0.12);
    // Striped awning with a scalloped edge
    for (let k = 0; k < 11; k++) {
      const w = (k - 5) * 0.42, c = k % 2 ? ivory : tone;
      small.box('matte', c, x + (front + 0.45) * C - w * S, top + h - 0.42, z + (front + 0.45) * S + w * C, 1.35, 0.05, 0.42, { y: -a, z: -0.5 });
      put('matte', c, front + 1.04, h - 0.84, w, 0.05, 0.26, 0.4);
    }
    // The sign over it
    put('gloss', navy, front - 0.1, h + 0.55, 0, 0.14, 0.86, wide - 0.5);
    sign(strings['stall_' + kind], x + (front - 0.015) * C, top + h + 0.55, z + (front - 0.015) * S, wide - 0.66, 0.7, '#' + new T.Color(tone).multiplyScalar(0.55).getHexString(), '#fff8dc', PI / 2 - a);
    for (let k = 0; k < 10; k++) small.shape(lit(k), 0xffe0a0, dot, x + front * C - (k - 4.5) * 0.42 * S, top + h + 0.08, z + front * S + (k - 4.5) * 0.42 * C, 0.05, 0.05, 0.05);
    put('lit0', 0xffe7b8, -0.2, h - 0.1, 0, 1.6, 0.05, 2.6);
    const thing = (u, y, w) => [x + u * C - w * S, top + y, z + u * S + w * C];
    if (kind === 'hotdog') {
      put('gloss', steel, 0.7, 1.3, -1, 0.7, 0.4, 1.2);
      for (let k = 0; k < 5; k++) small.ball('matte', 0xb5502f, ...thing(0.6 + (k % 2) * 0.2, 1.54, -1.4 + k * 0.2), 0.05, 0.05, 0.16);
      small.post('matte', 0xe0322a, ...thing(1.2, 1.26, 0.7), 0.05, 0.28, 0.5, 8).post('matte', 0xf2c230, ...thing(1.2, 1.26, 0.95), 0.05, 0.28, 0.5, 8);
    } else if (kind === 'candy') {
      for (let k = 0; k < 7; k++) {
        const at = thing(1.05, 1.78, -1.5 + k * 0.5);
        small.post('matte', ivory, at[0], at[1] - 0.45, at[2], 0.015, 0.6, 1, 5);
        if (k % 2) small.ball('gloss', 0xc7202f, at[0], at[1] - 0.12, at[2], 0.12);
        else small.ball('matte', [0xffa9cf, 0xa9d8ff][(k / 2) % 2], ...at, 0.24, 0.3, 0.24);
      }
    } else if (kind === 'soda') {
      for (let k = 0; k < 8; k++) small.post('gloss', bright[k % 5], ...thing(1.1, 1.3, -1.5 + k * 0.42), 0.09, 0.36, 1.1, 10);
      put('gloss', steel, -1, 1.5, 0.4, 0.6, 1.5, 2);
    } else {
      // Prizes: bears on the back wall
      for (let k = 0; k < 10; k++) {
        const c = [0xa8703d, 0xf0b9c8, 0x7fb7e0, 0xf4e0a8][k % 4], at = thing(-1.2, 1.75 + floor(k / 5) * 0.62, -1.6 + (k % 5) * 0.8);
        small.ball('matte', c, ...at, 0.17, 0.2, 0.17).ball('matte', c, at[0], at[1] + 0.26, at[2], 0.14);
        for (const e of [-1, 1]) small.ball('matte', c, at[0] - e * 0.1 * S, at[1] + 0.38, at[2] + e * 0.1 * C, 0.05);
      }
      if (kind === 'toss') for (let k = 0; k < 6; k++) small.post('gloss', bright[k % 5], ...thing(-0.2 - (k % 2) * 0.4, 1.26, -1.5 + k * 0.6), 0.07, 0.36, 0.45, 10);
      else for (let k = 0; k < 12; k++) small.ball('gloss', bright[k % 5], ...thing(-1.28, 1.1 + floor(k / 6) * 0.3, -1.6 + (k % 6) * 0.62), 0.12, 0.15, 0.12);
    }
  }
  for (const [i, { x, z }] of tables.entries()) {
    small.post('matte', ivory, x, top + 0.75, z, 0.55, 0.06, 1, 20).post('gloss', steel, x, top + 0.38, z, 0.05, 0.74, 1, 8).post('gloss', steel, x, top + 1.6, z, 0.03, 1.8, 1, 6);
    small.post('matte', bright[i % 5], x, top + 2.55, z, 1.5, 0.5, 0.05, 8);
    for (let k = 0; k < 3; k++) { const a = i + (k * TAU) / 3; small.post('matte', timber, x + 0.95 * cos(a), top + 0.23, z + 0.95 * sin(a), 0.2, 0.46, 1, 12); }
  }

  // ------------------------------------------------------- Fences of the rides
  for (const [i, { x, z, w, d }] of enclosures.entries()) {
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, k]) => [x + (u * w) / 2, z + (k * d) / 2]);
    for (let k = 0; k < 4; k++) {
      const [a, b] = [corner[k], corner[(k + 1) % 4]], long = hypot(b[0] - a[0], b[1] - a[1]), n = max(2, round(long / 0.42));
      for (const h of [0.24, 0.98]) small.bar('gloss', bright[i % 5], [a[0], top + h, a[1]], [b[0], top + h, b[1]], 0.03, 5);
      for (let j = 0; j < n; j++) small.box('gloss', j % 6 ? ivory : bright[i % 5], a[0] + ((b[0] - a[0]) * j) / n, top + (j % 6 ? 0.55 : 0.6), a[1] + ((b[1] - a[1]) * j) / n, 0.045, j % 6 ? 0.96 : 1.2, 0.045);
    }
  }
  // A sign with the name of each ride, beside its gate
  const board = (kind, u, w) => {
    const { gate } = rides[kind], C = cos(gate.a), S = sin(gate.a), x = gate.x + u * C - w * S, z = gate.z + u * S + w * C;
    small.post('gloss', navy, x, top + 1.3, z, 0.06, 2.6, 1, 8).box('gloss', navy, x, top + 2.5, z, 0.12, 0.78, 2.7, { y: -gate.a });
    for (const s of [-1, 1]) sign(strings['ride_' + kind].map((text) => text + '  $' + rides[kind].price), x + s * 0.066 * C, top + 2.5, z + s * 0.066 * S, 2.56, 0.62, '#17324d', '#ffe39a', PI / 2 - gate.a + (s < 0 ? PI : 0));
    star(small, 'lit1', 0xffd86b, x, top + 3.1, z, 0.24, 0.1, { y: PI / 2 - gate.a });
  };
  board('wheel', -0.7, 3.2);
  board('coaster', -1.1, 3.4);
  board('tower', -0.6, 2.8);
  board('ship', -0.6, 2.8);
  board('carousel', 0.6, 2.8);

  // ----------------------------------------------------------------- Coaster
  const frame = (s) => {
    const q = track(s), C = cos(q.a), S = sin(q.a), cr = cos(q.roll), sr = sin(q.roll), cp = cos(q.pitch), sp = sin(q.pitch);
    // Forward, right and up of the train
    const f = [C * cp, sp, S * cp], flatRight = [-S, 0, C], flatUp = [-C * sp, cp, -S * sp];
    const r = flatRight.map((e, i) => e * cr + flatUp[i] * sr), u = flatUp.map((e, i) => e * cr - flatRight[i] * sr);
    return (along, side, high) => [q.x, q.y, q.z].map((e, i) => e + f[i] * along + r[i] * side + u[i] * high);
  };
  const steps = ceil(trackLength / 1.05), frames = Array.from({ length: steps + 1 }, (_, i) => frame((i * trackLength) / steps));
  for (const side of [-0.46, 0.46]) kit.line('gloss', ivory, frames.map((at) => at(0, side, -0.02)), 0.055, 6);
  kit.line('gloss', coral, frames.map((at) => at(0, 0, -0.42)), 0.15, 8);
  frames.forEach((at, i) => {
    if (i === steps) return;
    kit.bar('gloss', coral, at(0, -0.46, -0.05), at(0, 0, -0.42), 0.04, 5).bar('gloss', coral, at(0, 0.46, -0.05), at(0, 0, -0.42), 0.04, 5);
    // Bulbs along the higher part
    if (track((i * trackLength) / steps).y > top + 2.4) for (const side of [-0.6, 0.6]) small.shape(lit(i), i % 8 < 4 ? 0xffd36a : 0xff7d63, dot, ...at(0, side, -0.1), 0.06, 0.06, 0.06);
  });
  for (const { x, y, z, a } of pillars) {
    const long = y - top - 0.5;
    kit.post('gloss', ivory, x, top + long / 2, z, 0.17, long, 0.8, 12).post('gloss', steel, x, top + 0.08, z, 0.42, 0.16, 0.9, 12);
    // Braces to both sides where it is high
    if (long > 7) for (const s of [-1, 1]) kit.bar('gloss', ivory, [x - s * sin(a) * 1.9, top + 0.1, z + s * cos(a) * 1.9], [x, top + long * 0.72, z], 0.09, 8);
  }
  {
    // The station: a platform on the side of the gate and a roof over the train
    const { x } = rides.coaster, z = 5012;
    kit.box('matte', 0xb9895a, x - 1.95, top + 0.24, z, 1.3, 0.48, 15).box('matte', navy, x - 1.3, top + 0.24, z, 0.06, 0.5, 15).box('matte', 0xb9895a, x + 1.6, top + 0.24, z, 0.7, 0.48, 15);
    kit.box('matte', 0xa87b50, x - 2.8, top + 0.12, z, 0.5, 0.24, 4);
    for (const s of [-1, 1]) for (const w of [-6.8, 0, 6.8]) kit.post('gloss', teal, x + s * (s < 0 ? 1.45 : 1.75), top + 1.9, z + w, 0.08, 3.8, 1, 10);
    for (let k = 0; k < 10; k++) for (const s of [-1, 1]) kit.box('matte', k % 2 ? ivory : coral, x + s * 1.18, top + 4.2, z - 7.2 + 1.6 * k, 2.6, 0.08, 1.6, { z: -s * 0.36 });
    for (const s of [-1, 1]) sign(strings.ride_coaster, x - 2.38, top + 3.9, z, 5.4, 0.6, '#a3233d', '#fff3c4', (-s * PI) / 2 * (s < 0 ? -1 : 1), near);
  }

  // ------------------------------------------------------------ Ferris wheel
  const wheel = rides.wheel, axle = top + wheel.r + 3, rotor = new Kit(), rim = 1.95;
  for (const s of [-1, 1]) {
    for (const u of [-1, 1]) {
      kit.bar('gloss', ivory, [wheel.x + u * 9.6, top, wheel.z + s * 4.3], [wheel.x + u * 0.5, axle, wheel.z + s * 2.8], 0.3, 12);
      kit.box('matte', 0x9aa2a4, wheel.x + u * 9.6, top + 0.2, wheel.z + s * 4.3, 1.5, 0.4, 1.3);
    }
    kit.bar('gloss', ivory, [wheel.x - 5, top + 10, wheel.z + s * 3.55], [wheel.x + 5, top + 10, wheel.z + s * 3.55], 0.16, 8);
    for (let k = 0; k < 24; k++) for (const u of [-1, 1]) {
      const t = (k + 0.5) / 24;
      small.shape(lit(k), 0xffe3a6, dot, wheel.x + u * (9.6 - 9.1 * t), top + (axle - top) * t, wheel.z + s * (4.62 - 1.5 * t), 0.07, 0.07, 0.07);
    }
  }
  kit.post('gloss', navy, wheel.x, axle, wheel.z, 0.42, 6.2, 1, 18, { x: PI / 2 });
  kit.box('matte', 0xb9895a, wheel.x, top + 0.2, wheel.z - 2.6, 7, 0.4, 3.2).box('matte', 0xa87b50, wheel.x, top + 0.1, wheel.z - 5.4, 4, 0.2, 2.6);
  const ring = (k, finish, c, r, z, thick, parts = 64) => {
    k.line(finish, c, Array.from({ length: parts + 1 }, (_, i) => [r * sin((i * TAU) / parts), -r * cos((i * TAU) / parts), z]), thick, 6);
  };
  for (const s of [-1, 1]) {
    ring(rotor, 'gloss', ivory, wheel.r, s * rim, 0.11);
    ring(rotor, 'gloss', teal, wheel.r - 1.5, s * rim, 0.08);
    ring(rotor, 'gloss', teal, 6, s * rim, 0.07, 40);
    rotor.post('gloss', coral, 0, 0, s * (rim + 0.1), 1.3, 0.2, 1, 24, { x: PI / 2 });
    star(rotor, 'lit0', 0xffe08a, 0, 0, s * (rim + 0.26), 1.15, 0.1);
    for (let k = 0; k < wheel.cabins; k++) {
      const a = (k * TAU) / wheel.cabins, b = ((k + 0.5) * TAU) / wheel.cabins, out = [sin(a), -cos(a)];
      rotor.bar('gloss', ivory, [out[0], out[1], s * rim], [out[0] * wheel.r, out[1] * wheel.r, s * rim], 0.055, 5);
      rotor.bar('gloss', teal, [out[0] * (wheel.r - 1.5), out[1] * (wheel.r - 1.5), s * rim], [sin(b) * wheel.r, -cos(b) * wheel.r, s * rim], 0.045, 4);
      rotor.bar('gloss', teal, [sin(b) * wheel.r, -cos(b) * wheel.r, s * rim], [sin(2 * b - a) * (wheel.r - 1.5), -cos(2 * b - a) * (wheel.r - 1.5), s * rim], 0.045, 4);
      // Light runs outwards along the spokes and around the rim.
      for (let j = 0; j < 20; j++) rotor.shape(lit(j + (s > 0 ? 0 : 1)), [0xff6f58, 0xffd15c, 0x5fe0cf, 0x7db8ff][k % 4], dot, out[0] * (2 + j * 0.76), out[1] * (2 + j * 0.76), s * (rim + 0.12), 0.1, 0.1, 0.07);
      for (let j = 0; j < 8; j++) { const e = a + (j * TAU) / 128; rotor.shape(lit(j), 0xfff0c0, dot, wheel.r * sin(e), -wheel.r * cos(e), s * (rim + 0.16), 0.1, 0.1, 0.07); }
    }
  }
  for (let k = 0; k < wheel.cabins; k++) {
    const a = (k * TAU) / wheel.cabins;
    for (const r of [wheel.r, wheel.r - 1.5, 6]) rotor.bar('gloss', steel, [r * sin(a), -r * cos(a), -rim], [r * sin(a), -r * cos(a), rim], 0.06, 6);
  }
  const wheelRotor = new T.Group();
  wheelRotor.position.set(wheel.x, axle, wheel.z);
  root.add(wheelRotor);
  assemble(rotor, wheelRotor);
  // Cabins in five colours. The origin is the axle they hang from.
  const gondola = new Kit();
  gondola.post('gloss', 0xffffff, 0, -0.36, 0, 1.12, 0.42, 0.25, 20).post('matte', ivory, 0, -0.6, 0, 1.14, 0.06, 1, 20);
  gondola.post('matte', 0xc99a63, 0, -2.4, 0, 0.86, 0.12, 1.16, 20);
  // An open tub of panels, with a bench on both sides
  for (let k = 0; k < 16; k++) {
    const a = (k * TAU) / 16, e = ((k + 1) * TAU) / 16;
    gondola.box('gloss', 0xffffff, 1.04 * cos(a), -1.96, 1.04 * sin(a), 0.07, 0.86, 0.43, { y: -a }).bar('gloss', ivory, [1.04 * cos(a), -1.52, 1.04 * sin(a)], [1.04 * cos(e), -1.52, 1.04 * sin(e)], 0.055, 5);
  }
  for (const s of [-1, 1]) gondola.box('matte', ivory, 0, -1.86, s * 0.58, 1.4, 0.08, 0.5).box('matte', ivory, 0, -2.1, s * 0.62, 1.3, 0.44, 0.34);
  for (let k = 0; k < 4; k++) { const a = PI / 4 + (k * PI) / 2; gondola.post('gloss', ivory, 0.98 * cos(a), -1.05, 0.98 * sin(a), 0.04, 0.95, 1, 6); }
  gondola.bar('gloss', steel, [0, -0.2, 0], [0, 0, 0], 0.07, 6).bar('gloss', steel, [0, 0, -rim], [0, 0, rim], 0.05, 6);
  const cabins = assemble(gondola, root, wheel.cabins);
  const tints = (mesh, n) => { for (let k = 0; k < n; k++) mesh.setColorAt(k, new T.Color(bright[k % 5])); };
  for (const o of cabins) if (o.material === gloss) tints(o, wheel.cabins);

  // ------------------------------------------------------------- Drop tower
  const tower = rides.tower;
  for (const s of [-1, 1]) for (const u of [-1, 1]) kit.box('gloss', ivory, tower.x + s * 0.62, top + tower.h / 2, tower.z + u * 0.62, 0.2, tower.h, 0.2);
  for (let k = 0; k * 1.24 < tower.h - 1; k++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const y = top + k * 1.24, e = k % 2 ? 1 : -1, at = (t, h) => [tower.x + dx * 0.62 + (dz ? t * 0.62 : 0), y + h, tower.z + dz * 0.62 + (dx ? t * 0.62 : 0)];
    kit.bar('gloss', sky, at(-e, 0), at(e, 1.24), 0.045, 4);
    small.shape(lit(-k), [0x68c8ff, 0xffffff, 0xff8fb8][k % 3], dot, ...at(0, 0.6).map((q, i) => q + [dx, 0, dz][i] * 0.16), 0.1, 0.1, 0.1);
  }
  kit.post('gloss', rose, tower.x, top + tower.h + 0.3, tower.z, 1.7, 0.6, 1, 24).post('gloss', ivory, tower.x, top + tower.h + 1.1, tower.z, 1.5, 1, 0.1, 24);
  for (let k = 0; k < 16; k++) small.shape(lit(k), 0xffe08a, dot, tower.x + 1.74 * cos((k * TAU) / 16), top + tower.h + 0.3, tower.z + 1.74 * sin((k * TAU) / 16), 0.12, 0.12, 0.12);
  star(kit, 'lit2', 0xffd86b, tower.x, top + tower.h + 2.5, tower.z, 1, 0.26);
  kit.post('matte', 0x9aa2a4, tower.x, top + 0.14, tower.z, 3, 0.28, 0.97, 28);
  const lifted = new T.Group(), collar = new Kit();
  collar.post('gloss', rose, 0, 1.5, 0, 1.55, 2, 1, 24).post('gloss', ivory, 0, 2.55, 0, 1.7, 0.14, 1, 24).post('gloss', ivory, 0, 0.46, 0, 1.7, 0.14, 1, 24);
  for (let k = 0; k < tower.seats; k++) {
    const a = ((k + 0.5) * TAU) / tower.seats, at = (r) => [r * cos(a), r * sin(a)], turn = { y: -a }, [bx, bz] = at(1.9), [sx, sz] = at(2.18);
    collar.box('gloss', navy, sx, 0.47, sz, 0.62, 0.1, 0.62, turn).box('gloss', navy, bx, 1.05, bz, 0.12, 1.2, 0.62, turn).ball('matte', navy, bx, 1.72, bz, 0.13, 0.16, 0.2);
    for (const e of [-1, 1]) {
      const p = (r, w) => [r * cos(a) - w * sin(a), r * sin(a) + w * cos(a)], [x0, z0] = p(1.95, e * 0.2), [x1, z1] = p(2.42, e * 0.19);
      collar.line('gloss', amber, [[x0, 1.62, z0], [x1, 1.45, z1], [x1, 0.86, z1]], 0.04, 6);
    }
    collar.shape(lit(k), 0xfff0c0, dot, 1.72 * cos((k * TAU) / 12), 2.55, 1.72 * sin((k * TAU) / 12), 0.07, 0.07, 0.07);
  }
  lifted.position.set(tower.x, top, tower.z);
  root.add(lifted);
  assemble(collar, lifted);

  // ----------------------------------------------------------- Swinging ship
  const ship = rides.ship, vessel = new T.Group(), hull = new Kit();
  for (const s of [-1, 1]) {
    for (const u of [-1, 1]) kit.bar('gloss', navy, [ship.x + s * 2.9, top, ship.z + u * 5.4], [ship.x + s * 2.1, top + ship.h, ship.z], 0.22, 10);
    kit.bar('gloss', navy, [ship.x + s * 2.6, top + 4.2, ship.z - 3.2], [ship.x + s * 2.6, top + 4.2, ship.z + 3.2], 0.12, 8);
    for (let k = 0; k < 14; k++) for (const u of [-1, 1]) small.shape(lit(k), 0x8fd8ff, dot, ship.x + s * (3.12 - (0.8 * k) / 14), top + (ship.h * (k + 0.5)) / 14, ship.z + u * 5.4 * (1 - (k + 0.5) / 14), 0.07, 0.07, 0.07);
  }
  kit.bar('gloss', amber, [ship.x - 2.4, top + ship.h, ship.z], [ship.x + 2.4, top + ship.h, ship.z], 0.26, 14);
  star(kit, 'lit3', 0xffd86b, ship.x, top + ship.h + 1.1, ship.z, 0.8, 0.2, { y: PI / 2 });
  {
    // Round ribs from stern to bow. The keel is an arc around the axle.
    const n = 24, half = 5.9, base = (d) => -ship.arm + 0.045 * d * d;
    const rib = (d) => {
      const t = abs(d) / half, w = 1.32 * sqrt(max(0.02, 1 - t ** 2.6)), deck = base(d) + 1.05 + 0.028 * d * d, keel = base(d) - 0.1;
      return [[-w, deck], [-w * 0.94, keel + 0.7], [-w * 0.55, keel + 0.16], [0, keel], [w * 0.55, keel + 0.16], [w * 0.94, keel + 0.7], [w, deck]];
    };
    const skin = (scale_, color, finish, low = 0, high = 6) => {
      const p = [], index = [];
      for (let i = 0; i <= n; i++) {
        const d = -half + (2 * half * i) / n, r = rib(d);
        for (const [x, y] of r) p.push(x * scale_, y, d);
        if (i) for (let j = low; j < high; j++) {
          const c = i * 7 + j;
          index.push(c - 7, c - 6, c, c - 6, c + 1, c);
          index.push(c - 7, c, c - 6, c - 6, c, c + 1);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setIndex(index);
      const flat_ = g.toNonIndexed();
      flat_.computeVertexNormals();
      hull.shape(finish, color, flat_, 0, 0, 0, 1, 1, 1);
    };
    skin(1, 0x8a4a2a, 'gloss');
    for (const s of [-1, 1]) {
      hull.line('gloss', amber, Array.from({ length: n + 1 }, (_, i) => { const d = -half + (2 * half * i) / n; return [s * rib(d)[6][0], rib(d)[6][1] + 0.05, d]; }), 0.09, 6);
      hull.line('gloss', ivory, Array.from({ length: n + 1 }, (_, i) => { const d = -half + (2 * half * i) / n; return [s * (rib(d)[5][0] + 0.03), rib(d)[5][1] + 0.1, d]; }), 0.05, 5);
      for (const u of [-1, 1]) hull.bar('gloss', ivory, [s * 1.7, 0, 0], [s * 1.28, base(3.4) + 1.3, u * 3.4], 0.11, 8);
      for (let k = 0; k < 18; k++) { const d = -5.2 + k * 0.61; hull.shape(lit(k), 0xffd98a, dot, s * (rib(d)[6][0] + 0.1), rib(d)[6][1] - 0.08, d, 0.06, 0.06, 0.06); }
    }
    hull.bar('gloss', amber, [-1.9, 0, 0], [1.9, 0, 0], 0.3, 14);
    // The floor, four benches with a bar in front, and a star at bow and stern
    for (let d = -5.1; d < 5.1; d += 0.6) hull.box('matte', 0xb9895a, 0, base(d + 0.3) + 0.5, d + 0.3, 2.2 * sqrt(max(0.05, 1 - (abs(d + 0.3) / 5.9) ** 2.6)), 0.05, 0.62, { x: 0 });
    for (const d of [-4.2, -2.7, 2.7, 4.2]) {
      const y = base(d) + 0.55 + 0.005 * d * d, back = d < 0 ? -1 : 1, w = d ** 2 > 9 ? 2 : 2.3;
      hull.box('gloss', coral, 0, y + 0.42, d + back * 0.06, w, 0.12, 0.56).box('gloss', coral, 0, y + 0.82, d + back * 0.36, w, 0.72, 0.1).bar('gloss', steel, [-w / 2, y + 0.8, d - back * 0.46], [w / 2, y + 0.8, d - back * 0.46], 0.035, 6);
    }
    for (const s of [-1, 1]) {
      hull.line('gloss', amber, [[0, base(5.9) + 1.9, s * 5.7], [0, base(5.9) + 3, s * 6.3], [0, base(5.9) + 3.7, s * 6]], 0.16, 8);
      star(hull, 'lit1', 0xffd86b, 0, base(5.9) + 4.1, s * 5.9, 0.5, 0.14, { y: PI / 2 });
    }
  }
  vessel.position.set(ship.x, top + ship.h, ship.z);
  root.add(vessel);
  assemble(hull, vessel);

  // ---------------------------------------------------------------- Carousel
  const round_ = rides.carousel, spinning = new T.Group(), turning = new Kit();
  kit.post('matte', 0x9a6a42, round_.x, top + 0.15, round_.z, 7.05, 0.3, 1, 48).post('gloss', amber, round_.x, top + 0.31, round_.z, 6.7, 0.03, 1, 48);
  turning.post('matte', 0xc99a63, 0, 0.36, 0, 6.5, 0.08, 1, 48).post('gloss', ivory, 0, 2.3, 0, 1.5, 3.9, 1, 12);
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) * TAU) / 12, e = (k * TAU) / 12;
    turning.box('gloss', bright[k % 5], 1.47 * cos(a), 2.2, 1.47 * sin(a), 0.05, 2.6, 0.52, { y: -a });
    turning.shape(lit(k), 0xffe08a, dot, 1.56 * cos(e), 3.6, 1.56 * sin(e), 0.07, 0.07, 0.07);
    // Roof: twelve panels, and a painted board below each of them
    const panel = new T.BufferGeometry(), p0 = [0, 6.5, 0], p1 = [6.9 * cos(e), 4.75, 6.9 * sin(e)], e2 = e + TAU / 12, p2 = [6.9 * cos(e2), 4.75, 6.9 * sin(e2)];
    panel.setAttribute('position', new T.Float32BufferAttribute([...p0, ...p2, ...p1, ...p0, ...p1, ...p2], 3));
    panel.computeVertexNormals();
    turning.shape('matte', k % 2 ? ivory : coral, panel, 0, 0, 0, 1, 1, 1);
    turning.box('gloss', k % 2 ? coral : ivory, 6.67 * cos(a), 4.5, 6.67 * sin(a), 0.1, 0.62, 3.58, { y: -a }).box('gloss', amber, 6.7 * cos(a), 4.16, 6.7 * sin(a), 0.14, 0.08, 3.6, { y: -a });
    for (let j = 0; j < 6; j++) { const u = (j - 2.5) * 0.58; turning.shape(lit(j + k * 6), 0xffe7ab, dot, 6.76 * cos(a) - u * sin(a), 4.78, 6.76 * sin(a) + u * cos(a), 0.075, 0.075, 0.075); }
    star(turning, 'lit' + (k % 4), 0xffd86b, 6.75 * cos(a), 4.5, 6.75 * sin(a), 0.2, 0.05, { y: PI / 2 - a });
    const { r, turn } = horse(k);
    turning.post('gloss', amber, r * cos(turn), 2.5, r * sin(turn), 0.035, 4.3, 1, 8);
  }
  turning.post('gloss', amber, 0, 6.9, 0, 0.3, 0.9, 0.1, 14);
  star(turning, 'lit0', 0xffe08a, 0, 7.6, 0, 0.5, 0.14);
  spinning.position.set(round_.x, top, round_.z);
  root.add(spinning);
  assemble(turning, spinning);
  // Horses that go up and down. The origin is where the feet of the rider hang.
  const pony = new Kit();
  pony.ball('gloss', 0xffffff, 0, 0.36, 0, 0.58, 0.24, 0.2).ball('gloss', 0xffffff, 0.42, 0.5, 0, 0.2, 0.24, 0.17).ball('gloss', 0xffffff, -0.4, 0.42, 0, 0.24, 0.24, 0.2);
  pony.bar('gloss', 0xffffff, [0.46, 0.5, 0], [0.72, 0.98, 0], 0.12, 10).ball('gloss', 0xffffff, 0.86, 1, 0, 0.22, 0.11, 0.09).ball('gloss', 0xffffff, 0.72, 1.04, 0, 0.13, 0.13, 0.1);
  for (const s of [-1, 1]) {
    pony.bar('gloss', 0xffffff, [0.38, 0.34, s * 0.11], [0.66, 0.1, s * 0.11], 0.055, 7).bar('gloss', 0xffffff, [0.66, 0.1, s * 0.11], [0.52, -0.14, s * 0.11], 0.045, 7);
    pony.bar('gloss', 0xffffff, [-0.46, 0.34, s * 0.11], [-0.66, 0.06, s * 0.11], 0.06, 7).bar('gloss', 0xffffff, [-0.66, 0.06, s * 0.11], [-0.86, -0.12, s * 0.11], 0.045, 7);
    pony.post('gloss', 0xffffff, 0.68, 1.18, s * 0.05, 0.03, 0.12, 0.2, 6);
  }
  const trim = new Kit();
  trim.box('gloss', 0xffffff, -0.06, 0.58, 0, 0.5, 0.07, 0.34).box('gloss', 0xffffff, -0.05, 0.4, 0, 0.3, 0.3, 0.44).ball('gloss', 0xffffff, -0.29, 0.66, 0, 0.07, 0.12, 0.15);
  trim.line('gloss', 0xffffff, [[-0.6, 0.52, 0], [-0.82, 0.44, 0], [-0.94, 0.12, 0]], 0.07, 7);
  for (let k = 0; k < 6; k++) trim.ball('gloss', 0xffffff, 0.42 + k * 0.055, 0.66 + k * 0.1, 0, 0.09, 0.09, 0.05);
  const [ponies] = assemble(pony, root, round_.seats), [saddles] = assemble(trim, root, round_.seats);
  for (let k = 0; k < round_.seats; k++) {
    ponies.setColorAt(k, new T.Color([0xfff8ea, 0xe9d8bd, 0xf6f6f6, 0xcfa67a][k % 4]));
    saddles.setColorAt(k, new T.Color(bright[k % 5]));
  }

  // ------------------------------------------------------------------- Train
  const wagon = (first) => {
    const k = new Kit(), tone = first ? amber : teal;
    k.box('gloss', navy, 0, 0.09, 0, 2, 0.1, 0.94).box('gloss', tone, -0.9, 0.55, 0, 0.16, 0.95, 1.16).box('gloss', ivory, 0, 0.2, 0, 2.02, 0.12, 1.24);
    for (const s of [-1, 1]) {
      k.box('gloss', tone, 0.05, 0.43, s * 0.58, 1.8, 0.4, 0.09).box('gloss', amber, 0.05, 0.65, s * 0.58, 1.84, 0.06, 0.12);
      for (const u of [-0.7, 0.7]) k.post('gloss', 0x30383e, u, -0.02, s * 0.46, 0.13, 0.1, 1, 12, { x: PI / 2 });
      k.box('gloss', navy, -0.12, 0.42, s * 0.29, 0.5, 0.12, 0.5).box('gloss', navy, -0.62, 0.86, s * 0.29, 0.12, 0.98, 0.48).bar('gloss', amber, [0.42, 0.3, s * 0.29], [0.3, 0.78, s * 0.29], 0.03, 6).bar('gloss', amber, [0.3, 0.78, s * 0.12], [0.3, 0.78, s * 0.46], 0.04, 6);
      star(k, 'lit0', 0xffe08a, 0.1, 0.43, s * 0.64, 0.16, 0.03);
    }
    if (first) {
      k.ball('gloss', tone, 1, 0.36, 0, 0.62, 0.34, 0.58);
      for (const s of [-1, 1]) k.ball('lit0', 0xfff6d8, 1.44, 0.46, s * 0.26, 0.1);
      star(k, 'gloss', coral, 1.2, 0.76, 0, 0.3, 0.1, { y: PI / 2, z: 0 });
    } else k.box('gloss', tone, 0.92, 0.42, 0, 0.12, 0.5, 1.16).bar('gloss', steel, [0.95, 0.08, 0], [1.3, 0.08, 0], 0.05, 6);
    const g = new T.Group();
    g.rotation.order = 'YZX';
    root.add(g);
    assemble(k, g);
    return g;
  };
  const wagons = Array.from({ length: train.cars }, (_, i) => wagon(!i));

  // ----------------------------------------------------------------- Lookout
  {
    const { x, z, r } = lookout;
    for (let k = 0; k < 6; k++) kit.post('matte', k % 2 ? coral : ivory, x, top + 0.75 + k * 1.5, z, r * (0.86 - k * 0.05), 1.5, (0.81 - k * 0.05) / (0.86 - k * 0.05), 28);
    kit.post('matte', 0x9aa2a4, x, top + 0.14, z, r, 0.28, 0.98, 28).post('gloss', navy, x, top + 9.1, z, r * 0.82, 0.2, 1, 28);
    ringRail(x, top + 9.2, z, r * 0.78);
    kit.post('pane', 0xcfeaf0, x, top + 10.3, z, 1.05, 2, 1, 16).post('lit0', 0xfff0b8, x, top + 10.2, z, 0.34, 1, 1, 12).post('gloss', coral, x, top + 11.7, z, 1.35, 1, 0.08, 20).ball('gloss', amber, x, top + 12.3, z, 0.16);
    kit.box('matte', 0x7a4d2c, x, top + 1.2, z - r * 0.86 + 0.02, 1.1, 2.1, 0.14);
    for (const [k, e] of [[0, PI], [2, PI / 2], [4, -PI / 2]]) {
      const out = r * (0.86 - (3.6 + k) / 30) - 0.33;
      kit.box('gloss', 0x3d5966, x + sin(e) * out, top + 3.6 + k, z + cos(e) * out, 0.8, 1.1, 0.8);
    }
  }
  function ringRail(x, y, z, r) {
    const at = (h) => Array.from({ length: 25 }, (_, i) => [x + r * cos((i * TAU) / 24), y + h, z + r * sin((i * TAU) / 24)]);
    for (const h of [0.45, 0.9]) small.line('gloss', ivory, at(h), 0.035, 5);
    for (const [px, py, pz] of at(0).slice(1)) small.post('gloss', ivory, px, py + 0.45, pz, 0.03, 0.9, 1, 5);
  }
  for (const { x, z } of telescopes) small.post('gloss', steel, x, top + 0.6, z, 0.09, 1.2, 0.8, 10).bar('gloss', teal, [x, top + 1.32, z - 0.34], [x, top + 1.44, z + 0.4], 0.12, 12).ball('gloss', steel, x, top + 1.26, z, 0.13);
  prototypeFor(add, entrance)(gangway.x0 + 0.4, pontoon.y, 5141, PI / 2);
  for (const s of [-1, 1]) sign(strings.pierMarina, gangway.x0 + 0.4 + s * 0.132, pontoon.y + 3.18, 5141, 4.21, 0.729, '#163842', '#ffedc3', (s * PI) / 2);
  assemble(kit, root);
  assemble(small, near);
  flush(near);

  // ------------------------------------------------------------------ Riders
  // Small figures in the seats that nobody took. The origin is under their
  // feet, like that of the players.
  const looks = [[0xf0c5a0, 0x3a2519, 0xf4573d, 0x2f4d78], [0xc68a5e, 0x15110f, 0x3fa7d6, 0x3b3b44], [0x8a5638, 0x120d0b, 0xf6b52e, 0x274a44], [0xf6d4b4, 0xb98343, 0xe8568c, 0x5b6b82], [0xdca77d, 0x5a2f1b, 0x008f7d, 0x7b6a58]];
  const figures = looks.map(([skin, hair, shirt, legs], n) => {
    const k = new Kit();
    k.ball('matte', shirt, 0, 0.86, 0, 0.14, 0.31, 0.2).ball('matte', skin, 0.02, 1.32, 0, 0.115, 0.14, 0.11).ball('matte', hair, -0.025, 1.37, 0, 0.125, 0.125, 0.125);
    if (n % 2) k.ball('matte', hair, -0.1, 1.2, 0, 0.07, 0.17, 0.1);
    for (const s of [-1, 1]) {
      k.bar('matte', legs, [0, 0.58, s * 0.1], [0.42, 0.56, s * 0.12], 0.08, 7).bar('matte', legs, [0.42, 0.56, s * 0.12], [0.46, 0.1, s * 0.12], 0.062, 7).ball('matte', 0xe9e9e9, 0.5, 0.06, s * 0.12, 0.13, 0.055, 0.055);
      // Two of them hold their arms up.
      if (n === 1 || n === 3) k.line('matte', skin, [[0, 1.08, s * 0.21], [0.08, 1.36, s * 0.27], [0.08, 1.66, s * 0.24]], 0.042, 6);
      else k.line('matte', skin, [[0, 1.08, s * 0.21], [0.1, 0.82, s * 0.25], [0.36, 0.78, s * 0.16]], 0.042, 6);
    }
    return assemble(k, near, 24)[0];
  });
  // Which seats have somebody: not the best ones, where a player sits first.
  const seated = [];
  for (const [kind, { seats }] of Object.entries(rides)) for (let seat = 0; seat < seats; seat++) {
    const luck = rng();
    if (kind === 'wheel' ? luck < 0.62 : seat > 1 && luck < 0.72) seated.push({ kind, seat, look: floor(rng() * looks.length) });
  }
  const pose = new T.Object3D();
  pose.rotation.order = 'YZX';
  const place = (o, q, n) => {
    pose.position.set(q.x, q.y, q.z);
    pose.rotation.set(-(q.roll || 0), -q.a, q.pitch || 0);
    pose.updateMatrix();
    o.setMatrixAt(n, pose.matrix);
  };

  let language;
  // `clock` is the tick that is seen, with its fraction.
  return (w, q, clock, day, t) => {
    const away = hypot(q.x - X - 30, q.z - 5040);
    root.visible = away < 1500;
    if (!root.visible) return;
    near.visible = away < 520;
    const next = document.documentElement.lang.slice(0, 2);
    if (language !== next) {
      language = next;
      const lang = max(0, ['en', 'pt', 'ja'].indexOf(language));
      for (const options of signs) options.forEach((o, i) => (o.visible = i === lang));
    }
    const night = 1 - day;
    lights.value = 0.3 * night;
    bulbs.forEach((m, i) => m.color.setScalar(0.82 + night * (1 + 1.9 * max(0, sin(t * 3.2 - (i * PI) / 2)) ** 2)));
    wheelRotor.rotation.z = wheelAngle(clock);
    lifted.position.y = top + towerHeight(clock) + 0.55;
    vessel.rotation.x = -shipAngle(clock);
    spinning.rotation.y = -carouselAngle(clock);
    for (let k = 0; k < wheel.cabins; k++) {
      const c = cabin(k, clock);
      for (const o of cabins) place(o, { x: c.x, y: c.y, z: c.z, a: 0 }, k);
    }
    for (const o of cabins) o.instanceMatrix.needsUpdate = true;
    const s = coasterAt(clock);
    wagons.forEach((g, i) => {
      const o = track(s - (i - (train.cars - 1) / 2) * train.gap);
      g.position.set(o.x, o.y, o.z);
      g.rotation.set(-o.roll, -o.a, o.pitch);
    });
    if (!near.visible) return;
    for (let k = 0; k < round_.seats; k++) {
      const o = seatPose('carousel', k, clock);
      place(ponies, o, k);
      place(saddles, o, k);
    }
    ponies.instanceMatrix.needsUpdate = saddles.instanceMatrix.needsUpdate = true;
    const taken = new Set(Object.values(w.funRides ?? {}).filter((o) => !o.wait).map((o) => o.kind + o.seat)), used = figures.map(() => 0);
    for (const { kind, seat, look } of seated) if (!taken.has(kind + seat) && used[look] < 24) place(figures[look], seatPose(kind, seat, clock), used[look]++);
    figures.forEach((o, i) => {
      o.count = used[i];
      o.instanceMatrix.needsUpdate = true;
    });
  };
}
