// Whoever is at the wheel, for the shots of others. One bullet through the
// window is enough: the car stays in one piece, but nobody holds the wheel or
// the pedals, so it rolls to a stop with the body over the wheel. Later it goes
// back to the traffic with somebody else. No Three.js here, the room server runs
// it too.
//
// While `c.slain` exists, the tick of the shot, nobody can drive the car away.
import { clearStep, halfLength, halfWidth } from './contacts.js';
import { bodyType, isHeavy } from './drivetrain.js';
import { mourn } from './precinct.js';
import { shove } from './ricochet.js';
import { loosen } from './tumble.js';

const { cos, max, sin, PI } = Math;
const two = (c) => c.type === 'moto' || c.type === 'bike';

// Where the driver sits on the models: x towards the nose, z to the right. Most
// cars of the city have the wheel on the right.
const wheelOnTheLeft = new Set([
  'boss429', 'singer', 'bmw507', 'deluxe', 'opala', 'maverick', 'beetleBlack', 'beetleGreen', 'willys',
  'bentayga', 'cayenne', 'cybertruck',
]);
const setBack = { willys: -0.56, atlantic: -0.355, eType: -0.337, bmw507: -0.232, zagato: -0.157, taxi: 0.2 };
// With room around the body, because a car is a small target for one shot. From
// the bonnet up, and as high as the box that stops a bullet.
const room = { long: 0.62, wide: 0.44, low: 0.55, high: 1.66 };
export function seatOf(c) {
  if (c.type === 'bus') return { x: 2.7, z: 0.57, long: 0.75, wide: 0.6, low: 0.95, high: 2.8 };
  if (isHeavy(c)) return { x: 2.8, z: 0.56, long: 0.75, wide: 0.6, low: 1, high: 2.9 };
  if (two(c)) return { x: -0.12, z: 0, long: 0.5, wide: 0.36, low: 0.5, high: 1.78 };
  const type = bodyType(c);
  return { ...room, x: setBack[type] ?? 0, z: wheelOnTheLeft.has(type) ? -0.4 : 0.39 };
}

// Undefined for an empty car. In a patrol car that is an officer, in a room it
// may be a player.
export function driverOf(w, c) {
  if (c.slain !== undefined || c.crew || c.wreck || c.sinking || c.carrier || c.police === 'off') return;
  if (c.driver) {
    const player = w.players[c.driver];
    return player?.online && !player.hospitalUntil ? { player } : undefined;
  }
  if (c.police) return c.cops > 0 ? { officer: true } : undefined;
  return c.ai || c.moved?.back.ai ? {} : undefined;
}

// The number that picks the face and the clothes of a driver from the plate.
export const castOf = (id) => 200 + [...String(id)].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 997, 7);

// Somebody who died in or on a vehicle, on the ground beside it.
function layDown(w, c, people, officer) {
  for (const along of [0, -1, 1.2]) for (const side of [1, -1]) {
    const across = side * (halfWidth(c) + 0.5), back = along * halfLength(c) * 0.5;
    const x = c.x + cos(c.a) * back - sin(c.a) * across, z = c.z + sin(c.a) * back + cos(c.a) * across;
    const f = clearStep(w, c, x, z, people);
    if (!f) continue;
    const body = {
      id: 40000 + ++w.serial, cast: castOf(c.id), once: true, x, z, y: f.y, floor: f.id, a: c.a, v: 0,
      fall: { tick: w.tick, a: c.a + (along < 0 ? 0 : PI), fatal: true },
    };
    // The jacket of the riders, see view.js.
    if (two(c)) Object.assign(body, { cast: 2, shirt: 0xf47627 });
    // The force has already lost this one.
    if (officer) Object.assign(body, { officer: true, missed: true });
    w.people.push(body);
    return body;
  }
}
// Before somebody else sits down at the wheel.
export function pullOut(w, c, people) {
  if (c.slain === undefined) return;
  delete c.slain;
  layDown(w, c, people, !!c.police);
}

// The death of the driver, without a scratch on the car.
export function slay(w, c, people) {
  const officer = !!c.police, v = c.v || 0;
  if (two(c)) {
    // Down they go, the rider and the machine.
    layDown(w, c, people);
    const lean = c.id.length % 2 ? 1 : -1, damage = c.damage || 0;
    loosen(w, c, [cos(c.a) * v, 0.4, sin(c.a) * v], [cos(c.a) * 2.4 * lean, 0, sin(c.a) * 2.4 * lean]);
    // It only fell over.
    c.damage = Math.min(0.96, damage + 0.12);
    return;
  }
  c.slain = w.tick;
  c.braking = false;
  shove(w, c, { x: cos(c.a) * v, z: sin(c.a) * v, w: 0 });
  if (!officer) return void (c.ai = false);
  c.cops = max(0, c.cops - 1);
  for (const key of ['path', 'track', 'call', 'near', 'aim', 'bound', 'jam', 'moved']) delete c[key];
  mourn(w, c.cops ? undefined : c);
  // Without a colleague in the other seat nobody drives this one again.
  if (!c.cops && (c.police === 'beat' || c.police === 'home')) Object.assign(c, { police: 'off', down: true });
}

// Whoever survived it takes the wheel.
export const takeWheel = (c) => delete c.slain;
