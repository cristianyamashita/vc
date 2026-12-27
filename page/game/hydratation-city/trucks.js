// A car stays in the vehicle list under its original ID. The platform owns
// the transfer, so saving, disconnecting or changing seats never clones it.
import { blockedGround, contact, halfLength, roadsideHits, vehiclesTouch, walkers } from './contacts.js';
import { bodyType, isCar, isHeavy } from './drivetrain.js';
import { resetHandling, specs } from './handling.js';
import { clamp, floor, height, mix, smooth } from './world.js';

export const truckingPay = { freight: 800, recovery: 1200 };
export const winchGap = 9.7,
  deckHeight = 1.02,
  tail = -4.05,
  rampLength = 3.8;
const centre = -1.07,
  transferTicks = 84;
const stopped = (c) => Math.abs(c.v) < 0.1 && !c.wreck && !c.sinking && c.floor === 'G';

// Express the approach in the truck's frame, regardless of street direction.
function approach(truck, car) {
  const dx = car.x - truck.x,
    dz = car.z - truck.z;
  const C = Math.cos(truck.a),
    S = Math.sin(truck.a);
  return {
    along: dx * C + dz * S,
    side: dz * C - dx * S,
    angle: Math.atan2(Math.sin(car.a - truck.a), Math.cos(car.a - truck.a)),
  };
}
function platformAhead(w, p, car) {
  if (!isCar(car) || isHeavy(car) || car.loan || car.carrier || car.police || car.exhibit || car.sale || car.rebuild || car.wreck) return;
  return w.cars.find((truck) => {
    if (
      truck.type !== 'flatbed' ||
      truck.loan ||
      truck.cargo ||
      truck.driver ||
      truck.passenger ||
      truck.ai ||
      (truck.owner && truck.owner !== p.id) ||
      !stopped(truck) ||
      Math.abs(car.y - truck.y) > 1
    )
      return false;
    const { along, side, angle } = approach(truck, car);
    const gap = tail - along - halfLength(car);
    return gap >= -0.1 && gap < 5 && Math.abs(side) < 1.35 && Math.abs(angle) < 0.5;
  });
}

export function platformAction(w, p, c) {
  if (!c || c.loan || c.driver !== p.id || c.passenger || c.ramp || !stopped(c)) return;
  if (c.type === 'flatbed' && c.cargo) return 'unloadCar';
  if (platformAhead(w, p, c)) return 'loadCar';
}

// The two axles meet the incline at different times. Keep the tyres on
// the rails at the crest instead of pitching the whole car about its nose.
export function loadPose(truck, car, fraction = 0) {
  const r = truck.ramp;
  if (!r) return { x: centre, y: deckHeight, z: 0, angle: 0, pitch: 0, extension: 0 };
  const time = clamp((r.elapsed + fraction) / transferTicks, 0, 1);
  const progress = smooth(clamp((time - 0.12) / 0.76, 0, 1));
  const t = r.unload ? 1 - progress : progress;
  const x = mix(r.along, centre, t);
  const half = specs[bodyType(car)].wheelbase / 2;
  const extension = smooth(Math.min(time, 1 - time) / 0.12);
  const rail = (at) => deckHeight * clamp(1 + (at - tail) / rampLength, 0, 1) * (at < tail ? extension : 1);
  const front = rail(x + half),
    rear = rail(x - half);
  return {
    x,
    y: (front + rear) / 2,
    z: r.side * (1 - t),
    angle: r.angle * (1 - t),
    pitch: Math.atan2(front - rear, 2 * half),
    extension,
  };
}
function position(truck, car) {
  const q = loadPose(truck, car);
  const C = Math.cos(truck.a),
    S = Math.sin(truck.a);
  return {
    x: truck.x + q.x * C - q.z * S,
    z: truck.z + q.x * S + q.z * C,
    y: truck.y + q.y,
    a: truck.a + q.angle,
    floor: truck.floor,
    pitch: q.pitch,
  };
}

function clear(w, truck, car, at, people) {
  const sample = { ...car, ...at, onRamp: true, y: height(at.x, at.z) };
  const road = floor(truck, at.x, at.z, true);
  return (
    road?.id === 'G' &&
    !blockedGround(sample) &&
    !roadsideHits(w, sample).length &&
    !contact(sample, people) &&
    !w.cars.some((o) => o !== car && o.id !== truck.id && vehiclesTouch(sample, o))
  );
}

export function startTransfer(w, p, current, key) {
  if (platformAction(w, p, current) !== key) return;
  const unload = key === 'unloadCar';
  const truck = unload ? current : platformAhead(w, p, current);
  const car = unload ? w.cars.find((c) => c.id === truck.cargo && c.carrier === truck.id) : current;
  if (!car || (car.owner && car.owner !== p.id)) return;
  return beginTransfer(w, p, truck, car, unload);
}

export function beginTransfer(w, p, truck, car, unload, atStop = truck) {
  const origin = unload ? { along: -winchGap, side: 0, angle: 0 } : approach(atStop, car);
  const ramp = { ...origin, unload, elapsed: 0 };
  const people = walkers(w);
  // Check the swept path before committing either driver or vehicle.
  for (let elapsed = 0; elapsed <= transferTicks; elapsed += 3) {
    const at = position({ ...atStop, ramp: { ...ramp, elapsed } }, car);
    if (!clear(w, atStop, car, at, people)) return;
  }
  if (atStop !== truck) Object.assign(truck, atStop);
  for (const c of [car, truck]) {
    resetHandling(c);
    c.v = c.pitch = c.heave = c.spring = 0;
    c.braking = false;
    c.stored = false;
  }
  delete car.driver;
  truck.driver = p.id;
  truck.ramp = ramp;
  truck.cargo = car.id;
  car.carrier = truck.id;
  car.onRamp = true;
  return truck;
}

export function updateLoad(w, truck, people) {
  const car = w.cars.find((c) => c.id === truck.cargo && c.carrier === truck.id);
  if (!car) {
    delete truck.cargo;
    delete truck.ramp;
    return;
  }
  const r = truck.ramp;
  if (r && people) {
    r.elapsed++;
    if (!clear(w, truck, car, position(truck, car), people)) {
      r.elapsed--;
      // If someone enters the path, return to the starting end of the
      // ramp. If both ends are blocked, wait until the way back is clear.
      if (!r.returning) {
        r.elapsed = transferTicks - r.elapsed;
        r.unload = !r.unload;
        r.returning = true;
      }
    }
  }
  Object.assign(car, position(truck, car));
  if (!r || r.elapsed < transferTicks) return;
  delete car.onRamp;
  delete truck.ramp;
  if (!r.unload) return;
  delete truck.cargo;
  delete car.carrier;
  car.y = height(car.x, car.z);
  car.pitch = 0;
  if (!car.breakdown && truck.driver && w.players[truck.driver]?.online) {
    car.driver = truck.driver;
    delete truck.driver;
    return car;
  }
}
