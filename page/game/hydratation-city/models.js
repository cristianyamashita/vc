import { snowGear } from './yuki.js';
import { isCoupe, isSport } from './drivetrain.js';
import { roadWheel, fastback, roadFront, coupeTrim } from './coachwork.js';
import { pickup, truckWheel, hilux } from './pickup.js';
import { cabBody } from './cab.js';
import { vezelBadges, vezelBody, vezelWheel } from './vezel.js';
import { modelYBody, modelYWheel } from './model-y.js';
import { model3Body, model3Wheel } from './tesla.js';
import { evoBody, evoWheel } from './huracan.js';
import { mustangBody, mustangWheel } from './mustang.js';
import { f40Body, f40Wheel, popUpLamps } from './ferrari.js';
// Adapted from the project's Mercer Street procedural meshes. Each joint is
// a batch, with separate physical finishes for trim, paint and glazing.
import * as T from 'three';
const V = T.Vector3,
  PI = Math.PI,
  cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry(),
  sphere = new T.SphereGeometry(1, 12, 9);
const meshMatrix = new T.Matrix4(),
  normalMatrix = new T.Matrix3(),
  rot = new T.Quaternion(),
  euler = new T.Euler(),
  point = new V(),
  scale = new V(),
  up = new V(0, 1, 0),
  geometry = {};
const maps = {},
  materials = {},
  glow = 1,
  paint = 2,
  chrome = 3;
function material(key) {
  if (materials[key]) return materials[key];
  let o = { vertexColors: true };
  if (
    key === 'cab' ||
    key.startsWith('unit-air-') ||
    key.startsWith('unit-line-') ||
    key.startsWith('unit-rs-') ||
    key.startsWith('unit-m3-decal') ||
    key.startsWith('unit-f40-decal') ||
    key.startsWith('unit-evo-decal') ||
    key.startsWith('unit-gt-decal')
  ) o.alphaTest = 0.38;
  if (maps[key]) o.map = maps[key].color;
  let m;
  if (key === 'shade')
    m = new T.MeshBasicMaterial({ ...o, transparent: true, depthWrite: false, opacity: 0.76 });
  else if (key === 'tint' || key === 'panorama')
    m = new T.MeshStandardMaterial({
      ...o,
      color: key === 'panorama' ? 0x121b28 : 0x526e91,
      roughness: 0.09,
      metalness: 0.36,
      transparent: true,
      opacity: key === 'panorama' ? 0.82 : 0.48,
      depthWrite: false,
      side: T.DoubleSide,
    });
  else if (key.startsWith('unit-') || key === 'rescue-chevrons')
    m = new T.MeshStandardMaterial({ ...o, roughness: 0.5, emissive: 0x272727, emissiveMap: o.map });
  else if (key === 'lit' || maps[key]) m = new T.MeshBasicMaterial(o);
  else if (key === 'paint' || key === 'lacquer')
    m = new T.MeshPhysicalMaterial({
      ...o,
      roughness: 0.19,
      metalness: key === 'lacquer' ? 0.13 : 0.5,
      clearcoat: 1,
      clearcoatRoughness: 0.058,
      envMapIntensity: 1.13,
    });
  else if (key === 'metal') m = new T.MeshStandardMaterial({ ...o, metalness: 0.78, roughness: 0.19 });
  else m = new T.MeshStandardMaterial({ ...o, roughness: 0.78 });
  if (['paint', 'lacquer', 'metal', 'tint'].includes(key)) m.userData.cityFinish = key;
  if (key === 'panorama') m.userData.cityFinish = 'tint';
  return (materials[key] = m);
}
export class Batch {
  buffers = new Map();
  constructor(paintKey = 'paint') {
    this.paintKey = paintKey;
  }
  shape(g, x, y, z, w, h, d, col, mode = 0, key = '', rx = 0, ry = 0, rz = 0, uv = null) {
    if (!key) key = mode === paint ? this.paintKey : mode === chrome ? 'metal' : mode === glow ? 'lit' : 'cloth';
    if (key === 'tint') col = 0xffffff;
    if (!this.buffers.has(key))
      this.buffers.set(key, { position: [], normal: [], uv: [], paint: [], indices: [] });
    const buf = this.buffers.get(key),
      a = g.attributes,
      base = buf.position.length / 3;
    if (rx?.isQuaternion) rot.copy(rx);
    else rot.setFromEuler(euler.set(rx, ry, rz, 'YXZ'));
    meshMatrix.compose(point.set(x, y, z), rot, scale.set(w, h, d));
    normalMatrix.getNormalMatrix(meshMatrix);
    const rgb = new T.Color(col);
    for (let i = 0; i < a.position.count; i++) {
      point.fromBufferAttribute(a.position, i).applyMatrix4(meshMatrix);
      buf.position.push(point.x, point.y, point.z);
      point.fromBufferAttribute(a.normal, i).applyNormalMatrix(normalMatrix);
      buf.normal.push(point.x, point.y, point.z);
      buf.paint.push(rgb.r, rgb.g, rgb.b);
      let u = a.uv.getX(i),
        v = a.uv.getY(i);
      if (typeof uv === 'number') {
        // Project at a fixed physical scale on all six sides.
        u *= (i < 8 ? d : w) / uv;
        v *= (i >= 8 && i < 16 ? d : h) / uv;
      } else if (uv) {
        u = u * uv[2] + uv[0];
        v = v * uv[3] + uv[1];
      }
      buf.uv.push(u, v);
    }
    for (const idx of g.index.array) buf.indices.push(base + idx);
  }
  surface(cols, rows, at, col, mode = 0, key = '', reverse = false) {
    const vertices = [],
      uvs = [],
      ids = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows;
        vertices.push(...at(u, v, i, j));
        uvs.push(u, v);
        if (i && j) {
          const c = j * (cols + 1) + i,
            a = c - cols - 2,
            b = a + 1,
            d = c - 1;
          if (reverse) ids.push(a, c, b, a, d, c);
          else ids.push(a, b, c, a, c, d);
        }
      }
    const grid = new T.BufferGeometry();
    grid.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    grid.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    grid.setIndex(ids);
    grid.computeVertexNormals();
    this.shape(grid, 0, 0, 0, 1, 1, 1, col, mode, key);
  }
  tube(points, r, c, m = 0, n = 6) {
    for (let i = 1; i < points.length; i++) this.bar(points[i - 1], points[i], r, c, m, n);
  }
  box(x, y, z, w, h, d, c, m = 0, key = '', repeat = null, rx = 0, ry = 0, rz = 0) {
    this.shape(cube, x, y, z, w, h, d, c, m, key, rx, ry, rz, repeat);
  }
  face(x, y, z, w, h, key, c = 0xffffff, m = glow, rx = 0, ry = 0, uv = null) {
    this.shape(plane, x, y, z, w, h, 1, c, m, key, rx, ry, 0, uv);
  }
  ball(x, y, z, w, h, d, c, m = 0, rz = 0) {
    this.shape(sphere, x, y, z, w, h, d, c, m, '', 0, 0, rz);
  }
  cylinder(x, y, z, r, h, c, m = 0, top = 1, n = 12, rx = 0, rz = 0, key = '', uv = null) {
    const id = n + '-' + top;
    geometry[id] ??= new T.CylinderGeometry(top, 1, 1, n);
    this.shape(geometry[id], x, y, z, r, h, r, c, m, key, rx, 0, rz, uv);
  }
  bar(a, b, r, c, m = 0, n = 6) {
    const delta = new V().fromArray(b).sub(new V().fromArray(a));
    const h = delta.length();
    const q = new T.Quaternion().setFromUnitVectors(up, delta.normalize());
    this.cylinder((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, h, c, m, 1, n, q);
  }
  shade(x, y, z, w, d, a = 0.8) {
    this.face(x, y + 0.012, z, w, d, 'shade', 0x06050b, a, -PI / 2);
  }
  build(parent, x = 0, y = 0, z = 0, angle = 0) {
    const group = new T.Group();
    group.position.set(x, y, z);
    group.rotation.y = angle;
    parent.add(group);
    for (const [key, b] of this.buffers) {
      const g = new T.BufferGeometry();
      for (const attr of ['position', 'normal', 'uv', 'paint'])
        g.setAttribute(
          attr === 'paint' ? 'color' : attr,
          new T.Float32BufferAttribute(b[attr], attr === 'uv' ? 2 : 3),
        );
      g.setIndex(b.indices);
      const mesh = new T.Mesh(g, material(key));
      mesh.castShadow = mesh.receiveShadow = key !== 'shade' && key !== 'tint' && key !== 'panorama';
      group.add(mesh);
    }
    this.buffers.clear();
    return group;
  }
}
export function canvasMap(key, w, h, draw) {
  if (maps[key]) return key;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const color = new T.CanvasTexture(canvas);
  color.wrapS = color.wrapT = T.RepeatWrapping;
  color.colorSpace = T.SRGBColorSpace;
  color.anisotropy = 4;
  maps[key] = { color };
  return key;
}
function label(key, text, bg, ink, font = 'bold 70px Arial', w = 512, h = 128) {
  if (maps[key]) return key;
  return canvasMap(key, w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font;
    ctx.fillText(text, w / 2, h * 0.53, w * 0.95);
  });
}

canvasMap('shade', 128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'white');
  g.addColorStop(0.42, '#ffffffac');
  g.addColorStop(1, '#ffffff00');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
const driverSide = 0.382;
const tire = 0x16151a,
  trim = 0x21212a,
  silver = 0xc2c7cf,
  satin = 0x85858b,
  rubber = 0x111016;
const wheelbase = 1.415,
  radius = 0.352,
  arch = 0.395;

// Cross-sections are listed counterclockwise as seen from the nose.
function coachwork(b, sections, color, mode, key = '', cap = true, openFront = false) {
  const last = sections.length - 1,
    edges = sections[0].length;
  b.surface(edges, last, (_, __, i, j) => sections[j][i % edges], color, mode, key);
  if (!cap) return;
  for (const j of openFront ? [0] : [0, last]) {
    const ring = sections[j];
    const center = [ring[0][0], (ring[0][1] + ring[Math.floor(edges / 2)][1]) * 0.5, 0];
    b.surface(edges, 1, (_, __, i, k) => (k ? center : ring[i % edges]), color, mode, key, j === 0);
  }
}
function plate(id) {
  return canvasMap('plate' + id, 384, 172, (ctx, w, h) => {
    ctx.fillStyle = '#e6e3d3';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#254060';
    ctx.fillRect(0, 0, w, 17);
    ctx.fillStyle = '#e59e48';
    ctx.fillRect(0, h - 17, w, 17);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#11203c';
    ctx.font = 'bold 27px Georgia';
    ctx.fillText('HYDRATATION', 192, 43);
    ctx.font = 'bold 83px Arial';
    ctx.fillText(id, 192, 126, 362);
  });
}
const pickupWheel = truckWheel(Batch);
const masterWheel = roadWheel(Batch, false),
  taxiWheel = roadWheel(Batch, true);
// Shared wheel prototypes are built on first use and cloned per axle.
const model3 = { body: model3Body, wheel: model3Wheel, belt: 0.93, roof: 1.479 };
const customModels = {
  model3,
  vezel: { body: vezelBody, wheel: vezelWheel, decals: vezelBadges, belt: 1.039, roof: 1.545, axle: 1.305, track: 1.54 },
  modely: { body: modelYBody, wheel: modelYWheel, belt: 1.042, roof: 1.624, axle: 1.445, track: 1.636 },
  tesla: { ...model3, performance: true, staggered: true },
  ferrari: { body: f40Body, wheel: f40Wheel, belt: 0.773, roof: 1.226, staggered: true },
  mustang: { body: mustangBody, wheel: mustangWheel, belt: 0.91, roof: 1.411 },
  lamborghini: { body: evoBody, wheel: evoWheel, belt: 0.781, roof: 1.231, staggered: true },
};
const sharedWheels = new Set(
  [...masterWheel.children, ...taxiWheel.children, ...pickupWheel.children].map(
    (w) => w.geometry,
  ),
);
// Seat coordinates are local to the car. Use a full upper body for the
// neighbouring occupant, including the hands at the wheel or in the lap.
export function frontOccupant(body, type, shirt, driving) {
  const b = new Batch();
  const skin = 0xb77952,
    hair = 0x292329;
  const z = driving ? driverSide : -driverSide;
  const sport = isSport(type);
  const h = sport ? 0.24 : ['taxi', 'suv', 'cybertruck', 'hilux', 'modely', 'vezel'].includes(type) ? 0.34 : 0.29;
  b.ball(-0.046, h - 0.28, z, 0.137, 0.244, 0.183, shirt);
  b.ball(-0.045, h - 0.098, z, 0.068, 0.098, 0.067, skin);
  b.ball(-0.023, h - 0.018, z, 0.108, 0.141, 0.098, skin);
  b.ball(-0.048, h + 0.039, z, 0.117, 0.1, 0.106, hair);
  b.ball(0.081, h - 0.03, z, 0.021, 0.022, 0.019, skin);
  b.ball(0.071, h - 0.077, z, 0.005, 0.005, 0.028, 0x703e31);
  for (const s of [-1, 1]) {
    b.ball(-0.04, h - 0.034, z + 0.094 * s, 0.021, 0.032, 0.014, skin);
    b.ball(0.075, h, z + 0.04 * s, 0.009, 0.012, 0.009, hair);
    const elbow = [0.098, -0.175, z + s * 0.182];
    const hand = driving ? [0.37, -0.052, z + s * 0.19] : [0.268, -0.223, z + s * 0.082];
    b.bar([-0.055, h - 0.193, z + s * 0.144], elbow, 0.063, shirt);
    b.bar(elbow, hand, 0.042, skin);
    b.ball(...hand, 0.057, 0.039, 0.04, skin);
    b.ball(0.153, -0.247, z + s * 0.102, 0.25, 0.088, 0.088, 0x273344);
  }
  const g = b.build(body);
  g.position.y = beltHeight(type);
  return g;
}

function beltHeight(type) {
  if (customModels[type]) return customModels[type].belt;
  if (type === 'cybertruck' || type === 'hilux') return 1.135;
  if (type === 'taxi') return 0.975;
  if (type === 'suv') return 1.046;
  if (isCoupe(type)) return 0.865;
  return isSport(type) ? 0.91 : 0.96;
}

export function automobile(street, color, id, type, interior = false, wing = false) {
  const spec = customModels[type];
  if (spec) {
    if (!spec.rims) {
      spec.decals?.(canvasMap);
      const rear = spec.wheel(new Batch(), true, spec.performance);
      spec.rims = [rear, spec.staggered ? spec.wheel(new Batch(), false, spec.performance) : rear];
      for (const rim of new Set(spec.rims))
        rim.traverse((mesh) => {
          if (mesh.isMesh) sharedWheels.add(mesh.geometry);
        });
    }
    const body = new Batch('lacquer'),
      brake = new Batch(),
      tag = plate(id);
    spec.body(body, brake, canvasMap, tag, color, interior, wing, spec.performance);
    const cabin = interior
      ? {
          belt: spec.belt,
          roof: spec.roof,
          driverSide,
          sport: isSport(type),
          coupe: isCoupe(type),
          model3: spec.body === model3Body,
          modelY: type === 'modely',
          vezel: type === 'vezel',
          performance: spec.performance,
          color,
          f40: type === 'ferrari',
          mustang: type === 'mustang',
          evo: type === 'lamborghini',
        }
      : null;
    const car = assemble(street, body, null, brake, tag, cabin, spec);
    car.userData.customWing = true;
    car.userData.driver = frontOccupant(car, type, 0x43536c, true);
    car.userData.driver.visible = car.userData.brake.visible = false;
    if (type === 'ferrari') car.userData.popUp = popUpLamps(car, Batch, color);
    return car;
  }

  const b = new Batch(),
    taxi = type === 'taxi',
    suv = type === 'suv',
    sport = isSport(type),
    coupe = isCoupe(type);
  if (type === 'cybertruck' || type === 'hilux') {
    const driver = new Batch(),
      brake = new Batch(),
      tag = plate(id);
    const toyota = type === 'hilux';
    const profile = toyota
      ? hilux(b, driver, brake, tag, interior, color)
      : pickup(b, driver, brake, tag, interior);
    const cabin = interior
      ? { belt: 1.135, roof: 1.845, profile, driverSide, upholstery: 0x29313a, suv: true, electric: !toyota }
      : null;
    return assemble(street, b, driver, brake, tag, cabin, { truckAxle: toyota ? 1.54 : 1.72 });
  }
  if (taxi) {
    const driver = new Batch(),
      brake = new Batch(),
      tag = plate(id);
    const profile = cabBody(b, driver, canvasMap, tag, interior);
    for (const side of [-1, 1]) brake.box(-2.267, 0.902, side * 0.686, 0.018, 0.088, 0.156, 0xff4334, glow);
    const cabin = interior
      ? {
          belt: 0.975,
          roof: 1.748,
          profile,
          driverSide,
          upholstery: 0x32333b,
          sport: false,
          taxi: true,
          suv: true,
        }
      : null;
    return assemble(street, b, driver, brake, tag, cabin, { taxi: true });
  }

  const midEngine = coupe;
  const roof = midEngine ? 1.317 : suv ? 1.694 : sport ? 1.373 : 1.478,
    belt = beltHeight(type);
  const nose = suv ? 2.265 : 2.315,
    tail = suv ? -2.282 : -2.325;
  const end = (u) => Math.min(nose - u, u - tail);
  const hw = (u) => 0.918 - 0.015 * (u / 2) ** 2 - 0.131 * (1 - T.MathUtils.smoothstep(end(u), -0.08, 0.455));
  const heights = (u) =>
    belt - 0.16 * (1 - T.MathUtils.smoothstep(end(u), -0.035, 0.852)) * (u > 0 ? 1 : 0.6);
  const sections = [];
  function section(u, base) {
    const h = heights(u),
      w = hw(u),
      low = base ?? 0.206 + 0.046 * (1 - T.MathUtils.smoothstep(end(u), 0, 0.5));
    const side = [
      [low, w - 0.14],
      [low + 0.017, w - 0.069],
      [low + 0.041, w - 0.033],
      [Math.max(low + 0.052, 0.42), w - 0.016],
      [Math.max(low + 0.055, 0.6), w],
      [Math.max(low + 0.063, h - 0.142), w + 0.003],
      [h - 0.079, w - 0.006],
      [h - 0.045, w - 0.018],
      [h - 0.02, w - 0.062],
      [h - 0.006, w - 0.121],
      [h + 0.008, w * 0.6],
      [h + 0.017, w * 0.44],
    ];
    // Open the passenger cell below the window sills for the full interior.
    // Keep the same outer panels, fenders and bonnet in both views.
    const open = interior && u >= -1.804 && u < 1.02;
    if (open) side.splice(-2, 2, [h - 0.016, 0.788], [0.325, 0.782]);
    const ring = side.map(([y, v]) => [u, y, -v]);
    ring.push([u, open ? 0.325 : h + 0.025, 0]);
    for (const [y, v] of side.reverse()) ring.push([u, y, v]);
    sections.push(ring);
  }
  for (const u of [tail, tail + 0.022, tail + 0.083, tail + 0.165, tail + 0.305, -1.89]) section(u);
  for (const axle of [-wheelbase, wheelbase]) {
    if (axle > 0) for (const u of [-0.92, -0.76, -0.35, 0.13, 0.66, 0.918]) section(u);
    for (let j = 0; j <= 20; j++) {
      const a = (PI * j) / 20;
      section(axle - arch * Math.cos(a), radius + arch * Math.sin(a));
    }
    for (const s of [-1, 1]) {
      const lip = [];
      for (let i = 0; i <= 24; i++) {
        const a = (PI * i) / 24,
          u = axle - arch * Math.cos(a);
        lip.push([u, radius + arch * Math.sin(a), (hw(u) + 0.002) * s]);
      }
      b.tube(lip, suv ? 0.035 : 0.017, suv ? trim : color, paint);
      b.cylinder(axle, radius, s * 0.784, 0.38, 0.11, rubber, 0, 1, 32, PI / 2);
    }
  }
  section(1.89);
  if (!sport)
    for (const u of [1.98, nose - 0.24, nose - 0.154, nose - 0.072, nose - 0.021, nose]) section(u);
  coachwork(b, sections, color, paint, '', true, sport);
  b.box(0, 0.258, 0, 4.23, 0.11, 1.47, rubber);
  // Curved windshields, narrow pillars and a floating rim of brightwork.
  const gt = type === 'fordGT';
  const rear = gt ? -0.78 : midEngine ? -0.89 : suv ? -1.753 : sport ? -1.11 : -1.023;
  const start = gt ? -1.34 : midEngine ? -1.54 : suv ? -2.104 : -1.817;
  const roofStart = gt ? -0.67 : midEngine ? -0.735 : suv ? -1.64 : -0.904,
    roofEnd = midEngine ? 0.18 : sport ? 0.092 : 0.184;
  const topFront = roofEnd + 0.13,
    foot = gt ? 1.18 : 1.054;
  const profile = [
    [start, belt + 0.037, 0.824],
    [start + 0.065, belt + 0.092, 0.811],
    [rear, roof - 0.097, 0.728],
    [roofStart, roof - 0.057, 0.708],
    [-0.53, roof - 0.015, 0.699],
    [roofEnd, roof - 0.036, 0.718],
    [topFront, roof - 0.087, 0.721],
  ];
  // One continuous rake from the roof header to the cowl. The other
  // models retain the taller, two-slope cabin of the original car.
  if (!sport) profile.push([0.751, belt + 0.226, 0.771]);
  profile.push([foot, belt + 0.033, 0.812]);
  if (gt) {
    // Taper the greenhouse between the GT's rear buttresses.
    for (const section of profile) section[2] -= 0.094;
  }
  const cabin = profile.map(([u, h, w]) => [
    [u, belt - 0.039, -0.845],
    [u, belt + 0.004, -0.845],
    [u, h - 0.028, -w],
    [u, h, -w + 0.024],
    [u, h + 0.021, -w * 0.72],
    [u, h + 0.034, 0],
    [u, h + 0.021, w * 0.72],
    [u, h, w - 0.024],
    [u, h - 0.028, w],
    [u, belt + 0.004, 0.845],
    [u, belt - 0.039, 0.845],
  ]);
  if (!interior) coachwork(b, cabin, trim, 0, 'tint', false);
  const roofSections = profile.slice(2, 7).map(([u, h, w]) => [
    [u, h - 0.021, -w - 0.007],
    [u, h + 0.004, -w - 0.003],
    [u, h + 0.032, -w + 0.053],
    [u, h + 0.055, -0.434],
    [u, h + 0.071, 0],
    [u, h + 0.055, 0.434],
    [u, h + 0.032, w - 0.053],
    [u, h + 0.004, w + 0.003],
    [u, h - 0.021, w + 0.007],
  ]);
  coachwork(b, roofSections, color, paint);
  const cockpit = 0x222028,
    upholstery = suv ? 0x855344 : 0x594b42;
  if (!interior) {
    b.box((start + foot) / 2, belt + 0.012, 0, foot - start, 0.037, 1.644, cockpit);
    b.box(0.76, belt + 0.025, 0, 0.48, 0.079, 1.51, cockpit);
    b.box(start + 0.22, belt + 0.03, 0, 0.42, 0.046, 1.46, cockpit);
    const mirror = sport ? 0.246 : 0.47;
    b.box(mirror, roof - 0.105, 0, 0.04, 0.075, 0.266, trim);
    b.bar([mirror - 0.03, roof - 0.1, 0], [mirror - 0.129, roof - 0.01, 0], 0.012, trim);
    b.shape(
      new T.TorusGeometry(0.144, 0.018, 6, 20),
      0.444,
      belt + 0.109,
      driverSide,
      1,
      1,
      1,
      trim,
      0,
      '',
      0,
      1.18,
    );
  }
  for (const s of [-1, 1]) {
    if (!interior)
      for (const back of coupe ? [-0.291] : [-1.053, -0.291]) {
        b.ball(back, belt + 0.039, 0.399 * s, 0.115, 0.24, 0.239, upholstery, 0, 0.17);
        b.ball(back - 0.056, belt + 0.273, 0.399 * s, 0.075, 0.101, 0.121, upholstery);
      }
    const arc = profile.map(([u, h, w]) => [u, h - 0.007, s * (w + 0.007)]);
    b.tube(arc, 0.025, trim);
    b.tube(arc.slice(0, 3), suv ? 0.063 : 0.058, color, paint);
    b.tube(arc.slice(6), 0.04, color, paint);
    b.tube(arc.slice(2, 7), 0.022, coupe ? trim : silver, coupe ? paint : chrome);
    b.bar([-0.46, belt, s * 0.844], [-0.54, roof - 0.016, s * profile[4][2]], 0.047, trim);
    b.bar([start, belt + 0.01, 0.85 * s], [foot, belt + 0.01, 0.85 * s], 0.021, trim);
    b.bar(
      [start, belt + 0.02, 0.863 * s],
      [foot, belt + 0.02, 0.863 * s],
      0.009,
      coupe ? trim : silver,
      chrome,
    );
    if (suv) {
      b.bar([-1.29, belt, s * 0.844], [-1.36, roof - 0.044, s * 0.743], 0.043, trim);
      b.tube(
        [
          [-1.629, roof, 0.58 * s],
          [-1.485, roof + 0.11, 0.58 * s],
          [0.021, roof + 0.11, 0.58 * s],
          [0.192, roof, 0.58 * s],
        ],
        0.022,
        satin,
        chrome,
      );
    }
    // Door cut lines meet the sill and the rear wheel arch.
    for (const u of [-0.431, 0.958]) {
      b.tube(
        [
          [u, belt - 0.034, 0.889 * s],
          [u, belt - 0.089, 0.916 * s],
          [u, 0.701, 0.923 * s],
          [u, 0.48, 0.914 * s],
          [u - 0.035, 0.311, 0.885 * s],
        ],
        0.007,
        trim,
        0,
        5,
      );
    }
    b.tube(
      [
        [-1.332, belt - 0.059, 0.905 * s],
        [-1.164, 0.776, 0.924 * s],
        [-1.019, 0.618, 0.925 * s],
        [-0.94, 0.352, 0.901 * s],
        [-0.901, 0.292, 0.89 * s],
        [0.957, 0.292, 0.89 * s],
      ],
      0.007,
      trim,
    );
    b.box(0, 0.245, s * 0.889, 2.026, 0.057, 0.063, suv ? trim : color, paint);
    b.bar([-0.99, 0.243, 0.925 * s], [0.991, 0.243, 0.925 * s], 0.012, satin, chrome);
    for (const u of coupe ? [-0.231] : [-1.093, -0.231]) {
      b.ball(u, belt - 0.128, s * 0.916, 0.112, 0.036, 0.012, trim);
      b.ball(u, belt - 0.122, s * 0.932, 0.102, 0.022, 0.02, silver, chrome);
    }
    b.bar([0.69, belt + 0.035, s * 0.81], [0.625, belt + 0.116, s * 1.002], 0.031, trim);
    b.shape(sphere, 0.625, belt + 0.128, s * 1.011, 0.089, 0.063, 0.136, color, paint, '', 0, -s * 0.42);
    if (!interior) b.ball(0.568, belt + 0.131, s * 1.013, 0.038, 0.046, 0.107, silver, chrome);
    b.bar([foot - 0.015, belt + 0.027, 0.714 * s], [foot - 0.044, belt + 0.045, 0.382 * s], 0.006, trim);
    b.bar([foot - 0.025, belt + 0.043, 0.65 * s], [foot - 0.063, belt + 0.054, 0.09 * s], 0.007, rubber);
    const ridge = [];
    for (let i = 0; i <= 16; i++) {
      const u = 1.07 + i * 0.057;
      ridge.push([u, heights(u) + 0.009, s * (0.54 - i * (sport ? 0.006 : 0.001))]);
    }
    b.tube(ridge, suv ? 0.015 : 0.006, color, paint);
    if (type === 'sport')
      for (let i = 0; i < 5; i++) b.box(1.22 + 0.044 * i, belt + 0.024, 0.32 * s, 0.026, 0.01, 0.187, rubber);
  }
  // Driver is visible through both the side glass and windscreen.
  const driver = new Batch();
  driver.ball(-0.035, belt + 0.068, driverSide, 0.133, 0.188, 0.187, 0x394961);
  driver.ball(-0.008, belt + 0.271, driverSide, 0.112, 0.137, 0.102, 0xad6e4a);
  driver.ball(-0.034, belt + 0.332, driverSide, 0.117, 0.095, 0.106, 0x261e21);
  driver.ball(0.097, belt + 0.257, driverSide, 0.02, 0.022, 0.019, 0xad6e4a);
  for (const s of [-1, 1]) {
    driver.ball(0.094, belt + 0.28, driverSide + 0.04 * s, 0.009, 0.012, 0.008, trim);
    driver.ball(0.424, belt + 0.139, driverSide + 0.103 * s, 0.055, 0.036, 0.036, 0xad6e4a);
    driver.bar(
      [0.018, belt + 0.082, driverSide + 0.141 * s],
      [0.421, belt + 0.139, driverSide + 0.103 * s],
      0.041,
      0x394961,
    );
  }
  if (sport) fastback(b, sections.at(-1), nose, color, type);
  else roadFront(b, nose, type, color);
  const brake = new Batch();
  if (coupe) coupeTrim(b, brake, type, tail, color, sections, roofSections);
  b.box(tail - 0.015, 0.347, 0, 0.035, 0.083, 1.444, trim);
  b.box(tail - 0.034, 0.411, 0, 0.026, 0.022, 1.489, silver, chrome);
  if (!coupe) b.box(tail - 0.022, 0.671, 0, 0.027, 0.025, 0.929, silver, chrome);
  if (!coupe) b.ball(tail - 0.029, 0.75, 0, 0.021, 0.034, 0.067, silver, chrome);
  const plateKey = plate(id);
  const plateX = nose + (sport ? 0.022 : 0.083);
  for (const s of [-1, 1]) {
    b.box(s === 1 ? plateX : tail - 0.035, s === 1 ? 0.433 : 0.561, 0, 0.022, 0.156, 0.335, trim);
    b.face(
      s === 1 ? plateX + 0.015 : tail - 0.05,
      s === 1 ? 0.433 : 0.561,
      0,
      0.313,
      0.135,
      plateKey,
      0xc8bdba,
      glow,
      0,
      (s * PI) / 2,
    );
    if (coupe) continue;
    b.ball(tail + 0.029, 0.663, s * 0.621, 0.093, 0.122, 0.235, 0x711a24, paint);
    for (const y of [0.626, 0.692]) {
      b.tube(
        [
          [tail - 0.064, y, s * 0.442],
          [tail - 0.073, y, s * 0.633],
          [tail - 0.026, y + 0.012, s * 0.758],
          [tail + 0.092, y + 0.034, s * 0.803],
        ],
        0.022,
        0xff2720,
        glow,
      );
    }
    b.cylinder(tail, 0.26, 0.578 * s, 0.049, 0.13, silver, chrome, 1, 14, 0, PI / 2);
    b.cylinder(tail - 0.069, 0.26, 0.578 * s, 0.037, 0.012, rubber, 0, 1, 12, 0, PI / 2);
  }
  brake.box(start + 0.172, belt + 0.105, 0, 0.073, 0.034, 0.511, 0xff3028, glow);
  if (!coupe)
    for (const side of [-1, 1])
      brake.box(tail - 0.071, 0.659, side * 0.54, 0.027, 0.092, 0.229, 0xff4334, glow);
  const interiorSpec = interior
    ? { belt, roof, profile, driverSide, upholstery, sport, coupe, suv, taxi }
    : null;
  return assemble(street, b, driver, brake, plateKey, interiorSpec, {});
}
function assemble(street, b, driver, brake, plateKey, cabin, options) {
  const { taxi, truckAxle, rims, axle: offset = wheelbase, track = 1.676 } = options;
  const g = b.build(street);
  const truck = !!truckAxle;
  const wheels = [];
  for (const s of [-1, 1]) {
    for (const axle of truck ? [-truckAxle, truckAxle] : taxi ? [-1.355, 1.345] : [-offset, offset]) {
      const rim = rims
        ? rims[axle < 0 ? 0 : 1]
        : truck ? pickupWheel : taxi ? taxiWheel : masterWheel;
      const w = rim.clone();
      w.userData.radius ??= truck ? 0.432 : taxi ? 0.322 : radius;
      w.position.set(axle, w.userData.radius, s * (truck ? 0.875 : taxi ? 0.763 : track / 2));
      if (rims) w.userData.caliper = w.getObjectByName('caliper');
      w.rotation.order = 'YXZ';
      w.rotation.y = s === 1 ? 0 : PI;
      g.add(w);
      wheels.push(w);
    }
  }
  const bottom = new Batch();
  bottom.shade(0, 0.019, 0, 6.61, 2.69, 0.86);
  bottom.shade(0, 0.022, 0, 5.31, 2.22, 0.97);
  g.userData.contactShadow = bottom.build(g);

  if (cabin) g.userData.cabin = cabin;
  g.userData.plate = plateKey;
  materials[plateKey].userData.users = (materials[plateKey].userData.users || 0) + 1;
  g.userData.wheels = wheels;
  if (driver) g.userData.driver = driver.build(g);
  g.userData.bulbs = g.children.find((o) => o.material === materials.lit);
  g.userData.brake = brake.build(g);
  materials.stop ??= new T.MeshBasicMaterial({ vertexColors: true });
  materials.stop.color.setScalar(13);
  for (const lamp of g.userData.brake.children) lamp.material = materials.stop;
  return g;
}
// City patrol livery and a light bar. Share the decals, lenses and bright
// materials across the fleet, including the simplified highway models.
export function patrolKit(root, distant, word) {
  const b = new Batch();
  const roof = distant ? 1.55 : 1.51;
  const dark = 0x111c30;
  b.box(-0.24, roof + 0.047, 0, 0.235, 0.073, 1.23, dark);
  b.box(-0.24, roof + 0.118, 0, 0.214, 0.07, 1.15, 0x242c41);
  if (!distant) {
    const sign = canvasMap('patrol-' + word, 512, 116, (ctx, w, h) => {
      ctx.fillStyle = '#10213b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f6c85f';
      ctx.fillRect(0, h - 10, w, 10);
      ctx.beginPath();
      for (const [x, y] of [
        [18, 16],
        [92, 16],
        [85, 69],
        [55, 93],
        [25, 69],
      ])
        ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#10213b';
      ctx.font = 'bold 33px Arial';
      ctx.fillText('HC', 30, 56);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'italic bold 91px Arial';
      ctx.fillText(word, 302, 85, 380);
    });
    for (const side of [-1, 1]) {
      b.face(0.01, 0.594, side * 0.934, 1.75, 0.39, sign, 0xffffff, glow, 0, side > 0 ? 0 : PI);
      b.box(0, 0.323, side * 0.916, 1.76, 0.049, 0.014, dark);
      b.bar([-0.24, roof - 0.026, side * 0.4], [-0.24, roof + 0.04, side * 0.4], 0.035, dark);
    }
    b.face(-2.362, 0.79, 0, 0.85, 0.19, sign, 0xffffff, glow, 0, -PI / 2);
    b.bar([-0.7, roof - 0.03, 0], [-0.82, roof + 0.34, 0], 0.009, dark);
  }
  b.build(root);
  const lamps = [-1, 1].map((side, i) => {
    const key = i ? 'blueBeacon' : 'redBeacon';
    materials[key] ??= new T.MeshBasicMaterial({
      color: new T.Color(i ? 0x1378ff : 0xff1735).multiplyScalar(9),
    });
    const lens = new Batch();
    lens.box(-0.24, roof + 0.119, side * 0.335, 0.222, 0.081, 0.506, 0xffffff, glow, key);
    if (!distant) {
      lens.box(2.375, 0.588, side * 0.207, 0.022, 0.051, 0.117, 0xffffff, glow, key);
      lens.box(-2.385, 0.41, side * 0.5, 0.022, 0.038, 0.129, 0xffffff, glow, key);
    }
    return lens.build(root);
  });
  root.userData.flash = (phase) => {
    lamps[0].visible = phase;
    lamps[1].visible = !phase;
  };
}
export function disposeActor(root) {
  const key = root.userData.plate;
  if (key && --materials[key].userData.users === 0) {
    materials[key].dispose();
    maps[key].color.dispose();
    delete materials[key];
    delete maps[key];
  }
  root.traverse((o) => {
    if (o.isMesh && !sharedWheels.has(o.geometry)) o.geometry.dispose();
  });
}
const tau = 2 * PI,
  ink = 0x211e23,
  brass = 0xdeab56,
  cream = 0xffe3b9;

const faces = [0xf1bc92, 0xa36443, 0xce875b, 0x8b513a, 0xe2a47d, 0xc88966, 0xeda87f];
const hairColors = [0x302329, 0x221a1b, 0x553129, 0x211c21, 0xc08a56, 0x554036, 0x928582];
const outfits = [
  [0x963b31, 0x262335, 0xeab675],
  [0x34445e, 0x373141, 0xee9053],
  [0x314b41, 0x3a4057, 0xab4534],
  [0xab7654, 0x443139, 0xf1d4a1],
  [0x4c4160, 0x282936, 0xc29871],
  [0xd69736, 0x283147, 0x81403b],
  [0x343443, 0x2b3140, 0xaf9381],
  [0xc3ab8e, 0x2e3f54, 0x974232],
  [0x4f6175, 0x363141, 0xbacacd],
  [0x822e32, 0x3b3548, 0xedad63],
  [0x294755, 0x6c5344, 0xb08a57],
  [0x3b3b49, 0x2c2a32, 0x697882],
];
// Closed rings give the clothes and hair continuous shoulders, hems and folds.
function form(b, profile, color, n = 14) {
  b.surface(
    n,
    profile.length - 1,
    (u, v, i, j) => {
      const [y, rx, rz, x = 0, z = 0] = profile[j],
        a = tau * u;
      return [x + rx * Math.sin(a), y, z + rz * Math.cos(a)];
    },
    color,
  );
  for (const j of [0, profile.length - 1]) {
    const [y, rx, rz, x = 0, z = 0] = profile[j];
    b.surface(
      n,
      1,
      (u, v) => [x + rx * Math.sin(tau * u) * v, y, z + rz * Math.cos(tau * u) * v],
      color,
      0,
      '',
      j !== 0,
    );
  }
}
function head(parent, id, skin, hair, cropped, fixedPose) {
  const asleep = fixedPose === 'sleep';
  const b = new Batch(),
    cut = id % 7;
  form(
    b,
    [
      [-0.126, 0.039, 0.048, 0.046],
      [-0.104, 0.075, 0.077, 0.021],
      [-0.055, 0.099, 0.098, 0.016],
      [0.008, 0.108, 0.105, 0.011],
      [0.063, 0.104, 0.101, 0.006],
      [0.105, 0.081, 0.08],
      [0.126, 0.028, 0.052],
    ],
    skin,
    18,
  );
  const eyes = 0x211d25;
  for (const s of [-1, 1]) {
    b.ball(-0.004, -0.014, 0.105 * s, 0.024, 0.036, 0.018, skin);
    if (asleep) b.bar([0.116, 0.004, 0.032 * s], [0.104, 0.004, 0.06 * s], 0.003, eyes);
    else {
      b.ball(0.108, 0.005, 0.045 * s, 0.009, 0.011, 0.007, eyes);
      b.ball(0.115, 0.008, 0.046 * s, 0.002, 0.002, 0.002, cream, glow);
    }
    b.bar([0.113, 0.031, 0.023 * s], [0.098, 0.033, 0.068 * s], 0.0045, hair);
    if (cut === 3 || id % 8 === 1 || fixedPose === 'jet') {
      b.ball(0.114, 0.007, s * 0.05, 0.009, 0.032, 0.04, 0x27252a, chrome);
      b.bar([0.119, 0.009, 0], [0.119, 0.009, s * 0.03], 0.004, brass, chrome);
      b.bar([0.113, 0.016, s * 0.08], [0.005, 0.016, s * 0.115], 0.004, ink);
    }
  }
  b.ball(0.119, -0.019, 0, 0.019, 0.027, 0.016, skin);
  b.tube(
    [
      [0.109, -0.058, -0.024],
      [0.115, -0.061, 0],
      [0.109, -0.058, 0.024],
    ],
    0.0035,
    0x854839,
  );
  // Cap the scalp with a shaped hairline. Bangs, ears and nape stay distinct.
  b.surface(
    22,
    8,
    (u, v) => {
      const a = u * tau,
        fringe = 0.041 * Math.sin(3 * a + cut);
      const limit = 0.98 + 1.49 * (1 - Math.pow((1 + Math.sin(a)) * 0.5, 2)) + fringe;
      const t = (0.001 + 0.999 * v) * limit;
      return [
        -0.009 + 0.128 * Math.sin(t) * Math.sin(a),
        0.014 + 0.156 * Math.cos(t),
        0.12 * Math.sin(t) * Math.cos(a),
      ];
    },
    hair,
    0,
    '',
    true,
  );
  if (cropped) {
    for (let j = 0; j < 12; j++) {
      let a = j * 2.4,
        r = 0.046 + (0.041 * (j % 3)) / 2;
      b.ball(r * Math.cos(a) - 0.017, 0.132 - (j % 3) * 0.012, r * Math.sin(a), 0.061, 0.057, 0.053, hair);
    }
  } else if (cut === 0 || cut === 5) {
    b.ball(-0.089, -0.067, 0, 0.073, 0.182, 0.122, hair, 0, -0.08);
    for (const s of [-1, 1]) b.ball(-0.04, -0.034, s * 0.092, 0.063, 0.146, 0.035, hair, 0, -0.13);
  } else if (cut === 2) {
    b.ball(-0.118, 0.067, 0, 0.067, 0.057, 0.058, hair);
    b.ball(-0.16, -0.037, 0, 0.052, 0.137, 0.054, hair, 0, -0.24);
  } else if (cut === 1 || cut === 6) {
    const hat = cut === 1 ? 0x773735 : 0x243853;
    b.ball(-0.007, 0.094, 0, 0.128, 0.105, 0.127, hat);
    b.cylinder(-0.007, 0.066, 0, 0.134, 0.045, hat, 0, 0.966, 20);
    if (cut === 6) b.ball(0.105, 0.056, 0, 0.114, 0.017, 0.108, hat);
  } else {
    b.ball(0.043, 0.102, 0, 0.092, 0.068, 0.108, hair, 0, 0.23);
    b.ball(0.082, 0.081, -0.046, 0.053, 0.053, 0.045, hair);
  }
  if (cut === 4) {
    b.ball(0.042, -0.104, 0, 0.073, 0.04, 0.079, hair);
    for (const s of [-1, 1]) b.bar([0.017, -0.022, s * 0.093], [0.055, -0.102, s * 0.056], 0.017, hair);
  }
  return b.build(parent, 0.024, 0.71, 0);
}
function umbrella(parent, shade) {
  const b = new Batch();
  b.cylinder(0.203, 0.593, 0.226, 0.009, 0.975, ink);
  b.tube(
    [
      [0.203, 0.119, 0.226],
      [0.203, 0.066, 0.226],
      [0.183, 0.047, 0.226],
      [0.148, 0.053, 0.226],
      [0.144, 0.089, 0.226],
    ],
    0.011,
    0x6b442a,
  );
  // Radial seam and scalloped edge on each gores' fabric.
  for (let j = 0; j < 10; j++) {
    const at = (u, v) => {
      const a = (tau * (j + u)) / 10,
        r = 0.665 * v;
      return [
        0.203 + Math.cos(a) * r,
        1.18 - 0.227 * v * v + 0.035 * Math.sin(u * PI) * v,
        0.226 + r * Math.sin(a),
      ];
    };
    b.surface(6, 6, at, shade);
    b.surface(6, 6, at, shade, 0, '', true);
    b.tube(
      [0, 0.25, 0.5, 0.75, 1].map((t) => at(0, t)),
      0.006,
      ink,
    );
    b.bar([0.203, 0.979, 0.226], at(0, 0.63), 0.006, 0x67524d);
    b.ball(...at(0, 1), 0.013, 0.013, 0.013, brass);
  }
  b.cylinder(0.203, 1.153, 0.226, 0.014, 0.14, ink);
  return b.build(parent);
}
// The starter outfit uses short sleeves, full-length jeans and a soft
// canvas daypack. Keep separate batches at the knee, ankle and elbow.
function daypack(b) {
  const canvas = 0x806548,
    trim = 0x433b34;
  form(
    b,
    [
      [0.073, 0.048, 0.118, -0.184],
      [0.089, 0.071, 0.152, -0.185],
      [0.153, 0.083, 0.158, -0.18],
      [0.334, 0.084, 0.156, -0.17],
      [0.414, 0.071, 0.133, -0.16],
      [0.46, 0.043, 0.086, -0.158],
      [0.47, 0.028, 0.044, -0.152],
    ],
    canvas,
    20,
  );
  b.tube(
    [
      [-0.16, 0.449, -0.04],
      [-0.16, 0.493, -0.032],
      [-0.16, 0.493, 0.032],
      [-0.16, 0.449, 0.04],
    ],
    0.009,
    trim,
  );
  form(
    b,
    [
      [0.101, 0.024, 0.093, -0.242],
      [0.13, 0.048, 0.135, -0.24],
      [0.217, 0.047, 0.128, -0.24],
      [0.24, 0.027, 0.122, -0.24],
    ],
    0x6e553c,
  );
  b.bar([-0.283, 0.215, -0.081], [-0.283, 0.215, 0.081], 0.005, trim);
  b.box(-0.29, 0.193, 0.067, 0.008, 0.039, 0.011, 0xb1a691);
  for (const s of [-1, 1]) {
    b.tube(
      [
        [-0.18, 0.36, 0.132 * s],
        [-0.114, 0.465, 0.141 * s],
        [-0.051, 0.524, 0.129 * s],
        [0.049, 0.523, 0.127 * s],
        [0.119, 0.423, 0.13 * s],
        [0.085, 0.245, 0.143 * s],
        [-0.159, 0.106, 0.141 * s],
      ],
      0.018,
      trim,
    );
    b.tube(
      [
        [-0.171, 0.114, 0.154 * s],
        [-0.17, 0.3, 0.157 * s],
        [-0.163, 0.41, 0.135 * s],
        [-0.16, 0.453, 0.083 * s],
      ],
      0.005,
      trim,
    );
  }
}
function sneakers(foot, shoe, s) {
  const sole = 0xe5decc;
  form(
    foot,
    [
      [-0.092, 0.139, 0.066, 0.055],
      [-0.08, 0.154, 0.072, 0.055],
      [-0.058, 0.155, 0.071, 0.055],
    ],
    sole,
    20,
  );
  form(
    foot,
    [
      [-0.058, 0.152, 0.069, 0.055],
      [-0.032, 0.148, 0.068, 0.051],
      [0.01, 0.088, 0.064, 0.005],
      [0.035, 0.068, 0.062, -0.01],
    ],
    shoe,
    20,
  );
  for (let i = 0; i < 3; i++)
    foot.bar(
      [0.056 + i * 0.025, 0.018 - i * 0.009, -0.036],
      [0.056 + i * 0.025, 0.018 - i * 0.009, 0.036],
      0.005,
      sole,
    );
  foot.bar([-0.051, -0.021, s * 0.051], [0.034, -0.045, s * 0.069], 0.011, 0xb3afa0);
}
// Local +X points along the deck. The same mesh sits on the pavement,
// under the rider's feet or vertically against the daypack.
export function snowDeck(parent, board) {
  const b = new Batch();
  const width = board ? 0.305 : 0.117, tip = board ? 0.71 : 0.8;
  for (const z of board ? [0] : [-0.152, 0.152]) {
    const color = board ? 0x124b89 : 0xdf273e;
    b.box(0, 0.025, z, 2 * tip, 0.04, width, color);
    b.box(0, 0.048, z, 2 * tip, 0.008, width * 0.34, 0xffb934);
    for (const s of [-1, 1]) {
      b.box(s * (tip + 0.058), 0.048, z, 0.147, 0.038, width, color, 0, '', null, 0, 0, s * 0.31);
      b.ball(s * (tip + 0.122), 0.072, z, 0.062, 0.021, width / 2, color, 0, s * 0.31);
      b.box(s * tip * 0.78, 0.054, z, 0.072, 0.012, width, 0xffffff);
      b.box(s * (board ? 0.24 : 0.115), 0.076, z, board ? 0.164 : 0.086, 0.058, board ? 0.24 : width, 0x203147);
    }
  }
  return b.build(parent);
}

export function skateboard(parent) {
  const b = new Batch();
  const grip = 0x222633,
    edge = 0xffb04b,
    base = 0x00a599;
  b.box(0, 0.083, 0, 0.59, 0.019, 0.232, edge);
  b.box(0, 0.095, 0, 0.59, 0.006, 0.225, grip);
  b.box(0, 0.072, 0, 0.59, 0.005, 0.225, base);
  for (const s of [-1, 1]) {
    // Rounded, kicked-up ends, with a contrasting band across the tail.
    b.cylinder(s * 0.331, 0.094, 0, 0.116, 0.019, edge, 0, 1, 24, 0, s * 0.29);
    b.cylinder(s * 0.328, 0.105, 0, 0.113, 0.006, s < 0 ? base : grip, 0, 1, 24, 0, s * 0.29);
    b.box(s * 0.26, 0.099, 0, 0.019, 0.004, 0.225, base);
    b.box(s * 0.055, 0.068, 0, 0.048, 0.005, 0.2, s < 0 ? edge : cream, 0, '', null, 0, -0.4);
    b.box(s * 0.219, 0.055, 0, 0.065, 0.038, 0.069, 0x454856);
    b.cylinder(s * 0.219, 0.034, 0, 0.014, 0.19, 0xb9bdc4, chrome, 1, 10, PI / 2);
    for (const side of [-1, 1]) {
      b.cylinder(s * 0.219, 0.034, side * 0.093, 0.034, 0.04, 0xff752b, 0, 1, 16, PI / 2);
      b.cylinder(s * 0.219, 0.034, side * 0.114, 0.016, 0.005, cream, 0, 1, 12, PI / 2);
      b.ball(s * 0.219, 0.098, side * 0.04, 0.006, 0.002, 0.006, 0xa8aaac);
    }
  }
  const deck = b.build(parent);
  deck.name = 'skateboard';
  return deck;
}

function inlineSkate(b, side) {
  const boot = 0x162333;
  sneakers(b, boot, side);
  b.cylinder(-0.01, 0.049, 0, 0.088, 0.148, boot);
  b.cylinder(-0.01, 0.095, 0, 0.091, 0.038, 0x00c5ae);
  b.box(0.046, -0.097, 0, 0.298, 0.032, 0.058, boot);
  for (let i = 0; i < 4; i++) {
    const x = -0.081 + 0.084 * i;
    b.cylinder(x, -0.132, 0, 0.041, 0.031, 0xff7628, 0, 1, 16, PI / 2);
    b.cylinder(x, -0.132, 0, 0.024, 0.034, cream, 0, 1, 12, PI / 2);
    b.cylinder(x, -0.132, 0, 0.012, 0.043, boot, 0, 1, 10, PI / 2);
  }
}

// Bend the knee in the direction of the boot, then counter-rotate the
// ankle so the wheels or the sole remain flat against the contact plane.
function skateLeg({ hip, knee, ankle }, x, y, z, yaw) {
  const dx = x - hip.position.x,
    dz = z - hip.position.z,
    dy = hip.position.y - y;
  const along = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const across = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  const half = Math.acos(Math.min(1, Math.hypot(dx, dy, dz) / 0.86));
  hip.rotation.set(-Math.atan2(across, dy), yaw, Math.atan2(along, Math.hypot(dy, across)) + half, 'YXZ');
  knee.rotation.z = -2 * half;
  ankle.quaternion
    .copy(hip.quaternion)
    .multiply(knee.quaternion)
    .invert()
    .multiply(rot.setFromAxisAngle(up, yaw));
}

function barServing(elbow, item) {
  const b = new Batch();
  if (item === 'apple') {
    b.ball(0, 0.043, 0, 0.064, 0.063, 0.064, 0xc83b25);
    b.bar([0, 0.089, 0], [0.012, 0.13, 0], 0.006, 0x694124);
    b.ball(-0.014, 0.114, 0, 0.031, 0.009, 0.017, 0x73983a);
  } else if (item === 'fries') {
    b.box(0, 0, 0, 0.12, 0.1, 0.065, 0xd63828);
    b.box(0, 0.036, 0, 0.122, 0.012, 0.067, 0xfff5d8);
    for (let i = -3; i <= 3; i++) {
      const y = 0.07 + 0.014 * Math.sin(i * 2);
      b.box(i * 0.016, y, (i % 2) * 0.016, 0.013, 0.096, 0.013, 0xffc442, 0, '', null, 0, 0, -i * 0.09);
    }
  } else if (item === 'friedChicken') {
    b.cylinder(0, 0.008, 0, 0.014, 0.13, 0xfff5d8);
    for (const side of [-1, 1]) b.ball(side * 0.012, -0.057, 0, 0.017, 0.017, 0.017, 0xfff5d8);
    b.ball(0, 0.064, 0, 0.039, 0.05, 0.039, 0xbc5817);
    b.ball(0, 0.105, 0, 0.058, 0.059, 0.055, 0xe08726);
  } else if (item === 'beer') {
    b.cylinder(0, 0, 0, 0.055, 0.16, 0xf29a17);
    b.cylinder(0, 0.082, 0, 0.057, 0.032, 0xfff5d8);
    b.tube([[0.05, 0.05, 0], [0.09, 0.04, 0], [0.09, -0.04, 0], [0.05, -0.05, 0]], 0.009, 0xe0e7e5);
  } else {
    b.cylinder(0, 0, 0, 0.044, 0.135, 0xf39a29);
    b.cylinder(0, 0.068, 0, 0.046, 0.018, 0xfff5d8);
  }
  return b.build(elbow, 0, -0.325, 0.052);
}

export function person(parent, index, shirtColor, gear, packed = false, officer = false, fixedPose = '') {
  const marine = fixedPose === 'helm' || fixedPose === 'crew' || fixedPose === 'jet';
  const outfit = shirtColor ? [shirtColor, 0x334761, 0x394b54, 0x333439] : null,
    id = outfit ? 13 : index;
  const root = new T.Group();
  root.name = 'pedestrian';
  root.userData.skating = gear;
  parent.add(root);
  const scale = [0.956, 1.047, 0.972, 1.021, 0.91, 1.009, 0.977][id % 7];
  root.scale.setScalar(scale);

  const [coat, pants, accent, shoes = ink] = outfit ?? outfits[id % outfits.length],
    skin = faces[(id * 3) % 7],
    hair = outfit ? 0x251c1a : hairColors[(id * 5) % 7];
  const hasUmbrella = !outfit && id < 200 && id % 4 === 0,
    hasBag = id < 200 && id % 4 === 2;
  const long = id % 3 === 0,
    scarf = !outfit && id % 3 === 1,
    pack = id % 5 === 3;
  const b = new Batch();
  const hem = long ? -0.128 : -0.051;
  const flare = long ? 0.18 : 0.145;

  form(
    b,
    [
      [hem, flare, 0.208],
      [hem + 0.024, flare + 0.002, 0.204],
      [0.037, 0.133, 0.193],
      [0.117, 0.112, 0.159],
      [0.191, 0.113, 0.167],
      [0.325, 0.138, 0.195],
      [0.444, 0.142, 0.211],
      [0.507, 0.123, 0.191],
      [0.552, 0.086, 0.117, 0.016],
    ],
    coat,
    20,
  );
  b.cylinder(0.02, 0.574, 0, 0.062, 0.184, skin);
  if (outfit) {
    b.cylinder(0.019, 0.548, 0, 0.093, 0.023, 0xd4cabc, 0, 0.96, 16);
    if (officer) {
      b.box(0.128, 0.39, -0.085, 0.022, 0.075, 0.06, brass);
      b.box(-0.137, 0.35, 0, 0.018, 0.088, 0.31, 0xd4dfeb);
      b.box(0, 0.034, 0, 0.296, 0.062, 0.405, ink);
      b.box(0.146, 0.034, 0, 0.016, 0.046, 0.065, brass);
    } else if (['responder', 'attendant', 'medic'].includes(fixedPose)) {
      for (const h of [0.138, 0.203])
        form(b, [[h, 0.128, 0.184], [h + 0.035, 0.132, 0.186]], h < 0.2 ? 0xf9cf36 : 0xecefd9);
      b.box(-0.14, 0.397, 0, 0.017, 0.136, 0.262, 0xf1f4e9);
      for (const side of [0, 1])
        b.box(-0.151, 0.397, 0, 0.014, side ? 0.109 : 0.036, side ? 0.036 : 0.109, 0xe7332f);
      b.box(0.127, 0.369, 0.094, 0.038, 0.071, 0.082, 0xe7f7f0);
    } else if (marine) {
      // Flotation vest with webbing and reflective shoulder panels.
      form(b, [
        [0.086, 0.139, 0.183],
        [0.11, 0.157, 0.199],
        [0.38, 0.183, 0.214],
        [0.485, 0.172, 0.207],
        [0.534, 0.122, 0.17],
      ], 0xff6822, 20);
      for (const y of [0.143, 0.249]) {
        const r = 0.154 + y * 0.1;
        form(b, [[y, r, 0.216], [y + 0.037, r + 0.004, 0.216]], ink, 20);
        b.box(r, y + 0.019, 0, 0.023, 0.046, 0.071, 0x46505a);
      }
      for (const s of [-1, 1])
        for (const end of [-1, 1])
          b.box(end * 0.148, 0.425, s * 0.105, 0.023, 0.052, 0.077, 0xffefd3, 0, '', null, 0, -s * end * 0.45);
    } else if (!fixedPose) daypack(b);
  } else {
    b.cylinder(0.019, 0.561, 0, 0.103, 0.064, coat, 0, 1.04, 15);
    b.tube(
      [
        [flare + 0.005, hem + 0.015, 0],
        [0.137, 0.037, 0],
        [0.115, 0.127, 0],
        [0.143, 0.327, 0],
        [0.145, 0.453, 0],
      ],
      0.006,
      ink,
    );
    for (let j = 0; j < 4; j++)
      b.ball(0.13 + 0.018 * Math.cos(j * 1.7), 0.388 - j * 0.094, 0.021, 0.008, 0.011, 0.011, brass, chrome);
    for (const s of [-1, 1]) {
      b.tube(
        [
          [0.131, 0.507, 0.078 * s],
          [0.15, 0.439, 0.05 * s],
          [0.141, 0.356, 0],
        ],
        0.022,
        coat,
      );
      b.bar([0.104, 0.162, 0.105 * s], [0.12, 0.085, 0.074 * s], 0.008, ink);
    }
    if (pack) {
      for (const s of [-1, 1]) {
        b.tube(
          [
            [-0.169, 0.312, 0.152 * s],
            [-0.077, 0.529, 0.137 * s],
            [0.043, 0.522, 0.14 * s],
            [0.108, 0.401, 0.148 * s],
            [0.078, 0.24, 0.152 * s],
            [-0.18, 0.147, 0.136 * s],
          ],
          0.021,
          ink,
        );
      }
      b.ball(-0.154, 0.283, 0, 0.113, 0.225, 0.18, 0x392d2a);
      b.box(-0.23, 0.218, 0, 0.093, 0.168, 0.263, 0x86513c);
      b.box(-0.281, 0.21, 0, 0.01, 0.036, 0.068, 0xf9d897);
      b.box(-0.277, 0.275, 0, 0.012, 0.014, 0.253, brass);
    }
    if (scarf) {
      b.cylinder(0.014, 0.547, 0, 0.132, 0.081, accent, 0, 0.87, 17);
      b.box(0.147, 0.406, 0.041, 0.028, 0.225, 0.073, accent);
    }
  }
  if (snowGear(gear)) b.ball(0, -0.036, 0, 0.135, 0.104, 0.182, pants);
  const torso = b.build(root, 0, 0.91, 0);
  if (snowGear(gear)) snowDeck(root, gear === 'snowboard');
  else if (gear === 'skate') skateboard(root);
  else if (packed) {
    const deck = skateboard(torso);
    deck.position.set(-0.403, 0.24, 0);
    deck.rotation.z = -PI / 2;
  }
  const face = head(torso, id, skin, hair, !!outfit, fixedPose);
  if (officer) {
    const cap = new Batch();
    cap.cylinder(0, 0.116, 0, 0.139, 0.104, coat);
    cap.ball(0.109, 0.064, 0, 0.119, 0.015, 0.112, ink);
    cap.box(0.136, 0.117, 0, 0.014, 0.052, 0.046, brass);
    cap.build(face);
  }
  const parasol = hasUmbrella
    ? umbrella(torso, outfit ? accent : [0xa22825, 0x263356, 0xcd924c][(id / 4) % 3])
    : null;
  const shadow = new Batch();
  shadow.shade(0, 0, 0, 1.1, 0.61, 0.83);
  const contactShadow = shadow.build(root);
  const limbs = [];
  for (const s of [-1, 1]) {
    const thigh = new Batch(),
      calf = new Batch(),
      foot = new Batch();
    form(
      thigh,
      [
        [-0.45, 0.067, 0.063],
        [-0.397, 0.075, 0.069],
        [-0.25, 0.091, 0.079],
        [-0.104, 0.088, 0.077],
        [-0.044, 0.077, 0.068],
        [0.011, 0.059, 0.052],
      ],
      pants,
      10,
    );
    thigh.ball(0, -0.431, 0, 0.069, 0.069, 0.066, pants);
    form(
      calf,
      [
        [-0.414, 0.066, 0.057],
        [-0.381, 0.061, 0.056],
        [-0.182, 0.077, 0.064, -0.012],
        [-0.099, 0.076, 0.067, -0.011],
        [0, 0.069, 0.063],
      ],
      pants,
      10,
    );
    if (gear === 'roller') inlineSkate(foot, s);
    else if (outfit) {
      calf.cylinder(0, -0.403, 0, 0.066, 0.017, 0x475c73, 0, 0.96);
      sneakers(foot, shoes, s);
    } else {
      form(
        foot,
        [
          [-0.083, 0.135, 0.061, 0.056],
          [-0.066, 0.144, 0.066, 0.057],
          [-0.039, 0.136, 0.067, 0.052],
          [0.007, 0.082, 0.062],
          [0.039, 0.064, 0.053],
        ],
        shoes,
      );
      foot.box(0.049, -0.082, 0, 0.225, 0.024, 0.108, id % 3 === 1 ? 0xb59d85 : 0x19151b);
      foot.bar([0.064, 0.007, -0.041], [0.064, 0.007, 0.041], 0.007, 0x897363);
    }
    const hip = thigh.build(root, 0, 0.9, 0.084 * s),
      knee = calf.build(hip, 0, -0.43, 0),
      ankle = foot.build(knee, 0, -0.43, 0);
    const upper = new Batch(),
      lower = new Batch();
    if (outfit) {
      form(
        upper,
        [
          [-0.179, 0.081, 0.081],
          [-0.157, 0.084, 0.086],
          [-0.031, 0.084, 0.079],
          [0.027, 0.074, 0.073],
          [0.068, 0.046, 0.047],
          [0.075, 0.015, 0.021],
        ],
        coat,
      );
      upper.cylinder(0, -0.219, 0, 0.06, 0.155, skin);
      upper.ball(0, -0.285, 0, 0.061, 0.058, 0.06, skin);
    } else
      form(
        upper,
        [
          [-0.35, 0.018, 0.019],
          [-0.337, 0.043, 0.044],
          [-0.313, 0.056, 0.059],
          [-0.291, 0.062, 0.064],
          [-0.236, 0.065, 0.067],
          [-0.091, 0.071, 0.074],
          [-0.015, 0.076, 0.072],
          [0.017, 0.072, 0.067],
          [0.047, 0.051, 0.05],
          [0.064, 0.019, 0.018],
        ],
        coat,
        10,
      );
    form(
      lower,
      [
        [-0.263, 0.043, 0.048],
        [-0.232, 0.054, 0.055],
        [-0.079, 0.064, 0.061],
        [-0.021, 0.059, 0.058],
        [0.011, 0.051, 0.052],
      ],
      outfit ? skin : coat,
      10,
    );
    if (!outfit) lower.cylinder(0, -0.247, 0, 0.055, 0.047, coat, 0, 1.04);
    lower.ball(0.005, -0.304, 0, 0.043, 0.075, 0.037, skin);
    lower.ball(0.037, -0.288, -0.018 * s, 0.021, 0.037, 0.019, skin);
    const shoulder = upper.build(torso, 0, 0.441, 0.21 * s),
      elbow = lower.build(shoulder, 0, -0.291, 0);
    let bag;
    if (hasBag && s === 1) {
      const tote = new Batch();
      for (const side of [-1, 1])
        tote.tube(
          [
            [-0.083, -0.124, 0.062 * side],
            [0, 0.002, 0],
            [0.083, -0.124, 0.062 * side],
          ],
          0.009,
          ink,
        );
      tote.box(0, -0.267, 0, 0.313, 0.31, 0.145, accent);
      tote.box(0, -0.127, 0, 0.316, 0.022, 0.152, 0x745038);
      bag = tote.build(elbow, 0, -0.314, 0.043);
    }
    limbs.push({ s, hip, knee, ankle, shoulder, elbow, bag });
  }
  if (fixedPose === 'patient') {
    contactShadow.visible = false;
    for (const { s, hip, knee, shoulder, elbow } of limbs) {
      hip.rotation.z = 0.096;
      knee.rotation.z = -0.142;
      shoulder.rotation.set(-s * 0.11, 0, 0.075);
      elbow.rotation.z = 0.27;
    }
    return root;
  }
  if (marine || ['responder', 'attendant', 'operator', 'traveler'].includes(fixedPose)) {
    // Static seated rig anchored at the pelvis, including the leg spread
    // needed to straddle a PWC and reach the recessed footwells.
    const jet = fixedPose === 'jet',
      passenger = fixedPose === 'crew' || fixedPose === 'attendant' || fixedPose === 'traveler';
    const lean = jet ? 0.32 : passenger ? -0.065 : 0.12;
    contactShadow.visible = false;
    torso.position.y = 0;
    torso.rotation.z = -lean;
    face.rotation.z = lean * 0.84;
    for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
      hip.position.set(0, 0, s * (jet ? 0.158 : 0.09));
      hip.rotation.set(jet ? -s * 0.28 : 0, jet ? -s * 0.34 : 0, jet ? 1.385 : 1.54);
      knee.rotation.z = jet ? -2.15 : -1.54;
      ankle.rotation.set(jet ? s * 0.28 : 0, 0, jet ? 0.765 : 0);
      shoulder.rotation.set(0, s * (jet ? -0.22 : 0.073), passenger ? 0.18 : jet ? 0.85 : 0.7);
      elbow.rotation.z = passenger ? 1.05 : jet ? 1.48 : 1.095;
    }
    return root;
  }
  const stride = 1.24 * scale;
  function animate(t, weather, travel, walking) {
    const time = t * 0.91 + id * 2.2;
    const phase = travel / stride + id * 0.149;
    const sway = Math.sin(phase * tau);
    const hipHeight = walking ? 0.911 - 0.032 * Math.cos((phase - 0.023) * tau * 2) : 0.947;
    torso.position.y = hipHeight + 0.006 * Math.sin(time * 2);
    torso.rotation.z = walking ? -0.065 : -0.009 + 0.012 * Math.cos(time);
    torso.rotation.y = walking ? 0.089 * sway : 0.04 * Math.sin(time);
    face.rotation.y = 0.17 * Math.sin(time * 0.71);
    face.rotation.z = 0.038 * Math.sin(time * 1.1) + 0.03;
    const open = hasUmbrella && weather !== 2;
    if (parasol) parasol.visible = open;
    for (const { s, hip, knee, ankle, shoulder, elbow, bag } of limbs) {
      // In stance the planted shoe travels backwards in local space
      // at ground speed. Solve the two links from that foot position.
      const f = (phase + (s > 0 ? 0 : 0.5)) % 1;
      const swing = Math.max(0, (f - 0.56) / 0.44);
      const dx = walking ? 1.24 * (0.28 - f + swing * swing * (3 - 2 * swing)) : s * 0.046;
      const lift = walking ? 0.09 * Math.sin(PI * swing) ** 2 : 0;
      const dy = hipHeight - 0.094 - lift;
      const half = Math.acos(Math.min(1, Math.hypot(dx, dy) / 0.86));
      hip.position.y = hipHeight;
      hip.rotation.z = Math.atan2(dx, dy) + half;
      knee.rotation.z = -2 * half;
      ankle.rotation.z = -hip.rotation.z - knee.rotation.z - 0.28 * Math.sin(2 * PI * swing);
      const arm = walking ? Math.cos(phase * tau - 0.25) * s : 0.052 * Math.cos(time);
      shoulder.rotation.z = -0.14 - arm * (bag ? 0.13 : 0.33);
      elbow.rotation.x = 0;
      elbow.rotation.z = bag ? 0.11 : 0.25 + 0.12 * arm;
      if (fixedPose === 'medic') {
        shoulder.rotation.z = 0.128;
        shoulder.rotation.y = -s * 0.46;
        elbow.rotation.z = 0.93;
      }
      if (bag) bag.rotation.z = -shoulder.rotation.z - elbow.rotation.z + 0.09 * arm;
      if (open && s === 1) {
        shoulder.rotation.z = -0.34;
        elbow.rotation.z = 1.86;
      }
    }
  }

  function glide(speed, lean, cycle, effort) {
    const board = gear === 'skate';
    const sway = Math.sin(cycle) * effort;
    const kick = Math.max(0, Math.sin(cycle)) * effort;
    const crouch = Math.min(1, speed / 8);
    const y = board ? 0.98 - 0.047 * crouch - 0.085 * kick : 0.974 - 0.076 * crouch + 0.025 * sway * sway;
    torso.position.set(0, y, board ? 0 : 0.096 * sway);
    torso.rotation.set(0.38 * lean, board ? -0.99 + kick * 0.48 : 0.21 * sway, -0.11 - 0.27 * crouch);
    face.rotation.y = board ? 0.89 - 0.4 * kick : -0.19 * sway;
    face.rotation.z = 0.08 + 0.2 * crouch;
    for (const leg of limbs) {
      const { s, hip, shoulder, elbow } = leg;
      if (board) {
        const push = s > 0 ? kick : 0;
        hip.position.set(-s * 0.076, y, s * 0.04);
        skateLeg(
          leg,
          -s * 0.213 + push * (0.13 + 0.51 * Math.cos(cycle)),
          0.192 - 0.098 * push,
          -0.046 + push * 0.39,
          (s > 0 ? -1.46 : -0.91) * (1 - push),
        );
        shoulder.rotation.set(-s * (0.42 + 0.24 * crouch + 0.2 * kick), 0, -0.16 - s * 0.24);
      } else {
        const stride = s * sway;
        const lift = Math.max(0, -s * Math.cos(cycle)) * effort;
        hip.position.set(0, y, s * 0.085 + torso.position.z);
        skateLeg(
          leg,
          0.26 * stride,
          0.173 + 0.073 * lift,
          s * (0.135 + 0.17 * Math.max(0, -stride)),
          -s * (0.07 + 0.27 * Math.max(0, -stride)),
        );
        shoulder.rotation.set(-s * 0.28, 0, -0.25 - 0.75 * stride);
      }
      elbow.rotation.z = board ? 0.36 : 0.62 + 0.32 * crouch;
    }
  }

  let travel = 0,
    effort = 0,
    lastSpeed = 0,
    servings,
    held;
  root.userData.pose = (v, t, ride, dt, rain, detail, down = 0, item, lean = 0, surrender = false) => {
    if (held) held.visible = false;
    if (snowGear(gear)) {
      const board = gear === 'snowboard';
      const tuck = Math.min(1, v / 16);
      const y = 0.91 - tuck * 0.135 - 0.045 * Math.abs(lean);
      torso.position.set(-0.055, y, 0.09 * lean);
      torso.rotation.set(0.42 * lean, board ? -1.05 : 0, -0.18 - tuck * 0.32);
      face.rotation.set(0, board ? 0.94 : 0, 0.17 + tuck * 0.26);
      for (const leg of limbs) {
        const { s, hip, shoulder, elbow } = leg;
        hip.position.set(board ? -s * 0.087 : -0.055, y, (board ? 0 : s * 0.086) + 0.09 * lean);
        skateLeg(leg, board ? -s * 0.24 : 0, 0.18, board ? -0.036 : s * 0.152, board ? -1.53 - 0.23 * s : 0);
        shoulder.rotation.set(-s * (board ? 0.92 : 0.35) - lean * 0.25, 0, board ? -0.1 : -0.28);
        elbow.rotation.z = board ? 0.24 : 0.91;
      }
      return;
    }
    if (gear) {
      const pushing = detail && v > 0.25 && v >= lastSpeed - 0.001;
      effort += ((pushing ? 1 : 0) - effort) * (1 - Math.exp(-dt * 8));
      lastSpeed = v;
      travel += dt * Math.min(8, v * 1.3) * (gear === 'skate' ? 0.69 : 1);
      glide(v, lean, travel + index, effort);
      return;
    }
    if (ride) {
      // Pelvis on the saddle, hands on the grips and feet on the pegs.
      // Keep the walking cycle out of the mounted pose.
      contactShadow.visible = false;
      torso.position.set(-0.185, 1.03, 0);
      torso.rotation.set(0, 0, -0.31);
      face.rotation.z = 0.23;
      for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
        hip.position.set(-0.185, 1.03, s * 0.17);
        hip.rotation.set(-s * 0.08, 0, 0.93);
        knee.rotation.z = -1.54;
        ankle.rotation.z = 0.55;
        shoulder.rotation.set(-s * 0.13, 0, 0.73);
        elbow.rotation.z = 0.98;
      }
      return;
    }
    travel += Math.min(Math.abs(v || 0), 3.25) * dt;
    animate(detail ? t : 0, rain > 0.1 ? 1 : 2, travel, Math.abs(v) > 0.1);
    const rest = fixedPose === 'sit' || fixedPose === 'sleep';
    contactShadow.visible = !rest;
    if (rest) {
      const asleep = fixedPose === 'sleep';
      const pelvis = ((asleep ? 1.19 : 0.76) - 0.032) / scale;
      torso.position.set(0, pelvis + 0.005 * Math.sin(t * 2), 0);
      torso.rotation.set(0, 0, asleep ? PI / 2 : 0.085);
      face.rotation.set(0, asleep ? 0.4 : Math.sin(t) * 0.08, -0.05);
      for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
        hip.position.set(0, pelvis, s * 0.09);
        hip.rotation.set(-s * 0.06, 0, asleep ? 1.64 : 1.24);
        knee.rotation.z = asleep ? -0.19 : -1.26;
        ankle.rotation.z = asleep ? -0.31 : 0.02;
        shoulder.rotation.set(-s * 0.12, 0, asleep ? -0.11 : 0.16);
        elbow.rotation.z = asleep ? 0.24 : 1.12;
      }
      return;
    }
    if (item && !down && !v && !surrender) {
      if (parasol) parasol.visible = false;
      const { shoulder, elbow } = limbs.find((l) => l.s === -1);
      servings ??= new Map();
      if (!servings.has(item)) servings.set(item, barServing(elbow, item));
      held = servings.get(item);
      held.visible = true;
      const beat = detail ? Math.sin(t * 3.5 + id) : 0;
      torso.rotation.y = beat * 0.23;
      shoulder.rotation.z = 0.42 + beat * 0.16;
      elbow.rotation.z = 1.4 + beat * 0.35;
      if (item === 'apple') {
        const bite = (1 + beat) / 2;
        shoulder.rotation.z = 0.66 + 0.58 * bite;
        elbow.rotation.x = -0.44 * bite;
        elbow.rotation.z = 1.68 + 0.88 * bite;
        face.rotation.z -= 0.2 * bite;
      }
      held.rotation.z = -elbow.rotation.z - shoulder.rotation.z;
    }
    // Pose about the pelvis rather than rotating the entire upright mesh
    // through the road. Reach out on impact, then tuck a knee to stand.
    const rise = 4 * down * (1 - down);
    torso.position.x = 0.8 * down;
    contactShadow.position.x = 0.8 * down;
    contactShadow.scale.set(1 + 1.45 * down, 1 + 0.55 * down, 1);
    if (parasol && down) parasol.visible = false;
    if (down) {
      torso.position.y += (0.153 - torso.position.y) * down;
      torso.rotation.z = torso.rotation.z * (1 - down) - 1.54 * down - 0.18 * rise;
      face.rotation.y += 0.91 * down;
      face.rotation.z += 0.086 * down;
    }
    for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
      hip.position.x = torso.position.x;
      shoulder.rotation.x = -s * 0.83 * down;
      hip.rotation.x = -s * 0.146 * down;
      if (surrender && !down) {
        if (parasol) parasol.visible = false;
        shoulder.rotation.set(s * 0.54, 0, 2.24);
        elbow.rotation.z = 0.95;
      }
      if (!down) continue;
      hip.position.y = torso.position.y;
      hip.rotation.z = hip.rotation.z * (1 - down) - 1.44 * down + rise * (0.67 + s * 0.26);
      knee.rotation.z = knee.rotation.z * (1 - down) - 0.36 * down - rise * (0.77 + s * 0.29);
      ankle.rotation.z = (1 - down) * ankle.rotation.z + 0.28 * down;
      shoulder.rotation.z = shoulder.rotation.z * (1 - down) + 2.39 * down + 0.25 * rise;
      elbow.rotation.z = 0.19 + 0.57 * down + 0.63 * rise;
    }
  };
  return root;
}

// Spoked wheels and steering fork share the same axle positions as the
// rider's pedalling rig. Only the two wheel batches rotate.
export function twoWheeler(parent, motor, color, courier = false) {
  const b = new Batch(),
    gap = motor ? 0.71 : 0.597,
    black = 0x1b1f25,
    rim = 0xadb4b7;
  const rear = [-gap, 0.34, 0],
    front = [gap, 0.34, 0],
    neck = [0.392, 0.921, 0],
    crank = [-0.035, 0.325, 0],
    seat = [-0.214, 0.898, 0];
  b.tube([rear, seat, neck, crank, rear], motor ? 0.051 : 0.025, color, paint, 10);
  b.bar(crank, seat, 0.025, black);
  b.ball(...seat, 0.216, 0.067, motor ? 0.168 : 0.097, black);
  b.bar([0.394, 0.926, 0], [0.358, 1.103, 0], 0.029, rim, chrome);
  b.bar([0.36, 1.103, -0.345], [0.36, 1.103, 0.345], 0.022, rim, chrome);
  for (let s of [-1, 1]) {
    b.bar([0.36, 1.103, 0.19 * s], [0.36, 1.103, 0.36 * s], 0.034, black);
    b.bar([gap, 0.34, s * 0.081], [0.39, 0.97, s * 0.081], 0.024, rim, chrome);
    if (motor) {
      b.bar([-0.058, 0.301, s * 0.12], [-0.058, 0.301, s * 0.28], 0.024, black);
    } else {
      b.bar([-0.035, 0.325, s * 0.09], [-0.035, 0.325 + 0.153 * s, s * 0.09], 0.014, rim, chrome);
      b.box(-0.035, 0.325 + 0.153 * s, s * 0.149, 0.091, 0.029, 0.099, black);
    }
    if (motor) {
      b.bar([0.358, 1.103, 0.216 * s], [0.416, 1.276, 0.398 * s], 0.014, rim, chrome);
      b.ball(0.416, 1.276, 0.398 * s, 0.039, 0.055, 0.09, black);
      b.bar([-0.74, 0.384, 0.21 * s], [-0.08, 0.277, 0.21 * s], 0.058, rim, chrome, 16);
    }
  }
  if (motor) {
    if (courier) {
      b.box(-0.77, 0.94, 0, 0.48, 0.052, 0.47, black);
      b.box(-0.77, 1.18, 0, 0.47, 0.45, 0.51, 0xeb5118);
      b.box(-0.77, 1.395, 0, 0.5, 0.055, 0.54, 0xff922d);
      b.box(-0.77, 1.3, 0, 0.48, 0.038, 0.52, 0xfff1b9, glow);
      const icon = label('delivery-box', 'MARÉ', '#e54c1f', '#ffffff', 'bold 97px Arial');
      b.face(-1.01, 1.15, 0, 0.43, 0.13, icon, 0xffffff, glow, 0, -PI / 2);
    }
    b.ball(0.147, 0.835, 0, 0.362, 0.212, 0.209, color, paint);
    b.ball(-0.451, 0.808, 0, 0.342, 0.118, 0.171, color, paint);
    b.box(0, 0.469, 0, 0.428, 0.34, 0.306, black);
    for (let j = 0; j < 6; j++) b.box(0.01, 0.405 + j * 0.047, 0, 0.419, 0.014, 0.33, 0x8c9296, chrome);
    b.cylinder(0.537, 0.95, 0, 0.137, 0.158, black, 0, 1, 22, 0, PI / 2);
    b.cylinder(0.621, 0.95, 0, 0.112, 0.021, 0xfff2c9, glow, 1, 22, 0, PI / 2);
    b.box(-0.787, 0.83, 0, 0.043, 0.062, 0.268, 0xda2817, glow);
  } else {
    b.bar([-0.035, 0.325, 0.09], [-gap, 0.4, 0.09], 0.008, black);
    b.bar([-0.035, 0.294, 0.09], [-gap, 0.31, 0.09], 0.008, black);
    b.box(-0.33, 0.793, 0, 0.085, 0.047, 0.082, 0xff3b20, glow);
  }
  const shadow = new Batch();
  shadow.shade(0, 0, 0, 2.18, 0.69);
  const g = shadow.build(parent);
  const frame = b.build(g);
  g.userData.frame = frame;
  g.userData.balance = (lean, lift) => {
    // Roll around the tyre contact line. Centre the projected wheelbase
    // and keep the lower tyre tangent to the road throughout the lift.
    const rise = gap * Math.abs(Math.sin(lift)) + rear[1] * (1 - Math.cos(lift));
    const rubber = motor ? 0.07 : 0.024;
    frame.rotation.set(lean, 0, lift, 'XYZ');
    frame.position.set(
      rear[1] * Math.sin(lift),
      rise * Math.cos(lean) + rubber * (1 - Math.cos(lean)),
      rise * Math.sin(lean),
    );
  };
  g.userData.wheels = [rear, front].map((axle) => {
    const w = new Batch();
    w.shape(new T.TorusGeometry(motor ? 0.27 : 0.316, motor ? 0.07 : 0.024, 10, 36), 0, 0, 0, 1, 1, 1, black);
    w.shape(new T.TorusGeometry(motor ? 0.212 : 0.29, 0.014, 6, 32), 0, 0, 0, 1, 1, 1, rim, chrome);
    w.cylinder(0, 0, 0, motor ? 0.124 : 0.044, 0.148, rim, chrome, 1, 20, PI / 2);
    let count = motor ? 10 : 24;
    for (let j = 0; j < count; j++) {
      let a = (j * 2 * PI) / count;
      w.bar([0, 0, 0], [0.296 * Math.cos(a), 0.296 * Math.sin(a), 0], motor ? 0.015 : 0.003, rim, chrome);
    }
    return w.build(frame, ...axle);
  });
  return g;
}
