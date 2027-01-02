// The gas stations: two islands with pumps under a roof, a shop and three places to
// charge, on a paved lot with a way in and a way out. Two of them are in Central, one on
// each bank, one in every other neighborhood and four at the road around the city.
// Plain geometry: world.js imports this one and the room server runs it too.
const { abs, PI, atan2 } = Math;

export const lotSize = { w: 38, d: 26 };
export const shop = { u: -11, v: -9.2, w: 13, d: 5.4, h: 3.5 };
export const islands = [-0.8, 6.8]; // v of each one, parallel to the street
export const island = { w: 11.4, d: 1 };
export const pumpAt = [-4, 4]; // u
export const roof = { u: 0, v: 3, w: 17, d: 14, y: 5, h: 0.7 };
export const gates = { u: 12.4, w: 7.6 };
const level = 4.1; // metres over which the ground goes back to what it was

// `dx`, `dz` is the way to the street, `street` a point in the middle of it, `road` the
// metres from there to the edge of the lot. `u` goes to the right of whoever looks at the
// street from inside and `v` towards it.
function station(id, sx, sz, dx, dz, price, { road = 12.5, kerb = 8, ring = false, area } = {}) {
  const off = road + lotSize.d / 2, x = sx - dx * off, z = sz - dz * off;
  const at = (u, v) => ({ x: x - dz * u + dx * v, z: z + dx * u + dz * v });
  const size = (w, d) => (dx ? { w: d, d: w } : { w, d });
  const front = lotSize.d / 2, reach = road - kerb + 0.4, a = atan2(dz, dx);
  const s = {
    id, x, z, dx, dz, at, size, ring, area, price, kerb, road, floor: 'G', place: 'fuelStation', y: 0, a, yaw: atan2(dx, dz),
    ...size(lotSize.w, lotSize.d),
    // Where the way in meets the street, for the navigation
    arrival: { x: sx - dx * 2, z: sz - dz * 2, floor: ring ? 'R' : 'G', place: 'fuelStation', station: id },
    ways: [-1, 1].map((k) => ({ ...at(k * gates.u, front + reach / 2), ...size(gates.w, reach) })),
    // One can stop on both sides of every pump.
    pumps: islands.flatMap((v) => pumpAt.map((u) => ({ ...at(u, v), u, v, station: id }))),
    chargers: [0, 1, 2].map((i) => ({ ...at(5.6 + i * 4.4, 3.7 - front), a: a + PI, post: at(5.6 + i * 4.4, 0.75 - front), station: id, kind: 'station' })),
    totem: at(0, front + 0.3),
    // The attendant, beside the first island
    clerk: { ...at(0, 1.3), a },
  };
  s.shop = { ...at(shop.u, shop.v), ...size(shop.w, shop.d) };
  return s;
}
const street = (id, x, z, to, price, area, wide = 0) => station(id, x, z, 0, to, price, { area, road: 12.5 + wide, kerb: 8 + wide });
const ring = (id, x, z, dx, dz, price) => station(id, x, z, dx, dz, price, { ring: true, road: 20.5, kerb: 14.2 });
export const stations = [
  street('centralW', -256, -400, 1, 1450000, 'Central'),
  street('centralE', 540, 400, -1, 1500000, 'Central'),
  street('porto', -840, -1600, -1, 850000, 'Porto'),
  street('nori', 1040, -1600, 1, 900000, 'Nori'),
  street('sora', -316, -1000, -1, 1150000, 'Sora'),
  street('lima', -1464, -200, 1, 950000, 'Lima'),
  street('mira', 1468, -400, -1, 1100000, 'Mira'),
  street('nova', 1156, 1200, 1, 1200000, 'Nova', 2),
  street('laguna', 500, 1000, 1, 1100000, 'Laguna'),
  street('delta', -1040, 1600, -1, 880000, 'Delta'),
  ring('ringSE', 1725, 3390, 0, -1, 980000),
  ring('ringW', -3935, 807, 1, 0, 940000),
  ring('ringN', -1446, -4024, 0, 1, 1020000),
  ring('ringE', 3925, -480, -1, 0, 1000000),
];
export const stationById = (id) => stations.find((s) => s.id === id);
export const inBox = (o, x, z, r = 0) => abs(x - o.x) < o.w / 2 + r && abs(z - o.z) < o.d / 2 + r;
const near = (s, x, z) => abs(x - s.x) < 50 && abs(z - s.z) < 50;
export const stationAt = (x, z, r = 0) => stations.find((s) => near(s, x, z) && inBox(s, x, z, r));
// The lot with what leads to it, where nothing grows and nothing stands
export const onStation = (x, z, r = 0) => stations.some((s) => near(s, x, z) && (inBox(s, x, z, r) || s.ways.some((o) => inBox(o, x, z, r))));
// Only on the ways in and out: the street in front keeps its trees.
export const onStationWay = (x, z, r = 0) => stations.some((s) => near(s, x, z) && s.ways.some((o) => inBox(o, x, z, r)));

// The lots in the city are level. `y` is the ground without them.
export function stationGrade(x, z, y) {
  for (const s of stations) {
    if (s.ring || !near(s, x, z)) continue;
    const d = Math.max(abs(x - s.x) - s.w / 2, abs(z - s.z) - s.d / 2);
    if (d >= level) return y;
    const t = Math.max(0, d / level);
    return s.y + (y - s.y) * t * t * (3 - 2 * t);
  }
  return y;
}
export function stationWalls(s) {
  const box = (u, v, w, d, more) => ({ ...s.at(u, v), ...s.size(w, d), y: s.y, ...more });
  return [
    box(shop.u, shop.v, shop.w, shop.d, { h: shop.h + 0.5 }),
    ...islands.flatMap((v) => [
      box(0, v, island.w, island.d, { h: 0.3 }),
      ...pumpAt.map((u) => box(u, v, 1, 0.66, { h: 1.95 })),
      box(0, v, 0.5, 0.5, { h: roof.y }),
    ]),
    ...s.chargers.map((c) => ({ ...c.post, ...s.size(0.7, 0.4), y: s.y, h: 1.9 })),
    { ...s.totem, ...s.size(2, 0.5), y: s.y, h: 6.4 },
  ];
}
// The roof over the pumps, for whatever flies
export const underRoof = (x, y, z, r = 0) => stations.some((s) => {
  if (!near(s, x, z)) return false;
  const o = s.at(roof.u, roof.v), q = s.size(roof.w, roof.d);
  return inBox({ ...o, ...q }, x, z, r) && y + r > s.y + roof.y && y - r < s.y + roof.y + roof.h + 0.1;
});
export const nearestStation = (p) => [...stations].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
