import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
  async function load(scene) {
    await page.goto(base + 'world.js');
    await page.evaluate(async (scene) => {
      localStorage.setItem('app_lang', 'pt');
      const { world, join, pose, vehicle } = await import('./core.js');
      const { dealer, buyer, home, height, venues } = await import('./world.js');
      const w = world(),
        p = join(w, 'local', 'Sol');
      Object.assign(p, pose(dealer.x, dealer.z, -Math.PI / 2), { cash: 14000 });
      if (scene === 'maverick') p.cash = 36250;
      if (scene === 'modely') p.cash = 15800;
      if (scene === 'sports') p.cash = 31500;
      if (scene === 'porch' || scene === 'steps') {
        const h = home(scene === 'porch' ? 0 : 7);
        Object.assign(p, pose(h.x + 4, h.z + 9, -Math.PI / 2));
        if (scene === 'steps')
          Object.assign(p, pose(h.x - 4.96, h.z - 5.68, 0), { floor: 'H0', y: height(h.x, h.z) + 0.16 });
      } else if (['sofa', 'kitchen', 'bed'].includes(scene)) {
        const h = home(0);
        const [x, z, a] = {
          sofa: [-1.1, 2.46, Math.PI],
          kitchen: [-2.5, -1.98, Math.PI],
          bed: [-3.03, -0.15, Math.PI],
        }[scene];
        Object.assign(p, pose(h.x + x, h.z + z, a), {
          floor: scene === 'bed' ? 'H1' : 'H0',
          y: height(h.x, h.z) + (scene === 'bed' ? 3.72 : 0.16),
        });
      } else if (scene === 'bedroom') {
        const h = home(0);
        Object.assign(p, pose(h.x - 4, h.z + 4.4, Math.PI / 2), { floor: 'H1', y: height(h.x, h.z) + 3.72 });
      } else if (scene === 'hilux') {
        const { tuning } = await import('./speedway.js');
        const car = w.cars.find((c) => c.type === 'hilux');
        Object.assign(car, pose(tuning.x, tuning.z, Math.PI / 2), { driver: p.id, owner: p.id });
        Object.assign(p, pose(car.x, car.z, car.a), { cash: 0 });
      } else if (scene === 'sale') {
        w.hour = 22;
        const car = vehicle('offer-car', 'car', buyer.x + 1, buyer.z, Math.PI / 2);
        car.driver = car.stolen = p.id;
        w.cars.push(car);
        Object.assign(p, pose(car.x, car.z, car.a));
      } else if (scene === 'bar') {
        Object.assign(p, pose(venues[2].fx - 3, venues[2].fz, 0));
        w.hour = 22;
        w.weather = 'rain';
        w.rain = 1;
      } else if (scene === 'dealerNight') {
        w.hour = 22;
        const car = w.cars.find((c) => c.exhibit && c.type === 'model3');
        Object.assign(p, pose(car.x, car.z - 3.65, Math.PI / 2));
      }
      await new Promise((resolve, reject) => {
        const db = indexedDB.open('HydratationCityDB', 1);
        db.onupgradeneeded = () => db.result.createObjectStore('saves', { keyPath: 'id' });
        db.onerror = () => reject(db.error);
        db.onsuccess = () => {
          const tx = db.result.transaction('saves', 'readwrite');
          tx.objectStore('saves').put({ id: 'solo', world: w });
          tx.oncomplete = () => resolve();
        };
      });
    }, scene);
    await page.goto(base);
  }
  const prompt = (hasText) => page.locator('#use').filter({ hasText }).waitFor();
  const capture = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  await load('sofa');
  await prompt('Sentar');
  await capture('with-pack');
  await page.keyboard.press('i');
  await page.locator('#bag-options').getByText('Tirar mochila').waitFor();
  await page.keyboard.press('5');
  await page.locator('#bag-options').getByText('Colocar mochila').waitFor();
  await page.keyboard.press('i');
  await capture('without-pack');
  await page.keyboard.press('f');
  await prompt('Levantar');
  await capture('sitting');
  await page.reload();
  await prompt('Levantar');
  await page.tap('#use');
  await prompt('Sentar');
  await load('kitchen');
  await prompt('Comer');
  await page.keyboard.press('f');
  await page.locator('#notice').filter({ hasText: 'maçã' }).waitFor();
  await capture('eating');
  await load('bed');
  await prompt('Deitar');
  await page.keyboard.press('c');
  await page.keyboard.press('f');
  await prompt('Levantar');
  await capture('sleeping');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.selectOption('#lang-switcher', 'ja');
  await prompt('起き上がる');
  await page.tap('#theme-switcher');
  await capture('sleep-mobile');
  await page.tap('#use');
  await page.selectOption('#lang-switcher', 'en');
  await prompt('Lie down');
  await page.setViewportSize({ width: 960, height: 640 });
  console.log('PASS backpack, sofa, kitchen, bed, reload and localized touch controls');
  await load('hilux');
  await prompt('Oficina Laguna');
  await page.keyboard.press('f');
  await page.locator('.service').filter({ hasText: 'Trocar pintura' }).click();
  assert.equal(await page.locator('.paint-option').count(), 9);
  assert.equal(await page.getByRole('button', { name: 'Grafite', exact: true }).isDisabled(), true);
  await capture('hilux-paints');
  await page.keyboard.press('4');
  await page.locator('#notice').filter({ hasText: 'Pintura alterada' }).waitFor();
  await page.reload();
  await prompt('Oficina Laguna');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.tap('#use');
  await page.locator('.service').filter({ hasText: 'Trocar pintura' }).tap();
  assert(await page.getByRole('button', { name: 'Vermelho', exact: true }).isDisabled());
  await capture('hilux-paints-mobile');
  await page.getByRole('button', { name: 'Verde-floresta', exact: true }).tap();
  await page.locator('#notice').filter({ hasText: 'Pintura alterada' }).waitFor();
  await page.setViewportSize({ width: 960, height: 640 });
  console.log('PASS free Hilux repaint by keyboard and touch, current colour after reload');
  await load('maverick');
  await page.locator('#use').filter({ hasText: 'Concessionária' }).click();
  await page.getByRole('searchbox').fill('maverick');
  await page.locator('.dealer-option').click();
  await page.getByRole('button', { name: 'Azul-neblina', exact: true }).click();
  await page.locator('#notice').filter({ hasText: 'estacionado' }).waitFor();
  await load('sports');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.tap('#use');
  await page.locator('.car-tools select').selectOption('priceDesc');
  assert.match(await page.locator('.dealer-option strong').first().textContent(), /Bugatti 57SC Atlantic/);
  await page.getByRole('searchbox').fill('rx7');
  assert.equal(await page.locator('.dealer-option').count(), 1);
  assert.equal(await page.locator('.dealer-option span').textContent(), '$23.000');
  await page.locator('.dealer-option').filter({ hasText: 'Mazda RX-7 FD' }).tap();
  assert.equal(await page.locator('.paint-option').count(), 6);
  await capture('rx7-paints');
  await page.getByRole('button', { name: 'Amarelo', exact: true }).tap();
  await page.locator('#notice').filter({ hasText: 'estacionado' }).waitFor();
  await page.tap('#map');
  for (const type of ['lancer', 'supra', 'gtr', 'rx7'])
    assert.equal(await page.locator('.map-cars option[value=' + type + ']').count(), 1);
  await page.setViewportSize({ width: 960, height: 640 });
  assert.match(await page.locator('.map-cars option[value=rx7]').textContent(), /RX-7 FD \* ·/);
  assert.doesNotMatch(await page.locator('.map-cars option[value=gtr]').textContent(), /\*/);
  await page.keyboard.press('c');
  await page.locator('#choices strong').filter({ hasText: 'Mazda RX-7 FD *' }).waitFor();
  console.log('PASS mobile RX-7 purchase and four sports cars on the map');
  await load('modely');
  await page.locator('#use').filter({ hasText: 'Concessionária' }).click();
  await page.locator('.dealer-option').filter({ hasText: 'Tesla Model Y' }).click();
  assert.equal(await page.locator('.paint-option').count(), 5);
  await page.getByRole('button', { name: 'Azul profundo', exact: true }).click();
  await page.locator('#notice').filter({ hasText: 'estacionado' }).waitFor();
  await page.click('#map');
  assert.equal(await page.locator('.map-cars option[value=modely]').count(), 1);
  console.log('PASS Model Y purchase, paint and map');
  await load();
  await page.locator('#use').filter({ hasText: 'Concessionária' }).click();
  await page.locator('.dealer-option').filter({ hasText: 'Honda Vezel 2026' }).click();
  assert.equal(await page.locator('.paint-option').count(), 2);
  await page.getByRole('button', { name: 'Preto', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Vermelho', exact: true }).click();
  await page.locator('#notice').filter({ hasText: 'estacionado' }).waitFor();
  await page.click('#map');
  assert.equal(await page.locator('.map-cars option[value=vezel]').count(), 1);
  console.log('PASS Vezel purchase, black and red finishes and map');
  await load();
  await page.locator('#use').filter({ hasText: 'Concessionária' }).click();
  const slots = page.locator('.dealer-option');
  assert.equal(await slots.count(), 36);
  assert.equal(await slots.filter({ hasText: 'Tesla Model Y' }).isDisabled(), true);
  assert(await slots.filter({ hasText: 'Bugatti 57SC Atlantic' }).isDisabled());
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/dealer-ui.png' });
  await slots.filter({ hasText: 'Tesla Model 3' }).filter({ hasNotText: 'Performance' }).click();
  assert.deepEqual(await page.locator('.paint-option kbd').allTextContents(), ['1', '2', '3']);
  for (const name of ['Branco', 'Vermelho', 'Preto'])
    await page.getByRole('button', { name, exact: true }).waitFor();
  await page.keyboard.press('2');
  await page.locator('#notice').filter({ hasText: 'estacionado' }).waitFor();
  await page.click('#map');
  for (const text of ['Concessionária', 'Rua dos bares', 'Loja de armas', 'Ferro-velho'])
    await page.getByRole('button', { name: text, exact: true }).waitFor();
  await page.click('#map-addresses');
  await page.locator('#choices input').fill('Moto de entrega');
  await page.locator('.address-list button').filter({ hasText: 'Moto de entrega' }).waitFor();
  await page.click('#choices .bar button');
  await page.getByRole('slider').fill('77');
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/places-map.png' });
  await page.getByRole('button', { name: 'Rua dos bares', exact: true }).click();
  await page.locator('#goal').filter({ hasText: 'Rua dos bares' }).waitFor();
  await page.setViewportSize({ width: 390, height: 780 });
  await page.selectOption('#lang-switcher', 'ja');
  await page.click('#map');
  await page.getByRole('button', { name: 'バー通り' }).waitFor();
  assert(await page.locator('dialog').evaluate((d) => d.scrollWidth <= d.clientWidth + 1));
  await page.setViewportSize({ width: 960, height: 640 });
  await load('porch');
  const openDoor = page.locator('#use').filter({ hasText: 'Abrir porta' });
  const closeDoor = page.locator('#use').filter({ hasText: 'Fechar porta' });
  await openDoor.waitFor();
  await page.keyboard.press('f');
  await closeDoor.waitFor();
  await closeDoor.click();
  await openDoor.waitFor();
  await page.keyboard.press('f');
  await closeDoor.waitFor();
  await page.keyboard.down('w');
  await page.locator('#goal').filter({ hasText: 'Minha casa · Entrada' }).waitFor();
  await page.keyboard.up('w');
  await page.keyboard.down('s');
  await page.locator('#goal').filter({ hasText: 'Minha casa · Entrada' }).waitFor({ state: 'hidden' });
  await page.keyboard.up('s');
  await load('steps');
  await page.locator('#goal').filter({ hasText: 'Casa · Entrada' }).waitFor();
  await page.keyboard.down('w');
  await page.locator('#goal').filter({ hasText: 'Escada' }).waitFor();
  await page.locator('#goal').filter({ hasText: 'Corredor do andar superior' }).waitFor();
  await page.keyboard.up('w');
  await page.reload();
  await page.locator('#goal').filter({ hasText: 'Corredor do andar superior' }).waitFor();
  await page.keyboard.down('s');
  await page.locator('#goal').filter({ hasText: 'Escada' }).waitFor();
  await page.locator('#goal').filter({ hasText: 'Casa · Entrada' }).waitFor();
  await page.keyboard.up('s');
  console.log('PASS house entrance, exit, stairs, saved upper floor and return to ground');
  await load('bedroom');
  await openDoor.waitFor();
  await page.keyboard.press('c');
  await page.keyboard.press('f');
  await closeDoor.waitFor();
  await page.keyboard.down('w');
  await page.locator('#goal').filter({ hasText: 'Minha casa · Varanda' }).waitFor();
  await closeDoor.waitFor({ state: 'hidden' });
  await page.keyboard.up('w');
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/balcony-ui.png' });
  await page.keyboard.down('s');
  await page.locator('#goal').filter({ hasText: 'Minha casa · Quarto 1' }).waitFor();
  await page.keyboard.up('s');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.selectOption('#lang-switcher', 'ja');
  await page.locator('#use').filter({ hasText: 'ドアを閉める' }).waitFor();
  await page.selectOption('#lang-switcher', 'en');
  await page.locator('#use').filter({ hasText: 'Close door' }).waitFor();
  await page.setViewportSize({ width: 960, height: 640 });
  console.log('PASS bedroom slider, balcony, return and localized prompts');
  await load('bar');
  const entrance = page.locator('#use').filter({ hasText: 'Entrar no bar · HYDRATATION DEPARTMENT' });
  const inside = page.locator('#use').filter({ hasText: 'Menu do bar · HYDRATATION DEPARTMENT' });
  await entrance.waitFor();
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/bar-door.png' });
  await page.keyboard.press('f');
  await inside.waitFor();
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/bar-inside.png' });
  for (const [i, item, price, balance] of [
    [1, 'Cerveja', 8, 13992],
    [2, 'Batatas fritas', 6, 13986],
    [3, 'Frango frito', 12, 13974],
  ]) {
    await inside.click();
    const entry = page.getByRole('button', { name: item });
    await entry.waitFor();
    assert.equal(await entry.locator('strong').textContent(), '$' + price);
    if (i === 1 && process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/bar-menu.png' });
    if (i === 2) await page.keyboard.press((await entry.locator('kbd').textContent()).trim());
    else await entry.click();
    await page.locator('#notice').filter({ hasText: item + ' · −$' + price }).waitFor();
    await page.locator('#cash').filter({ hasText: '$ ' + balance }).waitFor();
  }
  await page.keyboard.press('f');
  await page.getByRole('button', { name: 'Fazer um brinde' }).click();
  await page.locator('#notice').filter({ hasText: 'Saúde!' }).waitFor();
  await page.reload();
  await page.locator('#cash').filter({ hasText: '$ 13974' }).waitFor();
  await inside.click();
  await page.getByRole('button', { name: 'Sair do bar' }).click();
  await entrance.waitFor();
  await page.keyboard.down('s');
  await inside.waitFor({ timeout: 10000 });
  await page.keyboard.up('s');
  await page.keyboard.down('w');
  await entrance.waitFor({ timeout: 10000 });
  await page.keyboard.up('w');
  console.log('PASS HYDRATATION DEPARTMENT, bar purchases, toast, reload, walk in and out');
  await load('sale');
  await page.locator('#use').filter({ hasText: 'Vender este veículo' }).waitFor();
  await page.keyboard.press('f');
  await page.getByRole('button', { name: 'Aceitar' }).waitFor();
  await page.keyboard.press('Escape');
  await page.click('#menu');
  await page.getByRole('button', { name: 'Vender este veículo', exact: true }).click();
  await page.getByRole('button', { name: 'Aceitar' }).click();
  const sale = page.locator('#use').filter({ hasText: 'Concluir venda · $ 1850' });
  await sale.waitFor();
  assert(await page.locator('#action-options').isVisible());
  await page.getByRole('button', { name: 'Sair do veículo' }).click();
  await page.locator('#speed:empty').waitFor({ state: 'attached' });
  await page.reload();
  await sale.waitFor();
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/sale-ready.png' });
  await page.keyboard.press('f');
  await page.locator('#notice').filter({ hasText: 'Pagamento recebido' }).waitFor();
  await page.locator('#cash').filter({ hasText: '$ 15850' }).waitFor();
  await page.reload();
  await page.locator('#cash').filter({ hasText: '$ 15850' }).waitFor();
  assert.equal(await page.locator('#use').textContent(), '');
  assert.equal(await page.locator('#goal').textContent(), '');
  console.log('PASS Motors: offer, reopen, accept, exit, reload, F on foot, payment and removal');
  await load('dealerNight');
  const steal = page.locator('#use').filter({ hasText: 'Roubar veículo · Tesla Model 3' });
  await steal.waitFor();
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/dealer-night.png' });
  await steal.click();
  await page.locator('#goal').filter({ hasText: 'Saia pela porta central' }).waitFor();
  // Nobody calls about an empty car.
  await page.waitForTimeout(1500);
  assert(!/viatura/.test(await page.locator('#goal').textContent()));
  assert.equal(await page.locator('#cash').textContent(), '$ 14000');
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/dealer-escape.png' });
  await page.reload();
  await page.locator('#speed').filter({ hasText: 'D2' }).waitFor();
  await page.locator('#car-name').filter({ hasText: 'Tesla Model 3' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('PASS catalog, purchase, PT/JA map, destination pin and phone layout, night theft and reload');
} finally {
  await browser.close();
}
