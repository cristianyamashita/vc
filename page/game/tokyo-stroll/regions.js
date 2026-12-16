// The survey height includes the former rooftop sign. Use the same roof
// for the distant building and the detailed model.
Tokyo.brastelLevels = (() => {
  const lobby = 3.88, pitch = 3.22;
  const garden = lobby + 7 * pitch, balcony = garden + pitch;
  return { lobby, pitch, garden, balcony, roof: balcony + pitch };
})();
// Keep the portico, planting beds and railing solid even before the
// decorative model arrives. The same coordinate frame builds the facade.
Tokyo.brastelBeds = [
  [-6.57, 0.886],
  [4.24, 6.91],
];
Tokyo.yokoami = (side) => {
  const { PI } = Tokyo;
  const a = PI - 0.457,
    front = side(-669.5, 226, a).face(-11, 0);
  const entry = front.face(11, -6.6, PI / 2);
  const returnWall = entry.face(3.84, -0.819, -1.104);
  return { a, front, entry, returnWall };
};
Tokyo.brastelGround = (side) => {
  const { entry: e, returnWall } = Tokyo.yokoami(side);
  // The map outlines the roof. At walking height allow the player under
  // the portico, up to the closed doors and the angled wall.
  const house = Tokyo.houses.find((h) => h.model === 'brastel');
  house.h = Tokyo.brastelLevels.roof + 0.65;
  house.groundRing = [
    e.at(-6.6, -22),
    e.at(-6.6, 0),
    e.at(0.89, 0),
    e.at(0.89, -1.71),
    returnWall.at(-1, 0.06),
    returnWall.at(1, 0.06),
    e.at(6.6, 0),
    e.at(6.6, -22),
  ];
  for (const [l, r] of Tokyo.brastelBeds) e.footprint((l + r) / 2, 0.529, r - l, 1.18, 0.95);
  e.footprint(0.12, 1.644, 13.59, 3.29, 0.14);
  e.footprint(-0.29, 3.055, 9.52, 0.062, 1.034);
  e.footprint(16.885, 2.312, 19.94, 1.954, 0.14);
};

// JR Ryogoku west exit. Keep pedestrian and vehicle clearances independent
// of the regional meshes. The L-shaped survey outline is a roof, not a shop.
Tokyo.ryogoku = (() => {
  const { houses, sin, cos, PI, footprint, obstacle, stores, distance } = Tokyo;
  const hall = houses.find((h) => h.model === 'noren');
  const canopy = houses.find((h) => h.model === 'norenCanopy');
  const [, a, b] = hall.ring;
  const x = (a.x + b.x) / 2,
    z = (a.z + b.z) / 2;
  const yaw = Math.atan2(b.z - a.z, a.x - b.x);
  const co = cos(yaw),
    si = sin(yaw);
  const point = (u, v) => ({ x: x + co * u + si * v, z: z - si * u + co * v });
  const rect = (u, v, w, d) => [
    point(u - w / 2, v - d / 2),
    point(u + w / 2, v - d / 2),
    point(u + w / 2, v + d / 2),
    point(u - w / 2, v + d / 2),
  ];
  canopy.groundRing = [];
  canopy.roofAt = (p) => ((p.x - x) * si + (p.z - z) * co > 5.56 ? 5.36 : 4.69);
  hall.groundRing = [
    hall.ring[0],
    a,
    point(19.7, 0),
    point(19.7, -5.2),
    point(7.8, -5.2),
    point(7.8, 0),
    ...hall.ring.slice(2),
  ];
  hall.roofAt = (p) => {
    const u = (p.x - x) * co - (p.z - z) * si,
      v = (p.x - x) * si + (p.z - z) * co;
    if (u < -16.9 && v >= -12.15) return 11.51;
    if (u >= -16.9 && u < -1.5 && v >= -13.45) return 13;
    if (u >= -1.5 && v >= -18.3) return 10.75;
    if (u >= -16.9 && u < -1.5 && v >= -38.7) return 10.75;
    return u < -16.9 ? 6.76 : 6.18;
  };
  const gates = Array.from({ length: 6 }, (_, i) => 9.2 + i * 1.67);
  for (const u of gates) footprint(rect(u, -4.14, 0.42, 1.69), 1.21);
  const columns = [6.5, 12.7, 18.9, 25.1];
  for (const v of columns) footprint(rect(14.95, v, 0.54, 0.58), 4.5);
  footprint(rect(20.88, 8.1, 0.7, 16.2), 6.3);
  footprint(rect(19.72, 5.85, 1.65, 6.5), 2.1);
  const posts = [-20, -18.35, -16.7, -15.05, -13.4, -11.75];
  for (const u of posts) obstacle(point(u, 5.81), 0.1);
  footprint(rect(-18.6, 0.65, 2.65, 0.75), 0.58);
  const rails = [12.6, 15.35, 18.1, 20.85, 23.6, 26.35];
  for (const v of rails) footprint(rect(7.5, v, 0.075, 2.53), 0.74);
  // Paved apron across the three narrow OSM service lanes.
  Tokyo.platform(rect(-5.9, 27.25, 38.6, 42.1), () => 0.145);
  const parking = [-18.7, -13.3, -7.9, 3.4].map((u) => ({ ...point(u, 14.6), angle: PI - yaw }));
  // Align the rank with the opening beside the pole at the street exit.
  const taxis = [16.25, 22.5].map((v) => ({ ...point(11.6, v), angle: PI - yaw }));
  for (const [store, u, span, model] of [
    [stores.find((s) => s.building === canopy.id && s.name.includes('NOREN')), -6.5, 7.5, 'noren'],
    [
      stores.find((s) => s.name === 'セブン-イレブン' && distance(s, { x: -862, z: 770 }) < 1),
      3.7,
      6.8,
      'norenSeven',
    ],
  ])
    if (store)
      Object.assign(store, {
        front: point(u, 0.06),
        building: hall.id,
        address: hall.address,
        span,
        normal: PI - yaw,
        model,
      });
  return { x, z, yaw, point, columns, posts, rails, parking, taxis, gates };
})();

// The south face of the Sobu viaduct. u runs east from the station's
// west end, v runs south across the one-way street.
Tokyo.stationStreet = (() => {
  const { houses, stores, cos, sin, PI, obstacle, floor, walkable } = Tokyo;
  const origin = { x: -880.5, z: 799.1 };
  const yaw = -Math.atan2(3.6, 40);
  const point = (u, v) => ({
    x: origin.x + cos(yaw) * u + sin(yaw) * v,
    z: origin.z - sin(yaw) * u + cos(yaw) * v,
  });
  const station = houses.find((h) => h.model === 'station');
  const hotel = houses[stores.find((s) => s.name === '両国ビューホテル').building];
  const clinic = houses.find((h) => Tokyo.inside(point(17, 23), h.ring));
  hotel.model = 'sobuHotel';
  clinic.model = 'sobuClinic';

  // Split the wide Tenya frontage into two actual entrances and fit the
  // other shops between piers, keeping POI search and hit testing in sync.
  const bays = [0.5, 5, 10.65, 16.15, 24.6, 34.95, 44.8, 54, 63.5, 73, 78.78, 85.7, 94.6, 103.6,
    112.46, 121.1, 130, 139, 148, 157, 165, 171.9, 176.83, 181.5, 187.7, 194.1, 203.95];
  const row = stores.filter((s) => s.building === station.id);
  const like = stores.find((s) => s.name === '焼肉ライク' && Tokyo.distance(s, point(82, 2)) < 6);
  Object.assign(like, { building: station.id, address: station.address, normal: PI - yaw });
  row.push(like);
  const occupied = new Set();
  for (const s of row) {
    const p = s.front || s;
    const u = (p.x-origin.x)*cos(yaw) - (p.z-origin.z)*sin(yaw);
    const j = s.name === 'てんや' ? 10 : bays.findIndex((x) => x > u);
    if (j <= 0) continue;
    const start = bays[j-1], end = bays[j];
    s.front = point((start + end)/2, 1.84);
    s.span = end - start - 0.86;
    occupied.add(start);
  }
  // The Shirai building has three ground-floor tenants. Include the empty
  // bay to the west of the old pin without moving the adjacent counters.
  const kojiro = stores.find((s) => s.name === '小次郎' && Tokyo.distance(s, point(193, 15)) < 5);
  Object.assign(kojiro, {
    model: 'kojiro',
    en: 'Kojirō Ryōgoku',
    branch: 'ラーメン・餃子・定食 小次郎 両国店 白井ビル Shirai',
    number: '25-6',
    front: Tokyo.offset(kojiro.front, kojiro.normal, 0, -0.75),
    span: 4.8,
  });
  // Street-facing local X runs opposite to the mapped edge.
  for (const [u, v, radius] of [[-1.33, 0.74, 0.24], [1.42, 0.55, 0.39], [0.78, 0.35, 0.23]])
    obstacle(Tokyo.offset(kojiro.front, kojiro.normal, v, -u), radius);

  // Under the tracks the two shops face each other across two open
  // aisles. Keep all collisions here so unloading the scenery changes none.
  const deck = houses.find((h) => h.model === 'norenPassage');
  const soba = houses.find((h) => h.model === 'norenSoba');
  const rect = (u, v, w, d) => [
    point(u - w / 2, v - d / 2), point(u + w / 2, v - d / 2),
    point(u + w / 2, v + d / 2), point(u - w / 2, v + d / 2),
  ];
  const west = -17.6, east = -6.2, middle = (west + east) / 2;
  const piers = [-13.28, -7.1, -0.86];
  const abutments = [-12.75, -1.98];
  deck.groundRing = rect(-21.925, -7.74, 8.65, 12.68);
  Tokyo.footprint(rect(-2.85, -6.34, 6.7, 16.28), 6.62);
  for (const v of piers) Tokyo.footprint(rect(middle, v, 0.86, 0.9), 5.5);
  for (const u of [west, east]) Tokyo.footprint(rect(u, piers[2], 0.86, 0.9), 5.5);
  for (const v of abutments) Tokyo.footprint(rect(-26.8, v, 1.18, 1.42), 5.6);
  Tokyo.footprint(rect(middle, -3.42, 0.8, 3.8), 2.05); // lockers
  Tokyo.footprint(rect(middle, -11.36, 0.86, 2.4), 2.02); // drinks
  Tokyo.footprint(rect(-26.66, -15.45, 0.82, 2.69), 1.73); // AC and post box
  Tokyo.footprint(rect(-31.11, -7.54, 0.08, 10), 0.94);
  Tokyo.footprint(rect(-30.36, -1.78, 0.61, 0.54), 1.32);
  const passage = { west, east, middle, piers, abutments, corner: point(-26.8, abutments[1]) };

  // Replace the duplicate Terrace pin on this block only. The Garden &
  // Pizza listing is on a different building.
  const tenants = stores.filter((s) => s.building === deck.id);
  const newDays = tenants.find((s) => s.name === 'Newdays');
  const coffee = tenants.find((s) => s.name === 'BECK’S COFFEE');
  const kiraku = tenants.find((s) => s.name === '両国テラス');
  Object.assign(kiraku, point(-21.92, -15.63), {
    name: 'いろり庵きらく', en: 'Irorian Kiraku', branch: '生蕎麦 そば 両国店', category: 'dining',
    restaurant: true, model: 'irorian', building: soba.id,
    front: point(-21.92, -17.3), normal: -yaw, span: 8.55,
    extraFronts: [{ front: point(west, -15.6), normal: PI / 2 - yaw, span: 2.8 }],
  });
  Object.assign(newDays, point(-21.92, -6.35), {
    name: 'NewDays', branch: 'ミニ 両国8号', model: 'newDays',
    front: point(west, -6.35), normal: PI / 2 - yaw, span: 6.1,
  });
  // Beck's adjoins the station on the other side. Do not exempt the
  // NewDays wall when checking the line of sight to its windows.
  Object.assign(coffee, point(-3, -6.15), {
    building: station.id,
    model: 'becks', front: point(east, -6.15), normal: -PI / 2 - yaw, span: 8.5,
    extraFronts: [
      { front: point(-2.85, 1.8), normal: PI - yaw, span: 5.9 },
      { front: point(-2.97, -14.48), normal: -yaw, span: 5.9 },
    ],
  });

  const posts = [];
  for (const north of [true, false]) {
    for (let i = 0; i < 60; i++) {
      // Keep the streetlight clear of the lettering from across the road.
      const u = !north && i === 51 ? 190.15 : -13 + i * 4;
      if (north && [-13, -9, 3, 139, 195].includes(u)) continue;
      if (!north && (Math.abs(u-84)<5 || Math.abs(u-146)<4 || Math.abs(u-2)<3)) continue;
      const v = north ? 5.02 : 11.93 - 0.001 * u;
      const p = point(u, v);
      if (!floor(p) || !walkable(p, 0.5)) continue;
      obstacle(p, 0.09);
      posts.push({ u, v, north, lamp: i % 6 === (north ? 0 : 3) });
    }
  }
  for (const u of bays) obstacle(point(u, 2.04), 0.41);
  // Leave the sixth slot for the mapped bicycle. Keep five custom
  // bikes so existing links to the vehicles after them retain their IDs.
  const bikeSlots = [-11.85, -10.08, -8.31, -6.54, -3.11];
  const racks = bikeSlots.map((v) => ({ ...point(-29.48, v), angle: PI / 2 - yaw }));
  for (const [u,v] of [[17,15.26],[20,15.26],[174,15.25]]) racks.push({...point(u,v),angle: -PI/2-yaw});
  return { origin, point, yaw, posts, racks, bikeSlots, passage, bays, occupied, hotel, clinic, kojiro, center: point(94,8), range: 395 };
})();

// The oval tower and the service roof have different drone clearances.
// Keep these available even during a regional load or a return flight.
Tokyo.docomoSite = (() => {
  const house = Tokyo.houses.find((h) => h.model === 'docomo');
  const [a, b] = house.ring.slice(4, 6);
  const yaw = Math.atan2(b.z - a.z, a.x - b.x);
  const x = (a.x + b.x) / 2,
    z = (a.z + b.z) / 2;
  const co = Math.cos(yaw),
    si = Math.sin(yaw);
  // Fit the skewed oval to the PLATEAU top outline in the west facade frame.
  const oval = (c, s) => [12 + 13.98 * c, -25.46 - 2.68 * c + 9.1 * s];
  const deck = 129.92;
  const plant = [
    [-15.36, -10.33, 133.04],
    [-10.33, -7.25, 134.25],
    [-7.25, -4.27, 135.84],
  ];
  const segments = 64;
  // The original footprint simplifies the back arc to a handful of chords.
  // Use the same rim as the mesh so a drone cannot clip through that edge.
  Tokyo.footprint(
    Array.from({ length: segments }, (_, i) => {
      const a = (i * 2 * Math.PI) / segments;
      const [u, v] = oval(Math.cos(a), Math.sin(a));
      return { x: x + u * co + v * si, z: z - u * si + v * co };
    }),
    house.h,
  );
  house.roofAt = (p) => {
    const u = (p.x - x) * co - (p.z - z) * si;
    const v = (p.x - x) * si + (p.z - z) * co;
    if (u >= -22.8 && u <= -19.55) for (const [start, end, h] of plant) if (v >= start && v < end) return h;
    if (u > 23.25 && v < -8.68) return 127.77;
    return deck;
  };
  return { x, z, yaw, oval, segments, deck, plant, height: house.h, range: 715 };
})();

// Dōai Kinen Byōin. The survey still includes the old block in the south
// forecourt. Keep the current footprints for navigation even outside draw range.
Tokyo.doaiSite = (() => {
  const { houses, footprint, PI } = Tokyo;
  const campus = {};
  for (const h of houses) if (h.model?.startsWith('doai')) campus[h.model] = h;
  const { doai: main, doaiTower: tower, doaiWall: wall, doaiShop: shop, doaiEmergency: rear } = campus;
  const [origin] = main.ring;
  const [a, b] = tower.ring;
  const yaw = Math.atan2(a.z - b.z, b.x - a.x);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const point = (u, v) => ({ x: origin.x + c * u + s * v, z: origin.z - s * u + c * v });
  const rect = (u, v, w, d) => [
    point(u - w / 2, v - d / 2),
    point(u + w / 2, v - d / 2),
    point(u + w / 2, v + d / 2),
    point(u - w / 2, v + d / 2),
  ];
  // These replacement outlines are contained in their original spatial index cells.
  function trim(h, ring, height, floors) {
    Object.assign(h, Tokyo.bounds(ring), { ring, h: height, floors });
  }
  trim(main, main.ring.slice(5, 13), 22.5, 5);
  const wallX = -0.78;
  trim(wall, rect(wallX, 8.5, 0.32, 16.9), 2.16, 1);
  trim(shop, rect(75.45, 4.55, 13.1, 20.1), 10.8, 2);
  const local = (p) => {
    const dx = p.x - origin.x,
      dz = p.z - origin.z;
    return [dx * c - dz * s, dx * s + dz * c];
  };
  main.roofAt = (p) => {
    const [u, v] = local(p);
    if (v > -11.2 && u >= 35.8 && u <= 50.2) return 4.6;
    if (u >= 39 && u <= 43.8 && v >= -15) return 31.8;
    if (u >= 26.7 && u <= 39 && v >= -18) return 26.33;
    if (u >= 1.4 && u <= 10.9 && v >= -30.1 && v <= -23.1) return 26;
    if (Math.hypot(u - 28, v + 28) < 2.48) return 26.6;
    return 22.5;
  };
  campus.doaiLink.roofAt = (p) => (local(p)[0] < 46.52 ? 16.78 : 5.2);
  shop.roofAt = (p) => {
    const [u, v] = local(p);
    return u >= 71.77 && u <= 79.93 && v >= -5.3 && v <= 0.86 ? 15.75 : 10.8;
  };
  rear.roofAt = (p) => {
    const [u, v] = local(p);
    return u >= 4 && u <= 53.2 && v >= -67.7 && v <= -55.5 ? 30.4 : 27.9;
  };
  const canopy = rect(43, -6.71, 14.4, 8.98);
  main.groundRing = main.ring;
  main.ring = [...main.groundRing, canopy[1], canopy[2], canopy[3], canopy[0]];
  Object.assign(main, Tokyo.bounds(main.ring));
  const fence = [
    [wallX, 25.5],
    [34.5, 40.5],
    [44.5, 68.9],
  ];
  const boundaries = [
    [point(wallX, -71), point(wallX, 17)],
    ...fence.map(([l, r]) => [point(l, 17), point(r, 17)]),
  ];
  footprint(rect(wallX, -35.5, 0.32, 71.2), 2.16);
  for (const [l, r] of fence) footprint(rect((l + r) / 2, 17, r - l, 0.27), 1.52);
  const piers = [36.4, 49.6];
  for (const u of piers) footprint(rect(u, -2.86, 0.42, 0.5), 4.6);
  const beds = [
    [12, 15.55, 25.6, 2.48],
    [37.5, 14.3, 5.4, 4.98],
    [56.65, 14.77, 23.55, 3.9],
    [1.2, -1.7, 2.4, 30],
  ];
  for (const [u, v, w, d] of beds) footprint(rect(u, v, w, d), 0.69);
  footprint(rect(30, 14.56, 0.72, 5), 1.5);
  const parking = [
    [6, 11.3],
    [16.8, 11.3],
    [11.4, -1.6],
    [22.2, -1.6],
  ].map(([u, v]) => ({
    ...point(u, v),
    angle: (v < 0 ? PI : 0) - yaw,
  }));
  function driveway(p) {
    if (Math.abs(p.x - origin.x) > 100 || Math.abs(p.z - origin.z) > 80) return false;
    const [u, v] = local(p);
    return u > 24 && u < 46 && v > 16 && v < 25;
  }
  return {
    wallX,
    origin,
    center: point(40, -25),
    range: 515,
    yaw,
    point,
    parking,
    boundaries,
    fence,
    piers,
    beds,
    driveway,
  };
})();

// Kaminarimon is the origin. Negative v follows the centre of Nakamise.
// Keep the surveyed eaves for the drone and give pedestrians the actual
// column lines, counters and steps, even before the regional mesh loads.
Tokyo.asakusa = (() => {
  const { houses, stores, cos, sin, PI, footprint, platform, inside, offset, clamp } = Tokyo;
  const origin = { x: -508.65, z: -905.6 };
  const yaw = -0.083;
  const point = (u, v) => offset(origin, -yaw, -v, u);
  const local = ({ x, z }) => [
    (x - origin.x) * cos(yaw) - (z - origin.z) * sin(yaw),
    (z - origin.z) * cos(yaw) + (x - origin.x) * sin(yaw),
  ];
  const rect = (u, v, w, d) => [
    point(u - w / 2, v - d / 2),
    point(u + w / 2, v - d / 2),
    point(u + w / 2, v + d / 2),
    point(u - w / 2, v + d / 2),
  ];
  const wall = (u, v, w, d, h) => footprint(rect(u, v, w, d), h);
  const plots = houses.filter((h) => h.x > -610 && h.x < -410 && h.z < -885);
  function replace(u, v, name) {
    const center = point(u, v);
    const house = plots.find((h) => inside(center, h.ring));
    house.model = 'sensoji' + name;
    house.groundRing = [];
    return house;
  }
  const gates = [
    { v: 0, span: 4.4, depth: 2.8, bays: 3, top: 7.65 },
    { v: -313, span: 5.1, depth: 4.55, bays: 5, top: 9.2 },
  ];
  for (const { v, span, depth, bays, top } of gates) {
    replace(0, v, 'Gate');
    for (const s of [-1, 1]) wall((s * span * (bays - 1)) / 2, v, span, depth * 2, top);
    for (let i = 0; i <= bays; i++)
      for (const z of [-depth, 0, depth]) wall((i - bays / 2) * span, v + z, 0.84, 0.84, top);
  }
  const blocks = [];
  const tenants = stores
    .filter((shop) => shop.x > -520 && shop.x < -469 && shop.z < -915 && shop.z > -1180)
    .map((shop) => ({ shop, uv: local(shop) }))
    .filter(({ uv: [u, v] }) => Math.abs(u) < 9.5 && v < -12 && v > -271);
  for (const [near, far] of [
    [13, 40],
    [44, 76],
    [80, 110.5],
    [114, 142],
    [146, 186],
    [196, 223],
    [225, 241.5],
    [244, 270],
  ]) {
    for (const s of near > 190 ? [1] : [-1, 1]) {
      const house = replace(s * 6, -(near + far) / 2, 'Market');
      wall(s * 6.4, -(near + far) / 2, 5.5, far - near, 4.8);
      const shops = tenants
        .filter(({ uv: [u, v] }) => u * s > 0 && -v >= near && -v <= far)
        .sort((a, b) => b.uv[1] - a.uv[1]);
      const count = Math.max(shops.length, Math.round((far - near) / 4.55));
      const width = (far - near) / count;
      const bays = Array.from({ length: count }, (_, i) => ({ v: -near - (i + 0.5) * width }));
      for (const { shop, uv } of shops) {
        const free = bays.filter((b) => !b.shop);
        const bay = free.sort((a, b) => Math.abs(a.v - uv[1]) - Math.abs(b.v - uv[1]))[0];
        bay.shop = shop;
        Object.assign(shop, {
          front: point(s * 3.63, bay.v),
          normal: (-s * PI) / 2 - yaw,
          span: width,
          building: house.id,
          model: 'nakamise',
        });
      }
      blocks.push({ s, near, far, width, bays });
    }
  }
  for (const v of [-186.46, -195.54]) wall(-8, v, 0.36, 0.36, 6);
  const fence = [
    [197.6, 209],
    [213, 270],
  ];
  for (const [a, b] of fence) wall(-4.9, -(a + b) / 2, 0.32, b - a, 2);
  const lodges = [
    [-22, -279, 20, 10],
    [-25.5, -291, 15, 13],
  ];
  for (const [u, v, w, d] of lodges) {
    replace(u, v, 'Lodge');
    wall(u, v, w, d, 5);
  }
  const pagoda = replace(-58, -327, 'Pagoda');
  pagoda.h = 53;
  replace(-43, -330, 'Cloister');
  wall(-58, -325, 41, 53, 6);
  wall(-88.5, -339, 38, 27, 11);
  const pavilions = [];
  for (const s of [-1, 1])
    for (const v of [-339.5, -360]) {
      const open = v === -360 && s === 1;
      replace(s * 10, v, 'Court');
      pavilions.push({ s, v, open });
      if (open) {
        for (const x of [6, 14]) for (const z of [-5.7, 5.7]) wall(x, v + z, 0.35, 0.35, 4);
        wall(10, v, 3.8, 3, 1.4);
      } else wall(10 * s, v, 8.7, 14, 4);
    }
  wall(0, -358.5, 2.3, 2.3, 1.65);
  replace(0, -401, 'Hall');
  wall(0, -405, 35.8, 32, 14);
  wall(0, -386.4, 4.4, 1, 4);
  // Two flights with a wide landing. The balustrade encloses the raised veranda.
  platform(rect(0, -372, 34, 2), (p) => 0.16 + clamp((-371 - local(p)[1]) / 2, 0, 1) * 0.8);
  platform(rect(0, -374.5, 34, 3), () => 0.96);
  platform(rect(0, -378.6, 21, 5.2), (p) => 0.96 + clamp((-376 - local(p)[1]) / 5.2, 0, 1) * 2.08);
  platform(rect(0, -402.1, 41, 41.8), () => 3.04);
  for (const s of [-1, 1]) {
    for (let j = -4; j <= 4; j++) wall(s * 18.24, -402 + j * 4.44, 0.81, 0.81, 12.8);
    wall(s * 13.75, -378.6, 6.5, 5.2, 3.04);
    wall(s * 5.45, -378.6, 0.1, 5.2, 3.9);
    wall(s * 15.5, -381.3, 10, 0.34, 4);
    wall(s * 20.4, -402, 0.35, 41.8, 4);
    wall(s * 17, -374.5, 0.3, 3, 1.5);
    for (const x of [3.5, 10.4]) wall(s * x, -381.5, 0.85, 0.85, 11);
    wall(s * 14, -369.8, 1.8, 1.8, 3.8);
    wall(s * 18, -372, 2.3, 0.52, 3.8);
  }
  wall(0, -422.9, 41, 0.35, 4);
  return { origin, yaw, point, local, gates, blocks, fence, pavilions, lodges };
})();

// A zone is a visual layer. Road connectivity, shop locations, building
// outlines and the walkable deck of the museum are always available.
Tokyo.regions = (makeKit, scene, architecture) => {
  const zones = [
    { model: 'sensoji', ...Tokyo.asakusa.point(0, -215), range: 640, width: 2048, height: 2048, script: './sensoji.js' },
    {
      model: 'brastel',
      x: -663,
      z: 237,
      range: 470,
      width: 256,
      height: 512,
      script: './brastel.js',
    },
    { model: 'castalia', x: 230, z: 35, range: 470, width: 1024, height: 256, script: './addresses.js' },
    {
      model: 'basudev',
      x: -382,
      z: 898,
      range: 470,
      width: 1024,
      height: 512,
      script: './basudev.js',
      local: './assets/local-midori.js',
      texture: './assets/basudev.webp',
    },
    {
      model: 'doai',
      ...Tokyo.doaiSite.center,
      range: Tokyo.doaiSite.range,
      width: 1024,
      height: 512,
      script: './doai.js',
    },
    {
      model: 'docomo',
      x: Tokyo.docomoSite.x,
      z: Tokyo.docomoSite.z,
      range: Tokyo.docomoSite.range,
      width: 512,
      height: 128,
      script: './docomo.js',
    },
    {
      model: 'kojiro',
      ...Tokyo.stationStreet.kojiro.front,
      range: 240,
      width: 1024,
      height: 512,
      script: './kojiro.js',
    },
    {
      model: 'sobu',
      ...Tokyo.stationStreet.center,
      range: Tokyo.stationStreet.range,
      width: 2048,
      height: 1024,
      script: './sobu.js',
    },
    {
      model: 'noren',
      x: Tokyo.ryogoku.x,
      z: Tokyo.ryogoku.z,
      range: 465,
      width: 2048,
      height: 1024,
      script: './ryogoku.js',
    },
    // The park (radius 434 m) is entirely inside the shopping centre's range.
    { model: 'olinas', x: 1230, z: 300, range: 700, width: 2048, height: 1024, script: './olinas.js' },
  ];
  // Classic scripts work directly from file: as well as through the offline shell.
  function load(url) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timer = setTimeout(() => finish(false), 8000);
      function finish(ok) {
        clearTimeout(timer);
        script.onload = script.onerror = null;
        script.remove();
        if (ok) resolve();
        else reject(new Error('Tokyo Stroll: ' + url));
      }
      script.src = url;
      script.onload = () => finish(true);
      script.onerror = () => finish(false);
      document.head.append(script);
    });
  }
  let dirty = false;
  function request(zone) {
    if (zone.ready || zone.retry) return;
    if (zone.pending) return zone.pending;
    const files = [];
    if (!Tokyo[zone.model]) files.push(load(zone.script));
    if (zone.local && Tokyo.fileTextures && !Tokyo.fileTextures[zone.texture]) files.push(load(zone.local));
    zone.pending = Promise.all(files)
      .then(() => {
        if (!Tokyo[zone.model]) throw new Error(zone.script);
        zone.ready = true;
      })
      .catch((error) => {
        console.warn(error);
        // Reconsider the zone even if the player stopped walking.
        zone.retry = setTimeout(() => {
          zone.retry = null;
          dirty = true;
        }, 10000);
      })
      .finally(() => {
        zone.pending = null;
        dirty = true;
      });
    return zone.pending;
  }
  // A jump waits for nearby scripts, but never for an unrelated prefetch.
  // Completions only invalidate the view. They never navigate the player.
  function prepare(p) {
    const waiting = [];
    for (const zone of zones) {
      const gap = Tokyo.distance(zone, p) - zone.range;
      if (gap > 115) continue;
      const pending = request(zone);
      if (pending && gap < 0) waiting.push(pending);
    }
    // On a slow connection let the player move among the survey models
    // while the detailed layer finishes loading in the background.
    if (waiting.length)
      return Promise.race([Promise.all(waiting), new Promise((resolve) => setTimeout(resolve, 750))]);
  }
  function update(p) {
    dirty = false;
    for (const zone of zones) {
      const gap = Tokyo.distance(zone, p) - zone.range;
      if (gap < 115) request(zone);
      if (gap > 155 && zone.kit) {
        zone.kit.dispose();
        zone.kit = null;
      }
      if (zone.fallback && (zone.ready || gap > 0)) {
        scene.remove(zone.fallback);
        zone.fallback.geometry.dispose();
        zone.fallback = null;
      }
      if (!zone.ready && gap < 0 && !zone.fallback) {
        // Retain surveyed buildings even if a regional download fails.
        const houses = Tokyo.houses.filter((h) => h.model && h.model.startsWith(zone.model));
        zone.fallback = architecture.meshes(houses);
        scene.add(zone.fallback);
      }
      if (zone.ready && !zone.kit && gap < 40) {
        // Street trees and shrubs live in the 84 m cells, not in the kit.
        // Keep their lightweight placement records once across visits.
        const kit = makeKit(zone, zone.registered ? () => {} : undefined);
        Tokyo[zone.model](kit);
        if (zone.model === 'olinas') Tokyo.kinshi(kit, kit.light);
        zone.registered = true;
        zone.kit = kit;
      }
      zone.kit?.show(p);
    }
  }
  return {
    prepare,
    update,
    get dirty() {
      return dirty;
    },
  };
};
