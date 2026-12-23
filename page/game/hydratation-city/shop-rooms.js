import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { props, shapes } from './shop-props.js';
import { random } from './world.js';
import { backWall } from './elevator-view.js';

// Furniture and goods of the shops, from the plans in shops.js. visit-view.js
// draws them in the rooms, and shopfronts.js photographs the same rooms for the
// windows, so what is seen from the pavement is what is inside.
const { PI } = Math;
export const palettes = {
  coffee: { floor: 'planks', wall: 0xe9dcc6, dado: 0x5c3a2c, wood: 0x8a5a3a, accent: 0x793226, metal: 0x2b2b2b },
  flowers: { floor: 'slate', wall: 0xe6ecdf, dado: 0x5f7f68, wood: 0xa98258, accent: 0x215e50, metal: 0x394a41 },
  grocer: { floor: 'white', wall: 0xf1f3f2, dado: 0x115884, wood: 0xc9cfd2, accent: 0x115884, metal: 0x8d979c },
  gallery: { floor: 'concrete', wall: 0xf4f3ef, dado: 0xf4f3ef, wood: 0xd8d2c6, accent: 0x23252d, metal: 0x3a3d40 },
  market: { floor: 'concrete', wall: 0xf0e6d0, dado: 0x4f7a44, wood: 0xa9794a, accent: 0xb94722, metal: 0x4b5550 },
  design: { floor: 'oak', wall: 0xeee7dc, dado: 0xd8c8b0, wood: 0xb88a5c, accent: 0x1d494c, metal: 0x35383a },
  bakery: { floor: 'check', wall: 0xf3e6cd, dado: 0xb27a48, wood: 0xa56d3c, accent: 0x894823, metal: 0x4a4642 },
  studio: { floor: 'oak', wall: 0xeceae5, dado: 0xeceae5, wood: 0xc2a27c, accent: 0x314469, metal: 0x23262b },
  books: { floor: 'planks', wall: 0xdcd2ba, dado: 0x2f4a34, wood: 0x6f4a30, accent: 0x2f4a34, metal: 0x3a3126 },
  pharmacy: { floor: 'white', wall: 0xf6f9f7, dado: 0x9fd4c0, wood: 0xf0f3f1, accent: 0x0f8a5f, metal: 0xaab4b2 },
  electronics: { ceiling: 0x565b66, floor: 'dark', wall: 0x3a3e47, dado: 0x272a31, wood: 0xe5e7ea, accent: 0x2fa8c9, metal: 0x55585f },
  ramen: { floor: 'planks', wall: 0xd9bf97, dado: 0x4a2c20, wood: 0x7a4b2c, accent: 0x8f1f1f, metal: 0x3a3634 },
  pets: { floor: 'check', wall: 0xf2ecd9, dado: 0x2f8f8f, wood: 0xd2aa74, accent: 0x2f8f8f, metal: 0x5d6b6b },
  records: { ceiling: 0x5e5160, floor: 'planks', wall: 0x5b4660, dado: 0x2d2338, wood: 0x9a6a42, accent: 0xc2402d, metal: 0x2a2730 },
  laundry: { floor: 'check', wall: 0xe4f0f5, dado: 0x7fb9d6, wood: 0xe8e2d4, accent: 0x2a7fb8, metal: 0xb5bfc4 },
  arcade: { ceiling: 0x3a3158, floor: 'carpet', wall: 0x2c2350, dado: 0x1b1536, wood: 0x3a2f63, accent: 0xb3245a, metal: 0x15131f },
  lobby: { floor: 'slate', wall: 0xe8e1d4, dado: 0x9a7f62, wood: 0x8b6646, accent: 0x54685c, metal: 0xb08d4e },
  depot: { floor: 'concrete', wall: 0xc9c8c1, dado: 0x8d9290, wood: 0xa8824f, accent: 0xd2872c, metal: 0x4d565a },
};
// The second shop of each kind has other finishes, and each one its own colour.
const second = {
  coffee: { floor: 'slate', wall: 0xdfe3d6, dado: 0x27443c, wood: 0xb98d5e },
  flowers: { floor: 'check', wall: 0xf6e9e4, dado: 0xd39aa8, wood: 0xd9bd94 },
  grocer: { floor: 'concrete', wall: 0xfaf3e6, dado: 0xd9662b },
  gallery: { floor: 'oak', wall: 0xfaf9f6, dado: 0xfaf9f6 },
  market: { floor: 'planks', wall: 0xe9efdc, dado: 0x8a5f38, wood: 0x8d6640 },
  design: { floor: 'slate', wall: 0xe3ded6, dado: 0x8a6a4c, wood: 0x8a6a4c },
  bakery: { floor: 'planks', wall: 0xcfc3b0, dado: 0x4a4038, wood: 0x6e4a30 },
  studio: { floor: 'concrete', wall: 0xf7f7f5, dado: 0xf7f7f5, wood: 0xe6e2da },
  books: { floor: 'carpet', wall: 0xcfd3dc, dado: 0x2b2f4d, wood: 0xa8794c },
  pharmacy: { floor: 'check', wall: 0xfbf4f2, dado: 0xe6b0aa },
  electronics: { floor: 'white', wall: 0xe9e8f0, dado: 0x5b3fa0, wood: 0xf4f3f8 },
  ramen: { floor: 'concrete', wall: 0x3f4a59, dado: 0x1f2c3d, wood: 0xa8713f },
  pets: { floor: 'oak', wall: 0xfbf1d8, dado: 0xe0a42e, wood: 0xc79a62 },
  records: { floor: 'concrete', wall: 0x3a3550, dado: 0x26213a, wood: 0xc59a6a },
  laundry: { floor: 'oak', wall: 0xf3f1ea, dado: 0xb9cdd6, wood: 0xcfae86 },
  arcade: { floor: 'dark', wall: 0x471f42, dado: 0x2a1230, wood: 0x5a2a4c },
};
export function look(shop) {
  const { r, g, b } = new T.Color(shop.tint), pale = r + g + b > 1.7;
  return { ...palettes[shop.type], ...(shop.flip < 0 && second[shop.type]), accent: new T.Color(pale ? shop.ink : shop.tint).getHex() };
}
// Two tones of each floor, how long and how wide its pieces are, in metres.
export const floors = {
  planks: [[0x8e6544, 0x9d7350, 0x7f5839], 1.9, 0.17],
  oak: [[0xad8b64, 0xb8966e, 0xa17f59], 2.2, 0.2],
  slate: [[0x7d8583, 0x737b7a, 0x888f8b], 0.8, 0.8],
  white: [[0xb4b8b6, 0xa9aeac], 0.9, 0.9],
  concrete: [[0x8c8981, 0x85827b], 2.4, 2.4],
  check: [[0xc9c3b4, 0x7d868a], 0.55, 0.55],
  dark: [[0x3d4148, 0x383c43], 1.2, 1.2],
  carpet: [[0x33275e, 0x3c2a63, 0x2a2456, 0x46306a], 0.7, 0.7],
};

export const geometries = {
  box: new T.BoxGeometry(),
  rounded: new RoundedBoxGeometry(1, 1, 1, 2, 0.09),
  cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 16),
  sphere: new T.SphereGeometry(0.5, 12, 8),
  cone: new T.ConeGeometry(0.5, 1, 14),
  roundcone: new T.LatheGeometry(
    [[0, -0.5], [0.36, -0.5], [0.5, -0.42], [0.49, -0.34], [0.2, 0.36], [0.1, 0.48], [0, 0.5]].map(([x, y]) => new T.Vector2(x, y)), 14),
  torus: new T.TorusGeometry(0.375, 0.125, 6, 16).rotateX(PI / 2).scale(1, 4, 1),
};
// House Planner objects whose front is towards +x.
const sideways = new Set(`armchair-lounge bookshelf laptop sideboard sofa-three-seat sofa-two-seat study-desk bench
  cat-sitting dog-sitting office-chair dining-chair chair dog-house kitchen-counter kitchen-fridge kitchen-sink kitchen-stove bicycle`.split(/\s+/));

const goods = {
  books: [0x9d4a38, 0xc2a469, 0x46615c, 0xd9b25c, 0xe4d9bd, 0x7c5b43, 0x3f5470, 0x7a3048, 0xefe9dc],
  packs: [0xd3a23f, 0x7d9c4e, 0xb9492f, 0xf0e6cc, 0x2f6f9f, 0xe07a3a, 0x7e5a96, 0xf4f1ea, 0x3f8f7a],
  drinks: [0xc33e30, 0x2f7f4a, 0xe0b83a, 0x3a6fb0, 0xe9e6df, 0x7a3f22, 0x58b0c0],
  medicine: [0xffffff, 0xf4f7f6, 0x4fa88a, 0x3f86b8, 0xe05c4a, 0xf0c24a, 0xffffff],
  flowers: [0xd8506a, 0xf0b63c, 0xf6efe6, 0xb56ab8, 0xe8683c, 0xf59ab0, 0x7f7fd0],
  covers: [0xc2402d, 0xe0b04a, 0x2f6c74, 0x20243a, 0xe9e2d2, 0x7a4a8c, 0xe07f9a, 0x3f7f4a, 0xd9682f],
  clothes: [[0x33466b, 0xe8e3d8, 0x7f8c8a, 0x23262e, 0xc9b79a], [0xa34a3c, 0xd9a24a, 0x4d6a54, 0xefe9de, 0x5a4a63]],
  pets: [0xe0a42e, 0x2f8f8f, 0xc9503a, 0x7f9c4a, 0xf0e6cc, 0x5a7fb0],
  neon: [0x7dffcf, 0xff5fb0, 0xfff36b, 0x5fc8ff, 0xff8b4a],
  fruit: [[0xd8772f, 0xe8a33a], [0xb8302c, 0xd8553f], [0x7fa83f, 0x9cc25a], [0xf0cf3f, 0xf6dd6a], [0x6d2f5a, 0x84406e], [0x4f8a3a, 0x6aa04f]],
};

// `put(shape, color, matrix, glow)` receives every piece in the room's own axes.
export function furnisher(put, palette, seed = 1) {
  const { wood, accent, metal } = palette;
  const white = 0xf6f3ec, dark = 0x24272b, cream = 0xf3e8cf, brass = 0xc79a55, green = 0x4c7a45, warm = 0xffdf9e, steel = 0xb4bcc0;
  const place = new T.Matrix4(), local = new T.Matrix4(), turn = new T.Matrix4(),
    euler = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion(), at = new T.Vector3(), size = new T.Vector3();
  let rng;
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const shade = (color, by) => new T.Color(color).multiplyScalar(by).getHex();
  // A piece of the object being drawn: centre, size, shape and rotation.
  function k(color, x, y, z, w, h, d, shape = 'box', rx = 0, ry = 0, rz = 0, glow = false) {
    local.compose(at.set(x, y, z), q.setFromEuler(euler.set(rx, ry, rz)), size.set(w, h, d));
    put(shape, color, new T.Matrix4().multiplyMatrices(place, local), glow);
  }
  const lit = (color, x, y, z, w, h, d, shape = 'box', rz = 0) => k(color, x, y, z, w, h, d, shape, 0, 0, rz, true);
  const tube = (color, x, y, z, r, h) => k(color, x, y, z, r, h, r, 'cylinder');
  const ball = (color, x, y, z, r, h = r, d = r) => k(color, x, y, z, r, h, d, 'sphere');
  const legs = (color, w, h, d, t = 0.05) => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k(color, x * (w / 2 - t), h / 2, z * (d / 2 - t), t, h, t);
  };
  // Calls draw(position) for as many things of `step` metres as fit.
  const along = (w, step, draw) => {
    const n = Math.max(1, Math.floor(w / step));
    for (let i = 0; i < n; i++) draw(((i + 0.5) * w) / n - w / 2, i, w / n);
  };
  function object(id, x = 0, y = 0, z = 0, ry = 0, scale = 1) {
    const base = place.clone();
    turn.makeRotationY(ry - (sideways.has(id) ? PI / 2 : 0)).setPosition(x, y, z).scale(size.setScalar(scale));
    place.multiply(turn);
    for (const [shape, w, h, d, X, Y, Z, color, axis = 0, rx = 0, Ry = 0, rz = 0] of props[id].parts) {
      const m = new T.Matrix4().makeRotationFromEuler(euler.set(rx, Ry, rz)).setPosition(X, Y, Z);
      if (axis) m.multiply(local.makeRotationFromEuler(euler.set(axis === 2 ? PI / 2 : 0, 0, axis === 1 ? -PI / 2 : 0)));
      // The size is given in the axes of the object, not of the turned shape.
      m.scale(axis === 1 ? size.set(h, w, d) : axis === 2 ? size.set(w, d, h) : size.set(w, h, d));
      put(shapes[shape], color, m.premultiply(place), false);
    }
    place.copy(base);
  }
  function books(x, y, z, w, h, d) {
    for (let u = x - w / 2; u < x + w / 2 - 0.05; ) {
      const t = 0.028 + rng() * 0.04, tall = h * (0.68 + 0.27 * rng());
      if (rng() < 0.06) u += 0.09;
      else k(pick(goods.books), u + t / 2, y + tall / 2, z, t, tall, d, 'box', 0, 0, rng() < 0.05 ? 0.12 : 0);
      u += t + 0.004;
    }
  }
  function packs(x, y, z, w, h, d, colors, round = 0.3) {
    for (let u = x - w / 2; u < x + w / 2 - 0.08; ) {
      const t = 0.1 + rng() * 0.09, tall = h * (0.5 + 0.4 * rng()), color = pick(colors), can = rng() < round;
      const n = 1 + Math.floor(rng() * 3);
      for (let i = 0; i < n && u < x + w / 2 - t / 2; i++, u += t + 0.012) {
        k(color, u + t / 2, y + tall / 2, z, t, tall, can ? t : d, can ? 'cylinder' : 'box');
        k(white, u + t / 2, y + tall * 0.52, z + (can ? t / 2 : d / 2), t * 0.7, tall * 0.3, 0.008);
      }
    }
  }
  // Shelves from the floor up: a back, sides, boards and what lies on them.
  function shelving(w, h, d, rows, fill, { board = wood, back = shade(board, 0.62), foot = 0.12 } = {}) {
    k(back, 0, h / 2, -d / 2 + 0.02, w, h, 0.04);
    for (const s of [-1, 1]) k(board, s * (w / 2 - 0.02), h / 2, 0, 0.04, h, d);
    const step = (h - foot - 0.05) / rows;
    for (let i = 0; i <= rows; i++) {
      const y = foot + i * step;
      k(board, 0, y - 0.018, 0, w, 0.036, d);
      if (i < rows) fill(y, step - 0.05, i);
    }
  }
  const flower = (x, y, z, color, r = 0.09) => {
    k(green, x, y - 0.13, z, 0.014, 0.26, 0.014);
    ball(color, x, y, z, r, r * 0.8);
    if (r > 0.08) ball(0xf3d368, x, y + r * 0.32, z, r * 0.4);
  };
  const bunch = (x, y, z, r, color = pick(goods.flowers), n = 9) => {
    for (let i = 0; i < 5; i++) ball(shade(green, 0.8 + rng() * 0.5), x + (rng() - 0.5) * r * 1.5, y + rng() * r * 0.5, z + (rng() - 0.5) * r * 1.5, r * 0.8, r * 1.1);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, u = r * 0.85 * Math.sqrt((i + 0.5) / n);
      flower(x + Math.cos(a) * u, y + r * (1.05 + 0.35 * rng()), z + Math.sin(a) * u, rng() < 0.2 ? white : color, r * 0.44);
    }
  };
  const pot = (x, y, z, r, color, n) => {
    k(color, x, y + r * 0.8, z, r * 1.7, r * 1.6, r * 1.7, 'cylinder');
    bunch(x, y + r * 1.7, z, r, undefined, n);
  };
  const loaf = (x, y, z, kind) => {
    const crust = [0xc98a45, 0xb8722f, 0xdba860, 0xa9632c][kind % 4];
    if (kind % 4 === 1) k(crust, x, y + 0.045, z, 0.09, 0.09, 0.42, 'sphere');
    else if (kind % 4 === 2) {
      k(crust, x, y + 0.04, z, 0.17, 0.1, 0.17, 'torus');
      ball(shade(crust, 1.15), x, y + 0.05, z, 0.1, 0.05);
    } else {
      ball(crust, x, y + 0.06, z, 0.24, 0.15, 0.18);
      for (const u of [-0.05, 0.02, 0.09]) k(cream, x + u - 0.02, y + 0.128, z, 0.014, 0.012, 0.09, 'box', 0, 0.5);
    }
  };
  const cake = (x, y, z, kind) => {
    const c = [0xf3d9d2, 0x5a3322, 0xf4e8c8, 0xc9554a][kind % 4];
    tube(c, x, y + 0.05, z, 0.2, 0.1);
    tube(kind % 4 === 1 ? 0x7a4a32 : white, x, y + 0.108, z, 0.2, 0.018);
    ball(kind % 2 ? 0xd23a3a : 0xf0b63c, x, y + 0.135, z, 0.05);
  };
  const cup = (x, y, z, color = white) => {
    k(color, x, y + 0.045, z, 0.085, 0.09, 0.085, 'cylinder');
    k(0x3b2115, x, y + 0.088, z, 0.072, 0.006, 0.072, 'cylinder');
    k(color, x, y + 0.006, z, 0.15, 0.012, 0.15, 'cylinder');
  };
  const bowl = (x, y, z) => {
    k(0x8f1f1f, x, y + 0.05, z, 0.24, 0.1, 0.24, 'cylinder');
    k(0xd9a24a, x, y + 0.103, z, 0.21, 0.01, 0.21, 'cylinder');
    ball(white, x + 0.05, y + 0.11, z, 0.07, 0.03);
    k(0x3f6a35, x - 0.05, y + 0.11, z + 0.03, 0.07, 0.015, 0.03);
    for (const u of [0, 0.02]) k(0x2f1c12, x + 0.15 + u, y + 0.008, z, 0.008, 0.008, 0.24);
  };
  const plant = (x, y, z, r, h) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      k(shade(green, 0.75 + rng() * 0.6), x + Math.cos(a) * r * 0.45, y + h * 0.5, z + Math.sin(a) * r * 0.45, r * 0.34, h, r * 0.12, 'sphere', Math.sin(a) * 0.5, a, -Math.cos(a) * 0.5);
    }
  };
  const screen = (x, y, z, w, h, color, tilt = 0) => {
    k(dark, x, y, z, w, h, 0.05, 'box', tilt);
    k(color, x, y + Math.sin(-tilt) * 0.028, z + 0.028, w - 0.05, h - 0.05, 0.008, 'box', tilt, 0, 0, true);
  };
  const register = (x, y, z) => {
    k(dark, x, y + 0.05, z, 0.34, 0.1, 0.34);
    screen(x, y + 0.27, z + 0.02, 0.36, 0.26, 0x9fd0de, -0.2);
    k(white, x + 0.3, y + 0.04, z + 0.08, 0.1, 0.08, 0.17);
  };
  const counter = (w, h, d, { front = accent, top = wood } = {}) => {
    k(front, 0, (h - 0.06) / 2 + 0.05, 0, w - 0.06, h - 0.16, d - 0.08);
    k(shade(front, 0.55), 0, 0.05, 0, w - 0.14, 0.1, d - 0.16);
    along(w - 0.1, 0.62, (x, i, t) => k(shade(front, 1.18), x, h / 2, d / 2 - 0.03, t - 0.1, h - 0.36, 0.02));
    k(top, 0, h - 0.03, 0, w, 0.06, d);
  };
  const art = (n, w, h) => {
    const [a, b, c] = [[0xc2593f, 0xe6b35c, 0xf3efe6], [0x3f6d86, 0xdfe6e0, 0xd97a4a], [0x4d5a45, 0xd9a15a, 0xefe6cf], [0x23252d, 0xc9473a, 0xf4f1e8], [0xe0c9a0, 0x2f5a63, 0xb5533c], [0x6b3f5c, 0xf0b9a4, 0x2c2a3f]][n % 6];
    k(dark, 0, 0, 0, w, h, 0.05);
    k(c, 0, 0, 0.028, w - 0.07, h - 0.07, 0.01);
    if (n % 3 === 0) {
      ball(a, -w * 0.14, h * 0.08, 0.034, w * 0.42, w * 0.42, 0.012);
      k(b, w * 0.12, -h * 0.22, 0.038, w * 0.56, h * 0.2, 0.01);
    } else if (n % 3 === 1) for (let i = 0; i < 5; i++) k(i % 2 ? a : b, ((i - 2) * w) / 6, 0, 0.036, w / 7, h * (0.36 + 0.1 * ((i * 3) % 5)), 0.01);
    else {
      k(a, 0, -h * 0.18, 0.036, w - 0.1, h * 0.46, 0.01);
      ball(b, w * 0.18, h * 0.16, 0.036, w * 0.26, w * 0.26, 0.012);
      k(shade(a, 0.7), -w * 0.12, -h * 0.02, 0.042, w * 0.5, h * 0.2, 0.01, 'box', 0, 0, 0.32);
    }
  };

  const draw = {
    // Coffee
    backbar(w, d, h) {
      shelving(w, h, d, 4, (y, t, i) => {
        if (i < 2) along(w - 0.2, 0.42, (x) => (k(shade(wood, 0.8), x, y + 0.14, 0, 0.34, 0.26, d - 0.12), k(brass, x, y + 0.14, d / 2 - 0.05, 0.1, 0.03, 0.02)));
        else if (i === 2) along(w - 0.3, 0.17, (x) => rng() < 0.8 && k(pick([white, 0x3a5a5c, 0xb5533c, cream]), x, y + 0.06, 0.02, 0.1, 0.11, 0.1, 'cylinder'));
        else packs(0, y, 0, w - 0.2, t, 0.16, [0x5a3a26, 0xb98a4e, 0x2f3d3a, 0xe4d6bd], 0.7);
      });
      for (const x of [-1.5, 0, 1.5]) {
        k(0x1f2624, x, h + 0.36, d / 2 - 0.1, 1.36, 0.56, 0.04);
        for (let i = 0; i < 4; i++) lit(0xe9dfc8, x - 0.28 + rng() * 0.05, h + 0.5 - i * 0.1, d / 2 - 0.075, 0.45 + rng() * 0.12, 0.022, 0.006), lit(brass, x + 0.46, h + 0.5 - i * 0.1, d / 2 - 0.075, 0.16, 0.022, 0.006);
      }
    },
    coffeebar(w, d, h) {
      counter(w, h, d);
      object('coffee-machine', -w * 0.33, h, 0, PI, 1.5);
      object('coffee-machine', -w * 0.33 + 0.5, h, 0, PI, 1.25);
      tube(dark, -w * 0.33 + 1, h + 0.12, 0, 0.18, 0.24);
      k(0xcfe3e6, -w * 0.33 + 1, h + 0.33, 0, 0.17, 0.2, 0.17, 'cone', PI);
      k(brass, 0.4, h + 0.02, 0, 1.3, 0.04, 0.5);
      for (let i = 0; i < 9; i++) (i % 2 ? cake : loaf)(-0.1 + (i % 5) * 0.25, h + 0.04, i < 5 ? -0.12 : 0.12, i);
      k(0xdcecee, 0.4, h + 0.34, 0.25, 1.3, 0.02, 0.02);
      for (const x of [-0.25, 1.05]) k(0xdcecee, x, h + 0.18, 0.25, 0.02, 0.32, 0.02);
      register(w * 0.36, h, 0);
      for (let i = 0; i < 5; i++) cup(w * 0.2 + i * 0.14, h, 0.2);
    },
    ledge(w, d, h) {
      k(wood, 0, h - 0.03, 0, w, 0.06, d);
      for (const x of [-1, 1]) k(metal, x * (w / 2 - 0.1), h / 2, 0, 0.05, h, 0.05);
      cup(-w * 0.25, h, 0);
      cup(w * 0.22, h, 0.05, accent);
      plant(0, h, -0.03, 0.14, 0.24);
      k(white, w * 0.36, h + 0.01, 0, 0.2, 0.015, 0.28, 'box', 0, 0.3);
    },
    banquette(w, d, h) {
      k(shade(wood, 0.75), 0, 0.2, 0, w, 0.4, d);
      along(w, 0.75, (x, i, t) => {
        k(accent, x, 0.45, 0.04, t - 0.02, 0.14, d - 0.1, 'rounded');
        k(accent, x, 0.75, -d / 2 + 0.12, t - 0.02, 0.5, 0.14, 'rounded');
        if (i % 3 === 1) k(brass, x, 0.68, -0.08, 0.36, 0.34, 0.12, 'rounded', -0.3);
      });
      k(wood, 0, h, -d / 2 + 0.08, w, 0.04, 0.16);
    },
    cafetable(w, d, h, { bowls }) {
      tube(metal, 0, 0.02, 0, w * 0.62, 0.04);
      tube(metal, 0, h / 2, 0, 0.07, h);
      if (bowls) {
        k(wood, 0, h - 0.02, 0, w, 0.05, d);
        bowl(-0.18, h, 0.05);
        tube(0x8f1f1f, 0.25, h + 0.07, -0.2, 0.06, 0.14);
      } else {
        tube(wood, 0, h - 0.02, 0, w, 0.05);
        cup(-0.14, h, 0.1);
        if (rng() < 0.6) cup(0.18, h, -0.1, accent);
        else tube(white, 0.1, h + 0.06, -0.1, 0.05, 0.1), flower(0.1, h + 0.25, -0.1, pick(goods.flowers), 0.07);
      }
    },
    pendant(w, d, h, { green: leaf }) {
      k(dark, 0, 2.85, 0, 0.02, 0.56, 0.02);
      k(leaf ? 0x2f5a45 : brass, 0, 2.5, 0, w, 0.2, w, 'cone');
      lit(warm, 0, 2.4, 0, 0.17, 0.12, 0.17, 'sphere');
    },
    // Flowers
    flowersteps(w, d) {
      for (let i = 0; i < 3; i++) {
        const z = d / 2 - (i + 0.5) * (d / 3), y = 0.25 + i * 0.36;
        k(wood, 0, y - 0.03, z, w, 0.05, d / 3);
        k(shade(wood, 0.7), 0, y / 2 - 0.03, z + d / 6 - 0.03, w, y, 0.03);
        along(w, 0.47, (x, j) => pot(x, y, z, 0.15, pick([0xb4694a, 0xd8d2c4, 0x8fa39b, 0x6f7f86]), 8));
      }
    },
    bucket(w) {
      k(0x9aa8ab, 0, 0.2, 0, w * 0.8, 0.4, w * 0.8, 'cylinder');
      bunch(0, 0.44, 0, 0.22, undefined, 16);
    },
    hangingplant() {
      for (const x of [-0.12, 0.12]) k(brass, x, 2.85, 0, 0.012, 0.6, 0.012, 'box', 0, 0, x * 2);
      k(0xb4694a, 0, 2.5, 0, 0.3, 0.2, 0.3, 'cylinder');
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4, drop = rng() * 0.5;
        ball(shade(green, 0.8 + rng() * 0.6), Math.cos(a) * 0.2, 2.58 - drop, Math.sin(a) * 0.2, 0.16, 0.18);
      }
    },
    worktable(w, d, h) {
      k(wood, 0, h - 0.04, 0, w, 0.08, d);
      k(shade(wood, 0.8), 0, 0.24, 0, w - 0.1, 0.04, d - 0.1);
      legs(shade(wood, 0.7), w, h - 0.06, d, 0.08);
      for (const [i, c] of [accent, cream, 0xb98a5a].entries()) k(c, -w * 0.32 + i * 0.13, h + 0.05, -d * 0.25, 0.1, 0.1, 0.5, 'cylinder', PI / 2);
      k(cream, w * 0.1, h + 0.006, 0.05, 0.6, 0.012, 0.45, 'box', 0, 0.2);
      for (let i = 0; i < 3; i++) k([0x7c8a8d, 0xb4694a, white][i], w * 0.3 + i * 0.14, h + 0.09, -0.15, 0.11, 0.18, 0.11, 'cylinder');
      for (let i = 0; i < 3; i++) k(shade(wood, 0.9), -w * 0.3 + i * w * 0.28, 0.38, 0, 0.36, 0.24, 0.36);
    },
    vases(w, d, h) {
      shelving(w, h, d, 4, (y, t) =>
        along(w - 0.15, 0.36, (x) => {
          const c = pick([0xc4694a, 0xe2d8c4, 0x476a70, 0xcaa14d, 0x2f3a3f, 0xf0ebe0]), r = 0.12 + rng() * 0.1, tall = t * (0.4 + rng() * 0.4);
          if (rng() < 0.25) return pot(x, y, 0, 0.09, c, 5);
          k(c, x, y + tall / 2, 0, r, tall, r, pick(['cylinder', 'roundcone', 'sphere', 'roundcone']));
        }));
    },
    // Convenience shop and market
    gondola(w, d, h, { goods: n = 0 }) {
      const colors = [goods.packs, [0xc33e30, 0xe0b83a, 0x3a6fb0, 0xf4f1ea, 0x7e5a96], [0x7d9c4e, 0xd3a23f, 0xf0e6cc, 0xb9492f]][n];
      for (const side of h > 1.6 ? [1] : [1, -1]) {
        k(white, 0, h / 2, side > 0 && h > 1.6 ? -d / 2 + 0.03 : 0, w, h, 0.05);
        const rows = Math.round(h / 0.4), deep = h > 1.6 ? d - 0.1 : d / 2 - 0.04;
        for (let i = 0; i < rows; i++) {
          const y = 0.14 + i * ((h - 0.14) / rows), z = h > 1.6 ? 0.02 : (side * (d / 2)) / 2 + side * 0.02;
          k(0xe7e9e8, 0, y - 0.015, z, w, 0.03, deep);
          k(accent, 0, y - 0.01, z + (side * deep) / 2, w, 0.05, 0.012);
          packs(0, y, z, w - 0.06, (h - 0.14) / rows - 0.06, deep * 0.62, colors);
        }
      }
      for (const x of [-1, 1]) k(metal, x * (w / 2 - 0.02), h / 2, 0, 0.04, h + 0.04, d);
      k(accent, 0, h + 0.1, 0, w * 0.5, 0.2, 0.04);
    },
    cooler(w, d, h) {
      k(0xdfe5e6, 0, h / 2, -0.04, w, h, d - 0.08);
      lit(0xb9d3de, 0, h / 2 + 0.06, d / 2 - 0.07, w - 0.08, h - 0.3, 0.02);
      const n = Math.max(2, Math.round(w / 0.75)), t = (w - 0.08) / n;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.04 + (i + 0.5) * t;
        for (let j = 0; j < 5; j++) {
          const y = 0.28 + j * 0.34;
          k(steel, x, y, d / 2 - 0.04, t - 0.06, 0.015, 0.1);
          for (let u = -t / 2 + 0.08; u < t / 2 - 0.06; ) {
            const c = pick(goods.drinks);
            for (let m = 0; m < 3 && u < t / 2 - 0.06; m++, u += 0.075) k(c, x + u, y + 0.12, d / 2 - 0.03, 0.062, 0.2, 0.062, 'cylinder', 0, 0, 0, true);
          }
        }
        k(steel, x + t / 2, h / 2 + 0.06, d / 2, 0.035, h - 0.28, 0.03);
        k(dark, x + t / 2 - 0.08, h / 2, d / 2 + 0.03, 0.025, 0.5, 0.03);
      }
      lit(0xd9f2ff, 0, h - 0.08, d / 2 - 0.02, w - 0.1, 0.1, 0.03);
    },
    till(w, d, h) {
      counter(w, h, d);
      register(-w * 0.2, h, 0);
      k(accent, w * 0.28, h + 0.1, 0.12, 0.3, 0.2, 0.2);
      for (let i = 0; i < 4; i++) k(pick(goods.packs), w * 0.18 + i * 0.07, h + 0.23, 0.12, 0.05, 0.08, 0.14);
    },
    snacks(w, d, h) {
      shelving(w, h, d, 5, (y, t) => packs(0, y, 0.02, w - 0.1, t, d * 0.5, goods.packs, 0.1), { board: 0xe7e9e8, back: white });
      k(accent, 0, h + 0.1, 0, w, 0.18, 0.06);
    },
    fruitstand(w, d, h, { goods: n }) {
      k(shade(wood, 0.7), 0, 0.3, -0.1, w, 0.6, d - 0.3);
      along(w, 0.95, (x, i, t) => {
        for (const [row, z] of [d * 0.24, -d * 0.2].entries()) {
          const y = 0.62 + row * 0.32, [a, b] = goods.fruit[(i + row * 2 + n * 3) % 6];
          k(wood, x, y, z, t - 0.06, 0.05, d * 0.42, 'box', 0.24);
          for (const e of [-1, 1]) k(shade(wood, 1.15), x + e * (t / 2 - 0.04), y + 0.07, z, 0.03, 0.16, d * 0.42, 'box', 0.24);
          k(shade(wood, 1.15), x, y - 0.02, z + d * 0.21, t - 0.06, 0.18, 0.03);
          for (let u = -t / 2 + 0.12; u < t / 2 - 0.08; u += 0.115)
            for (let v = -0.24; v <= 0.25; v += 0.115)
              ball(rng() < 0.5 ? a : b, x + u + rng() * 0.02, y + 0.085 - v * 0.24 + rng() * 0.02, z + v, 0.125, 0.12);
          k(white, x, y + 0.24, z + d * 0.2, 0.22, 0.14, 0.012);
          k(0xc33e30, x, y + 0.24, z + d * 0.2 + 0.008, 0.14, 0.05, 0.006);
        }
      });
      if (h > 1) k(accent, 0, h + 0.02, -d / 2 + 0.04, w, 0.24, 0.04);
    },
    sacks(w, d) {
      along(w, 0.48, (x, i) => {
        for (const z of d > 0.8 ? [0.24, -0.24] : [0]) {
          const y = z < 0 ? 0.36 : 0.26, c = [0xc9b184, 0xb89a68, 0xd8c7a2][(i + (z < 0 ? 1 : 0)) % 3];
          k(c, x, y, z, 0.44, y * 2, 0.42, 'rounded');
          k([0x8c4a26, 0xe8d49a, 0x4f6a34][i % 3], x, y * 2 - 0.01, z, 0.3, 0.06, 0.3, 'sphere');
        }
      });
    },
    // Gallery
    artwall(w, d, h, { art: n }) {
      k(white, 0, h / 2, 0, w, h, d);
      const base = place.clone();
      place.multiply(new T.Matrix4().makeTranslation(0, 1.6, d / 2 + 0.03));
      art(n, Math.min(3.1, w - 0.7), 1.75);
      place.copy(base);
      k(dark, 0, 0.05, 0, w, 0.1, d + 0.02);
    },
    picture(w, d, h, { art: n }) {
      const base = place.clone();
      place.multiply(new T.Matrix4().makeTranslation(0, 1.65, 0));
      art(n, w, w * (n % 2 ? 1.05 : 0.72));
      place.copy(base);
    },
    sculpture(w, d, h, { art: n }) {
      k(white, 0, 0.5, 0, w * 0.86, 1, d * 0.86);
      if (n === 0) {
        k(0xb5533c, 0, 1.35, 0, 0.62, 0.62, 0.2, 'torus', PI / 2);
        ball(brass, 0, 1.35, 0, 0.2);
        k(dark, 0, 1.03, 0, 0.36, 0.06, 0.2);
      } else if (n === 1) for (let i = 0; i < 6; i++) k([0x2f5a63, 0xe6b35c][i % 2], 0, 1.08 + i * 0.12, 0, 0.42 - i * 0.05, 0.11, 0.42 - i * 0.05, 'box', 0, i * 0.4);
      else {
        k(0x3f474c, 0, 1.25, 0, 0.3, 0.5, 0.24, 'roundcone');
        ball(0x3f474c, 0.02, 1.62, 0, 0.26, 0.3);
      }
      k(steel, 0, 0.7, d * 0.43 + 0.005, 0.16, 0.1, 0.008);
    },
    museumbench(w, d, h) {
      k(wood, 0, h - 0.05, 0, w, 0.1, d, 'rounded');
      for (const x of [-1, 1]) k(metal, x * (w / 2 - 0.2), (h - 0.1) / 2, 0, 0.06, h - 0.1, d - 0.1);
    },
    spots(w) {
      for (const z of [-1.7, 1.6]) {
        k(dark, 0, 3.02, z, w, 0.04, 0.05);
        along(w, 0.9, (x) => {
          k(dark, x, 2.93, z, 0.1, 0.16, 0.1, 'cylinder', 0.5);
          lit(0xfff3d8, x, 2.86, z + 0.04, 0.08, 0.03, 0.08, 'cylinder');
        });
      }
    },
    // Furniture shop
    rug(w, d) {
      k(0xcdbfa8, 0, 0.012, 0, w, 0.02, d);
      for (let i = 0; i < 5; i++) k(i % 2 ? 0x8a5a44 : 0x51686a, 0, 0.024, ((i - 2) * d) / 6, w - 0.3, 0.006, 0.09);
    },
    bigpendant(w) {
      k(dark, 0, 2.7, 0, 0.02, 0.8, 0.02);
      k(0xefe3cb, 0, 2.2, 0, w, 0.5, w, 'sphere');
      lit(warm, 0, 2, 0, w * 0.56, 0.14, w * 0.56, 'sphere');
    },
    plinthset(w, d) {
      along(w, 0.94, (x, i, t) => {
        const y = 0.35 + (i % 2) * 0.3;
        k(white, x, y / 2, 0, t - 0.06, y, d);
        object(['dining-chair', 'armchair-lounge', 'stool'][i % 3], x, y, 0, 0, 0.92);
      });
    },
    // Bakery
    breadledge(w, d, h) {
      k(wood, 0, h - 0.03, 0, w, 0.06, d);
      k(shade(wood, 0.72), 0, h / 2 - 0.05, -d / 2 + 0.05, w, h - 0.1, 0.04);
      along(w, 0.62, (x, i) => {
        k(0xb98a5a, x, h + 0.05, 0, 0.5, 0.1, 0.38);
        for (let j = 0; j < 5; j++) loaf(x - 0.17 + (j % 3) * 0.17, h + 0.08, j < 3 ? 0.08 : -0.08, i + (j > 2));
      });
    },
    breadcase(w, d, h) {
      k(accent, 0, 0.36, 0, w, 0.72, d);
      along(w, 0.7, (x, i, t) => k(shade(accent, 1.25), x, 0.38, d / 2 + 0.005, t - 0.1, 0.5, 0.02));
      for (const [i, y] of [0.76, 1.02].entries()) {
        k(i ? 0xdcecee : cream, 0, y, 0, w - 0.06, 0.02, d - 0.1 - i * 0.2);
        along(w - 0.3, 0.27, (x, j) => {
          for (const z of i ? [0.05] : [0.22, -0.02]) (j % 7 > 3 ? cake : loaf)(x, y + 0.01, z, j >> 1);
        });
      }
      k(wood, 0, h - 0.02, -0.08, w, 0.04, d - 0.2);
      for (const x of [-1, 0, 1]) k(steel, x * (w / 2 - 0.02), 1, d / 2 - 0.05, 0.025, 0.56, 0.025);
      k(0xdcecee, 0, h - 0.03, d / 2 - 0.05, w, 0.02, 0.02);
      register(w * 0.38, h, -0.1);
    },
    breadwall(w, d, h) {
      shelving(w, h, d, 5, (y, t, i) =>
        along(w - 0.1, 0.8, (x, j, s) => {
          k(0xb98a5a, x, y + 0.05, 0.02, s - 0.08, 0.1, d - 0.12);
          for (let u = -s / 2 + 0.16; u < s / 2 - 0.1; u += (i + j) % 4 === 1 ? 0.1 : 0.22) loaf(x + u, y + 0.09, 0.02, i + j);
        }));
    },
    oven(w, d, h) {
      k(0x9aa1a3, 0, h / 2, 0, w, h, d);
      for (let i = 0; i < 3; i++) {
        const y = 0.45 + i * 0.52;
        k(dark, 0, y, d / 2 + 0.005, w - 0.4, 0.34, 0.03);
        lit(0xff9a3c, 0, y, d / 2 + 0.022, w - 0.6, 0.18, 0.008);
        k(steel, 0, y + 0.22, d / 2 + 0.05, w - 0.5, 0.03, 0.04);
      }
    },
    flour(w, d) {
      for (let i = 0; i < 6; i++) k(i % 2 ? 0xefe6d2 : 0xe4d8bf, ((i % 3) - 1) * 0.46, 0.17 + (i > 2 ? 0.32 : 0), 0, 0.44, 0.32, d - 0.15, 'rounded');
    },
    // Clothes
    podium(w, d, h, { side }) {
      k(wood, 0, h / 2, 0, w, h, d);
      along(w, 0.92, (x, i) => {
        const c = goods.clothes[side > 0 ? 1 : 0], coat = c[i % 5], legsC = c[(i + 3) % 5], skin = 0xe9e2d6;
        for (const s of [-1, 1]) {
          k(legsC, x + s * 0.085, h + 0.45, 0, 0.14, 0.84, 0.15, 'cylinder');
          k(dark, x + s * 0.085, h + 0.04, 0.05, 0.1, 0.07, 0.24, 'rounded');
          k(coat, x + s * 0.235, h + 1.12, 0, 0.1, 0.56, 0.11, 'cylinder', 0, 0, s * 0.13);
          ball(skin, x + s * 0.275, h + 0.82, 0, 0.08);
        }
        k(coat, x, h + 1.12, 0, 0.42, 0.62, 0.23, 'rounded');
        if (i % 2) k(shade(coat, 0.7), x, h + 0.86, 0, 0.43, 0.05, 0.24);
        k(skin, x, h + 1.48, 0, 0.09, 0.12, 0.09, 'cylinder');
        ball(skin, x, h + 1.63, 0, 0.19, 0.24, 0.21);
      });
    },
    clothesrail(w, d, h, { goods: n }) {
      k(metal, 0, h, 0, w, 0.03, 0.03);
      for (const x of [-1, 1]) {
        k(metal, x * (w / 2 - 0.02), h / 2, 0, 0.03, h, 0.03);
        k(metal, x * (w / 2 - 0.02), 0.02, 0, 0.03, 0.04, d - 0.1);
      }
      for (let u = -w / 2 + 0.12; u < w / 2 - 0.1; u += 0.075) {
        const long = 0.75 + (Math.floor(u * 3) % 2 ? 0.25 : 0) + rng() * 0.08;
        k(pick(goods.clothes[n]), u, h - 0.08 - long / 2, 0, 0.05, long, 0.46);
      }
    },
    shelf(w, d) {
      for (const y of [2.05, 2.45]) {
        k(wood, 0, y, 0, w, 0.04, d);
        along(w, 0.42, (x) => rng() < 0.75 && k(pick([...goods.clothes[0], ...goods.clothes[1]]), x, y + 0.1, 0, 0.3, 0.16, d - 0.08, 'rounded'));
      }
    },
    foldtable(w, d, h) {
      k(wood, 0, h - 0.03, 0, w, 0.06, d);
      legs(metal, w, h - 0.06, d, 0.05);
      along(w - 0.1, 0.38, (x) => {
        for (const z of [-0.24, 0.22])
          for (let i = 0, n = 2 + Math.floor(rng() * 4), c = pick([...goods.clothes[0], ...goods.clothes[1]]); i < n; i++)
            k(shade(c, 0.9 + (i % 2) * 0.16), x, h + 0.025 + i * 0.05, z, 0.3, 0.046, 0.36, 'rounded');
      });
    },
    fitting(w, d, h) {
      const n = 2, t = w / n;
      k(white, 0, h / 2, -d / 2 + 0.03, w, h, 0.06);
      for (let i = 0; i <= n; i++) k(white, i * t - w / 2, h / 2, 0, 0.06, h, d);
      k(metal, 0, h - 0.1, d / 2 - 0.05, w, 0.03, 0.03);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < (i ? 4 : 9); j++) k(shade(accent, j % 2 ? 1 : 0.8), i * t - w / 2 + 0.1 + j * 0.14, h / 2, d / 2 - 0.05, 0.13, h - 0.35, 0.07, 'cylinder');
    },
    // Books
    bookwall(w, d, h) {
      shelving(w, h, d, 6, (y, t) => {
        const n = Math.max(1, Math.round(w / 1.3)), s = w / n;
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * s - w / 2;
          if (i) k(wood, x - s / 2, y + t / 2, 0, 0.035, t, d - 0.02);
          books(x, y, 0.03, s - 0.08, t, d * 0.55);
        }
      });
      k(shade(wood, 0.8), 0, h + 0.04, 0, w + 0.04, 0.08, d + 0.04);
    },
    booktable(w, d, h) {
      k(wood, 0, h - 0.13, 0, w, 0.06, d);
      legs(shade(wood, 0.8), w, h - 0.14, d, 0.07);
      k(wood, 0, 0.25, 0, w - 0.1, 0.04, d - 0.1);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const n = 1 + Math.floor(rng() * 5), x = (i - 1.5) * 0.28, z = (j - 1.5) * 0.31, c = pick(goods.books);
          k(c, x, h - 0.1 + n * 0.018, z, 0.2, n * 0.036, 0.26);
          k(pick(goods.books), x, h - 0.095 + n * 0.036, z + 0.02, 0.12, 0.008, 0.08);
        }
      k(cream, 0, h + 0.14, 0, 0.22, 0.28, 0.02, 'box', -0.2);
      books(0, 0.27, 0.2, w - 0.3, 0.3, 0.2);
    },
    // Pharmacy
    pharmashelf(w, d, h) {
      const double = d > 0.6;
      for (const side of double ? [1, -1] : [1]) {
        const rows = Math.round(h / 0.38), z = double ? side * d * 0.25 : 0.02, deep = double ? d / 2 - 0.03 : d - 0.06;
        for (let i = 0; i < rows; i++) {
          const y = 0.14 + (i * (h - 0.14)) / rows;
          k(white, 0, y - 0.015, z, w, 0.03, deep);
          lit(0xe8fff6, 0, y - 0.034, z + (side * deep) / 2 - side * 0.02, w, 0.012, 0.02);
          packs(0, y, z, w - 0.06, (h - 0.14) / rows - 0.08, deep * 0.55, goods.medicine, 0.35);
        }
      }
      k(0xf2f5f4, 0, h / 2, double ? 0 : -d / 2 + 0.02, w, h, 0.04);
      for (const x of [-1, 1]) k(0xe3e9e7, x * (w / 2 - 0.02), h / 2, 0, 0.04, h, d);
      k(accent, 0, h + 0.06, 0, w, 0.12, double ? 0.06 : d);
    },
    pharmabar(w, d, h) {
      k(white, 0, h / 2, 0, w, h - 0.06, d - 0.06, 'rounded');
      k(accent, 0, 0.5, d / 2 - 0.02, w - 0.1, 0.12, 0.02);
      k(0xe8eeec, 0, h - 0.02, 0, w, 0.05, d);
      lit(0xbff2dc, 0, 0.09, d / 2 - 0.03, w - 0.2, 0.03, 0.02);
      for (const x of [-w * 0.28, w * 0.26]) register(x, h, 0);
      packs(0, h, 0.15, 0.8, 0.22, 0.1, goods.medicine);
    },
    pharmawall(w, d, h) {
      shelving(w, h, d, 6, (y, t, i) => {
        if (i < 2) along(w - 0.1, 0.42, (x, j, s) => (k(white, x, y + t / 2, 0.06, s - 0.02, t, d - 0.1), k(accent, x, y + t / 2, d / 2 + 0.02, 0.12, 0.025, 0.02)));
        else packs(0, y, 0.04, w - 0.1, t, d * 0.5, goods.medicine, 0.25);
      }, { board: 0xf2f5f4, back: 0xd7ece4 });
    },
    scale(w, d, h) {
      k(0xdfe4e3, 0, 0.05, 0, w, 0.1, d);
      k(steel, 0, h / 2, -d / 2 + 0.08, 0.08, h, 0.08);
      screen(0, h, -d / 2 + 0.12, 0.3, 0.24, 0x7fe0b8, -0.3);
    },
    cross() {
      k(steel, 0, 2.95, 0, 0.04, 0.3, 0.04);
      for (const [w, h] of [[0.72, 0.24], [0.24, 0.72]]) lit(0x3fd89a, 0, 2.5, 0, w, h, 0.1);
    },
    // Electronics
    gadgettable(w, d, h, { goods: n }) {
      k(wood, 0, h - 0.04, 0, w, 0.07, d, 'rounded');
      for (const x of [-1, 1]) k(metal, x * (w / 2 - 0.35), (h - 0.08) / 2, 0, 0.08, h - 0.08, d - 0.3);
      lit(0x6fe3ff, 0, h - 0.09, d / 2 - 0.02, w - 0.1, 0.014, 0.014);
      along(w - 0.3, n ? 0.42 : 0.78, (x, i) => {
        const c = [0x4fb6e0, 0xe08a4f, 0x8f6fe0, 0x5fd09a][i % 4];
        if (n) {
          for (const z of [0.22, -0.2]) {
            k(metal, x, h + 0.05, z - 0.03, 0.03, 0.1, 0.03);
            screen(x, h + 0.14, z, 0.12, 0.23, z > 0 ? c : 0xe0dc6f, -0.35);
          }
        } else {
          k(0xb9bec4, x, h + 0.008, 0.08, 0.42, 0.018, 0.28, 'rounded');
          k(0x33363b, x, h + 0.019, 0.06, 0.36, 0.004, 0.15);
          screen(x, h + 0.17, -0.1, 0.44, 0.29, c, -0.18);
          ball(dark, x + 0.32, h + 0.02, 0.1, 0.07, 0.035, 0.11);
        }
      });
    },
    screenwall(w, d, h) {
      k(0x23262c, 0, h / 2, 0, w, h, d);
      const n = Math.max(2, Math.floor(w / 1.35));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 2; j++) {
          const x = ((i + 0.5) * w) / n - w / 2, y = 0.92 + j * 0.98, s = Math.min(1.28, w / n - 0.08);
          screen(x, y, d / 2 + 0.03, s, 0.78, [0x2f7fc0, 0xd96f3a, 0x3fa87a, 0x8a5fc8, 0xc8b04a, 0x3f4f9a][(i * 2 + j) % 6]);
          lit([0xbfe6ff, 0xffe0a8, 0xe8ffe4, 0xf0d8ff][(i + j) % 4], x + s * 0.14, y - 0.12, d / 2 + 0.066, s * 0.46, 0.2, 0.004);
          lit(0xffffff, x - s * 0.22, y + 0.16, d / 2 + 0.066, 0.18, 0.18, 0.004, 'sphere');
        }
      lit(0x6fe3ff, 0, h + 0.03, d / 2, w, 0.03, 0.03);
    },
    speakers(w, d) {
      along(w, 0.72, (x, i) => {
        const h = i % 2 ? 1.15 : 1.6;
        k(i % 3 ? 0x1d1f23 : 0x7a5236, x, h / 2, 0, 0.46, h, d - 0.15, 'rounded');
        for (let y = 0.35; y < h - 0.1; y += 0.42) {
          k(0x55595f, x, y, d / 2 - 0.05, 0.3, 0.05, 0.3, 'cylinder', PI / 2);
          ball(0x8d9299, x, y, d / 2 - 0.03, 0.1, 0.1, 0.05);
        }
      });
    },
    lightlines(w, d) {
      for (const z of [-0.36, 0, 0.36]) lit(0xe9fbff, 0, 3.04, z * d, w, 0.03, 0.09);
    },
    // Ramen
    ramenbar(w, d, h) {
      counter(w, h, d, { front: shade(wood, 0.72), top: shade(wood, 1.3) });
      k(shade(wood, 1.1), 0, h + 0.14, -d / 2 + 0.12, w, 0.22, 0.24);
      along(w, 0.9, (x, i) => {
        if (i % 2) bowl(x, h, 0.16);
        tube(0x2f1c12, x + 0.34, h + 0.06, 0.1, 0.07, 0.12);
        k(0x8f1f1f, x + 0.42, h + 0.05, 0.02, 0.05, 0.1, 0.05);
      });
    },
    ramenkitchen(w, d, h) {
      k(steel, 0, 0.45, 0, w, 0.9, d);
      along(w, 0.95, (x, i) => {
        k(dark, x, 0.45, d / 2 + 0.005, 0.8, 0.6, 0.02);
        k(0x8e979b, x, 1.13, 0.02, 0.5, 0.44, 0.5, 'cylinder');
        k(i % 2 ? 0xd9a24a : 0xc98a45, x, 1.34, 0.02, 0.46, 0.02, 0.46, 'cylinder');
        k(metal, x + 0.16, 1.5, 0.02, 0.025, 0.36, 0.025, 'cylinder', 0, 0, -0.3);
      });
      k(shade(wood, 0.8), 0, h - 0.75, -d / 2 + 0.2, w, 0.05, 0.36);
      along(w, 0.19, (x) => k(pick([0x8f1f1f, 0x2b3550, white]), x, h - 0.67, -d / 2 + 0.2, 0.16, 0.1, 0.16, 'cylinder'));
      k(steel, 0, h - 0.2, 0, w, 0.4, d);
      lit(0xffe2b0, 0, h - 0.41, 0.1, w - 0.4, 0.02, 0.2);
    },
    ticket(w, d, h) {
      k(0xe9e4d8, 0, h / 2, 0, w, h, d, 'rounded');
      for (let i = 0; i < 12; i++) lit(pick([0xffd0a0, 0xffb0a0, 0xffeec0]), ((i % 3) - 1) * 0.18, h - 0.35 - Math.floor(i / 3) * 0.2, d / 2 + 0.005, 0.14, 0.14, 0.02);
      k(dark, 0, 0.45, d / 2 + 0.005, 0.4, 0.12, 0.03);
    },
    lantern() {
      k(dark, 0, 2.87, 0, 0.02, 0.4, 0.02);
      lit(0xf0693a, 0, 2.45, 0, 0.42, 0.5, 0.42, 'sphere');
      for (const y of [2.2, 2.7]) tube(dark, 0, y, 0, 0.2, 0.04);
      k(0x2a130c, 0, 2.45, 0.205, 0.12, 0.26, 0.01);
    },
    wallmenu(w) {
      along(w, 0.34, (x, i) => {
        k(cream, x, 1.75, 0, 0.26, 1.1, 0.03);
        for (let j = 0; j < 5; j++) k(j ? 0x3a2418 : 0xb23a28, x, 2.14 - j * 0.18, 0.02, 0.1 + rng() * 0.06, 0.1, 0.008);
      });
    },
    // Pets
    tanks(w, d, h) {
      k(metal, 0, h / 2, -d / 2 + 0.03, w, h, 0.05);
      for (const [i, y] of [0.12, 0.8, 1.48].entries()) {
        k(metal, 0, y - 0.03, 0, w, 0.05, d);
        along(w, 1.05, (x, j, t) => {
          lit(i === 1 && j % 2 ? 0x2f8fb0 : 0x3f9fc4, x, y + 0.26, -0.02, t - 0.1, 0.48, d - 0.16);
          k(0xcdb98a, x, y + 0.045, 0, t - 0.09, 0.08, d - 0.14);
          for (let n = 0; n < 5; n++) k(pick([0xff8a3a, 0xffd54a, 0xf4f4f4, 0xe0566a]), x + (rng() - 0.5) * (t - 0.35), y + 0.16 + rng() * 0.26, d / 2 - 0.09, 0.1, 0.055, 0.03, 'sphere', 0, 0, 0, true);
          for (let n = 0; n < 4; n++) k(shade(green, 1.3), x + (rng() - 0.5) * (t - 0.25), y + 0.2, d / 2 - 0.1, 0.03, 0.26, 0.02, 'sphere', 0, 0, (rng() - 0.5) * 0.5, true);
          k(dark, x, y + 0.53, 0, t - 0.06, 0.06, d - 0.12);
        });
      }
    },
    pen(w, d, h) {
      k(0xe3d3ae, 0, 0.02, 0, w, 0.04, d);
      for (const z of [-1, 1]) {
        k(wood, 0, h, (z * d) / 2, w, 0.05, 0.04);
        along(w, 0.14, (x) => k(wood, x, h / 2, (z * d) / 2, 0.025, h, 0.025));
      }
      for (const x of [-1, 1]) {
        k(wood, (x * w) / 2, h, 0, 0.04, 0.05, d);
        along(d, 0.14, (z) => k(wood, (x * w) / 2, h / 2, z, 0.025, h, 0.025));
      }
      object('dog-sitting', -0.55, 0.04, 0, 0.5, 0.62);
      object('dog-sitting', 0.35, 0.04, -0.3, -0.7, 0.55);
      tube(0xc9503a, 0.8, 0.09, 0.4, 0.26, 0.1);
      ball(0xe0c23a, 0, 0.1, 0.45, 0.12);
    },
    kibble(w, d, h) {
      shelving(w, h, d, 3, (y, t) =>
        along(w - 0.1, 0.42, (x) => {
          const c = pick(goods.pets);
          k(c, x, y + t * 0.42, 0.04, 0.34, t * 0.84, 0.26, 'rounded');
          k(cream, x, y + t * 0.48, 0.175, 0.2, t * 0.3, 0.01);
          ball(dark, x, y + t * 0.48, 0.18, 0.08, 0.07, 0.01);
        }));
    },
    petshelf(w, d, h) {
      shelving(w, h, d, 4, (y, t, i) =>
        i % 2
          ? packs(0, y, 0.02, w - 0.1, t, d * 0.5, goods.pets, 0.6)
          : along(w - 0.2, 0.36, (x, j) =>
              j % 3 ? ball(pick(goods.pets), x, y + 0.09, 0, 0.17) : object(j % 2 ? 'plush-bear' : 'plush-rabbit', x, y, 0, 0, 0.75)));
    },
    // Records
    bins(w, d, h) {
      legs(shade(wood, 0.7), w, 0.6, d, 0.06);
      k(wood, 0, 0.62, 0, w, 0.06, d);
      along(w, 0.42, (x, i, t) => {
        for (const s of [-1, 1]) k(wood, x + (s * t) / 2, 0.8, 0, 0.025, 0.34, d);
        for (let j = 0; j < 14; j++) k(pick(goods.covers), x, 0.83 + j * 0.002, d / 2 - 0.08 - j * ((d - 0.16) / 14), t - 0.06, 0.32, 0.012, 'box', -0.22);
      });
      for (const s of [-1, 1]) k(wood, 0, 0.78, s * (d / 2), w, 0.3, 0.03);
      k(dark, 0, h + 0.08, 0, 0.9, 0.18, 0.02);
    },
    coverwall(w, d, h) {
      k(shade(wood, 0.6), 0, h / 2, 0, w, h, d);
      for (let j = 0; j < 4; j++) {
        const y = 0.7 + j * 0.52;
        k(wood, 0, y - 0.2, d / 2 + 0.04, w, 0.03, 0.08);
        along(w - 0.1, 0.45, (x, i) => {
          const c = goods.covers[(i * 5 + j * 2) % 9];
          k(c, x, y + 0.02, d / 2 + 0.04, 0.38, 0.38, 0.015);
          k(goods.covers[(i * 5 + j * 2 + 4) % 9], x, y + 0.02, d / 2 + 0.05, 0.2, 0.2, 0.01, (i + j) % 2 ? 'box' : 'sphere');
        });
      }
    },
    covers(w) {
      for (let j = 0; j < 3; j++)
        along(w, 0.56, (x, i) => {
          k(goods.covers[(i * 4 + j) % 9], x, 1.2 + j * 0.56, 0, 0.44, 0.44, 0.02);
          k(goods.covers[(i * 4 + j + 3) % 9], x, 1.2 + j * 0.56, 0.014, 0.24, 0.24, 0.01, i % 2 ? 'sphere' : 'box');
        });
    },
    listening(w, d) {
      k(wood, 0, 0.45, 0, w, 0.9, d - 0.1);
      k(dark, 0, 0.94, 0, 0.5, 0.08, 0.42);
      k(0x111111, -0.04, 0.99, 0, 0.36, 0.012, 0.36, 'cylinder');
      k(0xc2402d, -0.04, 0.998, 0, 0.1, 0.008, 0.1, 'cylinder');
      k(steel, 0.17, 1.02, 0, 0.02, 0.02, 0.28, 'box', 0, 0.3);
      k(dark, 0.02, 1.24, -0.28, 0.22, 0.22, 0.05, 'torus', PI / 2);
    },
    neonnote() {
      for (const x of [-0.24, 0.24]) {
        lit(0xff5fb0, x, 2.42, 0, 0.05, 0.62, 0.05);
        lit(0xff5fb0, x - 0.09, 2.12, 0, 0.24, 0.17, 0.07, 'sphere');
      }
      lit(0xff5fb0, 0, 2.72, 0, 0.53, 0.07, 0.05);
    },
    // Laundry
    washers(w, d, h) {
      const n = Math.max(1, Math.floor(w / 0.72)), s = w / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 2; j++) {
          const x = (i + 0.5) * s - w / 2, y = j * 0.98;
          k(j ? 0xe9edee : 0xf4f5f2, x, y + 0.5, 0, s - 0.03, 0.95, d - 0.06, 'rounded');
          k(steel, x, y + 0.46, d / 2 - 0.02, 0.5, 0.04, 0.5, 'cylinder', PI / 2);
          k(pick([0x8fb8c8, 0xc98a9a, 0xd8c890, 0x7f9fc0]), x, y + 0.46, d / 2 + 0.005, 0.38, 0.02, 0.38, 'cylinder', PI / 2, 0, 0, rng() < 0.4);
          k(accent, x, y + 0.86, d / 2 - 0.02, s - 0.1, 0.12, 0.02);
          lit(rng() < 0.5 ? 0x9fffb0 : 0xffe08a, x + 0.18, y + 0.86, d / 2 - 0.004, 0.1, 0.04, 0.01);
        }
      k(accent, 0, h + 0.09, 0, w, 0.2, d - 0.1);
    },
    laundrytable(w, d, h) {
      k(white, 0, h - 0.03, 0, w, 0.06, d, 'rounded');
      legs(steel, w, h - 0.06, d, 0.05);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k([0xffffff, 0x9fc3d8, 0xe8b9a8, 0xd9d2b8][(i + j) % 4], -w * 0.34 + i * 0.5, h + 0.03 + j * 0.055, 0, 0.36, 0.05, 0.4, 'rounded');
    },
    vending(w, d, h) {
      k(accent, 0, h / 2, 0, w, h, d, 'rounded');
      lit(0xe6f6ff, 0, h * 0.62, d / 2 + 0.003, w - 0.14, h * 0.6, 0.02);
      for (let j = 0; j < 4; j++) along(w - 0.2, 0.105, (x) => k(pick(goods.drinks), x, h * 0.4 + j * 0.27, d / 2 + 0.03, 0.065, 0.17, 0.05, 'cylinder', 0, 0, 0, true));
      k(dark, 0, 0.3, d / 2 + 0.005, w - 0.24, 0.2, 0.02);
      k(dark, w / 2 - 0.12, h * 0.26, d / 2 + 0.01, 0.1, 0.16, 0.02);
    },
    // Arcade
    cabinet(w, d, h, { goods: n }) {
      const c = [0xb3245a, 0x2f5fb8, 0xe0a42e, 0x3f9f6f, 0x7a3fb0, 0xd9582f][n % 6], glow = goods.neon[n % 5];
      k(0x17151f, 0, 0.45, -0.02, w, 0.9, d - 0.06);
      k(c, 0, 0.5, d / 2 - 0.045, w - 0.1, 0.62, 0.02);
      k(0x17151f, 0, h * 0.72, -d * 0.24, w, h * 0.56, d * 0.42);
      for (const s of [-1, 1]) k(c, s * (w / 2 - 0.015), h * 0.5, -0.06, 0.03, h, d - 0.14);
      k(0x2a2833, 0, 0.96, d * 0.2, w - 0.05, 0.06, d * 0.5, 'box', 0.18);
      k(0xd93a3a, -0.2, 1.04, d * 0.22, 0.03, 0.12, 0.03, 'cylinder');
      ball(0xd93a3a, -0.2, 1.11, d * 0.22, 0.07);
      for (let i = 0; i < 4; i++) lit(goods.neon[(i + n) % 5], 0.02 + i * 0.09, 1.0, d * 0.22, 0.055, 0.03, 0.055, 'cylinder');
      k(glow, 0, 1.33, d * 0.02, w - 0.14, 0.48, 0.02, 'box', -0.22, 0, 0, true);
      for (let i = 0; i < 6; i++) k(pick([0x1a1430, 0xffffff, 0xff5f5f]), (rng() - 0.5) * 0.5, 1.2 + rng() * 0.28, d * 0.045, 0.07, 0.05, 0.03, 'box', -0.22, 0, 0, true);
      lit(glow, 0, h - 0.1, d * 0.05, w - 0.06, 0.2, 0.12);
    },
    claw(w, d, h) {
      k(0xe0467a, 0, 0.36, 0, w, 0.72, d);
      k(0xe0467a, 0, h - 0.12, 0, w, 0.24, d);
      lit(0xfff36b, 0, h - 0.12, d / 2 + 0.005, w - 0.2, 0.13, 0.02);
      for (const x of [-1, 1]) for (const z of [-1, 1]) k(steel, x * (w / 2 - 0.03), 1.26, z * (d / 2 - 0.03), 0.05, 1.1, 0.05);
      lit(0xffe9f4, 0, 0.74, 0, w - 0.08, 0.02, d - 0.08);
      for (let i = 0; i < 5; i++) object(i % 2 ? 'plush-bear' : 'plush-rabbit', ((i % 3) - 1) * 0.27, 0.75, i < 3 ? 0.14 : -0.2, rng() * 2 - 1, 0.95);
      k(steel, 0.1, 1.62, 0, 0.02, 0.36, 0.02);
      k(steel, 0.1, 1.42, 0, 0.16, 0.08, 0.16, 'cone');
      k(0xffe08a, -0.25, 0.6, d / 2 + 0.03, 0.2, 0.05, 0.08);
    },
    prizes(w, d, h) {
      shelving(w, h, d, 4, (y, t, i) => along(w - 0.2, 0.42, (x, j) => object(['plush-bear', 'plush-rabbit'][(i + j) % 2], x, y, 0.02, 0, 1.05)), { board: accent });
      lit(0xfff36b, 0, h + 0.05, d / 2, w, 0.05, 0.04);
    },
    neonlines(w, d) {
      for (const [i, x] of [-0.42, -0.16, 0.16, 0.42].entries()) lit(goods.neon[i], x * w, 3.02, 0, 0.06, 0.04, d);
    },
    // Upstairs, lobbies and stockrooms
    houseplant(w, d, h) {
      k(pick([0x454b4c, 0xb4694a, 0xe6e0d2]), 0, 0.2, 0, 0.44, 0.4, 0.44, 'cylinder');
      k(0x3b2a20, 0, 0.4, 0, 0.38, 0.03, 0.38, 'cylinder');
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4, lean = 0.25 + (i % 3) * 0.24, long = h * (0.62 - lean * 0.28);
        k(shade(green, 0.7 + rng() * 0.6), Math.cos(a) * Math.sin(lean) * long * 0.62, 0.42 + Math.cos(lean) * long * 0.62, Math.sin(a) * Math.sin(lean) * long * 0.62, 0.17, long, 0.05, 'sphere', Math.sin(a) * lean, 0, -Math.cos(a) * lean);
      }
    },
    fern(w, d, h) {
      k(0xb4694a, 0, 0.17, 0, 0.4, 0.34, 0.4, 'cylinder');
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, lean = 0.3 + (i % 5) * 0.23, long = 0.62 + rng() * 0.16;
        k(shade(green, 0.85 + rng() * 0.6), Math.cos(a) * Math.sin(lean) * long * 0.5, 0.34 + Math.cos(lean) * long * 0.5, Math.sin(a) * Math.sin(lean) * long * 0.5, 0.09, long, 0.03, 'sphere', Math.sin(a) * lean, 0, -Math.cos(a) * lean);
      }
    },
    stockshelf(w, d, h) {
      for (const x of [-1, 0, 1]) for (const z of [-1, 1]) k(metal, x * (w / 2 - 0.03), h / 2, z * (d / 2 - 0.03), 0.05, h, 0.05);
      for (let i = 0; i < 4; i++) {
        const y = 0.12 + i * 0.6;
        k(accent, 0, y, 0, w, 0.05, d);
        if (i < 3)
          for (let u = -w / 2 + 0.05; u < w / 2 - 0.3; ) {
            const t = 0.3 + rng() * 0.25, tall = 0.25 + rng() * 0.25;
            k(pick([0xb98a5a, 0xc79a68, 0xa87848]), u + t / 2, y + 0.03 + tall / 2, 0, t, tall, d - 0.14);
            k(cream, u + t / 2, y + 0.03 + tall / 2, d / 2 - 0.066, t * 0.4, 0.07, 0.006);
            u += t + 0.05;
          }
      }
    },
    crates(w, d) {
      for (let i = 0; i < 4; i++) for (let j = 0; j < (i % 2 ? 1 : 2); j++) {
        const x = (i % 2 ? 0.25 : -0.25) * w, z = (i < 2 ? 0.25 : -0.25) * d, y = 0.4 + j * 0.8;
        k(wood, x, y, z, w / 2 - 0.08, 0.76, d / 2 - 0.08);
        for (const e of [-0.26, 0, 0.26]) k(shade(wood, 1.2), x, y + e, z + d / 4 - 0.03, w / 2 - 0.06, 0.09, 0.02);
      }
    },
    porter(w, d, h) {
      counter(w, h, d);
      screen(-w * 0.2, h + 0.24, 0, 0.5, 0.32, 0x9fd0de);
      tube(brass, w * 0.25, h + 0.03, 0.1, 0.12, 0.05);
      ball(brass, w * 0.25, h + 0.07, 0.1, 0.07, 0.06);
      plant(w * 0.36, h, -0.05, 0.16, 0.3);
    },
    mailboxes(w, d, h) {
      k(shade(metal, 0.7), 0, h / 2 + 0.2, 0, w, h - 0.4, d - 0.06);
      for (let j = 0; j < 5; j++) along(w - 0.06, 0.3, (x, i, t) => {
        k(metal, x, 0.56 + j * 0.28, d / 2 - 0.03, t - 0.02, 0.25, 0.03);
        k(dark, x, 0.63 + j * 0.28, d / 2 - 0.012, t * 0.6, 0.02, 0.006);
        k(cream, x, 0.5 + j * 0.28, d / 2 - 0.012, 0.07, 0.04, 0.006);
      });
    },
    // On the pavement
    cafeset(w, d, h) {
      tube(metal, 0, 0.02, 0, 0.42, 0.04);
      tube(metal, 0, h / 2, 0, 0.05, h);
      tube(accent, 0, h - 0.02, 0, 0.62, 0.04);
      cup(-0.12, h, 0.05);
      cup(0.14, h, -0.08);
      for (const s of [-1, 1]) object('chair', s * 0.62, 0, 0, -s * (PI / 2), 0.95);
    },
    board(w, d, h) {
      for (const s of [-1, 1]) {
        k(wood, 0, h / 2, s * 0.13, w, h, 0.03, 'box', -s * 0.22);
        k(0x20302b, 0, h / 2 + 0.02, s * 0.152, w - 0.1, h - 0.16, 0.012, 'box', -s * 0.22);
        for (let i = 0; i < 4; i++) k(i ? cream : 0xf0b63c, 0, h * 0.72 - i * 0.15, s * (0.12 + i * 0.033), w * (0.5 - (i % 2) * 0.14), 0.035, 0.012, 'box', -s * 0.22);
      }
    },
    flowerstall(w, d) {
      for (const [i, z] of [d * 0.24, -d * 0.24].entries()) {
        k(wood, 0, 0.12 + i * 0.26, z, w, 0.06, d * 0.48);
        for (const x of [-1, 1]) k(shade(wood, 0.7), x * (w / 2 - 0.05), 0.06 + i * 0.13, z, 0.06, 0.12 + i * 0.26, d * 0.44);
        along(w, 0.46, (x) => pot(x, 0.15 + i * 0.26, z, 0.16, pick([0x9aa8ab, 0xb4694a, 0xd8d2c4]), 9));
      }
    },
    fruitcrates: (w, d, h) => draw.fruitstand(w, d, h, { goods: 0 }),
    vendingpair(w, d, h) {
      const base = place.clone();
      for (const s of [-1, 1]) {
        place.multiply(turn.makeTranslation((s * w) / 4, 0, 0));
        draw.vending(w / 2 - 0.04, d, h);
        place.copy(base);
      }
    },
    icebox(w, d, h) {
      k(0xeef4f6, 0, h / 2, 0, w, h, d, 'rounded');
      k(0x4fb6e0, 0, h * 0.45, d / 2 + 0.004, w - 0.12, h * 0.5, 0.01);
      for (let i = 0; i < 5; i++) ball(white, (i - 2) * w * 0.17, h * (0.3 + (i % 2) * 0.22), d / 2 + 0.01, 0.1, 0.1, 0.012);
      k(0xb9d8e2, 0, h + 0.01, 0, w - 0.1, 0.02, d - 0.1);
    },
    bookcart(w, d, h) {
      for (const s of [-1, 1]) k(wood, s * (w / 2 - 0.03), h / 2 + 0.06, 0, 0.05, h - 0.12, d);
      for (const y of [0.2, 0.62]) {
        k(wood, 0, y, 0, w, 0.04, d);
        books(0, y + 0.02, 0.1, w - 0.12, 0.34, 0.2);
        books(0, y + 0.02, -0.13, w - 0.12, 0.34, 0.2);
      }
      for (const x of [-1, 1]) for (const z of [-1, 1]) tube(dark, x * (w / 2 - 0.08), 0.05, z * (d / 2 - 0.08), 0.08, 0.1);
    },
    hatchstool(w, d, h) {
      tube(metal, 0, 0.02, 0, w * 0.9, 0.04);
      tube(metal, 0, h / 2, 0, 0.06, h);
      k(accent, 0, h - 0.04, 0, w * 0.86, 0.09, w * 0.86, 'cylinder');
    },
    bush(w, d, h) {
      k(0x454b4c, 0, h / 2, 0, w, h, d, 'rounded');
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4, r = 0.3 * Math.sqrt(i / 11);
        ball(shade(green, 0.7 + rng() * 0.6), Math.cos(a) * r, h + 0.26 + (0.32 - r) * 1.1, Math.sin(a) * r, 0.36, 0.42);
      }
    },
    capsules(w, d, h) {
      along(w, 0.52, (x, i, t) => {
        for (const y of [0.32, 0.95]) {
          k([0xe0467a, 0x3a8fd0, 0xf0b63c][(i + (y > 0.5)) % 3], x, y, 0, t - 0.04, 0.6, d - 0.1, 'rounded');
          k(0xf4f7f8, x, y + 0.1, d / 2 - 0.05, t - 0.14, 0.28, 0.03);
          for (let j = 0; j < 9; j++) ball(pick(goods.neon), x + ((j % 3) - 1) * 0.1, y + 0.02 + Math.floor(j / 3) * 0.08, d / 2 - 0.03, 0.09);
          tube(white, x, y - 0.18, d / 2 - 0.03, 0.1, 0.1);
        }
      });
    },
    crate(w, d, h) {
      const base = place.clone();
      draw.bins(w, d, h);
      place.copy(base);
    },
    bikes(w, d) {
      k(steel, 0, 0.4, 0, w, 0.05, 0.05, 'cylinder', 0, 0, PI / 2);
      for (const x of [-0.45, 0.45]) object('bicycle', x, 0, 0.05, 0, 0.9);
      for (const x of [-1, 1]) k(steel, x * (w / 2 - 0.05), 0.2, 0, 0.05, 0.4, 0.05);
    },
  };
  // Plain House Planner objects are used by their own name.
  return function furnish(o, x = o.x, y = 0, z = o.z, angle = (o.turn || 0) * (PI / 2)) {
    rng = random(Math.round(Math.abs(o.x * 97 + o.z * 131) + seed * 53 + o.kind.length * 7));
    const odd = (o.turn || 0) % 2;
    place.makeRotationY(angle).setPosition(x, y, z);
    if (draw[o.kind]) draw[o.kind](odd ? o.d : o.w, odd ? o.w : o.d, o.h, o);
    else object(o.kind);
  };
}

const finish = new T.MeshStandardMaterial({ roughness: 0.72 }),
  bright = new T.MeshBasicMaterial();
// Collects pieces and turns them into one instanced mesh per shape.
export function assembly(materials = [finish, bright]) {
  const batches = new Map(), color = new T.Color();
  const put = (shape, tone, matrix, glow) => {
    const key = shape + (glow ? '*' : '');
    if (!batches.has(key)) batches.set(key, { shape, glow, list: [] });
    batches.get(key).list.push([matrix, tone]);
  };
  const build = (parent, done) => {
    for (const { shape, glow, list } of batches.values()) {
      const mesh = new T.InstancedMesh(geometries[shape], materials[glow ? 1 : 0], list.length);
      list.forEach(([matrix, tone], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.set(tone));
      });
      parent.add(mesh);
      done?.(mesh, glow);
    }
    batches.clear();
  };
  return { put, build };
}
// Floor, walls and skirting of a room of W x D metres. `openings` are the holes
// of the front wall; without them that wall is left out, for the photographs.
export function shell(put, palette, W, D, lift) {
  const L = W / 2, m = (shape, color, x, y, z, w, h, d, glow) =>
    put(shape, color, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z), glow);
  const { wall, dado, wood } = palette, flat = wall === dado;
  for (const s of [-1, 1]) {
    m('box', wall, s * (L + 0.1), 1.6, -D / 2, 0.2, 3.2, D);
    if (flat) continue;
    m('box', dado, s * (L - 0.01), 0.5, -D / 2, 0.03, 1, D);
    m('box', wood, s * (L - 0.02), 1.02, -D / 2, 0.06, 0.06, D);
  }
  backWall((color, x, y, z, w, h, d) => m('box', color, x, y, z, w, h, d), wall, W, D, lift, 3.2);
  if (flat) return;
  // Up to the frame of the elevator and on from there
  const edge = lift && lift.door / 2 + 0.11;
  for (const [from, to] of lift ? [[-L, lift.x - edge], [lift.x + edge, L]] : [[-L, L]]) {
    if (to <= from) continue;
    m('box', dado, (from + to) / 2, 0.5, -D + 0.01, to - from, 1, 0.03);
    m('box', wood, (from + to) / 2, 1.02, -D + 0.02, to - from, 0.06, 0.06);
  }
}
export function floorBoards(put, palette, x, z, w, d) {
  const [tones, long, wide] = floors[palette.floor], rng = random(Math.round(Math.abs(x * 31 + z * 17)) + 7);
  const rows = Math.max(1, Math.round(w / wide)), across = w / rows;
  for (let i = 0; i < rows; i++) {
    const u = x - w / 2 + (i + 0.5) * across;
    // Boards start at a different place in each row, tiles line up.
    const shift = long > wide * 2 ? rng() * long : 0;
    for (let v = -shift, j = 0; v < d - 0.001; v += long, j++) {
      const from = Math.max(0, v), to = Math.min(d, v + long);
      if (to - from < 0.01) continue;
      const tone = long > wide * 2 ? tones[Math.floor(rng() * tones.length)] : tones[(i + j) % tones.length];
      put('box', tone, new T.Matrix4().makeScale(across - 0.006, 0.12, to - from - 0.006).setPosition(u, -0.06, z + d / 2 - (from + to) / 2));
    }
  }
}

const canvas = (w, h, paint) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'));
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
};
// A soft dark patch.
export const smudge = () =>
  canvas(64, 64, (c) => {
    const pixels = c.createImageData(64, 64);
    for (let i = 0; i < 4096; i++) {
      const u = Math.abs((i % 64) / 31.5 - 1), v = Math.abs((i >> 6) / 31.5 - 1);
      const fade = (t) => 1 - Math.min(1, Math.max(0, (t - 0.62) / 0.38)) ** 0.8;
      pixels.data[i * 4 + 3] = 255 * fade(u) * fade(v);
    }
    c.putImageData(pixels, 0, 0);
  });
// The avenue as seen through the shop's own window.
export const street = () =>
  canvas(1024, 384, (c) => {
    const rng = random(77), sky = c.createLinearGradient(0, 0, 0, 200);
    sky.addColorStop(0, '#a9cfe2');
    sky.addColorStop(1, '#e3ecea');
    c.fillStyle = sky;
    c.fillRect(0, 0, 1024, 384);
    for (let x = -20; x < 1024; ) {
      const w = 90 + rng() * 90, h = 130 + rng() * 80;
      c.fillStyle = ['#b9aa97', '#a5adae', '#c5b59c', '#98867a', '#b7bcb6'][Math.floor(rng() * 5)];
      c.fillRect(x, 232 - h, w, h);
      c.fillStyle = '#5c717c';
      for (let v = 240 - h; v < 190; v += 24) for (let u = x + 9; u < x + w - 16; u += 22) c.fillRect(u, v, 13, 14);
      c.fillStyle = ['#7e3b2b', '#2d5a52', '#30435f', '#8a6a3c'][Math.floor(rng() * 4)];
      c.fillRect(x, 200, w, 32);
      x += w + (rng() < 0.3 ? 26 : 2);
    }
    c.fillStyle = '#b9b5aa';
    c.fillRect(0, 230, 1024, 26);
    c.fillStyle = '#5b6063';
    c.fillRect(0, 254, 1024, 72);
    c.fillStyle = '#e4e2d6';
    for (let x = 0; x < 1024; x += 74) c.fillRect(x, 288, 40, 4);
    c.fillStyle = '#c3beb2';
    c.fillRect(0, 324, 1024, 60);
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 118 + rng() * 40;
      c.fillStyle = '#6b5341';
      c.fillRect(x, 170, 6, 76);
      for (let j = 0; j < 22; j++) {
        c.fillStyle = `rgb(${70 + rng() * 45},${108 + rng() * 45},${62 + rng() * 30})`;
        c.beginPath();
        c.arc(x + 3 + (rng() - 0.5) * 64, 142 + (rng() - 0.5) * 56, 9 + rng() * 9, 0, 7);
        c.fill();
      }
    }
  });
