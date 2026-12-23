import { dist, height, hospital, policeStation } from './world.js';
import { report } from './police.js';
import { walkers } from './contacts.js';
import { drive } from './right-of-way.js';
import { addresses, visit, visitPose } from './addresses.js';
import { medicAction, medicCommand, nextCall, updateMedic } from './medic.js';
const spot = (x, z, place) => ({ x, z, y: height(x, z), place, floor: 'G' });
export const meet = spot(-300, 800, 'nightRace');
export const agency = addresses.find(
  (a) => a.type === 'office' && Math.abs(a.x) < 400 && Math.abs(a.z) < 290 && !a.penthouse,
);
export const bankFront = { ...visitPose(agency, -1), place: 'vault' };
export const bases = [
  { ...hospital, place: 'medic' },
  spot(608, 400, 'fireman'),
  { ...policeStation, place: 'constable' },
];
const rendezvous = spot(-600, 1200, 'hideout');
export const night = (w) => w.hour >= 22 || w.hour < 4;
const racePaths = [
  [
    [-400, 800],
    [-400, 600],
    [200, 600],
    [200, 200],
    [-200, 200],
    [-200, 0],
  ],
  [
    [-600, 800],
    [-600, 1200],
    [600, 1200],
    [600, -600],
    [-600, -600],
    [-600, 800],
  ],
].map((a) => a.map(([x, z]) => spot(x, z, 'gate')));
const sites = [
  [-800, 400],
  [400, -800],
  [1200, 200],
  [-400, 1200],
  [-600, -400],
  [800, 600],
  [-1200, -200],
  [600, -1000],
];
export const team = (w) => w.crewJob;
export const member = (w, p) => team(w)?.members.find((v) => v.id === p.id);
export function eventTarget(w, p) {
  const job = p.activity;
  if (!job) return;
  if (job.kind === 'vault') {
    const h = team(w),
      m = member(w, p);
    if (!m) return;
    return h.phase === 'escape' ? rendezvous : bankFront;
  }
  if (job.kind === 'nightRace') return racePaths[job.path][job.n];
  return job.goal;
}
export function eventAction(w, p, c) {
  const j = p.activity;
  if (!j) return;
  if (j.kind === 'vault') {
    const h = team(w),
      m = member(w, p);
    if (!h || !m) return;
    if (h.phase === 'puzzle' && m.role === 1 && visit(p.floor)?.a === agency && dist(p, bankFront) > 3)
      return 'vault';
    if (h.phase === 'bags' && !m.bag && m.role !== 0 && visit(p.floor)?.a === agency) return 'takeBag';
    if (
      h.phase === 'bags' &&
      m.bag &&
      c?.id === m.car &&
      c.driver === p.id &&
      Math.abs(c.v) < 2 &&
      dist(p, bankFront) < 55 &&
      !m.loaded
    )
      return 'loadBag';
    if (
      h.phase === 'escape' &&
      c?.id === m.car &&
      c.driver === p.id &&
      dist(p, rendezvous) < 28 &&
      !p.pursuit
    )
      return 'rally';
    return;
  }
  if (j.role === 0) return medicAction(w, p, c);
  if (
    j.kind === 'nightRace' ||
    !c ||
    c.id !== j.car ||
    Math.abs(c.v) > 2 ||
    c.floor !== 'G' ||
    dist(j.goal, p) > 17
  )
    return;
  return j.stage ? 'handover' : ['', 'extinguish', 'detain'][j.role];
}
function finish(w, p, amount, credit) {
  const j = p.activity;
  if (amount) credit(p, j.id, amount);
  p.missionResult = { at: w.tick, reward: amount };
  // Every patient was paid on delivery. The end of the shift only sums up.
  if (j.role === 0) Object.assign(p.missionResult, { medic: 'shiftOver', reward: j.earned || 0, done: j.done || 0 });
  delete p.activity;
  if (j.kind === 'nightRace') {
    w.rivals = w.rivals?.filter((o) => o.race !== j.id);
    if (w.raceGrid?.id === j.id) delete w.raceGrid;
  }
}
export function abandon(w, p, credit) {
  const j = p.activity;
  if (!j) return;
  if (j.kind === 'vault') {
    const h = team(w);
    if (!h) return delete p.activity;
    if (h.phase === 'plan' && h.members[0].id !== p.id && w.tick <= h.deadline) {
      h.members = h.members.filter((m) => m.id !== p.id);
      delete p.activity;
      resetPlan(h);
      return;
    }
    for (const m of h.members) if (w.players[m.id]) delete w.players[m.id].activity;
    delete w.crewJob;
  } else {
    if (j.role != null) {
      const i = w.cars.findIndex((c) => c.id === j.car && c.loan === p.id && !c.wreck);
      if (i >= 0) {
        const [unit] = w.cars.splice(i, 1);
        if (unit.driver === p.id && !p.rescue)
          Object.assign(p, {
            x: bases[j.role].x,
            z: bases[j.role].z,
            y: height(bases[j.role].x, bases[j.role].z),
            floor: 'G',
            v: 0,
          });
      }
    }
    if (j.kind === 'nightRace' && w.tick < j.start) credit(p, j.id + 'refund', j.bet);
    finish(w, p, 0, credit);
  }
}
function resetPlan(h) {
  h.members.forEach((m, i) => {
    m.role = i;
    m.ready = false;
    m.share = Math.floor(100 / h.members.length);
  });
  h.members[0].share += 100 - h.members.reduce((s, m) => s + m.share, 0);
}
export function eventCommand(w, p, c, key, tools) {
  const { credit, vehicle, free, replace } = tools;
  const job = p.activity;
  if (key === 'abortEvent' && job) {
    abandon(w, p, credit);
    return 'ok';
  }
  if (job?.role === 0) return medicCommand(w, p, c, key, tools);
  if (job && eventAction(w, p, c) === key && job.role != null) {
    if (!job.stage) {
      job.stage = 1;
      job.goal = { ...bases[job.role], place: 'handover' };
      return 'ok';
    }
    const pay = job.reward + Math.round(250 * (1 - Math.min(1, c.damage)));
    w.cars.splice(w.cars.indexOf(c), 1);
    Object.assign(p, {
      x: bases[job.role].x,
      z: bases[job.role].z,
      y: height(bases[job.role].x, bases[job.role].z),
      floor: 'G',
      v: 0,
    });
    finish(w, p, pay, credit);
    return 'paid';
  }
  if (key.startsWith('crew') || job?.kind === 'vault') return bankCommand(w, p, c, key, credit);
  if (job || p.job || p.offer || p.pursuit || p.floor !== 'G') return 'busy';
  if (/^shift[0-2]$/.test(key)) {
    const role = +key.at(-1),
      base = bases[role];
    if (c || dist(base, p) > 20) return 'busy';
    const id = 'duty' + ++w.serial;
    const unit = [0, -10, 10]
      .map((dx) =>
        vehicle(id, role === 1 ? 'boxTruck' : 'suv', base.x + dx, Math.round(base.z / 200) * 200 - 3, 0),
      )
      .find(free);
    if (!unit) return 'busy';
    const open = sites.filter(
      ([x, z]) =>
        !Object.values(w.players).some((o) => o.activity?.goal && dist(o.activity.goal, { x, z }) < 25),
    );
    if (!open.length) return 'busy';
    const [x, z] = open[(w.tick + w.serial * 37) % open.length];
    const goal = spot(x + 24, z - 5, ['', 'extinguish', 'detain'][role]);
    Object.assign(unit, {
      service: role,
      bodyColor: [0xffffff, 0xdb3321, 0x172b48][role],
      driver: p.id,
      loan: p.id,
    });
    w.cars.push(unit);
    Object.assign(p, { x: unit.x, y: unit.y, z: unit.z, v: 0, a: 0 });
    p.activity = { kind: base.place, id, car: id, role, goal, reward: 950 + role * 150 };
    if (role === 0) nextCall(w, p, replace);
    return 'ok';
  }
  if (/^race[01][012]$/.test(key)) {
    const path = +key[4],
      bet = [0, 200, 500][+key[5]];
    if (
      !night(w) ||
      !c ||
      c.driver !== p.id ||
      c.loan ||
      ['bus', 'bike', 'boxTruck', 'flatbed'].includes(c.type) ||
      dist(c, meet) > 32 ||
      Math.abs(c.v) > 2 ||
      w.raceGrid
    )
      return 'busy';
    if (p.cash < bet) return 'poor';
    const id = 'run' + ++w.serial;
    p.cash -= bet;
    p.activity = {
      id,
      car: c.id,
      kind: 'nightRace',
      path,
      n: 0,
      bet,
      start: w.tick + 90,
      police: (w.tick + w.serial) % 3 !== 0,
    };
    w.raceGrid = { id };
    const track = racePaths[path];
    w.rivals = [0, 1, 2].map((i) => ({
      ...vehicle(id + 'r' + i, ['sport', 'mustang', 'fordGT'][i], -298 + i * 6, 798 - i, Math.PI),
      race: id,
      mods: { neon: true, wing: true, nitro: true },
      path: track.map(({ x, z }) => spot(x, z + 2 - i * 2)),
      pace: 19 + i * 3,
    }));
    return 'ok';
  }
  return 'busy';
}
function bankCommand(w, p, c, k, credit) {
  let h = team(w);
  if (k === 'crewJoin') {
    if (
      p.activity ||
      p.job ||
      p.offer ||
      p.pursuit ||
      !c ||
      c.driver !== p.id ||
      c.loan ||
      c.passenger ||
      ['bike', 'bus', 'moto'].includes(c.type) ||
      !Object.values(w.players).some((q) => q.online && q !== p)
    )
      return 'busy';
    if (!h)
      h = w.crewJob = { id: 'vault' + ++w.serial, phase: 'plan', members: [], deadline: w.tick + 18000 };
    if (h.phase !== 'plan' || h.members.length >= 4) return 'busy';
    h.members.push({ id: p.id, name: p.name, car: c.id, model: c.type });
    resetPlan(h);
    p.activity = { kind: 'vault', id: h.id };
    return 'ok';
  }
  const m = member(w, p);
  if (!m || !h) return 'busy';
  const group = h.members;
  const leader = group[0] === m;
  if (h.phase === 'plan') {
    if (k === 'crewSwap' && leader) {
      group.forEach((o) => {
        o.role = (o.role + 1) % group.length;
        o.ready = false;
      });
      return 'ok';
    }
    if (k === 'crewShare' && leader && group.length > 1) {
      const lead =
        m.share === Math.ceil(100 / group.length)
          ? Math.floor(100 / group.length) + 10
          : Math.floor(100 / group.length);
      group.forEach((o) => {
        o.share = o === m ? lead : Math.floor((100 - lead) / (group.length - 1));
        o.ready = false;
      });
      m.share += 100 - group.reduce((s, o) => s + o.share, 0);
      return 'ok';
    }
    if (k === 'crewReady' && c?.id === m.car && c.driver === p.id && group.length >= 2) {
      m.ready = true;
      if (group.every((o) => o.ready && w.cars.some((v) => v.id === o.car && v.driver === o.id))) {
        h.phase = 'puzzle';
        h.code = [0, 1, 2].map((_, i) => (w.tick + 13 * w.serial + i * i) % 3);
        h.progress = 0;
        h.deadline = w.tick + 27000;
      }
      return 'ok';
    }
  } else if (h.phase === 'puzzle' && m.role === 1 && /^crew[012]$/.test(k) && visit(p.floor)?.a === agency) {
    const driver = group.find((q) => !q.role);
    if (
      dist(w.players[driver.id], bankFront) > 55 ||
      !w.cars.some((v) => v.id === driver.car && v.driver === driver.id)
    )
      return 'crewWait';
    if (+k.at(-1) !== h.code[h.progress]) {
      h.progress = 0;
      return 'wrong';
    }
    if (++h.progress === 3) {
      h.phase = 'bags';
      w.alarm = w.tick;
      for (const o of group) report(w, w.players[o.id], bankFront);
    }
    return 'ok';
  } else if (eventAction(w, p, c) === k) {
    if (k === 'takeBag') m.bag = true;
    else if (k === 'loadBag' && c.id === m.car) {
      m.loaded = true;
      if (group.every((o) => !o.role || o.loaded)) h.phase = 'escape';
    } else if (k === 'rally' && c.id === m.car) {
      m.arrived = true;
      if (
        group.every((o) => o.arrived && !w.players[o.id].pursuit && dist(w.players[o.id], rendezvous) < 28)
      ) {
        for (const o of group) finish(w, w.players[o.id], o.share * 120, credit);
        delete w.crewJob;
        return 'paid';
      }
    } else return 'busy';
    return 'ok';
  }
  return 'busy';
}
export function updateEvents(w, p, c, tools) {
  const { credit } = tools;
  const j = p.activity;
  if (!j) return;
  if (
    p.rescue ||
    p.arrest?.stage ||
    p.arrest?.exitUntil > w.tick ||
    (j.kind === 'vault' && (!team(w) || w.tick > team(w).deadline))
  )
    return abandon(w, p, credit);
  if (j.kind === 'vault' && team(w).phase === 'plan') {
    const m = member(w, p);
    if (m && m.car !== c?.id) m.ready = false;
  }
  if (j.role != null && !w.cars.some((o) => o.id === j.car && o.loan === p.id)) return abandon(w, p, credit);
  if (j.role === 0) return updateMedic(w, p, c, tools);
  if (j.kind !== 'nightRace') return;
  if (!c || c.id !== j.car || w.tick - j.start > 9000) return abandon(w, p, credit);
  if (w.tick < j.start) return;
  if (j.police && w.tick === j.start + 540) report(w, p, c);
  const people = w.rivals?.length ? walkers(w) : null;
  for (const r of w.rivals ?? []) {
    if (!r.path.length) continue;
    drive(w, r, r.pace * (1 - w.rain * 0.27), people);
    if (!r.path.length) j.lost = true;
    r.y = height(r.x, r.z);
  }
  if (p.floor === 'G' && dist(p, eventTarget(w, p)) < 24 && ++j.n === racePaths[j.path].length) {
    if (!j.lost) {
      p.bestRun = Math.min(p.bestRun ?? Infinity, w.tick - j.start);
      c.bodyColor = 0x19a8ae;
    }
    finish(w, p, j.lost ? 0 : j.bet * 4 + 300, credit);
  }
}
