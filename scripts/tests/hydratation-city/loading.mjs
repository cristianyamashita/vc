// The opening screen counts files, so its total has to follow the code.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const game = new URL('../../../page/game/hydratation-city/', import.meta.url);
const read = (name) => readFileSync(new URL(name, game), 'utf8');
const files = new Set(), libraries = new Set(), queue = ['loading.js', 'device.js', 'app.js'];
while (queue.length) {
  const file = queue.pop();
  if (files.has(file)) continue;
  files.add(file);
  const code = read(file);
  for (const [, name] of code.matchAll(/(?:from|import)\s*'\.\/([\w-]+\.js)'/g)) queue.push(name);
  for (const [, name] of code.matchAll(/from\s*'(three[^']*)'/g)) libraries.add(name);
  // Everything else that is imported on demand arrives after the opening screen.
  if (code.includes("import('./view.js')")) queue.push('view.js');
}
const source = read('loading.js');
assert.equal(+source.match(/codeFiles = (\d+)/)[1], files.size + libraries.size, 'codeFiles in loading.js');
assert(!/^import/m.test(source), 'the opening screen must not wait for other files');

const words = new Function(source.match(/const words = ({[\s\S]*?\n});/)[0] + 'return words')();
assert.deepEqual(Object.keys(words), ['en', 'pt', 'ja']);
for (const lang of ['pt', 'ja']) assert.deepEqual(Object.keys(words[lang]), Object.keys(words.en));
const share = new Function(source.match(/const share = {.*};/)[0] + 'return share')();
assert(Math.abs(Object.values(share).reduce((a, b) => a + b) - 1) < 1e-9);

// It runs before the game, and nothing behind it can be reached until it leaves.
const page = read('index.html');
// A phone or a tablet must not download the game, so only loading.js starts it. The
// analytics tag of the whole collection is no part of the game, and nothing waits for it.
const scripts = [...page.matchAll(/<script([^>]*) src="([^"]+)"/g)].map(([, how, src]) => ({ how, src }));
const analytics = scripts.filter((s) => s.src.startsWith('https://www.googletagmanager.com/gtag/js?'));
assert.deepEqual(scripts.filter((s) => !analytics.includes(s)).map((s) => s.src), ['loading.js']);
assert(analytics.every((s) => /\basync\b/.test(s.how)), 'the opening screen must not wait for the analytics');
assert(source.indexOf("import('./device.js')") < source.indexOf("game.src = 'app.js'"));
for (const lang in words) assert(words[lang].refused.includes('{device}'), lang);
assert(page.indexOf('id="loading"') < page.indexOf('<header inert>'));
assert(page.includes('<main inert>'));
// Another host must be able to save these files for offline use.
const saved = read('standalone.js').match(/const modules = `([^`]*)`/)[1].split(/\s+/);
for (const file of files) assert(saved.includes(file.slice(0, -3)), file + ' in standalone.js');
console.log('PASS opening screen: file count, three languages, order and offline list');
