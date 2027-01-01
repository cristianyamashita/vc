// The newspaper: the texts in three languages, what becomes news and which days have
// an edition.
import assert from 'node:assert/strict';
import { join, step, world } from '../../../page/game/hydratation-city/core.js';
import { charge, present, sentence } from '../../../page/game/hydratation-city/billing.js';
import { dayOf, editions, jams, keptEditions, newsArchive, newsKey, reporter, tell, whereIs } from '../../../page/game/hydratation-city/news.js';
import { happenings, sections } from '../../../page/game/hydratation-city/news-stories.js';
import { updates } from '../../../page/game/hydratation-city/news-updates.js';
import { readFileSync } from 'node:fs';

const game = new URL('../../../page/game/hydratation-city/', import.meta.url);
const panel = readFileSync(new URL('news-panel.js', game), 'utf8');
const drawn = new Set([...panel.match(/const pictures = {([\s\S]*?)\n};/)[1].matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]));
const three = (texts, where) => assert(texts.length === 3 && texts.every((s) => typeof s === 'string' && s.trim()), where);

// What is new in the game, by day and newest first.
assert(updates.length && updates.length <= 40);
for (const [i, { date, stories }] of updates.entries()) {
  assert(/^\d{4}-\d\d-\d\d$/.test(date) && !Number.isNaN(Date.parse(date)), date);
  assert(!i || date < updates[i - 1].date, date + ' is out of order');
  assert(stories.length, date);
  for (const s of stories) {
    three(s.title, date);
    three(s.text, date + ' ' + s.title[0]);
    assert(drawn.has(s.art), date + ' ' + s.art);
  }
}
for (const [kind, { section, art, lines }] of Object.entries(happenings)) {
  three(sections[section], kind);
  assert(drawn.has(art), kind);
  for (const [i, [least, weight, title, text]] of lines.entries()) {
    assert(!i || (least > lines[i - 1][0] && weight > lines[i - 1][1]), kind);
    three(title, kind);
    three(text, kind);
    for (const language of [0, 1, 2])
      for (const facts of [{ n: least }, { n: least, district: 'Nova', street: 'V5', car: 'vezel' }])
        assert(!/[{}]|undefined/.test(tell(title, facts, language) + tell(text, facts, language)), kind);
    // Every language has the same facts.
    for (const mark of ['{n}', '{place}', '{car}'])
      assert.equal(new Set([0, 1, 2].map((l) => (title[l] + text[l]).includes(mark))).size, 1, kind + ' ' + mark);
  }
}
assert(whereIs(210, 30).street && whereIs(210, 30).district === 'Central');
assert.match(whereIs(3, 90).street, /^H[1-9]/, 'the river is no street');
assert.deepEqual(whereIs(5000, 0), {});

// Days with an edition.
const some = [{ date: '2027-01-05', stories: updates.flatMap((e) => e.stories).slice(0, 2) }];
assert.deepEqual(editions({}, '2027-01-04', some), [], 'a later day waits');
let list = editions({ '2027-01-02': { people: { n: 3 } }, '2027-01-03': { crash: { n: 1 } }, '2027-01-05': { people: { n: 3 }, theft: { n: 1 } } }, '2027-01-06', some);
assert.deepEqual(list.map((e) => e.date), ['2027-01-05', '2027-01-02'], 'one crash is no news, nor is an empty day');
assert.deepEqual(list[0].stories.map((s) => s.kind ?? 'update'), ['people', 'update', 'update', 'theft'], 'both mixed, the heaviest first');
const many = Object.fromEntries(Array.from({ length: 28 }, (_, i) => ['2027-03-' + String(i + 1).padStart(2, '0'), { people: { n: 1 } }]));
list = editions(many, '2027-04-01', some);
assert.equal(list.length, keptEditions);
assert.equal(list[0].date, '2027-03-28');

// The archive.
const box = new Map(), store = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, v) };
let today = '2027-02-01';
const archive = newsArchive(store, () => today);
assert(archive.unread(), 'the news of the game');
archive.markRead();
assert(!archive.unread());
archive.note('theft', { district: 'Nova', street: 'V5', car: 'vezel' });
archive.note('theft', { district: 'Sora', street: 'H2', car: 'supra' });
assert(archive.unread());
const [{ stories: [theft] }] = archive.editions();
assert.deepEqual(theft.facts, { n: 2, district: 'Sora', street: 'H2', car: 'supra' });
for (let i = 1; i <= 28; i++) archive.note('people', {}, ((today = '2027-03-' + String(i).padStart(2, '0')), 1));
assert.equal(Object.keys(JSON.parse(box.get(newsKey)).days).length, keptEditions);
box.set(newsKey, '{broken');
assert(newsArchive(store).editions().length, 'a broken archive starts again');
assert(newsArchive({ getItem() { throw Error(); }, setItem() { throw Error(); } }, () => today).editions().length);
assert.match(dayOf(new Date(2027, 0, 9, 23, 59)), /^2027-01-09$/);

// What becomes news. The first look only starts the count.
const w = world(), p = join(w, 'local', 'Sol'), notes = [];
const report = reporter((kind, detail, n = 1) => notes.push([kind, n, detail]));
const look = (c) => ((w.tick += 4), report(w, p, c), notes.splice(0).map(([kind, n]) => kind + n));
sentence(p, 'people');
assert.deepEqual(look(), []);
sentence(p, 'people');
sentence(p, 'people');
sentence(p, 'officers');
assert.deepEqual(look(), ['people2', 'officers1']);
assert.deepEqual(look(), []);
present(w, p, 'station', 150);
assert.deepEqual(look(), [], 'the bill is no crime');
sentence(p, 'people');
charge(p, 'city', 500);
assert.deepEqual(look(), ['people1', 'city1']);
const car = { id: 'x', type: 'vezel', driver: p.id, stolen: p.id, impact: undefined };
look(car);
car.impact = { tick: w.tick, speed: 3 };
assert.deepEqual(look(car), [], 'a scratch');
car.impact = { tick: w.tick, speed: 14 };
assert.deepEqual(look(car), ['crash1']);
car.impact = { tick: w.tick, speed: 14 };
assert.deepEqual(look(car), [], 'the same crash goes on');
p.escapedAt = w.tick;
assert.deepEqual(look(), ['escape1']);
p.arrest = { at: w.tick, stage: 'cuff' };
assert.deepEqual(look(), []);
p.arrest = { at: w.tick, exitUntil: w.tick + 90 };
assert.deepEqual(look(), ['arrest1']);
p.airCrash = w.tick;
p.hospitalUntil = w.tick + 300;
assert.deepEqual(look(), ['plane1']);
p.hospitalUntil = 0;
look();
w.tick += 300;
p.hospitalUntil = w.tick + 300;
assert.deepEqual(look(), ['hospital1']);
p.hospitalUntil = 0;
(p.deeds ??= []).push({ id: 'some' });
assert.deepEqual(look(), ['home1']);
p.activity = { kind: 'nightRace' };
look();
delete p.activity;
p.missionResult = { at: w.tick, reward: 500 };
assert.deepEqual(look(), ['race1']);
report({ ...w, tick: 5 }, p);
assert.deepEqual(notes, [], 'another city starts its own count');

// A queue is a traffic jam once it lasts longer than any red light, and only once.
const row = Array.from({ length: 6 }, (_, i) => ({ id: 'q' + i, ai: true, x: 200 + i * 7, z: 30 }));
const road = { tick: 0, cars: row }, watch = jams();
const wait = (seconds) => {
  let found = 0;
  for (let i = 0; i < seconds; i++) ((road.tick += 30), watch(road, { x: 0, z: 0 }) && found++);
  return found;
};
assert.equal(wait(25), 0);
assert.equal(wait(30), 1);
assert.equal(wait(400), 0);
for (const c of row) c.x += 300;
assert.equal(wait(30), 0);
assert.equal(wait(30), 1, 'another street');
const far = jams();
for (let i = 0; i < 90; i++) assert(!far({ tick: i * 30, cars: row }, { x: 0, z: 0 }, true), 'cars out of sight in a room stand still');

// The traffic of the city has none by itself.
const city = world(), walker = join(city, 'local', 'Sol'), calm = jams();
for (let i = 0; i < 30 * 75; i++) {
  step(city, { local: {} });
  assert(!calm(city, walker));
}
console.log('PASS newspaper: texts, editions, archive, what becomes news and traffic jams');
