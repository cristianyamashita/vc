import * as T from 'three';
import { maverickSeat, maverickDoor, maverickShifter, maverickDash, maverickSteering } from './maverick-cabin.js';
import { trim } from './transport-detail.js';
import { instruments } from './drivetrain.js';

const { PI, cos, sin, abs } = Math;
const black = 0x151517,
  steel = 0xd6d4cc,
  ivory = 0xffeec7,
  oak = 0x995126;
const sides = [-1, 1],
  metal = 3;
// Seat leather, fascia, wheel rim, spoke count, centre button.
const interiors = {
  boss429: [0x302c2a, 0x784128, black, 3, '429'],
  singer: [0xac552e, 0x894425, black, 3, '911'],
  atlantic: [0x874726, 0x743816, oak, 4, 'EB'],
  bmw507: [0xa62024, ivory, ivory, 3, 'BMW'],
  zagato: [0x85412c, black, oak, 3, 'DB4'],
  dawn: [0xd5ac77, 0x6c341a, black, 4, 'RR'],
  eType: [0x282122, black, oak, 3, 'E'],
  deluxe: [0xc6a684, 0xdfc69c, ivory, 3, 'CHEVROLET'],
  willys: [0x4a4c38, 0xbd171a, black, 3, 'W'],
  opala: [0x353236, 0x262325, black, 3, 'SS'],
  maverick: [0x282628, black, black, 3, 'GT'],
  beetle: [0x754633, 0x522d21, 0x4c2c20, 2, 'VW'],
};
const arc = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
function woven(map) {
  return map('unit-road-woven', 64, 64, (c) => {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        c.fillStyle = ['#f2d098', '#542d1b', '#a76736', '#45231d'][(i % 2) * 2 + (j % 2)];
        c.fillRect(i * 8, j * 8, 8, 8);
      }
  });
}

export function upholstery(b, p, inside, map) {
  const { kind, driverSide, belt, seat: x, glass } = p;
  const [leather, face, wood] = interiors[kind];
  const width = abs(driverSide),
    jeep = kind === 'willys';
  const rear = glass[0],
    nose = glass[3],
    floor = belt - (jeep ? 0.526 : 0.552);
  const tall = p.muscle || kind === 'singer';
  const back = kind === 'dawn' || kind === 'deluxe' || kind === 'beetle' || kind === 'singer' || p.muscle;
  b.box((rear + nose) / 2, floor, 0, nose - rear, 0.057, width * 3.6, 0x251f1d);
  const shelf = p.hull ? Math.min(belt - 0.06, p.hull.section(rear)[1] - 0.055) : belt - 0.06;
  const shelfWidth = p.hull ? p.hull.edge(rear, 1)[2] * 1.92 : width * 3.5;
  b.box(rear + 0.057, (floor + shelf) / 2, 0, 0.116, shelf - floor, shelfWidth, leather);
  const cushion = (cx, cy, z, w, backSeat = false) => {
    if (kind === 'maverick') return maverickSeat(b, cx, cy, z, w, backSeat, inside);
    const height = backSeat ? 0.384 : tall ? 0.581 : 0.469;
    trim(b, cx, cy, z, 0.495, 0.132, w, leather);
    trim(b, cx - 0.249, cy + height / 2, z, 0.137, height, w, leather, 0, 0.174);
    for (const s of sides) {
      trim(
        b,
        cx - 0.204,
        cy + height * 0.53,
        z + s * (w * 0.5 - 0.046),
        0.166,
        height * 0.93,
        0.097,
        leather,
        0,
        0.174,
      );
      trim(b, cx, cy + 0.056, z + s * (w * 0.5 - 0.048), 0.472, 0.077, 0.089, leather);
    }
    if (kind === 'singer') {
      b.face(
        cx - 0.193,
        cy + 0.263,
        z,
        w - 0.18,
        0.394,
        woven(map),
        0xffffff,
        0,
        0.174,
        PI / 2,
        [0, 0, 4, 5],
      );
    } else {
      const n = p.bench ? 18 : 8;
      for (let i = 1; i < n; i++) {
        const dz = (i / n - 0.5) * (w - 0.146);
        b.bar([cx - 0.144, cy + 0.079, z + dz], [cx - 0.213, cy + height - 0.031, z + dz], 0.005, black);
        b.bar([cx - 0.141, cy + 0.067, z + dz], [cx + 0.218, cy + 0.067, z + dz], 0.004, black);
      }
    }
    if (tall && !backSeat) trim(b, cx - 0.28, cy + height + 0.015, z, 0.136, 0.156, 0.301, leather, 0, 0.182);
  };
  if (p.bench) cushion(x, belt - 0.398, 0, width * 3.57);
  else for (const s of sides) cushion(x, belt - 0.401, width * s, width * 1.51);
  if (back) {
    const cx = Math.max(rear + 0.302, x - 0.902);
    cushion(cx, belt - 0.329, 0, width * 3.321, true);
    b.box((cx + rear) / 2, shelf, 0, cx - rear, 0.063, shelfWidth, leather);
  } else if (!jeep)
    b.box((x - 0.29 + rear) / 2, shelf - 0.095, 0, x - 0.29 - rear, 0.174, shelfWidth, leather);
  if (!jeep)
    for (const s of sides) {
      const z = (kind === 'atlantic' ? 0.526 : width * 1.789) * s;
      if (kind === 'maverick') {
        maverickDoor(b, x, belt, z, s, inside);
        continue;
      }
      trim(b, x - 0.053, belt - 0.261, z, 1.282, 0.434, 0.056, leather);
      b.box(x + 0.006, belt - 0.069, z - s * 0.037, 1.311, 0.019, 0.011, steel, metal);
      trim(b, x + 0.051, belt - 0.258, z - s * 0.061, 0.384, 0.079, 0.062, leather);
      b.bar(
        [x + 0.289, belt - 0.139, z - s * 0.061],
        [x + 0.417, belt - 0.135, z - s * 0.067],
        0.012,
        steel,
        metal,
      );
      b.bar(
        [x + 0.398, belt - 0.256, z - s * 0.047],
        [x + 0.329, belt - 0.308, z - s * 0.046],
        0.011,
        steel,
        metal,
      );
      b.ball(x + 0.336, belt - 0.308, z - s * 0.075, 0.02, 0.02, 0.029, black);
    }
  if (kind === 'maverick') maverickShifter(b, x, floor);
  else if (!p.bench && kind !== 'dawn') {
    trim(b, x + 0.101, floor + 0.064, 0, 0.942, 0.139, 0.198, black);
    const count = jeep ? 3 : 1;
    for (let j = 0; j < count; j++) {
      const z = j * 0.076,
        y = belt - 0.196 - j * 0.069;
      b.cylinder(x + 0.258, floor + 0.153, z, 0.056, 0.077, black, 0, 0.34, 16);
      b.bar([x + 0.258, floor + 0.176, z], [x + 0.212, y, z], 0.009, steel, metal);
      b.ball(
        x + 0.212,
        y,
        z,
        0.032,
        0.036,
        0.032,
        kind === 'singer' ? oak : kind === 'boss429' ? ivory : black,
      );
    }
    b.bar([x - 0.117, floor + 0.106, -0.092], [x + 0.091, floor + 0.193, -0.092], 0.013, black);
  }
  if (inside) {
    for (let j = -1; j <= 1; j++) {
      const dz = driverSide + j * 0.11;
      b.bar([x + 0.625, floor + 0.251, dz], [x + 0.557, floor + 0.089, dz], 0.008, steel, metal);
      trim(b, x + 0.543, floor + 0.089, dz, 0.024, j === 1 ? 0.124 : 0.063, 0.065, black, 0, -0.32);
    }
    if (!jeep) {
      // Close the returns from the window ledges to the inner door cards.
      // The sill follows the exterior section even over the rear wheel.
      for (const s of sides) {
        const liner = (u, v) => {
          const X = rear + (nose - rear) * u;
          const [, , Z] = p.hull.edge(X, s);
          const Y = p.hull.section(X)[1];
          const inner = (kind === 'atlantic' ? 0.526 : width * 1.789) * s;
          return [X, Y + (floor - Y) * v, Z + (inner - Z) * Math.min(1, v * 9)];
        };
        b.surface(32, 9, liner, leather, 0, '', s < 0);
        b.tube(
          arc(24, (t) => liner(t, 0)),
          0.016,
          black,
        );
        b.tube(
          arc(24, (t) => liner(t, 0.041)),
          0.006,
          steel,
          metal,
        );
      }
      // Upper cowl, firewall, rear parcel shelf and carpeted footwells.
      for (const X of [nose, rear]) {
        b.surface(
          24,
          1,
          (u, v) => {
            const z = (2 * u - 1) * p.hull.edge(X, 1)[2];
            const y = p.hull.deck(X, z)[1];
            return [X, y + (floor - y) * v, z];
          },
          black,
          0,
          '',
          X > 0,
        );
      }
      b.surface(
        24,
        1,
        (u, v) => {
          const z = (2 * u - 1) * p.hull.edge(nose, 1)[2];
          const y = p.hull.deck(nose, z)[1];
          return [
            nose + (x + 0.608 - nose) * v,
            y + (belt - 0.012 - y) * v,
            z + (width * 1.805 * (2 * u - 1) - z) * v,
          ];
        },
        black,
        0,
        '',
        true,
      );
      b.box(x + 0.718, floor + 0.113, 0, 0.059, 0.232, width * 3.61, black);
      for (const s of sides) {
        const [X, Y, Z] = p.hull.edge(nose, s);
        b.bar([X, Y, Z], [x + 0.595, belt - 0.012, s * width * 1.8], 0.019, black);
      }
    }
    return;
  }
  // Parked and chase views retain the steering column and fascia through
  // the glass, without creating any live instrument textures.
  trim(b, x + 0.693, belt - 0.153, 0, 0.239, 0.292, width * 3.488, face);
  b.bar([x + 0.369, belt - 0.101, driverSide], [x + 0.608, belt - 0.215, driverSide], 0.032, black);
  const circle = (t) => [
    x + 0.367 + 0.059 * sin(t),
    belt - 0.087 + 0.182 * sin(t),
    driverSide + 0.192 * cos(t),
  ];
  b.tube(
    arc(32, (t) => circle(2 * PI * t)),
    0.014,
    wood,
  );
  for (const a of [0, PI, PI * 1.5])
    b.bar([x + 0.367, belt - 0.087, driverSide], circle(a), 0.013, steel, metal);
  for (const z of [driverSide - 0.088, driverSide + 0.088])
    b.cylinder(x + 0.569, belt - 0.103, z, 0.069, 0.027, black, 0, 1, 24, 0, PI / 2);
}

function lettering(map, text, ink = '#e9dec6') {
  return map('unit-road-classic-dash-' + text + ink, 512, 112, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = ink;
    c.font = 'bold 84px Georgia';
    c.fillText(text, 256, 57, 474);
  });
}

function timber(map) {
  return map('unit-road-walnut', 1024, 224, (c, w, h) => {
    c.fillStyle = '#844224';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 1.4) {
      c.strokeStyle = y % 5 > 2.8 ? '#ffbe763d' : '#371a12a6';
      c.lineWidth = 0.6 + cos(y * 0.78) * 0.5;
      c.beginPath();
      for (let x = 0; x < w; x += 3) {
        const grain = sin(x * 0.018 + y * 0.039) * sin(0.007 * x) * 9 + 5 * sin(x * 0.009 - y * 0.035);
        c.lineTo(x, y + grain);
      }
      c.stroke();
    }
  });
}

function gaugeFace(map, scale, unit, cream, sweep, green) {
  return map('vintage-meter-' + [scale, unit, cream, sweep, green].join('-'), 384, 384, (c) => {
    c.translate(192, 192);
    c.fillStyle = green ? '#215446' : cream ? '#ecdba9' : '#191919';
    c.fillRect(-192, -192, 384, 384);
    const ink = cream ? '#31271f' : '#f5efd9';
    const speed = unit === 'km/h',
      tach = unit === '×1000',
      clock = unit === '12';
    const n = clock ? 12 : speed ? scale / 20 : tach ? scale : 6;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let j = 0; j <= 5 * n; j++) {
      const angle = (j / (n * 5) - 0.5) * sweep;
      const major = j % 5 === 0;
      c.fillStyle = tach && j >= 35 ? '#ff5e3a' : ink;
      c.save();
      c.rotate(angle);
      c.fillRect(major ? -2.2 : -1, -175, major ? 4.4 : 2, major ? 21 : 10);
      c.restore();
      if (!major) continue;
      c.font = (speed ? 'bold 23px' : 'bold 30px') + ' Arial';
      const value = clock ? (j / 5 + 6) % 12 || 12 : Math.round((scale * j) / (5 * n));
      if (speed || tach || clock || j % 15 === 0) c.fillText(value, 127 * sin(angle), -127 * cos(angle));
    }
    if (!clock) {
      c.fillStyle = ink;
      c.font = 'bold 26px Arial';
      c.fillText(unit, 0, sweep === PI ? 19 : 68);
      if (speed && sweep !== PI) {
        c.fillStyle = cream ? '#564634' : '#070706';
        c.fillRect(-58, -73, 116, 30);
        c.fillStyle = '#f2e4c4';
        c.font = '22px monospace';
        c.fillText('0 0 0 0 0', 0, -57, 106);
      }
    }
  });
}

// Instrument coordinates in the raked dashboard plane. The rim, gauge
// needles and the fixed dial faces have independent transforms.
export function classicPanel(root, p, station, { Batch, map, mount, ring, disc, wheelAngle }) {
  const { kind, driverSide: z } = p;
  const [leather, face, rim, spokes, badge] = interiors[kind];
  const jeep = kind === 'willys',
    singer = kind === 'singer',
    vw = kind === 'beetle',
    dawn = kind === 'dawn',
    deluxe = kind === 'deluxe',
    jag = kind === 'eType',
    bug = kind === 'atlantic',
    bmw = kind === 'bmw507';
  const wood = bug || dawn || kind === 'boss429';
  const width = abs(z) * 1.817;
  const board = mount(root, jeep ? 0.478 : 0.584, jeep ? -0.049 : -0.123, 0, jeep ? 0.035 : 0.149);
  const b = new Batch();
  const needles = [];
  const clock = '12',
    speed = 'km/h',
    rpm = '×1000';
  const aux = ['°C', 'bar', 'V', 'L', clock];
  const lightDial = deluxe || dawn || bug;
  const dark = 0x090a0b;
  trim(b, 0, -0.046, -0.119, width * 2, 0.369, 0.23, jeep ? p.color : face);
  trim(
    b,
    0,
    0.111,
    -0.101,
    width * 2 + 0.006,
    0.045,
    0.233,
    jeep ? p.color : deluxe ? oak : bmw ? leather : black,
  );
  b.box(0, -0.137, 0.001, width * 1.99, 0.009, 0.012, steel, metal);
  if (wood || deluxe)
    b.face(0, deluxe ? 0.091 : -0.014, 0.003, width * 1.94, deluxe ? 0.062 : 0.231, timber(map));
  if (singer) b.face(0, -0.082, 0.006, width * 1.95, 0.094, woven(map), 0xffffff, 0, 0, 0, [0, 0, 17, 1]);
  if (jag || dawn) trim(b, 0, -0.033, 0.013, 0.508, 0.204, 0.018, jag ? steel : 0xc3a567, metal);
  if (!jeep) {
    const px = -z;
    trim(b, px, -0.021, 0.009, width * 0.749, 0.163, 0.009, wood ? 0x682f16 : face);
    if (wood) b.face(px, -0.021, 0.015, width * 0.743, 0.157, timber(map));
    b.box(px, 0.035, 0.018, 0.097, 0.013, 0.009, steel, metal);
    disc(b, px, 0.021, 0.022, 0.012, 0.012, steel, metal);
    if (kind === 'boss429' || bmw || kind === 'opala')
      b.face(px, -0.049, 0.027, 0.146, 0.041, lettering(map, badge, bmw ? '#7c1823' : '#f9e7c5'));
  }
  function gauge(x, y, r, unit, depth = 0.04) {
    const main = unit === speed || unit === rpm;
    const scale =
      unit === speed
        ? Math.ceil((p.fast * 1.2) / 40) * 40
        : unit === rpm
          ? 8
          : unit === '°C'
            ? 120
            : unit === 'bar'
              ? 6
              : unit === 'V'
                ? 18
                : 60;
    const sweep = unit === clock ? 2 * PI : deluxe && main ? PI : PI * 1.48;
    const texture = gaugeFace(map, scale, unit, lightDial, sweep, singer && unit === rpm);
    disc(b, x, y, depth / 2, r + 0.008, depth, black);
    ring(b, x, y, depth, r + 0.003, 0.004, singer ? black : steel, metal);
    b.shape(new T.CircleGeometry(r, 48), x, y, depth + 0.002, 1, 1, 1, 0xffffff, 1, texture);
    disc(b, x, y, depth + 0.01, r * 0.101, 0.009, lightDial ? black : steel, metal);
    const color = lightDial ? 0x963319 : singer ? 0xff833d : 0xf54a29;
    if (main) {
      const n = new Batch();
      n.box(0, r * 0.365, 0, 0.0039, r * 1.072, 0.0026, color, 1);
      n.box(0, r * 0.589, 0.0014, 0.001, r * 0.627, 0.0006, ivory, 1);
      const hand = n.build(board, x, y, depth + 0.006);
      needles.push(({ speed: v, rpm: rev }) => {
        hand.rotation.z = sweep * (0.5 - Math.min(1, (unit === rpm ? rev / 1000 : v) / scale));
      });
    } else {
      const a = unit === clock ? 0.91 : unit === '°C' ? 0.684 : unit === 'V' ? 0.759 : -0.467;
      b.bar(
        [x, y, depth + 0.006],
        [x + r * 0.79 * sin(a), y + r * 0.79 * cos(a), depth + 0.006],
        0.0018,
        lightDial ? dark : ivory,
        1,
      );
      if (unit === clock)
        b.bar(
          [x, y, depth + 0.006],
          [x - r * 0.53, y + r * 0.215, depth + 0.006],
          0.0022,
          lightDial ? dark : ivory,
          1,
        );
    }
  }
  function knob(x, y, tip = black) {
    disc(b, x, y, 0.032, 0.015, 0.032, steel, metal);
    disc(b, x, y, 0.051, 0.014, 0.013, tip);
  }
  if (singer) {
    for (const [x, y, r, u] of [
      [-0.244, -0.009, 0.045, 'L'],
      [-0.134, 0.009, 0.054, 'bar'],
      [0, 0.022, 0.069, rpm],
      [0.134, 0.009, 0.054, speed],
      [0.244, -0.009, 0.045, clock],
    ])
      gauge(z + x, y, r, u);
  } else if (jeep || dawn || bug) {
    const d = jeep ? -0.104 : 0;
    if (bug) {
      gauge(-0.104, 0.007, 0.078, rpm);
      gauge(0.104, 0.007, 0.078, speed);
      for (const s of sides) {
        for (const j of sides) gauge(s * 0.245, 0.05 * j, 0.039, aux[s + 1 + (j + 1) / 2]);
        gauge(s * 0.343, 0.006, 0.039, s < 0 ? clock : 'bar');
      }
    } else {
      gauge(d, 0, 0.069, speed);
      for (const s of sides)
        for (const j of sides)
          gauge(d + s * (j > 0 ? 0.129 : 0.211), j * 0.009, 0.031, aux[s + 1 + (j + 1) / 2]);
    }
    for (let i = -2; i <= 2; i++) knob(d + 0.054 * i, -0.108);
    if (jeep) b.face(0.337, 0.013, 0.019, 0.203, 0.05, lettering(map, 'WILLYS'));
  } else if (vw) {
    gauge(z, 0, 0.081, speed);
    for (const s of sides) {
      for (let i = 0; i < 8; i++) b.box(z + s * (0.112 + i * 0.011), 0, 0.009, 0.005, 0.148, 0.009, dark);
      knob(z + s * 0.142, -0.103);
    }
  } else if (deluxe) {
    trim(b, z, -0.012, 0.019, 0.433, 0.192, 0.029, steel, metal);
    gauge(z, -0.01, 0.082, speed, 0.059);
    for (const s of sides) gauge(z + s * 0.151, -0.005, 0.043, s > 0 ? 'bar' : 'L', 0.057);
    for (let i = -11; i <= 11; i++) b.box(0.011 * i, -0.013, 0.024, 0.006, 0.186, 0.022, steel, metal);
    gauge(-z, 0, 0.064, clock);
  } else if (kind === 'zagato') {
    for (const s of sides) {
      gauge(z + s * 0.113, 0.002, 0.073, s < 0 ? rpm : speed);
      for (const j of sides) gauge(z + s * 0.238, j * 0.046, 0.033, aux[s + 1 + (j + 1) / 2]);
    }
    gauge(z, 0, 0.028, 'V');
  } else if (kind === 'maverick') {
    maverickDash(b, z, { ring, disc, gauge, lettering: lettering(map, 'Maverick', '#e2e4e5') });
  } else {
    for (const s of sides) gauge(z + s * (bmw ? 0.119 : 0.092), 0.004, 0.073, s < 0 ? speed : rpm);
    if (bmw) gauge(z, 0.009, 0.032, clock);
    if (jag) {
      aux.forEach((unit, i) => gauge((i - 2) * 0.093, 0.018, 0.036, unit, 0.047));
      for (let i = -4; i <= 4; i++) {
        disc(b, i * 0.047, -0.076, 0.032, 0.01, 0.015, steel, metal);
        b.bar([i * 0.047, -0.076, 0.036], [i * 0.047, -0.093, 0.058], 0.005, black);
      }
    } else if (!bmw) for (const s of sides) gauge(z + s * 0.227, -0.002, 0.04, s > 0 ? 'L' : '°C');
  }
  if (!bug && !dawn && !jeep) {
    const y = jag || deluxe ? -0.178 : -0.048;
    trim(b, 0, y, 0.038, 0.29, 0.088, 0.043, steel, metal);
    trim(b, 0, y, 0.056, 0.278, 0.075, 0.027, black);
    const freq = ['—', '89.7', '96.4', '103.2'][station] ?? '—';
    b.face(0, y + 0.011, 0.073, 0.152, 0.031, lettering(map, 'FM  ' + freq, '#ffe19a'));
    for (const s of sides) disc(b, s * 0.111, y, 0.076, 0.024, 0.027, steel, metal);
    for (let i = -2; i <= 2; i++) b.box(i * 0.032, y - 0.019, 0.074, 0.027, 0.013, 0.017, ivory);
  }
  b.build(board);
  const column = new Batch();
  column.bar([0.369, -0.095, z], [0.643, -0.236, z], 0.029, black, 0, 18);
  column.bar([0.451, -0.129, z], [0.426, -0.103, z - 0.192], 0.006, steel, metal);
  column.ball(0.428, -0.103, z - 0.186, 0.013, 0.012, 0.032, black);
  if (deluxe || dawn) {
    column.bar([0.412, -0.106, z], [0.384, 0.003, z + 0.163], 0.008, steel, metal);
    column.ball(0.384, 0.003, z + 0.163, 0.025, 0.018, 0.031, ivory);
  }
  column.build(root);
  const pivot = mount(root, 0.361, -0.091, z, jeep ? 0.498 : 0.313);
  const hoop = new Batch(),
    radius = jeep || dawn ? 0.212 : singer ? 0.176 : 0.194;
  ring(hoop, 0, 0, 0, radius, singer ? 0.019 : jeep ? 0.011 : 0.014, rim);
  if (rim === oak || bmw || deluxe) ring(hoop, 0, 0, 0.012, radius, 0.0017, steel, metal);
  if (bmw || deluxe || kind === 'boss429') ring(hoop, 0, 0, 0.015, 0.124, 0.004, steel, metal);
  if (kind === 'maverick') maverickSteering(hoop, radius, ring, disc);
  else {
    const armColor = kind === 'zagato' || jeep || vw || dawn ? black : steel;
    for (let j = 0; j < spokes; j++) {
      const a =
        spokes === 3 ? [0.091, PI - 0.091, 1.5 * PI][j] : (j * 2 * PI) / spokes + (spokes === 4 ? PI / 4 : 0);
      const point = (r, d) => [r * cos(a), r * sin(a), d];
      if (jeep || bug || dawn) {
        for (const k of [-1, 1])
          hoop.bar(
            point(0.03, 0.023),
            [radius * cos(a + k * 0.074), radius * sin(a + k * 0.074), 0],
            0.004,
            armColor,
            metal,
          );
      } else {
        hoop.box(
          ...point(radius * 0.536, 0.009),
          radius * 0.956,
          vw ? 0.039 : 0.027,
          0.016,
          armColor,
          armColor === steel ? metal : 0,
          '',
          null,
          0,
          0.106,
          a,
        );
        if (!vw)
          for (let i = 0; i < 3; i++)
            disc(hoop, ...point(0.078 + i * 0.031, 0.025 - i * 0.003), 0.009 - i * 0.0014, 0.002, dark);
      }
    }
    disc(hoop, 0, 0, 0.02, 0.054, 0.034, black);
    disc(hoop, 0, 0, 0.041, 0.034, 0.008, steel, metal);
    disc(hoop, 0, 0, 0.047, 0.029, 0.006, bmw ? 0x163c72 : kind === 'opala' ? 0x9b1617 : dark);
    hoop.face(
      0,
      0,
      0.052,
      badge.length > 3 ? 0.055 : 0.093,
      badge.length > 3 ? 0.011 : 0.02,
      lettering(map, badge),
    );
  }
  const wheel = hoop.build(pivot);
  return {
    update(car) {
      const values = instruments(car);
      for (const move of needles) move(values);
      wheel.rotation.z = wheelAngle(car);
    },
    dispose() {},
  };
}
