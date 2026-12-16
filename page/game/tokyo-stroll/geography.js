// All gameplay uses metres, +X east, +Z south. A bearing of zero faces north.
const Tokyo = (() => {
  const T = THREE,
    { vec, random, Batch } = Serra;
  const { clamp, lerp, smoothstep } = T.MathUtils;
  const { sin, cos, PI, hypot } = Math;
  const tower = { x: 787.5, z: -784.4 };
  // Inverse of the locally scaled Web Mercator projection in scripts/build_tokyo.py.
  function coordinates({ x, z }) {
    const origin = 35.703 * PI / 180;
    const scale = 40075016 * cos(origin) / (2 * PI);
    const north = Math.asinh(Math.tan(origin)) - z / scale;
    return {
      lat: Math.atan(Math.sinh(north)) * 180 / PI,
      lon: 139.802 + x / scale * 180 / PI,
    };
  }
  const distance = (a, b) => hypot(b.x - a.x, b.z - a.z);
  const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
  const delta = (a, b) => Math.atan2(sin(b - a), cos(b - a));
  function offset(p, angle, forward, side = 0) {
    return {
      x: p.x + sin(angle) * forward + cos(angle) * side,
      z: p.z - cos(angle) * forward + sin(angle) * side,
    };
  }
  const decode = (r) => {
    const result = [];
    for (let j = 0; j < r.length; j += 2) result.push({ x: r[j] / 10, z: r[j + 1] / 10 });
    return result;
  };
  const west = district.west + 42,
    north = district.north + 42,
    south = district.south - 42,
    east = district.east - 42;
  function inBounds(p, margin = 0) {
    return p.x >= west + margin && p.x <= east - margin && p.z >= north + margin && p.z <= south - margin;
  }
  function bounds(poly) {
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity;
    for (const { x, z } of poly) {
      left = Math.min(x, left);
      right = Math.max(x, right);
      top = Math.min(z, top);
      bottom = Math.max(z, bottom);
    }
    return { left, right, top, bottom, x: (left + right) / 2, z: (top + bottom) / 2 };
  }
  function inside(p, ring) {
    let yes = false;
    for (let j = ring.length - 1, i = 0; i < ring.length; j = i++) {
      const a = ring[i],
        b = ring[j];
      if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) yes = !yes;
    }
    return yes;
  }
  function segmentDistance(p, a, b) {
    const u = b.x - a.x,
      v = b.z - a.z;
    const t = clamp(((p.x - a.x) * u + (p.z - a.z) * v) / (u * u + v * v || 1), 0, 1);
    return hypot(a.x + t * u - p.x, a.z + t * v - p.z);
  }
  class Grid {
    buckets = new Map();
    constructor(size) {
      this.size = size;
    }
    add(item, box, padding = 0) {
      const cell = (v) => Math.floor(v / this.size);
      for (let i = cell(box.left - padding); i <= cell(box.right + padding); i++)
        for (let j = cell(box.top - padding); j <= cell(box.bottom + padding); j++) {
          const key = i * 10000 + j;
          if (!this.buckets.has(key)) this.buckets.set(key, []);
          this.buckets.get(key).push(item);
        }
    }
    at(p) {
      return this.buckets.get(Math.floor(p.x / this.size) * 10000 + Math.floor(p.z / this.size)) || [];
    }
  }
  const platforms = new Grid(24),
    walls = new Grid(18),
    curbs = new Grid(18),
    roads = new Grid(32);
  // Street furniture is built as cells enter view. Keep each collision
  // circle once, independently of how many times the mesh is rebuilt.
  const props = new Grid(4);
  function obstacle({ x, z }, radius) {
    if (props.at({ x, z }).some((o) => o.x === x && o.z === z)) return;
    props.add({ x, z, radius }, { left: x, right: x, top: z, bottom: z }, radius + 1);
  }
  function walkable(p, radius = 0.26) {
    return !blocked(p, radius) && !props.at(p).some((o) => distance(o, p) < o.radius + radius);
  }
  function area(rings) {
    const [ring, ...holes] = rings.map(decode);
    return { ...bounds(ring), ring, holes };
  }
  const sidewalks = district.sidewalks.map(area);
  const blocks = district.blocks.map(area),
    parks = district.parks.map(area),
    water = district.water.map(area);
  blocks.forEach((b) => curbs.add(b, b));
  water.forEach((b) => walls.add(b, b, 2));
  const houses = district.buildings.map(([height, coords, surveyed, use, address, model], id) => {
    // Set the north facade of the unlabelled canal-side block back
    // behind the westbound Shuto shoulder in Midori.
    if (coords[0] === 6645 && coords[1] === 11333)
      coords = [6652, 11418, 6787, 11407, ...coords.slice(4)];
    // Keep the rooflines of the narrow service blocks clear of the decks.
    if (coords[0] === 12493 && coords[1] === 11105)
      coords = [...coords.slice(0, 4), 12598, 11136, 12496, 11144];
    if (coords[0] === 13790 && coords[1] === 10638)
      coords = [...coords.slice(0, 4), 13965, 10767, 13796, 10775];
    if (coords[0] === 14388 && coords[1] === 10695)
      coords = [...coords.slice(0, 4), 14496, 10787, 14394, 10793];
    if (coords[0] === -5000 && coords[1] === -1666)
      coords = [...coords.slice(0, -2), -4972, -1758];
    // The survey traces the deck. The shops below its south edge are
    // recessed behind the pier line, facing the station shopping street.
    if (model === 'station') coords = [...coords.slice(0, 6), -6770, 8192, -8807, 8009, ...coords.slice(10)];
    // The west concourse spans both shops and the public passage. Keep
    // the overhead deck for drones, with separate walls at walking height.
    if (coords[0] === -9015 && coords[1] === 7876) {
      model = 'norenPassage';
      height = 6.62;
      coords = [-9053, 7823, -8854, 7841, -8792, 7847, -8807, 8009, -8868, 8004, -8980, 7994, -9065, 7954];
    }
    const shape = area([coords]);
    // The tower and East Tower rise separately from the retail podium.
    if (model === 'solamachi') {
      height = 20;
      surveyed = 5;
    }
    if (model === 'station') {
      height = 6.1;
      surveyed = 2;
    }
    // Only unsurveyed OSM outlines have a placeholder of five metres.
    const fallback = !surveyed && height === 5;
    const floors =
      surveyed || (fallback ? 2 + Math.floor(random(id + 71)() * 3) : Math.max(1, Math.round(height / 3.14)));
    const house = { ...shape, id, h: fallback ? floors * 3.12 + 0.55 : height, floors, use, address, model };
    // The museum's survey polygon describes the roof. Its walkable deck,
    // stairways and load-bearing cores supply their own ground geometry.
    if (model !== 'museum' && model !== 'museumPlaza' && !model?.startsWith('sumo')) walls.add(house, house, 2);
    return house;
  });
  const arena = { x: -769, z: 675.5 };
  const stores = district.stores.map(([x, z, category, name, en, k, j, u, span]) => {
    const store = { x: x / 10, z: z / 10, category, name, en };
    const house = houses[k];
    if (house && name !== 'バスデブ') {
      const a = house.ring[j],
        b = house.ring[(j + 1) % house.ring.length];
      const normal = Math.atan2(b.z - a.z, b.x - a.x);
      const front = offset({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, normal, 0, u / 10);
      Object.assign(store, { front, normal, span: span / 10, address: house.address, building: k });
      (house.tenants ??= new Set()).add(j);
    }
    return store;
  });
  // Some dining POIs are counters, coffee shops or buildings, not restaurants.
  for (const i of district.restaurants) {
    const s = stores[i];
    s.restaurant =
      s.category === 'dining' &&
      !/本社ビル|珈琲|喫茶|カフェ|coffee|caf[eé]|muffin|抹茶専門|甘味処|ドーナツ|苺座|churros|おいもやさん|魔法学園/i.test(
        s.name,
      );
  }
  // The directory position is inside the plot. The glass sits on a different
  // edge from the tower, or even a different building within the same complex.
  for (const [model, name, en, number, x, z, normal, span] of [
    ['basudev', 'バスデブ', 'BasuDev', '18-3', -382.96, 897.84, -1.495, 6.21],
    ['olinas', 'オリナス錦糸町', 'Olinas Kinshicho', '1-2', 1219.66, 309.41, PI + 0.253, 17.5],
    ['brastel', 'ブラステル', 'Brastel', '6-2', -672.4, 231.95, 0.457 - PI / 2, 11.9],
  ]) {
    const house = houses.find((h) => h.model === model);
    let entry = stores.find((s) => s.name === name);
    if (!entry) {
      entry = { name, x: house.x, z: house.z, category: 'service' };
      stores.push(entry);
    }
    Object.assign(entry, {
      model,
      en,
      number,
      front: { x, z },
      normal,
      span,
      address: house.address,
      building: house.id,
    });
  }
  const neighbourhoods = district.neighbourhoods.map(([x, z, name, en]) => ({
    x: x / 10,
    z: z / 10,
    name,
    en,
  }));
  for (const [i, number, open, close, branch] of district.branches)
    Object.assign(stores[i], { number, open, close, branch, en: stores[i].en || 'My Basket' });
  // Additional branch listings near the station and on Tower View-dori.
  // Match by name and coordinates to distinguish branches of the same chain.
  for (const [name, x, z, number, open, close] of [
    ['セブン-イレブン', 863, 248, '11-9'],
    ['サバイチャイ', 891, 235, '8-3'],
    ['BAKERY1960', 232, -137, '22-9'],
    ['丸亀製麺', -841, 806, '3-13'],
    ['松屋', -764, 809, '3-8'],
    ['ファミリーマート', -835, 821, '21-5'],
    ['セブン-イレブン', -862, 770, '3-20'],
    ['東京ソラマチ', 899, -806, '1-2'],
    // map.mcdonalds.co.jp/mcdonalds/map/13746
    ['マクドナルド', -941, 804, '13-6', 6.5, 22.5],
    // stores.yoshinoya.com/yoshinoya/spot/detail?code=ysn_061500
    ['吉野家', -687, 834, '25-6', 0, 24],
    // crew.lawson.co.jp/jobfind-multilanguage/en/job/All/11425
    ['ローソン', -740, 858, '26-11'],
  ]) {
    const store = stores.find((s) => s.name === name && distance(s, { x, z }) < 1);
    if (store) Object.assign(store, { number, open, close });
  }
  // Use the town and chome on the building when known. For someone on
  // the street use an adjacent building, then the closest OSM area label.
  function neighbourhood(p) {
    if (neighbourhoods[p.address]) return neighbourhoods[p.address];
    let best = 18,
      area;
    for (const house of walls.at(p)) {
      if (!neighbourhoods[house.address]) continue;
      if (contains(house, p)) return neighbourhoods[house.address];
      const ring = house.ring;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const d = segmentDistance(p, ring[j], ring[i]);
        if (d < best) {
          best = d;
          area = neighbourhoods[house.address];
        }
      }
    }
    if (area) return area;
    best = Infinity;
    for (const q of neighbourhoods) {
      const d = distance(p, q);
      if (d < best) {
        best = d;
        area = q;
      }
    }
    return area;
  }
  const namedStreets = new Grid(30);
  district.streetNames.forEach(([name, lines], i) => {
    for (const line of lines) {
      const points = decode(line);
      for (let k = 1; k < points.length; k++) {
        const a = points[k - 1],
          b = points[k];
        namedStreets.add({ a, b, id: i, name }, bounds([a, b]), 20);
      }
    }
  });
  function street(p) {
    let closest,
      best = 18;
    for (const s of namedStreets.at(p)) {
      const d = segmentDistance(p, s.a, s.b);
      if (d < best) {
        best = d;
        closest = s;
      }
    }
    return closest;
  }
  const contains = (b, p, ring = b.ring) =>
    p.x >= b.left &&
    p.x <= b.right &&
    p.z >= b.top &&
    p.z <= b.bottom &&
    inside(p, ring) &&
    !b.holes.some((h) => inside(p, h));
  function floor(p) {
    for (const surface of platforms.at(p)) if (inside(p, surface.ring)) return surface.height(p);
    return curbs.at(p).some((b) => contains(b, p)) ? 0.125 : 0;
  }
  function platform(ring, height) {
    platforms.add({ ring, height }, bounds(ring));
  }
  // Register the footprint of a modelled wall or kerb in the same spatial
  // index used by walking, parking, camera obstruction and map arrivals.
  function footprint(ring, h) {
    const shape = { ...bounds(ring), ring, holes: [], h };
    if (h > 0.15) walls.add(shape, shape, 2);
    else curbs.add(shape, shape);
  }
  function obscured(p, shop) {
    return walls
      .at(p)
      .some(
        (b) =>
          b.id !== shop.building &&
          b.h &&
          contains(b, p, p.y < 4 ? b.groundRing || b.ring : b.ring) &&
          Tokyo.terrain.staticHeight(p, b.roofAt?.(p) ?? b.h) > p.y,
      );
  }
  // The drone can clear a roof or cross water, even where walking is blocked.
  function roof(p) {
    let y = Tokyo.terrain.ground(p, true);
    for (const b of walls.at(p))
      if (b.h && contains(b, p)) y = Math.max(y, Tokyo.terrain.staticHeight(p, b.roofAt?.(p) ?? b.h));
    const r = distance(p, tower);
    if (r < 33) y = Math.max(y, r < 6 ? 634 : r < 11 ? 501 : r < 23 ? 457 : 350);
    return y;
  }
  function blocked(p, radius = 0.26) {
    if (!inBounds(p)) return true;
    for (const b of walls.at(p)) {
      if (p.x < b.left - radius || p.x > b.right + radius || p.z < b.top - radius || p.z > b.bottom + radius)
        continue;
      const ring = b.groundRing || b.ring;
      if (contains(b, p, ring)) return true;
      if (!radius) continue;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
        if (segmentDistance(p, ring[i], ring[j]) < radius) return true;
    }
    return false;
  }
  // Centre the westbound lane between the surveyed kerbs at Ryogoku.
  // Keep the navigation nodes and the side-street endpoints coincident.
  function roadNode(p) {
    if (p.x >= -879 && p.x <= -654.5) {
      const z = 807.8 + (p.x + 879) * 0.089;
      if (Math.abs(p.z - z) < 1.1) return { x: p.x, z };
    }
    return p;
  }
  function path(coords, w = 0, one = 0) {
    const points = w ? decode(coords).map(roadNode) : decode(coords),
      segs = [];
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        len = distance(a, b);
      if (!len) continue;
      const seg = { a, b, len, w, one, angle: bearing(a, b), start: length };
      segs.push(seg);
      length += len;
      if (w) roads.add(seg, bounds([a, b]), 12);
    }
    return { points, segs, length, w, one };
  }
  const routes = district.roads.map(([w, o, r]) => {
    const stationStreet = o && r[0] === -6487 && r[1] === 8407;
    return path(r, stationStreet ? 5.8 : w, o);
  });
  const paths = district.walks.map((p) => path(p));
  const rails = district.tracks.map((p) => path(p));
  const highway = district.highway.map((p) => path(p));
  function along(route, s, side = 0) {
    let seg = route.segs[0];
    for (const next of route.segs) {
      if (next.start > s) break;
      seg = next;
    }
    const { a, angle, start } = seg;
    return { ...offset(a, angle, s - start, side), angle };
  }
  function nearest(p, upper) {
    let best,
      d = Infinity;
    for (const r of roads.at(p)) {
      if (upper != null && Tokyo.bridge.near(p) && Tokyo.bridge.elevated(p, r.angle) !== upper) continue;
      const dist = segmentDistance(p, r.a, r.b) - r.w / 2;
      if (dist < d) {
        best = r;
        d = dist;
      }
    }
    return { road: best, d };
  }
  return {
    T,
    vec,
    random,
    Batch,
    clamp,
    lerp,
    smoothstep,
    sin,
    cos,
    PI,
    hypot,
    tower,
    coordinates,
    arena,
    distance,
    bearing,
    delta,
    offset,
    west,
    north,
    south,
    east,
    inBounds,
    bounds,
    inside,
    segmentDistance,
    Grid,
    blocks,
    sidewalks,
    parks,
    water,
    houses,
    stores,
    neighbourhood,
    street,
    routes,
    roadNode,
    paths,
    path,
    rails,
    highway,
    roads,
    along,
    floor,
    platform,
    footprint,
    roof,
    obscured,
    blocked,
    nearest,
    obstacle,
    walkable,
  };
})();
