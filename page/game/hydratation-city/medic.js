// The paramedic shift. Residents of the city need help, one call after the
// other: drive there, examine, treat, bring the stretcher and go to the
// hospital. Everything lives in the shift of the player (`p.activity`), so
// rooms share it with everybody.
import { roadsideHits } from './contacts.js';
import { dist, height, hospital } from './world.js';

export const treatments = ['bandage', 'splint', 'oxygen'];
// What the patient complains about, in the same order.
export const complaints = ['cut', 'sprain', 'breathless'];
const checkTicks = 60, careTicks = 75;
const reach = 1.9; // to the patient
export const stretcherReach = 26; // from the ambulance
const bay = 17;
const corners = [
  [-800, 400],
  [400, -800],
  [1200, 200],
  [-400, 1200],
  [-600, -400],
  [800, 600],
  [-1200, -200],
  [600, -1000],
].flatMap(([x, z]) => [-12.5, 12.5].map((side) => ({ x, z: z + side, out: Math.sign(side) })));

export const caring = (p) => !!p?.activity?.care;
// On one knee during the treatment and until the next step.
export const kneeling = (p) => caring(p) || !!p?.activity?.kneel;
export const treated = (s) => !!s.known && s.needs.every((k) => s.given.includes(k));
export const unitOf = (w, j) => w.cars.find((c) => c.id === j.car);
const beside = (p, s) =>
  p.floor === 'G' && !p.drone && !p.boat && dist(p, s) < reach && Math.abs(p.y - s.y) < 1.5;
export const stretcherReady = (c, s) =>
  !!c && c.floor === 'G' && Math.abs(c.v) < 0.3 && !c.wreck && !c.sinking && dist(c, s) < stretcherReach;
// Whether the choice of treatment is open.
export const choosing = (p, c) => {
  const j = p.activity, s = j?.patient;
  return !!s && !c && !j.stage && !j.care && !j.load && !!s.known && !treated(s) && beside(p, s);
};
// How far the stretcher is, from 0 to 155 as in the automatic rescues.
export const boarding = (j, tick) => (j.load ? Math.min(155, ((tick - j.load) * 155) / j.loading) : 0);

const hash = (w, salt) => Math.abs(Math.imul(w.tick + w.serial * 7919 + salt * 104729, 2654435761) >> 8);

// The time allowed grows with the way. Driving well spends some 30 points.
const fade = (points, metres) => points / (30 * (45 + (metres * 1.3) / 11));

function admit(w, p, j, { x, z, a, id, state }) {
  const first = hash(w, 3) % 3;
  const patient = {
    x, z, y: height(x, z), a, id,
    state: state ?? 78 + (hash(w, 4) % 18),
    needs: treatments.filter((_, i) => i === first || (hash(w, 5) % 5 < 2 && i === (first + 1) % 3)),
    given: [],
  };
  patient.fade = fade(30, dist(p, patient));
  for (const key of ['care', 'kneel', 'load', 'loading', 'wrong', 'urgent']) delete j[key];
  Object.assign(j, {
    stage: 0,
    patient,
    call: 'call' + ++w.serial,
    since: w.tick,
    goal: { x, y: patient.y, z, floor: 'G', place: 'aid' },
  });
}

// Room for the patient, the paramedic and the stretcher, clear of trees,
// posts and railings.
const roomFor = (w, x, z, a) =>
  [-0.8, 0.8].every(
    (d) => !roadsideHits(w, { type: 'car', x: x - d * Math.sin(a), z: z + d * Math.cos(a), a, floor: 'G' }).length,
  );
const turns = [0, 0.8, -0.8, Math.PI / 2];
const lying = (w, { x, z, a }) => turns.map((turn) => a + turn).find((a) => roomFor(w, x, z, a));
// The first free stretch of pavement after the corner of a block.
function corner(w, { x, z, out }) {
  for (let d = 24; d < 70; d += 3) if (roomFor(w, x + out * d, z, 0)) return { x: x + out * d, z };
}

export function nextCall(w, p, replace) {
  const j = p.activity, last = j.patient;
  const others = Object.values(w.players).filter((o) => o !== p && o.online);
  const clear = (q) =>
    dist(q, p) > 90 &&
    (!last || dist(q, last) > 60) &&
    !others.some((o) => dist(o, q) < 30 || (o.activity?.goal && dist(o.activity.goal, q) < 25));
  // Whoever is walking along a street, away from the zebra crossing.
  const residents = w.people.filter(
    (n) =>
      n.id &&
      [undefined, 'shops', 'nova'].includes(n.route) &&
      !n.fall && !n.officer && !n.panic && !n.contract && !(n.surrenderUntil > w.tick) &&
      (n.route || Math.abs(n.x + 200) > 14) &&
      clear(n) &&
      lying(w, n) !== undefined,
  );
  const places = corners.map((q) => corner(w, q)).filter((q) => q && clear(q));
  if (residents.length && (hash(w, 1) % 5 < 3 || !places.length)) {
    const n = residents[hash(w, 2) % residents.length];
    admit(w, p, j, { ...n, a: lying(w, n) });
    replace(w, n);
  } else {
    const at = places.length ? places[hash(w, 2) % places.length] : corners[hash(w, 2) % corners.length];
    admit(w, p, j, { ...at, a: hash(w, 6) % 2 ? Math.PI : 0, id: 300 + (hash(w, 7) % 60) });
  }
}

export function medicAction(w, p, c) {
  const j = p.activity, s = j.patient;
  if (!s) return;
  if (j.stage)
    return c?.id === j.car && c.driver === p.id && Math.abs(c.v) < 2 && c.floor === 'G' && dist(c, hospital) < bay
      ? 'deliverPatient'
      : undefined;
  if (c || j.care || j.load || !beside(p, s)) return;
  if (!s.known) return 'aid';
  return treated(s) && stretcherReady(unitOf(w, j), s) ? 'loadPatient' : undefined;
}

// Kneel at the nearer side of the patient, if there is room.
function kneel(w, p, s, place) {
  const u = Math.cos(s.a), v = Math.sin(s.a);
  const near = (p.x - s.x) * -v + (p.z - s.z) * u > 0 ? 1 : -1;
  for (const side of [near, -near]) {
    const x = s.x - 0.3 * u - 0.82 * side * v, z = s.z - 0.3 * v + 0.82 * side * u;
    if (place(w, p, { x, z, y: p.y, floor: 'G', a: Math.atan2(-side * u, side * v) }, 0)) break;
  }
  p.a = Math.atan2(s.z - 0.3 * v - p.z, s.x - 0.3 * u - p.x);
  p.v = 0;
  p.activity.kneel = true;
}

export function medicCommand(w, p, c, key, { credit, replace, place }) {
  const j = p.activity, s = j.patient, treat = /^care([0-2])$/.exec(key);
  if (!s) return 'busy';
  if (treat) {
    const kind = treatments[+treat[1]];
    if (!choosing(p, c) || s.given.includes(kind)) return 'busy';
    j.care = { kind, at: w.tick };
    delete j.wrong;
    kneel(w, p, s, place);
    return 'ok';
  }
  if (medicAction(w, p, c) !== key) return 'busy';
  if (key === 'aid') {
    j.care = { kind: 'check', at: w.tick };
    kneel(w, p, s, place);
  } else if (key === 'loadPatient') {
    j.load = w.tick;
    // The team walks. A short way takes as long as in the other rescues.
    j.loading = Math.round(155 * Math.max(1, dist(unitOf(w, j), s) / 10));
  } else {
    const pay = 700 + Math.round(dist(s, hospital) * 0.4 + 5 * s.state) + 80 * Math.min(5, j.streak || 0);
    j.done = (j.done || 0) + 1;
    j.streak = (j.streak || 0) + 1;
    j.earned = (j.earned || 0) + pay;
    credit(p, j.id + ':' + j.done, pay);
    p.missionResult = { at: w.tick, reward: pay, medic: 'medicPaid' };
    // The workshop of the hospital looks after the ambulance.
    c.damage = 0;
    delete c.dents;
    delete c.impact;
    nextCall(w, p, replace);
    return 'paid';
  }
  return 'ok';
}

// Somebody lying in the street comes before a call that was not reached yet.
function emergency(w, p, j, s) {
  return w.people.find(
    (n) =>
      n.fall?.fatal && w.tick - n.fall.tick >= 45 && n.floor === 'G' && !n.contract && n.route !== 'bar' &&
      n.fall.by !== p.id && dist(n, p) < 450 && dist(n, p) < dist(s, p) + 150 &&
      !Object.values(w.players).some((o) => o !== p && o.activity?.goal && dist(o.activity.goal, n) < 3),
  );
}

export function updateMedic(w, p, c, { replace }) {
  const j = p.activity;
  if (!j.patient) return nextCall(w, p, replace);
  const s = j.patient, unit = unitOf(w, j);
  if (j.care) {
    if (c || p.fall || !beside(p, s)) delete j.care;
    else if (w.tick - j.care.at >= (j.care.kind === 'check' ? checkTicks : careTicks)) {
      const { kind } = j.care;
      delete j.care;
      if (kind === 'check') s.known = true;
      else if (s.needs.includes(kind)) {
        s.given.push(kind);
        s.state = Math.min(100, s.state + 6);
      } else {
        s.state -= 9;
        j.wrong = w.tick;
      }
      // A treated patient can wait for the ambulance.
      if (treated(s)) s.fade /= 4;
    }
  }
  if (j.kneel && (c || p.fall || treated(s) || !beside(p, s))) delete j.kneel;
  if (j.load) {
    if (!stretcherReady({ ...unit, v: 0 }, s)) delete j.load;
    else {
      unit.v = 0;
      if (w.tick - j.load >= j.loading) {
        delete j.load;
        j.stage = 1;
        j.goal = { ...hospital, y: height(hospital.x, hospital.z), place: 'deliverPatient' };
        s.fade = fade(15, dist(s, hospital));
      }
    }
    return;
  }
  if (!j.stage && !s.known && !j.care && w.tick % 15 === 0 && dist(p, s) > 60) {
    const n = emergency(w, p, j, s);
    if (n) {
      admit(w, p, j, { x: n.x, z: n.z, a: n.fall.a, id: n.id, state: 66 });
      j.urgent = w.tick;
      return replace(w, n);
    }
  }
  if (!j.care) s.state -= s.fade;
  // Every bump is felt in the back.
  if (j.stage && unit.impact && unit.impact.tick !== j.bump && w.tick - unit.impact.tick < 3) {
    j.bump = unit.impact.tick;
    s.state -= Math.min(20, unit.impact.speed * 0.9);
  }
  if (s.state > 0) return;
  j.streak = 0;
  p.missionResult = { at: w.tick, reward: 0, medic: 'medicLost' };
  nextCall(w, p, replace);
}
