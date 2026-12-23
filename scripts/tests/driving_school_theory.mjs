// Run with node scripts/tests/driving_school_theory.mjs, no DOM or CDN required.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { translator } from '../../page/game/driving-school/strings.js';
import { schoolText } from '../../page/game/driving-school/school-text.js';
import {
  library,
  cards,
  mockSeconds,
  mockLength,
  passMark,
  newPaper,
  answer,
  validExam,
  results,
  secondsLeft,
  submit,
  mark,
} from '../../page/game/driving-school/theory.js';

const start = Date.UTC(2026, 0, 1);
const languages = ['en', 'pt', 'ja'];
const bank = [...library.signs, ...library.rules];
assert.equal(cards.size, bank.length, 'Every card has a unique ID');
assert.ok(cards.size >= 100 && library.signs.length >= 38);
assert.equal(mockLength, 50);
assert.equal(mockSeconds, 1800);
assert.equal(passMark, 45);
const html = await readFile(new URL('../../page/game/driving-school/index.html', import.meta.url), 'utf8');
const keys = [...html.matchAll(/data-(?:t|label)="([^"]+)"/g)].map((m) => m[1]);
for (const [i, lang] of languages.entries()) {
  const t = translator(lang),
    statements = new Set();
  for (const key of [...keys, ...Object.keys(schoolText)]) assert.ok(t(key)?.trim(), lang + ' ' + key);
  for (const card of bank) {
    assert.ok(t('topic_' + card.topic));
    const fields = ['name', 'rule', 'yes', 'no'];
    if (library.signs.includes(card)) fields.push('alt');
    for (const field of fields) {
      assert.ok(card[field][i]?.trim(), lang + ' ' + card.id + ' ' + field);
      assert.equal(card[field].length, languages.length);
    }
    statements.add(card.yes[i]);
    statements.add(card.no[i]);
  }
  assert.equal(statements.size, cards.size * 2, 'Duplicate ' + lang + ' statement');
}
let seed = 94813;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const coverage = new Set();
for (let round = 0; round < 200; round++) {
  const paper = newPaper('mock', [], start, random);
  assert.ok(validExam(paper, false));
  assert.equal(paper.items.length, 50);
  const topics = paper.items.map((q) => cards.get(q.id));
  assert.equal(topics.filter((q) => q.alt).length, 12);
  assert.equal(topics.filter((q) => q.topic === 'ready').length, 4);
  assert.equal(topics.filter((q) => q.topic === 'hazards').length, 1);
  const trueCount = paper.items.filter((q) => q.truth).length;
  assert.ok(trueCount >= 20 && trueCount <= 30);
  for (const q of paper.items) coverage.add(q.id + q.truth);
}
assert.equal(coverage.size, 2 * cards.size);
const record = { progress: {} };
for (const expected of [44, 45, 50, 0]) {
  const paper = newPaper('mock', [], start, random);
  record.active = paper;
  for (const [i, q] of paper.items.entries()) {
    paper.index = i;
    q.flagged = i < 3;
    assert.equal(answer(paper, !q.truth, start + 123), true);
    if (i < expected) assert.equal(answer(paper, q.truth, start + 321), true);
  }
  const { correct, blank, wrong, flags, passed } = results(paper);
  assert.equal(correct, expected);
  assert.equal(blank, 0);
  assert.equal(wrong, 50 - expected);
  assert.equal(flags, 3);
  assert.equal(passed, expected >= 45);
  assert.ok(!validExam(paper, true));
  submit(paper, record, start + 5000);
  submit(paper, record, start + 6000);
  assert.ok(validExam(paper, true));
  assert.ok(!validExam(paper, false));
  assert.equal(answer(paper, true, start + 6000), false);
  assert.equal(paper.ended, start + 5000);
  assert.ok(!record.active);
}
assert.equal(record.runs, 4);
assert.equal(record.best, 50);
const paper = newPaper('mock', [], start, random);
const deadline = start + mockSeconds * 1000;
paper.items[0].flagged = true;
assert.equal(answer(paper, paper.items[0].truth, deadline - 1), true);
paper.index = 35;
const restored = JSON.parse(JSON.stringify(paper));
assert.ok(validExam(restored, false));
assert.equal(restored.index, 35);
assert.equal(restored.items[0].flagged, true);
assert.equal(secondsLeft(restored, start + 122000), 1678);
assert.equal(secondsLeft(restored, deadline - 1), 1);
assert.equal(secondsLeft(restored, deadline), 0);
assert.equal(answer(restored, true, deadline), false);
assert.equal(results(restored).blank, 49);
assert.equal(results(restored).wrong, 0);
assert.equal(results(restored).correct, 1);
submit(restored, record, deadline + 69000);
assert.equal(record.last.ended, deadline);
assert.equal(record.runs, 5);
assert.equal(record.best, 50);
for (const invalid of [
  null,
  {},
  { ...paper, index: -1 },
  { ...paper, started: 'bad' },
  { ...paper, items: paper.items.slice(1) },
  { ...paper, items: paper.items.map(() => paper.items[0]) },
]) {
  assert.equal(validExam(invalid, false), false);
}
for (const [kind, pool] of Object.entries(library)) {
  const first = pool.at(-1);
  const drill = newPaper(kind, pool, start, random, first);
  assert.equal(drill.items.length, 10);
  assert.equal(drill.items[0].id, first.id);
  assert.ok(drill.items.every((q) => pool.includes(cards.get(q.id))));
  const item = drill.items[0];
  assert.equal(answer(drill, !item.truth, deadline + 1), true);
  assert.equal(answer(drill, item.truth, deadline + 1), false);
  mark(record.progress, item);
  assert.equal(record.progress[item.id], false);
  const second = newPaper('errors', [first], deadline + 1000, random);
  assert.equal(second.items.length, 1);
  assert.equal(answer(second, second.items[0].truth), true);
  submit(second, record, deadline + 3000);
  assert.equal(record.progress[item.id], true);
  assert.equal(record.last, restored);
  assert.equal(record.runs, 5);
  assert.equal(results(second).passed, false);
}
console.log(
  'Aoba theory passed: ' +
    cards.size +
    ' concepts, ' +
    coverage.size +
    ' statements, EN/PT/JA, 200 papers, score boundaries, timer, restore and targeted review.',
);
