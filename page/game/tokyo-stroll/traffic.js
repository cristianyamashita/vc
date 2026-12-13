// Merge the two carriageways of divided avenues. Each approach uses the
// same signal phase for both rendering and AI braking.
Tokyo.intersections = (paint, put) => {
  const { Grid, offset, distance, sin, cos, T, vec, floor, blocked } = Tokyo;
  const index = new Grid(36),
    cream = 0xfff9eb;
  const mainSignals = [],
    crossSignals = [];
  const red = 0xff3b22,
    green = 0x23ffb6,
    amber = 0xffb523;
  for (const lamps of [mainSignals, crossSignals]) {
    for (const color of [green, amber, red]) {
      const mat = new T.MeshBasicMaterial({ color });
      lamps.push(mat);
    }
  }
  // Distance from the edge of the crossing road to the centre of the
  // zebra, then to the painted stop bar on the approach.
  const zebra = 2.45,
    setback = 2.44;
  const stopLine = (depth) => depth / 2 + zebra + setback;
  const groups = [],
    crossings = [];
  for (const [x, z, w, v, angle, cross] of district.junctions) {
    const p = { x: x / 10, z: z / 10 };
    // At Brastel the zebra crosses the side lane only.
    if (Math.abs(Tokyo.bridge.along(p)) < 3 && Math.abs(Tokyo.bridge.across(p) + 52) < 3) continue;
    // Survey seams can describe the very same crossing twice, with the
    // two axes swapped. Two sets of heads there would always disagree.
    const duplicate = groups.find((j) => distance(j, p) < 1);
    if (duplicate) {
      if (w + v > duplicate.w + duplicate.v) Object.assign(duplicate, { ...p, w, v, angle, cross });
      continue;
    }
    const pair = groups.find((j) => distance(j, p) < 14 && Math.abs(cos(j.angle - angle)) > 0.91);
    if (pair) {
      const lateral = Math.abs((p.x - pair.x) * cos(angle) + (p.z - pair.z) * sin(angle));
      pair.w = Math.max(pair.w, w, (pair.w + w) / 2 + lateral);
      pair.v = Math.max(pair.v, v);
      pair.x = (pair.x + p.x) / 2;
      pair.z = (pair.z + p.z) / 2;
    } else groups.push({ ...p, w, v, angle, cross });
  }
  for (const node of groups) {
    const { x, z, w, v, angle, cross } = node;
    node.signal = v > 5 || w > 11;
    let visible = false;
    for (const [axis, width, depth, primary] of [
      [angle, w, v, true],
      [cross, v, w, false],
    ]) {
      if (!primary && !node.signal) continue;
      for (const dir of [-1, 1]) {
        const center = offset(node, axis, dir * (depth / 2 + zebra));
        if (floor(center) || blocked(center)) continue;
        const span = Math.min(width * 0.5, 12);
        let bars = 0;
        for (let u = -span + 0.48; u < span; u += 0.86) {
          const p = offset(center, axis, 0, u);
          if (floor(p) || blocked(p) || floor(offset(p, axis, dir * 1.35))) continue;
          paint.box(p.x, 0.025, p.z, 0.414, 0.012, 3.03, cream, -axis);
          bars++;
        }
        if (bars < 3) continue;
        if (!node.signal) {
          crossings.push({ center, axis, dir, width });
          continue;
        }
        const stop = offset(node, axis, dir * stopLine(depth), dir * width * 0.25);
        if (!floor(stop)) paint.box(stop.x, 0.028, stop.z, width * 0.46, 0.015, 0.29, cream, -axis);
        for (const extra of [0, 1.1, 2.5, -1, -2, 3.7]) {
          const foot = offset(center, axis, dir * 2.1, dir * (span + 0.65 + extra));
          if (!floor(foot) || blocked(foot, 0.28)) continue;
          put(foot, 'junctions', { foot, axis, dir, primary });
          visible = true;
          break;
        }
      }
    }
    if (visible) index.add(node, { left: x, right: x, top: z, bottom: z }, 52);
  }
  // Give the continuous, wider street priority at unsignalled junctions.
  // Store an approach per incoming direction, shared by signs and drivers.
  const stops = [],
    signs = new Grid(32);
  for (const node of Tokyo.network.nodes) {
    if (
      node.edges.length < 3 ||
      Tokyo.bridge.near(node) ||
      index.at(node).some((j) => distance(node, j) < Math.max(12, j.w, j.v))
    )
      continue;
    const score = (e) =>
      e.w +
      (node.edges.some(
        (o) => e !== o && cos(o.angle - e.angle) * (o.a === node ? 1 : -1) * (e.a === node ? 1 : -1) < -0.8,
      )
        ? 4
        : 0);
    const main = node.edges.reduce((a, b) => (score(a) >= score(b) ? a : b));
    for (const edge of node.edges) {
      if (Math.abs(sin(main.angle - edge.angle)) < 0.55 || (edge.one && edge.a === node)) continue;
      const angle = edge.angle + (edge.a === node ? Math.PI : 0);
      const setback = main.w / 2 + 2;
      if (edge.len < setback + 4) continue;
      const center = offset(node, angle, -setback, edge.one ? 0 : -edge.w / 4);
      if (floor(center) || blocked(center)) continue;
      const stop = { node, edge, angle, center, setback };
      signs.add(stop, { left: center.x, right: center.x, top: center.z, bottom: center.z }, 38);
      stops.push(stop);
      paint.box(center.x, 0.036, center.z, edge.w * (edge.one ? 0.9 : 0.45), 0.012, 0.32, cream, -angle);
    }
  }
  const stopped = new WeakMap();
  function mandatory(car, t, speed) {
    let gap = Infinity;
    const prior = stopped.get(car);
    if (prior && (t < prior.time || distance(car, prior.sign.center) > 7)) stopped.delete(car);
    for (const sign of signs.at(car)) {
      const { angle, center, edge } = sign;
      if (cos(car.angle - angle) < 0.88) continue;
      const dx = center.x - car.x,
        dz = center.z - car.z;
      const lateral = Math.abs(dx * cos(angle) + dz * sin(angle));
      const d = dx * sin(angle) - dz * cos(angle) - car.nose;
      if (d < -0.6 || d > 32 || lateral > edge.w * (edge.one ? 0.51 : 0.26)) continue;
      const state = stopped.get(car);
      if (state?.sign === sign && (state.served || (speed < 0.16 && t - state.time >= 0.85))) {
        state.served = true;
        continue;
      }
      if (d < 1.2 && speed < 0.16) {
        if (state?.sign !== sign) stopped.set(car, { sign, time: t });
      } else if (state?.sign === sign) stopped.delete(car);
      gap = Math.min(gap, Math.max(0, d - 0.42));
    }
    return gap;
  }
  function render(b, signals, { foot, axis, dir, primary }) {
    Tokyo.obstacle(foot, 0.11);
    const q = offset(foot, axis, 0, -dir * 2.64);
    b.rod(vec(foot.x, 0.12, foot.z), vec(foot.x, 5.82, foot.z), 0.091, 0x4c5358, 7, 0.81);
    b.box(foot.x, 0.75, foot.z, 0.31, 1.26, 0.32, 0x57636b, -axis);
    for (const h of [4.98, 5.27]) b.rod(vec(foot.x, h, foot.z), vec(q.x, h, q.z), 0.049, 0x525e64, 6);
    b.box(q.x, 5.02, q.z, 1.39, 0.51, 0.33, 0x30383f, -axis);
    // Mirror the lamp order so green stays on the driver's left on both faces.
    for (const approach of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const lateral = (i - 1) * approach * 0.433;
        const base = offset(q, axis, -approach * 0.16, lateral);
        const lens = offset(q, axis, -approach * 0.177, lateral);
        const a = vec(base.x, 5.02, base.z),
          c = vec(lens.x, 5.02, lens.z);
        signals[(primary ? 0 : 3) + i].rod(a, c, 0.164, 0xffffff, 12);
        const peak = offset(q, axis, -approach * 0.283, lateral);
        b.box(peak.x, 5.216, peak.z, 0.35, 0.032, 0.25, 0x242931, -axis);
      }
    }
  }
  const cycle = (clock, primary) => (clock + (primary ? 0 : 14)) % 28;
  const phase = (t) => (t < 10.5 ? 0 : t < 13 ? 1 : 2);
  function refresh(t) {
    for (const [i, m] of [...mainSignals, ...crossSignals].entries()) {
      const lamp = i % 3;
      m.color.set(lamp === phase(cycle(t, i < 3)) ? [green, amber, red][lamp] : 0x19262a);
    }
  }
  // Streaming a vehicle between the stop bars would let it bypass a red.
  function canSpawn(p) {
    for (const node of index.at(p)) {
      const dx = node.x - p.x,
        dz = node.z - p.z;
      if (
        Math.abs(dx * sin(node.angle) - dz * cos(node.angle)) < stopLine(node.v) + 3 &&
        Math.abs(dx * sin(node.cross) - dz * cos(node.cross)) < stopLine(node.w) + 3
      )
        return false;
    }
    return true;
  }
  // A delivery stop must clear both the lights and unsignalled zebras.
  function canPullOver(p) {
    if (!canSpawn(p)) return false;
    for (const { center, axis, width } of crossings) {
      const dx = p.x - center.x,
        dz = p.z - center.z;
      if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue;
      if (
        Math.abs(dx * sin(axis) - dz * cos(axis)) < 3.4 &&
        Math.abs(dx * cos(axis) + dz * sin(axis)) < Math.min(width / 2, 12) + 1.6
      )
        return false;
    }
    return true;
  }
  function stopDistance(car, t, speed, grip) {
    let gap = Infinity;
    for (const node of index.at(car)) {
      const dx = node.x - car.x,
        dz = node.z - car.z;
      const primary = Math.abs(cos(car.angle - node.angle)) >= Math.abs(cos(car.angle - node.cross));
      const time = cycle(t, primary),
        lamp = phase(time);
      if (!lamp) continue;
      // Intersect the car's heading with the actual bar on its side of the
      // junction. A turning car already past that line must clear the box.
      const axis = primary ? node.angle : node.cross;
      const alignment = cos(car.angle - axis);
      if (Math.abs(alignment) < 0.72) continue;
      const line = stopLine(primary ? node.v : node.w);
      const ahead = (dx * sin(axis) - dz * cos(axis) - Math.sign(alignment) * line) / alignment;
      const lateral = dx * cos(axis) + dz * sin(axis) - ahead * sin(car.angle - axis);
      // Allow for a car's half-width and a small bend before the zebra.
      if (Math.abs(lateral) > (primary ? node.w : node.v) / 2 + 1.35) continue;
      const bumper = ahead - car.nose;
      if (bumper < 0) continue;
      // On amber only continue if too close to brake comfortably and the
      // front of the car will pass the bar before red.
      if (lamp === 1 && bumper < speed * (13 - time) && bumper < 0.25 * speed + (speed * speed) / (8 * grip))
        continue;
      gap = Math.min(gap, Math.max(0, bumper - 0.6));
    }
    return gap;
  }
  return {
    render,
    refresh,
    stopDistance,
    canSpawn,
    canPullOver,
    crossings,
    stops,
    mandatory,
    materials: [...mainSignals, ...crossSignals],
  };
};
