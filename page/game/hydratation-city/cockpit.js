import { cayennePanel } from './cayenne-cabin.js';
import { bentaygaPanel } from './bentayga-cabin.js';
import { classicPanel } from './classic-cabin.js';
import * as T from 'three';
import { trim as pad, display, readout } from './transport-detail.js';
import { Batch, canvasMap } from './models.js';
import { vezelPanel } from './vezel-cabin.js';
import { teslaPanel } from './tesla-cabin.js';
import { instruments, gearText } from './drivetrain.js';

const pi = Math.PI,
  sweep = 1.46 * pi;
const black = 0x0a0d12,
  charcoal = 0x242933,
  rubber = 0x151920,
  steel = 0xb6c1ca;
const lit = 1,
  metal = 3;

// Vehicle axes are +X forward, +Z right. The instrument and wheel groups
// have local +Z pointing back towards the driver and local +X to the right.
// Show driver input in the cabin even when road-wheel lock is tiny at speed.
function wheelAngle(car) {
  const speed = Math.abs(car.v);
  const ratio = 2.35 + 0.015 * speed * speed;
  return T.MathUtils.clamp(-(car.steer || 0) * ratio, -1.65, 1.65);
}

function mount(parent, x, y, z, rake) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.set(-rake, -pi / 2, 0, 'YXZ');
  parent.add(g);
  return g;
}
function ring(b, x, y, z, r, thickness, color, mode = 0) {
  b.shape(new T.TorusGeometry(r, thickness, 12, 72), x, y, z, 1, 1, 1, color, mode);
}
function disc(b, x, y, z, r, depth, color, mode = 0) {
  b.cylinder(x, y, z, r, depth, color, mode, 1, 64, pi / 2);
}

function dial(parent, x, tach, sport, coupe, classic = false, style = '') {
  const radius = 0.074;
  const max = tach ? (sport ? 9 : 8) : coupe ? 360 : sport ? 280 : 240;
  const count = tach ? max : max / (coupe ? 40 : 20);
  const amber = classic || style === 'supra';
  const ink = amber ? '#ffd785' : style === 'lancer' ? '#ff764c' : '#ffffff';
  const key = canvasMap(style + (classic ? 'classic-dial-' : 'dial-') + max, 512, 512, (ctx) => {
    ctx.translate(256, 256);
    const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 255);
    grad.addColorStop(0, '#131820');
    grad.addColorStop(0.8, style === 'gtr' && tach ? '#851712' : amber || style ? '#101011' : '#25313f');
    grad.addColorStop(1, '#070a0f');
    ctx.fillStyle = grad;
    ctx.fillRect(-256, -256, 512, 512);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= count * 5; i++) {
      const a = (i / (count * 5) - 0.5) * sweep;
      const major = i % 5 === 0;
      const red = tach && i / 5 >= (sport ? 7.8 : 6.4);
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = red ? '#ff4c3c' : amber ? '#ffcd6c' : major ? ink : '#9cbacf';
      ctx.fillRect(major ? -4 : -2, -242, major ? 8 : 4, major ? 32 : 16);
      ctx.restore();
      if (major) {
        ctx.font = 'bold 38px Arial';
        ctx.fillStyle = red ? '#ff6544' : ink;
        ctx.fillText(((i / 5) * max) / count, Math.sin(a) * 169, -Math.cos(a) * 169);
      }
    }
    ctx.font = 'bold 32px Arial';
    ctx.fillStyle = '#c7e3f7';
    ctx.fillText(tach ? '×1000' : 'km/h', 0, 102);
    if (tach) ctx.fillText('RPM', 0, 139);
  });
  const b = new Batch();
  disc(b, x, 0, 0, radius + 0.009, 0.022, rubber);
  ring(b, x, 0, 0.011, radius + 0.004, 0.004, steel, metal);
  ring(b, x, 0, 0.013, radius, 0.0013, classic ? 0x716955 : sport ? 0xff502e : 0x8ac1d8, lit);
  b.shape(new T.CircleGeometry(radius, 72), x, 0, 0.0115, 1, 1, 1, 0xffffff, lit, key);
  disc(b, x, 0, 0.022, 0.012, 0.007, steel, metal);
  disc(b, x, 0, 0.026, 0.009, 0.004, black);
  b.build(parent);
  const n = new Batch();
  n.box(0, 0.028, 0, 0.004, 0.097, 0.003, 0xff4021, lit);
  n.box(0, 0.041, 0.0016, 0.0011, 0.072, 0.0005, 0xffd47c, lit);
  const needle = n.build(parent, x, 0, 0.017);
  return (value) => {
    needle.rotation.z = sweep * (0.5 - Math.min(1, value / max));
  };
}

function steering(parent, accent, sport, badge) {
  const pivot = mount(parent, 0.39, -0.088, 0, 0.34);
  const b = new Batch();
  ring(b, 0, 0, 0, 0.177, 0.019, rubber);
  ring(b, 0, 0, 0.011, 0.164, 0.002, accent);
  for (const s of [-1, 1]) {
    b.ball(s * 0.164, 0.033, 0, 0.022, 0.043, 0.021, rubber);
    b.bar([s * 0.049, -0.007, 0], [s * 0.165, 0.014, 0], 0.021, charcoal, 0, 16);
    b.bar([s * 0.052, -0.026, 0.01], [s * 0.155, -0.006, 0.01], 0.004, steel, metal);
    b.bar([s * 0.047, -0.038, 0], [s * 0.014, -0.169, 0], 0.013, charcoal);
    b.bar([s * 0.051, -0.038, 0.011], [s * 0.018, -0.168, 0.01], 0.003, steel, metal);
    b.box(s * 0.104, 0.002, 0.02, 0.048, 0.027, 0.006, black);
    for (let i = -1; i <= 1; i++) b.box(s * 0.104 + i * 0.014, 0.003, 0.024, 0.007, 0.002, 0.001, steel, lit);
  }
  b.ball(0, -0.018, 0.003, 0.066, 0.051, 0.039, charcoal);
  if (badge) {
    b.face(0, -0.01, 0.044, badge === 'unit-road-gt' ? 0.043 : 0.061, 0.041, badge);
  } else {
    disc(b, 0, -0.006, 0.049, 0.021, 0.005, black);
    ring(b, 0, -0.006, 0.052, 0.02, 0.0018, steel, metal);
    for (const s of [-1, 1]) b.bar([0, 0.005, 0.053], [s * 0.013, -0.013, 0.053], 0.0025, steel, metal);
  }
  if (sport) b.box(0, 0.177, 0, 0.014, 0.039, 0.039, accent);
  const wheel = b.build(pivot);
  wheel.scale.set(1.23, 1.23, 1);
  return wheel;
}

function electricPanel(parent, cabin) {
  const b = new Batch();
  b.box(0.84, -0.175, 0, 0.65, 0.35, 1.63, charcoal);
  b.box(0.508, -0.098, 0, 0.024, 0.052, 1.59, 0x846849);
  b.box(0.49, -0.055, 0, 0.014, 0.007, 1.57, 0x9bedff, lit);
  b.bar([0.39, -0.092, cabin.driverSide], [0.66, -0.226, cabin.driverSide], 0.034, black, 0, 24);
  b.build(parent);
  const column = new T.Group();
  column.position.z = cabin.driverSide;
  parent.add(column);
  const wheel = mount(column, 0.391, -0.087, 0, 0.33);
  // Squared rim and paired touch pads on the stainless pickup.
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0, 0.132, 0],
        [s * 0.101, 0.132, 0],
        [s * 0.156, 0.108, 0],
        [s * 0.185, 0.055, 0],
        [s * 0.185, -0.063, 0],
        [s * 0.148, -0.118, 0],
        [s * 0.097, -0.131, 0],
        [0, -0.131, 0],
      ],
      0.02,
      rubber,
      0,
      12,
    );
    b.box(s * 0.116, 0, 0, 0.129, 0.049, 0.029, black);
    b.box(s * 0.126, 0, 0.017, 0.036, 0.025, 0.006, charcoal);
    b.bar([s * 0.059, -0.019, 0.014], [s * 0.16, -0.019, 0.014], 0.003, steel, metal);
    b.bar([s * 0.064, -0.027, 0], [s * 0.08, -0.131, 0], 0.012, charcoal);
  }
  b.box(0, -0.013, 0.004, 0.153, 0.089, 0.053, charcoal);
  const word = canvasMap('cyber-wheel', 384, 72, (g) => {
    g.fillStyle = '#15191f';
    g.fillRect(0, 0, 384, 72);
    g.font = 'bold 47px Arial';
    g.fillStyle = '#c4d3df';
    g.fillText('T  E  S  L  A', 59, 54);
  });
  b.face(0, 0, 0.032, 0.105, 0.021, word);
  b.build(wheel);
  const tablet = mount(parent, 0.478, 0.002, -0.066, 0.25);
  const frame = new Batch();
  frame.box(0, 0, 0, 0.396, 0.249, 0.02, black);
  frame.build(tablet);
  const screen = document.createElement('canvas');
  screen.width = 768;
  screen.height = 456;
  const ctx = screen.getContext('2d'),
    map = new T.CanvasTexture(screen);
  map.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(new T.PlaneGeometry(0.38, 0.23), new T.MeshBasicMaterial({ map }));
  face.position.z = 0.011;
  tablet.add(face);
  let last;
  return {
    update(car) {
      wheel.rotation.z = wheelAngle(car);
      const speed = Math.round(Math.abs(car.v) * 3.6),
        gear = gearText(car.v < -0.05 ? 'R' : car.fast ? 2 : 1);
      const status = car.auto ? 'AUTO' : gear;
      if (last === status + speed) return;
      last = status + speed;
      ctx.fillStyle = '#111e2d';
      ctx.fillRect(0, 0, 768, 456);
      ctx.fillStyle = '#dce9ee';
      ctx.font = 'bold 31px Arial';
      ctx.fillText(cabin.suv ? 'CYBERTRUCK' : 'T E S L A', 34, 56);
      ctx.fillStyle = car.auto ? '#3bf2c5' : '#88b8d2';
      ctx.font = 'bold 44px Arial';
      ctx.fillText(status, 35, 144);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 158px Arial';
      ctx.fillText(speed, 28, 310);
      ctx.font = '38px Arial';
      ctx.fillText('km/h', 38, 374);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(540 + side * 36, 70);
        ctx.lineTo(540 + side * 178, 428);
        ctx.lineWidth = 9;
        ctx.strokeStyle = car.auto ? '#31dfbb' : '#708eae';
        ctx.stroke();
      }
      ctx.fillStyle = '#f2f7ff';
      ctx.beginPath();
      ctx.roundRect(491, 204, 98, 178, 28);
      ctx.fill();
      ctx.fillStyle = '#26394d';
      ctx.fillRect(502, 241, 76, 105);
      map.needsUpdate = true;
    },
    dispose() {
      map.dispose();
      face.material.dispose();
    },
  };
}
// A compact, three-spoke rim, drilled spokes and the yellow horn button.
function classicSteering(parent) {
  const pivot = mount(parent, 0.397, -0.098, 0, 0.294);
  const b = new Batch();
  ring(b, 0, 0, 0, 0.192, 0.019, black);
  ring(b, 0, 0, 0.013, 0.18, 0.0018, 0x85664f);
  for (const angle of [-1.68, 1.68, pi]) {
    const at = (x, y, z) => [
      x * Math.cos(angle) - y * Math.sin(angle),
      x * Math.sin(angle) + y * Math.cos(angle),
      z,
    ];
    b.box(...at(0, 0.11, 0), 0.044, 0.164, 0.016, 0x34373a, 0, '', null, 0, 0, angle);
    for (let j = 0; j < 3; j++) disc(b, ...at(0, 0.079 + j * 0.031, 0.008), 0.008 + j * 0.001, 0.003, black);
  }
  disc(b, 0, 0, 0.008, 0.066, 0.031, 0x24272a);
  disc(b, 0, 0, 0.024, 0.054, 0.008, black);
  for (let i = 0; i < 6; i++)
    disc(
      b,
      0.047 * Math.cos((pi * i) / 3),
      0.047 * Math.sin((pi * i) / 3),
      0.029,
      0.0035,
      0.004,
      steel,
      metal,
    );
  ring(b, 0, 0, 0.03, 0.034, 0.003, steel, metal);
  disc(b, 0, 0, 0.032, 0.032, 0.004, 0xffbf04, lit);
  b.face(0, 0, 0.035, 0.043, 0.049, 'unit-f40-decal-emblem', 0x141416, 0);
  return b.build(pivot);
}

function classicInterior(parent, cabin, station) {
  const b = new Batch();
  const fabric = 0x383637,
    anthracite = 0x222024;
  b.box(0.817, -0.22, 0, 0.304, 0.391, 1.567, anthracite);
  b.box(0.806, -0.097, 0, 0.293, 0.16, 1.555, fabric);
  for (const [l, r] of [
    [-0.767, 0.13],
    [0.635, 0.768],
  ]) {
    b.box(0.597, -0.097, (l + r) / 2, 0.184, 0.16, r - l, fabric);
    b.bar([0.514, -0.051, l], [0.514, -0.051, r], 0.043, fabric, 0, 18);
  }
  b.box(0.51, -0.16, -0.29, 0.081, 0.166, 0.914, anthracite);
  b.box(0.464, -0.124, -0.39, 0.024, 0.101, 0.453, black);
  const plate = canvasMap('unit-f40-dashboard', 512, 96, (g) => {
    g.fillStyle = '#1b1a1e';
    g.fillRect(0, 0, 512, 96);
    g.font = 'italic 900 88px Arial';
    g.fillStyle = '#dad8d0';
    g.fillText('F40', 21, 81);
    g.fillStyle = '#cf2419';
    g.fillRect(200, 59, 288, 12);
  });
  b.face(0.451, -0.122, -0.393, 0.442, 0.083, plate, 0xffffff, 0, 0, -pi / 2);
  // Round vents with individually angled vanes.
  for (const z of [-0.688, -0.087, 0.047, 0.714]) {
    b.cylinder(0.471, -0.093, z, 0.066, 0.06, anthracite, 0, 1, 28, 0, pi / 2);
    b.cylinder(0.441, -0.093, z, 0.055, 0.007, black, 0, 1, 28, 0, pi / 2);
    for (let i = -2; i <= 2; i++) {
      const y = i * 0.018;
      b.box(
        0.435,
        y - 0.093,
        z,
        0.013,
        0.009,
        Math.sqrt(0.053 ** 2 - y * y) * 2,
        0x565758,
        0,
        '',
        null,
        0,
        0,
        -0.42,
      );
    }
    b.box(0.431, -0.093, z, 0.014, 0.017, 0.026, rubber);
  }
  b.box(0.483, -0.288, 0, 0.121, 0.231, 0.321, black);
  const radio = canvasMap('f40-fm-' + station, 512, 96, (g) => {
    g.fillStyle = '#211711';
    g.fillRect(0, 0, 512, 96);
    g.font = 'bold 73px monospace';
    g.fillStyle = '#ffb253';
    g.fillText('FM ' + (['—', '89.7', '96.4', '103.2'][station] ?? '—'), 10, 74);
    for (let i = 0; i < 9; i++) g.fillRect(369 + i * 15, 66 - i * 4, 9, 13 + i * 4);
  });
  b.face(0.421, -0.208, 0, 0.202, 0.041, radio, 0xffffff, lit, 0, -pi / 2);
  for (const s of [-1, 1]) b.cylinder(0.413, -0.21, 0.128 * s, 0.021, 0.042, 0x373538, 0, 1, 18, 0, pi / 2);
  for (let i = 0; i < 7; i++) {
    const z = 0.04 * (i - 3);
    b.box(0.414, -0.273, z, 0.029, 0.043, 0.034, 0x383638, 0, '', null, 0, 0, -0.15);
    b.box(0.397, -0.265, z, 0.009, 0.009, 0.019, i === 4 ? 0xff3a16 : 0xbab292, lit);
  }
  // Exposed shift gate and lever on the central tunnel.
  b.box(-0.061, -0.396, 0, 0.998, 0.197, 0.244, black);
  b.box(0.232, -0.287, 0, 0.237, 0.021, 0.168, steel, metal);
  for (const z of [-0.05, 0, 0.05]) b.box(0.232, -0.275, z, 0.182, 0.005, 0.021, black);
  b.box(0.232, -0.274, 0, 0.024, 0.005, 0.119, black);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) b.cylinder(0.232 + s * 0.096, -0.275, 0.069 * t, 0.005, 0.004, rubber);
  b.bar([0.399, -0.104, cabin.driverSide], [0.674, -0.201, cabin.driverSide], 0.034, black);
  for (const s of [-1, 1]) {
    b.bar([0.431, -0.096, cabin.driverSide], [0.455, -0.108, cabin.driverSide + s * 0.238], 0.01, rubber);
    b.box(0.455, -0.11, cabin.driverSide + s * 0.248, 0.043, 0.027, 0.061, black);
  }
  b.build(parent);
  b.bar([0, 0, 0], [0, 0.146, 0], 0.009, steel, metal, 16);
  b.ball(0, 0.151, 0, 0.039, 0.039, 0.039, black);
  const stick = b.build(parent, 0.232, -0.295, 0);
  return (gear) => {
    stick.rotation.z = gear === 1 ? 0.241 : -0.246;
    stick.position.z = gear === 'R' ? -0.05 : 0;
  };
}

function standardDashboard(parent, driverSide, accent, station, style) {
  const dash = new Batch();
  dash.box(0.87, -0.225, 0, 0.42, 0.46, 1.56, charcoal);
  dash.box(0.737, -0.106, -0.332, 0.403, 0.19, 0.886, rubber);
  dash.box(0.737, -0.106, 0.701, 0.403, 0.19, 0.145, rubber);
  dash.box(0.531, -0.015, 0.701, 0.144, 0.028, 0.145, charcoal);
  dash.box(0.809, -0.005, 0, 0.342, 0.031, 1.56, charcoal);
  dash.box(0.559, -0.005, -0.332, 0.16, 0.031, 0.886, charcoal);
  dash.bar([0.484, -0.005, -0.774], [0.484, -0.005, 0.111], 0.021, charcoal, 0, 24);
  dash.box(0.532, -0.155, -0.334, 0.012, 0.018, 0.875, accent);
  dash.box(0.532, -0.141, -0.334, 0.015, 0.006, 0.875, steel, metal);
  // Glovebox and recessed latch.
  dash.box(0.57, -0.28, -0.456, 0.028, 0.149, 0.487, rubber);
  dash.box(0.554, -0.246, -0.456, 0.012, 0.027, 0.107, black);
  dash.box(0.547, -0.24, -0.456, 0.011, 0.009, 0.099, steel, metal);
  for (const z of [-0.67, -0.087, 0.087, 0.7]) {
    if (style === 'gtr' && Math.abs(z) < 0.2) continue;
    if (style === 'rx7' || (style === 'supra' && Math.abs(z) < 0.2)) {
      const rim = style === 'rx7' ? steel : charcoal;
      dash.cylinder(0.498, -0.074, z, 0.065, 0.124, rim, metal, 1, 32, 0, pi / 2);
      dash.cylinder(0.437, -0.074, z, 0.058, 0.014, black, 0, 1, 32, 0, pi / 2);
      for (let i = -2; i <= 2; i++)
        dash.box(0.428, -0.074 + i * 0.018, z, 0.009, 0.005, 0.107 - 0.007 * i ** 2, charcoal);
      continue;
    }
    const w = Math.abs(z) < 0.2 ? 0.148 : 0.106;
    dash.box(0.5, -0.074, z, 0.08, 0.098, w + 0.014, steel, metal);
    dash.box(0.457, -0.074, z, 0.011, 0.092, w, black);
    for (let i = -2; i <= 2; i++) dash.box(0.449, -0.074 + i * 0.016, z, 0.014, 0.006, w - 0.006, 0x3c4249);
    dash.box(0.441, -0.074, z, 0.009, 0.012, 0.033, steel, metal);
  }
  if (style === 'supra') {
    // Continuous rounded surround from the binnacle to the shifter.
    dash.tube([[0.465, 0.014, 0.166], [0.445, 0.012, -0.128], [0.439, -0.023, -0.175],
      [0.423, -0.356, -0.175], [0.339, -0.441, -0.159]], 0.023, rubber, 0, 16);
  }
  if (style === 'gtr') pad(dash, 0.479, -0.045, 0, 0.101, 0.211, 0.36, black);
  dash.box(0.539, -0.29, 0, 0.198, 0.325, 0.368, rubber);
  dash.box(0.494, -0.074, 0, 0.082, 0.122, 0.346, black);
  dash.box(0.435, -0.219, 0, 0.019, 0.139, 0.326, black);
  const radio = canvasMap('radio' + station, 768, 288, (ctx) => {
    ctx.fillStyle = '#0a1721';
    ctx.fillRect(0, 0, 768, 288);
    ctx.fillStyle = '#86d3ed';
    ctx.font = 'bold 38px Arial';
    ctx.fillText('FM   0' + station, 45, 58);
    ctx.fillRect(42, 81, 674, 3);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 106px Arial';
    ctx.fillText(['—', '89.7', '96.4', '103.2'][station], 45, 203);
    ctx.font = 'bold 40px Arial';
    if (station) ctx.fillText('MHz', 324, 203);
    for (let i = 0; i < 22; i++) ctx.fillRect(408 + i * 14, 201, 8, -(18 + 74 * Math.sin(i * 0.53) ** 2));
  });
  dash.face(0.424, -0.219, 0, 0.305, 0.114, radio, 0xffffff, lit, 0, -pi / 2);
  for (const z of [-0.106, 0, 0.106]) {
    dash.cylinder(0.43, -0.336, z, 0.034, 0.043, steel, metal, 1, 32, 0, pi / 2);
    dash.cylinder(0.405, -0.336, z, 0.031, 0.013, black, 0, 1, 32, 0, pi / 2);
    dash.box(0.397, -0.315, z, 0.002, 0.017, 0.005, 0xa8eaff, lit);
  }
  dash.bar([0.395, -0.092, driverSide], [0.66, -0.226, driverSide], 0.034, black, 0, 24);
  dash.build(parent);
}

// The two displays share a bezel, with the media screen turned towards
// the driver. Only the cluster needs a dynamic texture.
function mustangPanel(parent, cabin, station) {
  const { driverSide } = cabin;
  const b = new Batch(),
    orange = 0xff562c;
  b.box(0.805, -0.217, 0, 0.453, 0.371, 1.639, charcoal);
  b.box(0.798, -0.039, 0, 0.434, 0.042, 1.646, rubber);
  b.bar([0.577, -0.05, -0.803], [0.577, -0.05, 0.803], 0.031, rubber);
  b.box(0.562, -0.178, 0, 0.125, 0.12, 1.568, black);
  b.box(0.495, -0.226, 0, 0.015, 0.009, 1.566, steel, metal);
  b.box(0.495, -0.235, 0, 0.01, 0.004, 1.567, orange, lit);
  for (const z of [-0.695, -0.095, 0.062, 0.7]) {
    b.box(0.493, -0.173, z, 0.015, 0.065, 0.138, 0x393d46);
    for (let k = -1; k <= 1; k++) b.box(0.481, -0.173 + k * 0.017, z, 0.015, 0.011, 0.134, black);
    b.box(0.468, -0.172, z, 0.016, 0.012, 0.048, steel, metal);
  }
  b.bar([0.378, -0.111, driverSide], [0.659, -0.248, driverSide], 0.042, black, 0, 16);
  b.box(0.53, -0.307, -0.01, 0.16, 0.135, 0.421, rubber);
  for (let i = -3; i <= 3; i++) {
    b.box(0.441, -0.271, 0.045 * i, 0.026, 0.041, 0.041, black);
    b.box(0.426, -0.267, 0.045 * i, 0.008, 0.005, 0.019, i === 0 ? orange : steel, lit);
  }
  for (const s of [-1, 1]) {
    b.cylinder(0.437, -0.273, 0.184 * s, 0.035, 0.054, steel, metal, 1, 24, 0, pi / 2);
    b.cylinder(0.407, -0.273, 0.184 * s, 0.029, 0.009, s > 0 ? 0xc92215 : black, 0, 1, 24, 0, pi / 2);
  }
  b.box(0.025, -0.423, 0, 0.92, 0.156, 0.3, rubber);
  b.box(-0.166, -0.337, 0, 0.329, 0.094, 0.296, charcoal);
  b.box(0.243, -0.342, 0.011, 0.29, 0.025, 0.192, steel, metal);
  b.box(0.243, -0.328, 0.011, 0.272, 0.015, 0.176, black);
  b.cylinder(0.221, -0.277, 0.011, 0.072, 0.099, rubber, 0, 0.37, 24);
  b.bar([0.221, -0.253, 0.011], [0.232, -0.178, 0.011], 0.024, steel, metal, 16);
  b.ball(0.238, -0.194, 0.011, 0.061, 0.039, 0.045, black);
  b.ball(0.244, -0.174, 0.011, 0.048, 0.024, 0.044, charcoal);
  b.bar([-0.017, -0.342, 0.118], [0.163, -0.268, 0.118], 0.019, black, 0, 16);
  b.build(parent);

  const radio = canvasMap('gt-media-' + station, 768, 388, (g) => {
    const grad = g.createLinearGradient(0, 0, 768, 388);
    grad.addColorStop(0, '#17395a');
    grad.addColorStop(0.67, '#06142a');
    grad.addColorStop(1, '#0a2644');
    g.fillStyle = grad;
    g.fillRect(0, 0, 768, 388);
    g.fillStyle = '#a1dafa';
    g.font = 'bold 32px Arial';
    g.fillText('FM', 32, 56);
    g.font = 'italic 900 30px Arial';
    g.fillText('M U S T A N G', 510, 56);
    g.fillStyle = '#487897';
    g.fillRect(32, 80, 704, 2);
    g.fillStyle = 'white';
    g.font = 'bold 95px Arial';
    g.fillText(['—', '89.7', '96.4', '103.2'][station], 29, 204);
    g.font = 'bold 30px Arial';
    if (station) g.fillText('MHz', 40, 249);
    // A small illuminated fastback on the radio display.
    g.save();
    g.translate(344, 130);
    g.beginPath();
    g.moveTo(0, 66);
    g.lineTo(75, 51);
    g.bezierCurveTo(172, 2, 209, -8, 290, 45);
    g.lineTo(377, 62);
    g.lineTo(385, 100);
    g.lineTo(2, 100);
    g.closePath();
    g.fillStyle = '#143553';
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = '#87e6ff';
    g.stroke();
    g.fillStyle = '#ff3c23';
    g.fillRect(3, 69, 26, 11);
    g.fillStyle = '#e1fbff';
    g.fillRect(342, 66, 36, 7);
    for (const x of [77, 309]) {
      g.beginPath();
      g.arc(x, 100, 32, 0, 2 * pi);
      g.fillStyle = '#051322';
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(x, 100, 18, 0, 2 * pi);
      g.strokeStyle = '#72add8';
      g.stroke();
    }
    g.restore();
    g.fillStyle = '#5898bc';
    g.fillRect(32, 291, 704, 2);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = station === i + 1 ? '#e2f6ff' : '#82afcc';
      g.font = 'bold 36px Arial';
      g.fillText(['89.7', '96.4', '103.2'][i], 67 + i * 246, 355);
      if (station === i + 1) g.fillRect(45 + i * 246, 376, 135, 5);
    }
  });
  const media = mount(parent, 0.512, -0.047, -0.016, 0.166);
  media.rotation.y += 0.172;
  b.box(0, 0, -0.018, 0.374, 0.212, 0.034, black);
  b.face(0, 0, 0.001, 0.351, 0.181, radio);
  b.build(media);
  const cluster = mount(parent, 0.546, -0.047, driverSide, 0.166);
  b.box(0, 0, -0.018, 0.435, 0.212, 0.034, black);
  b.build(cluster);
  const screen = document.createElement('canvas');
  screen.width = 800;
  screen.height = 352;
  const g = screen.getContext('2d'),
    map = new T.CanvasTexture(screen);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const readout = new T.Mesh(new T.PlaneGeometry(0.414, 0.181), new T.MeshBasicMaterial({ map }));
  readout.position.z = 0.001;
  cluster.add(readout);

  const wheel = mount(parent, 0.395, -0.097, driverSide, 0.298);
  // Flattened lower rim, thumb pads, metal spokes and shift paddles.
  const rim = (r, t, c, z) =>
    b.surface(
      72,
      8,
      (u, v) => {
        const a = 2 * pi * u,
          rad = r + t * Math.cos(2 * pi * v);
        return [
          rad * Math.cos(a),
          Math.max(-0.164, r * Math.sin(a)) + t * Math.cos(2 * pi * v) * Math.sin(a),
          z + t * Math.sin(2 * pi * v),
        ];
      },
      c,
    );
  rim(0.196, 0.021, rubber, 0);
  rim(0.182, 0.0024, 0xcd4227, 0.015);
  for (const s of [-1, 1]) {
    b.ball(s * 0.177, 0.041, 0, 0.024, 0.058, 0.023, rubber);
    b.box(s * 0.111, -0.008, 0, 0.153, 0.052, 0.036, charcoal);
    b.bar([s * 0.058, -0.041, 0.012], [s * 0.176, -0.026, 0.012], 0.006, steel, metal);
    b.bar([s * 0.033, -0.05, 0.003], [s * 0.016, -0.159, 0.001], 0.015, black);
    b.bar([s * 0.039, -0.054, 0.017], [s * 0.026, -0.159, 0.015], 0.005, steel, metal);
    b.box(s * 0.116, -0.004, 0.022, 0.078, 0.041, 0.012, black);
    b.box(s * 0.145, 0.018, -0.035, 0.024, 0.085, 0.012, 0x585f68, metal);
    for (const t of [-1, 0, 1]) {
      b.box(s * 0.116 + t * 0.023, 0.004, 0.03, 0.012, 0.005, 0.002, steel, lit);
      b.box(s * 0.116 + t * 0.023, -0.013, 0.03, 0.009, 0.003, 0.002, steel);
    }
  }
  disc(b, 0, -0.012, 0.016, 0.078, 0.051, charcoal);
  ring(b, 0, -0.012, 0.041, 0.074, 0.003, steel, metal);
  disc(b, 0, -0.012, 0.045, 0.07, 0.009, rubber);
  b.face(0, -0.011, 0.051, 0.099, 0.043, 'unit-gt-decal-pony', 0xffffff, 0);
  b.build(wheel);
  let last;
  return {
    update(car) {
      wheel.rotation.z = wheelAngle(car);
      const { speed, rpm, gear } = instruments(car);
      const k = Math.round(speed),
        tick = Math.round(rpm / 40);
      const key = gear + ':' + k + ':' + tick;
      if (last === key) return;
      last = key;
      const grad = g.createLinearGradient(0, 0, 0, 352);
      grad.addColorStop(0, '#041126');
      grad.addColorStop(1, '#183b59');
      g.fillStyle = grad;
      g.fillRect(0, 0, 800, 352);
      g.textAlign = 'center';
      for (const s of [-1, 1]) {
        const x = 400 + 209 * s;
        const value = s === 1 ? k / 400 : tick / 200;
        for (let j = 0; j <= 40; j++) {
          g.save();
          g.translate(x, 183);
          g.rotate((j / 40 - 0.5) * 1.43 * pi);
          g.fillStyle = j / 40 > value ? '#345877' : s < 0 && j >= 35 ? '#ff4021' : '#49c7ff';
          g.fillRect(-5, -111, 10, j % 5 === 0 ? 25 : 15);
          if (j % 5 === 0) {
            g.translate(0, -69);
            g.rotate(-((j / 40 - 0.5) * 1.43 * pi));
            g.fillStyle = s < 0 && j >= 35 ? '#ff5537' : '#c1edff';
            g.font = 'bold 21px Arial';
            g.fillText(s === 1 ? j * 10 : j / 5, 0, 8);
          }
          g.restore();
        }
        g.fillStyle = '#ecf6ff';
        g.font = s === 1 ? 'italic 900 39px Arial' : 'bold 39px Arial';
        g.fillText(s === 1 ? 'GT' : (tick / 25).toFixed(1), x, 198);
        g.font = 'bold 23px Arial';
        g.fillStyle = '#88c9f7';
        g.fillText(s === 1 ? 'km/h' : '×1000', x, 282);
      }
      g.fillStyle = '#6fdbff';
      g.font = 'bold 59px Arial';
      g.fillText(gearText(gear), 400, 114);
      g.fillStyle = 'white';
      g.font = 'bold 102px Arial';
      g.fillText(k, 400, 216);
      g.fillStyle = '#a4dafa';
      g.font = 'bold 34px Arial';
      g.fillText('km/h', 400, 261);
      map.needsUpdate = true;
    },
    dispose() {
      map.dispose();
      readout.material.dispose();
    },
  };
}

function evoDashboard(parent, cabin, station) {
  const orange = 0xff7104,
    ink = 0x101114,
    graphite = 0x32343a;
  const { driverSide } = cabin;
  const b = new Batch();
  b.box(0.848, -0.209, 0, 0.461, 0.358, 1.62, rubber);
  b.box(0.887, -0.032, 0, 0.534, 0.05, 1.63, ink);
  b.box(0.584, -0.117, -0.395, 0.129, 0.174, 0.765, graphite);
  b.tube(
    [
      [0.525, -0.119, -0.78],
      [0.521, -0.145, -0.281],
      [0.519, -0.096, -0.141],
    ],
    0.007,
    orange,
  );
  b.tube(
    [
      [0.53, -0.122, -0.78],
      [0.526, -0.148, -0.281],
      [0.524, -0.099, -0.141],
    ],
    0.013,
    ink,
  );
  b.face(0.517, -0.078, -0.418, 0.272, 0.052, 'unit-evo-decal-script', 0xffffff, 0, 0, -pi / 2);
  // Air vents, individual vanes and the row of aircraft-style switches.
  for (const z of [-0.688, -0.089, 0.071, 0.702]) {
    const hole = mount(parent, 0.519, -0.051, z, 0.217);
    const h = new Batch();
    for (const [r, d, c] of [
      [0.071, 0, 0x686a6e],
      [0.065, 0.005, black],
    ]) {
      h.cylinder(0, 0, d, r, 0.045, c, 0, 1, 6, pi / 2);
    }
    for (const i of [-1, 0, 1]) h.box(0, 0.026 * i, 0.031, i === 0 ? 0.117 : 0.087, 0.008, 0.016, graphite);
    h.box(0, 0, 0.039, 0.043, 0.006, 0.011, steel, metal);
    const outlet = h.build(hole);
    outlet.scale.set(1.206, 0.727, 1);
  }
  b.box(0.557, -0.166, 0, 0.176, 0.186, 0.369, ink);
  for (let i = -3; i <= 3; i++) {
    const z = 0.043 * i;
    b.box(0.46, -0.133, z, 0.048, 0.047, 0.038, black);
    b.box(0.433, -0.119, z, 0.02, 0.013, 0.029, i === 0 ? 0xd72017 : steel, metal);
    b.box(0.427, -0.144, z, 0.003, 0.005, 0.013, i === 0 ? 0xff3515 : 0xfff7ec, lit);
  }
  b.box(0.057, -0.385, 0, 1.02, 0.159, 0.33, ink);
  b.box(-0.163, -0.292, 0, 0.428, 0.102, 0.315, charcoal);
  for (const s of [-1, 1]) {
    b.tube(
      [
        [-0.33, -0.246, s * 0.134],
        [0.054, -0.246, s * 0.134],
        [0.246, -0.271, s * 0.141],
        [0.486, -0.128, s * 0.153],
      ],
      0.006,
      orange,
    );
    b.bar([0.056, -0.269, s * 0.151], [0.24, -0.284, s * 0.15], 0.016, graphite);
    b.bar([0.246, -0.284, s * 0.15], [0.472, -0.138, s * 0.161], 0.015, steel, metal);
  }
  b.box(0.151, -0.291, 0, 0.22, 0.044, 0.283, black);
  // Red flip cover over the start switch.
  b.cylinder(0.174, -0.256, 0, 0.057, 0.019, steel, metal, 1, 8);
  b.cylinder(0.174, -0.247, 0, 0.049, 0.018, black, 0, 1, 8);
  b.box(0.161, -0.227, 0, 0.096, 0.024, 0.081, 0xd81508, 0, '', null, 0, 0, 0.201);
  for (const s of [-1, 1]) {
    b.box(0.147, -0.231, 0.037 * s, 0.074, 0.031, 0.009, 0xb8170f, 0, '', null, 0, 0, 0.23);
    b.box(0.162, -0.215, 0.018 * s, 0.062, 0.003, 0.003, 0xf5280f, 0, '', null, 0, 0, 0.201);
  }
  b.box(0.159, -0.215, 0, 0.031, 0.003, 0.016, black, 0, '', null, 0, 0, 0.201);
  for (const s of [-1, 1]) b.box(0.151, -0.262, s * 0.096, 0.115, 0.019, 0.039, graphite);
  b.bar([0.38, -0.115, driverSide], [0.633, -0.224, driverSide], 0.041, black, 0, 24);
  b.build(parent);

  const consolePanel = mount(parent, 0.341, -0.228, 0, 0.915);
  const media = canvasMap('evo-fm-' + station, 512, 624, (g) => {
    g.fillStyle = '#0c1015';
    g.fillRect(0, 0, 512, 624);
    g.fillStyle = '#ff8516';
    g.font = 'italic bold 40px Arial';
    g.fillText('EVO', 27, 75);
    g.textAlign = 'right';
    g.fillStyle = '#fbfcff';
    g.font = 'bold 29px Arial';
    g.fillText('FM', 478, 75);
    g.fillStyle = '#40434a';
    g.fillRect(28, 96, 456, 3);
    g.textAlign = 'center';
    // Glowing spectrum, with the current preset highlighted below it.
    for (let i = 0; i < 37; i++) {
      const h = station ? 12 + Math.sin(i * 0.61) ** 2 * 92 * Math.sin((i * pi) / 36) : 6;
      g.fillStyle = i % 3 === 0 ? '#ffcb6f' : '#ff7708';
      g.fillRect(34 + i * 12, 255 - h, 7, h);
    }
    const fm = ['—', '89.7', '96.4', '103.2'][station];
    g.fillStyle = '#fff';
    g.font = 'bold 109px Arial';
    g.fillText(fm, 256, 385);
    g.fillStyle = '#a1b3c3';
    g.font = 'bold 31px Arial';
    if (station) g.fillText('MHz', 256, 433);
    for (let i = 1; i <= 3; i++) {
      const x = 256 + (i - 2) * 155;
      g.fillStyle = i === station ? '#ff790a' : '#323740';
      g.fillRect(x - 66, 502, 132, 77);
      g.fillStyle = station === i ? '#161618' : 'white';
      g.font = 'bold 36px Arial';
      g.fillText(['89.7', '96.4', '103.2'][i - 1], x, 554);
    }
  });
  b.box(0, 0, -0.027, 0.282, 0.29, 0.048, black);
  b.face(0, 0, 0.001, 0.219, 0.258, media);
  b.build(consolePanel);

  const cluster = mount(parent, 0.547, -0.049, driverSide, 0.265);
  const hood = [
    [-0.246, -0.097, -0.004],
    [-0.246, 0.048, 0.013],
    [-0.182, 0.114, 0.068],
    [0.182, 0.114, 0.068],
    [0.246, 0.048, 0.013],
    [0.246, -0.097, -0.004],
  ];
  b.box(0, 0, -0.031, 0.476, 0.192, 0.055, black);
  b.surface(5, 1, (u, v, i) => [hood[i][0], hood[i][1], T.MathUtils.lerp(-0.128, hood[i][2], v)], graphite);
  b.tube(hood, 0.013, ink);
  b.tube(
    hood.map(([x, y, z]) => [x, y - 0.008, z + 0.009]),
    0.003,
    orange,
  );
  b.build(cluster);
  const canvas = document.createElement('canvas');
  canvas.width = 864;
  canvas.height = 376;
  const g = canvas.getContext('2d'),
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const screen = new T.Mesh(new T.PlaneGeometry(0.431, 0.176), new T.MeshBasicMaterial({ map }));
  screen.position.set(0, -0.017, 0.002);
  cluster.add(screen);
  const wheel = mount(parent, 0.39, -0.119, driverSide, 0.28);
  // Fitted lower grip, perforated spokes, thumb switches and the bull shield.
  const grip = (r, thickness, z, c) =>
    b.surface(
      64,
      9,
      (u, v) => {
        const a = u * 2 * pi,
          d = thickness * Math.cos(v * 2 * pi);
        return [
          (r + d) * Math.cos(a),
          Math.max(-r * 0.824, r * Math.sin(a)) + d * Math.sin(a),
          z + thickness * Math.sin(v * 2 * pi),
        ];
      },
      c,
    );
  grip(0.202, 0.021, 0, ink);
  grip(0.187, 0.002, 0.015, orange);
  for (const s of [-1, 1]) {
    b.ball(0.174 * s, 0.034, 0.001, 0.023, 0.053, 0.023, rubber);
    b.bar([s * 0.061, -0.022, 0], [s * 0.184, 0.012, 0], 0.028, graphite);
    b.bar([s * 0.052, -0.052, 0.01], [s * 0.176, -0.019, 0.01], 0.006, steel, metal);
    b.bar([s * 0.045, -0.06, 0.004], [s * 0.018, -0.16, 0.004], 0.014, graphite);
    b.bar([s * 0.044, -0.053, 0.021], [s * 0.025, -0.158, 0.021], 0.005, steel, metal);
    b.box(0.118 * s, -0.005, 0.026, 0.062, 0.036, 0.019, black);
    b.cylinder(0.109 * s, -0.004, 0.038, 0.012, 0.014, 0x77787b, metal, 1, 16, pi / 2);
    b.box(0.138 * s, 0.002, 0.038, 0.011, 0.003, 0.002, 0xfff7ec, lit);
    b.box(0.138 * s, -0.011, 0.038, 0.011, 0.003, 0.002, 0xfff7ec, lit);
    b.bar([s * 0.157, 0.011, -0.031], [s * 0.142, 0.067, -0.035], 0.011, graphite);
  }
  b.cylinder(0, -0.015, 0.019, 0.084, 0.047, graphite, 0, 1, 6, pi / 2);
  b.cylinder(0, -0.015, 0.04, 0.075, 0.019, ink, 0, 1, 6, pi / 2);
  b.face(0, -0.015, 0.051, 0.057, 0.065, 'unit-evo-decal-shield', 0xffffff, 0);
  b.box(0, -0.12, 0.025, 0.044, 0.061, 0.021, black);
  b.box(0, -0.116, 0.039, 0.041, 0.021, 0.012, 0xdf2b13, 2);
  b.box(0, 0.202, 0, 0.014, 0.044, 0.044, orange);
  b.build(wheel);

  let last;
  return {
    update(car) {
      wheel.rotation.z = wheelAngle(car);
      const { speed, rpm, gear } = instruments(car);
      const km = Math.round(speed),
        tick = Math.round(rpm / 50);
      const key = gear + ':' + km + ':' + tick;
      if (last === key) return;
      last = key;
      g.fillStyle = '#080b10';
      g.fillRect(0, 0, 864, 376);
      g.textAlign = 'center';
      const gold = '#ffac22';
      for (let i = 0; i <= 54; i++) {
        g.save();
        g.translate(432, 201);
        g.rotate((i / 54 - 0.5) * 1.51 * pi);
        const active = i <= tick * 0.3,
          hot = i >= 46;
        g.fillStyle = hot ? '#f32b14' : active ? gold : '#3e464e';
        g.fillRect(-5, -176, 10, 20);
        g.fillStyle = hot ? '#ff5333' : active ? 'white' : '#97a6b8';
        g.fillRect(-2, -151, 4, i % 6 === 0 ? 17 : 7);
        if (i % 6 === 0) {
          g.translate(0, -112);
          g.rotate(-(i / 54 - 0.5) * 1.51 * pi);
          g.font = 'italic bold 34px Arial';
          g.fillText(i / 6, 0, 12);
        }
        g.restore();
      }
      g.fillStyle = gold;
      g.font = 'italic 900 73px Arial';
      g.fillText(gearText(gear), 428, 182);
      g.fillStyle = 'white';
      g.font = 'bold 85px Arial';
      g.fillText(km, 432, 266);
      g.fillStyle = '#abbcca';
      g.font = 'bold 26px Arial';
      g.fillText('km/h', 432, 299);
      g.fillStyle = '#ff8c15';
      g.font = 'italic 900 39px Arial';
      g.fillText('EVO', 192, 236);
      g.font = 'bold 32px Arial';
      g.fillText('V10', 672, 236);
      g.fillStyle = '#e0ecf5';
      g.font = 'bold 24px Arial';
      g.fillText('RPM × 1000', 192, 273);
      g.fillText('5.2', 672, 273);
      map.needsUpdate = true;
    },
    dispose() {
      map.dispose();
      screen.material.dispose();
    },
  };
}


function fordPanel(parent, { driverSide }, station) {
  const b = new Batch();
  pad(b, 0.861, -0.151, 0, 0.556, 0.258, 1.515, rubber);
  pad(b, 0.601, -0.082, 0, 0.174, 0.107, 1.504, charcoal);
  pad(b, 0.539, -0.121, 0, 0.048, 0.019, 1.497, steel, metal);
  pad(b, 0.532, -0.127, 0, 0.051, 0.007, 1.501, 0x4186e2, lit);
  b.bar([0.39, -0.098, driverSide], [0.66, -0.226, driverSide], 0.034, black, 0, 24);
  pad(b, 0.584, -0.177, -0.039, 0.219, 0.212, 0.289, black);
  pad(b, 0.31, -0.332, -0.018, 0.485, 0.146, 0.18, charcoal, 0, 0.244);
  for (const z of [-0.655, -0.202, 0.125, 0.676]) {
    b.bar([0.506, -0.08, z], [0.554, -0.08, z], 0.051, steel, metal, 24);
    b.bar([0.499, -0.08, z], [0.512, -0.08, z], 0.044, black, 0, 24);
    for (let j = -2; j <= 2; j++) b.box(0.498, -0.08 + j * 0.013, z, 0.011, 0.005, 0.077, charcoal);
  }
  for (const s of [-1, 1]) {
    b.bar([0.093, -0.292, s * 0.089], [0.472, -0.197, s * 0.089], 0.008, steel, metal);
    b.cylinder(0.288, -0.23, s * 0.043, 0.036, 0.044, rubber, 0, 1, 24);
    b.cylinder(0.288, -0.205, s * 0.043, 0.031, 0.012, steel, metal, 1, 24);
  }
  b.build(parent);
  const displayMount = mount(parent, 0.483, -0.093, -0.042, 0.193);
  const fm = canvasMap('ford-screen-' + station, 540, 348, (g) => {
    g.fillStyle = '#081729';
    g.fillRect(0, 0, 540, 348);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    readout(g, 'FM', 71, 53, 39, '#60c1fa');
    readout(g, ['—', '89.7', '96.4', '103.2'][station], 355, 77, 76);
    for (let i = 0; i < 53; i++) {
      const h = station ? 21 + Math.sin(0.75 * i) ** 2 * 118 : 6;
      g.fillStyle = '#518bff';
      g.fillRect(11 + i * 9.8, 220 - h / 2, 6, h);
    }
    readout(g, 'GT', 65, 307, 46);
  });
  pad(b, 0, 0, 0, 0.241, 0.165, 0.042, black);
  b.face(0, 0, 0.022, 0.215, 0.139, fm);
  for (const s of [-1, 1]) disc(b, s * 0.073, -0.117, 0.029, 0.026, 0.029, steel, metal);
  b.build(displayMount);
  const cluster = mount(parent, 0.492, -0.052, driverSide, 0.265);
  pad(b, 0, 0, -0.014, 0.411, 0.158, 0.074, black);
  pad(b, 0, 0.074, 0.003, 0.426, 0.017, 0.093, rubber);
  b.build(cluster);
  const screen = new T.Group();
  screen.rotation.y = pi / 2;
  cluster.add(screen);
  const lcd = display(screen, -0.025, 0, 0, 0.379, 0.137, 820, 296, (g, { speed, rpm, gear }) => {
    const progress = Math.min(1, rpm / 8000);
    for (let i = 0; i < 40; i++) {
      const x = 31 + i * 19.4;
      g.fillStyle = i / 40 < progress ? (i >= 34 ? '#fe3721' : '#60befc') : '#203348';
      g.fillRect(x, 35, 15, 39);
      if (i % 5 === 0) readout(g, i / 5, x, 19, 24);
    }
    readout(g, gearText(gear), 224, 145, 58, '#70c7ff');
    readout(g, Math.round(speed), 406, 141, 106);
    readout(g, 'km/h', 591, 148, 32, '#bdcedc');
  });
  const wheel = mount(parent, 0.389, -0.092, driverSide, 0.294);
  for (const s of [-1, 1]) {
    b.tube(
      [
        [0, 0.146, 0],
        [0.091 * s, 0.146, 0],
        [0.146 * s, 0.116, 0],
        [0.176 * s, 0.066, 0],
        [0.176 * s, -0.056, 0],
        [0.142 * s, -0.117, 0],
        [0.104 * s, -0.143, 0],
        [0, -0.143, 0],
      ],
      0.021,
      rubber,
      0,
      12,
    );
    pad(b, 0.116 * s, -0.008, 0, 0.103, 0.073, 0.039, black, 0, -s * 0.163);
    pad(b, 0.127 * s, 0.028, -0.049, 0.036, 0.166, 0.012, steel, metal, -s * 0.125);
    b.bar([s * 0.073, -0.014, 0.008], [s * 0.04, -0.127, 0.008], 0.013, charcoal);
    b.bar([s * 0.068, -0.019, 0.018], [s * 0.037, -0.128, 0.018], 0.004, steel, metal);
    for (let j = 0; j < 3; j++)
      disc(b, (0.082 + j * 0.028) * s, 0.002, 0.024, 0.01, 0.009, [0x1582ea, 0xff5136, steel][j]);
    disc(b, 0.106 * s, -0.031, 0.023, 0.017, 0.015, steel, metal);
    disc(b, 0.106 * s, -0.031, 0.031, 0.013, 0.006, black);
  }
  pad(b, 0, -0.008, 0.004, 0.154, 0.124, 0.063, charcoal);
  b.face(0, 0, 0.037, 0.074, 0.031, 'unit-road-oval');
  b.box(0, 0.146, 0, 0.018, 0.043, 0.043, 0x429aff);
  b.build(wheel);
  let time = 0;
  return {
    update(car, dt) {
      wheel.rotation.z = wheelAngle(car);
      time += dt;
      lcd.update(instruments(car), time * 60);
    },
    dispose: lcd.dispose,
  };
}

// Centre tachometer with a separate speedometer and gear display.
// Both needles use the same drivetrain readings as the HUD.
function sportDials(cluster, cabin) {
  const style = cabin.gaugeStyle;
  const side = style === 'rx7' || style === 'gtr' ? -1 : 1;
  const b = new Batch();
  disc(b, -side * 0.166, 0, 0, 0.072, 0.015, black);
  ring(b, -side * 0.166, 0, 0.01, 0.071, 0.004, steel, metal);
  b.build(cluster);
  function gauge(x, scale, tach) {
    const group = new T.Group();
    group.position.x = x;
    group.scale.setScalar(scale);
    cluster.add(group);
    return dial(group, 0, tach, true, cabin.coupe, false, style);
  }
  return {
    speed: gauge(side * 0.166, 0.856, false),
    revs: gauge(0, style === 'lancer' ? 1 : 1.102, true),
    displayX: -side * 0.166,
  };
}

function performanceMonitor(parent) {
  return display(parent, 0.427, -0.045, 0, 0.314, 0.16, 640, 320, (ctx, reading) => {
    ctx.fillStyle = '#171820';
    ctx.fillRect(0, 0, 640, 320);
    for (const [x, label, value, limit] of [
      [164, 'RPM', Math.round(reading.rpm), 9000],
      [476, 'km/h', Math.round(reading.speed), 360],
    ]) {
      for (let i = 0; i < 40; i++) {
        const angle = pi * (0.75 + 1.5 * i / 40);
        ctx.beginPath();
        ctx.arc(x, 155, 114, angle, angle + 0.09);
        ctx.lineWidth = 19;
        ctx.strokeStyle = i / 40 < value / limit ? (i > 31 ? '#fa4425' : '#ecf6ff') : '#454952';
        ctx.stroke();
      }
      readout(ctx, value, x, 154, 64);
      readout(ctx, label, x, 240, 32, '#ffa448');
    }
  });
}

function panel(parent, cabin, station) {
  if (cabin.classic)
    return classicPanel(parent, cabin.classic, station, { Batch, map: canvasMap, mount, ring, disc, wheelAngle });
  if (cabin.cayenne) return cayennePanel(parent, cabin, station, { mount, wheelAngle, ring, disc });
  if (cabin.bentayga) return bentaygaPanel(parent, cabin, station, mount, wheelAngle);
  if (cabin.fordGT) return fordPanel(parent, cabin, station);
  if (cabin.vezel) return vezelPanel(parent, cabin, station, mount);
  if (cabin.evo) return evoDashboard(parent, cabin, station);
  if (cabin.mustang) return mustangPanel(parent, cabin, station);
  if (cabin.model3 || cabin.modelY) return teslaPanel(parent, cabin, station, mount);
  if (cabin.electric) return electricPanel(parent, cabin);
  const { sport, driverSide, suv, f40 } = cabin;
  const shift = f40 && classicInterior(parent, cabin, station);
  const accent = cabin.accent ?? (sport ? 0xd23726 : suv ? 0x9e6544 : 0x5c849a);
  if (!f40) standardDashboard(parent, driverSide, accent, station, cabin.gaugeStyle);
  const monitor = cabin.gaugeStyle === 'gtr' ? performanceMonitor(parent) : null;
  // Wrap the instrument binnacle around the two dials.
  const cluster = mount(parent, f40 ? 0.559 : 0.586, -0.08, driverSide, 0.32);
  const hood = new Batch();
  hood.box(0, 0, -0.054, 0.506, 0.202, 0.11, black);
  for (const s of [-1, 1]) hood.box(0.248 * s, 0, 0.032, 0.012, 0.21, 0.097, rubber);
  hood.box(0, -0.105, 0.02, 0.504, 0.012, 0.096, rubber);
  hood.box(0, 0.114, 0.012, 0.506, 0.019, 0.155, charcoal);
  hood.bar([-0.25, 0.114, 0.089], [0.25, 0.114, 0.089], 0.01, rubber);
  if (f40) hood.box(0, -0.116, -0.017, 0.493, 0.044, 0.09, black);
  hood.build(cluster);
  const spacing = f40 ? 0.116 : 0.121;
  const { speed, revs, displayX } = cabin.gaugeStyle
    ? sportDials(cluster, cabin)
    : {
        speed: dial(cluster, spacing, false, sport, cabin.coupe, f40),
        revs: dial(cluster, -spacing, true, sport, cabin.coupe, f40),
        displayX: 0,
      };
  // Digital speed and gear.
  const screen = document.createElement('canvas');
  screen.width = 144;
  screen.height = 256;
  const ctx = screen.getContext('2d');
  const map = new T.CanvasTexture(screen);
  map.colorSpace = T.SRGBColorSpace;
  const readout = new T.Mesh(new T.PlaneGeometry(0.071, 0.126), new T.MeshBasicMaterial({ map }));
  readout.position.set(displayX, 0, displayX ? 0.012 : 0.005);
  if (displayX) readout.scale.setScalar(0.87);
  cluster.add(readout);
  let last;
  function digital(speed, gear, label) {
    const k = Math.round(speed);
    const text = label ?? gearText(gear);
    if (last === text + k) return;
    last = text + k;
    ctx.fillStyle = f40 ? '#151210' : '#09131e';
    ctx.fillRect(0, 0, 144, 256);
    ctx.fillStyle = f40 ? '#ffae54' : '#81def5';
    ctx.textAlign = 'center';
    ctx.font = 'bold 50px Arial';
    ctx.fillText(text, 72, 59);
    ctx.fillRect(16, 78, 112, 3);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 80px Arial';
    ctx.fillText(k, 72, 165, 138);
    ctx.font = 'bold 34px Arial';
    ctx.fillText('km/h', 72, 209);
    map.needsUpdate = true;
  }
  const column = new T.Group();
  column.position.z = driverSide;
  parent.add(column);
  const badge = cabin.badge ?? (cabin.profile && !cabin.taxi ? (sport ? 'unit-road-gt' : 'unit-road-tri') : null);
  const wheel = f40 ? classicSteering(column) : steering(column, accent, sport, badge);
  let rpm, time = 0;
  return {
    update(car, dt) {
      const reading = instruments(car);
      time += dt;
      monitor?.update(reading, time * 60);
      wheel.rotation.z = car.wheelAngle ?? wheelAngle(car);
      rpm = T.MathUtils.damp(rpm ?? reading.rpm, reading.rpm, 16, dt);
      speed(reading.speed);
      revs(rpm / 1000);
      digital(reading.speed, reading.gear, car.gearLabel);
      if (shift) shift(reading.gear);
    },
    dispose() {
      monitor?.dispose();
      map.dispose();
      readout.material.dispose();
    },
  };
}

function interior(parent, cabin, side) {
  const { belt, roof, profile, driverSide, upholstery, sport, suv } = cabin;
  const b = new Batch();
  const lining = sport ? 0x252731 : 0x706d65;
  const top = roof - belt;
  const seat = sport ? 0x3e3238 : upholstery;
  const piping = cabin.accent ?? (sport ? 0xad3026 : 0x9c8c7b);
  const rear = cabin.fordGT ? -0.772 : cabin.hilux ? -0.873 : suv ? -1.33 : -1.12;
  b.box(-0.28, -0.565, 0, 2.37, 0.061, 1.59, black);
  if (cabin.hilux) {
    // Bridge the wide cowl and stop the parcel shelf at the cab wall.
    b.box(1.112, -0.033, 0, 0.375, 0.078, 1.704, charcoal);
    b.box(-0.943, 0.013, 0, 0.192, 0.084, 1.625, rubber);
  } else b.box(rear - 0.24, 0, 0, 0.55, 0.051, 1.59, rubber);
  if (!cabin.fordGT) b.box(-0.86, -0.324, 0, 0.49, 0.157, 1.48, seat);
  b.box(rear, -0.145, 0, 0.13, 0.39, cabin.fordGT ? 1.109 : 1.5, seat, 0, '', null, 0, 0, 0.17);
  b.box(0.01, -0.418, 0, 0.82, 0.19, 0.307, rubber);
  b.box(-0.19, -0.302, 0, 0.432, 0.11, 0.288, seat);
  b.box(0.206, -0.311, 0, 0.291, 0.025, 0.201, steel, metal);
  b.box(0.206, -0.296, 0, 0.262, 0.012, 0.168, black);
  b.bar([0.213, -0.29, 0], [0.194, -0.165, 0], 0.022, steel, metal);
  b.ball(0.194, -0.162, 0, 0.06, 0.038, 0.044, rubber);
  const edge = profile.slice(2, cabin.taxi ? 10 : 7).map(([x, y, w]) => [x, y - belt - 0.025, w]);
  // Follow the curved roof above the low seats so the headliner stays clear of the windscreen.
  const crown = cabin.gaugeStyle ? roof - profile[4][1] : 0;
  b.surface(crown ? 10 : 1, edge.length - 1, (u, v, i, j) => {
    const q = 1 - 2 * u;
    return [edge[j][0], edge[j][1] + crown * (1 - q * q), q * edge[j][2]];
  }, lining);
  for (const s of [-1, 1]) {
    const frame = profile.map(([x, y, w]) => [x, y - belt - 0.022, s * (w - 0.017)]);
    b.tube(frame, 0.027, lining, 0, 12);
    b.tube(frame.slice(6), 0.037, charcoal, 0, 12);
    b.bar([-0.46, 0, 0.809 * s], [-0.54, top - 0.039, 0.689 * s], 0.061, charcoal, 0, 12);
    b.bar([-0.47, 0.038, 0.752 * s], [-0.38, -0.356, 0.701 * s], 0.019, black);
    b.box(-0.29, -0.267, s * 0.794, 2.22, 0.535, 0.066, rubber);
    b.box(-0.25, -0.112, s * 0.768, 2.07, 0.155, 0.044, seat);
    for (const x of [-0.879, 0.132]) {
      b.box(x, -0.036, s * 0.735, 0.87, 0.012, 0.018, steel, metal);
      b.box(x, -0.21, s * 0.715, 0.565, 0.055, 0.111, charcoal);
      b.box(x + 0.163, -0.101, s * 0.734, 0.18, 0.055, 0.032, black);
      b.bar([x + 0.11, -0.09, s * 0.716], [x + 0.212, -0.107, s * 0.716], 0.01, steel, metal);
    }
    b.box(-0.156, -0.186, s * 0.73, 0.043, 0.385, 0.067, charcoal);
    // Keep the camera's own headrest out of shoulder checks.
    const z = driverSide * s;
    b.ball(-0.268, -0.136, z, 0.107, 0.348, 0.242, seat, 0, 0.167);
    b.ball(-0.206, -0.135, z, 0.066, 0.28, 0.184, seat, 0, 0.167);
    b.ball(-0.028, -0.362, z, 0.303, 0.089, 0.246, seat);
    for (const side of [-1, 1]) {
      b.ball(-0.194, -0.126, z + 0.19 * side, 0.089, 0.29, 0.061, seat, 0, 0.18);
      b.bar([-0.135, -0.29, z + 0.151 * side], [-0.215, 0.107, z + 0.151 * side], 0.004, piping);
    }
    const headrests = cabin.fordGT ? [] : [rear - 0.054];
    if (s !== side) headrests.push(-0.33);
    for (const x of headrests) {
      const front = x > -0.5;
      const y = front ? (cabin.fordGT ? 0.154 : 0.272) : 0.153;
      const mid = front ? z : 0.471 * s;
      for (const k of [-1, 1])
        b.bar([x + 0.021, y - 0.173, mid + 0.06 * k], [x, y, mid + 0.06 * k], 0.009, steel, metal);
      b.ball(x, y, mid, 0.075, 0.106, 0.139, seat, 0, 0.12);
    }
  }
  b.build(parent);
}

// Share one cropped rear view across the mirrors. Render only on demand
// at a lower frequency than the main view, without a shadow pass.
export function rearMonitor(vehicle, origin) {
  const target = new T.WebGLRenderTarget(768, 256);
  // Include the 880 m sky dome in the mirror, just as the main camera does.
  const rear = new T.PerspectiveCamera(34, 3, 0.15, 950);
  const glass = new T.MeshBasicMaterial({ map: target.texture, color: 0xd6e2eb });
  const rearRotation = new T.Quaternion().setFromEuler(new T.Euler(-0.075, pi / 2, 0, 'YXZ'));
  let last = -Infinity;
  return {
    glass,
    render(gpu, scene, t, enabled, scale) {
      if (!!glass.map !== enabled) {
        glass.map = enabled ? target.texture : null;
        glass.color.set(enabled ? 0xd6e2eb : 0x647686);
        glass.needsUpdate = true;
      }
      if (!enabled || t - last < (scale < 0.9 ? 0.15 : 0.075)) return;
      last = t;
      rear.position.copy(origin);
      vehicle.localToWorld(rear.position);
      rear.quaternion.copy(vehicle.quaternion).multiply(rearRotation);
      const auto = gpu.shadowMap.autoUpdate;
      gpu.shadowMap.autoUpdate = false;
      vehicle.visible = false;
      gpu.setRenderTarget(target);
      gpu.render(scene, rear);
      gpu.setRenderTarget(null);
      vehicle.visible = true;
      gpu.shadowMap.autoUpdate = auto;
    },
    dispose() {
      target.dispose();
      glass.dispose();
    },
  };
}

function mirrors(root, cabin) {
  const monitor = rearMonitor(root.parent, new T.Vector3(-1.53, root.position.y + 0.268, 0));
  const { glass } = monitor;
  const backing = new Batch();
  const classic = cabin.classic;
  const y = cabin.roof - cabin.belt - (classic ? (classic.open ? 0.161 : 0.129) : cabin.suv ? 0.184 : 0.143);
  function mirror(side, x, y, z, w, h, angle) {
    const frame = new T.Group();
    frame.rotation.y = angle;
    frame.position.set(x, y, z);
    root.add(frame);
    const rim = new Batch();
    const shape = side ? new T.CircleGeometry(0.5, 48) : new T.PlaneGeometry();
    if (side) rim.cylinder(0, 0, -0.021, 0.061, 0.042, rubber, 0, 1, 48, pi / 2);
    else rim.box(0, 0, -0.012, w + 0.021, h + 0.016, 0.025, black);
    const housing = rim.build(frame);
    if (side) housing.scale.x = classic ? 1.19 : 1.85;
    const uv = shape.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i) - 0.5,
        v = uv.getY(i) - 0.5;
      uv.setXY(i, 0.5 - side * 0.295 - u * (side ? 0.35 : 0.65), 0.48 + v * (side ? 0.61 : 0.52));
    }
    const face = new T.Mesh(shape, glass);
    face.position.z = 0.002;
    face.scale.set(w, h, 1);
    frame.add(face);
  }
  const mountX = classic ? classic.glass[2] - classic.seat : 0.363;
  backing.bar([mountX, y + (classic ? 0.099 : 0.172), 0], [0.463, y + 0.015, 0], 0.012, rubber);
  backing.build(root);
  const angle = -pi / 2 + Math.sign(cabin.driverSide) * 0.3;
  mirror(0, classic ? 0.367 : 0.426, y, 0, classic ? 0.213 : 0.24, 0.066, angle);
  for (const s of [-1, 1]) {
    if (classic) {
      const jeep = classic.kind === 'willys';
      mirror(s, jeep ? 0.59 : 0.561, jeep ? 0.266 : 0.103, (classic.width / 2 + 0.061) * s, 0.132, 0.107, -pi / 2 - s * 0.42);
      continue;
    }
    mirror(
      s,
      cabin.mirrorX ? cabin.mirrorX - 0.075 : cabin.taxi ? 1.533 : cabin.hilux ? 0.693 : cabin.f40 ? 0.611 : 0.537,
      cabin.mirrorX ? 0.099 : cabin.taxi ? 0.15 : cabin.f40 ? 0.084 : 0.13,
      (cabin.taxi ? 0.87 : cabin.hilux || cabin.bentayga || cabin.cayenne ? 1.021 : 0.971) * s,
      0.212,
      0.107,
      -pi / 2 - s * 0.42,
    );
  }
  return monitor;
}

export function cockpit(vehicle, passenger = false, station = 0) {
  const side = passenger ? -1 : 1;
  const cabin = vehicle.userData.cabin;
  const root = new T.Group();
  root.position.y = cabin.belt;
  root.position.x = cabin.classic?.seat ?? 0;
  vehicle.add(root);
  if (cabin.profile) interior(root, cabin, side);
  const cluster = panel(root, cabin, station);
  const rearView = mirrors(root, cabin);
  const eye = new T.Vector3();
  const head = new T.Euler();
  const eyeHeight = cabin.classic ? Math.min(0.28, cabin.roof - cabin.belt - 0.166)
    : cabin.fordGT ? 0.189
    : cabin.gaugeStyle && cabin.coupe ? 0.237
    : cabin.suv ? 0.35
    : cabin.modelY ? 0.306
    : cabin.vezel ? 0.272
    : cabin.sport ? 0.254 : 0.29;
  return {
    dispose() {
      cluster.dispose();
      rearView.dispose();
    },
    reflect: rearView.render,
    update(camera, car, yaw, pitch, dt, day = 1) {
      cluster.update(car, dt, day);
      // The neck pivots in seat space. Lean towards the middle for a
      // shoulder check, never orbit the car or rotate the instrument panel.
      const shoulder = T.MathUtils.smoothstep(-Math.cos(yaw), -0.1, 1);
      eye.set(
        (cabin.classic ? -0.111 : -0.074) + 0.035 * Math.cos(yaw),
        eyeHeight,
        side * (cabin.driverSide - Math.sign(cabin.driverSide) * 0.32 * shoulder) + 0.035 * Math.sin(yaw),
      );
      root.localToWorld(eye);
      camera.position.copy(eye);
      head.set(pitch - (!cabin.profile ? 0.248 : 0.212), -pi / 2 - yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(head).premultiply(vehicle.quaternion);
    },
  };
}
