// Ryogoku west exit and the former station hall. +X points towards the
// tracks and +Z towards the taxi court. All dimensions are in metres.
Tokyo.noren = ({ site, label, light }) => {
  const { T, PI, sin, cos, ryogoku } = Tokyo;
  const { x, z, yaw } = ryogoku;
  const { side, solid, bulbs, finish } = site('Ryogoku West', x, z, 465, light.snowpack.details(14));
  const f = side(x, z, yaw);
  const { box, beam, v3 } = f;
  const plaster = 0xd6c6ae,
    limestone = 0xe5d7c0,
    bronze = 0x534940,
    sash = 0x423f3a,
    green = 0x254d46,
    iron = 0x303638,
    eaves = 0x617570,
    base = 0x756b61,
    ivory = 0xfff2d5;
  // Original station crest and lettering on the stepped corner.
  label('edo', 312, 360, null, (c, t) => {
    c.strokeStyle = '#162d63';
    c.lineWidth = 16;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(156, 119, 101, 0.14, PI * 1.93);
    c.stroke();
    for (const [y, u, v] of [
      [65, 75, 202],
      [94, 109, 231],
      [122, 111, 261],
      [150, 173, 251],
      [254, 60, 285],
    ]) {
      c.beginPath();
      c.moveTo(u, y);
      c.lineTo(v, y);
      c.stroke();
    }
    for (const j of [0, 1, 2]) {
      c.beginPath();
      c.moveTo(178 + 24 * j, 150);
      c.quadraticCurveTo(166 + 24 * j, 176, 105 + j * 40, 191 + j * 6);
      c.stroke();
    }
    c.fillStyle = '#ac2428';
    c.fillRect(28, 232, 41, 45);
    t('両国', 48, 255, 'bold 19px serif', '#fff', 39);
    t('江戸NOREN', 156, 312, 'bold 57px sans-serif', '#182f5a', 300);
  });
  label('name', 800, 160, null, (_, t) => {
    [...'両国駅'].forEach((s, i) => t(s, 130 + 270 * i, 81, 'bold 140px sans-serif', '#152226'));
  });
  label('jr', 710, 130, '#faf9ee', (c, t) => {
    c.fillStyle = '#10824f';
    c.fillRect(0, 0, 127, 130);
    t('JR', 64, 64, 'italic bold 85px Arial', '#fff', 112);
    t('両 国 駅', 261, 64, 'bold 67px sans-serif', '#152825', 238);
    t('Ryōgoku Station', 541, 71, 'bold 39px Arial', '#192e31', 290);
  });
  label('directions', 646, 100, '#172a2b', (c, t) => {
    c.fillStyle = '#f3bf30';
    c.fillRect(0, 0, 270, 100);
    t('西口  West Exit', 132, 52, 'bold 33px sans-serif', '#182327', 243);
    t('↑  中央・総武線  JB 21', 454, 52, 'bold 32px sans-serif', '#ffefb9', 344);
  });
  label('cafe', 448, 88, '#363437', (_, t) =>
    t('BECK’S  COFFEE', 224, 47, '900 50px Arial', '#fff9de', 398),
  );
  label('soba', 512, 97, '#fff6e3', (_, t) =>
    t('生蕎麦　いろり庵きらく', 256, 51, 'bold 45px serif', '#3d2926', 490),
  );
  label('route', 520, 184, '#e4e6df', (c, t) => {
    t('JR 東日本　路線図', 260, 20, 'bold 22px sans-serif', '#313942');
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = ['#259556', '#ffa031', '#c04e5d', '#2783ae', '#655798', '#4e6057'][i];
      c.lineWidth = 4;
      c.beginPath();
      for (let j = 0; j < 14; j++) {
        const x = 24 + 36 * j,
          y = 55 + 17 * i + 18 * sin(0.72 * j + i);
        c.lineTo(x, y);
        c.fillStyle = '#1c2729';
        c.fillRect(x - 3, y - 3, 6, 6);
      }
      c.stroke();
    }
  });
  label('gates', 640, 106, '#162023', (c, t) => {
    c.fillStyle = '#ebbc38';
    c.fillRect(0, 0, 98, 106);
    t('↑', 49, 53, 'bold 77px sans-serif', '#171c1b');
    t('中央・総武線（各駅停車）', 365, 33, 'bold 38px sans-serif', '#fff5d5', 485);
    t('Chūō–Sōbu Line  ·  Local', 365, 79, 'bold 27px sans-serif', '#ecead9', 450);
  });
  label('screen', 336, 192, '#e7ecdf', (c, t) => {
    c.fillStyle = '#2d886e';
    c.fillRect(0, 0, 336, 41);
    t('きっぷ　Tickets', 168, 21, 'bold 26px sans-serif', '#fff');
    for (let i = 0; i < 6; i++) {
      const x = 12 + 105 * (i % 3),
        y = i < 3 ? 51 : 119;
      c.fillStyle = i === 0 ? '#a9e6c4' : '#c8dcd4';
      c.fillRect(x, y, 98, 58);
      t(['160', '180', '210', '230', '260', '290'][i], x + 49, y + 31, 'bold 28px sans-serif', '#19241e');
    }
  });
  // The roofs step down from the clock hall to the rear service buildings.
  function wing(a, b, back, front, h, color = plaster) {
    const mid = (a + b) / 2,
      v = (front + back) / 2,
      w = b - a,
      d = front - back;
    box(mid, h / 2, v, w, h, d, color);
    box(mid, h - 0.1, v, w + 0.17, 0.21, d + 0.17, bronze);
    box(mid, h + 0.016, v, w - 0.36, 0.08, d - 0.36, 0xbab1a1);
  }
  wing(-28, -16.88, -56.5, -12.15, 6.76);
  wing(-16.88, 20.06, -56.5, -18.3, 5.75);
  wing(-16.88, -1.49, -38.7, -13.4, 10.75);
  wing(-23.54, -16.88, -12.15, -6.1, 11.51);
  wing(-20.08, -16.88, -6.1, 0, 11.51);
  wing(-16.88, -1.49, -13.4, 0, 12.99);
  wing(-1.49, 20.08, -18.3, -5.2, 10.75);
  box(9.295, 7.39, -2.6, 21.57, 6.72, 5.2, plaster);
  box(9.295, 10.65, -2.6, 21.7, 0.21, 5.38, bronze);
  box(9.295, 10.764, -2.58, 21.22, 0.07, 5.16, 0xbab1a1);
  box(3.155, 2.03, -2.6, 9.29, 4.06, 5.2, plaster);
  box(19.89, 2.03, -2.6, 0.38, 4.06, 5.2, plaster);
  for (const u of [-19.87, -17.1, -16.65, -1.72, -1.3, 19.83])
    box(u, 5.34, 0.047, 0.18, 10.66, 0.122, limestone);
  for (let j = 0; j < 4; j++) box(-10.84, 0.32 + 0.36 * j, 0.058, 18.48, 0.344, 0.16, base);
  for (let j = 0; j < 5; j++) {
    const u = -14 + j * 6.8;
    box(u, 6.3, -49.2, 3.6, 1.2, 2.86, 0xb2afa7);
    for (let i = 0; i < 2; i++)
      beam([u - 0.86 + i * 1.72, 6.91, -49.2], [u - 0.86 + i * 1.72, 6.99, -49.2], 0.71, iron, 12);
  }
  for (let i = 0; i < 4; i++) {
    box(3.4 + 4 * i, 6.19, -29, 2.81, 0.93, 5.9, 0x8d8f8b);
    for (let j = 0; j < 8; j++) box(3.4 + 4 * i, 6.69, -31.5 + 0.72 * j, 2.6, 0.07, 0.51, 0x646c70);
  }
  const north = f.face(-28, -33, -PI / 2);
  for (let i = 0; i < 9; i++) north.window(-19 + i * 4.6, 3.42, 0.064, 3.02, 2.87, 3, 0x56646a, bronze);
  function arch(l, u, bottom, spring, r) {
    const trim = r * 0.135;
    const arc = (i, r, v) => l.v3(u + cos((PI * i) / 24) * r, spring + sin((PI * i) / 24) * r, v);
    const centre = l.v3(u, spring, 0.165);
    for (let i = 0; i < 24; i++) {
      solid.quad(centre, arc(i, r, 0.165), arc(i + 1, r, 0.165), centre, 0x637581);
      solid.quad(
        arc(i, r, 0.235),
        arc(i, r + trim, 0.235),
        arc(i + 1, r + trim, 0.235),
        arc(i + 1, r, 0.235),
        bronze,
      );
      for (const q of [r, r + trim])
        solid.quad(arc(i, q, 0.235), arc(i, q, 0.01), arc(i + 1, q, 0.01), arc(i + 1, q, 0.235), bronze);
    }
    l.window(u, (bottom + spring) / 2, 0.105, 2 * r, spring - bottom, 4, 0x53636b, sash, 'clear');
    for (const s of [-1, 1]) {
      l.box(u + s * (r + trim / 2), (spring + bottom) / 2, 0.13, trim, spring - bottom, 0.21, bronze);
      l.box(u + s * r * 0.5, spring + 0.425 * r, 0.202, 0.055, 0.856 * r, 0.05, sash);
    }
    l.box(u, spring + r * 0.5, 0.202, 0.056, r, 0.06, sash);
    for (const h of [spring, spring - 0.51 * (spring - bottom)]) l.box(u, h, 0.2, r * 2, 0.086, 0.078, sash);
  }
  for (const u of [-13.55, -9.18, -4.81]) {
    arch(f, u, 6.46, 8.78, 1.57);
    box(u, 5.61, 0.115, 3.44, 1.59, 0.16, bronze);
    box(u, 5.63, 0.218, 3.1, 1.37, 0.09, limestone);
    for (const s of [-1, 1]) {
      box(u + s * 0.8, 5.63, 0.276, 1.29, 1.16, 0.055, 0xc2b299);
      box(u + s * 0.8, 5.63, 0.314, 1.15, 1.03, 0.03, limestone);
    }
  }
  const narrow = (l, u, y, h, w) => {
    l.window(u, y, 0.077, w, h, 2, 0x829499, sash, 'clear');
    for (let i = -2; i <= 2; i++)
      l.box(u, y + i * h * 0.25, 0.15, i % 2 ? w : w + 0.19, Math.abs(i) === 2 ? 0.15 : 0.038, 0.13, bronze);
  };
  for (const u of [-0.34, 1.8, 3.94, 6.82, 8.96, 11.1, 13.75, 15.46, 17.74, 19.12])
    narrow(f, u, 7.07, 2.76, 0.94);
  f.sign('name', 8.96, 9.51, 0.17, 6.4, 1.29);
  f.sign('edo', -18.48, 8.84, 0.16, 2.22, 2.64);
  arch(f, -18.47, 4.45, 5.18, 0.76);
  narrow(f, -18.48, 2.36, 2.36, 1.18);
  const flank = f.face(-20.08, -3.1, -PI / 2);
  for (const u of [-1.66, 0, 1.66]) {
    narrow(flank, u, 8.04, 3.41, 0.89);
    arch(flank, u, 3.51, 4.17, 0.56);
  }
  flank.window(0, 1.63, 0.09, 3.49, 2.82, 4, 0x404e53, sash, 'clear');
  flank.box(0, 3.18, 0.69, 5, 0.11, 1.45, green);
  // The clock repaints only when the game's time slider moves.
  const face = document.createElement('canvas');
  face.width = face.height = 256;
  const dial = new T.CanvasTexture(face);
  dial.colorSpace = T.SRGBColorSpace;
  const clock = new T.Mesh(
    new T.CircleGeometry(0.762, 48),
    new T.MeshLambertMaterial({ map: dial, emissive: 0x323536 }),
  );
  clock.position.copy(v3(-9.18, 11.51, 0.253));
  clock.rotation.y = yaw;
  beam([-9.18, 11.51, 0], [-9.18, 11.51, 0.18], 0.96, 0xb7a588, 48);
  beam([-9.18, 11.51, 0.18], [-9.18, 11.51, 0.24], 0.826, bronze, 48);
  for (const u of [-10.77, -7.59]) {
    box(u, 11.52, 0.08, 0.45, 0.76, 0.14, bronze);
    for (let i = 0; i < 7; i++) box(u, 11.24 + i * 0.09, 0.171, 0.42, 0.041, 0.06, base);
  }
  let lastHour;
  clock.onBeforeRender = () => {
    const hour = light.uniforms.hour.value;
    if (hour === lastHour) return;
    lastHour = hour;
    const ctx = face.getContext('2d');
    ctx.fillStyle = '#d5e5e6';
    ctx.fillRect(0, 0, 256, 256);
    ctx.save();
    ctx.translate(128, 128);
    ctx.fillStyle = '#223438';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 27px serif';
    for (let i = 0; i < 60; i++) {
      const a = (i * PI) / 30;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-1.6, -125, 3.2, i % 5 ? 5 : 10);
      ctx.restore();
      if (i % 5 === 0) ctx.fillText(i ? i / 5 : 12, 96 * sin(a), -96 * cos(a));
    }
    ctx.rotate((hour * PI) / 6);
    ctx.fillRect(-5, -68, 10, 80);
    ctx.rotate(hour * PI * 2 - (hour * PI) / 6);
    ctx.fillRect(-3, -94, 6, 106);
    ctx.restore();
    dial.needsUpdate = true;
  };
  // Green cantilever with curved supports, returning into the lighter JR canopy.
  box(-1.53, 4.39, 2.8, 31.1, 0.38, 5.6, 0x786550);
  box(-1.53, 4.61, 2.8, 31.14, 0.15, 5.62, 0x608479);
  for (let j = 0; j < 63; j++) box(-16.96 + 0.5 * j, 4.7, 2.81, 0.041, 0.056, 5.6, 0x819d8f);
  for (const [y, d] of [
    [4.26, 5.58],
    [4.57, 5.66],
  ])
    box(-1.53, y, d, 31.2, 0.24, 0.22, green);
  box(-17.08, 4.44, 2.8, 0.18, 0.54, 5.71, green);
  for (const u of [-16.16, -11.42, -6.98, -2.36, 7.38]) {
    const arm = (t, s) => v3(u + s * 0.115, 2.6 + 1.52 * (1 - (1 - t) ** 3), 0.22 + 4.73 * t * t);
    for (let j = 0; j < 12; j++) {
      const a = j / 12,
        b = (j + 1) / 12;
      solid.quad(arm(a, -1), arm(a, 1), arm(b, 1), arm(b, -1), plaster);
      for (const s of [-1, 1])
        solid.quad(arm(a, s), arm(b, s), arm(b, s).setY(4.21), arm(a, s).setY(4.21), limestone);
    }
  }
  label('newDays', 490, 90, '#277335', (c, t) => {
    c.fillStyle = '#bddd49';
    for (const y of [6, 77]) c.fillRect(0, y, 490, 6);
    t('New', 191, 47, 'italic 900 59px Arial', '#fff', 124);
    t('Days', 319, 47, 'italic 900 59px Arial', '#c4dc65', 137);
  });
  label('west', 600, 148, '#fafaf2', (c, t) => {
    c.fillStyle = '#17804b';
    c.fillRect(0, 0, 143, 148);
    t('JR', 71, 72, 'italic 900 92px Arial', '#fff', 131);
    t('両  国  駅 （西口）', 377, 47, 'bold 50px sans-serif', '#182734', 412);
    t('RYŌGOKU STATION', 370, 110, '36px Arial', '#19282e', 412);
  });
  label('toJR', 520, 95, '#203132', (_, t) => {
    t('↗  両国駅 西口    West Exit', 260, 49, 'bold 37px sans-serif', '#fff8d9', 482);
  });
  label('noodles', 158, 280, '#8d3d1e', (c, t) => {
    t('かき揚げ', 79, 30, 'bold 32px serif', '#ffebbc');
    t('そ ば', 79, 66, 'bold 35px serif', '#fff5de');
    const circle = (x, y, r, colour) => {
      c.beginPath();
      c.arc(x, y, r, 0, 2 * PI);
      c.fillStyle = colour;
      c.fill();
    };
    circle(80, 177, 76, '#f5dec1');
    circle(80, 177, 68, '#502918');
    for (let j = 0; j < 145; j++) {
      const r = 55 * Math.sqrt(j / 145);
      circle(80 + r * cos(j * 2.4), 177 + r * sin(j * 2.4), 5 + j % 8,
        ['#f2af41', '#d97726', '#ffdb87', '#eaa13c', '#7b8b36'][j % 5]);
    }
  });
  label('fresh', 68, 280, '#fae5bf', (_, t) => {
    Array.from('生そば').forEach((ch, i) => t(ch, 34, 72 + i * 68, 'bold 58px serif', '#301f20'));
  });
  label('post', 72, 72, '#bd2b22', (_, t) => t('〒', 36, 36, 'bold 55px sans-serif', '#fff'));
  label('drinks', 280, 238, '#edfbfe', (c) => {
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 11; i++) {
        const x = i * 25 + 6, y = 9 + j * 77;
        c.fillStyle = ['#346bac', '#8cb540', '#dc3322', '#ebb029', '#372d33', '#85cfd7'][(i + j * 2) % 6];
        c.fillRect(x, y + 8, 18, 41);
        c.fillRect(x + 4, y, 10, 12);
        c.fillStyle = '#fff9e4';
        c.fillRect(x + 1, y + 15, 16, 5);
        c.fillRect(x + 1, y + 38, 16, 3);
        c.fillStyle = '#29344a';
        c.fillRect(x, y + 54, 18, 8);
      }
      c.fillStyle = '#67b0d0';
      c.fillRect(0, j * 77 + 73, 280, 6);
    }
  });
  const lamp = (u, v) => bulbs.rod(v3(u, 4.14, v), v3(u, 4.18, v), 0.114, 0xffe3ab, 10);
  for (let i = 0; i < 11; i++) for (const v of [1.42, 4.4]) lamp(-15.2 + 2.85 * i, v);
  box(17.28, 4.36, 13.8, 6.84, 0.38, 27.6, 0xb6b5ab);
  box(17.28, 4.61, 2.7, 6.86, 0.14, 5.4, 0x9ca3a3);
  for (const [u, w, h] of [
    [13.85, 0.16, 4.53],
    [17.69, 0.12, 5.29],
    [20.66, 0.12, 4.53],
  ])
    box(u, h, 16.56, w, 0.23, 22.1, 0xc3c5c1);
  for (const [a, b] of [
    [13.85, 17.69],
    [17.69, 20.66],
  ]) {
    const p = (u, v) => v3(u, u === 17.69 ? 5.36 : 4.61, v);
    solid.quad(p(a, 5.5), p(a, 27.6), p(b, 27.6), p(b, 5.5), 0x879394);
    for (const v of [5.5, 27.6]) solid.quad(v3(a, 4.51, v), v3(b, 4.51, v), p(b, v), p(a, v), 0xadaea4);
  }
  box(13.86, 4.43, 16.56, 0.17, 0.51, 22.18, 0xb8b8af);
  for (const v of ryogoku.columns) {
    box(14.95, 2.14, v, 0.54, 4.16, 0.58, 0xd5d0c1);
    box(14.95, 0.28, v, 0.58, 0.28, 0.62, iron);
    box(14.95, 4.09, v, 0.74, 0.16, 0.75, base);
  }
  for (let j = 0; j < 9; j++) for (const u of [15.87, 19.12]) lamp(u, 2.7 + 2.85 * j);
  // Ground floor. Deep glazed doors and small lanterns beneath the arches.
  for (const u of [-13.55, -9.18, -4.81, -0.58]) {
    f.window(u, 1.7, 0.13, 3.92, 3.09, 5, 0x253e38, sash, 'clear');
    f.shop(u, 0.16, 3.82, u === -9.18 ? 'shop' : 'dining', '江戸NOREN', { open: 10, close: 23 });
    for (const s of [-1, 1]) box(u + s * 0.98, 1.65, 0.238, 0.075, 2.98, 0.066, bronze);
    box(u, 1.06, 0.24, 3.88, 0.072, 0.07, base);
    for (const s of [-1, 1]) {
      box(u + s * 0.23, 1.35, 0.26, 0.041, 0.66, 0.05, ivory);
      box(u + s * 1.95, 1.82, 0.17, 0.17, 3.57, 0.15, bronze);
    }
    box(u, 3.61, 0.22, 4.23, 0.78, 0.18, 0x1e322c);
    for (let i = -3; i <= 3; i++) {
      const q = u + i * 0.53;
      beam([q, 3.32, 0.44], [q, 3.89, 0.44], 0.17, 0xd8ccb1, 10);
      for (const y of [3.32, 3.89]) box(q, y, 0.44, 0.33, 0.065, 0.33, iron);
      box(q, 3.61, 0.611, 0.069, 0.34, 0.021, green);
    }
  }
  box(-18.6, 0.31, 0.65, 2.65, 0.34, 0.75, 0x845138);
  for (let i = 0; i < 22; i++) {
    const u = -19.83 + i * 0.118;
    beam([u, 0.46, 0.68], [u, 0.66, 0.68], 0.14, 0x53673b, 6);
    beam([u, 0.64, 0.68], [u, 0.731, 0.68], 0.083, [0xf8aa62, 0xf8ecf5, 0xbb4266][i % 3], 6);
  }
  // Convenience store next to the recessed JR ticket gates.
  f.window(4.35, 1.53, 0.1, 5.92, 2.75, 7, 0x516c67, sash);
  f.shop(4.35, 0.14, 5.89, 'grocery');
  for (let i = 0; i <= 6; i++) box(1.39 + 0.986 * i, 1.55, 0.219, 0.05, 2.8, 0.068, iron);
  box(4.35, 3.28, 0.16, 5.97, 0.6, 0.23, 0x20221f);
  for (const [i, col] of [0xf64d27, 0xeff8ef, 0x009651].entries())
    box(4.35, 3.45 - 0.17 * i, 0.296, 5.92, 0.093, 0.035, col, bulbs);
  box(13.74, 4.04, -2.55, 11.96, 0.16, 5.26, 0x757568);
  f.window(13.7, 1.97, -5.1, 11.35, 3.66, 10, 0x21312f, iron, 'clear');
  box(13.7, 3.35, -4.86, 11.81, 1.02, 0.32, iron);
  f.sign('gates', 13.7, 3.35, -4.68, 5.88, 0.96);
  for (const u of [9.32, 18.08]) {
    box(u, 3.35, -4.69, 2.36, 0.82, 0.08, 0x172326);
    for (let i = 0; i < 3; i++) {
      box(u - 0.74, 3.58 - i * 0.23, -4.63, 0.49, 0.09, 0.03, 0xebbb42, bulbs);
      for (let j = 0; j < 7; j++)
        box(u - 0.26 + j * 0.2, 3.58 - i * 0.23, -4.63, 0.14, 0.075, 0.03, i === 1 ? 0x73dbaf : ivory, bulbs);
    }
  }
  for (const u of ryogoku.gates) {
    box(u, 0.637, -4.14, 0.42, 0.98, 1.69, 0x9fa9a6);
    box(u, 1.14, -4.14, 0.45, 0.12, 1.71, iron);
    box(u, 1.21, -3.6, 0.26, 0.02, 0.3, 0x49e5a1, bulbs);
    box(u, 0.88, -3.28, 0.39, 0.35, 0.065, iron);
    box(u, 0.91, -3.24, 0.19, 0.058, 0.025, 0x63f983, bulbs);
    box(u, 0.5, -3.28, 0.28, 0.04, 0.03, green);
  }
  function hanging(l, name, u, v, w, h) {
    l.box(u, 3.41, v, w + 0.1, h + 0.11, 0.15, iron);
    l.sign(name, u, 3.41, v + 0.085, w, h);
    for (const s of [-1, 1]) l.box(u + w * 0.38 * s, 3.94, v, 0.05, 0.56, 0.052, iron);
  }
  hanging(f, 'jr', 13.61, 2.42, 5.11, 0.87);
  hanging(f, 'directions', 16.88, 10.7, 4.19, 0.64);
  const arcade = f.face(20.56, 0, -PI / 2);
  arcade.box(8.1, 3.16, -0.32, 16.2, 6.32, 0.64, 0xb4afa3);
  arcade.sign('route', 5.77, 2.8, 0.092, 6.45, 2.16);
  for (let i = 0; i < 4; i++) {
    const u = 3.55 + 1.48 * i;
    arcade.box(u, 1, 0.72, 1.39, 1.71, 1.28, 0xbdbab3);
    arcade.box(u, 1.28, 1.39, 1.27, 0.85, 0.1, iron);
    arcade.sign('screen', u, 1.38, 1.461, 0.8, 0.46);
    arcade.box(u, 1.95, 1.39, 1.37, 0.18, 0.13, green);
    arcade.box(u, 0.95, 1.47, 0.58, 0.041, 0.054, 0x79f9b1, bulbs);
    arcade.box(u, 0.67, 1.4, 0.94, 0.13, 0.16, green);
  }
  westPassage();
  function westPassage() {
    // The north face of the same café opens onto the taxi rank. Its west
    // and south windows turn the corner below the railway.
    const { origin, yaw: trackYaw, passage } = Tokyo.stationStreet;
    const track = side(origin.x, origin.z, trackYaw);
    const { middle, east, west, piers, abutments } = passage;
    const charcoal = 0x363437, wood = 0xb58a62, enamel = 0xe4e0d5, claret = 0x762737;
    const cafe = track.face(east, -6.15, -PI / 2);
    const south = track.face(-2.85, 1.8);
    const market = track.face(west, -6.35, PI / 2);
    track.box(-2.85, 2.8, -6.34, 6.7, 5.6, 16.28, 0x979389);
    track.box(-21.925, 2.13, -7.74, 8.65, 4.26, 12.68, 0x76513b);
    track.box(-13.1, 5.55, -6.35, 26.3, 0.47, 16.3, 0x88847b);
    track.box(-11.9, 4.63, -7.52, 11.4, 1.42, 14, 0xb4afa6);
    function display(l, u, w, type) {
      l.box(u, 1.38, 0.055, w + 0.2, 2.45, 0.12, iron);
      l.shop(u, 0.103, w, type);
      const n = Math.round(w / 1.24);
      for (let j = 0; j <= n; j++)
        l.box(u + w * (j / n - 0.5), 1.37, 0.17, 0.065, 2.38, 0.09, iron);
      l.box(u, 2.15, 0.175, w, 0.063, 0.08, iron);
      l.box(u - w / 2 + w / n - 0.125, 1.15, 0.24, 0.04, 0.56, 0.06, ivory);
    }
    for (const [l, u, w] of [[arcade, 12.97, 5.74], [south, 0, 5.79], [cafe, 0, 8.35]]) {
      l.box(u, 3.44, 0.04, w + 0.33, 1.79, 0.15, charcoal);
      for (let j = 0; j < 13; j++) l.box(u, 2.66 + j * 0.133, 0.12, w + 0.33, 0.012, 0.017, iron);
      l.sign('cafe', u, 3.42, 0.143, 4.95, 0.91);
      display(l, u, w, 'coffee');
      l.box(u + w * 0.25, 0.49, 0.21, w * 0.48, 0.59, 0.066, wood);
      for (let i = 0; i < 4; i++) l.box(u + w * 0.25, 0.31 + i * 0.12, 0.244, w * 0.48, 0.012, 0.01, bronze);
      l.box(u + w * 0.25, 0.8, 0.21, w * 0.48, 0.064, 0.13, iron);
      for (const s of [-1, 1]) {
        l.box(u + s * 1.83, 3.89, 0.27, 0.23, 0.12, 0.28, iron);
        l.box(u + s * 1.83, 3.82, 0.27, 0.18, 0.03, 0.22, ivory, bulbs);
      }
    }
    south.face(0, 0.58, -PI / 2).box(0, 2.71, 0, 1.07, 0.095, 5.96, 0x86786b, solid, -0.31);
    south.box(0, 2.49, 1.07, 5.96, 0.16, 0.064, 0x70665d);
    for (const s of [-1, 1]) {
      const end = cafe.face(s * 6.31, 0);
      for (let j = 0; j < 24; j++) end.box(0, 0.23 + j * 0.158, 0.02, 3.89, 0.151, 0.1, wood);
      const blade = end.face(-s * 1.92, 0.69, s * PI / 2);
      blade.box(0, 2.99, 0, 1.32, 0.46, 0.13, charcoal);
      for (const turn of [0, PI]) blade.face(0, 0, turn).sign('cafe', 0, 2.99, 0.076, 1.26, 0.34);
    }

    // NewDays entrance faces the passage. The green band continues over
    // timber cladding and locked service doors on Kokugikan-dori.
    function stripe(l, u, width) {
      l.box(u, 2.98, 0.115, width, 0.62, 0.125, 0x277335);
      for (const y of [2.73, 3.23]) l.box(u, y, 0.183, width, 0.038, 0.016, 0xbddd49);
      l.sign('newDays', u, 2.98, 0.2, 3.17, 0.58);
    }
    for (let j = 0; j < 78; j++) market.box(-4.86 + j * 0.162, 2.03, 0.01, 0.148, 3.81, 0.044, 0x90684c);
    stripe(market, 1.34, 12.54);
    market.box(-3.93, 1.35, 0.083, 1.23, 2.49, 0.1, iron);
    market.box(-3.93, 1.34, 0.15, 1.1, 2.38, 0.063, 0x372a25);
    market.box(-3.57, 1.22, 0.203, 0.13, 0.064, 0.06, enamel);
    display(market, 0, 5.96, 'grocery');
    for (const y of [0.87, 1.03]) market.box(0, y, 0.23, 5.97, 0.091, 0.035, 0x72a73e);
    const back = track.face(-26.25, -7.4, -PI / 2);
    const flank = track.face(-21.925, -1.4);
    for (const [l, w] of [[back, 11.77], [flank, 8.62]]) {
      for (let j = 0; j < 28; j++) l.box(0, 0.21 + j * 0.14, 0.018, w, 0.131, 0.054, 0x805b44);
      l.box(0, 0.23, 0.05, w, 0.23, 0.09, base);
      stripe(l, 0, w);
    }
    for (const u of [-2.12, 1.47]) {
      back.box(u, 1.48, 0.062, 3.55, 2.31, 0.09, 0x594335);
      for (let j = 0; j < 27; j++) back.box(u, 0.39 + j * 0.083, 0.117, 3.37, 0.072, 0.04, 0x80604c);
      back.box(u, 0.44, 0.16, 0.29, 0.055, 0.045, iron);
    }
    back.box(-4.48, 1.31, 0.076, 1.24, 2.41, 0.12, iron);
    back.box(-4.48, 1.31, 0.15, 1.08, 2.31, 0.045, 0x412c24);
    back.box(-4.85, 1.19, 0.19, 0.18, 0.06, 0.08, ivory);
    back.box(-4.48, 2.55, 0.32, 1.43, 0.081, 0.7, base);
    back.box(0, 4.71, -0.8, 10, 1.12, 0.21, iron);
    function condenser(l, u, y, v) {
      l.box(u, y, v, 0.94, 0.76, 0.53, 0xbabcb6);
      l.beam([u, y, v + 0.27], [u, y, v + 0.3], 0.311, 0x4e5553, 14);
      for (let j = -4; j <= 4; j++) l.box(u, y + j * 0.068, v + 0.32, 0.63, 0.018, 0.018, enamel);
    }
    for (const u of [-2.28, -1.22, 2.68]) condenser(back, u, 4.65, -0.4);

    // Irorian Kiraku opens towards the taxis. A red post box and plant
    // screen wrap around its short, closed end.
    const soba = f.face(17.77, 31.92, -PI / 2);
    soba.box(0, 2.1, -1.59, 8.65, 4.2, 3.18, claret);
    soba.box(0, 4.19, -1.6, 8.77, 0.16, 3.33, bronze);
    soba.window(0, 1.52, 0.086, 8.12, 2.53, 8, 0xa3b1ae, iron, true);
    for (let j = 0; j < 8; j++) soba.box(-3.55 + j * 1.015, 0.65, 0.152, 0.96, 0.7, 0.044, 0xd9c5b0);
    soba.box(0, 3.39, 0.065, 8.78, 1.02, 0.29, claret);
    soba.sign('soba', 0, 3.39, 0.22, 5.16, 0.81);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) soba.box(s * (2.71 + i * 0.15), 3.39, 0.22, 0.079, 0.82, 0.042, ivory);
      soba.box(s * 2.53, 1.97, 0.18, 1, 1.54, 0.11, claret);
      soba.sign('noodles', s * 2.53, 1.97, 0.25, 0.85, 1.41);
    }
    soba.sign('fresh', -3.66, 1.74, 0.16, 0.51, 1.98);
    const counter = track.face(west, -15.6, PI / 2);
    display(counter, 0, 2.66, 'dining');
    counter.sign('soba', 0, 3.19, 0.15, 2.99, 0.56);
    for (const u of [-8.2, -7.21]) for (const y of [0.65, 1.44]) condenser(back, u, y, 0.39);
    back.box(-9.38, 0.5, 0.49, 0.21, 0.8, 0.24, iron);
    back.box(-9.38, 1.14, 0.49, 0.68, 0.95, 0.58, 0xbd2b22);
    back.box(-9.38, 1.43, 0.8, 0.5, 0.1, 0.04, iron);
    back.sign('post', -9.38, 1.11, 0.8, 0.28, 0.28);

    // Two portals under the south girder. The centre line of piers
    // continues through the concourse, with clear sight lines on both sides.
    function pier(u, v, avenue) {
      const w = avenue ? 1.18 : 0.86, d = avenue ? 1.42 : 0.9, h = avenue ? 5.58 : 3.93;
      const l = track.face(u, v, avenue ? -PI / 2 : 0);
      l.box(0, h / 2, 0, d, h, w, enamel);
      l.box(0, 0.24, 0, d + 0.06, 0.28, w + 0.06, base);
      for (const y of [1.27, 2.54, h - 1]) l.box(0, y, 0, d + 0.02, 0.027, w + 0.02, 0xa49c8f);
      // A continuous splayed capital, without crossed beams in front.
      const cap = (x, y, z) => l.v3(x * (d / 2 + y * 0.72), h - 1.07 + y * 0.64, z * (w / 2 + 0.016));
      for (const s of [-1, 1]) {
        solid.quad(cap(-s, 0, s), cap(s, 0, s), cap(s, 1, s), cap(-s, 1, s), 0xc9c6b9);
        solid.quad(cap(s, 0, s), cap(s, 0, -s), cap(s, 1, -s), cap(s, 1, s), 0xb6b1a1);
      }
      l.box(0, h - 0.22, 0, d + 1.53, 0.46, w + 0.19, 0xb6b1a1);
      if (avenue) {
        l.box(0, h - 0.48, 0, d + 1.56, 0.11, w + 0.22, 0x756657);
        for (let i = 0; i < 5; i++) {
          const len = [0.37, 0.73, 0.48, 0.22, 0.63][i];
          l.box(-0.51 + i * 0.077, 4.55 - len / 2, w / 2 + 0.01, 0.043, len, 0.02, 0x987558);
        }
      }
    }
    for (const v of abutments) pier(-26.8, v, true);
    for (const v of piers) pier(middle, v, false);
    for (const u of [west, east]) pier(u, piers[2], false);
    track.box(middle, 4.49, -0.76, 12.38, 1.67, 0.68, enamel);
    for (let j = 0; j < 85; j++)
      track.box(west - 0.34 + j * 0.144, 4.5, -0.408, 0.016, 1.64, 0.025, 0x979080);
    track.box(middle, 5.12, -0.32, 12.68, 0.44, 0.41, 0xa7a59b);
    for (const [u, s] of [[west, 1], [east, -1]]) {
      const pipe = u + s * 0.51;
      track.beam([pipe, 0.15, -0.53], [pipe, 3.07, -0.53], 0.065, 0xa7a6a0, 8);
      track.beam([pipe, 3.07, -0.53], [pipe + s * 0.41, 3.62, -0.48], 0.067, 0xa7a6a0, 8);
      for (const y of [0.51, 2.86]) track.box(pipe, y, -0.53, 0.19, 0.052, 0.17, base);
    }
    for (let j = 0; j < 22; j++) track.box(west + 0.51 * j, 3.91, -7.52, 0.019, 0.03, 13.99, base);
    for (const u of [middle - 2.85, middle + 2.85]) {
      for (let j = 0; j < 5; j++) {
        const v = -1.68 - 2.89 * j;
        track.box(u, 3.86, v, 2.64, 0.09, 0.23, base);
        track.box(u, 3.8, v, 2.52, 0.04, 0.14, 0xfff9e4, bulbs);
      }
    }
    hanging(track, 'toJR', -9.03, -9, 4.03, 0.71);
    const lockers = track.face(middle, -3.42, PI / 2);
    lockers.box(0, 1.09, 0, 3.8, 1.91, 0.79, 0xa4a29a);
    for (const s of [1, -1]) {
      const row = lockers.face(0, 0.4 * s, s < 0 ? PI : 0);
      for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
        const u = -1.62 + i * 0.54, y = 0.55 + j * 0.59;
        row.box(u, y, 0, 0.526, 0.574, 0.036, enamel);
        row.box(u - 0.17, y + 0.08, 0.03, 0.065, 0.175, 0.05, iron);
        row.box(u - 0.17, y + 0.12, 0.06, 0.033, 0.038, 0.015, green);
      }
      const machine = track.face(middle, -11.36 + s * 0.59, s * PI / 2);
      machine.box(0, 1.07, 0, 1.16, 1.87, 0.83, enamel);
      machine.sign('drinks', 0, 1.5, 0.425, 1.07, 0.91);
      machine.box(0, 0.44, 0.424, 0.86, 0.25, 0.041, iron);
      machine.box(0.37, 0.83, 0.45, 0.24, 0.31, 0.092, green);
    }
    // Tile seams and a continuous tactile route round the corner to JR.
    track.box(middle, 0.15, -7.11, 11.4, 0.035, 14.78, 0x96948e);
    for (let i = 0; i < 15; i++) track.box(west + i * 0.8, 0.168, -7.11, 0.014, 0.004, 14.78, base);
    for (let i = 0; i < 19; i++) track.box(middle, 0.169, -14.48 + i * 0.8, 11.4, 0.004, 0.014, base);
    for (const d of [-0.1, 0, 0.1]) {
      track.box(-8.83 + d, 0.19, -6.96, 0.09, 0.026, 22.23, 0xe0b246);
      track.box(-18.48, 0.19, 0.45 + d, 19.49, 0.023, 0.09, 0xe0b246);
      track.box(-28.13 + d, 0.19, -8.83, 0.09, 0.023, 18.73, 0xe0b246);
    }

    // The small return meets the tactile strip in front of the taxi rank.
    for (const [u, v] of [[-8.83, 4.15], [-8.83, 0.45], [-28.13, 0.45], [-8.83, -18.02]]) {
      track.box(u, 0.207, v, 0.54, 0.014, 0.54, 0xe0b246);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++)
        track.box(u + i * 0.1, 0.217, v + j * 0.1, 0.046, 0.008, 0.046, 0xffd568);
    }

    // Avenue bicycle enclosure and JR plates over both approaches.
    const fence = track.face(-31.11, -12.54, -PI / 2);
    fence.rail(0, 0, 10, iron);
    for (const v of Tokyo.stationStreet.bikeSlots) {
      for (const s of [-1, 1]) track.box(-29.27, 0.19, v + s * 0.1, 1.13, 0.12, 0.056, iron);
      track.box(-28.57, 0.35, v, 0.09, 0.4, 0.31, base);
    }
    track.box(-30.36, 0.73, -1.78, 0.61, 1.18, 0.54, 0xe49c25);
    track.box(-30.36, 1.32, -1.78, 0.65, 0.06, 0.58, 0xbd7d22);
    back.box(4.21, 5.01, 2.06, 3.29, 0.87, 0.14, iron);
    back.sign('west', 4.21, 5.01, 2.15, 3.17, 0.77);
    for (const u of [2.94, 5.48]) back.box(u, 5.41, 1.25, 0.16, 0.2, 2.27, iron);
    const canopy = f.face(13.73, 17.5, -PI / 2);
    for (const u of [-1.63, 1.63]) canopy.box(u, 5.24, -0.22, 0.089, 1.42, 0.093, iron);
    canopy.box(0, 5.57, -0.07, 4.7, 1.23, 0.12, iron);
    canopy.sign('west', 0, 5.57, 0.01, 4.59, 1.13);
  }
  // Railway parapet, return cables and the platform trusses above the taxi lane.
  arcade.box(18.1, 5.98, -0.88, 36.2, 1.24, 1.81, 0x827b70);
  for (const y of [6.68, 7.09, 7.51]) arcade.box(18.1, y, -0.1, 36.2, 0.088, 0.105, 0xb1bab8);
  for (let j = 0; j < 19; j++) arcade.box(j * 2, 7.04, -0.12, 0.079, 1.1, 0.12, 0xadb1ad);
  arcade.box(18, 5.72, 0.052, 36, 0.37, 0.14, 0x47453b);
  for (let i = 0; i < 36; i++) arcade.box(i + 0.5, 5.71, 0.14, 0.053, 0.56, 0.21, iron);
  for (let j = 0; j < 14; j++) {
    const v = 5.8 - j * 4.2;
    beam([25.3, 10.94, v], [25.3, 11.84, v + 2.1], 0.082, iron);
    beam([25.3, 11.84, v + 2.1], [25.3, 10.94, v + 4.2], 0.082, iron);
  }
  box(25.3, 10.94, -19.4, 0.18, 0.18, 58.8, iron);
  box(23.04, 11.96, -19.4, 0.14, 0.34, 58.8, 0x304e5a);
  // Keep the service road open between the rank and the parking bays.
  box(-5.9, 0.137, 27.25, 38.6, 0.028, 42.1, 0x585b5e);
  box(-3.34, 0.16, 3.16, 34.2, 0.046, 6.31, 0xa6a39b);
  box(17.34, 0.16, 18.17, 7.17, 0.046, 36.3, 0xaaa8a2);
  box(13.59, 0.14, 21.27, 0.4, 0.072, 29.96, 0xb6b4ac);
  for (let i = 0; i < 30; i++) {
    box(13.59, 0.177, 6.34 + i, 0.38, 0.006, 0.02, base);
    box(17.34, 0.184, 6.34 + i, 7.15, 0.004, 0.019, 0x908d85);
  }
  for (let i = 0; i < 6; i++) box(-3.34, 0.184, 0.34 + i, 34.2, 0.004, 0.019, 0x908d85);
  for (let i = 0; i <= 34; i++) box(-20.42 + i, 0.184, 3.16, 0.019, 0.004, 6.31, 0x908d85);
  box(13.74, 0.146, -2.55, 11.76, 0.07, 5.27, 0x85817a);
  for (const d of [-0.1, 0, 0.1]) {
    box(-1.65, 0.193, 3.61 + d, 37.4, 0.023, 0.09, 0xe0b246);
    box(17.02 + d, 0.193, 19.94, 0.09, 0.023, 32.65, 0xe0b246);
    box(13.375 + d, 0.194, -0.26, 0.09, 0.024, 7.76, 0xe0b246);
  }
  for (const u of ryogoku.posts) beam([u, 0.17, 5.81], [u, 0.99, 5.81], 0.095, iron, 8);
  for (const v of ryogoku.rails) {
    for (const s of [-1, 1]) {
      const z = v + 1.19 * s;
      beam([7.5, 0.145, z], [7.5, 0.74, z], 0.044, ivory);
      beam([7.5, 0.42, z], [7.5, 0.64, z], 0.048, 0xba3629);
    }
    beam([7.5, 0.74, v - 1.19], [7.5, 0.74, v + 1.19], 0.044, ivory);
    beam([7.5, 0.74, v - 0.56], [7.5, 0.74, v + 0.56], 0.048, 0xba3629);
  }
  for (const [u, n] of [
    [-20.05, 6],
    [2.05, 2],
  ]) {
    for (let i = 0; i <= n; i++) box(u + i * 2.7, 0.169, 19.22, 0.092, 0.018, 14.78, 0xe2e2db);
    for (const v of [11.87, 19.22, 26.57]) box(u + n * 1.35, 0.169, v, n * 2.7, 0.018, 0.093, 0xe2e2db);
    for (let i = 0; i < n; i++)
      for (const v of [18.28, 20.16])
        for (const s of [-1, 1]) box(u + i * 2.7 + 1.35 + s * 0.71, 0.232, v, 0.56, 0.16, 0.27, 0x7792a5);
  }
  finish(clock);
};
