// Road plans are in a local frame: +X runs along the rail, +Z across it.
(() => {
  const { vec, Batch, wrap, clamp, ops } = Serra;
  const T = THREE;
  function frame(route, d) {
    const origin = route.point(d);
    const along = route
      .point(d + 1)
      .sub(route.point(d - 1))
      .setY(0)
      .normalize();
    const across = vec(-along.z, 0, along.x);
    const at = (z, x = 0) => origin.clone().addScaledVector(across, z).addScaledVector(along, x);
    return { origin, along, across, at, yaw: -Math.atan2(along.z, along.x) };
  }
  // A single pair of barriers guards adjacent parallel lines as well.
  function plan(config, lines, land, items) {
    const { track, at } = config;
    const d = lines[track].length * at;
    const basis = frame(lines[track], d);
    const { origin, along, across } = basis;
    const rails = [{ track, d, z: 0 }];
    for (const [i, line] of lines.entries()) {
      if (i === track) continue;
      let best = Infinity,
        hit;
      line.path.forEach((p, j) => {
        const dx = p.x - origin.x,
          dz = p.z - origin.z;
        if (Math.abs(dx) > 17 || Math.abs(dz) > 17 || p.y > 10) return;
        const x = dx * along.x + dz * along.z,
          z = dx * across.x + dz * across.z;
        if (Math.abs(z) < 16 && Math.abs(x) < best) {
          best = Math.abs(x);
          hit = { track: i, d: (j * line.length) / (line.path.length - 1), z };
        }
      });
      if (best < 0.65) rails.push(hit);
    }
    for (const hit of rails) {
      const line = lines[hit.track];
      for (const x of [-6, 0, 6]) {
        const pos = hit.d + x,
          p = line.point(pos);
        if (
          p.y > 0.04 ||
          line.tunnelAt(pos) ||
          land.lake(p.x, p.z) < 1.05 ||
          line.branches.some((b) => b.along(pos) < b.length)
        )
          return null;
      }
      if (Math.abs(frame(line, hit.d).along.dot(along)) < 0.93) return null;
    }
    const a = Math.min(...rails.map((r) => r.z)) - 4.7,
      b = Math.max(...rails.map((r) => r.z)) + 4.7;
    function obstructs(o, p) {
      const dx = p.x - o.x,
        dz = p.z - o.z;
      if (o.kind === 'station') {
        // Use the platform footprint, including both ends beyond the roof.
        const u = dx * Math.cos(o.angle) - dz * Math.sin(o.angle);
        const v = dx * Math.sin(o.angle) + dz * Math.cos(o.angle);
        return Math.abs(u) < 19.5 * o.size + 4 && Math.abs(v) < 4.45 * o.size + 4;
      }
      return Math.hypot(dx, dz) < Math.min(9, Serra.spacing[o.kind] * o.size * 0.5) + 3;
    }
    function end(start, side) {
      let z = start;
      for (let n = 1; n <= 24; n++) {
        const p = basis.at(start + side * n);
        if (land.lake(p.x, p.z) < 1.04 || land.clearance(p.x, p.z, 0) < 3.6 || items.some((o) => obstructs(o, p)))
          break;
        z = start + side * n;
      }
      return z;
    }
    const from = end(a, -1),
      to = end(b, 1);
    const covers = (x, z, pad = 0) => {
      const dx = x - origin.x,
        dz = z - origin.z;
      if (Math.abs(dx * along.x + dz * along.z) > 4.3 + pad) return false;
      const u = dx * across.x + dz * across.z;
      return u >= from - pad && u <= to + pad;
    };
    if (a - from < 3 || to - b < 3) return null;
    return { ...basis, config, rails, a, b, from, to, covers };
  }
  function plans(layout, lines, land) {
    const roads = [];
    for (const config of layout.crossings) {
      const r = plan(config, lines, land, layout.items);
      if (!r || roads.some((o) => o.covers(r.origin.x, r.origin.z, 7))) return null;
      roads.push(r);
    }
    return roads;
  }
  function post(route, index, land) {
    const start = frame(route, route.start);
    const { at, yaw } = land.onRoad(start.origin.x, start.origin.z) ? frame(route, route.start + 5.3) : start;
    const p = at(route.sign * 2.75),
      other = at(-route.sign * 2.75);
    if (land.onRoad(p.x, p.z) || land.clearance(p.x, p.z, p.y) < 2.4) p.copy(other);
    const parts = new Batch();
    parts.box(0, -0.13, 0, 0.53, 0.84, 0.53, 0xa8a69c);
    parts.box(0, 2.57, 0, 0.13, 5.14, 0.13, 0x30383c);
    for (let j = 0; j < 7; j++) parts.box(0, 0.62 + j * 0.42, 0, 0.137, 0.19, 0.137, 0xffcd52);
    parts.box(0, 5.0, 0, 0.12, 1.23, 1.57, 0x182124);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++)
        if ((i + j) % 2 === 0) parts.box(0, 4.89 + j * 0.24, (i - 2.5) * 0.24, 0.13, 0.241, 0.241, 0xfffef5);
    parts.box(0, 4.52, 0, 0.15, 0.18, 1.55, 0xffb936);
    const model = parts.mesh();
    for (const s of [-1, 1])
      Serra.sign(model, String(index + 1), 0.44, 0.42, s * 0.074, 4.1, 0, (s * Math.PI) / 2, '#191b1f', '#ffd25e');
    model.position.copy(p);
    model.rotation.y = yaw;
    return model;
  }
  function gate(root, z, side, arms, lights) {
    const base = new T.Group();
    base.position.set(3.6 * side, 0, z);
    base.rotation.y = side === 1 ? 0 : Math.PI;
    const pedestal = new Batch();
    pedestal.box(0, -0.28, 0, 1.06, 0.6, 1.17, 0xaaa79c);
    pedestal.box(0, 0.55, 0, 0.66, 1.08, 0.55, 0xffac14);
    pedestal.box(0, 1.06, 0, 0.7, 0.24, 0.6, 0x33393b);
    pedestal.box(0, 0.61, 0.29, 0.44, 0.59, 0.045, 0x484f4e);
    pedestal.rod(vec(0, 0, -0.47), vec(0, 3.75, -0.47), 0.097, 0xc1c4c1, 10);
    for (const sign of [-1, 1]) {
      pedestal.box(0, 3.15, -0.43, 1.92, 0.215, 0.12, 0xfdf4df, 0, sign * 0.59);
      for (const s of [-1, 1])
        pedestal.box(s * 0.664, 3.15 + sign * s * 0.445, -0.43, 0.31, 0.227, 0.132, 0xda3127, 0, sign * 0.59);
      const x = sign * 0.36;
      pedestal.rod(vec(x, 2.29, -0.61), vec(x, 2.29, -0.29), 0.34, 0x1e2426, 20);
      pedestal.box(x, 2.59, -0.42, 0.59, 0.052, 0.65, 0x15191e);
      const lens = new Batch();
      lens.rod(vec(x, 2.29, -0.62), vec(x, 2.29, -0.28), 0.242, 0xffffff, 20);
      const lamp = lens.mesh(new T.MeshBasicMaterial({ color: 0x460d0a }));
      lamp.castShadow = false;
      base.add(lamp);
      lights.push(lamp);
    }
    const arm = new Batch();
    arm.box(-3.25, 0, 0, 7.04, 0.207, 0.158, 0xfff9eb);
    for (let i = 0; i < 7; i++) arm.box(-0.44 - i * 0.97, 0, 0, 0.5, 0.212, 0.163, 0xe12e24);
    arm.rod(vec(0, 0, -0.17), vec(0, 0, 0.17), 0.2, 0x282c32, 14);
    const boom = arm.mesh();
    boom.position.set(0, 1.11, 0.37);
    arms.push(boom);
    base.add(pedestal.mesh(), boom);
    root.add(base);
  }
  function crossing(r, land) {
    const root = new T.Group(),
      arms = [],
      lights = [],
      road = new Batch();
    const { a, b, from, to } = r;
    const height = (z, x) => {
      const p = r.at(z, x);
      return -0.041 + T.MathUtils.smoothstep(Math.max(a - z, z - b), 0, 8) * (land.height(p.x, p.z) + 0.17);
    };
    function strip(x1, x2, start, end, lift, tint) {
      const point = (x, z) => vec(x, height(z, x) + lift, z);
      for (let z = start; z < end; z += 1) {
        const next = Math.min(z + 1, end);
        road.quad(point(x1, z), point(x1, next), point(x2, next), point(x2, z), tint);
      }
    }
    strip(-3.99, 3.99, from, to, -0.035, 0x998f80);
    strip(-3.46, 3.46, from, to, 0, 0x4e5458);
    road.box(0, -0.37, (a + b) / 2, 7.96, 0.52, b - a, 0x7a746d);
    for (const s of [-1, 1]) {
      for (const [start, end] of [
        [from, a],
        [b, to],
      ]) {
        strip(s * 3.12, s * 3.23, start, end, 0.009, 0xfffce8);
        strip(s * 0.063, s * 0.155, start, end, 0.01, 0xffc451);
      }
      const edge = s > 0 ? b : a;
      strip(-3.19, 3.19, edge + s * 1.6 - 0.17, edge + s * 1.6 + 0.17, 0.014, 0xfffbed);
      gate(root, edge, s, arms, lights);
    }
    for (const h of r.rails) {
      for (let i = -2; i <= 2; i++) road.box(i * 1.38, -0.029, h.z, 1.34, 0.022, 3.32, 0x756d5f);
    }
    root.add(road.mesh());
    root.position.copy(r.origin);
    root.rotation.y = r.yaw;
    root.userData = { r, arms, lights, closed: 0, blink: 0 };
    return root;
  }
  function install(lines, land) {
    const equipment = new T.Group(),
      gates = new T.Group();
    lines.forEach((route, i) => equipment.add(post(route, i, land)));
    land.roads.forEach((r) => gates.add(crossing(r, land)));
    return { equipment, gates };
  }
  function approaching(tr, route, d) {
    if (!tr) return false;
    const offset = wrap((d - tr.distance) * route.sign, route.length);
    const front = offset - ops.nose(tr) - 4.5;
    const back = route.length - offset - ops.tail(tr) - 4.5;
    if (front <= 0 || back <= 0) return true;
    return tr.speed > 0 && (tr.direction > 0 ? front : back) < Math.max(17, (tr.speed / 3.6) * 3.4);
  }
  function animate(group, lines, trains, assign, dt, reset) {
    for (const item of group.children) {
      const state = item.userData;
      const active = state.r.rails.some((h) => approaching(trains[assign.indexOf(h.track)], lines[h.track], h.d));
      state.closed = reset ? Number(active) : clamp(state.closed + ((active ? 1 : -1) * dt) / 1.72, 0, 1);
      state.blink = active || state.closed > 0 ? state.blink + dt : 0;
      const angle = -1.47 * (1 - T.MathUtils.smoothstep(state.closed, 0, 1));
      for (const arm of state.arms) arm.rotation.z = angle;
      state.lights.forEach((led, i) => {
        const on = (active || state.closed > 0) && (Math.floor(state.blink * 2.8) + i) % 2 === 0;
        led.material.color.set(on ? 0xff3423 : 0x480e10);
      });
    }
  }
  Serra.roads = { plan, plans, install, animate, approaching };
})();
