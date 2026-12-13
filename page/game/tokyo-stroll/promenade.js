// East bank of the Sumida. Cross sections run from the flood wall to
// the street. The same samples drive the mesh, foot traffic and collisions.
Tokyo.promenade = (() => {
  const { bridge, distance, lerp, smoothstep } = Tokyo;
  const { point } = bridge;
  const runs = [],
    zones = new Tokyo.Grid(16);
  const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t) });
  const cross = (wall, edge, width = 3.2) => {
    const inner = mix(edge, wall, width / distance(wall, edge));
    return { wall, edge, inner, center: mix(inner, edge, 0.5) };
  };
  // Coordinates along the mapped quay, set in from the water. Leave
  // breaks at the tributary, bridge approaches and Ryogoku ramp feeder.
  function reach(coords) {
    const nodes = coords.map(([x, z]) => ({ x, z }));
    return nodes.map((p, i) => {
      const a = nodes[i - 1] || p,
        b = nodes[i + 1] || p;
      const angle = Tokyo.bearing(a, b);
      return cross(p, Tokyo.offset(p, angle, 0, -3.85));
    });
  }

  function add(nodes, openings = [], central = false) {
    let length = 0;
    for (let i = 0; i < nodes.length; i++) {
      if (i) length += distance(nodes[i - 1].center, nodes[i].center);
      nodes[i].s = length;
    }
    const gates = [0, length, ...openings];
    const walk = [];
    for (let i = 1; i < nodes.length; i++) {
      const l = nodes[i - 1],
        r = nodes[i],
        n = Math.ceil((r.s - l.s) / 3);
      for (let j = i === 1 ? 0 : 1; j <= n; j++) {
        const q = {};
        for (const key of ['wall', 'edge', 'inner', 'center']) q[key] = mix(l[key], r[key], j / n);
        q.s = lerp(l.s, r.s, j / n);
        const d = Math.min(...gates.map((s) => Math.abs(s - q.s)));
        const v = Math.abs(bridge.across(q.center));
        q.portal = central && v < 11.9;
        q.h = 0.159 + 1.03 * smoothstep(d, 5, 27) * (central ? smoothstep(v, 12, 50) : 1);
        q.open = d < 4.2;
        q.ivy = central && v > 57 && d > 14;
        walk.push(q);
      }
    }
    runs.push(walk);
    for (let i = 1; i < walk.length; i++) {
      const a = walk[i - 1],
        b = walk[i];
      const outline = [a.inner, a.edge, b.edge, b.inner];
      zones.add(outline, Tokyo.bounds(outline), 1.5);
      // The tunnel sidewalk is shared in plan with the upper road.
      if (!a.portal || !b.portal) {
        const dx = b.center.x - a.center.x,
          dz = b.center.z - a.center.z;
        const fraction = (p) =>
          Tokyo.clamp(((p.x - a.center.x) * dx + (p.z - a.center.z) * dz) / (dx * dx + dz * dz), 0, 1);
        // The narrow apron meets the foot of the stairs at the bridge.
        const bank = [a.wall, a.inner, b.inner, b.wall];
        const apron = (p) => {
          const t = fraction(p);
          const grade = lerp(a.h, b.h, t);
          return (
            grade +
            (0.47 * Tokyo.segmentDistance(p, a.inner, b.inner)) /
              distance(mix(a.wall, b.wall, t), mix(a.inner, b.inner, t))
          );
        };
        if (central) Tokyo.platform(bank, apron);
        else Tokyo.footprint(bank, Math.max(a.h, b.h) + 0.47);
        // Overlap adjoining polygons by a few millimetres to avoid a
        // one-frame drop on a shared edge after rounding a saved position.
        const join = (left, right) => [mix(left, right, -0.002), mix(right, left, -0.002)];
        const [l, r] = join(a.inner, b.inner),
          [u, v] = join(a.edge, b.edge);
        Tokyo.platform([l, u, v, r], (p) => lerp(a.h, b.h, fraction(p)));
      }
    }
    const path = Tokyo.path(walk.flatMap(({ center: p }) => [p.x * 10, p.z * 10]));
    Tokyo.paths.push(path);
  }
  add(
    reach([
      [120, -1117],
      [61, -1048],
      [38, -1025],
      [-23, -978],
      [-32, -969],
    ]),
    [111],
  );
  add(
    reach([
      [-70, -932],
      [-78, -928],
      [-109, -900],
      [-119, -890],
      [-211, -771],
    ]),
    [102],
  );
  add(
    reach([
      [-237, -736],
      [-291, -657],
      [-300, -631],
      [-324, -610],
      [-351, -567],
    ]),
    [96],
  );
  add(
    reach([
      [-368, -540],
      [-386, -512],
      [-399, -487],
      [-407, -468],
      [-477, -297],
      [-499, -252],
      [-557, -138],
    ]),
    [136, 298],
  );
  const north = reach([
    [-570, -111],
    [-587, -77],
    [-596, -54],
    [-622, 7],
    [-636, 48],
    [-651, 96],
  ]);
  const south = reach([
    [-792, 419],
    [-807, 443],
    [-838, 491],
    [-861, 524],
    [-878, 551],
    [-923, 616],
    [-958, 663],
    [-984, 694],
    [-1017, 734],
  ]);
  // The raised walkway narrows into the existing western sidewalk under
  // Route 315. The distance to the flood wall widens around the piers.
  const local = [
    [-157, -13.83, -27.8],
    [-113, -5.24, -23.47],
    [-91, -4.33, -20.22],
    [-72, -4.76, -19.36],
    [-52, -5.49, -18.89],
    [-33, -5.71, -18.26],
    [-22, -4.7, -18.2],
    [-11.8, -3.46, -18.11, 2.37],
    [11.8, -3.46, -18.12, 2.37],
    [22, -4.7, -18.2],
    [33, -5.7, -18.26],
    [56, -5.43, -18.39],
    [105, -5.08, -18.73],
    [143, -4.91, -19.26],
  ].map(([v, e, w, d]) => cross(point(w, v), point(e, v), d));
  add([...north, local[0]], [122]);
  add(local, [55, 260], true);
  add([local.at(-1), ...south], [132, 292]);
  add(
    reach([
      [-1037, 758],
      [-1062, 802],
      [-1075, 828],
      [-1085, 854],
      [-1108, 926],
      [-1117, 960],
    ]),
    [107],
  );
  add(
    reach([
      [-1122, 997],
      [-1124, 1005],
      [-1130, 1096],
      [-1128, 1126],
      [-1119, 1199],
      [-1112, 1221],
      [-1093, 1232],
    ]),
    [122],
  );
  const near = (p) =>
    zones
      .at(p)
      .some(
        (r) =>
          Tokyo.inside(p, r) ||
          Tokyo.segmentDistance(p, r[0], r[3]) < 1.2 ||
          Tokyo.segmentDistance(p, r[1], r[2]) < 1.2,
      );
  return { runs, near, mix };
})();
