// Serve page/ at VC_URL, then run with Playwright on NODE_PATH.
// node scripts/tests/tidebreak.mjs --simulation runs the campaign without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../../page/game/tidebreak/dive.js', import.meta.url), 'utf8');
const Dive = runInNewContext(source + '\nDive');
assert(!Dive.valid({ ...Dive.initial(), index: 7 }));
assert(!Dive.valid({ ...Dive.initial(), powers: [-1, 0, 2] }));
const idle = Dive.enter(Dive.initial());
for (let tick = 0; tick < 1800; tick++) Dive.step(idle, { x: 0, z: 0 }, 1 / 60);
assert.equal(idle.state, 'lost');
const mirror = Dive.enter(Dive.initial());
mirror.shots.push({ x: 0, z: 3, dir: { x: 0, z: 1 }, speed: 6, dmg: 12 });
Dive.step(mirror, { x: 0, z: 0, wave: true }, 1 / 60);
assert.equal(mirror.shots[0].friendly, true);
assert(mirror.shots[0].dir.z < 0);
const waypoints = [
  [],
  [
    [4, 4],
    [4, -5],
  ],
  [
    [2, 5],
    [2, -6],
  ],
  [],
  [
    [0, 6.2],
    [10, 6.2],
  ],
  [
    [-2.5, 5],
    [-2.5, 0],
  ],
  [],
];
for (const route of [
  [0, 0, 0],
  [1, 1, 1],
  [2, 2, 2],
  [0, 1, 2],
]) {
  let save = Dive.initial();
  for (let i = 0; i < Dive.levels.length; i++) {
    assert(Dive.valid(save));
    const g = Dive.enter(JSON.parse(JSON.stringify(save)));
    const way = waypoints[i].concat([[g.pad.x, g.pad.z]]);
    for (let tick = 0; tick < 2400 && g.state === 'play'; tick++) {
      const motion = { x: 0, z: 0, auto: true, wave: g.time > 1.65 && !g.pilot.wave };
      if (!g.enemies.length && !g.countdown && way.length) {
        const dx = way[0][0] - g.pilot.x,
          dz = way[0][1] - g.pilot.z;
        if (Math.hypot(dx, dz) < 0.2) way.shift();
        else Object.assign(motion, { x: dx * 5, z: dz * 5 });
      }
      Dive.step(g, motion, 1 / 60);
      assert(g.boxes.every((b) => Math.abs(g.pilot.x - b.x) >= b.w / 2 || Math.abs(g.pilot.z - b.z) >= b.d / 2));
    }
    assert.equal(g.state, i === 6 ? 'won' : 'cleared', 'deck ' + (i + 1));
    assert(g.score > save.score);
    if (g.level.reinforcements) assert.equal(g.round, 2);
    if (i < 6) save = Dive.advance(g, i % 2 ? undefined : route[i / 2]);
  }
}
console.log('Campaign, upgrades, defeat, rebound and obstacles passed.');
if (process.argv.includes('--simulation')) process.exit(0);

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8756';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ locale: 'pt-BR', viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && /shader|webgl/i.test(m.text())) errors.push(m.text());
  });
  page.setDefaultTimeout(12000);
  await page.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
  const card = page.locator('#games article[data-card-id="tidebreak"]');
  assert.equal(await card.locator('.row').getAttribute('data-seq'), '#141');
  const url = base + '/' + (await card.locator('.link').getAttribute('href'));
  await page.goto(url);
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('vc.tidebreak.v1')));
  const click = (selector) => page.click(selector);
  const press = (key) => page.keyboard.press(key);
  const fits = () =>
    page.evaluate(() => document.body.scrollHeight === innerHeight && document.body.scrollWidth === innerWidth);
  assert(await fits());
  assert.equal(await page.textContent('#start span'), 'Mergulhar');
  await press('?');
  assert(await page.isVisible('#helpBox'));
  await press('Escape');
  await click('#theme-switcher');
  await click('#sound');
  await click('#start');
  await page.waitForSelector('#mission');
  await press('Escape');
  assert(await page.isVisible('[data-action=resume]'));
  await click('[data-action=help]');
  await press('Escape');
  await click('[data-action=resume]');
  await press('v');
  await page.waitForSelector('#target');
  await press('v');
  await press('q');
  await page.waitForFunction(() => document.querySelector('#switch span').textContent === 'Arco');
  await page.keyboard.down('f');
  await page.waitForFunction(() => !document.querySelector('#beacon').hidden);
  await page.keyboard.up('f');
  await page.keyboard.down('w');
  await page.waitForSelector('[data-action=shell]');
  await page.keyboard.up('w');
  await click('[data-action=shell]');
  await page.waitForFunction(() => document.getElementById('sector').textContent === '140 m');
  assert.equal((await state()).checkpoint.index, 1);
  assert.deepEqual((await state()).checkpoint.powers, [0, 1, 0]);
  await page.reload();
  assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
  assert.equal((await state()).muted, true);
  await click('#continue');
  await page.waitForSelector('#mission');
  assert.equal(await page.textContent('#sector'), '140 m');
  assert.equal(await page.textContent('.readouts > div:nth-child(2) b'), '60');
  await press('Space');
  await press('e');
  await page.waitForFunction(
    () => document.getElementById('wave').disabled && document.getElementById('dash').disabled
  );
  await click('#pause');
  await click('[data-action=menu]');
  await click('#start');
  await click('[data-action=cancel]');
  assert.equal((await state()).checkpoint.index, 1);
  await page.selectOption('#lang-switcher', 'ja');
  assert.equal(await page.textContent('#start span'), '潜水開始');
  await page.selectOption('#lang-switcher', 'en');
  assert.equal(await page.textContent('#start span'), 'Start dive');
  assert.deepEqual(errors, []);
  const saved = await state();
  await page.goto(base + '/utils/backup.html');
  const downloaded = page.waitForEvent('download');
  await click('#btn-export');
  const backup = readFileSync(await (await downloaded).path());
  assert.deepEqual(JSON.parse(JSON.parse(backup.toString()).localStorage['vc.tidebreak.v1']), saved);
  for (const mode of ['merge', 'replace']) {
    await page.setInputFiles('#file-input', {
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: backup,
    });
    await page.evaluate(() => localStorage.removeItem('vc.tidebreak.v1'));
    if (mode === 'replace') page.once('dialog', (dialog) => dialog.accept());
    await click('#btn-import-' + mode);
    await page.waitForSelector('#btn-import-' + mode, { state: 'hidden' });
    await page.waitForFunction(() => !!localStorage.getItem('vc.tidebreak.v1'));
    assert.deepEqual(await state(), saved);
  }
  const mobile = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  await mobile.goto(url);
  await mobile.tap('#start');
  await mobile.waitForSelector('#sea');
  assert((await mobile.isVisible('#stick')) && (await mobile.isVisible('#fire')));
  await mobile.tap('#dash');
  await mobile.waitForFunction(() => document.getElementById('dash').disabled);
  console.log('Card, languages, theme, sound, cameras, controls, checkpoint, backup and mobile layout passed.');
} finally {
  await browser.close();
}
