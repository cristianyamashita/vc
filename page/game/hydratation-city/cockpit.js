import * as T from 'three';
import { Batch, canvasMap } from './models.js';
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

function dial(parent, x, tach, sport, coupe) {
  const radius = 0.074;
  const max = tach ? (sport ? 9 : 8) : coupe ? 360 : sport ? 280 : 240;
  const count = tach ? max : max / (coupe ? 40 : 20);
  const key = canvasMap('dial-' + max, 512, 512, (ctx) => {
    ctx.translate(256, 256);
    const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 255);
    grad.addColorStop(0, '#131820');
    grad.addColorStop(0.8, '#25313f');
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
      ctx.fillStyle = red ? '#ff4c3c' : major ? '#fcfcff' : '#9cbacf';
      ctx.fillRect(major ? -4 : -2, -242, major ? 8 : 4, major ? 32 : 16);
      ctx.restore();
      if (major) {
        ctx.font = 'bold 38px Arial';
        ctx.fillStyle = red ? '#ff6544' : '#ffffff';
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
  ring(b, x, 0, 0.013, radius, 0.0013, sport ? 0xff502e : 0x8ac1d8, lit);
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

function steering(parent, accent, sport) {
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
  disc(b, 0, -0.006, 0.049, 0.021, 0.005, black);
  ring(b, 0, -0.006, 0.052, 0.02, 0.0018, steel, metal);
  for (const s of [-1, 1]) b.bar([0, 0.005, 0.053], [s * 0.013, -0.013, 0.053], 0.0025, steel, metal);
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
  const wheel = steering(column, 0x9fbebe, false);
  wheel.scale.set(1.06, 1.06, 1);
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
function panel(parent, cabin) {
  if (cabin.electric) return electricPanel(parent, cabin);
  const { sport, driverSide, suv } = cabin;
  const accent = sport ? 0xd23726 : suv ? 0x9e6544 : 0x5c849a;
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
  // Wrap the instrument binnacle around the two dials.
  const cluster = mount(parent, 0.586, -0.08, driverSide, 0.32);
  const hood = new Batch();
  hood.box(0, 0, -0.054, 0.506, 0.202, 0.11, black);
  for (const s of [-1, 1]) hood.box(0.248 * s, 0, 0.032, 0.012, 0.21, 0.097, rubber);
  hood.box(0, -0.105, 0.02, 0.504, 0.012, 0.096, rubber);
  hood.box(0, 0.114, 0.012, 0.506, 0.019, 0.155, charcoal);
  hood.bar([-0.25, 0.114, 0.089], [0.25, 0.114, 0.089], 0.01, rubber);
  hood.build(cluster);
  const speed = dial(cluster, 0.121, false, sport, cabin.coupe),
    revs = dial(cluster, -0.121, true, sport);
  // The digital inset is mounted between the mechanical instruments.
  const screen = document.createElement('canvas');
  screen.width = 144;
  screen.height = 256;
  const ctx = screen.getContext('2d');
  const map = new T.CanvasTexture(screen);
  map.colorSpace = T.SRGBColorSpace;
  const readout = new T.Mesh(new T.PlaneGeometry(0.071, 0.126), new T.MeshBasicMaterial({ map }));
  readout.position.z = 0.005;
  cluster.add(readout);
  let last;
  function digital(speed, gear) {
    const k = Math.round(speed);
    const text = gearText(gear);
    if (last === text + k) return;
    last = text + k;
    ctx.fillStyle = '#09131e';
    ctx.fillRect(0, 0, 144, 256);
    ctx.fillStyle = '#81def5';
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
  for (const z of [-0.67, -0.087, 0.087, 0.7]) {
    const w = Math.abs(z) < 0.2 ? 0.148 : 0.106;
    dash.box(0.5, -0.074, z, 0.08, 0.098, w + 0.014, steel, metal);
    dash.box(0.457, -0.074, z, 0.011, 0.092, w, black);
    for (let i = -2; i <= 2; i++) dash.box(0.449, -0.074 + i * 0.016, z, 0.014, 0.006, w - 0.006, 0x3c4249);
    dash.box(0.441, -0.074, z, 0.009, 0.012, 0.033, steel, metal);
  }
  dash.box(0.539, -0.29, 0, 0.198, 0.325, 0.368, rubber);
  dash.box(0.494, -0.074, 0, 0.082, 0.122, 0.346, black);
  dash.box(0.435, -0.219, 0, 0.019, 0.139, 0.326, black);
  const radio = canvasMap('radio', 768, 288, (ctx) => {
    ctx.fillStyle = '#0a1721';
    ctx.fillRect(0, 0, 768, 288);
    ctx.fillStyle = '#86d3ed';
    ctx.font = 'bold 38px Arial';
    ctx.fillText('FM   01', 45, 58);
    ctx.fillRect(42, 81, 674, 3);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 106px Arial';
    ctx.fillText('89.7', 45, 203);
    ctx.font = 'bold 40px Arial';
    ctx.fillText('MHz', 278, 203);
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
  const column = new T.Group();
  column.position.z = driverSide;
  parent.add(column);
  const wheel = steering(column, accent, sport);
  let rpm;
  return {
    update(car, dt) {
      const reading = instruments(car);
      wheel.rotation.z = wheelAngle(car);
      rpm = T.MathUtils.damp(rpm ?? reading.rpm, reading.rpm, 16, dt);
      speed(reading.speed);
      revs(rpm / 1000);
      digital(reading.speed, reading.gear);
    },
    dispose() {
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
  const piping = sport ? 0xad3026 : 0x9c8c7b;
  const rear = suv ? -1.33 : -1.12;
  b.box(-0.28, -0.565, 0, 2.37, 0.061, 1.59, black);
  b.box(rear - 0.24, 0, 0, 0.55, 0.051, 1.59, rubber);
  b.box(-0.86, -0.324, 0, 0.49, 0.157, 1.48, seat);
  b.box(rear, -0.145, 0, 0.13, 0.39, 1.5, seat, 0, '', null, 0, 0, 0.17);
  b.box(0.01, -0.418, 0, 0.82, 0.19, 0.307, rubber);
  b.box(-0.19, -0.302, 0, 0.432, 0.11, 0.288, seat);
  b.box(0.206, -0.311, 0, 0.291, 0.025, 0.201, steel, metal);
  b.box(0.206, -0.296, 0, 0.262, 0.012, 0.168, black);
  b.bar([0.213, -0.29, 0], [0.194, -0.165, 0], 0.022, steel, metal);
  b.ball(0.194, -0.162, 0, 0.06, 0.038, 0.044, rubber);
  const edge = profile.slice(2, cabin.taxi ? 10 : 7).map(([x, y, w]) => [x, y - belt - 0.025, w]);
  b.surface(1, edge.length - 1, (u, v, i, j) => [edge[j][0], edge[j][1], (1 - 2 * u) * edge[j][2]], lining);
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
    for (const x of s !== side ? [-0.33, rear - 0.054] : [rear - 0.054]) {
      const front = x > -0.5;
      const y = front ? 0.272 : 0.153;
      const mid = front ? z : 0.471 * s;
      for (const k of [-1, 1])
        b.bar([x + 0.021, y - 0.173, mid + 0.06 * k], [x, y, mid + 0.06 * k], 0.009, steel, metal);
      b.ball(x, y, mid, 0.075, 0.106, 0.139, seat, 0, 0.12);
    }
  }
  b.build(parent);
}

// Share one cropped rear view between all three mirrors. Render only on
// demand and at a lower frequency than the main view, without a shadow pass.
function mirrors(root, cabin) {
  const target = new T.WebGLRenderTarget(768, 256);
  const rear = new T.PerspectiveCamera(34, 3, 0.15, 620);
  const glass = new T.MeshBasicMaterial({ map: target.texture, color: 0xd6e2eb });
  const backing = new Batch();
  const y = cabin.roof - cabin.belt - (cabin.suv ? 0.184 : 0.143);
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
    if (side) housing.scale.x = 1.85;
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
  backing.bar([0.363, y + 0.172, 0], [0.463, y + 0.015, 0], 0.012, rubber);
  backing.build(root);
  mirror(0, 0.426, y, 0, 0.24, 0.066, -pi / 2 + 0.3);
  for (const s of [-1, 1])
    mirror(
      s,
      cabin.taxi ? 1.533 : 0.537,
      cabin.taxi ? 0.15 : 0.13,
      (cabin.taxi ? 0.87 : 0.971) * s,
      0.212,
      0.107,
      -pi / 2 - s * 0.42,
    );
  const rearRotation = new T.Quaternion().setFromEuler(new T.Euler(-0.075, pi / 2, 0, 'YXZ'));
  let last = -Infinity;
  return {
    render(gpu, scene, t, enabled, scale) {
      if (!!glass.map !== enabled) {
        glass.map = enabled ? target.texture : null;
        glass.color.set(enabled ? 0xd6e2eb : 0x647686);
        glass.needsUpdate = true;
      }
      if (!enabled || t - last < (scale < 0.9 ? 0.15 : 0.075)) return;
      last = t;
      rear.position.set(-1.53, 0.268, 0);
      root.localToWorld(rear.position);
      const vehicle = root.parent;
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

export function cockpit(vehicle, passenger = false) {
  const side = passenger ? -1 : 1;
  const cabin = vehicle.userData.cabin;
  const root = new T.Group();
  root.position.y = cabin.belt;
  vehicle.add(root);
  interior(root, cabin, side);
  const cluster = panel(root, cabin);
  const rearView = mirrors(root, cabin);
  const eye = new T.Vector3();
  const head = new T.Euler();
  const eyeHeight = cabin.suv ? 0.35 : cabin.sport ? 0.254 : 0.29;
  return {
    dispose() {
      cluster.dispose();
      rearView.dispose();
    },
    reflect: rearView.render,
    update(camera, car, yaw, pitch, dt) {
      cluster.update(car, dt);
      // The neck pivots in seat space. Lean towards the middle for a
      // shoulder check, never orbit the car or rotate the instrument panel.
      const shoulder = T.MathUtils.smoothstep(-Math.cos(yaw), -0.1, 1);
      eye.set(
        -0.074 + 0.035 * Math.cos(yaw),
        eyeHeight,
        side * (cabin.driverSide - 0.32 * shoulder) + 0.035 * Math.sin(yaw),
      );
      root.localToWorld(eye);
      camera.position.copy(eye);
      head.set(pitch - 0.212, -pi / 2 - yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(head).premultiply(vehicle.quaternion);
    },
  };
}
