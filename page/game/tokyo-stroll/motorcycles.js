// Gameplay values. Speed in m/s and strength relative to the basic scooter.
Tokyo.bikes = [
  { id: 'stock', price: 0, speed: 16.5, torque: 5.1, brake: 17, strength: 1, pitch: 1, color: 0xf6f2e6 },
  {
    id: 'xtx',
    name: 'Yamaha XTX',
    price: 12000,
    speed: 21,
    torque: 6.4,
    brake: 19,
    strength: 1.4,
    pitch: 0.86,
    color: 0x1557e5,
  },
  {
    id: 'harley',
    name: 'Harley-Davidson',
    price: 22000,
    speed: 25,
    torque: 7.3,
    brake: 21,
    strength: 1.8,
    pitch: 0.53,
    color: 0xf16a16,
  },
  {
    id: 'ninja',
    name: 'Kawasaki Ninja',
    price: 35000,
    speed: 30,
    torque: 8.8,
    brake: 24,
    strength: 2.3,
    pitch: 1.12,
    color: 0x71d416,
  },
  {
    id: 'ducati',
    name: 'Ducati',
    price: 50000,
    speed: 35,
    torque: 10,
    brake: 27,
    strength: 3,
    pitch: 0.94,
    color: 0xee2026,
  },
];

// Built on first use. The same Sculta geometry drives the showroom and street.
Tokyo.buildMotorcycle = (spec, { oval, rod, decal, panel }) => {
  const { T, Batch, PI, vec } = Tokyo;
  const { id, color } = spec;
  const trail = id === 'xtx',
    cruiser = id === 'harley',
    ninja = id === 'ninja';
  const sport = !trail && !cruiser;
  const ducati = id === 'ducati';
  const half = cruiser ? 0.785 : trail ? 0.741 : 0.707;
  const radius = trail ? 0.326 : 0.31;
  const shell = new Batch(),
    bars = new Batch(),
    wheel = new Batch(),
    badges = new T.Group();
  const dark = 0x181d24,
    black = 0x090b10,
    metal = 0x687482,
    silver = 0xdbe2ea,
    gold = 0xd6a342;
  const rim = ducati ? 0xb39151 : cruiser ? silver : dark;
  const part = (b, name, tint, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, yaw = 0, roll = 0) =>
    b.add(
      Tokyo.vehiclePart(name),
      vec(x, y, z),
      vec(w, h, d),
      new T.Quaternion().setFromEuler(new T.Euler(0, yaw, roll, 'YXZ')),
      tint,
    );
  const axle = (b, x, y, z, r, width, c) => b.rod(vec(x, y, z - width / 2), vec(x, y, z + width / 2), r, c, 24);
  const ring = (r, tube, c, z = 0) =>
    wheel.add(new T.TorusGeometry(r, tube, 6, 32), vec(0, 0, z), vec(1, 1, 1), new T.Quaternion(), c);
  const count = trail ? 24 : cruiser ? 12 : ninja ? 6 : 5;
  part(wheel, 'bikeTyre', 0x13151a, 0, 0, 0, radius / 0.31, radius / 0.31, cruiser ? 1.18 : trail ? 0.82 : 1);
  ring(0.208, 0.02, rim);
  axle(wheel, 0, 0, 0, 0.054, 0.21, metal);
  for (const side of [-1, 1]) {
    ring(0.211, 0.007, trail ? color : cruiser ? silver : ducati ? gold : color, side * 0.044);
    ring(0.137, 0.013, metal, side * 0.061);
    ring(0.149, 0.003, silver, side * 0.061);
    for (let i = 0; i < count; i++) {
      const a = (PI * 2 * i) / count,
        b = a + (trail ? 0.24 : 0.13) * side;
      rod(
        wheel,
        [0.044 * Math.cos(a), 0.044 * Math.sin(a), side * 0.039],
        [0.207 * Math.cos(b), 0.207 * Math.sin(b), side * 0.022],
        trail ? 0.004 : cruiser ? 0.012 : 0.017,
        trail || cruiser ? silver : ducati ? gold : 0x424952,
        0.76,
      );
    }
    for (let i = 0; i < 6; i++) {
      const a = (PI * i) / 3;
      rod(wheel, [0, 0, side * 0.061], [0.135 * Math.cos(a), 0.135 * Math.sin(a), side * 0.061], 0.008, metal);
    }
  }
  // Seat, rear subframe, chain, silencer, insulated case rack.
  part(shell, 'tailFin', cruiser || ninja ? dark : color);
  rod(shell, [0.238, 0.823, 0], [0.523, 0.958, 0], 0.062, dark);
  rod(bars, [-0.1, 0.921, -0.123], [-0.1, 0.921, 0.123], 0.041, metal);
  shell.box(-0.955, 0.433, 0, 0.032, 0.126, 0.229, black, 0, 0.22);
  part(shell, 'saddle', dark, -0.014, 0.095, 0, 0.87, 0.9, 0.87);
  shell.box(-0.69, 0.855, 0, 0.634, 0.045, 0.47, metal);
  shell.box(-0.912, 0.59, 0, 0.077, 0.37, 0.183, dark, 0, 0.16);
  shell.box(-0.95, 0.603, 0, 0.058, 0.09, 0.237, 0x971b21);
  for (const y of [0.262, 0.368]) rod(shell, [-half, y, -0.115], [-0.09, y + 0.04, -0.115], 0.012, dark);
  const brand = decal(512, 128, (c) => {
    c.fillStyle = cruiser ? '#101114' : ninja ? '#101610' : 'white';
    c.font = cruiser ? '900 88px Arial' : 'italic 900 112px Arial';
    c.fillText(cruiser ? 'HARLEY-DAVIDSON' : ninja ? 'Ninja' : trail ? 'YAMAHA' : 'DUCATI', 256, 98, 494);
  });
  for (const s of [-1, 1]) {
    const side = s * 0.125;
    rod(shell, [-half, radius, side], [-0.067, 0.436, side], 0.043, cruiser ? silver : metal, 1.3);
    rod(shell, [-0.59, 0.346, side], [-0.466, 0.691, side], 0.037, black);
    for (let j = 0; j < 7; j++) {
      const x = -0.553 + j * 0.01,
        y = 0.46 + j * 0.03;
      rod(shell, [x, y, side], [x + 0.004, y + 0.012, side], 0.045, cruiser ? silver : gold);
    }
    rod(shell, [-0.078, 0.398, side], [-0.59, 0.778, side], 0.026, metal);
    rod(shell, [-0.335, 0.661, side], [0.363, 0.777, side], 0.029, cruiser || ninja ? dark : color);
    rod(shell, [-0.565, 0.732, side], [-0.8, 0.862, s * 0.19], 0.019, metal);
    rod(shell, [-0.426, 0.737, side], [-0.487, 0.864, s * 0.19], 0.021, metal);
    axle(shell, 0.17, 0.28, s * 0.178, 0.021, 0.17, dark);
    const ex = trail ? 0.686 : cruiser ? 0.267 : 0.44;
    if (ducati) {
      // Short twin outlets tucked under the engine.
      rod(shell, [0.225, 0.348, s * 0.144], [0.066, 0.208, s * 0.167], 0.035, metal);
      rod(shell, [0.129, 0.231, s * 0.155], [-0.355, 0.271, s * 0.185], 0.073, metal, 0.78);
      rod(shell, [-0.355, 0.271, s * 0.185], [-0.375, 0.273, s * 0.185], 0.057, silver);
      rod(shell, [-0.375, 0.273, s * 0.185], [-0.378, 0.273, s * 0.185], 0.046, dark);
    } else if (s === 1 || trail || cruiser) {
      const tip = [-0.924, ex, s * 0.201];
      const bend = [0.247, 0.506, s * 0.1];
      rod(shell, [0.093, 0.59, s * 0.072], bend, 0.032, metal);
      rod(shell, bend, [0.103, 0.213, s * 0.181], 0.031, silver);
      oval(shell, ...bend, 0.032, 0.032, 0.032, silver);
      rod(shell, [0.103, 0.213, s * 0.181], [-0.489, ex - 0.084, s * 0.201], 0.032, silver);
      rod(shell, [-0.324, ex - 0.096, s * 0.201], tip, cruiser ? 0.047 : 0.062, cruiser ? silver : dark, 1.15);
      rod(shell, tip, [-0.947, ex + 0.004, s * 0.201], 0.065, silver);
      rod(shell, [-0.947, ex + 0.004, s * 0.201], [-0.952, ex + 0.005, s * 0.201], 0.046, black);
    }
    // Telescoping fork, brake caliper, grips and mirrors follow steering.
    const x = half - 0.634;
    rod(bars, [x, radius, s * 0.104], [-0.15, 1.037, s * 0.104], 0.028, silver);
    rod(bars, [x, radius, s * 0.104], [x * 0.62 - 0.057, 0.58, s * 0.104], 0.039, metal);
    rod(bars, [x * 0.45 - 0.083, 0.709, s * 0.104], [-0.146, 1.026, s * 0.104], 0.037, cruiser ? dark : gold);
    bars.box(x - 0.122, radius + 0.069, s * 0.077, 0.068, 0.124, 0.048, cruiser ? dark : 0xcc4627, 0, -0.34);
    rod(bars, [-0.132, 1.026, 0], [-0.25, 1.071, s * 0.321], 0.021, cruiser ? silver : dark);
    rod(bars, [-0.224, 1.061, s * 0.23], [-0.265, 1.074, s * 0.393], 0.026, black);
    rod(bars, [-0.178, 1.076, s * 0.21], [-0.18, 1.045, s * 0.375], 0.009, silver);
    rod(bars, [-0.16, 1.061, s * 0.193], [-0.097, 1.235, s * 0.372], 0.011, cruiser ? silver : dark);
    oval(bars, -0.097, 1.235, s * 0.372, 0.033, 0.052, 0.089, cruiser ? silver : dark);
    oval(bars, -0.112, 1.236, s * 0.372, 0.024, 0.046, 0.079, 0x96b5c8);
    oval(bars, -0.072, 0.981, s * 0.168, 0.038, 0.028, 0.042, 0xfc9211);
    panel(
      badges,
      brand,
      cruiser ? 0.282 : 0.201,
      0.067,
      sport ? 0.367 : 0.276,
      sport ? 0.765 : 0.854,
      s * (ninja ? 0.234 : sport ? 0.214 : cruiser ? 0.174 : 0.171),
      s > 0 ? 0 : PI,
    );
  }
  part(
    bars,
    'fender',
    cruiser ? dark : color,
    half - 0.634,
    trail ? 0.451 : radius,
    0,
    trail ? 1.35 : 1.2,
    1.21,
    1.19,
  );
  bars.box(-0.181, 1.069, 0, 0.092, 0.079, 0.245, dark, 0, 0.52);
  part(shell, cruiser ? 'cruiserTank' : trail ? 'trailTank' : 'raceTank', color);
  axle(shell, -0.014, 0.39, 0, 0.153, 0.286, metal);
  for (const s of [-1, 1]) {
    axle(shell, -0.014, 0.39, s * 0.15, 0.115, 0.027, dark);
    axle(shell, -0.014, 0.39, s * 0.166, 0.079, 0.009, cruiser ? silver : gold);
    axle(shell, -0.014, 0.39, s * 0.173, 0.047, 0.009, metal);
  }
  if (sport) {
    part(shell, 'racePan', ninja ? dark : color);
    if (ninja) part(shell, 'racePan', color, 0.024, 0.29, 0, 0.968, 0.65, 1.095);
    part(
      shell,
      'noseCone',
      color,
      ninja ? 0 : -0.02,
      ninja ? 0 : -0.021,
      0,
      ninja ? 1 : 1.03,
      ninja ? 1 : 1.03,
      1,
    );
    part(shell, 'bikeScreen', 0x1a2937, ninja ? 0.043 : 0, 0, 0, 1, ninja ? 1.05 : 1, 1);
    for (const s of [-1, 1]) {
      part(shell, 'blade', black, 0.342, 0.639, s * 0.222, 1.04, 1.28, 1, -s * 0.1, 0.22);
      if (ninja) {
        part(shell, 'blade', color, -0.484, 0.716, s * 0.162, 1.39, 0.72, 1);
        part(shell, 'blade', silver, 0.268, 0.54, s * 0.201, 1.03, 0.44, 1, -s * 0.14, 0.33);
      } else {
        for (let j = 0; j < 3; j++)
          part(shell, 'blade', dark, 0.337, 0.578 - 0.034 * j, s * (0.219 - 0.002 * j), 0.39, 0.29, 1, 0, 0.08);
      }
      part(shell, 'blade', ninja ? 0xf5fff5 : dark, 0.186, 0.414, s * 0.165, 1.23, 0.75, 1, -s * 0.198, 0.16);
      // Cat-eye bezels and LED strips wrap around the nose.
      const yaw = s * 0.92;
      part(shell, 'blade', dark, 0.741, 0.86, s * 0.124, 0.76, 1.13, 1, yaw, s * 0.18);
      part(shell, 'blade', 0xf5ffff, 0.753, 0.872, s * 0.131, 0.68, 0.47, 1, yaw, s * 0.18);
      if (ninja) rod(shell, [0.1, 0.248, s * 0.161], [0.337, 0.288, s * 0.19], 0.013, dark);
    }
  } else {
    // Exposed cylinder fins and crankcase on the trail bike and V-twin.
    for (const direction of cruiser ? [-1, 1] : [0.36]) {
      const x = direction * 0.165;
      rod(shell, [0.02, 0.405, 0], [0.041 + x, 0.739, 0], 0.134, dark);
      for (let j = 0; j < 9; j++) {
        const k = 0.29 + j * 0.075;
        rod(
          shell,
          [0.02 + (0.021 + x) * k, 0.405 + 0.334 * k, 0],
          [0.026 + (0.021 + x) * k, 0.413 + 0.334 * k, 0],
          0.147,
          cruiser ? silver : metal,
        );
      }
    }
    if (cruiser) {
      rod(bars, [-0.165, 0.923, 0], [0.114, 0.923, 0], 0.105, dark, 1.18);
      rod(bars, [0.114, 0.923, 0], [0.14, 0.923, 0], 0.127, silver);
      rod(bars, [0.14, 0.923, 0], [0.153, 0.923, 0], 0.099, 0xfff5c5);
      part(shell, 'fender', dark, -half, radius, 0, 1.21, 1.2, 1.31);
    } else {
      part(bars, 'cowl', color, -0.022, 0.977, 0, 0.61, 0.77, 1.45);
      bars.box(0.059, 0.947, 0, 0.056, 0.125, 0.192, 0xe9faff, 0, 0.255);
      bars.box(0.12, 0.845, 0, 0.48, 0.037, 0.194, color, 0, -0.09);
      for (const s of [-1, 1]) part(shell, 'blade', 0xfafafa, -0.405, 0.72, s * 0.159, 1.06, 0.84, 1);
    }
  }
  return {
    shell: shell.mesh().geometry,
    handle: bars.mesh().geometry,
    wheel: wheel.mesh().geometry,
    radius,
    wheelbase: half * 2,
    badges,
  };
};
