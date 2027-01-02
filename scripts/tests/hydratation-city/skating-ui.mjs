import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    serviceWorkers: 'block',
    hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  // Change only the test profile's starting point between scenes.
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p,cam});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'balanced', sound: false }),
    );
  });
  const expect = (selector, hasText) =>
    page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 12000 });
  const key = (s) => page.keyboard.press(s);
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await expect('#backpack', 'Mochila');
  await key('2');
  await expect('#notice', 'hall');
  await key('1');
  await expect('#backpack', 'Patins');
  await page.waitForSelector('#skate-normal[aria-pressed=true]');
  await page.keyboard.down('w');
  await expect('#speed', '25,3 km/h');
  await key('2');
  await page.waitForSelector('#skate-fast[aria-pressed=true]');
  await expect('#speed', '50,5 km/h');
  await expect('#backpack', 'Patins');
  await snap('roller');
  await key('1');
  await page.waitForSelector('#skate-normal[aria-pressed=true]');
  await page.keyboard.up('w');
  // S brakes. Space jumps, see jump-ui.mjs.
  await page.keyboard.down('s');
  await expect('#speed', /^0 km/);
  await page.keyboard.up('s');
  await page.tap('#backpack');
  assert(await page.locator('.equipment').last().isDisabled());
  await snap('backpack');
  await page.locator('.equipment').first().tap();
  await expect('#backpack', 'Mochila');
  assert(await page.locator('#bag-options').isVisible());
  await page.tap('#backpack');
  await page.tap('#map');
  await page.getByRole('button', { name: 'Skate', exact: true }).tap();
  await expect('#goal', 'Skate');
  await page.evaluate(async () => {
    const { p } = window.game();
    const { pose } = await import('./core.js');
    Object.assign(p, pose(672.9, 787.9));
  });
  await expect('#use', 'Pegar skate');
  await snap('find');
  await key('f');
  await expect('#backpack', 'Skate');
  await page.tap('#skate-fast');
  await page.waitForSelector('#skate-fast[aria-pressed=true]');
  await snap('board');
  await page.reload();
  await expect('#backpack', 'Skate');
  await page.waitForSelector('#skate-fast[aria-pressed=true]');
  await key('0');
  await expect('#backpack', 'Mochila');
  assert(await page.locator('#skate-modes').isHidden());
  await snap('packed');
  // The game needs a computer: the smallest window is the one of the desktop.
  await page.setViewportSize({ width: 960, height: 640 });
  await page.tap('#theme-switcher');
  for (const [lang, label] of [
    ['en', 'Inline skates'],
    ['ja', 'インラインスケート'],
    ['pt', 'Patins'],
  ]) {
    await page.selectOption('#lang-switcher', lang);
    await page.tap('#backpack');
    await expect('.equipment', label);
    assert.equal(await page.locator('#bag-options').evaluate((e) => e.scrollWidth <= e.clientWidth), true);
    await snap('touch-' + lang);
    await page.tap('#backpack');
    assert(await page.locator('#bag-options').isHidden());
  }
  await page.tap('#backpack');
  await page.locator('.equipment').last().tap();
  await expect('#backpack', 'Skate');
  await page.waitForSelector('#skate-normal[aria-pressed=true]');
  await page.tap('#skate-fast');
  await page.waitForSelector('#skate-fast[aria-pressed=true]');
  await snap('touch-board');
  await page.setViewportSize({ width: 780, height: 380 });
  const modes = await page.locator('#skate-modes').boundingBox();
  const controls = await page.locator('#touch').boundingBox();
  assert(modes.y + modes.height < controls.y);
  await snap('touch-board-wide');
  await page.tap('#skate-normal');
  await page.waitForSelector('#skate-normal[aria-pressed=true]');
  assert(await page.locator('#bag-options').isVisible());
  await page.getByRole('button', { name: 'Deixar skate aqui' }).tap();
  await expect('#backpack', 'Mochila');
  await page.setViewportSize({ width: 960, height: 640 });
  const encounter = () =>
    page.evaluate(async () => {
      const { p, w } = window.game();
      const { pose } = await import('./core.js');
      const npc = w.people.find((o) => o.id === 209);
      Object.assign(npc, pose(707, 788, Math.PI));
      Object.assign(p, pose(705, 788));
    });
  await encounter();
  await expect('#use', 'Roubar skate');
  await snap('skater');
  await page.tap('#use');
  await expect('#goal', 'Fuja de skate');
  await snap('chase');
  await expect('#goal', 'recuperou');
  assert.equal(await page.locator('#speed').textContent(), '');
  await page.evaluate(async () => {
    const { p } = window.game();
    const { homeBoard } = await import('./skating.js');
    const b = homeBoard(p);
    Object.assign(p, b, { x: b.x + 1.7, z: b.z + 0.55, a: -Math.PI / 2, v: 0 });
  });
  await expect('#use', 'Pegar skate');
  await snap('hall');
  await page.tap('#use');
  await expect('#notice', 'Skate na mochila');
  assert(await page.evaluate(() => window.game().p.homeBoardTaken));
  await page.reload();
  await expect('#goal', 'Entrada');
  assert(await page.evaluate(() => window.game().p.homeBoardTaken));
  await page.click('#menu');
  await page.getByRole('button', { name: /Voltar para casa/ }).click();
  await page.click('#backpack');
  await page.getByRole('button', { name: 'Deixar skate aqui' }).click();
  await encounter();
  await expect('#use', 'Roubar skate');
  await key('f');
  await key('2');
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await expect('#speed', '86,4 km/h');
  await expect('#goal', /Fuja de skate · [3-8]\d \/ 100 m/);
  await snap('escape');
  await expect('#goal', 'O skate é seu');
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  assert(await page.evaluate(() => window.game().p.owned.includes('skate')));
  await snap('won');
  assert.deepEqual(errors, []);
  console.log(
    'PASS skating keyboard, touch, map, street and home boards, saves, pursuit, locales and both themes',
  );
} finally {
  await browser.close();
}
