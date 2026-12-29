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
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  // Change only the test profile's starting point between scenes.
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p,cam});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'balanced', sound: false }),
    );
  });
  const expect = (selector, hasText) =>
    page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 12000 });
  const key = (s) => page.keyboard.press(s);
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await expect('#backpack', 'Mochila');
  await key('m');
  const search = async query => {
    await key('r');
    await page.fill('#choices input', query);
  };
  await search('aerodromo');
  await expect('.address-list', 'Aeródromo DUNA');
  assert.equal(await page.locator('.address-list button').filter({ hasText: 'BRUMA' }).count(), 0);
  await page.click('#choices .bar button');
  await page.getByRole('slider').fill('0');
  await key('s');
  await page.waitForTimeout(500);
  await snap('air-region');
  await page.click('#map-help');
  await expect('#map-legend', 'Avião');
  await expect('#map-legend', 'Trike duplo');
  await page.click('#map-help');
  // At the 10 km scale, simulate another pilot moving while the viewer stays still.
  const parked = await page.evaluate(() => {
    const craft = window.game().w.aircraft.find((c) => c.type === 'plane');
    const original = { ...craft };
    Object.assign(craft, { x: 3000, z: -2000, a: 0, airborne: true, crew: ['remote'] });
    return original;
  });
  const planeAt = (x, y) =>
    page.waitForFunction(
      ([x, y]) => {
        const ctx = document.querySelector('.map-pane canvas').getContext('2d');
        const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
        return r === 196 && g === 255 && b === 104;
      },
      [x, y],
      { timeout: 3000 },
    );
  await planeAt(812, 300);
  await page.evaluate(() => {
    const craft = window.game().w.aircraft.find((c) => c.type === 'plane');
    Object.assign(craft, { x: 2400, a: Math.PI / 2 });
  });
  await planeAt(740, 312);
  await page.evaluate((original) => {
    const { aircraft } = window.game().w;
    aircraft[aircraft.findIndex((c) => c.type === 'plane')] = original;
  }, parked);
  await search('locadora');
  await expect('#choices', 'Central');
  assert.equal(await page.locator('.choice-list button').count(), 7);
  await snap('air-locations');
  await key('Enter');
  await expect('#goal', 'Locadora');
  const place = async (id, off) =>
    page.evaluate(
      async ([id, off]) => {
        const { w, p } = window.game();
        const { branches } = await import('./airfields.js');
        const { pose } = await import('./core.js');
        const b = branches.find((b) => b.id === id);
        Object.assign(
          p,
          pose(b.desk.x + Math.sin(b.yaw) * off, b.desk.z + Math.cos(b.yaw) * off, -Math.PI / 2 - b.yaw),
          { cash: 500 },
        );
        w.hour = 11;
      },
      [id, off],
    );
  await place('central-se', 18);
  await page.waitForTimeout(500);
  await snap('air-downtown');
  await place('yuki', 18);
  await page.waitForTimeout(500);
  await snap('air-apron');
  await place('yuki', 0);
  await expect('#use', 'Locadora');
  await snap('air-desk');
  await key('f');
  await expect('#content', '$500');
  await key('1');
  await expect('#title', 'Extras do aluguel · Sedã');
  assert.equal(await page.locator('.service:disabled').count(), 6);
  await key('r');
  await expect('#goal', 'Carro alugado');
  await snap('air-car');
  await page.keyboard.down('w');
  await expect('#use', 'Entrar');
  await page.keyboard.up('w');
  await key('f');
  await expect('#use', 'Devolver carro');
  await page.reload();
  await expect('#use', 'Devolver carro');
  await key('m');
  await search('locadora noroeste');
  await key('Enter');
  await expect('#goal', 'Noroeste');
  await page.waitForTimeout(500);
  await snap('air-drive');
  await page.evaluate(async () => {
    const { w, p } = window.game();
    const { branches } = await import('./airfields.js');
    const { pose, rentalCar } = await import('./core.js');
    const b = branches.find((b) => b.id === 'central-nw').bays[0];
    Object.assign(rentalCar(w, p), pose(b.x, b.z, b.a));
  });
  await expect('#use', 'Devolver carro');
  await key('f');
  await expect('#notice', 'Carro devolvido');
  assert.equal(await page.evaluate(() => window.game().p.cash), 0);
  assert(!(await page.evaluate(() => window.game().w.cars.some((c) => c.rental))));
  await page.evaluate(async () => {
    const { p } = window.game();
    const { airfields } = await import('./airfields.js');
    const { pose } = await import('./core.js');
    const { x, z } = airfields[0].office;
    Object.assign(p, pose(x, z));
  });
  await expect('#use', 'Aeródromo');
  await key('f');
  await key('3');
  await expect('#title', 'Comprar passagem aérea');
  await expect('#content', 'Saldo insuficiente');
  assert.equal(await page.locator('#content button:disabled').count(), 4);
  await key('0');
  await expect('#title', 'Aeródromo');
  await page.evaluate(() => (window.game().p.cash = 300));
  await key('3');
  await snap('air-tickets');
  assert.equal(await page.locator('#content button').filter({ hasText: '$300' }).count(), 4);
  await page.getByRole('button', { name: /YUKI/ }).tap();
  await expect('#goal', 'MIRA → YUKI');
  assert.equal(await page.evaluate(() => window.game().p.cash), 0);
  for (const id of ['pilot', 'airBrake', 'ascend', 'descend', 'pad'])
    assert(await page.locator('#' + id).isHidden(), id);
  await key('c');
  await snap('air-ticket-cabin');
  await page.reload();
  await expect('#goal', 'MIRA → YUKI');
  // Advance the real simulation without rendering each intermediate frame.
  await page.evaluate(async () => {
    const { w } = window.game();
    const { step } = await import('./core.js');
    w.cars = []; delete w.market;
    w.people = [];
    w.hourPaused = true;
    for (let i = 0; i < 12000 && w.aircraft[0].crew.length; i++) step(w);
  });
  await expect('#notice', 'Chegada ao terminal · YUKI');
  await expect('#use', 'Aeródromo');
  await snap('air-ticket-arrival');
  assert.equal(await page.evaluate(() => window.game().w.aircraft[0].ticket.to), 'mira');
  console.log('PASS rental branches, ticket menu, passenger boarding, reload and arrival');

  // Step ashore, then check that both the map and the ticket desk unlock.
  await page.evaluate(async () => {
    const { p } = window.game();
    const { strip } = await import('./shore.js');
    const { pose } = await import('./core.js');
    Object.assign(p, pose(strip.runway.x, strip.z + 95), { cash: 600 });
  });
  await page.waitForFunction(() => window.game().p.found?.includes('bruma'));
  await key('m');
  await page.waitForSelector('.map-places');
  await page.getByRole('slider').fill('55');
  await search('aerodromo bruma');
  const bruma = page.locator('.address-list button').filter({ hasText: 'Aeródromo BRUMA' });
  await bruma.scrollIntoViewIfNeeded();
  await snap('bruma-map');
  await bruma.tap();
  await expect('#goal', 'BRUMA');
  await page.evaluate(async () => {
    const { p } = window.game();
    const { fieldById } = await import('./airfields.js');
    const { pose } = await import('./core.js');
    const { x, z } = fieldById('duna').office;
    Object.assign(p, pose(x, z));
  });
  await page.reload();
  await expect('#use', 'Aeródromo');
  await key('f');
  await key('3');
  await expect('#content', 'Ilha da Bruma');
  await snap('bruma-tickets');
  await page.getByRole('button', { name: /BRUMA/ }).tap();
  await expect('#goal', 'DUNA → BRUMA');
  await page.evaluate(async () => {
    const { w, p } = window.game();
    const { step } = await import('./core.js');
    const { aboard } = await import('./aviation.js');
    w.cars = []; delete w.market;
    w.people = [];
    for (let i = 0; i < 10000 && aboard(w, p); i++) step(w);
  });
  await expect('#notice', 'Chegada ao terminal · BRUMA');
  await expect('#use', 'Aeródromo');
  await snap('bruma-arrival');
  await key('f');
  await expect('#content', 'Comprar passagem aérea');
  assert.equal(await page.getByText('Alugar para pilotar').count(), 0);
  await key('1');
  await page.getByRole('button', { name: /MIRA/ }).tap();
  await expect('#goal', 'BRUMA → MIRA');
  assert.equal(await page.evaluate(() => window.game().p.cash), 0);
  assert.deepEqual(errors, []);
  console.log('PASS Bruma discovery, map shortcut, saved access, outbound and return tickets');
} finally {
  await browser.close();
}
