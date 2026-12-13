// Edo-Tokyo Museum. The long axis follows the Sōbu tracks. Local +v is
// west towards the Kokugikan, +u is right when facing the museum entrance.
// Roof sections and the podium outline follow the two PLATEAU buildings
// bd9051ca and e313a5bf. Heights are relative to the street, in metres.
Tokyo.museum = (() => {
  const { T, Batch, PI, cos, sin, clamp } = Tokyo;
  const origin = { x: -536.95, z: 725.05 },
    yaw = -PI / 2 - 0.236;
  const co = cos(yaw),
    si = sin(yaw);
  const point = (u, v) => ({ x: origin.x + co * u + si * v, z: origin.z - si * u + co * v });
  const deck = 7.7,
    stairLength = 19.2;
  const outline = [
    [-33.7, -80.4],
    [33.7, -80.4],
    [33.7, -73],
    [40, -73],
    [46, -48],
    [52.6, -10],
    [56, 31],
    [60, 131],
    [54.7, 131],
    [55.3, 146.9],
    [39.1, 146.9],
    [39.1, 121.9],
    [29.9, 121.9],
    [29.9, 156.3],
    [21.6, 156.3],
    [21.6, 165],
    [29.8, 165],
    [29.8, 171.2],
    [-16.7, 171.2],
    [-16.7, 145],
    [-18.7, 145],
    [-18.7, 135],
    [-18.7, 127.4],
    [-73.4, 127.4],
    [-73.4, 116.3],
    [-65.1, 116.3],
    [-65.1, 118.4],
    [-55.5, 118.4],
    [-55.5, 91.1],
    [-64.9, 91.1],
    [-64.9, 93.3],
    [-73.3, 93.3],
    [-73.3, 82.5],
    [-18.7, 82.5],
    [-18.7, 80.4],
    [-33.7, 80.4],
  ];

  function graphics(label) {
    function mark(c, x, y, r) {
      c.save();
      c.translate(x, y);
      c.scale(r, r);
      c.beginPath();
      c.arc(0, 0, 1, 0.18 * PI, 0.82 * PI, true);
      c.arc(0, 0, 0.72, 0.77 * PI, 0.23 * PI);
      c.fillStyle = '#ae4a26';
      c.fill();
      c.beginPath();
      c.arc(-0.12, 0.2, 0.51, 0.06 * PI, 0.84 * PI, true);
      c.closePath();
      c.fillStyle = '#111e2b';
      c.fill();
      c.restore();
    }
    const name = '江戸東京博物館';
    label('edo', 1120, 130, null, (c, t) => {
      mark(c, 67, 71, 56);
      [...name].forEach((ch, i) =>
        t(ch, 191 + i * 143, 67, '900 113px "Hiragino Kaku Gothic ProN",sans-serif', '#10141e', 130),
      );
    });
    label('edoGuide', 608, 112, '#fbfaf6', (c, t) => {
      mark(c, 32, 50, 29);
      t(name, 181, 42, '900 34px sans-serif', '#141724', 232);
      t('EDO-TOKYO MUSEUM', 178, 79, 'bold 19px Arial', '#131722', 223);
      c.fillStyle = '#c32428';
      c.fillRect(310, 0, 302, 112);
      t('➜', 347, 55, 'bold 52px sans-serif', 'white', 59);
      t('常設展示室・チケットうりば', 488, 41, 'bold 20px sans-serif', 'white', 216);
      t('Permanent Exhibition Area · Ticket Counter', 488, 74, 'bold 13px Arial', 'white', 216);
    });
    label('edoDoor', 360, 96, '#242c3a', (_, t) => {
      t('江戸東京博物館', 180, 29, 'bold 34px sans-serif', 'white');
      t('EDO-TOKYO MUSEUM', 180, 71, 'bold 22px Arial', '#e4e7ec');
    });
  }

  const deckRing = outline.map(([u, v]) => point(u, v));
  function plaza(f, skin) {
    const ring = deckRing;
    Tokyo.platform(ring, () => deck);
    const verts = outline.map(([u, v]) => f.v3(u, deck, v));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(
      outline.map((p) => new T.Vector2(...p)),
      [],
    )) {
      const base = skin.vertices.length / 3;
      for (const i of [a, c, b]) {
        skin.vertices.push(...verts[i].toArray());
        skin.colors.push(0.61, 0.613, 0.588);
      }
      skin.indices.push(base, base + 1, base + 2);
    }
    // Both stairs start at a gap in the parapet. Mesh and floor query use
    // the same descent so the camera stays on the steps from either end.
    function stairs(s, width) {
      const top = s.at(0, 0),
        dir = s.at(0, 1);
      const ramp = [
        s.at(-width / 2, -0.03),
        s.at(width / 2, -0.03),
        s.at(width / 2, stairLength),
        s.at(-width / 2, stairLength),
      ];
      Tokyo.platform(ramp, (p) => {
        const d = (p.x - top.x) * (dir.x - top.x) + (p.z - top.z) * (dir.z - top.z);
        return deck - (deck - 0.13) * clamp(d / stairLength, 0, 1);
      });
      for (let j = 0; j < 48; j++) {
        const y = deck - ((deck - 0.13) * j) / 48;
        s.box(0, y / 2, (j + 0.5) * 0.4, width, y, 0.4, 0xb5b5af);
        s.box(0, y - 0.017, (j + 1) * 0.4, width, 0.034, 0.035, 0x737678);
      }
      for (const x of [0, -width / 2, width / 2]) {
        s.beam([x, deck + 0.95, 0], [x, 1.08, stairLength], 0.06, 0x70777d);
        s.footprint(x, stairLength / 2, 0.125, stairLength, deck + 1);
        for (let j = 0; j <= 12; j++) {
          const y = deck - ((deck - 0.13) * j) / 12;
          s.beam([x, y, j * 1.6], [x, y + 0.95, j * 1.6], 0.044, 0x73797e);
        }
      }
    }
    for (let i = 0; i < outline.length; i++) {
      const [u, v] = outline[i],
        [x, z] = outline[(i + 1) % outline.length];
      const length = Math.hypot(x - u, z - v);
      const edge = f.face((u + x) / 2, (v + z) / 2, Math.atan2(z - v, u - x));
      edge.box(0, deck / 2, -0.15, length, deck, 0.3, 0xa6a8a7, skin);
      if ((v === 121.9 && z === 121.9) || (u === -18.7 && v === 145)) {
        stairs(edge, length);
        continue;
      }
      edge.box(0, deck + 0.49, -0.13, length, 0.98, 0.29, 0xbec1bd, skin);
      edge.box(0, deck + 1, -0.13, length, 0.085, 0.34, 0x666f73);
      edge.footprint(0, -0.13, length, 0.3, deck + 1);
      if (length > 14) {
        edge.box(0, 3.72, 0.03, length - 0.55, 3.12, 0.14, 0x5b6367);
        for (let x = 1.4; x < length - 0.5; x += 2.3)
          edge.box(x - length / 2, 3.72, 0.11, 0.15, 3.2, 0.12, 0x9c9fa0);
      }
    }
    // Pale paving bands and a tactile route from the station stairs.
    for (let x = -16; x < 50; x += 8) f.box(x, deck + 0.004, 102, 0.46, 0.008, 39, 0xd1d3cf);
    for (let z = 82; z <= 121; z += 8) f.box(15, deck + 0.005, z, 66, 0.01, 0.41, 0xd8d8d4);
    for (const [u, v, w, d] of [
      [34.5, 110, 0.36, 23.8],
      [21, 98.25, 27.35, 0.36],
      [7.5, 58, 0.36, 80.4],
    ]) {
      f.box(u, deck + 0.019, v, w, 0.035, d, 0xd9ac4c);
      for (const k of [-0.11, 0, 0.11])
        f.box(
          u + (w < 1 ? k : 0),
          deck + 0.045,
          v + (w > 1 ? k : 0),
          w < 1 ? 0.036 : w,
          0.015,
          d < 1 ? 0.036 : d,
          0xf5ce72,
        );
    }
    for (const [u, v, w, d] of [
      [-11, 115, 16, 5],
      [25.7, 120, 8, 2.6],
      [49, 103, 5, 16],
      [46, 61, 5, 34],
      [-36, 99, 16, 7],
    ]) {
      f.box(u, deck + 0.46, v, w, 0.92, d, 0xb1b1a8, skin);
      f.box(u, deck + 0.93, v, w - 0.28, 0.15, d - 0.28, 0x525840);
      f.footprint(u, v, w, d, deck + 1);
      const n = Math.floor(Math.max(w, d) / 2);
      for (let i = 0; i < n; i++)
        f.bush(
          u + (w > d ? 2 * i - n + 1 : 0),
          v + (d > w ? 2 * i - n + 1 : 0),
          1.86 + sin(i * 5) * 0.57,
          1.57,
          deck + 0.95,
        );
    }
    f.sign('edoGuide', -8.2, deck + 0.53, 117.52, 5.6, 0.82);
    f.sign('edoGuide', 26.5, deck + 0.51, 121.32, 5.6, 0.82);
    for (const [u, v] of [
      [-8, 119],
      [16, 115],
      [15, 94],
      [4, 85],
      [-10, 80],
      [27, 90],
      [43, 90],
      [37, 70],
    ]) {
      f.box(u, deck + 0.21, v, 3.78, 0.42, 0.82, 0xafa9a3, skin);
      f.footprint(u, v, 3.78, 0.82, deck + 0.42);
    }
    // Paths on the public deck are separate from the vehicle graph.
    for (const [a, b, c, d] of [
      [0, 147, 0, 23],
      [10, 121, 10, 20],
      [-6, 99, -6, 27],
      [39, 103, 39, 5],
      [32, 106, -22, 106],
      [-11, 73, 30, 73],
    ]) {
      const p = point(a, b),
        q = point(c, d);
      Tokyo.paths.push(Tokyo.path([10 * p.x, 10 * p.z, 10 * q.x, 10 * q.z]));
    }
  }

  function gallery(f, solid, skin, bulbs) {
    const { box, v3 } = f;
    const pearl = 0xf1f2f3,
      porcelain = 0xe5e8ec,
      reveal = 0x414a53,
      edge = 0x69737d;
    // Four hollow-looking service cores and the recessed, coffered soffit.
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const u = 26.55 * s,
          v = 32.7 * t;
        box(u, 18.71, v, 14.25, 22.1, 17.55, 0xbbbcb8, skin);
        f.footprint(u, v, 14.25, 17.55, 30);
        const core = f.face(u, v, t > 0 ? 0 : PI);
        core.box(0, 17.25, 8.82, 12.6, 15.5, 0.17, 0x45515a);
        for (let j = 0; j < 10; j++) core.box(0, 10 + j * 1.57, 8.94, 12.7, 0.085, 0.11, 0xadb6b9);
        for (const x of [-6.34, -2.9, 3, 6.34]) core.box(x, 17.28, 8.96, 0.19, 15.69, 0.24, 0xb8b9b5);
        core.box(1, deck + 1.32, 8.89, 5.48, 2.63, 0.2, 0x262f37);
        core.sign('edoDoor', 1, deck + 2.2, 9.02, 4.19, 0.87);
        const outer = f.face(33.69 * s, v, (s * PI) / 2);
        outer.box(0, 18.65, 0, 17.56, 22, 0.13, 0xe6e7e3, skin);
        for (const x of [-3, 0, 3]) {
          outer.box(x, 18.7, 0.087, 0.87, 17.4, 0.08, 0xadb8be);
          outer.box(x, 18.7, 0.14, 0.61, 17.11, 0.04, 0xe5e8e5);
        }
        // Outer side beams return around the ends, leaving a deep black slot.
        box(s * 32.64, 27.6, t * 57, 2.04, 3.58, 31.6, porcelain, skin);
        box(s * 28.56, 27.25, t * 57.6, 6.26, 0.41, 32.18, 0x25303a);
        for (let i = 0; i < 7; i++) box(s * 28.56, 26.89, t * (43 + 4.3 * i), 6.2, 0.37, 0.16, 0x4b565d);
        for (let i = 0; i < 3; i++) box(s * (26 + i * 2.5), 26.82, t * 57.5, 0.16, 0.22, 32.12, 0x242b32);
        box(s * 27.4, 27.6, t * 72.65, 12.45, 3.58, 2.46, pearl, skin);
        box(s * 30.38, 29.45, t * 56, 6.18, 0.27, 34.66, 0x303943);
        for (const x of [-6.5, 6.5]) core.box(x, 16.77, 9.15, 1.13, 18, 0.99, 0xb0aeaa, skin);
        core.box(0, 8.33, 9.36, 6.38, 1.25, 0.72, 0xaca8a2, skin);
        core.sign('edoGuide', 0, 8.25, 9.75, 5.3, 0.8);
        for (let j = -2; j <= 2; j++) core.box(5.02, 17.3 + j * 2.61, 9.02, 2.33, 0.09, 0.17, 0xd7d7ce);
      }
    box(0, 26.27, 0, 50.9, 7.24, 150.5, porcelain, skin);
    box(0, 29.73, 0, 66.7, 0.59, 149, 0x343c45);
    box(0, 27.68, 0, 66.8, 3.59, 47.88, porcelain, skin);
    for (let j = -3; j <= 3; j++) box(j * 8.42, 22.52, 0, 0.26, 0.26, 150.36, 0x535960);
    for (let j = -9; j <= 9; j++) {
      box(0, 22.51, 8.34 * j, 50.92, 0.29, 0.23, 0x535960);
      for (const u of [-20.98, -12.62, 12.62, 20.98]) {
        const v = (j + 0.5) * 8.34;
        if (j === 9) continue;
        box(u, 22.6, v, 1.29, 0.14, 0.62, 0x414d54);
        if (j % 2 === 0) box(u, 22.508, v, 1.12, 0.047, 0.45, 0xffedcb, bulbs);
      }
    }
    // Clipped tiers, with the eaves falling from 47.5 to 35.4 metres.
    // Build the long walls in horizontal courses against the roof profile.
    const extent = (y) => (y < 35.4 ? 80.35 : y < 47.5 ? 80.35 - (y - 35.4) * 2.51 : 50);
    box(0, 32.08, 0, 66.7, 4.15, 160.5, pearl, skin);
    box(0, 34.73, 0, 66.7, 1.4, 158.59, 0x9fabb4, skin);
    for (const s of [-1, 1]) {
      const end = f.face(0, s * 80.35, s === 1 ? 0 : PI);
      end.box(0, 31.91, -0.29, 67.26, 3.77, 0.62, pearl, skin);
      end.sign('edo', 0, 31.92, 0.067, 25.5, 3.15);
      for (const x of [-24, 24]) {
        end.box(x, 34.46, -0.69, 17.6, 1.46, 1.32, pearl, skin);
        end.box(x, 34.21, -0.012, 14.85, 0.53, 0.091, 0x252f39);
        end.box(x, 35.27, -0.67, 17.66, 0.18, 1.46, edge);
      }
      end.box(0, 34.07, -1.02, 32.6, 0.54, 0.36, 0x757f88);
      for (let k = -78; k <= 78; k++) end.box(k * 0.202, 34.1, -0.812, 0.048, 0.49, 0.072, 0xd6dadb);
      for (let j = -16; j <= 16; j++) end.box(2.02 * j, 29.87, -2.44, 0.23, 0.33, 4.83, edge);
      // Sloped metal roofs, raised seams and central clerestory.
      const slope = (u, v) => v3(u, 35.4 + (80.35 - v) * 0.399, v * s);

      skin.quad(slope(-33.63, 80.35), slope(33.63, 80.35), slope(33.63, 50), slope(-33.63, 50), 0x868e98);
      for (let j = -12; j <= 12; j++) solid.rod(slope(2.76 * j, 80.35), slope(2.76 * j, 50), 0.088, 0xc6cace, 5);
      for (const u of [-33.56, 33.56]) solid.rod(slope(u, 80.35), slope(u, 50), 0.165, 0xd9dcde, 6);
      const upper = f.face(0, 43.57 * s, s === 1 ? 0 : PI);
      upper.box(0, 52.04, -0.24, 33.6, 8.43, 0.46, porcelain, skin);
      upper.window(0, 53.67, 0, 32.92, 3.85, 27, 0x547287);
      upper.box(0, 56.16, 0.31, 33.3, 0.18, 0.77, reveal);
      for (let j = -13; j <= 13; j++) upper.box(j * 1.213, 54.84, 0.47, 0.091, 2.72, 0.38, 0x293745);
      for (const y of [54.7, 55.79]) upper.box(0, y, 0.71, 33.42, 0.095, 0.14, 0x293745);
      const top = (u, y, v) => upper.v3(u, y, v);
      skin.quad(
        top(-16.82, 56.28, 0),
        top(16.82, 56.28, 0),
        top(16.82, 63.07, -6.65),
        top(-16.82, 63.07, -6.65),
        pearl,
      );
      skin.quad(top(-16.8, 47.42, 6.57), top(16.8, 47.42, 6.57), top(16.8, 50.09, 0), top(-16.8, 50.09, 0), edge);
      // Two projecting box ends flank the recessed roof lantern.
      for (const x of [-25.18, 25.18]) {
        upper.box(x, 51.56, -0.06, 16.77, 9.05, 1.12, porcelain, skin);
        upper.window(x, 53.55, 0.57, 6.9, 2.28, 5, 0x405464);
        upper.box(x, 58.89, 2.85, 16.9, 7.36, 7.25, pearl, skin);
        for (const dx of [-7.56, 7.56]) upper.box(x + dx, 59.15, 6.1, 1.62, 8.24, 1.29, 0xefeff1, skin);
        for (let j = -6; j <= 6; j++) upper.box(x + j * 1.19, 55.18, 3.46, 0.076, 0.12, 5.76, 0x939da1);
      }
    }
    box(0, 55.17, 0, 33.58, 15.8, 73.94, pearl, skin);
    for (const s of [-1, 1]) {
      box(s * 25.18, 54.99, 0, 16.73, 15.17, 86.58, pearl, skin);
      box(s * 25.18, 51.36, 0, 16.69, 7.87, 87.55, porcelain, skin);
      const side = f.face(33.58 * s, 0, (PI / 2) * s);
      side.box(0, 58.92, 0.025, 99.82, 7.34, 0.12, pearl, skin);
      side.window(0, 54.08, 0.035, 76, 1.83, 48, 0x455a71);
      for (const [low, high] of [
        [30, 33.9],
        [33.9, 35.4],
        [35.4, 37.8],
        [37.8, 41.7],
        [41.7, 45.6],
        [45.6, 47.5],
        [47.5, 49.5],
        [49.5, 53.4],
      ]) {
        const a = extent(low),
          b = extent(high);
        skin.quad(
          side.v3(-a, low, 0.15),
          side.v3(a, low, 0.15),
          side.v3(b, high, 0.025),
          side.v3(-b, high, 0.025),
          pearl,
        );
        if (![35.4, 47.5].includes(low)) side.box(0, low, 0.12, 2 * a, 0.092, 0.29, 0x777f88);
      }
      // Circular five-lobed window on the railway side.
      const center = [0, 42.12];
      solid.rod(side.v3(...center, 0.09), side.v3(...center, 0.34), 4.06, 0x4a5760, 48);
      solid.rod(side.v3(...center, 0.34), side.v3(...center, 0.39), 3.81, 0x436587, 48);
      const radial = (i, r) => [sin((i * PI) / 5) * r, center[1] + cos((i * PI) / 5) * r, 0.46];
      for (let j = 0; j < 10; j += 2) {
        side.beam(radial(j - 1, 1.57), radial(j + 1, 1.57), 0.112, 0xb4c2ca);
        side.beam(radial(j - 1, 1.57), radial(j - 1, 3.84), 0.097, 0xc0c6c7);
        side.beam(radial(j, 3.04), radial(j - 1, 1.57), 0.085, 0x8fa8bb);
        side.beam(radial(j, 3.04), radial(j + 1, 1.57), 0.085, 0x8fa8bb);
      }
    }
  }

  function entrance(f, solid, bulbs) {
    const { box, v3 } = f;
    // Paired red escalator enclosures with glazed landings in the side opening.
    for (const s of [-1, 1]) {
      const side = f.face(s * 24, 0, (s * PI) / 2);
      side.box(-21.42, 8.72, 0, 3.33, 2.31, 4.67, 0x596468);
      side.box(-21.42, 10.52, 0, 3.29, 1.33, 4.43, 0x516671);
      const runs = [
        [-22, 9.38, -5, 16.25],
        [-5, 16.25, 1, 16.25],
        [1, 16.25, 21, 25.73],
      ];
      for (const [x, y, u, h] of runs) {
        const length = Math.hypot(u - x, h - y),
          pitch = Math.atan2(h - y, u - x);
        side.box(
          (x + u) / 2,
          (y + h) / 2,
          0,
          length + 0.48,
          2.89,
          4.48,
          s > 0 ? 0xe33132 : 0x247970,
          solid,
          pitch,
        );
        side.box((x + u) / 2, (y + h) / 2 + 1.8, 0, length + 0.34, 1.14, 4.21, 0x394854, solid, pitch);
        side.box((x + u) / 2, (y + h) / 2 + 2.37, 0, length + 0.36, 0.16, 4.38, 0x7f9298, solid, pitch);
        for (let k = x; k < u; k += 1.68)
          side.box(k, y + 1.84 + ((k - x) * (h - y)) / (u - x), 2.12, 0.082, 1.06, 0.07, 0x9ca6a9);
      }
      side.footprint(-15, 0, 15, 4.52, 15);
    }
    box(0, deck + 1.9, 0, 26, 3.8, 15, 0x36434b);
    f.footprint(0, 0, 26, 15, deck + 4.8);
    for (const s of [-1, 1]) {
      const door = f.face(0, 7.5 * s, s === 1 ? 0 : PI);
      for (let j = -6; j <= 6; j++) {
        door.pane(j * 1.98, deck + 1.78, 0.08, 1.91, 3.42, 0x3c5866);
        door.box(j * 1.98 + 0.94, deck + 1.78, 0.17, 0.085, 3.55, 0.18, 0x728086);
      }
      door.sign('edoDoor', 0, deck + 3.4, 0.23, 6.23, 1.12);
    }
    // Shallow vaults over the central ticket gates.
    for (let j = -2; j <= 2; j++) {
      const crest = (i, z) => v3(j * 5.31 + 2.66 * cos((i * PI) / 12), deck + 3.67 + 1.85 * sin((i * PI) / 12), z);
      for (let i = 0; i < 12; i++) {
        solid.quad(crest(i, 9), crest(i + 1, 9), crest(i + 1, -9), crest(i, -9), 0xb6c2c2);
        for (const t of [-9, 9]) solid.rod(crest(i, t), crest(i + 1, t), 0.087, 0xe1e2da);
      }
      box(j * 5.31, deck + 3.53, 8.31, 3.6, 0.071, 0.25, 0xfff0d9, bulbs);
    }
  }

  function build({ site, label, light }) {
    const { side, solid, bulbs, finish } = site(
      'Edo-Tokyo Museum',
      origin.x,
      origin.z,
      625,
      light.snowpack.details(deck + 0.07),
    );
    const f = side(origin.x, origin.z, yaw);
    const skin = new Batch();
    graphics(label);
    plaza(f, skin);
    gallery(f, solid, skin, bulbs);
    entrance(f, solid, bulbs);
    // The same local grid wraps the smooth metal skins and the plaza paving.
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        stone: { value: light.concrete.map },
        rain: light.uniforms.rain,
        night: light.uniforms.night,
        centre: { value: new T.Vector2(origin.x, origin.z) },
        axis: { value: new T.Vector2(co, -si) },
      });
      shader.vertexShader =
        'uniform vec2 centre,axis; varying vec3 local; varying vec3 face;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        mat2 basis=mat2(axis.x,-axis.y,axis.y,axis.x);
        local=vec3(basis*(position.xz-centre),position.y);
        face=abs(vec3(basis*normal.xz,normal.y));`,
        );
      shader.fragmentShader =
        'varying vec3 local,face; uniform sampler2D stone; uniform float rain,night;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        bool paving=face.z>.95 && abs(local.z-${deck.toFixed(2)})<.02;
        vec2 uv=face.z>.6 ? local.xy : vec2(face.x>.7 ? local.y:local.x, local.z);
        vec2 tiles=paving ? uv/.61 : uv/vec2(3.36,3.05);
        vec2 fw=max(fwidth(tiles),vec2(.0001));
        vec2 joint=abs(fract(tiles+.5)-.5);
        float grout=1.-smoothstep(.0,.94,min(joint.x/fw.x,joint.y/fw.y));
        float panel=fract(sin(dot(floor(tiles),vec2(31.1,63.5)))*314.9);
        float dirt=texture2D(stone,uv*.137).r;
        float edge=1.-smoothstep(.2,.6,max(fw.x,fw.y));
        float indoors=1.-smoothstep(21.,35.,abs(local.x));
        indoors*=1.-smoothstep(54.,78.,abs(local.y));
        if(paving){
          float squares=mod(floor(tiles.x/4.)+floor(tiles.y/4.),2.);
          diffuseColor.rgb*=.5+.33*panel+.17*squares+.32*(dirt-.35);
          diffuseColor.rgb*=1.-rain*.4*(1.-indoors);
        } else diffuseColor.rgb*=.956+.039*panel+.09*(dirt-.32);
        diffuseColor.rgb*=1.-edge*grout*(paving ? .33 : .22);
        diffuseColor.rgb*=mix(vec3(.92,1.032,1.205),vec3(1.),night);
        if(!paving && local.z>29.) diffuseColor.rgb*=1.14;
        diffuseColor.rgb*=1.-.69*indoors*(1.-smoothstep(22.,26.,local.z));`,
          )
          .replace(
            '#include <fog_fragment>',
            `
        vec3 painted=gl_FragColor.rgb;
        #include <fog_fragment>
        // Long views beneath the gallery have much less open-sky haze.
        gl_FragColor.rgb=mix(gl_FragColor.rgb,painted,.64*indoors);`,
          );
    };
    light.snowpack.cover(material, 'paving ? 1. - indoors : 0.');
    finish(skin.mesh(material));
  }
  return { point, build, onDeck: (p) => Tokyo.floor(p) > 1 && Tokyo.inside(p, deckRing) };
})();
