// The graphics test in the real game: once on the first start, again when asked
// from the settings, and never for somebody who chose a level by hand.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/', key = 'vc.hydratationCity.prefs.v1';
const browser = await chromium.launch({ channel: 'chrome' });
const known = ['low', 'balanced', 'high', 'ultra'];
async function visit(prefs, lang = 'en', slow = 0) {
  const context = await browser.newContext({ viewport: { width: 960, height: 640 } });
  // A graphics card that takes this long to answer, in milliseconds.
  if (slow) await context.addInitScript((slow) => {
    const { prototype } = WebGL2RenderingContext, read = prototype.readPixels;
    window.answers = 0;
    prototype.readPixels = function (...args) {
      answers++;
      for (const until = performance.now() + slow; performance.now() < until; );
      return read.apply(this, args);
    };
  }, slow);
  await context.addInitScript(([key, prefs, lang]) => {
    localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify(prefs));
    localStorage.setItem('app_lang', lang);
    window.steps = [];
    new MutationObserver(() => {
      const said = document.querySelector('#loading-step')?.textContent;
      if (said && steps.at(-1) !== said) steps.push(said);
    }).observe(document, { subtree: true, childList: true, characterData: true });
  }, [key, { sound: false, tour: { met: true, hidden: true }, ...prefs }, lang]);
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const open = async () => {
    await page.goto(base);
    await page.waitForSelector('#loading', { state: 'detached', timeout: 60000 });
    return page.evaluate(() => steps);
  };
  const saved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
  return { page, errors, open, saved, close: () => context.close() };
}
const testing = 'Testing the graphics…';
try {
  const first = await visit({});
  assert((await first.open()).includes(testing), 'the first start runs the test');
  let { tested, quality } = await first.saved();
  assert.equal(quality, 'auto');
  assert(known.includes(tested.level) && tested.fps.high > 0 && tested.pixels > 0 && tested.gpu);
  const { page } = first;
  await page.click('#config');
  assert.equal(await page.inputValue('#quality'), 'auto');
  assert.match(await page.textContent('#quality option[value=auto]'), /^Automatic \((Low|Balanced|High|Ultra)\)$/);
  assert.match(await page.textContent('#graphics-result'), /^Recommended for this computer: /);
  // One result per level when somebody asks, and the page goes on afterwards.
  await page.keyboard.press('t');
  assert(await page.isDisabled('#test-graphics'));
  await page.waitForFunction(() => !document.querySelector('#test-graphics').disabled, null, { timeout: 40000 });
  ({ tested } = await first.saved());
  assert.deepEqual(Object.keys(tested.fps).sort(), [...known].sort());
  assert(!tested.again);
  const shown = await page.textContent('#graphics-result');
  for (const name of ['Low', 'Balanced', 'High', 'Ultra']) assert(shown.includes(name), shown);
  assert(await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.querySelector('#modal');
    return scrollWidth <= clientWidth;
  }), 'the result fits the window');
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/gauge-settings.png' });
  // Closing the settings in the middle is fine: the city moves on after the test.
  await page.keyboard.press('t');
  await page.keyboard.press('Escape');
  await page.evaluate(() => (document.querySelector('#fps').textContent = ''));
  await page.waitForFunction(() => document.querySelector('#fps').textContent.endsWith('FPS'), null, { timeout: 30000 });
  // Reloading must find the result and open without a test.
  assert(!(await first.open()).includes(testing), 'the second start does not repeat it');
  assert.deepEqual(first.errors, []);
  await first.close();
  console.log('PASS first start, settings and second start:', tested.level, JSON.stringify(tested.fps));

  // A level chosen by hand is not tested, and a low result moves the switches.
  const [manual, low, moved] = await Promise.all([
    visit({ quality: 'balanced' }),
    visit({ tested: { version: tested.version, level: 'low' } }, 'pt'),
    visit({ tested: { ...tested, gpu: 'Another card' } }, 'ja'),
  ]);
  assert(!(await manual.open()).includes(testing));
  assert.equal((await manual.saved()).tested, undefined);
  await low.open();
  await low.page.click('#config');
  assert.equal(await low.page.textContent('#quality option[value=auto]'), 'Automática (Baixa)');
  // 0.75 of the size at one device pixel each, as in the Low preset.
  assert.equal(await low.page.evaluate(() => document.querySelector('#city').width), 720);
  const steps = await moved.open();
  assert(steps.includes('画質をテスト中…'), 'a backup from another computer is tested again');
  assert.notEqual((await moved.saved()).tested.gpu, 'Another card');
  for (const v of [manual, low, moved]) {
    assert.deepEqual(v.errors, []);
    // A city left open slows the next ones down.
    await v.close();
  }
  console.log('PASS level chosen by hand, low result and another computer, in three languages');

  // Without a graphics card one picture is enough, and the city opens in Low.
  const weak = await visit({}, 'en', 700);
  assert((await weak.open()).includes(testing));
  const { tested: poor, shadows, bloom } = await weak.saved();
  assert.deepEqual([poor.level, poor.again, shadows, bloom], ['low', true, false, false]);
  assert.equal(await weak.page.evaluate(() => answers), 2, 'one picture, after what was still being drawn');
  assert.equal(await weak.page.evaluate(() => document.querySelector('#city').width), 720);
  // The low result of a busy first start is checked once more, and then it stays.
  assert((await weak.open()).includes(testing));
  assert.equal((await weak.saved()).tested.again, undefined);
  assert(!(await weak.open()).includes(testing));
  assert.deepEqual(weak.errors, []);
  console.log('PASS very slow computer: Low after one picture, checked once more');
} finally {
  await browser.close();
}
