// Open street splines. Save only the handles; recompute crossings and house
// entrances from the current tracks, terrain and building positions.
(() => {
  const { vec, Batch, clamp, wrap } = Serra;
  const T = THREE;
  const maxStreets = 32,
    maxPoints = 64;
  const reach = 24;
  const distance = (p, q) => Math.hypot(q.x - p.x, q.z - p.z);
  const cross = (x, z, u, v) => x * v - z * u;
  function valid(streets, extent) {
    if (!Array.isArray(streets) || streets.length > maxStreets) return false;
    let total = 0;
    for (const nodes of streets) {
      if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > maxPoints) return false;
      for (const [i, p] of nodes.entries()) {
        if (
          !Array.isArray(p) ||
          p.length !== 2 ||
          !p.every(Number.isFinite) ||
          Math.abs(p[0]) > 190 * extent ||
          Math.abs(p[1]) > 125 * extent
        )
          return false;
        if (i) {
          const d = Math.hypot(p[0] - nodes[i - 1][0], p[1] - nodes[i - 1][1]);
          if (d < 2) return false;
          total += d;
        }
      }
    }
    return total <= 16000;
  }
  function curve(nodes) {
    const controls = nodes.map(([x, z]) => vec(x, 0, z));
    const spline = new T.CatmullRomCurve3(controls, false);
    const path = [controls[0].clone()],
      distances = [0],
      segments = [0];
    let length = 0;
    for (let i = 1; i < nodes.length; i++) {
      const count = Math.max(2, Math.ceil(distance(controls[i - 1], controls[i]) / 0.84));
      for (let j = 1; j <= count; j++) {
        const p =
          nodes.length === 2
            ? controls[0].clone().lerp(controls[1], j / count)
            : spline.getPoint((i - 1 + j / count) / (nodes.length - 1));
        const d = distance(p, path.at(-1));
        if (d < 0.00001) continue;
        length += d;
        path.push(p);
        distances.push(length);
        segments.push(i);
      }
    }
    const sides = path.map((p, i) => {
      const a = path[i - 1] || p,
        b = path[i + 1] || p;
      return vec(b.z - a.z, 0, a.x - b.x).normalize();
    });
    function sample(d) {
      let lo = 0,
        hi = path.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (distances[mid] < d) lo = mid;
        else hi = mid;
      }
      const f = clamp((d - distances[lo]) / (distances[hi] - distances[lo]), 0, 1);
      return { p: path[lo].clone().lerp(path[hi], f), side: sides[lo].clone().lerp(sides[hi], f).normalize() };
    }
    function at(d, x = 0) {
      const { p, side } = sample(d);
      return p.addScaledVector(side, x);
    }
    return { nodes, path, distances, segments, length, at, sample, groups: [], access: [] };
  }
  // A spatial index keeps forest clearing and rail intersection tests local,
  // even on expanded maps with many road segments.
  function grid() {
    const cells = new Map();
    const key = (x, z) => Math.floor(x / 12) + Math.floor(z / 12) * 1024;
    function add(p, value) {
      const k = key(p.x, p.z);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(value);
    }
    function some(x, z, r, test) {
      const col = Math.floor(x / 12),
        row = Math.floor(z / 12),
        n = Math.ceil(r / 12);
      for (let a = col - n; a <= col + n; a++)
        for (let b = row - n; b <= row + n; b++) {
          const list = cells.get(a + 1024 * b);
          if (list && list.some(test)) return true;
        }
      return false;
    }
    return { add, some };
  }
  function rails(lines) {
    const index = grid();
    for (const [track, line] of lines.entries()) {
      for (const section of [line, ...line.branches]) {
        const path = section.path;
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1],
            b = path[i];
          index.add(a, { a, b, i, track, line, section });
        }
      }
    }
    return index;
  }
  function crossings(road, index) {
    const hits = [];
    for (let j = 1; j < road.path.length; j++) {
      const p = road.path[j - 1],
        q = road.path[j],
        u = q.x - p.x,
        v = q.z - p.z;
      index.some(p.x, p.z, 4, ({ a, b, i, track, line, section }) => {
        const x = b.x - a.x,
          z = b.z - a.z;
        const det = cross(u, v, x, z);
        if (Math.abs(det) < 1e-8) return;
        const t = cross(a.x - p.x, a.z - p.z, x, z) / det;
        const s = cross(a.x - p.x, a.z - p.z, u, v) / det;
        if (t < -1e-6 || t > 1.000001 || s < -1e-6 || s > 1.000001) return;
        const y = a.y + (b.y - a.y) * s;
        const local = (section.length * (i - 1 + s)) / (section.path.length - 1);
        if (y > 7 && section.bridgeAt?.(local) > 7) return; // Pass below a viaduct.
        const d = section.config ? wrap(section.config.at * line.length + local * line.sign, line.length) : local;
        const at = road.distances[j - 1] + t * Math.hypot(u, v);
        const branch = line.branches.indexOf(section);
        if (hits.some((h) => h.track === track && h.branch === branch && Math.abs(h.z - at) < 1)) return;
        const sine = Math.abs(det) / (Math.hypot(x, z) * Math.hypot(u, v));
        hits.push({ track, branch, d, z: at, y, sine, tunnel: line.tunnelAt(d) });
      });
    }
    hits.sort((a, b) => a.z - b.z);
    for (const hit of hits) {
      if (hit.y > 0.24 || hit.tunnel) return 'streetGrade';
      if (hit.sine < 0.38) return 'streetAngle';
      // Keep both ends of each striped arm clear of an oblique track.
      const gap = (4.5 + 3.6 * Math.sqrt(Math.max(0, 1 - hit.sine ** 2))) / hit.sine;
      const a = hit.z - gap,
        b = hit.z + gap;
      const prev = road.groups.at(-1);
      if (prev && a - prev.b < 6) {
        prev.a = Math.min(prev.a, a);
        prev.b = Math.max(prev.b, b);
        prev.rails.push(hit);
      } else road.groups.push({ a, b, rails: [hit], at: road.at, sample: road.sample });
    }
    if (road.groups.some((g) => g.a < 2.2 || g.b > road.length - 2.2)) return 'streetShort';
    return null;
  }
  // Each cross-section shares one elevation, even on a hillside. Use the
  // original terrain, never a previous road cut, when recomputing a layout.
  const railLevel = -0.041,
    maxGrade = 0.24,
    bedDepth = 0.2;
  function profile(road, naturalHeight) {
    const { path, distances, groups } = road;
    const terrain = path.map((p) => Math.max(-0.78, naturalHeight(p.x, p.z) + bedDepth));
    // Bound the rise in both directions. Averaging the two envelopes balances
    // cutting into crests with filling depressions below the centreline.
    const floor = terrain.slice(),
      ceiling = terrain.slice();
    function constrain(i, j) {
      const rise = maxGrade * Math.abs(distances[i] - distances[j]);
      floor[i] = Math.min(floor[i], floor[j] + rise);
      ceiling[i] = Math.max(ceiling[i], ceiling[j] - rise);
    }
    for (let i = 1; i < path.length; i++) constrain(i, i - 1);
    for (let i = path.length - 2; i >= 0; i--) constrain(i, i + 1);
    const height = distances.map((d, i) => {
      let gap = Infinity;
      for (const g of groups) gap = Math.min(gap, Math.max(g.a - d, d - g.b));
      // Leave the entire crossing and both stop lines at rail height.
      const range = Math.max(0, gap - 2) * maxGrade;
      return clamp(T.MathUtils.lerp(floor[i], ceiling[i], 0.4), railLevel - range, railLevel + range);
    });
    // Sample the smoothing kernel by distance, independent of handle spacing.
    path.forEach((p, i) => (p.y = height[i]));
    const smooth = distances.map((d) => {
      if (groups.some((g) => d >= g.a - 1 && d <= g.b + 1)) return railLevel;
      let sum = 0;
      for (let j = -4; j <= 4; j++) sum += road.at(d + j).y * (5 - Math.abs(j));
      return sum / 25;
    });
    path.forEach((p, i) => (p.y = smooth[i]));
  }

  // At junctions and the inside of a tight hairpin more than one road
  // section can cover the same ground. Join their heights before grading.
  function joinSurfaces(roads) {
    const index = grid(),
      links = [];
    for (const road of roads) {
      road.path.forEach((p, i) => {
        const d = road.distances[i];
        index.some(p.x, p.z, 10, (other) => {
          const gap = distance(p, other.p);
          if (gap > 9.5) return;
          if (road === other.road && d - other.d < Math.max(5, 1.12 * gap)) return;
          links.push([p, other.p]);
        });
        index.add(p, { p, road, d });
      });
    }
    // Propagate the most restrictive grade from either side. Crossing
    // heights are pinned, so any ramp must begin outside the junction.
    function bound(a, b, rise) {
      const limit = Math.max(railLevel, b.y) + rise;
      const bottom = Math.min(railLevel, b.y) - rise;
      a.y = clamp(a.y, bottom, limit);
    }
    function level([a, b]) {
      const y = clamp(railLevel, Math.min(a.y, b.y), Math.max(a.y, b.y));
      a.y = b.y = y;
    }
    for (let pass = 0; pass < 4; pass++) {
      for (const { path, distances } of roads) {
        for (let i = 1; i < path.length; i++) bound(path[i], path[i - 1], maxGrade * (distances[i] - distances[i - 1]));
        for (let i = path.length - 2; i >= 0; i--)
          bound(path[i], path[i + 1], maxGrade * (distances[i + 1] - distances[i]));
      }
      if (!links.length) break;
      for (const link of links) level(link);
      for (let i = links.length - 1; i >= 0; i--) level(links[i]);
    }
  }

  // Project onto the nearest segment instead of the nearest vertex. This
  // avoids stair steps along the verge. The flat bed extends past the 4 m
  // half-width by one terrain cell diagonal (the grid has a 2 m pitch).
  function gradeTerrain(roads, land) {
    if (!roads.length) return (height) => height;
    const segments = grid();
    for (const { path } of roads) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i],
          dx = b.x - a.x,
          dz = b.z - a.z;
        segments.add(a, { a, dx, dz, dy: b.y - a.y, inv: 1 / (dx * dx + dz * dz) });
      }
    }
    const bed = 4 + 2 * Math.SQRT2,
      edge = bed + 6;
    return (naturalHeight) => (x, z) => {
      const natural = naturalHeight(x, z);
      let nearest = edge * edge,
        level;
      segments.some(x, z, edge + 2, ({ a, dx, dz, dy, inv }) => {
        const u = x - a.x,
          v = z - a.z;
        const t = clamp((u * dx + v * dz) * inv, 0, 1);
        const sq = (u - t * dx) ** 2 + (v - t * dz) ** 2;
        if (sq < nearest) {
          nearest = sq;
          level = a.y + dy * t - bedDepth;
        }
      });
      if (level === undefined) return natural;
      const blend = T.MathUtils.smoothstep(Math.sqrt(nearest), bed, edge);
      const y = T.MathUtils.lerp(level, natural, blend);
      // Preserve the existing ballast where a road approaches a railway.
      if (y > natural) {
        const clearance = land.clearance(x, z, 0);
        if (clearance < 5) return T.MathUtils.lerp(natural, y, T.MathUtils.smoothstep(clearance, 2.6, 5));
      }
      return y;
    };
  }
  function follows(path, r, index) {
    for (const p of path) index.add(p, { p, r });
  }
  function covered(index, x, z, pad = 0) {
    return index.some(x, z, pad + 5, ({ p, r }) => (x - p.x) ** 2 + (z - p.z) ** 2 <= (r + pad) ** 2);
  }
  // Each chalet has doors on its two long faces. Choose the nearer face
  // and bend the approach around a corner when the road is beside the house.
  function driveway(home, roads, land, buildings) {
    const center = vec(home.x, 0, home.z);
    const front = vec(Math.sin(home.angle), 0, Math.cos(home.angle)),
      right = vec(front.z, 0, -front.x);
    const choices = [];
    for (const r of roads) {
      let best = reach,
        at;
      for (const [i, p] of r.path.entries()) {
        const d = distance(p, center);
        if (d >= best) continue;
        const s = r.distances[i];
        if (r.groups.some((g) => s > g.a - 3 && s < g.b + 3)) continue;
        best = d;
        at = s;
      }
      if (at != null) choices.push({ r, at, best });
    }
    for (const { r, at } of choices.sort((a, b) => a.best - b.best)) {
      const to = r.at(at).sub(center);
      const side = home.kind === 'house' && to.dot(front) < 0 ? -1 : 1;
      const towards = front.clone().multiplyScalar(side);
      const door = center.clone().addScaledVector(towards, 3.55 * home.size);
      const target = r.at(at);
      const points = [door];
      if (to.dot(towards) < 4.5 * home.size) {
        const corner = door.clone().addScaledVector(towards, 1.65 * home.size);
        const offset = (home.kind === 'house' ? 6.6 : 5.6) * home.size * Math.sign(to.dot(right) || 1);
        points.push(corner, corner.clone().addScaledVector(right, offset));
        if (to.dot(towards) < 0) points.push(center.clone().addScaledVector(right, offset));
      } else points.push(door.clone().lerp(target, 0.38).addScaledVector(towards, 0.8));
      points.push(target);
      const walk = curve(points.map((p) => [p.x, p.z]));
      let end = walk.path.findIndex((p) => distance(p, target) < 3.35);
      if (end < 1) continue;
      const path = walk.path.slice(0, end + 1);
      if (
        path.some(
          (p) =>
            land.lake(p.x, p.z) < 1 ||
            land.clearance(p.x, p.z, 0) < 3.2 ||
            buildings.some((b) => b !== home && distance(p, b) < 4.5 * b.size)
        )
      )
        continue;
      return { home, road: r, path, at };
    }
  }
  function network(layout, lines, land, legacy) {
    const roads = [],
      access = [],
      paving = grid(),
      entries = grid();
    const tracks = layout.streets.length ? rails(lines) : null;
    for (const nodes of layout.streets) {
      const road = curve(nodes);
      const error = crossings(road, tracks);
      if (error) return { error };
      roads.push(road);
    }
    // Old short crossings remain attached to their rail until edited.
    for (const r of legacy) {
      const nodes = [r.at(r.from), r.at(r.to)].map((p) => [p.x, p.z]);
      const road = curve(nodes);
      road.groups.push({
        a: r.a - r.from,
        b: r.b - r.from,
        rails: r.rails.map((h) => ({ ...h, z: h.z - r.from })),
        at: road.at,
        sample: road.sample,
      });
      roads.push(road);
    }
    const naturalHeight = land.naturalHeight ?? land.height;
    for (const r of roads) {
      profile(r, naturalHeight);
      follows(r.path, 4.16, paving);
    }
    joinSurfaces(roads);
    const homes = layout.items.filter((o) => o.kind === 'house' || o.kind === 'cottage');
    for (const h of homes) {
      const entry = driveway(h, roads, land, homes);
      if (!entry) continue;
      entry.road.access.push(entry);
      access.push(entry);
      follows(entry.path, 1.38, entries);
    }
    const onStreet = (x, z, pad = 0) => covered(paving, x, z, pad);
    const covers = (x, z, pad = 0) => roads.length > 0 && (onStreet(x, z, pad) || covered(entries, x, z, pad));
    // Grade both surfaces with the same road cuts, including the verges.
    const grade = gradeTerrain(roads, land);
    return { roads, access, onStreet, covers, height: grade(naturalHeight), bedHeight: grade(land.bedHeight) };
  }

  function mesh(net, land) {
    const body = new Batch();
    for (const road of net.roads) {
      const { distances, groups } = road;
      const slices = distances.slice();
      for (const { a, b } of groups) slices.push(a, b, a - 1.78, a - 1.45, b + 1.45, b + 1.78);
      slices.sort((a, b) => a - b);
      let prev;
      const edges = [-4, -3.46, -3.22, -3.1, -1.6, -0.16, -0.055, 0.055, 0.16, 1.6, 3.1, 3.22, 3.46, 4];
      for (const d of slices) {
        const { p, side } = road.sample(d);
        const row = edges.map((x) => p.clone().addScaledVector(side, x));
        if (prev) {
          const mid = (d + prev.d) * 0.5;
          const gap = groups.reduce((n, g) => Math.min(n, Math.max(g.a - mid, mid - g.b)), Infinity);
          const atRail = groups.some((g) => g.rails.some((h) => Math.abs(mid - h.z) < 1.8));
          for (let i = 1; i < row.length; i++) {
            const x = Math.abs((edges[i - 1] + edges[i]) / 2);
            let color = x > 3.46 ? 0x998f80 : atRail ? 0x7b7063 : 0x4e5458;
            if (gap > 0) {
              if ((x > 3.1 && x < 3.22) || (x < 3.22 && gap > 1.45 && gap < 1.78)) color = 0xfffdea;
              else if (x > 0.055 && x < 0.16) color = 0xffc451;
            }
            body.quad(prev.row[i - 1], prev.row[i], row[i], row[i - 1], color);
          }
          for (const i of [0, row.length - 1]) {
            const a = prev.row[i],
              b = row[i];
            body.quad(
              a,
              b,
              b.clone().setY(Math.min(b.y - 0.36, land.height(b.x, b.z) - 0.3)),
              a.clone().setY(Math.min(a.y - 0.36, land.height(a.x, a.z) - 0.3)),
              0x81796d
            );
          }
        }
        prev = { row, d };
      }
    }
    for (const { path, road, at } of net.access) {
      let prev;
      const curb = road.at(at).y;
      path.forEach((p, i) => {
        const a = path[i - 1] || p,
          b = path[i + 1] || p;
        const side = vec(b.z - a.z, 0, a.x - b.x).normalize();
        const y = i === path.length - 1 ? curb + 0.008 : land.height(p.x, p.z) + 0.115;
        const row = [-1.32, -1.13, 1.13, 1.32].map((x) => p.clone().addScaledVector(side, x).setY(y));
        if (prev)
          for (let j = 1; j < row.length; j++)
            body.quad(prev[j - 1], prev[j], row[j], row[j - 1], j === 2 ? (i % 2 ? 0xc9b08b : 0xc6ae88) : 0x988063);
        prev = row;
      });
    }
    return body.vertices.length ? body.mesh() : null;
  }
  Serra.streets = { maxStreets, maxPoints, valid, curve, network, mesh };
})();
