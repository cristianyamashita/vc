// Eight-ball for two, and the one who plays against the player. No DOM.
import { chances, copy, foot, freeSpot, head, placeable, play, table } from './pool-physics.js';

export const groupOf = (n) => (n === 0 || n === 8 ? '' : n < 8 ? 'solid' : 'stripe');
const other = (group) => (group === 'solid' ? 'stripe' : 'solid');
// `groups` stay empty until somebody pots a ball after the break.
export const newGame = (solo = false) => ({ solo, turn: 0, groups: ['', ''], first: true, inHand: true, shots: 0, winner: null });
export const left = (balls, group) => balls.filter((b) => !b.down && groupOf(b.n) === group).length;
// The balls that may be touched first
export function legal(game, balls) {
  const group = game.groups[game.turn];
  if (game.solo) return (n) => n > 0;
  if (!group) return (n) => n > 0 && (n !== 8 || game.first);
  return left(balls, group) ? (n) => groupOf(n) === group : (n) => n === 8;
}

// What a shot means. `before` are the balls as they were. Changes `game`, and gives
// back a foul and what comes next, as keys of the texts.
export function judge(game, before, balls, events) {
  const mine = game.turn, group = game.groups[mine], may = legal(game, before);
  const hit = events.find((e) => e.kind === 'ball' && (e.a === 0 || e.b === 0)), touched = hit && hit.a + hit.b;
  const after = hit ? events.slice(events.indexOf(hit) + 1) : [], potted = events.filter((e) => e.kind === 'pot').map((e) => e.n);
  const scratch = potted.includes(0), eight = potted.includes(8), breaking = game.first;
  let foul = '';
  if (scratch) foul = 'poolScratch';
  else if (!hit) foul = 'poolNothing';
  else if (!may(touched)) foul = 'poolWrong';
  else if (!game.solo && !after.some((e) => e.kind === 'rail' || e.kind === 'pot')) foul = 'poolNoRail';
  game.shots++;
  game.first = false;
  game.inHand = false;
  if (game.solo) {
    game.inHand = scratch;
    if (!balls.some((b) => b.n && !b.down)) game.winner = 0;
    return { foul: scratch ? foul : '', potted, next: game.winner === 0 ? 'poolCleared' : '' };
  }
  if (eight) {
    if (breaking) Object.assign(balls.find((b) => b.n === 8), { down: false, ...freeSpot(balls, foot, 0) });
    else {
      const won = !foul && !!group && left(before, group) === 0;
      game.winner = won ? mine : 1 - mine;
      return { foul: won ? '' : foul || 'poolEight', potted, next: 'poolOver' };
    }
  }
  const own = potted.filter((n) => groupOf(n));
  let named = '';
  if (!foul && !breaking && !group && own.length) {
    named = groupOf(own[0]);
    game.groups[mine] = named;
    game.groups[1 - mine] = other(named);
  }
  const goesOn = !foul && own.some((n) => !game.groups[mine] || groupOf(n) === game.groups[mine]);
  if (!goesOn) game.turn = 1 - mine;
  game.inHand = !!foul;
  return { foul, potted, named, next: goesOn ? 'poolAgain' : 'poolTurn' };
}

// How good the table looks after a shot for whoever made it
function worth(game, balls, shot) {
  const now = copy(balls), trial = structuredClone(game), { turn } = game, events = play(now, shot), { foul } = judge(trial, balls, now, events);
  if (trial.winner !== null) return trial.winner === turn ? 1000 : -1000;
  let sum = foul ? -60 : 0;
  if (trial.turn === turn) sum += 50 + 20 * (chances(now, legal(trial, now))[0]?.ease ?? 0);
  else if (!foul) sum -= 12 * (chances(now, legal(trial, now))[0]?.ease ?? 0);
  return sum;
}
// Thinks a little in every call, so the picture goes on. `next()` gives the shot once
// it is ready. `skill` from 0 to 1 is how exactly the hand follows the head.
export function thinker(game, balls, { skill = 0.6, random = Math.random } = {}) {
  const may = legal(game, balls), list = [], q = balls[0];
  if (game.first) list.push({ angle: 0.012 * (random() - 0.5), power: 0.96 });
  else {
    for (const o of chances(balls, may).slice(0, 7)) for (const up of [0, 0.3, -0.3]) list.push({ angle: o.angle, power: o.power, up });
    // Nothing straight: whatever touches the right ball, also over a cushion.
    if (list.length < 7) for (const b of balls) if (!b.down && may(b.n)) for (const [x, z] of [[b.x, b.z], [b.x, 2 * table.z - b.z], [b.x, -2 * table.z - b.z], [2 * table.x - b.x, b.z], [-2 * table.x - b.x, b.z]])
      list.push({ angle: Math.atan2(z - q.z, x - q.x), power: 0.42 });
  }
  let best, most = -Infinity, at = 0;
  return () => {
    const shot = list[at++];
    if (shot) {
      const value = worth(game, balls, shot);
      if (value > most) (best = shot), (most = value);
      return;
    }
    const slip = (random() + random() + random() - 1.5) * 0.028 * (1 - skill);
    best ??= { angle: random() * 6.28, power: 0.4 };
    return { across: 0, up: 0, ...best, angle: best.angle + slip, power: Math.min(1, best.power * (1 + (random() - 0.5) * 0.14)) };
  };
}
// Where they put the cue ball when it is in their hand
export function bestSpot(game, balls) {
  const may = legal(game, balls), q = balls[0], was = { x: q.x, z: q.z };
  let best = game.first ? { x: head, z: 0.12 } : freeSpot(balls, head, 0), most = -1;
  if (!game.first) for (let x = -1.15; x < 1.2; x += 0.23) for (let z = -0.5; z < 0.55; z += 0.2) {
    if (!placeable(balls, x, z)) continue;
    Object.assign(q, { x, z });
    const ease = chances(balls, may)[0]?.ease ?? 0;
    if (ease > most) (most = ease), (best = { x, z });
  }
  Object.assign(q, was);
  return best;
}
