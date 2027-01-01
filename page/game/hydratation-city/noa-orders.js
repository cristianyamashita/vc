// Transient orders belong to the solo session, never to a saved car.
import { driver, move, occupiedCar, rearShot, salePrice } from './core.js';
import { isCar, isHeavy } from './drivetrain.js';
import { closestYard, dist } from './world.js';
import { strike } from './blows.js';
import { createValet } from './valet.js';

const { abs, atan2, cos, sin, min, max } = Math;
const angle = (a, b) => atan2(b.z - a.z, b.x - a.x);
const wrap = (a) => atan2(sin(a), cos(a));
const available = (c) => isCar(c) && !isHeavy(c) && c.floor === 'G' && !c.driver && !c.passenger &&
  !c.ai && !c.police && !c.owner && !c.stolen && !c.loan && !c.sale && !c.exhibit && !c.cargo &&
  !c.wreck && !c.breakdown && !c.rebuild && !c.sinking && !c.carrier && !c.ramp && abs(c.v) < 1 && salePrice(c) >= 10000;

function find(w, p) {
  if (p.job || p.offer || p.activity || p.floor !== 'G') return;
  let best, score = 0;
  for (const c of w.cars) {
    if (!available(c)) continue;
    const value = salePrice(c) / (100 + dist(c, p));
    if (value > score) [best, score] = [c, value];
  }
  return best;
}

// `say` tells how she is getting on with the cars, `options` which streets to take.
export function noaOrders(noa, { say, options } = {}) {
  const valet = createValet(noa, say, options);
  let mode, car, mark, goal, next = 0, trail = [];
  function stop() {
    valet.stop();
    if (car && !car.driver && !car.wreck && !car.sinking) car.v = 0;
    if (car) noa.car = null;
    delete noa.soloDriver;
    delete noa.weapon;
    delete noa.aim;
    delete noa.fight;
    mode = car = mark = goal = null;
    trail = [];
    next = 0;
  }

  function convoy(w, p) {
    const sharing = mode === 'stay' && car.driver === p.id;
    if (!w.cars.includes(car) || car.wreck || car.sinking || (car.driver && !sharing) || car.ai || car.carrier || car.passenger) return stop();
    noa.soloDriver = mode === 'convoy';
    if (noa.soloDriver) {
      // Follow the path around corners, with a larger gap at speed.
      const lead = occupiedCar(w, p) || p;
      if (!trail.length || dist(lead, trail.at(-1)) > 2) trail.push({ x: lead.x, z: lead.z });
      if (trail.length > 400) trail.shift();
      while (trail.length > 1 && dist(car, trail[0]) < 5 + abs(car.v) * 0.25) trail.shift();
      const gap = dist(car, lead) - (lead === p ? 4 : 7);
      const error = wrap(angle(car, trail[0]) - car.a);
      const pace = abs(lead.v || 0);
      const brakingLimit = Math.sqrt(pace ** 2 + 18 * max(0, gap));
      const speed = min(max(0, gap * 1.3 + pace * 0.55), brakingLimit, 38 / (1 + 6 * abs(error)));
      const input = {
        go: gap > 0 && car.v < speed ? 1 : 0,
        turn: max(-1, min(1, error * 2.3)),
        brake: gap <= 0 || car.v > speed + 0.5,
      };
      // Use normal steering, terrain and collision handling. Release the seat
      // before the next world update so it never references a fictitious player.
      car.driver = noa.id;
      try { move(w, noa, input); }
      finally { delete car.driver; }
    }
    Object.assign(noa, { way: 'car', car: car.id, x: car.x, y: car.y, z: car.z, floor: car.floor, a: car.a, v: car.v });
  }

  function guard(w, p) {
    if (noa.way !== 'foot' || p.floor !== 'G' || occupiedCar(w, p) || p.rest || p.fall || p.drone) return stop();
    noa.act = null;
    noa.weapon = 'pistol';
    noa.a = p.a + Math.PI;
    let cop, near = 45;
    for (const o of w.people) {
      if (o.duty !== p.id || o.fall || cos(angle(p, o) - p.a) >= 0) continue;
      const d = dist(noa, o);
      if (d < near) [cop, near] = [o, d];
    }
    if (!cop) { noa.aim = 0; return; }
    noa.a = angle(noa, cop);
    if (w.tick >= next) {
      noa.aim = atan2(cop.y - noa.y - 0.4, near);
      next = w.tick + (rearShot(w, p, noa, cop) ? 13 : 4);
    }
  }

  function hunt(w, p) {
    if (p.job || p.activity || (p.offer && p.offer.car !== mark.id)) return stop();
    if (w.cars.includes(mark) && mark.stolen === p.id && !mark.wreck && !mark.sinking) {
      goal = driver(w, p) === mark ? [closestYard(mark), 'sell'] : [mark, mark.type];
      return;
    }
    if (!w.cars.includes(mark) || !available(mark)) mark = find(w, p);
    if (!mark) return stop();
    goal = [mark, mark.type];
    if (noa.way === 'foot') noa.a = angle(noa, mark);
  }

  return {
    start(order, seat, target, w, p) {
      if (order === 'fetch') return valet.start(w, p);
      mode = order === 'follow' ? null : order;
      if (mode === 'convoy' || mode === 'stay') car = seat;
      mark = target;
    },
    stop, find,
    get active() { return !!mode || valet.active; },
    // She is somewhere else or at the wheel, so nobody has to move her beside the player.
    get driving() { return !!car || valet.active; },
    // Bringing the cars of the player, see valet.js
    get fetching() { return valet.active && valet; },
    get goal() { return goal; },
    tick(w, p) {
      valet.tick(w, p);
      if (car) convoy(w, p);
      else if (mode === 'rear') guard(w, p);
      else if (mode === 'hunt') hunt(w, p);
      else if (w.drill === 'fight' && noa.way === 'foot') {
        noa.act = null;
        noa.a = angle(noa, p);
        if (w.tick % 42 === 0 && dist(p, noa) < 1.55) strike(w, noa, w.tick % 84 ? 'punch' : 'kick');
      }
    },
  };
}
