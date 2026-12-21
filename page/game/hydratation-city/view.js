import { distantCayenne } from './cayenne.js';
import { distantBentayga } from './bentayga.js';
import { distantClassic } from './classic-body.js';
import { skiArea } from './ski-view.js';
import { liftRide, skiClearing, snowGear } from './yuki.js';
import { palettes, wallUnit } from './properties.js';
import { floorY, stairCamera, visitCameraBlocked, visit } from './addresses.js';
import { coast } from './coast-view.js';
import { ambulance, serviceName } from './emergency.js';
import { watercraft, updateCraft } from './watercraft.js';
import { visitView } from './visit-view.js';
import { trackRoll, trackOffset, onOvalGround, displayCars, grandstand, shops } from './speedway.js';
import { distantRoadCar } from './road-cars.js';
import { distantMotorcycle, riderPanel } from './motorcycle.js';
import { distantVezel } from './vezel.js';
import { distantModelY } from './model-y.js';
import { distantModel3 } from './tesla.js';
import { distantEvo } from './huracan.js';
import { distantMustang } from './mustang.js';
import { distantF40 } from './ferrari.js';
import { buildSpeedway, addTuning } from './speedway-view.js';
import { weaponView } from './weapon-view.js';
import { sightHeight } from './weapons.js';
import { buildAirfields, aircraftView } from './air-model.js';
import { airfields, branches, clearForFlight } from './airfields.js';
import { aboard } from './aviation.js';
import { quadcopter } from './drone.js';
import { cityBus, shelters } from './bus-model.js';
import { truckModel, drawLoad } from './truck-model.js';
import { equipment, hasBoard, homeBoard } from './skating.js';
import { storefronts } from './venues.js';
import { deltaShop, barWalls, bars, dealer, dealerOpen, shopWalls } from './world.js';
import { strings } from './strings.js';
import { pavement as onPavement, reversePath, roadSteer, wheelHeights } from './handling.js';
import {
  neighborhoodModels,
  paintOptions,
  sportsPaints,
  premiumModels,
  isModel3,
  bodyType,
  vehicleHash,
  selectedGear,
  isTruck,
  isHeavy,
} from './drivetrain.js';
import { destinations } from './roadside.js';
import { breakage, bodyDamage } from './damage.js';
import { cityReflections } from './reflections.js';
import { finish } from './finish.js';
import { passages, strip as islandField } from './shore.js';
import { atmosphere, lightCycle, localLights } from './lighting.js';
import { roadDeck, accessSigns } from './expressway.js';
import { renderPose } from './motion.js';
import { cockpit } from './cockpit.js';
import { fallTicks, halfLength, halfWidth } from './contacts.js';
import { adaptiveQuality } from './quality.js';
import { underpasses } from './medians.js';
import { cityStreets } from './streets.js';
import { boulevard } from './boulevard.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cityGround, groundOffset, terrainCoord, terrainSegments } from './ground.js';
import { weather, trafficLights } from './weather.js';
import { residences } from './homes.js';
import { furnish } from './interior.js';
import { houseCameraBlocked, isIndoors } from './house-plan.js';
import { district } from './architecture.js';
import { nursery, riverSurface, skyline } from './landscape.js';
import {
  Batch,
  patrolKit,
  automobile,
  frontOccupant,
  person,
  disposeActor,
  skateboard,
  twoWheeler,
} from './models.js';
import * as T from 'three';
import kit from './kit.js';
import {
  buildings,
  liftSolids,
  hospital,
  policeStation,
  houseAt,
  deckHeight,
  signalColor,
  fixtures,
  paths,
  streets,
  random,
  clamp,
  smooth,
  snowCover,
  mix,
  dist,
  PI,
  TAU,
  height,
  nearby,
  river,
  bank,
  channel,
  riverEnd,
  waterLevel,
  street,
  hills,
  piers,
  tunnel,
  inside,
} from './world.js';
import { atDealer, occupiedCar, dt, rollSeconds, leavingStation, stationExitTicks } from './core.js';
const cos = Math.cos,
  sin = Math.sin;
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(0.5, 12, 10),
  foliage = new T.IcosahedronGeometry(0.5, 1),
  cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 16);
const cache = new Map();
function mat(color) {
  if (typeof color === 'object') return color;
  if (!cache.has(color)) cache.set(color, new T.MeshStandardMaterial({ color, roughness: 0.76 }));
  return cache.get(color);
}
function mesh(g, geo, color, x, y, z, w = 1, h = 1, d = 1) {
  let o = new T.Mesh(geo, mat(color));
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
}
const box = (g, c, ...args) => mesh(g, cube, c, ...args);
const group = (g, x = 0, y = 0, z = 0) => {
  let o = new T.Group();
  o.position.set(x, y, z);
  g.add(o);
  return o;
};
const stool = (() => {
  let buf = Uint8Array.from(atob(kit.stool), (c) => c.charCodeAt(0)).buffer;
  let n = new DataView(buf).getUint16(0, true),
    g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.BufferAttribute(
      Float32Array.from(new Int16Array(buf, 2, n), (x) => x / 10000),
      3,
    ),
  );
  g.setIndex(new T.BufferAttribute(new Uint16Array(buf, 2 + 2 * n), 1));
  g.computeVertexNormals();
  return g;
})();
function canvas(w, h, paint) {
  let c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'));
  let m = new T.CanvasTexture(c);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 4;
  return m;
}
const glow = (c) => new T.MeshBasicMaterial({ color: c });
const white = glow(0xfff1c0);
function label(g, text, x, y, z, w, h, bg = '#123837', fg = '#fff0bc', angle = 0) {
  let map = canvas(768, 160, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, 768, 160);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 92px sans-serif';
    c.fillStyle = fg;
    c.fillText(text, 384, 84, 735);
  });
  let o = mesh(g, new T.PlaneGeometry(), new T.MeshBasicMaterial({ map }), x, y, z, w, h, 1);
  o.rotation.y = angle;
  o.castShadow = false;
  return o;
}
// Roll about the centre of the body. The tyres, side and crushed roof
// successively support the car as the initial hop dies away.
function rollover(g, car, age) {
  const { sign, speed } = car.wreck;
  const time = Math.max(0, age * dt);
  const t = clamp(time / rollSeconds, 0, 1);
  const angle = sign * 3 * PI * (1 - (1 - t) ** 1.55);
  const half =
    car.service === 0
      ? 1.41
      : car.service === 1
        ? 1.53
        : car.type === 'cybertruck' || car.type === 'hilux'
          ? 0.89
          : car.type === 'modely'
            ? 0.812
            : car.type === 'vezel'
              ? 0.773
              : neighborhoodModels[car.type]?.height
                ? neighborhoodModels[car.type].height / 2
                : bodyType(car) === 'suv'
                  ? 0.84
                  : 0.74;
  const hop = Math.max(0, time * (Math.min(5.6, speed * 0.08) - 4.905 * time));
  const rise = half * (Math.abs(cos(angle)) - cos(angle)) + 0.91 * Math.abs(sin(angle)) + hop;
  g.rotation.x = angle;
  g.rotation.z = 0;
  g.position.y += rise;
  g.userData.lift = rise;
  const offset = -half * sin(angle);
  g.position.x -= sin(car.a) * offset;
  g.position.z += cos(car.a) * offset;
}
// Keep each tyre planted as the sprung body bounces over a kerb.
function settleWheels(g, car, dt) {
  const wheels = g.userData.wheels;
  const base = wheels[1].position.x - wheels[0].position.x;
  const track = wheels[2].position.z - wheels[0].position.z;
  const h = wheelHeights(car, { wheelbase: base, track });
  const lift = (h[0] + h[1] + h[2] + h[3]) * 0.25 + (car.heave || 0);
  const pitch = (h[1] + h[3] - h[0] - h[2]) / (2 * base);
  const roll = (h[0] + h[1] - h[2] - h[3]) / (2 * track);
  g.position.y += lift;
  g.userData.lift = lift;
  g.rotation.z += pitch;
  g.rotation.x += roll;
  const delta = car.steer || 0;
  const steer = Math.tan(car.axleMotion && car.v >= 7 ? roadSteer(delta, car.slip, car.brakeSlide) : delta);
  for (let i = 0; i < 4; i++) {
    const w = wheels[i],
      { x, z } = w.position;
    w.position.y = w.userData.radius + h[i] - lift - x * pitch + z * g.rotation.x;
    const ratio = 1 - (z * steer) / base;
    const angle = x > 0 ? Math.atan2(steer, ratio) : 0;
    w.rotation.y = (z < 0 ? PI : 0) - angle;
    w.rotation.z -= ((car.v * dt * ratio) / (w.userData.radius * cos(angle))) * (z < 0 ? -1 : 1);
    if (w.userData.caliper) w.userData.caliper.rotation.z = -w.rotation.z;
  }
}
// A bounded strip for the two rear tyres, updated only during a slide.
// Keep the points in world space so they stay put as the tail swings out.
function skidMarks(scene) {
  const capacity = 160,
    geo = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(capacity * 36), 3);
  vertices.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', vertices);
  const material = new T.MeshBasicMaterial({
    color: 0x18171b,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const trail = new T.Mesh(geo, material);
  trail.frustumCulled = false;
  trail.visible = false;
  scene.add(trail);
  let previous,
    last = -Infinity,
    index = 0;
  return (car, body, time) => {
    if (time - last > 8 || time < last) {
      trail.visible = false;
      previous = null;
      index = 0;
    }
    material.opacity = 0.46 * clamp((last + 8 - time) / 3, 0, 1);
    const rolling = car.axleMotion && !car.brakeSlide && car.v < 7;
    if (!body || rolling || Math.abs(car.slip || 0) < 0.21 || Math.abs(car.v) < 4) {
      previous = null;
      return;
    }
    const pair = [];
    for (const i of [0, 2]) {
      const wheel = body.userData.wheels[i];
      for (const edge of [-0.093, 0.093]) {
        const pos = wheel.position.clone();
        pos.z += edge;
        pos.y -= wheel.userData.radius;
        body.localToWorld(pos);
        if (car.floor === 'G') pos.y = height(pos.x, pos.z) + (car.wheelsUp & (1 << i) ? 0.047 : 0.006);
        else pos.y = car.y + wheel.position.x * (car.pitch || 0) + 0.105;
        pair.push(pos);
      }
    }
    const distance = previous?.[0].distanceTo(pair[0]);
    if (distance < 0.16) return;
    if (distance < 6) {
      let j = (index % capacity) * 12;
      for (const k of [0, 2]) {
        for (const v of [previous[k], previous[k + 1], pair[k], pair[k], previous[k + 1], pair[k + 1]])
          vertices.setXYZ(j++, v.x, v.y, v.z);
      }
      geo.setDrawRange(0, Math.min(++index, capacity) * 12);
      vertices.needsUpdate = true;
      trail.visible = true;
    }
    last = time;
    previous = pair;
  };
}
function model(scene, c, distant, seated, badge, passenger, nickname, shirt) {
  if (c.service === 0) return ambulance(scene, c, seated, passenger);
  if (c.service === 2) c = { ...c, police: true };
  if (c.type === 'bus') return cityBus(scene, c, distant, seated, passenger);
  if (isTruck(c)) return truckModel(scene, c, distant, seated, passenger);
  let two = ['bike', 'moto'].includes(c.type);
  const hash = vehicleHash(c.id);
  if (!two) {
    const type = bodyType(c);
    const paints = paintOptions(type);
    const paint = paints && paints[Object.hasOwn(paints, c.paint) ? c.paint : Object.keys(paints)[0]];
    const color =
      c.bodyColor ??
      paint ??
      neighborhoodModels[type]?.color ??
      premiumModels[type]?.color ??
      (c.type === 'tesla'
        ? 0xf5f6f8
        : c.type === 'cybertruck'
          ? 0xb9bdc0
          : c.police
            ? 0xf0f2f6
            : type === 'taxi'
              ? 0x15232f
              : c.loan
                ? 0x246895
                : [0x10404b, 0xb82118, 0xdedfd9, 0x284f80, 0x28323f, 0xdca137][hash % 6]);
    if (distant) {
      if (type === 'cayenne') return distantCayenne(scene, new Batch(), color);
      if (type === 'bentayga') return distantBentayga(scene, new Batch(), color, c.mods?.wing);
      if (neighborhoodModels[type]) return distantClassic(scene, new Batch(), type, color, c.mods?.wing);
      if (type === 'ferrari') return distantF40(scene, new Batch(), color);
      if (type === 'lamborghini') return distantEvo(scene, new Batch(), color, c.mods?.wing);
      if (type === 'vezel') return distantVezel(scene, new Batch(), color, c.mods?.wing);
      if (type === 'modely') return distantModelY(scene, new Batch(), color, c.mods?.wing);
      if (isModel3(type)) return distantModel3(scene, new Batch(), color, type === 'tesla', c.mods?.wing);
      if (type === 'mustang') return distantMustang(scene, new Batch(), color, c.mods?.wing);
      const g = distantRoadCar(scene, new Batch(), type, color);
      if (c.police) patrolKit(g, true, badge);
      return g;
    }
    const plate = nickname || 'HC ' + (1000 + (hash % 9000));
    const body = automobile(scene, color, plate, type, seated, c.mods?.wing);
    if (c.race && c.mods) addTuning(body, c, box, canvas);
    if (c.police) patrolKit(body, false, badge);
    else body.userData.deform = bodyDamage(body);
    if (seated) body.userData.cockpit = cockpit(body, passenger, c.fm);
    return body;
  }
  const color = [0x9f312d, 0xcb8516, 0x195c60, 0x224a6b][hash % 4];
  if (distant && c.type === 'moto') return distantMotorcycle(scene, new Batch(), color, c.courier, shirt);
  return twoWheeler(scene, c.type === 'moto', color, c.courier);
}
// Build a strip with a continuous edge on each sampled cross section.
function strip(g, pts, left, right, lift, color, thickness = 0) {
  let pos = [],
    indices = [];
  const closed = pts.length > 2 && pts[0].x === pts.at(-1).x && pts[0].z === pts.at(-1).z;
  for (let i = 0; i < pts.length; i++) {
    let p = pts[i],
      a = pts[i - 1] ?? (closed ? pts.at(-2) : p),
      b = pts[i + 1] ?? (closed ? pts[1] : p),
      angle = p.tangent ?? Math.atan2(b.z - a.z, b.x - a.x);
    for (const offset of [left, right]) {
      const t = typeof offset === 'function' ? offset(p) : offset;
      const x = p.x - sin(angle) * t,
        z = p.z + cos(angle) * t;
      pos.push(x, deckHeight(p, x, z) + lift + (offset === left ? 0 : thickness), z);
    }
    if (i) {
      let j = i * 2;
      indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  let geo = new T.BufferGeometry();
  const uv = [];
  for (let n = 0; n < pos.length; n += 3) uv.push(pos[n] / 15, pos[n + 2] / 15);
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  let m = mat(color);
  m.side = T.DoubleSide;
  let o = mesh(g, geo, m, 0, 0, 0);
  o.castShadow = false;
  return o;
}

function parkingFrame(car, width, height) {
  const side = halfWidth(car),
    rear = halfLength(car);
  let x = side + 2.2,
    y = rear + 3;
  if (width <= 540 && height > width) {
    // Leave space for the pedals on the right and the steering stick below.
    x = Math.max(x, (side + 1.3) / Math.max(0.5, 1 - 136 / width));
    y = Math.max(y, (rear + 2.55) / Math.max(0.5, 1 - 252 / height));
  }
  // A long lens keeps the rear edge of a tall roof close to its bumper.
  const altitude = isHeavy(car) ? 54 : 24;
  const fov = 2 * T.MathUtils.radToDeg(Math.atan(Math.max(y, (x * height) / width) / altitude));
  return { x, y, altitude, fov };
}

function parkingGuides(svg) {
  const [outline, ...bands] = svg.children;
  const distances = [0.6, 1.35, 2.25];
  let previous;
  return (car, frame) => {
    if (!frame || selectedGear(car) !== 'R') {
      if (previous) svg.setAttribute('hidden', '');
      previous = null;
      return;
    }
    // SVG's centred fit uses the same ground rectangle as the camera, in metres.
    const { x, y } = frame;
    if (!previous || previous.x !== x || previous.y !== y) {
      svg.setAttribute('viewBox', [-x, -y, 2 * x, 2 * y].join(' '));
      svg.removeAttribute('hidden');
    } else if (
      previous.id === car.id && previous.steer === car.steer &&
      previous.slip === car.slip && previous.axleMotion === car.axleMotion
    ) return;
    previous = { x, y, id: car.id, steer: car.steer, slip: car.slip, axleMotion: car.axleMotion };
    const point = reversePath(car);
    const width = halfWidth(car);
    let start = 0.14,
      border = '';
    for (const [i, end] of distances.entries()) {
      let path = '';
      for (const side of [-1, 1]) {
        for (let j = 0; j <= 8; j++) {
          const [u, v] = point(mix(start, end, j / 8), side * width);
          path += (j ? 'L' : 'M') + u.toFixed(4) + ',' + v.toFixed(4);
        }
        // Short inward ticks mark each distance without covering the middle of the bay.
        path += 'L' + point(end, side * (width - 0.35)).join(',');
      }
      bands[i].setAttribute('d', path);
      border += path;
      start = end + 0.07;
    }
    outline.setAttribute('d', border);
  };
}

export function createView(canvasEl, settings) {
  const gpu = new T.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(63, 1, 0.08, 4200);
  const skids = skidMarks(scene);
  const guides = parkingGuides(document.getElementById('parking-guides'));
  gpu.shadowMap.type = T.PCFSoftShadowMap;
  scene.environment = skyline(gpu, canvas);
  let sun = new T.DirectionalLight(0xffe6c2, 3),
    ambient = new T.HemisphereLight(0xdce9fc, 0x9d8264, 1.54);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -64, right: 64, top: 64, bottom: -64, far: 300 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00018;
  scene.add(sun, sun.target, ambient);
  const sky = atmosphere(),
    streetLamps = localLights(scene),
    present = finish(gpu);
  const reflections = cityReflections(scene, gpu);
  ambient.layers.enable(1);
  sun.layers.enable(1);
  let dome = mesh(scene, new T.SphereGeometry(880, 48, 32), sky, 0, 0, 0);
  dome.layers.enable(1);
  dome.castShadow = false;
  dome.renderOrder = -1000;
  scene.fog = new T.FogExp2(0xc9dbea, 0.0016);
  let rng = random(758),
    batches = new Map();
  const debris = breakage();
  let prop;
  function breakable(o, draw) {
    prop = o;
    draw();
    prop = null;
  }
  function add(c, x, y, z, w, h, d, geo = cube, rot = 0, kind = '') {
    if (c === white && h <= 0.18 && Math.max(w, d) > 0.7) streetLamps.register(x, y, z, prop?.id);
    let m = mat(c),
      k = geo.id + ':' + m.id + ':' + kind;
    if (!batches.has(k)) batches.set(k, { geo, m, kind, items: [] });
    const matrix = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      rot.isQuaternion ? rot : new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rot),
      new T.Vector3(w, h, d),
    );
    if (prop) matrix.prop = prop;
    batches.get(k).items.push(matrix);
    return matrix;
  }
  const leaves = new Set();
  function flush(parent = scene) {
    for (let { geo, m, kind, items } of batches.values()) {
      let o = new T.InstancedMesh(geo, m, items.length);
      items.forEach((v, i) => {
        o.setMatrixAt(i, v);
        if (v.slider) v.slider.parts.push({ mesh: o, index: i, original: v, travel: v.travel });
        if (v.prop)
          debris.attach(
            parent,
            o,
            i,
            v,
            kind === 'flat' || m === white || (v.prop.kind === 'signal' && m.isMeshBasicMaterial),
          );
      });
      o.receiveShadow = true;
      o.castShadow = kind !== 'flat';
      if (
        kind === 'leaf' ||
        m === white ||
        facades.includes(m) ||
        shopFronts.includes(m) ||
        m === concrete ||
        m === pavement
      )
        o.layers.enable(1);
      parent.add(o);
      if (kind === 'leaf') leaves.add(o);
    }
    batches.clear();
  }
  const tex = (id, n, kind = 'color') => {
    let t = new T.TextureLoader().load('../../assets/house-planner/textures/' + id + '/' + kind + '.jpg');
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(n, n);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const asphalt = new T.MeshStandardMaterial({ color: 0xfff4e5, map: tex('asphalt', 1.7), roughness: 0.85 });
  const normal = tex('asphalt', 1.7, 'normal');
  normal.colorSpace = T.NoColorSpace;
  // Neutral aggregate, with separate scales for patches and fine grit.
  asphalt.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float grain = texture2D(map, vMapUv * 5.7).g;
      float patches = texture2D(map, vMapUv * .32).g;
      float base = dot(sampledDiffuseColor.rgb,vec3(.3,.55,.15));
      diffuseColor.rgb = diffuse * clamp(.163 + 1.6*(base-.084) + .88*(grain-.08) + .86*(patches-.08),.056,.32);
    `,
    );
  };
  asphalt.normalMap = normal;
  asphalt.normalScale.set(0.22, 0.22);

  const { tree, spray } = nursery(add, canvas);
  const { building, facades, pavement, concrete, entries, shopFronts } = district({
    add,
    canvas,
    cube,
    cylinder,
    spray,
  });
  for (const m of facades) reflections.bind(m, 'facade');
  const lawn = new T.MeshStandardMaterial({ map: tex('grass', 9) });
  const ground = cityGround(scene, lawn.map, tex('dirt', 1), entries, canvas, add);
  // Terrain patches are separate from the drivable bridge decks.
  // Match every water row on the final bend instead of cutting across the banks.
  const rows = Array.from({ length: terrainSegments + 1 }, (_, i) => terrainCoord(i)).filter(
    (z) => z <= riverEnd,
  );
  for (const { z } of channel) if (z > riverEnd) rows.push(z);
  const earth = new T.PlaneGeometry(10000, 10000, terrainSegments, rows.length - 1);
  earth.rotateX(-PI / 2);
  let pos = earth.attributes.position,
    colors = [];
  const sandColor = new T.Color(0xf5ce90),
    sandRandom = random(6458);
  const snow = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    let x = terrainCoord(i % (terrainSegments + 1));
    const z = rows[Math.floor(i / (terrainSegments + 1))];
    // Pin two adjacent columns to each bank for a steep cut. Fade the
    // displacement out on land so the grid never folds over itself.
    const cut = z >= -riverEnd && z <= 5000 && Math.abs(x) < 75;
    const blendEnd = Math.abs(z) < 1700 ? 100 : 300;
    if (z >= -riverEnd && z <= 5000 && Math.abs(x) < blendEnd) {
      const edge = bank(z, x);
      if (cut) x = mix(bank(z, -1) + 0.35, bank(z, 1) - 0.35, (x + 62.5) / 125);
      else x = mix(edge, Math.sign(x) * blendEnd, (Math.abs(x) - 75) / (blendEnd - 75));
    }
    pos.setX(i, x);
    pos.setZ(i, z);
    snow[i] = snowCover(x, z);
    // Lower the bed one mountain row before each lip, so no terrain
    // triangle can cut through the foot of a waterfall.
    pos.setY(
      i,
      cut ? waterLevel(x, z + 25) - 4 : (onOvalGround(x, z) ? 0 : height(x, z)) - groundOffset(x, z),
    );
    const c = new T.Color(z < -2000 ? 0x69715c : x > 2000 ? 0xc79e68 : 0x648652);
    if (z > 4775) {
      // Let the beach turn upstream along both banks before it gives way to grass.
      const edge = x < 0 ? bank(z, -1) : bank(z, 1);
      const inland = Math.abs(x - edge);
      const beach = 4810 + 125 * smooth(x / 200) - 48 * Math.exp(-inland / 35) + 14 * sin(x / 40);
      c.lerp(sandColor, smooth((z - beach) / 65));
    }
    c.multiplyScalar(0.87 + 0.16 * (z > riverEnd && z % 25 ? sandRandom() : rng()));
    colors.push(c.r, c.g, c.b);
  }
  earth.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  earth.setAttribute('snow', new T.BufferAttribute(snow, 1));
  earth.computeVertexNormals();
  const terrain = mesh(scene, earth, ground.material, 0, 0, 0);
  terrain.castShadow = false;
  terrain.layers.enable(1);
  const reflect = riverSurface(scene, gpu);
  const ribbons = group(scene);
  const shopSigns = buildSpeedway({ scene, ribbons, strip, asphalt, add, white, label });
  cityStreets(scene, asphalt, pavement, canvas);
  for (const [a, b] of streets) {
    if (Math.max(Math.abs(a.x), Math.abs(b.x)) <= 1600) continue;
    const line = Array.from({ length: 231 }, (_, i) => {
      const x = mix(a.x, b.x, i / 230);
      return { x, z: 0, y: height(x) };
    });
    strip(ribbons, line, -10, 10, 0, asphalt);
    strip(ribbons, line, -0.08, 0.08, 0.028, 0xf3b947);
    for (const s of [-1, 1]) {
      for (const v of [10 / 3, 20 / 3]) strip(ribbons, line, s * (v - 0.06), s * (v + 0.06), 0.028, 0xe9e3c8);
      strip(ribbons, line, s * 10, s * 15, -0.035, 0xb4ada1);
      strip(ribbons, line, s * 9.5, s * 9.62, 0.036, 0xe9e3c8);
    }
  }
  for (const f of airfields) {
    const line = [];
    for (const { a, dx, dz, len, s } of f.segments) {
      const count = Math.ceil(len / 4);
      for (let i = 0; i < count; i++) {
        if (s + (len * i) / count < (f.station ? 10 : 7)) continue;
        const x = a.x + (dx * i) / count,
          z = a.z + (dz * i) / count;
        line.push({ x, z, y: height(x, z), groundBlend: 1 });
      }
    }
    line.push(f.gate);
    strip(ribbons, line, -7, 7, 0.012, asphalt);
    strip(ribbons, line, -0.095, 0.095, 0.042, 0xffc451);
    for (const side of [-1, 1]) strip(ribbons, line, side * 6.45 - 0.09, side * 6.45 + 0.09, 0.04, 0xf9f6db);
  }
  for (const path of paths) roadDeck(ribbons, path, strip, asphalt);

  // Group lane paint and pavement by material and district for frustum culling.
  const bundles = new Map();
  for (let o of ribbons.children) {
    o.geometry.computeBoundingSphere();
    let p = o.geometry.boundingSphere.center;
    let key = [o.material.id, Math.floor(p.x / 600), Math.floor(p.z / 600)].join('/');
    if (!bundles.has(key)) bundles.set(key, []);
    bundles.get(key).push(o);
  }
  for (let group of bundles.values()) {
    const merged = mergeGeometries(group.map((o) => o.geometry));
    const road = mesh(scene, merged, group[0].material, 0, 0, 0);
    road.castShadow = false;
    if (road.material === asphalt) road.layers.enable(1);
  }
  scene.remove(ribbons);
  ribbons.clear();
  bundles.clear();
  // Keep the sloped roof continuous and leave a footway inside both walls.
  const glowGreen = glow(0x42ed91);
  const hazard = new T.MeshStandardMaterial({
    map: canvas(64, 256, (ctx) => {
      ctx.fillStyle = '#fbbc24';
      ctx.fillRect(0, 0, 64, 256);
      ctx.fillStyle = '#242b2c';
      for (let y = -64; y <= 256; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(64, y + 42);
        ctx.lineTo(64, y + 74);
        ctx.lineTo(0, y + 32);
        ctx.fill();
      }
    }),
  });
  const { start, end, inside: inner, outside: outer } = tunnel;
  for (let u = start; u < end; u += 4) {
    const x = u + 2,
      y = height(x),
      rise = height(u + 4) - height(u);
    const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.atan2(rise, 4));
    const panel = (color, lift, z, h, d) =>
      add(color, x, y + lift, z, Math.hypot(4, rise) + 0.019, h, d, cube, tilt);
    panel(concrete, 7.23, 0, 1.38, 2 * outer + 0.56);
    panel(0x465460, 8.04, 0, 0.28, 2 * outer + 0.85);
    const portal = u === start || u === end - 4;
    for (let s of [-1, 1]) {
      panel(concrete, 3.06, (s * (outer + inner)) / 2, 7.18, outer - inner);
      panel(0x47535b, 0.67, s * (inner - 0.04), 1.43, 0.12);
      panel(0xda9146, 1.54, s * (inner - 0.04), 0.195, 0.12);
      panel(0x36434a, 6.46, s * 5, 0.22, 0.55);
      if (u % 8 === 4) add(white, x, y + 6.32, s * 5, 2.85, 0.105, 0.34, cube, tilt);
      if (portal) {
        const X = u === start ? start : end;
        const z = (s * (inner + outer)) / 2;
        add(0x465460, X, height(X) + 3.24, z, 0.45, 6.58, outer - inner + 0.19);
        add(hazard, X, height(X) + 1.16, z, 0.49, 2.3, 0.61);
        add(white, X, height(X) + 5.49, z, 0.51, 0.24, 0.32);
      }
    }
  }
  for (const x of [start, end]) {
    const y = height(x);
    add(0x394653, x, y + 7.23, 0, 0.55, 1.45, outer * 2 + 0.58);
    for (const z of [-8.33, -5, -1.67, 1.67, 5, 8.33]) {
      add(0x1a2227, x, y + 7.22, z, 0.62, 0.96, 1.43);
      for (const s of [-1, 1]) {
        const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), (-s * PI) / 4);
        add(glowGreen, x, y + 7.19, z + s * 0.17, 0.66, 0.125, 0.54, cube, tilt);
      }
    }
  }
  flush();

  const renderCoast = coast(scene, { add, flush, cylinder, label, group });
  const drawVisit = visitView(scene, label);
  const furniture = group(scene);
  const floorboards = furnish({ add, canvas, cylinder, sphere });
  flush(furniture);
  const swatches = [];
  for (const batch of furniture.children) {
    if (!batch.isInstancedMesh || !batch.material.color) continue;
    const m = new T.Matrix4();
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, m);
      const x = m.elements[12],
        y = m.elements[13],
        z = m.elements[14];
      const slot =
        Math.abs(x + 2.35) < 0.61 && Math.abs(z - 2.46) < 2 && y < 2
          ? 'couch'
          : Math.abs(Math.abs(x) - 4.96) < 1.35 && y > 4 && y < 5
            ? 'duvet'
            : Math.abs(x + 4.85) < 0.7 && Math.abs(z - 2.46) < 1.2 && y < 1
              ? 'oak'
              : Math.abs(x - 8.19) < 0.2 && y > 1.6
                ? 'artwork'
                : null;
      if (slot) {
        if (!batch.instanceColor) {
          batch.material = batch.material.clone();
          batch.userData.orig = batch.material.color.clone();
          batch.material.color.set(0xffffff);
          for (let j = 0; j < batch.count; j++) batch.setColorAt(j, batch.userData.orig);
        }
        swatches.push({ batch, i, slot });
      }
    }
  }
  const shelving = palettes.map((color) => {
    const rack = group(furniture);
    wallUnit(color, (c, x, y, z, w, h, d, shape) => {
      const geo = shape === 'cylinder' ? cylinder : shape === 'round' ? sphere : cube;
      add(c, 8.01 + x, 2.15 + y, 4.92 + z, w, h, d, geo);
    });
    flush(rack);
    return rack;
  });
  let lastFinish;
  const homes = residences({
    breakable,
    add,
    cube,
    canvas,
    concrete,
    pavement,
    entries,
    tree,
    spray,
    floorboards,
  });
  for (const b of buildings) {
    if (b.style === 'house') homes.build(b);
    else if (b.kind) homes.neighborhood(b);
    else building(b);
  }
  const branchSigns = buildAirfields({
    scene,
    add,
    cylinder,
    label,
    canvas,
    white,
    asphalt,
    names: strings.carRental,
  });
  const drawAircraft = aircraftView(scene);
  const drawLifts = skiArea(scene, label);
  const hospitalSigns = strings.hospital.map((name) =>
    label(scene, name.toUpperCase(), hospital.x, 3.68, -17.8, 4.6, 0.9, '#0d5358', '#ffffff'),
  );
  const stationSigns = strings.policeStation.map((name) =>
    label(scene, name.toUpperCase(), policeStation.x, 3.71, -17.76, 6, 0.96, '#153357', '#ffffff'),
  );
  const badge = new T.MeshBasicMaterial({
    transparent: true,
    map: canvas(128, 128, (ctx) => {
      ctx.fillStyle = '#ffce71';
      ctx.beginPath();
      ctx.moveTo(64, 3);
      ctx.lineTo(115, 20);
      ctx.quadraticCurveTo(119, 93, 64, 125);
      ctx.quadraticCurveTo(9, 93, 13, 20);
      ctx.fill();
      ctx.fillStyle = '#153357';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * PI) / 5 - PI / 2,
          r = i % 2 ? 15 : 34;
        ctx.lineTo(64 + r * cos(a), 56 + r * sin(a));
      }
      ctx.fill();
    }),
  });
  const stationDoors = [-1, 1].map((side) => {
    mesh(scene, new T.PlaneGeometry(), badge, policeStation.x + side * 4.12, 3.72, -17.76, 0.88, 0.88);
    const door = group(scene, policeStation.x, 0, -19.53);
    box(door, 0x294359, 0, 1.55, 0, 1.1, 3.1, 0.09);
    box(door, 0xc1d5df, -side * 0.5, 1.55, 0.05, 0.055, 3.1, 0.045);
    box(door, 0xbdcdd3, 0, 1.21, 0.05, 1.1, 0.12, 0.03);
    return door;
  });
  flush();
  const poolGeo = new T.PlaneGeometry();
  poolGeo.rotateX(-PI / 2);
  const pool = new T.MeshBasicMaterial({
    map: canvas(128, 128, (c) => {
      let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, '#ffcd85');
      g.addColorStop(0.44, '#ffb0606b');
      g.addColorStop(1, '#ffa64500');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  // Quay pavilion with operable glazed entrance
  const cafeGlass = new T.MeshStandardMaterial({
    color: 0x90cfdd,
    metalness: 0.25,
    transparent: true,
    opacity: 0.28,
    roughness: 0.15,
    depthWrite: false,
  });
  reflections.bind(cafeGlass, 'tint');
  add(pavement, -130, -0.11, -31, 104, 0.18, 32);
  box(scene, new T.MeshStandardMaterial({ map: tex('woodFloor', 4) }), -128, 0, -26, 20, 0.1, 16);
  for (let [x, z, w, d, h] of fixtures.slice(0, 6))
    box(scene, z === -18 ? cafeGlass : z === -28 ? 0xbf7549 : 0x315150, x, h / 2, z, w, h, d);
  let doors = [];
  for (let s of [-1, 1]) {
    let door = group(scene, -128 + s, 0, -18);
    box(door, cafeGlass, 0, 1.8, 0, 2, 3.6, 0.12);
    box(door, 0xb59155, -s * 0.92, 1.8, 0, 0.13, 3.6, 0.15);
    doors.push(door);
    for (let i = 2; i <= 10; i += 2) box(scene, 0x183331, -128 + s * i, 2, -17.96, 0.14, 4, 0.31);
    for (let x of [-135, -121])
      for (let z of [-22, -30]) {
        box(scene, 0xc59260, x, 0.83, z, 1.7, 0.13, 1.6);
        box(scene, 0x403730, x, 0.41, z, 0.21, 0.82, 0.23);
        mesh(scene, stool, 0xcd613f, x + s * 1.26, 0, z);
      }
  }
  for (let x = -136; x <= -120; x += 2) {
    box(scene, 0x855132, x, 1.1, -33.6, 1.98, 2.2, 0.5);
    box(scene, 0xb6804e, x, 2.2, -33.3, 2, 0.12, 0.9);
    for (let j = 0; j < 6; j++)
      mesh(scene, cylinder, j % 2 ? 0xe2d1a5 : 0x699781, x - 0.78 + 0.3 * j, 2.55, -33.18, 0.18, 0.5, 0.18);
  }
  for (let x of [-137.6, -118.4]) {
    for (let z of [-22, -27, -31]) {
      box(scene, 0xa68159, x, 2.32, z, 0.16, 2.48, 2.62);
      box(scene, 0x244746, x + (x < -128 ? 0.1 : -0.1), 2.32, z, 0.13, 2.3, 2.42);
      let a = x < -128 ? 1 : -1;
      label(
        scene,
        z === -22 ? 'MARÉ' : z === -27 ? 'SORA' : 'LAGO',
        x + a * 0.18,
        2.4,
        z,
        2.14,
        0.62,
        '#244746',
        '#ffe0aa',
        (a * PI) / 2,
      );
    }
  }
  for (let i = 0; i < 25; i++) box(scene, 0x884930, -132.8 + i * 0.4, 0.54, -27.46, 0.14, 1.09, 0.12);
  box(scene, 0xebe1c7, -128, 1.27, -28, 10.4, 0.16, 1.3);
  for (let x of [-131, -125]) {
    box(scene, 0x1d2424, x, 1.58, -27.7, 0.85, 0.53, 0.14);
    box(scene, 0x82d6c3, x, 1.6, -27.62, 0.72, 0.37, 0.04);
  }
  box(scene, 0x153b38, -128, 4.88, -26, 21, 0.4, 17);
  box(scene, 0x1b4945, -128, 4.31, -17.71, 21, 1.65, 1.3);
  label(scene, 'M A R É    /    K I T C H E N', -128, 4.35, -17, 9, 1.3);
  label(scene, 'MARÉ    •    07 — 23', -128, 2.9, -33.67, 6, 1);
  for (let i = 0; i < 42; i++)
    box(scene, i % 2 ? 0xf1e1be : 0xcb563b, -138.25 + i * 0.5, 3.55, -16.63, 0.501, 0.14, 2.46).rotation.x =
      0.17;
  for (let x = -136; x < -118; x += 4) {
    box(scene, white, x, 3.88, -24, 0.74, 0.13, 0.74);
    let light = new T.PointLight(0xffbc73, 16, 10);
    light.position.set(x, 3.58, -25);
    scene.add(light);
  }

  for (let x of [-138.21, -117.79]) {
    let side = x < -128 ? -1 : 1;
    for (let z = -33; z <= -19; z += 0.5) add(0x905436, x, 2, z, 0.24, 4, 0.19);
    add(0x154043, x + 0.2 * side, 2.46, -26, 0.24, 2.31, 8.5);
    label(
      scene,
      'M A R É   /   07 — 23',
      x + 0.34 * side,
      2.45,
      -26,
      7.8,
      1.53,
      '#154043',
      '#ffda89',
      (side * PI) / 2,
    );
    for (let j = -32; j < -18; j++) spray(x + side * 0.6, 0.62, j, 2.05, 1.61, j % 4 === 0 ? 2 : 1, 4);
  }
  for (let j of [-136, -120]) {
    for (let z of [-22, -30])
      for (let u of [-0.45, 0.45]) {
        add(0xefe5cf, j + 1, 0.921, z + u, 0.39, 0.035, 0.39, cylinder);
        add(white, j + 0.68, 1.02, z + u, 0.132, 0.219, 0.132, cylinder);
      }
  }

  for (let x of [-171, -142, -112, -88]) {
    add(0x805f44, x, 0.37, -20, 3.1, 0.24, 0.65);
    for (let s of [-1, 1]) add(0x1a292a, x + s, 0.18, -20, 0.23, 0.37, 0.56);
  }
  add(pavement, -254, -0.113, -24.1, 82, 0.193, 5.6, cube, 0, 'flat');
  add(lawn, -297, -0.118, -27, 10, 0.21, 10);

  const lights = Array.from({ length: 3 }, () =>
    Array.from({ length: 2 }, () => [glow(0), glow(0), glow(0)]),
  );
  const streetDetail = boulevard({
    breakable,
    add,
    tree,
    spray,
    pavement,
    concrete,
    cube,
    cylinder,
    sphere,
    canvas,
    white,

    lights,
    pool,
    poolGeo,
  });
  storefronts({ add, canvas, cylinder, sphere, pavement, concrete, glass: cafeGlass, white, pool, poolGeo });
  const clerk = { x: dealer.x - 1.7, z: 43.45, y: 0.052, v: 0, a: -PI / 2 };
  destinations.forEach((o, i) =>
    breakable(o, () => {
      const { x, y, z } = o;
      add(0x294345, x, y + 1.8, z, 0.22, 3.7, 0.22);
      const map = canvas(768, 160, (c) => {
        c.fillStyle = '#18373c';
        c.fillRect(0, 0, 768, 160);
        c.fillStyle = '#ffd575';
        c.font = 'bold 92px Arial';
        c.textAlign = 'center';
        c.fillText(['ALTO • 48', 'PORT'][i], 384, 110, 735);
      });
      add(
        new T.MeshBasicMaterial({ map }),
        x,
        y + 3,
        z - Math.sign(z) * 0.18,
        5,
        1.2,
        1,
        new T.PlaneGeometry(),
        z < 0 ? 0 : PI,
      );
    }),
  );
  flush();
  // Estuary observation tower on the eastern quay. The open crown is
  // visible from the street and reflected in the river on the west bank.
  const copper = 0xbc6a48;
  for (let j = 0; j < 8; j++) {
    let a = (j * PI) / 4,
      dx = cos(a),
      dz = sin(a);
    let lean = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(-dx * 5.2, 69, -dz * 5.2).normalize(),
    );
    add(0xe8ddd2, 106 + dx * 5.5, 34.5, -82 + dz * 5.5, 1.02, 69.4, 1.02, cylinder, lean);
    add(copper, 106 + dx * 6, 74, -82 + dz * 6, 0.51, 8, 0.51, cylinder);
  }
  add(0x485660, 106, 36, -82, 4, 72, 4, cylinder);
  for (let [y, w, h, c] of [
    [12, 15, 1, copper],
    [31, 12, 0.73, 0xd6d4cb],
    [51, 9, 0.8, 0xe6e4da],
    [68, 12, 1.5, copper],
    [70, 17, 2, 0xdedfd8],
    [73, 15, 4, 0x214560],
    [75.2, 16, 0.33, white],
    [76, 17, 1, 0x39464b],
    [78, 9, 3, copper],
    [84, 1.55, 12, 0xb2b9bb],
    [97, 0.48, 18, 0x53585e],
    [106, 0.61, 1, white],
  ])
    add(c, 106, y, -82, w, h, w, cylinder);
  flush();
  const localizeSigns = accessSigns({ breakable, add, canvas, cube, cylinder, white });
  flush();
  for (let x of [-73, 73]) {
    box(scene, 0xd5e4e3, x, 13, -12, 0.86, 26, 0.95);
    for (let t = -24; t <= 24; t += 6)
      if (t) {
        let cable = box(scene, 0xdcecea, x + t / 2, 12, -12, 0.091, Math.hypot(24, t), 0.11);
        cable.rotation.z = Math.atan2(t, 24);
      }
  }
  underpasses({ add, canvas, concrete, cylinder, cube, spray, foliage, flush });
  // Detailed street furniture streams in 100 m cells. Resources are shared.
  const cells = new Map();
  function stream(q) {
    let u = Math.floor(q.x / 100),
      v = Math.floor(q.z / 100);
    for (let [key, b] of cells)
      if (Math.abs(b.u - u) > 3 || Math.abs(b.v - v) > 3) {
        debris.forget(b.obj);
        scene.remove(b.obj);
        b.obj.traverse((o) => {
          leaves.delete(o);
          if (o.isInstancedMesh) o.dispose();
        });
        cells.delete(key);
      }
    for (let i = u - 2; i <= u + 2; i++)
      for (let j = v - 2; j <= v + 2; j++) {
        let k = i + ',' + j;
        if (cells.has(k)) continue;
        let obj = group(scene);
        cells.set(k, { u: i, v: j, obj });
        let r = random(900 + i * 37 + j * 617);
        if (i >= -17 && i < 17 && j >= -17 && j < 17) {
          ground.garden(i, j, tree, spray);
          streetDetail(i, j);
          homes.detail(i, j);
        } else
          for (let a = 0; a < 20; a++) {
            let x = i * 100 + r() * 100,
              z = j * 100 + r() * 100;
            if (
              (x < -4000 && (Math.abs(trackOffset(x, z)) < 110 || Math.abs(z) < 125)) ||
              clearForFlight(x, z) ||
              skiClearing(x, z) ||
              z > 4800 ||
              river(x, z) ||
              street(x) < 16 ||
              street(z) < 18 ||
              (Math.abs(z) < 66 && x > -550 && x < 540) ||
              nearby(x, z, 4.5).length
            )
              continue;
            if (Math.abs(x) > 1700 || Math.abs(z) > 1700) {
              const size = 1 + r() * 3,
                angle = r() * PI;
              if (passages.some((s) => Math.abs(x - s.x) < 7 && Math.abs(z - s.z) < 14)) continue;
              add(
                snowCover(x, z) > 0.45 ? 0xb6ccdf : x > 1700 ? 0xaa8057 : 0x596942,
                x,
                height(x, z),
                z,
                size,
                size * 0.78,
                size,
                foliage,
                angle,
              );
            }
          }
        flush(obj);
      }
  }
  const actors = new Map(),
    marker = group(scene);
  const stations = shelters(scene);
  const looseBoard = group(scene);
  skateboard(looseBoard);
  const pointer = mesh(looseBoard, new T.ConeGeometry(0.12, 0.19, 5), glow(0xc495ff), 0, 0.6, 0);
  pointer.rotation.z = PI;
  scene.remove(looseBoard);
  let beacon = glow(0xffba38);
  let cone = mesh(marker, new T.ConeGeometry(0.55, 1, 5), beacon, 0, 2.45, 0);
  cone.rotation.z = PI;
  mesh(marker, new T.TorusGeometry(1.1, 0.05, 6, 48), beacon, 0, 0.13, 0).rotation.x = PI / 2;
  const illuminate = trafficLights(scene, canvas);
  const precipitation = weather(scene, gpu, asphalt);
  const runningLights = new T.MeshBasicMaterial({ vertexColors: true });
  runningLights.color.setScalar(9);
  const parkingLights = new T.MeshBasicMaterial({ vertexColors: true });
  parkingLights.color.setScalar(0.7);
  const lamp = new T.SpotLight(0xfff1d0, 970, 62, 0.49, 0.72, 1.55);
  scene.add(lamp, lamp.target);
  const quality = adaptiveQuality();
  // A short list around the player replaces a scan of the whole city
  // for each quarter metre of camera travel.
  let aircraft;
  let blockers = [],
    columns = [],
    centre = { x: Infinity, z: Infinity };
  const drawWeapons = weaponView(scene);
  function draw(w, p, cam, t, delta, goal) {
    const language = ['en', 'pt-BR', 'ja'].indexOf(document.documentElement.lang);
    for (const signs of [...branchSigns, ...shopSigns])
      signs.forEach((sign, i) => (sign.visible = i === Math.max(0, language)));
    hospitalSigns.forEach((sign, i) => (sign.visible = i === Math.max(0, language)));
    stationSigns.forEach((sign, i) => (sign.visible = i === Math.max(0, language)));
    const exiting = leavingStation(w, p);
    const open = Object.values(w.players).some((v) => v.online && dist(v, policeStation) < 1.6);
    stationDoors.forEach((door, i) => {
      const target = policeStation.x + (i ? 1 : -1) * (open ? 1.57 : 0.55);
      door.position.x = mix(door.position.x, target, 1 - Math.exp(-delta * 10));
    });
    const { scale: res, ratio, ultra, shadowSize, far: worldFar } = quality(settings, cam.fps, delta);
    const room = !p.drone && visit(p.floor);
    const far = room ? 36 : worldFar;
    const flight = aboard(w, p);
    const c = occupiedCar(w, p);
    const W = canvasEl.clientWidth,
      H = canvasEl.clientHeight;
    if (!W || !H) return;
    const parking = c && cam.parking === c.id && parkingFrame(c, W, H);
    let near = 0.08;
    if (parking) {
      // Cut away tree canopies, roofs and elevated roads above the vehicle.
      near = parking.altitude - (isHeavy(c) ? 4.5 : 2.9);
    } else if (flight && !cam.first) near = 0.55;
    else if (p.drone) {
      // Preserve depth precision between the road and underlying bridge slab at altitude.
      const external = cam.flight && !cam.flight.first;
      near = clamp((p.drone.y - height(p.drone.x, p.drone.z)) * 0.012, 0.08, external ? 0.27 : 2);
    }
    if (camera.far !== far || camera.near !== near) {
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
    if (sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.setScalar(shadowSize);
    }
    const gun = !p.drone && !flight && !c && !p.fall && !p.hospitalUntil && !exiting && p.weapon;
    const followed = p.drone || flight || c || p;
    const q =
      cam.motion && c && !p.drone
        ? cam.motion.pose(c, c.driver === p.id, cam.previous)
        : renderPose(followed, cam.previous, cam.fraction);
    drawLifts(w, p, q, cam.motion);
    // Follow the travel direction as the rear swings out.
    const follow = q.axleMotion && !q.brakeSlide ? Math.min(1, Math.abs(q.v) / 12) : 1;
    let dir = q.a + cam.yaw - (cam.first ? 0 : (q.slip || 0) * follow);
    const m = sky.uniforms;
    const day = lightCycle(scene, sky, sun, ambient, q, w, t, settings, res);
    white.color.set(0xffebc1).multiplyScalar(1.03 + 8 * (1 - day));
    asphalt.roughness = settings.wet ? 0.74 - 0.53 * w.rain : 0.87;
    gpu.shadowMap.enabled = settings.shadows && sun.intensity > 0.04;
    lamp.visible = !!c && (day < 0.86 || w.rain > 0.2 || hills(c.x, c.z));
    lamp.intensity = atDealer(q) ? 24 : 970;
    lamp.position.set(q.x + 2 * cos(q.a), q.y + 0.8, q.z + 2 * sin(q.a));
    lamp.target.position.set(q.x + 19 * cos(q.a), q.y + 19 * (q.pitch || 0), q.z + 19 * sin(q.a));
    pool.opacity = 0.32 * (1 - day);
    for (let group = 0; group < lights.length; group++)
      for (let axis = 0; axis < 2; axis++) {
        const state = signalColor(w.tick, group, axis === 1);
        const [green, amber, red] = lights[group][axis];
        green.color.set(state === 'green' ? 0x19ff91 : 0x122d27).multiplyScalar(state === 'green' ? 3.8 : 1);
        amber.color.set(state === 'amber' ? 0xffbd14 : 0x49371c).multiplyScalar(state === 'amber' ? 4 : 1);
        red.color.set(state === 'red' ? 0xff2e15 : 0x431e1c).multiplyScalar(state === 'red' ? 4.5 : 1);
      }
    if (Math.abs(canvasEl.width - W * ratio) >= 1 || Math.abs(canvasEl.height - H * ratio) >= 1) {
      gpu.setPixelRatio(ratio);
      gpu.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    }
    stream(q);
    stations.visible = !!w.transit;
    for (const stop of stations.children)
      stop.visible = dist(stop.userData.stop, q) < (ultra ? 390 : 230) * res;
    debris.update(w);
    drawVisit(room, cam.preview ?? w.decor);
    const house = !room && houseAt(q.x, q.z, 4.4, 16);
    furniture.visible = !!house;
    const palette = JSON.stringify((cam.preview ?? w.decor)?.['h' + house?.lot] ?? {});
    if (house && palette !== lastFinish) {
      const colors = JSON.parse(palette);
      lastFinish = palette;
      shelving.forEach((rack, i) => (rack.visible = colors.wallUnit === palettes[i]));
      for (const { batch, i, slot } of swatches) {
        batch.setColorAt(i, colors[slot] ? new T.Color(colors[slot]) : batch.userData.orig);
        batch.instanceColor.needsUpdate = true;
      }
    }
    if (house) furniture.position.set(house.x, house.y, house.z);
    const indoors = !c && !p.drone && isIndoors(p);
    streetLamps.update(q, day, res, settings, w.broken, house, indoors);
    let used = new Set();
    const fallPose = (item) => {
      if (!item.fall) return 0;
      const age = w.tick - item.fall.tick;
      return smooth(age / 13) * (item.fall.fatal ? 1 : smooth((fallTicks - age) / 24));
    };
    const down = fallPose(p);
    let playerActor, seat, driven, motorcycle;
    function actor(entity, id, make) {
      const tracked = cam.motion && (entity.type || w.players[entity.id] === entity);
      const item = entity === followed ? q : tracked ? cam.motion.pose(entity) : entity;
      if (dist(item, q) > (gun === 'sniper' ? 410 : (ultra ? 390 : 230) * res)) return;
      let g = actors.get(id);
      if (!g) {
        g = make();
        g.traverse((o) => {
          const finish = o.material?.userData?.cityFinish;
          if (finish) reflections.bind(o.material, finish);
        });
        actors.set(id, g);
      }
      used.add(id);
      g.visible = true;
      const carBody = g.userData.wheels?.length === 4;
      if (carBody) g.position.y -= g.userData.lift || 0;
      let offset = 0.032;
      if (g.userData.skating || g.userData.loose)
        offset = item.floor === 'H0' ? 0.005 : onPavement(item.x, item.z) ? 0.04 : -0.018;
      if (snowGear(g.userData.skating)) offset = 0.008 - groundOffset(item.x, item.z);
      if (carBody) offset = item.floor === 'G' ? -0.015 : 0.075;
      if (atDealer(item)) offset = item.exhibit ? 0.08 : 0.02;
      const tyres = g.userData.frame && wheelHeights(item);
      if (tyres) offset = item.floor !== 'G' ? 0.066 : (tyres[0] + tyres[1]) / 2 - 0.032;
      let target = new T.Vector3(item.x, item.y + offset, item.z);
      if (!tracked && !item.wreck && entity !== p && entity !== c && g.position.distanceTo(target) < 6) {
        g.position.lerp(target, 1 - Math.exp(-delta * 17));
        let turn = -item.a - g.rotation.y;
        g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-delta * 19));
      } else {
        g.position.copy(target);
        g.rotation.y = -item.a;
      }
      if (snowGear(g.userData.skating)) {
        const { x, z, a } = item;
        const dx = cos(a), dz = sin(a);
        const grade = (u, v) => (height(x + u, z + v) - height(x - u, z - v)) / 2;
        g.rotation.order = 'YZX';
        g.rotation.z = Math.atan(grade(dx, dz));
        g.rotation.x = -Math.atan(grade(-dz, dx) * cos(g.rotation.z));
      }
      if (g.userData.pose) {
        const bend = fallPose(item);
        if (item.fall) {
          const turn = item.fall.a - item.a;
          g.rotation.y = -item.a - Math.atan2(sin(turn), cos(turn)) * bend;
        }
        g.userData.pose(
          liftRide(w, item) ? 0 : item.v,
          t,
          false,
          delta,
          w.rain,
          settings.animation,
          bend,
          item.route === 'bar' || item.toastUntil > w.tick ? item.barItem || 'drink' : null,
          item.lean,
          item.surrenderUntil > w.tick,
        );
      }
      if (g.userData.wheels) {
        g.rotation.order = 'YXZ';
        g.rotation.z =
          item.ai && !item.loop
            ? Math.atan(
                (height(item.x + 2 * cos(item.a), item.z + 2 * sin(item.a)) -
                  height(item.x - 2 * cos(item.a), item.z - 2 * sin(item.a))) /
                  4,
              )
            : item.pitch || 0;
        if (carBody) {
          g.rotation.x = (item.lean || 0) * 0.045;
          if (item.wreck && !item.wreck.shot)
            rollover(g, item, w.tick - item.wreck.tick + (cam.fraction ?? 0));
          else {
            settleWheels(g, item, delta);
            g.rotation.x += trackRoll(item);
          }
        } else {
          g.rotation.z += Math.atan2(tyres[1] - tyres[0], item.type === 'moto' ? 1.42 : 1.194);
          g.userData.balance((item.lean || 0) * (item.type === 'moto' ? 0.88 : 0.28), item.wheelLift || 0);
          if (item.type === 'moto') g.userData.wheels[1].rotation.y = -(item.steer || 0);
          for (let wheel of g.userData.wheels) wheel.rotation.z -= (item.v * delta) / 0.34;
        }
      }
      return g;
    }
    const clothing = (player) => (player?.owned.includes('outfit') ? 0xa93635 : 0xc4c5b7);
    const loading = renderCoast(w, t, actor, model, delta, p.rescue, q);
    let vessel;
    for (const b of w.boats ?? []) {
      const local = b.id === p.boat && !p.drone;
      const key = `craft-${b.id}-${b.jet}-${b.crew.length}`;
      const g = actor(local ? p : b, key, () => watercraft(scene, b));
      if (!g) continue;
      const index = local ? b.crew.indexOf(p.id) : -1;
      updateCraft(g, b, t, delta, day, cam.first ? index : -1);
      if (index >= 0) vessel = { jet: b.jet, rider: g.userData.riders[index] };
    }
    if (dealerOpen(w.hour) && dist(clerk, q) < 90)
      actor(clerk, 'aura-clerk', () => person(scene, 9, 0x287979));
    if (q.x < -3800 && Math.abs(q.z) < 240)
      for (const car of displayCars) actor(car, car.id, () => model(scene, car, false, false));
    const transports = new Map();
    for (let car of w.cars) {
      let two = ['bike', 'moto'].includes(car.type);
      const seated =
        car === c && !parking && !car.sinking && !car.wreck && !car.ramp && cam.first && !two && !p.drone;
      // Eight additional display and street cars share the same city block.
      const detailRange = sportsPaints[car.type] ? (ultra ? 84 : 62) : (ultra ? 156 : 104);
      const distant = car.type !== 'bike' && !car.wreck && car !== c && dist(car, q) > detailRange * res;
      const badge = car.service != null ? serviceName(car.service) : car.police ? serviceName(2) : '';
      const nickname = cam.motion && !distant && !two && car.driver ? w.players[car.driver]?.name : '';
      const shirt =
        two && (car.driver || car.ai) ? (car.ai ? 0xf47627 : clothing(w.players[car.driver])) : null;
      const passengerView = seated && car.passenger === p.id;
      const passengerShirt =
        !distant && car.passenger && !passengerView ? clothing(w.players[car.passenger]) : null;
      const driverShirt =
        passengerView && (car.driver || car.ai)
          ? car.ai
            ? 0x344561
            : clothing(w.players[car.driver])
          : null;
      let g = actor(
        car,
        'vehicle:' +
          car.id +
          ':' +
          car.type +
          (isHeavy(car) && !car.driver && !car.ai ? '-empty' : '') +
          (car.courier ? '-courier' : '') +
          (car.mods?.wing ? '-wing' : '') +
          (car.mods?.neon ? '-neon' : '') +
          (car.service === 0 && car.driver ? 'staffed' : '') +
          (car.bodyColor || '') +
          (car.paint || '') +
          ':' +
          (passengerView ? 'passenger' : seated ? 'interior' + (car.fm || 0) : distant) +
          badge +
          (shirt || '') +
          ':' +
          (passengerShirt || driverShirt || '') +
          ':' +
          (nickname || ''),
        () => {
          const body = model(scene, car, distant, seated, badge, passengerView, nickname, shirt);
          if (car.mods && !distant) addTuning(body, car, box, canvas);
          if (car.service !== 0 && !isHeavy(car) && (passengerShirt || driverShirt))
            frontOccupant(body, bodyType(car), passengerShirt || driverShirt, passengerView);
          if (shirt && !distant) {
            const rider = person(body.userData.frame, 2, shirt, null, false, false, car.type === 'moto' ? 'helmet' : '');
            rider.userData.pose(0, 0, true);
            body.userData.rider = rider;
          }
          return body;
        },
      );
      g?.userData.flash?.((w.tick + (car.slot || 0) * 4) % 18 < 9);
      g?.userData.updateBus?.(car, w.tick, delta);
      g?.userData.deform?.(car.dents);
      g?.userData.spoiler?.(car.v, delta);
      if (g?.userData.contactShadow) g.userData.contactShadow.visible = !car.sinking && !car.wreck;
      if (g?.userData.bulbs) {
        const active = car.ai || car.driver;
        const lightsOn = active && (day < 0.84 || w.rain > 0.15 || hills(car.x, car.z));
        g.userData.bulbs.material = lightsOn ? runningLights : parkingLights;
        g.userData.popUp?.(lightsOn, delta);
      }
      if (g?.userData.brake)
        g.userData.brake.visible = !!car.braking || (!!car.breakdown && !car.carrier && w.tick % 24 < 12);
      if (g?.userData.driver)
        g.userData.driver.visible = (!seated || (passengerView && car.service === 0)) && !!(car.driver || car.ai);
      if (car === c && !two && !p.drone) driven = g;
      if (seated) seat = g?.userData.cockpit;
      if (g?.userData.rider) g.userData.rider.visible = car !== c || !cam.first;
      if (car === c && car.type === 'moto' && !p.drone && g) {
        motorcycle = g.userData.frame;
        if (cam.first) {
          g.userData.cockpit ??= riderPanel(motorcycle, car.courier);
          g.userData.cockpit.update(car, w.tick);
        }
      }
      if (g && (car.carrier || car.cargo)) transports.set(car.id, { car, g });
    }
    for (const { car, g } of transports.values()) {
      const load = transports.get(car.cargo);
      if (load) drawLoad(car, g, load.car, load.g, cam.fraction ?? 0);
    }
    skids(q, driven, t);
    function showBoard(b) {
      if (dist(b, q) > 75) return;
      const g = actor({ y: height(b.x, b.z), floor: 'G', a: 0.32, ...b }, 'board:' + b.x + ':' + b.z, () => {
        const o = looseBoard.clone();
        o.userData.loose = true;
        scene.add(o);
        return o;
      });
      if (!g) return;
      const flag = g.children[1];
      flag.visible = !hasBoard(p) && !p.boardChase && !c && dist(p, b) < 38 && goal?.place !== 'skate';
      flag.position.y = 0.58 + 0.064 * sin(t * 3);
    }
    for (const b of w.boards || []) showBoard(b);
    if (w.skating && !p.homeBoardTaken && house?.lot === p.lot) showBoard(homeBoard(p));
    for (let npc of w.people) {
      if (dist(npc, q) >= (gun === 'sniper' ? 410 : (ultra ? 188 : 130) * res)) continue;
      const gear = npc.board && !npc.fall && !(npc.surrenderUntil > w.tick) ? 'skate' : '';
      actor(npc, 'n' + npc.id + gear, () =>
        person(
          scene,
          npc.id,
          npc.officer ? 0x153459 : npc.contract ? 0xd8242e : null,
          gear,
          false,
          npc.officer,
        ),
      );
    }
    for (let other of Object.values(w.players))
      if (
        !other.boat &&
        !other.rescue &&
        other.online &&
        (!room || visit(other.floor)?.a === room.a) &&
        !occupiedCar(w, other) &&
        !aboard(w, other)
      ) {
        const gear = other.fall ? '' : equipment(w, other);
        const homePose = other.rest?.kind || (other.packOff ? 'unpacked' : '');
        const packed = !homePose && gear !== 'skate' && hasBoard(other);
        let g = actor(other, 'p' + other.id + other.owned.includes('outfit') + gear + packed + homePose, () =>
          person(scene, other.lot + 1, clothing(other), gear, packed, false, homePose),
        );
        if (g && other !== p && !g.userData.tag) {
          let map = canvas(512, 96, (c) => {
            c.fillStyle = '#102128dd';
            c.fillRect(0, 0, 512, 96);
            c.fillStyle = 'white';
            c.font = 'bold 60px sans-serif';
            c.textAlign = 'center';
            c.fillText(other.name, 256, 70, 488);
          });
          let tag = new T.Sprite(new T.SpriteMaterial({ map }));
          tag.position.y = 2.24;
          tag.scale.set(2.3, 0.46, 1);
          g.add(tag);
          g.userData.tag = tag;
        }
        if (other === p) playerActor = g;
      }
    for (let [k, o] of actors)
      if (!used.has(k)) {
        if (o.userData.tag) {
          o.userData.tag.material.map.dispose();
          o.userData.tag.material.dispose();
        }
        o.userData.cockpit?.dispose?.();
        for (const mat of o.userData.localMaterials ?? []) mat.dispose();
        if (
          o.userData.coastal || o.userData.pose || o.userData.wheels ||
          o.userData.bus || o.userData.truck || o.userData.disposeGeometry
        )
          disposeActor(o);
        else if (o.userData.flash) for (const part of o.children) if (part.isGroup) disposeActor(part);
        scene.remove(o);
        actors.delete(k);
      }
    if (playerActor)
      playerActor.visible = !gun && (!!p.drone || !!p.rest || !cam.first || !!p.fall || exiting);
    doors.forEach((o, i) => (o.position.x = -128 + (i ? 1 : -1) * (w.doors ? 2.96 : 1)));
    localizeSigns();
    homes.update(day, w.houseDoors, delta);
    for (let f of facades) f.emissiveIntensity = 0.018 + 1.85 * (1 - day);
    for (let m of shopFronts) m.emissiveIntensity = 0.45 + 5.15 * (1 - day);
    for (let o of leaves) o.material.emissiveIntensity = 0.072 + 0.69 * day;
    for (let o of leaves) o.position.x = settings.wind ? 0.075 * sin(t * 1.7) : 0;
    if (goal && (!flight || dist(goal, q) > 6.5)) {
      marker.visible = true;
      marker.position.set(goal.x, height(goal.x, goal.z), goal.z);
      cone.position.y =
        (goal.place === 'stand' || goal.task === 'collectTruck' ? 4.25 : 2.45) + 0.21 * sin(t * 3);
      cone.rotation.y = t;
    } else marker.visible = false;
    const inCabin = seat || ((vessel || flight?.type === 'plane') && cam.first);
    let fov = inCabin ? 71 : 63;
    if (parking) fov = parking.fov;
    else if (gun && cam.zoom) fov = gun === 'sniper' ? 15 : 41;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (aircraft) aircraft.body.visible = false;
    drawAircraft(w, flight, q, camera, cam, delta, p.id);
    guides(q, parking);
    if (parking) {
      // Use the same interpolated pose as the body, with its nose pointing up the screen.
      camera.position.set(q.x, q.y + parking.altitude, q.z);
      camera.rotation.set(-PI / 2, -q.a - PI / 2, 0, 'YXZ');
    } else if (p.drone && cam.flight) {
      aircraft ??= quadcopter(scene);
      aircraft.update(q, t, cam.flight, camera);
    } else if (cam.previewSlot && house) {
      const [x, y, z, u, v, f] = {
        couch: [-5, 2.27, -0.35, -2.35, 0.83, 2.46],
        duvet: [-3.8, 6.45, 2.1, -4.96, 4.4, -0.76],
        oak: [-3.22, 2.46, 0.56, -4.85, 0.65, 2.46],
        artwork: [5, 2.2, 4.5, 8.15, 2.05, 4.92],
        wallUnit: [5, 2.2, 4.5, 8.15, 2.05, 4.92],
      }[cam.previewSlot];
      camera.position.set(house.x + x, house.y + y, house.z + z);
      camera.lookAt(house.x + u, house.y + v, house.z + f);
    } else if (cam.previewSlot && room) {
      const { a, width, depth } = room;
      const item = room.items.find(
        (o) => o.kind === { duvet: 'bed', couch: 'sofa', oak: 'table' }[cam.previewSlot],
      );
      const x = item?.x ?? width / 2 - 0.22,
        z = item?.z ?? -depth * 0.36;
      const angle = Math.atan2(-depth / 2 - z, -x);
      const y = floorY(room.level);
      const u = x + 3.32 * Math.cos(angle),
        v = z + 3.32 * Math.sin(angle);
      camera.position.set(a.x + u * a.nz + v * a.nx, y + 2.17, a.z + v * a.nz - u * a.nx);
      camera.lookAt(a.x + x * a.nz + z * a.nx, y + (item ? 1 : 1.85), a.z + z * a.nz - x * a.nx);
    } else if (p.rest) {
      // Frame the occupied cushion or mattress from the clear side of the room.
      const asleep = p.rest.kind === 'sleep';
      const side = q.x < house.x ? 1 : -1;
      const narrow = camera.aspect < 0.8;
      camera.position.set(
        q.x + (asleep ? side * (narrow ? 1.52 : 2.05) : -2.14),
        q.y + (asleep ? 2.67 : 1.73),
        q.z + (asleep ? (narrow ? 2.85 : 1.32) : 1.47),
      );
      camera.lookAt(q.x, q.y + (asleep ? 1.15 : 0.92), q.z);
    } else if (gun) {
      camera.position.set(q.x, q.y + sightHeight, q.z);
      camera.lookAt(q.x + cos(q.a), q.y + sightHeight + Math.tan(cam.pitch), q.z + sin(q.a));
    } else if (seat) {
      const car = cam.auto ? { ...q, auto: true, pilotRoute: cam.pilotRoute } : q;
      seat.update(camera, car, cam.yaw, cam.pitch, delta, day);
    } else if (!flight) {
      let first = (cam.first && !c?.sinking && !c?.wreck && !c?.ramp && !p.fall && !exiting) || !!p.drone,
        eye = p.drone ? 0 : c ? 1.33 : 1.69;
      let back = first ? 0 : cam.cinema ? 12 : motorcycle ? 5.1 : c ? 7.5 : inside(p) ? 1.65 : 3.9;
      if (indoors && !first) back = Math.min(back, 2.65);
      if (!first && atDealer(q)) back = Math.min(back, c ? 5.7 : 3);
      if (cam.cinema && !first) dir += t * 0.28;
      let y =
        q.y + eye + (q.heave || 0) + (first ? 0 : motorcycle ? 0.98 : c ? 1.86 : inside(p) ? 0.65 : 0.68);
      let pitch = cam.pitch * (1 - down) - 0.225 * down - (p.drone ? 0.52 : first ? 0 : c ? 0.172 : 0.105);
      if (c && isHeavy(c) && !first) {
        back = 12;
        y += 2.2;
        pitch -= 0.085;
        if (c.ramp) {
          dir = q.a - 1.02;
          back = 15;
          pitch = -0.34;
        }
      }
      if (!first && equipment(w, p)) pitch -= 0.095;
      if (snowGear(equipment(w, p))) {
        // Look across the crest instead of pitching at each terrain triangle.
        const along = (d) => height(q.x + cos(dir) * d, q.z + sin(dir) * d);
        const span = 5 + Math.min(12, q.v * 0.4);
        const grade = (along(span) - along(-span)) / (2 * span);
        if (!first) {
          back = 5.2;
          y += 0.35 + Math.max(-back * grade, along(-back) - q.y - 0.5);
        } else y -= 0.19;
        pitch += Math.atan(grade);
      }
      if (!first && liftRide(w, p)) {
        dir += 0.62;
        back = 8.6;
        y += 1.05;
        pitch = cam.pitch - 0.21;
      }
      if (!first && !c) {
        // Lift and pull back smoothly while walking under a high wing.
        const nearWing = (w.aircraft || []).reduce(
          (k, craft) => (craft.airborne ? k : Math.max(k, smooth((16 - dist(q, craft)) / 9))),
          0,
        );
        dir += 0.58 * nearWing;
        y += 3.4 * nearWing;
        back += 4.2 * nearWing;
        pitch -= 0.34 * nearWing;
      }
      if (exiting) {
        // Show the doorway first, then swing behind the player as control returns.
        const front = smooth((p.arrest.exitUntil - w.tick - (cam.fraction ?? 0)) / (stationExitTicks * 0.6));
        dir = q.a - PI * front;
        back = mix(3.9, 7.4, front);
        pitch = mix(-0.105, -0.055, front);
      }
      if (c?.wreck) {
        dir = q.a - c.wreck.sign * 0.38;
        back = 8.5;
        y = q.y + 3.4;
        pitch = -0.24;
      }
      const followStair = room && stairCamera(room, q, dir);
      if (indoors) {
        if (!first) {
          y = q.y + 2.14;
          pitch -= 0.074;
        }
        if (p.floor === 'HS') pitch += cos(dir) * 0.37;
        if (followStair) {
          if (first) pitch += Math.atan(followStair(-1)) * 0.72;
          else back = Math.min(back, 2.15);
        }
      }
      if (c?.sinking) {
        y = Math.max(c.sinking.y + 2.25, q.y + 3.19);
        pitch = Math.atan2(q.y + 0.55 - y, back);
      }
      if (!first && dist(centre, q) > 15) {
        centre = { x: q.x, z: q.z };
        columns = piers.filter((column) => dist(q, column) < 30);
        blockers = buildings
          .concat(
            deltaShop,
            airfields.map((f) => f.terminal),
            islandField.kiosk,
            liftSolids,
            grandstand,
            shops.map((b) => ({ ...b, y: height(b.x, b.z) })),
            branches.map((b) => b.kiosk),
          )
          .filter((b) => Math.abs(b.x - q.x) < b.w / 2 + 30 && Math.abs(b.z - q.z) < b.d / 2 + 30);
      }
      if (
        !first &&
        c &&
        blockers.some((b) => b.style === 'house' && Math.abs(q.x - b.x - 13) < 4 && Math.abs(q.z - b.z) < 14)
      )
        y = Math.min(y, q.y + 2.48);
      if (!first)
        for (let r = 0.25; r < back; r += 0.25) {
          let x = q.x - r * cos(dir),
            z = q.z - r * sin(dir);
          if (
            room ? visitCameraBlocked(room, x, y + (followStair ? followStair(r) : 0), z) :
            (Math.abs(x - bars.x) < 46 &&
              z > 22 &&
              z < 48 &&
              y < height(x, z) + 4.6 &&
              barWalls.some(
                (b) => Math.abs(x - b.x) < b.w / 2 + 0.17 && Math.abs(z - b.z) < b.d / 2 + 0.17,
              )) ||
            (y < 4.9 &&
              Math.abs(x - dealer.x) < 33 &&
              z > 23 &&
              z < 47 &&
              shopWalls.some(
                (wall) =>
                  Math.abs(x - wall.x) < wall.w / 2 + 0.17 && Math.abs(z - wall.z) < wall.d / 2 + 0.17,
              )) ||
            blockers.some(
              (b) =>
                Math.abs(b.x - x) < b.w / 2 + 0.15 &&
                Math.abs(b.z - z) < b.d / 2 + 0.15 &&
                b.y + b.h > y &&
                y > b.y - 0.2 &&
                (b.style !== 'house' || houseCameraBlocked(b, x, y, z, w.houseDoors?.[b.lot])),
            ) ||
            columns.some((column) => y < column.y && (x - column.x) ** 2 + (z - column.z) ** 2 < 3.1) ||
            (hills(x, z) && Math.abs(z) > tunnel.inside - 0.2) ||
            inside({ x, z }) !== inside(p)
          ) {
            back = r - 0.14;
            break;
          }
        }
      if (indoors && back < 1.1 && !first) y = q.y + 1.69 + (0.45 * back) / 1.1;
      if (followStair && !first) {
        const offset = followStair(back);
        y += offset;
        pitch = cam.pitch + Math.atan2(-0.62 - offset, Math.max(1.4, back));
      }
      if (back < (indoors ? 0.92 : 0.45) && playerActor && !p.drone) playerActor.visible = false;
      if (c?.service === 0 && !first) {
        back = 9.25;
        y = q.y + 4.1;
        pitch = cam.pitch - 0.223;
      }
      if (vessel) {
        // Keep the stern clear of the minimap and touch controls in portrait.
        const portrait = clamp((1 - camera.aspect) * 2.1, 0, 1);
        back = first ? 0 : (vessel.jet ? 4.32 : 6.98) * (1 + 0.25 * portrait);
        y = q.y + (vessel.jet ? 2.29 : 3.14);
        pitch = cam.pitch - (first ? 0.164 : 0.26 + 0.052 * portrait);
      }
      if (p.rescue) {
        back = 11;
        y = q.y + 5;
        pitch = -0.32;
      }
      const focus = c?.ramp ? 4.6 : 0;
      camera.position.set(
        q.x - cos(dir) * back - cos(q.a) * focus,
        y,
        q.z - sin(dir) * back - sin(q.a) * focus,
      );
      if (loading) {
        const { unit, team } = loading;
        const target = team.getWorldPosition(new T.Vector3());
        const side = Math.sign((unit.site.z - unit.z) * cos(unit.a) - (unit.site.x - unit.x) * sin(unit.a)) || 1;
        dir = unit.a - side * 0.86 + cam.yaw;
        const span = Math.max(6.7, 5 / camera.aspect);
        camera.position.set(target.x - cos(dir) * span, target.y + 3.65, target.z - sin(dir) * span);
        pitch = cam.pitch - Math.atan2(2.54, span);
      }
      if (first && vessel) {
        vessel.rider.localToWorld(camera.position.set(vessel.jet ? 0.149 : 0.006, 0.695, 0));
      }
      if (first && motorcycle) {
        motorcycle.localToWorld(camera.position.set(-0.041, 1.59, 0));
        pitch -= 0.291;
        pitch += ((q.pitch || 0) + (q.wheelLift || 0) * 0.32) * cos(cam.yaw);
      }
      camera.lookAt(
        camera.position.x + cos(dir),
        camera.position.y + Math.tan(pitch),
        camera.position.z + sin(dir),
      );
    }
    if (c?.impact && !p.drone && !parking) {
      const age = w.tick - c.impact.tick;
      if (age >= 0 && age < 10)
        camera.rotateX(
          0.033 * Math.sin(age * 1.2) * Math.exp(-age * 0.32) * Math.min(1, c.impact.speed / 20),
        );
    }
    ground.update(
      camera,
      res < 0.8 ? 'low' : res < 0.96 ? 'balanced' : settings.quality,
      t,
      day,
      w.cloud,
      settings.wind,
    );
    dome.position.copy(camera.position);
    illuminate(w, q, c, day);
    reflections.update(q, settings, res, t, w);
    precipitation(camera, w, t, settings, res, ultra, !!seat || !!room, day, c?.floor);
    reflect(camera, m, settings.reflections, res, ultra, w.cars);
    seat?.reflect?.(gpu, scene, t, settings.reflections, res);
    drawWeapons(w, p, cam, camera, gun);
    present(scene, camera, settings, res, day);
  }
  return draw;
}
