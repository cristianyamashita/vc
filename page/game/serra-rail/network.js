// Track geometry is measured along each main loop. A turnout is anchored
// by its fraction of that loop so moving handles also moves the turnout.
(() => {
  const { vec, wrap } = Serra;
  const smooth = THREE.MathUtils.smoothstep;
  const direction = (i) => (i === 1 ? -1 : 1);
  const deck = 11.5;
  const rampLength = 80;
  const arcDistance = (a, b, length) => Math.abs(wrap(a - b + length / 2, length) - length / 2);
  function loop(nodes, structures = []) {
    const curve = new THREE.CatmullRomCurve3(
      nodes.map(([x, z]) => vec(x, 0, z)),
      true
    );
    curve.arcLengthDivisions = 1200;
    const length = curve.getLength();
    const path = curve.getSpacedPoints(Math.ceil(length * 1.25));
    // Positions along the line use horizontal chainage. This keeps every
    // switch and portal anchored when an approach ramp is added or removed.
    const bridges = structures.filter((s) => s.kind === 'bridge');
    const gap = (s, d) => arcDistance(s.at * length, d, length) - s.length / 2;
    function elevation(d) {
      let h = 0;
      for (const s of bridges) h = Math.max(h, deck * (1 - smooth(gap(s, d), 0, rampLength)));
      return h;
    }
    path.forEach((p, i) => (p.y = elevation((i * length) / (path.length - 1))));
    function point(d) {
      const n = (wrap(d, length) * (path.length - 1)) / length;
      const i = Math.min(Math.floor(n), path.length - 2);
      return path[i].clone().lerp(path[i + 1], n - i);
    }
    return { path, point, length, nodes, structures, bridges, bridgeAt: elevation };
  }
  function normal(track, d) {
    const v = track
      .point(d + 0.45)
      .sub(track.point(d - 0.45))
      .normalize();
    return vec(-v.z, 0, v.x);
  }
  function parallel(track) {
    return Array.from({ length: 36 }, (_, i) => {
      const d = (i * track.length) / 36;
      const p = track.point(d).addScaledVector(normal(track, d), -6.3);
      return [p.x, p.z];
    });
  }
  function upgrade(l) {
    l.extra ??= [parallel(loop(l.nodes))];
    l.sidings ??= [
      { track: 0, at: 0.364, length: Math.round(loop(l.nodes).length * 0.282), side: 1, spur: false, enabled: false },
    ];
    l.assign ??= [0, 1];
    l.models ??= [0, 1];
    l.structures ??= [];
    l.crossings ??= [];
    l.streets ??= [];
    l.records ??= [];
    l.links ??= [];
    l.stops ??= [];
    l.pilots ??= [];
    l.scores ??= [];
    l.extent ??= 1;
    l.wires ??= true;
    l.signals ??= true;
    l.strokes ??= [];
    return l;
  }
  function siding(track, config) {
    const sign = track.sign ?? direction(config.track);
    const start = track.length * config.at;
    const length = config.length;
    const ramp = Math.min(57, length * 0.4);
    const width = Math.min(12, ramp * 0.24);
    function point(d) {
      const base = start + sign * d;
      const lateral = width * config.side * sign * smooth(d, 0, ramp) * (config.spur ? 1 : smooth(length - d, 0, ramp));
      return track.point(base).addScaledVector(normal(track, base), lateral);
    }
    const count = Math.ceil(length * 1.25);
    const path = Array.from({ length: count + 1 }, (_, i) => point((i * length) / count));
    const bridgeAt = (d) => track.bridgeAt(start + sign * d);
    path.forEach((p, i) => {
      if (p.y > 0 && track.climbAt(start + (sign * i * length) / count) > bridgeAt((i * length) / count))
        p.fillHeight = p.y;
    });
    const along = (d) => wrap((d - start) * sign, track.length);
    // Sample the same segments used by the rail mesh, including tight bends.
    function sample(d) {
      const n = (d * count) / length;
      const i = Math.max(0, Math.min(count - 1, Math.floor(n)));
      return path[i].clone().lerp(path[i + 1], n - i);
    }
    return { path, point: sample, length, along, config, bridgeAt, active: config.enabled };
  }
  // Signals, lap posts and turnouts use the main loop's coordinates. Travel
  // distances instead follow the selected rails, including grades and sidings.
  function measure(track) {
    const { length, branches, path } = track;
    const count = path.length - 1,
      step = length / count;
    let selected, arc;
    function rebuild() {
      selected = branches.map((b) => b.active);
      arc = null;
      if (!selected.some(Boolean) && !track.bridges.length && !track.areas.some((a) => a.mode === 'climb')) return;
      arc = new Float64Array(count + 1);
      for (let i = 0; i < count; i++) {
        const mid = (i + 0.5) * step;
        const b = branches.find((b) => b.active && b.along(mid) < b.length);
        let distance = Math.hypot(step, path[i + 1].y - path[i].y);
        if (b) {
          // Do not count a jump back to the main line at a dead end.
          const d = b.along(mid);
          const a = Math.max(0, d - step / 2),
            z = Math.min(b.length, d + step / 2);
          distance = step - (z - a) + b.point(a).distanceTo(b.point(z));
        }
        arc[i + 1] = arc[i] + Math.max(0.001, distance);
      }
    }
    // Keep the result unwrapped so crossing the start post is continuous.
    return (d, metres) => {
      if (!selected || branches.some((b, i) => b.active !== selected[i])) rebuild();
      if (!arc) return d + metres;
      const n = wrap(d, length) / step;
      const i = Math.min(count - 1, Math.floor(n));
      const at = THREE.MathUtils.lerp(arc[i], arc[i + 1], n - i) + metres;
      const laps = Math.floor(at / arc[count]),
        target = at - laps * arc[count];
      let lo = 0,
        hi = count;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (arc[mid] < target) lo = mid;
        else hi = mid;
      }
      return d + laps * length + (lo + (target - arc[lo]) / (arc[hi] - arc[lo]) - n) * step;
    };
  }
  function routes(l) {
    const { rawHeight } = Serra.ground(l, []);
    const tracks = [l.nodes, ...l.extra].map((nodes, i) =>
      loop(
        nodes,
        l.structures.filter((s) => s.track === i)
      )
    );
    for (const [i, track] of tracks.entries()) {
      Serra.relief.scan(track, i, rawHeight, track.structures);
      track.index = i;
      track.sign = Serra.junctions.direction(l, track, i, direction(i));
      track.branches = l.sidings.filter((s) => s.track === i).map((s) => siding(track, s));

      track.advance = measure(track);
      // Use one fixed timing post per loop. Prefer the original spawn,
      // but keep starts away from turnouts and active dead ends.
      let preferred = i === 1 ? 210 % track.length : 0;
      const entrance = track.tunnels.find(
        (s) => arcDistance(preferred, s.at * track.length, track.length) < s.length / 2 + 12
      );
      if (entrance)
        preferred = wrap(entrance.at * track.length - track.sign * (entrance.length / 2 + 28), track.length);
      track.start = preferred;
      let best = -Infinity;
      for (let n = 0; n < track.length; n += 2) {
        const pos = wrap(preferred + n * track.sign, track.length);
        if (track.tunnelAt(pos)) continue;
        let score = 110;
        for (const b of track.branches) {
          const d = b.along(pos);
          if (d < b.length + 10 || d > track.length - 10) score = Math.min(score, b.config.spur ? -2 : -1);
          else score = Math.min(score, d - b.length);
        }
        if (score > best) {
          best = score;
          track.start = pos;
        }
        if (best >= 105) break;
      }
      track.travel = (d) => {
        for (const b of track.branches) {
          if (!b.active) continue;
          const local = b.along(d);
          if (local <= b.length) return b.point(local);
        }
        return track.point(d);
      };
    }
    Serra.junctions.attach(l, tracks);
    return tracks;
  }
  function valid(nodes, extent = 1, structures = []) {
    if (
      !Array.isArray(nodes) ||
      nodes.length < 4 ||
      nodes.length > 64 ||
      !nodes.every(
        (p) =>
          Array.isArray(p) &&
          p.length === 2 &&
          p.every(Number.isFinite) &&
          Math.abs(p[0]) < 192 * extent &&
          Math.abs(p[1]) < 125 * extent
      )
    )
      return false;
    if (
      nodes.some(
        ([x, z], i) => Math.hypot(x - nodes[(i + 1) % nodes.length][0], z - nodes[(i + 1) % nodes.length][1]) < 5
      )
    )
      return false;
    const { point, length } = loop(nodes, structures);
    if (length < 112 || length > 1950 * extent) return false;
    const samples = Array.from({ length: Math.floor(length / 3) }, (_, i) => point(i * 3));
    for (const [i, p] of samples.entries()) {
      if (Math.abs(p.x) > 201 * extent || Math.abs(p.z) > 132 * extent || p.distanceTo(point(i * 3 + 10)) < 9.13)
        return false;
      for (let j = i + 6; j < samples.length + i - 5; j++)
        if (p.distanceToSquared(samples[j % samples.length]) < 8 ** 2) return false;
    }
    return true;
  }
  // Sample at sub-metre intervals; use a spatial hash for cross-track clearance.
  function conflicts(tracks) {
    const bins = new Map();
    for (const track of tracks) {
      for (const s of track.structures) {
        if (s.length > track.length - 10) return true;
        if (s.kind !== 'tunnel') continue;
        if (
          track.path.some(
            (p, i) =>
              p.y > 0.05 &&
              arcDistance((i * track.length) / (track.path.length - 1), s.at * track.length, track.length) <
                s.length / 2 + 3
          )
        )
          return true;
        if (
          track.structures.some(
            (b) =>
              s !== b &&
              arcDistance(s.at * track.length, b.at * track.length, track.length) <
                (s.length + b.length) / 2 + (b.kind === 'bridge' ? rampLength : 6)
          )
        )
          return true;
        for (const b of track.branches) {
          const mid = b.config.at * track.length + (track.sign * b.length) / 2;
          if (arcDistance(s.at * track.length, mid, track.length) < (s.length + b.length) / 2 + 8) return true;
        }
      }
      for (const p of track.path) {
        const x = Math.floor(p.x / 6),
          z = Math.floor(p.z / 6);
        for (let i = x - 1; i <= x + 1; i++)
          for (let j = z - 1; j <= z + 1; j++) {
            const near = bins.get(i + 128 * j);
            if (near?.some((q) => Math.abs(p.y - q.y) < 10 && (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < 5.25 ** 2))
              return true;
          }
      }
      for (const p of track.path) {
        const key = Math.floor(p.x / 6) + 128 * Math.floor(p.z / 6);
        if (!bins.has(key)) bins.set(key, []);
        bins.get(key).push(p);
      }
    }
    for (const [i, track] of tracks.entries()) {
      for (const b of track.branches) {
        if (b.length > track.length - (b.config.spur ? 98 : 45)) return true;
        for (const other of track.branches) {
          if (other === b) continue;
          const gap = b.along(track.length * other.config.at);
          if (gap < b.length + 8 || gap > track.length - 8) return true;
        }
        const others = tracks.flatMap((t, j) => (i === j ? [] : [t, ...t.branches]));
        if (others.length) {
          const land = Serra.ground({ hills: [] }, others);
          if (b.path.some((p) => land.clearance(p.x, p.z, p.y) < 5)) return true;
        }
      }
    }
    return false;
  }
  // Collect close approaches in circular order, joining the first and last
  // clusters when the line crosses another at its starting point.
  function autoBridges(l, index) {
    const tracks = routes(l),
      track = tracks[index];
    const others = tracks.flatMap((t, j) => (j === index ? [] : [t, ...t.branches]));
    const land = Serra.ground({ hills: [] }, others);
    const spans = [];
    track.path.forEach((p, i) => {
      if (land.clearance(p.x, p.z, 0) > 6) return;
      const d = (i * track.length) / (track.path.length - 1);
      if (!spans.length || d - spans.at(-1)[1] > 40) spans.push([d, d]);
      else spans.at(-1)[1] = d;
    });
    if (spans.length > 1 && track.length + spans[0][0] - spans.at(-1)[1] < 40)
      spans[0][0] = spans.pop()[0] - track.length;
    for (const [a, b] of spans)
      l.structures.push({
        kind: 'bridge',
        track: index,
        at: wrap((a + b) / 2, track.length) / track.length,
        length: Math.min(Math.ceil(b - a + 28), Math.floor(track.length - 12)),
      });
  }
  function crossingScene() {
    const l = upgrade({
      extent: 1.5,
      biome: 0,
      density: 65,
      items: [],
      hills: [],
      sidings: [],
      nodes: [
        [30, 68],
        [135, 68],
        [209, 51],
        [237, 0],
        [205, -55],
        [110, -69],
        [0, -69],
        [-120, -69],
        [-209, -50],
        [-237, 0],
        [-201, 54],
        [-110, 68],
        [-40, 68],
      ],
      extra: [
        [
          [32, 126],
          [32, 30],
          [32, -73],
          [22, -134],
          [-14, -150],
          [-56, -116],
          [-56, 0],
          [-56, 104],
          [-28, 147],
          [10, 150],
        ],
        [
          [131, 35],
          [183, 27],
          [192, -8],
          [161, -33],
          [107, -28],
          [94, 5],
        ],
      ],
      models: [2, 0, 3],
      assign: [0, 1, 2],
    });
    const first = loop(l.nodes),
      second = loop(l.extra[0]);
    const closest = (route, x, z) => {
      const q = vec(x, 0, z);
      let best = 0;
      route.path.forEach((p, i) => {
        if (p.distanceToSquared(q) < route.path[best].distanceToSquared(q)) best = i;
      });
      return best / (route.path.length - 1);
    };
    l.structures = [
      { track: 0, kind: 'bridge', at: closest(first, -10, 68), length: 140 },
      { track: 0, kind: 'bridge', at: closest(first, -10, -69), length: 140 },
      { track: 0, kind: 'tunnel', at: closest(first, 237, 0), length: 72 },
      { track: 1, kind: 'tunnel', at: closest(second, -18, -149), length: 68 },
    ];
    // Two sculpted mountain passes. Removing a bore leaves the same hills.
    for (const s of l.structures.filter((s) => s.kind === 'tunnel')) {
      const line = s.track ? second : first;
      // Leave enough room for the second line to descend under the viaduct.
      const layers = s.track ? 2 : 4;
      for (const shift of [-23, 0, 23]) {
        const p = line.point(line.length * s.at + shift);
        for (let i = 0; i < layers; i++) l.strokes.push([p.x, p.z, 42, 'raise']);
      }
    }
    for (const [kind, x, z, angle = 0] of [
      ['station', 57, 54],
      ['house', 66, 29, 0.4],
      ['house', 48, 10, -0.2],
      ['mill', 74, -15],
      ['church', -8, 10],
      ['tower', 12, -35],
      ['house', -15, 34],
      ['cottage', -38, 29],
      ['barn', -22, -28],
      ['tank', -39, 79],
      ['station', -109, -53, Math.PI],
      ['beacon', -171, 8],
      ['pine', 43, 32],
      ['pine', 55, 27],
      ['pine', 65, 4],
      ['pine', 77, 17],
    ])
      l.items.push({ kind, x, z, angle, size: 1 });
    return l;
  }
  Object.assign(Serra, { autoBridges, crossingScene, routes, valid, upgrade, conflicts, direction, siding });
})();
