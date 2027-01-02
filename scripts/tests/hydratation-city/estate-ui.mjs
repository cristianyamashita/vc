// The real estate office in the browser: the showcase, a purchase, the main home on the
// map, a rental, a sale, the city menu inside a home of the player, tenants and the panel.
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
  const shot = async (name) => shots && (await page.waitForTimeout(500), await page.screenshot({ path: `${shots}/estate-${name}.png` }));
  const click = (s) => page.locator('#content button').filter({ hasText: s }).first().click({ timeout: 15000 });
  const text = () => page.locator('#content').innerText();
  const go = (x, z, a = Math.PI / 2, hour = 12) =>
    page.evaluate(async ([x, z, a, hour]) => {
      const { p, w } = window.game();
      const { pose } = await import('./core.js');
      w.hour = hour, w.hourPaused = true, w.people = [];
      Object.assign(p, pose(x, z, a));
    }, [x, z, a, hour]);
  const state = () => page.evaluate(() => {
    const { p, pin } = window.game();
    return JSON.parse(JSON.stringify({ cash: p.cash, deeds: p.deeds ?? [], lease: p.lease, primary: p.primary, pin }));
  });
  await page.evaluate(() => (window.game().p.cash = 1000000));
  await go(-566, 8);
  await page.waitForTimeout(1500);
  await shot('street');
  // The office is closed at night and says so.
  await go(-566, 26.8, Math.PI / 2, 22);
  await page.waitForFunction(() => /imobiliária abre/.test(document.getElementById('goal').textContent));
  await go(-566, 26.8);
  await page.waitForFunction(() => /Imobiliária/.test(document.getElementById('use').textContent));
  await shot('counter');
  await page.keyboard.press('f');
  await page.waitForSelector('.estate-grid .estate-card');
  const offered = await page.locator('.estate-card').count();
  assert(offered >= 23 && offered <= 29, offered);
  // The dialog fits the window and nothing in it is cut off at the side.
  const box = await page.locator('#modal').boundingBox();
  assert(box.x >= 0 && box.y >= 0 && box.y + box.height <= 640);
  assert(await page.evaluate(() => { const c = document.getElementById('content'); return c.scrollWidth <= c.clientWidth + 1; }));
  await shot('showcase');
  await page.locator('.estate-kinds button').filter({ hasText: 'Sobrado' }).click();
  assert((await page.locator('.estate-card').count()) < 6);
  await page.locator('.estate-card').first().click();
  await page.waitForSelector('.estate-sheet');
  assert.match(await text(), /Preço[\s\S]*Aluguel[\s\S]*\/dia/);
  await shot('detail');
  const before = await state();
  // Back to the list where it was, also with Esc twice in a row; then the menu closes.
  const top = () => page.evaluate(() => document.getElementById('modal').scrollTop);
  await page.locator('#back').click();
  assert.equal(await page.locator('.estate-kinds button[aria-pressed=true]').innerText().then((s) => /Sobrado/.test(s)), true);
  await page.locator('.estate-kinds button').filter({ hasText: 'Todos' }).click();
  await page.evaluate(() => (document.getElementById('modal').scrollTop = 150));
  const from = await top();
  assert(from > 0);
  await page.locator('.estate-card').nth(12).evaluate((b) => b.click());
  await page.locator('.estate-orders button').filter({ hasText: 'Ver no mapa' }).click();
  await page.waitForSelector('.map-layout');
  await shot('map-back');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.estate-sheet');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.estate-grid');
  assert.equal(await top(), from);
  assert(!(await page.locator('#back').isVisible()));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('modal').open);
  // Without the money, the orders are off and say how much is missing.
  await page.evaluate(() => (window.game().p.cash = 100));
  await page.keyboard.press('f');
  await page.locator('.estate-kinds button').filter({ hasText: 'Sobrado' }).click();
  await page.locator('.estate-card').first().click();
  for (const order of [/Comprar/, /Alugar/]) {
    const b = page.locator('.estate-orders button').filter({ hasText: order });
    assert(await b.isDisabled());
    assert.match(await b.innerText(), /Faltam \$/);
  }
  await shot('poor');
  await page.keyboard.press('1');
  assert.equal((await state()).deeds.length, 0);
  await page.keyboard.press('Escape');
  await page.evaluate(() => (window.game().p.cash = 1000000));
  await page.locator('.estate-card').first().click();
  await click(/^.?Comprar/);
  await page.waitForFunction(() => window.game().p.deeds?.length === 1);
  await page.waitForSelector('.estate-sheet');
  let now = await state();
  const [house] = now.deeds;
  assert.equal(house.kind, 'town');
  assert.equal(now.cash, before.cash - house.paid);
  assert.equal(now.primary, undefined);
  assert.match(await text(), /Você pagou[\s\S]*Vale hoje/);
  await shot('bought');
  await click('Esta é a minha casa');
  await page.waitForFunction((id) => window.game().p.primary === id, house.id);
  await page.waitForSelector('.estate-sheet');
  await page.locator('#close').click();
  // The map leads to the new home.
  const door = await page.evaluate(async (id) => (await import('./estate.js')).doorOf(id), house.id);
  await page.keyboard.press('m');
  await page.waitForSelector('.map-places');
  await page.locator('.map-places button').filter({ hasText: 'Minha casa' }).click();
  await page.waitForTimeout(300);
  await shot('map');
  await page.keyboard.press('f');
  await page.waitForTimeout(300);
  now = await state();
  assert(now.pin && Math.hypot(now.pin.x - door.x, now.pin.z - door.z) < 1, JSON.stringify(now.pin));
  if (await page.locator('#modal[open]').count()) await page.keyboard.press('Escape');
  // Rent a trailer: it becomes the home, and the day is paid now.
  await page.keyboard.press('f');
  await page.waitForSelector('.estate-kinds');
  await page.locator('.estate-kinds button').filter({ hasText: 'Trailer' }).click();
  await page.locator('.estate-card').first().click();
  await click(/^.?Alugar/);
  await page.waitForFunction(() => window.game().p.lease);
  now = await state();
  assert.equal(now.primary, now.lease.id);
  await page.waitForSelector('.estate-sheet');
  assert.match(await text(), /Próximo aluguel em/);
  await shot('leased');
  await click('Encerrar o aluguel');
  await click('Encerrar o aluguel');
  await page.waitForFunction(() => !window.game().p.lease);
  // The menu stays open. Sell the house, after a question.
  await page.waitForSelector('.estate-sums');
  await page.waitForTimeout(200);
  await shot('mine');
  await page.locator('.estate-card').first().click();
  const cash = (await state()).cash;
  await click(/Vender/);
  assert.match(await text(), /5%/);
  await click(/Vender/);
  await page.waitForFunction(() => !window.game().p.deeds?.length);
  assert.equal((await state()).cash, cash + Math.round(house.paid * 0.95));
  await page.waitForSelector('.estate-tabs');
  await page.locator('#close').click();
  // Inside an apartment of one's own, the city menu makes it the home.
  await page.evaluate(async () => {
    const { p, w } = window.game();
    const { allHomes } = await import('./estate.js');
    const { visitPose } = await import('./addresses.js');
    const o = allHomes().find((h) => h.kind === 'flat' && h.level === 1);
    p.deeds = [{ id: o.id, kind: 'flat', paid: 45000, since: w.tick, level: 0, works: [] }];
    w.estate.held[o.id] = p.lot;
    const { visit } = await import('./addresses.js'), { seatsIn } = await import('./places.js');
    Object.assign(p, visitPose(o.a, 1));
    const { x, y, z } = seatsIn(visit(p.floor)).find((q) => !q.other && !q.pose);
    Object.assign(p, { x, y, z });
  });
  await page.waitForFunction(() => /Imóvel seu/.test(document.getElementById('goal').textContent));
  await page.keyboard.press(',');
  await shot('city-menu');
  await click('Esta é a minha casa');
  await page.waitForFunction(() => window.game().p.primary === window.game().p.deeds[0].id);
  await page.keyboard.press(',');
  await click('Compras em casa');
  await shot('store');
  assert.match(await text(), /Sofá/);
  assert.match(await text(), /Imobiliária/);
  await page.keyboard.press('Escape');
  // Tenants: from the panel at the office, and what it shows anywhere in the city.
  await go(-566, 26.8);
  await page.evaluate(async () => {
    const { p, w } = window.game(), { allHomes } = await import('./estate.js');
    for (const kind of ['town', 'beach', 'penthouse']) {
      const o = allHomes().find((h) => h.kind === kind);
      p.deeds.push({ id: o.id, kind, paid: o.price, since: w.tick, level: 0, works: [] });
      w.estate.held[o.id] = p.lot;
    }
  });
  const card = (kind) => page.locator('.estate-card').filter({ hasText: kind }).first();
  const mine = async () => {
    await page.keyboard.press('f');
    await page.locator('.estate-tabs button').filter({ hasText: 'Meus imóveis' }).click();
  };
  await mine();
  assert.match(await text(), /Valor total[\s\S]*Renda de aluguel[\s\S]*Aluguéis recebidos/);
  await card('Sobrado').click();
  assert.match(await text(), /5 a 10 dias/);
  await shot('let');
  await click('Alugar para alguém');
  await page.waitForFunction(() => window.game().p.deeds.find((d) => d.kind === 'town').let);
  await page.waitForSelector('.estate-sheet');
  assert.match(await text(), /Procurando inquilino[\s\S]*Inquilino chega em[\s\S]*Deixar vazio/);
  assert.match(await page.locator('body').innerText(), /Procurando inquilino · Sobrado/);
  await shot('seeking');
  await page.locator('#close').click();
  // The wait goes by at once, then a day.
  const skip = (kind) => page.evaluate((kind) => {
    const { p, w } = window.game();
    p.deeds.find((d) => d.kind === kind).let.next = w.tick;
  }, kind);
  await skip('town');
  await page.waitForFunction(() => /chegou ao seu imóvel · Sobrado · .*\/dia/.test(document.getElementById('goal').textContent));
  await shot('came');
  const saved = await page.evaluate(() => window.game().p.cash);
  await skip('town');
  await page.waitForFunction(() => /Aluguel recebido/.test(document.getElementById('goal').textContent));
  const rent = await page.evaluate(() => window.game().p.deeds.find((d) => d.kind === 'town').earned);
  assert.equal((await state()).cash, saved + rent);
  await shot('paid');
  await page.evaluate(() => {
    const { p, w } = window.game(), [, , beach, penthouse] = p.deeds;
    beach.let = { next: w.tick + 40000, who: 4, left: 1 }, beach.earned = 26400;
    penthouse.let = { next: w.tick + 90000 };
  });
  // Far from the office the panel shows everything and arranges nothing.
  await go(0, -8);
  await page.keyboard.press(',');
  await shot('city');
  await click('Meus imóveis');
  await page.waitForSelector('.estate-sums');
  assert.match(await text(), /Alugado para [\s\S]*Procurando inquilino/);
  await shot('panel');
  const fits = () => page.evaluate(() => { const c = document.getElementById('content'); return c.scrollWidth <= c.clientWidth + 1; });
  assert(await fits());
  await card('Sobrado').click();
  assert.match(await text(), /Inquilino[\s\S]*Próximo pagamento em[\s\S]*Aluguéis recebidos/);
  assert(!/Encerrar|Vender ·|Esta é a minha casa/.test(await text()));
  await shot('away');
  // Back to the panel, to the city menu that led there, and out
  await page.keyboard.press('Escape');
  await page.waitForSelector('.estate-sums');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.city-list');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('modal').open);
  // Ending the contract asks first.
  await go(-566, 26.8);
  await mine();
  await card('Sobrado').click();
  assert(!/Esta é a minha casa/.test(await text()));
  await shot('tenant');
  await click('Encerrar o contrato');
  assert.match(await text(), /não é pago/);
  await click('Encerrar o contrato');
  await page.waitForFunction(() => !window.game().p.deeds.find((d) => d.kind === 'town').let);
  await page.waitForSelector('.estate-sheet');
  await page.locator('#close').click();
  // The last day of a contract
  await skip('beach');
  await page.waitForFunction(() => /saiu do imóvel · Casa de praia · Aluguel recebido · \$6/.test(document.getElementById('goal').textContent));
  await shot('left');
  // The other languages, in the light theme
  for (const lang of ['en', 'ja']) {
    await page.selectOption('#lang-switcher', lang);
    await page.evaluate(() => document.body.classList.add('light'));
    await page.keyboard.press(',');
    await page.locator('#content button').filter({ hasText: lang === 'en' ? 'My homes' : '自分の物件' }).click();
    await page.waitForSelector('.estate-sums');
    assert(await fits());
    await shot('panel-' + lang);
    await page.locator('.estate-card').nth(2).click();
    await shot('tenant-' + lang);
    await page.locator('#close').click();
  }
  for (const [lang, word] of [['en', 'Real estate office'], ['ja', '不動産屋']])
    assert.equal(await page.evaluate(async (l) => (await import('./strings.js')).strings.agency[l === 'en' ? 0 : 2], lang), word);
  assert.deepEqual(errors, []);
  console.log('PASS office, showcase, purchase, main home on the map, rental, sale, city menu, tenants and the panel of homes');
} finally {
  await browser.close();
}
