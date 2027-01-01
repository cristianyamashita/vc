// When somebody has something to say. This compares two moments of the world, so
// it changes nothing in it and works the same alone and in a room. Each cue has
// the lines that fit, who says them and how urgent it is; voices.js decides
// whether they are heard. No sound and no page here.
import { aboard } from './aviation.js';
import { bodyOf, sexOf } from './character.js';
import { occupiedCar } from './core.js';
import { airborne } from './footing.js';
import { gestureOf } from './gestures.js';
import { isIndoors } from './house-plan.js';
import { placeOf } from './manhunt.js';
import { complaints, treatments } from './medic.js';
import { funRide, rideClock } from './pier.js';
import { sandUnder } from './sand.js';
import { swimming } from './seafront.js';
import { trainingOf } from './training.js';
import { available, costOf, taskById } from './tutor-tasks.js';
import { depthOf, dist } from './world.js';

const { abs, cos, sin } = Math;
const second = 30;
const you = (...n) => n.map((i) => 'you' + i), cop = (...n) => n.map((i) => 'cop' + i), ped = (...n) => n.map((i) => 'ped' + i);
const hq = (n) => ['hq' + n], tour = (...n) => n.map((i) => 'tour' + i), aid = (...n) => n.map((i) => 'aid' + i);
const showy = ['ferrari', 'lamborghini', 'huracan', 'fordGT', 'supra', 'gtr', 'rx7', 'mustang', 'boss', 'zagato', 'etype', 'singer', 'dawn', 'atlantic', 'bentayga', 'roadster'];

// Everybody keeps one voice.
export const voiceOf = (n) => {
  const id = n.cast ?? n.id, sex = sexOf(id);
  return n.officer ? 'police-' + sex : 'person-' + sex + (Math.floor(abs(id)) % 2);
};
export const ownVoice = (p) => 'player-' + bodyOf(p.hair);
// Both halves of a conversation, by voice.
const chats = [
  ['person-f0', 'person-m0', 1], ['person-m1', 'person-f1', 3], ['person-m0', 'person-f0', 5],
  ['person-f1', 'person-m1', 7], ['person-f0', 'person-m1', 9], ['person-m0', 'person-f1', 11],
];
const calls = { 'person-m0': [1], 'person-m1': [2, 5], 'person-f0': [3, 6], 'person-f1': [4] };

const moment = (w, p, car, craft) => {
  const ride = funRide(w, p)?.kind, jump = airborne(w, p), act = gestureOf(w, p), training = trainingOf(w, p), chase = p.pursuit;
  return {
    id: p.id, tick: w.tick, car: car?.id, drives: car?.driver === p.id, stolen: car?.stolen === p.id, kmh: car ? abs(car.v) * 3.6 : 0,
    bump: car?.impact?.tick, dents: car?.damage || 0, sinking: !!car?.sinking, nitro: car?.nitroUntil > w.tick, lap: car?.bestLap,
    hit: p.hitAt, harm: p.damage || 0, fall: p.fall?.tick, grip: p.grip?.at, out: p.dischargedAt, chase: !!chase, active: chase?.active || 0, order: chase?.order,
    attack: chase?.attackAt, escaped: p.escapedAt, fined: p.fined?.at, stage: p.arrest?.stage, exit: p.arrest?.stage ? undefined : p.arrest?.exitUntil,
    alarm: w.alarm, cash: p.cash, job: p.job?.id, reward: p.job?.reward || 0, result: p.missionResult?.at, race: p.activity?.kind === 'nightRace',
    cup: p.cupResult?.at, homes: (p.homes?.length || 0) + (p.deeds?.length || 0), bought: p.purchase, toast: p.toastUntil, act: act?.kind, actAt: act?.at,
    boat: !!p.boat, flies: craft?.renter === p.id && !!craft.airborne, craft: craft?.id, ride: ride && !rideClock(ride, w.tick).waiting ? ride : undefined,
    jump: !!jump, leapt: jump && jump.vy > 0 ? jump.at : undefined, climb: !!p.climb, y: p.y, wet: swimming(p) || depthOf(p) > 0.55, rain: w.rain, hour: w.hour, over: training?.over,
    known: p.activity?.patient?.known, wrong: p.activity?.wrong, given: p.activity?.patient?.given.length || 0, jolt: p.activity?.bump, call: p.activity?.call,
  };
};

// env: guide (the tutor), tour (its settings), aim(), shared, welcomed and the
// events of the page since the last look.
export function cues() {
  let was, people = new Map(), cars = new Map(), reason = null;
  let idle = 0, hiding = 0, stuck = 0, ran = 0, peak = 0, turn = 0, tours = null, way = 'away', greeted = false;
  return (w, p, env = {}) => {
    const out = [], car = occupiedCar(w, p), craft = aboard(w, p), now = moment(w, p, car, craft), events = env.events || [];
    if (was && was.id === now.id && now.tick === was.tick && !events.length) return out;
    const residents = w.people || [], old = was, before = { people, cars }, passed = old ? now.tick - old.tick : 0;
    const near = residents.filter((n) => abs(n.x - p.x) < 60 && abs(n.z - p.z) < 60 && abs(n.y - p.y) < 14);
    people = new Map(near.map((n) => [n.id, {
      panic: !!n.panic && !n.panic.calm, struck: n.struckAt, brawl: !!n.brawl, phoning: n.phoning !== undefined, hit: n.hitAt, dead: !!n.fall?.fatal, robbed: n.robbedUntil, says: n.says?.at, warn: n.warnAt,
    }]));
    cars = new Map(w.cars.filter((c) => dist(c, p) < 16).map((c) => [c.id, c.ai && c.slain === undefined]));
    was = now;
    const fresh = !old || old.id !== now.id || passed < 0 || passed > 3 * second;
    if (fresh) {
      idle = hiding = stuck = ran = peak = 0;
      reason = null;
      way = env.guide?.way ?? 'away';
    }
    const since = (key) => !fresh && now[key] !== undefined && now[key] !== old[key];
    const began = (key) => !fresh && now[key] && !old[key], ended = (key) => !fresh && !now[key] && old[key];
    const cue = (key, say, more) => void out.push({ key, say, gap: 5, rank: 1, ...more });
    const guide = env.guide && env.guide.way !== 'away' && (env.guide.way !== 'foot' || dist(env.guide, p) < 25) ? env.guide : null;
    const me = (key, say, more) => cue(key, say, { who: 'you', pack: ownVoice(p), ...more });
    const friend = (key, say, more) => guide && cue(key, say, { who: 'guide', pack: guide.who, at: guide.way === 'foot' ? guide : undefined, name: guide.who, ...more });
    // With company, the two of them take turns.
    const either = (key, mine, theirs, more) => (guide && turn++ % 2 === 0 ? friend(key, theirs, more) : me(key, mine, more));
    const officer = (n, key, say, more) => n && cue(key, say, { who: 'cop', pack: voiceOf(n), at: n, far: 48, ...more });
    const person = (n, key, say, more) => n && cue(key, say, { who: 'ped', pack: voiceOf(n), at: n, far: 30, ...more });
    const closest = (list, reach) => {
      let best, least = reach;
      for (const n of list) {
        const d = dist(n, p);
        if (d < least) [best, least] = [n, d];
      }
      return best;
    };
    const standing = near.filter((n) => !n.fall), cops = standing.filter((n) => n.officer), others = standing.filter((n) => !n.officer && n.id !== 0 && !n.guest);
    const foot = !car && !craft && !p.boat && !p.drone && !p.rescue && !p.hospitalUntil && !p.fall && !p.arrest?.stage;
    const inside = isIndoors(p), speed = abs(p.v || 0);

    // What the page reports, also from a menu.
    if (events.includes('poor')) me('poor', you(41, 42), { gap: 20 });
    if (events.includes('cutDone') || events.includes('lookDone')) me('look', you(52), { gap: 30, wait: 0.8 });
    if (events.includes('photoSaved')) friend('photo', tour(23), { gap: 60, wait: 0.7 });
    guided();
    if (fresh) return out;

    // ------------------------------------------------- Behind the wheel
    const taken = now.car && now.car !== old.car && now.drives && now.stolen, driven = taken && before.cars.get(now.car);
    if (taken && driven) {
      me('steal', you(1, 2, 3), { rank: 3 });
      const owner = { id: car.id.length * 7 + (now.tick % 97), x: car.x, z: car.z, y: car.y };
      person(owner, 'robbedCar', ped(8, 9, 10), { rank: 3, wait: 1.5, far: 60 });
    } else if (taken && car.type !== 'bus') me('found', you(4, 5), { wait: 0.8, gap: 40 });
    if (taken) reason = { say: hq(1), until: now.tick + 60 * second };
    if (now.car && now.car === old.car) {
      const blow = since('bump') ? car.impact.speed : 0;
      if (blow > 6) either('crash', you(6, 7, 8), tour(18, 19), { gap: 14, wait: 0.7, rank: 2 });
      if (blow > 9) person(closest(others, 20), 'witness', ped(13, 14), { gap: 20, wait: 1.6 });
      if (now.dents >= 0.85 && old.dents < 0.85) me('blow', you(10), { rank: 3, gap: 20, wait: 0.5 });
      else if (now.dents >= 0.6 && old.dents < 0.6) me('wreck', you(9), { rank: 2, gap: 30, wait: 0.6 });
      if (began('sinking')) me('sink', you(12), { rank: 4 });
      if (now.drives && began('nitro')) me('fast', you(13, 14), { gap: 45, wait: 0.4 });
      else if (now.drives && now.kmh > 100 && old.kmh <= 100) me('fast', you(13, 14), { gap: 150, chance: 0.4 });
      // Not while the friend is the one who drives.
      if (!env.steers && now.kmh > 130 && old.kmh <= 130) friend('slow', tour(17), { gap: 70, wait: 1 });
      stuck = now.drives && speed < 1.2 && abs(car.throttle || 0) > 0.3 && sandUnder(car) ? stuck + passed : 0;
      if (stuck > 1.2 * second) me('sand', you(11), { gap: 90 });
      if (now.lap !== undefined && now.lap < (old.lap ?? Infinity) && old.lap !== undefined) me('record', you(46), { rank: 2 });
      if (now.drives && speed > 7)
        person(others.find((n) => !n.panic && abs(n.y - p.y) < 2 && dist(n, p) < 6 && beside(car, n) < 2.7), 'miss', ped(11, 12), { gap: 9 });
      if (now.drives && speed < 9 && showy.includes(car.type)) person(closest(others, 9), 'admire', ped(17), { gap: 120, chance: 0.5 });
    } else stuck = 0;

    // --------------------------------------------------- Pain and hospital
    const dying = p.fall?.fatal || p.rescue || p.hospitalUntil;
    const punched = p.dazeAt === p.hitAt;
    if (since('hit') && !dying) punched ? me('punched', you(17, 66), { rank: 3, gap: 5 }) : me('hit', you(15, 16, 17), { rank: 4, gap: 3 });
    if (now.harm > 0.65 && old.harm <= 0.65 && !dying) me('weak', you(18, 19), { gap: 40, wait: 2.5, rank: 2 });
    if (since('fall') && now.fall && !dying && !(now.tick - (now.hit ?? -99) < 8)) {
      const tackled = cops.concat(near).find((n) => now.tick - n.lunge < 12);
      if (tackled) officer(tackled, 'down', cop(14), { rank: 3, wait: 0.7 });
      else if (p.fall.out) me('oof', you(66), { rank: 4 });
      else if (!p.fall.own) me('knocked', you(20, 21), { rank: 4, wait: 0.25 });
      else me('oof', you(66), { rank: 4 });
    }
    if (since('out')) either('healed', you(23, 24), tour(22), { rank: 3, wait: 1.6 });
    // A drop is told from the highest point since the feet left the ground.
    if (now.jump) peak = Math.max(old.jump ? peak : now.y, now.y);
    else if (old.jump && !now.wet && foot) {
      if (peak - now.y > 3.2) me('high', you(22), { rank: 3, gap: 10 });
      else if (peak - now.y > 2) me('oof', you(66), { rank: 2, gap: 3 });
    }
    if (since('leapt') && !now.wet) me('hup', you(64), { rank: 0, gap: 4, chance: 0.5 });
    if (began('climb')) me('climb', you(65), { rank: 0, gap: 6 });
    if (foot && speed > 3.4) ran += passed;
    else {
      if (ran > 18 * second && foot) me('breath', you(67), { rank: 0, gap: 60 });
      ran = 0;
    }

    // -------------------------------------------------------- The police
    const chase = p.pursuit, units = w.cars.filter((c) => c.police && c.police !== 'off' && !c.wreck && dist(c, p) < 60);
    if (since('alarm') && now.alarm > now.tick - 90) reason = { say: hq(4), until: now.tick + 60 * second };
    if (began('chase')) {
      either('cops', you(25, 26), tour(20), { rank: 2, wait: 2.4, gap: 30 });
      const robbery = near.some((n) => n.robbedUntil > now.tick + 58 * second);
      const shots = w.shots?.some((s) => s.by === p.id && now.tick - s.tick < 20 * second);
      // Without a robbery or a shot, all they know is how the suspect moves.
      const seen = car ? 7 : 6;
      reason ??= { say: hq(robbery ? 2 : shots ? 3 : seen), until: now.tick + 60 * second };
    }
    if (chase) {
      const cop1 = closest(cops.filter((n) => n.duty === p.id), 42), dead = near.find((n) => n.officer && n.fall?.fatal && before.people.get(n.id)?.dead === false);
      const unit = car && closest(units.filter((c) => c.police === p.id && !c.path && !c.out), 38);
      if (unit && speed > 4) cue('pull', cop(4, 5), { who: 'cop', pack: 'police-' + (unit.id.charCodeAt(unit.id.length - 1) % 2 ? 'm' : 'f'), at: unit, far: 80, gap: 11, rank: 2 });
      if (since('attack') && cop1) officer(cop1, 'shots', cop(9, 10), { gap: 12, rank: 3, wait: 0.5 });
      else if (p.weapon && cop1?.warnAt !== undefined) {
        if (now.tick - cop1.warnAt > 48 && now.tick - (now.attack ?? -999) > 6 * second) officer(cop1, 'last', cop(8), { gap: 9, rank: 3 });
        else officer(cop1, 'drop', cop(6, 7), { gap: 6, rank: 2 });
      } else if (cop1 && foot && now.order === 'stop' && dist(cop1, p) < 27) officer(cop1, 'halt', cop(1, 2, 3), { gap: 5, rank: 2 });
      else if (cop1 && foot && now.order && speed > 2) officer(cop1, 'run', cop(12, 13), { gap: 7, rank: 2 });
      if (now.grip && now.grip !== old.grip) officer(near.find((n) => n.id === p.grip.by), 'grip', cop(2, 13), { gap: 5, rank: 3 });
      if (dead) reason = { say: hq(8), until: now.tick + 20 * second };
      if (old.chase && now.active > old.active && old.active > 0) reason ??= { say: hq(5), until: now.tick + 12 * second };
      if (old.chase && !!now.car !== !!old.car) reason ??= { say: hq(now.car ? 7 : 6), until: now.tick + 10 * second };
      if (now.tick % 15 < passed) {
        const place = placeOf(p), covered = place.room || place.house || place.roof || place.garden;
        if (covered && cop1) officer(cop1, 'inside', cop(place.roof ? 20 : 19), { gap: 45, rank: 1 });
        hiding = foot && covered && speed < 0.6 && chase.nearest > 7 && chase.nearest < 70 ? hiding + 1 : 0;
        if (hiding > 7) me('hide', you(27, 28), { gap: 50 });
      }
    } else hiding = 0;
    for (const n of near)
      if (n.officer && !n.fall?.fatal && n.hitAt !== before.people.get(n.id)?.hit && before.people.has(n.id))
        n.dazeAt === n.hitAt ? officer(n, 'copPunched', cop(13), { rank: 3, gap: 7, wait: 0.4 }) : officer(n, 'copHit', cop(11), { rank: 3, gap: 4 });
    if (since('escaped')) {
      officer(closest(cops, 75), 'lost', cop(21, 22), { rank: 2, far: 80 });
      reason = { say: hq(9), until: now.tick + 12 * second };
      either('free', you(29, 30), tour(21), { rank: 2, wait: 3 });
    }
    if (since('stage') || ended('stage')) {
      const mate = p.arrest?.cop && residents.find((n) => n.id === p.arrest.cop);
      if (now.stage === 'hands') me('caught', you(31, 32), { rank: 4, wait: 0.5 });
      if (now.stage === 'floor') officer(mate, 'down', cop(14), { rank: 3, wait: 0.3 });
      if (now.stage === 'cuff') officer(mate, 'cuff', cop(15, 16), { rank: 4 });
      if (now.stage === 'board') officer(mate, 'board', cop(17, 18), { rank: 4 });
      if (now.stage === 'drive') reason = { say: hq(10), until: now.tick + 10 * second };
    }
    if (since('fined')) officer(closest(cops, 30), 'fine', cop(23), { rank: 3 });
    if (since('exit')) {
      cue('release', cop(23, 24), { who: 'cop', pack: 'police-' + (now.tick % 2 ? 'm' : 'f'), at: { x: p.x, y: p.y, z: p.z }, far: 40, rank: 3, wait: 0.6 });
      me('fresh', you(33, 34), { rank: 2, wait: 5 });
    }
    // The radio of a patrol car tells why they are coming, once one is close.
    if (reason && now.tick > reason.until) reason = null;
    const set = reason && closest(units, 45);
    if (set) {
      cue('hq', reason.say, { who: 'hq', pack: 'dispatch', at: set, far: 55, gap: 4, rank: 2 });
      reason = null;
    }
    if (!chase && foot && !p.weapon && now.tick % 15 < passed) officer(closest(cops.filter((n) => !n.duty && !n.unit), 4.5), 'beat', cop(25, 26), { gap: 100, rank: 0 });

    // ----------------------------------------------- People on the street
    for (const n of others) {
      const saw = before.people.get(n.id);
      if (!saw) continue;
      if (n.robbedUntil > (saw.robbed ?? 0) && dist(n, p) < 6) {
        me('rob', you(35, 36), { rank: 3 });
        person(n, 'victim', ped(5, 6), { rank: 3, wait: 1.7 });
        person(n, 'robbed', ped(7), { rank: 2, wait: 5 });
      } else if (n.struckAt !== undefined && n.struckAt !== saw.struck && !n.fall) {
        // "Are you out of your mind?" from whoever hits back, "Whoa!" from the others.
        person(n, n.brawl ? 'dared' : 'struck', n.brawl ? ped(12) : ped(11, 12), { rank: 2, gap: 9, wait: 0.35 });
      } else if (n.phoning !== undefined && !saw.phoning) person(n, 'phoning', ped(4), { rank: 3, gap: 20, wait: 0.6, far: 40 });
      else if (n.panic?.far && !saw.panic) person(n, 'fight', ped(2, 14), { gap: 14, wait: 0.8, chance: 0.6 });
      else if (n.panic && !n.panic.calm && !saw.panic) person(n, 'panic', ped(1, 2, 3, 4), { gap: 2.2, rank: 2, wait: 0.35, far: 48 });
    }
    if (now.act !== old.act || now.actAt !== old.actAt) {
      if (now.act === 'wave') {
        me('wave', you(53, 54), { rank: 2 });
        person(closest(others, 9), 'greet', ped(15, 16), { wait: 1.6, gap: 3 });
      }
      if (now.act === 'dance') either('dance', you(55), tour(24), { wait: 0.8, gap: 20 });
    }
    const talking = foot && !chase && closest(others.filter((n) => n.habit?.stage === 'stay' && ['chat', 'call'].includes(n.habit.kind)), 9);
    if (talking) {
      const { kind, until } = talking.habit, mate = kind === 'chat' && residents.find((n) => n.id === talking.habit.with);
      if (kind === 'call') person(talking, 'call' + talking.id + until, calls[voiceOf(talking)].map((i) => 'call' + i), { gap: Infinity, rank: 0, far: 14 });
      else if (mate) {
        const fits = chats.find(([a, b]) => a === voiceOf(talking) && b === voiceOf(mate)) ?? chats.find(([a, b]) => b === voiceOf(talking) && a === voiceOf(mate));
        const [first, reply] = fits?.[0] === voiceOf(talking) ? [talking, mate] : [mate, talking];
        if (fits) person(first, 'chat' + Math.min(talking.id, mate.id) + ':' + Math.floor(until / 900), ['chat' + fits[2]], {
          gap: Infinity, rank: 0, far: 14, then: { who: 'ped', pack: voiceOf(reply), at: reply, say: ['chat' + (fits[2] + 1)], far: 16, rank: 0 },
        });
      }
    }
    if (now.rain > 0.14 && old.rain <= 0.14 && !inside) {
      if (foot) either('rain', you(57), tour(25), { gap: 100, wait: 1 });
      person(closest(others, 20), 'umbrella', ped(18), { gap: 100, wait: 4 });
    }
    for (const n of near)
      // Nobody has recorded the tenants, their words are only written.
      if (n.guest && n.guest.role !== 'tenant' && n.says && n.says.at !== before.people.get(n.id)?.says && before.people.has(n.id) && n.floor === p.floor)
        cue('guest' + n.id, [n.says.line], { who: 'guest', pack: 'resort', at: n, far: 20, gap: 0, rank: 2, sex: sexOf(n.cast ?? n.id) });

    // ------------------------------------------------- Work, races, money
    const { missionResult: result } = p, medic = result?.medic;
    if (since('result')) {
      if (old.race && !now.race) me('race', result.reward ? you(45) : you(47), { rank: 2, wait: 0.4 });
      else if (medic === 'medicLost' || (!medic && !result.reward && !dying)) me('failed', you(40), { rank: 2, wait: 0.8, gap: 10 });
      else if (!medic) me('paid', you(37, 38, 39), { rank: 2, wait: 0.5, gap: 10 });
    } else if (old.job && now.job !== old.job && old.reward > 0 && now.cash >= old.cash + old.reward) me('paid', you(37, 38, 39), { rank: 2, wait: 0.5, gap: 10 });
    if (since('cup')) me('race', you(45), { rank: 2, wait: 0.4 });
    if (now.homes > old.homes || since('bought')) me('mine', you(43, 44), { rank: 2, wait: 0.8 });
    if (since('over') && now.over) {
      const s = trainingOf(w, p);
      if (s.record && s.total > 40) me('range', you(46), { wait: 1 });
      else if (s.total >= 80) me('range', you(48), { wait: 1 });
      else if (s.total < 55) me('range', you(49), { wait: 1 });
    }
    if (since('toast')) me('snack', p.barItem === 'apple' || p.barItem === 'sandwich' ? you(50) : you(51, 50), { wait: 1.4, gap: 15 });
    patients();

    // ------------------------------------------------------ Here and there
    if (began('wet')) me('cold', you(56), { gap: 90, wait: 0.5 });
    if (began('ride') && ['coaster', 'tower', 'ship'].includes(now.ride)) me('ride', you(58), { rank: 2, wait: now.ride === 'tower' ? 11.2 : now.ride === 'coaster' ? 21 : 9 });
    if (ended('ride') && ['coaster', 'tower', 'ship'].includes(old.ride)) me('again', you(59), { wait: 0.8, gap: 30 });
    if (began('flies')) me('fly', you(60), { gap: 60, wait: 1 });
    if (ended('flies') && now.craft === old.craft) me('land', you(61), { gap: 60, wait: 1, rank: 2 });
    if (now.hour >= 19 && old.hour < 19 && !inside) friend('night', tour(26), { gap: 300, wait: 2 });
    idle = foot && speed < 0.1 && !now.act && !chase && !p.job && !p.activity ? idle + passed : 0;
    if (idle > 75 * second) {
      idle = 0;
      either('idle', you(62, 63), tour(27, 28), { rank: 0, gap: 200 });
    }
    return out;

    // The tutor, from the first hello.
    function guided() {
      const { tour: t } = env;
      if (!t) return;
      const mark = { met: t.met, hidden: t.hidden, task: t.task, done: t.done.length }, last = tours;
      tours = mark;
      const talk = (key, say, more) => cue(key, say, { who: 'guide', pack: t.who, at: guide?.way === 'foot' ? guide : undefined, name: t.who, rank: 2, ...more });
      if (!t.met && !t.hidden && env.welcomed !== false && !greeted) {
        greeted = true;
        talk('hello', tour(1), { wait: 1.5, patience: 20 });
      }
      if (last && t.met && !t.hidden && (!last.met || last.hidden)) talk('hello', tour(2));
      else if (last && t.hidden && !last.hidden) talk('bye', tour(3));
      else if (last && t.hidden) return;
      else if (last && mark.done > last.done && last.task && !t.task) {
        const all = available(!!env.shared).every((task) => t.done.includes(task.id));
        talk('done', all ? tour(9) : tour(6, 7, 8), { wait: 0.6, gap: 3 });
      } else if (last && t.task && t.task !== last.task) {
        const task = taskById(t.task), aim = env.aim?.();
        if (task && costOf(task, p) > p.cash) talk('choice', tour(11), { wait: 0.4 });
        else if (aim && foot && dist(aim, p) > 400) talk('choice', tour(10), { wait: 0.4 });
        else talk('choice', tour(4, 5), { wait: 0.3, gap: 8 });
      }
      const next = env.guide?.way ?? 'away', came = !fresh && next !== way && way !== 'away' ? next : '';
      way = next;
      if (came === 'car') friend('aboard', tour(12), { gap: 240, wait: 1.2, chance: 0.7 });
      if (came === 'pillion') friend('aboard', tour(13), { gap: 120, wait: 1 });
      if (came === 'boat') friend('aboard', tour(14), { gap: 120, wait: 1.5 });
      if (came === 'air') friend('aboard', tour(15), { gap: 120, wait: 1.5 });
      if (came === 'lift') friend('aboard', tour(16), { gap: 120, wait: 6 });
    }
    // The patients of a paramedic shift.
    function patients() {
      const s = p.activity?.role === 0 && p.activity.patient;
      const voice = (o) => ({ who: 'aid', pack: 'patient-' + sexOf(Math.floor(o.id)), at: car ? undefined : o, far: 34, rank: 3 });
      if (medic === 'medicPaid' && since('result')) cue('thanks', aid(11), { who: 'aid', pack: now.tick % 2 ? 'patient-m' : 'patient-f', rank: 3, wait: 0.4 });
      if (!s) return;
      if (!s.known && !p.activity.care && dist(s, p) < 24 && !p.activity.stage) cue('help' + now.call, aid(1), { ...voice(s), gap: Infinity });
      if (now.call !== old.call) return;
      if (now.known && !old.known) {
        const need = treatments.findIndex((kind) => s.needs.includes(kind) && !s.given.includes(kind));
        cue('pain', { cut: aid(2, 3), sprain: aid(4, 5), breathless: aid(6, 7) }[complaints[need]] ?? aid(9), voice(s));
      }
      if (since('wrong') && now.wrong) cue('pain', aid(8), voice(s));
      if (now.given > old.given) {
        const left = treatments.findIndex((kind) => s.needs.includes(kind) && !s.given.includes(kind));
        cue('pain', left < 0 ? aid(9) : [aid(2, 3), aid(4, 5), aid(6, 7)][left], voice(s));
      }
      if (since('jolt')) cue('bumps', aid(10), { ...voice(s), at: undefined, gap: 9 });
    }
  };
}
// How far to the side of a car somebody is.
const beside = (c, n) => {
  const x = n.x - c.x, z = n.z - c.z, along = x * cos(c.a) + z * sin(c.a);
  return abs(along) > 5 ? Infinity : abs(z * cos(c.a) - x * sin(c.a));
};
