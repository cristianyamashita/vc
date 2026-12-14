import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
  async function load(scene) {
    await page.goto(base + 'world.js');
    await page.evaluate(async (scene) => {
      localStorage.setItem('app_lang', 'pt');
      const { world, join, pose, vehicle } = await import('./core.js');
      const { dealer, buyer, home, height } = await import('./world.js');
      const w = world(),
        p = join(w, 'local', 'Sol');
      Object.assign(p, pose(dealer.x, dealer.z, -Math.PI / 2), { cash: 14000 });
      if (scene === 'porch' || scene === 'steps') {
        const h = home(scene === 'porch' ? 0 : 7);
        Object.assign(p, pose(h.x + 4, h.z + 9, -Math.PI / 2));
        if (scene === 'steps')
          Object.assign(p, pose(h.x, h.z + 5.4, -Math.PI / 2), { floor: 'H0', y: height(h.x, h.z) + 0.16 });
      } else if (scene === 'sale') {
        w.hour = 22;
        const car = vehicle('offer-car', 'car', buyer.x + 1, buyer.z, Math.PI / 2);
        car.driver = car.stolen = p.id;
        w.cars.push(car);
        Object.assign(p, pose(car.x, car.z, car.a));
      } else if (scene === 'bar') {
        Object.assign(p, pose(522, 19, Math.PI / 2));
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
  await load();
  await page.locator('#use').filter({ hasText: 'Concessionária' }).click();
  const slots = page.locator('.dealer-option');
  assert.equal(await slots.count(), 7);
  assert.equal(await slots.last().isDisabled(), true);
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/dealer-ui.png' });
  await slots.filter({ hasText: 'Model 3' }).click();
  assert.deepEqual(await page.locator('.paint-option').allTextContents(), ['Branco', 'Vermelho', 'Preto']);
  await page.locator('.paint-option').filter({ hasText: 'Vermelho' }).click();
  await page.locator('#notice').filter({ hasText: 'estacionado' }).waitFor();
  await page.click('#map');
  for (const text of ['Concessionária', 'Rua dos bares', 'Loja de armas', 'Moto de entrega', 'Motors'])
    await page.getByRole('button', { name: text, exact: true }).waitFor();
  await page.getByRole('button', { name: '600 m', exact: true }).click();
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
  await page.locator('#use').filter({ hasText: 'Entrar na casa' }).waitFor();
  await page.keyboard.press('f');
  await page.locator('#goal').filter({ hasText: 'Minha casa · Entrada' }).waitFor();
  await page.locator('#use').filter({ hasText: 'Sair da casa' }).click();
  await page.locator('#use').filter({ hasText: 'Entrar na casa' }).waitFor();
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
  await load('bar');
  const entrance = page.locator('#use').filter({ hasText: 'Entrar no bar · ONDA' });
  const inside = page.locator('#use').filter({ hasText: 'Menu do bar · ONDA' });
  await entrance.waitFor();
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/bar-door.png' });
  await page.keyboard.press('f');
  await inside.waitFor();
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/bar-inside.png' });
  await page.keyboard.press('f');
  await page.getByRole('button', { name: 'Fazer um brinde' }).click();
  await page.locator('#notice').filter({ hasText: 'Saúde!' }).waitFor();
  await page.reload();
  await inside.click();
  await page.getByRole('button', { name: 'Sair do bar' }).click();
  await entrance.waitFor();
  await page.keyboard.down('s');
  await inside.waitFor({ timeout: 10000 });
  await page.keyboard.up('s');
  await page.keyboard.down('w');
  await entrance.waitFor({ timeout: 10000 });
  await page.keyboard.up('w');
  console.log('PASS ONDA, keyboard and touch actions, toast, reload, walk in and out');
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
  await page.click('#menu');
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
  await page.locator('#goal').filter({ hasText: '1 viatura' }).waitFor();
  assert.equal(await page.locator('#cash').textContent(), '$ 14000');
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/dealer-escape.png' });
  await page.reload();
  await page.locator('#speed').filter({ hasText: 'D1' }).waitFor();
  await page.locator('#goal').filter({ hasText: 'Tesla Model 3' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('PASS catalog, purchase, PT/JA map, destination pin and phone layout, night theft and reload');
} finally {
  await browser.close();
}
