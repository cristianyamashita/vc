// Presets use the same editable objects, terrain brushes and railway data as
// a user layout. Locate the named stops and structures on the sampled curves.
(() => {
  function plan(loops, models, biome, density, time, weather, extent = 1.5) {
    const l = Serra.upgrade({
      nodes: loops[0],
      extra: loops.slice(1),
      assign: models.map((_, i) => i),
      models,
      pilots: models.slice(1),
      biome,
      density,
      extent,
      flat: true,
      sky: { time, weather },
      items: [],
      hills: [],
      sidings: [],
    });
    const lines = Serra.routes(l);
    function at(track, x, z) {
      const path = lines[track].path;
      let nearest = 0,
        best = Infinity;
      path.forEach((p, i) => {
        const d = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d < best) {
          best = d;
          nearest = i;
        }
      });
      return (nearest / (path.length - 1)) % 1;
    }
    const stop = (track, x, z, name) => l.stops.push({ track, at: at(track, x, z), name });
    const span = (track, x, z, kind, length) => l.structures.push({ track, at: at(track, x, z), kind, length });
    const item = (kind, x, z, angle = 0, size = 1) => l.items.push({ kind, x, z, angle, size });
    function ridge(...peaks) {
      for (const [x, z, n, r = 44] of peaks) for (let i = 0; i < n; i++) l.strokes.push([x, z, r, 'raise']);
    }
    function water(...pools) {
      for (const [x, z, r] of pools) l.strokes.push([x, z, r, 'water']);
    }
    function village(x, z, count, angle = 0, kind = 'cottage') {
      for (let i = 0; i < count; i++) {
        const step = i * 16;
        item(kind, x + step * Math.cos(angle), z - step * Math.sin(angle), angle, 0.8 + 0.09 * (i % 3));
      }
    }
    return { l, lines, at, stop, span, item, ridge, water, village };
  }

  function coast() {
    const { l, stop, item, ridge, water, village } = plan(
      [
        [
          [0, 104],
          [98, 102],
          [178, 128],
          [235, 95],
          [244, 16],
          [208, -86],
          [116, -131],
          [32, -91],
          [-70, -90],
          [-178, -137],
          [-233, -112],
          [-254, -32],
          [-216, 30],
          [-235, 104],
          [-164, 134],
          [-90, 106],
        ],
        [
          [68, 51],
          [151, 65],
          [188, 28],
          [149, -52],
          [80, -64],
          [28, -10],
        ],
      ],
      [0, 4],
      3,
      25,
      0,
      'clear'
    );
    // A tidal inlet beneath the long trestle and a chain of western coves.
    water(
      [-11, 182, 46],
      [-21, 144, 42],
      [-12, 112, 39],
      [4, 80, 32],
      [18, 60, 21],
      [-266, -75, 43],
      [-232, -66, 32],
      [-258, 73, 42],
      [-222, 69, 36],
      [-191, 49, 27],
      [111, 2, 29],
      [137, 13, 22]
    );
    ridge([-160, -55, 7], [-135, -41, 5], [-153, 4, 4], [211, 26, 3], [127, -113, 3]);
    item('beacon', -44, 67, 0.32, 1.24);
    item('beacon', -205, -35, 1, 1.4);
    item('beacon', -180, 83, 0, 1.1);
    item('crane', -70, 86, 0, 1.05);
    item('crane', -96, 92, 0, 0.87);
    item('church', -118, 7);
    l.streets = [
      [
        [-130, 169],
        [-132, 83],
        [-119, 49],
        [-74, 41],
        [-42, 17],
        [-31, -33],
        [-22, -129],
      ],
      [
        [56, 155],
        [66, 93],
        [62, 49],
        [48, 14],
        [66, -15],
        [105, -35],
      ],
    ];
    village(-110, 24, 4, 0.08, 'house');
    village(-61, 62, 4, Math.PI + 0.03);
    village(-53, -29, 3, -1.5);
    village(81, 87, 4, 0.03, 'house');
    village(155, 86, 3, -0.17);
    stop(0, 132, 114, 'Marina');
    stop(0, -88, -95, 'Salinas');
    stop(0, -219, 17, 'Coral');
    stop(1, 127, 58, 'Marina');
    stop(1, 81, -64, 'Lagoa');
    return l;
  }

  function glacier() {
    const { l, stop, span, item, ridge, village } = plan(
      [
        [
          [0, 109],
          [81, 110],
          [157, 140],
          [223, 117],
          [251, 35],
          [191, -17],
          [210, -101],
          [128, -144],
          [48, -113],
          [-47, -122],
          [-139, -88],
          [-211, -118],
          [-252, -57],
          [-206, 7],
          [-232, 93],
          [-160, 145],
          [-75, 111],
        ],
        [
          [-14, 44],
          [70, 54],
          [139, 34],
          [129, -32],
          [52, -54],
          [3, -24],
          [-78, -51],
          [-156, -9],
          [-126, 59],
          [-64, 73],
        ],
      ],
      [1, 0],
      1,
      58,
      0,
      'snowing'
    );
    ridge(
      [91, 111, 5],
      [119, 128, 9],
      [145, 133, 6],
      [121, 160, 5],
      [-247, -81, 7],
      [-248, -46, 8],
      [-222, -27, 6],
      [-199, -60, 6],
      [-105, -103, 3],
      [-76, -114, 3],
      [109, -115, 7],
      [124, -90, 7],
      [179, 61, 6],
      [184, 90, 7],
      [-184, 97, 5],
      [-24, 6, 5],
      [55, 18, 6]
    );
    span(0, 119, 126, 'tunnel', 55);
    span(0, -250, -53, 'tunnel', 55);
    span(0, -90, -110, 'climb', 65);
    item('lift', -35, 84, 0, 1.08);
    item('lift', 40, -82, -0.19);
    item('church', -91, 92, 0.2, 0.9);
    l.streets = [
      [
        [13, 161],
        [11, 95],
        [5, 55],
        [8, 9],
        [0, -28],
        [-27, -65],
        [-72, -68],
      ],
    ];
    village(25, 85, 3, -0.19);
    village(-65, -87, 3, 0.03, 'house');
    village(-134, 91, 3, 0.04);
    village(-168, 36, 4, 1.5);
    stop(0, -31, 109, 'Neve Alta');
    stop(0, 226, 8, 'Cristal');
    stop(0, -226, 76, 'Pinhal');
    stop(1, -88, 72, 'Pinhal');
    stop(1, 83, -53, 'Mirante');
    return l;
  }

  function canyon() {
    const { l, at, stop, item, ridge, water, village } = plan(
      [
        [
          [0, 104],
          [83, 104],
          [176, 121],
          [239, 95],
          [244, 9],
          [202, -88],
          [116, -103],
          [30, -102],
          [-80, -102],
          [-165, -131],
          [-238, -76],
          [-241, 41],
          [-162, 125],
          [-84, 105],
        ],
        [
          [-181, 3],
          [-128, 61],
          [-71, 44],
          [-56, -28],
          [-130, -69],
          [-191, -48],
        ],
      ],
      [3, 1],
      2,
      21,
      1,
      'clear'
    );
    l.wires = false;
    l.sidings.push(
      {
        track: 0,
        at: at(0, 112, -102),
        length: 205,
        side: 1,
        nodes: [
          [65, -145],
          [9, -160],
          [-53, -144],
        ],
        spur: false,
        enabled: true,
      },
      {
        track: 0,
        at: at(0, 40, 104),
        length: 156,
        side: -1,
        nodes: [
          [94, 75],
          [124, 36],
        ],
        tip: [178, 28],
        spur: true,
        enabled: false,
      }
    );
    ridge(
      [-112, 0, 9],
      [-54, 9, 7],
      [-20, 23, 8],
      [18, -26, 9],
      [51, -47, 7],
      [-185, -87, 7],
      [202, 63, 5],
      [173, -63, 7],
      [-9, -133, 4, 24],
      [33, 159, 5]
    );
    water([-136, 18, 16], [-148, 3, 14]);
    item('mine', -45, 82, 0, 1.21);
    item('mine', 161, 12, 0.5, 1.32);
    item('tank', -23, 80);
    item('tank', 182, 10);
    item('barn', -73, 83);
    item('crane', 125, 7, -0.19);
    for (let i = 0; i < 7; i++) item('timber', -68 + i * 5, 94);
    for (let i = 0; i < 19; i++) item('cactus', -28 + i * 5, 66 + 4 * Math.sin(i * 1.9), i, 0.55 + (i % 4) * 0.17);
    l.streets = [
      [
        [157, -162],
        [150, -107],
        [116, -56],
        [91, -12],
        [93, 34],
        [47, 56],
        [3, 53],
      ],
    ];
    village(74, -30, 4, -1.52);
    village(110, 14, 4, 1.54);
    stop(1, -121, 60, 'Ocre');
    stop(1, -135, -68, 'Jaspe');
    stop(0, -212, 78, 'Pedreira');
    return l;
  }

  function metropolis() {
    const belt = (r) => [
      [0, r],
      [99, r],
      [175, r],
      [170 + 0.72 * r, 0.7 * r],
      [170 + r, 0],
      [170 + 0.72 * r, -0.7 * r],
      [175, -r],
      [88, -r],
      [0, -r],
      [-105, -r],
      [-175, -r],
      [-170 - 0.72 * r, -0.7 * r],
      [-170 - r, 0],
      [-170 - 0.72 * r, 0.7 * r],
      [-175, r],
      [-90, r],
    ];
    const { l, lines, at, stop, span, item, village } = plan(
      [
        belt(87),
        belt(70),
        [
          [0, 169],
          [63, 163],
          [91, 120],
          [91, 0],
          [91, -113],
          [65, -161],
          [0, -169],
          [-57, -163],
          [-91, -121],
          [-91, 0],
          [-91, 125],
          [-57, 163],
        ],
      ],
      [4, 2, 0],
      0,
      6,
      1,
      'rain'
    );
    for (const x of [-91, 91]) span(2, x, 0, 'bridge', 202);
    for (const [track, x, z] of [
      [0, -176, 87],
      [1, 173, -70],
    ]) {
      const link = Serra.junctions.suggest(l, lines, track, at(track, x, z), 1 - track);
      if (link) l.links.push(link);
    }
    l.streets = [
      [
        [-268, 1],
        [-144, 1],
        [0, 1],
        [141, 1],
        [270, 1],
      ],
      [
        [-59, 137],
        [-59, 61],
        [-59, -61],
        [-59, -137],
      ],
      [
        [59, 137],
        [59, 61],
        [59, -61],
        [59, -137],
      ],
      [
        [140, 137],
        [140, 65],
        [140, 0],
        [140, -42],
      ],
      [
        [-146, 35],
        [-146, 0],
        [-146, -73],
        [-146, -138],
      ],
    ];
    for (const x of [-181, -118, -31, 0, 31, 116, 168, 198])
      for (const z of [-41, -16, 20, 44]) {
        const n = l.items.length;
        item('highrise', x, z, 0, 0.57 + 0.17 * ((n * 3 + Math.floor(n / 4)) % 5));
      }
    for (const x of [-59, 59]) {
      village(x - 15, 113, 2, Math.PI / 2, 'house');
      village(x + 15, -116, 2, -Math.PI / 2, 'house');
    }
    for (let x = -122; x <= 125; x += 18) if ([59, 91].every((a) => Math.abs(Math.abs(x) - a) > 6)) item('lamp', x, 9);
    for (const track of [0, 1]) {
      stop(track, 0, 78, 'Central');
      stop(track, 0, -78, 'Aurora');
      stop(track, 185, 73, 'Jardins');
      stop(track, -196, -75, 'Mercado');
    }
    stop(2, 0, 169, 'Sul');
    stop(2, 0, -169, 'Norte');
    return l;
  }

  function delta() {
    const { l, stop, water, item, ridge, village, at } = plan(
      [
        [
          [0, 134],
          [98, 127],
          [187, 192],
          [301, 173],
          [340, 87],
          [281, 40],
          [163, 63],
          [82, 8],
          [-27, 2],
          [-93, 60],
          [-188, 26],
          [-300, 64],
          [-323, 156],
          [-229, 195],
          [-97, 157],
        ],
        [
          [-45, -39],
          [61, -55],
          [138, -106],
          [223, -112],
          [273, -169],
          [207, -206],
          [86, -181],
          [0, -211],
          [-112, -169],
          [-218, -188],
          [-309, -118],
          [-260, -35],
          [-156, -55],
        ],
        [
          [173, 6],
          [235, 20],
          [316, -28],
          [300, -102],
          [216, -73],
          [142, -48],
        ],
      ],
      [1, 4, 0],
      0,
      22,
      3,
      'clear',
      2
    );
    l.wires = false;
    for (let z = -244; z <= 244; z += 20) water([Math.sin(z / 47) * 34 - 14, z, 24]);
    for (let x = 0; x < 285; x += 20) water([x, -30 + Math.cos(x / 46) * 17, 20]);
    ridge([-174, 105, 4], [190, 122, 6], [-290, -186, 7], [85, -136, 4], [319, 5, 5]);
    l.streets = [
      [
        [-119, 225],
        [-126, 152],
        [-99, 102],
        [-67, 62],
        [-80, -21],
        [-91, -120],
        [-139, -199],
      ],
      [
        [134, 205],
        [128, 108],
        [117, 24],
        [95, -73],
        [122, -209],
      ],
      [
        [254, 211],
        [256, 137],
        [280, 73],
        [313, 32],
      ],
    ];
    for (const [x, z] of [
      [-57, 104],
      [43, 101],
      [-25, 65],
      [-19, -90],
      [-45, -166],
      [222, -57],
      [171, 34],
      [280, 109],
    ])
      item('mill', x, z, 0.25, 1.18);
    for (const [x, z, columns, rows] of [
      [-252, -130, 2, 3],
      [140, -155, 4, 1],
      [-280, 95, 3, 3],
      [28, 170, 3, 2],
      [28, -105, 2, 2],
    ]) {
      for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) item('field', x + i * 28, z + j * 25);
    }
    item('barn', -137, 74);
    item('barn', -175, -125);
    item('church', -147, 143);
    village(-100, 117, 4, 0.15);
    village(70, 57, 3, 0.1, 'house');
    village(141, 130, 5, -0.16);
    village(-120, -94, 4, 1.69);
    village(-176, -76, 3, 0.09);
    stop(0, -181, 184, 'Celeiro');
    stop(0, 196, 194, 'Girassol');
    stop(0, -170, 30, 'Várzea');
    stop(1, -194, -182, 'Tulipa');
    stop(1, 180, -112, 'Capim');
    stop(1, -170, -54, 'Moinho');
    stop(2, 274, -91, 'Estuário');
    stop(2, 195, 10, 'Foz');
    l.crossings.push({ track: 0, at: at(0, -275, 51) });
    return l;
  }

  // IDs 3–22 are reserved for the twenty user layouts in existing saves.
  Serra.scenarios = {
    0: { name: 'lake' },
    1: { name: 'snow' },
    2: { name: 'mesa' },
    23: { name: 'bridges', create: Serra.crossingScene },
    24: { name: 'fuji', create: Serra.fuji.layout },
    25: { name: 'lighthouseCoast', create: coast, orbit: [0.95, 0.24, 63] },
    26: { name: 'glacier', create: glacier, orbit: [0.86, 0.19, 61] },
    27: { name: 'canyon', create: canyon, orbit: [0.87, 0.18, 66] },
    28: { name: 'metropolis', create: metropolis, orbit: [0.64, 0.21, 64] },
    29: { name: 'delta', create: delta, orbit: [0.46, 0.28, 78] },
  };
})();
