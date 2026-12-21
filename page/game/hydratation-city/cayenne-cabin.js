// Curved instrument binnacle, dashboard selector and rising GTS console.
import * as T from 'three';
import { Batch, canvasMap } from './models.js';
import { trim, display, readout } from './transport-detail.js';
import { instruments, gearText } from './drivetrain.js';

const { PI, cos, sin } = Math,
  sides = [-1, 1];
const leather = 0x222327,
  black = 0x080a0e,
  soft = 0x19191e,
  carbon = 0x303237,
  aluminium = 0xb4bbc4;
const scarlet = 0xc00d28,
  metal = 3,
  paint = 2,
  lit = 1,
  ice = 0xe5f1ff;
const points = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

function scales(g, w, h) {
  g.fillStyle = '#060a11';
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const i of [-1, 0, 1]) {
    g.save();
    g.translate(720 + i * 462, 313);
    const r = i === 0 ? 248 : 191;
    const fill = g.createRadialGradient(0, 0, 6, 0, 0, r);
    fill.addColorStop(0, '#050912');
    fill.addColorStop(0.844, '#131b26');
    fill.addColorStop(1, '#060b14');
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * PI);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = '#b7c3ce';
    g.stroke();
    if (i === 1) {
      g.beginPath();
      g.arc(0, 0, r, 0.23 * PI, 0.74 * PI);
      g.strokeStyle = '#38b1fc';
      g.lineWidth = 10;
      g.stroke();
      readout(g, 'AWD', 0, -111, 32, '#bddaff');
      g.strokeStyle = '#a3afb7';
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(0, -44);
      g.lineTo(0, 65);
      for (const y of [-45, 66]) {
        g.moveTo(-66, y);
        g.lineTo(66, y);
        for (const s of sides) {
          g.fillStyle = '#c1d4e8';
          g.fillRect(s * 67 - 16, y - 33, 32, 64);
        }
      }
      g.stroke();
    } else {
      const tach = i === 0,
        divisions = tach ? 8 : 10;
      for (let k = 0; k <= divisions * 5; k++) {
        const t = k / (divisions * 5),
          a = (0.73 + 1.54 * t) * PI,
          major = k % 5 === 0;
        const c = tach && t > 0.8 ? '#ff3140' : '#fafcff';
        g.strokeStyle = c;
        g.lineWidth = major ? 6 : 2;
        g.beginPath();
        g.moveTo((r - 12) * cos(a), (r - 12) * sin(a));
        g.lineTo((r - (major ? 39 : 25)) * cos(a), (r - (major ? 39 : 25)) * sin(a));
        g.stroke();
        if (major) readout(g, tach ? k / 5 : k * 6, (r - 72) * cos(a), (r - 72) * sin(a), tach ? 40 : 29, c);
      }
      if (tach) {
        g.strokeStyle = '#ff2731';
        g.lineWidth = 9;
        g.beginPath();
        g.arc(0, 0, r - 7, 1.98 * PI, 2.273 * PI);
        g.stroke();
        readout(g, 'GTS', 0, -81, 41, '#ff3541');
        readout(g, '×1000', 0, -37, 22, '#cdd5dc');
      } else readout(g, 'km/h', 0, 78, 29);
    }
    g.restore();
  }
}
function instrumentsPanel(root, z, { mount }) {
  const cluster = mount(root, 0.553, -0.064, z, 0.246),
    b = new Batch();
  trim(b, 0, 0, -0.029, 0.414, 0.181, 0.068, black);
  const hood = (u, v) => [
    (u - 0.5) * 0.456,
    0.038 + 0.062 * (1 - (2 * u - 1) ** 4) - 0.024 * v,
    0.051 - 0.151 * v,
  ];
  b.surface(28, 6, hood, leather);
  b.tube(
    points(32, (t) => hood(t, 0)),
    0.009,
    soft,
  );
  b.tube(
    points(32, (t) => hood(t, -0.049)),
    0.001,
    scarlet,
  );
  const curved = (u, v) => [(u - 0.5) * 0.39, (v - 0.5) * 0.169, 0.006 + 0.018 * (2 * u - 1) ** 2];
  b.surface(36, 1, curved, 0xffffff, 0, canvasMap('cayenne-cluster', 1440, 626, scales));
  for (const side of [0, 1])
    b.tube(
      points(24, (t) => curved(t, side)),
      0.003,
      black,
    );
  b.build(cluster);
  const needles = [-0.125, 0].map((x, i) => {
    const length = i ? 0.061 : 0.045;
    b.box(0.44 * length, 0, 0, 1.08 * length, 0.0025, 0.001, 0xff3043, lit);
    b.cylinder(0, 0, 0.001, 0.005, 0.003, carbon, metal, 1, 16, PI / 2);
    return b.build(cluster, x, 0, i ? 0.009 : 0.023);
  });
  const readings = new T.Group();
  readings.rotation.y = PI / 2;
  cluster.add(readings);
  const digital = display(readings, -0.013, -0.031, 0, 0.072, 0.052, 288, 208, (g, { gear, speed }) => {
    g.fillStyle = '#080c14';
    g.fillRect(0, 0, 288, 208);
    readout(g, speed, 144, 76, 124);
    readout(g, 'km/h', 100, 164, 35, '#bec8d7');
    readout(g, gear, 210, 162, 48, '#ff4e4b');
  });
  let last,
    serial = 0;
  return {
    update(car) {
      const { speed, rpm, gear } = instruments(car);
      needles[0].rotation.z = PI * (1.27 - 1.54 * Math.min(1, speed / 300));
      needles[1].rotation.z = PI * (1.27 - (1.54 * rpm) / 8000);
      const kmh = Math.round(speed),
        label = gearText(gear);
      if (last === label + kmh) return;
      last = label + kmh;
      digital.update({ gear: label, speed: kmh }, (serial += 2));
    },
    dispose: digital.dispose,
  };
}

function steering(root, z, { mount, disc, ring }) {
  const wheel = mount(root, 0.382, -0.088, z, 0.284),
    b = new Batch();
  ring(b, 0, 0, 0, 0.173, 0.0195, leather);
  for (let i = 0; i < 88; i++) {
    const p = (t) => [0.158 * cos(t), 0.158 * sin(t), 0.0128];
    const a = (2 * PI * i) / 88;
    b.bar(p(a), p(a + 0.036), 0.00075, 0x85858a);
  }
  for (const s of sides) {
    b.ball(0.155 * s, 0.047, 0, 0.02, 0.041, 0.018, leather);
    trim(b, s * 0.109, -0.008, 0.004, 0.117, 0.064, 0.028, carbon, 0, s * 0.119);
    trim(b, s * 0.108, -0.008, 0.018, 0.099, 0.045, 0.012, black, 0, s * 0.119);
    for (let j = 0; j < 3; j++) {
      const x = s * (0.078 + 0.027 * j),
        y = -0.012 + j * 0.003;
      if (j === 1) {
        b.cylinder(x, y, 0.027, 0.007, 0.022, carbon, metal, 1, 14, 0, PI / 2);
        for (let k = -2; k <= 2; k++) b.box(x + k * 0.004, y, 0.034, 0.001, 0.006, 0.001, aluminium, metal);
      } else {
        trim(b, x, y, 0.025, 0.022, 0.026, 0.005, soft);
        b.box(x, y, 0.028, 0.009, 0.0016, 0.001, ice, lit);
        if (j === 0) b.box(x, y, 0.028, 0.0017, 0.009, 0.001, ice, lit);
      }
    }
    b.bar([0.067 * s, -0.028, 0.025], [0.144 * s, -0.024, 0.025], 0.0016, aluminium, metal);
    b.bar([0.047 * s, -0.041, 0], [0.016 * s, -0.157, 0], 0.014, carbon, metal);
    b.bar([0.061 * s, -0.033, 0.011], [0.024 * s, -0.156, 0.011], 0.003, aluminium, metal);
    b.bar([0.04 * s, -0.052, 0.011], [0.01 * s, -0.152, 0.011], 0.002, 0x60636a, metal);
    trim(b, 0.122 * s, 0.022, -0.037, 0.029, 0.101, 0.012, carbon, metal, -0.122 * s);
    b.box(0.119 * s, 0.054, -0.03, 0.011, 0.002, 0.001, ice, 1);
    if (s > 0) b.box(0.119, 0.054, -0.03, 0.002, 0.011, 0.001, ice, 1);
  }
  disc(b, 0, 0, 0.008, 0.075, 0.052, black);
  disc(b, 0, 0, 0.031, 0.068, 0.025, leather);
  ring(b, 0, 0, 0.04, 0.065, 0.002, carbon, metal);
  b.face(0, 0.005, 0.044, 0.038, 0.049, 'unit-road-cayenne-crest', 0xffffff, 0);
  // Mode dial on the lower right spoke.
  disc(b, 0.103, -0.066, 0.012, 0.021, 0.033, black);
  ring(b, 0.103, -0.066, 0.029, 0.019, 0.0024, aluminium, metal);
  disc(b, 0.103, -0.066, 0.03, 0.008, 0.003, carbon);
  b.box(0.103, -0.052, 0.031, 0.002, 0.005, 0.001, ice, lit);
  b.build(wheel);
  return wheel;
}

function pcm(g, station) {
  const gradient = g.createLinearGradient(0, 0, 890, 425);
  gradient.addColorStop(0, '#182332');
  gradient.addColorStop(1, '#080e1a');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 890, 425);
  for (const [i, v] of ['⌂', '➤', '♫', '⚙'].entries())
    readout(g, v, 46, 60 + i * 101, 42, i === 2 ? '#ff4350' : '#ccd8e8');
  g.fillStyle = '#597086';
  g.fillRect(90, 21, 2, 381);
  readout(g, 'Cayenne GTS', 320, 78, 44);
  // Car graphic on the PCM home screen.
  g.beginPath();
  g.moveTo(135, 246);
  g.lineTo(145, 186);
  g.bezierCurveTo(276, 91, 367, 132, 410, 191);
  g.bezierCurveTo(541, 207, 520, 236, 522, 264);
  g.lineTo(159, 268);
  g.closePath();
  const red = g.createLinearGradient(0, 147, 0, 271);
  red.addColorStop(0, '#fd5467');
  red.addColorStop(1, '#a40018');
  g.fillStyle = red;
  g.fill();
  g.fillStyle = '#111927';
  g.beginPath();
  g.moveTo(181, 184);
  g.bezierCurveTo(228, 142, 335, 124, 390, 191);
  g.fill();
  for (const x of [213, 446]) {
    g.beginPath();
    g.arc(x, 257, 42, 0, 2 * PI);
    g.fillStyle = '#05080b';
    g.fill();
    g.beginPath();
    g.arc(x, 257, 27, 0, 2 * PI);
    g.lineWidth = 6;
    g.strokeStyle = '#687181';
    g.stroke();
  }
  readout(g, 'V8   ·   AWD', 324, 353, 35, '#abb9ce');
  g.fillStyle = '#253343';
  g.beginPath();
  g.roundRect(558, 35, 301, 353, 25);
  g.fill();
  readout(g, station ? 'FM' : '♫', 706, 104, 41, '#a8c9ee');
  readout(g, ['—', '89.7', '96.4', '103.2'][station], 706, 201, 74);
  for (let i = 0; i < 25; i++) {
    const n = station ? 12 + 66 * sin(i * 0.92) ** 2 : 5;
    g.fillStyle = station ? '#e73c51' : '#8f9fae';
    g.fillRect(595 + 9 * i, 310 - n / 2, 5, n);
  }
}
function dashboard(root, z, { mount, ring, disc }) {
  const b = new Batch();
  trim(b, 0.822, -0.178, 0, 0.457, 0.337, 1.628, leather);
  trim(b, 0.728, -0.041, 0, 0.322, 0.091, 1.629, leather);
  trim(b, 0.734, -0.213, 0, 0.303, 0.113, 1.623, soft);
  b.bar([0.394, -0.092, z], [0.657, -0.226, z], 0.038, black);
  for (const s of sides) {
    b.bar([0.4, -0.074, z], [0.454, -0.05, z + 0.22 * s], 0.008, black);
    trim(b, 0.451, -0.051, z + 0.212 * s, 0.028, 0.027, 0.073, soft);
  }
  b.build(root);
  const dash = mount(root, 0.557, -0.079, 0, 0.183);
  trim(b, 0, 0, -0.034, 1.619, 0.197, 0.071, black);
  trim(b, 0.424, 0.001, 0.003, 0.493, 0.147, 0.014, black, paint);
  trim(b, 0.407, 0.049, 0.011, 0.417, 0.021, 0.018, carbon, metal);
  b.bar([-0.777, -0.093, 0.009], [0.759, -0.093, 0.009], 0.006, aluminium, metal);
  b.bar([-0.146, 0.089, 0.012], [0.706, 0.089, 0.012], 0.006, aluminium, metal);
  for (const s of sides) {
    const x = 0.743 * s;
    trim(b, x, 0.002, 0.002, 0.112, 0.211, 0.044, carbon, metal);
    trim(b, x, 0.002, 0.023, 0.083, 0.178, 0.017, black);
    for (let i = -3; i <= 3; i++) b.box(x, 0.001 + i * 0.021, 0.031, 0.071, 0.004, 0.006, carbon);
    b.box(x, 0, 0.036, 0.045, 0.005, 0.012, aluminium, metal);
    b.bar([x - s * 0.045, -0.082, 0.033], [x - s * 0.045, 0.083, 0.033], 0.003, aluminium, metal);
    trim(b, s * 0.083, -0.154, 0.008, 0.158, 0.063, 0.039, black);
    for (let i = -1; i <= 1; i++) b.box(s * 0.088, -0.154 + i * 0.016, 0.029, 0.126, 0.003, 0.009, carbon);
    b.box(s * 0.085, -0.154, 0.033, 0.075, 0.005, 0.013, aluminium, metal);
  }
  // Dash-mounted selector opposite the start switch.
  disc(b, -0.635, -0.032, 0.022, 0.022, 0.016, black);
  ring(b, -0.635, -0.032, 0.03, 0.022, 0.002, aluminium, metal);
  ring(b, -0.635, -0.032, 0.032, 0.009, 0.0013, ice, lit);
  b.box(-0.635, -0.022, 0.033, 0.002, 0.009, 0.001, ice, lit);
  trim(b, -0.177, 0, 0.018, 0.044, 0.096, 0.029, carbon, metal);
  trim(b, -0.177, 0.003, 0.038, 0.036, 0.063, 0.026, black);
  b.box(-0.177, 0.021, 0.052, 0.025, 0.004, 0.002, aluminium, metal);
  trim(b, 0.006, 0, 0.004, 0.311, 0.167, 0.018, black);
  b.face(
    0,
    -0.154,
    0.035,
    0.026,
    0.026,
    canvasMap('cayenne-hazard', 128, 128, (g) => {
      g.fillStyle = '#05070a';
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#ff283d';
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(64, 16);
      g.lineTo(110, 103);
      g.lineTo(18, 103);
      g.closePath();
      g.stroke();
    }),
  );
  b.build(dash);
  const screen = new T.Group();
  screen.rotation.y = PI / 2;
  dash.add(screen);
  const media = display(screen, -0.015, 0, 0.006, 0.293, 0.14, 890, 425, pcm);
  // Sport Chrono pod on the centre of the dash.
  const chrono = mount(root, 0.735, 0.033, 0, 0.149);
  b.ball(0, 0, -0.025, 0.07, 0.062, 0.067, soft);
  disc(b, 0, 0, 0.017, 0.05, 0.029, black);
  ring(b, 0, 0, 0.032, 0.049, 0.0025, aluminium, metal);
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6;
    b.bar([0.036 * cos(a), 0.036 * sin(a), 0.032], [0.043 * cos(a), 0.043 * sin(a), 0.032], 0.0012, ice, lit);
  }
  b.bar([0, 0, 0.034], [0.024, 0.029, 0.034], 0.0012, scarlet, lit);
  b.bar([0, 0, 0.034], [-0.022, 0.009, 0.034], 0.0015, ice, lit);
  b.build(chrono);
  return media;
}

function tunnel(root, { mount, ring, disc }) {
  const b = new Batch();
  trim(b, 0.257, -0.514, 0, 0.762, 0.302, 0.351, black);
  trim(b, 0.36, -0.364, 0, 0.444, 0.079, 0.31, soft, 0, 0.192);
  trim(b, -0.133, -0.376, 0, 0.421, 0.125, 0.309, leather);
  for (const s of sides) {
    const rail = [
      [0.061, -0.363, s * 0.151],
      [0.182, -0.275, s * 0.156],
      [0.409, -0.223, s * 0.155],
      [0.532, -0.246, s * 0.155],
    ];
    b.tube(rail, 0.025, leather, 0, 12);
    b.tube(
      rail.map(([x, y, z]) => [x, y + 0.016, z * 0.893]),
      0.0015,
      scarlet,
    );
    for (let j = 0; j < 3; j++) b.ball(...rail[j], 0.026, 0.026, 0.026, leather);
    b.bar([-0.269, -0.314, 0.112 * s], [0.026, -0.314, 0.112 * s], 0.0015, scarlet);
  }
  for (const s of sides) {
    b.cylinder(0.144, -0.374, s * 0.062, 0.055, 0.055, black, 0, 1, 32);
    b.cylinder(0.144, -0.346, s * 0.062, 0.051, 0.002, 0x05060a, 0, 1, 32);
    b.shape(
      new T.TorusGeometry(0.053, 0.003, 6, 40),
      0.144,
      -0.346,
      s * 0.062,
      1,
      1,
      1,
      aluminium,
      metal,
      '',
      PI / 2,
    );
  }
  b.build(root);
  const controls = mount(root, 0.383, -0.305, 0, 1.351);
  trim(b, 0, 0, -0.018, 0.247, 0.334, 0.055, carbon, metal);
  trim(b, 0, 0, 0.008, 0.235, 0.318, 0.023, black, paint);
  trim(b, 0, -0.084, 0.022, 0.181, 0.09, 0.01, soft);
  for (const s of sides) {
    b.bar([0.104 * s, -0.032, 0.025], [0.104 * s, 0.133, 0.025], 0.002, aluminium, metal);
    for (let i = 0; i < 4; i++) {
      const x = s * (0.023 + 0.02 * i);
      trim(b, x, 0.026, 0.021, 0.018, 0.028, 0.012, carbon);
      b.box(x, 0.029, 0.028, 0.008, 0.003, 0.001, ice, lit);
    }
    trim(b, 0.057 * s, 0.087, 0.023, 0.075, 0.022, 0.018, aluminium, metal);
    b.face(
      0.057 * s,
      0.124,
      0.026,
      0.055,
      0.026,
      canvasMap('cayenne-climate', 220, 104, (g) => {
        g.fillStyle = '#090b11';
        g.fillRect(0, 0, 220, 104);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        readout(g, '21.0°', 110, 52, 78);
      }),
    );
  }
  disc(b, 0, -0.007, 0.032, 0.019, 0.027, black);
  ring(b, 0, -0.007, 0.045, 0.019, 0.0024, aluminium, metal);
  b.build(controls);
}
function doors(root) {
  const b = new Batch();
  for (const s of sides) {
    for (const x of [-0.754, 0.231]) {
      trim(b, x, -0.293, 0.814 * s, 0.973, 0.512, 0.088, soft);
      trim(b, x, -0.089, 0.768 * s, 0.957, 0.091, 0.021, black, paint);
      trim(b, x - 0.084, -0.257, 0.742 * s, 0.517, 0.07, 0.097, leather);
      b.bar([x - 0.314, -0.224, s * 0.707], [x + 0.147, -0.224, s * 0.707], 0.0015, scarlet);
      b.bar([x - 0.467, -0.139, s * 0.755], [x + 0.423, -0.139, s * 0.755], 0.005, aluminium, metal);
      b.bar([x + 0.113, -0.108, s * 0.747], [x + 0.27, -0.087, s * 0.747], 0.011, aluminium, metal);
      b.bar([x + 0.164, -0.269, s * 0.713], [x + 0.343, -0.137, s * 0.753], 0.023, soft);
      for (let j = 0; j < 3; j++)
        b.box(x - 0.015 + 0.033 * j, -0.222, 0.726 * s, 0.022, 0.008, 0.025, carbon, metal);
      b.cylinder(x + 0.262, -0.379, 0.774 * s, 0.076, 0.018, black, 0, 1, 32, PI / 2);
    }
    trim(b, -0.357, -0.157, 0.804 * s, 0.098, 0.341, 0.086, black);
  }
  // Aluminium footrest and pedals.
  for (const [z, w] of [
    [-0.601, 0.069],
    [-0.449, 0.092],
    [-0.301, 0.054],
  ]) {
    trim(b, 0.581, -0.536, z, 0.025, 0.126, w, aluminium, metal, -0.36);
    for (let j = -2; j <= 2; j++)
      b.box(0.566 + j * 0.008, -0.535 + j * 0.022, z, 0.008, 0.007, w * 0.88, black);
  }
  b.build(root);
}
export function cayennePanel(root, { driverSide }, station, tools) {
  const media = dashboard(root, driverSide, tools);
  const cluster = instrumentsPanel(root, driverSide, tools);
  const wheel = steering(root, driverSide, tools);
  doors(root);
  tunnel(root, tools);
  let previous,
    serial = 0;
  return {
    update(car) {
      cluster.update(car);
      wheel.rotation.z = tools.wheelAngle(car);
      const fm = car.fm ?? station ?? 0;
      if (fm === previous) return;
      media.update(fm, (serial += 2));
      previous = fm;
    },
    dispose() {
      cluster.dispose();
      media.dispose();
    },
  };
}
