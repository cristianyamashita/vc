import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { neighborhoodModels, premiumModels } from '../../../page/game/hydratation-city/drivetrain.js';
import { accesses, showroom } from '../../../page/game/hydratation-city/world.js';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const snap = async (name) => {
  if (process.env.HC_SHOTS)
    await page.screenshot({ path: process.env.HC_SHOTS + '/access/' + name + '.png' });
};
const until = (sel, text) => page.locator(sel).filter({ hasText: text }).first().waitFor({ timeout: 15000 });
try {
  await page.addInitScript(() => localStorage.setItem('app_lang', 'pt'));
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await until('#fps', 'FPS');
  // The same point straight ahead must land above the arrow for every
  // heading. The large map keeps world east on the right.
  const bearings = await page.evaluate(async () => {
    const { chart } = await import('./navigation.js');
    const canvas = document.querySelector('#radar canvas').cloneNode();
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const color = (dx, dy) =>
      [...ctx.getImageData(canvas.width / 2 + dx, canvas.height / 2 + dy, 1, 1).data].slice(0, 3);
    const w = { cars: [], players: {} };
    const p = { x: -300, z: 0, lot: 0 };
    function sample(a, large) {
      p.a = a;
      const dest = { x: p.x + 80 * Math.cos(a), z: p.z + 80 * Math.sin(a) };
      chart(canvas, 1, p, w, p, dest, (s) => s, large, [dest], { satellite: a === Math.PI / 4 });
      if (large) return [color(10, 0), color(80, 0)];
      // Facing east puts north on the left, facing south puts it below.
      const north = color(
        canvas.width / 2 - 32 - Math.round(15 * Math.cos(a)),
        32 - canvas.height / 2 + Math.round(15 * Math.sin(a)),
      );
      return [color(0, -10), color(0, -80), north];
    }
    return [
      ...[0, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => sample(a, false)),
      sample(0, true),
    ];
  });
  for (const [arrow, destination, north] of bearings) {
    assert.deepEqual(arrow, [255, 255, 255]);
    assert.deepEqual(destination, [255, 208, 106]);
    if (north) assert.deepEqual(north, [255, 98, 88]);
  }
  await page.keyboard.press('m');
  const searchAddress = async (query, tab = page) => {
    await tab.click('#map-addresses');
    await tab.fill('.car-tools input[type=search]', query);
    return tab.locator('.address-list button');
  };
  const chooseAddress = async (code, tab = page) => {
    const matches = await searchAddress(code, tab);
    await matches.filter({ hasText: new RegExp('^' + code + ' ·') }).click();
  };
  const checkPin = async code => {
    await searchAddress(code);
    assert((await page.locator('.address-list [aria-pressed=true]').textContent()).startsWith(code + ' ·'));
    await page.click('#choices .bar button');
  };
  await page.waitForSelector('#map-addresses');
  const grid = await page.locator('.map-places button').allTextContents();
  assert.deepEqual(grid.slice(0, 3), ['1Minha casa', '.Carros usados', 'IOficina Laguna']);
  assert(!grid.some(label => /Aeródromo|Moto de entrega|Autódromo Oeste/.test(label)));
  const results = await searchAddress('expressa');
  assert.equal(await results.count(), 14);
  assert.match(await results.first().textContent(), /^I-2 · Via Expressa I · Mirante/);
  const addressInput = page.locator('#choices input');
  for (const [query, expected] of [['utodro', 'Autódromo Oeste'], ['inha cas', 'Minha casa'], ['odromo dun', 'Aeródromo DUNA'], ['moto entrega', 'Moto de entrega'], ['lagun ofi', 'Oficina Laguna']]) {
    await addressInput.fill(query);
    assert((await results.allTextContents()).some(label => label.startsWith(expected)));
  }
  await addressInput.fill('zzzzzz');
  assert.equal(await results.count(), 0);
  await page.click('#choices .bar button');
  const position = await page.locator('#map-position').textContent();
  assert.match(position, /^-?\d+ \/ -?\d+ m$/);
  assert(position.match(/-?\d+/g).every((n) => Number(n) % 3 === 0));
  const mark = page.locator('#map-mark');
  const target = page.locator('#map-target');
  const layer = page.locator('#map-layer');
  assert(await target.isHidden());
  assert(await mark.isDisabled());
  assert.equal(await layer.getAttribute('aria-pressed'), 'false');
  await layer.click();
  await page.getByRole('slider').fill('39');
  await snap('satellite');
  await page.click('#map-help');
  await until('#map-legend', 'Expressas regionais');
  await snap('legend');
  await page.keyboard.press('?');
  assert(await page.locator('#map-legend').isHidden());
  await page.getByText('Registrar local atual', { exact: false }).click();
  await page.fill('.map-editor input', 'Casa <1>');
  await page.locator('.map-editor input').press('Enter');
  await until('.map-options small', 'Local salvo');
  assert.equal(await (await searchAddress('casa <1>')).filter({ hasText: 'Casa <1>' }).count(), 1);
  await page.click('#choices .bar button');
  const [place] = await page.evaluate(() => JSON.parse(localStorage.getItem('vc.hydratationCity.places.v1')));
  const [x, z] = position.match(/-?\d+/g).map(Number);
  assert(Math.abs(place.x - x) <= 1.5 && Math.abs(place.z - z) <= 1.5);
  assert.equal(place.savedName, 'Casa <1>');
  assert(Number.isFinite(place.y));
  await page.getByText('Registrar local atual', { exact: false }).click();
  await page.fill('.map-editor input', 'Casa <1>');
  await page.locator('.map-editor input').press('Enter');
  await until('.map-options small', 'Escolha outro nome');
  assert.equal(await page.locator('.map-saved option').count(), 2);
  await page.reload();
  await until('#fps', 'FPS');
  await page.keyboard.press('m');
  assert.equal(await layer.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('slider').inputValue(), '39');
  await layer.click();
  assert.equal(await page.locator('.map-saved option').nth(1).textContent(), 'Casa <1> · ' + position);
  await page.click('#close');
  await page.keyboard.down('w');
  await page.waitForTimeout(1100);
  await page.keyboard.up('w');
  await page.click('#map');
  await page.selectOption('.map-saved', '0');
  await until('#goal', 'Casa <1>');
  await page.click('#map');
  const slider = page.getByRole('slider');
  assert.equal(await slider.count(), 1);
  const rail = await slider.boundingBox();
  assert(rail.height > rail.width);
  assert.equal(await page.locator('[data-span]').count(), 0);
  const models = [
    ...showroom.map((slot) => slot.type), 'boxTruck', 'flatbed',
    ...Object.keys(premiumModels), ...Object.keys(neighborhoodModels),
  ];
  assert.equal(await page.locator('.map-cars option').count(), 1 + models.length);
  for (const type of models)
    assert.equal(await page.locator('.map-cars option[value="' + type + '"]').count(), 1);

  await page.keyboard.press('c');
  const list = page.locator('#choices .car-list');
  const names = () => list.locator('strong').allTextContents();
  const sort = page.getByRole('combobox', { name: 'Ordenar carros' });
  const search = page.getByRole('searchbox', { name: 'Buscar carros' });
  await search.waitFor();
  const all = await names();
  assert.equal(all.length, models.length);
  const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
  assert.deepEqual(all, [...all].sort(collator.compare));
  await sort.selectOption('nameDesc');
  assert.deepEqual(await names(), [...all].reverse());
  for (const direction of [1, -1]) {
    await sort.selectOption(direction === 1 ? 'priceAsc' : 'priceDesc');
    const prices = (await list.locator('button b').allTextContents()).map((n) => Number(n.replace(/\D/g, '')));
    assert.deepEqual(prices, [...prices].sort((a, b) => (a - b) * direction));
  }
  assert.equal((await names())[0], 'Bugatti 57SC Atlantic 1938');
  assert.equal(await list.locator('button b').first().textContent(), '$85.000');
  await search.fill('fusca');
  assert.deepEqual(await list.locator('button b').allTextContents(), ['$2.500', '$2.500']);
  await search.fill('huracan');
  assert.deepEqual(await names(), ['Lamborghini Huracán EVO']);
  await search.fill('inexistente');
  await until('.car-empty', 'Nenhum carro encontrado');
  await search.fill('');
  assert.equal((await names()).length, all.length);
  await search.pressSequentially('GT R35');
  assert.deepEqual(await names(), ['Nissan GT-R R35']);
  assert.equal(await list.locator('kbd').textContent(), '1');
  await search.press('Enter');
  await until('#goal', 'Nissan GT-R R35');
  await page.click('#map');
  console.log('PASS map car search, alphabetical and resale ordering, filtered shortcut and GPS');
  await snap('map');
  await chooseAddress('I-3');
  await until('#goal', 'Via Expressa I · Oeste');
  await snap('guidance');
  await page.click('#radar');
  await slider.press('Home');
  assert.equal(await page.locator('.map-pane output').textContent(), '10 km');
  await snap('full');
  const canvas = page.locator('.map-layout canvas');
  const rect = await canvas.boundingBox();
  await chooseAddress('NE');
  await until('#goal', 'Nordeste');
  await page.click('#map');
  assert.equal(await slider.inputValue(), '0');
  await snap('regional');
  await page.click('#map-help');
  await page.click('#map-help');
  assert.equal(await page.locator('.map-pane output').textContent(), '10 km');
  const east = accesses.find((a) => a.ring === 'II' && a.side === 'east');
  await canvas.click({ position: { x: rect.width * (0.5 + east.x / 10000), y: rect.height * 0.436 } });
  assert(await mark.isEnabled());
  await checkPin('NE');
  await mark.click();
  await until('#goal', 'Via Expressa II · Leste');
  await page.click('#map');
  await slider.press('End');
  assert.equal(await page.locator('.map-pane output').textContent(), '250 m');
  const original = await target.textContent();
  assert(original.length);
  await canvas.click({ position: { x: 88, y: 120 } });
  assert.notEqual(await target.textContent(), original);
  await page.keyboard.press('Escape');
  await page.click('#map');
  assert.equal(await target.textContent(), original);
  assert.equal(await slider.inputValue(), '100');
  await snap('local');
  await page.mouse.move(rect.x + 120, rect.y + 140);
  await page.mouse.down();
  await page.mouse.move(rect.x + 160, rect.y + 190, { steps: 5 });
  await page.mouse.up();
  assert(await page.locator('dialog').isVisible());
  assert(await mark.isDisabled());
  assert.equal(await target.textContent(), original);
  await canvas.click({ position: { x: 55, y: 75 } });
  assert(await mark.isEnabled());
  const marked = await target.textContent();
  const [px, pz] = (await page.locator('#map-position').textContent()).match(/-?\d+/g).map(Number);
  const [mx, mz] = marked.match(/-?\d+/g).map(Number);
  assert(Math.abs(mx - px - ((55 - 40 - rect.width / 2) * 250) / rect.width) < 4);
  assert(Math.abs(mz - pz - ((75 - 50 - rect.height / 2) * 250) / rect.height) < 4);
  await snap('preview');
  await mark.click();
  await until('#goal', 'Mapa');
  for (const a of accesses.filter((a) => a.z)) {
    await page.click('#map');
    if ((await slider.inputValue()) === '100') {
      assert.equal(await target.textContent(), marked);
      await slider.fill('30');
    }
    const x = rect.width * (0.5 + a.x / 3500),
      y = rect.height * (0.5 + a.z / 3500);
    await canvas.click({ position: { x, y } });
    await mark.click();
    await until('#goal', 'Via Expressa ' + a.ring + ' ·');
    await page.click('#map');
    await checkPin(a.code);
    await page.click('#close');
  }
  for (const [lang, width, height] of [
    ['ja', 780, 380],
    ['en', 380, 780],
  ]) {
    await page.setViewportSize({ width, height });
    await page.selectOption('#lang-switcher', lang);
    await page.click('#radar');
    await snap('mobile-' + lang);
    assert(await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await chooseAddress('II-6');
    await until('#goal', lang === 'en' ? 'Expressway II' : '高速道路 II');
  }
  // Seed a separate disposable browser profile at a ramp, with a delivery in progress.
  const trip = await browser.newPage({ viewport: { width: 960, height: 640 } });
  trip.on('pageerror', (e) => errors.push(e.message));
  await trip.goto(page.url() + 'world.js');
  await trip.evaluate(async () => {
    localStorage.setItem('app_lang', 'pt');
    const { world, join, vehicle } = await import('./core.js');
    const { accesses, drop } = await import('./world.js');
    const w = world(),
      p = join(w, 'local', 'Solo');
    const access = accesses.find((a) => a.ring === 'I' && a.side === 'west');
    const c = vehicle('test', 'sport', access.x + 2, 0, -Math.PI / 2);
    c.driver = p.id;
    w.cars.push(c);
    Object.assign(p, {
      x: c.x,
      z: c.z,
      a: c.a,
      job: { kind: 'delivery', car: c.id, goal: drop, loaded: true },
    });
    await new Promise((resolve, reject) => {
      const open = indexedDB.open('HydratationCityDB', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('saves', { keyPath: 'id' });
      open.onerror = reject;
      open.onsuccess = () => {
        const tx = open.result.transaction('saves', 'readwrite');
        tx.objectStore('saves').put({ id: 'solo', world: w });
        tx.oncomplete = () => resolve();
        tx.onabort = reject;
      };
    });
  });
  await trip.goto(page.url());
  const goal = (txt) => trip.locator('#goal').filter({ hasText: txt }).waitFor({ timeout: 45000 });
  await goal('Entrega de comida');
  await trip.click('#map');
  await chooseAddress('I-3', trip);
  await goal('Via Expressa I');
  await trip.keyboard.down('w');
  await goal('Entrega de comida');
  await trip.keyboard.up('w');
  await trip.close();
  assert.deepEqual(errors, []);
  console.log(
    'PASS ramp selection via map, radar, custom destination, three languages, mobile and resuming delivery on ramp',
  );
} finally {
  console.log(errors);
  await browser.close();
}
