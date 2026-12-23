import { signLessons } from './sign-lessons.js';
import { ruleLessons } from './driving-rules.js';

export const library = { signs: signLessons, rules: ruleLessons };
export const cards = new Map([...signLessons, ...ruleLessons].map((card) => [card.id, card]));
export const mockSeconds = 30 * 60;
export const passMark = 45;

// The provisional test groups its 50 statements by chapters 1, 4, 5 and 6
// of the traffic manual (12, 4, 33 and 1). The subtopic mix is Aoba's.
// https://www.police.pref.fukushima.jp/03.tetuduki/-jyouhoukoukai/reiki_int/reiki_honbun/u244RG00003530.html
const distribution = {
  regulatory: 6,
  warning: 3,
  markings: 1,
  lights: 2,
  ready: 4,
  departure: 4,
  lanes: 4,
  people: 5,
  speed: 4,
  changing: 4,
  overtaking: 3,
  junctions: 6,
  automatic: 3,
  hazards: 1,
};
export const mockLength = Object.values(distribution).reduce((sum, n) => sum + n, 0);

function shuffled(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function examCards(random) {
  const pool = [...cards.values()];
  const selection = Object.entries(distribution).flatMap(([topic, count]) => {
    const group = pool.filter((card) =>
      topic === 'markings' ? ['indication', 'marking'].includes(card.topic) : card.topic === topic,
    );
    return shuffled(group, random).slice(0, count);
  });
  return shuffled(selection, random);
}

export function newPaper(kind, pool = [], now = Date.now(), random = Math.random, first) {
  const mock = kind === 'mock';
  const deck = mock ? examCards(random) : shuffled(pool, random);
  if (!mock) {
    if (first && deck.includes(first)) deck.unshift(...deck.splice(deck.indexOf(first), 1));
    deck.splice(10);
  }
  if (!deck.length) throw new Error('Empty question pool');
  // Avoid long sheets with all statements of the same polarity, without
  // revealing the exact number of correct statements in a particular run.
  const target = Math.round(deck.length * (0.4 + random() * 0.2));
  const variants =
    deck.length < 5
      ? deck.map(() => random() < 0.5)
      : shuffled(
          deck.map((_, i) => i < target),
          random,
        );
  return {
    kind,
    started: now,
    index: 0,
    items: deck.map(({ id }, i) => ({ id, truth: variants[i], answer: null, flagged: false })),
  };
}

export function validExam(paper, submitted) {
  if (
    !paper ||
    paper.kind !== 'mock' ||
    !Number.isFinite(paper.started) ||
    (submitted ? !Number.isFinite(paper.ended) : paper.ended != null) ||
    !Number.isInteger(paper.index) ||
    paper.index < 0 ||
    paper.index >= mockLength ||
    !Array.isArray(paper.items) ||
    paper.items.length !== mockLength
  )
    return false;
  return (
    paper.items.every(
      (q) =>
        q &&
        cards.has(q.id) &&
        typeof q.truth === 'boolean' &&
        [null, true, false].includes(q.answer) &&
        typeof q.flagged === 'boolean',
    ) && new Set(paper.items.map((q) => q.id)).size === mockLength
  );
}

export function secondsLeft(paper, now = Date.now()) {
  return Math.max(
    0,
    Math.min(mockSeconds, mockSeconds - Math.floor(((paper.ended ?? now) - paper.started) / 1000)),
  );
}

export function answer(paper, value, now = Date.now()) {
  const item = paper.items[paper.index];
  if (
    typeof value !== 'boolean' ||
    paper.ended != null ||
    (paper.kind === 'mock' ? !secondsLeft(paper, now) : item.answer !== null)
  )
    return false;
  item.answer = value;
  return true;
}

export function results(paper) {
  const missed = paper.items.filter((q) => q.answer !== q.truth);
  const correct = paper.items.length - missed.length;
  const blank = missed.filter((q) => q.answer === null).length;
  const flags = paper.items.filter((q) => q.flagged).length;
  return {
    correct,
    blank,
    wrong: missed.length - blank,
    flags,
    missed,
    passed: paper.kind === 'mock' && correct >= passMark,
  };
}

// One record per concept. Getting it right in a later quiz clears the error
// without altering the mark of the original paper.
export function mark(progress, item) {
  progress[item.id] = item.answer === item.truth;
}

export function submit(paper, record, now = Date.now()) {
  if (paper.ended != null) return;
  const mock = paper.kind === 'mock';
  paper.ended = mock ? Math.min(paper.started + mockSeconds * 1000, now) : now;
  for (const item of paper.items) mark(record.progress, item);
  if (mock) {
    record.best = Math.max(record.best ?? 0, results(paper).correct);
    record.runs = (record.runs || 0) + 1;
    record.last = paper;
    delete record.active;
  }
}
