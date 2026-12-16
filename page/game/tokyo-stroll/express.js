// Distances along each directed carriageway and ramp are measured in metres.
// The OSM extracts split the Shuto at the toll roads. Join through tracks
// separately so the ground network underneath stays independent.
Tokyo.express = (() => {
  const { T, Batch, vec, clamp, sin, cos, delta, offset, bearing, distance, lerp, along, highway } = Tokyo;
  const tracks = [],
    roads = [],
    entries = [],
    deckY = 11.56;
  function track(points, props) {
    const segs = [];
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        len = distance(a, b);
      if (len < 0.3) continue;
      segs.push({ a, b, len, angle: bearing(a, b), start: length });
      length += len;
    }
    const value = { id: tracks.length, points, segs, length, ...props };
    tracks.push(value);
    return value;
  }
  function main(name, ids) {
    const points = ids.flatMap((i) => highway[i].points.map((p) => ({ ...p })));
    // The two survey lines converge in Midori. Follow the canal with
    // the return carriageway a full deck width to the south.
    if (name === '7  両国') {
      for (const p of points) if (p.x < -920 && p.x > -1050) p.z += 2;
      points.splice(points.findIndex((p) => p.x === 746), 2,
        { x: 746, z: 1132.5 }, { x: 670, z: 1136 }, { x: 607, z: 1140 });
    }
    // Leave space for both carriageways through the bend at Komagata.
    if (name === '6  両国') points.splice(points.findIndex((p) => p.x === -484.3) + 1, 0,
      { x: -514, z: -191 }, { x: -528, z: -166 });
    if (name === '6  向島') {
      for (const p of points) if (p.x === -524.2) p.x = -529;
      points.splice(points.findIndex((p) => p.x === -562.4) + 1, 0, { x: -538, z: -169 });
    }
    if (name === '6  向島' || name === '6  両国') {
      for (const p of points) {
        if (p.z >= 630 && p.z < 755) p.x -= 4;
        if (name === '6  向島') {
          if (p.z > 944) p.x -= 3;
          if (p.z < -740 && p.z > -1000) p.x -= 2;
          if (p.z > -80 && p.z < 70) p.x -= 0.8;
        }
      }
    }
    const road = track(points, { name, half: 3.95, joins: [] });
    roads.push(road);
    return road;
  }
  const north = main('6  向島', [0, 1, 3, 18, 19]),
    south = main('6  両国', [21, 14, 4, 5, 9, 7, 6]);
  const east = main('7  小松川', [12, 30, 40]),
    west = main('7  両国', [45, 32, 28, 26, 24, 13]);
  const names = {
    駒形: 'Komagata',
    錦糸町: 'Kinshichō',
    両国: 'Ryōgoku',
    向島: 'Mukōjima',
    向島南: 'Mukōjima Minami',
    小松川: 'Komatsugawa',
    緑: 'Midori',
    錦糸町東: 'Kinshichō Higashi',
  };
  function label(name) {
    return document.documentElement.lang === 'ja'
      ? name
      : name.replace(/[^0-9 ]+$/, (key) => names[key] || key);
  }
  function nearest(road, p) {
    let best = Infinity,
      s = 0;
    for (const seg of road.segs) {
      const d = clamp((p.x - seg.a.x) * sin(seg.angle) - (p.z - seg.a.z) * cos(seg.angle), 0, seg.len);
      const gap = distance(p, offset(seg.a, seg.angle, d));
      if (gap < best) {
        best = gap;
        s = seg.start + d;
      }
    }
    return s;
  }
  function sample(r, s, side = 0) {
    const p = along(r, s);
    const angle = bearing(along(r, s - 3), along(r, s + 3));
    const uphill = r.entry ? s : r.length - s;
    let y = deckY;
    if (r.ramp) {
      const rise = r.profile ? r.profile(uphill) : Tokyo.smoothstep(uphill, r.feeder, r.climb);
      y = lerp(r.base, deckY, rise);
      // Keep the painted feeder flush with local streets. Cover raised
      // paving as the lane leaves the kerb, then ease onto the slope.
      if (uphill < r.feeder + 12) {
        const street = Tokyo.terrain.elevation(p) + lerp(0.045, 0.19, Tokyo.smoothstep(uphill, 0, 5));
        y = lerp(street, Math.max(y, street), Tokyo.smoothstep(uphill, r.feeder, r.feeder + 12));
      }
    }
    return { ...offset(p, angle, 0, side), angle, y };
  }
  // Keep the through lanes intact. Each slip road runs parallel outside
  // the left shoulder, then tapers into the near lane. Distances on the
  // main road are measured in its own direction of travel.
  const leftLane = -1.72, rampHalf = 2.48;
  const southExtension = nearest(south, { x: 214.1, z: -1170 });
  function ramp(road, entry, name, coords, join, { extra = false, taper = 40, feeder = 8 } = {}) {
    // Join distances were surveyed from the original clipping lines.
    // Rebase carriageways that gained length at their starting end.
    if (road === south) join += southExtension;
    if (road === north) join += nearest(road, { x: -1121, z: 1170 });
    if (road === east) join += nearest(road, { x: 94, z: 1170 });
    const direction = entry ? -1 : 1;
    const split = join + direction * taper;
    const outside = -road.half - rampHalf;
    const points = coords.map(([x, z]) => ({ x, z }));
    const mouth = points[0];
    for (const d of [14, 6, 0]) points.push(sample(road, split + direction * d, outside - d * d * 0.004));
    const curve = new T.CatmullRomCurve3(points.map((p) => vec(p.x, 0, p.z)));
    const path = curve.getSpacedPoints(Math.ceil(curve.getLength() / 2));
    // Keep the approach spline outside the guard rail even at tight bends.
    for (const p of path.slice(-10)) {
      const s = nearest(road, p);
      const edge = sample(road, s, outside);
      const inward = (p.x - edge.x) * cos(edge.angle) + (p.z - edge.z) * sin(edge.angle);
      if (inward > 0) {
        p.x -= inward * cos(edge.angle);
        p.z -= inward * sin(edge.angle);
      }
    }
    const count = Math.ceil(taper / 2);
    for (let i = 1; i <= count; i++) {
      const t = i / count;
      path.push(sample(road, lerp(split, join, t), lerp(outside, leftLane, Tokyo.smoothstep(t, 0, 1))));
    }
    const r = track(entry ? path : path.reverse(), {
      ramp: true, half: rampHalf, road, join, split, entry, name, extra, mouth, feeder,
      base: Tokyo.terrain.ground(mouth) + 0.19,
    });
    r.seam = r.segs[entry ? r.segs.length - count : count].start;
    r.climb = entry ? r.seam : r.length - r.seam;
    road.joins.push(r);
    if (entry) entries.push(r);
    else if (extra) road.last = r;
    else road.exit = r;
    return r;
  }
  // Points run from the surface feeder towards the elevated shoulder.
  // Komagata
  ramp(south, true, '駒形', [
    [-401, -382.9], [-407, -382], [-440, -301], [-476, -216],
    [-493.8, -182], [-493.7, -173], [-492.5, -165], [-499, -162], [-511, -153],
  ], 1356);
  ramp(north, false, '駒形', [
    [-376, -477], [-387, -458], [-407, -432], [-427, -394], [-465, -312], [-499, -243],
  ], 1480);
  // Kinshicho
  ramp(east, false, '錦糸町', [
    [1192, 1074], [1192, 1082], [1182, 1090], [1109, 1097], [970, 1107],
  ], 772, { feeder: 12 });
  ramp(east, true, '錦糸町', [
    [1208, 1072], [1209, 1080], [1214, 1087], [1231, 1090],
  ], 1228, { feeder: 12 });
  ramp(west, false, '錦糸町', [
    [1330.3, 1045], [1331, 1056], [1327, 1065], [1319, 1069], [1271, 1072],
    [1260, 1076], [1256, 1087], [1250, 1095],
    [1231, 1098], [1221, 1104], [1223, 1114], [1233, 1118], [1241, 1118], [1261, 1116.8], [1268, 1114],
  ], 217, { taper: 28, feeder: 113 });
  ramp(west, true, '錦糸町', [
    [1195.5, 1122.5], [1193, 1117.5], [1185, 1116], [1110, 1121], [960, 1131],
  ], 658);
  // Ryogoku: pass below both decks at street level and climb on
  // the river side. The southbound exit stays on the city side.
  ramp(north, true, '両国', [
    [-987.1, 797], [-982.7, 784], [-988, 777], [-1003, 770.5], [-1014, 756],
    [-1026, 745], [-1026, 733], [-1006, 705], [-977, 670],
  ], 640, { extra: true, feeder: 52 });
  ramp(south, false, '両国', [
    [-974, 761], [-989, 756], [-997, 747], [-989, 724], [-976, 707], [-949, 673],
  ], 2154, { extra: true, taper: 28, feeder: 23 });
  // Mukojima
  const mukojima = ramp(south, true, '向島', [
    [131, -1086], [123, -1067], [111, -1052], [84, -1021], [61, -993], [35, -964], [24, -961], [-52, -903], [-76, -900],
  ], 458, { extra: true, feeder: 16 });
  mukojima.profile = (s) => Tokyo.smoothstep(s, 0, 255);
  ramp(north, false, '向島', [
    [24, -927.1], [29, -948], [20, -953], [7, -952], [-9, -954], [-43, -960],
    [-83, -938], [-127, -893],
  ], 2220, { extra: true, feeder: 35 });
  // Midori. The exit crosses beneath Route 7 after descending.
  ramp(east, true, '緑', [
    [546.3, 1070], [547, 1086], [549, 1099], [558, 1103], [593, 1103], [600, 1112],
  ], 570, { extra: true, taper: 31, feeder: 24 });
  const midori = ramp(west, false, '緑', [
    [365, 1120], [385, 1119], [399, 1121], [405, 1134], [413, 1156], [432, 1164],
  ], 948, { extra: true, feeder: 31 });
  midori.profile = (s) => Tokyo.smoothstep(s, 40, midori.climb);
  ramp(east, false, '錦糸町東', [
    [1416.7, 1029], [1417.2, 1042], [1413.6, 1056], [1404, 1070], [1399, 1079], [1389, 1081.2],
  ], 1238, { extra: true, taper: 30, feeder: 26 });
  ramp(west, true, '錦糸町東', [
    [1476, 1052], [1455, 1053], [1434, 1056], [1417, 1066], [1409, 1095], [1397, 1104],
  ], 208, { extra: true, taper: 32, feeder: 55 });
  const canal = ramp(south, true, '向島南', [
    [16, -929.6], [19, -942], [15, -946], [-5, -946], [-38, -942],
    [-62, -930], [-76, -908], [-94, -884], [-115, -859], [-144, -826],
  ], 584, { extra: true, feeder: 17 });
  canal.profile = (s) => 0.21 * Tokyo.smoothstep(s, 0, 130) + 0.79 * Tokyo.smoothstep(s, 178, canal.climb);
  // Index the ramp footprint once. Clearance is relative to the street
  // below, which itself rises on the approaches to the canal bridges.
  const ramps = new Tokyo.Grid(12);
  const decks = new Tokyo.Grid(12);
  for (const r of tracks) {
    for (const seg of r.segs) {
      const bounds = Tokyo.bounds([seg.a, seg.b]);
      let underside = deckY - 1.08;
      if (r.ramp) {
        const p = sample(r, seg.start + seg.len / 2);
        const clearance = p.y - Tokyo.terrain.ground(p) - 0.65;
        ramps.add({ r, seg, clearance }, bounds, 5);
        // A crown may reach the downhill end of this sloping section.
        underside = sample(r, r.entry ? seg.start : seg.start + seg.len).y - 0.65;
      }
      // Include the widest crowns beyond both guard rails in the lookup.
      decks.add({ seg, half: r.half, underside }, bounds, r.half + 5);
    }
  }
  function intersectsDeck(p, radius, top) {
    return decks.at(p).some(
      ({ seg, half, underside }) =>
        top >= underside && Tokyo.segmentDistance(p, seg.a, seg.b) <= half + radius,
    );
  }
  function underRamp(p, height = 2.5, radius = 3.25) {
    return ramps.at(p).some(({ seg, clearance }) =>
      clearance < height && Tokyo.segmentDistance(p, seg.a, seg.b) < radius
    );
  }
  // Project onto the low, uphill lane. Also catch a driver who saved
  // inside a ramp on the old street level, without rewinding to its gate.
  function enter(q, angle, bike) {
    let best = 1.65, lane;
    for (const { r, seg, clearance } of ramps.at(q)) {
      if (!r.entry || clearance > 2 || cos(angle - seg.angle) < 0.8) continue;
      // A feeder can run under another deck or beside an ordinary road.
      // Engage only at its mouth, except for legacy saves on the canal ramp.
      if (seg.start > 6 && r !== canal) continue;
      const d = (q.x - seg.a.x) * sin(seg.angle) - (q.z - seg.a.z) * cos(seg.angle);
      if (d < 0 && !seg.start) continue;
      const gap = Tokyo.segmentDistance(q, seg.a, seg.b);
      if (gap >= best) continue;
      const s = seg.start + clamp(d, 0, seg.len);
      const center = sample(r, s);
      const side = (q.x - center.x) * cos(center.angle) + (q.z - center.z) * sin(center.angle);
      const limit = r.half - (bike ? 0.52 : 1.1);
      lane = pose(r, s, clamp(side, -limit, limit));
      best = gap;
    }
    if (lane) Object.assign(q, lane);
    return lane?.angle ?? angle;
  }
  const nextExit = (road, s) => (road.exit && s < road.exit.join ? road.exit : road.last);
  function pose(track, s = 0, side = 0, take = false) {
    const { x, z, angle, y } = sample(track, s, side);
    return { x, z, angle, upper: false, express: { id: track.id, s, side, take, y } };
  }
  function restore(data, position) {
    if (!Number.isInteger(data?.id)) return;
    const r = tracks[data.id];
    if (
      !r ||
      !Number.isFinite(data.s) ||
      !Number.isFinite(data.side) ||
      data.s < 0 ||
      Math.abs(data.side) > r.half
    )
      return;
    const at = (s) => pose(r, s, data.side, !!data.take);
    if (data.s <= r.length) {
      const q = at(data.s);
      if (!position || distance(position, q) <= 0.5) return q;
    }
    // Links from before the lateral lanes used different stationing.
    // Project onto the same directed track, never onto the opposite deck.
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return;
    const oldLengths = [2755, 2757, 1440, 1304, 346, 334, 350, 149, 161, 694, 170, 266, 341, 284, 236, 142, 80, 113, 288];
    // The Asakusa extension moved the origin of the southbound track.
    if (r === south && data.s + southExtension <= r.length) {
      const previous = at(data.s + southExtension);
      if (distance(position, previous) <= 1) return previous;
    }
    if (data.s > oldLengths[r.id]) return;
    const nearby = at(nearest(r, position));
    if (distance(position, nearby) <= 12) return nearby;
    // Rerouted ramps may have moved by a whole block.
    if (r.ramp && distance(position, nearby) < 150) return at(r.length * data.s / oldLengths[r.id]);
  }
  function gate(p) {
    return entries.find((r) => distance(p, r.mouth) < 5.5 && cos(p.angle - r.segs[0].angle) > 0.2);
  }
  function exitFor(e) {
    const r = tracks[e.id];
    if (!r.ramp) {
      // Do not offer a last-instant cut across the passing lane.
      const approach = e.take ? 0 : 6 * Math.abs(e.side - leftLane);
      return nextExit(r, e.s + approach);
    }
    return r.entry ? nextExit(r.road, r.join) : r;
  }
  function toggle(p) {
    const e = p.express;
    if (!e) return;
    const exit = exitFor(e);
    if (exit.extra || tracks[e.id] === exit) return;
    e.take = !e.take;
  }
  function itinerary(e) {
    const r = tracks[e.id];
    const road = r.road || r;
    const exit = exitFor(e);
    const off = exit.extra || e.take || exit === r ? exit : road.last;
    const legs = [];
    if (r.entry) legs.push([r, e.s, r.length]);
    if (r !== off) legs.push([road, r.entry ? r.join : e.s, off.join]);
    legs.push([off, r === off ? e.s : 0, off.length]);
    const points = [];
    let length = 0;
    for (const [track, a, b] of legs) {
      for (let s = a; s < b; s += 10) points.push(sample(track, s, track.ramp ? 0 : leftLane));
      length += b - a;
    }
    const end = sample(off, off.length);
    points.push(end);
    return { points, end, length, aim: points[1] || end, off };
  }
  // The player steers between lanes. Follow the changing tangent through
  // curves and constrain lateral travel to the inside of the guard rails.
  function move(p, q, angle, dt, lane) {
    const e = p.express;
    if (!p.speed && !p.car.impact) {
      q.express = e;
      q.upper = false;
      return p.angle;
    }
    let r = tracks[e.id];
    const start = sample(r, e.s);
    const dx = q.x - p.x,
      dz = q.z - p.z;
    let s = e.s + dx * sin(start.angle) - dz * cos(start.angle);
    if (r.entry && s < 0) {
      q.express = null;
      return angle;
    }
    s = Math.max(0, s);
    let side = e.side + dx * cos(start.angle) + dz * sin(start.angle);
    const from = r.entry ? r.join : e.s;
    let take = e.take;
    if (r.entry && s >= r.length) {
      side += leftLane;
      s = r.join + s - r.length;
      r = r.road;
    }
    if (!r.ramp) {
      const exit = take && r.exit && from < r.exit.join ? r.exit : r.last;
      // Move into the shoulder lane before peeling off. Keep the
      // lateral offset continuous when changing coordinate systems.
      const remaining = exit.join - s;
      if (remaining < 60 && s > from) {
        const blend = clamp((s - from) / Math.max(0.01, exit.join - from), 0, 1);
        side = lerp(side, leftLane, 1 - (1 - blend) ** 2);
      }
      if (s >= exit.join) {
        side -= leftLane;
        s -= exit.join;
        r = exit;
        take = false;
      }
    }
    const end = !r.entry && r.ramp && s >= r.length;
    const auto = Tokyo.isTesla(p.car) && p.car.auto;
    const margin = r.half - (p.car.type === 'scooter' ? 0.52 : 1.1);
    if (r.ramp) side *= Math.exp(-dt * 3);
    else if (auto && lane == null) side = lerp(side, leftLane, 1 - Math.exp(-dt * 3));
    let yaw = clamp(delta(start.angle, angle), -0.45, 0.45) * Math.exp(-dt * (r.ramp ? 6 : 3));
    if (auto && lane != null && !r.ramp) {
      // Steer into the passing lane. The heading carries through to the
      // next tyre step, so the car cannot slide sideways at a standstill.
      const target = clamp(Math.atan2(2.6 * (lane - side), Math.max(1, p.speed)), -0.26, 0.26);
      const rate = dt * Math.min(0.8, 10 / Math.max(1, p.speed));
      const heading = delta(start.angle, angle);
      yaw = heading + clamp(target - heading, -rate, rate);
    }
    if (Math.abs(side) > margin) {
      side = clamp(side, -margin, margin);
      yaw = 0;
    }
    // Recover the lane progressively if an impact left the car sideways.
    const skew = delta(start.angle, angle);
    if (Math.abs(skew) > 0.45) yaw = skew * Math.exp(-dt * 4);
    const next = pose(r, Math.min(s, r.length), side, take);
    if (end) {
      next.express = null;
      yaw = 0;
    }
    Object.assign(q, next);
    return next.angle + yaw;
  }
  function build(scene, light) {
    const batch = new Batch();
    const signs = new T.Group();
    signs.name = 'Shuto Expressway';
    function board(r, s, label, direction) {
      const p = sample(r, s);
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 144;
      const g = c.getContext('2d');
      g.fillStyle = '#087253';
      g.fillRect(0, 0, 512, 144);
      g.lineWidth = 5;
      g.strokeStyle = '#f9fff7';
      g.strokeRect(6, 6, 500, 132);
      g.fillStyle = 'white';
      g.font = 'bold 54px sans-serif';
      g.textAlign = 'center';
      g.fillText(label, 256, 66, 462);
      g.font = 'bold 34px sans-serif';
      g.fillText(direction, 256, 115);
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      const mesh = new T.Mesh(
        new T.PlaneGeometry(4.5, 1.27),
        new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x666666 }),
      );
      mesh.rotation.y = -p.angle;
      mesh.position.set(p.x, p.y + 5.3, p.z);
      signs.add(mesh);
      const a = offset(p, p.angle, 0, -r.half + 0.16);
      batch.box(a.x, p.y + 2.72, a.z, 0.13, 5.44, 0.13, 0x929e9f);
      const b = offset(a, p.angle, 0.12, r.half);
      batch.box(b.x, p.y + 5.28, b.z, r.half * 2, 0.11, 0.12, 0x939c9c, -p.angle);
    }
    for (const r of tracks) {
      // Only the independent part of the ramp needs a mesh. At the
      // gore the decks meet edge to edge. Render the merge once as a
      // widening of the main road so no rail or solid line crosses it.
      const start = r.ramp && !r.entry ? r.seam : 0;
      const finish = r.entry ? r.seam : r.length;
      const count = Math.ceil((finish - start) / (r.ramp ? 2 : 4));
      const cuts = Array.from({ length: count + 1 }, (_, i) => lerp(start, finish, i / count));
      if (!r.ramp) {
        for (const j of r.joins) cuts.push(j.join, j.split);
        cuts.sort((a, b) => a - b);
      }
      const at = (s, u, h = 0) => {
        // Share the exact cross-section at the end of the divider.
        const p = r.ramp && Math.abs(s - r.seam) < 0.001
          ? sample(r.road, r.split, u - r.road.half - r.half)
          : sample(r, s, u);
        return vec(p.x, p.y + h, p.z);
      };
      const width = (s, j) => {
        if (!j) return 0;
        const t = clamp((s - j.join) / (j.split - j.join), 0, 1);
        return 2 * rampHalf * Tokyo.smoothstep(t, 0, 0.84);
      };
      for (let i = 0; i < cuts.length - 1; i++) {
        const a = cuts[i], b = cuts[i + 1], mid = (a + b) / 2;
        if (b - a < 0.001) continue;
        const w = r.half;
        const junction = r.joins?.find((j) => (mid - j.join) * (mid - j.split) < 0);
        const strip = (u, v, h, k, tint, shift = 0) =>
          batch.quad(at(a, u, h), at(a, v, k), at(b, v + shift, k), at(b, u + shift, h), tint);
        const color = r.ramp ? 0x696f70 : 0x65696c;
        strip(-w, w, 0, 0, color);
        if (!r.ramp && i % 2 === 0) strip(-0.075, 0.075, 0.027, 0.027, 0xf4f3de);
        if (r.ramp) strip(w, -w, -0.65, -0.65, 0x747e83);
        if (junction) {
          const outerA = -w - width(a, junction), outerB = -w - width(b, junction);
          for (const h of [0, -0.65])
            batch.quad(at(a, outerA, h), at(a, -w, h), at(b, -w, h), at(b, outerB, h), color);
          if (i % 2 === 0 && width(mid, junction) > 1.4)
            strip(-w - 0.12, -w + 0.12, 0.029, 0.029, 0xf9f6dc);
        }
        for (const side of [-1, 1]) {
          const x = side > 0 ? w : -w - width(a, junction);
          const shift = side > 0 ? 0 : width(a, junction) - width(b, junction);
          const edge = (u, v, h, k, color) => strip(x - side * u, x - side * v, h, k, color, shift);
          edge(0, 0, 0, -0.65, 0x97a0a1);
          // Leave the painted feeder open where it fans into the local lane.
          const mouth = r.ramp && (r.entry ? mid : r.length - mid) < r.feeder;
          if (mouth && i % 2) continue;
          edge(0.44, 0.32, 0.024, 0.024, 0xf5f0d8);
          if (mouth) continue;
          edge(0, 0, 0, 0.94, 0xaab4b7);
          edge(0, 0.23, 0.94, 0.94, 0xd6d7ce);
          edge(0.23, 0.23, 0.94, 0, 0x8b959b);
          if (i % 2 === 0) edge(0.24, 0.24, 0.74, 0.68, 0xf1be48);
        }
        if (r.ramp && i % 15 === 7) {
          const p = sample(r, a);
          const crosses = ramps.at(p).some(({ r: other, seg }) =>
            other !== r && Tokyo.segmentDistance(p, seg.a, seg.b) < other.half + 1
          );
          if (p.y > 4 && !crosses && Tokyo.floor(p) && !Tokyo.blocked(p) && !Tokyo.promenade.near(p))
            batch.box(p.x, p.y / 2 - 0.35, p.z, 0.85, p.y - 0.6, 1, 0x959c98, -p.angle);
        }
      }
      if (r.ramp) {
        // Painted arrows follow the actual bend of the acceleration or
        // deceleration lane, including its direction of travel.
        const center = lerp(r.entry ? r.length : 0, r.seam, 0.75);
        const mark = (d, u) => at(center + d, u, 0.04);
        const paint = 0xf6f4df;
        batch.quad(mark(-2.8, -0.17), mark(-2.8, 0.17), mark(0.5, 0.17), mark(0.5, -0.17), paint);
        batch.quad(mark(0.5, -0.84), mark(0.5, 0.84), mark(2.5, 0.04), mark(2.5, -0.04), paint);
      }
      if (r.entry) board(r, Math.max(8, r.feeder), r.road.name + ' 入口', 'SHUTO EXPWY  ↑');
      if (r.ramp && !r.entry) {
        // Face the street with a red no-entry disc on each guard rail.
        for (const side of [-1, 1]) {
          const p = sample(r, r.length - 1, side * (r.half - 0.14));
          batch.box(p.x, p.y + 1.65, p.z, 0.08, 1.55, 0.08, 0xd5d6cd);
          const at = (d) => {
            const q = offset(p, p.angle, d);
            return vec(q.x, p.y + 2.4, q.z);
          };
          batch.rod(at(-0.08), at(0.04), 0.45, 0xa5a9aa, 24);
          batch.rod(at(0.04), at(0.07), 0.43, 0xe32424, 24);
          const stripe = at(0.08);
          batch.box(stripe.x, stripe.y, stripe.z, 0.63, 0.16, 0.025, 0xffffff, -p.angle);
        }
        board(r.road, Math.max(1, r.join - 65), r.name + ' 出口', 'EXIT  ↖');
      }
    }
    const mesh = batch.mesh(light.snowpack.groundDetails);
    mesh.name = 'Express lanes';
    signs.add(mesh);
    scene.add(signs);
  }
  return {
    roads,
    leftLane,
    tracks,
    label,
    entries,
    underRamp,
    intersectsDeck,
    enter,
    pose,
    sample,
    nearest,
    restore,
    gate,
    exitFor,
    toggle,
    itinerary,
    move,
    build,
  };
})();
