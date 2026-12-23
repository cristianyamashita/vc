// node scripts/tests/duckfall.mjs
// Add --browser with Playwright on NODE_PATH and VC_URL pointing at page/.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { LEVELS, course, today } from '../../page/game/duckfall/courses.js';
import { messages, translator } from '../../page/game/duckfall/strings.js';

const html = await readFile(new URL('../../page/game/duckfall/index.html', import.meta.url), 'utf8');
for (const [, key] of html.matchAll(/data-(?:label|t)="([^"]+)"/g)) assert.ok(messages[key], key);
for (const row of Object.values(messages)) assert.ok(row.length === 3 && row.every((s) => s.trim()));
assert.equal(translator('pt')('level', { n: '07' }), 'Fase 07');
assert.equal(today(new Date('2026-12-22T23:30:00-03:00')), '20261223');
assert.deepEqual(course('20261222'), course('20261222'));
assert.notDeepEqual(course('20261222').parts, course('20261223').parts);
const list = Array.from({ length: LEVELS }, (_, i) => String(i + 1));
for (let i = 0; i < 365; i++) list.push(today(new Date(Date.UTC(2026, 0, i + 1))));
for (const id of list) {
  const c = course(id);
  assert.equal(c.ducks, c.parts.filter((p) => p.kind === 'duck').length);
  assert.ok(c.ducks > 0 && c.balls >= c.ducks);
  for (const [i, a] of c.parts.entries()) {
    assert.ok([a.w, a.h, a.d].every((size) => size > 0));
    assert.ok(a.y + a.h / 2 < 8);
    for (const b of c.parts.slice(i + 1)) {
      // No blocks interpenetrating and exploding when the tower wakes up.
      const separated = [
        ['x', 'w'],
        ['y', 'h'],
        ['z', 'd'],
      ].some(([axis, span]) => Math.abs(a[axis] - b[axis]) + 1e-7 >= (a[span] + b[span]) / 2);
      assert.ok(separated, id + ' ' + a.kind + ' overlaps ' + b.kind);
    }
  }
}
console.log('Levels, daily layouts and translations passed.');

// Aim coordinates in world space, times in simulation ticks. Regression cases
// include delayed shots, shields and multiple targets with a single throw.
const shots = [
  [[0, -1.8, 1.36]],
  [[0, -1.12, 1.36]],
  [[0, 0, 1.13]],
  [
    [0, -3.21, 1.36],
    [460, 2.13, 5.08],
  ],
  [[0, -1.55, 1.36]],
  [[0, -2.4, 1.36]],
  [
    [0, 2.25, 1.13],
    [410, -2.12, 5.54],
  ],
  [
    [0, 0.79, 3.13],
    [460, -3.74, 3.27],
  ],
  [[0, 0, 2.02]],
  [
    [0, 3.97, 1.36],
    [460, -2.84, 5.84],
  ],
  [
    [0, -2.34, 2.1],
    [460, 3.81, 3.27],
  ],
  [[0, 2.93, 3.38]],
  [
    [0, -3.02, 1.36],
    [330, 3.73, 5.67],
  ],
  [
    [0, -2.25, 2.55],
    [330, 2.15, 5.54],
  ],
  [[0, -2.4, 1.08]],
  [
    [0, 1, 1.36],
    [460, -3.68, 5.95],
  ],
  [
    [80, -1.57, 4.51],
    [580, 3.69, 5.64],
  ],
  [
    [80, -0.73, 0.42],
    [540, 3.73, 5.98],
  ],
];
assert.equal(shots.length, LEVELS);

if (process.argv.includes('--browser')) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
  });
  try {
    const url = new URL('game/duckfall/', process.env.VC_URL || 'http://127.0.0.1:8777/page/').href;
    const page = await browser.newPage({
      viewport: { width: 960, height: 640 },
      locale: 'pt-BR',
      permissions: ['clipboard-write', 'clipboard-read'],
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    const waitFor = (s) => page.waitForSelector('[data-state="' + s + '"]', { timeout: 15000 });
    const click = (id) => page.click('#' + id);
    const press = (key) => page.keyboard.press(key);
    await page.goto(url);
    await waitFor('play');
    const results = await page.evaluate(async (shots) => {
      const { Round } = await import('./physics.js');
      const { course } = await import('./courses.js');
      const { readLink, link } = await import('./replay.js');
      for (const bad of ['#30', '#1/12,9999,0', '#1/3,0,0/10,0,0', '#1/xyz', '#bad'])
        if (readLink(bad)) throw new Error(bad);
      return shots.map((throws, i) => {
        const tape = readLink(link(String(i + 1), throws));
        const game = new Round(course(tape.id), () => {});
        for (const [tick, x, y] of tape.shots) {
          while (game.ticks < tick) game.step();
          game.shoot(x, y);
          if (game.canThrow) throw new Error('Missing cooldown');
        }
        for (let j = 0; j < 650 && !game.end; j++) game.step();
        return game.stars;
      });
    }, shots);
    assert.deepEqual(results, Array(LEVELS).fill(3));
    console.log('All 18 replays earned three stars.');
    for (const lang of ['en', 'ja', 'pt']) {
      await page.selectOption('#lang-switcher', lang);
      await press('?');
      assert.equal(await page.locator('#guide-title').textContent(), translator(lang)('help'));
      await press('Escape');
      for (const [width, height] of [
        [320, 530],
        [390, 844],
        [844, 390],
        [960, 640],
      ]) {
        await page.setViewportSize({ width, height });
        const overflow = await page.evaluate(() =>
          [...document.querySelectorAll('header,#hud,body')].map((el) => el.scrollWidth - el.clientWidth),
        );
        assert.deepEqual(overflow, [0, 0, 0], lang + '/' + width);
      }
    }
    await click('theme-switcher');
    await click('audio');
    await click('daily');
    assert.equal(await page.locator('#progress').textContent(), '0 / 3');
    await click('choose');
    await page.locator('#levels button').first().click();
    await press('Space');
    await waitFor('result');
    assert.equal(await page.locator('#stars .earned').count(), 3);
    await click('share');
    await page.waitForSelector('#toast:not([hidden])');
    const replay = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(replay.startsWith(url + '#1/'));
    const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem('vc.duckfall.v1')));
    assert.equal((await profile()).best[1].stars, 3);
    await click('next');
    await page.reload();
    await waitFor('play');
    assert.equal(await page.locator('#stage').textContent(), 'Fase 02');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    assert.equal(await page.locator('#audio').getAttribute('aria-pressed'), 'false');
    await page.evaluate(() => localStorage.clear());
    await page.goto(replay);
    await waitFor('watch');
    await waitFor('result');
    assert.equal(await profile(), null);
    await click('next');
    await waitFor('play');
    for (let i = 0; i < 3; i++) {
      await page.waitForSelector('#reticle:not([hidden])');
      await page.mouse.click(55, 360);
      await page.waitForFunction((n) => document.querySelectorAll('#ammo .spent').length === n, i + 1);
    }
    await waitFor('result');
    assert.equal(await page.locator('#outcome').textContent(), translator('pt')('lose'));
    await press('r');
    await waitFor('play');
    assert.equal(await page.locator('#ammo .orb').count(), 3);
    assert.deepEqual(errors, []);
    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    mobile.on('pageerror', (e) => errors.push(e.message));
    await mobile.goto(url);
    await mobile.waitForSelector('[data-state=play]');
    const mark = await mobile.locator('#reticle').boundingBox();
    await mobile.touchscreen.tap(mark.x + mark.width / 2, mark.y + mark.height / 2);
    await mobile.waitForSelector('[data-state=result]');
    assert.equal(await mobile.locator('#stars .earned').count(), 3);
    assert.deepEqual(errors, []);
    console.log('Keyboard, mouse, touch, layout, preferences, sharing, loss and retry passed.');
  } finally {
    await browser.close();
  }
}
