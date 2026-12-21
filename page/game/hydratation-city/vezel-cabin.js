import * as T from 'three';
import { Batch, canvasMap } from './models.js';
import { display, readout, trim } from './transport-detail.js';
import { gearText, instruments } from './drivetrain.js';

const { PI, sin, cos } = Math;
const black = 0x080b0f,
  leather = 0x1d2027,
  gray = 0x313741,
  silver = 0xb1bbc7,
  red = 0xc31224;
const metal = 3,
  sides = [-1, 1];
function ring(b, x, y, z, r, t, color, m = 0) {
  b.shape(new T.TorusGeometry(r, t, 10, 56), x, y, z, 1, 1, 1, color, m);
}
function knob(b, x, y, z, r) {
  b.cylinder(x, y, z, r, 0.014, black, 0, 1, 32, PI / 2);
  ring(b, x, y, z + 0.006, r, 0.002, silver, metal);
  b.box(x, y + r * 0.68, z + 0.007, r * 0.1, r * 0.29, 0.002, 0xddeeff, 1);
}

function instrumentsPanel(root, offset, mount) {
  const frame = mount(root, 0.548, -0.061, offset, 0.285);
  const b = new Batch();
  trim(b, 0, 0, -0.023, 0.442, 0.183, 0.059, black);
  trim(b, 0, 0.089, 0.006, 0.448, 0.016, 0.113, leather);
  const dial = canvasMap('vezel-instruments', 1024, 412, (g, w, h) => {
    g.fillStyle = '#070a11';
    g.fillRect(0, 0, w, h);
    for (const s of sides) {
      g.save();
      g.translate(512 + 282 * s, 206);
      const power = s < 0;
      for (let i = 0; i < 60; i++) {
        const start = (0.759 + i * 0.025) * PI;
        g.beginPath();
        g.arc(0, 0, 189, start, start + 0.026 * PI);
        g.lineWidth = power ? 11 : 4;
        g.strokeStyle = power ? (i < 12 ? '#6cdd99' : i < 38 ? '#4daafa' : '#ccccff') : '#879db0';
        g.stroke();
      }
      for (let i = 0; i <= 50; i++) {
        const t = (0.75 + 0.03 * i) * PI,
          major = i % 5 === 0,
          r = major ? 153 : 168;
        g.strokeStyle = '#eeffff';
        g.lineWidth = major ? 4 : 2;
        g.beginPath();
        g.moveTo(r * cos(t), r * sin(t));
        g.lineTo(177 * cos(t), 177 * sin(t));
        g.stroke();
        if (major && !power) readout(g, i * 4, 125 * cos(t), 125 * sin(t) + 8, 26);
      }
      if (power) {
        readout(g, 'e:HEV', 0, 73, 29, '#90cfff');
        readout(g, '−', -92, 108, 28, '#7defbb');
        readout(g, '+', 92, 108, 28);
      } else readout(g, 'km/h', 0, 76, 23);
      g.restore();
    }
  });
  b.face(0, 0, 0.009, 0.403, 0.162, dial);
  b.build(frame);
  const needles = sides.map((s) => {
    b.box(0.029, 0, 0, 0.068, 0.0027, 0.001, s === 1 ? 0xf04641 : 0x61ceff, 1);
    b.cylinder(0, 0, 0.001, 0.007, 0.003, gray, 0, 1, 16, PI / 2);
    return b.build(frame, s * 0.111, 0, 0.012);
  });
  // Only the small central readout needs uploading when the numbers change.
  const center = new T.Group();
  center.rotation.y = PI / 2;
  frame.add(center);
  const lcd = display(center, -0.011, 0.003, 0, 0.068, 0.115, 154, 260, (g, { speed, gear }) => {
    readout(g, gear, 77, 76, 40, '#99cfff');
    readout(g, speed, 77, 146, 81);
    readout(g, 'km/h', 77, 211, 25);
  });
  let last,
    serial = 0;
  return {
    update(car) {
      const { speed, gear } = instruments(car);
      const kmh = Math.round(speed),
        label = gearText(gear);
      const power = car.braking ? 0.025 : 0.2 + 0.8 * Math.min(1, speed / 180);
      needles[0].rotation.z = PI * (1.25 - 1.5 * power);
      needles[1].rotation.z = PI * (1.25 - 1.5 * Math.min(1, speed / 200));
      if (last === label + kmh) return;
      last = label + kmh;
      serial += 2; // The shared display draws once per pair of simulation ticks.
      lcd.update({ speed: kmh, gear: label }, serial);
    },
    dispose: lcd.dispose,
  };
}

function mediaPanel(root, station, mount) {
  const frame = mount(root, 0.515, 0.009, -0.019, 0.126);
  const b = new Batch();
  trim(b, 0, 0, 0, 0.26, 0.161, 0.029, black);
  const screen = canvasMap('vezel-radio-' + station, 840, 480, (g, w, h) => {
    g.fillStyle = '#090f1d';
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    readout(g, 'FM', 72, 45, 33, '#8bbffa');
    readout(g, ['—', '89.7', '96.4', '103.2'][station], 184, 45, 40);
    for (let i = 0; i < 24; i++) {
      const height = station ? 5 + 40 * sin(i * 0.88) ** 2 : 3;
      g.fillStyle = '#68ceff';
      g.fillRect(546 + i * 11, 68 - height, 6, height);
    }
    const tiles = ['♪', '➤', 'FM', '☎', '⚙', '♫'];
    for (const [i, icon] of tiles.entries()) {
      const x = 22 + 268 * (i % 3),
        y = i < 3 ? 90 : 280;
      const fill = g.createLinearGradient(x, y, x, y + 174);
      fill.addColorStop(0, i === 2 && station ? '#3183cc' : '#194a86');
      fill.addColorStop(1, '#0a1c3a');
      g.fillStyle = fill;
      g.beginPath();
      g.roundRect(x, y, 251, 178, 13);
      g.fill();
      readout(g, icon, x + 125, y + 90, i === 2 ? 64 : 89);
    }
  });
  b.face(-0.01, 0.009, 0.0147, 0.21, 0.12, screen);
  knob(b, 0.111, -0.041, 0.018, 0.013);
  for (let i = 0; i < 5; i++) {
    b.box(0.11, 0.052 - i * 0.016, 0.015, 0.02, 0.014, 0.005, leather);
    b.box(0.11, 0.052 - i * 0.016, 0.018, 0.009, 0.001, 0.001, silver, 1);
  }
  for (let i = 0; i < 8; i++) b.box(-0.095 + i * 0.026, -0.064, 0.015, 0.022, 0.011, 0.005, gray);
  b.build(frame);
}

function steering(root, z, mount) {
  const wheel = mount(root, 0.393, -0.092, z, 0.292);
  const b = new Batch();
  ring(b, 0, 0, 0, 0.171, 0.019, leather);
  ring(b, 0, 0, 0.013, 0.157, 0.0017, red);
  for (const s of sides) {
    trim(b, s * 0.109, -0.016, 0.006, 0.126, 0.056, 0.031, black, 0, -s * 0.135);
    b.bar([s * 0.147, -0.051, 0.021], [s * 0.064, -0.04, 0.024], 0.0027, silver, metal);
    for (let i = 0; i < 3; i++) {
      const x = s * (0.088 + i * 0.018);
      trim(b, x, -0.014, 0.023, 0.016, 0.018, 0.006, gray);
      b.box(x, -0.014, 0.026, 0.007, 0.0014, 0.001, silver, 1);
    }
    b.bar([s * 0.049, -0.044, 0], [s * 0.029, -0.16, 0], 0.012, black);
    b.bar([s * 0.054, -0.044, 0.014], [s * 0.031, -0.149, 0.014], 0.003, silver, metal);
    b.ball(0.155 * s, 0.042, 0, 0.021, 0.043, 0.019, leather);
  }
  b.bar([-0.031, -0.149, 0.014], [0.031, -0.149, 0.014], 0.003, silver, metal);
  b.cylinder(0, 0, 0.011, 0.078, 0.043, black, 0, 1, 48, PI / 2);
  b.cylinder(0, 0, 0.025, 0.07, 0.033, leather, 0, 1, 48, PI / 2);
  ring(b, 0, 0, 0.031, 0.073, 0.002, silver, metal);
  b.face(0, 0.005, 0.042, 0.058, 0.048, 'unit-rs-h', 0xffffff, 0);
  b.build(wheel);
  return wheel;
}

export function vezelPanel(root, { driverSide }, station, mount) {
  const b = new Batch();
  trim(b, 0.833, -0.147, 0, 0.471, 0.276, 1.522, leather);
  trim(b, 0.614, -0.104, 0, 0.148, 0.11, 1.495, gray);
  trim(b, 0.648, -0.216, 0, 0.163, 0.129, 1.475, leather);
  b.box(0.551, -0.161, 0, 0.023, 0.008, 1.47, red, 2);
  b.box(0.562, -0.285, -0.406, 0.012, 0.009, 0.496, black);
  b.bar([0.39, -0.092, driverSide], [0.674, -0.223, driverSide], 0.041, black, 0, 20);
  for (const s of sides) {
    b.bar([0.422, -0.096, driverSide], [0.465, -0.111, driverSide + 0.218 * s], 0.009, black);
    trim(b, 0.465, -0.111, driverSide + 0.221 * s, 0.031, 0.029, 0.067, black);
  }
  trim(b, 0.561, -0.251, -0.018, 0.158, 0.16, 0.329, black);
  trim(b, 0.285, -0.482, 0, 0.659, 0.266, 0.266, leather);
  trim(b, -0.062, -0.365, 0, 0.356, 0.139, 0.24, leather);
  trim(b, 0.286, -0.346, 0, 0.331, 0.031, 0.208, silver, metal);
  trim(b, 0.286, -0.334, 0, 0.319, 0.026, 0.193, black);
  for (const s of sides) {
    b.bar([-0.188, -0.296, s * 0.093], [0.07, -0.296, s * 0.093], 0.0025, red);
    b.bar([0.123, -0.332, s * 0.123], [0.529, -0.271, s * 0.123], 0.011, gray);
    b.bar([0.124, -0.326, s * 0.114], [0.529, -0.265, s * 0.114], 0.002, red);
    b.cylinder(0.376, -0.317, s * 0.048, 0.042, 0.009, gray, 0, 1, 24);
    b.cylinder(0.376, -0.313, s * 0.048, 0.037, 0.006, black, 0, 1, 24);
  }
  trim(b, 0.228, -0.322, -0.021, 0.157, 0.033, 0.116, gray);
  b.bar([0.242, -0.315, -0.022], [0.217, -0.204, -0.022], 0.016, silver, metal);
  trim(b, 0.217, -0.19, -0.022, 0.077, 0.089, 0.05, black, 0, 0.19);
  trim(b, 0.217, -0.185, -0.022, 0.079, 0.052, 0.054, leather, 0, 0.19);
  for (let i = 0; i < 4; i++) b.box(0.173 + 0.036 * i, -0.318, 0.067, 0.029, 0.008, 0.036, gray);
  b.build(root);

  const fascia = mount(root, 0.558, -0.051, 0, 0);
  for (const [x, width] of [
    [-0.286, 0.89],
    [0.668, 0.131],
  ]) {
    trim(b, x, 0, 0, width, 0.073, 0.044, black);
    for (let i = -2; i <= 2; i++) b.box(x, i * 0.011, 0.023, width - 0.013, 0.003, 0.006, gray);
    b.box(x, -0.037, 0.018, width, 0.003, 0.008, silver, metal);
  }
  for (const s of sides) {
    knob(b, s * 0.684, 0, 0.026, 0.022);
    for (const z of [0.176, 0.601]) b.box(s * z, 0, 0.026, 0.012, 0.06, 0.007, leather);
  }
  trim(b, -0.02, -0.072, 0.021, 0.076, 0.032, 0.012, black);
  for (const s of sides) b.bar([-0.02, -0.064, 0.028], [-0.02 + s * 0.009, -0.08, 0.028], 0.0017, red, 1);
  b.box(-0.02, -0.08, 0.028, 0.019, 0.003, 0.003, red, 1);
  b.build(fascia);

  const climate = mount(root, 0.49, -0.231, -0.018, 0.234);
  trim(b, 0, 0, 0, 0.318, 0.122, 0.051, black);
  for (const i of [-1, 0, 1]) {
    knob(b, i * 0.103, 0.016, 0.028, 0.034);
    for (const s of sides) {
      trim(b, i * 0.103 + s * 0.023, -0.034, 0.027, 0.042, 0.017, 0.006, gray);
      b.box(i * 0.103 + s * 0.023, -0.034, 0.03, 0.014, 0.002, 0.001, 0xddecff, 1);
    }
  }
  for (const i of [-1, 1]) {
    for (const s of sides)
      b.box(i * 0.103 + s * 0.021, 0.044, 0.034, 0.01, 0.003, 0.002, s > 0 ? red : 0x007cff, 1);
  }
  b.build(climate);
  mediaPanel(root, station, mount);
  const lcd = instrumentsPanel(root, driverSide, mount);
  const wheel = steering(root, driverSide, mount);
  return {
    update(car) {
      wheel.rotation.z = -(car.steer || 0) * 2.35;
      lcd.update(car);
    },
    dispose: lcd.dispose,
  };
}
