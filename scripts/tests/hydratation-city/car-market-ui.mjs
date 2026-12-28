// Garages, used cars and scrapyards on the page: the door that opens by itself,
// the price beside each car, buying one, the map, the index and the guide, in
// the three languages, in the desktop window and on phones.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const cases = [
  { lang: 'pt', width: 960, height: 640, shop: 'usedCentral', say: { action: 'Carros usados', name: 'Segunda Marcha · usados', other: 'Boa Quilometragem · usados', bought: 'O carro é seu', closed: 'À noite ninguém vigia', cycle: 'O carro vendido no ferro-velho', beetle: 'Volkswagen Fusca 1975' } },
  { lang: 'en', width: 844, height: 390, touch: true, shop: 'usedNova', say: { action: 'Used cars', name: 'Good Miles · used cars', other: 'Second Gear · used cars', bought: 'The car is yours', closed: 'At night nobody watches them', cycle: 'A car sold at a scrapyard', beetle: 'Volkswagen Beetle 1975' } },
  { lang: 'ja', width: 390, height: 780, touch: true, shop: 'usedCentral', say: { action: '中古車', name: 'セカンドギア中古車', other: 'グッドマイル中古車', bought: '車はあなたのものです', closed: '夜は無人です', cycle: '解体場で売られた車', beetle: 'フォルクスワーゲン ビートル 1975' } },
];
for (const { lang, width, height, touch = false, shop, say } of cases) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && /WebGL|THREE|shader|Error/i.test(m.text()) && errors.push(m.text()));
  await page.addInitScript((l) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'low', sound: false, tour: { hidden: true, met: true } }));
  }, lang);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});' });
  });
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)', { timeout: 60000 });
  await page.evaluate(async () => {
    const { height } = await import('./world.js');
    Object.assign(game().w, { hour: 12, hourPaused: true, rain: 0 });
    window.stand = (x, z, a = 0) => { const { p, cam } = game(); Object.assign(p, { x, z, a, y: height(x, z), floor: 'G', v: 0, wanted: 0 }); cam.dir = a; };
  });
  const use = page.locator('#use'), content = page.locator('#content');

  // In front of a garage: its car is there and the door goes up.
  await page.evaluate(async () => {
    const { garages } = await import('./garage-plan.js'), g = garages[40];
    window.garage = g;
    stand(g.x, g.front + g.facing * 6, (-g.facing * Math.PI) / 2);
  });
  await page.waitForFunction(() => game().w.cars.some((c) => Math.hypot(c.x - garage.x, c.z - garage.z) < 0.5));
  await page.waitForTimeout(1600);
  if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/garage-${lang}.png` });

  // Beside a car with a price, on foot
  const first = await page.evaluate(async (shop) => {
    const { w, p } = game(), c = w.cars.find((o) => o.sale?.shop === shop && o.sale.bay < 5);
    c.type = 'beetleGreen';
    p.cash = c.sale.price + 11;
    stand(c.x + 1.45, c.z, -Math.PI / 2);
    return { id: c.id, price: c.sale.price, stock: w.cars.filter((o) => o.sale?.shop === shop).length };
  }, shop);
  await page.waitForFunction((text) => document.querySelector('#use').textContent.includes(text), say.beetle);
  const label = await use.textContent();
  assert(label.startsWith('F · ' + say.action) && !/Verde|Green|緑/.test(label), label);
  await page.waitForTimeout(700);
  if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/used-${lang}.png` });
  await use.click();
  await page.locator('#title', { hasText: say.name }).waitFor();
  const rows = content.locator('.dealer-option');
  assert.equal(await rows.count(), first.stock);
  assert((await rows.first().textContent()).includes(say.beetle), 'the one beside the player comes first');
  assert(/HC \d{4} · \d+ km\/h/.test(await rows.first().textContent()));
  assert(await rows.first().isEnabled());
  assert((await rows.evaluateAll((list) => list.filter((o) => o.disabled).length)) > 0, 'what is too expensive cannot be chosen');
  const fits = await page.evaluate(() => {
    const dialog = document.querySelector('dialog[open]').getBoundingClientRect(), list = document.querySelector('#content');
    return dialog.left >= 0 && dialog.right <= innerWidth && dialog.bottom <= innerHeight && list.scrollWidth <= list.clientWidth + 1;
  });
  assert(fits, 'the dialog fits');
  if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/used-list-${lang}.png` });
  await rows.first().click();
  await page.waitForFunction((id) => game().w.cars.find((c) => c.id === id).owner === game().p.id, first.id);
  await page.getByText(say.bought).first().waitFor();
  assert.equal(await page.evaluate(() => game().p.cash), 11);

  // At night the shop says so. The cars are there for the taking.
  await page.evaluate(async (shop) => {
    const { usedLot } = await import('./car-lots.js'), l = usedLot(shop), { w } = game();
    w.hour = 23;
    w.cars = w.cars.filter((c) => c.owner !== game().p.id);
    stand(l.desk.x, l.desk.z);
  }, shop);
  await page.getByText(say.closed).first().waitFor();

  // Index, menu and map
  await page.evaluate(() => (game().w.hour = 12));
  await page.keyboard.press(',');
  await content.getByRole('button', { name: say.action }).click();
  await page.getByText(say.cycle).first().waitFor();
  const entry = content.getByRole('button', { name: say.other });
  assert(/· \d+ /.test(await entry.textContent()));
  await entry.click();
  const life = page.locator('#content select', { has: page.locator(`option[value=usedNova]`) });
  await life.waitFor();
  assert.deepEqual((await life.locator('option[value^=used]').allTextContents()).map((s) => s.split(/ · [\d.,]+ k?m$/)[0]).sort(), [say.name, say.other].sort());
  assert.equal(await life.locator('optgroup', { has: page.locator('option[value=usedNova]') }).getAttribute('label'), say.action);
  assert((await content.getByRole('button', { name: say.action }).count()) === 1);
  // Its key is its own, and takes the player to the closest of the two.
  const keys = await page.locator('#modal [data-shortcut]:visible').evaluateAll((rows) => rows.map((row) => row.dataset.shortcut));
  assert.equal(keys.length, new Set(keys).size, 'one key each');
  // Not from the counter itself: whoever has arrived loses the mark at once.
  await page.evaluate(async (shop) => { const { desk } = (await import('./car-lots.js')).usedLot(shop); stand(desk.x, desk.z + 10); }, shop);
  await page.keyboard.press('.');
  await page.locator('#modal').waitFor({ state: 'hidden' });
  await page.keyboard.press('m');
  await page.waitForFunction((name) => [...document.querySelectorAll('.map-places [aria-pressed=true]')].some((b) => b.textContent.includes(name)), say.action);
  assert((await page.locator('#map-legend').textContent()).includes(say.action));
  if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/used-map-${lang}.png` });
  const goal = await page.evaluate(async (shop) => (await import('./car-lots.js')).usedLots.find((l) => l.id !== shop).desk.place, shop);
  assert(['usedCentral', 'usedNova'].includes(goal));
  assert.deepEqual(errors, []);
  console.log('PASS', lang, width + '×' + height, 'garage, used cars, night, index, menu and map');
  await page.close();
}
await browser.close();
