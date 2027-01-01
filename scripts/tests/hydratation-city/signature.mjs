// The signature of a player and the saved paint styles, without a page
import assert from 'node:assert/strict';
import { command, join, vehicle, world } from '../../../page/game/hydratation-city/core.js';
import { paintStyles, sameStyle, styleOf } from '../../../page/game/hydratation-city/paint-styles.js';
import {
  blankMarks, hasMarks, invertMarks, marked, randomMarks, setMarks, signCols, signOrders, signRows,
} from '../../../page/game/hydratation-city/signature.js';
import { parseWrap, tuning, wrapOrder } from '../../../page/game/hydratation-city/speedway.js';
import { repeatOptions } from '../../../page/game/hydratation-city/workshop.js';

const marks = setMarks(blankMarks, [[0, 0], [11, 35], [5, 7], [-1, 3], [12, 3]], true);
let count = 0;
for (let y = 0; y < signRows; y++) for (let x = 0; x < signCols; x++) count += marked(marks, x, y);
assert.equal(count, 3);
assert(marked(marks, 0, 0) && marked(marks, 11, 35) && marked(marks, 5, 7));
assert.equal(setMarks(marks, [[0, 0], [11, 35], [5, 7]], false), blankMarks);
assert.equal(invertMarks(invertMarks(marks)), marks);
for (let i = 0; i < 50; i++) assert(hasMarks(randomMarks()));

const w = world(), p = join(w, 'driver', 'Test');
const park = (id) => {
  const c = { ...vehicle(id, 'sport', tuning.x, tuning.z), driver: p.id, owner: p.id };
  w.cars = [c];
  w.people = [];
  return c;
};
const design = { bodyColor: 0x1747ee, pattern: 4, ink: '#ffcf08', marks };
const order = wrapOrder(design);
const first = park('first');
assert.equal(command(w, p, order), 'busy', 'colours without the drawing');
assert.equal(first.bodyColor, undefined);
for (const bad of ['sig-9' + '0'.repeat(12), 'sig-0' + '0'.repeat(11), 'sig-0' + 'g'.repeat(12)]) assert.equal(command(w, p, bad), 'busy');
const send = () => signOrders(marks).map((key) => {
  assert(key.length <= 18);
  assert.equal(command(w, p, key), 'ok');
});
send();
assert.equal(p.sign, marks);
assert.equal(command(w, p, order), 'repainted');
assert.deepEqual(first.mods.vinyl, { pattern: 4, ink: design.ink, marks });
assert.equal(p.sign, undefined);
assert.deepEqual(parseWrap(order, marks), design);
assert.equal(parseWrap(order, blankMarks), null);

// The same as the last car carries it too.
const second = park('second');
const bits = repeatOptions(p, second).reduce((sum, row) => sum | row.bit, 0);
assert.equal(command(w, p, 'fit-copy-' + bits), 'tuningApplied');
assert.deepEqual(second.mods.vinyl, first.mods.vinyl);

let saves = 0;
const settings = { paintStyles: [{ bodyColor: 'red' }, null, { ...design, marks: 'x' }], lastPaint: { pattern: 9 } };
const styles = paintStyles(settings, () => saves++);
assert.equal(styles.list.length, 0, 'broken entries are left out');
assert.equal(styles.last(), null);
styles.add(design, 'Style');
styles.add({ ...design, pattern: 1 }, 'Style');
assert.deepEqual(styles.list.map((s) => s.name), ['Style 1', 'Style 2']);
assert.equal(styles.list[1].marks, undefined);
assert.equal(styles.find(design), styles.list[0]);
styles.rename(styles.list[0], '  Mine ');
styles.rename(styles.list[0], '  ');
assert.equal(styles.list[0].name, 'Mine');
styles.used(design);
assert.deepEqual(styles.last(), design);
assert.equal(styles.marks(), marks);
styles.remove(styles.list[0]);
assert.equal(settings.paintStyles.length, 1);
assert.equal(saves, 6);
assert.equal(styleOf({ ...design, marks: blankMarks }).pattern, 0);
assert(sameStyle({ bodyColor: 1, pattern: 0, ink: '#000000' }, { bodyColor: 1, pattern: 0, ink: '#ffffff' }));
console.log('PASS signature cells, room orders, painting, copying and saved styles');
