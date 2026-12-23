// Shared original drawings for the study sheets, quiz and roadside textures.
// Layout references: MLIT 道路標識一覧 and NPA Traffic Lights and Road Signs.
const blue = '#0046a6',
  red = '#dc1932',
  paper = '#fffefa',
  black = '#131821',
  yellow = '#ffce16';
export function drawSign(c, id) {
  c.save();
  c.scale(c.canvas.width / 120, c.canvas.height / 120);
  c.lineJoin = 'round';
  c.textAlign = 'center';
  function path(d, fill, outline, width = 1) {
    const p = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function box(x, y, w, h, r, fill, outline, width) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    path(p, fill, outline, width);
  }
  function disk(x, y, r, fill, outline, width) {
    const p = new Path2D();
    p.arc(x, y, r, 0, Math.PI * 2);
    path(p, fill, outline, width);
  }
  function text(s, y, size, ink, width) {
    c.fillStyle = ink;
    c.font = '900 ' + size + 'px Arial, "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif';
    c.fillText(s, 60, y, width);
  }
  function ring(bg = paper) {
    disk(60, 60, 49, bg, red, 12);
  }
  function slash() {
    path('M25 25L95 95', null, red, 10);
  }
  function auto(ink, glass) {
    path('M26 68V58L32 54L38 39Q39 36 44 36H76Q81 36 82 39L88 54L94 58V74H26Z', ink);
    box(31, 71, 10, 10, 2, ink);
    box(79, 71, 10, 10, 2, ink);
    path('M39 54L44 41H76L81 54Z', glass);
    for (const x of [35, 85]) disk(x, 63, 4, glass);
    box(44, 64, 32, 3, 0, glass);
  }
  function person(x, y, scale, ink) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    disk(1, 4, 4.4, ink);
    path(
      'M-4 9L4 9L11 17L18 21L16 25L7 21L4 17L2 27L14 43L8 45L-3 32L-6 38L-16 45L-19 41L-10 32L-7 19L-13 23L-14 30L-18 30L-17 19Z',
      ink,
    );
    c.restore();
  }
  function warn() {
    c.save();
    c.translate(60, 60);
    c.rotate(Math.PI / 4);
    box(-42, -42, 84, 84, 5, yellow);
    box(-38, -38, 76, 76, 2, null, black, 2.9);
    c.restore();
  }
  const limits = { limit30: 30, limit40: 40, limit50: 50, minimum: 30 };
  if (id === 'halt' || id === 'slow') {
    const stop = id === 'halt',
      bg = stop ? red : paper,
      ink = stop ? paper : blue;
    path('M7 15H113L60 107Z', bg, paper, 7);
    path('M9 16H111L60 104Z', bg, red, stop ? 3 : 7);
    text(stop ? '止まれ' : '徐行', 46, stop ? 22 : 24, ink, 63);
    text(stop ? 'STOP' : 'SLOW', 62, 14, ink, 36);
  } else if (id === 'entry') {
    disk(60, 60, 55, red);
    box(17, 50, 86, 20, 0, paper);
  } else if (id === 'allClosed') {
    ring();
    path('M25 95L95 25M25 25L95 95', null, red, 9);
    text('通行止', 95, 10, blue, 34);
  } else if (id === 'noVehicles') {
    ring();
    slash();
  } else if (id === 'carsOff' || id === 'motorOnly') {
    if (id === 'carsOff') {
      ring();
      auto(blue, paper);
      slash();
    } else {
      disk(60, 60, 55, blue);
      auto(paper, blue);
    }
  } else if (id === 'noUTurn') {
    ring();
    path('M39 80V51A21 21 0 0 1 81 51V70', null, blue, 10);
    path('M67 62L81 88L95 62Z', blue);
    slash();
  } else if (id === 'walkersOnly') {
    disk(60, 60, 55, blue);
    person(48, 25, 1.45, paper);
    person(82, 49, 0.9, paper);
    path('M65 52L74 66', null, paper, 5);
  } else if (id === 'soundHorn') {
    disk(60, 60, 55, blue);
    path('M24 35L55 53H71V68H55L24 86Z', paper);
    box(67, 55, 21, 10, 4, paper);
    disk(87, 60, 13, paper);
    path('M48 57C56 92 80 81 72 60', null, paper, 5);
  } else if (id === 'rotarySign') {
    disk(60, 60, 55, blue);
    for (let j = 0; j < 3; j++) {
      c.save();
      c.translate(60, 60);
      c.rotate((j * 2 * Math.PI) / 3);
      path('M-29 -10A31 31 0 0 1 6 -30', null, paper, 10);
      path('M3 -44L22 -23L-5 -20Z', paper);
      c.restore();
    }
  } else if (id === 'oneWay') {
    box(3, 32, 114, 56, 4, blue, paper, 3);
    path('M11 60L42 39V51H107V69H42V81Z', paper);
  } else if (id === 'ahead' || id === 'aheadLeft') {
    disk(60, 60, 55, blue);
    const x = id === 'ahead' ? 60 : 70;
    c.save();
    c.translate(x - 60, 0);
    path('M60 16L37 48H52V97H68V48H83Z', paper);
    c.restore();
    if (id === 'aheadLeft') path('M18 61L46 41V54H70V68H46V81Z', paper);
  } else if (limits[id]) {
    ring();
    text(String(limits[id]), id === 'minimum' ? 74 : 80, 55, blue, 69);
    if (id === 'minimum') box(31, 81, 58, 5, 0, blue);
  } else if (id === 'heightLimit') {
    ring();
    text('3.3m', 70, 30, blue, 72);
    path('M47 22H73L60 39ZM47 98H73L60 81Z', blue);
  } else if (id === 'parkingBan' || id === 'stoppingBan') {
    ring(blue);
    slash();
    if (id === 'stoppingBan') path('M25 95L95 25', null, red, 10);
  } else if (id === 'zebra') {
    path('M8 100V82L54 12Q60 4 66 12L112 82V100Q112 105 107 105H13Q8 105 8 100', blue, paper, 3);
    person(60, 29, 1.18, paper);
    for (let i = -2; i <= 2; i++) {
      const start = 60 + i * 14,
        end = 60 + i * 17;
      path('M' + (start - 5) + ' 83h10L' + (end + 6) + ' 96h-12Z', paper);
    }
  } else if (id === 'railAhead') {
    warn();
    box(39, 28, 42, 49, 7, black);
    box(43, 38, 34, 20, 2, yellow);
    box(47, 32, 26, 3, 1, yellow);
    for (const x of [47, 73]) disk(x, 67, 3.5, yellow);
    path('M49 77L42 90M71 77L78 90M46 85H74', null, black, 4);
  } else if (id === 'school') {
    warn();
    person(48, 33, 1.02, black);
    person(75, 43, 0.84, black);
    path('M30 47L38 44L36 58L28 60ZM62 71L71 54L83 72Z', black);
  } else if (id === 'crossroads' || id === 'tJunction') {
    warn();
    const y = id === 'crossroads' ? 60 : 47;
    box(33, y - 6, 54, 12, 0, black);
    box(54, id === 'crossroads' ? 31 : 47, 12, id === 'crossroads' ? 58 : 41, 0, black);
  } else if (id === 'bendRight' || id === 'bendLeft') {
    warn();
    c.save();
    if (id === 'bendLeft') {
      c.translate(120, 0);
      c.scale(-1, 1);
    }
    path('M48 84V68Q48 49 68 49H73', null, black, 10);
    path('M63 35L85 49L63 63L67 49Z', black);
    c.restore();
  } else if (id === 'narrow') {
    warn();
    path('M38 82V69C38 58 49 57 49 46V34M82 82V69C82 58 71 57 71 46V34', null, black, 6);
  } else if (id === 'slippery') {
    warn();
    c.save();
    c.translate(32, 14);
    c.rotate(-0.14);
    c.scale(0.45, 0.57);
    auto(black, yellow);
    c.restore();
    path('M49 57C88 67 21 74 56 85M73 54C115 70 47 74 74 85', null, black, 4);
  } else if (id === 'signalsAhead') {
    warn();
    box(25, 44, 70, 32, 5, black);
    for (const [i, color] of ['#00ab87', yellow, red].entries()) disk(38 + i * 22, 60, 9, color);
  } else if (id === 'diamond' || id === 'yellowLine') {
    box(5, 5, 110, 110, 8, '#424e59');
    path('M14 5V115M106 5V115', null, paper, 2);
    if (id === 'diamond') path('M60 15L80 60L60 105L40 60Z', null, paper, 4.5);
    else path('M60 5V115', null, '#ffb328', 4.5);
  } else if (['redLight', 'yellowLight', 'flashRed', 'flashYellow', 'greenArrow'].includes(id)) {
    const y = id === 'greenArrow' ? 39 : 60;
    box(2, y - 21, 116, 42, 9, '#233545', '#8195a2', 2);
    const active = ['redLight', 'flashRed', 'greenArrow'].includes(id) ? 2 : 1;
    for (let i = 0; i < 3; i++) {
      const color = i === active ? (i === 1 ? '#ffb91c' : '#ff243c') : '#14212d';
      const x = 24 + i * 36;
      disk(x, y, 15.5, color, '#51616d', 1.6);
      if (i === active) {
        disk(x, y, 12, null, i === 1 ? '#ffdb7a' : '#ff7b76', 1.2);
        if (id.startsWith('flash')) {
          for (const dy of [-1, 1])
            for (let j = -1; j <= 1; j++)
              path('M' + (x + j * 8) + ' ' + (y + 27 * dy) + 'l' + j * 6 + ' ' + dy * 10, null, color, 4);
        }
      }
    }
    if (id === 'greenArrow') {
      box(39, 62, 42, 42, 8, '#233545', '#8195a2', 2);
      disk(60, 83, 16, '#14212d');
      path('M60 70L49 82H57V96H63V82H71Z', '#13f7b6');
    }
  } else throw new Error('Unknown traffic sign ' + id);
  c.restore();
}
