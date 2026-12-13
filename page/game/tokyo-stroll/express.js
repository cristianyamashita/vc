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
    const points = ids.flatMap((i) => highway[i].points);
    // Keep the two decks clear of the buildings south of Midori.
    if (ids[0] === 37)
      points.splice(points.findIndex((p) => p.x === 709.1) + 1, 0, { x: 680, z: 1127.5 }, { x: 665, z: 1129 });
    const road = track(points, { name, half: 4.08, joins: [] });
    roads.push(road);
    return road;
  }
  const north = main('6  向島', [1, 0, 8, 9]),
    south = main('6  両国', [11, 4, 2, 3]);
  const east = main('7  小松川', [13, 22, 32]),
    west = main('7  両国', [37, 24, 20, 18, 16, 14]);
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
    const rise = r.profile ? r.profile(uphill) : Tokyo.smoothstep(uphill, 0, r.length * 0.86);
    const y = r.ramp ? lerp(r.base, deckY, rise) : deckY;
    return { ...offset(p, angle, 0, side), angle, y };
  }
  // Control points at the surface, then along the ramp towards the merge.
  function ramp(road, entry, name, coords, extra = false) {
    const points = coords.map(([x, z]) => ({ x, z }));
    const end = points.at(-1);
    const join = nearest(road, end);
    points[points.length - 1] = sample(road, join);
    const mouth = points[0];
    const curve = new T.CatmullRomCurve3(points.map((p) => vec(p.x, 0, p.z)));
    const path = curve.getSpacedPoints(Math.ceil(curve.getLength() / 4));
    const r = track(entry ? path : path.reverse(), {
      ramp: true,
      half: 2.48,
      road,
      join,
      entry,
      name,
      extra,
      mouth,
      base: Tokyo.terrain.ground(mouth) + 0.045,
    });
    road.joins.push(r);
    if (entry) entries.push(r);
    else if (extra) road.last = r;
    else road.exit = r;
    return r;
  }
  // Komagata and Kinshicho. Blend the simplified tile ends into the
  // through lanes and the surface streets instead of flat elevated stubs.
  ramp(south, true, '駒形', [
    [-402, -385],
    [-406, -384],
    [-440, -301],
    [-476, -216],
    [-491, -183],
    [-492, -165],
    [-499, -162],
    [-511, -153],
    [-546, -118],
    [-566, -92],
  ]);
  ramp(north, false, '駒形', [
    [-373, -479],
    [-399, -447],
    [-425, -394],
    [-463, -312],
    [-500, -235],
    [-524, -183],
  ]);
  ramp(east, false, '錦糸町', [
    [1193.9, 1080],
    [1193, 1088],
    [1178, 1095],
    [1109, 1100],
    [905, 1113],
    [855, 1121],
  ]);
  ramp(east, true, '錦糸町', [
    [1207.6, 1084],
    [1211, 1090],
    [1231, 1092],
    [1285, 1089],
    [1352, 1091],
  ]);
  ramp(west, false, '錦糸町', [
    [1195.8, 1106],
    [1201, 1114],
    [1230, 1114],
    [1253, 1117],
    [1308, 1109],
    [1350, 1101],
  ]);
  ramp(west, true, '錦糸町', [
    [1195.5, 1100],
    [1191, 1099],
    [1178, 1118],
    [1125, 1121],
    [905, 1133],
    [817, 1148],
    [715, 1150],
    [692, 1149],
    [678, 1129],
    [650, 1130],
    [527, 1148],
  ]);
  // Extra pairs near the playable limits. Always descend before the edge.
  ramp(
    north,
    true,
    '両国',
    [
      [-1001.4, 836.7],
      [-987, 797],
      [-985, 780],
      [-1000, 773],
      [-1003, 762],
      [-992, 733],
      [-973, 688],
    ],
    true,
  );
  ramp(
    south,
    false,
    '両国',
    [
      [-1054, 878],
      [-1039, 835],
      [-1010, 765],
      [-982, 712],
      [-930, 646],
    ],
    true,
  );
  ramp(
    south,
    true,
    '向島',
    [
      [129, -1088],
      [77, -1027],
      [24, -961],
      [-52, -903],
      [-125, -869],
    ],
    true,
  );
  ramp(
    north,
    false,
    '向島',
    [
      [24, -927.1],
      [29, -948],
      [20, -953],
      [7, -952],
      [-9, -954],
      [-43, -960],
      [-80, -935],
      [-125, -891],
      [-154, -856],
      [-167, -825],
    ],
    true,
  );
  ramp(
    east,
    true,
    '緑',
    [
      [545.1, 1081.7],
      [546.5, 1099],
      [552, 1106],
      [598, 1104],
      [608, 1122],
      [629, 1127],
      [670, 1128],
      [748, 1125],
    ],
    true,
  );
  ramp(
    west,
    false,
    '緑',
    [
      [366, 1119],
      [400, 1117],
      [412, 1136],
      [441, 1144],
      [494, 1149],
    ],
    true,
  );
  ramp(
    east,
    false,
    '錦糸町東',
    [
      [1417.3, 1028.3],
      [1418.6, 1053.5],
      [1413, 1066],
      [1400, 1078],
      [1380, 1090],
    ],
    true,
  );
  ramp(
    west,
    true,
    '錦糸町東',
    [
      [1475, 1051],
      [1431, 1054],
      [1406, 1073],
      [1378, 1097],
    ],
    true,
  );
  // Separate inbound lane along the canal at Mukojima. Append it so
  // existing track numbers in shared links and saved games remain stable.
  const canal = ramp(
    south,
    true,
    '向島南',
    [
      [18.6, -928.8],
      [22, -943],
      [16, -946],
      [-5, -946],
      [-38, -942],
      [-62, -930],
      [-76, -908],
      [-106, -878],
      [-146, -825],
      [-183, -792],
    ],
    true,
  );
  // The other Mukojima ramp crosses overhead at 175 m. Keep the
  // approach low until the car and its chase camera have both cleared it.
  canal.profile = (s) => 0.21 * Tokyo.smoothstep(s, 0, 130) + 0.79 * Tokyo.smoothstep(s, 138, 255);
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
    let best = 2.1, lane;
    for (const { r, seg, clearance } of ramps.at(q)) {
      if (!r.entry || clearance > 2 || cos(angle - seg.angle) < 0.65) continue;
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
      data.s > r.length ||
      Math.abs(data.side) > r.half
    )
      return;
    const q = pose(r, data.s, data.side, !!data.take);
    if (!position || distance(position, q) <= 0.5) return q;
    // The old Mukojima off-ramp was moved to make room for the entrance.
    // Keep cars on that exit when opening a pre-change save or shared link.
    if (r !== north.last || distance(position, q) > 30) return;
    return pose(r, nearest(r, position), data.side, !!data.take);
  }
  function gate(p) {
    return entries.find((r) => distance(p, r.mouth) < 5.5 && cos(p.angle - r.segs[0].angle) > 0.2);
  }
  function exitFor(e) {
    const r = tracks[e.id];
    if (!r.ramp) return nextExit(r, e.s);
    return r.entry ? nextExit(r.road, r.join) : r;
  }
  function toggle(p) {
    const e = p.express;
    if (!e || exitFor(e).extra || tracks[e.id] === exitFor(e)) return;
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
      for (let s = a; s < b; s += 14) points.push(sample(track, s));
      length += b - a;
    }
    const end = sample(off, off.length);
    points.push(end);
    return { points, end, length, aim: points[1] || end, off };
  }
  // The player steers between lanes. Follow the changing tangent through
  // curves and constrain lateral travel to the inside of the guard rails.
  function move(p, q, angle, dt) {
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
      side = 0;
      s = r.join + s - r.length;
      r = r.road;
    }
    if (!r.ramp) {
      const exit = take && r.exit && from < r.exit.join ? r.exit : r.last;
      if (s >= exit.join) {
        s -= exit.join;
        r = exit;
        take = false;
      }
    }
    const end = !r.entry && r.ramp && s >= r.length;
    const auto = p.car.type === 'tesla' && p.car.auto;
    const margin = r.half - (p.car.type === 'scooter' ? 0.52 : 1.1);
    if (r.ramp) side *= Math.exp(-dt * 3);
    else if (auto) side = lerp(side, 1.72, 1 - Math.exp(-dt * 3));
    else if (
      r.joins.some((j) => j.entry && s >= j.join && s - j.join < 14 && from >= j.join) &&
      Math.abs(side) < 1.65
    )
      side = lerp(side, side > 0 ? 1.72 : -1.72, 1 - Math.exp(-dt * 3));
    let yaw = clamp(delta(start.angle, angle), -0.45, 0.45) * Math.exp(-dt * (r.ramp ? 6 : 3));
    if (Math.abs(side) > margin) {
      side = clamp(side, -margin, margin);
      yaw = 0;
    }
    // Recover the lane progressively if an impact left the car sideways.
    const skew = delta(start.angle,angle);
    if (Math.abs(skew)>0.45) yaw=skew*Math.exp(-dt*4);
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
      const b = offset(a, p.angle, 0, r.half);
      batch.box(b.x, p.y + 5.28, b.z, r.half * 2, 0.11, 0.12, 0x939c9c, -p.angle);
    }
    for (const r of tracks) {
      const count = Math.ceil(r.length / 5);
      const at = (s, u, h = 0) => {
        const p = sample(r, s, u);
        return vec(p.x, p.y + h, p.z);
      };
      for (let i = 0; i < count; i++) {
        const a = (r.length * i) / count,
          b = (r.length * (i + 1)) / count;
        const w = r.half;
        const strip = (u, v, h, k, tint) =>
          batch.quad(at(a, u, h), at(a, v, k), at(b, v, k), at(b, u, h), tint);
        const level = r.ramp ? -0.018 : 0;
        strip(-w, w, level, level, r.ramp ? 0x696f70 : 0x65696c);
        if (!r.ramp && i % 2 === 0) strip(-0.075, 0.075, 0.027, 0.027, 0xf4f3de);
        if (r.ramp) strip(w, -w, -0.65, -0.65, 0x747e83);
        for (const side of [-1, 1]) {
          const x = side * w;
          strip(x, x, 0, -0.65, 0x97a0a1);
          strip(x - side * 0.44, x - side * 0.32, 0.024, 0.024, 0xf5f0d8);
          const open = r.ramp
            ? (r.entry ? r.length - a : b) < 44
            : r.joins.some((j) => Math.abs(j.join - a) < 48);
          if (open) continue;
          strip(x, x, 0, 0.94, 0xaab4b7);
          strip(x, x - side * 0.23, 0.94, 0.94, 0xd6d7ce);
          strip(x - side * 0.23, x - side * 0.23, 0.94, 0, 0x8b959b);
          if (i % 2 === 0) strip(x - side * 0.24, x - side * 0.24, 0.74, 0.68, 0xf1be48);
        }
        if (r.ramp && i % 6 === 3) {
          const p = sample(r, a);
          const crosses = ramps.at(p).some(({ r: other, seg }) =>
            other !== r && Tokyo.segmentDistance(p, seg.a, seg.b) < other.half + 1
          );
          if (p.y > 4 && !crosses && Tokyo.floor(p) && !Tokyo.blocked(p))
            batch.box(p.x, p.y / 2 - 0.35, p.z, 0.85, p.y - 0.6, 1, 0x959c98, -p.angle);
        }
      }
      if (r.entry) board(r, 8, r.road.name + ' 入口', 'SHUTO EXPWY  ↑');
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
        const lane = sample(r.road, r.join + 24),
          branch = sample(r, 24);
        const right = (branch.x - lane.x) * cos(lane.angle) + (branch.z - lane.z) * sin(lane.angle);
        board(r.road, Math.max(1, r.join - 53), r.name + ' 出口', right > 0 ? 'EXIT  ↗' : 'EXIT  ↖');
      }
    }
    const mesh = batch.mesh(light.snowpack.groundDetails);
    mesh.name = 'Express lanes';
    signs.add(mesh);
    scene.add(signs);
  }
  return {
    roads,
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
