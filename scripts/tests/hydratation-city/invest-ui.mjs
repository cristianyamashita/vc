// The bank and the tablet in the browser: the counter, the account, orders, the chart, the
// news, the homes and the money on the tablet, in both themes and the three languages.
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
  const shot = async (name) => shots && (await page.waitForTimeout(400), await page.screenshot({ path: `${shots}/invest-${name}.png` }));
  const text = () => page.locator('#content').innerText();
  const click = (s) => page.locator('#content button').filter({ hasText: s }).first().click();
  const go = (x, z, a, hour = 12) => page.evaluate(async ([x, z, a, hour]) => {
    const { p, w } = window.game(), { pose } = await import('./core.js');
    w.hour = hour, w.hourPaused = true, w.people = [];
    Object.assign(p, pose(x, z, a));
  }, [x, z, a, hour]);
  const state = () => page.evaluate(() => JSON.parse(JSON.stringify({ cash: window.game().p.cash, invest: window.game().p.invest ?? null, pin: window.game().pin })));
  const fits = async () => {
    assert(await page.evaluate(() => { const c = document.getElementById('content'); return c.scrollWidth <= c.clientWidth + 1; }), 'cut off at the side');
    const box = await page.locator('#modal').boundingBox();
    assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= 960 && box.y + box.height <= 640);
  };
  const closed = () => page.waitForFunction(() => !document.getElementById('modal').open);
  await page.evaluate(() => (window.game().p.cash = 50000));

  // The tablet before there is an account: one sees the market and the way to the bank.
  await go(-566, 6, -Math.PI / 2);
  await page.waitForTimeout(1500);
  await shot('street');
  await page.keyboard.press('=');
  await page.waitForSelector('#modal.tablet .tablet-apps');
  assert.equal(await page.locator('.tablet-app').count(), 8);
  await fits();
  await shot('home');
  await page.locator('[data-app=invest]').click();
  assert.match(await text(), /abra sua conta grátis no banco/);
  await click('Mercado');
  assert.equal(await page.locator('.invest-row').count(), 10);
  await fits();
  await shot('market-closed');
  await page.locator('[data-asset=GOLD]').click();
  assert.equal(await page.locator('.invest-order').count(), 0);
  await click('Marcar o banco no GPS');
  await page.waitForSelector('.map-layout');
  assert.equal((await state()).pin.place, 'bankOffice');
  await shot('map');
  await page.keyboard.press('Escape');
  await closed();

  // The bank at night, and by day
  await go(-566, -26.8, -Math.PI / 2, 22);
  await page.waitForFunction(() => /banco abre/.test(document.getElementById('goal').textContent));
  await shot('night');
  await go(-566, -26.8, -Math.PI / 2);
  await page.waitForFunction(() => /Banco de investimentos/.test(document.getElementById('use').textContent));
  await shot('counter');
  await page.keyboard.press('f');
  await page.waitForSelector('.invest-list');
  assert(!(await page.locator('#modal.tablet').count()));
  await shot('bank');
  await click('Abrir conta grátis');
  await page.waitForFunction(() => window.game().p.invest);
  await page.waitForSelector('.invest-list');
  await page.keyboard.press('Escape');
  await closed();

  // Orders from the tablet, far away and at night
  await go(0, -8, 0, 23);
  await page.keyboard.press('=');
  await page.locator('[data-app=invest]').click();
  await page.locator('[data-asset=GOLD]').click();
  await page.waitForSelector('.invest-sheet');
  await page.locator('#invest-units').fill('7');
  assert.match(await page.locator('.invest-order.buy').innerText(), /Comprar · \$1/);
  await page.locator('.invest-quick button').filter({ hasText: '+10' }).first().click();
  assert.equal(await page.locator('#invest-units').inputValue(), '17');
  await page.locator('#invest-units').fill('9999');
  assert(await page.locator('.invest-order.buy').isDisabled());
  assert.match(await page.locator('.invest-order.buy').innerText(), /Faltam/);
  await page.locator('#invest-units').fill('20');
  await shot('order');
  await page.locator('.invest-order.buy').click();
  await page.waitForFunction(() => window.game().p.invest.own.GOLD?.n === 20);
  await page.waitForSelector('#modal.tablet .invest-order.sell');
  let now = await state();
  assert.equal(now.cash, 50000 - now.invest.own.GOLD.paid);
  // The value under the pointer, and with the arrow keys
  await page.locator('.invest-chart svg').hover({ position: { x: 90, y: 60 } });
  assert.match(await page.locator('.invest-chart output').innerText(), /\$.+min/);
  const tip = await page.locator('.invest-chart output').innerText();
  await page.locator('.invest-chart svg').focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowLeft');
  assert.notEqual(await page.locator('.invest-chart output').innerText(), tip);
  await shot('chart');
  await click(/^.?6 h/);
  await fits();
  // Half an order back
  await page.locator('#invest-units').fill('5');
  await page.locator('.invest-order.sell').click();
  await page.waitForFunction(() => window.game().p.invest.own.GOLD.n === 15);
  // More of everything, a profit and a loss, and dividends received
  await page.evaluate(async () => {
    const { p, w } = window.game(), { allHomes } = await import('./estate.js');
    Object.assign(p.invest, { earned: 812 });
    Object.assign(p.invest.own, { AURA: { n: 40, paid: 4100 }, LAGN: { n: 120, paid: 12900, got: 640 }, CITY: { n: 50, paid: 5000, got: 172 } });
    p.deeds = ['town', 'flat'].map((kind) => {
      const o = allHomes().find((h) => h.kind === kind);
      w.estate.held[o.id] = p.lot;
      return { id: o.id, kind, paid: o.price, since: w.tick, level: 0, works: [], ...(kind === 'town' && { let: { next: w.tick + 50000, who: 4, left: 3 } }) };
    });
  });
  await page.waitForSelector('.invest-sheet');
  await page.keyboard.press('Escape');
  await click('Carteira');
  assert.equal(await page.locator('.invest-row').count(), 4);
  assert.match(await text(), /Investido hoje[\s\S]*Dividendos[\s\S]*Próximo pagamento em/);
  await fits();
  await shot('wallet');
  await click('Notícias');
  assert((await page.locator('.invest-paper').count()) >= 8);
  await fits();
  await shot('news');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.tablet-apps');
  await shot('home-full');
  await page.locator('[data-app=worth]').click();
  assert.match(await text(), /Tudo o que você tem[\s\S]*Só o saldo paga/);
  await fits();
  await shot('worth');
  await page.keyboard.press('Escape');

  // The homes, with the showcase of today, and no orders away from the office
  await page.locator('[data-app=homes]').click();
  assert.match(await text(), /Alugado para/);
  assert(await page.locator('#modal.tablet').count());
  await shot('homes');
  await click('Vitrine de hoje');
  assert((await page.locator('.estate-card').count()) > 15);
  await page.locator('.estate-card').first().click();
  await page.waitForSelector('.estate-sheet');
  assert.match(await text(), /feitos na imobiliária/);
  assert(!/^.?Comprar/m.test(await text()));
  await fits();
  await shot('listing');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.estate-grid');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.tablet-apps');
  // The map from the tablet leads back to it.
  await page.locator('[data-app=map]').click();
  await page.waitForSelector('.map-layout');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.tablet-apps');
  await page.keyboard.press('Escape');
  await closed();

  // Dividends arrive with a notice.
  await page.evaluate(() => { const { p, w } = window.game(); p.invest.due = 321.5, p.invest.next = w.tick; });
  await page.waitForFunction(() => /Dividendos recebidos · \+\$32/.test(document.getElementById('goal').textContent));
  await shot('dividends');
  // No tablet in a hospital bed
  await page.evaluate(() => (window.game().p.hospitalUntil = window.game().w.tick + 20));
  await page.keyboard.press('=');
  assert(!(await page.evaluate(() => document.getElementById('modal').open)));
  await page.waitForFunction(() => !window.game().p.hospitalUntil);
  await page.evaluate(() => delete window.game().p.bill);
  await page.waitForTimeout(300);
  if (await page.evaluate(() => document.getElementById('modal').open)) await page.evaluate(() => document.getElementById('modal').close());

  for (const lang of ['en', 'ja']) {
    await page.selectOption('#lang-switcher', lang);
    await page.evaluate(() => document.body.classList.add('light'));
    await page.keyboard.press('=');
    await page.waitForSelector('.tablet-apps');
    await fits();
    await shot('home-' + lang);
    await page.locator('[data-app=invest]').click();
    await fits();
    await shot('wallet-' + lang);
    await page.locator('[data-asset=LAGN]').click();
    await fits();
    await shot('order-' + lang);
    await page.locator('#close').click();
  }
  assert.deepEqual(errors, []);
  console.log('PASS bank, account, tablet, orders, chart, news, homes, money, dividends and languages');
} finally {
  await browser.close();
}
