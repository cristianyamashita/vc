// The gas stations of fuel-stations.js, the chargers of fuel.js and the pickup that
// brings fuel to whoever ran out.
import * as T from 'three';
import { carpet } from './car-lots-view.js';
import { chargers, paddockPump, prices } from './fuel.js';
import { gates, island, islands, lotSize, pumpAt, roof, shop, stations } from './fuel-stations.js';
import { automobile, Batch, canvasMap } from './models.js';
import { height } from './world.js';

const { PI, abs, cos, round, sin } = Math;
const teal = 0x008f7d, deep = 0x006056, ivory = 0xf4f2ea, ink = 0x1d2b30, steel = 0x8b979c, rubber = 0x1b2022, amber = 0xffb638;
export const brand = 'GOTA';

// A drop, drawn around the middle of its box
function drop(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r * 1.25);
  c.bezierCurveTo(x + r * 0.3, y - r * 0.6, x + r * 0.9, y - r * 0.1, x + r * 0.9, y + r * 0.35);
  c.arc(x, y + r * 0.35, r * 0.9, 0, PI);
  c.bezierCurveTo(x - r * 0.9, y - r * 0.1, x - r * 0.3, y - r * 0.6, x, y - r * 1.25);
  c.fill();
}
function bolt(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  for (const [u, v] of [[0.25, -1], [-0.6, 0.15], [-0.05, 0.15], [-0.25, 1], [0.6, -0.2], [0.05, -0.2]]) c.lineTo(x + u * r, y + v * r);
  c.fill();
}

export function fuelView({ scene, add, flush, label, canvas, white, asphalt, cylinder, entries, names }) {
  const lit = (map, glow = 1) => new T.MeshStandardMaterial({ map, roughness: 0.7, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow });
  const plane = new T.PlaneGeometry(1, 1);
  const signs = [], regions = [];

  // ------------------------------------------------------------- Textures
  const ground = canvas(512, 512, (c) => {
    c.fillStyle = '#8b8f8e', c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const k = (i * 7919 + 13) % 262144;
      c.fillStyle = i % 2 ? '#ffffff12' : '#00000018', c.fillRect(k % 512, k >> 9, 1 + (i % 3), 2);
    }
    c.fillStyle = '#00000030', c.fillRect(0, 0, 512, 3), c.fillRect(0, 0, 3, 512);
  });
  ground.wrapS = ground.wrapT = T.RepeatWrapping, ground.repeat.set(1 / 4.75, 1 / 4.75);
  const concrete = new T.MeshStandardMaterial({ map: ground, roughness: 0.92 });
  const fascia = lit(canvas(1024, 64, (c) => {
    c.fillStyle = '#008f7d', c.fillRect(0, 0, 1024, 64), c.fillStyle = '#ffffff', c.fillRect(0, 50, 1024, 8);
    drop(c, 440, 27, 15, '#ffffff');
    c.font = '900 44px system-ui, sans-serif', c.textBaseline = 'middle', c.fillText(brand, 466, 27);
  }), 0.75);
  const totem = lit(canvas(256, 768, (c) => {
    c.fillStyle = '#f7f6f0', c.fillRect(0, 0, 256, 768), c.fillStyle = '#008f7d', c.fillRect(0, 0, 256, 300);
    drop(c, 128, 120, 62, '#ffffff'), c.textAlign = 'center', c.font = '900 76px system-ui, sans-serif', c.fillText(brand, 128, 270, 220);
    [[prices.petrol, 'L'], [prices.station, 'kWh']].forEach(([price, unit], i) => {
      const y = 328 + i * 200;
      c.fillStyle = '#1d2b30', c.beginPath(), c.roundRect(18, y, 220, 176, 14), c.fill();
      i ? bolt(c, 52, y + 48, 26, '#7ff0d2') : drop(c, 52, y + 50, 20, '#ffb638');
      c.fillStyle = '#cfd9d8', c.font = '700 38px system-ui, sans-serif', c.textAlign = 'left', c.fillText('/ ' + unit, 92, y + 62);
      c.fillStyle = i ? '#7ff0d2' : '#ffb638', c.textAlign = 'center', c.font = '900 84px ui-monospace, monospace', c.fillText(price.toFixed(2), 128, y + 146, 200);
    });
  }), 0.7);
  const display = lit(canvas(128, 128, (c) => {
    c.fillStyle = '#10191b', c.fillRect(0, 0, 128, 128), c.fillStyle = '#ffb638', c.font = '900 40px ui-monospace, monospace', c.textAlign = 'center';
    c.fillText(prices.petrol.toFixed(2), 64, 50), c.fillStyle = '#7ff0d2', c.fillText('00.00', 64, 102);
  }));
  const counter = lit(canvas(1024, 256, (c) => {
    c.fillStyle = '#f6e9c9', c.fillRect(0, 0, 1024, 256), c.fillStyle = '#c9b88f', c.fillRect(0, 214, 1024, 42);
    c.fillStyle = '#fffdf2';
    for (let i = 0; i < 5; i++) c.fillRect(60 + i * 200, 10, 120, 8);
    const tones = ['#d5452f', '#2f7fb0', '#f0b429', '#3f9a55', '#f4f1e6', '#8d4aa3', '#e67a2c'];
    for (let s = 0; s < 6; s++) {
      const x = 20 + s * 125;
      c.fillStyle = '#5d6668', c.fillRect(x, 50, 112, 176);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) c.fillStyle = tones[(i * 3 + r * 5 + s) % 7], c.fillRect(x + 5 + i * 11.6, 62 + r * 41 + ((i + s) % 3) * 4, 9, 26 - ((i + s) % 3) * 4);
    }
    c.fillStyle = '#008f7d', c.fillRect(790, 130, 214, 96), c.fillStyle = '#7c5636', c.fillRect(780, 120, 234, 14), c.fillStyle = '#1d2b30', c.fillRect(860, 84, 54, 38);
    c.fillStyle = '#1d2b30';
    for (let i = 0; i <= 6; i++) c.fillRect(i * 170 - 3, 0, 6, 256);
    c.fillRect(0, 0, 1024, 6);
  }), 0.5);
  const ceiling = new T.MeshStandardMaterial({ color: 0xe9ebe6, roughness: 0.9, emissive: 0xe9ebe6, emissiveIntensity: 0.3 });
  const bay = new T.MeshStandardMaterial({ roughness: 0.9, map: canvas(128, 256, (c) => {
    c.fillStyle = '#0c8c6f', c.fillRect(0, 0, 128, 256), c.strokeStyle = '#ffffff', c.lineWidth = 6, c.strokeRect(5, 5, 118, 246), bolt(c, 64, 176, 40, '#ffffff');
  }) });
  // From the side of a pump down to the floor and up again to its nozzle
  const hose = new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.55, 0], [0.16, 0.1, 0.05], [0.2, -0.55, 0.08], [0.12, -0.78, 0.13], [0.04, -0.2, 0.2], [0, 0.18, 0.18]].map((p) => new T.Vector3(...p))), 18, 0.022, 6);
  const quad = (root, material, x, y, z, w, h, turn, flat) => {
    const o = new T.Mesh(plane, material);
    o.position.set(x, y, z), o.scale.set(w, h, 1);
    if (flat) o.rotation.set(-PI / 2, 0, turn), o.receiveShadow = true;
    else o.rotation.y = turn;
    root.add(o);
    return o;
  };
  // Everything that turns with the lot: `f` is { x, y, z, yaw } and +z is the front.
  const framed = (f) => (c, u, h, v, w, t, d, geo, kind, turn = 0) => add(c, f.x + u * cos(f.yaw) + v * sin(f.yaw), f.y + h, f.z - u * sin(f.yaw) + v * cos(f.yaw), w, t, d, geo, f.yaw + turn, kind);

  function pump(root, f) {
    const box = framed(f);
    box(ivory, 0, 1.03, 0, 0.94, 1.78, 0.56), box(teal, 0, 1.96, 0, 1, 0.16, 0.62), box(ink, 0, 0.2, 0, 0.98, 0.14, 0.6), box(deep, 0, 0.62, 0, 0.96, 0.1, 0.58);
    for (const s of [-1, 1]) {
      const at = (u, v) => [f.x + u * cos(f.yaw) + v * sin(f.yaw), f.z - u * sin(f.yaw) + v * cos(f.yaw)];
      const [x, z] = at(0, s * 0.285);
      quad(root, display, x, f.y + 1.5, z, 0.5, 0.5, f.yaw + (s > 0 ? 0 : PI));
      // The nozzle in its holder and the hose that leads to it
      box(rubber, s * 0.34, 1.2, s * 0.32, 0.13, 0.3, 0.1), box(amber, s * 0.34, 1.12, s * 0.39, 0.06, 0.24, 0.08), box(steel, s * 0.34, 0.94, s * 0.42, 0.03, 0.14, 0.03);
      const [X, Z] = at(s * 0.44, s * 0.22);
      add(rubber, X, f.y + 1.14, Z, 1, 1, 1, hose, f.yaw + (s > 0 ? 0 : PI));
    }
  }
  function charger(f, wall) {
    const box = framed(f);
    if (wall) {
      box(ivory, 0, 1.25, 0.05, 0.34, 0.5, 0.14), box(teal, 0, 1.43, 0.125, 0.26, 0.05, 0.02), box(rubber, 0, 1.18, 0.14, 0.1, 0.16, 0.06);
      add(rubber, f.x + 0.1 * cos(f.yaw), f.y + 1.02, f.z - 0.1 * sin(f.yaw), 1, 0.7, 1, hose, f.yaw);
      return;
    }
    box(ivory, 0, 0.9, 0, 0.5, 1.72, 0.28), box(ink, 0, 1.36, 0.145, 0.38, 0.42, 0.02), box(teal, 0, 1.79, 0, 0.53, 0.09, 0.31), box(ink, 0, 0.06, 0, 0.56, 0.1, 0.34);
    box(0x7ff0d2, 0, 1.43, 0.16, 0.24, 0.05, 0.01), box(rubber, 0.14, 0.98, 0.17, 0.11, 0.22, 0.08);
    add(rubber, f.x + 0.2 * cos(f.yaw) + 0.1 * sin(f.yaw), f.y + 0.98, f.z - 0.2 * sin(f.yaw) + 0.1 * cos(f.yaw), 1, 1, 1, hose, f.yaw);
  }
  const paint = (root, c) => quad(root, bay, c.x, c.y + 0.07, c.z, 2.5, 4.9, -c.a - PI / 2, true);

  // ------------------------------------------------------------- Stations
  for (const s of stations) {
    const root = new T.Group(), f = { x: s.x, y: s.y, z: s.z, yaw: s.yaw }, box = framed({ ...f, yaw: s.yaw });
    scene.add(root);
    entries.push(s, ...s.ways);
    // The frame of the lot counts `u` to the right of whoever looks out, and this one to the left.
    const at = (u, v) => s.at(-u, v), put = (c, u, h, v, w, t, d, geo, kind) => box(c, u, h, v, w, t, d, geo, kind);
    root.add(carpet([s, ...s.ways], concrete, 0.05));
    const { w: W, d: D } = lotSize, front = D / 2, hang = s.ring ? 0.35 : 0;
    // A kerb on three sides, and the bed with the sign between the two ways
    for (const k of [-1, 1]) put(ivory, k * (W / 2 - 0.12), 0.08 - hang / 2, 0, 0.24, 0.24 + hang, D);
    put(ivory, 0, 0.08 - hang / 2, 0.12 - front, W, 0.24 + hang, 0.24);
    const bed = 2 * (gates.u - gates.w / 2);
    put(ivory, 0, 0.1, front - 0.15, bed, 0.24, 0.24), put(0x4f7d46, 0, 0.09, front - 0.85, bed, 0.2, 1.2, undefined, 'flat');
    for (let i = 0; i < 13; i++) put([0x3f6b3a, 0x5a8c4c, 0x47783f][i % 3], -bed / 2 + 0.7 + i * ((bed - 1.4) / 12), 0.36, front - 0.85, (bed - 1.4) / 12 + 0.02, 0.5 + (i % 2) * 0.05, 0.75);
    // Arrows: in on the left, out on the right, as the traffic goes
    for (const k of [-1, 1]) for (const e of [-1, 1]) put(0xf2eedf, k * gates.u + e * 0.45, 0.066, front - 2.2, 1.3, 0.02, 0.2, undefined, 'flat');

    // ------------------------------------------------------------ The roof
    const top = roof.y, mid = top + roof.h / 2;
    put(ivory, 0, mid, roof.v, roof.w - 0.1, roof.h - 0.1, roof.d - 0.1);
    put(ceiling, 0, top + 0.03, roof.v, roof.w - 0.3, 0.02, roof.d - 0.3, undefined, 'flat');
    for (const k of [-1, 1]) {
      const q = at(0, roof.v + k * (roof.d / 2)), r = at(k * (roof.w / 2), roof.v);
      quad(root, fascia, q.x + s.dx * k * 0.02, s.y + mid, q.z + s.dz * k * 0.02, roof.w, roof.h + 0.14, s.yaw + (k > 0 ? 0 : PI));
      quad(root, fascia, r.x + s.dz * k * 0.02, s.y + mid, r.z - s.dx * k * 0.02, roof.d, roof.h + 0.14, s.yaw + (k * PI) / 2);
    }
    for (const v of islands) for (const u of [-6, -2, 2, 6]) put(white, u, top - 0.02, v + (v < 3 ? 1.6 : -1.6), 2, 0.05, 0.6, undefined, 'flat');
    for (const v of islands) {
      put(0xb9bdb9, 0, 0.14 - hang / 2, v, island.w, 0.3 + hang, island.d), put(ivory, 0, top / 2, v, 0.46, top, 0.46), put(teal, 0, 1.1, v, 0.5, 0.5, 0.5);
      for (const k of [-1, 1]) put(amber, k * (island.w / 2 - 0.2), 0.62, v, 0.12, 0.8, 0.12, cylinder);
      for (const u of pumpAt) {
        const q = at(u, v);
        pump(root, { x: q.x, y: s.y + 0.2, z: q.z, yaw: s.yaw });
      }
      // A bin and a bucket for the windscreen
      put(ink, 1.2, 0.72, v, 0.4, 0.9, 0.4), put(0xd5452f, -1.2, 0.5, v, 0.3, 0.42, 0.3, cylinder);
    }

    // ------------------------------------------------------------ The shop
    const { w, d, h } = shop, su = -shop.u, sv = shop.v, face = sv + d / 2;
    put(0xe8e4d8, su, h / 2 - hang / 2, sv, w, h + hang, d), put(ink, su, h + 0.2, sv + 0.5, w + 0.5, 0.42, d + 1.5), put(teal, su, h + 0.2, face + 1.28, w + 0.52, 0.5, 0.06);
    const g = at(su, face + 0.03);
    quad(root, counter, g.x, s.y + 1.5, g.z, w - 0.8, 2.7, s.yaw);
    put(ink, su, 0.12, face + 0.05, w - 0.7, 0.16, 0.1), put(ink, su + 4.2, 1.35, face + 0.06, 0.08, 2.4, 0.08), put(steel, su + 3.95, 1.2, face + 0.1, 0.05, 0.6, 0.06);
    put(white, su, h - 0.06, face + 0.7, w - 2, 0.05, 0.3, undefined, 'flat');
    put(0xd5452f, su - w / 2 + 1, 0.9, face + 0.45, 0.9, 1.7, 0.6), put(ivory, su - w / 2 + 1, 1.2, face + 0.76, 0.7, 0.8, 0.02);
    const over = at(su, face + 1.33);
    signs.push(names.fuelStation.map((name) => label(root, name.toUpperCase(), over.x, s.y + h + 0.62, over.z, 6.2, 0.9, '#006056', '#ffffff', s.yaw)));

    // ------------------------------------------------- The sign at the street
    const q = s.totem;
    for (const k of [-1, 1]) {
      const o = { x: q.x + s.dx * k * 0.21, z: q.z + s.dz * k * 0.21 };
      quad(root, totem, o.x, s.y + 3.5, o.z, 1.86, 5.58, s.yaw + (k > 0 ? 0 : PI));
    }
    put(deep, 0, 3.2, front + 0.3, 2, 6.4, 0.4);
    for (const c of s.chargers) {
      const y = height(c.x, c.z);
      paint(root, { ...c, y }), charger({ ...c.post, y: y + 0.04, yaw: s.yaw });
    }
    flush(root);
    regions.push({ root, x: s.x, z: s.z, near: 60 });
  }

  // ------------------------------------------------- The rest of the chargers
  const cells = new Map();
  for (const c of chargers) {
    if (c.built) continue;
    const key = round(c.x / 300) + ',' + round(c.z / 300) + ',' + !!c.pit;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(c);
  }
  const reach = (o) => ({ ...o.post, yaw: PI / 2 - o.post.a });
  for (const list of cells.values()) {
    const root = new T.Group();
    scene.add(root);
    for (const c of list) {
      charger(reach(c), c.kind !== 'station' && !c.nova);
      if (c.kind !== 'home') paint(root, { ...c, y: c.y - 0.02 });
    }
    flush(root);
    regions.push({ root, x: round(list[0].x / 300) * 300, z: round(list[0].z / 300) * 300, near: 220, far: 380, deep: !!list[0].pit });
  }
  {
    const root = new T.Group(), { x, z } = paddockPump, y = height(x, z);
    scene.add(root);
    const box = framed({ x, y, z, yaw: PI / 2 });
    box(0xb9bdb9, 0, 0.16, 0, 2.6, 0.24, 1), box(ivory, 1, 1.9, 0, 0.16, 3.6, 0.16);
    pump(root, { x, y: y + 0.2, z, yaw: PI / 2 });
    flush(root);
    regions.push({ root, x, z, near: 30 });
  }

  return {
    signs,
    update(q, far) {
      for (const r of regions) r.root.visible = Math.max(abs(q.x - r.x), abs(q.z - r.z)) < (r.far ?? far) + r.near && !(r.deep && Math.hypot(q.x - r.x, q.z - r.z) > 330);
    },
  };
}

// ------------------------------------------------- The pickup that brings fuel
export function fuelPickup(scene, u, distant, staffed) {
  const body = automobile(scene, teal, u.id, 'hilux'), b = new Batch();
  for (const s of [-1, 1]) b.box(-1.55, 1.34, s * 0.42, 0.5, 0.56, 0.34, s > 0 ? 0xd5452f : amber), b.box(-1.55, 1.66, s * 0.42, 0.3, 0.06, 0.05, ink);
  b.box(-2.15, 1.3, 0, 0.4, 0.46, 0.9, ivory), b.box(0.3, 1.94, 0, 0.3, 0.1, 1, ink);
  if (!distant) for (const s of [-1, 1]) b.face(0.15, 0.98, s * 0.99, 1.5, 0.4, lettering(), 0xffffff, undefined, 0, s > 0 ? 0 : PI);
  b.build(body);
  body.userData.driver.visible = staffed;
  const lamps = [-1, 1].map((s) => {
    const o = new T.Mesh(bulb, glow);
    o.position.set(0.3, 2.03, s * 0.36), body.add(o);
    return o;
  });
  const c = new Batch();
  c.box(0, 0.24, 0, 0.34, 0.44, 0.17, 0xd5452f), c.box(0, 0.5, 0, 0.2, 0.06, 0.05, ink);
  const can = c.build(scene);
  can.visible = false;
  body.addEventListener('removed', () => (can.removeFromParent(), can.children.forEach((o) => o.geometry.dispose())));
  Object.assign(body.userData, { lamps, can });
  return body;
}
const bulb = new T.BoxGeometry(0.16, 0.12, 0.24), glow = new T.MeshBasicMaterial({ color: 0xffb020 });
const lettering = () => canvasMap('fuel-pickup', 512, 136, (c) => {
  c.fillStyle = '#ffffff', c.fillRect(0, 0, 512, 136), drop(c, 90, 66, 38, '#008f7d');
  c.font = '900 92px system-ui, sans-serif', c.textBaseline = 'middle', c.fillText(brand, 150, 72, 340);
});
