Tokyo.landmarks = (scene, architecture, lighting) => {
  const { Batch, vec, sin, cos, PI, tower, arena, along, offset, floor, blocked } = Tokyo;
  // The triangular lower truss blends into a round shaft below the decks.
  const truss = new Batch(),
    neon = new Batch();
  const ivory = 0xd9e2e6,
    trim = 0x63798b,
    glass = 0x40576b;
  function shaft(y) {
    if (y < 340) return 12 + 23 * (1 - y / 340) ** 1.9;
    return 11 - (y - 340) * 0.034;
  }
  function at(i, y) {
    const a = (i / 15) * PI * 2,
      r = shaft(y) * (1 + Math.max(0, 1 - y / 280) * cos(a * 3) * 0.18);
    return vec(tower.x + sin(a) * r, y, tower.z + cos(a) * r);
  }
  function drum(y, h, r, top, col, b = truss) {
    b.rod(vec(tower.x, y, tower.z), vec(tower.x, y + h, tower.z), r, col, 36, top / r);
  }
  drum(0, 480, 10, 5, trim);
  for (let i = 0; i < 15; i++) {
    for (let y = 16; y < 480; y += 16) {
      const a = at(i, y),
        b = at(i, y + 16),
        c = at(i + 1, y),
        d = at(i + 1, y + 16);
      (i % 5 === 0 ? neon : truss).rod(a, b, i % 5 === 0 ? 1.64 : 1.06, ivory, 5);
      truss.rod(a, c, 0.66, ivory, 4);
      truss.rod(a, d, 0.62, ivory, 4);
      truss.rod(c, b, 0.55, ivory, 4);
    }
  }
  for (const [y, r] of [
    [328, 32],
    [435, 22],
  ]) {
    drum(y - 7, 9, r * 0.46, r, ivory);
    drum(y + 2, 16, r, r * 0.97, glass);
    for (let i = 0; i < 4; i++) drum(y + 2 + i * 5, 1.5, r + 0.32, r + 0.32, ivory, i === 1 ? neon : truss);
    drum(y + 18, 4, r, r * 0.65, ivory);
  }
  drum(477, 24, 10, 8, ivory);
  drum(500, 131, 5.3, 1.83, ivory);
  for (let i = 0; i < 13; i++) drum(504 + i * 9.8, 2.55, 5.69 - i * 0.27, 5.69 - i * 0.27, trim);
  drum(628, 6, 2.17, 1.8, ivory, neon);
  for (const m of [truss.mesh(lighting.tower), neon.mesh(lighting.beacon)]) {
    m.castShadow = false;
    scene.add(m);
  }
  const city = new Batch(),
    signs = new Batch();
  // Ryogoku Kokugikan. Four hipped planes, two sets of eaves and a lantern.
  const { x, z } = arena;
  city.box(x, 9, z, 96, 18, 90, 0xd2c8b3);
  city.box(x, 10, z, 97, 5.5, 91, 0x4c5f6a);
  for (let k = -10; k <= 10; k++) {
    city.box(x - 48.6, 9, z + k * 4.25, 0.82, 18, 0.84, 0xe4dac4);
    city.box(x + k * 4.54, 9, z + 45.55, 0.83, 18, 0.8, 0xe4dac4);
  }
  const roof = (y, h, r, s) => {
    const corners = (i, y, r) => vec(x + (i % 4 < 2 ? 1 : -1) * r, y, z + ((i + 1) % 4 < 2 ? 1 : -1) * r);
    for (let i = 0; i < 4; i++) {
      const a = corners(i, y, r),
        b = corners(i + 1, y, r),
        c = corners(i + 1, y + h, s),
        d = corners(i, y + h, s);
      city.quad(a, b, c, d, 0x448574);
      city.rod(a, d, 0.54, 0x29594d);
      city.rod(a, b, 0.69, 0x2c574f);
      for (let k = 1; k < 35; k++)
        city.rod(a.clone().lerp(b, k / 35), d.clone().lerp(c, k / 35), 0.107, 0x6aa08c, 4);
    }
  };
  roof(17, 15, 54, 22);
  city.box(x, 33, z, 42, 3, 42, 0x445953);
  roof(34, 5, 24, 9);
  architecture.sign(signs, 17, { x: x - 49.15, z }, 12, -PI / 2, 17, 3.2);
  city.box(x - 48.8, 4.2, z, 1.18, 8, 46, 0x383b38);
  city.box(x - 52, 8.1, z, 8, 0.46, 49, 0x244e43);
  for (let i = -5; i <= 5; i++) city.box(x - 54.7, 4, z + i * 4.57, 0.62, 8, 0.62, 0xc0b8a2);
  // Align the entrance, roof and columns with the surveyed arena.
  for (const batch of [city, signs])
    for (let i = 0; i < batch.vertices.length; i += 3) {
      const u = batch.vertices[i] - x,
        v = batch.vertices[i + 2] - z;
      batch.vertices[i] = x + u * cos(0.236) - v * sin(0.236);
      batch.vertices[i + 2] = z + u * sin(0.236) + v * cos(0.236);
    }
  const gate = facade(-857, 699, -PI / 2 + 0.236);
  gate.box(0, 5, 0, 24, 0.6, 4, 0x264138);
  gate.box(0, 5.37, 0, 25, 0.27, 4.42, 0x448574);
  gate.sign(17, 0, 5.54, 2.22, 10, 1.64);
  for (let i = -3; i <= 3; i++) gate.box(i * 3.82, 2.48, 0, 0.52, 4.95, 0.52, 0xa5957d);
  for (let k = 0; k < 12; k++) {
    const u = (k < 6 ? -1 : 1) * (13 + 2.1 * (k % 6));
    const fabric = [0x1c4362, 0xb63532, 0x006756, 0xefb34b][k % 4];
    gate.box(u, 4.53, 4, 0.074, 9, 0.074, 0x876d53);
    gate.box(u + 0.64, 5.49, 4, 1.21, 6.5, 0.04, fabric);
    for (let j = 0; j < 2; j++) gate.box(u + 0.64, 8.46 - j * 0.21, 4, 1.21, 0.078, 0.056, ivory);
    for (let j = 0; j < 3; j++) gate.box(u + 0.64, 6.96 - j * 1.23, 4.024, 0.65, 0.7, 0.02, ivory);
  }
  // Local coordinates along the street front and into the building. The
  // origins, rotations and spans follow edges in the PLATEAU roof outlines.
  function facade(x, z, angle) {
    const at = (u, v) => offset({ x, z }, angle, v, u);
    const box = (u, y, v, w, h, d, col) => {
      const p = at(u, v);
      city.box(p.x, y, p.z, w, h, d, col, -angle);
    };
    const sign = (id, u, y, v, w, h) => architecture.sign(signs, id, at(u, v), y, angle, w, h);
    return { box, sign, at };
  }
  // JR Ryogoku south side. The restaurant row is tucked under the tracks.
  const south = facade(-880.5, 799.1, PI + 0.0896);
  south.box(-102, 4.31, 0.52, 204, 1.09, 1.6, 0xa09e93);
  south.box(-102, 5.89, 0.16, 204, 1.23, 1.24, 0x707771);
  south.box(-102, 6.47, 0.16, 204, 0.185, 1.32, 0xbfbfb5);
  south.box(-102, 7.63, -6.61, 204, 0.39, 8.21, 0x969e9b);
  south.box(-102, 11.97, -6.61, 204, 0.28, 11.25, 0x565c5c);
  for (let i = 1; i < 203; i += 8.3) {
    south.box(-i, 5.76, 0.88, 0.17, 1.28, 0.13, 0x414d53);
    south.box(-i, 9.7, -6.68, 0.21, 4.4, 0.23, 0x43534e);
    south.box(-i, 11.66, -6.68, 0.23, 0.28, 10.9, ivory);
    if (i % 4 < 2) south.sign(16, -i, 10.07, -5.98, 4.3, 0.9);
  }
  for (const u of [-23, -64, -91, -164]) {
    south.box(u, 4.72, 1.4, 8.4, 1.33, 0.36, 0x3e4743);
    south.sign(16, u, 4.72, 1.59, 8.3, 1.29);
  }
  // West entrance and the former station building housing Edo NOREN.
  const west = facade(-867.4, 765.1, -PI / 2 + 0.09);
  const limestone = 0xe5d9c5;
  west.box(0, 8.3, 0.18, 40, 9.95, 0.62, limestone);
  for (const y of [4.15, 11.55, 12.89]) west.box(0, y, 0.55, 40.5, 0.33, 0.64, 0xb9a991);
  for (let k = -5; k <= 5; k++) {
    const u = k * 3.44;
    west.box(u, 7.1, 0.52, 2.27, 4.2, 0.22, glass);
    const p = west.at(u, 0.52);
    const v = west.at(u, 0.63);
    city.rod(vec(p.x, 9.1, p.z), vec(v.x, 9.1, v.z), 1.13, glass, 22);
    for (const s of [-1, 0, 1]) west.box(u + s * 0.62, 7.56, 0.68, 0.072, 4.97, 0.08, 0x362f2a);
    west.box(u, 9, 0.69, 2.26, 0.13, 0.08, 0x352e2c);
  }
  west.box(0, 4.03, 1.35, 40.3, 0.25, 3.1, 0x443d36);
  west.sign(19, 0, 4.12, 2.92, 10.8, 1.45);
  west.sign(16, -20.8, 4.52, 9.58, 7.1, 1.3);

  // Tokyo Memorial Hall, facing east down the central path in Yokoamicho.
  const stone = 0xb9ab97,
    copper = 0x336058;
  const hall = facade(-507.3, 428.1, PI / 2 - 0.073);
  hall.box(0, 4.3, -27, 25, 8.6, 54, stone);
  hall.box(0, 5, -37, 42, 10, 18, stone);
  hall.box(0, 6.9, -20, 14, 12, 38, 0xd7cab0);
  for (const side of [-1, 1]) {
    hall.box(side * 8.75, 8.6, -20, 10, 0.69, 46, copper);
    hall.box(side * 15, 10, -37, 14, 0.63, 22, copper);
    hall.box(side * 6.8, 5, 1, 1, 10, 1.12, stone);
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      hall.box(s * (7.8 + j * 1.8), 4.45, 0.04, 1.24, 4.56, 0.3, 0x353736);
      hall.box(s * (7.8 + j * 1.8), 4.45, 0.22, 0.14, 4.56, 0.15, stone);
    }
  for (let j = 0; j < 4; j++) hall.box(0, 0.24 + j * 0.18, 3.45 - j * 0.75, 14, 0.24, 1, stone);
  hall.box(0, 4, 0.1, 9, 7, 0.45, 0x4d4034);
  for (let k = -2; k <= 2; k++) hall.box(k * 2, 3.6, 0.38, 0.29, 6.8, 0.33, stone);
  hall.sign(21, 0, 7.2, 0.42, 6.5, 1.6);
  hall.box(0, 8.4, 0.68, 17, 0.56, 6, copper);
  function tier(u, v, y, w, d, h) {
    const pt = (a, b, f) => {
      const p = hall.at(u + a * w * (f ? 0.28 : 0.5), v + b * d * (f ? 0.28 : 0.5));
      return vec(p.x, y + h * f, p.z);
    };
    for (const s of [-1, 1]) {
      city.quad(pt(-1, s, 0), pt(1, s, 0), pt(1, s, 1), pt(-1, s, 1), copper);
      city.quad(pt(s, -1, 0), pt(s, 1, 0), pt(s, 1, 1), pt(s, -1, 1), copper);
      for (const a of [-1, 1]) city.rod(pt(a, s, 0), pt(a, s, 1), 0.28, 0x588981);
    }
    hall.box(u, y + h, v, 0.57 * w, 0.25, 0.57 * d, copper);
  }
  tier(0, -22, 12.7, 17, 48, 4);
  hall.box(0, 14, -53, 13, 28, 13, stone);
  for (let k = 0; k < 3; k++) {
    const y = 16 + 5.6 * k;
    hall.box(0, y - 1.2, -53, 13.2, 1.64, 13.2, glass);
    tier(0, -53, y, 22 - k * 2.1, 22 - k * 2.1, 2.8);
  }
  const spire = hall.at(0, -53);
  city.rod(vec(spire.x, 30, spire.z), vec(spire.x, 38, spire.z), 0.49, 0x7d6943, 8, 0.09);

  // Asahi headquarters and Flamme d'Or seen from Azuma Bridge.
  const hq = facade(-117, -793, -0.93);
  hq.box(0, 44, 0, 38, 88, 38, 0x9c6524);
  for (let k = 0; k < 21; k++) {
    const y = 2 + k * 4.05;
    hq.box(0, y, 0, 38.7, 3.82, 38.7, k % 3 === 0 ? 0xc5903a : 0xd49f47);
    hq.box(0, y - 1.52, 0, 39, 0.28, 39, 0x754421);
  }
  for (let i = -9; i <= 9; i++) {
    hq.box(i * 2.03, 44, 19.47, 0.18, 84, 0.18, 0xffd387);
    hq.box(19.47, 44, i * 2.03, 0.18, 84, 0.18, 0xffd387);
    hq.box(-19.47, 44, i * 2.03, 0.18, 84, 0.18, 0xffd387);
    const h = 11 + cos(i * 0.69) * 1.4;
    hq.box(i * 2.05, 85 + h / 2, 0, 2, h, 40, ivory);
  }
  const black = facade(-151.9, -760.7, -0.956);
  black.box(0, 14, 0, 36, 28, 22, 0x1a1e25);
  for (let i = 0; i < 8; i++) black.box(0, 5 + 2.84 * i, 0, 36 + i * 0.46, 2.62, 22 + i * 0.32, 0x242832);
  black.box(0, 27, 0, 41, 2, 26, 0x121921);
  black.sign(22, 0, 16.5, 12.64, 10, 3);
  const flame = [
    [-23, 44, 0.08],
    [-19, 41, 1.7],
    [-15, 38, 3],
    [-9, 36, 4.1],
    [-3, 35, 5.4],
    [5, 35.7, 7.4],
    [10, 36.2, 7.7],
    [14, 36, 6.6],
    [17, 35.8, 4],
    [18.7, 35.7, 0.1],
  ];
  for (let i = 1; i < flame.length; i++) {
    const [u, y, r] = flame[i - 1],
      [v, h, s] = flame[i];
    const a = black.at(u, 0),
      b = black.at(v, 0);
    city.rod(vec(a.x, y, a.z), vec(b.x, h, b.z), r, 0xffb823, 24, s / r);
  }
  const bridge = facade(-215.2, -747.9, 2.184);
  for (const side of [-1, 1]) {
    const u = side * 11.3;
    for (const y of [0.23, 0.53, 1.23])
      for (let i = 0; i < 146; i += 2) bridge.box(u, y, -i - 1, 0.19, 0.17, 2.01, 0xc93524);
    for (let i = 0; i <= 146; i++) {
      const p = bridge.at(u, -i);
      if (i % 2 === 0) Tokyo.obstacle(p, 0.22);
      bridge.box(u, 0.73, -i, 0.12, 1.18, i % 4 === 0 ? 0.27 : 0.087, 0xb32a21);
      if (i % 24 === 10) {
        bridge.box(u, 2.29, -i, 0.154, 4.4, 0.154, 0x5f372c);
        bridge.box(u, 4.54, -i, 0.48, 0.63, 0.48, 0xffebb6);
        bridge.box(u, 4.95, -i, 0.68, 0.16, 0.68, 0x5f372c);
      }
    }
  }
  // The Solamachi retail podium follows the canal and steps up towards
  // the aquarium on the west and the 31-storey East Tower in Oshiage.
  const mall = facade(792, -744, PI - 0.112);
  mall.box(0, 23, -32, 51, 6, 64, limestone);
  mall.box(90, 32, -47, 58, 24, 62, 0xc1c6c4);
  mall.box(-131, 31, -47, 65, 22, 55, 0xd6cab7);
  mall.box(-178, 86, -44, 42, 138, 39, 0x94aabd);
  for (let i = 0; i < 31; i++) mall.box(-178, 21 + i * 4.33, -44, 42.32, 2.51, 39.32, glass);
  for (let i = -9; i <= 9; i++) mall.box(-178 + 2.22 * i, 87, -24.25, 0.22, 134, 0.24, ivory);
  for (let k = 0; k < 4; k++) mall.box(0, 4 + k * 4.99, 0.12, 51, 0.84, 0.85, limestone);
  mall.box(0, 17.5, 0.2, 44, 4.4, 1.07, 0x354960);
  mall.sign(20, 0, 17.5, 0.77, 30, 4.35);
  mall.box(0, 6, 1, 50, 0.35, 3.5, glass);
  for (let k = -5; k <= 5; k++) mall.box(k * 4.9, 7.5, 1, 0.55, 15, 1.1, 0xccbcaa);
  const canal = facade(808, -709.6, -0.111);
  for (const y of [0.45, 0.83, 1.25])
    for (let i = -129; i < 130; i += 2) canal.box(i, y, 4.71, 2.01, 0.087, 0.11, 0x4e5255);
  for (let i = -129; i <= 129; i += 3) canal.box(i, 0.7, 4.71, 0.13, 1.3, 0.14, 0x4a4c49);
  // The small parking lot across from 7-Eleven in Taihei.
  const lot = facade(884.7, 247.2, -PI / 2 - 0.071);
  lot.box(0, 0.134, 0, 17, 0.015, 6.7, 0x6c6b68);
  for (let i = -3; i <= 3; i++) lot.box(i * 2.68, 0.15, 0, 0.1, 0.018, 6.3, ivory);
  for (let i = -3; i < 3; i++) lot.box(i * 2.68 + 1.34, 0.215, -2, 1.67, 0.17, 0.21, 0xc0bfba);
  lot.box(-7.6, 1.71, 2.52, 0.1, 3.42, 0.1, 0x545659);
  lot.box(-7.6, 3.17, 2.52, 0.82, 0.82, 0.12, 0x485769);
  lot.sign(28, -7.6, 3.17, 2.59, 0.8, 0.8);
  const cityMesh = city.mesh(lighting.snowpack.groundDetails),
    signMesh = architecture.signage(signs);
  Tokyo.terrain.conform(cityMesh);
  Tokyo.terrain.conform(signMesh);
  scene.add(cityMesh, signMesh);
  // Raised railways and the expressway along the river.
  const deck = new Batch();
  Tokyo.express.build(scene, lighting);
  for (const route of [...Tokyo.rails, ...Tokyo.express.roads]) {
    const express = Tokyo.express.roads.includes(route);
    const y = express ? 11 : 6.1,
      w = express ? 8.2 : 3.9;
    for (const { a, b, angle, len } of route.segs) {
      const center = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      const riverside = express && Tokyo.segmentDistance({ x: -675, z: 220 }, a, b) < 125;
      deck.box(center.x, y, center.z, w, 1.04, len + 0.28, riverside ? 0x54616b : 0x95958d, -angle);
      // Steel girders, cross members and expansion joints seen from the
      // riverside pavement under the Shuto Expressway in Yokoami.
      if (riverside) {
        for (const lateral of [-3.36, -1.12, 1.12, 3.36]) {
          const beam = offset(center, angle, 0, lateral);
          deck.box(beam.x, y - 0.78, beam.z, 0.17, 0.55, len + 0.16, 0x70848e, -angle);
          deck.box(beam.x, y - 1.05, beam.z, 0.46, 0.068, len + 0.16, 0x9aabb5, -angle);
        }
        for (const lateral of [-2.84, -2.55, -2.26, 3.93]) {
          const pipe = offset(center, angle, 0, lateral);
          deck.box(pipe.x, y - 0.898, pipe.z, 0.117, 0.113, len + 0.19, 0x8e9b9e, -angle);
        }
        for (const sign of [-1, 1]) {
          const edge = offset(center, angle, 0, sign * 4.05);
          deck.box(edge.x, y - 0.072, edge.z, 0.187, 1.79, len + 0.25, 0xa2b8c0, -angle);
          deck.box(edge.x, y - 0.94, edge.z, 0.38, 0.084, len + 0.25, 0xc2ced1, -angle);
        }
        for (let d = 0; d < len; d += 5.5) {
          const p = offset(a, angle, d);
          deck.box(p.x, y - 0.73, p.z, 7.95, 0.45, d === 0 ? 0.51 : 0.16, 0x727e7c, -angle);
          for (const s of [-1, 1]) {
            const q = offset(a, angle, Math.min(len, d + 5.5), s * 3.35);
            deck.rod(vec(p.x, y - 0.987, p.z), vec(q.x, y - 0.987, q.z), 0.057, 0xa6b2b6, 4);
            const brace = offset(p, angle, 0, s * 4.15);
            deck.box(brace.x, y + 0.957, brace.z, 0.098, 1.39, 0.114, 0x707f86, -angle);
          }
        }
      }
      if (!express) for (const s of [-1, 1]) {
        const edge = offset(center, angle, 0, s * (w / 2 - 0.14));
        deck.box(edge.x, y + 0.88, edge.z, 0.22, 0.91, len + 0.18, 0xb2bab3, -angle);
      }
    }
    if (!express && route.length > 300 && route.points[0].z > 650) {
      for (let s = 6; s < route.length; s += 34) {
        const p = along(route, s);
        const q = offset(p, p.angle, 0, 1.92);
        deck.box(q.x, 9.68, q.z, 0.16, 6.63, 0.16, 0x4e5559, -p.angle);
        deck.box(p.x, 12.81, p.z, 4.11, 0.14, 0.17, 0x4e5559, -p.angle);
        if (s + 34 < route.length) {
          const a = along(route, s + 34);
          deck.rod(vec(p.x, 12.13, p.z), vec(a.x, 12.13, a.z), 0.026, 0x302e2d, 4);
        }
      }
    }
    for (let i = 12; i < route.length; i += 28) {
      const p = along(route, i);
      if (express && (Tokyo.bridge.riverfront(p) || Tokyo.express.underRamp(p, 11, 3.6))) continue;
      if (!floor(p) || blocked(p)) continue;
      deck.box(p.x, y / 2, p.z, 1.18, y, 1.45, 0x999793, -p.angle);
    }
  }
  scene.add(deck.mesh());
};
