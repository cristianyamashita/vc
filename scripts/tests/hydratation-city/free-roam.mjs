import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const snapshot = async (name) => {
    if (process.env.HC_SHOTS)
      await page.screenshot({ path: process.env.HC_SHOTS + '/freedom/' + name + '.png' });
  };
  await page.addInitScript(() => localStorage.setItem('app_lang', 'pt'));
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  assert.equal(await page.locator('#goal').textContent(), '');
  assert.equal(await page.locator('#speed').textContent(), '');
  await snapshot('home');
  const keys = page.keyboard;
  for (const key of ['Shift', 'w', 'd']) await keys.down(key);
  await page.locator('#use').filter({ hasText: 'Roubar veículo' }).waitFor();
  for (const key of ['d', 'w', 'Shift']) await keys.up(key);
  await snapshot('steal');
  await keys.press('f');
  await page.locator('#speed').filter({ hasText: 'D2' }).waitFor();
  assert.match(await page.locator('#goal').textContent(), /^Procurado · (Chamando uma viatura|1 viatura · Chegada em \d+ s)(\nF6 · Dupla com Noa)?$/);
  await page.locator('#goal').filter({ hasText: /^Procurado · 1 viatura · Chegada em \d+ s/ }).waitFor();
  assert.equal(await page.locator('dialog').isVisible(), false);
  await keys.press('1');
  await page.locator('#speed').filter({ hasText: 'D1' }).waitFor();
  await keys.down('w');
  await page.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 35);
  await keys.up('w');
  await snapshot('drive');
  await keys.down('Space');
  await page.locator('#use').filter({ hasText: 'Sair do veículo' }).waitFor();
  await keys.up('Space');
  await keys.press('f');
  await page.locator('#use').filter({ hasText: 'Entrar no veículo' }).waitFor();
  await page.click('#use');
  await page.locator('#speed').filter({ hasText: 'D1' }).waitFor();
  await page.reload();
  await page.locator('#speed').filter({ hasText: 'D1' }).waitFor();
  assert.doesNotMatch(await page.locator('#goal').textContent(), /Maré|Entrega|Retire/);
  await page
    .locator('#goal')
    .filter({ hasText: /Fuga · \d+ \/ 500 m/ })
    .waitFor({ timeout: 90000 }); // it drives through the city
  await snapshot('police');
  await page.locator('#goal').filter({ hasText: 'Prisão em' }).waitFor();
  await snapshot('arrest-countdown');
  await page
    .locator('#goal')
    .filter({ hasText: /Você foi preso.*delegacia/ })
    .waitFor();
  assert.equal(await page.locator('#speed').textContent(), '');
  await snapshot('arrest');
  await page.reload();
  await page
    .locator('#goal')
    .filter({ hasText: /Você foi preso.*delegacia/ })
    .waitFor();
  assert.equal(await page.locator('#speed').textContent(), '');
  assert.deepEqual(errors, []);
  console.log('PASS free start, theft, immediate driving, exit, re-entry, arrest countdown and reload');
} finally {
  await browser.close();
}
