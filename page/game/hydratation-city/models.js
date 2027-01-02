import { cayenneModel } from './cayenne.js';
import { pajeroModel } from './pajero.js';
import { bentaygaModel } from './bentayga.js';
import { upholstery } from './classic-cabin.js';
import { classicModels } from './classic-body.js';
import { motorcycle, bikeRims, helmet } from './motorcycle.js';
import { backpack, footwear } from './accessories.js';
import { hairstyle } from './hair.js';
import { hairColors as dyes } from './barber.js';
import { sparring } from './blows.js';
import { backAt, chestAt, embody, occupant, peopleReady, straps } from './people.js';
import { resident } from './residents.js';
import { bathing, hides } from './clothing.js';
import { snowGear } from './yuki.js';
import { manner } from './sitting.js';
import { flows } from './skirt.js';
import { bareSteel, isCoupe, isSport } from './drivetrain.js';
import { roadModels } from './road-cars.js';
import { roadWheel } from './coachwork.js';
import { castOf } from './drivers.js';
import { pickup, truckWheel, driverSide as truckSide } from './pickup.js';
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
    key.startsWith('unit-road-') ||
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
  else if (key === 'satin')
    m = new T.MeshPhysicalMaterial({ ...o, roughness: 0.39, metalness: 0.54, clearcoat: 0.42, clearcoatRoughness: 0.28 });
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
  else if (key === 'steel') m = new T.MeshStandardMaterial({ ...o, metalness: 0.72, roughness: 0.37, envMapIntensity: 1.2 });
  else m = new T.MeshStandardMaterial({ ...o, roughness: 0.78 });
  if (['paint', 'lacquer', 'metal', 'tint'].includes(key)) m.userData.cityFinish = key;
  if (key === 'satin' || key === 'steel') m.userData.cityFinish = 'lacquer';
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
    const rgb = typeof col === 'function' ? null : new T.Color(col);
    for (let i = 0; i < a.position.count; i++) {
      point.fromBufferAttribute(a.position, i).applyMatrix4(meshMatrix);
      buf.position.push(point.x, point.y, point.z);
      point.fromBufferAttribute(a.normal, i).applyNormalMatrix(normalMatrix);
      buf.normal.push(point.x, point.y, point.z);
      let u = a.uv.getX(i),
        v = a.uv.getY(i);
      const tint = rgb ?? col(u, v);
      buf.paint.push(tint.r, tint.g, tint.b);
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
const wheelbase = 1.415;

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
const taxiWheel = roadWheel(Batch);
// Shared wheel prototypes are built on first use and cloned per axle.
const model3 = { body: model3Body, wheel: model3Wheel, belt: 0.93, roof: 1.479 };
const customModels = {
  ...roadModels,
  ...classicModels,
  bentayga: bentaygaModel,
  cayenne: cayenneModel,
  pajero: pajeroModel,
  model3,
  vezel: { body: vezelBody, wheel: vezelWheel, decals: vezelBadges, belt: 1.039, roof: 1.545, axle: 1.305, track: 1.54 },
  modely: { body: modelYBody, wheel: modelYWheel, belt: 1.042, roof: 1.624, axle: 1.445, track: 1.636 },
  tesla: { ...model3, performance: true, staggered: true },
  ferrari: { body: f40Body, wheel: f40Wheel, belt: 0.773, roof: 1.226, staggered: true },
  mustang: { body: mustangBody, wheel: mustangWheel, belt: 0.91, roof: 1.411 },
  lamborghini: { body: evoBody, wheel: evoWheel, belt: 0.781, roof: 1.231, staggered: true },
};
const sharedWheels = new Set(
  [...taxiWheel.children, ...pickupWheel.children].map(
    (w) => w.geometry,
  ),
);
// Seat coordinates are local to the car. Use a full upper body for the
// neighbouring occupant, including the hands at the wheel or in the lap.
export function seatPlan(type, driving) {
  const classic = classicModels[type]?.classic;
  const z = (driving ? 1 : -1) * (classic?.driverSide ?? customModels[type]?.driverSide ?? (type === 'cybertruck' ? truckSide : driverSide));
  const sport = isSport(type);
  const h = classic ? Math.min(0.278, classic.roof - classic.belt - 0.19)
    : type === 'fordGT' ? 0.173
    : sport ? 0.24
    : ['taxi', 'suv', 'cybertruck', 'hilux', 'modely', 'bentayga', 'cayenne', 'pajero'].includes(type) ? 0.34
    : type === 'vezel' ? 0.295 : 0.29;
  const reach = driving ? [0.355, -0.04, 0.172] : [0.2, h - 0.545, 0.1];
  return {
    z, h, classic, base: { x: classic ? classic.seat : 0, y: beltHeight(type) },
    eyes: [0.005, h, z], hands: [-1, 1].map((s) => [reach[0], reach[1], z + s * reach[2]]), lean: h < 0.28 ? 0.36 : 0.26,
  };
}
export function frontOccupant(body, type, shirt, driving, look, clothes, driver) {
  const b = new Batch();
  const skin = 0xb77952,
    hair = 0x292329;
  const { z, h, classic, base, eyes, hands, lean } = seatPlan(type, driving);
  if (peopleReady()) {
    const g = new T.Group();
    // The driver of a car in the street is far away and changes with the car.
    const cast = resident(clothes ? { shirtColor: shirt, look, clothes } : driver ?? body.userData.crew ?? { index: 5 });
    g.add(occupant(cast, {
      eyes, hands, lean,
      close: !driver || !!clothes,
    }));
    g.userData.face = g.children[0].userData.face;
    g.position.set(base.x, base.y, 0);
    g.userData.hip = new T.Vector3(g.position.x - 0.04, g.position.y + h - 0.7, z);
    body.add(g);
    return g;
  }
  b.ball(-0.046, h - 0.28, z, 0.137, 0.244, 0.183, shirt);
  b.ball(-0.045, h - 0.098, z, 0.068, 0.098, 0.067, skin);
  if (!look) {
    b.ball(-0.023, h - 0.018, z, 0.108, 0.141, 0.098, skin);
    b.ball(-0.048, h + 0.039, z, 0.117, 0.1, 0.106, hair);
    b.ball(0.081, h - 0.03, z, 0.021, 0.022, 0.019, skin);
    b.ball(0.071, h - 0.077, z, 0.005, 0.005, 0.028, 0x703e31);
  }
  for (const s of [-1, 1]) {
    if (!look) {
      b.ball(-0.04, h - 0.034, z + 0.094 * s, 0.021, 0.032, 0.014, skin);
      b.ball(0.075, h, z + 0.04 * s, 0.009, 0.012, 0.009, hair);
    }
    const elbow = [0.098, -0.175, z + s * 0.182];
    const hand = driving ? [0.37, -0.052, z + s * 0.19] : [0.268, -0.223, z + s * 0.082];
    b.bar([-0.055, h - 0.193, z + s * 0.144], elbow, 0.063, clothes?.top.style === 'tank' ? skin : shirt);
    b.bar(elbow, hand, 0.042, longSleeves(clothes?.top.style) ? shirt : skin);
    b.ball(...hand, 0.057, 0.039, 0.04, skin);
    b.ball(0.153, -0.247, z + s * 0.102, 0.25, 0.088, 0.088, clothes?.bottom.color ?? 0x273344);
  }
  const g = b.build(body);
  if (look) head(g, 13, skin, dyes.espresso, true, '', look).position.set(-0.035, h - 0.018, z);
  g.position.y = beltHeight(type);
  if (classic) g.position.x = classic.seat;
  return g;
}

export function beltHeight(type) {
  if (customModels[type]) return customModels[type].belt;
  if (type === 'cybertruck' || type === 'hilux') return 1.135;
  if (type === 'taxi') return 0.975;
  if (isCoupe(type)) return 0.865;
  return isSport(type) ? 0.91 : 0.96;
}

export function automobile(street, color, id, type, interior = false, wing = false) {
  const spec = customModels[type] ?? (type === 'taxi' || type === 'cybertruck' ? null : roadModels.car);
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
    const body = new Batch(spec.finish ?? 'lacquer'),
      brake = new Batch(),
      tag = plate(id);
    spec.body(body, brake, canvasMap, tag, color, interior, wing, spec.performance);
    if (spec.classic) upholstery(body, { ...spec.classic, color }, interior, canvasMap);
    const cabin = interior
      ? {
          belt: spec.belt,
          roof: spec.roof,
          driverSide: spec.classic?.driverSide ?? spec.driverSide ?? driverSide,
          classic: spec.classic,
          profile: spec.rails,
          gaugeStyle: spec.gaugeStyle,
          mirrorX: spec.mirrorX,
          badge: spec.badge,
          accent: spec.accent,
          upholstery: spec.upholstery,
          suv: spec.suv,
          fordGT: type === 'fordGT',
          hilux: type === 'hilux',
          sport: isSport(type),
          coupe: isCoupe(type),
          model3: spec.body === model3Body,
          modelY: type === 'modely',
          bentayga: type === 'bentayga',
          cayenne: type === 'cayenne',
          pajero: type === 'pajero',
          vezel: type === 'vezel',
          performance: spec.performance,
          color,
          f40: type === 'ferrari',
          mustang: type === 'mustang',
          evo: type === 'lamborghini',
        }
      : null;
    const car = assemble(street, body, null, brake, tag, cabin, spec);
    car.userData.customWing = spec.customWing ?? true;
    car.userData.crew = chauffeur(car, id);
    car.userData.driver = frontOccupant(car, type, 0x43536c, true, null, null, car.userData.crew);
    car.userData.redress = redress(car, id, (...looks) => frontOccupant(car, type, 0x43536c, true, ...looks));
    car.userData.driver.visible = car.userData.brake.visible = false;
    if (spec.spoiler) car.userData.spoiler = spec.spoiler(car, Batch, color, wing);
    if (spec.popUp) car.userData.popUp = spec.popUp(car, Batch, color);
    if (type === 'ferrari') car.userData.popUp = popUpLamps(car, Batch, color);
    return car;
  }

  const b = new Batch();
  if (type === 'cybertruck') {
    const driver = new Batch(),
      brake = new Batch(),
      tag = plate(id);
    const profile = pickup(b, driver, brake, tag, interior, color === bareSteel ? undefined : color);
    const cabin = interior
      ? { belt: 1.135, roof: 1.845, profile, driverSide: truckSide, suv: true, cybertruck: true }
      : null;
    return staffed(assemble(street, b, driver, brake, tag, cabin, { truckAxle: 1.72 }), id, [0.095, 1.548, truckSide], [0.46, 1.13, 0.17]);
  }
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
  return staffed(assemble(street, b, driver, brake, tag, cabin, { taxi: true }), id, [0.235, 1.4, 0.39], [0.5, 1.165, 0.145]);
}

// Who drives: a resident chosen by the plate, an officer in a patrol car, or
// the player who took the wheel.
const chauffeur = (car, id) => {
  const index = castOf(id);
  return car.userData.patrol ? { index, shirtColor: 0x153459, officer: true } : { index };
};
function redress(car, id, seat) {
  let worn;
  return (key, player) => {
    if (worn === key || !peopleReady()) return;
    worn = key;
    const { driver } = car.userData;
    disposeActor(driver);
    car.remove(driver);
    car.userData.driver = seat(player?.hair, player?.clothes, chauffeur(car, id));
    car.userData.driver.visible = driver.visible;
  };
}
// A driver who was shot falls forward over the wheel: from 0, upright, to 1.
const upright = new T.Vector3();
export function slump(g, amount) {
  const { hip } = g.userData;
  if (!hip || (!amount && !g.userData.seated)) return;
  const seated = (g.userData.seated ??= g.position.clone());
  g.rotation.set(0.16 * amount, 0, -0.6 * amount);
  g.position.copy(upright.subVectors(seated, hip).applyEuler(g.rotation)).add(hip);
}
export function staffed(car, id, eyes, [x, y, wide], shins) {
  car.userData.crew = chauffeur(car, id);
  car.userData.driver ??= new T.Group();
  car.userData.redress = redress(car, id, (look, clothes, driver) => {
    const g = new T.Group();
    const cast = resident(clothes ? { shirtColor: clothes.top.color, look, clothes } : driver);
    g.add(occupant(cast, { eyes, hands: [-1, 1].map((s) => [x, y, eyes[2] + s * wide]), close: !!clothes, shins }));
    g.userData.face = g.children[0].userData.face;
    g.userData.hip = new T.Vector3(eyes[0] - 0.04, eyes[1] - 0.7, eyes[2]);
    car.add(g);
    return g;
  });
  return car;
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
        : truck ? pickupWheel : taxiWheel;
      const w = rim.clone();
      w.userData.radius ??= truck ? 0.432 : taxi ? 0.322 : 0.352;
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
  const roof = 1.461;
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
      b.face(0.01, 0.594, side * 0.901, 1.685, 0.352, sign, 0xffffff, glow, 0, side > 0 ? 0 : PI);
      b.box(0, 0.346, side * 0.868, 1.68, 0.043, 0.012, dark);
      for (let i = 0; i < 9; i++) {
        const x = -0.74 + i * 0.183;
        b.box(x, 0.393, side * 0.884, 0.083, 0.044, 0.01, 0xffcd51);
        b.box(x + 0.088, 0.393, side * 0.884, 0.086, 0.044, 0.01, dark);
      }
      b.bar([1.834, 0.754, 0.433 * side], [2.326, 0.628, 0.321 * side], 0.018, dark);
      b.bar([2.361, 0.309, 0.463 * side], [2.361, 0.645, 0.463 * side], 0.027, dark);
      b.bar([-0.24, roof - 0.026, side * 0.4], [-0.24, roof + 0.04, side * 0.4], 0.035, dark);
    }
    b.bar([2.361, 0.631, -0.462], [2.361, 0.631, 0.462], 0.018, dark);
    b.bar([2.361, 0.316, -0.462], [2.361, 0.316, 0.462], 0.019, dark);
    b.face(-2.368, 0.819, 0, 0.66, 0.139, sign, 0xffffff, glow, 0, -PI / 2);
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
    // Neither while the car is on its round.
    lamps[0].visible = phase === true;
    lamps[1].visible = phase === false;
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
    o.userData.spare?.dispose();
    o.skeleton?.dispose();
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
function head(parent, id, skin, hair, cropped, fixedPose, look) {
  if (fixedPose === 'helmet') return helmet(new Batch(), parent);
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
  if (cropped) {
    // The dye applies to the scalp only. Keep the original eyebrow color.
    hairstyle(b, look?.style ?? 'crop', look?.color ?? hair, skin);
    return b.build(parent, 0.024, 0.71, 0);
  }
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
  if (cut === 0 || cut === 5) {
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
// Of somebody who works in the street.
function hardHat(b, x, y) {
  b.ball(x, y, 0, 0.143, 0.128, 0.122, 0xf7f3e8);
  b.cylinder(x + 0.004, y + 0.004, 0, 0.152, 0.014, 0xf7f3e8, 0, 0.95, 20);
  b.ball(x + 0.112, y - 0.002, 0, 0.078, 0.012, 0.093, 0xf7f3e8);
  b.box(x - 0.012, y + 0.118, 0, 0.19, 0.028, 0.032, 0xf7f3e8);
  for (const s of [-1, 1]) b.box(x + 0.005, y + 0.03, s * 0.118, 0.1, 0.022, 0.012, 0xff6a1c);
}
// Glasses, a helmet and the badge of a cap follow the head of the model.
function headgear(parent, cast, fixedPose, officer) {
  const b = new Batch();
  if (fixedPose === 'helmet' || fixedPose === 'aviator') return helmet(b, parent);
  if (cast.glasses) {
    const wide = cast.sex === 'm' ? 0.032 : 0.034;
    for (const s of [-1, 1]) {
      b.ball(0.119, 0.002, s * wide, 0.006, 0.019, 0.025, 0x1c1b20, chrome);
      b.bar([0.122, 0.008, 0], [0.122, 0.008, s * 0.012], 0.0025, brass, chrome);
      b.bar([0.114, 0.009, s * (wide + 0.022)], [0.03, 0.012, s * 0.082], 0.0025, ink);
    }
  }
  if (officer) b.box(0.137, 0.082, 0, 0.012, 0.04, 0.036, brass, chrome);
  if (fixedPose === 'worker') hardHat(b, 0.008, 0.066);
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
  footwear(b, { style: 'casual', color: boot }, side, form);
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

let ring, links;
function handcuffs(parent) {
  ring ??= new T.TorusGeometry(0.037, 0.0075, 7, 18);
  links ??= new T.CylinderGeometry(0.006, 0.006, 1, 7);
  const g = new T.Group(), m = material('metal').clone();
  m.vertexColors = false;
  m.color.set(0xdfe4ea);
  for (const shape of [ring, ring, links]) g.add(new T.Mesh(shape, m));
  g.name = 'handcuffs';
  parent.add(g);
  return g;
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
  } else if (item === 'yakitori') {
    b.cylinder(0, 0.03, 0, 0.005, 0.24, 0xd9b77c);
    for (let i = 0; i < 4; i++) b.ball(0, 0.035 + i * 0.033, 0, 0.022, 0.019, 0.022, i % 2 ? 0x6f9a3c : 0xa85a22);
  } else if (item === 'ramen' || item === 'gyoza' || item === 'sushi') {
    // A bowl, or a small plate
    const bowl = item === 'ramen';
    b.cylinder(0, bowl ? 0.01 : 0, 0, bowl ? 0.085 : 0.1, bowl ? 0.07 : 0.014, bowl ? 0xb3261e : 0x26323a, 0, 1, 16);
    if (bowl) {
      b.cylinder(0, 0.047, 0, 0.078, 0.006, 0xd98a35, 0, 1, 16);
      for (let i = 0; i < 5; i++) b.box(-0.045 + i * 0.018, 0.053, -0.012, 0.007, 0.007, 0.1, 0xf5dc9a);
      b.ball(0.035, 0.055, 0.03, 0.024, 0.012, 0.024, 0xfff5e6);
      b.ball(0.035, 0.064, 0.03, 0.011, 0.006, 0.011, 0xf0a326);
    } else for (let i = 0; i < 4; i++) {
      const x = (i % 2 - 0.5) * 0.08, z = (i < 2 ? -1 : 1) * 0.034;
      if (item === 'gyoza') b.ball(x, 0.022, z, 0.033, 0.018, 0.017, i % 3 ? 0xe9cf9b : 0xcf9a55);
      else b.box(x, 0.02, z, 0.055, 0.024, 0.027, 0xfbf7ec), b.box(x, 0.037, z, 0.06, 0.011, 0.029, i % 2 ? 0xf0763f : 0xc23a3a);
    }
  } else if (item === 'burger') {
    b.ball(0, -0.022, 0, 0.056, 0.024, 0.056, 0xc98337);
    b.cylinder(0, -0.005, 0, 0.06, 0.008, 0x77a83d, 0, 1, 14);
    b.cylinder(0, 0.008, 0, 0.056, 0.02, 0x5a2f1b, 0, 1, 14);
    b.box(0, 0.021, 0, 0.088, 0.006, 0.088, 0xf6b92f);
    b.ball(0, 0.03, 0, 0.058, 0.038, 0.058, 0xd08a3a);
  } else if (item === 'pizza') {
    for (let i = 0; i < 5; i++) b.box(0, 0.01, 0.07 - i * 0.032, 0.125 - i * 0.025, 0.011, 0.033, i ? 0xf3c24d : 0xc07a31);
    for (const [x, z] of [[-0.022, 0.03], [0.026, 0.012], [0, -0.025]]) b.cylinder(x, 0.019, z, 0.014, 0.006, 0xb5301f, 0, 1, 10);
  } else if (item === 'sandwich') {
    // Two slices with the filling showing around them.
    for (const y of [-0.022, 0.03]) b.box(0, y, 0, 0.105, 0.021, 0.115, 0xe9c48c);
    for (const y of [-0.0325, 0.0415]) b.box(0, y, 0, 0.099, 0.003, 0.109, 0xb9793c);
    b.box(0, -0.006, 0, 0.116, 0.009, 0.126, 0x7fae3f);
    b.box(0, 0.003, 0, 0.108, 0.009, 0.118, 0xd2452f);
    b.box(0, 0.0125, 0, 0.114, 0.01, 0.12, 0xf7cf55);
  } else if (item === 'bottle') {
    b.cylinder(0, -0.01, 0, 0.031, 0.13, 0x6b3a14, 0, 1, 16);
    b.ball(0, 0.056, 0, 0.031, 0.03, 0.031, 0x6b3a14);
    b.cylinder(0, 0.098, 0, 0.0125, 0.075, 0x6b3a14, 0, 1, 12);
    b.cylinder(0, 0.138, 0, 0.0145, 0.011, 0x4a270c, 0, 1, 12);
    b.cylinder(0, -0.008, 0, 0.0318, 0.066, 0xf6ead0, 0, 1, 16);
    b.cylinder(0, -0.008, 0, 0.0322, 0.022, 0x0b8f7d, 0, 1, 16);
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

// Thin along X, with the screen towards the reader.
function mobile(parent, id) {
  const b = new Batch();
  b.box(0, 0, 0, 0.011, 0.152, 0.075, [0x1b1d22, 0x2d3a52, 0xd9d4ca, 0x7c2f35][id % 4]);
  b.box(-0.0065, 0, 0, 0.002, 0.138, 0.067, 0xb9dcf2, glow);
  return b.build(parent);
}

const longSleeves = (style) => ['shirt', 'hoodie', 'jacket', 'blazer', 'knit'].includes(style);
const trim = (color) => new T.Color(color).multiplyScalar(0.52);

function shirtDetails(b, style, color) {
  const rib = trim(color), piping = 0xf4efdf;
  if (style === 'shirt' || style === 'polo') {
    const formal = style === 'shirt';
    b.cylinder(0.013, 0.562, 0, 0.092, 0.062, formal ? color : rib, 0, 0.94, 16);
    for (const s of [-1, 1])
      b.tube([[0.028, 0.562, 0.084 * s], [0.112, 0.509, 0.064 * s], [0.143, 0.474, 0.04 * s]],
        0.025, formal ? color : rib);
    const placket = [[0.131, 0.513, 0], [0.145, 0.445, 0], [0.142, 0.36, 0]];
    if (formal) placket.push([0.117, 0.18, 0], [0.118, 0.11, 0], [0.15, -0.032, 0]);
    b.tube(placket, 0.01, rib);
    for (const [x, y] of placket.slice(1)) b.ball(x + 0.01, y, 0, 0.007, 0.009, 0.009, piping);
    if (formal) b.box(0.122, 0.355, 0.097, 0.014, 0.091, 0.091, rib, 0, '', null, 0, -0.36);
    else b.ball(0.127, 0.385, 0.093, 0.008, 0.022, 0.019, piping);
  } else if (style === 'hoodie' || style === 'jacket') {
    const hood = style === 'hoodie';
    form(b, [[-0.064, 0.151, 0.214], [-0.012, 0.157, 0.218]], rib, 20);
    form(b, [[-0.012, 0.158, 0.218], [0.197, 0.145, 0.199], [0.428, 0.155, 0.22], [0.507, 0.127, 0.195]], color, 20);
    if (hood) {
      b.ball(-0.136, 0.438, 0, 0.106, 0.161, 0.167, color);
      b.ball(-0.085, 0.539, 0, 0.126, 0.076, 0.171, color);
      // A kangaroo pocket follows the curve of the waist, narrowing at the top.
      b.surface(12, 3, (u, v) => {
        const z = (1 - 2 * u) * (0.124 - Math.max(0, v - 0.34) * 0.072);
        const x = (0.164 - v * 0.01) * Math.sqrt(1 - (z / 0.218) ** 2);
        return [x, 0.026 + v * 0.146, z];
      }, new T.Color(color).multiplyScalar(0.81));
    } else {
      b.cylinder(0.015, 0.553, 0, 0.099, 0.076, rib, 0, 0.89, 16);
      b.tube([[0.153, -0.058, 0], [0.15, 0.195, 0], [0.16, 0.43, 0], [0.103, 0.555, 0]], 0.009, piping);
      b.box(0.166, 0.391, 0, 0.016, 0.071, 0.021, brass);
    }
    for (const s of [-1, 1]) {
      b.bar([0.133, 0.074, s * 0.123], [0.144, 0.165, s * 0.081], 0.008, rib);
      if (hood) {
        b.tube([[-0.021, 0.564, s * 0.121], [0.086, 0.524, s * 0.113], [0.123, 0.514, s * 0.04]], 0.037, color);
        b.tube([[0.141, 0.519, s * 0.05], [0.162, 0.435, s * 0.047], [0.157, 0.31 + s * 0.021, s * 0.052]], 0.006, piping);
      }
    }
  } else if (style === 'tank') {
    for (const h of [0.035, 0.082])
      form(b, [[h, 0.138, 0.197], [h + 0.022, 0.134, 0.192]], piping);
  }
}

// Build on the two articulated leg sections so hems and pockets follow the stride.
function trouserDetails(thigh, calf, style, pants, s, cuff) {
  const seam = trim(pants);
  if (style === 'cargo') {
    form(thigh, [[-0.417, 0.085, 0.077], [-0.24, 0.103, 0.087], [-0.044, 0.089, 0.081]], pants, 12);
    thigh.box(0, -0.269, s * 0.083, 0.151, 0.163, 0.046, pants);
    thigh.box(0, -0.215, s * 0.104, 0.161, 0.06, 0.025, seam);
    thigh.ball(0, -0.221, s * 0.117, 0.009, 0.009, 0.005, brass);
    form(calf, [[cuff || -0.389, cuff ? 0.062 : 0.076, cuff ? 0.056 : 0.068],
      [(cuff || -0.389) + 0.072, 0.089, 0.08], [-0.095, 0.094, 0.081], [0, 0.078, 0.072]], pants);
  } else if (style === 'slacks') {
    const width = cuff ? 0.066 : 0.092;
    form(calf, [[cuff || -0.425, width, cuff ? 0.061 : 0.078], [-0.216, 0.088, 0.074], [0, 0.071, 0.066]], pants);
    calf.tube([[width, cuff || -0.424, 0], [0.088, -0.216, 0], [0.073, 0, 0]], 0.004, seam);
    thigh.tube([[0.068, -0.429, 0], [0.091, -0.25, 0], [0.088, -0.087, 0]], 0.004, seam);
  } else if (style === 'joggers') {
    thigh.tube([[0, -0.429, s * 0.063], [0, -0.241, s * 0.076], [0, -0.048, s * 0.072]], 0.012, 0xf0ede1);
    calf.bar([0, -0.003, s * 0.061], [0, -0.36, s * 0.057], 0.012, 0xf0ede1);
    calf.cylinder(0, -0.387, 0, 0.068, 0.062, seam);
  } else if (style === 'bermuda' || style === 'shorts') {
    const sport = style === 'shorts', hem = sport ? -0.227 : -0.393;
    form(thigh, [[hem, 0.106, 0.09], [-0.161, 0.101, 0.089], [-0.043, 0.086, 0.08]], pants);
    form(thigh, [[hem, 0.108, 0.092], [hem + 0.026, 0.107, 0.091]], sport ? 0xf4efdf : seam);
    if (sport) thigh.bar([0, hem, s * 0.088], [0, -0.05, s * 0.081], 0.013, 0xf4efdf);
    calf.cylinder(0, -0.354, 0, 0.068, 0.132, 0xf4efdf);
    calf.cylinder(0, -0.311, 0, 0.069, 0.015, pants);
  }
}

export function person(parent, index, shirtColor, gear, packed = false, officer = false, fixedPose = '', look, clothes, weapon) {
  // The stand-in below draws a skirt as wide shorts, and swimwear as a tank top and shorts.
  const ready = peopleReady();
  if (!ready && bathing(clothes)) {
    const { color } = clothes.swim;
    clothes = { ...clothes, top: { style: 'tank', color }, bottom: { style: 'shorts', color } };
    shirtColor = color;
  }
  // Nobody goes to bed with shoes on.
  const asleep = fixedPose === 'sleep';
  if (asleep && clothes) clothes = { ...clothes, shoes: { ...clothes.shoes, style: 'bare' } };
  const top = clothes?.top.style, gown = top === 'dress' && clothes.bottom.style !== 'legging';
  const bottom = gown || ['skirt', 'pleats'].includes(clothes?.bottom.style) ? 'bermuda' : clothes?.bottom.style;
  const bareLeg = bottom === 'bermuda' || bottom === 'shorts';
  // Gather wide trouser legs inside high collars as the ankle flexes.
  const cuff = gear === 'roller' ? 0 : clothes?.shoes?.style === 'boots' ? -0.31 : clothes?.shoes?.style === 'high' ? -0.352 : 0;
  const sleeveless = top === 'tank';
  const marine = fixedPose === 'helm' || fixedPose === 'crew' || fixedPose === 'jet';
  const outfit = shirtColor ? [clothes?.top.color ?? shirtColor, (gown ? clothes.top.color : clothes?.bottom.color) ?? 0x334761, 0x394b54, 0x333439] : null,
    id = outfit ? 13 : index;
  // Until the character pack arrives, the primitives below stand in for it.
  const cast = ready
    ? resident({ index, shirtColor, officer, pose: fixedPose, look, clothes, weapon }) : null;
  const root = new T.Group();
  root.name = 'pedestrian';
  root.userData.skating = gear;
  parent.add(root);
  const scale = [0.956, 1.047, 0.972, 1.021, 0.91, 1.009, 0.977][id % 7];
  root.scale.setScalar(scale);

  const [coat, pants, accent, shoes = ink] = outfit ?? outfits[id % outfits.length],
    skin = faces[(id * 3) % 7],
    hair = outfit ? dyes.espresso : hairColors[(id * 5) % 7];
  // A patient has both hands free. Nothing would follow them on the ground.
  const holds = id < 200 && fixedPose !== 'patient';
  const hasUmbrella = holds && !outfit && id % 4 === 0,
    hasBag = holds && id % 4 === 2;
  const long = id % 3 === 0,
    scarf = !outfit && id % 3 === 1,
    pack = id % 5 === 3;
  const b = new Batch();
  const hem = long ? -0.128 : -0.051;
  const flare = long ? 0.18 : 0.145;

  if (!cast) form(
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
  if (!cast) b.cylinder(0.02, 0.574, 0, 0.062, 0.184, skin);
  if (cast) {
    if (officer) {
      b.box(chestAt(cast, 0.352, -0.085) + 0.004, 0.352, -0.085, 0.012, 0.055, 0.044, brass, chrome);
    } else {
      // Nobody bathes with a backpack, unless it holds the skateboard.
      const carried = ['', 'fitting', 'bench', 'aid'].includes(fixedPose) && (packed || !bathing(clothes)) && !hides(clothes, 'pack');
      const bag = cast.pack ?? (carried ? clothes?.backpack : null);
      if (bag) backpack(b, bag, form, (style, color) => { cast.fittings = [straps(cast, style, color)]; });
    }
  } else if (outfit) {
    b.cylinder(0.019, 0.548, 0, 0.093, 0.023, 0xd4cabc, 0, 0.96, 16);
    if (clothes && !marine) shirtDetails(b, top, coat);
    if (officer) {
      b.box(0.128, 0.39, -0.085, 0.022, 0.075, 0.06, brass);
      b.box(-0.137, 0.35, 0, 0.018, 0.088, 0.31, 0xd4dfeb);
      b.box(0, 0.034, 0, 0.296, 0.062, 0.405, ink);
      b.box(0.146, 0.034, 0, 0.016, 0.046, 0.065, brass);
    } else if (['responder', 'attendant', 'medic', 'worker'].includes(fixedPose)) {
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
    } else if (!fixedPose || (['fitting', 'bench', 'aid'].includes(fixedPose) && clothes?.backpack)) {
      if (!hides(clothes, 'pack'))
      backpack(b, clothes?.backpack, form);
    }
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
  if (snowGear(gear) && !cast) b.ball(0, -0.036, 0, 0.135, 0.104, 0.182, pants);
  const torso = b.build(root, 0, 0.91, 0);
  let ridden;
  if (snowGear(gear)) snowDeck(root, gear === 'snowboard');
  else if (gear === 'skate') ridden = skateboard(root);
  else if (packed) {
    const deck = skateboard(torso);
    const bulky = ['trek', 'tactical'].includes(clothes?.backpack?.style);
    // Without the bag, the deck rests on the clothes.
    deck.position.set(hides(clothes, 'pack') ? (cast ? backAt(cast) : -0.15) - 0.125 : bulky ? -0.478 : -0.403, 0.24, 0);
    deck.rotation.z = -PI / 2;
  }
  const face = cast ? headgear(torso, cast, fixedPose, officer) : head(torso, id, skin, hair, !!outfit, fixedPose, look);
  if (fixedPose === 'worker' && !cast) {
    const hat = new Batch();
    hardHat(hat, 0, 0.075);
    hat.build(face);
  }
  if (officer && !cast) {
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
  if (fixedPose === 'fitting') contactShadow.position.y = -0.058;
  const limbs = [];
  for (const s of [-1, 1]) {
    const thigh = new Batch(),
      calf = new Batch(),
      foot = new Batch();
    if (!cast) form(
      thigh,
      [
        [-0.45, 0.067, 0.063],
        [-0.397, 0.075, 0.069],
        [-0.25, 0.091, 0.079],
        [-0.104, 0.088, 0.077],
        [-0.044, 0.077, 0.068],
        [0.011, 0.059, 0.052],
      ],
      bareLeg ? skin : pants,
      10,
    );
    if (!cast) thigh.ball(0, -0.431, 0, 0.069, 0.069, 0.066, bareLeg ? skin : pants);
    if (!cast) form(
      calf,
      [
        [-0.414, 0.066, 0.057],
        [-0.381, 0.061, 0.056],
        [-0.182, 0.077, 0.064, -0.012],
        [-0.099, 0.076, 0.067, -0.011],
        [0, 0.069, 0.063],
      ],
      bareLeg ? skin : pants,
      10,
    );
    if (bottom && !cast) trouserDetails(thigh, calf, bottom, pants, s, cuff);
    if (gear === 'roller') inlineSkate(foot, s);
    else if (cast ? cast.shoes.style === 'bare' : asleep || clothes?.shoes?.style === 'bare') {
      if (!cast) form(foot, [[-0.09, 0.128, 0.052, 0.05], [-0.066, 0.134, 0.056, 0.05], [-0.039, 0.118, 0.052, 0.036], [0.007, 0.07, 0.048], [0.05, 0.05, 0.046]], skin);
    } else if (cast) {
      footwear(foot, cast.shoes, s, form, cast.skin);
      // Socks close the gap between a bare calf and the shoe.
      if (cast.bare && !['flats', 'mary'].includes(cast.shoes.style)) {
        // Measured around the shin of each body, which is behind the middle of the foot.
        const [x, z] = cast.sex === 'm' ? [-0.024, 0.013] : [-0.042, 0.008];
        form(foot, [[0, 0.06, 0.053, x / 2], [0.035, 0.059, 0.054, x, s * z], [0.07, 0.058, 0.054, x, s * z], [0.104, 0.06, 0.056, x, s * z]], 0xf4efdf);
      }
    }
    else if (outfit) {
      if (!bottom || bottom === 'jeans')
        calf.cylinder(0, -0.403, 0, 0.066, 0.017, bottom ? trim(pants) : 0x475c73, 0, 0.96);
      footwear(foot, clothes?.shoes ?? { style: 'casual', color: shoes }, s, form);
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
    const longArm = !outfit || longSleeves(top);
    if (cast) {
      // The skinned mesh has its own arms.
    } else if (!longArm && !sleeveless) {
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
      if (top === 'polo') upper.cylinder(0, -0.167, 0, 0.089, 0.024, trim(coat), 0, 1.01, 16);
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
        sleeveless ? skin : coat,
        10,
      );
    if (top === 'jacket' && !cast) {
      for (const y of [-0.118, -0.157]) upper.cylinder(0, y, 0, 0.074, 0.024, 0xf4efdf);
    }
    if (!cast) form(
      lower,
      [
        [-0.263, 0.043, 0.048],
        [-0.232, 0.054, 0.055],
        [-0.079, 0.064, 0.061],
        [-0.021, 0.059, 0.058],
        [0.011, 0.051, 0.052],
      ],
      longArm ? coat : skin,
      10,
    );
    if (longArm && !cast) lower.cylinder(0, -0.247, 0, 0.055, 0.047, top ? trim(coat) : coat, 0, 1.04);
    if (!cast) {
      lower.ball(0.005, -0.304, 0, 0.043, 0.075, 0.037, skin);
      lower.ball(0.037, -0.288, -0.018 * s, 0.021, 0.037, 0.019, skin);
    }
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
      bag = tote.build(cast ? root : elbow, 0, -0.314, 0.043);
    }
    limbs.push({ s, hip, knee, ankle, shoulder, elbow, bag });
  }
  // A skate boot closes around the foot.
  if (gear === 'roller' && cast) cast.parts = cast.parts.filter(({ name }) => name !== 'skin.feet');
  const body = cast && embody(root, {
    ...cast,
    joints: { torso, face, limbs },
    close: !!look || !!clothes || ['unpacked', 'fitting', 'patient'].includes(fixedPose),
  });
  root.userData.face = body?.face;
  if (parasol && cast) root.add(parasol);
  if (fixedPose === 'fitting') {
    root.userData.disposeGeometry = true;
    for (const { s, hip, shoulder, elbow } of limbs) {
      hip.rotation.x = -s * 0.075;
      shoulder.rotation.x = -s * 0.175;
      shoulder.rotation.z = -0.095;
      elbow.rotation.z = 0.16;
    }
    body?.pose({ mode: 'driver', still: true });
    return root;
  }
  if (fixedPose === 'patient') {
    contactShadow.visible = false;
    for (const { s, hip, knee, shoulder, elbow } of limbs) {
      hip.rotation.z = 0.096;
      knee.rotation.z = -0.142;
      shoulder.rotation.set(-s * 0.11, 0, 0.075);
      elbow.rotation.z = 0.27;
    }
    body?.pose({ mode: 'driver', still: true });
    return root;
  }
  if (marine || ['responder', 'attendant', 'operator', 'traveler', 'aviator'].includes(fixedPose)) {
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
    body?.pose({ mode: 'driver', still: true, seated: jet ? 0.4 : 1, grip: 1 });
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
      if (fixedPose === 'medic' || root.userData.toil === 'carry') {
        shoulder.rotation.z = 0.128;
        shoulder.rotation.y = -s * 0.46;
        elbow.rotation.z = 0.93;
      } else if (root.userData.toil) {
        // Hands on a pole at chest height, or on the levers of the crane.
        const reach = root.userData.toil === 'reach', beat = Math.sin(time * 2.6 + s);
        shoulder.rotation.z = reach ? 1.08 + 0.09 * beat : 0.3;
        shoulder.rotation.y = -s * (reach ? 0.24 : 0.5);
        elbow.rotation.z = reach ? 0.5 - 0.09 * beat : 1.15 + 0.07 * beat;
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
    const { air, dip, up } = bound;
    const y = (board ? 0.98 - 0.047 * crouch - 0.085 * kick : 0.974 - 0.076 * crouch + 0.025 * sway * sway) - 0.03 * air - 0.17 * dip;
    // The nose of the board goes up first, and the feet bring it along.
    const tilt = board ? 0.42 * air * Math.max(0, up) : 0, tuck = air * (board ? 0.1 : 0.12);
    if (ridden) {
      ridden.position.y = tuck;
      ridden.rotation.z = tilt;
    }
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
          0.192 - 0.098 * push + tuck - s * 0.213 * Math.sin(tilt),
          -0.046 + push * 0.39,
          (s > 0 ? -1.46 : -0.91) * (1 - push),
        );
        shoulder.rotation.set(-s * (0.42 + 0.24 * crouch + 0.2 * kick + 0.5 * air), 0, -0.16 - s * 0.24);
      } else {
        const stride = s * sway;
        const lift = Math.max(0, -s * Math.cos(cycle)) * effort;
        hip.position.set(0, y, s * 0.085 + torso.position.z);
        skateLeg(
          leg,
          0.26 * stride + s * 0.09 * air,
          0.173 + 0.073 * lift + tuck * (1 + 0.5 * s),
          s * (0.135 + 0.17 * Math.max(0, -stride)),
          -s * (0.07 + 0.27 * Math.max(0, -stride)),
        );
        shoulder.rotation.set(-s * (0.28 + 0.55 * air), 0, -0.25 - 0.75 * stride);
      }
      elbow.rotation.z = board ? 0.36 : 0.62 + 0.32 * crouch;
    }
  }

  // The simple figure points a weapon with both arms, or carries it at the hip.
  function clutch(hold) {
    if (!hold) return;
    const { object, pitch } = hold;
    if (hold.raise < 0.5) {
      object.position.set(0.1, 0.78, 0.29);
      object.rotation.set(0, 0, -0.9);
      return;
    }
    for (const { s, shoulder, elbow } of limbs) {
      shoulder.rotation.set(s * 0.22, 0, 1.36 + pitch);
      elbow.rotation.z = 0.1;
    }
    object.position.set(0.52 * Math.cos(pitch), 1.38 + 0.52 * Math.sin(pitch), 0.02);
    object.rotation.set(0, 0, pitch);
  }

  let travel = 0,
    effort = 0,
    lastSpeed = 0,
    servings,
    held,
    handset;
  const mood = { phone: 0, call: 0, lean: 0, fold: 0, chat: 0, talk: 0 };
  const joy = { wave: 0, dance: 0, cheer: 0, beat: 0, pump: 0, hop: 0 };
  // Gestures of a player: { kind, age in seconds }. Also fade in and out.
  function rejoice(act, t, dt) {
    const ease = 1 - Math.exp(-dt * 9);
    for (const k of ['wave', 'dance', 'cheer']) {
      const aim = +(act?.kind === k);
      joy[k] = Math.abs(joy[k] - aim) < 0.004 ? aim : joy[k] + (aim - joy[k]) * ease;
    }
    if (act) joy.beat = act.age;
    else joy.beat += dt;
    const { wave, dance, cheer, beat } = joy;
    if (!cheer) for (const { ankle } of limbs) ankle.rotation.x = ankle.rotation.y = 0;
    if (!(wave || dance || cheer)) {
      joy.hop = joy.pump = 0;
      return false;
    }
    // Bend the knees, jump with the arms up and land three times.
    const turn = (beat / 0.72) % 1, air = Math.max(0, (turn - 0.34) / 0.66);
    const dip = turn < 0.34 ? Math.sin((PI * turn) / 0.34) : 0;
    joy.hop = cheer * 0.76 * air * (1 - air);
    joy.pump = cheer * (1 - dip);
    if (cheer) {
      // The rigged body adds the jump after planting its feet.
      const up = cast ? 0 : joy.hop;
      torso.position.y += up - cheer * 0.095 * dip;
      for (const leg of limbs) {
        leg.hip.position.y = torso.position.y;
        skateLeg(leg, -0.01 - 0.05 * cheer * Math.sin(PI * air), 0.092 + up, leg.s * 0.1, 0);
      }
    }
    if (cast) return true;
    // The simple figure moves its own joints.
    for (const { s, hip, knee, shoulder, elbow } of limbs) {
      const sway = Math.sin(t * 6 + (s > 0 ? PI : 0));
      shoulder.rotation.x += s * (0.42 * cheer + (s > 0 ? 0.5 * wave : 0)) - s * 0.25 * dance;
      shoulder.rotation.z += (2.55 + 0.35 * joy.pump) * cheer + (s > 0 ? 2.35 * wave : 0) + dance * (0.6 + 0.4 * sway);
      elbow.rotation.x = s > 0 ? wave * 0.34 * Math.sin(beat * 9.5) : 0;
      elbow.rotation.z += 0.3 * (cheer + wave) + 1.05 * dance;
      if (!dance) continue;
      hip.rotation.z += dance * 0.16 * (1 + sway);
      knee.rotation.z -= dance * 0.3 * (1 + sway);
    }
    torso.rotation.y += dance * 0.24 * Math.sin(t * 3);
    return true;
  }
  // What a resident does on a break. Every pose fades in and out.
  function pause(habit, t, dt) {
    const kind = habit?.stage === 'stay' ? habit.kind : '';
    // Whoever talks and whoever listens take turns.
    const turns = Math.floor(t / 3.7 + Math.min(id, habit?.with ?? id) * 0.37) % 2;
    const aims = {
      lean: kind === 'lean',
      fold: kind === 'lean' && id % 2 === 1,
      phone: kind === 'phone' || (kind === 'lean' && id % 2 === 0),
      call: kind === 'call',
      chat: kind === 'chat',
      talk: (kind === 'chat' && turns === (id < habit.with ? 0 : 1)) || (kind === 'call' && turns === 0),
    };
    const ease = 1 - Math.exp(-dt * 5);
    for (const k in mood) mood[k] = Math.abs(mood[k] - +aims[k]) < 0.004 ? +aims[k] : mood[k] + (aims[k] - mood[k]) * ease;
    const { lean, phone, call, fold } = mood;
    const blend = (o, share, x, y, z) => {
      o.rotation.x += (x - o.rotation.x) * share;
      o.rotation.y += (y - o.rotation.y) * share;
      o.rotation.z += (z - o.rotation.z) * share;
    };
    for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
      shoulder.rotation.x = 0;
      if (fixedPose !== 'medic' && !root.userData.toil) shoulder.rotation.y = 0;
      elbow.rotation.y = 0;
      if (lean) {
        // One leg carries the weight, the other rests its sole on the wall.
        const up = s === (id % 4 < 2 ? 1 : -1);
        blend(hip, lean, -s * 0.03, 0, up ? 0.62 : 0.3);
        blend(knee, lean, 0, 0, up ? -1.56 : -0.12);
        blend(ankle, lean, 0, 0, up ? -0.2 : -0.18);
      }
      if (fold) {
        blend(shoulder, fold, 0, 0, 0.42);
        blend(elbow, fold, 0, 0, 1.4);
      }
      if (s > 0) continue;
      if (phone) {
        blend(shoulder, phone, 0, -0.5, 0.5);
        blend(elbow, phone, 0, 0, 1.72);
      }
      if (call) {
        blend(shoulder, call, 0, 0, 0.95);
        blend(elbow, call, 0, 0, 2.35);
      }
    }
    if (lean) {
      torso.rotation.z += (0.1 - torso.rotation.z) * lean;
      torso.rotation.y *= 1 - lean;
    }
    const holding = Math.max(phone, call);
    const left = limbs.find((l) => l.s === -1);
    if (holding > 0.05) handset ??= mobile(cast ? root : left.elbow, id);
    if (handset) {
      handset.visible = holding > 0.4;
      handset.rotation.set(call > phone ? 0.1 : 0, call > phone ? 1.45 : 0, call > phone ? 0 : -0.62);
      if (!cast) {
        handset.position.set(0.05, -0.33, 0);
        handset.rotation.z -= left.shoulder.rotation.z + left.elbow.rotation.z;
      }
    }
    return holding > 0.02 || fold > 0.02;
  }
  // A jump: { vy, edge }. The knees come up and the arms open while in the air,
  // and the landing is absorbed by the legs. `dip` goes from 0 to 1 and back.
  const bound = { air: 0, dip: 0, up: 0, soft: 0, force: 0, vy: 0, flying: false };
  function vault(leap, dt) {
    if (leap) bound.vy = leap.vy;
    else if (bound.flying) {
      bound.force = Math.min(1, Math.max(0, -bound.vy - 1.4) / 4);
      bound.soft = 1;
    }
    bound.flying = !!leap;
    const aim = leap ? (leap.edge ? 0.6 : 1) : 0;
    bound.air += (aim - bound.air) * (1 - Math.exp(-dt * (leap ? 15 : 24)));
    if (!leap && bound.air < 0.01) bound.air = 0;
    const up = leap ? Math.max(-1, Math.min(1, leap.vy / 4)) : 0;
    bound.up += (up - bound.up) * (1 - Math.exp(-dt * 18));
    bound.soft = Math.max(0, bound.soft - dt * 3.4);
    bound.dip = bound.force * Math.sin(PI * bound.soft);
    return bound.air > 0 || bound.dip > 0;
  }
  function spring() {
    const { air, dip, up } = bound, k = cast ? 1 : Math.max(air, dip);
    const to = (o, axis, value) => (o[axis] += (value - o[axis]) * k);
    const drop = 0.05 * air + 0.17 * dip, reach = 0.5 - 0.5 * up;
    torso.position.y = 0.91 - drop;
    to(torso.rotation, 'z', -0.12 - 0.16 * dip - 0.06 * reach);
    for (const leg of limbs) {
      const { s, hip, shoulder, elbow } = leg;
      hip.position.y = torso.position.y;
      // One knee leads on the way up. Both legs reach for the ground coming down.
      const lead = s > 0 ? 1 : 0, tuck = air * (0.13 + 0.15 * lead * (1 - reach) + 0.05 * (1 - lead) * reach);
      skateLeg(leg, air * (lead ? 0.21 : -0.2 + 0.2 * reach) + 0.02 * dip, 0.092 + tuck, s * (0.09 + 0.03 * dip), 0);
      to(shoulder.rotation, 'x', -s * (0.62 * air + 0.24 * dip));
      to(shoulder.rotation, 'z', air * (0.35 - 0.55 * lead * (1 - reach)) - 0.3 * dip);
      to(elbow.rotation, 'z', 0.5 + 0.55 * air + 0.2 * dip);
    }
  }
  // Wounds, fright and handcuffs: { limp, duck, cover, cuffs, clasp, lead } from 0
  // to 1 and { jolt, from } for a hit. The rig in people.js adds the arms.
  const woe = { limp: 0, duck: 0, cover: 0, cuffs: 0, clasp: 0, lead: 0, jolt: 0, from: 0 };
  let irons;
  function suffer(plight, dt) {
    let any = false;
    for (const k of ['limp', 'duck', 'cover', 'cuffs', 'clasp', 'lead']) {
      const aim = +(plight?.[k] ?? 0), rate = k === 'cuffs' ? 2.6 : k === 'duck' ? 10 : 7;
      woe[k] = Math.abs(woe[k] - aim) < 0.004 ? aim : woe[k] + (aim - woe[k]) * (1 - Math.exp(-dt * rate));
      any ||= woe[k] > 0;
    }
    woe.jolt = plight?.jolt ?? 0;
    woe.from = plight?.from ?? 0;
    return any || woe.jolt > 0;
  }
  const spar = sparring();
  // Down on the heels with the head low.
  function cower() {
    const k = woe.duck;
    torso.position.y = 0.947 - 0.37 * k;
    torso.rotation.set(0, 0, -0.62 * k);
    face.rotation.z = -0.32 * k;
    for (const leg of limbs) {
      leg.hip.position.set(torso.position.x, torso.position.y, leg.s * 0.085);
      skateLeg(leg, 0.02 + leg.s * 0.1 * k, 0.092, leg.s * (0.09 + 0.05 * k), 0);
    }
  }
  // At home without the backpack, everything else works as in the street.
  const fixed = fixedPose && fixedPose !== 'unpacked';
  let sip = 0, sitting, settled;
  const skirted = !!cast && flows(cast.parts);
  const drive = (v, t, ride, dt, rain, detail, down = 0, item, lean = 0, surrender = false) => {
    if (held) held.visible = false;
    const { leap, lift = 0, climb, leaning } = root.userData;
    // Out of the window of a car. The simple figure is not drawn there.
    if (leaning) {
      contactShadow.visible = false;
      if (parasol) parasol.visible = false;
      root.visible = !!cast;
      return { mode: leaning.eyes ? 'wheel' : 'window', scale, hold: root.userData.hold, ...leaning };
    }
    // On the rungs of a ladder. The simple figure only lifts its limbs.
    if (climb && !down && !gear && !ride) {
      contactShadow.visible = false;
      if (parasol) parasol.visible = false;
      torso.position.set(0, 0.9, 0);
      torso.rotation.set(0, 0, 0);
      face.rotation.set(0, 0, 0.3);
      for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
        const beat = s * Math.sin((climb.high / 0.6) * 2 * PI);
        hip.position.set(0, 0.9, s * 0.09);
        hip.rotation.set(-s * 0.1, 0, 0.75 - 0.4 * beat);
        knee.rotation.z = -1.25 + 0.55 * beat;
        ankle.rotation.z = 0.45;
        shoulder.rotation.set(-s * 0.12, 0, 2.1 + 0.4 * beat);
        elbow.rotation.z = 0.65 - 0.3 * beat;
      }
      return { mode: 'rungs', scale, ...climb };
    }
    const vaulting = vault(down || fixed || ride ? null : leap, dt || 0) && !down;
    // The shadow stays on whatever is below.
    if (!fixed) contactShadow.position.y = -lift / scale;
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
      return { mode: 'driver' };
    }
    if (gear) {
      const pushing = detail && v > 0.25 && v >= lastSpeed - 0.001;
      effort += ((pushing ? 1 : 0) - effort) * (1 - Math.exp(-dt * 8));
      lastSpeed = v;
      travel += dt * Math.min(8, v * 1.3) * (gear === 'skate' ? 0.69 : 1);
      glide(v, lean, travel + index, effort * (1 - bound.air));
      if (!cast) clutch(root.userData.hold);
      return { mode: 'driver', hold: root.userData.hold };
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
      return { mode: 'driver', still: true, seated: 0.5, grip: 1 };
    }
    travel += Math.min(Math.abs(v || 0), 3.25) * dt;
    animate(detail ? t : 0, rain > 0.1 ? 1 : 2, travel, Math.abs(v) > 0.1);
    const rest = fixedPose === 'sleep';
    contactShadow.visible = !rest && fixedPose !== 'sit' && !root.userData.aloft;
    if (fixedPose === 'bench' || fixedPose === 'recline' || fixedPose === 'sit') {
      // Pelvis on the planks and both soles on the ground. The legs hang from a
      // high stool, and lie on the cushion of a sun lounger.
      const { seat = 0.52, rests, table, bath, dining, piano, place, beside } = root.userData, flat = root.userData.lean > 0.5, high = seat > 0.66;
      // The same place gives the same pose until they get up.
      if (body && !dining && !piano && (!sitting || sitting.place !== place || sitting.seat !== seat || sitting.beside !== (beside?.key ?? 0)))
        sitting = { place, seat, beside: beside?.key ?? 0, ...manner({ beside, seat, lean: root.userData.lean, rests, table, bath, scale, skirt: skirted, female: cast.sex === 'f', seed: id * 31 + (place ?? 0), own: !!outfit && !root.userData.mate, mate: root.userData.mate, plain: place === undefined }) };
      const ease = !dining && !piano && sitting;
      if (ease) {
        const share = settled ? 1 - Math.exp(-(dt || 0) * 4) : 1;
        settled ??= { lean: 0, shift: 0, nod: 0, aside: 0, tilt: 0, turn: 0 };
        for (const k in settled) settled[k] += (ease[k] - settled[k]) * share;
      }
      const lean = ease ? settled.lean : root.userData.lean ?? 0.05, back = ease ? -settled.shift : 0, aside = ease ? settled.aside : 0, tilt = ease ? settled.tilt : 0;
      const pelvis = (seat + 0.125) / scale, shin = high ? 0.08 : 0.14;
      const bend = flat ? 1.6 : high ? 1.3 : Math.acos(Math.max(-0.2, Math.min(1, (pelvis - 0.092 - 0.43 * Math.cos(shin)) / 0.43)));
      torso.position.set(back, pelvis + 0.004 * Math.sin(t * 2), aside);
      torso.rotation.set(tilt, 0, lean);
      face.rotation.set(-0.3 * tilt, (ease ? settled.turn * (0.75 + 0.45 * Math.sin(t * 0.31 + id)) : 0) + (beside ? 0.1 : 0.42) * Math.sin(t * 0.37 + id) * Math.sin(t * 0.13), -0.03 - (ease ? settled.nod : 0.45 * (lean - 0.05)));
      for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
        hip.position.set(back, pelvis, aside + s * 0.09);
        hip.rotation.set(-s * 0.075, 0, bend);
        knee.rotation.z = flat ? -0.14 : shin - bend;
        ankle.rotation.z = flat ? -0.25 : -shin;
        shoulder.rotation.set(-s * 0.07, 0, 0.02);
        elbow.rotation.z = flat ? 1.05 : 1.42;
      }
      // The cloth lies on the seat and hangs down in front of it.
      const top = (seat + 0.012) / scale, cushion = { y: top, front: (flat ? 2 : rests ? 0.37 : 0.24) / scale, wide: (rests ? 2 : 0.27) / scale };
      if(dining) {
        const bite=Math.max(0,Math.sin(t*1.8+index))**2;
        for(const {s,shoulder,elbow} of limbs) {
          shoulder.rotation.z=0.68-(s>0?0.42*bite:0);
          elbow.rotation.z=0.78+(s>0?1.66*bite:0);
        }
        face.rotation.z=-0.21-0.14*bite;
        return {mode:'driver',seated:1,cushion};
      }
      if (piano) {
        // Both hands on the keys. They move while somebody plays.
        const plays = piano.playing ? 1 : 0;
        torso.rotation.z = -0.1 - 0.03 * plays * Math.sin(t * 1.1);
        face.rotation.set(0, 0.12 * Math.sin(t * 0.8), -0.3);
        for (const { s, shoulder, elbow } of limbs) {
          const beat = plays * Math.max(0, Math.sin(t * (s > 0 ? 7.4 : 4.9) + s));
          shoulder.rotation.set(-s * (0.06 + 0.07 * plays * Math.sin(t * 0.9 + s)), 0, 0.84 + 0.04 * beat);
          elbow.rotation.z = 0.62 + 0.1 * beat;
        }
        return { mode: 'driver', seated: 1, cushion };
      }
      return { mode: 'driver', seated: 1, cushion, sit: ease && { ...ease, aside, base: seat / scale } };
    }
    if (fixedPose === 'aid' || root.userData.toil === 'kneel') {
      // On one knee, leaning over the patient, with both hands at work.
      const pelvis = 0.5 / scale, work = 0.09 * Math.sin(t * 3.1), lean = 0.52 + 0.05 * Math.sin(t * 1.3);
      torso.position.set(0, pelvis, 0);
      torso.rotation.set(0, 0.1 * Math.sin(t * 1.7), -lean);
      face.rotation.set(0, 0, -0.18);
      for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
        hip.position.set(0, pelvis, s * 0.09);
        hip.rotation.set(-s * 0.12, 0, s > 0 ? 0.12 : 1.62);
        knee.rotation.z = s > 0 ? -1.72 : -1.6;
        ankle.rotation.z = s > 0 ? -0.55 : 0;
        shoulder.rotation.set(-s * 0.05, 0, 1.02 + s * work);
        elbow.rotation.z = 0.42 - s * work;
      }
      return { mode: 'driver', grip: 0.35 };
    }
    if (rest) {
      // On the beds of a house, or on whichever bed they found elsewhere.
      const { seat } = root.userData;
      const pelvis = (seat ? seat + 0.093 : 1.158) / scale;
      torso.position.set(0, pelvis + 0.005 * Math.sin(t * 2), 0);
      torso.rotation.set(0, 0, PI / 2);
      face.rotation.set(0, 0.4, -0.05);
      for (const { s, hip, knee, ankle, shoulder, elbow } of limbs) {
        hip.position.set(0, pelvis, s * 0.09);
        hip.rotation.set(-s * 0.06, 0, 1.64);
        knee.rotation.z = -0.19;
        ankle.rotation.z = -0.31;
        shoulder.rotation.set(-s * 0.12, 0, -0.11);
        elbow.rotation.z = 0.24;
      }
      return { mode: 'driver', cushion: { y: pelvis - 0.093 / scale, front: 9, wide: 0.6 } };
    }
    const carry = [];
    // A beer from the fridge goes along, with a sip now and then.
    const bottle = item === 'bottle' || item === 'carriedBeer';
    const serving = item && !down && (!v || bottle) && !surrender;
    if (serving) {
      if (parasol) parasol.visible = false;
      const { shoulder, elbow } = limbs.find((l) => l.s === -1);
      servings ??= new Map();
      const thing = bottle ? 'bottle' : item;
      if (!servings.has(thing)) servings.set(thing, barServing(elbow, thing));
      held = servings.get(thing);
      held.visible = true;
      const beat = detail ? Math.sin(t * 3.5 + id) : 0, bite = (1 + beat) / 2;
      if (!bottle) torso.rotation.y = beat * 0.23;
      shoulder.rotation.z = 0.42 + beat * 0.16;
      elbow.rotation.z = 1.4 + beat * 0.35;
      if (bottle) {
        const every = item === 'bottle' ? 2.9 : 9, drinking = item === 'bottle' || !v;
        const aim = drinking && (detail ? (t + id) % every < 1.9 : item === 'bottle') ? 1 : 0;
        sip += (aim - sip) * (1 - Math.exp(-(dt || 0) * 7));
        shoulder.rotation.set(0.1 * (1 - sip), 0, 0.2 + 0.95 * sip);
        elbow.rotation.x = -0.12 * sip;
        elbow.rotation.z = 1.22 + 1.2 * sip;
        face.rotation.z += 0.16 * sip;
      } else if (item === 'apple' || item === 'sandwich') {
        shoulder.rotation.z = 0.66 + 0.58 * bite;
        elbow.rotation.x = -0.44 * bite;
        elbow.rotation.z = 1.68 + 0.88 * bite;
        face.rotation.z -= 0.2 * bite;
      }
      if (cast) {
        root.add(held);
        held.rotation.z = bottle ? 1.25 * sip : 0;
        carry.push({ object: held, s: -1, y: item === 'apple' ? -0.03 : bottle ? 0.01 : 0.02 });
      } else held.rotation.z = (bottle ? 1.25 * sip : 0) - elbow.rotation.z - shoulder.rotation.z;
    }
    const { habit, gaze = 0, act } = root.userData;
    const busy = pause(down || v || surrender ? null : habit, t, dt);
    const joyful = rejoice(down || surrender ? null : act, t, dt);
    const suffering = suffer(down || fixed ? null : root.userData.plight, dt || 0) && !down;
    const fighting = !down && !fixed && !surrender && spar.step(root.userData.bout, dt || 0);
    if (parasol && (busy || joyful || vaulting || suffering || fighting)) parasol.visible = false;
    if (vaulting) spring();
    else if (suffering && woe.duck) cower();
    // Pose about the pelvis rather than rotating the entire upright mesh
    // through the road. Reach out on impact, then tuck a knee to stand.
    const rise = 4 * down * (1 - down);
    torso.position.x = 0.8 * down - (cast?.pack ? 0.07 : 0.19) * mood.lean;
    contactShadow.position.x = torso.position.x;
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
      if (down) shoulder.rotation.x = -s * 0.83 * down;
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
    if (!cast) {
      face.rotation.y += gaze;
      face.rotation.z -= 0.42 * mood.phone;
      const { hold } = root.userData;
      // The simple figure puts its arms behind the back or over the head.
      if (suffering)
        for (const { s, shoulder, elbow } of limbs) {
          const { cuffs, clasp } = woe, up = Math.max(woe.duck, woe.cover);
          shoulder.rotation.x += (s * 0.22 - shoulder.rotation.x) * cuffs;
          shoulder.rotation.z += (-0.55 - shoulder.rotation.z) * cuffs + 1.9 * up + 0.7 * clasp;
          elbow.rotation.z += (0.35 - elbow.rotation.z) * cuffs + 1.3 * up;
        }
      if (fighting)
        for (const { s, shoulder, elbow } of limbs) {
          const reach = s === spar.side ? Math.max(spar.punch, spar.butt) : 0;
          shoulder.rotation.z += (0.9 + 0.6 * Math.max(reach, spar.grab) - shoulder.rotation.z) * spar.ready;
          elbow.rotation.z += (1.9 - 1.7 * Math.max(reach, spar.grab) - elbow.rotation.z) * spar.ready;
        }
      if (!down) clutch(hold);
      return;
    }
    const sheltered = parasol?.visible, bag = limbs[1].bag;
    if (sheltered) carry.push({ object: parasol, s: 1, x: -0.203, y: -0.13, z: -0.226 });
    if (bag) {
      bag.visible = !down;
      carry.push({ object: bag, s: 1 });
    }
    if (handset?.visible) carry.push({ object: handset, s: -1, y: 0.035 * mood.call });
    return {
      v, t: detail ? t : 0, scale, seed: id, down, carry,
      item: serving && !look && !bottle && item !== 'sandwich' ? 'dance' : '',
      nod: serving && (item === 'apple' || item === 'sandwich' || bottle) ? face.rotation.z * 0.5 : 0,
      talk: root.userData.hold || bottle ? 0 : ['unpacked', 'medic'].includes(fixedPose) || (outfit && !officer && index % 5 === 2) ? 1 : mood.talk,
      gaze, lean: mood.lean, call: mood.call, fold: bag || sheltered ? 0 : mood.fold,
      // Down at the screen, or a nod while somebody else talks.
      tilt: -0.46 * mood.phone + (mood.chat - mood.talk > 0.5 ? 0.05 * Math.max(0, Math.sin(t * 5.2)) * Math.sin(t * 0.9 + id) : 0),
      formal: cast.formal,
      arms: fixedPose === 'medic' || root.userData.toil || (surrender && !down) ? 3 : (serving || mood.phone > 0.02 ? 1 : 0) + (sheltered || bag ? 2 : 0),
      grip: fixedPose === 'medic' || root.userData.toil ? 0.4 : 0,
      hold: root.userData.hold,
      ...(joyful && joy),
      air: vaulting ? bound.air : 0, dip: vaulting ? bound.dip : suffering ? woe.duck : 0,
      ...(fighting && { fight: spar }),
      ...(suffering && { woe, irons: woe.cuffs > 0.55 ? (irons ??= handcuffs(root)) : null }),
    };
  };
  root.userData.pose = (...args) => {
    const state = drive(...args);
    if (irons) irons.visible = woe.cuffs > 0.55 && !!state?.woe;
    body?.pose(state, args[3]);
  };
  // The barber's mirror draws a person that is never animated.
  if (body) root.userData.pose(0, 0, false, 0);
  return root;
}

// Spoked wheels and steering fork share the same axle positions as the
// rider's pedalling rig. Only the two wheel batches rotate.
const motorRims = new Map();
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
  const brake = new Batch();
  if (motor) {
    motorcycle(b, brake, color, courier, label);
    if (!motorRims.has(courier)) {
      const rims = bikeRims(Batch, courier);
      for (const w of rims)
        w.traverse((o) => {
          if (o.isMesh) sharedWheels.add(o.geometry);
        });
      motorRims.set(courier, rims);
    }
  } else {
    b.tube([rear, seat, neck, crank, rear], 0.025, color, paint, 10);
    b.bar(crank, seat, 0.025, black);
    b.ball(...seat, 0.216, 0.067, 0.097, black);
    b.bar([0.394, 0.926, 0], [0.358, 1.103, 0], 0.029, rim, chrome);
    b.bar([0.36, 1.103, -0.345], [0.36, 1.103, 0.345], 0.022, rim, chrome);
    for (const s of [-1, 1]) {
      b.bar([0.36, 1.103, 0.19 * s], [0.36, 1.103, 0.36 * s], 0.034, black);
      b.bar([gap, 0.34, s * 0.081], [0.39, 0.97, s * 0.081], 0.024, rim, chrome);
      b.bar([-0.035, 0.325, s * 0.09], [-0.035, 0.325 + 0.153 * s, s * 0.09], 0.014, rim, chrome);
      b.box(-0.035, 0.325 + 0.153 * s, s * 0.149, 0.091, 0.029, 0.099, black);
    }
    b.bar([-0.035, 0.325, 0.09], [-gap, 0.4, 0.09], 0.008, black);
    b.bar([-0.035, 0.294, 0.09], [-gap, 0.31, 0.09], 0.008, black);
    b.box(-0.33, 0.793, 0, 0.085, 0.047, 0.082, 0xff3b20, glow);
  }
  const shadow = new Batch();
  shadow.shade(0, 0, 0, 2.18, 0.69);
  const g = shadow.build(parent);
  const frame = b.build(g);
  g.userData.frame = frame;
  if (motor) {
    g.userData.bulbs = frame.children.find((o) => o.material === materials.lit);
    g.userData.brake = brake.build(frame);
    g.userData.brake.visible = false;
  }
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
  g.userData.wheels = [rear, front].map((axle, i) => {
    if (motor) {
      const part = motorRims.get(courier)[i].clone();
      part.position.set(...axle);
      frame.add(part);
      return part;
    }
    const w = new Batch();
    w.shape(new T.TorusGeometry(0.316, 0.024, 10, 36), 0, 0, 0, 1, 1, 1, black);
    w.shape(new T.TorusGeometry(0.29, 0.014, 6, 32), 0, 0, 0, 1, 1, 1, rim, chrome);
    w.cylinder(0, 0, 0, 0.044, 0.148, rim, chrome, 1, 20, PI / 2);
    const count = 24;
    for (let j = 0; j < count; j++) {
      let a = (j * 2 * PI) / count;
      w.bar([0, 0, 0], [0.296 * Math.cos(a), 0.296 * Math.sin(a), 0], 0.003, rim, chrome);
    }
    return w.build(frame, ...axle);
  });
  return g;
}
