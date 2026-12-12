// Sample cross-sections of the original hillside over the hollow bore.
// The earth mesh below stays at track level, leaving both portals open.
(() => {
  const { Batch, vec, random, color, clamp, themes } = Serra;
  const T = THREE;
  const spring = 4.03,
    radius = 2.78,
    segments = 24;
  function station(line, d, sign = 1) {
    const p = line.point(d);
    const f = line
      .point(d + 0.3)
      .sub(line.point(d - 0.3))
      .setY(0)
      .normalize()
      .multiplyScalar(sign);
    const n = vec(-f.z, 0, f.x);
    const at = (x, y, z = 0) =>
      p
        .clone()
        .addScaledVector(n, x)
        .addScaledVector(f, z)
        .setY(p.y + y);
    return { p, at, yaw: -Math.atan2(f.z, f.x) };
  }

  // The shoulders merge with the ground, stopping at the dividing wall
  // when the neighbouring track runs in an open cutting.
  function shoulder(at, sign, land, width) {
    let edge = width;
    while (edge < 14) {
      const q = at(sign * (edge + 0.55), 0);
      if (land.clearance(q.x, q.z) < edge + 0.3 || land.onRoad(q.x, q.z, 0.5)) break;
      edge += 0.55;
    }
    return edge;
  }
  function terrain(line, land, start, length, bore) {
    const steps = Math.ceil(length / 1.2);
    const positions = [],
      colors = [],
      indices = [],
      uv = [];
    const theme = themes[land.biome || 0],
      extent = land.extent || 1;
    const width = 540 + 380 * (extent - 1),
      height = 414 + 248 * (extent - 1);
    const half = bore ? 3.13 : 2.52;
    const smooth = T.MathUtils.smoothstep;
    const wall = new Batch();
    let previous;
    for (let i = 0; i <= steps; i++) {
      const s = (length * i) / steps,
        depth = Math.min(s, length - s);
      const { p, at } = station(line, start + s);
      const row = [];
      for (const sign of [-1, 1]) {
        const edge = shoulder(at, sign, land, half);
        const points = [];
        for (let j = 0; j <= 14; j++) {
          const x = j <= 4 ? (half * j) / 4 : half + ((edge - half) * (j - 4)) / 10;
          const q = at(sign * x, 0);
          const raw = land.rawHeight(q.x, q.z);
          const bed = land.network.bedHeight(q.x, q.z);
          let top;
          if (bore) {
            top = Serra.relief.roof(raw, depth, x);
            // Cut back the two banks beside the stone facade.
            top = T.MathUtils.lerp(bed - 0.21, top, 1 - (1 - smooth(depth, 0, 7)) * smooth(x, half, 5.5));
          } else {
            top = T.MathUtils.lerp(p.y - 0.5, raw, smooth(x, half, 11));
          }
          const blend = edge === half ? Number(j > 4) : smooth(x, Math.max(half, edge - 2.8), edge);
          q.y = T.MathUtils.lerp(top, bed - 0.28, blend);
          points.push(q);
        }
        if (sign < 0) row.push(...points.reverse());
        else row.push(...points.slice(1));
      }
      for (const [j, q] of row.entries()) {
        const factor = 0.99 + 0.15 * Math.sin(q.x * 0.16) * Math.cos(q.z * 0.175);
        const rock = Math.abs(row[Math.max(j - 1, 0)].y - row[Math.min(j + 1, row.length - 1)].y);
        const shade = color(theme.ground)
          .lerp(color(theme.rock), smooth(rock, 1.9, 5))
          .multiplyScalar(factor);
        const k = positions.length / 3;
        positions.push(q.x, q.y, q.z);
        colors.push(shade.r, shade.g, shade.b);
        uv.push(0.5 + q.x / width, 0.5 - q.z / height);
        if (i && j) {
          const a = k - row.length;
          indices.push(a - 1, a, k, k, k - 1, a - 1);
        }
      }
      if (previous) {
        for (const j of [0, row.length - 1]) {
          const k = j === 0 ? 10 : row.length - 11;
          if (
            Math.hypot(row[k].x - row[j].x, row[k].z - row[j].z) < 0.01 ||
            Math.hypot(previous[k].x - previous[j].x, previous[k].z - previous[j].z) < 0.01
          )
            wall.quad(previous[j], row[j], row[k], previous[k], 0x686457);
        }
      }
      previous = row;
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const patch = new T.Mesh(geometry, Serra.turf);
    patch.receiveShadow = patch.castShadow = true;
    if (wall.vertices.length) patch.add(wall.mesh());
    return patch;
  }

  const curve = (at, a, r, z = 0) => at(-r * Math.cos(a), spring + r * Math.sin(a), z);
  function ring(at, r, z = 0) {
    const points = [at(-r, -0.75, z)];
    for (let j = 0; j <= segments; j++) points.push(curve(at, (j * Math.PI) / segments, r, z));
    points.push(at(r, -0.75, z));
    return points;
  }
  function join(batch, a, b, tint) {
    for (let j = 1; j < a.length; j++) batch.quad(a[j - 1], a[j], b[j], b[j - 1], tint);
  }

  function portal(line, d, sign, land, stone, lamps, rng) {
    const { at, yaw } = station(line, d, sign);
    const block = (x, y, z, w, h, t, tint) => {
      const q = at(x, y, z);
      stone.box(q.x, q.y, q.z, t, h, w, tint, yaw);
    };
    const ashlar = 0xa69b85,
      cap = 0xc9bda1,
      mortar = 0x504a40;
    const tint = (c) => color(c).multiplyScalar(0.81 + rng() * 0.29);
    // Recessed stonework behind the individually jointed arch stones.
    const outer = ring(at, radius, -0.1);
    for (let j = 1; j <= segments; j++) {
      const a = outer[j],
        b = outer[j + 1];
      stone.quad(a, b, b.clone().setY(7.94), a.clone().setY(7.94), 0x746e63);
    }
    join(stone, ring(at, radius - 0.04, -0.51), ring(at, radius, 0.7), 0x4b4945);
    join(stone, ring(at, radius - 0.04, -0.43), ring(at, radius + 0.57, -0.43), mortar);
    for (let j = 0; j < segments; j++) {
      const left = (Math.PI * j) / segments + 0.006,
        right = (Math.PI * (j + 1)) / segments - 0.006;
      const z = -0.55 - rng() * 0.05;
      const a = curve(at, left, radius - 0.03, z),
        b = curve(at, right, radius - 0.03, z);
      const c = curve(at, right, radius + 0.51, z),
        e = curve(at, left, radius + 0.51, z);
      stone.quad(a, b, c, e, tint(cap));
      stone.quad(c, e, curve(at, left, radius + 0.51, 0), curve(at, right, radius + 0.51, 0), ashlar);
      stone.quad(a, b, curve(at, right, radius, 0), curve(at, left, radius, 0), ashlar);
    }
    block(0, 7.07, -0.5, 0.55, 0.82, 0.44, 0xe1d1ad);
    for (const side of [-1, 1]) {
      const reach = shoulder(at, side, land, 3.13);
      const outer = Math.min(5.75, reach + 0.15);
      const w = outer - radius;
      block(side * (radius + w / 2), 3.55, 0.18, w, 8.78, 0.64, mortar);
      for (let row = 0; row < 16; row++) {
        let x = radius;
        for (let j = 0; x < outer - 0.01; j++) {
          const step = Math.min(outer - x, j === 0 && row % 2 ? 0.58 : 1.14);
          block(side * (x + step / 2), 0.19 + row * 0.485, -0.13, step - 0.018, 0.465, 0.23, tint(0x938871));
          x += step;
        }
      }
      for (let i = 0; i < 9; i++)
        block(side * (radius + 0.23), spring - 0.24 - i * 0.5, -0.39, 0.54, 0.48, 0.36, tint(cap));
      block(side * (radius + 0.26), spring - 0.03, -0.39, 0.77, 0.23, 0.61, cap);
      block(side * (radius + 0.31), 0.18, -0.36, 0.8, 0.86, 0.65, ashlar);
      // Splayed retaining walls tie the entrance into the sides of the cut.
      if (outer > 4.1) {
        const x = side * (outer - 0.54);
        block(x, 3.59, -0.36, 0.91, 8.42, 0.99, ashlar);
        block(x, 0.38, -0.35, 1.16, 1.53, 1.36, 0x827868);
        block(x, 7.6, -0.34, 1.12, 0.24, 1.22, cap);
        for (let i = 0; i < 6; i++) {
          const h = 4.45 - i * 0.65;
          block(x + side * i * 0.39, h / 2 - 0.56, -1.24 - i * 0.83, 0.83, h, 1.05, tint(0x887e6a));
          block(x + side * i * 0.39, h - 0.48, -1.24 - i * 0.83, 0.98, 0.19, 1.1, cap);
        }
      }
      block((side * outer) / 2, 7.91, -0.19, outer + 0.14, 0.29, 1.16, cap);
      block((side * outer) / 2, 7.68, -0.14, outer + 0.04, 0.13, 0.91, 0x695e50);
      const q = at(side * 2.51, 3.85, 0.64);
      lamps.box(q.x, q.y, q.z, 0.76, 0.095, 0.14, 0xffdf96, yaw);
    }
  }

  Serra.tunnel = (line, section, land) => {
    const stone = new Batch(),
      lamps = new Batch(),
      rng = random(1243);
    const { length } = section,
      start = section.at * line.length - length / 2;
    const steps = Math.ceil(length / 1.25);
    let prev;
    for (let i = 0; i <= steps; i++) {
      const s = (length * i) / steps;
      const { at } = station(line, start + s);
      const current = ring(at, radius);
      const shade = 0.18 + 0.68 * (1 - T.MathUtils.smoothstep(Math.min(s, length - s), 0, 11));
      if (prev) {
        join(stone, prev.ring, current, color(0x56534b).multiplyScalar(shade));
        stone.quad(prev.at(-radius, -0.23), at(-radius, -0.23), at(radius, -0.23), prev.at(radius, -0.23), 0x343232);
        for (const side of [-1, 1]) {
          const x = side * 2.58;
          stone.quad(
            prev.at(x - 0.22, 0.06),
            at(x - 0.22, 0.06),
            at(x + 0.22, 0.06),
            prev.at(x + 0.22, 0.06),
            0x756f63
          );
          stone.rod(prev.at(x, 0.92), at(x, 0.92), 0.038, 0xad7838, 6);
        }
      }
      if (i % 5 === 2) {
        const rim = ring(at, radius - 0.08, -0.16);
        join(stone, rim, ring(at, radius - 0.08, 0.16), 0x353333);
        for (const side of [-1, 1]) {
          join(stone, ring(at, radius - 0.08, 0.16 * side), ring(at, radius, 0.16 * side), 0x47433e);
          lamps.rod(at(side * 2.57, 4.02, -0.63), at(side * 2.57, 4.02, 0.63), 0.069, 0xffd082);
        }
      }
      prev = { ring: current, at };
    }
    portal(line, start, 1, land, stone, lamps, rng);
    portal(line, start + length, -1, land, stone, lamps, rng);
    const bore = stone.mesh(),
      light = lamps.mesh(new T.MeshBasicMaterial({ vertexColors: true }));
    light.castShadow = false;
    bore.add(terrain(line, land, start, length, true), light);
    bore.userData.section = section;
    return bore;
  };
  Serra.embankment = (line, land, from, length) => terrain(line, land, from, length, false);
})();
