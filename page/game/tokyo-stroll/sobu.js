// Ryogoku Station, south shopping street. Lettering shares a single
// regional atlas. Mapped shop windows still belong to the retail layer.
Tokyo.sobu = ({ site, label, light, put }) => {
  const { PI, stationStreet: street } = Tokyo;
  const { origin, yaw, center, range, bays, occupied } = street;
  const { side, solid, tile, bulbs, finish } = site(
    'Ryogoku South',
    center.x,
    center.z,
    range,
    light.snowpack.details(20),
  );
  const f = side(origin.x, origin.z, yaw);
  const { box, beam } = f;
  const cream = 0xeee8dc,
    dark = 0x333235,
    steel = 0x565c5b,
    silver = 0xa4aaa6,
    concrete = 0xb6afa0,
    black = '#20222a',
    red = '#b02728',
    ivory = '#fff7e2',
    navy = '#21477e';
  // Pack the tall signs first so no short row inherits their height.
  const blades = [
    ['湘南メディカル記念病院', ivory, navy],
    ['スロット', black, ivory],
    ['ちゃんこ江戸沢', '#9d2924', '#ffe29a'],
    ['カラオケ歌広場', red, ivory, '5F'],
    ['鳥メロ', ivory, red, '6F'],
    ['魚民', ivory, black, '2F'],
    ['安美', black, ivory, '3F'],
    ['目利きの銀次', ivory, navy, '2F'],
    ['ぢどり亭', '#efb126', black, '3F'],
    ['焼鳥', red, ivory],
    ['七輪焼肉', ivory, black, '2F'],
    ['ランチ', red, ivory],
    ['東口', ivory, '#166a43'],
    ['居酒屋', black, ivory],
    ['寿司', navy, ivory],
  ];
  blades.forEach(([text, bg, ink, floor], i) =>
    label('v' + i, 124, 432, bg, (c, t) => {
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.strokeRect(6, 6, 112, 420);
      const h = (floor ? 336 : 390) / text.length;
      [...text].forEach((s, j) => t(s, 62, 21 + h * (j + 0.5), 'bold ' + Math.min(h, 91) + 'px serif', ink, 96));
      if (floor) {
        c.fillStyle = ink;
        c.fillRect(8, 361, 108, 62);
        t(floor, 62, 394, 'bold 50px Arial', bg, 93);
      }
    }),
  );
  function board(name, words, bg = black, ink = ivory, font = 'sans-serif') {
    label(name, 490, 92, bg, (c, t) => {
      c.strokeStyle = ink;
      c.lineWidth = 2;
      if (bg) c.strokeRect(5, 5, 480, 82);
      t(words, 245, 48, 'bold 64px ' + font, ink, 458);
    });
  }
  board('hotel', 'RYOGOKU VIEW HOTEL', null, '#634435', 'serif');
  board('hotelSide', 'RYOGOKU VIEW HOTEL', '#584039', ivory, 'serif');
  board('clinic', '湘南メディカル記念病院', ivory, navy);
  board('care', '循環器内科　消化器内科　内科', navy);
  board('aska', 'ASKA  SLOT ZONE');
  board('slot', '★  A S K A  ★', red);
  board('chanko', 'ちゃんこ　江戸沢', '#362736', ivory, 'serif');
  board('fish', '魚 民　　白木屋', ivory, black, 'serif');
  board('karaoke', 'カラオケ歌広場', red);
  board('chicken', '焼鳥　鳥メロ', ivory, red);
  board('grill', '七輪焼肉　安 安', ivory, '#632425', 'serif');
  board('sushi', 'すし・海鮮　目利きの銀次', navy);
  board('jr', 'JR　両国駅　Ryōgoku', '#13734e');
  board('exit', '東 口　 East Exit', ivory, '#10623d');
  board('pub', 'やきとり　居酒屋', '#823018', ivory, 'serif');
  board('lunch', 'ランチ　 800円', red);
  board('pharm', 'くすり ・ 処方せん', ivory, navy);
  board('lease', 'テナント募集', navy);
  board('banquet', '大小宴会　承ります！', '#244338');

  // Concrete frame of the elevated line, infilled with slatted vents,
  // downpipes, station entrances, shutters and active retail bays.
  box(102, 5.29, 2.12, 205, 1.24, 1.76, concrete);
  box(102, 6.86, 2.75, 205, 1.97, 0.28, 0x918981);
  box(102, 7.89, 2.75, 205, 0.18, 0.55, 0x626f6d);
  box(102, 6, 2.96, 205, 0.16, 0.2, 0x776f61);
  box(102, 4.02, 1.85, 205, 1.44, 0.16, dark);
  box(102, 4.68, 2.93, 205, 0.12, 0.22, 0x807969);
  for (let u = 0; u < 204.5; u += 0.19) box(u, 4.01, 1.97, 0.083, 1.29, 0.11, 0x968c77);
  for (const [i, u] of bays.entries()) {
    box(u, 2.44, 2.06, 0.65, 4.76, 0.75, 0xc7c1b4);
    box(u, 4.55, 2.34, 1.08, 0.45, 1.25, concrete);
    box(u, 6.93, 3, 0.16, 2.03, 0.21, steel);
    for (const y of [6.29, 7.54]) box(u, y, 3.1, 0.33, 0.16, 0.11, dark);
    for (const s of [-1, 1]) {
      const brace = f.face(u + s * 0.53, 2.35);
      brace.box(0, 4.47, 0, 0.99, 0.55, 1.11, concrete, solid, s * 0.81);
      brace.box(-s * 0.17, 4.55, 0, 0.63, 0.52, 1.12, concrete);
    }
    if (i % 2 === 0) {
      beam([u, 0.13, 2.51], [u, 4.21, 2.51], 0.071, silver);
      beam([u, 4.21, 2.51], [u, 4.6, 2.95], 0.071, silver);
      for (const y of [0.53, 2.8, 4.1]) box(u, y, 2.49, 0.19, 0.06, 0.21, steel);
    }
    if (i === bays.length - 1) break;
    const width = bays[i + 1] - u - 0.73,
      mid = u + 0.365 + width / 2;
    if (occupied.has(u)) continue;
    if ([148, 157].includes(u)) {
      box(mid, 1.74, 1.92, width, 3.42, 0.21, 0x303734);
      f.window(mid, 1.48, 2.08, width - 0.34, 2.48, 6, 0x48595b, steel, 'clear');
      const entry = u === 148;
      box(mid, 3.34, 2.34, width, 0.18, 1.23, 0x364740);
      f.sign(entry ? 'jr' : 'exit', mid, 2.98, 2.56, 4.18, 0.69);
      for (let k = -2; k <= 2; k++) {
        box(mid + k * 1.07, 0.61, 2.31, 0.26, 1, 0.84, silver);
        box(mid + k * 1.07, 1.14, 2.31, 0.26, 0.08, 0.84, 0x469d58);
      }
    } else if ([24.6, 63.5, 85.7, 165].includes(u)) {
      box(mid, 1.77, 1.89, width, 3.41, 0.14, 0x502f25);
      f.shop(mid, 1.98, width - 0.31, 'dining');
      box(mid, 2.52, 2.27, width, 0.13, 0.78, 0x914031);
      f.sign('pub', mid, 2.97, 2, width - 0.6, 0.76);
      for (let j = -2; j <= 2; j++) {
        const x = mid + j * 0.89;
        box(x, 2.12, 2.53, 0.22, 0.66, 0.2, dark);
        beam([x, 1.87, 2.53], [x, 2.39, 2.53], 0.212, 0xc02b1d, 10);
        for (const y of [1.95, 2.31]) box(x, y, 2.73, 0.21, 0.025, 0.03, cream);
      }
    } else {
      box(mid, 1.76, 1.92, width, 3.35, 0.14, 0xaaa79e);
      for (let j = 0; j < 23; j++) box(mid, 0.22 + 0.137 * j, 2, width, 0.024, 0.043, 0x767878);
      if (u === 187.7) f.sign('pharm', mid, 2.93, 2.05, 5, 0.76);
    }
  }
  // Steel span over Kokugikan-dori and the guard rail above the junction.
  const span = f.face(-21.5, -0.73, -0.07);
  for (const y of [5.61, 6.56, 7.12, 7.53]) span.box(0, y, 2.16, 43, 0.105, 0.28, silver);
  for (let i = -21; i <= 21; i += 2.1) {
    span.box(i, 6.98, 2.18, 0.075, 1.21, 0.1, cream);
    span.box(i, 6.07, 2.16, 0.12, 0.99, 0.47, concrete);
    span.beam([i, 5.54, 1.06], [i, 6.4, 2.32], 0.103, steel, 4);
    span.box(i, 5.48, 0, 0.18, 0.2, 4.25, steel);
  }
  span.sign('jr', -5, 5.87, 2.46, 4.8, 0.78);
  for (const y of [8.29, 11.83]) box(102, y, 2.31, 205, 0.043, 0.042, dark);
  for (let u = 1; u <= 204; u += 25) {
    box(u, 9.96, 2.3, 0.1, 4.53, 0.12, steel);
    beam([u, 11.83, 2.31], [u, 11.83, -1.4], 0.049, steel);
  }
  // The View Hotel turns the corner. Its long west balconies step back
  // towards the centre; the short elevation has a column of round windows.
  const hotel = f.face(-21.42, 17.26, 0.138);
  const west = hotel.face(0, 0, -PI / 2),
    end = hotel.face(0, 0, PI);
  const rose = 0xdbaf94,
    stone = 0xe4c5a8,
    bronze = 0x806246,
    glass = 0x856851;
  hotel.box(10.1, 5.4, 25.2, 20.1, 10.8, 50.4, rose, tile);
  // Backing for the two street-level shops on the angled return.
  const cafe = f.face(-20.1, 15.36, PI - 0.021);
  cafe.box(-10.35, 4.8, -1.89, 20.77, 9.6, 3.76, rose, tile);
  cafe.box(-10.35, 9.15, -0.08, 20.89, 1.64, 0.42, stone);
  cafe.sign('hotelSide', -10.5, 8.99, 0.14, 11.4, 1.33);
  for (let j = 0; j < 6; j++) {
    cafe.window(-1.62 - j * 3.44, 5.78, 0.056, 2.94, 2.54, 2, glass, bronze);
    cafe.box(-0.21 - j * 3.44, 4.23, 0.21, 0.35, 8.46, 0.48, stone, tile);
  }
  for (const i of [1, 4]) {
    cafe.box(-i * 3.44, 3.56, 0.35, 5.43, 0.19, 0.85, bronze);
  }
  west.box(25.1, 8.88, 0.51, 50.6, 2.94, 1.23, stone, tile);
  west.box(25.1, 7.44, 0.87, 50.69, 0.18, 0.84, bronze);
  west.box(25.1, 4.44, 0.06, 50.27, 1.38, 0.82, stone);
  west.sign('hotel', 21.67, 8.94, 1.145, 16.37, 2.16);
  for (let j = 0; j < 10; j++) {
    const u = 2.62 + 5 * j;
    west.window(u, 5.95, 0.132, 4.51, 2.26, 3, glass, bronze, 'clear');
    west.window(u, 1.8, 0.123, 4.42, 3.13, 4, glass, bronze, 'clear');
    west.box(u - 2.48, 3.9, 0.49, 0.63, 7.8, 0.89, stone, tile);
    if (j === 3) {
      west.box(u, 3.49, 1.04, 5.5, 0.29, 2.35, 0x304e88);
      west.sign('hotelSide', u, 3.49, 2.23, 4.91, 0.3);
    }
  }
  const floorH = (street.hotel.h - 11) / 10;
  hotel.box(11.08, 28.99, 25, 17.78, 36.66, 49.76, rose, tile);
  hotel.box(10.15, street.hotel.h - 0.24, 25, 20.55, 0.49, 50.32, stone);
  for (let i = 0; i < 10; i++) {
    const y = 11 + i * floorH;
    // Porthole rim, dark reveal and recessed tinted glass.
    end.box(-9.27, y + floorH / 2, 0.6, 6.04, floorH, 1.17, rose);
    end.beam([-9.27, y + 1.89, 1.16], [-9.27, y + 1.89, 1.25], 0.83, bronze, 20);
    end.beam([-9.27, y + 1.89, 1.25], [-9.27, y + 1.89, 1.27], 0.72, 0x829596, 20);
    end.window(-16.27, y + 1.79, 0.06, 6.19, 2.16, 4, 0xb6c1ab, cream);
    end.window(-4.28, y + 1.63, 0.06, 3.62, 2.89, 2, glass, bronze);
    for (const u of [-4.2, -16.18]) {
      end.box(u, y, 0.86, u === -4.2 ? 4.45 : 7.22, 0.29, 2.2, stone);
      end.box(u, y + 0.46, 1.87, u === -4.2 ? 4.45 : 7.22, 0.89, 0.13, rose);
      end.box(u, y + 1.04, 1.87, u === -4.2 ? 4.45 : 7.22, 0.08, 0.13, bronze);
    }
    for (let j = 0; j < 10; j++) {
      const u = 2.55 + 4.98 * j;
      west.window(u, y + 1.55, -2.13, 4.54, 2.82, 3, 0x80695f, bronze);
      hotel.face(20, u, PI / 2).window(0, y + 1.72, 0.02, 3.76, 1.83, 3, 0x8b9591, bronze);
    }
    const edges = [
      [0, 1.55],
      [1.08, 1.21],
      [1.83, 0.52],
      [2.08, -0.28],
      [2.08, -1.22],
      [6, -1.22],
      [8, 0],
      [24.5, 0],
      [28, 1.08],
      [35, 1.08],
      [39, 0],
      [49.95, 0],
    ];
    for (let j = 1; j < edges.length; j++) {
      const [a, v] = edges[j - 1],
        [b, w] = edges[j];
      const len = Math.hypot(b - a, w - v);
      const r = west.face((a + b) / 2, (v + w) / 2, Math.atan2(v - w, b - a));
      r.box(0, y, -0.88, len + 0.04, 0.31, 2.24, rose);
      r.box(0, y + 0.23, 0.2, len + 0.03, 0.29, 0.17, stone);
      r.box(0, y + 0.44, 0.2, len, 0.09, 0.2, bronze);
      r.box(0, y + 1.18, 0.2, len, 0.063, 0.116, cream);
      r.pane(0, y + 0.798, 0.2, len, 0.69, 0x95876d, 'clear');
      for (let k = 0; k < len; k += 1.3) r.box(k - len / 2, y + 0.81, 0.21, 0.049, 0.79, 0.069, bronze);
    }
  }
  for (const u of [8, 12.1, 16.2, 20.3, 24.4]) west.box(u, 29, 0.34, 0.22, 37.23, 0.29, bronze);
  for (const u of [-6.2, -12.25]) end.box(u, 29.2, 1.27, 0.13, 36.98, 0.12, stone);
  west.box(15.6, 48.64, -2.82, 17.45, 2.32, 1.55, 0x387768);
  for (let i = 0; i <= 8; i++) west.box(7.05 + 2.14 * i, 48.7, -2, 0.11, 2.51, 0.14, 0x284c49);
  for (const u of [3.3, 12.5, 26.1, 37.6]) {
    const p = west.at(u, 4.37);
    if (Tokyo.floor(p) && !Tokyo.blocked(p, 0.8)) west.tree(u, 4.37, 0.96, { raise: 1.14 });
  }
  for (const u of [169, 177, 201]) {
    const p = f.at(u, 11.98);
    if (Tokyo.floor(p) && !Tokyo.blocked(p, 0.5)) f.tree(u, 11.98, 0.53, { raise: 1.15 });
  }
  for (let i = 0; i < 21; i++) {
    const p = west.at(1.1 + i * 2.38, 0.36);
    // Terrace plants have no collision trunks at street level.
    put(p, 'shrubs', { ...p, h: 1.37, r: 0.91, base: 10.3, rooftop: true });
  }
  // Shonan Medical Memorial Hospital opposite Pepper Lunch.
  const clinic = f.face(8.96, 18.17, PI + 0.101);
  const h = street.clinic.h;
  clinic.box(-9.15, h / 2, -9.21, 18.3, h, 18.51, 0xe0ded2, tile);
  for (const [face, n] of [
    [clinic, 7],
    [clinic.face(0, -18.44, PI / 2), 6],
    [clinic.face(-18.3, 0, -PI / 2), 6],
    [clinic.face(-18.3, -18.44, PI), 7],
  ]) {
    for (let j = 0; j < n; j++) {
      const u = (-(j + 0.5) * 18.3) / n;
      for (let i = 1; i <= 5; i++) {
        face.window(u, 1.96 + i * 4.18, 0.12, 1.86, 1.98, 2, 0x91a9aa, silver, true);
        face.box(u, 3 + i * 4.18, 0.19, 2.11, 0.11, 0.38, 0x797f7b);
      }
      if (j % 2) face.box(u, 1.69, 0.1, 2.41, 3.2, 0.12, 0xbebbb2);
    }
  }
  for (const u of [-0.34, -0.61, -10.36, -17.92]) clinic.beam([u, 0.15, 0.27], [u, h, 0.27], 0.079, silver);
  clinic.sign('clinic', -11.38, 8.25, 0.47, 9.42, 1.37);
  clinic.sign('care', -4.03, 8.25, 0.47, 5.28, 1.37);
  clinic.box(-7.71, 8.25, 0.34, 16.83, 1.48, 0.22, cream);
  clinic.window(-12.41, 1.56, 0.14, 3.82, 2.74, 4, 0x434f52, steel);
  clinic.box(-12.41, 3.22, 0.62, 4.4, 0.21, 1.67, 0x203765);
  clinic.sign('clinic', -12.41, 3.55, 0.32, 4.17, 0.57);
  for (const u of [-4, -5.4]) {
    clinic.box(u, 1.13, 0.62, 1.29, 2, 0.78, u === -4 ? 0x203765 : 0xcc3333);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 7; j++)
        clinic.box(
          u - 0.48 + j * 0.16,
          1.26 + i * 0.28,
          1.02,
          0.133,
          0.222,
          0.036,
          [cream, 0xf6b64f, 0x68899c][(i + j) % 3],
        );
    clinic.box(u, 0.42, 1.02, 0.84, 0.21, 0.032, dark);
  }
  // Blade signs are printed on both faces, so the text is upright from
  // either end of the street. Brackets attach to the individual shopfront.
  function blade(l, u, y, z, id, h = 3.6, w = 1.06) {
    for (const s of [-1, 1]) {
      l.box(u, y + s * h * 0.32, z + 0.21, 0.085, 0.088, 0.66, steel);
      l.face(u + s * 0.105, z + 0.35 + w / 2, (s * PI) / 2).sign('v' + id, 0, y, 0, w, h);
    }
    l.box(u, y, z + 0.35 + w / 2, 0.19, h + 0.097, w + 0.079, dark);
  }
  blade(clinic, -17.66, 6.52, 0.07, 0, 5.18, 0.98);
  blade(f, 79.39, 3.52, 2, 11, 1.75, 0.65);
  blade(f, 151.15, 3.4, 2.5, 12, 1.92, 0.77);
  // The ASKA entrance is set back from the intersection with the
  // rope-fronted chanko restaurant. Both returns face the side street.
  const aska = f.face(75.44, 16, PI + 0.157);
  aska.box(8.94, 2.18, -0.06, 17.99, 4.36, 0.65, 0x96202a);
  aska.window(8.9, 1.65, 0.35, 17.26, 2.68, 14, 0x443b3e, dark, 'clear');
  for (let i = 0; i < 5; i++) {
    const u = 1.84 + i * 3.54;
    aska.box(u, 2.18, 0.51, 3.46, 1.19, 0.057, 0xc62026);
    aska.sign('slot', u, 2.18, 0.55, 3.37, 0.92);
    aska.box(u, 0.54, 0.52, 3.43, 0.36, 0.07, 0xb42124);
    aska.box(u, 2.9, 0.47, 3.49, 0.036, 0.09, 0xe4c6e4, bulbs);
  }
  aska.box(8.94, 3.68, 0.45, 18.13, 1.07, 0.36, dark);
  for (const u of [4.39, 13.41]) aska.sign('aska', u, 3.68, 0.64, 8.42, 1.03);
  blade(aska, 0.22, 4.29, 0.53, 1, 3.31, 0.95);
  const south = f.face(0, 0, PI);
  function panel(id, u, y, v, w, h) {
    south.box(-u, y, -v, w + 0.1, h + 0.11, 0.28, steel);
    south.sign(id, -u, y, -v + 0.15, w, h);
  }
  panel('chanko', 95.18, 5.3, 13.98, 13.9, 1.72);
  // Small menu placards and the doorway below the large rope sign.
  const corner = f.face(88, 14.21, -PI / 2 + 0.15);
  corner.window(4.61, 1.55, 0.61, 4.8, 2.52, 4, 0x4b4744, steel, 'clear');
  corner.sign('lunch', 4.57, 2.93, 0.67, 3.52, 0.57);
  for (const u of [1.71, 7.64]) corner.sign('v11', u, 1.55, 0.66, 0.6, 2.19);
  panel('banquet', 94.69, 12.46, 13.93, 11.44, 2.23);
  const rope = corner;
  rope.box(4.56, 8.1, 0.24, 9, 16.2, 0.58, 0x555257, tile);
  rope.box(4.91, 8.7, 0.71, 5.9, 9.4, 0.63, bronze);
  rope.sign('v2', 4.91, 8.73, 1.05, 5.41, 9.06);
  for (let i = 0; i < 28; i++) {
    const x = 1.13 + i * 0.27,
      y = 13.47 - 0.68 * Math.sin((i * PI) / 27);
    rope.beam([x, y - 0.17, 1.01], [x + 0.29, y + 0.19, 1.09], 0.33, 0xf1dcb0, 8);
  }
  for (let j = 0; j < 5; j++) {
    rope.box(0.86, 2.11 + 3.22 * j, 0.62, 0.97, 1.64, 0.19, dark);
    rope.pane(0.86, 2.11 + 3.22 * j, 0.74, 0.76, 1.44);
  }
  for (const [u, y, v, id, h] of [
    [90, 8.45, 14, 2, 5.53],
    [101.9, 12.38, 14.3, 3, 6.2],
    [104.66, 9.17, 14.4, 4, 4.37],
    [104.66, 4.94, 14.4, 5, 3.86],
    [111.74, 5.94, 14.29, 7, 3.25],
    [118.02, 9.1, 14.31, 6, 4.35],
    [128.18, 5.73, 14.23, 5, 3.5],
    [130.6, 8.5, 14.26, 8, 4.03],
    [136.23, 5.39, 13.92, 9, 3.27],
    [142.16, 8, 14.57, 13, 4.44],
    [154.54, 6.06, 14.1, 14, 3.11],
    [181.96, 6.03, 14, 10, 3.61],
    [197.54, 6.22, 14.41, 10, 3.73],
    [213, 6.24, 14.65, 13, 3.53],
  ])
    blade(south, -u, y, -v, id, h);
  for (const p of [
    ['fish', 110.6, 5.52, 14.15, 11.94, 1.91],
    ['sushi', 110.6, 9.09, 14.1, 11.94, 2.29],
    ['chicken', 110.6, 13.39, 14.05, 11.96, 2.11],
    ['karaoke', 110.6, 17.95, 14.18, 11.53, 2.26],
    ['banquet', 123.37, 6.13, 13.96, 8.23, 1.85],
    ['pub', 133.06, 5.4, 13.72, 5.97, 1.45],
    ['lunch', 141.05, 7.09, 14.54, 6.91, 1.44],
    ['banquet', 187.32, 5.44, 13.57, 9.61, 1.51],
    ['grill', 190.07, 8.41, 13.71, 14.82, 2.05],
    ['lease', 190.07, 12.27, 13.75, 13.69, 1.64],
  ])
    panel(...p);
  // Tactile paving, alternating stone slabs, amber kerb studs and bollards.
  // The south side breaks at the two side roads.
  for (const [lo, hi, north] of [
    [-13, 225, true],
    [-13, -1, false],
    [6, 79, false],
    [89, 143, false],
    [150, 224, false],
  ]) {
    const n = hi - lo;
    for (let j = 0; j < n; j++) {
      const u = lo + j + 0.5,
        v = north ? 5.38 : 11.62 - u * 0.001;
      const s = north ? -1 : 1;
      const depth = north ? 3 : 2.34;
      box(u, 0.144, v + (s * depth) / 2, 0.99, 0.012, depth, j % 5 ? 0xaaa59c : 0x8c8b87);
      box(u, 0.153, v + s * 1.23, 1.01, 0.012, 0.29, 0xe0b64e);
      for (const t of [-0.09, 0.09]) box(u, 0.162, v + s * 1.23 + t, 1.01, 0.008, 0.026, 0xffdb75);
      if (j % 2 === 0) box(u, 0.154, v, 0.66, 0.014, 0.103, 0xe9ac4e);
    }
  }
  for (const { u, v, lamp, north } of street.posts) {
    if (lamp) {
      const s = north ? 1 : -1;
      beam([u, 0.14, v], [u, 5.64, v], 0.076, dark, 7, 0.72);
      box(u, 5.62, v + s * 0.32, 0.15, 0.135, 0.77, dark);
      box(u, 5.53, v + s * 0.42, 0.12, 0.043, 0.48, 0xfff6da, bulbs);
    } else {
      beam([u, 0.14, v], [u, 0.99, v], 0.071, 0x302c29, 7);
      beam([u, 0.836, v], [u, 0.904, v], 0.075, 0xe3ad48, 7);
      box(u, 0.166, v, 0.19, 0.04, 0.19, steel);
    }
  }
  // Two short zebras across the mouths of the side streets.
  for (const [u, v] of [
    [83.9, 14.7],
    [147.14, 14.58],
  ])
    for (let i = -3; i <= 3; i++) box(u + i * 0.755, 0.027, v, 0.36, 0.013, 2.87, cream);
  for (const u of [72, 136]) {
    for (const s of [-1, 1])
      for (const a of [-1, 1]) {
        f.face(u + s * 0.79, 8.48 + a * 0.44, s * a * 0.51).box(0, 0.026, 0, 1.87, 0.013, 0.175, cream);
      }
  }
  // Bicycle parking and equipment cabinets at the western abutment.
  for (let j = 0; j < 5; j++) {
    const u = -18.3 + j * 1.35;
    for (const s of [-1, 1]) box(u + s * 0.1, 0.19, 0.7, 0.056, 0.12, 1.13, steel);
    box(u, 0.35, 0.17, 0.31, 0.4, 0.09, silver);
  }
  for (const u of [3, 139, 195]) {
    const v = 5.03;
    box(u, 0.82, v, 1.14, 1.36, 0.52, 0x86978c);
    box(u, 1.51, v, 1.19, 0.052, 0.59, 0x738378);
    for (let j = 0; j < 7; j++) box(u, 1.27 - j * 0.048, v + 0.27, 0.87, 0.021, 0.027, steel);
    Tokyo.obstacle(f.at(u, v), 0.51);
  }
  finish();
};
