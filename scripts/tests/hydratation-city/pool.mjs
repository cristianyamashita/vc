// The pool table of the villas: how the balls move, the rules and the opponent.
import assert from 'node:assert/strict';

const G = '../../../page/game/hydratation-city/';
const { R, advance, chances, copy, hardest, play, pockets, quiet, rack, sight, strike, table } = await import(G + 'pool-physics.js');
const { bestSpot, judge, left, legal, newGame, thinker } = await import(G + 'pool-rules.js');
const { hypot, abs } = Math;
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const set = (...list) => {
  const balls = rack(random).map((b) => ({ ...b, down: true }));
  for (const [n, x, z] of list) Object.assign(balls[n], { x, z, down: false });
  return balls;
};
const energy = (balls) => balls.reduce((s, b) => s + (b.down ? 0 : (b.vx ** 2 + b.vz ** 2) / 2 + 0.2 * R * R * (b.wx ** 2 + b.wy ** 2 + b.wz ** 2)), 0);

// A rack: all numbers once, nobody overlaps, the 8 in the middle
for (let i = 0; i < 20; i++) {
  const balls = rack(random);
  assert.deepEqual(balls.map((b) => b.n), [...Array(16).keys()]);
  for (const a of balls) for (const b of balls) assert(a === b || hypot(a.x - b.x, a.z - b.z) >= 2 * R);
}
// A breaking shot loses energy all the time, spreads the rack and ends.
{
  const balls = rack(random);
  strike(balls[0], { angle: 0.01, power: 1 });
  assert(abs(hypot(balls[0].vx, balls[0].vz) - hardest) < 1e-9);
  let before = energy(balls), t = 0;
  for (; !quiet(balls) && t < 40; t += 0.001) {
    advance(balls);
    const now = energy(balls);
    assert(now <= before * (1 + 1e-9), `energy from nowhere at ${t}`);
    before = now;
  }
  assert(t > 3 && t < 25, 'a break of ' + t);
  for (const a of balls) for (const b of balls) assert(a === b || a.down || b.down || hypot(a.x - b.x, a.z - b.z) > 2 * R - 1e-4);
  for (const b of balls) assert(b.down || (abs(b.x) <= table.x + 0.01 && abs(b.z) <= table.z + 0.01));
  assert(balls.filter((b) => b.n && !b.down && hypot(b.x - table.x / 2, b.z) > 0.3).length > 5);
}
// Stop, follow and draw
const stop = (up, power = 0.45) => {
  const balls = set([0, -0.3, 0], [1, 0, 0]);
  play(balls, { angle: 0, power, up });
  return balls[0].down ? NaN : balls[0].x;
};
assert(stop(0.45) > stop(0) + 0.1 && stop(-0.45) < stop(0) - 0.1 && stop(-0.45) < -0.15, [stop(0.45), stop(0), stop(-0.45)].join());
// Half a ball: both leave at about a right angle
{
  const balls = set([0, -0.5, 0], [1, 0, R]);
  strike(balls[0], { angle: 0, power: 0.6 });
  while (!balls[1].vx) advance(balls);
  const [a, b] = balls, turn = Math.acos((a.vx * b.vx + a.vz * b.vz) / hypot(a.vx, a.vz) / hypot(b.vx, b.vz));
  assert(turn > 1.35 && turn < 1.62, turn);
}
// Spin to one side opens the angle at the cushion, and to the other closes it.
const rebound = (across) => {
  const balls = set([0, 0.4, 0]);
  strike(balls[0], { angle: Math.PI / 2, power: 0.35, across });
  while (balls[0].vz >= 0) advance(balls);
  return balls[0].vx;
};
assert(abs(rebound(0)) < 1e-6 && rebound(0.4) * rebound(-0.4) < 0 && abs(rebound(0.4)) > 0.1);
// Straight into each pocket, and along a cushion without falling into the middle one
for (const o of pockets) {
  const balls = set([0, 0.2, 0], [1, 0.4, 0.1]), from = { x: o.i * 0.6 || 0.05, z: o.k * (o.i ? 0.02 : 0.2) };
  Object.assign(balls[1], from);
  const a = Math.atan2(o.z - from.z, o.x - from.x);
  Object.assign(balls[0], { x: from.x - 0.3 * Math.cos(a), z: from.z - 0.3 * Math.sin(a) });
  play(balls, { angle: a, power: 0.4 });
  assert(balls[1].down && pockets[balls[1].hole] === o, 'missed ' + [o.i, o.k]);
}
{
  const balls = set([0, -0.9, table.z - R - 0.0005]);
  play(balls, { angle: 0, power: 0.3 });
  assert(!balls[0].down || pockets[balls[0].hole].i, 'fell into the middle');
}
// The line of the cue tells the truth.
for (let i = 0; i < 40; i++) {
  const balls = rack(random), angle = random() * 0.5 - 0.25, seen = sight(balls, angle), events = play(copy(balls), { angle, power: 0.5 });
  const first = events.find((e) => e.kind === 'ball' || e.kind === 'rail');
  if (seen.ball && first.kind === 'ball') assert.equal(first.a + first.b, seen.ball);
}

// ------------------------------------------------------------------- Rules
const hit = (n) => ({ kind: 'ball', a: 0, b: n, speed: 1 }), pot = (n) => ({ kind: 'pot', n, speed: 1, hole: 0 }), rail = { kind: 'rail', n: 1, speed: 1 };
const shot = (game, before, events) => {
  const balls = copy(before);
  for (const e of events) if (e.kind === 'pot') balls[e.n].down = true;
  return { ...judge(game, before, balls, events), balls };
};
{
  const game = newGame(), start = rack(random);
  let r = shot(game, start, [hit(3), pot(3)]);
  assert(!r.foul && r.next === 'poolAgain' && game.groups[0] === '', 'the break names nobody');
  r = shot(game, r.balls, [hit(10), pot(10)]);
  assert(r.named === 'stripe' && game.groups.join() === 'stripe,solid' && game.turn === 0);
  r = shot(game, r.balls, [hit(4), rail]);
  assert(r.foul === 'poolWrong' && game.turn === 1 && game.inHand);
  r = shot(game, r.balls, [hit(4), rail]);
  assert(!r.foul && game.turn === 0 && !game.inHand);
  assert.equal(shot(structuredClone(game), r.balls, [hit(9)]).foul, 'poolNoRail');
  assert.equal(shot(structuredClone(game), r.balls, []).foul, 'poolNothing');
  assert.equal(shot(structuredClone(game), r.balls, [hit(9), pot(0)]).foul, 'poolScratch');
  const lost = structuredClone(game);
  shot(lost, r.balls, [hit(9), pot(8)]);
  assert.equal(lost.winner, 1, 'the 8 too early');
  const end = copy(r.balls).map((b) => ({ ...b, down: b.down || b.n > 8 })), won = structuredClone(game), bad = structuredClone(game);
  assert(legal(game, end)(8) && !legal(game, end)(2));
  shot(won, end, [hit(8), pot(8)]);
  shot(bad, end, [hit(8), pot(8), pot(0)]);
  assert(won.winner === 0 && bad.winner === 1);
  const early = newGame(), back = shot(early, start, [hit(1), pot(8)]);
  assert(early.winner === null && !back.balls[8].down, 'the 8 comes back after the break');
}
// Two of them play whole games: they end, and a steady hand wins more.
let steady = 0, slowest = 0;
for (let n = 0; n < 6; n++) {
  const game = newGame();
  let balls = rack(random), shots = 0;
  game.turn = n % 2;
  while (game.winner === null && shots++ < 220) {
    if (game.inHand) Object.assign(balls[0], { down: false, ...bestSpot(game, balls) });
    const think = thinker(game, balls, { skill: game.turn ? 0.3 : 0.97, random });
    let plan;
    while (!plan) { const t = performance.now(); plan = think(); slowest = Math.max(slowest, performance.now() - t); }
    const before = copy(balls), events = play(balls, plan);
    judge(game, before, balls, events);
    assert(left(balls, 'solid') <= 7);
  }
  assert(game.winner !== null, 'a game without an end');
  if (game.winner === 0) steady++;
}
assert(steady >= 3, 'the steady hand won ' + steady);
console.log(`Pool ok: table, spin, pockets, rules and games against itself (${steady} of 6, slowest thought ${slowest.toFixed(0)} ms).`);
