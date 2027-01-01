// The names of the streets and the posts that carry them: V1, V2… from the west,
// H1, H2… from the north and C for the regional circuit, on every crossing, and
// on posts that were already there wherever there is one.
import assert from 'node:assert/strict';
import { addresses } from '../../../page/game/hydratation-city/addresses.js';
import { districtAt, roadWidth } from '../../../page/game/hydratation-city/districts.js';
import { addressOf } from '../../../page/game/hydratation-city/place-info.js';
import { blockProps, landmarks, namePosts, roadPosts, visitProps } from '../../../page/game/hydratation-city/roadside.js';
import { circuit, horizontalAt, horizontals, laneEnds, lanes, platesOn, postOf, verticalAt, verticals } from '../../../page/game/hydratation-city/street-names.js';
import { needsCrane, propOf } from '../../../page/game/hydratation-city/upkeep.js';
import { buildings, junctions, localStreets, nearby, onAccess, onLocalStreet, regional, river, solid, streets } from '../../../page/game/hydratation-city/world.js';

const { abs, hypot } = Math;
const count = (list) => list.map((_, i) => i + 1);

// The grid takes the first numbers, in order.
assert.deepEqual(verticals.map(verticalAt), count(verticals).map((n) => 'V' + n));
assert.deepEqual(horizontals.map(horizontalAt), count(horizontals).map((n) => 'H' + n));
assert.equal(verticalAt(-1600), 'V1');
assert.equal(verticalAt(1600), 'V16');
assert.equal(horizontalAt(-1600), 'H1');
assert.equal(horizontalAt(0), 'H9', 'the avenue');
assert.equal(horizontalAt(1600), 'H17');
for (const [a, b] of streets) for (const p of [a, b]) {
  if (abs(p.x) <= 1600) assert(verticals.includes(p.x) && horizontals.includes(p.z), `${p.x} ${p.z}`);
}
// The short streets go on from there. Each one has a number of its own.
assert.equal(lanes.length, localStreets.length);
for (const [letter, first] of [['V', verticals.length], ['H', horizontals.length]]) {
  const own = lanes.filter((l) => l.name[0] === letter);
  assert.deepEqual(own.map((l) => l.name), own.map((_, i) => letter + (first + i + 1)));
  const key = letter === 'V' ? 'x' : 'z', at = own.map(({ line }) => Math.floor((line[0][key] + line.at(-1)[key]) / 400));
  assert.deepEqual(at, [...at].sort((a, b) => a - b), letter + ' in order');
  for (const { line } of own) {
    const run = abs(line.at(-1)[letter === 'V' ? 'z' : 'x'] - line[0][letter === 'V' ? 'z' : 'x']);
    assert(run > 199, letter + ' runs its own way');
  }
}

const posts = [...landmarks, ...roadPosts];
for (let i = -17; i < 17; i++) for (let j = -17; j < 17; j++) posts.push(...blockProps(i, j));
const signed = posts.map((o) => ({ o, plates: platesOn(o) })).filter((s) => s.plates);
const shows = ({ along, across }) => [along, ...across].filter(Boolean);

// Every crossing of the grid names both streets on at least three corners, two
// where only two streets meet. The plate that faces the traffic names the street
// that it crosses.
let crossings = 0;
for (const x of verticals) for (const z of horizontals) {
  const arms = streets.filter((ends) => ends.some((p) => p.x === x && p.z === z)).length;
  const here = signed.filter(({ o }) => hypot(o.x - x, o.z - z) < 25 && o.kind !== 'lamp');
  const names = [verticalAt(x), horizontalAt(z)];
  for (const { o, plates } of here) {
    assert.deepEqual(shows(plates).sort(), [...names].sort(), o.id);
    const east = abs(o.x - x) > abs(o.z - z);
    assert.equal(plates.across[0], east ? names[0] : names[1], o.id + ' faces the traffic');
  }
  assert(here.length >= Math.min(arms, 3), `${names}: ${here.length} posts for ${arms} arms`);
  // The traffic lights carry them where there are some, and nothing else does.
  if (junctions.some((j) => j.x === x && j.z === z)) assert.deepEqual(here.map(({ o }) => o.kind), Array(4).fill('signal'));
  crossings++;
}
assert.equal(crossings, 272);

// Both ends of every short street are named beside it, together with the road.
for (const end of laneEnds) {
  const o = postOf(end), at = `${end.name} ${end.main}`;
  assert(o, at + ' has a post');
  assert(hypot(o.x - end.x, o.z - end.z) < 31, at + ' is near');
  const plates = platesOn(o);
  assert.equal(plates.along, end.main, at);
  assert(plates.across.includes(end.name) && plates.across.length < 3, at);
  assert.equal(abs(abs(end.name[0] === 'V' ? o.z - end.z : o.x - end.x) - roadWidth(end.east, end.east ? end.z : end.x, end.east ? end.x : end.z) - 0.64) < 0.02, true, at + ' is at the kerb');
}
// No plate names a street that is somewhere else.
for (const { o, plates } of signed.filter((s) => s.o.kind === 'lamp'))
  for (const name of plates.across) assert(laneEnds.some((e) => e.name === name && postOf(e) === o), o.id);

// The circuit, at both ends of the avenue and on the gantries along it.
const round = signed.filter((s) => s.plates.across.includes(circuit));
for (const { o } of round) assert(nearby(o.x, o.z, 12).some((h) => h.p === regional), o.id);
assert.equal(round.filter((s) => s.o.kind === 'exit').length, roadPosts.filter((o) => o.kind === 'exit' && o.floor === 'G').length);
assert.deepEqual(round.filter((s) => s.o.kind === 'corner').map((s) => [Math.sign(s.o.x), s.plates.along]), [[-1, 'H9'], [1, 'H9']]);

// Only five posts are new. They stand on the pavement, give way to a car like
// the others, and two people can put them back.
assert.equal(namePosts.length, 5);
for (const o of namePosts) {
  assert(platesOn(o), o.id + ' has names');
  assert(!solid(o.x, o.z, 0.5) && !river(o.x, o.z) && !onAccess(o.x, o.z, 1) && !onLocalStreet(o.x, o.z, 5), o.id);
  assert(o.circuit || districtAt(o.x, o.z), o.id);
  assert(visitProps(o.x, o.z, (q) => q === o), o.id + ' can be hit');
  assert.equal(propOf(o.id), o);
  assert(!needsCrane(o), o.id);
  assert(!posts.some((q) => q !== o && q.r && hypot(q.x - o.x, q.z - o.z) < 1.5), o.id + ' is on its own');
}

// Where a building stands: the street at its door, and the crossing if it is at one.
const nova = (i) => addressOf({ b: buildings.find((b) => b.lot === i && !b.villa) });
assert.deepEqual(nova(0), { number: 1, district: 'Nova', beach: false, street: 'H13', corner: 'V11' });
assert.deepEqual(nova(2), { number: 3, district: 'Nova', beach: false, street: 'H13', between: ['V11', 'V12'] });
const grid = new Map([...verticals.map((x) => [verticalAt(x), x]), ...horizontals.map((z) => [horizontalAt(z), z])]);
const short = new Set(lanes.map((l) => l.name));
let corners = 0;
for (const a of addresses) {
  const at = addressOf({ a, b: a.b }), where = `${a.type} ${a.id} ${JSON.stringify(at)}`;
  assert.equal(at.number, a.id + 1);
  if (!at.district) continue;
  assert(grid.has(at.street) || short.has(at.street), where);
  assert.equal(!!at.block, short.has(at.street), where);
  assert(!at.corner !== !at.between, where);
  if (grid.has(at.street)) assert(abs(grid.get(at.street) - (at.street[0] === 'V' ? a.x : a.z)) <= 101, where);
  if (at.corner) {
    corners++;
    const met = grid.has(at.corner) ? grid.has(at.street) || laneEnds.some((e) => e.name === at.street && e.main === at.corner)
      : laneEnds.some((e) => e.name === at.corner && e.main === at.street);
    assert(met, where + ' is a real crossing');
  } else {
    const [from, to] = at.between.map((n) => grid.get(n)), u = at.street[0] === 'V' ? a.z : a.x;
    assert(from <= u && u <= to, where);
  }
}
assert(corners > 100 && corners < addresses.length / 2, String(corners));
const resort = addresses.find((a) => a.type === 'resort');
assert.equal(addressOf({ a: resort, b: resort.b }).street, 'seafront');
console.log(`street-names ok: ${verticals.length} V, ${horizontals.length} H, ${lanes.length} short, ${signed.length} posts, ${namePosts.length} new`);
