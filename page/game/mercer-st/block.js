Mercer.block = function () {
  const { PI, Batch, street, buildings, road, glow, chrome, leaf, steel, rand, pick, canvasMap, label, halo } = Mercer;
  const iron = 0x272333,
    brass = 0xd89a54,
    trim = 0xb3a396,
    white = 0xffffff;
  const city = new Batch(),
    paving = new Batch();
  const interiors = ['books', 'residence', 'cafe', 'bakery', 'diner'];
  const front = -0.9;
  function sash(b, x, y, style) {
    const on = rand() < 0.44,
      w = 1.14,
      h = 2.03;
    const frame = style === 2 ? 0xa2896f : 0x493839;
    b.box(x, y, 0.056, w + 0.19, h + 0.17, 0.13, 0x302527);
    const tint = on ? pick([0xffd294, 0xecc8bb, 0xdb9261, 0xffebd7]) : pick([0x16243b, 0x252f49, 0x19223d, 0x364a65]);
    b.face(x, y, 0.13, w, h, 'interiors', tint, glow, 0, 0, [rand() * 0.85, 0.007, 0.142, 0.237]);
    if (!on) {
      b.box(x, y + 0.78, 0.139, w, 0.352, 0.009, 0x243244, Mercer.glass);
    }
    for (const dx of [-0.565, 0, 0.565]) b.box(x + dx, y, 0.16, dx ? 0.06 : 0.025, h, 0.068, iron);
    b.box(x, y + 0.09, 0.17, w, 0.073, 0.071, iron);
    b.box(x, y - 1.09, 0.14, 1.48, 0.145, 0.34, frame);
    b.box(x, y + 1.12, 0.105, 1.44, 0.18, 0.245, style === 0 ? 0x904932 : trim);
    if (rand() < 0.38) {
      const count = 3 + Math.floor(rand() * 10);
      for (let k = 0; k < count; k++) b.box(x, y + 0.98 - k * 0.061, 0.14, w, 0.043, 0.015, on ? 0xcca988 : 0x423a3b);
    }
    if (rand() < 0.13) {
      b.box(x, y - 0.77, 0.32, 0.94, 0.44, 0.48, 0xada598);
      for (let j = 0; j < 5; j++) b.box(x - 0.11, y - 0.88 + j * 0.055, 0.566, 0.61, 0.03, 0.01, iron);
      b.box(x + 0.31, y - 0.77, 0.573, 0.14, 0.14, 0.02, 0x56585b);
    }
  }
  function escape(b, x, floors, width) {
    const half = width * 0.5;
    for (let k = 0; k < floors; k++) {
      const y = 4.28 + k * 2.86,
        sign = k % 2 === 0 ? 1 : -1;
      b.box(x, y, 1, width, 0.11, 0.98, iron);
      for (const z of [0.48, 1.46]) {
        b.box(x, y + 0.94, z, width, 0.06, 0.055, iron);
        b.box(x, y + 0.22, z, width, 0.043, 0.045, iron);
      }
      for (let j = 0; j <= 22; j++) b.box(x - half + (j * width) / 22, y + 0.48, 1.46, 0.033, 0.96, 0.033, iron);
      for (const side of [-1, 1]) {
        const sx = x + side * half;
        b.box(sx, y + 0.94, 0.97, 0.06, 0.06, 1.04, iron);
        for (let j = 0; j < 6; j++) b.box(sx, y + 0.47, 0.48 + j * 0.17, 0.035, 0.94, 0.035, iron);
        b.bar([sx, y - 1.02, 0.12], [sx, y, 1.4], 0.047, iron);
        b.box(sx, y, 0.26, 0.116, 0.16, 0.58, iron);
      }
      if (k + 1 < floors) {
        for (const z of [0.54, 1.18]) {
          for (const dy of [0, 0.68]) b.bar([x - sign * 1.33, y + dy, z], [x + sign * 1.33, y + dy + 2.86, z], 0.04, iron);
        }
        for (let j = 0; j < 13; j++) {
          const sx = x + (j / 13 - 0.5) * 2.66 * sign;
          b.box(sx, y + j * 0.22, 0.86, 0.22, 0.05, 0.7, iron);
          if (j % 3 === 0) b.box(sx, y + j * 0.22 + 0.34, 1.18, 0.03, 0.68, 0.03, iron);
        }
      }
    }
    for (let j = 0; j < 2; j++) b.box(x + half - 0.22 - j * 0.49, 3.34, 1.49, 0.041, 1.9, 0.045, iron);
    for (let j = 0; j < 7; j++) b.box(x + half - 0.465, 2.4 + j * 0.28, 1.49, 0.51, 0.038, 0.04, iron);
  }
  canvasMap('linen', 256, 256, (ctx) => {
    ctx.fillStyle = '#eee8df';
    ctx.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 256; k++) {
      ctx.fillStyle = k % 3 === 0 ? '#60291032' : '#6a361513';
      ctx.fillRect(k, 0, 1, 256);
      if (k % 2 === 1) ctx.fillRect(0, k, 256, 1);
    }
    for (let i = 0; i < 11; i++) {
      const y = 24 * i;
      ctx.fillStyle = '#fff7cc88';
      ctx.fillRect(5, y, 2, 12);
    }
    const light = ctx.createLinearGradient(0, 0, 256, 0);
    light.addColorStop(0, '#41191964');
    light.addColorStop(0.09, '#00000000');
    light.addColorStop(0.57, '#210a092e');
    light.addColorStop(1, '#160b0a11');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 256, 256);
  });
  function canopy(b, x, w, col, stripe) {
    const n = Math.ceil(w / 0.4);
    for (let j = 0; j < n; j++) {
      const dx = x + w * ((j + 0.5) / n - 0.5),
        color = stripe && j % 2 ? 0xcb7a61 : col;
      b.box(dx, 3.03, 0.81, w / n + 0.004, 0.08, 1.45, color, 0, 'linen', null, 0.38);
      b.box(dx, 2.68, 1.46, w / n, 0.25, 0.06, color, 0, 'linen');
      b.box(dx, 3.04, 0.82, 0.018, 0.09, 1.45, 0x532929, 0, '', null, 0.38);
    }
  }
  function shop(b, w, i, side = false) {
    const colors = [0x223b34, 0x5c3932, 0x285953, 0x432633, 0xa72c29];
    const names = ['B O O K S', '157', 'L U N A    C A F É', 'B R E A D   &   B U T T E R', 'M E R C E R    D I N E R'];
    const c = colors[i],
      width = w - 0.42;
    b.box(0, 1.97, 0.055, w - 0.08, 3.86, 0.13, c);
    if (i === 4) {
      for (let j = 0; j < 8; j++) {
        const x = ((j - 3.5) * width) / 8;
        b.bar([x, 2.548, 0.965], [x, 2.985, 0.965], 0.016, iron);
        b.cylinder(x, 2.538, 0.965, 0.082, 0.11, brass, chrome, 0.77);
        b.ball(x, 2.471, 0.965, 0.066, 0.059, 0.066, 0xffdfa9, glow);
      }
    }
    if (i === 1) {
      for (let j = 0; j < 4; j++)
        b.box(0, 0.25 + 0.19 * j, 1.22 - j * 0.23, 2.88, 0.19, 1.87 - j * 0.46, 0xb2a298, 0, 'concrete', 2);
      b.face(0, 2.09, 0.16, 2, 2.42, 'interiors', 0xdead89, glow, 0, 0, [0.65, 0.01, 0.25, 0.23]);
      for (const x of [-1, 0, 1]) b.box(x, 2.1, 0.2, 0.09, 2.54, 0.21, iron);
      for (const x of [-1.46, 1.46]) {
        b.box(x, 2, 0.22, 0.32, 3.82, 0.36, trim);
        b.box(x, 2.48, 0.47, 0.24, 0.49, 0.24, 0xffdda5, glow);
        b.bar([x, 1.01, 2.14], [x, 1.76, 0.6], 0.035, iron);
        for (let j = 0; j <= 2; j++) b.box(x, 0.63 + j * 0.27, 2.14 - j * 0.72, 0.05, 0.86, 0.05, iron);
      }
      b.box(0, 1.22, 0.2, 1.96, 0.69, 0.24, 0x412827);
    } else {
      const row = [0.75, 0, 0.25, 0.5, 0.25][i];
      b.face(0, 1.62, 0.135, width, 2.36, 'interiors', i === 2 ? 0xe09766 : 0xffecdc, glow, 0, 0, [
        side ? 0.18 : 0,
        row + 0.006,
        side ? 0.8 : 1,
        0.238,
      ]);
      b.box(0, 0.35, 0.18, width, 0.32, 0.19, c);
      const panes = Math.round(width / 1.13);
      for (let j = 0; j <= panes; j++) b.box(width * (j / panes - 0.5), 1.57, 0.218, 0.068, 2.65, 0.145, 0x392635, chrome);
      for (const y of [0.51, 2.49, 2.83]) b.box(0, y, 0.216, width, 0.076, 0.16, brass, chrome);
      const door = width * (0.5 - 0.5 / panes);
      b.box(door, 0.345, 0.31, width / panes, 0.31, 0.23, 0x32262b);
      b.box(door - 0.39, 1.3, 0.324, 0.045, 0.53, 0.07, brass, chrome);
      if (i === 0 || i === 4) canopy(b, 0, width + 0.21, i === 4 ? 0xad2729 : c, i === 4);
      if (i === 2 || i === 3) {
        b.box(0, 2.87, 0.39, width, 0.12, 0.58, c);
        for (let k = -2; k <= 2; k++) b.cylinder(k * 1.11, 2.797, 0.55, 0.092, 0.045, 0xffda96, glow);
      }
    }
    const key = label(
      interiors[i],
      names[i],
      ['#102622', '#241d1c', '#103d39', '#241720', '#671921'][i],
      '#ffdfad',
      'bold 78px Georgia',
      1024,
    );
    const signW = i === 1 ? 1.19 : w - 0.45;
    b.box(0, 3.52, 0.224, signW, 0.64, 0.24, brass);
    b.face(0, 3.52, 0.35, signW - 0.05, 0.51, key);
    for (const x of [-1, 1]) b.box(x * (w * 0.5 - 0.118), 1.98, 0.23, 0.24, 3.95, 0.42, 0x725041);
    b.box(0, 3.96, 0.18, w, 0.16, 0.53, trim);
    b.box(0, 4.08, 0.11, w, 0.091, 0.29, 0x634c43);
  }
  function facade(x, z, w, floors, i, angle = 0, store = false, stairs = false) {
    const b = new Batch(),
      h = 4.18 + 2.86 * floors;
    if (store) shop(b, w, i, angle !== 0);
    else {
      // Service entries on the alley side.
      b.box(0, 1.51, 0.1, 1.93, 2.77, 0.19, 0x24242e);
      b.box(0, 1.48, 0.21, 1.68, 2.58, 0.062, 0x535359);
      b.box(0, 2.15, 0.25, 1.18, 0.48, 0.04, 0xffbc72, glow);
      for (let j = -3; j <= 3; j++) b.box(j * 0.17, 2.15, 0.29, 0.03, 0.49, 0.038, iron);
      b.box(0.64, 1.17, 0.26, 0.18, 0.048, 0.095, brass, chrome);
      b.box(0, 3.12, 0.24, 2.21, 0.12, 0.63, iron);
      b.box(0, 3, 0.33, 0.72, 0.16, 0.29, 0xffe1a9, glow);
      for (const s of [-1, 1]) {
        b.box(s * 2, 1.53, 0.074, 1.24, 0.82, 0.112, iron);
        for (let j = 0; j < 8; j++) b.box(s * 2, 1.22 + j * 0.089, 0.15, 1.15, 0.046, 0.071, 0x7f736b);
      }
    }
    const n = Math.floor(w / 1.98);
    for (let f = 0; f < floors; f++) {
      for (let j = 0; j < n; j++) sash(b, w * ((j + 0.5) / n - 0.5), 5.52 + 2.86 * f, i);
    }
    for (let k = 0; k < 3; k++)
      b.box(0, h - 0.345 + k * 0.155, 0.09 + k * 0.055, w, 0.145, 0.3 + k * 0.145, k === 1 ? iron : trim);
    for (let j = 0.23; j < w; j += 0.34) b.box(j - w / 2, h - 0.54, 0.13, 0.146, 0.284, 0.26, 0x967969);
    if (stairs) escape(b, 0, floors, 4.08);
    b.cylinder(w / 2 - 0.12, (h + 4) / 2, 0.16, 0.075, h - 4, 0x603a34, chrome);
    const g = b.build(buildings, x, 0, z, angle);
    if (!store) halo(g, 0, 2.87, 0.61, 3.1, 0xffc47b, 0.64);
  }
  const vents = [];
  function rooftop(x, y, z, w, i) {
    const b = city;
    b.box(x, y, z, w - 0.13, 0.15, 9.54, 0x514746, 0, 'concrete', 3);
    for (const side of [-1, 1]) {
      b.box(x, y + 0.19, z + side * 4.79, w, 0.47, 0.22, 0x82463a);
      b.box(x + side * (w / 2 - 0.12), y + 0.19, z, 0.22, 0.47, 9.68, 0x804739);
      b.box(x, y + 0.44, z + side * 4.79, w, 0.073, 0.27, 0xa1938b);
      b.box(x + side * (w / 2 - 0.12), y + 0.44, z, 0.26, 0.073, 9.68, 0xab9991);
    }
    for (let j = 0; j < 2; j++) {
      const u = x + (j ? 1.6 : -1.4),
        v = z + 2.5 - rand() * 1.4;
      b.shade(u, y + 0.08, v, 3.1, 2.45);
      b.box(u, y + 0.49, v, 1.52, 0.84, 1.18, 0x898587, steel);
      for (let n = 0; n < 7; n++) b.box(u, y + 0.23 + n * 0.08, v + 0.601, 1.34, 0.053, 0.025, iron);
      b.cylinder(u, y + 0.91, v, 0.509, 0.05, iron, 0, 1, 24);
      for (let n = -4; n <= 4; n++) b.box(u + n * 0.098, y + 0.949, v, 0.032, 0.022, 0.94, 0x494957);
    }
    const sx = x + w / 2 - 0.77;
    b.box(sx, y + 0.68, z - 2.68, 0.88, 1.4, 0.81, 0xf1ae91, 0, 'bricks', 2.4);
    b.box(sx, y + 1.39, z - 2.68, 1, 0.11, 0.93, trim);
    for (const j of [-0.2, 0.2]) b.cylinder(sx + j, y + 1.61, z - 2.68, 0.161, 0.36, iron);
    if (i === 0 || i === 4) vents.push([sx, y + 1.7, z - 2.68]);
    if (i === 1 || i === 4) {
      b.box(x - 1, y + 0.92, z - 2.3, 2.86, 1.86, 2.19, 0xdac7c4, 0, 'bricksRed', 2.1);
      b.box(x - 1, y + 1.92, z - 2.3, 3.16, 0.18, 2.47, iron);
      b.box(x - 1, y + 0.92, z - 1.18, 0.95, 1.68, 0.09, 0x534e51);
      b.box(x - 0.29, y + 1.43, z - 1.065, 0.22, 0.23, 0.21, 0xffc27b, glow);
    }
    if (i === 2) {
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          b.bar([x + s * 1.54, y, z + t * 1.54], [x + s * 1.24, y + 3.25, z + t * 1.24], 0.119, iron);
          b.bar([x + s * 1.43, y + 0.35, z + t * 1.43], [x - s * 1.24, y + 3.12, z + t * 1.24], 0.036, iron);
          b.bar([x + s * 1.43, y + 0.35, z + t * 1.43], [x + s * 1.24, y + 3.12, z - t * 1.24], 0.036, iron);
        }
      b.shade(x, y + 0.08, z, 6, 6);
      b.cylinder(x, y + 3.27, z, 1.95, 0.21, iron, 0, 1, 32);
      b.cylinder(x, y + 5.29, z, 1.8, 3.96, 0xffc38d, 0, 1, 32, 0, 0, 'planks', [0, 0, 3, 1]);
      for (let k = 0; k < 7; k++) b.cylinder(x, y + 3.48 + k * 0.61, z, 1.84, 0.075, iron, chrome, 1, 32);
      b.cylinder(x, y + 7.68, z, 2.09, 0.89, 0x574f54, chrome, 0.017, 32);
      for (const dx of [-0.26, 0.26]) b.box(x + dx, y + 4.12, z + 1.89, 0.043, 7.46, 0.05, iron);
      for (let j = 0; j < 23; j++) b.box(x, y + 0.55 + j * 0.32, z + 1.89, 0.55, 0.047, 0.045, iron);
    }
  }
  let left = -21;
  [6.5, 6.8, 6.1, 6.2, 7.4].forEach((w, i) => {
    const x = left + w / 2,
      z = -5.75,
      floors = [4, 5, 4, 4, 5][i],
      h = 4.18 + 2.86 * floors;
    city.box(
      x,
      (h + 0.1) / 2,
      z,
      w - 0.012,
      h - 0.1,
      9.7,
      [0xffe5d4, 0xe2b29e, 0xefcbac, 0xf1d2be, 0xffd5b6][i],
      0,
      ['bricksRed', 'bricks', 'concrete', 'bricks', 'bricksRed'][i],
      i === 2 ? 4 : 2.48,
    );
    facade(x, front, w, floors, i, 0, true, i === 1 || i === 3);
    facade(x, -10.6, w, floors, i, PI, false, i === 2);
    if (i === 0) facade(left, z, 9.7, floors, i, -PI / 2, false, true);
    if (i === 4) facade(left + w, z, 9.7, floors, i, PI / 2, true, true);
    rooftop(x, h, z, w, i);
    left += w;
  });
  const neon = canvasMap('marquee', 192, 768, (ctx, w, h) => {
    ctx.fillStyle = '#731522';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowBlur = 14;
    ctx.shadowColor = '#ff3b25';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ff6653';
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#fff1b4';
    ctx.font = 'bold 134px Arial';
    ctx.textAlign = 'center';
    Array.from('DINER').forEach((c, i) => ctx.fillText(c, 96, 142 + i * 138));
  });
  city.box(11.82, 5.85, 0.06, 1.18, 4.57, 0.53, 0x981d2a, chrome);
  city.face(11.82, 5.85, 0.34, 1.11, 4.5, neon);
  city.face(11.82, 5.85, -0.21, 1.11, 4.5, neon, white, glow, 0, PI);
  for (let j = 0; j < 2; j++) city.box(11.73, 4.24 + j * 3.1, -0.55, 0.12, 0.14, 0.94, iron);
  city.build(buildings);
  halo(buildings, 11.8, 5.85, 0.51, 4.6, 0xff3214, 0.65);
  // Pavements and the two intersecting strips of wet asphalt.
  paving.box(-4.3, 0.07, -4.5, 37.4, 0.14, 15, 0x968f8a, 0, 'concrete', 3.3);
  paving.face(0, 0, 6.8, 46, 7.6, 'asphalt', white, 0, -PI / 2, 0, [0, 0, 9.2, 1.52]);
  paving.face(17.2, 0, -4.5, 5.6, 15, 'asphalt', white, 0, -PI / 2, 0, [0, 0, 1.12, 3]);
  paving.box(0, 0.052, 11.3, 46, 0.104, 1.4, 0x8b8784, 0, 'concrete', 2);
  paving.box(21.5, 0.07, -11.5, 3, 0.14, 1, 0x968f8a, 0, 'concrete', 2);
  paving.box(21.5, 0.07, 2.88, 3, 0.14, 0.24, 0x968f8a, 0, 'concrete', 2);
  for (const x of [20.19, 22.8]) paving.box(x, 0.07, -4.12, 0.4, 0.14, 13.76, trim, 0, 'concrete', 2);
  for (let x = -23; x < 14.4; x += 1.7) paving.box(x, 0.143, 1.06, 0.018, 0.007, 3.85, 0x423941);
  for (let x = -22.45; x < 14.4; x += 1.1) paving.box(x, 0.101, 2.99, 1.08, 0.19, 0.18, 0xcfc3b9);
  for (const z of [1.1, 2.73]) paving.box(-4.3, 0.145, z, 37.4, 0.006, 0.016, 0x403639);
  for (const x of [-16, 2]) {
    paving.cylinder(x, 0.009, 7.84, 0.54, 0.014, 0x23222b, 0, 1, 42);
    paving.cylinder(x, 0.018, 7.84, 0.492, 0.009, iron, chrome, 1, 36);
    for (let k = 0; k < 12; k++)
      paving.cylinder(
        x + 0.514 * Math.sin((k * PI) / 6),
        0.019,
        7.84 + 0.514 * Math.cos((k * PI) / 6),
        0.016,
        0.014,
        trim,
        chrome,
        1,
        6,
      );
    for (let j = -3; j <= 3; j++) paving.box(x + j * 0.114, 0.029, 7.84, 0.043, 0.012, 0.69, 0x656371);
  }
  for (const x of [-15.4, -2.83, 10.38]) {
    paving.box(x, 0.014, 3.234, 0.922, 0.021, 0.39, 0x15161c);
    for (let j = 0; j < 12; j++) paving.box(x - 0.415 + j * 0.075, 0.028, 3.234, 0.044, 0.017, 0.354, 0x595861, chrome);
  }
  paving.build(road);
  function post(x, z, side = false) {
    city.cylinder(x, 2.77, z, 0.068, 5.42, 0x564f4e, chrome);
    city.cylinder(x, 0.6, z, 0.194, 0.91, 0x3b3941, chrome, 0.62);
    city.cylinder(x, 0.22, z, 0.265, 0.155, 0x37353a);
    for (const h of [1.04, 4.74, 5.18]) city.cylinder(x, h, z, 0.108, 0.135, trim);
    const u = side ? 14 : x - 0.96,
      v = side ? z : 3;
    city.tube(
      [
        [x, 4.97, z],
        [x + (u - x) * 0.091, 5.27, z + (v - z) * 0.193],
        [x + (u - x) * 0.31, 5.49, z + (v - z) * 0.46],
        [u, 5.66, v],
      ],
      0.041,
      iron,
    );
    city.cylinder(x, 0.334, z, 0.241, 0.071, iron);
    city.cylinder(x, 1.139, z, 0.091, 0.14, brass, chrome);
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4;
      city.cylinder(x + 0.216 * Math.sin(a), 0.311, z + 0.216 * Math.cos(a), 0.021, 0.051, trim, chrome, 1, 6);
    }
    city.bar([x, 5.43, z], [u, 5.66, v], 0.041, iron);
    city.box(u, 5.69, v, 0.83, 0.176, 0.44, iron);
    city.box(u, 5.58, v, 0.76, 0.065, 0.39, 0xfff1c7, glow);
    Mercer.lanterns.push(new Mercer.V(u, 5.5, v));
    halo(street, u, 5.4, v, 4.1, 0xffd899, 1);
    city.shade(x, 0.15, z, 1.2, 0.93);
  }
  for (const x of [-16.04, -4.04, 7.96]) post(x, 2.5);
  post(14.195, -6, true);
  // Traffic lights and street blades.
  city.cylinder(13.81, 2.63, 2.51, 0.068, 5.1, iron);
  city.cylinder(13.81, 0.46, 2.51, 0.178, 0.613, iron, chrome, 0.6);
  city.cylinder(13.81, 0.192, 2.51, 0.213, 0.094, iron, chrome);
  city.cylinder(13.81, 5.23, 2.51, 0.114, 0.095, brass, chrome);
  for (const y of [3.02, 4.04]) city.bar([13.43, y, 2.5], [14.19, y, 2.5], 0.041, iron);
  for (const [z, name] of [
    [2.54, 'Mercer St'],
    [2.51, 'Grand St'],
  ]) {
    const angle = name === 'Mercer St' ? 0 : PI / 2,
      y = angle ? 4.9 : 4.45;
    city.box(13.81, y, z, 2.13, 0.42, 0.191, 0x2c6351, 0, '', null, 0, angle);
    for (const face of [angle, angle + PI]) {
      city.face(
        13.81 + Math.sin(face) * 0.098,
        y,
        z + Math.cos(face) * 0.098,
        2.05,
        0.374,
        label(name, name, '#095440', '#f0fff5', 'bold 95px Arial'),
        white,
        glow,
        0,
        face,
      );
    }
  }
  for (const side of [-1, 1]) {
    const cx = 13.81 + side * 0.34;
    for (let j = 0; j < 3; j++) {
      const y = 3.86 - j * 0.342;
      city.surface(
        14,
        1,
        (a, v) => [cx + 0.161 * Math.sin(PI * (a - 0.5)), y + 0.161 * Math.cos(PI * (a - 0.5)), 2.76 + 0.21 * v],
        iron,
      );
      city.surface(
        14,
        1,
        (a, v) => [cx + 0.158 * Math.sin(PI * (a - 0.5)), y + 0.158 * Math.cos(PI * (a - 0.5)), 2.76 + 0.21 * v],
        iron,
        0,
        '',
        true,
      );
      for (const s of [-1, 1]) city.ball(cx + s * 0.171, y + 0.139, 2.753, 0.012, 0.012, 0.009, trim, chrome);
    }
    city.box(13.81 + side * 0.34, 3.52, 2.5, 0.42, 1.22, 0.49, 0xf7a921);
    for (let k = 0; k < 3; k++)
      city.cylinder(13.81 + side * 0.34, 3.86 - k * 0.342, 2.76, 0.155, 0.09, iron, 0, 1, 16, PI / 2);
    city.ball(13.81 + side * 0.34, 3.177, 2.82, 0.106, 0.106, 0.034, 0x39ffca, glow);
    halo(street, 13.81 + side * 0.34, 3.177, 2.86, 1.1, 0x09ff8a, 0.77);
  }
  // Vented litter baskets and street collection boxes.
  for (const x of [-18.82, -7.5, 11.18]) {
    city.cylinder(x, 0.601, 2.43, 0.246, 0.872, 0x201f26, 0, 1.12, 24);
    for (let j = 0; j < 18; j++) {
      const a = (PI * j) / 9;
      city.bar(
        [x + Math.cos(a) * 0.252, 0.207, 2.43 + Math.sin(a) * 0.252],
        [x + Math.cos(a) * 0.288, 1.03, 2.43 + Math.sin(a) * 0.288],
        0.024,
        0x265d4c,
        chrome,
      );
    }
    for (const y of [0.206, 0.867, 1.016]) city.cylinder(x, y, 2.43, y > 0.6 ? 0.309 : 0.274, 0.071, 0x234e43, chrome, 1, 26);
    city.cylinder(x, 1.078, 2.43, 0.319, 0.07, iron, 0, 1, 28);
    city.cylinder(x, 1.117, 2.43, 0.214, 0.012, 0x0c0911);
    city.shade(x, 0.15, 2.43, 1.5, 1.1);
  }
  for (const x of [4.57, -17.38]) {
    const blue = 0x294c7d;
    for (const a of [-1, 1])
      for (const s of [-1, 1]) city.box(x + 0.29 * a, 0.297, 2.41 + 0.22 * s, 0.076, 0.31, 0.075, blue);
    city.box(x, 0.745, 2.41, 0.694, 0.774, 0.558, blue);
    city.cylinder(x, 1.123, 2.41, 0.282, 0.692, blue, 0, 1, 26, 0, PI / 2);
    city.box(x, 1.042, 2.713, 0.586, 0.112, 0.071, 0x131e32);
    city.box(x, 1.11, 2.731, 0.642, 0.045, 0.099, 0x45698f, chrome);
    city.box(x, 0.858, 2.703, 0.36, 0.142, 0.023, 0xd6d9d5);
    for (const s of [-1, 1]) {
      city.box(x + 0.349 * s, 0.8, 2.41, 0.026, 0.189, 0.337, 0xe4dcc9);
      for (const d of [-1, 1]) city.bar([x + 0.365 * s, 0.853, 2.41 + 0.157 * d], [x + 0.365 * s, 0.777, 2.41], 0.011, blue);
    }
    city.shade(x, 0.156, 2.41, 1.34, 1.09);
  }
  for (const x of [-12.8, 1.12, 9.6]) {
    city.cylinder(x, 0.5, 2.6, 0.153, 0.73, 0xe02c1c, chrome);
    city.ball(x, 0.87, 2.6, 0.195, 0.14, 0.195, 0xcc2518);
    city.cylinder(x, 0.68, 2.6, 0.094, 0.52, 0xd42518, chrome, 1, 12, 0, PI / 2);
    city.cylinder(x, 0.17, 2.6, 0.236, 0.1, iron);
    city.cylinder(x, 0.844, 2.6, 0.199, 0.051, 0xba261c, chrome);
    city.cylinder(x, 1.012, 2.6, 0.054, 0.072, 0x801a14, chrome, 1, 5);
    city.cylinder(x, 0.605, 2.768, 0.126, 0.124, 0xc72c18, chrome, 1, 14, PI / 2);
    city.cylinder(x, 0.605, 2.842, 0.048, 0.051, iron, chrome, 1, 6, PI / 2);
    for (const s of [-1, 1]) city.cylinder(x + s * 0.264, 0.68, 2.6, 0.084, 0.057, 0x471e1e, chrome, 1, 8, 0, PI / 2);
  }
  // Small lobes of independent leaves let light pass into the canopy.
  const blade = new Mercer.T.BufferGeometry();
  blade.setAttribute(
    'position',
    new Mercer.T.Float32BufferAttribute(
      [-0.55, 0, 0, -0.22, 0.1, -0.35, 0.18, 0.09, -0.31, 0.57, 0, 0, 0.18, 0.09, 0.31, -0.22, 0.1, 0.35, 0, -0.12, 0],
      3,
    ),
  );
  blade.setAttribute('uv', new Mercer.T.Float32BufferAttribute(new Float32Array(14), 2));
  blade.setIndex([0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6, 0, 3, 1, 3, 2, 1, 0, 5, 3, 3, 5, 4]);
  blade.computeVertexNormals();
  function tree(x, z) {
    const bark = 0x57392a;
    city.cylinder(x, 1.72, z, 0.185, 3.19, bark, 0, 0.7);
    city.box(x, 0.156, z, 1.22, 0.021, 1.04, 0x1f161b);
    for (let n = -7; n <= 7; n++) city.box(x + n * 0.077, 0.174, z, 0.036, 0.013, 1.01, 0x47444a, chrome);
    city.shade(x, 0.15, z, 3.3, 1.74);
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4,
        r = 0.36 + rand() * 0.96;
      const u = x + Math.sin(a) * r,
        y = 5.82 - r * 0.98 + rand() * 0.65,
        v = z + Math.cos(a) * r * 0.73;
      city.bar([x, 1.99 + rand(), z], [u, y, v], 0.065, bark);
      for (let k = 0; k < 4; k++) {
        const sx = u + rand() - 0.5,
          sz = v + rand() - 0.5;
        city.bar([u, y - 0.3, v], [sx, y + 0.56, sz], 0.027, bark);
      }
      for (let k = 0; k < 334; k++) {
        const ang = rand() * PI * 2,
          dist = Math.sqrt(rand()),
          dy = rand() * 2 - 1;
        const tx = u + Math.sin(ang) * dist,
          tz = v + Math.cos(ang) * dist * 0.84;
        const color = pick([0x455225, 0x53743d, 0x8a9f45, 0x527443, 0xa99645, 0x506a38, 0x324630]);
        const size = 0.104 + rand() * 0.126;
        city.shape(
          blade,
          tx,
          y + dy * (1.49 - dist * 0.58),
          tz,
          size,
          size * 0.56,
          size * 0.8,
          color,
          leaf,
          '',
          ang,
          dy * 4,
          dist * 9,
        );
      }
    }
  }
  for (const x of [-20.3, -8.89, -0.42]) tree(x, 2.28);
  tree(14.12, -8.41);
  Mercer.bicycle(2.24, 2.45, 0xac2622);
  Mercer.bicycle(-14.42, 2.46, 0x2e826e);
  for (const x of [-6.92, -2.41]) {
    city.box(x, 0.39, -0.08, 1.12, 0.5, 0.67, 0xd9ab83, 0, 'planks', 1.2);
    city.shade(x, 0.15, -0.08, 1.89, 1.03);
    for (let j = 0; j < 33; j++) {
      const u = x + rand() - 0.5,
        y = 0.7 + rand() * 0.39,
        v = rand() * 0.49 - 0.31;
      city.bar([x, 0.52, -0.09], [u, y, v], 0.022, 0x44713e);
      city.ball(u, y, v, 0.106, 0.117, 0.098, pick([0xe77342, 0xffd884, 0xb83742, 0x74a441, 0x4a7037]));
    }
  }
  city.build(street);
  const wisps = [];
  for (const [x, y, z] of vents)
    for (let j = 0; j < 10; j++) {
      const puff = halo(buildings, x, y, z, 1, 0xadbedc);
      wisps.push((t) => {
        const f = (t * 0.17 + j * 0.1) % 1;
        puff.position.set(x + f * f * 1.9, y + f * 3.95, z + Math.sin(f * 7) * 0.34);
        puff.scale.setScalar(0.65 + f * 2.25);
        puff.material.opacity = 0.19 * Math.sin(PI * f);
      });
    }
  return (t) => wisps.forEach((fn) => fn(t));
};

Mercer.bicycle = function (x, z, paint, angle = -0.106) {
  const { Batch, PI, chrome, street } = Mercer,
    iron = 0x272333,
    trim = 0xb3a396;
  const b = new Batch();
  for (const cx of [-0.57, 0.57]) {
    for (let j = 0; j < 28; j++) {
      const point = (a) => [cx + 0.336 * Math.cos(a), 0.348 + 0.336 * Math.sin(a), 0];
      const p = point((j * PI) / 14);
      b.bar(p, point(((j + 1) * PI) / 14), 0.028, iron);
      if (j % 2 === 0) b.bar(p, [cx, 0.348, 0], 0.006, trim, chrome, 4);
    }
    b.cylinder(cx, 0.348, 0, 0.049, 0.134, trim, chrome, 1, 8, PI / 2);
    b.shade(cx, 0, 0, 0.86, 0.31);
  }
  const crank = [-0.05, 0.312, 0],
    seat = [-0.218, 0.9, 0],
    handle = [0.366, 0.88, 0];
  for (const [a, c] of [
    [[0.57, 0.348, 0], handle],
    [handle, seat],
    [seat, crank],
    [crank, handle],
    [[-0.57, 0.348, 0], seat],
    [[-0.57, 0.348, 0], crank],
  ])
    b.bar(a, c, 0.027, paint, chrome);
  b.bar(handle, [0.334, 1.042, 0], 0.024, trim, chrome);
  b.bar([0.334, 1.042, -0.244], [0.334, 1.042, 0.244], 0.027, iron);
  b.ball(-0.225, 0.945, 0, 0.134, 0.046, 0.088, iron);
  b.cylinder(-0.05, 0.312, 0.028, 0.117, 0.042, iron, chrome, 1, 16, PI / 2);
  b.bar([-0.05, 0.312, 0.074], [0.041, 0.173, 0.074], 0.017, trim, chrome);
  b.box(0.041, 0.173, 0.135, 0.082, 0.024, 0.159, iron);
  b.build(street, x, 0.154, z, angle);
};
