// The survey splits centrelines at intersections, including turns partway
// along an OSM way. Orient each block in the traffic direction once, for
// both the signs and the routing graph. Route 315 retains its two levels.
Tokyo.network = (() => {
  const { distance, bearing, segmentDistance, cos, roads, Grid, clamp, bridge } = Tokyo;
  const nodes = [],
    edges = [],
    corners = new Grid(2);
  const points = district.guide.map(([x, z]) => Tokyo.roadNode({ x: x / 10, z: z / 10 }));
  const vertices = points.map((p) => {
    // Adjacent vector tiles round the same junction slightly differently.
    const existing = corners.at(p).find((n) => distance(p, n) < 1);
    if (existing) return existing;
    const node = { ...p, id: nodes.length, edges: [] };
    nodes.push(node);
    corners.add(node, { left: p.x, right: p.x, top: p.z, bottom: p.z }, 1);
    return node;
  });
  function connect(a, b, road) {
    if (a.edges.some((e) => e.a === b || e.b === b)) return;
    const edge = {
      a,
      b,
      one: !!road.one,
      w: road.w,
      angle: bearing(a, b),
      len: distance(a, b),
      dx: b.x - a.x,
      dz: b.z - a.z,
    };
    a.edges.push(edge);
    b.edges.push(edge);
    edges.push(edge);
  }
  district.guide.forEach(([, , , ...links], i) => {
    for (const j of links) {
      if (j <= i || vertices[i] === vertices[j]) continue;
      const p = points[i],
        q = points[j];
      const middle = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
      const heading = bearing(p, q);
      let road,
        best = Infinity;
      for (const r of roads.at(middle)) {
        if (r.w < 5 || Math.abs(cos(r.angle - heading)) < 0.8) continue;
        const d = segmentDistance(middle, r.a, r.b);
        if (d < best) {
          best = d;
          road = r;
        }
      }
      if (!road || best > 0.2) continue;
      const reverse = road.one && cos(road.angle - heading) < 0;
      const a = vertices[reverse ? j : i],
        b = vertices[reverse ? i : j];
      connect(a, b, road);
    }
  });
  // A rounded T junction can end a few centimetres short of the through
  // road. Split that block in its existing direction, never add a U-turn.
  for (const n of nodes) {
    if (n.edges.length !== 1 || bridge.near(n)) continue;
    const cross = edges.find((e) => e !== n.edges[0] && segmentDistance(n, e.a, e.b) < 1);
    if (!cross) continue;
    for (const list of [cross.a.edges, cross.b.edges, edges]) list.splice(list.indexOf(cross), 1);
    connect(cross.a, n, cross);
    connect(n, cross.b, cross);
  }
  function snap(p) {
    let best = Infinity,
      point;
    const atBridge = p.upper != null && bridge.near(p);
    for (const edge of edges) {
      const { a, dx, dz } = edge;
      const f = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
      const x = a.x + dx * f,
        z = a.z + dz * f,
        d = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d >= best || (atBridge && bridge.elevated(p, edge.angle) !== p.upper)) continue;
      point = { x, z, edge, f };
      best = d;
    }
    return point;
  }
  return { nodes, edges, snap };
})();

// Reverse shortest paths. Only the starting edge changes after a missed turn.
// Each navigator has its own destination, shared geometry and no shared costs.
Tokyo.navigation = () => {
  const {
    distance,
    network: { nodes, snap },
  } = Tokyo;
  const costs = new Float64Array(nodes.length),
    next = new Array(nodes.length);
  let end, driving;
  function target(place, byCar = true) {
    end = snap(place);
    driving = byCar;
    costs.fill(Infinity);
    next.fill(null);
    const pending = new Set();
    function relax(node, cost, toward) {
      if (cost >= costs[node.id]) return;
      costs[node.id] = cost;
      next[node.id] = toward;
      pending.add(node);
    }
    // A car can reach a pin mid-block only from the upstream junction.
    const { a, b, one, len } = end.edge;
    relax(a, end.f * len, end);
    if (!driving || !one || end.f === 1) relax(b, (1 - end.f) * len, end);
    while (pending.size) {
      let node;
      for (const n of pending) if (!node || costs[n.id] < costs[node.id]) node = n;
      pending.delete(node);
      for (const edge of node.edges) {
        if (driving && edge.one && edge.b !== node) continue;
        relax(node === edge.a ? edge.b : edge.a, costs[node.id] + edge.len, node);
      }
    }
  }
  function from(p) {
    const start = snap(p),
      { a, b, one, len } = start.edge;
    const limited = driving && one;
    const points = [start];
    let length;
    if (start.edge === end.edge && (!limited || start.f <= end.f)) {
      length = distance(start, end);
      points.push(end);
    } else {
      // Even when the goal is just behind us, go around the block.
      const viaA = limited && start.f > 0 ? Infinity : start.f * len + costs[a.id];
      const viaB = (1 - start.f) * len + costs[b.id];
      length = Math.min(viaA, viaB);
      if (!Number.isFinite(length)) return null;
      let node = viaA < viaB ? a : b;
      while (node !== end) {
        points.push(node);
        node = next[node.id];
      }
      points.push(end);
    }
    const aim = points.find((q) => distance(q, start) > (driving ? 14 : 6)) || end;
    return { points, length, end, aim };
  }
  return { target, from };
};
