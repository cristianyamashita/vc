import { barAt, barFront, clamp, dist, height, home, inside, interiors, PI } from './world.js';
import { groundLevel } from './house-plan.js';
import { walk } from './contacts.js';

export const escapeMeters = 100;
export const hasBoard = (p) => !!p.owned?.includes('skate');
export const equipment = (w, p) => w.skating?.[p.lot];
export const canSkate = (p) =>
  p.floor === 'G' &&
  !inside(p) &&
  !(barAt(p) && p.z >= barFront) &&
  !interiors.some((b) => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2);

// The home board belongs to this lot. It cannot be taken through the front
// wall, from upstairs or by a visitor.
export function homeBoard(p) {
  const h = home(p.lot);
  return { x: h.x + 3.2, z: h.z + 3.25, y: height(h.x, h.z) + groundLevel, floor: 'H0' };
}

const routes = [
  [-1100, -1012],
  [300, -1012],
  [1100, -1012],
  [-1100, -12],
  [300, -212],
  [1100, -12],
  [-1100, 1012],
  [300, 988],
  [1100, 988],
  [710, 788],
  [900, 988],
];

export function skaterSpawn(id) {
  const [x, z] = routes[id - 200];
  return { id, x, z, y: height(x, z), floor: 'G', a: PI, v: 0, route: 'skater', board: true };
}

export function populateSkating(w, placeWalker) {
  if (w.skating) return;
  // Active equipment is visible to the room by public lot number. Ownership
  // and the progress of an attempted theft stay on the private player record.
  w.skating = {};
  w.boards = [
    [-1340, -1388],
    [-312, -1388],
    [1340, -1388],
    [-1340, 412],
    [-298, 14],
    [1340, 412],
    [-1340, 1412],
    [-320, 1412],
    [1320, 1412],
    [674, 786.5],
    [866, 786.5],
    ...routes.map(([x, z]) => [x + 56, z - 1.5]),
  ].map(([x, z]) => ({ x, z }));
  for (const i of routes.keys()) {
    const npc = skaterSpawn(200 + i);
    if (placeWalker(w, npc, npc)) w.people.push(npc);
  }
}

export function nearestBoard(w, p) {
  let found;
  for (const b of w.boards || []) if (!found || dist(b, p) < dist(found, p)) found = b;
  return found;
}

function nearbySkater(w, p) {
  let found;
  for (const npc of w.people)
    if (
      npc.board &&
      !npc.fall &&
      npc.floor === p.floor &&
      dist(npc, p) < 2.6 &&
      Math.abs(npc.y - p.y) < 1 &&
      (!found || dist(npc, p) < dist(found, p))
    )
      found = npc;
  return found;
}

export function boardAction(w, p) {
  if (!w.skating || p.boardChase || hasBoard(p)) return '';
  if (p.floor === 'H0' && !p.homeBoardTaken && dist(p, homeBoard(p)) < 2) return 'takeBoard';
  if (!canSkate(p)) return '';
  if (w.boards.some((b) => dist(b, p) < 2)) return 'takeBoard';
  return nearbySkater(w, p) ? 'stealBoard' : '';
}

export function stow(w, p) {
  if (p.boardChase) {
    const owner = w.people.find((npc) => npc.id === p.boardChase.owner);
    if (owner) owner.board = true;
    delete p.boardChase;
    p.boardResult = { at: w.tick, key: 'boardLost' };
  }
  if (equipment(w, p)) {
    delete w.skating[p.lot];
    delete p.skateFast;
    delete p.lean;
    p.v = 0;
  }
}

export function skateCommand(w, p, key) {
  if (!w.skating) return 'busy';
  if (p.boardChase) {
    if (key !== 'returnBoard') return 'finishEscape';
    stow(w, p);
    return 'ok';
  }
  if (key === 'roller' || key === 'skate') {
    if (key === 'skate' && !hasBoard(p)) return 'findBoard';
    if (!canSkate(p)) return 'outsideOnly';
    const current = equipment(w, p);
    stow(w, p);
    if (current !== key) w.skating[p.lot] = key;
    return 'ok';
  }
  if (key === 'dropBoard') {
    if (!hasBoard(p) || !canSkate(p)) return 'busy';
    if (equipment(w, p) === 'skate') stow(w, p);
    p.owned.splice(p.owned.indexOf('skate'), 1);
    w.boards.push({ x: p.x, z: p.z });
    return 'ok';
  }
  if (boardAction(w, p) !== key) return 'busy';
  delete p.boardResult;
  if (key === 'takeBoard') {
    p.owned.push('skate');
    if (p.floor === 'H0') {
      p.homeBoardTaken = true;
      return 'boardPacked';
    }
    w.boards.splice(w.boards.indexOf(nearestBoard(w, p)), 1);
  } else if (key === 'stealBoard') {
    const owner = nearbySkater(w, p);
    owner.board = false;
    owner.v = 0;
    const side = Math.sign((owner.z - p.z) * Math.cos(p.a) - (owner.x - p.x) * Math.sin(p.a)) || 1;
    p.boardChase = { x: p.x, z: p.z, owner: owner.id, at: w.tick, sidestep: p.a + (side * PI) / 2 };
  }
  delete p.skateFast;
  w.skating[p.lot] = 'skate';
  return 'ok';
}

// Both use pedestrian collisions. Skates accelerate and turn more quickly,
// while the board carries more speed between pushes and down hills.
export function roll(w, p, input, throttle, turn, step, people) {
  const board = equipment(w, p) === 'skate';
  const steer = clamp(turn + (+input.side || 0), -1, 1);
  const grip = 1 - 0.23 * w.rain;
  // Use level 1 units for handling so both modes take the same time to
  // accelerate and brake. Only the actual travel and speed are scaled.
  const multiplier = p.skateFast ? 2 : 1;
  const v = p.v / multiplier;
  p.a += (steer * step * (board ? 1.85 : 2.45) * grip) / (1 + v * 0.055) + clamp(+input.yaw || 0, -1, 1);
  const dx = Math.cos(p.a),
    dz = Math.sin(p.a);
  const slope = height(p.x + dx, p.z + dz) - p.y;
  const top = board ? 12 : 9;
  const push = throttle * top * (input.run ? 1 : 0.78);
  const drag = board ? 0.68 : 1.35;
  const acceleration =
    input.brake || throttle < 0
      ? -12 * grip
      : clamp((push - v) / step, -drag, (board ? 4.6 : 6.1) * grip) - (v > 0.4 ? 9.81 * slope : 0);
  const speed = clamp(v + acceleration * step, 0, top);
  p.lean = (p.lean || 0) * 0.8 + steer * (speed / top) * 0.2;
  const x = p.x,
    z = p.z;
  // Preserve the normal collision sampling distance even at 24 m/s.
  const travel = speed * multiplier * step;
  const steps = Math.ceil(travel / 0.4);
  for (let i = 0; i < steps; i++)
    if (!walk(w, p, (dx * travel) / steps, (dz * travel) / steps, people) || !canSkate(p)) break;
  p.v = Math.min(top * multiplier, Math.hypot(p.x - x, p.z - z) / step);
  if (!canSkate(p)) stow(w, p);
}

export function moveSkater(w, npc, people, dt) {
  const thief = !npc.board && Object.values(w.players).find((p) => p.boardChase?.owner === npc.id);
  if (thief) {
    // Step clear of the board before chasing, including a head-on encounter.
    const age = (w.tick - thief.boardChase.at) * dt;
    if (age < 0.45) {
      npc.a = thief.boardChase.sidestep;
      npc.v = walk(w, npc, Math.cos(npc.a) * 3 * dt, Math.sin(npc.a) * 3 * dt, people) ? 3 : 0;
      return;
    }
    npc.a = Math.atan2(thief.z - npc.z, thief.x - npc.x);
    if (age < 1.6) {
      npc.v = 0;
      return;
    }
    const stride = 5.8 * dt;
    npc.v = walk(w, npc, Math.cos(npc.a) * stride, Math.sin(npc.a) * stride, people) ? 5.8 : 0;
    if (dist(thief, npc) < 1.25 && Math.abs(thief.y - npc.y) < 1) stow(w, thief);
    return;
  }
  if (npc.pauseUntil > w.tick) return;
  const [x, z] = routes[npc.id - 200];
  const direction = npc.x > x + 64 ? -1 : npc.x < x - 64 ? 1 : Math.cos(npc.a) > 0 ? 1 : -1;
  const speed = npc.board ? 4.2 : 1.65;
  const stride = speed * dt;
  const dz = clamp(z - npc.z, -stride * 0.85, stride * 0.85);
  const dx = direction * Math.sqrt(Math.max(0, stride * stride - dz * dz));
  npc.a = Math.atan2(dz, dx);
  npc.v = walk(w, npc, dx, dz, people) ? speed : 0;
  if (!npc.v) {
    npc.a = direction > 0 ? PI : 0;
    npc.pauseUntil = w.tick + 22;
  }
}

// Resolve only on the authoritative tick. Replaying a predicted input must
// never award a board, and circling the same block cannot count twice.
export function checkEscape(w, p) {
  if (p.fall) return stow(w, p);
  if (!p.boardChase || dist(p, p.boardChase) < escapeMeters) return;
  delete p.boardChase;
  p.owned.push('skate');
  p.boardResult = { at: w.tick, key: 'boardWon' };
}
