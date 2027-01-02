// The real estate office on the avenue: the counter, two tables with a model of a
// neighbourhood, and the pictures of the homes for sale today in both windows and on
// the wall behind the counter. The walls and the roof are drawn with the other shops,
// see venues.js. The pictures are also those of the menu, see estate-ui.js.
import * as T from 'three';
import { kinds, showcase } from './estate.js';
import { agencyChairs, agencyClerk, agencyCounter, agencyShop, dealerOpen, dist } from './world.js';

const { PI, abs, floor, max, min } = Math;
const teal = 0x008f7d, deep = 0x006056, cream = 0xf4efe2, oak = 0xb98656, dark = 0x24383a, leaf = 0x3f8a54;
const money = (n) => '$' + n.toLocaleString('en-US');

// One home of each kind, in a square of 100 by 64
const looks = {
  trailer(c) {
    box(c, '#e9ded0', 18, 28, 58, 22), box(c, '#c65f3e', 18, 39, 58, 5), box(c, '#7b8a8c', 16, 25, 62, 4);
    glass(c, 25, 31, 12, 7), glass(c, 57, 31, 13, 7), box(c, '#5d4636', 43, 31, 8, 18);
    for (const x of [29, 64]) disc(c, '#26302f', x, 51, 5), disc(c, '#b8bfbd', x, 51, 2);
    box(c, '#5d666b', 76, 47, 9, 2);
  },
  compact(c) {
    box(c, '#f0e2c4', 27, 32, 46, 22), roof(c, '#a8482f', 22, 33, 50, 15, 78, 33);
    box(c, '#5d4636', 45, 39, 10, 15), glass(c, 32, 38, 9, 8), glass(c, 59, 38, 9, 8);
  },
  flat(c) {
    box(c, '#d9c8ab', 30, 10, 40, 44), box(c, '#5d666b', 28, 8, 44, 3);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) glass(c, 34 + i * 12, 14 + j * 12, 8, 7), box(c, '#8a5f3c', 33 + i * 12, 22 + j * 12, 10, 1.6);
    box(c, '#5d4636', 46, 47, 8, 7);
  },
  town(c) {
    box(c, '#e8e0cf', 31, 20, 32, 34), roof(c, '#5b4a44', 27, 21, 47, 8, 67, 21), box(c, '#c9a57a', 63, 34, 14, 20), box(c, '#5b4a44', 61, 32, 18, 3);
    glass(c, 36, 25, 9, 8), glass(c, 50, 25, 9, 8), glass(c, 36, 40, 9, 9), box(c, '#5d4636', 50, 40, 8, 14), box(c, '#8d989a', 65, 41, 10, 13);
  },
  beach(c) {
    box(c, '#f3dc9c', 0, 50, 100, 14), box(c, '#4db3c8', 0, 46, 100, 5);
    for (const x of [30, 48, 68]) box(c, '#8a5f3c', x, 42, 2.4, 12);
    box(c, '#f4502a', 27, 26, 46, 17), box(c, '#fffaf0', 24, 22, 52, 5), glass(c, 32, 30, 15, 9), glass(c, 52, 30, 16, 9);
    box(c, '#7a5433', 84, 26, 2.4, 26);
    for (const [x, y] of [[77, 24], [81, 20], [89, 20], [93, 25]]) roof(c, '#3f8a54', 85, 27, x, y, x + 3, y + 5);
  },
  mansion(c) {
    box(c, '#f1ece0', 14, 24, 72, 30), roof(c, '#4d5a5e', 9, 25, 50, 8, 91, 25), box(c, '#fffaf0', 40, 24, 20, 30);
    for (const x of [41, 47, 53, 58]) box(c, '#cfc6b2', x, 28, 1.6, 26);
    for (const x of [19, 29, 64, 74]) glass(c, x, 28, 6, 8), glass(c, x, 42, 6, 9);
    box(c, '#6b4630', 46.5, 41, 7, 13);
  },
  lake(c) {
    box(c, '#4db3c8', 0, 50, 100, 14), box(c, '#f3dc9c', 0, 47, 100, 5);
    box(c, '#fffaf0', 18, 22, 64, 26), box(c, '#4d5a5e', 15, 19, 70, 4), box(c, '#e6dcc6', 36, 12, 28, 8), box(c, '#4d5a5e', 34, 10, 32, 3);
    for (const x of [22, 34, 57, 69]) glass(c, x, 26, 9, 8), glass(c, x, 37, 9, 10);
    box(c, '#d3a463', 46, 36, 8, 12);
    box(c, '#8a5f3c', 47, 50, 6, 14), box(c, '#8a5f3c', 38, 59, 24, 5), roof(c, '#fffaf0', 68, 57, 92, 57, 88, 62, 71, 62), box(c, '#24383a', 75, 54, 10, 3);
    for (const X of [8, 93]) {
      box(c, '#7a5433', X - 1, 26, 2, 22);
      for (const [x, y] of [[-7, 24], [-3, 20], [3, 20], [7, 24]]) roof(c, '#3f8a54', X, 27, X + x, y, X + x + 2, y + 5);
    }
  },
  penthouse(c) {
    box(c, '#7fa6b3', 34, 14, 32, 40), box(c, '#d3a463', 38, 5, 24, 10), box(c, '#fff3c4', 41, 7, 18, 6), box(c, '#24383a', 32, 14, 36, 2);
    for (let j = 0; j < 6; j++) box(c, '#dcecf0', 37, 19 + j * 6, 26, 2.6);
    box(c, '#9aa9ae', 14, 30, 16, 24), box(c, '#8b9ba1', 71, 24, 15, 30);
  },
};
function box(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
const glass = (c, x, y, w, h) => (box(c, '#fffaf0', x - 0.8, y - 0.8, w + 1.6, h + 1.6), box(c, '#4f8797', x, y, w, h));
function disc(c, color, x, y, r) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, PI * 2);
  c.fill();
}
function roof(c, color, ...at) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < at.length; i += 2) c.lineTo(at[i], at[i + 1]);
  c.fill();
}
export function paintHome(c, kind, x, y, w, h) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.translate(x, y);
  c.scale(w / 100, h / 64);
  const sky = c.createLinearGradient(0, 0, 0, 54);
  sky.addColorStop(0, '#8fd0e0'), sky.addColorStop(1, '#e8f6f2');
  box(c, sky, 0, 0, 100, 64);
  if (kind !== 'beach') box(c, '#7db56b', 0, 53, 100, 11);
  looks[kind]?.(c);
  c.restore();
}

export function agencyView({ scene, add, flush, canvas, cylinder, sphere, white, entries }) {
  const { x, z, w, d } = agencyShop, front = z - d / 2, back = z + d / 2;
  const root = new T.Group();
  scene.add(root);
  // No grass through the floor or the pavement in front
  entries.push({ x, z: (15 + back) / 2, w: w + 0.4, d: back - 15 });
  const planks = canvas(512, 512, (c) => {
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 3; i++) box(c, ['#c79a6b', '#bd8f60', '#cfa577', '#c39363'][(i * 3 + j + 4) % 4], i * 256 + (j % 2) * 128 + 1, j * 64 + 1, 254, 62);
  });
  planks.wrapS = planks.wrapT = T.RepeatWrapping;
  planks.repeat.set(6, 4.5);
  const ground = new T.Mesh(new T.PlaneGeometry(w - 0.3, d - 0.3), new T.MeshStandardMaterial({ map: planks, roughness: 0.8 }));
  ground.rotation.x = -PI / 2;
  ground.position.set(x, 0.035, z);
  ground.receiveShadow = true;
  root.add(ground);
  // Rugs, side walls and the wall behind the counter
  add(deep, x, 0.05, 24.6, 3.4, 0.02, 5.6, undefined, 0, 'flat'), add(cream, x, 0.056, 24.6, 3, 0.02, 5.2, undefined, 0, 'flat'), add(teal, x, 0.062, 24.6, 2.6, 0.02, 4.8, undefined, 0, 'flat');
  for (const s of [-1, 1]) add(cream, x + s * (w / 2 - 0.22), 2.4, z, 0.06, 4.7, d - 0.5), add(teal, x + s * (w / 2 - 0.26), 0.5, z, 0.06, 0.9, d - 0.5);
  add(deep, x, 2.4, back - 0.28, w - 0.4, 4.7, 0.08);
  for (let i = -13; i <= 13; i++) add(teal, x + i * 0.56, 2.4, back - 0.34, 0.07, 4.7, 0.06);
  // The fascia has the colour of the office, and so do the jambs of the entrance.
  add(new T.MeshBasicMaterial({ color: teal }), x, 5.4, front - 2.52, w + 1, 1.4, 0.02);
  for (const s of [-1, 1]) add(teal, x + s * 2.17, 2.4, front - 0.12, 0.34, 4.8, 0.18), add(white, x + s * 2.17, 2.4, front - 0.23, 0.08, 4.8, 0.04);
  // The counter, with a screen, a bell and the keys of a home
  const { w: long, d: deepness } = agencyCounter, cz = agencyCounter.z;
  add(oak, x, 0.55, cz, long, 1.04, deepness), add(cream, x, 1.1, cz, long + 0.2, 0.08, deepness + 0.16), add(teal, x, 0.55, cz - deepness / 2 - 0.01, long - 0.4, 0.5, 0.04);
  add(dark, x + 1.3, 1.42, cz + 0.1, 0.7, 0.44, 0.05), add(dark, x + 1.3, 1.18, cz + 0.12, 0.12, 0.12, 0.12), add(0xd3a463, x - 1.5, 1.18, cz - 0.2, 0.16, 0.09, 0.16, sphere);
  add(0xfffdf6, x - 0.8, 1.15, cz, 0.42, 0.015, 0.3), add(0xd3a463, x - 0.35, 1.155, cz - 0.1, 0.14, 0.02, 0.05), add(0xd3a463, x - 0.45, 1.155, cz - 0.1, 0.09, 0.02, 0.1, cylinder);
  // Streets with small houses, a different one on each table
  for (const s of [-1, 1]) {
    const X = x + s * 4.9, Z = 26.6, top = 0.86;
    add(oak, X, 0.4, Z, 2.3, 0.74, 1.2), add(cream, X, 0.8, Z, 2.6, 0.08, 1.5), add(s < 0 ? 0x7db56b : 0xe9d49a, X, top, Z, 2.46, 0.04, 1.36);
    add(0x596468, X, top + 0.025, Z, 2.46, 0.02, 0.2);
    for (let i = 0; i < 5; i++)
      for (const v of [-1, 1]) {
        const u = X - 0.96 + i * 0.48, at = Z + v * 0.38, tall = s < 0 ? 0.13 + ((i * 3 + v + 1) % 3) * 0.03 : 0.16 + ((i * 5 + v + 2) % 4) * 0.1;
        add([cream, 0xe5c9a0, 0xd9d2c0][(i + v + 3) % 3], u, top + 0.02 + tall / 2, at, 0.24, tall, 0.26);
        if (s < 0) for (const k of [-1, 1]) add([0xa8482f, 0x5b4a44][(i + v + 1) % 2], u + k * 0.065, top + 0.045 + tall, at, 0.17, 0.02, 0.3, undefined, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -k * 0.6));
        else add(0x24383a, u, top + 0.03 + tall, at, 0.26, 0.02, 0.28);
        add(leaf, u + 0.2, top + 0.09, at + v * 0.16, 0.1, 0.13, 0.1, sphere);
      }
  }
  // Armchairs and plants beside the entrance
  for (const { x: X, z: Z } of agencyChairs) {
    const s = Math.sign(X - x);
    add(teal, X, 0.36, Z, 0.8, 0.28, 0.8), add(teal, X + s * 0.36, 0.7, Z, 0.16, 0.6, 0.86);
    for (const v of [-1, 1]) add(teal, X, 0.54, Z + v * 0.38, 0.78, 0.22, 0.14);
    for (const u of [-1, 1]) for (const v of [-1, 1]) add(oak, X + u * 0.32, 0.12, Z + v * 0.32, 0.06, 0.2, 0.06);
    const px = x + s * 7.1, pz = back - 1;
    add(cream, px, 0.32, pz, 0.56, 0.6, 0.56, cylinder);
    for (let i = 0; i < 7; i++) add(leaf, px + 0.24 * Math.cos(i * 2.4), 0.95 + (i % 3) * 0.24, pz + 0.24 * Math.sin(i * 2.4), 0.42, 0.62, 0.42, sphere);
  }

  // ------------------------------------------------- The pictures of today
  const columns = 6, rows = 5, W = 320, H = 256, count = columns * rows;
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.canvas.width = columns * W, ctx.canvas.height = rows * H;
  const map = new T.CanvasTexture(ctx.canvas);
  map.colorSpace = T.SRGBColorSpace, map.anisotropy = 8;
  const face = new T.MeshBasicMaterial({ map }), geometries = Array.from({ length: count }, (_, i) => {
    // The picture is on the front. The other sides have the colour of its margin.
    const board = new T.BoxGeometry(1.15, 0.92, 0.02), { uv } = board.attributes, picture = (k) => k >= 16 && k < 20;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % columns) + (picture(k) ? uv.getX(k) : 0.015)) / columns, 1 - (floor(i / columns) + 1 - (picture(k) ? uv.getY(k) : 0.985)) / rows);
    return board;
  });
  const cards = [];
  const hang = (i, X, Y, Z, size = 1) => {
    const o = new T.Mesh(geometries[i], face);
    o.position.set(X, Y, Z), o.rotation.y = PI, o.scale.setScalar(size);
    root.add(o);
    cards.push({ o, i });
  };
  // Eight in each window, for the street, and the rest behind the counter
  for (let i = 0; i < 16; i++) {
    const s = i % 2 ? 1 : -1, k = floor(i / 2);
    hang(i, x + s * (3.15 + (k % 4) * 1.32), 2.75 - floor(k / 4) * 1.1, front + 0.3);
  }
  for (let i = 0; i < count - 16; i++) hang(16 + i, x + ((i % 7) - 3) * 1.9, 3.5 - floor(i / 7) * 1.35, back - 0.42, 1.35);
  for (const s of [-1, 1]) for (const k of [0, 1, 2, 3]) for (const e of [-0.45, 0.45]) add(dark, x + s * (3.15 + k * 1.32) + e, 3.6, front + 0.3, 0.015, 2.6, 0.015);
  flush(root);

  let drawn;
  function paint(w) {
    const list = showcase(w), key = list.map((o) => o.id).join();
    if (key === drawn) return;
    drawn = key;
    // Every kind is seen from the street.
    const order = [], groups = Object.keys(kinds).map((kind) => list.filter((o) => o.kind === kind));
    for (let i = 0; order.length < list.length; i++) for (const g of groups) if (g[i]) order.push(g[i]);
    for (const { o, i } of cards) o.visible = i < order.length;
    order.slice(0, count).forEach((o, i) => {
      const X = (i % columns) * W, Y = floor(i / columns) * H;
      box(ctx, '#fffdf6', X, Y, W, H);
      paintHome(ctx, o.kind, X + 10, Y + 10, W - 20, 162);
      ctx.textBaseline = 'middle', ctx.textAlign = 'left';
      ctx.fillStyle = '#006056', ctx.font = '900 42px system-ui';
      ctx.fillText(money(o.price), X + 14, Y + 199, W - 28);
      ctx.fillStyle = '#41565a', ctx.font = '600 25px system-ui';
      ctx.fillText(o.district ?? (o.b.mansion ? 'Lago Esmeralda' : ''), X + 14, Y + 234, W - 28);
      box(ctx, '#008f7d', X, Y + H - 6, W, 6);
    });
    map.needsUpdate = true;
  }
  const clerk = { ...agencyClerk, y: 0.02, v: 0, a: -PI / 2 };
  return {
    // Whoever works here, while the office is open
    clerk: (w, q) => dealerOpen(w.hour) && dist(clerk, q) < 90 && clerk,
    update(w, q, reach) {
      const far = max(abs(q.x - x), abs(q.z - z));
      root.visible = far < min(reach, 420);
      if (w.estate && far < 130) paint(w);
    },
  };
}
