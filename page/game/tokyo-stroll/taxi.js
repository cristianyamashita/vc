// A tall, low-floor taxi. +X is the bonnet and the sliding door is on -Z.
// The fleet shares its wheel geometry and one transparent sheet of lettering.
Tokyo.taxis = () => {
  const { Batch, paint, chrome, glow, PI, T, canvasMap, street, halo } = Mercer;
  const ink = 0x080e1b,
    seal = 0x0c1017,
    nickel = 0x9ca8b3,
    steel = 0x495162,
    pearl = 0xd1d5da;
  const atlas = canvasMap('cab', 1024, 1024, (c) => {
    const text = (s, x, y, font, style = '#fff', w = 470) => {
      c.font = font;
      c.fillStyle = style;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(s, x, y, w);
    };
    const disc = (x, y, r, fill) => {
      c.beginPath();
      c.arc(x, y, r, 0, PI * 2);
      c.fillStyle = fill;
      c.fill();
    };
    // Door seal, gold call sign and the small accessibility stickers.
    text('TEITO  TAXI', 256, 45, 'bold italic 66px Georgia', '#eee2c3');
    text('東  京    3  3  0  3', 256, 135, 'bold 45px sans-serif', '#dbc49a');
    for (let i = 0; i < 24; i++) {
      c.save();
      c.translate(256, 328);
      c.rotate((i * PI) / 12);
      c.fillStyle = '#f2f4ef';
      c.fillRect(-10, -124, 22, 25);
      c.fillRect(-20, -99, 19, 18);
      if (i % 2 === 0) c.fillRect(0, -82, 21, 13);
      c.restore();
    }
    text('TOKYO 2020', 256, 477, 'bold 42px Arial');
    text('TOYOTA', 256, 538, '900 52px Arial', '#ff3b3a');
    text('START YOUR IMPOSSIBLE', 256, 584, 'bold 21px Arial');
    c.fillStyle = '#009255';
    c.fillRect(9, 632, 185, 179);
    text('♿', 102, 694, 'bold 106px sans-serif');
    text('UD TAXI', 102, 782, 'bold 29px Arial');
    disc(296, 707, 68, '#ba1b27');
    disc(296, 707, 50, '#eee3cd');
    disc(296, 707, 44, '#b01a27');
    text('帝', 296, 710, 'bold 60px sans-serif');
    disc(433, 708, 44, '#ca994f');
    text('無線', 433, 709, 'bold 31px sans-serif', '#24180e');
    disc(105, 917, 88, '#f3f3ef');
    disc(105, 917, 79, '#2886be');
    text('タクシー', 105, 925, 'bold 31px sans-serif');
    text('TEITO', 365, 899, '900 italic 77px Arial', '#175c97');
    text('TAXI', 365, 958, 'bold 41px Arial', '#175c97');
    c.fillStyle = '#0c1116';
    c.fillRect(545, 12, 460, 145);
    text('空 車', 775, 86, '900 122px sans-serif', '#ff492a');
    // Reflective company wordmarks on the tailgate.
    text('JPN TAXI', 775, 227, 'italic bold 74px Arial', '#deebf6');
    text('帝 都 自 動 車 交 通', 775, 325, 'bold 48px sans-serif', '#ecd8ac');
  });
  function decal(b, x, y, z, w, h, ry, rect, rx = 0) {
    const [u, v, a, d] = rect;
    b.face(x, y, z, w, h, atlas, 0xffffff, glow, rx, ry, [u / 1024, 1 - (v + d) / 1024, a / 1024, d / 1024]);
  }
  const axles = [-1.355, 1.345],
    radius = 0.322,
    arch = 0.367;
  function hub() {
    const b = new Batch();
    const circle = (z, r, d, c, m = 0) => b.cylinder(0, 0, z, r, d, c, m, 1, 36, PI / 2);
    circle(0, 0.309, 0.175, 0x101116);
    for (const s of [-1, 1]) b.shape(new T.TorusGeometry(0.29, 0.032, 7, 36), 0, 0, s * 0.065, 1, 1, 1, 0x18191b);
    for (let i = -2; i <= 2; i++) circle(i * 0.028, radius, 0.023, 0x202126);
    circle(0.095, 0.251, 0.012, 0x17181d);
    circle(0.104, 0.216, 0.012, nickel, chrome);
    circle(0.111, 0.193, 0.008, 0x232731);
    circle(0.116, 0.103, 0.017, nickel, chrome);
    for (let i = 0; i < 18; i++) {
      const a = (2 * PI * i) / 18;
      b.box(
        0.148 * Math.sin(a),
        0.148 * Math.cos(a),
        0.119,
        0.025,
        0.103,
        0.019,
        pearl,
        chrome,
        '',
        null,
        0,
        0,
        -a,
      );
      if (i % 3 === 0) b.ball(0.071 * Math.sin(a), 0.071 * Math.cos(a), 0.127, 0.012, 0.012, 0.008, steel);
    }
    circle(0.13, 0.048, 0.011, pearl, chrome);
    return b.build(new T.Group());
  }
  const wheel = hub();
  function shell(b, driver) {
    // Small radii at the beltline catch the sky along the full side of the cab.
    const rows = [];
    function section(x, low = 0.177) {
      const edge = T.MathUtils.smoothstep(Math.abs(x), 1.76, 2.27);
      const w = 0.883 - edge * 0.137,
        h = 0.975 - edge * (x > 0 ? 0.128 : 0.032);
      const side = [
        [low, w - 0.09],
        [low + 0.022, w - 0.036],
        [Math.max(0.3, low + 0.04), w - 0.013],
        [Math.max(0.48, low + 0.047), w - 0.006],
        [Math.max(0.703, low + 0.053), w + 0.001],
        [h - 0.132, w + 0.004],
        [h - 0.084, w + 0.001],
        [h - 0.063, w - 0.012],
        [h - 0.047, w - 0.016],
        [h - 0.019, w - 0.052],
        [h, w - 0.127],
        [h + 0.014, 0.5],
      ];
      rows.push([
        ...side.map(([y, z]) => [x, y, -z]),
        [x, h + 0.022, 0],
        ...side.reverse().map(([y, z]) => [x, y, z]),
      ]);
    }
    for (const x of [-2.22, -2.19, -2.11, -2, -1.874, -1.74]) section(x);
    for (const center of axles) {
      if (center > 0) for (const x of [-0.96, -0.8, -0.28, 0.36, 0.89, 0.958]) section(x);
      const lip = [];
      for (let i = 0; i <= 22; i++) {
        const a = (PI * i) / 22,
          x = center - arch * Math.cos(a),
          y = radius + arch * Math.sin(a);
        section(x, y);
        lip.push([x, y]);
      }
      for (const s of [-1, 1]) {
        b.cylinder(center, radius, s * 0.696, arch, 0.097, seal, 0, 1, 32, PI / 2);
        b.tube(
          lip.map(([x, y]) => [x, y, 0.885 * s]),
          0.014,
          ink,
          paint,
        );
      }
    }
    for (const x of [1.73, 1.87, 2, 2.106, 2.18, 2.21]) section(x);
    const n = rows[0].length;
    b.surface(n, rows.length - 1, (_, __, i, j) => rows[j][i % n], ink, paint);
    for (const row of [rows[0], rows.at(-1)])
      b.surface(n, 1, (_, __, i, j) => (j ? [row[0][0], 0.515, 0] : row[i % n]), ink, paint, '', row === rows[0]);
    b.box(0, 0.223, 0, 4.23, 0.093, 1.455, seal);
    // Glasshouse with a nearly upright rear window and curved windscreen.
    const profile = [
      [-2.116, 1.001, 0.772],
      [-2.104, 1.133, 0.782],
      [-1.987, 1.601, 0.735],
      [-1.931, 1.682, 0.71],
      [-1.804, 1.725, 0.712],
      [-1.315, 1.748, 0.717],
      [-0.42, 1.748, 0.719],
      [0.197, 1.725, 0.724],
      [0.355, 1.686, 0.72],
      [0.44, 1.623, 0.729],
      [0.705, 1.403, 0.766],
      [0.957, 1.138, 0.795],
      [1.048, 1.002, 0.819],
    ];
    const cabin = profile.map(([x, h, w]) => [
      [x, 0.949, -0.846],
      [x, 1, -0.843],
      [x, h - 0.04, -w],
      [x, h, -w + 0.024],
      [x, h + 0.023, -w * 0.69],
      [x, h + 0.035, 0],
      [x, h + 0.023, w * 0.69],
      [x, h, w - 0.024],
      [x, h - 0.04, w],
      [x, 1, 0.843],
      [x, 0.949, 0.846],
    ]);
    b.surface(10, cabin.length - 1, (_, __, i, j) => cabin[j][i], seal, 0, 'tint');
    const roof = profile.slice(2, 10).map(([x, h, w]) => [
      [x, h - 0.018, -w - 0.018],
      [x, h + 0.016, -w - 0.01],
      [x, h + 0.044, -w + 0.054],
      [x, h + 0.065, -0.43],
      [x, h + 0.073, 0],
      [x, h + 0.065, 0.43],
      [x, h + 0.044, w - 0.054],
      [x, h + 0.016, w + 0.01],
      [x, h - 0.018, w + 0.018],
    ]);
    b.surface(8, roof.length - 1, (_, __, i, j) => roof[j][i], ink, paint);
    b.box(-0.43, 0.983, 0, 2.9, 0.045, 1.622, seal);
    b.box(0.774, 1.019, 0, 0.527, 0.077, 1.46, 0x17202a);
    b.box(-1.841, 1.038, 0, 0.407, 0.088, 1.446, seal);
    for (const s of [-1, 1]) {
      const arc = profile.map(([x, h, w]) => [x, h - 0.018, s * (w + 0.005)]);
      b.tube(arc, 0.033, ink, paint);
      b.tube(arc.slice(0, 5), 0.063, ink, paint);
      b.tube(arc.slice(8), 0.045, ink, paint);
      b.tube(arc.slice(3, 9), 0.007, nickel, chrome);
      for (const [x, w] of [
        [-0.225, 0.119],
        [-1.345, 0.102],
        [-1.86, 0.144],
      ]) {
        const top = x < -1.7 ? 1.66 : 1.723;
        b.surface(
          1,
          1,
          (u, v) => [x + w * (u - 0.5) - v * 0.029, 0.963 + v * (top - 0.963), s * (0.849 - v * 0.111)],
          seal,
          paint,
        );
      }
      b.bar([-2.01, 0.984, 0.848 * s], [1.035, 0.984, 0.848 * s], 0.025, seal);
      b.bar([-1.967, 0.963, 0.857 * s], [1.018, 0.963, 0.857 * s], 0.008, nickel, chrome);
      b.tube(
        [
          [-1.338, 1.003, 0.852 * s],
          [-1.34, 1.544, 0.769 * s],
          [-1.299, 1.637, 0.757 * s],
          [-1.208, 1.675, 0.751 * s],
          [-0.355, 1.675, 0.751 * s],
          [-0.281, 1.642, 0.756 * s],
          [-0.26, 1.535, 0.777 * s],
          [-0.238, 1.003, 0.852 * s],
        ],
        0.016,
        seal,
      );
      b.tube(
        [
          [-1.976, 0.978, 0.849 * s],
          [-1.934, 1.29, 0.812 * s],
          [-1.802, 1.628, 0.763 * s],
        ],
        0.062,
        ink,
        paint,
      );
      // Sliding door track, sills and opposing handles.
      b.tube(
        [
          [-1.992, 0.863, 0.831 * s],
          [-1.869, 0.843, 0.877 * s],
          [-1.136, 0.843, 0.889 * s],
        ],
        0.014,
        seal,
      );
      for (const x of [-0.236, 0.928])
        b.tube(
          [
            [x, 0.965, s * 0.855],
            [x, 0.878, s * 0.89],
            [x, 0.448, s * 0.887],
            [x, 0.259, s * 0.867],
          ],
          0.006,
          seal,
        );
      b.tube(
        [
          [-1.348, 0.963, s * 0.857],
          [-1.314, 0.759, s * 0.89],
          [-1.075, 0.68, s * 0.891],
          [-0.956, 0.43, s * 0.884],
          [-0.94, 0.229, s * 0.859],
          [0.953, 0.229, s * 0.859],
        ],
        0.007,
        seal,
      );
      for (const x of [-0.398, -0.075]) {
        b.ball(x, 0.819, s * 0.889, 0.124, 0.04, 0.011, seal);
        b.ball(x, 0.831, s * 0.902, 0.108, 0.024, 0.019, pearl, chrome);
      }
      b.box(-0.482, 0.205, s * 0.877, 1.04, 0.021, 0.037, nickel, chrome);
      b.bar([0.91, 1.021, s * 0.725], [0.964, 1.065, s * 0.046], 0.011, seal);
      // Bonnet-mounted mirrors rather than door mirrors.
      b.bar([1.63, 0.94, s * 0.722], [1.62, 1.103, s * 0.869], 0.023, seal);
      b.ball(1.629, 1.128, s * 0.87, 0.084, 0.075, 0.104, ink, paint);
      b.ball(1.582, 1.123, s * 0.87, 0.046, 0.062, 0.091, nickel, chrome);
      for (const x of [-1.171, -0.053]) {
        b.ball(x, 1.083, s * 0.39, 0.118, 0.237, 0.244, 0x282837);
        b.ball(x - 0.038, 1.331, s * 0.39, 0.077, 0.106, 0.135, 0x3b404a);
        b.box(x + 0.038, 1.267, s * 0.39, 0.121, 0.058, 0.339, 0xc8ced1);
      }
      const yaw = s < 0 ? PI : 0;
      const door = (x, y, w, h, r) => decal(b, x, y, 0.892 * s, w, h, yaw, r);
      door(0.434, 0.862, 0.593, 0.095, [0, 1, 512, 92]);
      door(0.35, 0.444, 0.431, 0.072, [0, 96, 512, 84]);
      door(-0.719, 0.648, 0.431, 0.355, [0, 193, 512, 314]);
      door(-0.719, 0.393, 0.457, 0.099, [0, 508, 512, 102]);
      door(0.087, 0.661, 0.104, 0.104, [223, 630, 147, 149]);
      door(0.617, 0.69, 0.106, 0.106, [379, 650, 108, 111]);
      door(-1.597, 0.823, 0.16, 0.16, [3, 626, 197, 191]);
      decal(b, -1.127, 1.181, s * 0.821, 0.138, 0.138, yaw, [7, 819, 197, 196], -s * 0.158);
    }
    // Right-hand-drive cockpit, uniform and steering wheel.
    b.shape(new T.TorusGeometry(0.149, 0.017, 6, 22), 0.545, 1.142, 0.392, 1, 1, 1, seal, 0, '', 0, 1.18);
    driver.ball(0.16, 1.133, 0.39, 0.132, 0.215, 0.195, 0x223048);
    driver.ball(0.174, 1.393, 0.39, 0.101, 0.131, 0.098, 0xb07b59);
    driver.ball(0.142, 1.457, 0.39, 0.111, 0.091, 0.103, 0x1b1c21);
    for (const s of [-1, 1]) {
      driver.bar([0.143, 1.209, 0.39 + s * 0.153], [0.512, 1.162, 0.39 + s * 0.13], 0.047, 0x253043);
      driver.ball(0.518, 1.163, 0.39 + s * 0.129, 0.041, 0.037, 0.038, 0xdca988);
    }
    b.box(0.76, 1.113, -0.362, 0.06, 0.126, 0.394, seal);
    decal(b, 0.793, 1.113, -0.362, 0.372, 0.115, PI / 2, [545, 12, 460, 145]);
    b.box(0.423, 1.56, 0, 0.058, 0.073, 0.244, seal);
    b.bar([0.423, 1.56, 0], [0.327, 1.677, 0], 0.011, seal);
  }
  function trim(b, id) {
    const tag = canvasMap('plate-cab-' + id, 384, 192, (c, w, h) => {
      c.fillStyle = '#006443';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f2f3e9';
      c.textAlign = 'center';
      c.font = 'bold 47px sans-serif';
      c.fillText('足立  500', 192, 57);
      c.font = 'bold 94px sans-serif';
      c.fillText('い ' + id, 192, 159, 356);
    });
    // Slatted grille, square projector housings and wraparound rear clusters.
    b.box(2.212, 0.593, 0, 0.047, 0.331, 0.883, seal);
    b.box(2.217, 0.317, 0, 0.035, 0.121, 1.206, seal);
    for (let i = 0; i < 7; i++) b.box(2.24, 0.485 + 0.037 * i, 0, 0.015, 0.012, 0.822, steel, chrome);
    for (const y of [0.43, 0.752]) b.box(2.242, y, 0, 0.024, 0.027, 0.847, nickel, chrome);
    b.ball(2.261, 0.698, 0, 0.022, 0.036, 0.059, pearl, chrome);
    for (const s of [-1, 1]) {
      b.box(2.238, 0.59, 0.428 * s, 0.024, 0.332, 0.025, nickel, chrome);
      // The chrome bezel follows the corner into a dark reflector surround.
      b.ball(2.12, 0.678, 0.638 * s, 0.137, 0.128, 0.201, steel, chrome);
      b.box(2.205, 0.683, 0.595 * s, 0.04, 0.174, 0.328, seal);
      for (const y of [0.582, 0.776])
        b.tube(
          [
            [2.248, y, 0.418 * s],
            [2.232, y, 0.734 * s],
            [2.157, y, 0.8 * s],
            [1.951, y + 0.009, 0.859 * s],
          ],
          0.012,
          pearl,
          chrome,
        );
      b.ball(2.082, 0.691, 0.791 * s, 0.136, 0.083, 0.036, nickel, chrome);
      b.ball(2.004, 0.72, 0.833 * s, 0.054, 0.024, 0.014, 0xd88437, paint);
      // A continuous corner return ties the fog lamp into the bumper.
      b.ball(2.124, 0.382, 0.678 * s, 0.11, 0.166, 0.123, ink, paint);
      b.tube(
        [
          [2.223, 0.392, 0.596 * s],
          [2.201, 0.389, 0.758 * s],
          [2.11, 0.389, 0.811 * s],
          [1.972, 0.405, 0.85 * s],
        ],
        0.011,
        nickel,
        chrome,
      );
      b.tube(
        [
          [2.216, 0.262, 0.672 * s],
          [2.148, 0.276, 0.765 * s],
          [1.96, 0.296, 0.852 * s],
          [1.775, 0.315, 0.866 * s],
        ],
        0.013,
        ink,
        paint,
      );
      b.tube(
        [
          [2.22, 0.509, 0.416 * s],
          [2.199, 0.532, 0.677 * s],
          [2.097, 0.546, 0.787 * s],
          [1.903, 0.552, 0.875 * s],
        ],
        0.012,
        steel,
        chrome,
      );
      b.tube(
        [
          [2.218, 0.238, 0.161 * s],
          [2.216, 0.238, 0.643 * s],
          [2.145, 0.241, 0.759 * s],
          [1.948, 0.247, 0.85 * s],
        ],
        0.028,
        seal,
      );
      b.tube(
        [
          [2.215, 0.824, 0.418 * s],
          [1.867, 0.98, 0.612 * s],
          [1.039, 1.001, 0.637 * s],
        ],
        0.007,
        seal,
      );
      for (const z of [0.538, 0.674]) {
        b.cylinder(2.249, 0.69, z * s, 0.069, 0.016, nickel, chrome, 1, 16, 0, PI / 2);
        b.cylinder(2.262, 0.69, z * s, 0.048, 0.021, 0xfff6df, glow, 1, 16, 0, PI / 2);
      }
      b.box(2.238, 0.593, 0.606 * s, 0.017, 0.017, 0.36, pearl, chrome);
      b.box(2.223, 0.318, 0.659 * s, 0.035, 0.109, 0.158, nickel, chrome);
      b.box(2.246, 0.324, 0.659 * s, 0.018, 0.069, 0.106, 0xfff2d1, glow);
      b.ball(-2.153, 0.878, s * 0.721, 0.112, 0.19, 0.113, 0x861422, paint);
      b.ball(-2.084, 0.862, s * 0.791, 0.14, 0.147, 0.048, 0x9e0818, paint);
      b.tube(
        [
          [-2.237, 0.489, 0.626 * s],
          [-2.24, 0.487, 0.735 * s],
          [-2.116, 0.486, 0.791 * s],
          [-1.955, 0.476, 0.855 * s],
        ],
        0.012,
        steel,
        chrome,
      );
      b.tube(
        [
          [-2.206, 0.203, 0.064 * s],
          [-2.201, 0.207, 0.713 * s],
          [-2.106, 0.221, 0.761 * s],
          [-1.931, 0.233, 0.845 * s],
        ],
        0.031,
        seal,
      );
      b.box(-2.221, 0.846, s * 0.682, 0.056, 0.29, 0.174, 0x931828, paint);
      for (const y of [0.729, 0.762, 0.901, 0.942, 0.977])
        b.box(-2.254, y, 0.686 * s, 0.014, 0.021, 0.159, 0xfd2a26, glow);
      b.box(-2.255, 0.828, s * 0.686, 0.017, 0.058, 0.16, nickel, chrome);
      b.box(-2.229, 0.341, 0.642 * s, 0.025, 0.034, 0.174, 0x9b1020, paint);
    }
    b.box(-2.227, 0.697, 0, 0.027, 0.034, 1.18, nickel, chrome);
    b.ball(-2.234, 0.822, 0, 0.021, 0.041, 0.061, pearl, chrome);
    decal(b, -2.242, 0.796, -0.393, 0.315, 0.083, -PI / 2, [538, 168, 477, 107]);
    decal(b, -2.242, 0.565, 0.42, 0.32, 0.054, -PI / 2, [538, 281, 477, 87]);
    b.box(-1.978, 1.672, 0, 0.17, 0.066, 1.294, ink, paint);
    for (let i = 0; i < 9; i++)
      b.bar(
        [-2.09 + i * 0.011, 1.155 + i * 0.051, -0.684],
        [-2.09 + i * 0.011, 1.155 + i * 0.051, 0.684],
        0.0023,
        0x593d38,
      );
    b.box(-2.066, 1.656, 0, 0.016, 0.029, 0.451, 0xbf141a, glow);
    b.bar([-2.098, 1.07, 0.048], [-2.089, 1.143, 0.571], 0.012, seal);
    for (const s of [-1, 1]) {
      b.box(2.247 * s, s > 0 ? 0.412 : 0.554, 0, 0.045, 0.18, 0.361, seal);
      b.face(2.271 * s, s > 0 ? 0.412 : 0.554, 0, 0.342, 0.165, tag, 0xffffff, glow, 0, (s * PI) / 2);
    }
    // Blue and white round lantern and the low silver rails.
    for (const s of [-1, 1])
      b.tube(
        [
          [-1.82, 1.75, 0.568 * s],
          [-1.58, 1.795, 0.568 * s],
          [-0.496, 1.806, 0.568 * s],
          [0.099, 1.774, 0.568 * s],
        ],
        0.017,
        nickel,
        chrome,
      );
    b.cylinder(0.008, 1.799, 0, 0.104, 0.036, seal);
    b.ball(0.008, 1.883, 0, 0.103, 0.095, 0.103, 0xf0f5ff, glow);
    b.cylinder(0.008, 1.866, 0, 0.103, 0.019, 0x246cc2, paint, 1, 24);
    for (let i = 0; i < 4; i++) {
      const yaw = (i * PI) / 2;
      decal(
        b,
        0.008 + Math.sin(yaw) * 0.104,
        1.899,
        Math.cos(yaw) * 0.104,
        0.118,
        0.054,
        yaw,
        [210, 846, 302, 148],
      );
    }
  }
  return (id) => {
    const b = new Batch();
    const driver = new Batch();
    shell(b, driver);
    trim(b, id);
    const g = b.build(street),
      wheels = [];
    for (const s of [-1, 1]) {
      for (const axle of axles) {
        const w = wheel.clone();
        w.position.set(axle, radius, s * 0.763);
        w.rotation.y = s > 0 ? 0 : PI;
        g.add(w);
        wheels.push(w);
      }
      halo(g, 2.296, 0.679, 0.611 * s, 0.843, 0xfff1dc, 0.48);
      halo(g, -2.287, 0.844, 0.686 * s, 0.662, 0xff210d, 0.4);
    }
    const shadow = new Batch();
    shadow.shade(0, 0.018, 0, 6.3, 2.64, 0.86);
    shadow.shade(0, 0.02, 0, 5.26, 2.11, 0.94);
    shadow.build(g);
    g.userData.taxi = true;
    return { g, wheels, nose: 2.21, driver: driver.build(g) };
  };
};
