import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from './models.js';
import { trim } from './transport-detail.js';
import { gearText, selectedGear } from './drivetrain.js';
import { streets, localStreets, paths, accesses } from './world.js';
import { riverOutline, trace } from './map-terrain.js';
import { shore } from './shore.js';
import { trackLine } from './speedway.js';

const black = 0x090b0e,
  carbon = 0x1e2229,
  silver = 0xabb1b8,
  white = 0xedece5;
const metal = 3,
  lit = 1,
  sides = [-1, 1];

const daylight = { land: '#bfced7', water: '#85c8ef', local: '#e3edf3', main: '#ffffff', highway: '#ffdd89' };
const evening = { land: '#243142', water: '#114978', local: '#53677f', main: '#778ba4', highway: '#a29e85' };
// These paths are shared across both seats and paint options. The navigation
// display only traces public roads, without revealing undiscovered places.
let roads;
export function navigation(g, car, night, width = 462, height = 400, ink = night ? evening : daylight) {
  roads ??= {
    local: trace(localStreets),
    main: trace([...streets, trackLine]),
    highway: trace([...paths, ...accesses.flatMap((a) => a.ramps)].map((p) => p.pts)),
    water: trace([riverOutline]),
  };
  g.fillStyle = ink.land;
  g.fillRect(0, 0, width, height);
  g.save();
  g.beginPath();
  g.rect(0, 0, width, height);
  g.clip();
  g.translate(width / 2, height * 0.565);
  g.save();
  g.rotate(-Math.PI / 2 - (car.a || 0));
  g.scale(0.47, 0.47);
  g.translate(-(car.x || 0), -(car.z || 0));
  g.fillStyle = ink.water;
  g.fill(roads.water);
  g.fillRect(-5000, shore, 10000, 5000);
  g.lineCap = g.lineJoin = 'round';
  const stroke = (path, ink, width) => {
    g.strokeStyle = ink;
    g.lineWidth = width;
    g.stroke(path);
  };
  stroke(roads.local, ink.local, 11);
  stroke(roads.main, ink.main, 21);
  stroke(roads.highway, ink.highway, 25);
  if (car.auto && car.pilotRoute?.length) {
    const route = trace([[car, ...car.pilotRoute]]);
    stroke(route, night ? '#0b356d' : '#afcfff', 31);
    stroke(route, '#147bfe', 18);
  }
  g.restore();
  // The red pointer stays vertical while the road network rotates.
  g.beginPath();
  g.arc(0, 0, 36, 0, Math.PI * 2);
  g.fillStyle = '#ffffff';
  g.fill();
  g.fillStyle = '#e62932';
  g.fill(new Path2D('M0 -25 L21 19 L0 11 L-21 19 Z'));
  g.restore();
}

function screen(g, car, bodyColor, station, night, modelY) {
  const ink = night ? '#f0f3f7' : '#14171c',
    muted = night ? '#b9c6d5' : '#626c76';
  g.fillStyle = night ? '#15191f' : '#f6f8fa';
  g.fillRect(0, 0, 768, 460);
  navigation(g, car, night);
  function label(text, x, y, size, ink) {
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = 'bold ' + size + 'px Arial';
    g.fillText(text, x, y);
  }
  const blue = night ? '#59b2ff' : '#146bdd';
  label(Math.round(Math.abs(car.v) * 3.6), 615, 125, 129, ink);
  label('km/h', 615, 167, 34, muted);
  label(gearText(selectedGear(car)), 516, 204, 40, ink);
  if (car.auto) label('AUTO', 675, 204, 36, blue);
  for (const side of sides) {
    g.strokeStyle = car.auto ? blue : night ? '#52657b' : '#b6c0c9';
    g.lineWidth = car.auto ? 10 : 7;
    g.beginPath();
    g.moveTo(615 + side * 53, 228);
    g.lineTo(615 + side * 111, 390);
    g.stroke();
  }
  // Plan view with black glass and the selected body paint.
  g.save();
  g.translate(615, 311);
  g.fillStyle = bodyColor;
  g.strokeStyle = muted;
  g.lineWidth = 4;
  g.beginPath();
  g.roundRect(-35, -69, 70, 138, 23);
  g.fill();
  g.stroke();
  g.fillStyle = '#222d3b';
  g.fill(new Path2D('M-27 -32 Q0 -43 27 -32 L25 37 Q0 47 -25 37Z'));
  for (const side of sides) {
    g.fillStyle = '#f72931';
    g.fillRect(17 * side - 10, 55, 20, 7);
  }
  if (modelY) {
    g.fillRect(-24, 55, 48, 6);
    g.fillStyle = '#d9efff';
    g.fillRect(-25, -56, 50, 5);
  }
  g.restore();
  g.fillStyle = night ? '#262c34' : '#fff';
  g.fillRect(0, 400, 768, 60);
  label('T E S L A', 117, 443, 32, ink);
  label('FM  ' + (['—', '89.7', '96.4', '103.2'][station] ?? '—'), 393, 443, 33, ink);
  label(modelY ? 'MODEL Y' : 'MODEL 3', 649, 443, 32, ink);
}

// Horizontal vent, wraparound light strip and two charging pads.
function consoleTrim(parent, cabin) {
  const b = new Batch();
  trim(b, 0.812, -0.184, 0, 0.518, 0.308, 1.59, black);
  trim(b, 0.804, -0.053, 0, 0.492, 0.092, 1.581, carbon);
  trim(b, 0.548, -0.091, 0, 0.054, 0.067, 1.533, cabin.performance ? 0x474c54 : white);
  b.box(0.531, -0.122, 0, 0.026, 0.008, 1.537, silver, metal);
  b.box(0.547, -0.142, 0, 0.021, 0.025, 1.537, black);
  trim(b, 0.607, -0.252, 0, 0.156, 0.189, 1.52, carbon);
  b.bar([0.389, -0.097, cabin.driverSide], [0.592, -0.192, cabin.driverSide], 0.04, black, 0, 24);
  for (const s of sides) {
    b.tube(
      [
        [0.54, -0.052, 0],
        [0.54, -0.052, s * 0.648],
        [0.565, -0.052, s * 0.711],
        [0.627, -0.052, s * 0.747],
        [0.727, -0.052, s * 0.747],
      ],
      0.004,
      0x62ccff,
      lit,
    );
  }
  trim(b, 0.108, -0.336, 0, 0.841, 0.13, 0.322, black);
  trim(b, 0.116, -0.268, 0, 0.578, 0.028, 0.311, 0x393b3e);
  for (const side of sides)
    b.bar([0.039, -0.254, 0.152 * side], [0.396, -0.254, 0.152 * side], 0.0025, silver, metal);
  trim(b, -0.122, -0.233, 0, 0.343, 0.081, 0.332, carbon);
  for (const s of sides) {
    const z = 0.073 * s;
    trim(b, 0.422, -0.205, z, 0.235, 0.035, 0.153, black, 0, 0.688);
    trim(b, 0.415, -0.189, z, 0.19, 0.008, 0.123, carbon, 0, 0.688);
    b.cylinder(0.154, -0.252, z, 0.054, 0.009, silver, metal, 1, 32);
    b.cylinder(0.154, -0.248, z, 0.05, 0.005, 0x24252a, 0, 1, 32);
    b.cylinder(0.154, -0.246, z, 0.043, 0.003, 0x090a0d, 0, 1, 32);
    b.cylinder(0.149, -0.244, z, 0.031, 0.002, 0x151619, 0, 1, 32);
  }
  b.build(parent);
}
function steering(parent, cabin, mount) {
  const wheel = mount(parent, 0.393, -0.097, cabin.driverSide, 0.318);
  const b = new Batch();
  const rim = (r, d, z, c, m = 0) => {
    const torus = new T.TorusGeometry(r, d, 10, 68);
    const pos = torus.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < -0.14) pos.setY(i, -0.14 + (y + 0.14) * 0.65);
    }
    torus.computeVertexNormals();
    b.shape(torus, 0, 0, z, 1, 1, 1, c, m);
  };
  rim(0.18, 0.018, 0, black);
  rim(0.161, 0.002, 0.004, silver, metal);
  for (const s of sides) {
    trim(b, 0.112 * s, 0.002, -0.008, 0.13, 0.049, 0.036, black, 0, 0.145 * s);
    b.bar([s * 0.038, -0.03, -0.013], [s * 0.019, -0.163, -0.008], 0.016, black);
    b.bar([s * 0.051, -0.032, 0.004], [s * 0.027, -0.161, 0.006], 0.004, silver, metal);
    b.bar([s * 0.062, -0.023, 0.008], [s * 0.169, -0.011, 0.009], 0.003, silver, metal);
    trim(b, 0.112 * s, 0.007, 0.012, 0.073, 0.036, 0.01, 0x17191c, 2, 0.128 * s);
    b.cylinder(0.103 * s, 0.004, 0.019, 0.009, 0.017, silver, metal, 1, 16, 0, Math.PI / 2);
    for (let j = -1; j <= 1; j++)
      b.cylinder(0.103 * s + j * 0.004, 0.004, 0.019, 0.0096, 0.0014, black, 0, 1, 14, 0, Math.PI / 2);
    for (const y of [0.001, 0.016]) b.box(s * 0.132, y, 0.018, 0.01, 0.002, 0.002, white);
    b.ball(0.166 * s, 0.035, 0, 0.024, 0.04, 0.019, black);
  }
  trim(b, 0, -0.012, 0.007, 0.159, 0.12, 0.057, carbon);
  trim(b, 0, -0.012, 0.018, 0.153, 0.115, 0.044, black);
  b.face(0, -0.004, 0.041, 0.104, 0.012, 'unit-m3-decal-word', white, 0);
  b.build(wheel);
  return wheel;
}

const bezel = mergeVertices(new RoundedBoxGeometry(0.406, 0.248, 0.021, 2, 0.009));
export function teslaPanel(parent, cabin, station, mount) {
  consoleTrim(parent, cabin);
  const wheel = steering(parent, cabin, mount);
  const tablet = mount(parent, 0.503, cabin.modelY ? 0.015 : -0.01, -0.043, 0.228);
  const b = new Batch();
  b.shape(bezel, 0, 0, 0, 1, 1, 1, black);
  b.box(0, 0, -0.046, 0.052, 0.103, 0.081, carbon);
  b.build(tablet);
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 460;
  const g = canvas.getContext('2d');
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  const face = new T.Mesh(new T.PlaneGeometry(0.385, 0.23), new T.MeshBasicMaterial({ map: texture }));
  face.position.z = 0.011;
  tablet.add(face);
  const paint = '#' + new T.Color(cabin.color).getHexString();
  let last,
    elapsed = 0;
  return {
    update(car, dt, day) {
      wheel.rotation.z = -(car.steer || 0) * 2.35;
      elapsed += dt;
      // The wheel follows every frame. Refresh the map at most ten
      // times a second and avoid canvas uploads while parked.
      if (last && elapsed < 0.1) return;
      elapsed = 0;
      const night = day < 0.53;
      const state = [
        car.auto,
        selectedGear(car),
        night,
        Math.round(car.v * 3.6),
        Math.round(car.x),
        Math.round(car.z),
        Math.round(car.a * 500),
        car.pilotRoute?.length,
      ].join();
      if (last === state) return;
      last = state;
      screen(g, car, paint, station, night, cabin.modelY);
      texture.needsUpdate = true;
    },
    dispose() {
      texture.dispose();
      face.material.dispose();
    },
  };
}
