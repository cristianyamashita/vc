import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    hasTouch: true,
    serviceWorkers: 'block',
  });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,c:driver(w,p)});',
    });
  });
  await page.addInitScript(() => localStorage.setItem('app_lang', 'pt'));
  const snap = async (name) => {
    if (process.env.HC_SHOTS) {
      await page.waitForTimeout(480);
      await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
    }
  };
  const key = (k) => page.keyboard.press(k);
  const wait = (s, hasText) => page.locator(s).filter({ hasText }).first().waitFor({ timeout: 8000 });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await key('m');
  await page.click('#map-addresses');
  await page.fill('#choices input', 'autodromo oeste');
  await page.locator('.address-list button').filter({ hasText: 'Autódromo Oeste' }).click();
  await wait('#goal', 'Autódromo Oeste');
  await page.evaluate(async () => {
    const { command, pose } = await import('./core.js');
    const { branches } = await import('./airfields.js');
    const { speedway } = await import('./speedway.js');
    const { w, p } = game();
    const { desk } = branches[0];
    Object.assign(p, pose(desk.x, desk.z), { cash: 20500 });
    if (command(w, p, 'rentCar') !== 'carRented') throw Error('Missing initial rental');
    Object.assign(p, pose(speedway.x, speedway.z + 3, -Math.PI / 2));
  });
  await wait('#use', 'Autódromo');
  await snap('office');
  await key('f');
  await wait('.service', 'Ferrari');
  await wait('#content', 'devolvido automaticamente');
  await page.locator('.car-tools select').selectOption('priceDesc');
  assert.match(await page.locator('.service strong').first().textContent(), /Ferrari F40/);
  await page.getByRole('searchbox').fill('f40');
  assert.equal(await page.locator('.service').count(), 1);
  await page.locator('.service').click();
  await wait('#title', 'Extras do aluguel · Ferrari');
  await key('1');
  await wait('.rental-footer', 'Alugar carro · $1590');
  await key('b');
  await wait('.service', 'Ford GT');
  await key('2');
  await wait('.rental-footer', 'Alugar carro · $850');
  await key('Escape');
  assert.equal(await page.evaluate(() => game().w.cars.find((c) => c.rental)?.type), 'car');
  assert.equal(await page.evaluate(() => game().p.cash), 20000);
  await key('f');
  await wait('.service', 'Ferrari');
  await snap('rent');
  await key('3');
  await wait('.rental-footer', 'Alugar carro · $1350');
  await key('1');
  await key('2');
  await key('4');
  await key('4');
  await wait('.rental-footer', 'Alugar carro · $1770');
  await snap('extras');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.locator('.service').last().tap();
  await wait('.rental-footer', 'Alugar carro · $1840');
  await snap('extras-mobile');
  await page.locator('.rental-footer button').last().tap();
  await page.waitForFunction(() => game().c?.type === 'ferrari');
  await page.setViewportSize({ width: 960, height: 640 });
  assert.equal(await page.evaluate(() => game().p.cash), 18160);
  assert.deepEqual(await page.evaluate(() => game().c.mods), { turbo: true, nitro: true, neon: true });
  assert.deepEqual(
    await page.evaluate(() =>
      game()
        .w.cars.filter((c) => c.rental)
        .map((c) => c.type),
    ),
    ['ferrari'],
  );
  await wait('#use', 'Devolver');
  await key('f');
  await page.waitForFunction(() => !game().c);
  await page.evaluate(async () => {
    const { vehicle } = await import('./core.js');
    const { tuning } = await import('./speedway.js');
    const { w, p } = game();
    w.cars.push({
      ...vehicle('custom', 'mustang', tuning.x, tuning.z, Math.PI / 2),
      driver: p.id,
      owner: p.id,
    });
  });
  await wait('#use', 'Oficina Laguna');
  await snap('laguna');
  await key('f');
  await wait('.service', 'Aerofólio');
  await snap('parts');
  await key('1');
  for (const n of [2, 3, 4, 5, 6]) {
    await key('f');
    await wait('.service', 'Instalado');
    if (n === 5) {
      await page.setViewportSize({ width: 390, height: 780 });
      await snap('mobile');
    }
    await page
      .locator('.service')
      .nth(n - 1)
      .tap();
    if (n === 6) {
      await wait('.neon-apply', '$350');
      const cash = await page.evaluate(() => game().p.cash);
      assert.equal(await page.locator('.neon-editor [data-mode]').count(), 0);
      await wait('.neon-line', 'Soleiras e para-choques');
      await page.locator('.neon-colors [data-color="#ab56ff"]').tap();
      assert.equal(await page.evaluate(() => game().c.mods.neon), undefined);
      await snap('underglow-mobile');
      await key('Escape');
      assert.equal(await page.evaluate(() => game().p.cash), cash);
      await key('f');
      await key('6');
      await page.locator('.neon-editor input[type=color]').fill('#8877ff');
      await page.locator('.neon-apply').tap();
      assert.equal(await page.evaluate(() => game().p.cash), cash - 350);
    }
    await page.waitForFunction((n) => Object.keys(game().c.mods).length === n, n);
  }
  await page.waitForSelector('#pilot:visible');
  await page.setViewportSize({ width: 960, height: 640 });
  await page.reload();
  await page.waitForSelector('#pilot:visible');
  assert.equal(await page.evaluate(() => Object.keys(game().c.mods).length), 6);
  const kit = { mode: 'neonSolid', on: true, color: '#8877ff' };
  assert.deepEqual(await page.evaluate(() => game().c.mods.neon), kit);
  await page.evaluate(() => { game().p.cash = 0; });
  await key('f');
  await wait('.service', 'Configurar');
  await key('6');
  await wait('.neon-apply', 'Grátis');
  assert.equal(await page.locator('.neon-editor input').inputValue(), kit.color);
  await key('p');
  await key('s');
  assert.deepEqual(await page.evaluate(() => game().c.mods.neon), { ...kit, on: false });
  await page.reload();
  await page.waitForSelector('#pilot:visible');
  assert.deepEqual(await page.evaluate(() => game().c.mods.neon), { ...kit, on: false });
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    Object.assign(game().c, pose(-300, 803));
  });
  await key('o');
  await wait('#action-options', 'Neon inferior');
  await key('5');
  await wait('.neon-power', 'Desligado');
  await key('p');
  await key('s');
  assert.deepEqual(await page.evaluate(() => game().c.mods.neon), kit);
  await key('5');
  await page.locator('.neon-colors [data-color="#ff820b"]').tap();
  await key('s');
  assert.deepEqual(await page.evaluate(() => game().c.mods.neon), { mode: 'neonSolid', on: true, color: '#ff820b' });
  assert.equal(await page.evaluate(() => game().p.cash), 0);
  await key('o');
  console.log('PASS underglow preview, paid installation, free editing, power, reload and roadside controls');
  const position = async (x, z, a) =>
    page.evaluate(
      async ({ x, z, a }) => {
        const { pose } = await import('./core.js');
        const { c, w } = game();
        w.hour = 16;
        Object.assign(c, pose(x, z, a), { fast: true });
      },
      { x, z, a },
    );
  await position(-4125, 60, Math.PI / 2);
  await snap('grid');
  await key('m');
  await page.click('#map-layer');
  await page.getByRole('slider').fill('0');
  await snap('satellite');
  await key('Escape');
  // Both events in the same browser task, entirely between simulation ticks.
  for (const [code, key, sign] of [
    ['KeyD', 'd', 1],
    ['ArrowLeft', 'ArrowLeft', -1],
  ]) {
    await position(-4125, -600, Math.PI / 2);
    await page.evaluate(
      ({ code, key }) => {
        const { c } = game();
        c.v = 320 / 3.6;
        for (const type of ['keydown', 'keyup'])
          document.body.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true }));
      },
      { code, key },
    );
    await page.waitForFunction(() => game().c.z > -585);
    const change = await page.evaluate(() => ((game().c.a - Math.PI / 2) * 180) / Math.PI);
    assert(change * sign > 0 && change * sign < 0.1, 'one small steering correction per tap');
  }
  await position(-4125, -600, Math.PI / 2);
  await page.setViewportSize({ width: 390, height: 780 });
  const stick = await page.locator('#stick').boundingBox();
  await page.evaluate(() => {
    game().c.v = 320 / 3.6;
  });
  await page.mouse.move(stick.x + 55, stick.y + 13);
  await page.mouse.down();
  await page.waitForFunction(() => game().c.throttle === 1);
  assert.equal(await page.evaluate(() => game().c.a), Math.PI / 2);
  await page.mouse.move(stick.x + 73, stick.y + 13);
  await page.waitForFunction(() => game().c.a > Math.PI / 2 + 0.001);
  await page.mouse.up();
  await page.waitForFunction(() => !game().c.steer && !game().c.throttle);
  await page.setViewportSize({ width: 960, height: 640 });
  await position(-4125, 60, Math.PI / 2);
  await key('h');
  await page.waitForFunction(() => game().c.nitroUntil > game().w.tick);
  await page.keyboard.down('w');
  await page.waitForFunction(() => !!game().c.lap);
  await page.keyboard.up('w');
  await snap('racing');
  await position(-4125, 1620, Math.PI / 2);
  await snap('taper');
  await position(-4375, 1940, Math.PI);
  await snap('bend');
  await position(-4375, 1974, Math.PI);
  await snap('high-bank');
  // Full throttle and right steering through the south bend in the upgraded Mustang.
  await position(-4125, 1690, Math.PI / 2);
  await page.evaluate(() => {
    const { c, w } = game();
    w.rain = 0;
    c.nitroUntil = 0;
    c.v = 384 / 3.6;
  });
  await page.keyboard.down('w');
  await page.waitForFunction(() => game().c.z > 1730);
  await page.keyboard.down('d');
  await page.waitForFunction(() => game().c.z > 1910, null, { timeout: 9000 });
  await snap('fast-bend');
  await page.waitForFunction(() => game().c.x < -4550 && game().c.z < 1700, null, { timeout: 12000 });
  await page.keyboard.up('d');
  await page.keyboard.up('w');
  assert(await page.evaluate(() => !!game().c?.lap && !game().c.damage));
  await page.selectOption('#lang-switcher', 'ja');
  await page.click('#theme-switcher');
  await key('m');
  await page.click('#map-addresses');
  await page.fill('#choices input', '西サーキット');
  await wait('.address-list', '西サーキット');
  await page.click('#choices .bar button');
  await key('Escape');
  await page.selectOption('#lang-switcher', 'en');
  await key('m');
  await wait('.map-places', 'Laguna Tuning');
  await snap('map');
  assert.deepEqual(errors, []);
  console.log('PASS rental, return, upgrades, save, controls, lap timer, touch and localized map');
} finally {
  await browser.close();
}
