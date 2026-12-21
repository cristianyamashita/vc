// Left-hand drive, black hide and Mandarin stitching.
import * as T from 'three';
import { Batch, canvasMap } from './models.js';
import { display, readout, trim } from './transport-detail.js';
import { instruments, gearText } from './drivetrain.js';

const { PI, sin, cos } = Math;
const black = 0x090a0e,
  hide = 0x202127,
  carbon = 0x131419,
  orange = 0xff7208,
  steel = 0xa7abb5,
  gunmetal = 0x54565e;
const metal = 3,
  sides = [-1, 1];
function ring(b, x, y, z, r, t, c, m = 0) {
  b.shape(new T.TorusGeometry(r, t, 8, 48), x, y, z, 1, 1, 1, c, m);
}
function knob(b, x, y, z, r) {
  b.cylinder(x, y, z, r, 0.012, black, 0, 1, 32, PI / 2);
  ring(b, x, y, z + 0.006, r, 0.0019, steel, metal);
  b.box(x, y + r * 0.61, z + 0.007, 0.002, r * 0.4, 0.001, steel, 1);
}
function gauges(root, offset, mount) {
  const cluster = mount(root, 0.563, -0.074, offset, 0.262);
  const b = new Batch();
  trim(b, 0, 0, -0.034, 0.432, 0.202, 0.074, black);
  // A continuous leather cowl curves over the two dials.
  const brow = (u, v) => [
    (u - 0.5) * 0.473,
    0.042 + 0.074 * (1 - (2 * u - 1) ** 4) - 0.02 * v,
    0.046 - 0.17 * v,
  ];
  b.surface(24, 2, brow, hide);
  b.tube(
    Array.from({ length: 25 }, (_, i) => brow(i / 24, 0)),
    0.008,
    hide,
  );
  b.tube(
    Array.from({ length: 25 }, (_, i) => brow(i / 24, -0.04)),
    0.0017,
    orange,
  );
  const face = canvasMap('bentayga-gauges', 1200, 508, (g, w, h) => {
    g.fillStyle = '#07080b';
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const s of sides) {
      g.save();
      g.translate(600 + s * 333, 254);
      const tach = s === 1;
      const fill = g.createRadialGradient(0, 0, 10, 0, 0, 233);
      fill.addColorStop(0, '#07070b');
      fill.addColorStop(0.89, '#242832');
      fill.addColorStop(1, '#050608');
      g.fillStyle = fill;
      g.beginPath();
      g.arc(0, 0, 233, 0, PI * 2);
      g.fill();
      for (let i = 0; i <= 64; i++) {
        const a = PI * (0.75 + (1.5 * i) / 64),
          major = i % 8 === 0;
        const r = major ? 179 : 198;
        g.strokeStyle = tach && i > 51 ? '#ff4204' : major ? '#ffffff' : '#c6cbd4';
        g.lineWidth = major ? 5 : 2;
        g.beginPath();
        g.moveTo(r * cos(a), r * sin(a));
        g.lineTo(212 * cos(a), 212 * sin(a));
        g.stroke();
        if (major) readout(g, tach ? i / 8 : i * 5, 138 * cos(a), 138 * sin(a), 32);
      }
      g.strokeStyle = '#ff8013';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(0, 0, 220, 0.75 * PI, 2.25 * PI);
      g.stroke();
      readout(g, tach ? '×1000' : 'km/h', 0, 95, 25, '#b7c3ce');
      g.restore();
    }
  });
  b.face(0, 0, 0.005, 0.404, 0.171, face);
  b.build(cluster);
  const needles = sides.map((s) => {
    b.box(0.034, 0, 0, 0.078, 0.0029, 0.002, orange, 1);
    b.cylinder(0, 0, 0.001, 0.007, 0.003, gunmetal, metal, 1, 16, PI / 2);
    return b.build(cluster, s * 0.112, 0, 0.009);
  });
  const center = new T.Group();
  center.rotation.y = PI / 2;
  cluster.add(center);
  const lcd = display(center, -0.008, 0.002, 0, 0.079, 0.115, 220, 320, (g, { speed, gear }) => {
    g.fillStyle = '#07080b';
    g.fillRect(0, 0, 220, 320);
    readout(g, gear, 110, 67, 56, '#ff821a');
    readout(g, speed, 110, 157, 105);
    readout(g, 'km/h', 110, 239, 36);
  });
  let last,
    serial = 0;
  return {
    update(car) {
      const { speed, gear, rpm } = instruments(car);
      needles[0].rotation.z = PI * (1.25 - 1.5 * Math.min(1, speed / 320));
      needles[1].rotation.z = PI * (1.25 - (1.5 * rpm) / 8000);
      const label = gearText(gear),
        kmh = Math.round(speed);
      if (last === label + kmh) return;
      last = label + kmh;
      lcd.update({ gear: label, speed: kmh }, (serial += 2));
    },
    dispose: lcd.dispose,
  };
}
function steering(root, z, mount) {
  const wheel = mount(root, 0.386, -0.089, z, 0.298),
    b = new Batch();
  ring(b, 0, 0, 0, 0.174, 0.0195, hide);
  ring(b, 0, 0, 0.014, 0.161, 0.0015, orange);
  for (const s of sides) {
    b.ball(0.155 * s, 0.048, 0, 0.021, 0.042, 0.021, hide);
    trim(b, 0.109 * s, -0.004, 0.001, 0.121, 0.064, 0.033, black, 0, 0.079 * s);
    trim(b, 0.109 * s, -0.006, 0.017, 0.084, 0.04, 0.009, gunmetal, metal);
    for (let i = 0; i < 3; i++) {
      const x = s * (0.083 + i * 0.025);
      trim(b, x, -0.006, 0.022, 0.022, 0.036, 0.009, carbon);
      b.box(x, 0.001, 0.027, 0.008, 0.0017, 0.001, steel, 1);
      b.box(x, -0.012, 0.027, 0.005, 0.002, 0.001, steel, 1);
    }
    b.bar([s * 0.148, -0.031, 0.015], [s * 0.055, -0.039, 0.015], 0.003, steel, metal);
    b.bar([s * 0.043, -0.044, 0], [s * 0.021, -0.157, 0], 0.016, carbon);
    b.bar([s * 0.052, -0.049, 0.013], [s * 0.026, -0.158, 0.013], 0.003, steel, metal);
  }
  b.cylinder(0, 0, 0.006, 0.079, 0.042, black, 0, 1, 48, PI / 2);
  b.cylinder(0, 0, 0.026, 0.069, 0.027, hide, 0, 1, 48, PI / 2);
  ring(b, 0, 0, 0.032, 0.071, 0.002, steel, metal);
  b.face(0, 0.006, 0.04, 0.105, 0.031, 'unit-road-bentley', 0xffffff, 0);
  b.build(wheel);
  return wheel;
}
function centerStack(root, station, mount) {
  const b = new Batch(),
    frame = mount(root, 0.57, -0.112, 0, 0.231);
  trim(b, 0, -0.022, -0.031, 0.347, 0.374, 0.077, black);
  const apps = canvasMap('bentayga-apps-' + station, 900, 460, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#202029');
    bg.addColorStop(1, '#07070b');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    readout(g, ['—', '89.7 FM', '96.4 FM', '103.2 FM'][station] ?? 'FM', 110, 31, 26);
    readout(g, '21°', 838, 31, 26);
    const colors = [
      '#20bf52',
      '#ff3660',
      '#418ffa',
      '#44b249',
      '#fd4627',
      '#6a45c5',
      '#ef9831',
      '#546bbe',
      '#efefef',
      '#797985',
    ];
    for (const [i, icon] of ['☎', '♫', '➤', '●', '▶', '♪', 'FM', '✦', '17', '⚙'].entries()) {
      const x = 115 + (i % 5) * 167,
        y = i < 5 ? 148 : 319;
      g.fillStyle = colors[i];
      g.beginPath();
      g.roundRect(x - 49, y - 49, 98, 98, 23);
      g.fill();
      readout(g, icon, x, y + 3, icon === 'FM' ? 39 : 60, i === 8 ? '#23232b' : '#fff');
    }
    g.fillStyle = '#a0a1a8';
    g.fillRect(106, 421, 688, 2);
    g.fillStyle = '#ff7920';
    g.fillRect(106, 420, station ? 305 : 22, 4);
  });
  b.face(0, 0.012, 0.009, 0.275, 0.141, apps);
  for (const s of sides) {
    trim(b, 0.086 * s, 0.123, 0.006, 0.152, 0.061, 0.022, carbon);
    trim(b, 0.085 * s, 0.124, 0.014, 0.144, 0.055, 0.014, black);
    for (const y of [0.116, 0.132])
      b.bar([0.03 * s, y, 0.021], [0.149 * s, y, 0.021], 0.0023, gunmetal, metal);
    knob(b, 0.121 * s, -0.09, 0.019, 0.016);
    knob(b, 0.081 * s, -0.147, 0.019, 0.022);
    for (let i = 0; i < 4; i++)
      for (const y of [-0.09, -0.149]) {
        const x = (0.016 + i * 0.025) * s;
        if (y < -0.1 && i > 1) continue;
        b.box(x, y, 0.013, 0.023, 0.024, 0.011, hide);
        b.box(x, y, 0.019, 0.009, 0.0016, 0.002, steel, 1);
      }
    b.bar([0.162 * s, 0.085, 0.009], [0.156 * s, -0.15, 0.009], 0.003, steel, metal);
  }
  for (const y of [-0.065, -0.114, -0.181])
    b.bar([-0.145, y, 0.014], [0.145, y, 0.014], 0.002, gunmetal, metal);
  // Analogue clock between the paired vents.
  knob(b, 0, 0.127, 0.023, 0.033);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    b.bar(
      [0.024 * cos(a), 0.127 + 0.024 * sin(a), 0.031],
      [0.028 * cos(a), 0.127 + 0.028 * sin(a), 0.031],
      0.0009,
      steel,
      1,
    );
  }
  b.bar([-0.013, 0.136, 0.032], [0, 0.127, 0.032], 0.0014, orange, 1);
  b.bar([0, 0.127, 0.032], [0.017, 0.139, 0.032], 0.0013, 0xfff9eb, 1);
  b.build(frame);
}
function cabinTrim(root, z, mount) {
  const b = new Batch();
  const quilting = canvasMap('unit-road-bentley-quilting', 384, 192, (g, w, h) => {
    g.fillStyle = '#28292d';
    g.fillRect(0, 0, w, h);
    for (let j = -4; j <= 12; j++)
      for (const s of sides)
        for (const [d, c] of [
          [2, '#494950'],
          [0, '#060609'],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(j * 48 + d, 0);
          g.lineTo(j * 48 + d + s * h, h);
          g.stroke();
        }
  });
  trim(b, 0.84, -0.181, 0, 0.439, 0.379, 1.699, hide);
  trim(b, 0.725, -0.07, 0, 0.271, 0.114, 1.664, carbon);
  trim(b, 0.699, -0.228, 0, 0.255, 0.147, 1.619, hide);
  trim(b, 0.246, -0.493, 0, 0.767, 0.316, 0.324, carbon);
  trim(b, 0.275, -0.338, 0, 0.521, 0.036, 0.285, black);
  trim(b, -0.125, -0.34, 0, 0.373, 0.122, 0.302, hide);
  b.bar([0.392, -0.091, z], [0.659, -0.241, z], 0.035, black);
  for (const s of sides) {
    b.face(0.585, -0.069, s * 0.474, 0.61, 0.123, quilting, 0xffffff, 0, 0, -PI / 2, [0, 0, 2.48, 1]);
    b.bar([0.58, -0.142, 0.154 * s], [0.58, -0.142, 0.805 * s], 0.003, steel, metal);
    b.bar([0.582, -0.005, 0.149 * s], [0.582, -0.005, 0.815 * s], 0.002, orange);
    const pipe = [
      [0.57, -0.181, 0.805 * s],
      [0.57, -0.181, 0.25 * s],
      [0.55, -0.19, 0.191 * s],
      [0.511, -0.261, 0.171 * s],
      [0.411, -0.327, 0.158 * s],
      [0.041, -0.327, 0.147 * s],
    ];
    b.tube(pipe, 0.008, orange);
    b.bar([0.411, -0.08, z], [0.481, -0.086, z + s * 0.217], 0.009, black);
    trim(b, 0.485, -0.086, z + s * 0.215, 0.03, 0.029, 0.055, carbon);
    trim(b, 0.439, -0.069, z + s * 0.122, 0.009, 0.114, 0.034, gunmetal, metal);
    for (const x of [-0.716, 0.251]) {
      trim(b, x, -0.32, 0.818 * s, 0.959, 0.558, 0.076, carbon);
      b.face(x, -0.091, 0.774 * s, 0.942, 0.102, quilting, 0xffffff, 0, 0, s > 0 ? PI : 0, [0, 0, 4.6, 1]);
      b.bar([x - 0.48, -0.157, 0.766 * s], [x + 0.48, -0.157, 0.766 * s], 0.003, orange);
      trim(b, x - 0.118, -0.272, 0.749 * s, 0.598, 0.079, 0.108, hide);
      trim(b, x + 0.095, -0.204, 0.769 * s, 0.156, 0.042, 0.033, black);
      b.bar([x + 0.028, -0.214, 0.747 * s], [x + 0.135, -0.196, 0.747 * s], 0.008, steel, metal);
      b.bar([x - 0.295, -0.335, 0.736 * s], [x + 0.21, -0.335, 0.736 * s], 0.005, orange, 1);
    }
    b.bar([-0.25, -0.627, s * 0.69], [0.62, -0.627, s * 0.69], 0.005, orange);
  }
  trim(b, 0.347, -0.305, -0.056, 0.137, 0.036, 0.097, gunmetal, metal);
  trim(b, 0.347, -0.29, -0.056, 0.123, 0.026, 0.084, black);
  b.bar([0.347, -0.291, -0.056], [0.313, -0.174, -0.056], 0.019, steel, metal);
  trim(b, 0.311, -0.183, -0.056, 0.062, 0.071, 0.049, hide, 0, 0.248);
  trim(b, 0.308, -0.161, -0.056, 0.064, 0.035, 0.051, steel, metal, 0.248);
  for (const x of [0.149, 0.259]) {
    b.cylinder(x, -0.315, 0.057, 0.05, 0.017, black, 0, 1, 36);
    b.cylinder(x, -0.306, 0.057, 0.044, 0.002, 0x030305, 0, 1, 36);
    b.shape(new T.TorusGeometry(0.05, 0.003, 6, 36), x, -0.306, 0.057, 1, 1, 1, gunmetal, metal, '', PI / 2);
  }
  b.cylinder(0.21, -0.306, -0.055, 0.034, 0.036, gunmetal, metal, 1, 36);
  b.cylinder(0.21, -0.288, -0.055, 0.031, 0.009, black, 0, 1, 36);
  for (const x of [0.133, 0.164, 0.196, 0.228, 0.26]) b.box(x, -0.319, -0.115, 0.028, 0.012, 0.021, gunmetal);
  b.build(root);
  const vents = mount(root, 0.573, -0.069, 0, 0.085);
  for (const s of sides) {
    const x = 0.715 * s;
    b.cylinder(x, 0, 0, 0.058, 0.016, black, 0, 1, 36, PI / 2);
    ring(b, x, 0, 0.009, 0.055, 0.004, steel, metal);
    for (const y of [-0.019, 0.019])
      b.bar([x - 0.049, y, 0.012], [x + 0.049, y, 0.012], 0.003, gunmetal, metal);
    b.ball(x - 0.075 * s, 0, 0.012, 0.009, 0.009, 0.008, steel, metal);
  }
  b.build(vents);
}
export function bentaygaPanel(root, { driverSide }, station, mount, wheelAngle) {
  cabinTrim(root, driverSide, mount);
  const cluster = gauges(root, driverSide, mount);
  centerStack(root, station, mount);
  const wheel = steering(root, driverSide, mount);
  return {
    update(car) {
      wheel.rotation.z = wheelAngle(car);
      cluster.update(car);
    },
    dispose: cluster.dispose,
  };
}
