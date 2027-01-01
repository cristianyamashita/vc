import { flightFields, fieldsFor, fieldAt, fieldById, layout, onApron, onRunway, standOf } from './airfields.js';
import {
  bars,
  cafe,
  clamp,
  dist,
  flightBlocked,
  height,
  hitsBase,
  interiors,
  facing,
  nearby,
  tunnel,
} from './world.js';
import { visitProps } from './roadside.js';
import { halfLength, halfWidth } from './contacts.js';
import { isHeavy } from './drivetrain.js';

// Speeds in m/s. Seats include the pilot. Rotation speed provides a margin above stall.
export const aircraftTypes = {
  plane: { price: 1000, seats: 3, stall: 18, rotate: 22, top: 62, thrust: 4.4, bank: 0.84, span: 11 },
  trike: { price: 800, seats: 2, stall: 11, rotate: 14, top: 34, thrust: 3.3, bank: 0.69, span: 9.6 },
};
export const flightCeiling = 550;
export const ticketPrice = 300;
export const availableAircraft = (w, field, type) =>
  w.aircraft?.find((c) => c.field === field && c.type === type && !c.renter && !c.mission && !c.ticket);
export function flightLimits(type) {
  const spec = aircraftTypes[type];
  return {
    altitude: [10, 500],
    airspeed: [Math.ceil((spec.rotate * 3.6) / 5) * 5, Math.floor((spec.top * 3.6) / 5) * 5],
  };
}
// The room protocol carries actions as short strings. Validate the same
// integer metres and km/h on the simulation side as in the flight panel.
export function setAutopilot(c, key) {
  if (key === 'ap-off') {
    delete c.autopilot;
    return 'airManual';
  }
  if (key === 'ap-home') {
    if (!c.airborne || !fieldById(c.field)) return 'busy';
    c.autopilot = { home: true };
    return 'airReturning';
  }
  const match = /^ap-(\d{1,3})-(\d{1,3})$/.exec(key);
  if (!match || c.landed) return 'busy';
  const altitude = Number(match[1]),
    airspeed = Number(match[2]);
  const limits = flightLimits(c.type);
  if (
    altitude < limits.altitude[0] ||
    altitude > limits.altitude[1] ||
    airspeed < limits.airspeed[0] ||
    airspeed > limits.airspeed[1]
  )
    return 'busy';
  c.autopilot = { altitude, airspeed };
  return c.airborne ? 'airHold' : 'airArmed';
}

// Track height above ground, as shown by the cockpit instrument. Look ahead
// along the current heading and allow time to climb before rising terrain.
function terrainTarget(c, altitude) {
  const v = Math.max(c.v, 10);
  const climb = Math.min(9, v * 0.2);
  // Start easing down on falling terrain, keeping a margin over the
  // current ground when the terrain drops faster than the aircraft can.
  let target = height(c.x, c.z) + 0.8 * altitude;
  const vx = v * Math.cos(c.a),
    vz = v * Math.sin(c.a);
  // Allow for pitch response and leave some climb authority in reserve.
  const lead = 3.1;
  for (const seconds of [lead, 5, 8, 12, 16]) {
    const ahead = height(c.x + vx * seconds, c.z + vz * seconds);
    target = Math.max(target, ahead + altitude - climb * 0.75 * (seconds - lead));
  }
  return target;
}

// Approach from beyond the far threshold so the rollout faces the apron.
// Keep turning around the approach point until slow and low enough to join.
function runwayApproach(c, spec) {
  const f = fieldById(c.ticket?.to ?? c.field);
  const along = (c.x - f.x) * f.dx + (c.z - f.z) * f.dz;
  const across = (c.z - f.z) * f.dx - (c.x - f.x) * f.dz;
  const ahead = f.length + 220 - along;
  const distance = Math.hypot(ahead, across);
  const altitude = c.y - f.y;
  const ap = c.autopilot;
  if (distance < 110 && c.v < spec.rotate * 1.22 && altitude > 80 && altitude < 165) ap.final = true;

  // Intercept the centreline, then follow it with a short lookahead.
  let heading = Math.atan2(f.dz, f.dx) + Math.atan2(-across, ap.final ? -80 : ahead);
  // Near a map edge, turn inwards first. The shortest turn to the field
  // can sweep the wing through the boundary before pointing back inland.
  const radius = c.v ** 2 / (9.81 * Math.tan(spec.bank)) + c.v;
  const edge = Math.max(Math.abs(c.x), -c.z, c.z - 5000) + 2 * radius > 4970;
  if (edge && !ap.final) {
    if (Math.abs(c.x) > Math.abs(c.z) && c.x * Math.cos(c.a) > 0 && c.x * Math.cos(heading) < 0)
      heading = Math.atan2(0, -c.x);
    else if (Math.abs(c.z) > Math.abs(c.x) && c.z * Math.sin(c.a) > 0 && c.z * Math.sin(heading) < 0)
      heading = Math.atan2(-c.z, 0);
  }
  const error = heading - c.a;
  const turn = clamp(Math.atan2(Math.sin(error), Math.cos(error)) * 1.8, -1, 1);
  if (ap.final) {
    // Shallow the descent over the last 300 m. Aim short of the apron
    // to leave room for pitch response and wheel braking after touchdown.
    const remaining = along - 135;
    const glide = Math.max(remaining * 0.075, remaining * 0.17 - 28);
    const target = Math.abs(across) > 45 ? 130 : Math.min(130, glide);
    return { turn, target: f.y + target, speed: spec.rotate * 1.1 };
  }
  const clearance = clamp(distance * 0.24, 40, 180);
  let target = Math.max(f.y + Math.min(220, 115 + distance * 0.14), terrainTarget(c, clearance));
  // If already below a viaduct, clear its underside before climbing.
  if (c.y < 200 && target > c.y) {
    for (let s = 0; s <= c.v * 4; s += 15) {
      for (const deck of nearby(c.x + s * Math.cos(c.a), c.z + s * Math.sin(c.a), 9))
        if (deck.y > c.y + 5) target = Math.min(target, deck.y - 12);
    }
  }
  const speed = edge
    ? spec.rotate * 1.1
    : Math.min(spec.top * 0.82, spec.rotate * 1.1 + Math.max(0, distance - 200) * 0.035);
  return { turn, target, speed };
}

function cruise(c, spec, drag, g, approach) {
  const speed = approach?.speed ?? c.autopilot.airspeed / 3.6;
  const target = approach?.target ?? terrainTarget(c, c.autopilot.altitude);
  const v = Math.max(c.v, 10);
  const climb = Math.min(9, v * 0.2);
  // Avoid spending the last margin above stall on a climb. Compensate
  // for the loss of vertical lift in a bank and the energy used to climb.
  const safe = clamp((c.v - spec.stall) / (spec.rotate - spec.stall), 0, 1);
  const rate = clamp((Math.min(flightCeiling, target) - c.y) * 0.42 - c.vy * 0.18, -climb, climb * safe);
  const bank = (1 / Math.cos(c.lean) - 1) / 5.5;
  const pitch = Math.atan2(rate, v) + bank;
  const power = drag + (g * c.vy) / v + (speed - c.v) * 0.85;
  return { pitch: clamp(pitch, -0.245, 0.245), power: clamp(power, -2.3, spec.thrust) };
}

export function parked(field, type) {
  return { field: field.id, type, ...field.stands[type], crew: [], v: 0, vy: 0, pitch: 0, lean: 0 };
}
export const aboard = (w, p) => w.aircraft?.find((c) => c.crew.includes(p.id));
export const reserved = (w, p) => w.aircraft?.find((c) => c.renter === p.id);
export const pendingFlight = (w, p) => {
  const c = reserved(w, p);
  return c && !c.visit ? c : null;
};
export const landingField = (c) =>
  c.landed &&
  !c.airborne &&
  flightFields.find((f) => onApron(f, c.x, c.z) || onRunway(f, c.x, c.z));
export const visitorField = (c) => {
  const f = landingField(c);
  return f && f.id !== c.field && c.v < 0.15 && dist(c, f.visitor) <= 6.5 ? f : null;
};
export const atVisitorBay = (c) =>
  !c.airborne && c.v < 0.15 && flightFields.some((f) => dist(c, f.visitor) < 1);
export const atStand = (c) => !c.airborne && c.v < 0.15 && dist(c, standOf(c)) <= 6.5;
export const nearOffice = (p) => p.floor === 'G' && fieldsFor(p).find((f) => dist(p, f.office) < 4.5);
export const availableFlight = (w, p) =>
  p.floor === 'G' &&
  !p.job &&
  !p.offer &&
  !p.pursuit &&
  !reserved(w, p) &&
  w.aircraft?.find(
    (c) =>
      !c.ticket &&
      c.crew.length &&
      c.crew.length < aircraftTypes[c.type].seats &&
      (atStand(c) || atVisitorBay(c)) &&
      dist(p, c) < 4.5,
  );

// Walkable shops use separate wall segments. For aircraft the roofs also
// occupy the space between those segments.
const roofs = [
  ...interiors.map((shop) => ({ x: shop.x, z: shop.z + facing(shop), w: shop.w + 1, d: shop.d + 3, h: 5.4 })),
  { ...cafe, w: 20, d: 16, h: 5 },
  { x: bars.x, z: 36.8, w: 90, d: 22, h: 4.8 },
];
function obstacle(w, x, y, z, r) {
  if (flightBlocked(x, y, z, r, w.liftRides)) return true;
  const h = y - height(x, z);
  if (h > 45) return false;
  if (
    h < 7 &&
    roofs.some((b) => h < b.h + r && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r)
  )
    return true;
  if (x >= tunnel.start && x <= tunnel.end && Math.abs(z) <= tunnel.outside && h < 9) return true;
  if (hitsBase(x, z, r, true) && nearby(x, z, 4).some((deck) => deck.y > y)) return true;
  return (
    h < 13 &&
    visitProps(x, z, (o) => {
      if (w.broken?.[o.id]) return false;
      const tree = o.kind === 'tree';
      const top = tree ? 9 * o.k : ['lamp', 'signal', 'avenue'].includes(o.kind) ? 8 : o.dx != null ? 1.2 : 3;
      const radius = tree && y > o.y + 3 ? 1.8 * o.k : o.r;
      return (
        y < o.y + top + r &&
        Math.abs(x - o.x) < r + radius + (o.dx || 0) &&
        Math.abs(z - o.z) < r + radius + (o.dz || 0)
      );
    })
  );
}

// Probe the fuselage, tail and both wings, including the low tip in a bank.
function strikes(w, c, people, self = c) {
  const cos = Math.cos(c.a),
    sin = Math.sin(c.a);
  const plane = c.type === 'plane';
  const span = aircraftTypes[c.type].span / 2;
  const traffic = w.cars.filter(
    (v) => !v.stored && Math.abs(v.x - c.x) < 11 && Math.abs(v.z - c.z) < 11 && Math.abs(v.y - c.y) < 8,
  );
  const pedestrians =
    c.v < 0.1 && self === c
      ? []
      : people.filter(
          (o) =>
            Math.abs(o.x - c.x) < 7 &&
            Math.abs(o.z - c.z) < 7 &&
            Math.abs(o.y - c.y) < 6 &&
            !c.crew.includes(o.id),
        );
  const others = w.aircraft.filter((o) => o !== self && dist(o, c) < 12 && Math.abs(c.y - o.y) < 8);
  function hit(along, across, up, r) {
    const side = across * Math.cos(c.lean);
    const x = c.x + along * cos - side * sin,
      z = c.z + along * sin + side * cos;
    const y = c.y + up + along * Math.sin(c.pitch) - across * Math.sin(c.lean);
    if (obstacle(w, x, y, z, r)) return true;
    // A parked high wing clears people and most cars. The sample radius
    // covers the chord horizontally, not the thickness of the wing.
    const vertical = across ? 0.14 : r;
    for (const v of traffic) {
      const dx = x - v.x,
        dz = z - v.z;
      if (
        y + vertical > v.y &&
        y - vertical < v.y + (isHeavy(v) ? 3.6 : 1.65) &&
        Math.abs(dx * Math.cos(v.a) + dz * Math.sin(v.a)) < halfLength(v) + r &&
        Math.abs(dz * Math.cos(v.a) - dx * Math.sin(v.a)) < halfWidth(v) + r
      )
        return true;
    }
    for (const o of pedestrians)
      if (y + vertical > o.y && y - vertical < o.y + 1.75 && Math.hypot(x - o.x, z - o.z) < r + 0.34)
        return true;
    for (const o of others) {
      const dx = x - o.x,
        dz = z - o.z;
      const u = dx * Math.cos(o.a) + dz * Math.sin(o.a),
        v = dz * Math.cos(o.a) - dx * Math.sin(o.a);
      if (
        Math.abs(y - o.y - 1.2) < 1.2 + r &&
        Math.abs(u) < (o.type === 'plane' ? 3.6 : 1.8) + r &&
        Math.abs(v) < 0.78 + r
      )
        return o;
      if (
        Math.abs(y - o.y - 2.35 + v * Math.sin(o.lean)) < r + 0.3 &&
        Math.abs(u) < 1.1 + r &&
        Math.abs(v) < aircraftTypes[o.type].span / 2 + r
      )
        return o;
    }
    return false;
  }
  const body =
    hit(0, 0, 1.1, 0.9) ||
    hit(1.35, 0, 1, 0.78) ||
    hit(-1.4, 0, 1.25, 0.82) ||
    (plane && (hit(2.45, 0, 1.2, 0.55) || hit(-2.9, 0, 1.55, 0.85) || hit(-4, 0, 1.85, 0.63)));
  if (body) return body;
  for (const s of [-1, 1])
    for (let i = 1; i <= 5; i++) {
      const wing = hit(plane ? 0.25 : 1.2 - i * 0.46, (s * (span - 0.4) * i) / 5, plane ? 2.25 : 2.65, 0.6);
      if (wing) return wing;
    }
  return false;
}

export function teleportAircraft(w, c, x, z, people) {
  // Outside a runway or apron, arrive in level flight above the terrain.
  const ground = height(x, z);
  const airborne = c.airborne || !flightFields.some((f) => onRunway(f, x, z) || onApron(f, x, z));
  const altitude = Math.max(150, c.y - height(c.x, c.z));
  const target = {
    x,
    z,
    airborne,
    y: airborne ? Math.min(flightCeiling, ground + altitude) : ground,
    v: airborne ? Math.max(c.v, aircraftTypes[c.type].rotate * 1.3) : 0,
    vy: 0,
    pitch: 0,
    lean: 0,
  };
  if (strikes(w, { ...c, ...target }, people, c)) return false;
  Object.assign(c, target);
  if (c.autopilot?.home) delete c.autopilot.final;
  if (airborne) delete c.landed;
  return true;
}

export function flyAircraft(w, c, input, dt, people) {
  const spec = aircraftTypes[c.type];
  const go = clamp(+input.go || 0, -1, 1),
    turn = clamp(+input.turn || 0, -1, 1);
  const elevator = clamp(+input.lift || 0, -1, 1);
  const g = 9.81;
  const drag = spec.thrust * (c.v / spec.top) ** 2;
  if (c.autopilot?.home && (Math.abs(turn) > 0.15 || Math.abs(go) > 0.15 || elevator || input.brake))
    delete c.autopilot;
  if (c.airborne) {
    const ap = c.autopilot;
    if (ap && !ap.home) {
      // W and E can still be held from the manual takeoff. Once released,
      // a fresh power or elevator input gives the controls back to the pilot.
      if (go <= 0.15) delete ap.takeoffPower;
      if (elevator <= 0) delete ap.takeoffLift;
      if (input.brake || (!ap.takeoffPower && Math.abs(go) > 0.15) || (!ap.takeoffLift && elevator))
        delete c.autopilot;
    }
    const approach = c.autopilot?.home && runwayApproach(c, spec);
    // Coordinated turn. Bank redirects lift, so tight turns need more airspeed.
    c.lean += ((approach?.turn ?? turn) * spec.bank - c.lean) * dt * 2.6;
    c.a += ((g * Math.tan(c.lean)) / Math.max(9, c.v)) * dt;
    const hold = c.autopilot && cruise(c, spec, drag, g, approach);
    const power = hold ? hold.power : go < 0 ? go * 2.3 : (0.42 + 0.58 * go) * spec.thrust;
    const climbCost = (g * c.vy) / Math.max(c.v, 10);
    c.v = clamp(c.v + (power - drag - climbCost) * dt, 3, spec.top * 1.2);
    // Auto-trim for level flight. Elevator changes angle of attack relative to the flight
    // path. The maximum available lift falls with dynamic pressure below stall speed.
    const pressure = (c.v / spec.stall) ** 2;
    const authority = clamp((pressure - 0.55) / 0.45, 0, 1);
    const angle = Math.atan2(c.vy, c.v);
    // At approach speed ease the nose up in ground effect. Steep, fast or
    // banked arrivals still exceed the gear's limits.
    const flare =
      c.v <= spec.rotate * 1.35 &&
      Math.abs(c.lean) < 0.24 &&
      flightFields.some((f) => onRunway(f, c.x, c.z) && c.y < f.y + 10);
    const pitch = hold ? hold.pitch : flare && elevator < 0 ? -2.1 / c.v : elevator * 0.245;
    c.pitch += (pitch * authority - 0.32 * (1 - authority) - c.pitch) * dt * 2.6;
    const lift = Math.min(pressure, 1 + (c.pitch - angle) * 5.5);
    c.vy += g * (lift * Math.cos(c.lean) - 1) * dt;
    c.vy = Math.min(c.vy, Math.max(0, flightCeiling - c.y));
  } else {
    const taxi = c.landed && c.v >= 10;
    const force =
      input.brake || c.autopilot?.home
        ? -7
        : go > 0 && !taxi
          ? spec.thrust * go - drag
          : -0.75 + 5 * Math.min(go, 0) - drag;
    c.v = Math.max(0, c.v + force * dt);
    if (!c.v && c.autopilot?.home) delete c.autopilot;
    c.a += turn * Math.min(c.v / 4.2, 0.95, 6 / Math.max(1, c.v)) * dt;
    c.pitch += ((!c.landed && c.v >= spec.rotate ? Math.max(0, elevator) * 0.2 : 0) - c.pitch) * dt * 4;
    c.lean *= Math.exp(-dt * 6);
    if (!c.landed && c.pitch > 0.075 && c.v >= spec.rotate && elevator > 0 && !input.brake) {
      c.airborne = true;
      if (c.autopilot) {
        c.autopilot.takeoffPower = go > 0.15;
        c.autopilot.takeoffLift = true;
      }
      c.vy = c.v * Math.sin(c.pitch);
    }
  }
  // Bound the sweep so even fast wing tips cannot jump across a thin pole.
  const steps = Math.max(1, Math.ceil((c.v * dt) / 0.85));
  for (let i = 0; i < steps; i++) {
    c.x += (Math.cos(c.a) * c.v * dt) / steps;
    c.z += (Math.sin(c.a) * c.v * dt) / steps;
    c.y += (c.vy * dt) / steps;
    const ground = height(c.x, c.z);
    if (!c.airborne || c.y <= ground) {
      const paved = flightFields.some((f) => onRunway(f, c.x, c.z) || onApron(f, c.x, c.z));
      if (
        !paved ||
        c.vy < -3.8 ||
        Math.abs(c.lean) > 0.24 ||
        c.pitch < -0.16 ||
        (c.v > spec.rotate * 1.75 && c.airborne)
      )
        return [c];
      if (c.airborne) {
        c.landed = true;
        if (!c.autopilot?.home) delete c.autopilot;
      }
      c.y = ground;
      c.vy = 0;
      c.airborne = false;
    }
    const impact = strikes(w, c, people);
    if (impact) return impact.crew?.length || impact.ticket ? [c, impact] : [c];
  }
  return [];
}

// After braking on the centreline, turn around just inside the apron at
// the destination. Only use A1 at home, keeping the other field's bays free.
export function taxiToApron(w, c, dt, people) {
  const trip = c.ticket;
  const f = fieldById(trip.to);
  const home = f.id === c.field;
  const bay = layout.stands[0];
  const turnAt = home ? bay.z : -5;
  const radius = -bay.x / 2;
  const arc = Math.PI * radius;
  // Distance along the taxi path, zero at the start of the semicircle.
  const s = trip.taxi ?? turnAt - (c.x - f.x) * f.dx - (c.z - f.z) * f.dz;
  const speed = Math.min(4, c.v + 2 * dt, Math.sqrt(4 * Math.max(0, arc - s)));
  const next = Math.min(arc, s + speed * dt);
  const angle = Math.max(0, next) / radius;
  const v = turnAt - Math.min(0, next) - radius * Math.sin(angle);
  // Give the trike's wing extra clearance on the way to A1.
  const offset = home && next < 0 ? 3.5 * Math.sin(Math.PI * clamp(v / bay.z, 0, 1)) ** 2 : 0;
  const point = fieldAt(f, radius * (Math.cos(angle) - 1) - offset, v);
  const a = offset
    ? Math.atan2(point.z - c.z, point.x - c.x)
    : f.stands.plane.a + f.side * (Math.PI - angle);
  if (strikes(w, { ...c, ...point, a }, people, c)) {
    c.v = 0;
    return false;
  }
  Object.assign(c, point, { a, v: next === arc ? 0 : speed, pitch: 0, lean: 0 });
  trip.taxi = next;
  return next === arc;
}

export function flyTicket(w, c, dt, people) {
  // Climb straight out before banking, also on the empty leg home.
  if (!c.autopilot && c.y >= fieldById(c.ticket.from).y + 50) c.autopilot = { home: true };
  return flyAircraft(w, c, c.autopilot ? {} : { go: 1, lift: 1 }, dt, people);
}
