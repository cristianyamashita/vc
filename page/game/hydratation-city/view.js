import { marked, signCols, signRows, validMarks } from './signature.js';
import { buildPrison, prisonPerson } from './prison-view.js';
import { prison, prisonDoorBlocks, prisonRoof, prisonWalls } from './prison.js';
import { distantCayenne } from './cayenne.js';
import { distantPajero } from './pajero.js';
import { distantBentayga } from './bentayga.js';
import { distantClassic } from './classic-body.js';
import { skiArea } from './ski-view.js';
import { liftRide, skiClearing, snowGear } from './yuki.js';
import { cabinMate, nameOf } from './tutor.js';
import { interiorKey, palettes, wallUnit } from './properties.js';
import { blackDen, floorY, smuggler, stairCamera, together, visitCameraBlocked, visit } from './addresses.js';
import { speaking } from './guests.js';
import { elevatorRide } from './elevators.js';
import { coast } from './coast-view.js';
import { villaView } from './villa-view.js';
import { manorAt, place, previewFrom } from './manor-plan.js';
import { manorView } from './manor-view.js';
import { ambulance, serviceName, stretcher } from './emergency.js';
import { boarding, kneeling } from './medic.js';
import { watercraft, updateCraft } from './watercraft.js';
import { visitView } from './visit-view.js';
import { trackRoll, trackOffset, onOvalGround, displayCars, grandstand, shops, vinyls } from './speedway.js';
import { distantRoadCar } from './road-cars.js';
import { distantMotorcycle, riderPanel } from './motorcycle.js';
import { distantVezel } from './vezel.js';
import { distantModelY } from './model-y.js';
import { distantModel3 } from './tesla.js';
import { distantEvo } from './huracan.js';
import { distantMustang } from './mustang.js';
import { distantF40 } from './ferrari.js';
import { buildSpeedway, addTuning } from './speedway-view.js';
import { onTuningPad, padHeight, updateUnderglow } from './underglow.js';
import { weaponView } from './weapon-view.js';
import { eyesAt, windowSeat as windowMotion } from './window-seat.js';
import { company } from './expressions.js';
import { gestureOf, gestures } from './gestures.js';
import { airborne, support } from './footing.js';
import { holds } from './arsenal.js';
import { passengerSide, sightHeight, sightline, wheelGun, windowPose, windowWeapon } from './weapons.js';
import { ownSide, sideFor, sillOf, wheelPose } from './drive-by.js';
import { carWindows } from './car-windows.js';
import { trainingOf } from './training.js';
import { chasing } from './dispatch.js';
import { barHides } from './bar-quarter.js';
import { barQuarterView, openings } from './bar-quarter-view.js';
import { inPark } from './skatepark.js';
import { skyTowerView } from './sky-tower-view.js';
import { skyLift, towerHides } from './sky-tower.js';
import { body as armLength, onRungs, roofStops } from './roofs.js';
import { roofsView } from './roofs-view.js';
import { buildAirfields, aircraftView } from './air-model.js';
import { airfields, branches, clearForFlight } from './airfields.js';
import { aboard } from './aviation.js';
import { quadcopter } from './drone.js';
import { cityBus, shelters } from './bus-model.js';
import { truckModel, drawLoad } from './truck-model.js';
import { fuelView } from './fuel-view.js';
import { stations as fuelStations } from './fuel-stations.js';
import { upkeepView } from './upkeep-view.js';
import { equipment, hasBoard, homeBoard } from './skating.js';
import { storefronts } from './venues.js';
import {
  deltaShop, dealer, dealerOpen, shopWalls, barberShop, barberClerk,
  agencyShop, bankShop, lawShop, clothingShop, clothingClerk, clothingDisplays,
  regional,
} from './world.js';
import { bathing, fabrics, hides as leftOff } from './clothing.js';
import { strings } from './strings.js';
import { pavement as onPavement, reversePath, roadSteer, wheelHeights } from './handling.js';
import {
  axleLayout,
  neighborhoodModels,
  paintOf,
  sportsPaints,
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
import { askFirst, finish } from './finish.js';
import { passages, strip as islandField } from './shore.js';
import { waterRings } from './wade-view.js';
import { wearAsphalt } from './street-wear.js';
import { groundPhoto, lend, updateRelief } from './relief.js';
import { atmosphere, lightCycle, lightRoom, lightsOf, localLights, vehicleHeadlights } from './lighting.js';
import { roadDeck, accessSigns } from './expressway.js';
import { renderPose } from './motion.js';
import { cockpit } from './cockpit.js';
import { bikeLean, glide } from './glide.js';
import { fallLasts, halfLength, halfWidth } from './contacts.js';
import { hurt } from './alarm.js';
import { blows, guarding as covered, stanceOf } from './blows.js';
import { inCustody } from './officers.js';
import { adaptiveQuality, drawnSettings } from './quality.js';
import { createGauge } from './gauge.js';
import { loadPeople, peopleReady } from './people.js';
import { underpasses } from './medians.js';
import { mansions } from './lake.js';
import { lakeGround, lakePaving, lakeView, sunk } from './lake-view.js';
import { seafrontView } from './seafront-view.js';
import { funRide, seatPose } from './pier.js';
import { pierView } from './pier-view.js';
import { cityStreets } from './streets.js';
import { streetPlates } from './street-plates.js';
import { clubNear, clubs, clubWalls, laneAt } from './clubs.js';
import { accessRoads, resortNear, resorts } from './seafront.js';
import { clubView } from './club-view.js';
import { carLotsView } from './car-lots-view.js';
import { buildingParkingView, openGround } from './building-parking-view.js';
import { below, headroom, pitAt, pits } from './garage-pits.js';
import { agencyView } from './estate-view.js';
import { estateSigns } from './estate-signs.js';
import { bankView } from './bank-view.js';
import { lawyerView } from './lawyer-view.js';
import { closingSignsView } from './closing-signs.js';
import { usedLots, usedWalls } from './car-lots.js';
import { numberPlate } from './car-market.js';
import { garageBy } from './garage-plan.js';
import { boulevard } from './boulevard.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { approachSlopes, cityGround, groundLevel, groundOffset, riverBed, terrainCoord, terrainSegments, terrainX } from './ground.js';
import { weather, trafficLights } from './weather.js';
import { residences } from './homes.js';
import { furnish } from './interior.js';
import { bedOf, houseCameraBlocked, isIndoors, sofaAt } from './house-plan.js';
import { coverUp } from './quilt.js';
import { district } from './architecture.js';
import { nursery, riverSurface, skyline } from './landscape.js';
import {
  Batch,
  patrolKit,
  automobile,
  frontOccupant, seatPlan,
  slump,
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
  villaAt,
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
  elevated,
  groundBelow,
  depthOf,
  waterOver,
  nearby,
  river,
  bank,
  channel,
  riverEnd,
  waterLevel,
  within,
  street,
  hills,
  piers,
  tunnel,
  inside,
  shotBlocked,
} from './world.js';
import { burn, fires, flat } from './burnt.js';
import { crashView, orient, wreckPoses } from './crash-view.js';
import { atDealer, occupiedCar, dt, fadeTicks, leavingStation, stationExitTicks } from './core.js';
const cos = Math.cos,
  sin = Math.sin;
// How far behind the front seats a prisoner sits.
const backSeat = 0.77;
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
// What somebody sits on. Each place has its own way of sitting, see sitting.js.
// `friend` is on the same sofa: on which side, and how far.
function settleOn(g, on, who, friend, there) {
  const { seat, lean, rests, table, bath } = on || {};
  Object.assign(g.userData, { seat, lean, rests, table, bath, place: on && who ? Math.round(who.x * 7 + who.z * 13) : undefined, beside: null });
  if (!rests || !there?.rests) return;
  const x = friend.x - who.x, z = friend.z - who.z, c = Math.cos(who.a), s = Math.sin(who.a), across = z * c - x * s;
  if (Math.cos(friend.a - who.a) < 0.95 || Math.abs(x * c + z * s) > 0.3 || Math.abs(across) > 1.3) return;
  g.userData.beside = { side: Math.sign(across), gap: Math.abs(across), key: Math.round(across * 20) };
}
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
// Wrecks from an older room or save have no orientation of their own. Roll them
// in place about the centre of the body.
const rollSeconds = 1.65;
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
  const bias = car.wheelspin && (axleLayout(car)?.bias ?? 0);
  for (let i = 0; i < 4; i++) {
    const w = wheels[i],
      { x, z } = w.position;
    w.position.y = w.userData.radius + h[i] - lift - x * pitch + z * g.rotation.x;
    const ratio = 1 - (z * steer) / base;
    const angle = x > 0 ? Math.atan2(steer, ratio) : 0;
    w.rotation.y = (z < 0 ? PI : 0) - angle;
    const spinning = car.wheelspin && (x > 0 ? bias > 0 : bias < 1);
    const speed = car.v * ratio + (spinning ? 18 * car.wheelspin : 0);
    w.rotation.z -= ((speed * dt) / (w.userData.radius * cos(angle))) * (z < 0 ? -1 : 1);
    if (w.userData.caliper) w.userData.caliper.rotation.z = -w.rotation.z;
  }
}
// A bounded strip for the sliding tyres or the main driven axle on launch.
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
    const sliding = !rolling && Math.abs(car.slip || 0) >= 0.21 && Math.abs(car.v) >= 4;
    if (!body || body.userData.frame || !(sliding || car.wheelspin)) {
      previous = null;
      return;
    }
    const pair = [];
    const front = car.wheelspin && axleLayout(car)?.bias > 0.5;
    for (const i of front ? [1, 3] : [0, 2]) {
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
// One texel for each cell of a signature. `draw()` changes it on the car in the editor.
function signatureMap(marks) {
  const data = new Uint8Array(signCols * signRows);
  const map = new T.DataTexture(data, signCols, signRows, T.RedFormat);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.unpackAlignment = 1;
  let drawn;
  const draw = (next) => {
    if (next === drawn || !validMarks(next)) return;
    drawn = next;
    for (let i = 0; i < data.length; i++) data[i] = marked(next, i % signCols, Math.floor(i / signCols)) ? 255 : 0;
    map.needsUpdate = true;
  };
  draw(marks);
  return { map, draw };
}
// Paint batches are in vehicle space. Keep the decal on bodywork only, never
// on glass, trim, wheels or other cars sharing the original material.
function addVinyl(body, color, vinyl, side) {
  if (!vinyl?.pattern) return;
  const signed = vinyls[vinyl.pattern] === 'signature' && signatureMap(vinyl.marks);
  // From the nose to the tail of the painted panels, whatever the model
  const span = new T.Vector2(Infinity, -Infinity);
  if (signed) {
    for (const mesh of body.children) {
      if (!['paint', 'lacquer'].includes(mesh.material?.userData?.cityFinish)) continue;
      mesh.geometry.computeBoundingBox();
      span.x = Math.min(span.x, mesh.geometry.boundingBox.min.x);
      span.y = Math.max(span.y, mesh.geometry.boundingBox.max.x);
    }
    // Released with the materials of this car
    (body.userData.localMaterials ??= []).push(signed.map);
    body.userData.sign = signed.draw;
  }
  for (const mesh of body.children) {
    if (!['paint', 'lacquer'].includes(mesh.material?.userData?.cityFinish)) continue;
    const material = mesh.material = mesh.material.clone();
    (body.userData.localMaterials ??= []).push(material);
    material.onBeforeCompile = (shader) => {
      shader.uniforms.bodyTone = { value: new T.Color(color) };
      shader.uniforms.vinylInk = { value: new T.Color(vinyl.ink) };
      shader.uniforms.vinylStyle = { value: vinyl.pattern };
      shader.uniforms.signMap = { value: signed ? signed.map : null };
      shader.uniforms.signArea = { value: new T.Vector3(span.x, span.y, side * 0.8) };
      shader.vertexShader = 'varying vec3 panel;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\npanel = position;'
      );
      shader.fragmentShader = 'varying vec3 panel; uniform vec3 bodyTone, vinylInk; uniform float vinylStyle; uniform sampler2D signMap; uniform vec3 signArea;\n'
        + shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          float stripe = abs(abs(panel.z) - 0.154) - 0.114;
          if (vinylStyle > 1.5) stripe = min(abs(panel.z + 0.32) - 0.118, abs(panel.z + 0.14) - 0.027);
          if (vinylStyle > 2.5) stripe = abs(panel.z) - 0.212;
          float edge = max(fwidth(stripe), 0.001);
          float bare = smoothstep(-edge, edge, stripe);
          // Cells with sharp edges that stay smooth from far away
          vec2 cell = vec2(0.5 + 0.5 * panel.z / signArea.z, (signArea.y - panel.x) / (signArea.y - signArea.x))
            * vec2(${signCols}.0, ${signRows}.0);
          vec2 soft = max(fwidth(cell), 0.0001), corner = floor(cell + 0.5);
          if (vinylStyle > 3.5) {
            cell = corner + clamp((cell - corner) / soft, -0.5, 0.5);
            bare = abs(panel.z) > signArea.z ? 1.0 : 1.0 - texture2D(signMap, cell / vec2(${signCols}.0, ${signRows}.0)).r;
          }
          if (panel.y > 0.25 && distance(diffuseColor.rgb, bodyTone) < 0.005)
            diffuseColor.rgb = mix(vinylInk, diffuseColor.rgb, bare);
        `);
    };
  }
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
    const color = paintOf(c);
    if (distant) {
      if (type === 'cayenne') return distantCayenne(scene, new Batch(), color);
      if (type === 'pajero') return distantPajero(scene, new Batch(), color, c.mods?.wing);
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
    const plate = nickname || numberPlate(c);
    const body = automobile(scene, color, plate, type, seated, c.mods?.wing);
    addVinyl(body, color, c.mods?.vinyl, halfWidth(c));
    if (c.race && c.mods) addTuning(body, c, box);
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

const shirtColor = (player) => player?.clothes?.top.color ?? (player?.owned.includes('outfit') ? 0xa93635 : 0xc4c5b7);
// The name above somebody's head.
function nameTag(name, tutor) {
  const map = canvas(512, 96, (c) => {
    c.fillStyle = tutor ? '#00695ccc' : '#102128dd';
    if (tutor) c.roundRect(128, 4, 256, 88, 44);
    else c.rect(0, 0, 512, 96);
    c.fill();
    c.fillStyle = 'white';
    c.font = 'bold 60px sans-serif';
    c.textAlign = 'center';
    c.fillText(name, 256, 70, 488);
  });
  const tag = new T.Sprite(new T.SpriteMaterial({ map }));
  tag.position.y = tutor ? 2.05 : 2.24;
  tag.scale.set(...(tutor ? [1.05, 0.2, 1] : [2.3, 0.46, 1]));
  return tag;
}
// What somebody says, in one or two lines over their head
function speech(text) {
  const map = canvas(768, 200, (c) => {
    c.font = '600 46px sans-serif';
    c.textAlign = 'center';
    // Japanese has no spaces, so its lines may end anywhere.
    const spaced = text.includes(' '), words = spaced ? text.split(' ') : [...text], lines = [''];
    for (const word of words) {
      const next = lines.at(-1) + (lines.at(-1) && spaced ? ' ' : '') + word;
      if (c.measureText(next).width > 690 && lines.length < 2) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    const wide = Math.min(744, Math.max(...lines.map((l) => c.measureText(l).width)) + 52), high = 28 + 58 * lines.length;
    const x = 384 - wide / 2, y = 172 - high;
    c.fillStyle = '#fffdf6f2';
    c.beginPath();
    c.roundRect(x, y, wide, high, 26);
    c.moveTo(362, 170);
    c.lineTo(384, 198);
    c.lineTo(406, 170);
    c.fill();
    c.fillStyle = '#1b2a2c';
    lines.forEach((l, i) => c.fillText(l, 384, y + 58 + i * 58, 712));
  });
  const tag = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false, depthTest: false }));
  tag.center.set(0.5, 0);
  tag.renderOrder = 20;
  return tag;
}
function hush(o) {
  const { speech: tag } = o.userData;
  if (!tag) return;
  tag.material.map.dispose();
  tag.material.dispose();
  tag.removeFromParent();
  delete o.userData.speech;
}
function outfitKey(clothes) {
  if (!clothes) return '';
  const { top, bottom, backpack, shoes, swim, hidden = [] } = clothes;
  return ':' + top.style + top.color + bottom.style + bottom.color +
    (backpack ? backpack.style + backpack.color : '') + (shoes ? shoes.style + shoes.color : '') +
    (bathing(clothes) ? swim.style + swim.color : '') + hidden.join('-');
}
const hairKey = (look) => look ? ':' + look.style + look.color + (look.me ?? '') + (look.bust ?? '') : '';

// Draw the mirror with the city's renderer, then copy it before the normal
// frame. Only a change of angle or appearance needs another portrait.
function appearanceMirror(gpu) {
  const studio = new T.Scene(), lens = new T.PerspectiveCamera(31, 1, 0.05, 6);
  const key = new T.DirectionalLight(0xffecd3, 2.15);
  const rim = new T.DirectionalLight(0xc6eaff, 2.9);
  key.position.set(2, 3, -2);
  rim.position.set(-2, 1, 1);
  studio.add(new T.HemisphereLight(0xfffaff, 0xc2a89a, 1.69), key, rim);
  studio.background = canvas(512, 512, (ctx) => {
    const gradient = ctx.createRadialGradient(256, 196, 52, 256, 228, 350);
    gradient.addColorStop(0, '#abc8c5');
    gradient.addColorStop(1, '#304d58');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);
  });
  const viewport = new T.Vector4();
  let actor, previous, target, focus;
  return (preview, player) => {
    const full = ['clothingStore', 'outfits'].includes(preview?.place);
    // Swimwear goes without a backpack, so this page shows it with the clothes.
    const dressed = full && preview.focus === 'backpack' ? { swim: undefined } : null;
    const clothes = full ? { ...preview.draft, ...dressed } : preview?.clothes ?? player.clothes;
    const hair = full ? preview.hair ?? player.hair : preview?.draft;
    const fitting = full || preview?.focus === 'body';
    // The wardrobe shows the whole back, as in the street.
    const packed = preview?.place === 'outfits' && hasBoard(player) && !leftOff(clothes, 'board');
    const id = preview && preview.place + fitting + packed + hairKey(hair) + outfitKey(clothes) + peopleReady();
    if (actor && id !== previous) {
      disposeActor(actor);
      studio.remove(actor);
      actor = target = null;
    }
    if (!preview) return;
    const { mirror, angle } = preview;
    if (!actor) {
      actor = person(studio, 0, shirtColor(player), null, packed, false, fitting ? 'fitting' : 'unpacked', hair, fitting && !full ? { ...clothes, backpack: null } : clothes);
      previous = id;
    } else if (actor.rotation.y === angle && target === mirror && focus === preview.focus) return;
    focus = preview.focus;
    actor.rotation.y = angle;
    if (focus === 'backpack') {
      const z = 0.14 * sin(angle);
      lens.position.set(1.6, 1.29, z);
      lens.lookAt(0, 1.145, z);
    } else if (focus === 'shoes') {
      lens.position.set(1.31, 0.423, 0);
      lens.lookAt(0, 0.081, 0);
    } else if (fitting) {
      lens.position.set(3.88, 1.12, 0);
      lens.lookAt(0, 0.91, 0);
    } else {
      lens.position.set(0.96, 1.72, 0);
      lens.lookAt(0, 1.59, 0);
    }
    const source = gpu.domElement, size = Math.min(512, source.width, source.height);
    const side = size / gpu.getPixelRatio();
    gpu.getViewport(viewport);
    gpu.setViewport(0, 0, side, side);
    gpu.render(studio, lens);
    gpu.setViewport(viewport);
    target = mirror;
    const width = size * mirror.width / mirror.height;
    mirror.getContext('2d').drawImage(source, (size - width) / 2, source.height - size, width, size,
      0, 0, mirror.width, mirror.height);
  };
}

// The corners of the home or the room around the player, and how strong its lamps are
// on people. By day the sky does most of it, as it does on the walls.
const everywhere = [-1e5, floorY(0) - 9, -1e5, 1e5, floorY(0) + 200, 1e5];
function lampsAround(room, b, day) {
  const night = 1 - day;
  // A shop has a single lamp. In the others one follows the player already.
  if (room) return [everywhere, (room.home || room.work || ['resort', 'trailer'].includes(room.a.type) ? 0.3 : 0.45) * night];
  if (!b) return [];
  const [x, z] = b.villa ? (b.z > 4800 ? [7.5, 4.5] : [14, 10]) : [8.5, 7];
  return [[b.x - x, b.y - 0.3, b.z - z, b.x + x, b.y + 7.4, b.z + z], (b.villa ? 0.4 : 0.33) * night];
}
export function createView(canvasEl, chosen) {
  const settings = drawnSettings(chosen);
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
  sun.shadow.bias = -0.00018;
  scene.add(sun, sun.target, ambient);
  const sky = atmosphere(),
    streetLamps = localLights(scene),
    shaders = askFirst(gpu),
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
  const debris = breakage(), crews = upkeepView(), ladders = roofsView(scene);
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
        if (v.slider) {
          v.slider.parts.push({ mesh: o, index: i, original: v, travel: v.travel });
          o.userData.moves = true;
        }
        v.body?.push({ mesh: o, index: i, original: v });
        if (v.prop)
          debris.attach(
            parent,
            o,
            i,
            v,
            kind === 'flat' || m === white || (v.prop.kind === 'signal' && m.isMeshBasicMaterial && kind !== 'plate'),
          );
      });
      o.receiveShadow = true;
      o.castShadow = kind !== 'flat' && kind !== 'plate';
      if (
        kind === 'leaf' ||
        m === white ||
        facades.includes(m) ||
        m === concrete ||
        m === pavement
      )
        o.layers.enable(1);
      parent.add(o);
      if (kind === 'leaf') leaves.add(o), (o.userData.foliage = true);
    }
    batches.clear();
  }
  const asphalt = new T.MeshStandardMaterial({
    color: 0xf0f3f6,
    map: groundPhoto('asphalt/color', 1.7),
    roughness: 0.93,
  });
  const normal = groundPhoto('asphalt/normal', 1.7);
  // Aggregate bleached by years of sun, with separate scales for patches and fine grit.
  asphalt.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float grain = texture2D(map, vMapUv * 5.7).g;
      float patches = texture2D(map, vMapUv * .32).g;
      float base = dot(sampledDiffuseColor.rgb,vec3(.3,.55,.15));
      diffuseColor.rgb = diffuse * clamp(.196 + 1.45*(base-.084) + .8*(grain-.08) + .8*(patches-.08),.1,.35);
    `,
    );
  };
  asphalt.normalMap = normal;
  asphalt.normalScale.set(0.22, 0.22);
  wearAsphalt(asphalt, canvas);
  lend('asphalt/color', asphalt.map);
  lend('asphalt/normal', normal);

  const { tree, spray } = nursery(add, canvas);
  const { building, facades, pavement, concrete, entries, retail, skyline: towers } = district({
    add,
    canvas,
    cube,
    cylinder,
    spray,
  });
  for (const m of facades) reflections.bind(m, 'facade');
  reflections.bind(retail.glass.material, 'shop');
  const lawn = new T.MeshStandardMaterial({ map: groundPhoto('grass/color', 9) });
  const ground = cityGround(scene, lawn.map, groundPhoto('dirt/color', 1), entries, canvas, add);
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
    const cut = riverBed(x, z);
    x = terrainX(x, z);
    pos.setX(i, x);
    pos.setZ(i, z);
    snow[i] = snowCover(x, z);
    // Lower the bed one mountain row before each lip, so no terrain
    // triangle can cut through the foot of a waterfall.
    pos.setY(
      i,
      cut ? waterLevel(x, z + 25) - 4 : onOvalGround(x, z) ? -groundOffset(x, z) : sunk(x, z) ? -12 : groundLevel(x, z),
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
  openGround(earth, [...pits.map((p) => p.open), ...openings]);
  const terrain = mesh(scene, earth, ground.material, 0, 0, 0);
  terrain.castShadow = false;
  terrain.layers.enable(1);
  scene.add(lakeGround(ground.material));
  const slopes = mesh(scene, approachSlopes(), ground.material, 0, 0, 0);
  slopes.castShadow = false;
  slopes.layers.enable(1);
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
  for (const f of [...airfields, ...clubs.filter((c) => c.station), prison, ...accessRoads]) {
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
    // Asphalt across the gravel shoulder of the ring
    if (f.station) {
      const { a, dx, dz, len } = f.segments[0], edge = regional.width / 2;
      const mouth = [[edge - 2.6, 0.057], [edge + 0.9, 0.056], [edge + 2.6, 0.04], [edge + 5, 0.002]].map(([s, up]) => {
        const x = a.x + (dx * s) / len, z = a.z + (dz * s) / len;
        return { x, z, y: height(x, z) + up };
      });
      strip(ribbons, mouth, -7, 7, 0.012, asphalt);
    }
    // The paint ends where the avenue at the beach begins.
    const painted = line.filter((q) => q.z < 4809 && !(f.lake && dist(q, f.gate) < 9));
    strip(ribbons, painted, -0.095, 0.095, 0.042, 0xffc451);
    for (const side of [-1, 1]) strip(ribbons, painted, side * 6.45 - 0.09, side * 6.45 + 0.09, 0.04, 0xf9f6db);
  }
  // The drives of the resorts leave the avenue or the access road at an edge.
  for (const { drive, id } of resorts) {
    const inland = (q) => id === 'beach' ? { ...q, z: Math.min(q.z, 4815.5) } : { ...q };
    drive.road.slice(1).forEach((b, i) => {
      const a = inland(drive.road[i]), end = inland(b), n = Math.ceil(dist(a, end) / 4);
      const line = Array.from({ length: n + 1 }, (_, k) => {
        const x = mix(a.x, end.x, k / n), z = mix(a.z, end.z, k / n);
        return { x, z, y: height(x, z) };
      });
      strip(ribbons, line, -drive.half, drive.half, 0.014, asphalt);
      for (const s of [-1, 1]) strip(ribbons, line.slice(2, -2), s * 3.6 - 0.06, s * 3.6 + 0.06, 0.036, 0xf9f6db);
    });
  }
  lakePaving(ribbons, strip, asphalt);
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
  const drawVisit = visitView(scene, label, gpu, dome);
  const beachHouse = villaView(scene), grandHouse = manorView(scene);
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
  const ranges = clubView({ scene, add, flush, label, canvas, white, asphalt, cylinder, sphere, spray, names: strings });
  const facility = buildPrison(scene, label, strings);
  shopSigns.push(...ranges.signs, ...facility.signs);
  const carLots = carLotsView({ scene, add, flush, label, canvas, white, asphalt, cylinder, entries, names: strings });
  shopSigns.push(...carLots.signs);
  const gasStations = fuelView({ scene, add, flush, label, canvas, white, asphalt, cylinder, entries, names: strings });
  shopSigns.push(...gasStations.signs);
  const buildingParking = buildingParkingView({ scene, add, flush, canvas, white, entries, lamps: streetLamps });
  const homeSigns = estateSigns(scene), closedSigns = closingSignsView(scene);
  const estateOffice = agencyView({ scene, add, flush, canvas, cylinder, sphere, white, entries });
  const investments = bankView({ scene, add, flush, cylinder, sphere, entries });
  const lawOffice = lawyerView({ scene, add, flush, canvas, cylinder, sphere, entries });
  retail.finish(scene);
  towers.finish(scene);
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
  box(scene, new T.MeshStandardMaterial({ map: groundPhoto('woodFloor/color', 4) }), -128, 0, -26, 20, 0.1, 16);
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
  const plates = streetPlates({ add, canvas, shaft: cylinder, steel: 0x2b4049 });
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
    plates,
  });
  storefronts({ add, canvas, cylinder, sphere, pavement, concrete, glass: cafeGlass, white, pool, poolGeo });
  const barberFront = barberShop.z - barberShop.d / 2;
  shopSigns.push(strings.barber.map((name) =>
    label(scene, '✂   ' + name.toUpperCase() + '   ✂', barberShop.x, 5.4, barberFront - 2.54,
      10, 1.35, '#213038', '#fad391', PI),
  ));
  shopSigns.push(strings.clothingStore.map((name) =>
    label(scene, name.toUpperCase(), clothingShop.x, 5.4, clothingShop.z - clothingShop.d / 2 - 2.54,
      11, 1.35, '#153d40', '#ffe5af', PI),
  ));
  shopSigns.push(strings.agency.map((name) =>
    label(scene, name.toUpperCase(), agencyShop.x, 5.4, agencyShop.z - agencyShop.d / 2 - 2.54,
      8.4, 1.35, '#008f7d', '#ffffff', PI),
  ));
  shopSigns.push(strings.bankOffice.map((name) =>
    label(scene, name.toUpperCase(), bankShop.x, 5.4, bankShop.z + bankShop.d / 2 + 2.54,
      11, 1.35, '#17324a', '#ffd88a'),
  ));
  shopSigns.push(strings.lawyer.map((name) =>
    label(scene, name.toUpperCase(), lawShop.x, 5.4, lawShop.z + lawShop.d / 2 + 2.54,
      11, 1.35, '#4a1f2b', '#f3dfae'),
  ));
  const tailor = { ...clothingClerk, y: 0.02, v: 0, a: -PI / 2 };
  const mannequins = clothingDisplays.map(({ x, z }, i) => ({
    x, z, y: 0.27, v: 0, a: -PI / 2 + (i ? -0.4 : 0.4),
    top: i ? { style: 'jacket', color: fabrics.red } : { style: 'hoodie', color: fabrics.yellow },
    bottom: i ? { style: 'slacks', color: fabrics.black } : { style: 'cargo', color: fabrics.denim },
  }));
  const barber = { ...barberClerk, y: 0.02, v: 0, a: -PI / 2 };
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
  // The lookout tower on the eastern quay, with the shopping centre around its foot
  const lookoutTower = skyTowerView({ scene, add, flush, canvas, cylinder, sphere, white, entries });
  const barQuarter = barQuarterView({ scene, add, flush, canvas, cylinder, sphere, white, entries, pool, poolGeo });
  const drawSeafront = seafrontView({ scene, add, flush, label, canvas, white, asphalt, cylinder, breakable, place: streetDetail.place, lawn });
  const drawLake = lakeView({ scene, add, flush, label, canvas, white, cylinder, breakable, place: streetDetail.place, tree, spray, lawn });
  const drawPier = pierView({ scene, add, flush, label, canvas, white, cylinder });
  const localizeSigns = accessSigns({ breakable, add, canvas, cube, cylinder, white, plates });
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
          ground.garden(i, j, tree, spray, breakable);
          streetDetail(i, j);
          homes.detail(i, j);
          flush(obj);
          continue;
        }
        // The garden doors and lamps of the mansions at the lake
        if (mansions.some((h) => Math.floor(h.x / 100) === i && Math.floor(h.z / 100) === j)) homes.detail(i, j);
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
  // The city opens at once. Everybody changes to the detailed models when
  // the pack arrives, or keeps the simple ones if it can't be loaded.
  let recast = false;
  draw.people = loadPeople(settings.quality === 'low').then(() => (recast = true), (error) => console.warn(error));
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
  const headlights = vehicleHeadlights(scene);
  const quality = adaptiveQuality();
  // A short list around the player replaces a scan of the whole city
  // for each quarter metre of camera travel.
  let aircraft;
  let blockers = [],
    columns = [],
    centre = { x: Infinity, z: Infinity };
  const drawRings = waterRings(scene);
  const arsenal = weaponView(scene, reflections.bind);
  const gunners = new Map(), glass = carWindows();
  const hang = windowMotion(), hangTurn = new T.Quaternion(), upright = new T.Vector3(0, 1, 0);
  const tremors = { pistol: 0.6, revolver: 1.05, machineGun: 0.5, sniper: 1.4, launcher: 1.6 };
  let rattle = 0, rattled = -1;
  const crashes = crashView(scene, canvas), wreckPose = wreckPoses(), blazes = fires(scene, canvas);
  const bulk = (c) => ({ l: halfLength(c), w: 1.5 * halfWidth(c), h: isHeavy(c) ? 2.6 : ['bike', 'moto'].includes(c.type) ? 0.9 : 1.42 });
  const reticle = new T.Vector3(), sightAt = new T.Vector3(), shoulderAt = new T.Vector3();
  let clock = 0;
  let armOut = 0, armOf = '', aimed = 0, closing = 0, cramped = false, facing = 0, raised = 0, stoop = 0, beside = 0, chase = null, guard = null, angle = { of: '', turn: PI - 0.62 };
  const mirrors = [], express = company();
  // Many parked cars enter the detail radius within a single second at the
  // dealership. Stage their actual bodies once, behind the loading screen.
  // Each one goes to exactly one actor, so damage, plates and tuning stay local.
  const staged = new Map();
  let warmup;
  function bindFinish(o) {
    const finish = o.material?.userData?.cityFinish;
    if (finish) reflections.bind(o.material, finish);
  }
  // The kind of open house that is built around this place.
  draw.house = (q) => (beachHouse.near(q) ? 'beach' : grandHouse.near(q) ? 'villa' : undefined);
  draw.prepare = (w) => {
    if (settings.quality === 'low') return;
    const cars = new T.Group();
    warmup = [cars, grandHouse.prepare()];
    // Include a representative of each textured instance batch, even if
    // the first block with that facade detail is outside the initial view.
    const materials = new Set();
    for (const mesh of scene.children) {
      const m = mesh.material;
      if (!mesh.isInstancedMesh || !mesh.instanceColor || !m.isMeshStandardMaterial || !m.map || materials.has(m)) continue;
      materials.add(m);
      warmup.push(mesh);
    }
    for (const car of w.cars) {
      if (staged.size >= 26) break;
      if (car.ai || car.driver || car.mods || car.wreck || car.police || car.service != null ||
          isHeavy(car) || ['bike', 'moto'].includes(car.type) || dist(car, dealer) > 70) continue;
      const body = model(cars, car, false, false);
      body.traverse(bindFinish);
      staged.set(car.id, { body, type: bodyType(car), paint: paintOf(car), plate: numberPlate(car) });
    }
  };
  function draw(w, p, cam, t, delta, goal) {
    const { tutor } = cam;
    const language = ['en', 'pt-BR', 'ja'].indexOf(document.documentElement.lang);
    for (const signs of [...branchSigns, ...shopSigns])
      signs.forEach((sign, i) => (sign.visible = i === Math.max(0, language)));
    hospitalSigns.forEach((sign, i) => (sign.visible = i === Math.max(0, language)));
    stationSigns.forEach((sign, i) => (sign.visible = i === Math.max(0, language)));
    const exiting = leavingStation(w, p), held = inCustody(p);
    // A replay only knows the walk out of the police station.
    const left = exiting ? p.arrest.exitUntil - w.tick - (cam.fraction ?? 0) : 0, faced = cam.out?.front ?? Math.min(1, left / 43);
    if (!held) guard = null;
    const open = Object.values(w.players).some((v) => v.online && dist(v, policeStation) < 1.6);
    stationDoors.forEach((door, i) => {
      const target = policeStation.x + (i ? 1 : -1) * (open ? 1.57 : 0.55);
      door.position.x = mix(door.position.x, target, 1 - Math.exp(-delta * 10));
    });
    const { scale: res, ratio: sharpness, ultra, shadowSize, far: worldFar } = quality(settings, cam.fps, delta);
    const { photo } = cam;
    const room = !p.drone && visit(p.floor);
    const far = room ? (room.home || room.work || room.a.type === 'resort' ? 75 : 36) : worldFar;
    const flight = aboard(w, p);
    const c = occupiedCar(w, p);
    const W = canvasEl.clientWidth,
      H = canvasEl.clientHeight;
    if (!W || !H) return;
    shaders.asking = !!cam.arriving;
    // A saved picture is larger than the screen for a single frame.
    const ratio = photo?.pixels
      ? Math.max(sharpness, Math.min(photo.pixels, gpu.capabilities.maxTextureSize) / Math.max(W, H))
      : sharpness;
    // At the counter of a shop for used cars the player is on foot, and the car is outside.
    const shown = cam.shopPreview && (c ?? w.cars.find((o) => o.id === cam.shopPreview.id));
    const preview = shown?.id === cam.shopPreview?.id && cam.shopPreview;
    const parking = (preview || (c && cam.parking === c.id)) && parkingFrame(preview ? shown : c, W, H);
    if (preview) {
      // Fit the car and the light directly below its sills beside or above the controls.
      const span = preview.wrap
        ? Math.max(3.5 / preview.width, 6.6 / preview.height)
        : Math.max(4.3 / preview.width, 7.2 / preview.height);
      parking.fov = 2 * T.MathUtils.radToDeg(Math.atan((span * H) / (2 * parking.altitude)));
      camera.setViewOffset(W, H, (W - preview.width) / 2, (H - preview.height) / 2, W, H);
    } else if (camera.view?.enabled) camera.clearViewOffset();
    let near = 0.08;
    if (parking) {
      // Cut away tree canopies, roofs and elevated roads above the vehicle.
      near = parking.altitude - (c && isHeavy(c) ? 4.5 : 2.9);
    } else if (flight && !cam.first) near = 0.55;
    else if (p.drone) {
      // Preserve depth precision between the road and underlying bridge slab at altitude.
      const external = cam.flight && !cam.flight.first;
      near = clamp((p.drone.y - height(p.drone.x, p.drone.z)) * 0.012, 0.08, external ? 0.27 : 2);
    }
    if (photo?.eye.ready) near = clamp((photo.eye.y - height(photo.eye.x, photo.eye.z)) * 0.012, 0.08, 0.3);
    if (camera.far !== far || camera.near !== near) {
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
    // A coarser map needs a larger offset, or flat ground shades itself in arcs.
    sun.shadow.normalBias = 128 / shadowSize;
    if (sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.setScalar(shadowSize);
    }
    // While Noa guards the player she is made in advance, and seen once she leans out.
    const guarding = cam.guard && c && (cam.replay || !photo) && !c.wreck && tutor?.car === c.id;
    const covering = guarding && cam.cover;
    // Noa has the wheel. The player sits beside her, or is out of the window there.
    const riding = cam.ride && c && !p.drone && !c.wreck;
    const passengerAim = riding && cam.gunner && !photo;
    // At the wheel with an arm out of the window. A replay only knows the recorded one.
    const atWheel = !cam.ride && c && c.driver === p.id && !photo && !p.drone && !c.wreck && !c.sinking && !c.ramp;
    const wheelAim = atWheel && !cam.replay && cam.wheel;
    if (armOf !== (atWheel ? c.id : '')) (armOf = atWheel ? c.id : ''), (armOut = 0);
    const reaches = atWheel && (wheelAim || (p.window && w.tick - p.window.at < 12));
    armOut += (+!!reaches - armOut) * (1 - Math.exp(-delta * (reaches ? 14 : 8)));
    if (armOut < 0.004) armOut = 0;
    else if (armOut > 0.996) armOut = 1;
    const wheelItem = atWheel && (armOut || reaches) ? wheelGun(p) ?? 'pistol' : undefined;
    const gun = wheelAim ? wheelItem : passengerAim ? windowWeapon(p).item : !p.drone && !flight && !c && !preview && !p.fall && !p.hospitalUntil && !exiting && p.weapon;
    const scoped = gun === 'sniper' && cam.zoom;
    aimed += (+!!(gun && cam.zoom) - aimed) * (1 - Math.exp(-delta * 13));
    const followed = p.drone || flight || c || p;
    // The camera only comes to the shoulder to aim. The rest of the time a weapon
    // in the hand changes nothing about it.
    const poised = gun && !passengerAim && !wheelAim && (cam.zoom || !!trainingOf(w, p));
    closing += (+!!poised - closing) * (1 - Math.exp(-delta * 10));
    if (followed !== p || closing < 0.004) closing = 0;
    else if (closing > 0.996) closing = 1;
    // The moment at which the rides are seen. In a room the state arrives in
    // steps, so the clock runs on its own and only leans towards them.
    const moment = w.tick - 1 + (cam.fraction ?? 1), due = clock + delta * 30;
    clock = !cam.motion || cam.replay || Math.abs(moment - due) > 12 ? moment : due + (moment - due) * Math.min(1, delta * 2);
    const seatOn = (who) => {
      const ride = who.lot !== undefined && w.players[who.id] === who && funRide(w, who);
      return ride ? { ...who, ...seatPose(ride.kind, ride.seat, clock) } : null;
    };
    const fun = followed === p && seatOn(p), funKind = fun && funRide(w, p).kind;
    let q = fun ||
      (cam.motion && c && !p.drone
        ? cam.motion.pose(c, c.driver === p.id, cam.previous)
        : renderPose(followed, cam.previous, cam.fraction));
    // The tutor moves with the player between two steps of the simulation.
    const guidePose = tutor && (tutor.way === 'lift' ? { ...tutor, ...cabinMate(q) }
      : renderPose(tutor, tutor.fresh ? null : tutor.before, cam.fraction ?? 1));
    // With no room behind the player, third person gives way to first person.
    // The mouse turns the aim right away, ahead of the simulation. Out of the window
    // it stays on the target while the car turns.
    if (cam.lead && gun && !passengerAim && !wheelAim) q = { ...q, a: q.a + cam.lead };
    if ((passengerAim || wheelAim) && cam.steady !== undefined) cam.yaw = cam.steady - q.a;
    const wheelYaw = wheelItem && (wheelAim || !p.window ? cam.yaw : p.window.a - q.a), wheelPitch = wheelAim ? cam.pitch : p.window?.aim ?? 0;
    // Somebody on the other seat keeps the arm on its own side.
    const wheelSide = wheelItem && (c.passenger || tutor?.car === c.id ? ownSide(c) : wheelAim ? sideFor(c, wheelYaw) : p.window?.side ?? ownSide(c));
    const wheelSeat = wheelAim && wheelPose(q, wheelSide, wheelYaw, wheelPitch, gun);
    const windowSeat = passengerAim && windowPose(q, cam.yaw, cam.pitch, gun);
    const farSide = (riding || guarding) && passengerSide(c);
    const sillAt = farSide && { x: 0, y: windowPose(q, 0, 0).y + sightHeight - q.y, z: 0.86 * farSide };
    if (!riding && !covering) hang.stop();
    else if (cam.outside) hang.hold({ id: p.id, q, car: c, out: cam.outside.out, course: cam.outside.a - q.a, delta });
    else
      hang.step({ id: riding ? p.id : 'noa', q, car: c, aim: riding ? (cam.gunner ? cam.yaw : 0) : cam.cover.a - q.a, wanted: riding ? !!cam.gunner : cam.cover.out, delta });
    if (windowSeat && hang.out < 1) {
      const at = eyesAt(hang, sillAt), C = cos(q.a), S = sin(q.a);
      Object.assign(windowSeat, { x: q.x + at.x * C - at.z * S, z: q.z + at.x * S + at.z * C, y: q.y + at.y - sightHeight });
    }
    const shoulder = closing > 0 && !cam.first && !scoped && overShoulder(q);
    cramped = !!poised && !!shoulder && shoulder.back < (cramped ? 0.95 : 0.7);
    const sighted = gun && !photo && (passengerAim ? !cam.shoulder : wheelAim ? cam.first : cam.first || scoped || cramped);
    drawLifts(w, p, q, cam.motion);
    // Follow the travel direction as the rear swings out.
    const follow = q.axleMotion && !q.brakeSlide ? Math.min(1, Math.abs(q.v) / 12) : 1;
    // Dancing, celebrating and sitting are seen from the front.
    const act = followed === p && (gestureOf(w, p) || (kneeling(p) && { kind: 'aid' })), bench = act?.kind === 'bench', lying = bench && act.pose === 'sleep';
    facing += (+(!!act && act.kind !== 'wave' && !cam.cinema && !(bench && cam.first && !lying)) - facing) * (1 - Math.exp(-delta * 4));
    let dir = q.a + cam.yaw - (cam.first ? 0 : (q.slip || 0) * follow);
    const m = sky.uniforms;
    updateRelief(settings);
    const day = lightCycle(scene, sky, sun, ambient, q, w, t, settings, res);
    white.color.set(0xffebc1).multiplyScalar(1.03 + 8 * (1 - day));
    asphalt.roughness = settings.wet ? 0.93 - 0.72 * w.rain : 0.93;
    // Keep the same shader at sunset. With no direct light a cached map
    // costs no shadow pass, and the first lit frame refreshes it.
    gpu.shadowMap.enabled = settings.shadows;
    sun.shadow.autoUpdate = sun.intensity > 0 || !sun.shadow.map;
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
    drawVisit(room, cam.preview ?? w.decor, day, w, w.tick + (cam.fraction ?? 0), delta, q, p);
    // The beach house or the villa right there is hollow, see villa-view.js.
    const villa = room || !w.houseInteriors ? undefined : beachHouse.near(q);
    beachHouse.update(villa, w.houseDoors?.[villa?.lot], day, delta);
    const manor = room || !w.houseInteriors ? undefined : grandHouse.near(q);
    grandHouse.update(manor, w.houseDoors?.[manor?.lot], cam.preview ?? w.decor, day, delta);
    homes.open(manor);
    const lot = !room && houseAt(q.x, q.z, 4.4, 16), house = lot?.villa ? undefined : lot;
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
    // The lamps of a garage below ground burn all day.
    streetLamps.update(q, below(q.x, q.y + 1, q.z) ? 0 : day, res, settings, w.broken, house, indoors);
    lightRoom(...lampsAround(room, villa ?? manor ?? house, day));
    let used = new Set();
    // Somebody in or on a car moves with its body, which leans and dives.
    function aboardOf(g, body, course = 0) {
      const frame = body.userData.frame ?? body;
      frame.updateWorldMatrix(true, false);
      g.position.setFromMatrixPosition(frame.matrixWorld);
      frame.getWorldQuaternion(g.quaternion);
      if (course) g.quaternion.multiply(hangTurn.setFromAxisAngle(upright, -course));
    }
    const fallPose = (item) => {
      if (!item.fall) return 0;
      const age = w.tick - item.fall.tick;
      return smooth(age / 13) * (item.fall.fatal ? 1 : smooth((fallLasts(item.fall) - age) / 24));
    };
    const down = fallPose(p);
    // Who is being arrested, and how far it has got. A room does not send the
    // arrest of somebody else, but the officer knows.
    const taskOf = (who) => who.arrest?.stage ?? w.people.find((n) => n.escort === who.id)?.task;
    // Wounds, fright and handcuffs as the body shows them.
    function plightOf(who) {
      const player = w.players[who.id] === who, task = player ? taskOf(who) : who.escort && who.task;
      const age = w.tick - who.hitAt + (cam.fraction ?? 0);
      return {
        limp: hurt(who) && (!player || (who.damage > 0.45 && Math.abs(who.v || 0) < 3)) ? 1 : 0,
        duck: who.fear === 'duck',
        cover: who.fear === 'run' && who.id % 3 === 0 && !(who.damage > 0.2),
        cuffs: player && !!task && task !== 'hands',
        clasp: !player && task === 'cuff',
        lead: !player && (task === 'walk' || task === 'board'),
        jolt: age >= 0 && age < 13 ? Math.min(age / 3, (13 - age) / 10) : 0,
        from: (who.hitFrom ?? 0) - who.a,
        hands: player && (task === 'hands' || task === 'cuff'),
      };
    }
    // What the arms and legs of somebody do in a fight.
    function boutOf(who) {
      const f = stanceOf(w, who);
      if (!f && !who.brawl) return who.grip ? { ready: true, kind: '', side: 1 } : null;
      // An officer who has hold of somebody keeps the arms out.
      if (f?.holds) return { ready: true, kind: 'grab', age: blows.grab.at, at: blows.grab.at, lasts: blows.grab.lasts, side: 1 };
      const spec = f && blows[f.kind], age = spec ? w.tick - f.at + (cam.fraction ?? 0) : 0, on = spec && age >= 0 && age < spec.lasts;
      return { ready: !!(spec || f?.guard || who.brawl), guard: covered(w, who), kind: on ? f.kind : '', age, at: spec?.at, lasts: spec?.lasts, side: f?.side ?? 1 };
    }
    let playerActor, seat, driven, motorcycle;
    const faces = { own: [], mate: [] };
    // Residents glance at whoever walks by, and keep an eye on a weapon.
    function notice(w, npc, g, delta) {
      const now = w.tick / 30, s = (g.userData.glance ??= { until: 0, again: 0 });
      // Half of the tables at the bar talk instead of dancing.
      g.userData.habit =
        npc.phoning !== undefined ? { kind: 'call', stage: 'stay' } : npc.habit ?? (npc.route === 'bar' && npc.id & 2 ? { kind: 'chat', stage: 'stay', with: npc.id ^ 1 } : null);
      let near, reach = 6.5;
      for (const other of Object.values(w.players)) {
        const d = dist(other, npc);
        if (d > reach || !other.online || other.drone || other.fall || Math.abs(other.y - npc.y) > 2 || occupiedCar(w, other)) continue;
        near = other;
        reach = d;
      }
      let turn = 0;
      if (near && !npc.fall) {
        const side = Math.atan2(near.z - npc.z, near.x - npc.x) - npc.a, angle = Math.atan2(sin(side), cos(side));
        if (Math.abs(angle) < 1.9) {
          if (now > s.again || now < s.again - 30) {
            s.until = now + 2.2 + (npc.id % 5) * 0.5;
            s.again = s.until + 5 + (npc.id % 7);
          }
          if (now < s.until || near.weapon) turn = Math.max(-1.1, Math.min(1.1, -angle));
        }
      }
      g.userData.gaze = (g.userData.gaze ?? 0) + (turn - (g.userData.gaze ?? 0)) * (1 - Math.exp(-delta * 5));
    }
    function actor(entity, id, make) {
      // A replay already gives every position for this exact moment.
      const tracked = cam.motion && (cam.replay || entity.type || w.players[entity.id] === entity);
      const aloft = seatOn(entity);
      const item = entity === followed ? q : aloft ? aloft : entity === tutor ? guidePose : tracked ? cam.motion.pose(entity) : entity;
      if (dist(item, q) > (gun === 'sniper' ? 410 : (ultra ? 390 : 230) * res)) return;
      let g = actors.get(id);
      if (!g) {
        g = make();
        g.traverse(bindFinish);
        actors.set(id, g);
        g.userData.id = id;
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
      if (carBody && item.floor === 'G' && onTuningPad(item.x, item.z)) offset = padHeight - item.y;
      if (atDealer(item)) offset = item.exhibit ? 0.08 : 0.02;
      const tyres = g.userData.frame && wheelHeights(item);
      if (tyres) offset = item.floor !== 'G' ? 0.066 : (tyres[0] + tyres[1]) / 2 - 0.032;
      if (g.userData.pose && !entity.type) {
        if (elevated(item.floor)) offset = 0.07;
        // Up on something, or in the air. The offsets above belong to the street.
        const jump = airborne(w, entity), street = item.floor === 'G';
        const ground = street ? height(item.x, item.z) : elevated(item.floor) ? groundBelow(item) : jump?.base ?? item.y;
        if (w.jumps && entity.lot !== undefined && item.y > ground + (street ? 0 : 0.02)) offset = mix(offset, 0.004, Math.min(1, (item.y - ground) / 0.3));
        g.userData.leap = jump;
        const own = w.players[entity.id] === entity && street && item.y > height(item.x, item.z) + 0.1;
        const rung = (entity.climb ? entity.climb.over === undefined : own) && onRungs(item);
        g.userData.climb = rung ? { high: item.y - rung.foot, pipe: rung.kind === 'pipe', away: armLength } : null;
        // Somebody dead is gone after a while.
        if (item.fall?.gone !== undefined) offset -= 0.6 * smooth((w.tick - item.fall.gone + (cam.fraction ?? 0)) / fadeTicks);
        g.userData.lift = jump ? Math.max(0, item.y - (street || elevated(item.floor) ? support(w, item.x, item.z, item.y, ground) : ground)) : 0;
      }
      let target = new T.Vector3(item.x, item.y + offset, item.z);
      if (!tracked && !item.wreck && entity !== p && entity !== c && entity !== tutor && g.position.distanceTo(target) < 6) {
        g.position.lerp(target, 1 - Math.exp(-delta * 17));
        let turn = -item.a - g.rotation.y;
        g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-delta * 19));
      } else {
        g.position.copy(target);
        g.rotation.y = -item.a;
      }
      g.userData.aloft = !!aloft;
      if (aloft) {
        g.rotation.order = 'YZX';
        g.rotation.z = item.pitch;
        g.rotation.x = -item.roll;
      }
      if (snowGear(g.userData.skating) || (g.userData.skating && inPark(item.x, item.z) && item.y < height(item.x, item.z) + 0.1)) {
        const { x, z, a } = item;
        const dx = cos(a), dz = sin(a);
        const grade = (u, v) => (height(x + u, z + v) - height(x - u, z - v)) / 2;
        g.rotation.order = 'YZX';
        g.rotation.z = Math.atan(grade(dx, dz));
        g.rotation.x = -Math.atan(grade(-dz, dx) * cos(g.rotation.z));
      }
      if (entity.leaning) g.userData.leaning = entity.leaning;
      if (g.userData.armed)
        arsenal.carry(g, w, entity, {
          change: entity.reload,
          pitch: entity === p ? cam.pitch : entity.aim || 0,
          own: entity === p,
          // Residents and officers have no lot. Rooms tell the aim of the others only
          // while their weapon is up.
          aiming: entity.leaning ? entity.steady : entity.lot === undefined ? undefined
            : !!(entity.raised || (entity === p ? poised : !cam.replay && entity.aim !== undefined)),
          far: entity !== p && dist(item, camera.position) > 14,
          fraction: cam.fraction ?? 0,
          delta,
        });
      if (g.userData.pose) {
        let bend = fallPose(item);
        if (item.fall) {
          const turn = item.fall.a - item.a;
          g.rotation.y = -item.a - Math.atan2(sin(turn), cos(turn)) * bend;
        }
        if (item.officer) {
          // Thrown at somebody's legs, and then on one knee beside them.
          const age = w.tick - entity.lunge + (cam.fraction ?? 0);
          if (!item.fall && age >= 0 && age < 26) bend = 0.62 * smooth(age / 5) * smooth((26 - age) / 14);
          g.userData.toil = entity.task === 'floor' && !(item.v > 0.4) ? 'kneel' : '';
        }
        g.userData.bout = entity.type || entity.a === undefined ? null : boutOf(entity);
        const plight = (g.userData.plight = entity.type || entity.a === undefined ? null : plightOf(entity));
        g.userData.pose(
          liftRide(w, item) || aloft ? 0 : item.v,
          t,
          false,
          delta,
          w.rain,
          settings.animation,
          bend,
          (item.route === 'bar' && !item.serves) || item.toastUntil > w.tick ? item.barItem || 'drink' : null,
          item.lean,
          item.surrenderUntil > w.tick || !!plight?.hands,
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
          if (item.wreck && !item.wreck.shot && !item.wreck.q)
            rollover(g, item, w.tick - item.wreck.tick + (cam.fraction ?? 0));
          else {
            settleWheels(g, item, delta);
            g.rotation.x += trackRoll(item);
            if (g.userData.burnt) {
              // On its rims, and not quite level.
              g.position.y -= flat;
              g.userData.lift -= flat;
              g.rotation.x += g.userData.burnt.roll;
              g.rotation.z += g.userData.burnt.pitch;
            }
          }
          const kit = entity === c && preview && !preview.wrap ? preview.draft : entity.mods?.neon;
          const dark = !settings.parkedNeon && entity !== c && lightsOf(entity, p, tutor) === 'left';
          if (kit || g.userData.underglow) updateUnderglow(g, item, dark ? null : kit);
        } else {
          g.rotation.z += Math.atan2(tyres[1] - tyres[0], item.type === 'moto' ? 1.42 : 1.194);
          const moto = item.type === 'moto';
          if (item.wreck) g.userData.roll = null;
          const roll = (item.lean || 0) * (moto ? 0.88 : 0.28);
          g.userData.balance(moto && !item.wreck ? glide((g.userData.roll ??= {}), roll, delta, bikeLean) : roll, item.wheelLift || 0);
          if (moto) g.userData.wheels[1].rotation.y = -(item.steer || 0);
          for (let wheel of g.userData.wheels) wheel.rotation.z -= (item.v * delta) / 0.34;
        }
        if (item.wreck?.q)
          orient(g, item, tracked ? { ...item, q: item.wreck.q } : wreckPose(entity, w.tick, cam.fraction ?? 1), delta);
      }
      return g;
    }
    // The first visit shows both characters side by side.
    for (const [i, look] of [cam.appearancePreview, cam.appearancePreview?.second].entries()) {
      if (look) mirrors[i] ??= appearanceMirror(gpu);
      mirrors[i]?.(look, p);
    }
    drawSeafront(q, day, t);
    drawLake(q, day, t);
    drawPier(w, q, clock, day, t);
    const loading = renderCoast(w, t, actor, model, delta, p.rescue, q, villa);
    let vessel;
    for (const b of w.boats ?? []) {
      const local = b.id === p.boat && !p.drone;
      // The tutor of this screen takes the next seat.
      const crew = local && tutor?.way === 'boat' ? [...b.crew, tutor.id] : b.crew;
      const people = crew === b.crew ? w.players : { ...w.players, [tutor.id]: tutor };
      const key = `craft-${b.id}-${b.jet}-${crew.length}` + crew.map((id) => hairKey(people[id]?.hair) + outfitKey(people[id]?.clothes)).join('/');
      const g = actor(local ? p : b, key, () => watercraft(scene, { ...b, crew }, people));
      if (!g) continue;
      const index = local ? b.crew.indexOf(p.id) : -1;
      updateCraft(g, b, t, delta, day, cam.first ? index : -1);
      if (local) b.crew.concat(tutor?.id).forEach((id, i) => faces[id === p.id ? 'own' : id === tutor?.id ? 'mate' : '']?.push(g.userData.riders[i]?.userData.face));
      if (index >= 0) vessel = { jet: b.jet, rider: g.userData.riders[index] };
    }
    if (dealerOpen(w.hour) && dist(clerk, q) < 90)
      actor(clerk, 'aura-clerk', () => person(scene, 9, 0x287979));
    if (dist(tailor, q) < 70) {
      actor(tailor, 'tailor', () => person(scene, 2, 0x158e89, null, false, false, 'unpacked', { style: 'part' }));
      mannequins.forEach((look, i) => actor(look, 'mannequin-' + i, () =>
        person(scene, 0, look.top.color, null, false, false, 'fitting', { style: i ? 'quiff' : 'waves' }, look)));
    }
    if (dist(barber, q) < 70)
      actor(barber, 'barber', () => person(scene, 4, 0x8f3030, null, false, false, 'unpacked', { style: 'quiff' }));
    ranges.update(w, q, cam.fraction ?? 0, delta, (gun === 'sniper' ? 900 : 620) * res);
    carLots.update(w, q, delta, worldFar);
    gasStations.update(q, worldFar);
    buildingParking.update(q, 1 - day);
    estateOffice.update(w, q, worldFar);
    investments.update(w, q, worldFar);
    lawOffice.update(q, worldFar);
    barQuarter.update(q, worldFar);
    lookoutTower.update(w, p, q, w.tick + (cam.fraction ?? 0), delta, day, worldFar);
    closedSigns.update(w, q, worldFar);
    if (w.tick % 10 === 0 || !homeSigns.list.length) homeSigns.update(w, p);
    const teller = investments.clerk(w, q);
    if (teller) actor(teller, 'teller', () => person(scene, 3, 0x17324a, null, false, false, 'unpacked', { style: 'part' }));
    const counsel = lawOffice.clerk(q);
    if (counsel) actor(counsel, 'counsel', () => person(scene, 5, 0x2b2f3a, null, false, false, 'unpacked', { style: 'part' }));
    // Behind the workbench, and through the windows from the street
    if (dist(blackDen, q) < 60 && (visit(q.floor)?.a === blackDen || q.floor === 'G'))
      actor(smuggler(q.floor), 'smuggler', () => person(scene, 8, 0x3b4046, null, false, false, 'unpacked', { style: 'crop' }));
    const broker = estateOffice.clerk(w, q);
    if (broker) actor(broker, 'broker', () => person(scene, 6, 0x006056, null, false, false, 'unpacked', { style: 'part' }));
    for (const l of usedLots)
      if (dealerOpen(w.hour) && dist(l.clerk, q) < 90)
        actor({ ...l.clerk, y: l.y + 0.045, v: 0 }, 'seller-' + l.id, () => person(scene, l === usedLots[0] ? 7 : 3, l.color, null, false, false, 'unpacked'));
    for (const s of fuelStations)
      if (dist(s.clerk, q) < 90) actor({ ...s.clerk, y: s.y + 0.05, v: 0 }, 'pump-' + s.id, () => person(scene, 11 + (s.x & 7), 0x008f7d, null, false, false, 'unpacked', { style: s.x & 1 ? 'crop' : 'part' }));
    if (dist(q, prison) < 520) facility.update(w, delta);
    const club = clubNear(q, 60);
    if (club) actor({ ...club.clerk, v: 0 }, 'club-' + club.id, () => person(scene, club.host, club.shirt, null, false, false, 'unpacked'));
    if (q.x < -3800 && Math.abs(q.z) < 240)
      for (const car of displayCars) actor(car, car.id, () => model(scene, car, false, false));
    const transports = new Map();
    let parkedCar;
    const headlightsOn = (car) => {
      const who = lightsOf(car, p, tutor);
      return who === 'driven' || (who === 'left' && settings.parkedHeadlights);
    };
    for (let car of w.cars) {
      let two = ['bike', 'moto'].includes(car.type);
      const seated =
        car === c && !passengerAim && !parking && !car.sinking && !car.wreck && !car.ramp && cam.first && !two && !p.drone;
      // Eight additional display and street cars share the same city block.
      const detailRange = sportsPaints[car.type] ? (ultra ? 84 : 62) : (ultra ? 156 : 104);
      const hulk = !!car.wreck?.shot;
      const distant = car.type !== 'bike' && (!car.wreck || hulk) && car !== c && !(preview && car === shown) && dist(car, q) > detailRange * res;
      const badge = car.service != null ? serviceName(car.service) : car.police ? serviceName(2) : '';
      const nickname = cam.motion && !cam.replay && !distant && !two && car.driver ? w.players[car.driver]?.name : '';
      const shirt =
        two && (car.driver || car.ai) ? (car.ai ? 0xf47627 : shirtColor(w.players[car.driver])) : null;
      const alone = tutor?.soloDriver && tutor.car === car.id;
      const swapped = riding && car === c;
      const passengerView = seated && (swapped || car.passenger === p.id);
      const beside = tutor?.car === car.id && !distant ? tutor : null;
      const passengerShirt =
        !distant && car.passenger && !passengerView ? shirtColor(w.players[car.passenger]) : beside && !two ? shirtColor(beside) : null;
      const driverShirt =
        passengerView && (swapped ? beside : car.driver || car.ai)
          ? car.ai
            ? 0x344561
            : shirtColor(swapped ? beside : w.players[car.driver])
          : null;
      const riderHair = shirt && car.type === 'bike' && w.players[car.driver]?.hair;
      const occupant = (passengerShirt || driverShirt) && (swapped ? beside : w.players[passengerView ? car.driver : car.passenger] ?? beside);
      const clothes = (shirt && !car.ai ? w.players[car.driver] : occupant)?.clothes;
      // Preview changes appearance only. Keep the real car as the movement key.
      const wrap = preview && car === shown && preview.wrap;
      const look = wrap ? { ...car, bodyColor: wrap.bodyColor, mods: { ...car.mods, vinyl: wrap } } : car;
      const vinyl = look.mods?.vinyl;
      let g = actor(
        car,
        'vehicle:' +
          car.id +
          ':' +
          car.type +
          (hulk ? '-burnt' : '') +
          (isHeavy(car) && !car.driver && !car.ai && car.slain === undefined ? '-empty' : '') +
          (car.courier ? '-courier' : '') +
          (car.armored ? '-armored' + (car.armored.broken !== undefined ? 'open' : '') + (car.armored.taken ? 'bare' : '') : '') +
          (car.mods?.wing ? '-wing' : '') +
          (car.service === 0 && car.driver ? 'staffed' : '') +
          (vinyl?.pattern ? '-v' + vinyl.pattern + vinyl.ink + (wrap ? '-live' : vinyl.marks ?? '') : '') +
          (look.bodyColor ?? '') +
          (car.paint || '') +
          (car.plate || '') +
          ':' +
          (alone ? 'noa-alone' : swapped && !seated ? 'noa-driving' + outfitKey(p.clothes) + hairKey(p.hair) : passengerView ? 'passenger' + (car.fm || 0) : seated ? 'interior' + (car.fm || 0) : distant) +
          badge +
          (shirt || '') +
          ':' +
          (passengerShirt || driverShirt || '') +
          hairKey(riderHair || occupant?.hair) + outfitKey(clothes) +
          (beside && two ? beside.who + hairKey(beside.hair) + outfitKey(beside.clothes) : '') +
          ':' +
          (nickname || ''),
        () => {
          const ready = !distant && staged.get(car.id);
          let body;
          if (ready) {
            staged.delete(car.id);
            ready.body.removeFromParent();
            if (!seated && !nickname && !badge && !look.mods && !look.police && look.service == null &&
                ready.type === bodyType(look) && ready.paint === paintOf(look) && ready.plate === numberPlate(look)) {
              body = ready.body;
              scene.add(body);
            } else disposeActor(ready.body);
          }
          body ??= model(scene, look, distant, seated, badge, passengerView, nickname, shirt);
          if (car.mods && !distant) addTuning(body, car, box);
          // Whoever was in it is with the ambulance.
          if (hulk) return burn(body, car);
          if (car.prisoner && passengerShirt)
            frontOccupant(body, bodyType(car), passengerShirt, false, occupant?.hair, occupant?.clothes).position.x -= backSeat;
          else if (car.service !== 0 && !isHeavy(car) && (passengerShirt || driverShirt)) {
            const rider = frontOccupant(body, bodyType(car), passengerShirt || driverShirt, alone || swapped || passengerView, occupant?.hair, occupant?.clothes);
            if (beside) body.userData.mateFace = rider.userData.face;
            if (beside && !swapped) body.userData.companion = rider;
            // The player on the other seat, until they lean out.
            if (swapped && !seated) body.userData.companion = frontOccupant(body, bodyType(car), shirtColor(p), false, p.hair, p.clothes);
          }
          if (shirt && !distant) {
            const rider = person(body.userData.frame, 2, shirt, null, false, false,
              car.type === 'moto' ? 'helmet' : '', riderHair, clothes);
            rider.userData.pose(0, 0, true);
            body.userData.rider = rider;
            if (beside) {
              const pillion = person(body.userData.frame, 3, shirtColor(beside), null, false, false, 'helmet', beside.hair, beside.clothes);
              pillion.userData.pose(0, 0, true);
              pillion.position.x -= 0.44;
              pillion.position.y += 0.07;
              body.userData.pillion = pillion;
              body.userData.mateFace = pillion.userData.face;
            }
          }
          return body;
        },
      );
      g?.userData.flash?.(car.police && !chasing(car) ? undefined : (w.tick + (car.slot || 0) * 4) % 18 < 9);
      g?.userData.updateBus?.(car, w.tick, delta);
      if (g?.userData.doors && car.service === 0) {
        // Rooms hide from the others whose loan a car is, but not their shift.
        const j = Object.values(w.players).find((o) => o.activity?.role === 0 && o.activity.car === car.id)?.activity;
        stretcher(g, { ...car, site: j?.patient, patient: j?.patient, call: j?.call }, j?.load ? boarding(j, w.tick) : null, t, delta);
      }
      if (wrap?.marks) g?.userData.sign?.(wrap.marks);
      g?.userData.deform?.(car.dents);
      // The window goes down for whoever leans out of it or has an arm outside.
      if (g && !distant && !car.wreck) {
        const out = { [-1]: gunners.get(car.id)?.out ?? 0, 1: 0 };
        if (car === c && (covering || riding)) out[farSide] = hang.out;
        if (wheelItem && car === c) out[wheelSide] = Math.max(out[wheelSide], armOut / 3);
        glass.update(g, car, bodyType(car), out, delta);
      }
      g?.userData.spoiler?.(car.v, delta);
      if (g?.userData.contactShadow) g.userData.contactShadow.visible = !car.sinking && (!car.wreck || hulk);
      if (g?.userData.bulbs) {
        const lightsOn = headlightsOn(car) && (day < 0.84 || w.rain > 0.15 || hills(car.x, car.z));
        g.userData.bulbs.material = lightsOn ? runningLights : parkingLights;
        g.userData.popUp?.(lightsOn, delta);
      }
      if (g?.userData.brake)
        g.userData.brake.visible = !!car.braking || (!!car.breakdown && !car.carrier && w.tick % 24 < 12);
      if (g?.userData.redress) {
        const player = w.players[car.driver];
        g.userData.patrol = !!car.police;
        g.userData.redress(player ? hairKey(player.hair) + outfitKey(player.clothes) : 'resident', player);
      }
      if (g?.userData.driver)
        g.userData.driver.visible = !swapped && !(wheelItem && car === c) && (!seated || (passengerView && (car.service === 0 || isTruck(car)))) && !!(car.driver || car.slain !== undefined || (car.police ? car.cops > 0 : (car.ai || car.moved?.back.ai) && !car.out));
      const victim = g?.userData.pilot ?? g?.userData.driver;
      if (victim) slump(victim, car.slain === undefined ? 0 : smooth((w.tick - car.slain + (cam.fraction ?? 0)) / 11));
      if (g?.userData.companion) g.userData.companion.visible = !(car === c && (covering || riding) && hang.out > 0);
      if (car === c && !p.drone) driven = g;
      // The beams stay with the car that the player has just left.
      if (!c && car.id === p.drove && g?.visible && car.type !== 'bike' && lightsOf(car, p, tutor) === 'left' && headlightsOn(car)) parkedCar = { g, car };
      if (g && tutor?.car === car.id) faces.mate.push(g.userData.mateFace);
      if (g && car === c) faces.own.push((riding ? g.userData.companion : g.userData.rider ?? g.userData.driver)?.userData.face);
      if (g && car.gunner) g.userData.carId = car.id;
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
    if (!room) ladders.update(q);
    crews(w, { scene, actor, q, delta, fraction: cam.fraction, loads: transports, near: (ultra ? 156 : 104) * res });
    const lead = c ?? parkedCar?.car;
    const beamsOn = lead && (day < 0.86 || w.rain > 0.2 || hills(lead.x, lead.z));
    // Whoever leans out of the window sits on the sill with the legs inside. The
    // usual weapon rig brings the hands, the recoil and the flash.
    // Those who lean out on the right are the same figure seen in a mirror.
    if (driven && (guarding || (riding && !(passengerAim && sighted)))) {
      const weapon = riding ? windowWeapon(p).item : 'pistol';
      const rider = {
        id: riding ? p.id : 'noa-cover', x: q.x, y: q.y, z: q.z, a: q.a, floor: q.floor, v: 0, weapon,
        aim: cam.outside ? cam.outside.aim : riding ? cam.pitch : cam.cover?.aim ?? 0,
        reload: riding ? p.reload : cam.cover?.reload,
        steady: hang.out > 0.7,
        leaning: { through: hang.through, up: hang.up, course: -farSide * hang.course, eye: sillAt, floor: q.type === 'willys' ? 0.62 : 0.27, feel: farSide > 0 ? { ...hang.feel, side: -hang.feel.side } : hang.feel },
      };
      const g = actor(rider, riding ? `gunner:${weapon}:${outfitKey(p.clothes)}${hairKey(p.hair)}` : 'noa-cover' + outfitKey(tutor.clothes) + hairKey(tutor.hair), () => {
        const o = riding
          ? person(scene, 1, shirtColor(p), '', false, false, '', p.hair, p.clothes, weapon)
          : person(scene, 3, shirtColor(tutor), '', false, false, '', tutor.hair, tutor.clothes, 'pistol');
        o.userData.armed = weapon;
        return o;
      });
      if (g) {
        (riding ? faces.own : faces.mate).push(g.userData.face);
        aboardOf(g, driven, hang.course);
        g.scale.z = -farSide;
        g.visible &&= hang.out > 0 && !seat;
      }
    }
    // The driver with the arm out of the window, in place of the still figure.
    if (driven && atWheel && p.owned.length && !(cam.first && !cam.replay)) {
      const weapon = wheelItem ?? wheelGun(p), key = weapon && `wheel:${weapon}:${outfitKey(p.clothes)}${hairKey(p.hair)}`;
      if (wheelItem) {
        const plan = seatPlan(bodyType(c), true);
        const rider = {
          id: p.id, x: q.x, y: q.y, z: q.z, a: q.a, floor: q.floor, v: 0, weapon, aim: wheelPitch, reload: p.reload, steady: true,
          leaning: {
            ...plan, eyes: [plan.base.x + plan.eyes[0], plan.base.y + plan.eyes[1], plan.eyes[2]],
            hands: plan.hands.map(([x, y, z]) => [plan.base.x + x, plan.base.y + y, z]),
            out: armOut, yaw: Math.atan2(sin(wheelYaw), cos(wheelYaw)), pitch: wheelPitch, side: wheelSide, own: ownSide(c), sill: sillOf(c),
          },
        };
        const g = actor(rider, key, () => {
          const o = person(scene, 1, shirtColor(p), '', false, false, '', p.hair, p.clothes, weapon);
          o.userData.armed = weapon;
          return o;
        });
        if (g) aboardOf(g, driven);
      } else if (key && actors.has(key)) {
        // Ready for the next time.
        used.add(key);
        actors.get(key).visible = false;
      }
    }
    // An officer leans out of the patrol car to shoot back.
    for (const unit of w.cars) {
      const { gunner } = unit;
      if (!(gunner && w.tick - gunner.at < 20) && !gunners.has(unit.id)) continue;
      const body = unit.police && !unit.wreck && dist(unit, q) < 130 * res && [...actors.values()].find((o) => o.userData.carId === unit.id && o.visible);
      if (!body) {
        gunners.delete(unit.id);
        continue;
      }
      if (!gunners.has(unit.id)) gunners.set(unit.id, windowMotion());
      const move = gunners.get(unit.id), pose = { ...unit, x: body.position.x, z: body.position.z, a: -body.rotation.y };
      const wanted = !!gunner && w.tick - gunner.at < 20 && unit.slain === undefined;
      const eye = { x: 0, y: windowPose(unit, 0, 0).y + sightHeight - unit.y, z: -0.86 };
      move.step({ id: 'officer', q: pose, car: unit, aim: gunner ? gunner.a - pose.a : 0, wanted, delta });
      if (!move.out) {
        gunners.delete(unit.id);
        continue;
      }
      const g = actor(
        { id: unit.id, x: unit.x, y: unit.y, z: unit.z, a: unit.a, floor: unit.floor, v: 0, weapon: 'pistol', aim: 0, steady: move.out > 0.7,
          leaning: { through: move.through, up: move.up, course: move.course, eye, floor: 0.27, feel: move.feel } },
        'gunner:' + unit.id, () => {
          const o = person(scene, 5 + (unit.slot ?? 0) * 3, 0x153459, '', false, true, '', undefined, undefined, 'pistol');
          o.userData.armed = 'pistol';
          return o;
        });
      if (g) aboardOf(g, body, move.course);
    }
    headlights(driven ?? parkedCar?.g, lead, beamsOn ? (atDealer(lead) ? 24 : 970) : 0);
    skids(q, driven, t);
    crashes.update(w, q, delta, settings.quality === 'low', paintOf);
    blazes.update(w, q, delta, settings.quality === 'low', bulk);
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
    // The colour that the owner of this home has chosen for the beds
    const duvet = w.decor && isIndoors(p) ? w.decor[interiorKey(p)]?.duvet : undefined;
    if (w.skating && !p.homeBoardTaken && house?.lot === p.lot) showBoard(homeBoard(p));
    for (let npc of w.people) {
      if (dist(npc, q) >= (gun === 'sniper' ? 410 : (ultra ? 188 : 130) * res)) continue;
      // Those in a resort are on the same floor, or not seen at all.
      // The mansions and the beach houses are on the map, and one sees through their windows.
      if (npc.inn && !npc.floor.startsWith('H') && !(room && together(room, visit(npc.floor)))) continue;
      const gear = npc.board && !npc.fall && !(npc.surrenderUntil > w.tick) ? 'skate' : '';
      // Officers draw their weapon in front of an armed suspect.
      const weapon = (!npc.fall && npc.weapon) || '', sits = !npc.fall && npc.sits;
      const pose = sits ? sits.pose ?? (sits.lean ? 'recline' : 'bench') : npc.inn && !npc.fall ? 'unpacked' : '', key = 'n' + npc.id + gear + weapon + pose;
      const known = actors.get(key);
      if (known) notice(w, npc, known, delta);
      const g = actor(npc, key, () => {
        const uniform = npc.officer ? 0x153459 : npc.contract ? 0xd8242e : npc.shirt ?? null;
        const o = npc.prisonRole ? prisonPerson(scene, npc, pose, weapon || undefined)
          : person(scene, npc.cast ?? npc.id, uniform, gear, false, npc.officer, pose, undefined, undefined, weapon || undefined);
        if (weapon) o.userData.armed = weapon;
        return o;
      });
      if (!g || (!npc.inn && !npc.prisonRole)) continue;
      settleOn(g, sits, npc);
      coverUp(g, sits, duvet);
      const words = !photo && !npc.fall && npc.says && w.tick - npc.says.at < speaking && npc.says.line, language = document.documentElement.lang.slice(0, 2);
      if (g.userData.speech?.name !== (words ? words + language : undefined)) {
        hush(g);
        if (words) {
          g.add((g.userData.speech = speech((strings[words] ?? [words])[Math.max(0, ['en', 'pt', 'ja'].indexOf(language))])));
          g.userData.speech.name = words + language;
        }
      }
      if (!words) continue;
      // As large on the screen when they are a few metres away
      const size = clamp(camera.position.distanceTo(g.position) / 3.6, 0.7, 2.6) / (g.scale.y || 1);
      g.userData.speech.scale.set(1.92 * size, 0.5 * size, 1);
      g.userData.speech.position.y = (!sits ? 1.94 : sits.pose === 'sleep' ? sits.seat + 0.62 : sits.seat + 1.08) / (g.scale.y || 1);
    }
    let ownSeat = null;
    for (let other of Object.values(w.players))
      if (
        !other.boat &&
        !other.rescue &&
        other.online &&
        (!room || together(room, visit(other.floor))) &&
        !occupiedCar(w, other) &&
        !aboard(w, other)
      ) {
        const gear = other.fall ? '' : equipment(w, other);
        const act = funRide(w, other) ? { kind: 'bench', at: 0, seat: 0.5 } : gestureOf(w, other), bench = act?.kind === 'bench';
        const homePose = bench ? act.pose ?? (act.lean ? 'recline' : 'bench') : kneeling(other) ? 'aid' : other.rest?.kind || (other.packOff ? 'unpacked' : '');
        const packed = (!homePose || homePose === 'bench' || homePose === 'aid') && gear !== 'skate' && hasBoard(other) && !leftOff(other.clothes, 'board');
        const look = outfitKey(other.clothes) || shirtColor(other);
        const waving = act?.kind === 'wave' ? 'wave' : '';
        const age = act ? (w.tick - act.at + (cam.fraction ?? 0)) / 30 : 0;
        const armed =
          other === p ? gun : !other.fall && !other.drone && !other.hospitalUntil && !snowGear(gear) && (!homePose || homePose === 'unpacked') && other.weapon;
        let g = actor(other, 'p' + other.id + look + gear + packed + homePose + hairKey(other.hair) + (armed || waving), () => {
          const o = person(scene, other.lot + 1, shirtColor(other), gear, packed, false, homePose, other.hair, other.clothes, armed || waving);
          o.userData.armed = armed;
          return o;
        });
        if (g) {
          const own = other.rest && houseAt(other.x, other.z);
          const on = own ? other.rest.kind === 'sit' ? sofaAt(own, other) : { ...bedOf(own, other), covered: other.rest.covered } : act;
          settleOn(g, on, act?.kind === 'bench' && !act.at ? null : other, tutor, other === p ? tutor?.sits : null);
          coverUp(g, bench || own ? on : null, duvet);
          if (other === p) ownSeat = on;
          g.userData.piano = act?.piano && { playing: other === p && !!cam.pianist };
          g.userData.act = age < gestures[act?.kind]?.lasts - 0.4 ? { kind: act.kind, age } : null;
        }
        if (g && other !== p && !g.userData.tag) {
          g.add((g.userData.tag = nameTag(other.name)));
        }
        if (g?.userData.tag) g.userData.tag.visible = !photo && !cam.replay;
        if (other === p) playerActor = g;
        if (other === p) faces.own.push(g?.userData.face);
      }
    if (tutor && ['foot', 'lift'].includes(tutor.way)) {
      const { gear, act, sits } = tutor, waving = tutor.weapon || (act?.kind === 'wave' ? 'wave' : ''), name = nameOf(tutor.who);
      // Beside the player on a sofa, a bed or a lounger.
      const pose = sits ? sits.pose ?? (sits.lean ? 'recline' : 'bench') : '';
      const age = act ? (w.tick - act.at + (cam.fraction ?? 0)) / 30 : 0;
      const packed = (!pose || pose === 'bench') && gear !== 'skate' && hasBoard(p) && !leftOff(tutor.clothes, 'board');
      const g = actor(tutor, 'tutor' + name + gear + packed + waving + pose + hairKey(tutor.hair) + outfitKey(tutor.clothes), () => {
        const o = person(scene, 3, shirtColor(tutor), gear, packed, false, pose, tutor.hair, tutor.clothes, waving);
        o.userData.gaze = 0;
        return o;
      });
      if (g) {
        g.userData.act = act && age < gestures[act.kind].lasts - 0.4 ? { kind: act.kind, age } : null;
        const turn = Math.atan2(q.z - tutor.z, q.x - tutor.x) - tutor.a, angle = Math.atan2(sin(turn), cos(turn));
        const look = Math.abs(angle) < 2 && !act && !(pose && pose !== 'bench') ? Math.max(-1, Math.min(1, -angle)) * (tutor.v > 0.4 ? 0.45 : 1) : 0;
        g.userData.gaze += (look - g.userData.gaze) * (1 - Math.exp(-delta * 4));
        settleOn(g, sits, tutor, p, ownSeat);
        coverUp(g, sits, duvet);
        g.userData.mate = true;
        faces.mate.push(g.userData.face);
      }
    }
    express({ w, p, tutor, mouth: cam.replay ? null : cam.mouth, delta, photo: !!photo, drives: riding || !!tutor?.soloDriver, shoots: !!(cam.gunner || poised), covers: !!cam.cover?.out }, faces);
    for (let [k, o] of actors)
      if (!used.has(k) || (recast && (o.userData.truck || o.getObjectByName('pedestrian')))) {
        if (o.userData.tag) {
          o.userData.tag.material.map.dispose();
          o.userData.tag.material.dispose();
        }
        hush(o);
        o.userData.cockpit?.dispose?.();
        // The shape of a weapon is shared by everyone who holds one.
        o.userData.hold?.object.removeFromParent();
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
    recast = false;
    drawRings([...(cam.first ? [] : [followed === p ? { ...p, x: q.x, y: q.y, z: q.z } : p]), ...Object.values(w.players).filter((o) => o !== p && o.online)], t, day);
    if (playerActor)
      playerActor.visible = !sighted && (!!p.drone || !!p.rest || (!!act && (!bench || lying)) || !cam.first || !!p.fall || exiting || held);
    doors.forEach((o, i) => (o.position.x = -128 + (i ? 1 : -1) * (w.doors ? 2.96 : 1)));
    localizeSigns();
    homes.update(day, w.houseDoors, delta);
    for (let f of facades) f.emissiveIntensity = 0.018 + 1.85 * (1 - day);
    retail.update(gpu, q, day, res, settings.quality === 'low', !!room);
    towers.update(q, day, res, settings.quality === 'low', !!room);
    for (let o of leaves) o.material.emissiveIntensity = 0.072 + 0.69 * day;
    for (let o of leaves) o.position.x = settings.wind ? 0.075 * sin(t * 1.7) : 0;
    if (goal && (!flight || dist(goal, q) > 6.5) && (goal.place !== 'aid' || dist(goal, q) > 9)) {
      marker.visible = true;
      marker.position.set(goal.x, height(goal.x, goal.z), goal.z);
      cone.position.y =
        (goal.place === 'stand' || goal.task === 'collectTruck' ? 4.25 : 2.45) + 0.21 * sin(t * 3);
      cone.rotation.y = t;
    } else marker.visible = false;
    const inCabin = seat || ((vessel || flight?.type === 'plane') && cam.first);
    const wideness = inCabin ? seat?.fov ?? 71 : 63;
    let fov = wideness;
    if (parking) fov = parking.fov;
    // On a long lane of a shooting club, the scope comes closer to the target.
    else if (scoped) fov = Math.min(15, Math.max(6, 1100 / (laneAt(q)?.lane.at ?? 1)));
    else if (armOut && atWheel) fov = mix(wideness, inCabin ? 60 : 54, smooth(armOut));
    else if (gun) fov = mix(63, sighted ? 41 : 45, aimed > 0.995 ? 1 : aimed < 0.005 ? 0 : aimed);
    if (photo) fov = photo.eye.fov;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (aircraft) aircraft.body.visible = false;
    drawAircraft(w, flight, q, camera, cam, delta, p.id);
    guides(q, !preview && parking);
    function surround(q) {
      const span = photo?.span ?? 30;
      if (dist(centre, q) <= 15 && centre.span === span) return;
      centre = { x: q.x, z: q.z, span };
      columns = piers.filter((column) => dist(q, column) < span);
      blockers = buildings
        .concat(
          deltaShop,
          dist(q, prison) < 125 ? prisonWalls : [],
          airfields.map((f) => f.terminal),
          islandField.kiosk,
          liftSolids,
          grandstand,
          shops.map((b) => ({ ...b, y: height(b.x, b.z) })),
          branches.map((b) => b.kiosk),
          clubNear(q, 60) ? clubWalls(clubNear(q, 60)).filter((b) => b.h > 2) : [],
          resortNear(q, 60)?.blocks ?? [],
          garageBy(q.x, q.z, 11)?.walls ?? [],
          pits.filter((p) => dist(p.site, q) < 70).flatMap((p) => [...p.walls, ...p.rails]),
          usedLots.filter((l) => dist(l, q) < 60).flatMap((l) => usedWalls(l).filter((b) => b.h)),
        )
        .filter((b) => Math.abs(b.x - q.x) < b.w / 2 + span && Math.abs(b.z - q.z) < b.d / 2 + span);
    }
    // Behind the right shoulder of an armed player, looking along the line of
    // fire and as far back as the walls and the ground allow.
    function overShoulder(q) {
      surround(q);
      const c = cos(q.a), s = sin(q.a), flat = cos(cam.pitch), rise = sin(cam.pitch);
      const reach = mix(inside(p) ? 1.6 : 1.95, 1.2, aimed);
      const wide = mix(0.6, 0.44, aimed) * Math.min(1, 0.45 + 0.55 * camera.aspect);
      let side = 0, back = 0;
      const at = (across, r) => ({ x: q.x - s * across - c * flat * r, y: q.y + 1.76 - rise * r, z: q.z + c * across - s * flat * r });
      const free = ({ x, y, z }) => y > height(x, z) + 0.2 && !hides(x, y, z);
      while (side < wide && free(at(side + 0.25, 0))) side += 0.05;
      side = Math.min(side, wide);
      while (back < reach && free(at(side, back + 0.2))) back += 0.1;
      back = Math.min(back, reach);
      return { ...at(side, back), back };
    }
    // Whoever sits or lies down is seen from the front, or from the first other
    // side without a wall, a closet or a counter in the way.
    function seatedFrom(act, q) {
      const of = act.at + ':' + act.x;
      if (angle.of === of) return;
      surround(q);
      const front = PI - 0.62, high = q.y + (room ? 2.14 : act.seat + 1.3);
      const free = (turn) => {
        let r = 0.5;
        for (; r < 2.7; r += 0.2) {
          const x = q.x - cos(q.a + turn) * r, z = q.z - sin(q.a + turn) * r;
          if (hides(x, high, z) || (!room && shotBlocked(w, { x, y: act.seat + q.y + 0.1, z }))) break;
        }
        return r;
      };
      let most = 0;
      for (const turn of [front, -front, 1.95, -1.95, 1.3, -1.3, 0.7, -0.7]) {
        const r = free(turn);
        if (r > most + 0.1) (most = r), (angle = { of, turn });
      }
    }
    function homeHides(b, x, y, z) {
      return b && houseCameraBlocked(b, x, y, z, w.houseDoors?.[b.lot]);
    }
    // Whether a wall would come between the camera and the player.
    function hides(x, y, z) {
      if (room) return visitCameraBlocked(room, x, y, z, w.roomDoors);
      const cellar = pitAt(x, z) && below(x, y, z);
      if (cellar && (y > cellar.floor + headroom - 0.15 || y < cellar.floor + 0.2)) return true;
      return (
        barHides(x, y, z) ||
        (y < 4.9 &&
          ((z > 20 && z < 47) || (z > -34 && z < -20)) &&
          shopWalls.some(
            (wall) => Math.abs(x - wall.x) < wall.w / 2 + 0.17 && Math.abs(z - wall.z) < wall.d / 2 + 0.17,
          )) ||
        (x > 4160 && y < prison.y + 2.55 && prisonDoorBlocks(w, x, z, 0.12, false)) ||
        prisonRoof(x, y, z, 0.15) ||
        towerHides(x, y, z) ||
        blockers.some(
          (b) =>
            b !== cellar?.b &&
            Math.abs(b.x - x) < b.w / 2 + 0.15 &&
            Math.abs(b.z - z) < b.d / 2 + (b.style === 'house' ? 1.95 : 0.15) &&
            !b.manor &&
            y > b.y - 0.2 &&
            within(b, x, y, z, 0.15) &&
            (b.style !== 'house' || houseCameraBlocked(b, x, y, z, w.houseDoors?.[b.lot])),
        ) ||
        homeHides(villaAt(x, z, 0.6, 0.9) ?? manorAt(x, z, 0.6, 2.6), x, y, z) ||
        (y > height(x, z) + 2.4 && roofStops(x, y, z, 0.15)) ||
        columns.some((column) => y < column.y && (x - column.x) ** 2 + (z - column.z) ** 2 < 3.1) ||
        (hills(x, z) && Math.abs(z) > tunnel.inside - 0.2) ||
        inside({ x, y, z }) !== inside(p)
      );
    }
    if (parking) {
      // Use the same interpolated pose as the body, with its nose pointing up the screen.
      const over = preview && !c ? shown : q;
      camera.position.set(over.x, over.y + parking.altitude, over.z);
      camera.rotation.set(-PI / 2, -over.a - PI / 2, 0, 'YXZ');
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
    } else if (cam.previewSlot && manor) {
      const [x, y, z, u, v, f] = previewFrom[cam.previewSlot], from = place(manor, x, z), to = place(manor, u, f);
      camera.position.set(from.x, manor.y + y, from.z);
      camera.lookAt(to.x, manor.y + v, to.z);
    } else if (cam.previewSlot && room) {
      const { a, width, depth } = room;
      const item = room.items.find(
        (o) => !o.other && { duvet: ['bed', 'kingbed', 'singlebed'], couch: ['sofa', 'sofa3'], oak: ['table', 'coffee'], artwork: ['painting'], wallUnit: ['hanging'] }[cam.previewSlot]?.includes(o.kind) && (!room.home || o.unit !== undefined),
      );
      const x = item?.x ?? width / 2 - 0.22,
        z = item?.z ?? -depth * 0.36;
      // In a home from the front of the piece, as far away as the walls allow
      let angle = Math.atan2(-depth / 2 - z, -x), far = 3.32;
      const y = floorY(room.level), up = (room.home || room.work) && !item?.h ? 1.75 : 2.17;
      if (room.home && item) {
        const front = Math.atan2(item.fz, item.fx);
        far = 0;
        for (const turn of item.h ? [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 3.14] : [0, 0.4, -0.4]) {
          const s = Math.sin(front + turn), c = Math.cos(front + turn);
          let d = 0.5;
          while (d < 3.3 && !visitCameraBlocked(room, a.cx + (x + d * c) * a.nz + (z + d * s) * a.nx, y + up, a.cz + (z + d * s) * a.nz - (x + d * c) * a.nx, w.roomDoors)) d += 0.1;
          if (d - 0.15 > far + 0.3) (far = d - 0.15), (angle = front + turn);
        }
      }
      const u = x + far * Math.cos(angle),
        v = z + far * Math.sin(angle);
      camera.position.set(a.cx + u * a.nz + v * a.nx, y + up, a.cz + v * a.nz - u * a.nx);
      camera.lookAt(a.cx + x * a.nz + z * a.nx, y + (item && item.h ? 1 : 1.85), a.cz + z * a.nz - x * a.nx);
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
    } else if (wheelSeat && sighted && seat) {
      // The eyes go to the window, and outside to look along the car.
      seat.update(camera, q, cam.yaw, 0, delta, day, w);
      const across = (camera.position.z - q.z) * cos(q.a) - (camera.position.x - q.x) * sin(q.a);
      const shift = wheelSide === ownSide(c) ? smooth(armOut) * (wheelSide * (0.56 + 0.46 * cos(cam.yaw) ** 2) - across) : 0;
      camera.position.x -= sin(q.a) * shift;
      camera.position.z += cos(q.a) * shift;
      const { x, y, z } = camera.position;
      camera.lookAt(x + cos(q.a + cam.yaw), y + Math.tan(cam.pitch), z + sin(q.a + cam.yaw));
    } else if (sighted) {
      const eye = windowSeat || q;
      camera.position.set(eye.x, eye.y + sightHeight, eye.z);
      camera.lookAt(eye.x + cos(eye.a), eye.y + sightHeight + Math.tan(cam.pitch), eye.z + sin(eye.a));
    } else if (windowSeat) {
      // Over the shoulder of whoever hangs out of the window
      const { x, y, z, a } = windowSeat, back = mix(2.7, 1.5, aimed), wide = -farSide * mix(0.66, 0.46, aimed) * Math.min(1, 0.45 + 0.55 * camera.aspect);
      const flat = cos(cam.pitch) * back, u = x - cos(a) * flat - sin(a) * wide, v = z - sin(a) * flat + cos(a) * wide;
      const high = Math.max(y + sightHeight + 0.24 - sin(cam.pitch) * back, (q.floor === 'G' ? height(u, v) : q.y) + 0.4);
      camera.position.set(u, high, v);
      camera.lookAt(u + cos(a), high + Math.tan(cam.pitch), v + sin(a));
    } else if (seat) {
      const car = cam.auto ? { ...q, auto: true, pilotRoute: cam.pilotRoute } : q;
      seat.update(camera, car, cam.yaw, cam.pitch, delta, day, w);
    } else if (!flight) {
      let first = (cam.first && !c?.sinking && !c?.wreck && !c?.ramp && !p.fall && !exiting && !held && (!act || (bench && !lying))) || !!p.drone,
        eye = p.drone ? 0 : c ? 1.33 : fun ? 1.22 : lying ? act.seat + 0.62 : bench ? act.seat + (act.pose ? 0.6 : 0.72) : 1.69;
      let back = first ? 0 : cam.cinema ? 12 : motorcycle ? 5.1 : c ? 7.5 : inside(p) ? 1.65 : 3.9;
      if (indoors && !first) back = Math.min(back, 2.65);
      if (!first && atDealer(q)) back = Math.min(back, c ? 5.7 : 3);
      if (cam.cinema && !first) dir += t * 0.28;
      if (bench && !fun) seatedFrom(act, q);
      else if (act) angle = { of: '', turn: PI - 0.62 };
      if (!first) dir += facing * angle.turn;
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
      if (armOut && atWheel && !first) {
        // Closer, on the side of the window, and along the line of fire.
        const k = smooth(armOut);
        dir += k * (q.slip || 0) * follow;
        back = mix(back, 5.3, k);
        y -= 0.62 * k;
        pitch = mix(pitch, cam.pitch - 0.075, k);
      }
      // Follow the ground at once and the height above it with some delay, so
      // that a jump is seen instead of moving the whole city.
      const lift = !c && !p.drone && !fun && w.jumps && (p.floor === 'G' || elevated(p.floor)) && !p.boat ? q.y - groundBelow(q) : 0;
      raised = Math.abs(lift - raised) > 3 ? lift : raised + (lift - raised) * (1 - Math.exp(-delta * 7));
      if (!first && !c) y += raised - lift;
      // Above the waves, also when only the head is
      if (depthOf(p) > 0) y = Math.max(y, waterOver(p.x, p.z) + (first ? 0.26 : 1.3));
      // Keep the patient in the picture.
      if (act?.kind === 'aid') pitch -= 0.3 * facing;
      if (lying) pitch -= 0.24 * facing;
      // Above the keys on the screen
      if (act?.piano && cam.pianoOpen && !first) pitch -= 0.3 * facing;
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
      if (fun) {
        // From behind, or from the side where something is in the way
        if (first) pitch += fun.pitch * cos(cam.yaw);
        else {
          const [far, high, turn, tilt] = { coaster: [5.6, 1.15, 0.12, -0.16], wheel: [1.42, 0.3, 0.1, -0.05], tower: [6, 0.7, PI - 0.7, -0.1], ship: [8.6, 1.7, 0.5, -0.14], carousel: [4.6, 0.6, 0.6, -0.1] }[funKind];
          dir += turn;
          back = far * (camera.aspect < 0.8 && far > 2 ? 1.25 : 1);
          y = q.y + eye + high - (funKind === 'coaster' ? sin(fun.pitch) * back * 0.8 : 0);
          pitch = cam.pitch + tilt + (funKind === 'coaster' ? fun.pitch * 0.8 : 0);
        }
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
      if (held) {
        // The arrest is seen from the side where there is room: first the face
        // with the officer coming from behind, then the handcuffs, then the car.
        const { stage, since } = p.arrest, age = (w.tick - since + (cam.fraction ?? 0)) / 30;
        surround(q);
        if (!guard) {
          const room = (side) => {
            let r = 0;
            for (const turn of [PI - 0.75, 1.3]) for (let d = 0.5; d < 4.5; d += 0.5) r += hides(q.x - cos(q.a + side * turn) * d, q.y + 1.7, q.z - sin(q.a + side * turn) * d) ? 0 : 1;
            return r;
          };
          guard = { side: room(1) >= room(-1) ? 1 : -1 };
        }
        const away = stage === 'drive' ? smooth(age / 3) : 0;
        // On the way to the car the camera stays on the side of the door.
        const unit = !c && stage !== 'floor' && stage !== 'hands' && stage !== 'cuff' && w.cars.find((o) => o.id === p.arrest.unit);
        const ahead = unit ? Math.atan2(unit.z - q.z, unit.x - q.x) : q.a;
        const [turn, far, up, tilt] = c ? [mix(0.95, 0.3, away), mix(6.6, 9.2, away), mix(2.5, 3.5, away), -0.2]
          : stage === 'floor' ? [PI - 1.05, 4.2, 2.1, -0.24] : stage === 'hands' ? [PI - 0.72, 3.5, 1.72, -0.1] : stage === 'cuff' ? [1.32, 2.75, 1.62, -0.16] : [0.72, 4.3, 2.05, -0.15];
        const wide = camera.aspect < 0.8 ? 1.25 : 1, aim = { turn: guard.side * turn, far: far * wide, up, tilt };
        const ease = guard.far === undefined ? 1 : 1 - Math.exp(-delta * 2.6);
        for (const k in aim) guard[k] = (guard[k] ?? aim[k]) + (aim[k] - (guard[k] ?? aim[k])) * ease;
        guard.dir = guard.dir === undefined ? ahead : guard.dir + Math.atan2(sin(ahead - guard.dir), cos(ahead - guard.dir)) * (1 - Math.exp(-delta * 4));
        dir = guard.dir + guard.turn;
        back = guard.far;
        y = q.y + guard.up;
        pitch = guard.tilt;
      } else if (faced && !first) {
        // Their face and the building, until they walk. The doorway of the police
        // station is seen from further away.
        const front = smooth(faced) * (1 - facing), door = smooth(left / stationExitTicks);
        dir += PI * front;
        back = mix(back, mix(camera.aspect < 0.8 ? 5.2 : 4.7, 7.4, door), front);
        pitch += 0.05 * front;
      }
      if (c?.wreck?.q) {
        // Behind the crash and a little to the side. The camera rises late, so
        // that the car is seen leaving the ground, and always looks at it.
        const { heading, sign, sunk } = c.wreck;
        dir = heading - sign * 0.34;
        back = 10.5;
        chase = chase === null || Math.abs(q.y - chase) > 14 ? q.y : chase + (q.y - chase) * (1 - Math.exp(-delta * 4.5));
        y = Math.max(q.y + 0.9, chase + 3.7);
        if (sunk || river(q.x, q.z)) y = Math.max(y, waterLevel(q.x, q.z) + 4.6);
        pitch = clamp(Math.atan2(q.y + 0.6 - y, back), -0.75, 0.2);
      } else if (c?.wreck) {
        dir = q.a - c.wreck.sign * 0.38;
        back = 8.5;
        y = q.y + 3.4;
        pitch = -0.24;
      } else chase = null;
      const followStair = room && stairCamera(room, q, dir);
      // Inside the elevator, with the display above the doors in the picture
      if (elevatorRide(w, p) && elevatorRide(w, p).id !== skyLift) pitch += 0.09;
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
      if (!first) surround(q);
      // Under the roof of a garage below ground, and on the last metres before it
      const pit = pitAt(q.x, q.z), low = pit && q.y < pit.floor + 1.1 && !first;
      stoop += ((low ? 1 : 0) - stoop) * (1 - Math.exp(-delta * 6));
      if (pit && stoop > 0.01 && !first) y = mix(y, Math.min(y, q.y + 2.3), stoop);
      if (
        !first &&
        c &&
        blockers.some((b) => b.style === 'house' && Math.abs(q.x - b.x - 13) < 4 && Math.abs(q.z - b.z) < 14)
      )
        y = Math.min(y, q.y + 2.48);
      if (!first && !fun)
        for (let r = 0.25; r < back; r += 0.25) {
          let x = q.x - r * cos(dir),
            z = q.z - r * sin(dir);
          if (room ? visitCameraBlocked(room, x, y + (followStair ? followStair(r) : 0), z, w.roomDoors) : hides(x, y, z)) {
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
      if (back < (indoors ? 0.92 : 0.45) && playerActor && !p.drone && closing < 0.5) playerActor.visible = false;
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
      if (p.rescue && !c?.wreck?.q) {
        back = 11;
        y = q.y + 5;
        pitch = -0.32;
      }
      const focus = c?.ramp ? 4.6 : 0;
      // In a fight the camera goes over the shoulder, so that both of them are seen.
      const boxes = !first && !c && !held && !p.fall && !p.drone && !vessel && !fun && (stanceOf(w, p) || w.tick - p.brawledAt < 60);
      const over = [q.x - cos(dir) * back - sin(dir) * 0.8, y + 0.2, q.z - sin(dir) * back + cos(dir) * 0.8];
      const clear = boxes && !(room ? visitCameraBlocked(room, ...over, w.roomDoors) : hides(...over));
      beside += ((clear ? 1 : 0) - beside) * (1 - Math.exp(-delta * (clear ? 4.5 : boxes ? 9 : 2)));
      if (first || c) beside = 0;
      let wide = 0.72 * beside;
      y += 0.3 * beside;
      pitch -= 0.075 * beside;
      if (armOut && atWheel && !first) wide = 0.95 * smooth(armOut) * wheelSide * cos(cam.yaw);
      camera.position.set(
        q.x - cos(dir) * back - cos(q.a) * focus - sin(dir) * wide,
        y,
        q.z - sin(dir) * back - sin(q.a) * focus + cos(dir) * wide,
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
      if (fun && first) camera.rotateZ(fun.roll * cos(cam.yaw));
      if (shoulder) {
        // From there to the shoulder, along the line of fire, and back.
        const k = smooth(closing), { x, y, z } = shoulder, slope = Math.tan(cam.pitch);
        camera.getWorldDirection(sightAt);
        sightAt.lerp(shoulderAt.set(cos(q.a), slope, sin(q.a)).normalize(), k);
        camera.position.lerp(shoulderAt.set(x, y, z), k);
        camera.lookAt(sightAt.add(camera.position));
      }
    }
    if (c?.impact && !p.drone && !parking) {
      const age = w.tick - c.impact.tick;
      if (age >= 0 && age < 10)
        camera.rotateX(
          0.033 * Math.sin(age * 1.2) * Math.exp(-age * 0.32) * Math.min(1, c.impact.speed / 20),
        );
    }
    if (photo) {
      if (playerActor) playerActor.visible = !photo.empty;
      if (!photo.eye.ready) centre = { x: Infinity, z: Infinity };
      surround(q);
      const enclosed = room || indoors;
      photo.place(camera, camera.getWorldDirection(sightAt), q, (x, y, z) => {
        const floor = enclosed ? q.y : river(x, z) ? Math.max(height(x, z), waterLevel(x, z)) : height(x, z);
        return y > floor + 0.2 && !hides(x, y, z);
      });
    }
    ground.update(
      camera,
      res < 0.8 ? 'low' : res < 0.96 ? 'balanced' : settings.quality,
      t,
      day,
      w.cloud,
      settings.wind,
    );
    // A shot by the player, or by Noa beside them, shakes the picture for a moment, and
    // out of the window so do knocks and curves. The aim itself never moves.
    const fired = !cam.replay && w.shots?.findLast((s) => s.by === p.id);
    if (fired && fired.tick !== rattled) {
      rattled = fired.tick;
      rattle = Math.min(1.6, rattle * 0.6 + tremors[fired.weapon] * (fired.companion ? 0.3 : 1));
    }
    rattle *= Math.exp(-12 * delta);
    const shaken = (settings.shake ?? 60) / 60, { feel } = hang;
    if (shaken && (rattle > 0.01 || windowSeat)) {
      const out = windowSeat ? 1 : 0;
      camera.rotateX((0.0075 * rattle * (0.55 + 0.45 * sin(t * 71)) + out * 0.006 * feel.shake) * shaken);
      camera.rotateY(0.004 * rattle * sin(t * 57) * shaken);
      camera.rotateZ((0.006 * rattle * sin(t * 63) + out * (0.004 * feel.shake - 0.022 * feel.side)) * shaken);
    }
    dome.position.copy(camera.position);
    illuminate(w, q, lead, day, headlightsOn);
    reflections.update(q, settings, res, t, w);
    precipitation(camera, w, t, settings, res, ultra, !!seat || !!room, day, c?.floor);
    // The river is not seen from the rooms, only in the picture behind their glass.
    reflect(camera, m, settings.reflections && !room, res, ultra, w.cars);
    drawVisit.outlook(room, q, camera, w, res < 0.8 ? 'low' : settings.quality);
    seat?.reflect?.(gpu, scene, t, settings.reflections, res);
    const pose = wheelSeat || windowSeat || { x: q.x, y: q.y, z: q.z, a: q.a, v: q.v, pitch: cam.pitch };
    arsenal.update(w, p, cam, camera, {
      gun, sighted, pose, delta, t, aimed, bout: c ? null : boutOf(p),
      fists: cam.first && !gun && !photo && !c && !flight && !p.drone && !p.fall && !p.rest && !act && !exiting && !held, fraction: cam.fraction ?? 0, low: settings.quality === 'low',
      feel: windowSeat && hang.feel, single: !!wheelSeat, out: windowSeat ? hang.out : 1, ride: c && { a: q.a, v: q.v }, change: p.reload,
      used: (g) => used.has(g.userData.id),
      outfit: { id: outfitKey(p.clothes) + hairKey(p.hair) + shirtColor(p), shirtColor: shirtColor(p), look: p.hair, clothes: p.clothes },
    });
    // The camera is beside the barrel, so nearby targets shift the reticle.
    if (gun && (!sighted || wheelSeat)) {
      camera.updateMatrixWorld();
      const { x, y, z } = sightline(w, p, pose, wheelSeat || windowSeat ? c : undefined);
      sightAt.set(x, y, z).project(camera);
      reticle.lerp(sightAt, cam.reticle ? 1 - Math.exp(-delta * 28) : 1);
      cam.reticle = { x: clamp(0.5 + reticle.x / 2, 0.03, 0.97), y: clamp(0.5 - reticle.y / 2, 0.03, 0.97) };
    } else cam.reticle = null;
    present(scene, camera, settings, res, day, !!photo?.pixels, warmup);
    warmup = null;
    return cam.arriving ? shaders.missing() : undefined;
  }
  draw.gauge = createGauge(gpu, draw, settings);
  return draw;
}
