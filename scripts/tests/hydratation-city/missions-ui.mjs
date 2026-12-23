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
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'balanced', sound: false }),
    );
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  const key = (s) => page.keyboard.press(s);
  const expect = (selector, hasText) =>
    page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 12000 });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await expect('#backpack', 'Mochila');
  await key('F2');
  await expect('#title', 'Missões');
  assert.equal(await page.locator('.mission-row').count(), 5);
  assert(await page.isDisabled('[data-mission="target"]'));
  await snap('missions');
  await key('1');
  await expect('#mission-board', 'Carregar mercadorias');
  await key('Enter');
  await expect('#goal', 'Retire o caminhão');
  await snap('mission-gps');
  const arrive = (pickup) =>
    page.evaluate(async (pickup) => {
      const { w, p } = window.game();
      const { pose, driver } = await import('./core.js');
      const { x, z } = p.job.goal;
      Object.assign(pickup ? p : driver(w, p), pose(x, z - (pickup ? 3 : 0), Math.PI));
    }, pickup);
  await arrive(true);
  await expect('#use', 'Entrar');
  await key('f');
  await expect('#goal', 'Laguna');
  await arrive(false);
  await expect('#use', 'Carregar mercadorias');
  await page.tap('#use');
  await expect('#goal', 'Lima');
  await page.reload();
  await expect('#goal', 'Lima');
  await page.tap('#missions');
  await expect('[aria-current="step"]', 'Entregar o caminhão');
  await snap('mission-current');
  await key('Escape');
  await arrive(false);
  await expect('#use', 'Entregar o caminhão');
  await key('f');
  await expect('#cash', '1800');
  await expect('#notice', 'Missão concluída');
  await key('F2');
  await expect('.mission-row', 'Disponível em');
  assert(await page.isDisabled('[data-mission="haul"]'));
  assert(await page.isEnabled('[data-mission="transfer"]'));
  await snap('mission-cooldown');
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [code, label] of [
    ['2', 'Missões'],
    ['3', 'ミッション'],
    ['1', 'Missions'],
  ]) {
    await key('Escape');
    await key('u');
    await key(code);
    await expect('#missions', label);
    await key('t');
    await page.tap('#missions');
    await expect('#title', label);
    assert(
      await page.evaluate(() => {
        const dialog = document.getElementById('modal');
        const buttons = [...document.querySelectorAll('.panel-switches button')];
        return (
          dialog.scrollWidth <= dialog.clientWidth && buttons.every((b) => b.getBoundingClientRect().x >= 0)
        );
      }),
    );
    await snap('missions-320-' + code);
  }
  await page.tap('[data-mission="transfer"]');
  await page.tap('.mission-primary');
  await expect('#goal', 'SUV');
  await key('F2');
  await key('8');
  await page.waitForSelector('#goal:empty', { state: 'attached' });
  assert.deepEqual(errors, []);
  console.log(
    'PASS missions menu, GPS, delivery, reload, cancellation, keyboard, touch, EN/PT/JA and themes',
  );
} finally {
  await browser.close();
}
