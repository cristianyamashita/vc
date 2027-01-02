// The trailers: how they stand on their lots and what is inside. A level slab of
// concrete follows the land below, and the wheels, the blocks and the steps to
// the door rest on it. No Three.js here, the room server runs it too.
// The room is in metres with the front door at x = 0 in the wall z = 0, and the
// back wall at z = -depth, like every room in addresses.js.
import { descend, layStones } from './yard-pools.js';

const { abs, max, min } = Math;
export const depth = 5, tall = 3.1;
// The band around each style
export const bands = [0x3f7f86, 0xb4573f, 0x5f7f56, 0xc78f35, 0x4a6488];
// Between the slab and the floor there is room for the wheels.
export const clearance = 0.52;
export const wheel = { radius: 0.42, wide: 0.24, gap: 0.94 };
const landing = { w: 1.9, d: 1.05 }, flight = 1.5, pole = { w: 1.3, d: 1, h: 0.44 };

// The base of one of them, for world.js. The tow bar is at the end where no
// downpipe comes down.
export function park(x, z, w, facing, ground) {
  let high = -Infinity, low = Infinity;
  for (const i of [-0.5, -0.25, 0, 0.25, 0.5]) for (const j of [-0.5, 0, 0.5]) {
    const y = ground(x + i * w, z + j * depth);
    if (abs(i) === 0.5 && j) high = max(high, y);
    low = min(low, y);
  }
  const level = high + clearance, front = depth / 2, at = (v, W, d, top) => ({ x, z: z + facing * v, w: W, d, top });
  const way = descend(front + landing.d, 1, level - 0.04, (v) => ground(x, z + facing * v), 0.3);
  const steps = [at(front + landing.d / 2, landing.w, landing.d, level - 0.04), ...way.steps.map((o) => at(o.v, flight, 0.3, o.top))];
  for (const o of steps) low = min(low, ground(o.x, o.z));
  layStones(steps, ground);
  const X = x + w / 2 + pole.w / 2, foot = min(ground(X, z), ground(X + pole.w / 2, z));
  return { level, top: high + 0.02, bottom: low - 0.3, steps, hitch: { x: X, z, w: pole.w, d: pole.d, y: foot, low: level - clearance + pole.h - foot } };
}

const north = [0, -1], south = [0, 1], east = [1, 0], west = [-1, 0], air = { air: true };
// From the left: the bedroom, the bathroom at the back, then the living room
// with the kitchen along the back wall and a table between two benches.
export function trailerRoom(width) {
  const L = width / 2, items = [], put = (kind, x, z, w, d, h, [fx, fz] = south, more) => items.push({ kind, x, z, w, d, h, fx, fz, ...more });
  const bed = -L + 3.4 + (width - 10) * 0.24, bath = bed + 2.6, back = -3.1;
  const wall = (x0, x1, z0, z1) => put('partition', (x0 + x1) / 2, (z0 + z1) / 2, max(0.1, x1 - x0), max(0.1, z1 - z0), tall);
  const leaf = (x, z, along, hinge, swing) =>
    items.push({ kind: 'leaf', x, z, w: along ? 1 : 0.1, d: along ? 0.1 : 1, h: 2.1, air: true, frame: true, hinge: along ? [hinge, 0] : [0, hinge], swing: along ? [0, swing] : [swing, 0] });
  // Walls with their doors
  wall(bed, bed, -1.5, 0), leaf(bed, -2, false, 1, -1), wall(bed, bed, -depth, -2.5);
  leaf(bed + 0.56, back, true, -1, -1), wall(bed + 1.06, bath, back, back), wall(bath, bath, -depth, back);

  // Bedroom
  const middle = (bed - L) / 2;
  put('rug', (bed - L + 2.1) / 2, -2.1, 1, 2, 0, south, air);
  put('kingbed', -L + 1.205, -2.95, 2.35, 1.7, 0.6, east);
  put('nightstand', -L + 0.26, -1.8, 0.42, 0.42, 0.55, east);
  put('wardrobe', bed - 1.1, -depth + 0.3, 1.9, 0.56, 2.2);
  put('desk', middle, -0.36, 1.3, 0.55, 0.76, north);

  // Bathroom
  put('tiles', (bed + bath) / 2, (back - depth) / 2, bath - bed, depth + back, 0, south, air);
  put('washstand', bed + 0.55, -depth + 0.26, 0.8, 0.46, 0.86);
  put('toilet', bed + 1.3, -depth + 0.4, 0.45, 0.75, 0.8);
  put('shower', bath - 0.52, -depth + 0.52, 0.9, 0.9, 2.1, west);

  // Kitchen
  const from = bath + 0.95, long = min(3.2, L - 0.04 - from), sink = from + long / 2 - 0.45;
  put('vinyl', (bath + L) / 2, (back - depth) / 2, L - bath, depth + back, 0, south, air);
  put('fridge', bath + 0.5, -depth + 0.36, 0.72, 0.64, 1.7);
  put('galley', from + long / 2, -depth + 0.34, long, 0.62, 0.9);
  const left = L - from - long;
  if (left > 1.2) put('bookcase', L - left / 2, -depth + 0.2, min(1.5, left - 0.3), 0.34, 1.9);

  // Living room
  const space = L - 2.85, wide = space > 3 ? 2.4 : 1.95, sofa = 1 + wide / 2;
  put('rug', sofa, -1.8, wide + 0.3, 1.7, 0, south, air);
  put(wide > 2 ? 'sofa3' : 'hallsofa', sofa, -0.47, wide, 0.88, 0.9, north);
  if (space > 3.6) put('armchair', wide + 1.85, -0.5, 0.86, 0.84, 0.9, north);
  put('coffee', sofa, -2, 0.95, 0.42, 0.4);
  put('tv', bath - 0.68, back + 0.21, 1.2, 0.3, 0.5);
  put('painting', bed + 0.07, -0.8, 0.06, 0.8, 0, east, air);
  put('potplant', bed + 0.4, -0.36, 0.42, 0.42, 1);
  // Table for four at the end, below its window
  put('booth', L - 0.82, -0.42, 1.5, 0.62, 1, north);
  put('booth', L - 0.82, -2.5, 1.5, 0.62, 1);
  put('boothtable', L - 0.74, -1.46, 1.3, 0.74, 0.74);

  const pane = min(3, L - 1.9);
  return { items, windows: [
    // Side, middle along it, width, from and to what height
    { side: 'front', at: middle, w: 1.4, low: 0.98, high: 2.2 },
    { side: 'front', at: (0.75 + L) / 2, w: pane, low: 1, high: 2.2 },
    { side: 'back', at: bed + 1.3, w: 0.6, low: 1.72, high: 2.2, frosted: true },
    { side: 'back', at: sink, w: 1.2, low: 1.2, high: 2.1 },
    { side: 'left', at: -2.95, w: 1.3, low: 1.45, high: 2.15 },
    { side: 'right', at: -1.46, w: 1.4, low: 0.98, high: 2.2 },
  ] };
}
