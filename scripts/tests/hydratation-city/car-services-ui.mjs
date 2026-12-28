// The extra services of the shops for used cars on the page: the menu at the
// counter, a stolen car made legal, its new plate, a GPS and the cars on the map,
// in the three languages and both themes.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const cases = [
  { lang: 'pt', width: 960, height: 640, theme: 'dark', say: { menu: 'Serviços extras', legal: 'Legalizar carro roubado', gps: 'Adicionar GPS no carro', none: 'Nenhum carro com GPS', no: 'Primeiro entre neste pátio', done: 'Carro legalizado', yours: 'Este carro já é seu', fitted: 'GPS instalado', has: 'Este carro já tem GPS', hint: 'Serviços extras no balcão', mine: 'Meus carros' } },
  { lang: 'en', width: 1440, height: 900, theme: 'light', say: { menu: 'Extra services', legal: 'Make a stolen car legal', gps: 'Add a GPS to the car', none: 'No car with a GPS', no: 'Drive the car into this yard', done: 'The car is legal', yours: 'This car is already yours', fitted: 'GPS installed', has: 'This car already has a GPS', hint: 'Extra services at the counter', mine: 'My cars' } },
  { lang: 'ja', width: 960, height: 640, theme: 'light', say: { menu: '追加サービス', legal: '盗難車を合法化', gps: '車にGPSを取り付ける', none: 'GPS付きの車はまだありません', no: '先に車でこの敷地に入り', done: '車は合法になり', yours: 'この車はすでにあなたのものです', fitted: 'GPSを取り付けました', has: 'この車にはもうGPSが付いています', hint: '追加サービスはカウンターで', mine: 'マイカー' } },
];
for (const { lang, width, height, theme, say } of cases) {
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && /WebGL|THREE|shader|Error/i.test(m.text()) && errors.push(m.text()));
  await page.addInitScript(([l, theme]) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('app_theme', theme);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'low', sound: false, tour: { hidden: true, met: true } }));
  }, [lang, theme]);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,pin});' });
  });
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)', { timeout: 60000 });
  const use = page.locator('#use'), content = page.locator('#content'), modal = page.locator('#modal');
  const shot = (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/services-${name}-${lang}.png` });
  const fits = async (what) => assert(await page.evaluate(() => {
    const box = document.querySelector('dialog[open]').getBoundingClientRect(), list = document.querySelector('#content');
    return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight && list.scrollWidth <= list.clientWidth + 1;
  }), what + ' fits');
  await page.evaluate(async () => {
    const { height } = await import('./world.js'), { usedLots } = await import('./car-lots.js');
    Object.assign(game().w, { hour: 12, hourPaused: true, rain: 0 });
    window.shop = usedLots[0];
    window.stand = (x, z, a = 0) => { const { p, cam } = game(); Object.assign(p, { x, z, a, y: height(x, z), floor: 'G', v: 0, wanted: 0 }); delete p.pursuit; cam.dir = a; };
    window.put = (id, type, x, z, a, more) => { const c = { id, type, x, z, a, y: height(x, z), floor: 'G', v: 0, damage: 0, fast: false, ...more }; game().w.cars.push(c); return c; };
  });
  const openShop = async () => {
    await page.evaluate(() => stand(shop.desk.x, shop.desk.z, -Math.PI / 2));
    await page.waitForFunction(async () => (await import('./core.js')).action(game().w, game().p) === 'usedCars');
    await page.waitForTimeout(250);
    await page.keyboard.press('f');
    await page.locator('#extra-services').waitFor();
  };

  // Without a car there is nothing to do. The menu is in sight below the list.
  await openShop();
  const menu = page.locator('#extra-services');
  assert((await menu.textContent()).includes(say.menu));
  const box = await menu.boundingBox();
  assert(box.y + box.height <= height, 'the button is in sight');
  await shot('shop');
  await page.keyboard.press(';');
  await page.locator('#title', { hasText: say.menu }).waitFor();
  assert.equal(await content.locator('.service').count(), 2);
  await fits('the menu');
  await shot('menu');
  const legal = content.getByRole('button', { name: say.legal }), gps = content.getByRole('button', { name: say.gps });
  // Both say why they cannot be chosen, with the mouse or with their keys.
  for (const row of [legal, gps]) assert((await row.isDisabled()) && (await row.textContent()).includes(say.no));
  for (const key of ['1', '2']) await page.keyboard.press(key);
  assert.equal(await content.locator('.service').count(), 2);
  await page.keyboard.press('b');
  await menu.waitFor();
  await page.keyboard.press('Escape');

  // The map has nothing to mark yet and says where to get it.
  await page.keyboard.press('m');
  const mark = page.locator('#map-mine');
  await mark.click();
  await content.getByText(say.none).waitFor();
  assert.equal(await mark.getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#map-my-cars').count(), 0);
  await page.keyboard.press('Escape');

  // Into the yard with somebody's car
  await page.evaluate(() => {
    const at = shop.at(3, 4), { p, w } = game();
    put('theirs', 'mustang', at.x, at.z, Math.PI / 2, { bodyColor: 0x2f5f8a });
    stand(at.x + 2.2, at.z, Math.PI);
    p.cash = 9000;
  });
  await page.waitForFunction(async () => (await import('./core.js')).nearest(game().w, game().p)?.id === 'theirs');
  await page.waitForTimeout(250);
  await page.keyboard.press('f');
  await page.waitForFunction(() => game().w.cars.find((c) => c.id === 'theirs').driver);
  await page.evaluate(() => { const { p } = game(); p.wanted = 0; delete p.pursuit; });
  await page.getByText(say.hint).first().waitFor();
  await shot('yard');
  await page.keyboard.press('f');
  await page.waitForFunction(() => game().p.drove === 'theirs');
  await openShop();
  await menu.click();
  assert((await legal.isEnabled()) && (await gps.isEnabled()), 'a stolen car without a GPS');
  await legal.click();
  await page.locator('.service-car').waitFor();
  const { price, before } = await page.evaluate(async () => {
    const { salePrice } = await import('./core.js'), { numberPlate } = await import('./car-market.js');
    const c = game().w.cars.find((o) => o.id === 'theirs');
    return { price: Math.round(salePrice(c) * 0.1), before: numberPlate(c) };
  });
  assert((await page.locator('.service-car').textContent()).includes(before));
  assert.equal(await content.locator('.service-list li').count(), 3);
  await fits('the offer');
  await shot('legal');
  const confirm = content.locator('.rental-footer button').last();
  assert((await confirm.textContent()).replace(/\D/g, '').endsWith(String(price)), await confirm.textContent());
  await confirm.click();
  await modal.waitFor({ state: 'hidden' });
  await page.getByText(say.done).first().waitFor();
  const car = await page.evaluate(() => { const { w, p } = game(), c = w.cars.find((o) => o.id === 'theirs'); return { ...c, mine: c.owner === p.id, cash: p.cash }; });
  assert(car.mine && !car.stolen && car.plate !== before && car.cash === 9000 - price);
  await page.evaluate(() => { const c = game().w.cars.find((o) => o.id === 'theirs'); stand(c.x, c.z + 6, -Math.PI / 2); });
  await page.waitForTimeout(500);
  await shot('plate');

  // The GPS, once
  await openShop();
  await menu.click();
  assert((await legal.isDisabled()) && (await legal.textContent()).includes(say.yours) && (await legal.textContent()).includes('✓'), 'legal already');
  await shot('owned');
  await gps.click();
  await page.locator('.service-car', { hasText: car.plate }).waitFor();
  await shot('gps');
  await confirm.click();
  await page.getByText(say.fitted).first().waitFor();
  assert.equal(await page.evaluate(() => game().p.cash), 9000 - price - 300);
  await openShop();
  await menu.click();
  assert(await legal.isDisabled());
  assert((await gps.isDisabled()) && (await gps.textContent()).includes(say.has) && (await gps.textContent()).includes('✓'), 'has one already');
  await fits('the menu with both done');
  await shot('done');
  // Another car of the player in the yard can still get one, and the menu names it.
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const at = shop.at(-3, 6); put('bought', 'gtr', at.x, at.z, Math.PI / 2, { owner: game().p.id }); });
  await openShop();
  await menu.click();
  assert((await gps.isEnabled()) && /GT-R.*HC \d{4}/.test(await gps.textContent()), await gps.textContent());
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const { w } = game(); w.cars.splice(w.cars.findIndex((c) => c.id === 'bought'), 1); });

  // Two cars far apart, on the map and in the list
  await page.evaluate(async () => {
    const { w, p } = game(), { height } = await import('./world.js'), c = w.cars.find((o) => o.id === 'theirs');
    Object.assign(c, { x: 900, z: -760, y: height(900, -760) });
    put('second', 'beetleGreen', -420, 300, 0, { owner: p.id });
    p.gps.second = { type: 'beetleGreen', plate: 'HC 1234', x: -420, y: 0, z: 300, floor: 'G' };
  });
  await page.waitForFunction(() => game().p.gps.theirs.x === 900);
  await page.keyboard.press('m');
  assert.equal(await mark.getAttribute('aria-pressed'), 'true', 'on after the GPS was installed');
  assert(/· 2$/.test((await mark.textContent()).trim()), await mark.textContent());
  const yellow = () => page.evaluate(() => {
    const canvas = document.querySelector('.map-pane canvas'), { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] === 255 && data[i + 1] === 230 && data[i + 2] === 0) n++;
    return n;
  });
  await page.keyboard.press(';');
  assert.equal(await mark.getAttribute('aria-pressed'), 'false');
  assert.equal(await yellow(), 0);
  await page.keyboard.press(';');
  assert.equal(await mark.getAttribute('aria-pressed'), 'true');
  assert((await yellow()) > 700, 'both cars are in the picture: ' + (await yellow()));
  await fits('the map');
  await shot('map');
  const keys = await page.locator('#modal [data-shortcut]:visible').evaluateAll((rows) => rows.map((row) => row.dataset.shortcut));
  assert.equal(keys.length, new Set(keys).size, 'one key each');
  await page.locator('#map-help').click();
  assert((await page.locator('#map-legend').textContent()).includes(say.mine));
  await page.locator('#map-help').click();
  const list = page.locator('#map-my-cars');
  const rows = await list.locator('option').allTextContents();
  assert(rows.length === 3 && rows.some((r) => r.includes(car.plate)) && rows.some((r) => /HC \d{4} · \d+ m$/.test(r) && !r.includes(car.plate)), rows.join());
  await list.selectOption('theirs');
  await modal.waitFor({ state: 'hidden' });
  assert.deepEqual(await page.evaluate(() => [game().pin.x, game().pin.z]), [900, -760]);
  // The mark goes where the car goes.
  await page.evaluate(() => { game().w.cars.find((o) => o.id === 'theirs').z = -700; });
  await page.waitForFunction(() => game().pin.z === -700);
  assert.deepEqual(errors, []);
  console.log('PASS', lang, theme, width + '×' + height, 'menu, legal car', before, '→', car.plate + ', GPS and map');
  await page.close();
}
await browser.close();
