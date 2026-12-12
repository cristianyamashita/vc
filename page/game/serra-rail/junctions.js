// Main loops keep their own distance coordinates. A crossover temporarily
// joins two of them into a continuous path for bogies on either side.
(() => {
  const { vec, wrap, clamp } = Serra;
  const delta = (d, length) => wrap(d + length / 2, length) - length / 2;
  const along = (r, a, b) => wrap((b - a) * r.sign, r.length);
  function direction(layout, track, i, original) {
    if (!layout.links?.some((s) => s.track === i || s.to === i)) return original;
    // Paired lines run with the same winding to avoid head-on merges.
    let area = 0;
    track.nodes.forEach(([x, z], j) => {
      const [u, v] = track.nodes[(j + 1) % track.nodes.length];
      area += x * v - z * u;
    });
    return area > 0 ? -1 : 1;
  }
  function tangent(route, d, sign) {
    return route
      .point(d + sign)
      .sub(route.point(d - sign))
      .normalize();
  }
  function free(r, d) {
    for (let j = -14; j <= 14; j += 2) {
      const at = d + j;
      if (r.point(at).y > 0.04 || r.tunnelAt(at) || r.branches.some((b) => b.along(at) < b.length)) return false;
    }
    return true;
  }
  // Search downstream for a tangent join. The closest point directly
  // across from the selected spot would create two right-angle bends.
  function suggest(layout, lines, track, at, to) {
    const first = lines[track],
      last = lines[to],
      start = first.length * at;
    if (!last || track === to) return null;
    const pair = { track, to, at };
    const hypothetical = { links: [pair] };
    const a = direction(hypothetical, first, track),
      b = direction(hypothetical, last, to);
    const p = first.point(start),
      u = tangent(first, start, a);
    let score = Infinity,
      exit;
    const temp = vec();
    for (let j = 0; j < last.path.length - 1; j += 2) {
      const q = last.path[j],
        distance = q.distanceTo(p);
      if (distance < 35 || distance > 154 || q.y > 0.04) continue;
      const axis = temp.subVectors(q, p).normalize();
      const t = j / (last.path.length - 1);
      const v = tangent(last, t * last.length, b);
      if (Math.min(u.dot(axis), v.dot(axis)) < 0.67) continue;
      const cost = Math.abs(distance - 53) + 130 * (2 - u.dot(axis) - v.dot(axis));
      if (cost < score && free(last, t * last.length)) {
        score = cost;
        exit = t;
      }
    }
    return exit == null ? null : { ...pair, exit };
  }
  function linkPath(config, lines, index) {
    const { track, to, at, exit } = config,
      a = lines[track],
      b = lines[to];
    const start = at * a.length,
      end = exit * b.length;
    if (!free(a, start) || !free(b, end)) return;
    const p = a.point(start),
      q = b.point(end),
      u = tangent(a, start, a.sign),
      v = tangent(b, end, b.sign);
    const chord = q.clone().sub(p),
      span = chord.length();
    if (span < 30 || span > 160 || Math.min(chord.dot(u), chord.dot(v)) < span * 0.65) return;
    const curve = new THREE.CubicBezierCurve3(
      p,
      p.clone().addScaledVector(u, span * 0.36),
      q.clone().addScaledVector(v, -span * 0.36),
      q
    );
    const length = curve.getLength(),
      path = curve.getSpacedPoints(Math.ceil(length * 1.3));
    const point = (d) => {
      const x = clamp(d / length, 0, 1) * (path.length - 1);
      const k = Math.min(path.length - 2, Math.floor(x));
      return path[k].clone().lerp(path[k + 1], x - k);
    };
    for (let j = 0; j < path.length - 10; j += 4) {
      const one = path[j + 5].clone().sub(path[j]).normalize();
      const two = path[j + 10]
        .clone()
        .sub(path[j + 5])
        .normalize();
      if (one.dot(two) < 0.982) return;
    }
    const check = lines.flatMap((l, i) => [...(i === track || i === to ? [] : [l]), ...l.branches, ...l.links]);
    if (check.length) {
      const land = Serra.ground({ hills: [] }, check);
      if (path.some((o) => land.clearance(o.x, o.z, 0) < 4.9)) return;
    }
    return { track, to, start, end, length, path, point, index, config: { ...config, side: 1 }, bridgeAt: () => 0 };
  }
  function attach(l, lines) {
    for (const r of lines) {
      r.links = [];
      r.incoming = [];
      r.graded = r.path.some((p) => p.y > 0);
    }
    for (const [i, config] of (l.links || []).entries()) {
      const link = linkPath(config, lines, i);
      if (!link) continue;
      lines[link.track].links.push(link);
      lines[link.to].incoming.push(link);
    }
  }
  function nearest(tr, r) {
    if (tr.direction < 0 || tr.transfer) return;
    let result;
    for (const link of r.links) {
      const d = along(r, tr.distance, link.start);
      if (!result || d < result.d) result = { link, d };
    }
    return result;
  }
  // Each occupied block includes the rear of the last carriage. During
  // a transfer the departing block is held until the tail has left it.
  function traffic(trains, lines) {
    const occupied = lines.map(() => []);
    for (const tr of trains) {
      const tail = Serra.ops.tail(tr) + 3;
      if (tr.transfer) {
        const { link, s } = tr.transfer;
        if (s < tail + link.length)
          occupied[link.track].push({ tr, d: link.start, back: Math.max(0, tail - s) + 10, front: link.length + 8 });
      }
      occupied[tr.track].push({ tr, d: tr.distance, back: tail, front: Serra.ops.nose(tr) + 3 });
    }
    return occupied;
  }
  function clear(link, lines, blocks, tr) {
    const r = lines[link.to];
    // Reserve the approach as well as the exit. A following train needs
    // enough space to brake even before the switch has finished moving.
    return !blocks[link.to].some((b) => {
      if (b.tr === tr) return false;
      const d = along(r, link.end, b.d);
      return (
        d < b.back + 38 || r.length - d < link.length + Serra.ops.tail(tr) + b.front + Math.max(22, b.tr.speed * 0.9)
      );
    });
  }
  function gap(tr, r, blocks) {
    let room = Infinity;
    for (const b of blocks[r.index]) {
      if (b.tr === tr) continue;
      const d = along(r, tr.distance, b.d);
      room = Math.min(
        room,
        tr.direction > 0 ? d - b.back - Serra.ops.nose(tr) : r.length - d - b.front - Serra.ops.tail(tr)
      );
    }
    return room;
  }
  function enter(tr, link, d, lines) {
    tr.track = link.to;
    tr.transfer = { link, s: -d };
    tr.lap = Serra.ops.newLap(false);
    const r = lines[link.to];
    tr.distance = wrap(link.end - r.sign * (link.length + d), r.length);
    tr.request = -1;
  }
  function route(tr, lines) {
    const r = lines[tr.track];
    if (!tr.transfer) return r;
    const { link, s } = tr.transfer,
      a = lines[link.track];
    const origin = tr.distance;
    const travel = (d) => {
      const x = s + (d - origin) * r.sign;
      if (x < 0) return a.travel(link.start + a.sign * x);
      if (x < link.length) return link.point(x);
      return r.travel(link.end + r.sign * (x - link.length));
    };
    return { ...r, travel, branches: [], advance: (d, m) => d + m, tunnelAt: (d) => s >= link.length && r.tunnelAt(d) };
  }
  function advance(tr, metres) {
    if (!tr.transfer) return;
    tr.transfer.s += metres || 0;
    if (tr.transfer.s > tr.transfer.link.length + Serra.ops.tail(tr) + 5) tr.transfer = null;
  }
  function aspect(r, d, blocks, ignore) {
    let signal = 0;
    for (const block of blocks[r.index]) {
      if (block.tr === ignore) continue;
      const dist = along(r, d, block.d);
      if (dist < block.back + 55) return 2;
      if (dist < block.back + 125) signal = 1;
    }
    return signal;
  }
  function preview(config, lines) {
    const routes = lines.map((r, i) => ({ ...r, sign: direction({ links: [config] }, r, i, r.sign) }));
    return linkPath(config, routes, -1);
  }
  Serra.junctions = {
    preview,
    direction,
    attach,
    suggest,
    nearest,
    enter,
    advance,
    traffic,
    clear,
    gap,
    route,
    along,
    delta,
    aspect,
  };
})();
