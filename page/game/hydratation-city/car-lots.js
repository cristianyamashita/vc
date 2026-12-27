// The two shops for used cars: a paved yard at the street with a row of bays on
// both sides of the way in, some more at the back and an open office between
// those. And the corner of each scrapyard where burnt cars are rebuilt. No
// Three.js here, the room server runs it too.
const { abs, PI } = Math;

export const yardSize = { w: 40, d: 28 };
// From the middle of the street to the edge of the yard
const setback = 12.5;
export const pavilion = { w: 9, d: 6, h: 3.4, wall: 0.22 };
const bay = { w: 3.2, d: 5.9 };

// `toStreet` is 1 where the street is to the south.
function lot(id, sign, color, x, street, toStreet) {
  const z = street - toStreet * (setback + yardSize.d / 2);
  // u to the right of whoever looks at the street from inside, v towards it
  const at = (u, v) => ({ x: x - toStreet * u, z: z + toStreet * v });
  const a = (toStreet * PI) / 2, back = -yardSize.d / 2;
  const office = { ...at(0, back + 4.4), v: back + 4.4, w: pavilion.w, d: pavilion.d };
  const spot = (u, v) => ({ ...at(u, v), a });
  const bays = [
    ...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => spot(s * (5.2 + i * bay.w), yardSize.d / 2 - 4))),
    ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => spot(s * (8.6 + i * (bay.w + 0.6)), back + 4.6))),
  ];
  return {
    id, sign, color, x, z, w: yardSize.w, d: yardSize.d, street, toStreet, at, office, bays, floor: 'G', place: id,
    // Where one talks to the seller, who stands behind the counter
    desk: { ...at(0, back + 8.3), floor: 'G', place: id },
    clerk: { ...at(0.9, back + 4.6), a },
    way: { ...at(0, (setback - 8) / 2 + yardSize.d / 2), w: 7, d: setback - 8 + 0.4 },
    // The two posts of the gate, this far from the middle of the way in
    post: 3.75,
    y: 0,
  };
}
export const usedLots = [
  lot('usedCentral', 'SECOND GEAR', 0xf2b01e, -260, -200, 1),
  lot('usedNova', 'GOOD MILES', 0x2f9e6e, 1108, 800, 1),
];
export const usedLot = (id) => usedLots.find((l) => l.id === id);
export const onUsedLot = (x, z, margin = 0) => usedLots.find((l) => abs(x - l.x) < l.w / 2 + margin && abs(z - l.z) < l.d / 2 + margin);
// Beside the drive, where no post or tree can stay
export const onUsedDrive = (x, z) => usedLots.some((l) => abs(x - l.x) < 5.5 && (z - l.z) * l.toStreet > 0 && (l.street - z) * l.toStreet > 7);
// The walls of the office are open towards the street; one can see over the counter.
export function usedWalls(l) {
  const { office: o, toStreet } = l, { w, d, h, wall } = pavilion, back = -toStreet * (d - wall) / 2;
  return [
    { x: o.x, z: o.z + back, w, d: wall, y: l.y, h },
    ...[-1, 1].map((s) => ({ x: o.x + (s * (w - wall)) / 2, z: o.z, w: wall, d, y: l.y, h })),
    { x: o.x, z: o.z + toStreet * 1.5, w: 4.4, d: 0.8, cover: 1.12 },
    ...[-1, 1].map((s) => ({ ...l.at(s * l.post, yardSize.d / 2 - 0.4), w: 0.26, d: 0.26, y: l.y, h: 5.6 })),
  ];
}

// Two places behind the bay where cars are delivered to a scrapyard
export const rebuildBays = (yard) => [-1, 1].map((s) => ({ x: yard.x + s * 5.2, z: yard.z + 13.6, a: -PI / 2 }));
// Bicycles, lorries and buses are not for them.
export const isUsedType = (type) => !['bike', 'boxTruck', 'flatbed', 'bus', 'plane', 'trike'].includes(type);
