// Reverse shortest paths. A new destination costs one search. On the move
// only the starting edge changes, including after a missed turn.
Tokyo.navigation = () => {
  const { clamp, distance } = Tokyo;
  const graph = district.guide.map(([x, z, , ...links]) => ({ x: x / 10, z: z / 10, links }));
  const edges = [];
  graph.forEach((a, i) => {
    for (const j of a.links) {
      if (j <= i) continue;
      const b = graph[j],
        dx = b.x - a.x,
        dz = b.z - a.z;
      const length2 = dx * dx + dz * dz;
      if (length2) edges.push({ a, b, dx, dz, length2, angle: Math.atan2(dx, -dz) });
    }
  });
  function snap(p) {
    let best = Infinity,
      point;
    for (const edge of edges) {
      const { a, dx, dz, length2 } = edge;
      const f = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / length2, 0, 1);
      const x = a.x + dx * f,
        z = a.z + dz * f,
        d = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d < best) {
        if (p.upper != null && Tokyo.bridge.near(p) && Tokyo.bridge.elevated(p, edge.angle) !== p.upper) continue;
        point = { x, z, edge };
        best = d;
      }
    }
    return point;
  }
  let end;
  function target(place) {
    end = snap(place);
    const pending = new Set();
    for (const node of graph) {
      node.cost = Infinity;
      node.next = null;
    }
    // Seed both ends of the destination edge with their exact distance
    // to the pin, avoiding a detour to the next corner.
    for (const node of [end.edge.a, end.edge.b]) {
      node.cost = distance(node, end);
      node.next = end;
      pending.add(node);
    }
    while (pending.size) {
      let node;
      for (const x of pending) if (!node || x.cost < node.cost) node = x;
      pending.delete(node);
      for (const i of node.links) {
        const other = graph[i],
          cost = node.cost + distance(node, other);
        if (other.cost <= cost) continue;
        other.cost = cost;
        other.next = node;
        pending.add(other);
      }
    }
  }
  function from(p) {
    const start = snap(p),
      { a, b } = start.edge;
    let node = start.edge === end.edge ? end : distance(start, a) + a.cost < distance(start, b) + b.cost ? a : b;
    const points = [start];
    let length = 0;
    while (node) {
      length += distance(points[points.length - 1], node);
      points.push(node);
      node = node.next;
    }
    return { points, length, end, aim: points.find((q) => distance(q, start) > (p.car ? 14 : 6)) || end };
  }
  return { target, from };
};
