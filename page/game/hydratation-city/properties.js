import { addresses, visit, visitPose } from './addresses.js';
import { home, houseAt, dist } from './world.js';
export const catalogues = {
  flat: addresses.filter((a) => a.type === 'flats'),
  mansion: addresses.filter((a) => a.type === 'villa'),
  penthouse: addresses.filter((a) => a.penthouse),
};
export const propertyPrices = { flat: 6800, mansion: 12500, penthouse: 20500, sol: 32000 };
export const palettes = [0x147976, 0xc26843, 0x264d82, 0xe2b555];
export const furnishings = ['couch', 'duvet', 'oak', 'artwork', 'wallUnit'];
export const wallUnits = ['bookcase', 'musicCenter', 'plantRack', 'glassCabinet'];
// Wall-mounted furniture stays within the existing console footprint.
// Both home renderers draw the same pieces in their own local coordinates.
export function wallUnit(color, block) {
  const model = palettes.indexOf(color);
  if (model < 0) return;
  const wood = [0x945839, 0x4b3732, 0xb87e49, 0x633530][model],
    black = 0x1c252f,
    steelBlue = 0xb4e0e7,
    brass = 0xe0ad5d,
    cream = 0xffedd8;
  const sides = [-1, 1];
  block(color, 0, 0, 0, 0.08, 1.36, 1.86);
  for (const side of sides) block(wood, -0.12, 0, side * 0.93, 0.32, 1.44, 0.09);
  for (const v of [-0.68, 0.68, ...(model === 1 ? [] : [0])]) {
    block(wood, -0.12, v, 0, 0.33, 0.07, 1.88);
    block(brass, -0.288, v + 0.016, 0, 0.008, 0.012, 1.87);
  }
  if (model === 1) {
    block(black, -0.09, 0.092, 0, 0.15, 0.83, 1.16);
    block(0x152039, -0.173, 0.092, 0, 0.019, 0.73, 1.06);
    const bars = [2, 4, 1, 5, 4, 7, 3, 6, 4, 2, 5, 3, 1];
    bars.forEach((n, j) => {
      const h = n * 0.057,
        z = (j - 6) * 0.071;
      block(0x39baa9, -0.187, -0.155 + h / 2, z, 0.014, h, 0.049);
      block(0xffc24f, -0.187, -0.128 + h, z, 0.014, 0.023, 0.049);
    });
    block(black, -0.16, -0.534, 0, 0.234, 0.196, 1.07);
    block(0x629aa4, -0.283, -0.54, 0, 0.024, 0.051, 0.39);
    for (const side of sides) {
      block(brass, -0.279, -0.54, side * 0.39, 0.057, 0.117, 0.117, 'round');
      const z = side * 0.74;
      block(black, -0.13, -0.107, z, 0.25, 1.07, 0.261);
      for (const y of [-0.43, -0.106, 0.212]) {
        const d = y > 0 ? 0.143 : 0.219;
        block(brass, -0.264, y, z, 0.041, d, d, 'round');
        block(0x303741, -0.28, y, z, 0.047, d * 0.85, d * 0.85, 'round');
        block(black, -0.302, y, z, 0.03, d * 0.42, d * 0.42, 'round');
      }
    }
    return;
  }
  for (const [row, y] of [-0.64, 0.04].entries()) {
    if (model === 0) {
      const colors = [cream, 0xbf5137, 0x234157, brass, 0x296763];
      for (let j = 0; j < 10; j++) {
        const h = 0.29 + 0.061 * ((j * 3 + row) % 5);
        const z = (row ? 1 : -1) * (0.792 - j * 0.123);
        block(colors[(j + row) % 5], -0.15, y + h / 2, z, 0.23, h, 0.116);
        for (const v of [0.054, h - 0.089])
          block(j % 3 === 0 ? black : brass, -0.268, y + v, z, 0.012, 0.021, 0.116);
      }
      for (let j = 0; j < 4; j++) {
        const z = (row ? -1 : 1) * 0.627,
          v = y + 0.044 + j * 0.093;
        block(colors[j + 1], -0.15, v, z, 0.223, 0.089, 0.413);
        block(cream, -0.262, v, z, 0.011, 0.051, 0.381);
      }
    } else if (model === 2) {
      for (const j of [-1, 0, 1]) {
        const z = 0.557 * j,
          pot = (row + j) % 2 ? 0xca663b : cream;
        block(pot, -0.161, y + 0.094, z, 0.224, 0.185, 0.224, 'cylinder');
        block(pot, -0.161, y + 0.177, z, 0.259, 0.05, 0.259, 'cylinder');
        block(0x37241a, -0.161, y + 0.205, z, 0.221, 0.017, 0.221, 'cylinder');
        for (let k = -2; k <= 2; k++) {
          const h = 0.352 - Math.abs(k) * 0.085 + 0.033 * Math.sin(j + k * 2);
          block(
            [0x539c3c, 0x237041, 0x89b94b][Math.abs(k)],
            -0.16 + (k % 2) * 0.049,
            y + 0.197 + h / 2,
            z + k * 0.066,
            0.099,
            h,
            0.127,
            'round',
          );
        }
      }
    } else {
      block(0x154354, -0.052, y + 0.302, 0, 0.024, 0.603, 1.746);
      for (const side of sides) {
        block(wood, -0.272, y + 0.301, side * 0.022, 0.052, 0.602, 0.042);
        block(brass, -0.306, y + 0.27, side * 0.062, 0.036, 0.138, 0.029);
        for (const gap of [0.298, 0.66]) {
          const z = gap * side;
          block(steelBlue, -0.169, y + 0.023, z, 0.199, 0.026, 0.199, 'cylinder');
          block(steelBlue, -0.169, y + 0.116, z, 0.033, 0.179, 0.033, 'cylinder');
          block(row ? 0x70bfc5 : 0x9edbdc, -0.169, y + 0.279, z, 0.212, 0.236, 0.212, 'round');
          block(steelBlue, -0.169, y + 0.372, z, 0.209, 0.126, 0.209, 'cylinder');
          block(brass, -0.169, y + 0.449, z, 0.219, 0.022, 0.219, 'cylinder');
        }
      }
    }
  }
}
export function address(p, key) {
  const a = catalogues[key]?.[p.lot];
  if (!a) return;
  return { ...visitPose(a, -1), place: key, level: key === 'penthouse' ? a.levels - 1 : 0, address: a.id };
}
export function residence(p) {
  return address(p, p.primary) ?? { ...home(p.lot), floor: 'G', place: 'home' };
}
// The rich house somebody bought
export const mansionOf = (p) => (p.homes?.includes('mansion') ? catalogues.mansion[p.lot]?.b : undefined);
export function propertyAt(p) {
  const room = visit(p.floor);
  if (room) {
    for (const key of ['flat', 'mansion', 'penthouse']) {
      const spot = address(p, key);
      if (
        spot?.address === room.a.id &&
        p.homes?.includes(key) &&
        (key !== 'penthouse' || room.level === spot.level)
      )
        return key;
    }
  }
  if (!p.floor?.startsWith('H')) return;
  const b = houseAt(p.x, p.z, 1, 2);
  if (b?.lot === p.lot) return 'home';
  // The villa is a real house on the map.
  if (b?.manor && mansionOf(p) === b) return 'mansion';
}
// The decoration of a villa belongs to its address, whoever walks through it.
const villaKeys = new Map();
export function villaKey(b) {
  if (!villaKeys.size) for (const a of catalogues.mansion) villaKeys.set(a.b, 'a' + a.id);
  return villaKeys.get(b);
}
export function interiorKey(p) {
  const r = visit(p.floor);
  if (r) return 'a' + r.a.id + (r.a.penthouse ? '-' + r.level : '');
  const b = p.floor?.startsWith('H') && houseAt(p.x, p.z, 1, 2);
  return b?.manor ? villaKey(b) : 'h' + p.lot;
}
export const hasHome = (p, key) => key === 'home' || p.homes?.includes(key);
export function housing(w, p, key, placeWalker) {
  const own = propertyAt(p);
  if (key === 'lift') {
    const r = visit(p.floor);
    if (!r?.a.penthouse) return 'busy';
    return placeWalker(w, p, visitPose(r.a, r.level ? 0 : r.a.levels - 1)) ? 'ok' : 'unsafe';
  }
  if (!own) return 'busy';
  const [op, type] = key.split('.');
  if (op === 'main' && hasHome(p, type) && type !== 'sol') {
    p.primary = type;
    return 'ok';
  }
  if (op === 'buy' && Object.hasOwn(propertyPrices, type) && !hasHome(p, type)) {
    const price = type === 'mansion' && p.owned.includes('estate') ? 0 : propertyPrices[type];
    if (p.cash < price) return 'poor';
    if (type === 'sol') {
      if (!p.found?.includes('sol') || w.islandOwner != null) return 'busy';
      w.islandOwner = p.lot;
    }
    (p.homes ??= []).push(type);
    p.cash -= price;
    if (type === 'mansion' && !p.owned.includes('estate')) p.owned.push('estate');
    return 'delivered';
  }
  if (op === 'style' && /^[0-4][0-3]$/.test(type)) {
    const slot = furnishings[type[0]],
      id = interiorKey(p);
    const price = p.styles?.includes(type) ? 0 : 250;
    if (p.cash < price) return 'poor';
    if (Object.values(w.players).some((q) => q !== p && q.rest && dist(p, q) < 20)) return 'busy';
    if (price) (p.styles ??= []).push(type);
    const decor = ((w.decor ??= {})[id] ??= {});
    decor[slot] = palettes[type[1]];
    p.cash -= price;
    return 'delivered';
  }
  if (op === 'expand' && Number(type) === (p.slots || 1) && +type < 4) {
    if (p.cash < 1500) return 'poor';
    p.cash -= 1500;
    p.slots = +type * 2;
    return 'delivered';
  }
  return 'busy';
}
