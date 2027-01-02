// The garages of the rich houses, one beside each of them: three walls, a roof,
// a door that goes up by itself for whoever comes close, and a drive down to the
// street. The walls, the parked car, the trees and the drawing use the same
// measures. No Three.js here, the room server runs it too.
const { abs, max, min } = Math;

// Metres. There is room to get out on both sides of the widest car.
export const inner = { w: 6.8, d: 7 }, skin = 0.22;
export const size = { w: inner.w + 2 * skin, d: inner.d + 2 * skin };
export const ceiling = 3, slab = 0.3, gate = { w: 5.2, h: 2.5 };
export const drive = { w: 4.4, kerb: 8.6 }; // it ends this far from the middle of the street

export const garages = [];
const cells = new Map(), cell = 100;
const key = (x, z) => Math.floor(x / cell) * 1000 + Math.floor(z / cell);

// Beside the house and in line with its front, or a little further from it.
// `half`: of the house. `clear(x, z, r)`: whether nothing else is there.
const places = [[3, 1.2], [3, 6], [3, -5], [7, 1.2], [7, 9], [12, 6], [3, 14]];
export function planGarage(b, half, ground, clear) {
  const toStreet = b.facing, street = b.street ?? Math.round((b.z + toStreet * 50) / 200) * 200;
  let best;
  for (const [i, [gap, ahead]] of places.entries()) {
    for (const side of [-1, 1]) {
      const x = b.x + side * (half.x + gap + size.w / 2);
      const front = b.z + toStreet * (half.z + ahead), z = front - (toStreet * size.d) / 2;
      let high = -Infinity, low = Infinity, ok = true;
      for (let u = -1; ok && u <= 1; u += 0.5)
        for (let v = -1; ok && v <= 1; v += 0.5) {
          const X = x + (u * size.w) / 2, Z = z + (v * size.d) / 2, y = ground(X, Z);
          high = max(high, y);
          low = min(low, y);
          ok = clear(X, Z, 1.4, true);
        }
      const end = street - toStreet * drive.kerb;
      for (let Z = front; ok && (end - Z) * toStreet > 0; Z += toStreet) for (const u of [-1, 0, 1]) ok &&= clear(x + (u * drive.w) / 2, Z, 0.9, false);
      const cost = high - low + i;
      if (ok && !(best?.cost <= cost)) best = { x, z, front, end, high, low, cost, side };
    }
    if (best) break;
  }
  if (!best) return;
  const { x, z, front, end, high, low, side } = best, top = high + ceiling + slab;
  const wall = (u, v, w, d) => ({ x: x + u, z: z + v, w, d, y: low - 0.3, h: top - low + 0.3 });
  const post = (size.w - gate.w) / 2;
  const g = {
    b, x, z, w: size.w, d: size.d, facing: toStreet, side, front, low, high, top,
    // The car stands with its nose to the door.
    spot: { x, z: z + toStreet * 0.1, a: (toStreet * Math.PI) / 2 },
    drive: { x, z: (front + end) / 2, w: drive.w, d: abs(end - front) },
    walls: [
      wall(0, -toStreet * (size.d - skin) / 2, size.w, skin),
      ...[-1, 1].flatMap((s) => [
        wall((s * (size.w - skin)) / 2, 0, skin, size.d),
        wall((s * (size.w - post)) / 2, (toStreet * (size.d - skin)) / 2, post, skin),
      ]),
    ],
  };
  garages.push(g);
  for (const k of new Set([-1, 1].flatMap((i) => [-1, 1].map((j) => key(x + i * 15, z + j * 15))))) {
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(g);
  }
  return g;
}
// The garage around a point, up to 11 m from its walls
export function garageBy(x, z, margin = 0) {
  return cells.get(key(x, z))?.find((g) => abs(g.x - x) < g.w / 2 + margin && abs(g.z - z) < g.d / 2 + margin);
}
