// Ryogoku Kokugikan. +u runs to the right from Kokugikan-dori, +v faces
// the street. Gate, entrance and gallery use separate PLATEAU roof edges.
Tokyo.kokugikan = (() => {
  const { arena, PI, sin, cos, clamp } = Tokyo;
  const yaw = -PI / 2 - 0.236;
  const deck = 6.35;
  const landing = 64,
    foot = 80;
  const point = (u, v) => ({
    x: arena.x + cos(yaw) * u + sin(yaw) * v,
    z: arena.z - sin(yaw) * u + cos(yaw) * v,
  });
  const depth = (p) => (p.x - arena.x) * sin(yaw) + (p.z - arena.z) * cos(yaw);
  // These mapped green polygons are planted beds on the upper floor.
  function onTerrace(p) {
    const u = (p.x - arena.x) * cos(yaw) - (p.z - arena.z) * sin(yaw);
    return Math.abs(u) <= 52 && depth(p) >= 53 && depth(p) <= landing + 1;
  }
  const porcelain = 0xe6e4db,
    bronze = 0xa47a50,
    iron = 0x29282a,
    copper = 0x61978a;
  function lettering(label) {
    label('sumoName', 452, 152, '#471e14', (c, t) => {
      for (let i = 0; i < 130; i++) {
        c.fillStyle = i % 2 ? '#ffc0650c' : '#100b0b28';
        c.fillRect(0, i * 1.23, 452, 0.9);
      }
      t('舘  技  國', 226, 78, 'bold 94px "Yu Mincho",serif', '#dbb47a');
    });
    label('tickets', 520, 72, '#19181e', (_, t) => {
      t('切  符  売  場', 172, 37, 'bold 44px serif', '#e6c68e');
      t('T I C K E T', 404, 40, '28px serif', '#efd29f');
    });
    label('association', 46, 180, '#1f1b1a', (_, t) => {
      [...'日本相撲協会'].forEach((ch, i) => t(ch, 23, 17 + i * 29, 'bold 27px serif', '#e0b576'));
    });
    // A small woodblock-style tournament panel above the left ticket windows.
    label('banzuke', 576, 172, '#e1cdac', (c, t) => {
      c.fillStyle = '#873e32';
      c.fillRect(0, 0, 576, 19);
      t('大　相　撲', 288, 49, 'bold 42px serif', '#472b1c');
      for (let i = 0; i < 38; i++) {
        c.fillStyle = ['#4f5461', '#a8563c', '#36485b', '#af8a57'][i % 4];
        c.fillRect(i * 16, 91 + ((i * 13) % 25), 13, 80);
      }
      for (const side of [-1, 1]) {
        c.save();
        c.translate(288 + side * 131, 84);
        c.scale(-side, 1);
        for (const [x, y, w, h, angle, col] of [
          [-29, 20, 57, 38, -0.45, '#e8b781'],
          [24, -17, 25, 29, 0.1, '#efc696'],
          [16, -39, 26, 11, -0.12, '#242020'],
          [-1, -53, 9, 8, 0, '#242020'],
          [38, 22, 53, 11, -0.1, '#e5b07d'],
          [-46, 51, 56, 14, 0.24, '#26394c'],
        ]) {
          c.beginPath();
          c.ellipse(x, y, w, h, angle, 0, 2 * PI);
          c.fillStyle = col;
          c.fill();
          c.stroke();
        }
        c.restore();
      }
    });
  }

  function hall(f, solid, tile) {
    // The cut corners form narrow hips between the four broad roof faces.
    const ring = (r, cut, y) =>
      [
        [r - cut, r],
        [r, r - cut],
        [r, cut - r],
        [r - cut, -r],
        [cut - r, -r],
        [-r, cut - r],
        [-r, r - cut],
        [cut - r, r],
      ].map(([u, v]) => f.v3(u, y, v));
    const band = (a, b, color, batch = solid) => {
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        batch.quad(a[i], a[j], b[j], b[i], color);
      }
    };
    band(ring(46, 11, 0), ring(46, 11, 17), porcelain, tile);
    for (let i = 0; i < 5; i++) {
      const y = 15.1 + i * 0.63,
        r = 46 + i * 0.56;
      band(ring(r, 11, y), ring(r + 0.56, 11, y + 0.27), 0x5b4132);
      band(ring(r + 0.56, 11, y + 0.27), ring(r + 0.56, 11, y + 0.63), bronze);
    }
    band(ring(48.8, 11, 18.25), ring(49, 11, 19), 0x214b43);
    const slope = (t, lift = 0) => ring(49 - 41.4 * t, 11 - 9 * t, 19 + 15.25 * t + lift);
    for (let i = 0; i < 78; i++) {
      const t = i / 78;
      band(slope(t), slope(t, 0.09), 0x2c594e);
      band(slope(t, 0.09), slope((i + 1) / 78), i % 3 ? copper : 0x689e91);
    }
    const low = slope(0, 0.14),
      high = slope(1, 0.14);
    low.forEach((p, i) => solid.rod(p, high[i], 0.18, 0x3e746a, 6));
    for (let i = 0; i < 7; i++) {
      const y = 34.25 + 0.71 * i;
      band(ring(7.58, 2, y), ring(7.83, 2, y + 0.22), 0x55402b);
      band(ring(7.83, 2, y + 0.22), ring(7.58, 2, y + 0.71), 0xc79757);
    }
    band(ring(7.58, 2, 39.22), ring(0, 0, 39.26), 0xbdb198);
    for (const turn of [0, PI / 2, PI, -PI / 2]) {
      const side = f.face(0, 0, turn);
      const h = turn === PI ? 14.7 : 11.1;
      side.box(0, h / 2, 49.45, 61, h, 7.1, porcelain, tile);
      side.footprint(0, 49.45, 61, 7.1, h);
      side.box(0, h, 49.5, 62, 0.42, 8.8, 0x39655c);
      side.box(0, h + 0.3, 49, 61.8, 0.2, 8.1, copper);
      for (let i = -7; i <= 7; i++) {
        side.window(i * 3.96, h - 2.16, 53.04, 3.71, 3.28, 3, 0x424546, 0x504136);
        side.box(i * 3.96, h - 0.41, 53.11, 3.94, 0.26, 0.18, bronze);
      }
    }
  }

  function terrace(f, solid, tile) {
    const { box, beam, at, v3, footprint } = f;
    const rectangle = (left, right, back, front) => [
      at(left, back),
      at(right, back),
      at(right, front),
      at(left, front),
    ];
    Tokyo.platform(rectangle(-52, 52, -49, landing), () => deck);
    box(0, deck / 2, 7.5, 104, deck, 113, 0xd1cebf, tile);
    // Grid and inset diamonds on the upper concourse.
    box(0, deck - 0.05, 58.5, 103.9, 0.11, 11, 0xc6bfb3);
    for (let i = -15; i <= 15; i++) {
      box(i * 3.3, deck + 0.011, 58.5, 0.083, 0.01, 11, 0x77675d);
      for (let j = 0; j < 3; j++) {
        const x = i * 3.3 + 1.65,
          z = 55.15 + j * 3.3,
          y = deck + 0.013;
        solid.quad(v3(x - 0.31, y, z), v3(x, y, z + 0.31), v3(x + 0.31, y, z), v3(x, y, z - 0.31), 0x827267);
      }
    }
    for (let j = 0; j <= 3; j++) box(0, deck + 0.012, 53.5 + j * 3.3, 103, 0.01, 0.083, 0x77675d);
    box(0, deck + 0.28, 58.5, 10, 0.56, 2.8, 0x655e53);
    box(0, deck + 0.59, 58.5, 9.5, 0.08, 2.4, 0x465461);
    footprint(0, 58.5, 10, 2.8, deck + 0.6);
    footprint(0, landing - 0.3, 64, 0.6, deck + 1);
    footprint(0, -48.8, 104, 0.4, deck + 1);
    for (const s of [-1, 1]) {
      const edge = f.face(52 * s, 0, (s * PI) / 2);
      edge.box(0, deck + 0.43, -0.24, 97.8, 0.86, 0.48, porcelain, tile);
      for (let j = 0; j < 15; j++) edge.window(s * (-62 + j * 1.44), 3.73, 0.01, 0.48, 3.5, 1, 0x434444);
      footprint(51.8 * s, 7.5, 0.4, 113, deck + 1);
      box(s * 19, deck + 0.35, 56.5, 14, 0.7, 4.6, 0x726455);
      box(s * 19, deck + 0.79, 56.5, 13.7, 0.21, 4.3, 0x4e6638);
      footprint(s * 19, 56.5, 14, 4.6, deck + 1);
      for (let j = -3; j <= 3; j++) f.bush(s * 19 + j * 1.7, 56.5, 1.23, 0.94, deck + 0.83);
      const lift = f.face(s * 30.5, 61);
      lift.box(0, deck + 1.51, 0, 3.45, 3.02, 3.62, 0x5c7472);
      lift.footprint(0, 0, 3.45, 3.62, deck + 3.02);
      for (const angle of [0, PI / 2, PI, -PI / 2])
        lift.face(0, 0, angle).window(0, deck + 1.54, 1.82, 3.5, 2.89, 3, 0x719b9b, 0x808f8c);
      // Two flights and a level resting strip. Use the same profile for
      // walking, the treads and both parapets.
      const x = 42 * s,
        rise = deck - 0.15;
      const sections = [
        [landing, 71, 20],
        [71, 73, 1],
        [73, foot, 20],
      ];
      const stairHeight = (v) => deck - (rise * (clamp(v - landing, 0, 7) + clamp(v - 73, 0, 7))) / 14;
      Tokyo.platform(rectangle(x - 9.5, x + 9.5, landing - 0.01, foot), (p) => stairHeight(depth(p)));
      for (const [start, end, count] of sections) {
        const step = (end - start) / count;
        for (let i = 0; i < count; i++) {
          const v = start + i * step,
            y = stairHeight(v);
          box(x, y / 2, v + step / 2, 19, y, step, i % 3 ? 0xb4b0aa : 0xafaead);
          box(x, y - 0.024, v + step, 19, 0.048, 0.032, 0x737374);
        }
        for (const u of [x - 9.5, x + 9.5]) {
          const y0 = stairHeight(start) + 0.82,
            y1 = stairHeight(end) + 0.82;
          for (const a of [u - 0.36, u + 0.36])
            tile.quad(v3(a, 0, end), v3(a, 0, start), v3(a, y0, start), v3(a, y1, end), porcelain);
          solid.quad(
            v3(u - 0.36, y0, start),
            v3(u - 0.36, y1, end),
            v3(u + 0.36, y1, end),
            v3(u + 0.36, y0, start),
            0xc7c4bf,
          );
          beam([u, y0 + 0.24, start], [u, y1 + 0.24, end], 0.045, 0xb6b8b6);
          for (let v = start; v < end; v += 2)
            beam([u, stairHeight(v) + 0.81, v], [u, stairHeight(v) + 1.06, v], 0.035, 0x848687);
        }
      }
      for (const u of [x - 9.5, x + 9.5]) {
        footprint(u, (landing + foot) / 2, 0.72, foot - landing, deck + 0.85);
        box(u, 0.48, foot, 0.72, 0.97, 0.08, porcelain, tile);
        beam([u, 0.96, foot], [u, 1.21, foot], 0.035, 0x848687);
      }
    }
  }

  function entrance(f, solid, tile, bulbs, light) {
    const { box, beam, sign, pane, v3, at } = f;
    box(0, 2.7, 0, 24, 5.4, 0.16, iron);
    for (let i = -7; i < 7; i++) {
      const u = (i + 0.5) * 1.65;
      pane(u, 1.68, 0.1, 1.48, 2.85, 0x262e30);
      pane(u, 3.97, 0.1, 1.55, 1.35, 0x394747);
      box(u, 1.33, 0.16, 1.56, 0.057, 0.078, iron);
      beam([u + 0.57, 1.1, 0.21], [u + 0.57, 1.57, 0.21], 0.026, 0x969588);
    }
    for (const s of [-1, 1]) {
      box(s * 8.31, 2.51, 0.55, 1, 5, 1.1, 0xb5b1a9, tile);
      box(s * 22.2, 2.25, 1, 20.4, 4.5, 2.05, porcelain, tile);
      f.footprint(22.2 * s, 1, 20.4, 2.05, 5);
      f.footprint(8.31 * s, 0.55, 1, 1.1, 5);
    }
    // Close off the top landing without blocking the path beneath the canopy.
    f.footprint(0, 0.09, 24, 0.18, 5.4);
    box(0, 3.99, 0.24, 3.47, 1.32, 0.2, 0x36281d);
    sign('sumoName', 0, 3.99, 0.35, 3.35, 1.22);
    // Sweep the patinated canopy and bronze fascia over the raised central arch.
    const lift = (u) => 1.07 * (1 - Tokyo.smoothstep(Math.abs(u), 4.6, 7.2));
    const profile = [
      [0, 3.88],
      [3.8, 3.88],
      [4.1, 4.01],
      [4.1, 4.17],
      [4.32, 4.25],
      [4.32, 4.38],
      [4.52, 4.47],
      [4.52, 4.6],
      [4.65, 4.67],
      [4.65, 5.19],
      [-0.7, 6.22],
    ];
    const colors = [
      0x7b5638,
      0x543820,
      bronze,
      0x785333,
      0xb68a57,
      0x755135,
      0xbb8954,
      0xd69d4e,
      0x406f62,
      copper,
    ];
    function strip(x, [a, y], [b, h]) {
      return [v3(x, y + lift(x), a), v3(x, h + lift(x), b)];
    }
    // Subdivide only at the two curved shoulders.
    const xs = [-32.5, -7.25];
    for (let j = 1; j <= 11; j++) xs.push(-7.25 + 0.25 * j);
    xs.push(
      ...xs
        .slice()
        .reverse()
        .map((x) => -x),
    );
    for (let i = 1; i < xs.length; i++) {
      for (let j = 0; j < colors.length; j++) {
        const [a, b] = strip(xs[i - 1], profile[j], profile[j + 1]);
        const [c, d] = strip(xs[i], profile[j], profile[j + 1]);
        solid.quad(a, c, d, b, colors[j]);
      }
    }
    for (let i = -3; i <= 3; i++) {
      box(i * 1.4, 4.936, 2.6, 0.34, 0.04, 0.17, 0xffedc9, bulbs);
      if (i % 3 === 0) light.lamps.add(at(i * 1.4, 2.6), 4.83, 0xffdc9a, 18, 6);
    }
    box(0, deck + 0.44, -0.5, 57.9, 0.88, 0.51, 0x635045);
    box(0, deck + 0.94, -0.5, 57.9, 0.28, 0.72, 0x38532b);
  }

  // Find the mapped edge before laying the paving, racks and planters.
  function curb(u) {
    let lo = 85,
      hi = 125;
    for (let i = 0; i < 11; i++) {
      const v = (lo + hi) / 2;
      if (Tokyo.floor(point(u, v))) lo = v;
      else hi = v;
    }
    return lo;
  }

  function gate(f, tile, bulbs, light) {
    const { box, beam, sign, at, footprint } = f;
    box(0, 4.34, 94.4, 30, 0.52, 8.9, 0xd6ccb8);
    box(0, 4.61, 94.4, 31, 0.21, 9.6, 0x24463e);
    box(0, 6.04, 94.4, 31.3, 0.28, 0.54, 0x31584f);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 22; i++) {
        const y = 6.03 - i * 0.059;
        const v = 94.4 + s * i * 0.22;
        box(0, y, v, 31, 0.105, 0.25, i % 2 ? 0x70a390 : copper);
      }
      box(10.5 * s, 2.06, 94.4, 8, 4.12, 7.7, porcelain, tile);
      box(10.5 * s, 0.58, 94.4, 8.22, 0.92, 7.95, 0xe8e5da, tile);
      box(10.5 * s, 1.08, 94.4, 8.34, 0.1, 8.1, 0xb6b1aa);
      footprint(10.5 * s, 94.4, 8.22, 8, 4.1);
      f.window(10.5 * s, 1.69, 98.28, 4.76, 1.03, 3, 0x879491, iron, true);
      box(10.5 * s, 2.84, 98.33, 5.02, 1.3, 0.16, iron);
      if (s < 0) sign('banzuke', 10.5 * s, 2.85, 98.42, 4.93, 1.21);
      else {
        sign('association', 7.38, 2.26, 98.29, 0.55, 2.15);
        for (let i = 0; i < 3; i++) box(10.5, 2.52 + i * 0.26, 98.42, 4.55, 0.11, 0.02, 0x444147);
      }
      sign('tickets', 10.5 * s, 3.64, 98.31, 4.91, 0.62);
      beam([14.12 * s, 0.15, 98.52], [14.12 * s, 4.54, 98.52], 0.077, bronze);
      f.face(s * 6.48, 94, (-s * PI) / 2).window(0, 1.84, 0.03, 2.61, 1.49, 3, 0x343438);
      // Sliding gates left open so pedestrians can cross the forecourt.
      const x = s * 4.95;
      for (const y of [0.25, 2.34]) box(x, y, 94.7, 3.24, 0.11, 0.12, iron);
      for (let i = -9; i <= 9; i++) box(x + i * 0.174, 1.31, 94.7, 0.074, 2.22, 0.09, iron);
      footprint(x, 94.7, 3.24, 0.12, 2.4);
      box(s * 2.44, 4.05, 94.6, 0.76, 0.08, 0.35, 0xfff1ce, bulbs);
      light.lamps.add(at(2.44 * s, 94.6), 3.9, 0xffe7c5, 14, 6);

      for (let i = 0; i < 5; i++) {
        const u = s * (5.8 + i * 2.21);
        const v = curb(u) - 0.92;
        const path = [
          [-0.4, 0.13],
          [-0.4, 0.66],
          [-0.31, 0.76],
          [0.31, 0.76],
          [0.4, 0.66],
          [0.4, 0.13],
        ];
        for (let j = 1; j < path.length; j++) {
          const p = ([x, y]) => [u + x, y, v + 0.25 * x];
          beam(p(path[j - 1]), p(path[j]), 0.045, 0xb4b1aa);
        }
        footprint(u, v, 0.83, 0.09, 0.76);
      }
    }
    box(0, 0.145, 106.3, 0.57, 0.028, 10.8, 0xdebb70);
    for (let i = -2; i <= 2; i++) box(i * 0.1, 0.163, 106.3, 0.025, 0.012, 10.8, 0xf8cd65);
    const crossing = f.face(-2.35, 120.96, -0.255);
    for (let i = -8; i <= 8; i++) crossing.box(0, 0.016, i, 4.25, 0.008, 0.48, 0xe4e3db);
  }

  // The two wings follow Kokugikan-dori, which bends across the site.
  // Keep a continuous public pavement outside the ticket line.
  const fences = [
    [
      [-14.5, 95],
      [-23, 94],
      [-36, 89],
      [-51.8, 86],
      [-51.8, foot],
    ],
    [
      [14.5, 95],
      [19, 95],
      [19, 104],
      [36, 108],
      [51.8, 111],
      [51.8, foot],
    ],
  ];

  function perimeter(f, solid) {
    // Low granite seats and beds at the road edge, outside the walking lane.
    for (const u of [-41, -26, 20, 33, 46]) {
      const slope = (curb(u + 3) - curb(u - 3)) / 6;
      const bed = f.face(u, curb(u) - 1.66, -Math.atan(slope));
      bed.box(0, 0.3, 0, 6.4, 0.33, 1.38, 0x97918a);
      bed.box(0, 0.48, 0, 6.1, 0.06, 1.14, 0x56623a);
      bed.footprint(0, 0, 6.4, 1.38, 0.61);
      bed.box(1.93, 0.54, -0.45, 2.34, 0.16, 0.65, 0x777875);
      for (let i = 0; i < 6; i++) bed.bush(-2.63 + i * 0.59, 0, 0.47, 0.43, 0.48);
      for (let i = 0; i < 21; i++) {
        const x = -2.82 + i * 0.17,
          y = 0.91 + 0.048 * sin(i * 4);
        bed.box(x, y, 0.24 * sin(i * 7), 0.114, 0.084, 0.106, [0xe08478, 0xf9dfa9, 0xedb935][i % 3]);
      }
      if (u === 33 || u === -26) bed.tree(-1, 0, 1.48);
    }
    const steel = 0x465260;
    for (const line of fences) {
      for (let j = 1; j < line.length; j++) {
        const [u, v] = line[j - 1],
          [x, z] = line[j];
        const side = f.face(u, v, Math.atan2(v - z, x - u));
        const w = Math.hypot(x - u, z - v),
          n = Math.ceil(w / 0.125);
        side.footprint(w / 2, 0, w, 0.29, 1.76);
        side.box(w / 2, 0.29, 0, w, 0.33, 0.32, 0x999893);
        for (const y of [0.56, 1.54]) side.box(w / 2, y, 0, w, 0.075, 0.084, steel);
        for (let i = 0; i < n; i++) {
          const post = i % 16 === 0;
          side.box(
            (w * i) / n,
            1.09,
            0,
            post ? 0.082 : 0.031,
            post ? 1.39 : 1.28,
            post ? 0.082 : 0.041,
            steel,
          );
        }
      }
    }
    for (const [x, z, w] of [
      [28, 104.9, 15],
      [43.5, 108.15, 14],
    ]) {
      const hedge = f.face(x, z, -0.21);
      hedge.box(0, 0.48, 0, w, 0.69, 1.29, 0x405338);
      hedge.footprint(0, 0, w, 1.29, 0.86);
      for (let u = -w / 2 + 0.72; u < w / 2; u += 1.26) hedge.bush(u, 0, 0.89, 0.81, 0.45);
    }
    // Extend the garden up to the splayed edge of the fence.
    solid.quad(f.v3(33, 0.2, 104), f.v3(33, 0.2, 105.4), f.v3(51, 0.2, 109.25), f.v3(51, 0.2, 104), 0x405338);
    // Planting stays inside the railings, with a clear route across the court.
    for (const [u, v, w, d] of [
      [-22, 90, 12, 3.3],
      [22, 101, 4, 4.3],
      [41.5, 101.8, 19, 6],
      [44, 95.8, 13, 5.8],
    ]) {
      f.box(u, 0.28, v, w, 0.32, d, 0x867f71);
      f.box(u, 0.45, v, w - 0.22, 0.04, d - 0.22, 0x455033);
      f.footprint(u, v, w, d, 0.48);
      for (let i = 0.9; i < w; i += 1.5) f.bush(u - w / 2 + i, v + d / 2 - 1, 0.9, 0.98, 0.46);
    }
    for (const [x, z, size] of [
      [-24, 90, 1.32],
      [-18, 90, 1.08],
      [21, 101, 1.11],
      [36, 101, 1.28],
      [41, 95, 1.96],
      [47, 97, 2.28],
      [49, 102, 1.65],
    ])
      f.tree(x, z, size);
  }

  // Taiko yagura, just inside the right-hand fence. A tapered timber frame
  // with projecting crossbars, diagonal shores and a small hipped copper roof.
  function yagura(f, solid) {
    const timber = 0x332d28,
      shade = 0x24201f;
    f.footprint(0, 0, 6.5, 6.5, 18.8);
    f.box(0, 0.31, 0, 6.5, 0.42, 6.5, 0x87827a);
    f.box(0, 1.28, 0, 2.24, 1.6, 2.24, shade);
    for (const y of [4.9, 9.3, 13.7, 17.15]) {
      const w = 4.29 - y * 0.068;
      f.box(0, y, 0, w, 0.17, w, shade);
    }
    for (let i = 0; i < 4; i++) {
      const side = f.face(0, 0, (i * PI) / 2);
      side.beam([1.93, 0.47, 1.93], [1.25, 18.1, 1.25], 0.138, timber, 8);
      side.beam([2.92, 0.49, 2.92], [-2.27, 14.65, 1.59], 0.129, timber, 8);
      side.beam([-2.81, 0.49, 2.81], [2.18, 14.65, 1.48], 0.115, shade, 8);
      side.beam([0.89, 0.5, 0.89], [0.89, 18, 0.89], 0.074, shade);
      for (let j = 0; j < 33; j++) {
        const y = 1.36 + j * 0.51,
          r = 2.02 - y * 0.039;
        side.box(0, y, r, 2 * r + 0.52, 0.068, 0.085, timber);
      }
      for (let j = 0; j < 4; j++) {
        const y = 1.9 + j * 3.84;
        side.beam([-0.89, y, 0.89], [0.89, y + 3.84, 0.89], 0.052, 0x615343);
      }
      const { v3 } = side;
      solid.quad(
        v3(-2.24, 18.12, 2.24),
        v3(2.24, 18.12, 2.24),
        v3(0.18, 18.8, 0.18),
        v3(-0.18, 18.8, 0.18),
        copper,
      );
      side.box(0, 18.07, 2.19, 4.48, 0.14, 0.13, 0x28463e);
    }
    f.box(0, 18, 0, 4.4, 0.15, 4.4, timber);
    f.box(0, 18.82, 0, 0.4, 0.14, 0.4, 0x375550);
    for (let i = 0; i < 44; i++) f.box(0, 1.94 + i * 0.34, 0.89, 0.64, 0.047, 0.07, 0x817362);
    for (const u of [-0.34, 0.34]) f.box(u, 9.4, 0.89, 0.06, 15.4, 0.08, timber);
  }

  function paving(f, light, rng) {
    const { T, Batch } = Tokyo;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const c = canvas.getContext('2d');
    c.fillStyle = '#99968f';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const size = 512 / 12;
        const tone = 214 + Math.floor(rng() * 31);
        c.fillStyle = 'rgb(' + [tone, tone - 2, tone - 4].join(',') + ')';
        c.fillRect(i * size, j * size, size - 1.2, size - 1.2);
      }
    const surface = light.snowpack.details(0.2);
    surface.map = new T.CanvasTexture(canvas);
    surface.map.colorSpace = T.SRGBColorSpace;
    surface.map.wrapS = surface.map.wrapT = T.RepeatWrapping;
    surface.map.anisotropy = 8;
    const batch = new Batch(),
      uv = [];
    for (let i = -52; i < 52; i++) {
      const a = curb(i) - 0.45,
        b = curb(i + 1) - 0.45;
      const start = i < -32 || i >= 32 ? foot : landing;
      function strip(left, right, endL, endR, col, scale = 1) {
        const corners = [
          [i, left],
          [i, endL],
          [i + 1, endR],
          [i + 1, right],
        ];
        batch.quad(...corners.map(([u, v]) => f.v3(u, 0.148, v)), col);
        for (const [u, v] of corners) uv.push(u / scale, (v - start) / scale);
      }
      strip(start, start, a - 8, b - 8, 0xedeae5, 8);
      strip(a - 8, b - 8, a - 7.6, b - 7.6, 0x9a8476, 3);
      const tint = i % 4 === 0 ? 0xc4aba0 : 0xc8beb3;
      strip(a - 7.6, b - 7.6, a - 2.6, b - 2.6, tint, 3);
      strip(a - 2.6, b - 2.6, a - 2.29, b - 2.29, 0xa78a7c, 3);
      strip(a - 2.29, b - 2.29, a, b, 0xb3aaa1, 3);
    }
    // Diagonal inlay only along the central approach to the glass doors.
    for (let i = 0; i < 5; i++)
      for (const s of [-1, 1]) {
        const v = 65 + i * 5;
        for (const x of [-5, 0]) {
          const a = s < 0 ? x : x + 5,
            b = s < 0 ? x + 5 : x;
          batch.quad(
            f.v3(a - 0.12, 0.155, v),
            f.v3(b - 0.12, 0.155, v + 5),
            f.v3(b + 0.12, 0.155, v + 5),
            f.v3(a + 0.12, 0.155, v),
            0x8f8c87,
          );
          uv.push(0, 0, 0, 1, 0.03, 1, 0.03, 0);
        }
      }
    const mesh = batch.mesh(surface);
    mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    mesh.castShadow = false;
    return mesh;
  }

  function build({ site, label, light }) {
    lettering(label);
    const { side, solid, tile, bulbs, finish, rng } = site(
      'Kokugikan',
      arena.x,
      arena.z,
      660,
      light.snowpack.details(40),
    );
    const f = side(arena.x, arena.z, yaw);
    hall(f, solid, tile);
    terrace(f, solid, tile);
    entrance(f.face(0, landing), solid, tile, bulbs, light);
    gate(f, tile, bulbs, light);
    perimeter(f, solid);
    yagura(f.face(28, 100.5), solid);
    finish(paving(f, light, rng));
  }
  return { point, build, fences, onTerrace };
})();
