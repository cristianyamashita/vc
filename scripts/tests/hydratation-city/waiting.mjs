// When the bar shows: before the first room and the first cabin, for as long as
// something is missing, and never for what is already there. No browser.
import assert from 'node:assert/strict';
const root = new URL('../../../page/game/hydratation-city/', import.meta.url);
let clock = 0;
globalThis.performance = { now: () => clock };
const timers = new Set();
globalThis.setTimeout = (run, wait) => { const timer = { run, at: clock + wait }; timers.add(timer); return timer; };
globalThis.clearTimeout = (timer) => timers.delete(timer);
const pass = (ms) => {
  clock += ms;
  for (const timer of [...timers]) if (timer.at <= clock) { timers.delete(timer); timer.run(); }
};
const { sceneOf, waiting } = await import(new URL('waiting.js', root));
const { strings } = await import(new URL('strings.js', root));

function start(scene = 'street') {
  const fill = { style: {}, getBoundingClientRect() {} }, words = {}, classes = new Set(), values = {};
  const bar = { firstElementChild: fill, setAttribute: (key, value) => (values[key] = value) };
  const card = {
    hidden: true, querySelector: (s) => (s === 'p' ? words : bar),
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) },
  };
  const loader = waiting(card, (key) => key), calls = [];
  loader.start(scene);
  // One picture. `missing` is what draw(true) answers, `busy` how long it takes.
  const frame = (place, { missing, busy = 5 } = {}) => {
    pass(16);
    calls.length = 0;
    loader.frame(place, clock, (asking) => {
      calls.push(asking ? 'ask' : 'draw');
      clock += busy;
      return asking ? missing : undefined;
    });
    return calls.join();
  };
  return { loader, card, words, classes, values, frame };
}

assert.equal(sceneOf(null, false), 'street');
assert.equal(sceneOf({ a: { type: 'bakery' } }, { type: 'car' }), 'room:bakery');
assert.equal(sceneOf(null, { type: 'model3' }, 'villa'), 'cabin:model3');
assert.equal(sceneOf(null, false, 'villa'), 'house:villa');
for (const key of ['waiting_room', 'waiting_cabin', 'waiting_house', 'waiting_street']) assert.equal(new Set(strings[key]).size, 3, key);

{
  const { loader, card, words, classes, values, frame } = start();
  assert.equal(frame('street'), 'draw');
  assert(card.hidden && !loader.busy);
  // The bar is on the screen for two pictures before the page gets busy.
  let part = 0;
  const missing = () => part;
  assert.equal(frame('room:office', { missing }), '');
  assert(!card.hidden && loader.busy);
  assert.equal(words.textContent, 'waiting_room');
  assert.equal(frame('room:office', { missing }), '');
  assert.equal(frame('room:office', { missing, busy: 60 }), 'ask');
  const early = values['aria-valuenow'];
  part = 0.5;
  assert.equal(frame('room:office', { missing }), '', 'the last picture stays');
  assert(values['aria-valuenow'] > early && values['aria-valuenow'] < 100);
  part = 1;
  assert.equal(frame('room:office', { missing }), 'draw');
  assert(!loader.busy && !card.hidden, 'readable for a moment');
  assert.equal(values['aria-valuenow'], 100);
  assert.equal(frame('room:office'), 'draw');
  pass(400);
  assert(classes.has('done'));
  pass(300);
  assert(card.hidden);

  // Back in the street, and into a shop of the same family: nothing to wait for.
  for (const place of ['street', 'room:bakery', 'street', 'room:office']) {
    assert.equal(frame(place), 'ask,draw', place);
    assert(card.hidden && !loader.busy, place);
  }
  // A short wait shows no bar, a long one does, also where none was expected.
  assert.equal(frame('street', { missing }), 'ask,draw');
  part = 0;
  assert.equal(frame('room:books', { missing }), 'ask');
  assert(card.hidden && loader.busy);
  for (let i = 0; i < 9; i++) assert.equal(frame('room:books', { missing }), '');
  assert(!card.hidden);
  part = 1;
  frame('room:books', { missing });
  pass(900);
  assert(card.hidden);
}
console.log('PASS the bar comes first, moves and goes');

{
  // A trailer and a resort have a view behind their windows of their own.
  const { card, frame, loader } = start();
  for (const place of ['room:office', 'room:trailer', 'room:resort', 'cabin:car']) {
    frame(place);
    assert(!card.hidden, place);
    for (let i = 0; i < 4; i++) frame(place);
    assert(!loader.busy);
    pass(900);
    frame('street');
    pass(900);
  }
  assert(frame('cabin:model3') === 'ask,draw' && card.hidden, 'one cabin prepares the others');
  // On a slow computer it always takes long, and is always announced.
  frame('street');
  frame('room:clinic', { busy: 90 });
  frame('street');
  frame('room:clinic');
  assert(!card.hidden);
}
console.log('PASS families and slow computers');

{
  // One walks into an open house. It asks first, and shows a bar if that takes.
  const { card, frame, loader, words } = start();
  let part = 0;
  const missing = () => part;
  assert.equal(frame('house:villa', { missing }), 'ask');
  for (let i = 0; i < 9; i++) frame('house:villa', { missing });
  assert(!card.hidden && words.textContent === 'waiting_house');
  part = 1;
  assert.equal(frame('house:villa', { missing }), 'draw');
  pass(900);
  assert.equal(frame('street'), 'ask,draw');
  // From then on it is a part of the street, however many one drives past.
  for (const place of ['house:villa', 'street', 'house:villa']) assert.equal(frame(place), 'draw', place);
  assert.equal(frame('house:beach'), 'ask,draw', 'the other kind');
  assert(card.hidden && !loader.busy);
}
console.log('PASS open houses');

{
  const { card, frame, loader, words } = start('room:office');
  assert.equal(frame('room:office'), 'draw');
  assert(card.hidden, 'nothing behind the opening screen');
  // A card that never answers cannot lock the game.
  for (let i = 0; i < 3; i++) frame('cabin:car', { missing: () => 0 });
  let n = 0;
  while (loader.busy && n < 2000) frame('cabin:car', { missing: () => 0 }), n++;
  assert(n > 300 && n < 1000, `${n} pictures`);
  // From one wait into the next, the words follow.
  const never = { missing: () => 0 };
  for (let i = 0; i < 12; i++) frame('street', never);
  assert(!card.hidden && words.textContent === 'waiting_street');
  frame('room:resort', never);
  assert.equal(words.textContent, 'waiting_room');
  frame('street');
  // Changing the mind meanwhile leaves nothing behind.
  frame('street');
  frame('room:trailer');
  frame('street');
  assert(!loader.busy);
  pass(900);
  assert(card.hidden);
}
console.log('PASS opening, a card without an answer and a change of mind');
