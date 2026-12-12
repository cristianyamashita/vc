// Sumida, Tokyo. The long facade faces +Z, with the narrow street running
// along its east wall (+X). All dimensions are in the same metres as Mercer St.
Mercer.sumida = function () {
  const { T, PI, Batch, buildings, street, road, glow, glass, chrome, steel, leaf, rand, pick, label, canvasMap, halo } =
    Mercer;
  const white = 0xf4f5ef,
    iron = 0x303947,
    aluminium = 0xa5aaac;
  const b = new Batch(),
    ground = new Batch(),
    facade = new Batch();
  const side = PI / 2;
  const ink = 0x1b2634;
  // Small glazed squares, with different firing shades and recessed grout.
  canvasMap('mosaic', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#938e88';
    ctx.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        const x = i * 32,
          y = j * 32,
          v = 222 + Math.floor(rand() * 24);
        ctx.fillStyle = 'rgb(' + [v, v, v - 2].join(',') + ')';
        ctx.fillRect(x + 1, y + 1, 30, 30);
        ctx.fillStyle = '#ffffff99';
        ctx.fillRect(x + 1, y + 1, 30, 1);
        ctx.fillStyle = '#342b253d';
        ctx.fillRect(x + 1, y + 30, 30, 1);
      }
  });
  canvasMap('office', 768, 256, (ctx) => {
    const shade = ctx.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, '#685d59');
    shade.addColorStop(0.58, '#fff4d4');
    shade.addColorStop(1, '#79706a');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 768, 256);
    for (let j = 0; j < 7; j++) {
      ctx.fillStyle = '#51483b5e';
      ctx.fillRect(117 * j, 0, 4, 256);
      ctx.fillStyle = '#ffffffad';
      ctx.fillRect(17 + 117 * j, 38, 83, 6);
      ctx.fillRect(17 + 117 * j, 54, 83, 4);
      ctx.fillStyle = '#332e2c8e';
      ctx.fillRect(117 * j, 175 + rand() * 47, 83, 86);
    }
    for (let y = 0; y < 104; y += 6) {
      ctx.fillStyle = '#bfb6a8';
      ctx.fillRect(525, y, 236, 4);
    }
  });
  canvasMap('shutter', 512, 256, (ctx) => {
    for (let y = 0; y < 256; y += 8) {
      const g = ctx.createLinearGradient(0, y, 0, y + 8);
      g.addColorStop(0, '#282938');
      g.addColorStop(0.25, '#a59e99');
      g.addColorStop(0.8, '#7b7c7c');
      g.addColorStop(1, '#525254');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, 512, 8);
    }
  });
  const brand = label('sumida', 'Sumida', '#123bb8', '#ffffff', 'italic bold 183px Arial', 740, 260);
  const address = label('address', '墨田区  横網  二丁目', '#164587', '#ffffff', 'bold 61px sans-serif', 600, 110);
  const lobby = label('entry', 'SUMIDA    BLDG.', '#263346', '#ecf7ff', 'bold 57px sans-serif', 880, 108);
  const house = canvasMap('ryogoku', 800, 288, (ctx, w, h) => {
    ctx.fillStyle = '#163c9f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 68px sans-serif';
    ctx.fillText('介護老人保健施設', 102, 106);
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('ろうけん隅田', 44, 219);
    ctx.font = 'bold 112px serif';
    ctx.fillText('秋 光 園', 369, 234);
  });

  function ribbon(g, x, y, z, w, h, panes) {
    g.box(x, y, z, w + 0.18, h + 0.15, 0.105, 0x555862);
    g.box(x, y, z + 0.054, w + 0.088, h + 0.078, 0.065, ink);
    const tint = pick([0x4e7aaa, 0x4c5d71, 0x7694b8, 0xf8e4c4, 0xffefce, 0x344764]);
    for (let i = 0; i < panes; i++) {
      const u = x - w / 2 + (w * (i + 0.5)) / panes;
      const shade = rand() < 0.23 ? pick([0x425876, 0x96b4c7, 0xffdbab]) : tint;
      g.face(u, y, z + 0.093, w / panes - 0.027, h, 'office', shade, 7, 0, 0, [i / panes, 0, 1 / panes, 1]);
      g.box(u - w / (2 * panes), y, z + 0.114, 0.046, h + 0.04, 0.068, iron, chrome);
      if (i === 0 && rand() < 0.48) {
        const triangle = new T.ConeGeometry(0.06, 0.103, 3);
        g.shape(triangle, u + 0.12, y + h / 2 - 0.13, z + 0.099, 1, 1, 0.05, 0xb14231, 0, '', 0, 0, PI);
      }
    }
    g.box(x, y - h * 0.5, z + 0.11, w + 0.125, 0.052, 0.16, aluminium, chrome);
    g.box(x, y + h * 0.5, z + 0.112, w + 0.06, 0.045, 0.09, ink);
  }
  // A stair-stepped skyline with a higher centre bay behind the rooftop board.
  function officeBay(x, w, floors, index) {
    const h = 3.98 + floors * 3.02,
      z = -5.45,
      d = 9.1;
    const tint = [0xc9c4bf, 0xd7d3cc, 0xd5d1cb][index];
    facade.box(x, h / 2 + 0.07, z, w - 0.012, h - 0.14, d, tint, 0, 'mosaic', 1.33);
    facade.box(x, h + 0.042, z, w, 0.084, d, 0x676a73, 0, 'concrete', 2);
    for (const dz of [-4.52, 4.52]) facade.box(x, h + 0.17, z + dz, w, 0.32, 0.118, tint, 0, 'mosaic', 1.33);
    for (const dx of [-1, 1]) facade.box(x + dx * (w / 2 - 0.077), h + 0.17, z, 0.13, 0.32, d, tint, 0, 'mosaic', 1.33);
    for (let j = 0; j < floors; j++) {
      const y = 5.33 + 3.02 * j;
      ribbon(facade, x, y, -0.879, w - 0.84, 1.51, 4);
      facade.box(x, y - 1.41, -0.823, 0.204, 0.16, 0.17, 0xb6b8b8, chrome);
      facade.box(x, y - 1.47, -0.819, w, 0.028, 0.019, 0x909090);
      facade.box(x, y - 1.415, -0.717, 0.18, 0.081, 0.049, 0xe7ecec);
      const back = new Batch();
      ribbon(back, 0, y, 0, w - 1.4, 1.36, 4);
      back.build(buildings, x, 0, -10.02, PI);
    }
    facade.box(x, 1.728, -0.848, w - 0.83, 3.16, 0.17, iron);
    facade.face(x, 1.69, -0.746, w - 1.03, 2.98, 'shutter', 0xb0aca6, 0, 0, 0, [0, 0, 1, 1.9]);
    for (const s of [-1, 1]) {
      facade.box(x + s * (w / 2 - 0.38), 1.82, -0.712, 0.136, 3.36, 0.204, 0x9b9b95, chrome);
      facade.box(x + s * (w / 2 - 0.34), 0.85, -0.59, 0.079, 0.138, 0.026, 0x464a52);
    }
    facade.box(x, 3.41, -0.738, w - 0.45, 0.24, 0.32, 0x9e9d99, steel);
    facade.box(x, 0.209, -0.704, w - 0.78, 0.09, 0.188, aluminium, chrome);
    for (let i = 0; i < 3; i++) {
      const u = x - 1.44 + i * 1.37;
      facade.box(u, h + 0.57, z - 2, 1.18, 0.89, 1.55, aluminium, steel);
      for (let q = 0; q < 7; q++) facade.box(u, h + 0.259 + q * 0.094, z - 1.205, 0.91, 0.047, 0.033, 0x464856);
      facade.cylinder(u, h + 1.035, z - 2, 0.414, 0.073, iron, 0, 1, 24);
      for (let k = -4; k <= 4; k++) facade.box(u + 0.082 * k, h + 1.081, z - 2, 0.026, 0.023, 0.753, 0x838791);
    }
  }
  officeBay(-8.45, 5.9, 5, 0);
  officeBay(-2.65, 5.7, 7, 1);
  officeBay(3.1, 5.8, 6, 2);
  const east = new Batch();
  for (let j = 0; j < 6; j++) {
    const y = 5.33 + 3.02 * j;
    ribbon(east, -1.3, y, 0, 5.32, 1.51, 4);
    ribbon(east, 3.04, y, 0, 1.84, 1.51, 2);
    east.box(0, y - 1.47, 0.03, 9.1, 0.038, 0.045, 0x999490);
  }
  // Lobby on the short frontage, with recessed glass and a metal canopy.
  east.box(0, 1.94, 0.04, 8.1, 3.54, 0.16, 0x17202f);
  for (let i = -3; i <= 3; i++) {
    east.face(i, 1.64, 0.13, 0.964, 2.9, 'office', i === 0 ? 0xd8ae7e : 0x526170, 7);
    east.box(i - 0.5, 1.59, 0.18, 0.052, 2.87, 0.12, iron, chrome);
  }
  for (const s of [-1, 1]) east.box(0.18 * s, 1.31, 0.266, 0.034, 0.72, 0.067, aluminium, chrome);
  east.box(0, 3.22, 0.48, 8.15, 0.215, 0.936, 0x50525a, chrome);
  east.face(0, 3.54, 0.176, 3.33, 0.38, lobby);
  for (let i = -3; i < 4; i++) east.cylinder(i, 3.09, 0.71, 0.074, 0.048, 0xffedbf, glow);
  east.build(buildings, 6.02, 0, -5.45, side);
  const west = new Batch();
  for (let j = 0; j < 5; j++) ribbon(west, 0, 5.33 + j * 3.02, 0, 7, 1.54, 6);
  west.build(buildings, -11.43, 0, -5.45, -side);
  // Galvanized supports, spotlights, and two faces of the rooftop sign.
  for (const x of [-5, 0.01]) {
    for (const z of [-2.47, -5.41]) facade.box(x, 26.33, z, 0.122, 2.5, 0.122, iron, chrome);
    facade.bar([x, 25.21, -5.41], [x, 27.46, -2.46], 0.047, iron);
  }
  facade.box(-2.65, 27.35, -3.02, 5.52, 2.518, 3.62, 0x142d86);
  facade.face(-2.65, 27.35, -1.19, 5.47, 2.47, brand);
  facade.face(0.128, 27.35, -3.02, 3.59, 2.47, brand, white, glow, 0, side);
  facade.face(-2.65, 27.35, -4.85, 5.47, 2.47, brand, white, glow, 0, PI);
  for (let j = 0; j < 5; j++) {
    const x = -5.14 + 1.24 * j;
    facade.bar([x, 25.59, -2], [x, 25.45, -1.07], 0.034, iron);
    facade.ball(x, 25.56, -1.05, 0.133, 0.11, 0.139, aluminium, chrome);
    facade.box(x, 25.62, -1.124, 0.205, 0.105, 0.11, 0xe6f4fd, glow);
  }
  for (const x of [-10.97, 5.84]) facade.cylinder(x, 6.68, -0.696, 0.055, 13.19, 0x808283, chrome);
  facade.face(5.64, 1.65, -0.66, 0.61, 0.14, address);
  facade.build(buildings);
  // Neighbouring apartment building, deep balconies and lattice guardrails.
  const apt = new Batch();
  apt.box(-17.77, 8.79, -6.08, 9.53, 17.38, 7.61, 0xd2b7a3, 0, 'mosaic', 1.52);
  for (let i = 0; i < 6; i++) {
    const y = 0.2 + i * 2.9;
    apt.box(-17.77, y, -1.16, 9.8, 0.196, 2.47, 0xbcad9d, 0, 'concrete', 1.9);
    for (const x of [-20.77, -17.77, -14.77]) {
      ribbon(apt, x, y + 1.23, -2.218, 2.34, 2.19, 2);
      apt.box(x + 1.43, y + 1.42, -1.27, 0.104, 2.76, 2.18, 0xcabbaa, 0, 'mosaic', 1.3);
      apt.box(x + 0.54, y + 0.49, -1.61, 0.94, 0.74, 0.48, 0xd4cfc7);
      apt.cylinder(x + 0.54, y + 0.49, -1.353, 0.265, 0.052, 0x41454a, 0, 1, 20, side);
      for (let k = -3; k <= 3; k++) apt.box(x + 0.54 + k * 0.069, y + 0.49, -1.31, 0.022, 0.426, 0.018, aluminium);
    }
    apt.box(-17.77, y + 0.41, 0.023, 9.8, 0.73, 0.135, 0xbda999, 0, 'mosaic', 1.35);
    apt.box(-17.77, y + 1.157, 0.021, 9.8, 0.058, 0.104, iron, chrome);
    for (let j = 0; j < 69; j++) apt.box(-22.57 + j * 0.141, y + 0.951, 0.021, 0.023, 0.375, 0.031, iron);
    for (const dx of [-4.8, 4.8]) apt.box(-17.77 + dx, y + 0.6, -1.145, 0.11, 1.18, 2.47, 0xbeb3aa, 0, 'mosaic', 1.35);
    const flank = new Batch();
    ribbon(flank, 0, y + 1.55, 0, 4.37, 1.36, 4);
    flank.build(buildings, -17.77, 0, -9.91, PI);
  }
  apt.box(-17.77, 17.61, -4.95, 10.06, 0.248, 10.12, 0x989394);
  apt.box(-15.32, 3.54, 0.162, 4.53, 1.69, 0.199, white);
  apt.face(-15.32, 3.54, 0.268, 4.48, 1.64, house);
  apt.build(buildings);

  // Two intersecting streets with separate paving courses and lowered crossings.
  ground.box(0, -0.77, -2, 46, 1.48, 28, 0x6f7076, 0, 'rock', 4);
  ground.box(0, -0.078, -2, 46, 0.132, 28, 0x555967);
  ground.face(0, 0, -2, 46, 28, 'asphalt', white, 0, -side, 0, [0, 0, 9.2, 5.6]);
  const pavement = (x, z, w, d) => {
    ground.box(x, 0.07, z, w, 0.14, d, 0x9e9fa2, 0, 'concrete', 2.56);
    for (let u = x - w / 2 + 0.5; u < x + w / 2; u++) ground.box(u, 0.11, z + d / 2 - 0.09, 0.979, 0.114, 0.18, 0xc3c2be);
  };
  pavement(-7.2, -6.65, 31.6, 18.7);
  pavement(18.85, -2, 8.3, 28);
  pavement(-7.2, 10.96, 31.6, 2.08);
  for (let z = -15.52; z < 2.65; z += 0.99) ground.box(8.5, 0.098, z, 0.185, 0.116, 0.969, 0xbebebd);
  for (const x of [-20.4, -13.4, -6.4, 0.6, 7.6]) ground.box(x, 0.143, 1.17, 0.017, 0.005, 2.89, 0x64666c);
  for (let k = 0; k < 8; k++) {
    const x = 5.06 + k * 0.345;
    for (const z of [2.36, 10.24]) {
      ground.box(x, 0.155, z, 0.336, 0.021, 0.378, 0xe5b52c);
      for (let i = 0; i < 5; i++) ground.box(x - 0.134 + i * 0.066, 0.17, z, 0.026, 0.014, 0.29, 0xf8d344);
    }
  }
  for (const [x, z] of [
    [-5.1, 6.4],
    [11.22, 3.32],
    [12.92, -6.8],
    [-19.55, 4.3],
  ]) {
    ground.cylinder(x, 0.008, z, 0.452, 0.015, 0x25272c, 0, 1, 32);
    ground.cylinder(x, 0.021, z, 0.42, 0.019, 0x515154, chrome, 1, 32);
    for (let k = 0; k < 12; k++) ground.box(x - 0.319 + k * 0.058, 0.035, z, 0.028, 0.012, 0.477, ink);
  }
  ground.build(road);
  // Low concrete arch spanning the one-way turn, with a striped clearance edge.
  const hazard = canvasMap('hazard', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#24282f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffad16';
    for (let i = -1; i < 5; i++) {
      const x = i * 128;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 64, 0);
      ctx.lineTo(x + 13, h);
      ctx.lineTo(x - 51, h);
      ctx.fill();
    }
  });
  const center = 11.65;
  for (const s of [-1, 1]) {
    const edge = center + s * 4.26,
      w = s === 1 ? 23 - edge : edge + 23;
    b.box(edge + (s * w) / 2, 2.5, -13.3, w, 5, 4.52, 0xc7bfb2, 0, 'concrete', 2.41);
    b.box(edge + s * 0.27, 1.89, -11.15, 0.542, 3.78, 0.37, 0x9d9589, 0, 'concrete', 2);
    b.face(edge + s * 0.266, 2.4, -10.949, 0.53, 2.13, hazard, white, 0, 0, 0, [0, 0, 1, 3]);
    b.bar([edge + s * 0.12, 0.2, -10.8], [edge + s * 0.12, 4.75, -10.8], 0.069, aluminium, chrome);
  }
  const arch = (u) => 2.64 + 1.275 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
  const archX = (u) => center - 4.26 + u * 8.52;
  for (const [z, back] of [
    [-11.04, false],
    [-15.56, true],
  ]) {
    b.surface(64, 1, (u, v) => [archX(u), arch(u) * (1 - v) + 5.01 * v, z], 0xc7bfb2, 0, 'concrete', back);
    for (let i = 0; i < 24; i++) {
      const part = (u, v) => [archX(u), arch(u) + v * 0.31, z + (back ? -0.018 : 0.018)];
      b.surface(3, 1, (u, v) => part((i + u + 0.32 * v) / 24, v), i % 2 ? 0xffaf1a : 0x23232c, 0, '', back);
    }
  }
  b.surface(64, 1, (u, v) => [archX(u), arch(u), -11.04 - 4.52 * v], 0xa29784, 0, 'concrete', true);
  b.box(0, 5.123, -13.3, 46, 0.35, 4.69, 0x777471, 0, 'concrete', 3.4);
  const clearance = label('clearance', '高さ制限  3.6m', '#ffd03f', '#292623', 'bold 69px sans-serif', 490, 102);
  b.box(center, 4.72, -10.89, 2.55, 0.57, 0.14, ink);
  b.face(center, 4.72, -10.808, 2.49, 0.51, clearance);
  for (let i = -22.5; i <= 22.5; i += 1.5) {
    b.box(i, 4.826, -10.98, 0.091, 0.48, 0.145, aluminium);
    b.box(i, 5.579, -10.94, 0.057, 0.735, 0.057, iron);
  }
  for (const y of [5.42, 5.64, 5.89]) b.box(0, y, -10.94, 46, 0.058, 0.082, 0x889598, chrome);
  for (let x = -22.6; x < 22.98; x += 0.64) b.box(x, 5.361, -13.3, 0.196, 0.122, 2.65, 0x64534a);
  for (const z of [-14.08, -12.52]) b.box(0, 5.475, z, 46, 0.119, 0.103, iron, chrome);
  for (const dx of [-2.1, 2.1]) b.box(center + dx, 3.57, -13.21, 0.14, 0.041, 2.01, 0xffdc8c, glow);
  // Overhead catenary and brackets.
  for (const x of [-21, -9, 3, 15, 22.8]) {
    b.cylinder(x, 8.85, -15.28, 0.116, 7.21, 0x868584);
    b.bar([x, 11.93, -15.28], [x, 11.93, -12.36], 0.055, iron);
    b.bar([x, 10.38, -15.28], [x, 11.93, -13.31], 0.04, iron);
    b.cylinder(x, 11.62, -13.3, 0.082, 0.57, aluminium);
    b.cylinder(x, 11.18, -13.3, 0.03, 0.36, iron);
  }
  for (const y of [11.04, 11.33]) b.box(0, y, -13.3, 46, 0.023, 0.021, 0x494342);
  // Elevated road to the east, with folded girders and a translucent noise screen.
  const deck = new Batch(),
    rise = 4.12;
  for (const z of [-8, 1.2, 10.36]) {
    b.box(19.62, 3.85 + rise / 2, z, 2.03, 7.51 + rise, 1.64, 0xd1ccbd, 0, 'concrete', 2.21);
    deck.box(19.62, 7.46, z, 6.1, 0.55, 1.84, 0xc4bfb1, 0, 'concrete', 2.2);
    for (const s of [-1, 1]) {
      deck.bar([19.62 + s * 0.89, 5.98, z], [19.62 + s * 2.21, 7.35, z], 0.42, 0xb8b5ae, 0, 8);
      b.cylinder(19.62 + 1.23 * s, 3.93 + rise / 2, z, 0.114, 7.62 + rise, aluminium, chrome);
    }
  }
  for (let j = 0; j < 5; j++) {
    const x = 16.79 + 1.323 * j;
    deck.box(x, 8.21, -2, 0.37, 1.02, 28, 0x767f80, steel);
    deck.box(x, 7.78, -2, 0.72, 0.13, 28, 0xa3a29d);
  }
  deck.box(19.51, 8.76, -2, 6.96, 0.292, 28, 0xd7d3c7, 0, 'concrete', 3.4);
  deck.box(19.51, 8.941, -2, 6.61, 0.094, 28, 0x48484a);
  for (const x of [16.21, 22.8]) {
    deck.box(x, 9.35, -2, 0.3, 0.9, 28, 0xc0bcaf, 0, 'concrete', 2);
    deck.box(x, 10.36, -2, 0.083, 1.19, 28, 0x667d8b, glass);
    deck.box(x, 11.02, -2, 0.179, 0.13, 28, aluminium, chrome);
    for (let i = 0; i < 22; i++) deck.box(x, 10.37, -15.82 + i * 1.31, 0.174, 1.39, 0.092, aluminium, chrome);
    deck.box(x + (x < 19 ? 0.52 : -0.52), 9, -2, 0.112, 0.018, 28, white);
  }
  for (let z = -15; z <= 11; z += 2.7) deck.box(19.55, 9, z, 0.139, 0.021, 1.477, white);
  deck.build(street, 0, rise, 0);
  // A service enclosure, roof ducts and parapet on the adjacent flats.
  const roof = new Batch();
  for (const z of [-9.82, -0.14]) roof.box(-17.77, 17.97, z, 9.88, 0.53, 0.133, 0xb9b1a8);
  for (const x of [-22.6, -12.94]) roof.box(x, 17.97, -4.97, 0.136, 0.53, 9.69, 0xb9b1a8);
  roof.box(-19.45, 18.85, -6.82, 3.76, 2.33, 3.81, 0xb69b88, 0, 'mosaic', 1.56);
  roof.box(-19.45, 20.07, -6.82, 3.94, 0.127, 3.99, 0x6f7379);
  roof.box(-19.42, 18.74, -4.91, 1.11, 2.09, 0.063, 0x687179);
  for (const z of [-7.6, -6.04, -4.48, -2.92]) {
    roof.box(-15, 18.18, z, 1.33, 0.87, 1.25, aluminium, steel);
    roof.cylinder(-15, 18.65, z, 0.48, 0.084, iron, 0, 1, 19);
    for (let k = -4; k <= 4; k++) roof.box(-15 + 0.093 * k, 18.7, z, 0.023, 0.023, 0.79, 0x979899);
  }
  roof.bar([-20.6, 20, -7.12], [-20.6, 22.93, -7.12], 0.039, iron);
  for (let j = 0; j < 7; j++) roof.bar([-21.16, 22.78, -7.91 + 0.25 * j], [-20.04, 22.78, -7.91 + 0.25 * j], 0.024, iron);
  roof.box(-20.6, 22.75, -7.14, 0.049, 0.06, 1.73, iron);
  roof.build(buildings);
  const train = new T.Group();
  train.userData.moving = true;
  street.add(train);
  const service = label('sobu', '各駅停車   千葉', '#131a21', '#ffd079', 'bold 69px sans-serif', 483, 97);
  // Short commuter cars, with stainless cladding and a yellow route stripe.
  for (let i = 0; i < 3; i++) {
    const t = new Batch();
    t.box(0, 0.501, 0, 10.69, 0.33, 2.52, iron);
    t.box(0, 1.937, 0, 10.903, 2.687, 2.72, 0xabafad, steel);
    t.box(0, 3.32, 0, 10.86, 0.204, 2.581, 0x9c9d96, chrome);
    for (const dx of [-3.38, 2.92]) {
      t.box(dx, 3.558, 0, 3.14, 0.312, 1.71, 0x798082, steel);
      for (let q = 0; q < 11; q++) t.box(dx - 1.27 + q * 0.25, 3.719, 0, 0.132, 0.03, 1.28, iron);
      t.box(dx, 0.314, 0, 2.31, 0.33, 2.316, ink);
      for (const s of [-1, 1])
        for (const a of [-1, 1]) t.cylinder(dx + s * 0.759, 0.33, a * 1.119, 0.32, 0.155, 0x40444a, chrome, 1, 16, side);
    }
    for (const s of [-1, 1]) {
      const z = s * 1.38;
      for (const h of [1.22, 3.112]) t.box(0, h, z, 10.916, h > 3 ? 0.127 : 0.299, 0.071, 0xf7bc1f);
      for (const dx of [-3.92, 0, 3.92]) {
        t.box(dx, 1.87, z, 1.38, 2.39, 0.034, iron);
        for (const k of [-1, 1]) {
          const x = dx + k * 0.334;
          t.box(x, 1.873, z * 1.027, 0.648, 2.328, 0.042, 0xbebeba, steel);
          t.box(x, 1.22, z * 1.046, 0.64, 0.299, 0.023, 0xf7bc1f);
          t.box(x, 2.223, z * 1.041, 0.478, 0.951, 0.061, ink);
          t.face(x, 2.223, z * 1.065, 0.416, 0.875, 'office', 0x87a5ae, 7, 0, s > 0 ? 0 : PI);
        }
      }
      for (const x of [-1.963, 1.963]) {
        t.box(x, 2.211, z, 2.255, 1.164, 0.058, ink);
        t.face(x, 2.211, z * 1.027, 2.15, 1.073, 'office', 0xbed4d1, 7, 0, s > 0 ? 0 : PI);
        t.box(x, 2.211, z * 1.04, 0.045, 1.085, 0.054, iron);
      }
      t.face(1.963, 2.94, z * 1.021, 1.17, 0.223, service, white, glow, 0, s > 0 ? 0 : PI);
      const end = s * 5.49;
      t.box(end, 2.32, 0, 0.084, 1.71, 2.615, ink);
      t.box(end, 1.28, 0, 0.144, 0.49, 2.675, 0xffbe12);
      t.face(s * 5.54, 2.922, 0, 1.36, 0.223, service, white, glow, 0, side * s);
      for (const q of [-1, 1]) {
        t.box(s * 5.55, 2.24, q * 0.58, 0.056, 0.911, 1.063, 0x3f5262, glass);
        t.box(s * 5.58, 1.32, q * 0.97, 0.061, 0.153, 0.398, s === 1 ? 0xfff5dc : 0xff3c21, glow);
      }
    }
    t.build(train, -5.55 - i * 11.17, 5.54, -13.3);
  }
  const lamps = [];
  details();
  approach(11.65, -16, 0, 2);
  approach(-23, 6.3, side, 3);
  b.build(street);
  return {
    deckHeight: 8.988 + rise,
    move(t) {
      train.position.x = -24 + ((t * 5.6 + 42) % 100);
      for (const lamp of lamps) lamp.visible = !Mercer.uniforms.day.value;
    },
  };

  // Lower-detail streets viewed beyond the bridge and at the far left.
  // Separate layers keep their geometry out of the model overview and picking.
  function approach(x, z, angle, layer) {
    const row = new Batch();
    row.box(0, -0.096, -44, 32, 0.188, 88, 0x656774);
    row.box(0, 0.004, -44, 0.116, 0.018, 87.98, 0xdb9445);
    for (const s of [-1, 1]) {
      row.box(s * 4.33, 0.057, -44, 2.62, 0.114, 88, 0xb1aca2);
      row.box(s * 2.74, 0.006, -44, 0.078, 0.014, 87.98, white);
      for (let j = 0; j < 10; j++) {
        const a = -4.4 - j * 8.8,
          n = 2 + Math.floor(rand() * 5),
          h = n * 2.85;
        const color = pick([0xb6ada0, 0xafa99e, 0x949699, 0xf3e4ce, 0xc99475, 0xb7b4a6]);
        row.box(s * 9.31, h / 2, a, 8.83, h, 8.53, color);
        row.box(s * 9.31, h, a, 8.94, 0.25, 8.62, 0x595856);
        row.box(s * 7.32, h + 0.7, a, 1.65, 1.46, 2.27, color);
        for (let i = 0; i < n; i++) {
          const y = i * 2.85 + 1.56;
          for (let k = -1; k <= 1; k++) {
            const on = rand() > 0.65;
            const c = on ? 0xe6c58b : pick([0x7894ac, 0x40516b, 0x697787]);
            row.box(s * 4.856, y, a + k * 2.45, 0.12, 1.45, 1.96, c, on ? glow : 0);
            row.box(s * (8.95 + k * 2.45), y, a + 4.293, 1.94, 1.45, 0.12, c, on ? glow : 0);
          }
          row.box(s * 4.92, y - 0.8, a, 0.52, 0.16, 8.71, 0x85847e);
        }
        if (j % 2 === 0) {
          row.cylinder(s * 3.22, 3.81, a, 0.092, 7.62, iron);
          row.box(s * 3.22, 7.27, a, 1.42, 0.08, 0.13, iron);
          row.box(s * 3.22, 7.32, a - 8.8, 0.033, 0.033, 17.6, iron);
          row.box(s * 3.22, 4.46, a, 0.49, 0.14, 0.42, 0xffe8b7, glow);
        } else {
          row.cylinder(s * 3.66, 2.21, a, 0.121, 4.52, 0x63503f);
          for (let k = 0; k < 9; k++) {
            const c = pick([0x6f872d, 0xa98434, 0x526c35, 0x657525]);
            row.ball(s * 3.88 + Math.sin(k) * 0.58, 3.75 + rand() * 1.61, a + Math.cos(k), 0.82, 0.99, 0.87, c);
          }
        }
      }
    }
    row.box(0, 17, -85, 15, 34, 3, 0xc7c3ba);
    for (let i = 0; i < 10; i++) row.box(0, 2.3 + 3 * i, -83.3, 13.4, 1.75, 0.24, 0x75809a);
    const g = row.build(street, x, 0, z, angle);
    for (const mesh of g.children) {
      mesh.layers.set(layer);
      mesh.material = Mercer.material('distant');
    }
  }
  function details() {
    // A lit drinks cabinet. Each shelf has individual bottles, prices and selectors.
    const drinks = canvasMap('drinks', 512, 536, (ctx, w, h) => {
      ctx.fillStyle = '#eff5ef';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 3; row++) {
        const y = 162 + row * 176;
        const g = ctx.createLinearGradient(0, y - 155, 0, y);
        g.addColorStop(0, '#bdc5cd');
        g.addColorStop(0.68, '#ffffff');
        g.addColorStop(1, '#95a3b3');
        ctx.fillStyle = g;
        ctx.fillRect(0, y - 157, w, 163);
        for (let col = 0; col < 9; col++) {
          const x = col * 56 + 10,
            tall = rand() > 0.46;
          const color = pick(['#c22323', '#e27224', '#18679e', '#9dce57', '#eed442', '#2b383a', '#519cd1']);
          const bottom = y - 28,
            top = bottom - (tall ? 92 : 76);
          if (tall) {
            ctx.fillStyle = '#e8f0ff';
            ctx.fillRect(x + 10, top - 11, 18, 15);
            ctx.fillStyle = color;
            ctx.fillRect(x + 10, top - 16, 18, 8);
          }
          ctx.fillStyle = color;
          ctx.fillRect(x, top, 38, bottom - top);
          ctx.fillStyle = '#ffffff9f';
          ctx.fillRect(x + 4, top, 6, bottom - top);
          ctx.fillStyle = '#090f2538';
          ctx.fillRect(x + 32, top, 6, bottom - top);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText(pick(['水', 'お茶', '珈琲', 'SODA', 'サイダー']), x + 3, top + 31, 32);
          ctx.fillStyle = '#20354b';
          ctx.font = 'bold 12px Arial';
          ctx.fillText('¥' + pick([130, 150, 160]), x + 4, y - 11);
          ctx.fillStyle = row === 2 ? '#ee502f' : '#3679d8';
          ctx.fillRect(x, y - 5, 39, 7);
        }
      }
    });
    for (const [x, color, name] of [
      [-9.65, 0xb51923, 'あさひ'],
      [-8.22, 0x174caa, '水  と  お茶'],
    ]) {
      b.box(x, 1.12, -0.346, 1.376, 1.926, 0.828, color);
      b.box(x, 2.109, -0.346, 1.398, 0.052, 0.856, 0xd8dcdf);
      b.box(x, 1.501, 0.093, 1.265, 1.036, 0.057, ink);
      b.face(x, 1.5, 0.126, 1.204, 0.969, drinks);
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 9; k++) b.ball(x + (k - 4) * 0.13, 1.034 + j * 0.318, 0.143, 0.033, 0.012, 0.018, ink);
      b.box(x, 0.41, 0.08, 0.91, 0.243, 0.085, ink);
      b.box(x, 0.41, 0.13, 0.83, 0.147, 0.015, 0x4f575a);
      b.box(x + 0.39, 0.828, 0.109, 0.374, 0.244, 0.08, 0x312c2c);
      b.box(x + 0.426, 0.864, 0.157, 0.181, 0.048, 0.017, 0x66d28d, glow);
      b.face(
        x - 0.197,
        0.785,
        0.086,
        0.734,
        0.236,
        label('soda' + x, name, x < -9 ? '#bc2630' : '#1645a3', '#ffffff', 'bold 56px sans-serif', 327, 96),
      );
    }
    for (const [x, col, rot] of [
      [-5.81, 0x9e2923, -0.21],
      [0.024, 0xeeb42d, 0.14],
      [3.23, 0x29605d, -0.17],
    ])
      Mercer.bicycle(x, -0.164, col, rot);
    // Pruned boxwood hedges and spherical topiary. Low-poly leaves break up the silhouette.
    const bushGeo = new T.IcosahedronGeometry(1, 0);
    bushGeo.setIndex(Array.from({ length: bushGeo.attributes.position.count }, (_, i) => i));
    function bush(x, y, z, w, h, d, leaves) {
      const colors = [0x25513a, 0x3b652a, 0x406e42, 0x447849, 0x568139, 0x78964d, 0x19422e];
      b.ball(x, y, z, w * 0.97, h * 0.96, d * 0.96, 0x23522f);
      for (let j = 0; j < leaves; j++) {
        const a = rand() * PI * 2,
          v = rand() * 2 - 1,
          r = Math.sqrt(1 - v * v),
          u = 0.055 + rand() * 0.074;
        b.shape(
          bushGeo,
          x + w * r * Math.sin(a),
          y + h * v,
          z + d * r * Math.cos(a),
          u,
          u * 1.18,
          u * 0.71,
          pick(colors),
          leaf,
          '',
          v * 5,
          a,
          a * 3,
        );
      }
    }
    for (const z of [-2.84, -8.08]) {
      b.box(6.54, 0.354, z, 0.941, 0.438, 3.196, 0xbfb7ad, 0, 'mosaic', 1.24);
      for (let j = -2; j < 3; j++) bush(6.55, 0.742, z + j * 0.617, 0.411, 0.208, 0.418, 108);
      b.cylinder(6.49, 1.249, z, 0.072, 1.94, 0x70533e);
      for (const y of [1.785, 2.368]) bush(6.49, y, z, 0.471, 0.537, 0.547, 282);
    }
    for (const x of [-21.54, -20.22, -18.9, -17.58, -12.25]) {
      b.box(x, 0.313, 0.248, 1.397, 0.337, 0.74, 0x9e998d, 0, 'mosaic', 1.34);
      bush(x, 0.789, 0.256, 0.723, 0.435, 0.393, 184);
    }
    for (const x of [-18, -11, 1, 7]) {
      b.box(x, 0.303, 11.37, 3.71, 0.331, 0.947, 0xb2a796, 0, 'concrete', 2.42);
      for (let j = -2; j <= 2; j++) bush(x + j * 0.64, 0.788, 11.33, 0.523, 0.434, 0.398, 110);
    }
    for (let i = 0; i < 6; i++) {
      const x = -20.88 + rand() * 5,
        y = 0.2 + i * 2.9;
      b.box(x, y + 0.894, -0.312, 1.55, 0.304, 0.46, 0xad5a3c);
      bush(x, y + 1.15, -0.31, 0.696, 0.335, 0.237, 98);
    }
    // Street trees pruned clear of utility lines and the office doors.
    for (const [x, z] of [
      [8.31, -4.96],
      [-11.92, 2.21],
      [-19.91, 11.27],
    ]) {
      b.cylinder(x, 1.64, z, 0.136, 3.09, 0x654e3e, 0, 0.62);
      b.shade(x, 0.146, z, 2.9, 1.45);
      for (let k = 0; k < 7; k++) {
        const u = x + 0.55 * Math.cos(k * 2.4),
          v = z + 0.89 * Math.sin(k * 2.4),
          y = 3.32 + k * 0.247;
        b.tube(
          [
            [x, 2.18 + k * 0.11, z],
            [u, y - 0.36, v],
            [u - 0.06, y, v],
          ],
          0.053,
          0x604936,
        );
        for (let j = 0; j < 5; j++) {
          const dx = u + rand() * 0.79 - 0.4,
            dz = v + rand() * 0.81 - 0.4;
          b.bar([u, y - 0.37, v], [dx, y + 0.076, dz], 0.017, 0x50392a);
          bush(dx, y + 0.04 + rand() * 0.27, dz, 0.278, 0.167, 0.268, 27);
        }
      }
    }
    // White roadside fence, rounded hoops and a mirrored convex traffic sign.
    for (let j = 0; j < 7; j++) {
      const z = 1.55 - j * 1.569;
      b.cylinder(8.41, 0.594, z, 0.042, 0.907, white);
      if (j === 6) continue;
      for (const y of [0.339, 1.02]) b.bar([8.41, y, z], [8.41, y, z - 1.568], 0.031, white);
      for (const d of [0.404, 1.164])
        b.shape(new T.TorusGeometry(0.34, 0.025, 5, 20), 8.41, 0.673, z - d, 1, 1, 1, white, 0, '', 0, side);
    }
    const walk = canvasMap('walk', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#195cb9';
      ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 9;
      ctx.strokeStyle = 'white';
      ctx.strokeRect(8, 8, 240, 240);
      ctx.fillStyle = 'white';
      for (let j = 0; j < 6; j++) ctx.fillRect(24 + j * 36, 194, 24, 27);
      ctx.beginPath();
      ctx.arc(149, 55, 19, 0, PI * 2);
      ctx.fill();
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      for (const path of [
        [
          [136, 87],
          [110, 132],
          [69, 181],
        ],
        [
          [112, 133],
          [154, 148],
          [173, 181],
        ],
        [
          [76, 115],
          [118, 87],
          [165, 124],
          [191, 124],
        ],
      ]) {
        ctx.beginPath();
        path.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.stroke();
      }
    });
    for (const [x, z] of [
      [4.47, 2.29],
      [-15.55, 2.25],
    ]) {
      b.cylinder(x, 1.833, z, 0.042, 3.4, 0xacaea9, chrome);
      b.cylinder(x, 3.37, z + 0.023, 0.399, 0.081, 0xe44436, 0, 1, 36, side);
      b.cylinder(x, 3.37, z + 0.068, 0.337, 0.033, 0x214caa, 0, 1, 36, side);
      b.bar([x - 0.236, 3.634, z + 0.1], [x + 0.236, 3.106, z + 0.1], 0.044, 0xdd3025);
      b.box(x, 2.503, z + 0.058, 0.611, 0.603, 0.063, aluminium);
      b.face(x, 2.503, z + 0.101, 0.596, 0.591, walk);
    }
    const round = canvasMap('speed', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#da3329';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(128, 128, 105, 0, PI * 2);
      ctx.fill();
      ctx.fillStyle = '#183f75';
      ctx.font = 'bold 126px Arial';
      ctx.fillText('40', 57, 174);
    });
    b.cylinder(8.56, 1.63, -10.27, 0.045, 3.187, aluminium);
    b.cylinder(8.56, 3.082, -10.27, 0.378, 0.075, 0xcb3734, 0, 1, 36, side);
    b.face(8.56, 3.082, -10.223, 0.55, 0.55, round);
    // Utility poles, ceramic isolators, junction boxes and long sagging wires.
    for (const x of [-19.12, -6.04, 5.83]) {
      const z = 2.223;
      b.cylinder(x, 5.12, z, 0.132, 10.14, 0x8d9196, 0, 0.706, 15);
      b.cylinder(x, 0.74, z, 0.15, 1.29, 0x565965);
      for (const y of [1.89, 3.26, 5.96, 7.47, 8.72, 9.92]) b.cylinder(x, y, z, 0.137, 0.079, 0x555866, chrome);
      for (const y of [6.166, 8.976]) {
        b.box(x, y, z, 0.12, 0.091, 1.79, 0x56626d, chrome);
        for (const dz of [-0.723, 0, 0.723]) {
          for (let j = 0; j < 3; j++) b.cylinder(x, y + 0.096 + j * 0.059, z + dz, 0.079, 0.048, white);
        }
      }
      b.box(x - 0.224, 7.19, z, 0.354, 0.695, 0.41, 0x717678, steel);
      b.box(x, 1.52, z + 0.158, 0.272, 0.81, 0.052, 0x184c87);
      for (let j = 0; j < 4; j++)
        b.face(
          x,
          1.795 - j * 0.167,
          z + 0.19,
          0.16,
          0.146,
          label('pole' + j, '墨田区六'[j], '#184c87', '#fff', 'bold 70px sans-serif', 96, 96),
        );
      if (x === 5.83) continue;
      const span = x < -10 ? 13.08 : 11.87;
      for (const dz of [-0.723, 0, 0.723])
        for (const h of [6.4, 9.21]) {
          const sag = 0.22 + rand() * 0.31;
          b.tube(
            Array.from({ length: 15 }, (_, i) => [x + (span * i) / 14, h - sag * Math.sin((i * PI) / 14), z + dz]),
            h > 8 ? 0.012 : 0.019,
            ink,
          );
        }
    }
    for (const [x, z] of [
      [-17, 2.48],
      [-5, 2.48],
      [7.94, 2.42],
      [8.32, -7.64],
    ]) {
      b.cylinder(x, 2.49, z, 0.084, 4.78, 0x465458, chrome, 0.76);
      b.cylinder(x, 0.484, z, 0.139, 0.762, 0x424b50);
      const dx = z < 0 ? 0.96 : 0.48,
        dz = z < 0 ? 0 : 0.76;
      b.tube(
        [
          [x, 4.85, z],
          [x + 0.055, 5.18, z + 0.04],
          [x + dx * 0.39, 5.478, z + dz * 0.39],
          [x + dx, 5.609, z + dz],
        ],
        0.06,
        iron,
      );
      b.box(x + dx, 5.61, z + dz, 0.78, 0.127, 0.39, 0x5b626e, chrome);
      b.box(x + dx, 5.525, z + dz, 0.66, 0.059, 0.342, 0xfff4cf, glow);
      Mercer.lanterns.push(new T.Vector3(x + dx, 5.48, z + dz));
      lamps.push(halo(street, x + dx, 5.48, z + dz, 2.61, 0xffe6b3, 0.65));
    }
  }
};
