// The bank on the avenue, across from the real estate office: the counter in front of a
// board with the prices of the market, cash machines and the door of the safe. The walls
// and the roof are drawn with the other shops, see venues.js. Its front faces south.
import * as T from 'three';
import { assets, change, price, quoteTicks } from './invest.js';
import { bankChairs, bankClerk, bankCounter, bankMachines, bankShop, dealerOpen, dist } from './world.js';

const { PI, abs, cos, floor, max, min, sin } = Math;
const navy = 0x17324a, deep = 0x0e2233, gold = 0xd9ab55, marble = 0xd3cfc4, teal = 0x008f7d, steel = 0x9fabb1, leaf = 0x3f8a54;

export function bankView({ scene, add, flush, cylinder, sphere, entries }) {
  const { x, z, w, d } = bankShop, front = z + d / 2, back = z - d / 2;
  const root = new T.Group();
  scene.add(root);
  // No grass through the floor or the pavement in front
  entries.push({ x, z: (back - 15) / 2, w: w + 0.4, d: -15 - back });
  const picture = (width, height) => {
    const c = document.createElement('canvas').getContext('2d');
    c.canvas.width = width, c.canvas.height = height;
    const map = new T.CanvasTexture(c.canvas);
    map.colorSpace = T.SRGBColorSpace, map.anisotropy = 8;
    return { c, map };
  };
  const tiles = picture(512, 512);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) tiles.c.fillStyle = (i + j) % 2 ? '#a9a59a' : '#bdb9ae', tiles.c.fillRect(i * 128 + 1, j * 128 + 1, 126, 126);
  tiles.map.wrapS = tiles.map.wrapT = T.RepeatWrapping, tiles.map.repeat.set(6, 4);
  const ground = new T.Mesh(new T.PlaneGeometry(w - 0.3, d - 0.3), new T.MeshStandardMaterial({ map: tiles.map, roughness: 0.35 }));
  ground.rotation.x = -PI / 2, ground.position.set(x, 0.035, z), ground.receiveShadow = true;
  root.add(ground);
  // A carpet to the counter, side walls and the wall behind
  add(gold, x, 0.05, -24.4, 2.9, 0.02, 6.2, undefined, 0, 'flat'), add(navy, x, 0.058, -24.4, 2.6, 0.02, 5.9, undefined, 0, 'flat');
  for (const s of [-1, 1]) add(marble, x + s * (w / 2 - 0.22), 2.4, z, 0.06, 4.7, d - 0.5), add(navy, x + s * (w / 2 - 0.26), 0.5, z, 0.06, 0.9, d - 0.5);
  add(navy, x, 2.4, back + 0.28, w - 0.4, 4.7, 0.08);
  for (const s of [-1, 1]) for (const k of [5.1, 8.3]) add(gold, x + s * k, 2.4, back + 0.35, 0.09, 4.7, 0.06);
  // The fascia, and two columns at the entrance
  add(new T.MeshBasicMaterial({ color: navy }), x, 5.4, front + 2.52, w + 1, 1.4, 0.02), add(gold, x, 6.06, front + 2.53, w + 1, 0.07, 0.04);
  for (const s of [-1, 1]) {
    const X = x + s * 2.4;
    add(marble, X, 2.4, front + 0.5, 0.56, 4.7, 0.56, cylinder), add(gold, X, 0.16, front + 0.5, 0.8, 0.3, 0.8), add(gold, X, 4.58, front + 0.5, 0.8, 0.22, 0.8);
  }
  // The counter, with a screen and a stack of gold bars
  const { w: long, d: deepness, z: cz } = bankCounter;
  add(navy, x, 0.55, cz, long, 1.04, deepness), add(marble, x, 1.1, cz, long + 0.2, 0.08, deepness + 0.16), add(gold, x, 0.92, cz + deepness / 2 + 0.01, long - 0.3, 0.06, 0.04);
  for (let i = -2; i <= 2; i++) add(gold, x + i * 1.2, 0.5, cz + deepness / 2 + 0.01, 0.05, 0.7, 0.04);
  add(deep, x - 1.4, 1.42, cz - 0.1, 0.7, 0.44, 0.05), add(deep, x - 1.4, 1.18, cz - 0.12, 0.12, 0.12, 0.12);
  for (const [u, v] of [[-0.15, 0], [0.15, 0], [0, 1]]) add(gold, x + 2.2 + u, 1.18 + v * 0.1, cz + 0.1, 0.26, 0.09, 0.5);
  // The cash machines
  const glow = new T.MeshBasicMaterial({ color: 0x8ce7d5 });
  for (const { x: X, z: Z } of bankMachines) {
    const s = Math.sign(X - x);
    add(navy, X, 0.85, Z, 0.76, 1.7, 1.06), add(teal, X - s * 0.39, 1.56, Z, 0.03, 0.2, 1), add(glow, X - s * 0.39, 1.24, Z, 0.03, 0.34, 0.56);
    add(steel, X - s * 0.47, 0.96, Z, 0.2, 0.05, 0.6), add(deep, X - s * 0.39, 0.74, Z, 0.03, 0.07, 0.44);
  }
  // Armchairs and plants at the windows
  for (const { x: X, z: Z } of bankChairs) {
    const s = Math.sign(X - x);
    add(navy, X, 0.36, Z, 0.8, 0.28, 0.8), add(navy, X + s * 0.36, 0.7, Z, 0.16, 0.6, 0.86);
    for (const v of [-1, 1]) add(navy, X, 0.54, Z + v * 0.38, 0.78, 0.22, 0.14);
    for (const u of [-1, 1]) for (const v of [-1, 1]) add(gold, X + u * 0.32, 0.12, Z + v * 0.32, 0.06, 0.2, 0.06);
    const px = x + s * 4.4, pz = front - 0.8;
    add(marble, px, 0.32, pz, 0.56, 0.6, 0.56, cylinder);
    for (let i = 0; i < 7; i++) add(leaf, px + 0.24 * cos(i * 2.4), 0.95 + (i % 3) * 0.24, pz + 0.24 * sin(i * 2.4), 0.42, 0.62, 0.42, sphere);
  }
  flush(root);
  // The door of the safe on the left of the board, and the mark of the bank on the right
  const metal = new T.MeshStandardMaterial({ color: steel, metalness: 0.7, roughness: 0.35 }), brass = new T.MeshStandardMaterial({ color: gold, metalness: 0.6, roughness: 0.4 });
  const put = (geometry, material, X, Y, Z, turn = 0) => {
    const o = new T.Mesh(geometry, material);
    o.position.set(X, Y, Z), o.rotation.z = turn;
    root.add(o);
  };
  const disc = (r, thick) => new T.CylinderGeometry(r, r, thick, 40).rotateX(PI / 2), bar = new T.BoxGeometry(1, 0.09, 0.09);
  const safe = x - 6.7, wall = back + 0.34;
  put(disc(1.28, 0.16), metal, safe, 1.75, wall + 0.06), put(new T.TorusGeometry(1.28, 0.09, 10, 48), brass, safe, 1.75, wall + 0.14);
  put(disc(0.3, 0.12), brass, safe, 1.75, wall + 0.2);
  for (let i = 0; i < 3; i++) put(bar, brass, safe, 1.75, wall + 0.28, (i * PI) / 3);
  for (let i = 0; i < 12; i++) put(disc(0.06, 0.05), brass, safe + 1.05 * cos((i * PI) / 6), 1.75 + 1.05 * sin((i * PI) / 6), wall + 0.16);
  const mark = x + 6.7;
  put(disc(1.05, 0.06), brass, mark, 2.3, wall + 0.03);
  const blue = new T.MeshStandardMaterial({ color: navy, roughness: 0.6 });
  for (const [u, h] of [[-0.5, 0.5], [0, 0.85], [0.5, 1.2]]) put(new T.BoxGeometry(0.32, h, 0.05), blue, mark + u, 1.75 + h / 2, wall + 0.08);

  // ------------------------------------------------------------ The price boards
  const board = picture(1024, 512), row = 86;
  const screen = new T.Mesh(new T.PlaneGeometry(7.6, 3.1), new T.MeshBasicMaterial({ map: board.map }));
  screen.position.set(x, 2.95, wall + 0.06);
  put(new T.BoxGeometry(7.8, 3.3, 0.08), blue, x, 2.95, wall);
  root.add(screen);
  // The line that runs over the windows, for the street
  const tape = picture(2048, 64), bands = [-1, 1].map((s) => {
    const map = s < 0 ? tape.map : tape.map.clone();
    map.wrapS = T.RepeatWrapping, map.repeat.x = 0.42;
    const o = new T.Mesh(new T.PlaneGeometry(6.4, 0.48), new T.MeshBasicMaterial({ map }));
    o.position.set(x + s * 5.55, 3.55, front + 0.2);
    root.add(o);
    return map;
  });
  let drawn;
  function paint(tick) {
    const at = floor(tick / quoteTicks);
    if (at === drawn) return;
    drawn = at;
    const list = assets.map((o) => ({ id: o.id, cost: '$' + price(o.id, tick).toLocaleString('en-US', { minimumFractionDigits: 2 }), share: change(o.id, tick) }));
    // The arrow tells the direction as well as the colour.
    const text = (share) => (share < -0.00005 ? '▼ ' : share > 0.00005 ? '▲ ' : '• ') + abs(share * 100).toFixed(1) + '%';
    const ink = (share) => (share < -0.00005 ? '#ff9d86' : share > 0.00005 ? '#7be8c4' : '#c3d0d5');
    const { c } = board;
    c.fillStyle = '#081722', c.fillRect(0, 0, 1024, 512);
    c.textBaseline = 'middle';
    list.forEach(({ id, cost, share }, i) => {
      const X = i < 5 ? 24 : 536, Y = 84 + (i % 5) * row;
      c.fillStyle = '#16303f', c.fillRect(X, Y + row / 2 - 2, 464, 2);
      c.textAlign = 'left', c.fillStyle = '#ffd88a', c.font = '800 42px system-ui', c.fillText(id, X, Y);
      c.textAlign = 'right', c.fillStyle = '#f2f7f6', c.font = '600 38px system-ui', c.fillText(cost, X + 300, Y);
      c.fillStyle = ink(share), c.font = '600 32px system-ui', c.fillText(text(share), X + 464, Y);
    });
    board.map.needsUpdate = true;
    const { c: t } = tape;
    t.fillStyle = '#081722', t.fillRect(0, 0, 2048, 64), t.textBaseline = 'middle', t.textAlign = 'left', t.font = '700 36px system-ui';
    list.slice(0, 8).forEach(({ id, share }, i) => {
      t.fillStyle = '#ffd88a', t.fillText(id, i * 256 + 10, 33);
      t.fillStyle = ink(share), t.fillText(text(share), i * 256 + 118, 33);
    });
    for (const map of bands) map.needsUpdate = true;
  }
  const clerk = { ...bankClerk, y: 0.02, v: 0, a: PI / 2 };
  return {
    // Whoever works here, while the bank is open
    clerk: (w, q) => dealerOpen(w.hour) && dist(clerk, q) < 90 && clerk,
    update(w, q, reach) {
      const far = max(abs(q.x - x), abs(q.z - z));
      root.visible = far < min(reach, 420);
      if (far > 130) return;
      paint(w.tick);
      for (const map of bands) map.offset.x = (w.tick / 1500) % 1;
    },
  };
}
