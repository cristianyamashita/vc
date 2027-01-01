// The office of the lawyer, next door to the police station: a desk with a green lamp
// in front of the scales of justice, bookcases and two armchairs to wait in. It is open
// day and night. The walls and the roof are drawn with the other shops, see venues.js.
import * as T from 'three';
import { dist, lawChairs, lawClerk, lawDesk, lawShelves, lawShop } from './world.js';

const { PI, abs, max, min, sign } = Math;
const wine = 0x4a1f2b, walnut = 0x5b3a26, oak = 0x8a5f3c, gold = 0xd9ab55, cream = 0xefe6d2, green = 0x1f6b4f, dark = 0x24282f, leaf = 0x3f8a54;
const bindings = [0x7a2a2a, 0x1f4a3c, 0x23395b, 0x8a6a35, 0x54301f, 0x6b6f73];

export function lawyerView({ scene, add, flush, canvas, cylinder, sphere, entries }) {
  const { x, z, w, d } = lawShop, front = z + d / 2, back = z - d / 2;
  const root = new T.Group();
  scene.add(root);
  // No grass through the floor or the pavement in front
  entries.push({ x, z: (back - 15) / 2, w: w + 0.4, d: -15 - back });
  const planks = canvas(512, 512, (c) => {
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 3; i++) c.fillStyle = ['#7d5537', '#744e32', '#865c3d', '#6f4a2f'][(i * 3 + j + 4) % 4], c.fillRect(i * 256 + (j % 2) * 128 + 1, j * 64 + 1, 254, 62);
  });
  planks.wrapS = planks.wrapT = T.RepeatWrapping, planks.repeat.set(6, 4.5);
  const ground = new T.Mesh(new T.PlaneGeometry(w - 0.3, d - 0.3), new T.MeshStandardMaterial({ map: planks, roughness: 0.6 }));
  ground.rotation.x = -PI / 2, ground.position.set(x, 0.035, z), ground.receiveShadow = true;
  root.add(ground);
  // A carpet to the desk, and walls with wooden panels below
  add(gold, x, 0.05, -24.8, 3.1, 0.02, 6, undefined, 0, 'flat'), add(wine, x, 0.058, -24.8, 2.8, 0.02, 5.7, undefined, 0, 'flat');
  for (const s of [-1, 1]) {
    const X = x + s * (w / 2 - 0.22);
    add(cream, X, 2.4, z, 0.06, 4.7, d - 0.5), add(walnut, X - s * 0.04, 0.7, z, 0.06, 1.4, d - 0.5), add(gold, X - s * 0.07, 1.42, z, 0.06, 0.05, d - 0.5);
    for (let i = 0; i < 5; i++) add(oak, X - s * 0.08, 0.7, back + 2 + i * 2.1, 0.03, 0.9, 1.5);
    // Diplomas
    for (let i = 0; i < 3; i++) {
      const Z = -29.6 + i * 2;
      add(gold, X - s * 0.05, 2.45, Z, 0.05, 0.84, 1.14), add(0xfffaf0, X - s * 0.08, 2.45, Z, 0.03, 0.7, 1);
      for (const [y, long] of [[2.62, 0.6], [2.5, 0.76], [2.42, 0.7]]) add(dark, X - s * 0.1, y, Z, 0.012, 0.025, long);
      add(0xa8322d, X - s * 0.1, 2.26, Z + 0.28, 0.02, 0.13, 0.13, sphere);
    }
  }
  add(walnut, x, 2.4, back + 0.28, w - 0.4, 4.7, 0.08);
  for (const s of [-1, 1]) for (const k of [2.35, 7.7]) add(gold, x + s * k, 2.4, back + 0.35, 0.07, 4.7, 0.05);
  // The fascia, and two columns at the entrance
  add(new T.MeshBasicMaterial({ color: wine }), x, 5.4, front + 2.52, w + 1, 1.4, 0.02), add(gold, x, 6.06, front + 2.53, w + 1, 0.07, 0.04);
  for (const s of [-1, 1]) {
    const X = x + s * 2.4;
    add(cream, X, 2.4, front + 0.5, 0.56, 4.7, 0.56, cylinder), add(gold, X, 0.16, front + 0.5, 0.8, 0.3, 0.8), add(gold, X, 4.58, front + 0.5, 0.8, 0.22, 0.8);
  }
  // Bookcases with the laws of the city
  for (const { x: X, z: Z, w: long, d: deep, cover } of lawShelves) {
    add(walnut, X, cover / 2, Z - deep / 2 + 0.05, long, cover, 0.06), add(walnut, X, cover, Z, long + 0.1, 0.1, deep + 0.08), add(walnut, X, 0.1, Z, long, 0.2, deep);
    for (const k of [-1, -1 / 3, 1 / 3, 1]) add(walnut, X + (k * (long - 0.08)) / 2, cover / 2, Z, 0.08, cover, deep);
    for (let row = 0; row < 5; row++) {
      const y = 0.2 + row * 0.56;
      if (row) add(oak, X, y, Z, long, 0.05, deep);
      for (let i = 0; i < 27; i++) {
        // Gaps for the posts
        if (i % 9 === 8) continue;
        const tall = 0.36 + ((i * 7 + row * 3) % 4) * 0.03;
        add(bindings[(Math.floor(i / 3) + row * 2) % bindings.length], X - long / 2 + 0.2 + i * 0.178, y + 0.03 + tall / 2, Z + 0.04, 0.14, tall, 0.36);
      }
    }
  }
  // The desk, with a lamp, papers, a gavel and a screen
  const { w: long, d: deep, z: cz } = lawDesk;
  add(walnut, x, 0.52, cz, long - 0.2, 1, deep - 0.2), add(oak, x, 1.05, cz, long, 0.08, deep), add(green, x, 1.095, cz + 0.1, 1.5, 0.012, 0.9);
  for (let i = -1; i <= 1; i++) add(oak, x + i * 1.3, 0.55, cz + deep / 2 - 0.09, 1.1, 0.7, 0.04);
  add(0xfffdf6, x - 0.2, 1.11, cz + 0.15, 0.3, 0.02, 0.42), add(0xfffdf6, x + 0.25, 1.11, cz + 0.1, 0.3, 0.03, 0.42, undefined, 0.2);
  add(gold, x - 1.5, 1.11, cz, 0.3, 0.05, 0.3, cylinder), add(gold, x - 1.5, 1.32, cz, 0.04, 0.4, 0.04, cylinder);
  add(new T.MeshBasicMaterial({ color: 0x46c08d }), x - 1.5, 1.54, cz, 0.56, 0.15, 0.24), add(gold, x - 1.5, 1.63, cz, 0.58, 0.03, 0.26);
  add(oak, x + 0.85, 1.12, cz + 0.3, 0.22, 0.05, 0.22, cylinder), add(walnut, x + 0.85, 1.2, cz + 0.3, 0.26, 0.11, 0.11), add(oak, x + 1.02, 1.2, cz + 0.3, 0.34, 0.035, 0.035);
  add(dark, x + 1.55, 1.42, cz - 0.1, 0.7, 0.44, 0.05), add(dark, x + 1.55, 1.18, cz - 0.12, 0.12, 0.12, 0.12);
  // Armchairs, and a plant behind each
  for (const { x: X, z: Z } of lawChairs) {
    const s = sign(X - x);
    add(wine, X, 0.36, Z, 0.8, 0.28, 0.8), add(wine, X + s * 0.36, 0.7, Z, 0.16, 0.6, 0.86);
    for (const v of [-1, 1]) add(wine, X, 0.54, Z + v * 0.38, 0.78, 0.22, 0.14);
    for (const u of [-1, 1]) for (const v of [-1, 1]) add(walnut, X + u * 0.32, 0.12, Z + v * 0.32, 0.06, 0.2, 0.06);
    const px = x + s * 7.3, pz = front - 0.8;
    add(cream, px, 0.32, pz, 0.56, 0.6, 0.56, cylinder);
    for (let i = 0; i < 7; i++) add(leaf, px + 0.2 * Math.cos(i * 2.4), 0.95 + (i % 3) * 0.24, pz + 0.2 * Math.sin(i * 2.4), 0.38, 0.62, 0.38, sphere);
  }
  // The scales of justice on the wall behind the desk
  const wall = back + 0.42, turned = (angle) => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), angle);
  add(gold, x, 3.05, wall, 0.09, 1.7, 0.07), add(gold, x, 2.2, wall, 0.9, 0.1, 0.08), add(gold, x, 2.3, wall, 0.5, 0.1, 0.08);
  add(gold, x, 3.72, wall, 2.3, 0.08, 0.07), add(gold, x, 3.96, wall, 0.2, 0.2, 0.12, sphere);
  for (const s of [-1, 1]) {
    const X = x + s * 1.1;
    for (const k of [-1, 1]) add(gold, X + k * 0.17, 3.38, wall, 0.025, 0.72, 0.03, undefined, turned(k * 0.49));
    add(gold, X, 3.04, wall, 0.86, 0.05, 0.1), add(gold, X, 2.98, wall, 0.56, 0.08, 0.09);
  }
  flush(root);
  const clerk = { ...lawClerk, y: 0.02, v: 0, a: PI / 2 };
  return {
    clerk: (q) => dist(clerk, q) < 90 && clerk,
    update(q, reach) {
      root.visible = max(abs(q.x - x), abs(q.z - z)) < min(reach, 420);
    },
  };
}
