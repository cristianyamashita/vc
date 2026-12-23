import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createDuck } from './duck.js';
import { RADIUS } from './physics.js';

export const palette = {
  blue: 0x1285fc,
  aqua: 0x18f9e8,
  violet: 0x9255ff,
  charge: 0xff2947,
  steel: 0x41506a,
};
const paint = (color, roughness = 0.3, metalness = 0.08) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const white = paint(0xfffbee),
  red = paint(0xff3019),
  navy = paint(0x18355e);
const silver = paint(0xa1b5c9, 0.2, 0.71),
  gold = paint(0xffb500, 0.19, 0.47);
const teal = paint(0x00aec9);
const timber = [0xc36a29, 0xea9542, 0xe08335].map((c) => paint(c, 0.59));
const bolt = new T.Shape();
bolt.moveTo(0.06, 0.49);
for (const [x, y] of [
  [-0.31, -0.04],
  [-0.07, -0.04],
  [-0.13, -0.48],
  [0.33, 0.09],
  [0.08, 0.09],
  [0.24, 0.49],
])
  bolt.lineTo(x, y);
const flash = new T.ExtrudeGeometry(bolt, {
  depth: 0.025,
  bevelThickness: 0.014,
  bevelSize: 0.019,
  bevelSegments: 2,
});
const bright = new T.MeshBasicMaterial({ color: 0xfffee1 });
const rounded = new Map();
function box(w, h, d, r = 0.07) {
  const key = [w, h, d, r].join();
  if (!rounded.has(key)) rounded.set(key, new RoundedBoxGeometry(w, h, d, 2, r));
  return rounded.get(key);
}
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const bumper = new T.TorusGeometry(0.245, 0.067, 10, 36);
const pin = new T.SphereGeometry(0.047, 8, 6);
function pontoon(p) {
  const root = new T.Group();
  const w = p.w;
  mesh(root, box(w, 0.5, p.d, 0.21), navy, 0, -0.03);
  mesh(root, box(w + 0.045, 0.23, p.d + 0.035, 0.105), white, 0, 0.195);
  mesh(root, box(w + 0.06, 0.075, p.d + 0.046, 0.035), teal, 0, 0.122);
  for (let i = 0; i < 7; i++) {
    mesh(root, box(w - 0.13, 0.12, 0.373, 0.023), timber[i % 3], 0, 0.34, (i - 3) * 0.377);
  }
  for (const s of [-1, 1]) {
    const x = s * (w * 0.5 - 0.48);
    mesh(root, box(0.24, 0.57, p.d + 0.077, 0.11), red, x, 0.022);
    mesh(root, bumper, navy, x, 0.073, 1.46);
    mesh(root, pin, silver, x, 0.26, 1.48);
    for (const j of [1, 2]) mesh(root, pin, silver, s * j * 0.24, 0.222, 1.398);
  }
  return root;
}
const disc = new T.CylinderGeometry(0.9, 0.9, 0.39, 48).rotateX(Math.PI / 2);
const lifering = new T.TorusGeometry(0.745, 0.19, 16, 60);
const stripe = new T.TorusGeometry(0.745, 0.194, 16, 9, 0.56);
function shield() {
  const root = new T.Group();
  mesh(root, disc, navy);
  mesh(root, lifering, red, 0, 0, 0.088);
  for (let i = 0; i < 4; i++) mesh(root, stripe, white, 0, 0, 0.088).rotation.z = (i * Math.PI) / 2 - 0.28;
  for (const x of [-0.17, 0.17])
    mesh(root, box(0.125, 0.57, 0.04, 0.02), gold, x, 0, 0.21).rotation.z = -0.45;
  return root;
}

function ballTemplate() {
  const g = new T.Group();
  // The eight panels share a seam at each pole, like a lacquered beach ball.
  const shell = paint(0xff2412, 0.2, 0.24);
  const pearl = paint(0xfff8e5, 0.18, 0.22);
  const eighth = new T.SphereGeometry(RADIUS, 12, 40, 0, Math.PI / 4);
  for (let i = 0; i < 8; i++) mesh(g, eighth, i % 2 ? shell : pearl).rotation.y = (i * Math.PI) / 4;
  const cap = new T.CylinderGeometry(0.079, 0.079, 0.01, 32);
  for (const s of [-1, 1]) mesh(g, cap, gold, 0, s * (RADIUS - 0.004), 0);
  g.rotation.set(0.62, -0.21, 0.49);
  return g;
}
const beachBall = ballTemplate();
export function ball() {
  return beachBall.clone();
}

export function props(sea) {
  const cache = new Map();
  function model(p) {
    if (p.kind === 'duck') {
      const root = new T.Group();
      const duck = createDuck(p.style);
      duck.rotation.y = p.x > 0 ? -0.38 : 0.38;
      root.add(duck);
      return root;
    }
    if (p.kind === 'ball') {
      const g = new T.Group();
      g.add(ball());
      return g;
    }
    const key = [p.kind, p.w, p.h, p.d].join();
    if (cache.has(key)) return cache.get(key).clone();
    let g = new T.Group();
    if (p.kind === 'raft') g = pontoon(p);
    else if (p.kind === 'shield') g = shield();
    else if (p.kind === 'steel') {
      mesh(g, box(p.w, p.h, p.d), navy);
      for (const s of [-1, 1]) {
        mesh(g, box(p.w + 0.008, 0.1, p.d + 0.01, 0.03), silver, 0, s * (p.h * 0.5 - 0.055));
        for (const x of [-1, 1])
          mesh(g, box(0.16, 0.39, 0.02, 0.01), gold, x * p.w * 0.32 + s * 0.136, 0, p.d * 0.5).rotation.z =
            -0.38;
      }
    } else {
      mesh(g, box(p.w - 0.018, p.h - 0.018, p.d - 0.018, 0.084), sea.glass(p, palette[p.kind]));
      if (p.kind === 'charge') {
        mesh(g, flash, bright, 0, 0, p.d * 0.5);
        mesh(g, flash, gold, 0, -0.04, p.d * 0.5 - 0.019);
      }
    }
    cache.set(key, g);
    return g.clone();
  }
  return model;
}
