// South is +Z. Keep the existing city origin and the north edge of the survey.
export const sea = -2.9,
  shore = 5000,
  south = 10000;
export const islands = [
  ['farol', -760, 6090, 165, 0xff6748],
  ['palma', 1340, 6560, 284, 0x20bca6],
  ['sol', -2460, 7580, 215, 0xe1aa51],
  ['bruma', 2200, 8580, 375, 0x596377],
  ['coral', -220, 9280, 116, 0xea8744],
  ['roca', -3030, 5720, 72, 0x71868a],
].map(([place, x, z, r, color]) => ({ place, x, z, r, color, floor: 'G' }));
export const radial = (i, x, z) => Math.hypot(x - i.x, z - i.z);
export const isleAt = (x, z, margin = 0) => z > shore && islands.find((i) => radial(i, x, z) < i.r + margin);
export function islandHeight(i, r) {
  return sea + Math.min(5.5, (i.r - r) * 0.17);
}
export const outside = (x, z, r = 0) => Math.abs(x) > 5000 - r || z < -5000 + r || z > south - r;
export const strand = (x, z, h) => h + (sea - h) * Math.min(1, Math.max(0, (z - 4800) / 200)) ** 2;

// The western apron serves passenger flights. The yellow visitor bay on
// the opposite side remains available to pilots of rented aircraft.
const bruma = islands.find((i) => i.place === 'bruma');
const threshold = bruma.x - 295,
  elevation = islandHeight(bruma, 0);
export const strip = {
  id: bruma.place,
  ticketsOnly: true,
  x: threshold,
  z: bruma.z,
  y: elevation,
  dx: 1,
  dz: 0,
  side: -1,
  length: 590,
  width: 36,
  end: { x: threshold + 590, z: bruma.z },
  runway: { x: bruma.x, z: bruma.z, w: 590, d: 36 },
  apron: { x: threshold - 22, z: bruma.z, w: 44, d: 36 },
  office: {
    x: threshold - 9,
    z: bruma.z - 23,
    a: -Math.PI / 2,
    floor: 'G',
    place: 'airfield',
    field: bruma.place,
  },
  kiosk: { x: threshold - 9, z: bruma.z - 28, y: elevation, w: 10, d: 5, h: 4 },
  stands: {
    plane: { x: threshold - 34, z: bruma.z - 9, y: elevation, a: 0, floor: 'G', place: 'stand', bay: 'A1' },
  },
  visitor: { x: bruma.x - 225, z: bruma.z + 11, y: elevation, a: 0 },
};
export const passages = [
  ['underpass', -2090, 2440],
  ['bunker', -1830, -2140],
  ['grotto', -180, -2050],
].map(([place, x, z]) => ({ place, x, z, r: 6, floor: 'G' }));
export const villas = [];
for (const i of islands) {
  if (i.place === 'bruma') villas.push({ x: i.x, z: i.z + 46, color: i.color });
  if (i.place === 'palma' || i.place === 'sol')
    for (let j = 0; j < (i.place === 'sol' ? 1 : 6); j++)
      villas.push({ x: i.x - 22 + j * 20, z: i.z + 18, color: i.color });
}
for (let j = -125; j <= 15; j += 5)
  villas.push({ x: -560 + j * 19, z: 4860, color: j % 2 ? 0xf4502a : 0x008f7d });
export const fireStation = { x: 623, z: 379 };
// `aloft`: whoever is up there, where roofs.js knows the houses better.
export function coastalWall(x, z, r, h = 0, aloft = false) {
  if (!aloft && h < 6.4 && Math.abs(x - fireStation.x) < 6 + r && Math.abs(z - fireStation.z) < 4.3 + r) return true;
  if (z < 4800) {
    if (Math.abs(z) < 2000 || h > 6) return false;
    return passages.some((s) => Math.abs(z - s.z) < 11 + r && Math.abs(Math.abs(x - s.x) - 4) < 1 + r);
  }
  const { kiosk } = strip;
  if (!aloft && h < kiosk.h && Math.abs(x - kiosk.x) < kiosk.w / 2 + r && Math.abs(z - kiosk.z) < kiosk.d / 2 + r)
    return true;
  if (!aloft && h < 9 && villas.some((v) => Math.abs(x - v.x) < 7.6 + r && Math.abs(z - v.z) < 4.6 + r)) return true;
  const light = islands[0];
  return h < 31 && Math.hypot(x - light.x - 14, z - light.z) < 4 + r;
}
// The same walls for a shot, no higher than they are drawn.
export function coastalShot(x, z, h) {
  if (h > 7.95) return false;
  const at = (q, w, d, u = 0) => Math.abs(x - q.x - u) < w && Math.abs(z - q.z) < d;
  if (z < 4800) return h < 6.4 && at(fireStation, 6, 4.3);
  if (h < strip.kiosk.h && at(strip.kiosk, 5, 2.5)) return true;
  return villas.some((v) => (h < 4 && at(v, 7.5, 4.5)) || at(v, 5.29, 3.89, -1.916));
}
