// The lawyer in the browser: the office from the street and inside, the charges, the
// payment, the refusals and the way there on the map, in both themes and three languages.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const shots = process.env.HC_SHOTS;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load|net::/.test(m.text()) && errors.push(m.text()));
  await page.route('**/app.js', async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: (await r.text()) + '\nwindow.game=()=>({p,w,cam,pin,act});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'medium', shadows: false, bloom: false, sound: false }));
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  const shot = async (name) => shots && (await page.waitForTimeout(500), await page.screenshot({ path: `${shots}/lawyer-${name}.png` }));
  const text = () => page.locator('#content').innerText();
  const closed = () => page.waitForFunction(() => !document.getElementById('modal').open);
  const go = (z, a, hour, charged, cash) => page.evaluate(async ([z, a, hour, charged, cash]) => {
    const { p, w } = window.game(), { pose } = await import('./core.js');
    w.hour = hour, w.hourPaused = true, w.people = [];
    Object.assign(p, pose(-487, z, a), { cash });
    if (charged) p.charges = { people: { n: 2, sum: 3000 }, officers: { n: 1, sum: 3000 }, robbery: { n: 3, sum: 900 }, theft: { n: 1, sum: 500 }, dents: { n: 2, sum: 412.6 } };
    else delete p.charges;
  }, [z, a, hour, charged, cash]);
  const open = async () => {
    await page.waitForFunction(() => /advogado|Law|法律/.test(document.getElementById('use').textContent));
    await page.keyboard.press('f');
    await page.waitForSelector('#lawyer-leave');
    const box = await page.locator('#modal').boundingBox();
    assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= 960 && box.y + box.height <= 640);
    assert(await page.evaluate(() => { const c = document.getElementById('content'); return c.scrollWidth <= c.clientWidth + 1; }), 'cut off at the side');
  };
  await go(-5, -Math.PI / 2, 12, false, 0);
  await page.waitForTimeout(1500);
  await shot('street');
  await page.keyboard.press('m');
  await page.waitForSelector('.map-layout');
  await page.locator('.map-places button').filter({ hasText: 'Escritório do advogado' }).click();
  await page.waitForFunction(() => window.game().pin?.place === 'lawyer');
  await page.keyboard.press('Escape');
  await closed();
  await go(-25.5, -Math.PI / 2, 23, false, 9000);
  await open();
  assert.match(await text(), /nenhuma acusação/);
  assert.equal(await page.evaluate(() => window.game().pin), null);
  await shot('clean');
  await page.keyboard.press('Enter');
  await closed();
  await shot('inside');
  // Not enough money
  await go(-25.5, -Math.PI / 2, 12, true, 100);
  await open();
  assert(await page.locator('#lawyer-pay').isDisabled());
  assert.match(await page.locator('#lawyer-pay').innerText(), /Faltam \$2\.544/);
  await page.locator('#lawyer-leave').click();
  await closed();
  // With the police at the door
  await go(-25.5, -Math.PI / 2, 12, true, 9000);
  await page.evaluate(() => (window.game().p.wanted = 30));
  await open();
  assert(await page.locator('#lawyer-pay').isDisabled());
  assert.match(await text(), /polícia na porta/);
  await shot('chased');
  await page.locator('#lawyer-leave').click();
  await closed();
  await page.evaluate(() => (window.game().p.wanted = 0));
  await open();
  assert.match(await text(), /Se você for preso[\s\S]*\$7\.963[\s\S]*\$2\.644/);
  await shot('charges');
  await page.locator('#lawyer-pay').click();
  await page.waitForFunction(() => window.game().p.cash === 9000 - 2644 && !window.game().p.charges);
  await closed();
  await shot('paid');
  for (const lang of ['en', 'ja']) {
    await page.selectOption('#lang-switcher', lang);
    await page.evaluate(() => document.body.classList.add('light'));
    await go(-25.5, -Math.PI / 2, 12, true, 9000);
    await open();
    await shot('charges-' + lang);
    await page.locator('#lawyer-leave').click();
    await closed();
  }
  assert.deepEqual(errors, []);
  console.log('PASS lawyer: street, map, charges, refusals, payment and languages');
} finally {
  await browser.close();
}
