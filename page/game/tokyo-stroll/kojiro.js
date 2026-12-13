// Shirai Building, Ryogoku 3-25-6. This is a street-level tenant only.
// Keep the survey shell, upstairs signs and the two adjoining restaurants.
Tokyo.kojiro = ({ site, label, PI }) => {
  const { front, normal, span } = Tokyo.stationStreet.kojiro;
  const { side, solid, tile, bulbs, finish, rng } = site('Kojiro', front.x, front.z, 240);
  const f = side(front.x, front.z, PI - normal);
  const { box, beam, sign, strip } = f;
  const metal = 0x282729,
    oak = 0x604030,
    brass = 0xaa8053,
    grey = 0x565350;
  // The alternate blue hiyashi chuka banner is a seasonal summer display.
  const month = new Date().getMonth() + 1;
  const summer = month >= 6 && month <= 9;
  const spots = [-1.87, -1.54, -1.21, -0.88];

  // Mineral finish with four warm pools between the pairs of bamboo poles.
  label('plaster', 1000, 222, '#c1bcb4', (c) => {
    for (let i = 0; i < 18000; i++) {
      const r = 0.5 + rng() ** 3 * 8;
      c.fillStyle = rng() > 0.5 ? 'rgba(69,56,48,.034)' : 'rgba(255,255,255,.084)';
      c.fillRect(rng() * 1000, rng() * 222, r, r * 0.67);
    }
    const shade = c.createLinearGradient(0, 0, 0, 222);
    shade.addColorStop(0, '#201b1ac9');
    shade.addColorStop(0.42, '#49392f18');
    shade.addColorStop(0.86, '#ffe7ab22');
    shade.addColorStop(1, '#fff1bf');
    c.fillStyle = shade;
    c.fillRect(0, 0, 1000, 222);
    for (const u of spots) {
      c.save();
      c.translate((u / span + 0.5) * 1000, 0);
      c.scale(1, 4.7);
      const glow = c.createRadialGradient(0, 6, 0, 0, 6, 43);
      glow.addColorStop(0, '#ffefbe');
      glow.addColorStop(0.46, '#ffc56b72');
      glow.addColorStop(1, '#ffca7200');
      c.fillStyle = glow;
      c.fillRect(-44, 0, 88, 52);
      c.restore();
    }
  });
  label('cloth', 87, 278, summer ? '#1664aa' : '#c41726', (c, t, w, h) => {
    const text = summer ? '冷し中華' : 'ラーメン餃子・定食';
    const step = 244 / text.length;
    [...text].forEach((ch, i) => {
      c.save();
      c.translate(w / 2, 9 + (i + 0.5) * step);
      if (ch === 'ー') c.rotate(PI / 2);
      t(ch, 0, 0, 'bold ' + Math.min(52, step * 1.04) + 'px serif', '#fff9ed', w - 7);
      c.restore();
    });
    t('小次郎', w / 2, h - 14, 'bold 14px sans-serif', '#281d1c');
    const shade = c.createLinearGradient(0, 0, w, 0);
    for (const [a, b] of [
      [0, '#40000055'],
      [0.32, '#ffffff22'],
      [0.72, '#32111140'],
      [1, '#ffffff12'],
    ])
      shade.addColorStop(a, b);
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  });

  // Illustrated menu panels and the daily special on the A-frame.
  function dish(c, x, y, r, i) {
    c.save();
    c.translate(x, y);
    c.scale(r, r * 0.84);
    const oval = (u, v, a, b, color, angle = 0) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(u, v, a, b, angle, 0, PI * 2);
      c.fill();
    };
    oval(0, 0.04, 1, 1, '#986343');
    oval(0, 0, 1, 1, '#fffdf8');
    oval(0, 0, 0.89, 0.88, ['#a8290e', '#d88c3f', '#a05721', '#f2ddbb'][i % 4]);
    for (let j = 0; j < 32; j++) {
      const angle = rng() * PI * 2;
      c.strokeStyle = j % 2 ? '#e9972c' : '#f6bd51';
      c.lineWidth = 0.028;
      c.beginPath();
      c.arc(0, 0, 0.38 + rng() * 0.45, angle, angle + 1.1);
      c.stroke();
    }
    for (let j = 0; j < 56; j++) {
      const angle = rng() * PI * 2,
        d = rng() * 0.54;
      oval(
        d * Math.sin(angle),
        d * Math.cos(angle),
        0.043,
        0.18,
        ['#69933a', '#f8da96', '#e4b46b', '#fff1ca', '#b4401e'][j % 5],
        rng() * 3,
      );
    }
    oval(0.43, -0.31, 0.22, 0.28, '#fff9e3', 0.5);
    oval(0.44, -0.28, 0.14, 0.16, '#efa01a');
    c.restore();
  }
  label('wallMenu', 144, 278, '#b52d26', (c, t) => {
    for (let i = 0; i < 24; i++) {
      const x = 4 + (i % 3) * 46,
        y = 4 + Math.floor(i / 3) * 33 + (i >= 12 ? 6 : 0);
      c.fillStyle = '#fff9ee';
      c.fillRect(x, y, 44, 32);
      dish(c, x + 22, y + 13, 14, i);
      t(['ラーメン', '餃子', '定食', 'タンメン'][i % 4], x + 22, y + 28, '5px sans-serif', '#352622');
    }
  });
  label('special', 180, 278, '#fff8ed', (c, t) => {
    const ink = summer ? '#577432' : '#c02117';
    t(summer ? '夏 季 限 定' : '野菜たっぷりピリ辛しょうゆ味', 90, 15, 'bold 13px serif', '#352722', 168);
    t(summer ? '冷し中華' : 'うま辛タンメン', 90, 43, '900 27px sans-serif', ink, 167);
    c.fillStyle = summer ? '#dcae54' : '#ac4221';
    c.fillRect(3, 62, 174, 157);
    dish(c, 90, 140, 86, summer ? 1 : 0);
    t(summer ? '小次郎' : '1180円 → 1080円', 90, 244, '900 31px sans-serif', '#be231a', 164);
    t('ラーメン・餃子・定食', 90, 266, 'bold 11px serif', '#352722');
  });
  label('open', 59, 278, '#292628', (c, t) => {
    [...'営業中'].forEach((ch, i) => t(ch, 29, 44 + i * 95, 'bold 47px serif', '#ffe4ac'));
  });
  label('prices', 110, 278, '#38291e', (c, t) => {
    for (const [i, word] of [
      'お品書き',
      'ラーメン',
      'タンメン',
      '味噌ラーメン',
      'チャーシュー麺',
      '餃子',
      '焼き餃子',
      '水餃子',
      '定食',
      '野菜炒め',
      'レバニラ炒め',
      '麻婆豆腐',
    ].entries())
      t(word, 55, 15 + 22 * i, 'bold 13px serif', [0, 5, 8].includes(i) ? '#ffbb65' : '#f5dec2');
  });
  label('subtitle', 402, 70, null, (c, t) => {
    for (let i = 6; i >= 0; i--)
      t('ラーメン・餃子・定食', 201 - i, 32 + i, '900 48px serif', i ? '#141316' : '#353439', 388);
  });

  // Recessed glazing, tiled threshold, sliding door and half-height wall.
  f.shop(0, 0.013, 4.56, 'dining', '中華麺');
  box(0, 0.196, 0.45, span, 0.151, 0.92, 0x383739);
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 3; j++)
      box(-2.25 + i * 0.3, 0.26, 0.15 + j * 0.3, 0.296, 0.027, 0.296, (i + j) % 3 ? 0x686361 : 0x726b66);
  for (const s of [-1, 1]) box(s * 2.31, 1.36, 0.09, 0.18, 2.39, 0.22, 0xcac5ba);
  for (const x of [-2.22, -0.53, 0.38, 2.19]) box(x, 1.37, 0.119, 0.071, 2.22, 0.14, 0x392b27);
  for (const y of [0.284, 2.45]) box(0, y, 0.11, 4.51, 0.059, 0.12, metal);
  for (const y of [1.05, 1.33]) box(0.276, y, 0.128, 0.032, 0.026, 0.14, brass);
  box(0.276, 1.19, 0.194, 0.029, 0.297, 0.038, brass);
  box(-0.075, 0.281, 0.324, 0.83, 0.012, 0.437, metal);
  box(1.306, 0.682, 0.11, 1.8, 0.83, 0.22, 0x726e6a, tile);
  box(1.306, 1.11, 0.14, 1.8, 0.035, 0.21, 0x928474);
  for (const u of [0.62, 1.49]) {
    for (const x of [-0.144, 0, 0.144]) box(u + x, 1.77, 0.079, 0.013, 1.31, 0.023, oak);
    for (let i = 0; i < 8; i++) box(u, 1.19 + i * 0.16, 0.082, 0.3, 0.014, 0.021, oak);
    for (const y of [1.5, 1.98]) {
      for (const s of [-1, 1]) box(u, y, 0.094, 0.143, 0.012, 0.012, brass, solid, (s * PI) / 4);
    }
  }
  sign('prices', 1.92, 1.79, 0.097, 0.32, 1.04);
  for (const x of [-1.68, -1.31, -0.99, 0.73, 1.34, 1.693]) {
    const y = 2.12 + rng() * 0.2;
    box(x, (y + 2.46) / 2, 0.086, 0.009, 2.46 - y, 0.01, metal);
    beam([x, y, 0.066], [x, y, 0.126], 0.045, brass, 12);
    box(x, y, 0.13, 0.049, 0.059, 0.014, 0xffdc85, bulbs);
  }

  // Dark folded-steel canopy. The mark stands proud of the plaster so
  // its return edges and shadows remain visible when approaching along the street.
  box(0, 3.049, 0.088, span, 1.19, 0.209, 0xbab7b3);
  sign('plaster', 0, 3.049, 0.195, span, 1.19);
  box(0.9, 2.486, 0.262, 2.96, 0.144, 0.516, metal);
  box(0, 3.689, 0.201, span, 0.096, 0.48, metal);
  for (const x of [-0.38, 0.2, 1.11, 1.98]) {
    beam([x, 2.383, 0.396], [x, 2.421, 0.396], 0.045, metal, 12);
    box(x, 2.382, 0.396, 0.054, 0.008, 0.053, 0xffdc8e, bulbs);
  }
  box(0.9, 2.568, 0.23, 2.94, 0.015, 0.027, 0xffdb91, bulbs);
  for (const u of spots) {
    beam([u, 3.606, 0.287], [u, 3.648, 0.287], 0.061, metal, 12);
    box(u, 3.604, 0.287, 0.071, 0.009, 0.068, 0xffdb94, bulbs);
  }
  for (let i = 0; i < 5; i++) {
    for (const dx of [-0.022, 0.022]) {
      const u = -2.035 + i * 0.33 + dx;
      beam([u, 0.27, 0.227], [u, 3.65, 0.227], 0.023, dx < 0 ? 0x764533 : 0x955e43, 8);
      for (let y = 0.41 + i * 0.042; y < 3.62; y += 0.4)
        beam([u, y, 0.227], [u, y + 0.011, 0.227], 0.026, brass, 8);
    }
  }
  sign('subtitle', 1.439, 3.442, 0.212, 1.46, 0.211);
  // Angular 小次郎 lettering, including the two circular accents.
  const stroke = (a, b, c, d, w = 0.052) => {
    const len = Math.hypot(c - a, d - b);
    const angle = Math.atan2(d - b, c - a);
    box((a + c) / 2, (b + d) / 2 + 0.054, 0.229, len, w, 0.066, 0x49484b, solid, angle);
    box((a + c) / 2, (b + d) / 2 + 0.054, 0.264, len, w, 0.006, 0x686971, solid, angle);
  };
  stroke(0.826, 3.134, 0.754, 2.69);
  stroke(0.952, 3.213, 0.952, 2.703, 0.061);
  stroke(0.973, 2.706, 0.864, 2.706, 0.061);
  stroke(1.054, 3.13, 1.147, 2.69);
  for (const u of [1.216, 1.792]) {
    beam([u, 3.228, 0.196], [u, 3.228, 0.262], 0.067, 0x49484b, 24);
    beam([u, 3.228, 0.262], [u, 3.228, 0.268], 0.067, 0x686971, 24);
  }
  stroke(1.19, 2.76, 1.274, 2.962);
  stroke(1.393, 3.22, 1.292, 3.012);
  stroke(1.34, 3.134, 1.603, 3.134, 0.057);
  stroke(1.575, 3.15, 1.55, 3.007);
  stroke(1.467, 3.113, 1.325, 2.681, 0.062);
  stroke(1.461, 3.015, 1.587, 2.687, 0.064);
  stroke(1.694, 3.116, 1.694, 2.706);
  stroke(1.674, 3.101, 1.896, 3.101);
  stroke(1.872, 3.1, 1.872, 2.875);
  for (const y of [2.996, 2.889]) stroke(1.708, y, 1.88, y, 0.044);
  stroke(1.668, 2.692, 1.89, 2.692);
  stroke(1.824, 2.868, 1.893, 2.687);
  stroke(1.973, 3.135, 1.973, 2.675);
  stroke(1.954, 3.118, 2.154, 3.118);
  stroke(2.13, 3.114, 2.059, 2.93);
  stroke(2.037, 2.927, 2.181, 2.927);
  stroke(2.158, 2.941, 2.158, 2.703);
  stroke(2.178, 2.697, 2.062, 2.697);

  box(-2.089, 1.482, 0.258, 0.63, 1.49, 0.055, 0xbcbabb);
  sign('wallMenu', -2.089, 1.482, 0.288, 0.582, 1.32);
  box(-1.33, 0.344, 0.74, 0.424, 0.14, 0.308, 0xe4ded0);
  beam([-1.33, 0.4, 0.74], [-1.33, 2.25, 0.74], 0.013, 0x375c54);
  beam([-1.36, 2.24, 0.74], [-0.737, 2.24, 0.74], 0.008, 0xe3dac3);
  for (const y of [0.49, 1.02, 1.59, 2.186]) box(-1.317, y, 0.74, 0.065, 0.024, 0.033, 0xfff9ea);
  strip(
    'cloth',
    Array.from({ length: 13 }, (_, i) => {
      const t = i / 12,
        z = 0.74 + 0.042 * Math.sin(t * 8);
      return [
        [-1.3 + 0.53 * t, 0.49 + 0.026 * Math.sin(6 * t), z + 0.044 * t],
        [-1.3 + 0.55 * t, 2.223 - 0.034 * t, z],
      ];
    }),
  );
  box(0.491, 0.717, 0.274, 0.194, 0.89, 0.044, metal);
  sign('open', 0.491, 0.717, 0.298, 0.189, 0.88);
  for (const u of [0.64, 1.017]) for (const v of [0.283, 0.598]) box(u, 0.477, v, 0.018, 0.41, 0.018, metal);
  for (const y of [0.286, 0.68]) box(0.83, y, 0.44, 0.41, 0.022, 0.34, grey);
  for (let i = 0; i < 6; i++) box(0.66 + i * 0.067, 0.695, 0.44, 0.012, 0.01, 0.322, 0xbdb7ae);

  // Hinged sidewalk board and a pair of stackable delivery crates.
  const legs = [1.137, 1.703];
  for (const u of legs) {
    for (const v of [0.26, 0.851]) beam([u, 0.27, v], [u, 1.593, 0.55], 0.023, oak, 4);
    beam([u, 0.922, 0.397], [u, 0.922, 0.706], 0.007, 0xb7aea0);
  }
  for (const [y, v] of [
    [1.58, 0.55],
    [0.722, 0.746],
  ])
    box(1.42, y, v, 0.594, 0.035, 0.031, oak);
  strip(
    'special',
    legs.map((u) => [
      [u, 0.723, 0.769],
      [u, 1.579, 0.573],
    ]),
  );
  for (const [y, col] of [
    [0.36, 0xa72113],
    [0.532, 0xe2ad1d],
  ]) {
    box(2.119, y, 0.396, 0.384, 0.16, 0.298, col);
    box(2.119, y + 0.08, 0.396, 0.349, 0.009, 0.265, 0x694221);
    box(2.119, y + 0.034, 0.547, 0.144, 0.034, 0.006, metal);
  }
  finish();
};
