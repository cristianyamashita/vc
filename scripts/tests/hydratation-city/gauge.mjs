// Which level the graphics test recommends, when it runs again, and what
// Automatic does with the answer. gauge-ui.mjs runs it in the real game.
import assert from 'node:assert/strict';
import { fpsOf, nextLevel, outdated, recommend, version } from '../../../page/game/hydratation-city/gauge.js';
import { adaptiveQuality, adopt, autoLevel, drawnSettings, preset, switches } from '../../../page/game/hydratation-city/quality.js';
globalThis.devicePixelRatio = 2;

// A computer is a time per picture for each level. The opening screen must reach
// the same answer as the full test without timing everything.
const computers = [
  ['strong', { low: 1.5, balanced: 2.5, high: 3.5, ultra: 6 }, 'ultra', 2],
  ['good, but not for Ultra', { low: 3, balanced: 5, high: 7, ultra: 14 }, 'high', 2],
  ['common', { low: 4, balanced: 7.5, high: 10, ultra: 15 }, 'high', 1],
  ['modest', { low: 7, balanced: 14, high: 24, ultra: 50 }, 'balanced', 2],
  ['weak', { low: 25, balanced: 30, high: 40, ultra: 90 }, 'low', 2],
  ['hopeless', { low: 90, balanced: 200, high: 300, ultra: 600 }, 'low', 1],
];
for (const [name, times, level, pictures] of computers) {
  assert.equal(recommend(times), level, name);
  const timed = {};
  for (let next; (next = nextLevel(timed)); ) timed[next] = times[next];
  assert.equal(recommend(timed), level, name + ' at the opening');
  assert.equal(Object.keys(timed).length, pictures, name);
}
assert(fpsOf(10) < 100 && fpsOf(10) > 50, 'a frame costs more than its picture');

const here = { gpu: 'Card A', pixels: 4e6 }, tested = { version, level: 'high', ...here };
assert(outdated(undefined, here));
assert(!outdated(tested, here));
assert(!outdated(tested, { ...here, pixels: 3e6 }), 'a slightly smaller window');
assert(outdated(tested, { ...here, pixels: 1.2e6 }), 'a much smaller window');
assert(outdated(tested, { ...here, gpu: 'Card B' }), 'a backup restored on another computer');
assert(!outdated(tested, { ...here, gpu: '' }), 'a browser that hides the card');
assert(!outdated({ version, level: 'high' }, here));
assert(outdated({ ...tested, version: version - 1 }, here));
assert(outdated({ ...tested, level: 'low', again: true }, here), 'a low first result is checked once more');

// Automatic takes over the switches of its level, but not those set by hand.
const settings = {};
preset(settings, 'auto');
assert.equal(autoLevel(settings), 'high');
assert(switches.every((k) => settings[k] === true));
settings.reflections = false;
adopt(settings, { ...tested, level: 'balanced' });
assert.deepEqual([settings.quality, settings.shadows, settings.bloom, settings.wet], ['auto', true, false, false]);
assert.equal(settings.reflections, false);
adopt(settings, { ...tested, level: 'low' });
assert.equal(settings.shadows, false);
preset(settings, 'high');
adopt(settings, { ...tested, level: 'low' });
assert(settings.quality === 'high' && settings.shadows, 'a level chosen by hand stays');
adopt(settings, { level: 'nonsense' });
assert.equal(autoLevel(settings), 'high');

// The drawing gets the level itself, and the trial of another one leaves no trace.
const mine = { renderScale: 85, contactSamples: 6 };
preset(mine, 'auto');
Object.assign(mine, { renderScale: 85, tested: { ...tested, level: 'balanced' } });
const seen = drawnSettings(mine);
assert.deepEqual([seen.quality, seen.adaptive, seen.renderScale], ['balanced', true, 85]);
seen.trial = 'ultra';
assert.deepEqual([seen.quality, seen.adaptive, seen.renderScale, seen.bloom], ['ultra', false, undefined, true]);
seen.trial = null;
assert.deepEqual([seen.quality, mine.quality, 'trial' in mine], ['balanced', 'auto', false]);
mine.quality = 'low';
assert.deepEqual([seen.quality, seen.adaptive], ['low', false], 'a change in the settings is seen at once');

// Automatic still lowers the resolution of its level, and never above it.
for (const level of ['low', 'balanced', 'high', 'ultra']) {
  const auto = drawnSettings({ quality: 'auto', tested: { ...tested, level } }), quality = adaptiveQuality();
  const { scale: most, ultra } = quality(auto, 60, 0);
  assert.equal(ultra, level === 'ultra');
  for (let i = 0; i < 20; i++) assert(quality(auto, 60, 2).scale <= most, level);
  let least;
  for (let i = 0; i < 20; i++) least = quality(auto, 15, 2).scale;
  assert(least < most && least >= 0.5, level);
}
console.log('PASS graphics test: recommendation, when to repeat it, Automatic and its switches');
