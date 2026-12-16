// Asakusa. Each part has its own draw distance, with one sign sheet shared
// by the lanterns, the precinct and all the stalls along the approach.
Tokyo.sensoji = ({ site, label, light }) => {
  const { PI, sin, cos, asakusa } = Tokyo;
  const { origin, yaw, point, gates, blocks, fence, pavilions, lodges } = asakusa;
  const red = 0xc22f22,
    lacquer = 0x92231b,
    oxblood = 0x601d1a,
    dark = 0x211b1b,
    white = 0xfff1d5,
    brass = 0xeab353,
    jade = 0x337865,
    bronze = 0x295354,
    stone = 0xaca7a0,
    slate = 0x4c5158,
    wood = 0x624134,
    ink = '#181616',
    rice = '#fff4dc';
  const sides = [-1, 1];
  const brush = '"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif';
  let solid, bulbs, finish, rng, f;
  function start(name, u, v, range) {
    const p = point(u, v);
    const kit = site(name, p.x, p.z, range, light.snowpack.groundDetails);
    ({ solid, bulbs, finish, rng } = kit);
    f = kit.side(origin.x, origin.z, yaw);
  }
  function board(id, text, w, h, bg, color = ink, vertical = false) {
    label(id, w, h, bg, (c, t) => {
      const size = vertical ? Math.min(w * 0.86, (h * 0.89) / text.length) : Math.min(h * 0.8, w / text.length);
      const font = '900 ' + size + 'px ' + brush;
      if (vertical)
        [...text].forEach((a, i) => t(a, w / 2, h / 2 + (i - (text.length - 1) / 2) * size, font, color));
      else t(text, w / 2, h * 0.53, font, color, w * 0.94);
    });
  }
  for (const [id, text] of [
    ['thunder', '雷門'],
    ['wind', '風雷神門'],
    ['boat', '小舟町'],
    ['bridge', '志ん橋'],
    ['crest', ''],
  ]) {
    label(id, 360, 432, text ? '#e01b10' : '#151315', (c, t, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#300000ad');
      g.addColorStop(0.33, '#ff602200');
      g.addColorStop(0.64, '#ff602200');
      g.addColorStop(1, '#24000099');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.lineJoin = 'round';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (text) {
        const step = 385 / text.length;
        for (const [i, ch] of [...text].entries()) {
          c.save();
          c.translate(180, 23 + step * (i + 0.54));
          c.scale(1, step / 214);
          c.font = '900 213px ' + brush;
          for (const [color, size] of [
            [rice, 21],
            [ink, 10],
          ]) {
            c.lineWidth = size;
            c.strokeStyle = color;
            c.strokeText(ch, 0, 0);
          }
          c.fillStyle = ink;
          c.fillText(ch, 0, 0);
          c.restore();
        }
        for (const x of [20, 340]) {
          c.fillStyle = rice;
          c.fillRect(x - 12, 128, 24, 176);
          [...'浅草寺雷門'].forEach((a, i) => t(a, x, 150 + i * 33, 'bold 22px serif', ink));
        }
      } else {
        c.translate(w / 2, h / 2);
        c.scale(0.79, 1);
        c.strokeStyle = '#edb95f';
        c.lineWidth = 7;
        c.beginPath();
        c.arc(0, 0, 165, 0, 2 * PI);
        c.stroke();
        for (let i = 0; i < 8; i++) {
          c.rotate(PI / 4);
          c.fillStyle = '#edad41';
          c.beginPath();
          c.ellipse(0, 91, 28, 59, 0, 0, 2 * PI);
          c.fill();
          c.fillStyle = ink;
          c.fillRect(-3, 56, 6, 68);
        }
        c.fillStyle = '#ffcf6e';
        c.beginPath();
        c.arc(0, 0, 32, 0, PI * 2);
        c.fill();
      }
      for (let i = 0; i < h; i += 6) {
        c.fillStyle = '#13080559';
        c.fillRect(0, i, w, 1.6);
        c.fillStyle = '#ffffdc34';
        c.fillRect(0, i + 2, w, 1);
      }
    });
  }
  board('kinryu', '山 龍 金', 300, 95, '#183832', '#ffd679');
  board('temple', '浅草寺', 105, 264, '#173732', '#ffcf71', true);
  board('sutra', '南無観世音菩薩', 68, 320, '#45241c', '#ffdb98', true);
  board('hall', '金龍山浅草寺', 68, 320, '#45241c', '#ffdb98', true);
  board('denbo', '伝 法 院 通', 368, 74, '#513928', rice);
  board('omikuji', 'み く じ', 256, 62, rice);
  board('amulets', 'お札お守', 256, 62, rice);
  board('notice', '浅草寺からのお知らせ', 62, 300, rice, ink, true);
  label('bulletin', 340, 156, '#eee8d3', (c, t) => {
    c.fillStyle = '#8f2622';
    c.fillRect(18, 126, 16, 16);
    for (const [i, line] of [
      '金龍山　浅草寺',
      '境内のご案内',
      '雷門より仲見世を通り',
      '宝蔵門をくぐると',
      '正面に本堂がございます',
      '左手には五重塔',
      '参道をゆずりあい',
      'お静かにお参りください',
    ].entries())
      [...line].forEach((a, j) =>
        t(a, 312 - i * 36, 18 + j * 12, i ? '11px ' + brush : 'bold 17px ' + brush, ink),
      );
  });
  label('guide', 284, 230, rice, (c, t) => {
    t('浅草寺　境内案内図', 142, 21, 'bold 20px ' + brush, ink);
    c.fillStyle = '#bbc588';
    c.fillRect(11, 39, 262, 176);
    c.fillStyle = rice;
    c.fillRect(128, 38, 28, 177);
    c.fillRect(10, 117, 262, 14);
    for (const [x, y, w, name] of [
      [142, 57, 75, '本堂'],
      [142, 120, 55, '宝蔵門'],
      [142, 199, 38, '雷門'],
      [56, 98, 36, '五重塔'],
    ]) {
      c.fillStyle = '#b63823';
      c.fillRect(x - w / 2, y - 9, w, 19);
      c.fillStyle = '#43433c';
      c.fillRect(x - w / 2 - 4, y - 12, w + 8, 6);
      t(name, x, y + 2, 'bold 12px ' + brush, rice);
    }
    for (const x of [113, 162])
      for (let y = 136; y < 185; y += 11) {
        c.fillStyle = '#427c65';
        c.fillRect(x, y, 11, 9);
      }
  });
  // Map calligraphy continuously over the rounded shoulders of both halves.
  function lantern(l, y, r, h, id, back = id) {
    for (const s of sides) {
      const a = l.face(0, 0, s < 0 ? PI : 0);
      const slice = (i, j) => {
        const t = j / 16,
          angle = (i / 24 - 0.5) * PI;
        const width = r * (0.54 + 0.46 * Math.pow(Math.max(0, sin(PI * t)), 0.42));
        return [width * sin(angle), y + h * (t - 0.5), width * cos(angle)];
      };
      for (let j = 0; j < 16; j++)
        a.strip(
          s > 0 ? id : back,
          Array.from({ length: 25 }, (_, i) => [slice(i, j), slice(i, j + 1)]),
          j / 16,
          (j + 1) / 16,
        );
      const end = y + s * h * 0.5;
      l.beam([0, end, 0], [0, end + s * 0.28, 0], r * 0.55, brass, 24, 0.88);
      l.beam([0, end + s * 0.26, 0], [0, end + s * 0.34, 0], r * 0.56, dark, 24);
      l.beam([0, end + s * 0.34, 0], [0, end + s * 0.4, 0], r * 0.4, brass, 20);
    }
    l.beam([0, y + h / 2 + 0.4, 0], [0, y + h / 2 + 1.3, 0], 0.09, dark);
  }
  function quad(l, a, b, c, d, color) {
    solid.quad(l.v3(...a), l.v3(...b), l.v3(...c), l.v3(...d), color);
  }
  // Four roof planes sharing the same hip curve. The ridge shortens as
  // the pitch increases, while the last tiles lift at all four corners.
  function roof(l, y, w, d, rise, hip, up, color = slate, detail = true) {
    const a = w / 2,
      b = d / 2,
      ridge = a - hip;
    for (const s of sides)
      for (const end of [false, true]) {
        const side = l.face(0, 0, (s === 1 ? 0 : PI) + (end ? PI / 2 : 0));
        const half = end ? b : a,
          run = end ? hip : b;
        const width = (t) => (end ? b * (1 - t) : a - hip * t);
        const p = (x, t, dy = 0, inset = 0) => [
          x * width(t),
          y + dy + rise * (0.49 * t + 0.51 * t * t) + up * Math.pow(x, 6) * (1 - 0.82 * t),
          (end ? a : b) - run * t - inset,
        ];
        const n = Math.ceil(half * (detail ? 5.2 : 2.5)),
          rows = detail ? 6 : 3;
        for (let i = 0; i < n; i++) {
          const x = (2 * i) / n - 1,
            next = (2 * (i + 1)) / n - 1;
          for (let j = 0; j < rows; j++) {
            const t = j / rows,
              k = (j + 1) / rows;
            quad(side, p(x, t), p(next, t), p(next, k), p(x, k), color);
            // A narrow rounded pan seam catches the light across the tiles.
            const m = (next + x) / 2,
              r = 0.24 / n;
            quad(
              side,
              p(m - r, t),
              p(m, t, 0.067),
              p(m, k, 0.067),
              p(m - r, k),
              color === slate ? 0x808185 : 0x6b9a8e,
            );
            quad(
              side,
              p(m, t, 0.067),
              p(m + r, t),
              p(m + r, k),
              p(m, k, 0.067),
              color === slate ? 0x30373e : bronze,
            );
          }
          for (const [lo, hi, tint] of [
            [-0.18, 0, color],
            [-0.25, -0.18, white],
            [-0.46, -0.25, lacquer],
          ]) {
            quad(side, p(x, 0, lo), p(next, 0, lo), p(next, 0, hi), p(x, 0, hi), tint);
          }
          quad(
            side,
            p(x, 0, -0.46),
            p(x, 0, -0.79, run * 0.58),
            p(next, 0, -0.79, run * 0.58),
            p(next, 0, -0.46),
            oxblood,
          );
          if (detail) {
            const m = (x + next) / 2;
            const [u, h, v] = p(m, 0, -0.47);
            side.beam([u, h, v - 0.1], [u, h - 0.49, v - run * 0.55], 0.105, red, 4);
            side.box(u, h - 0.035, v - 0.07, 0.124, 0.158, 0.16, white);
            side.beam([u, y + up * m ** 6, v - 0.01], [u, y + up * m ** 6, v + 0.05], 0.092, 0x797b79, 8);
          }
        }
        if (!end)
          for (const sign of sides) {
            for (let j = 0; j < 6; j++)
              side.beam(p(sign, j / 6, 0.07), p(sign, (j + 1) / 6, 0.07), 0.15, color, 8);
            side.beam(p(sign, 0, 0.03), [sign * (a + 0.21), y + up + 0.32, b + 0.26], 0.17, slate, 8, 0.65);
          }
      }
    if (ridge > 0.01) {
      l.box(0, y + rise + 0.1, 0, ridge * 2, 0.3, 0.36, color);
      for (const s of sides)
        l.beam(
          [s * (ridge - 0.4), y + rise + 0.16, 0],
          [s * (ridge + 0.16), y + rise + 0.46, 0],
          0.23,
          color,
          8,
          0.6,
        );
    }
  }
  function pillar(l, x, v, y, h, r) {
    const rod = (a, b, scale, col) => l.beam([x, y + a, v], [x, y + b, v], scale * r, col, 16);
    rod(0, 0.17, 1.29, stone);
    rod(0.17, 0.72, 1.08, dark);
    rod(0.72, 0.77, 1.09, brass);
    rod(0.77, h, 1, red);
    rod(h - 0.58, h - 0.45, 1.1, brass);
    for (let i = 0; i < 3; i++) {
      const w = r * (2.7 + i * 1.24),
        top = y + h - 0.32 + i * 0.23;
      l.box(x, top, v, w, 0.22, 1.08, i === 1 ? oxblood : lacquer);
      l.box(x, top + 0.08, v, 0.82, 0.24, w, red);
      for (const s of sides) l.box(x + s * (w / 2 - 0.16), top, v + 0.55, 0.175, 0.18, 0.06, white);
    }
  }
  function railing(l, width, y) {
    for (const h of [0.19, 0.68, 0.96]) l.box(0, y + h, 0, width, 0.13, 0.15, red);
    const n = Math.ceil(width / 1.32);
    for (let i = 0; i <= n; i++) {
      const x = width * (i / n - 0.5);
      l.box(x, y + 0.58, 0, 0.15, 1.16, 0.17, lacquer);
      l.box(x, y + 1.17, 0, 0.16, 0.06, 0.18, brass);
    }
  }
  function guardian(l, s) {
    // Bronze figures within the recessed side bays.
    const c = 0x774235,
      gold = 0xc98e46;
    l.box(0, 1.32, 0, 2.7, 0.45, 1.45, oxblood);
    for (const k of sides) {
      l.beam([k * 0.58, 1.49, 0], [k * 0.33, 2.8, 0], 0.2, c, 8, 1.42);
      l.beam([k * 0.43, 3.74, 0], [k * 0.94, 3.22, 0.14], 0.23, c, 8, 0.89);
      l.beam([k * 0.94, 3.22, 0.14], [k * 0.73, k === s ? 4.16 : 2.77, 0.51], 0.18, c, 8, 0.74);
    }
    l.beam([0, 2.15, 0], [0, 3, 0], 0.79, 0x396c62, 10, 0.5);
    l.beam([0, 2.95, 0], [0, 3.79, 0], 0.4, c, 10, 1.62);
    l.beam([0, 2.86, 0], [0, 3.02, 0], 0.47, gold, 10);
    l.beam([0, 3.76, 0], [0, 4.46, 0], 0.3, c, 10, 1.2);
    l.beam([0, 4.44, 0], [0, 4.86, 0], 0.46, dark, 10, 0.34);
    for (const k of sides) l.box(k * 0.14, 4.19, 0.334, 0.12, 0.045, 0.05, gold);
    for (let i = -10; i <= 10; i++) l.box(i * 0.183, 0.92, 0.97, 0.098, 1.56, 0.11, jade);
    for (const h of [0.27, 1.36, 5.14]) l.box(0, h, 0.97, 4.16, 0.24, 0.22, red);
    for (let i = -12; i <= 12; i++) l.box(i * 0.16, 3.25, 0.92, 0.016, 3.83, 0.016, dark);
  }
  for (const { v, span, depth, bays, top } of gates) {
    const large = bays === 5,
      w = span * bays;
    start(large ? 'Hōzōmon' : 'Kaminarimon', 0, v, 555);
    const g = f.face(0, v);
    for (let i = 0; i <= bays; i++)
      for (const z of [-depth, 0, depth]) pillar(g, (i - bays / 2) * span, z, 0.14, top - 1.13, 0.43);
    g.box(0, top - 0.65, 0, w + 1.6, 0.52, depth * 2 + 1.92, oxblood);
    for (const s of sides) {
      const x = (s * (bays - 1) * span) / 2;
      g.box(x, 3.2, 0, span - 0.35, 6.13, 0.45, 0x301e19);
      g.box((s * w) / 2, 3.22, 0, 0.3, 6.3, depth * 2, lacquer);
      for (const k of sides) guardian(g.face(x, k * (depth - 1.02), k < 0 ? PI : 0), s);
      const face = g.face(0, s * depth, s === 1 ? 0 : PI);
      face.box(0, top - 1.38, 0, w, 1.96, 0.47, white);
      for (const h of [top - 2.34, top - 1.64, top - 0.98, top - 0.57])
        face.box(0, h, 0.31, w + 0.49, 0.21, 0.4, red);
      for (let i = 0; i <= bays * 2; i++)
        face.box(((i - bays) * span) / 2, top - 1.43, 0.28, 0.26, 1.8, 0.32, lacquer);
      for (let i = 0; i <= bays; i++) {
        const x = (i - bays / 2) * span;
        for (let j = 0; j < 3; j++) {
          face.box(x, top - 1.76 + j * 0.32, 0.58, 1 + j * 0.55, 0.25, 0.57, red);
          face.box(x, top - 1.71 + j * 0.32, 0.88, 0.23, 0.17, 0.08, j === 0 ? brass : white);
        }
        face.box(x, 5.28, 0.435, 0.24, 0.38, 0.04, white);
      }
      if (large) {
        const upper = g.face(0, s * 4, s === 1 ? 0 : PI);
        railing(upper.face(0, 0.99), 24, 11.26);
        upper.box(0, 13.23, 0, 22, 3.94, 0.2, white);
        for (const h of [11.38, 12.33, 13.55, 14.21, 14.81]) upper.box(0, h, 0.18, 23, 0.25, 0.37, red);
        for (let i = -4; i <= 4; i++) upper.box(i * 2.65, 13.36, 0.24, 0.31, 3.58, 0.31, lacquer);
        upper.box(0, 13.28, 0.68, 1.31, 2.6, 0.18, brass);
        upper.sign('temple', 0, 13.28, 0.78, 1.16, 2.48);
      } else {
        face.box(0, 6.22, 0.71, 2.7, 0.93, 0.19, brass);
        face.sign('kinryu', 0, 6.22, 0.82, 2.57, 0.81);
      }
    }
    if (large) {
      roof(g, 9.2, 32.6, 18, 3.5, 5, 0.86);
      g.box(0, 13.05, 0, 21.9, 4.1, 7.97, lacquer);
      g.box(0, 11.24, 0, 24.4, 0.32, 10.3, red);
      g.box(0, 14.76, 0, 24, 0.58, 10, oxblood);
      roof(g, 15.4, 30.5, 16.9, 5.1, 4.3, 1.08);
      lantern(g.face(0, 2), 4.78, 1.62, 4.18, 'boat');
      for (const s of sides) lantern(g.face(s * span, 1.92), 4.92, 1.33, 2.98, 'crest');
    } else {
      roof(g, 7.65, 18.1, 11.6, 4.15, 3.4, 0.84);
      lantern(g, 4.09, 1.62, 3.32, 'thunder', 'wind');
      g.tree(-10.3, 5.6, 1.44);
    }
    finish();
  }
  // The tiled approach widens into the two courts. Stagger the joints of
  // alternating courses and keep the pale granite band on the temple axis.
  start('Sensō-ji', 0, -365, 562);
  function paving(width, start, end, size, colors) {
    const n = Math.round(width / size);
    for (let i = 0; i < n; i++) {
      const x = ((i - n / 2) * width) / n;
      let v = start;
      while (v > end) {
        const next = Math.max(end, v - (v === start && i % 2 ? 1 : 2) * size);
        const y = 0.166;
        quad(
          f,
          [x, y, v],
          [x + width / n - 0.011, y, v],
          [x + width / n - 0.011, y, next + 0.015],
          [x, y, next + 0.015],
          colors[Math.floor(rng() * colors.length)],
        );
        v = next;
      }
    }
  }
  const granite = [0xbbb8b2, 0xc2bfbb, 0xb3b1ad, 0xb9b8b5, 0xc2bdb8];
  f.box(0, 0.148, -326, 79, 0.026, 112, 0x989592);
  paving(10, -270, -371, 0.64, granite);
  const hall = f.face(0, -402);
  hall.box(0, 1.58, 0, 40.94, 2.91, 41.8, stone);
  hall.box(0, 2.78, 0, 41.6, 0.4, 42.12, red);
  hall.box(0, 2.99, 0, 41.75, 0.095, 42.35, white);
  hall.box(0, 7.38, 0, 35.8, 8.68, 26, oxblood);
  hall.box(0, 11.38, -2.8, 35.8, 3.36, 32, white);
  for (const s of sides) {
    const edge = hall.face(s * 20.28, 0, (s * PI) / 2);
    railing(edge, 41.5, 3.05);
    railing(hall.face(s * 15.55, 20.65), 10.1, 3.05);
    for (const b of [edge, hall.face(0, s * 20.62, s === 1 ? 0 : PI)]) {
      for (let i = -4; i <= 4; i++) {
        const x = i * 4.44;
        b.box(x, 1.4, 0.32, 4.26, 2.21, 0.2, dark);
        for (let k = -6; k <= 6; k++) b.box(x + k * 0.29, 1.49, 0.44, 0.18, 1.89, 0.15, 0x535553);
        b.box(x - 2.2, 1.52, 0.43, 0.32, 2.83, 0.34, red);
        if (b === edge || s < 0 || Math.abs(x) > 10) pillar(b, x, -2.04, 3.05, 9.75, 0.4);
        if (b === edge) {
          b.box(x, 6.19, -2.38, 4.58, 6.29, 0.36, lacquer);
          b.box(x, 6.29, -2.17, 3.32, 5.7, 0.12, 0x282026);
          b.box(x, 6.29, -2.05, 0.1, 5.7, 0.18, brass);
        }
      }
      if (b === edge) {
        for (let j = -4; j <= 4; j++)
          for (const sign of sides) {
            for (const y of [4.17, 8.58])
              b.box(j * 4.44 + sign * 1.39, y, -2.08, 0.42, 0.42, 0.09, brass, solid, PI / 4);
            b.box(j * 4.44 + sign * 0.21, 6.23, -2.06, 0.12, 0.4, 0.1, brass);
          }
      }
      for (const h of [9.57, 10.7, 11.69, 12.33]) b.box(0, h, -1.87, 36.9, 0.32, 0.49, red);
      b.box(0, 10.99, -2.33, 35.7, 3.17, 0.25, white);
    }
    // Side gables break the upper roof slope, with gold edging on the bargeboards.
    const gable = hall.face(s * 20.25, 0, (s * PI) / 2);
    quad(gable, [-10, 14.4, 0], [10, 14.4, 0], [0.04, 24, 0], [-0.04, 24, 0], lacquer);
    for (const k of sides) {
      for (let j = 0; j < 5; j++) {
        const p = (i, d) => [k * i * 2, 24.5 - 2.46 * i + 0.082 * i * i, d];
        gable.beam(p(j, 0.21), p(j + 1, 0.21), 0.36, slate, 8);
        gable.beam(p(j, 0.48), p(j + 1, 0.48), 0.11, white, 8);
        quad(gable, p(j, 0.21), p(j + 1, 0.21), p(j + 1, -4.2), p(j, -4.2), slate);
      }
      gable.beam([0, 23.12, 0.2], [k * 5.35, 17.34, 0.2], 0.15, brass);
    }
    gable.box(0, 21.62, 0.31, 1.16, 1.16, 0.25, brass, solid, PI / 4);
    for (const x of [3.5, 10.4]) pillar(hall, s * x, 20.5, 0.94, 10.1, 0.46);
    const x = s * 3.5;
    hall.box(x, 6.88, 21.04, 0.74, 6.26, 0.11, brass);
    hall.sign(s > 0 ? 'sutra' : 'hall', x, 6.88, 21.11, 0.67, 6.15);
    f.beam([s * 10.42, 1.84, -376], [s * 10.42, 3.94, -381.2], 0.14, red);
    for (const h of [0, 0.8]) f.beam([s * 5.45, 1.02 + h, -376], [s * 5.45, 3.09 + h, -381.2], 0.045, dark);
    for (let i = 0; i < 5; i++) {
      const z = -376 - i * 1.3,
        y = 1 + i * 0.52;
      f.beam([s * 5.45, y, z], [s * 5.45, y + 0.86, z], 0.039, dark);
      f.box(s * 10.42, y + 0.38, z, 0.19, 0.94, 0.22, lacquer);
    }
    f.box(s * 13.75, 1.54, -378.6, 6.5, 2.78, 5.2, lacquer);
    f.box(s * 13.75, 2.99, -378.6, 6.5, 0.1, 5.2, white);
    for (let i = -4; i <= 4; i++) {
      const x = s * 13.75 + i * 0.66;
      f.box(x, 1.95, -375.96, 0.57, 1.7, 0.13, dark);
      for (let j = -1; j <= 1; j++) f.box(x + j * 0.16, 1.95, -375.87, 0.067, 1.49, 0.08, bronze);
    }
    railing(f.face(s * 13.75, -376.15), 6.5, 3.04);
    railing(f.face(s * 16.92, -378.6, (s * PI) / 2), 5.2, 3.04);
    for (const z of [-373.15, -375.84]) f.box(s * 16.82, 1.38, z, 0.084, 0.91, 0.085, dark);
    f.beam([s * 16.82, 1.8, -375.92], [s * 16.82, 1.8, -373], 0.055, dark);
    // Patinated votive lanterns and the two announcement boards.
    const post = f.face(s * 14, -369.8);
    post.box(0, 0.45, 0, 2, 0.62, 2, stone);
    post.box(0, 1.42, 0, 1.35, 1.43, 1.35, bronze);
    post.box(0, 2.64, 0, 0.84, 1.17, 0.84, brass, bulbs);
    for (let j = -2; j <= 2; j++) post.box(j * 0.19, 2.67, 0.47, 0.06, 1.15, 0.08, bronze);
    post.beam([0, 3.17, 0], [0, 3.69, 0], 1.32, bronze, 4, 0.28);
    post.beam([0, 3.69, 0], [0, 3.98, 0], 0.19, brass, 8, 0.15);
    const sign = f.face(s * 18, -372);
    for (const j of sides) sign.box(j * 0.94, 1.87, 0, 0.18, 3.56, 0.25, lacquer);
    sign.box(0, 2.22, 0, 2.15, 2.55, 0.23, wood);
    sign.sign('notice', 0, 2.22, 0.13, 0.49, 2.3);
    for (const j of sides) sign.sign(j > 0 ? 'sutra' : 'hall', j * 0.61, 2.22, 0.13, 0.45, 2.27);
    sign.box(0, 3.62, 0, 2.52, 0.19, 0.82, slate);
  }
  railing(hall.face(0, -20.78), 41, 3.04);
  for (let i = 0; i < 5; i++) f.box(0, 0.205 + i * 0.08, -371.2 - i * 0.4, 34, 0.23 + i * 0.16, 0.4, stone);
  f.box(0, 0.55, -374.5, 34, 0.82, 3, 0xbab4a8);
  for (let i = 0; i < 13; i++) {
    const z = -376.2 - i * 0.4;
    f.box(0, 0.61 + i * 0.08, z, 21, 1.02 + i * 0.16, 0.4, stone);
    f.box(0, 1.1 + i * 0.16, z + 0.206, 21, 0.038, 0.04, 0xd7d3c8);
  }
  hall.box(0, 6.29, 13.05, 33.7, 6.53, 0.21, 0x231913);
  for (let i = -4; i <= 4; i++) {
    const x = i * 3.54;
    hall.box(x, 6.63, 13.6, 0.47, 6.92, 0.68, red);
    for (const y of [3.5, 8.87]) hall.box(x, y, 13.96, 0.46, 0.18, 0.075, brass);
    for (const s of sides) {
      hall.box(x + s, 7.3, 14, 0.36, 0.79, 0.39, 0xffbb4f, bulbs);
      for (const y of [6.89, 7.7]) hall.box(x + s, y, 14, 0.51, 0.1, 0.52, dark);
    }
    for (let j = 0; j < 8; j++) hall.box(x + j * 0.355 - 1.35, 5.5, 13.26, 0.075, 4.88, 0.1, wood);
  }
  hall.box(0, 3.58, 15.6, 4.4, 1.1, 1, red);
  hall.box(0, 4.18, 15.6, 4.6, 0.18, 1.18, dark);
  hall.sign('kinryu', 0, 3.6, 16.12, 2.35, 0.77);
  hall.box(0, 12.51, 0, 40.1, 1.09, 40, oxblood);
  roof(hall, 13.43, 50.6, 49.4, 13.65, 7.4, 1.75);
  const porch = hall.face(0, 20.18);
  porch.box(0, 10.78, 0, 23, 0.89, 8.45, oxblood);
  porch.box(0, 10.15, 0.61, 22.1, 0.49, 0.69, red);
  roof(porch, 11.78, 25.2, 13.85, 3.62, 3.25, 0.76);
  lantern(hall.face(0, 19), 7.95, 1.63, 4.03, 'bridge');
  finish();

  start('Gojūnotō', -58, -327, 600);
  const tower = f.face(-58, -327);
  tower.box(0, 3.02, 2, 41, 5.8, 53, white);
  // Recess the west wing behind the pagoda.
  const west = tower.face(-30, -12);
  west.box(0, 6.32, 0, 38, 12.4, 27, white);
  roof(west, 12.83, 41, 30, 4, 8, 0.8, slate, false);
  for (const s of sides)
    for (const end of [true, false]) {
      const wall = end ? tower.face(0, 2 + s * 26.45, s > 0 ? 0 : PI) : tower.face(s * 20.5, 2, (s * PI) / 2);
      const w = end ? 41 : 53;
      wall.box(0, 2.4, 0, w, 4.6, 0.26, lacquer);
      wall.box(0, 2.72, 0.15, w, 1.58, 0.18, dark);
      for (let x = -w / 2; x <= w / 2; x += 1.2) wall.box(x, 2.71, 0.31, 0.1, 1.6, 0.19, wood);
      for (let x = -w / 2; x <= w / 2; x += 4.1) wall.box(x, 2.53, 0.3, 0.29, 4.67, 0.37, red);
      roof(wall.face(0, -1.79), 5.08, w + 2, 6.93, 2.24, 3.31, 0.39, slate, false);
    }
  tower.box(0, 6.76, 0, 20, 1.9, 20, stone);
  for (let i = 0; i < 5; i++) {
    const y = 7.74 + i * 6.11,
      w = 10.8 - i * 0.68;
    tower.box(0, y + 2.19, 0, w, 4.45, w, white);
    tower.box(0, y + 0.14, 0, w + 2.98, 0.38, w + 2.98, lacquer);
    tower.box(0, y + 3.48, 0, w + 3.26, 0.48, w + 3.26, oxblood);
    for (let j = 0; j < 4; j++) {
      const face = tower.face(0, 0, (j * PI) / 2).face(0, w / 2);
      railing(face.face(0, 1.32), w + 2.64, y + 0.34);
      for (const h of [1, 2.54, 3.15]) face.box(0, y + h, 0, w + 0.61, 0.27, 0.37, red);
      for (let k = -2; k <= 2; k++) {
        face.box((w * k) / 4, y + 1.96, 0, 0.33, 3.62, 0.31, red);
        face.box((w * k) / 4, y + 3.16, 0.29, 0.82, 0.43, 0.31, lacquer);
      }
      face.box(0, y + 1.55, 0.08, w * 0.4, 2.35, 0.28, dark);
      for (let k = -4; k <= 4; k++) face.box(k * w * 0.046, y + 1.55, 0.26, 0.06, 2.29, 0.1, red);
    }
    const size = w + 8.72;
    roof(tower, y + 4.25, size, size, i === 4 ? 4.02 : 3.15, size / 2, 1.42, slate, false);
  }
  tower.beam([0, 40, 0], [0, 53, 0], 0.38, brass, 10, 0.28);
  tower.beam([0, 40, 0], [0, 42, 0], 1.28, brass, 12, 0.38);
  for (let i = 0; i < 9; i++) {
    const y = 42 + i * 0.85;
    tower.beam([0, y, 0], [0, y + 0.28, 0], 1.26 - 0.065 * i, brass, 16, 0.86);
  }
  tower.beam([0, 50, 0], [0, 51.91, 0], 0.71, brass, 8, 0.04);
  finish();
  start('Sensō-ji courtyard', 0, -347, 384);
  for (const [u, v, w, d] of lodges) {
    const lodge = f.face(u, v);
    lodge.box(0, 1.91, 0, w, 3.61, d, white);
    for (let i = 0; i < 4; i++) {
      const edge = lodge.face(0, 0, (i * PI) / 2).face(0, i % 2 ? w / 2 : d / 2);
      const length = i % 2 ? d : w;
      edge.box(0, 1.64, 0, length, 3.01, 0.28, lacquer);
      edge.box(0, 1.86, 0.16, length - 0.6, 1.74, 0.13, dark);
      for (let x = 0.5; x < length - 0.5; x += 0.21) edge.box(x - length / 2, 1.86, 0.24, 0.075, 1.74, 0.12, wood);
      for (let x = 0.1; x < length; x += 3.7) edge.box(x - length / 2, 2, 0.32, 0.24, 3.84, 0.29, red);
    }
    roof(lodge, 4.22, w + 1.65, d + 1.9, 2.62, 4.7, 0.45, slate, false);
  }
  for (const { s, v, open } of pavilions) {
    const wing = f.face(s * 10, v, (-s * PI) / 2);
    roof(wing, 4.13, 16.4, 10.6, 2.23, 4.05, 0.51, 0x548779, false);
    wing.box(0, 3.58, 0, 14.6, 0.41, 8.7, lacquer);
    for (const k of sides) {
      for (let i = -2; i <= 2; i++) {
        if (!open || Math.abs(i) === 2) pillar(wing, i * 2.85, k * 4, 0.16, 3.46, 0.19);
      }
      wing.box(0, 3.02, k * 4, 14.35, 0.35, 0.36, red);
    }
    if (open) {
      wing.box(0, 0.68, 0, 3, 1.06, 3.8, stone);
      wing.box(0, 1.25, 0, 2.84, 0.08, 3.61, bronze);
      for (let i = -2; i <= 2; i++) wing.beam([i * 0.5, 1.23, 0], [i * 0.5, 1.61, 1.35], 0.041, brass);
      continue;
    }
    wing.box(0, 1.9, -1.08, 14, 3.63, 6.7, lacquer);
    wing.box(0, 2.12, 2.34, 14, 2.36, 0.18, wood);
    for (let i = -12; i <= 12; i++)
      for (let j = 0; j < 5; j++) {
        const x = i * 0.54,
          h = 1.42 + j * 0.27;
        wing.box(x, h, 2.49, 0.49, 0.23, 0.2, 0xbc834c);
        wing.box(x, h, 2.61, 0.17, 0.085, 0.04, white);
      }
    wing.box(0, 0.68, 3.54, 14, 1.13, 1.64, red);
    wing.box(0, 1.28, 3.54, 14.1, 0.12, 1.83, wood);
    for (let j = -1; j <= 1; j++) {
      wing.sign(v === -360 ? 'amulets' : 'omikuji', j * 4.24, 2.98, 4.23, 2.55, 0.51);
      wing.box(j * 4.24, 2.65, 3, 2.92, 0.073, 0.1, white, bulbs);
    }
  }
  const censer = f.face(0, -358.5);
  for (const [a, b, r, tint, k] of [
    [0.16, 0.38, 1.25, stone, 1],
    [0.38, 0.98, 0.68, bronze, 0.76],
    [0.98, 1.55, 0.81, bronze, 1.34],
    [1.54, 1.63, 1.14, brass, 1],
    [1.63, 1.66, 0.99, 0x827c73, 1],
  ])
    censer.beam([0, a, 0], [0, b, 0], r, tint, 24, k);
  for (let i = 0; i < 30; i++) {
    const x = rng() - 0.5,
      z = rng() - 0.5;
    censer.beam([x, 1.64, z], [x * 1.26, 1.89 + rng() * 0.21, z], 0.016, 0x8b4b28);
  }
  for (const s of sides) {
    for (let i = 0; i < 19; i++) {
      const v = -272 - i * 9.4,
        x = s * (i < 3 ? 13 + rng() * 5 : i < 11 ? 22 + rng() * 9 : 31 + rng() * 4);
      if (i === 4 || i === 5 || i === 10 || i === 13 || (s < 0 && i < 3)) continue;
      f.tree(x, v, 1.32 + rng() * 0.76);
      for (let j = -1; j <= 1; j++) f.bush(x + j * 1.7, v + 0.4, 1 + rng() * 0.55, 1.22);
    }
    for (let i = 0; i < 8; i++) f.tree(s * (6 + i * 5.3), -432 - rng() * 7, 1.4 + rng() * 0.8);
  }
  for (let i = 0; i < 12; i++) f.tree(47 + rng() * 4, -303 - i * 11, 1.54 + rng() * 0.57);
  finish();

  // Nakamise. Painted signs sit above real counters, curtains and racks.
  board('east', '仲見世', 244, 92, rice);
  board('west', '世見仲', 244, 92, rice);
  board('tag', '仲見世', 40, 122, '#64cfc4', ink, true);
  label('entry', 504, 90, rice, (c, t) => {
    t('浅 草 観 音 表 参 道', 252, 32, 'bold 40px ' + brush, ink);
    t('ASAKUSA NAKAMISE SHOPPING S.T.', 252, 70, 'bold 20px sans-serif', '#a92424');
  });
  const goods = [
    '雷おこし',
    '江戸小物',
    '手焼せんべい',
    '人形焼',
    '浅草きびだんご',
    '和雑貨',
    '扇 子',
    '浅草もなか',
    '浅草名物',
    '民芸品',
    'きんつば',
    '東京みやげ',
  ];
  const fabrics = ['#b13729', '#1d3355', '#f4dfba', '#20634e', '#6a3155', '#784430'];
  for (let i = 0; i < 6; i++) {
    label('curtain' + i, 246, 65, fabrics[i], (c, t) => {
      t(
        ['菓　子', '浅　草', 'おみやげ', '抹　茶', '和　雑　貨', '人　形　焼'][i],
        123,
        33,
        'bold 33px ' + brush,
        i === 2 ? ink : rice,
      );
      for (let x = 1; x < 6; x++) c.clearRect(x * 41, 14, 3, 55);
    });
    label('stock' + i, 260, 186, '#39251f', (c, t) => {
      for (let j = 0; j < 4; j++) {
        for (let k = 0; k < 8; k++) {
          const x = k * 32 + 3,
            y = j * 46 + 4;
          c.fillStyle = ['#d77141', '#ebc576', '#e4d3a2', '#bb4742', '#577471', '#aa7745'][
            (k * i + j * j + k + j) % 6
          ];
          c.fillRect(x, y, 28, 35);
          c.fillStyle = '#fff6da';
          c.fillRect(x + 5, y + 4, 18, 22);
          t(
            ['福', '米', '桜', '寿', '茶', '雷'][(k + j + i) % 6],
            x + 14,
            y + 16,
            'bold 16px serif',
            fabrics[(k + j) % 6],
          );
          c.fillStyle = '#fff4d2';
          c.fillRect(x + 7, y + 35, 15, 5);
        }
      }
    });
  }
  const stock = [0x8e3023, 0xe4b575, 0xce605c, 0xf1dd9c, 0x357688, 0xfff0de, 0x263d59];
  let index = 0;
  for (const { s, near, far, width, bays } of blocks) {
    const v = -(near + far) / 2,
      len = far - near;
    start('Nakamise ' + s + ' ' + near, 6 * s, v, 258);
    const row = f.face(s * 6.35, v, (-s * PI) / 2);
    row.box(0, 1.88, -1.15, len, 3.57, 3.32, wood);
    row.box(0, 3.23, 0.08, len, 0.65, 5.88, white);
    row.box(0, 2.84, 2.05, len, 0.14, 2.08, lacquer);
    row.box(0, 3.62, 2.8, len, 0.17, 0.49, bronze);
    roof(row, 3.98, len + 0.4, 6.3, 1.21, 1.24, 0.19, 0x437567, false);
    for (const k of sides) {
      const end = f.face(6.35 * s, k === 1 ? -near : -far, k === 1 ? 0 : PI);
      end.box(0, 1.66, 0, 5.52, 3, 0.23, lacquer);
      end.box(0, 1.51, 0.13, 4.95, 2.49, 0.04, 0xe6d1a5);
      end.box(0, 3.21, 0.15, 5.96, 0.67, 0.23, white);
      end.sign('entry', 0, 3.21, 0.28, 4.72, 0.63);
      end.sign(near === 13 ? 'guide' : 'stock' + (index % 6), 0, 1.48, 0.17, 2.73, 1.98);
      const sign = end.face(-s * k * 1.48, 0.13);
      sign.box(0, 4.44, 0, 2.67, 1.06, 0.22, white);
      sign.sign(k * s === 1 ? 'east' : 'west', 0, 4.43, 0.125, 2.55, 0.95);
      for (const t of sides) {
        sign.box(0, 4.44 + t * 0.56, 0, 2.47, 0.14, 0.46, red);
        for (const j of sides) sign.box(j * 1.32, 4.49 + t * 0.56, 0, 0.64, 0.145, 0.46, red, solid, j * 0.19);
        sign.beam([t * 1.42, 3.8, 0], [t * 1.42, 4.23, 0], 0.05, brass);
        for (const j of sides)
          bulbs.rod(sign.v3(t * 1.42, 4.43, 0), sign.v3(t * 1.42, 4.43 + j * 0.225, 0), 0.218, white, 10, 0.42);
      }
    }
    for (const { v: z, shop } of bays) {
      const l = f.face(s * 6.35, z, (-s * PI) / 2);
      const id = 'store' + index,
        variant = (index + (s === 1 ? 1 : 0)) % 6;
      const name = shop?.name === 'Bairindō' ? '梅林堂' : shop?.name || goods[index % goods.length];
      board(id, name, 242, 50, '#f6ecd6', variant === 0 ? '#962824' : ink);
      l.box(0, 3.21, 3, width - 0.04, 0.61, 0.15, 0xe6d8c1);
      l.sign(id, 0, 3.21, 3.085, width * 0.91, 0.56);
      l.box(-width / 2, 1.88, 2.59, 0.16, 3.48, 0.28, red);
      l.box(-width / 2, 3.2, 3.08, 0.098, 0.65, 0.075, wood);
      l.box(0, 2.77, 2.73, width * 0.85, 0.046, 0.078, 0xffe4af, bulbs);
      l.sign('curtain' + variant, 0, 2.48, 1.88, width * 0.81, 0.58);
      l.sign('stock' + variant, 0, 1.57, 0.56, width * 0.96, 2.41);
      l.box(0, 0.53, 2, width - 0.37, 0.79, 1.32, variant % 2 ? wood : lacquer);
      l.box(0, 0.94, 2, width - 0.26, 0.086, 1.45, 0x9e7749);
      if (variant % 2) {
        for (let j = -8; j <= 8; j++) l.box(j * width * 0.051, 0.54, 2.68, 0.047, 0.72, 0.06, 0x391e16);
      } else {
        l.box(0, 0.51, 2.68, width * 0.54, 0.42, 0.035, white);
        l.sign(id, 0, 0.51, 2.71, width * 0.51, 0.4);
      }
      for (const k of sides) {
        const rack = l.face(k * width * 0.285, 2.05);
        if (variant === 1 || (variant === 4 && k === 1)) {
          // Two tiers of folding fans, with contrasting paper and bamboo ribs.
          rack.box(0, 1.55, 0, width * 0.34, 1.17, 0.32, 0x43241b);
          for (let j = 0; j < 2; j++)
            for (const sign of sides) {
              const x = sign * width * 0.084,
                y = 1.04 + j * 0.57;
              const tip = (i) => [x + 0.41 * sin(i * 0.24), y + 0.41 * cos(i * 0.24), 0.23];
              for (let i = -4; i < 4; i++) {
                const a = tip(i),
                  b = tip(i + 1);
                quad(rack, [x, y, 0.23], a, b, [x + 0.004, y, 0.23], stock[j * 3 + (i % 2 ? 1 : 2)]);
                rack.beam([x, y, 0.24], a, 0.009, 0xbc8644, 4);
              }
            }
        } else if (variant === 2 || variant === 3) {
          // Low food trays leave the curtain and back counter visible.
          for (let j = 0; j < 3; j++) {
            const y = 1 + j * 0.16,
              z = 0.36 - j * 0.34;
            rack.box(0, y, z, width * 0.34, 0.14, 0.34, 0x9a552d);
            for (let i = -2; i <= 2; i++)
              rack.beam(
                [i * width * 0.059, y + 0.06, z],
                [i * width * 0.059, y + 0.19, z],
                0.116,
                [0xf5deaa, 0xb9783b, 0xc3c98d][j],
                7,
                0.7,
              );
          }
        } else {
          rack.box(0, 1.36, 0, width * 0.33, 0.81, 0.73, wood);
          rack.sign('stock' + ((index + (k > 0 ? 1 : 4)) % 6), 0, 1.36, 0.378, width * 0.32, 0.77);
          rack.box(0, 1.81, 0, width * 0.36, 0.09, 0.86, 0xb08150);
          for (let j = 0; j < 4; j++)
            rack.box(
              (j - 1.5) * width * 0.079,
              1.98,
              0,
              width * 0.069,
              0.25 + rng() * 0.21,
              0.3,
              stock[(index + j) % 7],
            );
        }
        const x = k * width * 0.42;
        l.beam([x, 2.51, 2.86], [x, 2.85, 2.86], 0.023, dark);
        l.beam([x, 2.18, 2.86], [x, 2.55, 2.86], 0.159, [red, jade, white][index % 3], 8);
        l.box(x, 2.17, 2.86, 0.19, 0.06, 0.19, dark);
        l.sign('tag', k * width * 0.25, 3.56, 3.18, 0.123, 0.41);
      }
      if (variant % 3 === 0) {
        for (let j = -2; j <= 2; j++) {
          const x = j * 0.3;
          l.beam([x, 1.41, 2.56], [x, 1.68, 2.56], 0.026, wood);
          l.beam([x, 1.68, 2.56], [x, 2.11, 2.56], 0.03, stock[j + 3], 6, 4.5);
        }
      } else {
        l.box(0, 1.04, 2.31, width * 0.219, 0.12, 0.65, wood);
        for (let j = -1; j <= 1; j++)
          for (let k = 0; k < 3; k++)
            l.box(j * 0.23, 1.14 + k * 0.076, 2.43, 0.21, 0.07, 0.32, stock[(j + index + k + 1) % 7]);
      }
      // Leafy garland over the continuous white shop fascia.
      for (let j = 0; j < 14; j++) {
        const x = width * ((j + 0.5) / 14 - 0.5);
        l.box(
          x,
          3.73 + rng() * 0.12,
          3.046,
          0.39,
          0.2 + rng() * 0.21,
          0.22,
          [0x3f652c, 0x244f2a, 0x638739, 0x456d35][j % 4],
          solid,
          rng() * 1.7,
        );
      }
      index++;
    }
    finish();
  }
  start('Nakamise-dōri', 0, -126, 380);
  f.box(0, 0.148, -126, 9, 0.026, 288, 0x676260);
  paving(9, 18, -270, 0.5, granite);
  for (const s of sides) f.box(3.44 * s, 0.167, -140, 0.12, 0.015, 260, 0x54504d);
  const alley = f.face(-8, -191, PI / 2);
  alley.box(0, 5.08, 0, 9.6, 1.36, 0.33, lacquer);
  alley.sign('denbo', 0, 5.08, 0.19, 6.53, 1.09);
  roof(alley, 6.15, 10.36, 1.76, 0.47, 0.69, 0.23, bronze, false);
  for (const s of sides) alley.box(4.54 * s, 2.95, 0, 0.36, 5.73, 0.36, red);
  for (const [a, b] of fence) {
    const rail = f.face(-4.9, -(a + b) / 2, PI / 2),
      w = b - a;
    rail.box(0, 0.33, 0, w, 0.37, 0.37, stone);
    rail.box(0, 1.96, 0, w, 0.11, 0.19, wood);
    for (let x = 0; x < w; x += 0.16) rail.box(x - w / 2, 1.15, 0, 0.085, 1.68, 0.11, 0x463430);
    for (let x = 2; x < w - 1; x += 5.1) {
      rail.box(x - w / 2, 1.78, 0.19, 2.1, 1.14, 0.17, wood);
      rail.sign(x % 3 < 1 ? 'guide' : 'bulletin', x - w / 2, 1.78, 0.29, 1.91, 0.94);
      rail.box(x - w / 2, 2.42, 0.19, 2.28, 0.15, 0.55, dark);
      rail.tree(x - w / 2, -2.19, 1.4 + rng() * 0.76);
      rail.bush(x - w / 2, -1.47, 1.42, 1.7);
    }
  }
  finish();
};
