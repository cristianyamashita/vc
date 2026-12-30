import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/app.js', async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: (await r.text()) + '\nwindow.game=()=>({p,w,cam});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'low', shadows: false, bloom: false, sound: true }),
    );
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  const key = (k) => page.keyboard.press(k);
  const click = (s) =>
    page.locator('#content button').filter({ hasText: s }).first().click({ timeout: 18000 });
  const set = (mode) =>
    page.evaluate(async (mode) => {
      const { p, w } = window.game();
      const { pose, vehicle } = await import('./core.js');
      const { home, height } = await import('./world.js');
      const { bases, meet } = await import('./events.js');
      const { marinas } = await import('./harbor.js');
      p.cash = 90000;
      w.cars = []; delete w.market;
      w.people = [];
      if (mode === 'home') {
        const h = home(p.lot);
        Object.assign(p, pose(h.x + 4, h.z + 5), { floor: 'H0', y: height(h.x, h.z) + 0.16 });
      } else if (mode === 'rescue') Object.assign(p, pose(bases[0].x, bases[0].z));
      else if (mode === 'pier') Object.assign(p, pose(marinas[1].x, marinas[1].z));
      else if (mode === 'race') {
        const car = vehicle('fast', 'sport', meet.x, meet.z - 3, Math.PI);
        car.driver = car.owner = p.id;
        w.cars.push(car);
        w.hour = 23;
        Object.assign(p, pose(car.x, car.z, car.a));
      }
    }, mode);
  await set('home');
  await key(',');
  await click('Compras em casa');
  await click('Sofá');
  await click('Sofá');
  await page.waitForSelector('.previewing');
  await click('Instalar agora');
  assert(await page.evaluate(() => window.game().p.styles?.length));
  await key(',');
  await click('Compras em casa');
  await click('Móveis de parede');
  await click('Estante de livros');
  await page.waitForSelector('.previewing');
  await page.waitForTimeout(650);
  if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/hc-shelf.jpg' });
  await click('Instalar agora');
  assert(await page.evaluate(() => window.game().p.styles?.includes('40')));
  await key(',');
  await click('Compras em casa');
  // Homes are sold at the real estate office, which is on the list of places.
  await click('Imobiliária');
  await page.keyboard.press('Escape');
  await set('rescue');
  await key(',');
  await click('Iniciar plantão');
  await click('Paramédico');
  await page.waitForFunction(() => window.game().p.activity?.kind === 'medic');
  await key(',');
  await click('Encerrar plantão');
  await set('race');
  await key(',');
  await click('Rádio');
  await click('96,4');
  await page.waitForFunction(() => window.game().w.cars[0].fm === 2);
  await key('c');
  await page.waitForTimeout(300);
  await key('c');
  await key(',');
  await click('Rachas');
  await click(/Orla · \$200/);
  await page.waitForFunction(() => window.game().w.rivals?.length === 3);
  await key(',');
  await click('Abandonar');
  await set('pier');
  await key('f');
  await click('Jet ski');
  await key(',');
  await click('Copa do Rio');
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.game().p.z > -1090);
  await page.keyboard.up('w');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.click('#explore');
  await click('Marina');
  assert.equal(await page.getByText('Ilha do Farol').count(), 0);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log(
    'PASS home preview and checkout, shift, FM, night race, marina, cup, touch layout and hidden islands',
  );
} finally {
  await browser.close();
}
