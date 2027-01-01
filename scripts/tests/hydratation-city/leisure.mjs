// The stereo and the piano of the villas without a page: who reaches them, what a
// save keeps, how loud it is elsewhere, and the pieces of the piano.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const G = '../../../page/game/hydratation-city/';
const { command, join, restoreCrowd, step, world } = await import(G + 'core.js');
const { atHifi, atPoolTable, hifiHeard, hifiStation } = await import(G + 'hifi.js');
const { gestureOf } = await import(G + 'gestures.js');
const { high, manors, place } = await import(G + 'manor-plan.js');
const { pitch, songs } = await import(G + 'piano-songs.js');
const { samplesOf } = await import(G + 'piano-sound.js');
const { strings } = await import(G + 'strings.js');
const { leisure } = await import(G + 'leisure-strings.js');

for (const turn of [1, -1]) {
  const w = world(), p = join(w, 'local', 'Kai'), b = manors.find((o) => o.turn === turn);
  Object.assign(w, { cars: [], people: [] });
  const put = (x, z, a, floor = 'H0', y = b.y) => { Object.assign(p, { ...place(b, x, z), a: a + (turn < 0 ? Math.PI : 0), floor, y, v: 0 }); step(w); };
  put(-6.3, -1.1, -Math.PI / 2);
  assert(atHifi(p) && !atPoolTable(p) && !hifiHeard(w, p));
  assert.equal(command(w, p, 'hifi3'), 'ok');
  assert.equal(hifiStation(w, p), 3);
  const here = hifiHeard(w, p).level;
  assert.equal(here, 1);
  put(-4.3, 4.2, 0);
  assert(atPoolTable(p) && !atHifi(p));
  assert.equal(command(w, p, 'hifi1'), 'busy', 'out of reach');
  put(0, 6, 0, 'H1', b.y + high);
  const above = hifiHeard(w, p).level;
  assert(above < here && above > 0.05);
  Object.assign(p, place(b, 0, 60), { floor: 'G' });
  assert.equal(hifiHeard(w, p), undefined, 'silent in the street');
  // A save keeps it, and an older one has none.
  const saved = structuredClone(w);
  restoreCrowd(saved);
  assert.equal(saved.hifi[b.lot], 3);
  delete saved.hifi;
  restoreCrowd(saved);
  assert.deepEqual(saved.hifi, {});
  put(-6.3, -1.1, -Math.PI / 2);
  command(w, p, 'hifi0');
  assert.deepEqual(w.hifi, {});
  // At the piano, and up again
  put(-2.3, 7.2, Math.PI);
  assert.equal(command(w, p, 'use'), 'ok');
  assert(gestureOf(w, p).piano && Math.abs(Math.cos(p.a) + turn) < 1e-6, 'looks at the keys');
  assert.equal(command(w, p, 'use'), 'ok');
  assert(!gestureOf(w, p));
}
assert.deepEqual(['C4', 'A4', 'B#3', 'Eb4'].map(pitch), [60, 69, 60, 63]);
for (const [id, { notes, long, voices }] of Object.entries(songs)) {
  assert(strings['song_' + id] && long > 20 && long < 150, id);
  // Every voice ends together, except a melody that the others carry to the end.
  assert(Math.max(...voices) - Math.min(...voices) < 12.01, id + ' ' + voices);
  for (const o of notes) assert(o.note >= 28 && o.note <= 96 && o.at >= 0 && o.long > 0 && o.level > 0 && o.level < 1, id);
}
const packed = (name, ids, least) => {
  const pack = readFileSync(new URL(`../../../page/game/hydratation-city/audio/${name}.pack`, import.meta.url)), start = 4 + pack.readUInt32LE(0);
  const index = JSON.parse(pack.subarray(4, start));
  assert.deepEqual(Object.keys(index).sort(), ids.sort());
  for (const [id, [from, size, seconds]] of Object.entries(index)) assert(pack.toString('latin1', start + from, start + from + 4) === 'OggS' && start + from + size <= pack.length && seconds > least, id);
};
packed('piano', Array.from({ length: 18 }, (_, i) => String(28 + 4 * i)), 2);
packed('pool', Object.entries({ ball: 5, rail: 3, cue: 4, pot: 1 }).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => kind + (i + 1))), 0.1);
const a4 = samplesOf(69, 8000);
assert(a4.every((v) => Math.abs(v) <= 0.91) && Math.max(...a4) > 0.5);
for (const line of leisure.trim().split('\n')) assert.equal(line.split('|').length, 4, line);
console.log('Leisure rules ok: stereo, piano and its pieces.');
