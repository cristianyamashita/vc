(() => {
  const { Batch, vec, color, matte } = Serra;
  const T = THREE;
  const clamp = T.MathUtils.clamp;
  const wrap = (n, length) => ((n % length) + length) % length;
  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const themes = [
    { ground: 0xa4af57, leaf: 0x387952, rock: 0x827b70, roof: 0x973e28, water: 0x309da5 },
    { ground: 0xe4eff6, leaf: 0x376466, rock: 0x647687, roof: 0x627a8d, water: 0x80c1d2 },
    { ground: 0xe5ad67, leaf: 0x80803e, rock: 0xb35c36, roof: 0x297e82, water: 0x33909b },
    { ground: 0xb8ba6c, leaf: 0x497c53, rock: 0x85796c, roof: 0xb95236, water: 0x209dad },
  ];
  const layouts = [
    [
      [0, 82],
      [75, 81],
      [128, 49],
      [137, -14],
      [95, -69],
      [26, -77],
      [-44, -59],
      [-111, -74],
      [-147, -23],
      [-131, 48],
      [-76, 81],
    ],
    [
      [0, 82],
      [75, 79],
      [141, 45],
      [124, -12],
      [112, -66],
      [47, -86],
      [-23, -57],
      [-92, -84],
      [-148, -37],
      [-118, 20],
      [-116, 75],
      [-60, 82],
    ],
    [
      [0, 82],
      [56, 81],
      [123, 63],
      [145, 9],
      [89, -33],
      [52, -82],
      [-42, -68],
      [-125, -88],
      [-147, -19],
      [-128, 58],
      [-68, 80],
    ],
  ];
  // Two simple, independently editable circuits keep both trains usable
  // from the first frame, with room for sidings on either side.
  function newLayout({ extent, biome }) {
    const oval = (radius) => {
      const a = 59,
        b = radius * Math.SQRT1_2;
      return [
        [0, radius],
        [a, radius],
        [a + b, b],
        [a + radius, 0],
        [a + b, -b],
        [a, -radius],
        [0, -radius],
        [-a, -radius],
        [-a - b, -b],
        [-a - radius, 0],
        [-a - b, b],
        [-a, radius],
      ];
    };
    return Serra.upgrade({
      extent,
      biome,
      flat: true,
      density: 0,
      items: [],
      hills: [],
      sidings: [],
      nodes: oval(72),
      extra: [oval(40)],
    });
  }

  function initial(id) {
    if (id === 24) return Serra.fuji.layout();
    if (id === 23) return Serra.crossingScene();
    const items = [];
    const place = (kind, x, z, angle = 0, size = 1) => items.push({ kind, x, z, angle, size });
    for (const v of [
      [-48, 38, 0.18, 1.22],
      [-21, 43, -0.24, 1.1],
      [4, 36, 0.3, 1],
      [-47, 4, 0.61, 0.85],
      [28, 36, 1.65, 1.24],
      [-29, 18, -0.1, 0.78],
      [85, -7, -1.2, 1],
      [61, -26, 0.68, 0.84],
      [-55, -20, 1, 0.76],
    ])
      place('house', ...v);
    place('station', 42, 65);
    place('tower', -37, 26, 0, 1.18);
    place('tower', 79, 15, 0, 0.93);
    for (const p of [
      [-34, 47],
      [-39, 40],
      [-57, 47],
      [-2, 46],
      [13, 45],
      [-27, 32],
      [-47, 25],
      [-15, 22],
      [43, 34],
      [-62, 43],
    ])
      place('pine', ...p, 0, 1.18);
    return Serra.upgrade({
      nodes: structuredClone(layouts[id]),
      items,
      hills: [],
      density: 75,
      crossings: id === 1 ? [{ track: 0, at: 0.092 }] : [],
    });
  }

  function ground(layout, lines) {
    const bins = new Map();
    for (const { path } of lines)
      for (const p of path) {
        const row = Math.floor(p.z / 16),
          col = Math.floor(p.x / 16);
        for (let x = col - 1; x <= col + 1; x++)
          for (let z = row - 1; z <= row + 1; z++) {
            const key = x + z * 100;
            if (!bins.has(key)) bins.set(key, []);
            bins.get(key).push(p);
          }
      }
    function clearance(x, z, y) {
      let d = 256;
      for (const p of bins.get(Math.floor(x / 16) + Math.floor(z / 16) * 100) || [])
        if (y == null || Math.abs(p.y - y) < 10) d = Math.min(d, (x - p.x) ** 2 + (z - p.z) ** 2);
      return Math.sqrt(d);
    }
    // Index brush stamps locally. Later strokes can cover water or level
    // an existing hill without touching the rest of the terrain.
    const cells = new Map();
    for (const stamp of layout.strokes || []) {
      const [x, z, r] = stamp;
      for (let i = Math.floor((x - r) / 16); i <= Math.floor((x + r) / 16); i++)
        for (let j = Math.floor((z - r) / 16); j <= Math.floor((z + r) / 16); j++) {
          const k = i + j * 100;
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(stamp);
        }
    }
    const at = (x, z) => cells.get(Math.floor(x / 16) + 100 * Math.floor(z / 16));
    function lake(x, z) {
      let shore = original(x, z);
      const stamps = at(x, z);
      if (stamps)
        for (const [a, b, r, kind] of stamps) {
          if (kind === 'water') shore = Math.min(shore, Math.hypot(a - x, b - z) / r);
          if (kind === 'flatten' || kind === 'raise') shore = Math.max(shore, 1.95 - Math.hypot(a - x, b - z) / r);
        }
      return shore;
    }
    function original(x, z) {
      if (layout.biome === 3) return (x + 188 * (layout.flat ? layout.extent : 1)) / 28 + 0.24 * Math.sin(z * 0.06);
      if (layout.flat) return 2;
      return Math.hypot((x + 111) / 54, (z - 7) / 49) + 0.06 * Math.sin(x * 0.14 + z * 0.08);
    }
    function rawHeight(x, z) {
      const shore = T.MathUtils.smoothstep(lake(x, z), 0.83, 1.08);
      if (shore === 0) return -4;
      const outer = T.MathUtils.smoothstep(Math.hypot(x / 185, z / 124) / (layout.extent || 1), 0.76, 1.17);
      let y = layout.flat
        ? 0
        : outer * (10 + 4 * Math.sin(x * 0.07) + 3 * Math.cos(z * 0.11)) +
          0.29 * Math.sin(x * 0.085) * Math.cos(z * 0.146) +
          0.19 * Math.cos(z * 0.24 + x * 0.18);
      for (const [a, b, h] of layout.hills) y += h * Math.max(0, 1 - ((x - a) ** 2 + (z - b) ** 2) / 625) ** 2;
      const stamps = at(x, z);
      if (stamps)
        for (const [a, b, r, kind] of stamps) {
          const strength = Math.max(0, 1 - ((a - x) ** 2 + (b - z) ** 2) / (r * r));
          if (kind === 'flatten') y *= 1 - Math.min(1, strength * 1.8);
          if (kind === 'raise' || kind === 'lower') y += (kind === 'raise' ? 3 : -3) * strength ** 2;
        }
      return -4 + (3.53 + clamp(y, -4, 32)) * shore;
    }
    function sample(x, z, withRoof) {
      const raw = rawHeight(x, z);
      let nearest,
        dist = 256;
      for (const p of bins.get(Math.floor(x / 16) + Math.floor(z / 16) * 100) || []) {
        const ds = (x - p.x) ** 2 + (z - p.z) ** 2;
        if (ds < dist) {
          nearest = p;
          dist = ds;
        }
      }
      if (!nearest) return raw;
      const lateral = Math.sqrt(dist);
      if (withRoof && nearest.coverDepth != null) return Serra.relief.roof(raw, nearest.coverDepth, lateral);
      const fill = (withRoof && nearest.fillHeight) || 0;
      const base = fill > 0 ? fill - 0.55 : -4 + 3.53 * T.MathUtils.smoothstep(lake(x, z), 0.83, 1.08);
      // The 2 m terrain grid needs an extra cell diagonal beside a high
      // cutting, otherwise a triangle can poke through the tunnel walkway.
      const floor = fill > 0 ? 4.4 : 3 + 2.8 * T.MathUtils.smoothstep(raw, 1, 6);
      return T.MathUtils.lerp(base, raw, T.MathUtils.smoothstep(lateral, floor, fill > 0 ? 12 : 14));
    }
    const height = (x, z) => sample(x, z, true);
    const bedHeight = (x, z) => sample(x, z, false);
    return { clearance, height, rawHeight, bedHeight, lake, biome: layout.biome, extent: layout.extent };
  }

  // Safety railing at the raised verges, and route indicators by the turnouts.
  function lineDetails(main, line, land, metal, signals) {
    const { point, length } = main;
    const sign = main.sign;
    const sideAt = (d) => {
      const dir = point(d + 1)
        .sub(point(d - 1))
        .normalize();
      return vec(-dir.z, 0, dir.x);
    };
    const verges =
      line === 0
        ? [[-33, 15, 3.08]]
        : line === 1
          ? [
              [-34, 19, -3.08],
              [47, 108, -3.08],
            ]
          : [];
    for (const branch of main.branches) {
      const start = branch.config.at * length;
      verges.push([start - 42, start - 5, 3 * sign]);
    }
    for (const [a, b, offset] of verges) {
      let prev;
      for (let d = a; d <= b; d += 2.18) {
        const v = point(d).addScaledVector(sideAt(d), offset);
        if (
          land.onRoad(v.x, v.z, 0.7) ||
          v.y > 0.05 ||
          main.tunnelAt(d) ||
          land.lake(v.x, v.z) < 1.09 ||
          land.clearance(v.x, v.z) < 2.72
        ) {
          prev = null;
          continue;
        }
        metal.box(v.x, 0.18, v.z, 0.087, 1.03, 0.09, 0x272b28);
        if (prev) {
          const delta = v.clone().sub(prev);
          const mid = v.clone().lerp(prev, 0.5);
          const yaw = -Math.atan2(delta.z, delta.x);
          metal.box(mid.x, -0.41, mid.z, delta.length() + 0.016, 0.39, 0.48, 0x999487, yaw);
          for (const height of [0.21, 0.69])
            metal.box(mid.x, height, mid.z, delta.length() + 0.035, 0.065, 0.058, 0x373a37, yaw);
        }
        prev = v;
      }
    }
    const indicators = [
      [line === 1 ? 6 : 71, 3.58 * sign, -sign, -1],
      [length * 0.83, 3.43 * sign, sign, -1],
    ];
    for (const [index, branch] of main.branches.entries()) {
      const start = branch.config.at * length;
      const side = 3.55 * branch.config.side * sign;
      indicators.push([start - sign * 15, side, -sign, index]);
      if (!branch.config.spur) indicators.push([start + sign * (branch.length + 17), side, sign, index]);
    }
    for (const link of main.links) indicators.push([link.start - 12 * sign, -3.12 * sign, -sign, -1, link.index]);
    for (const link of main.incoming)
      indicators.push([link.end - 15 * sign, 3.12 * sign, -sign, -1, undefined, link.index]);
    for (const [d, offset, orientation, index, departure, arrival] of indicators) {
      const body = new Batch();
      const pos = point(d).addScaledVector(sideAt(d), offset);
      if (
        land.onRoad(pos.x, pos.z, 0.8) ||
        main.tunnelAt(d) ||
        land.lake(pos.x, pos.z) < 1.04 ||
        land.clearance(pos.x, pos.z) < 2.65
      )
        continue;
      const dir = point(d + 1)
        .sub(point(d - 1))
        .normalize();
      body.box(0, -0.2, 0, 0.5, 0.89, 0.48, 0x958b7a);
      body.box(0, 2, 0, 0.132, 4.45, 0.125, 0x464e4d);
      body.box(0, 3.95, 0, 0.24, 1.9, 0.63, 0x161c1d);
      body.box(0.128, 3.95, 0, 0.04, 1.91, 0.66, 0xada99b);
      body.box(0.158, 3.95, 0, 0.039, 1.854, 0.614, 0x0e1315);
      body.box(0.1, 2.48, 0, 0.1, 0.54, 0.42, 0xf2efdc);
      for (const side of [-1, 1]) body.box(-0.41, 2.13, side * 0.201, 0.037, 4.6, 0.039, 0x485452);
      for (let k = 0; k < 14; k++) body.box(-0.41, 0.24 + k * 0.309, 0, 0.034, 0.036, 0.41, 0x656765);
      for (const height of [3.42, 3.95, 4.48]) {
        body.rod(vec(0.15, height, 0), vec(0.248, height, 0), 0.192, 0x2b3130, 14);
        body.box(0.304, height + 0.19, 0, 0.43, 0.047, 0.446, 0x121519, 0, -0.094);
      }
      const head = body.mesh();
      const lamp = new Batch();
      lamp.rod(vec(0.25, 0, 0), vec(0.265, 0, 0), 0.143, 0xffffff, 16);
      const led = lamp.mesh(new T.MeshBasicMaterial({ color: 0x43ff89 }));
      led.name = 'aspect';
      led.position.y = 4.48;
      led.castShadow = false;
      head.add(led);
      Serra.sign(
        head,
        String(signals.children.length + 1).padStart(2, '0'),
        0.32,
        0.24,
        0.154,
        2.48,
        0,
        Math.PI / 2,
        '#172228'
      );
      head.userData = { line, index, d, departure, arrival };
      head.position.copy(pos);
      head.rotation.y = -Math.atan2(dir.z, dir.x) + (orientation < 0 ? Math.PI : 0);
      signals.add(head);
    }
  }

  function tracks(lines, land) {
    const b = new Batch(),
      ballast = new Batch(),
      rails = new Batch(),
      rng = random(91),
      wire = new Batch();
    const steel = 0xe4e0d9;
    const masts = new T.Group();
    const tunnels = new T.Group();
    for (const line of lines) {
      const { point, length, config } = line;
      if (!config) for (const s of line.tunnels) tunnels.add(Serra.tunnel(line, s, land));
      const step = length / (line.path.length - 1);
      for (let j = 0; j < line.path.length; j++) {
        if (!line.path[j].fillHeight) continue;
        const first = Math.max(0, j - 1);
        while (j < line.path.length && line.path[j].fillHeight) j++;
        const last = Math.min(line.path.length - 1, j);
        if (last > first) tunnels.add(Serra.embankment(line, land, first * step, (last - first) * step));
      }
      const branch = !!config;
      const from = 0,
        to = length;
      // A free siding can cover much more track than its span on the loop.
      const steps = Math.ceil((line.distance ?? (to - from)) / 0.78);
      let last, lastPole;
      for (let i = 0; i <= steps; i++) {
        const d = from + (i * (to - from)) / steps;
        const p = point(d),
          dir = point(d + 0.15)
            .sub(point(d - 0.15))
            .normalize();
        const side = vec(-dir.z, 0, dir.x).normalize(),
          yaw = -Math.atan2(dir.z, dir.x);
        const at = (offset, h) =>
          p
            .clone()
            .addScaledVector(side, offset)
            .setY(p.y + h);
        const bridge = line.bridgeAt(d) > 0.09 || land.lake(p.x, p.z) < 1.04;
        if (i < steps) {
          b.box(
            p.x,
            p.y + (branch ? -0.161 : -0.172),
            p.z,
            0.235,
            0.107,
            2.95,
            color(0x563d30).multiplyScalar(0.73 + rng() * 0.56),
            yaw,
            Math.asin(dir.y)
          );
          for (const s of [-1, 1]) {
            const base = at(s * 0.9, 0);
            b.box(base.x, p.y - 0.09, base.z, 0.19, 0.065, 0.43, 0x352e2b, yaw);
          }
          if (bridge) {
            const slope = Math.asin(dir.y);
            b.box(p.x, p.y - 0.59, p.z, 1.12, 0.62, 4.94, 0x757674, yaw, slope);
            const bottom = land.height(p.x, p.z) - 0.45;
            const height = p.y - 0.82 - bottom;
            // Piers must leave a clear envelope for both tracks and their wires.
            if (
              i % 17 === 0 &&
              height > 0.4 &&
              !land.onRoad(p.x, p.z, 1.5) &&
              (p.y < 10 || land.clearance(p.x, p.z, 0) > 5.2)
            ) {
              b.box(p.x, bottom + height / 2, p.z, 1.62, height, 3.2, 0x928e81, yaw);
              b.box(p.x, p.y - 0.99, p.z, 2.08, 0.5, 4.42, 0xbab2a3, yaw);
              b.box(p.x, bottom + 0.49, p.z, 2.38, 0.99, 3.94, 0x77766f, yaw);
            }
            for (const s of [-1, 1]) {
              const v = at(2.23 * s, 0);
              b.box(v.x, p.y + 0.69, v.z, 1.1, 0.095, 0.12, 0x9e4028, yaw, slope);
              if (i % 3 === 0) b.box(v.x, p.y + 0.22, v.z, 0.14, 0.9, 0.12, 0x80342b, yaw);
            }
          }
        }
        const cross = [
          [-2.42 - rng() * 0.19, -0.57],
          [-1.65, -0.22],
          [1.65, -0.22],
          [2.42 + rng() * 0.19, -0.57],
          ...[-0.9, 0.9].flatMap((a) => [
            [a - 0.073, -0.15],
            [a - 0.073, 0],
            [a + 0.073, 0],
            [a + 0.073, -0.15],
          ]),
        ].map(([x, y]) => at(x, y + (branch ? 0.009 : 0)));
        if (last)
          for (let k = 0; k < 11; k++) {
            if (k === 3 || k === 7) continue;
            const surface = k < 3 ? ballast : k % 4 === 1 ? rails : b;
            surface.quad(
              last[k],
              cross[k],
              cross[k + 1],
              last[k + 1],
              k < 3 ? 0x786f65 : k % 4 === 1 ? steel : 0x593c2d
            );
          }
        last = cross;
        if (branch && config.spur && i === steps) {
          b.box(p.x, p.y + 1.03, p.z, 0.28, 0.35, 3.15, 0xab3028, yaw);
          for (const s of [-1, 1]) {
            const a = at(s * 0.91, 0);
            b.box(a.x, p.y + 0.56, a.z, 0.31, 1.12, 0.28, 0x343534, yaw);
            b.box(a.x, p.y + 1.05, a.z, 0.32, 0.18, 0.63, 0xf6edd7, yaw);
          }
        }
        if (i % 27 !== 0 && i !== steps) continue;
        const poleOffset = branch ? 3.25 * config.side : -3.1;
        const base = at(poleOffset, 0);
        const pole = new Batch();
        pole.box(0, -0.6, 0, 0.4, 1.48, 0.4, 0x88847b);
        pole.box(0, 3.75, 0, 0.095, 7.5, 0.154, 0x383e41);
        const s = -Math.sign(poleOffset);
        pole.box(0, 6.51, s * 1.7, 0.083, 0.081, 4.37, 0x4c5052);
        pole.rod(vec(0, 7.32, 0), vec(0, 6.52, s * 2.88), 0.032, 0x40484a);
        pole.box(0, 6.18, -poleOffset, 0.12, 0.56, 0.12, 0x504f46);
        pole.box(0, 6.39, -poleOffset, 0.29, 0.19, 0.23, 0x773e26);
        const obj = pole.mesh();
        obj.position.copy(base);
        obj.rotation.y = yaw;
        if (
          i < steps &&
          !land.onRoad(base.x, base.z, 0.7) &&
          !line.tunnelAt?.(d) &&
          land.clearance(base.x, base.z, p.y) > 2.55
        )
          masts.add(obj);
        else obj.geometry.dispose();
        if (lastPole) {
          const a = lastPole(0, 5.96),
            end = at(0, 5.96);
          wire.rod(a, end, 0.021, 0x333d3c, 4);
          for (let i = 1; i <= 6; i++) {
            const atWire = (t) =>
              a
                .clone()
                .lerp(end, t)
                .setY(a.y + (end.y - a.y) * t + 0.66 - 1.84 * t * (1 - t));
            wire.rod(atWire((i - 1) / 6), atWire(i / 6), 0.014, 0x333d3c, 4);
            if (i !== 6) wire.rod(a.clone().lerp(end, i / 6), atWire(i / 6), 0.012, 0x404449, 4);
          }
        }
        lastPole = at;
      }
    }
    const signals = new T.Group();
    lines.filter((l) => !l.config).forEach((l, i) => lineDetails(l, i, land, b, signals));
    const roadbed = ballast.mesh(Serra.stones);
    const uv = [];
    for (let i = 0; i < ballast.vertices.length; i += 3)
      uv.push(ballast.vertices[i] / 5.6, ballast.vertices[i + 2] / 5.6);
    roadbed.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return { tunnels, bed: b.mesh(), wires: wire.mesh(), masts, roadbed, signals, rails: rails.mesh(Serra.trackSteel) };
  }
  Object.assign(Serra, { clamp, wrap, random, themes, initial, newLayout, ground, tracks });
})();
