// Fuel on the page: the gauge in the corner, the menu beside a pump and a charger, an empty
// tank with the pickup that brings fuel, the gas stations at the office and on the map.
// HC_SHOTS is a directory for pictures, HC_LANG picks one language.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const cases = [
  ['pt', 1280, 800, { refuel: 'Abastecer', full: 'Completar', charge: 'Recarregar', empty: 'Sem combustível', coming: 'socorro', office: 'Postos' }],
  ['en', 960, 640, { refuel: 'Refuel', full: 'Fill it up', charge: 'Charge', empty: 'Out of fuel', coming: 'Help is on', office: 'Gas stations' }],
  ['ja', 960, 640, { refuel: '給油', full: '満タン', charge: '充電', empty: 'ガス欠', coming: '助け', office: 'スタンド' }],
];
async function run([lang, width, height, words]) {
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && /WebGL|THREE|shader|Error/i.test(m.text()) && errors.push(m.text()));
  await page.addInitScript(([l, quality]) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality, sound: false, tour: { hidden: true, met: true } }));
  }, [lang, lang === 'pt' ? 'high' : 'low']);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,act});' });
  });
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)', { timeout: 90000 });
  const shot = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(1200), await page.screenshot({ path: `${process.env.HC_SHOTS}/fuel-${name}-${lang}.png` }));
  const wait = (fn, arg) => page.waitForFunction(fn, arg);
  const fits = async () => {
    const box = await page.locator('#modal').boundingBox();
    assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, lang + ' ' + JSON.stringify(box));
    assert(await page.evaluate(() => { const c = document.getElementById('content'); return c.scrollWidth <= c.clientWidth + 1; }));
  };
  // A car of this type at a place, with the player in it
  const park = (type, place, fuel) => page.evaluate(async ([type, place, fuel]) => {
    const { w, p } = game(), { pose } = await import('./core.js'), { stationById } = await import('./fuel-stations.js'), { height } = await import('./world.js');
    Object.assign(w, { hour: place.hour ?? 12, hourPaused: true, rain: 0, people: [], cops: [] });
    const s = place.station && stationById(place.station), q = place.pump !== undefined ? s.at(s.pumps[place.pump].u, s.pumps[place.pump].v + 2.1) : place.at ? s.at(...place.at) : place.charger !== undefined ? s.chargers[place.charger] : place;
    for (const c of w.cars) if (c.driver === p.id) delete c.driver;
    w.cars = w.cars.filter((c) => c.id !== 'tank' && Math.hypot(c.x - q.x, c.z - q.z) > 9);
    w.crews = [];
    const a = q.a ?? (place.station ? Math.atan2(s.dz, s.dx) + Math.PI / 2 : 0);
    w.cars.push({ ...w.cars[0], ...pose(q.x, q.z, a), y: q.y ?? height(q.x, q.z), id: 'tank', type, v: 0, hp: 100, owner: p.id, driver: p.id, fuel, ai: undefined, police: undefined, help: undefined });
    Object.assign(p, pose(q.x, q.z, a), { cash: 5000000, floor: 'G' });
  }, [type, place, fuel]);
  const use = (text) => wait((text) => document.getElementById('use').textContent.includes(text), text);
  const tank = () => page.evaluate(() => { const { w, p } = game(), c = w.cars.find((c) => c.id === 'tank'); return { fuel: c.fuel, cash: p.cash, crew: w.crews.find((u) => u.kind === 'fuel')?.phase, help: !!c.help }; });

  // On foot there is no gauge.
  assert(await page.locator('#fuel').isHidden());
  await park('car', { station: 'centralW', pump: 0 }, 0.3);
  await use(words.refuel);
  assert(await page.locator('#fuel').isVisible());
  assert.match(await page.locator('#fuel').innerText(), / L/);
  const gauge = await page.locator('#fuel').boundingBox();
  assert(gauge.x + gauge.width <= width && gauge.y + gauge.height <= height);
  const over = await page.evaluate(() => {
    const a = document.getElementById('fuel').getBoundingClientRect();
    return [...document.querySelectorAll('#radar, #use, #speed, #combat, #car-name, #panels, #goal, #tutor')].filter((o) => o.checkVisibility()).filter((o) => { const b = o.getBoundingClientRect(); return b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }).map((o) => o.id);
  });
  assert.deepEqual(over, [], 'The gauge covers something');
  await shot('pump');
  await page.keyboard.press('f');
  await page.waitForSelector('#modal .fuel-offer');
  await fits();
  await shot('menu');
  const before = await tank();
  await page.locator('.fuel-offer').filter({ hasText: words.full }).click();
  await wait(() => game().w.cars.find((c) => c.id === 'tank').fuel > 0.99);
  assert((await tank()).cash < before.cash);
  assert.equal(await page.locator('#modal').evaluate((m) => m.open), false);

  // An electric car
  await park('model3', { station: 'centralW', charger: 1 }, 0.1);
  await use(words.charge);
  assert.match(await page.locator('#fuel').innerText(), / %/);
  await page.waitForSelector('#fuel.low.electric');
  await shot('charger');
  await page.keyboard.press('f');
  await page.waitForSelector('#modal .fuel-offer');
  await fits();
  await shot('charge-menu');
  await page.keyboard.press('Escape');

  // The empty tank
  await park('car', { x: -300, z: -397 }, 0);
  await use(words.empty);
  await shot('empty');
  await page.keyboard.press('f');
  await page.locator('#content button').first().waitFor();
  await fits();
  await shot('help');
  await page.locator('#content button').first().click();
  await wait((text) => document.getElementById('goal').innerText.includes(text), words.coming);
  for (const phase of ['drive', 'work']) {
    await page.waitForFunction((phase) => game().w.crews.find((u) => u.kind === 'fuel')?.phase === phase, phase, { timeout: 60000 }).catch(async (e) => {
      throw new Error(phase + ' ' + JSON.stringify(await page.evaluate(() => { const { w, p } = game(); return [w.tick, w.crews, w.cars.find((c) => c.id === 'tank'), p.x, p.z]; })) + e.message);
    });
    if (phase === 'work') await page.waitForFunction(() => game().w.crews.find((u) => u.kind === 'fuel')?.task?.step === 'pour', undefined, { timeout: 20000 });
    await shot('rescue-' + phase);
  }
  await page.waitForFunction(() => game().w.cars.find((c) => c.id === 'tank').fuel > 0.05, undefined, { timeout: 40000 });
  await shot('rescued');

  // The office
  await page.evaluate(async () => {
    const { w, p } = game(), { pose } = await import('./core.js');
    for (const c of w.cars) if (c.driver === p.id) delete c.driver;
    w.cars = w.cars.filter((c) => c.id !== 'tank');
    Object.assign(p, pose(-566, 26.8, Math.PI / 2), { floor: 'G' });
  });
  await page.waitForTimeout(600);
  await page.keyboard.press('f');
  await page.locator('.estate-tabs button').filter({ hasText: words.office }).click();
  assert.equal(await page.locator('[data-station]').count(), 14);
  await fits();
  await shot('office');
  await page.locator('[data-station="delta"]').click();
  await fits();
  await shot('office-sheet');
  await page.locator('[data-choice="st:buy:delta"], #content .estate-orders button').first().click();
  await wait(() => game().p.stations?.some((d) => d.id === 'delta'));
  await page.waitForTimeout(400);
  await shot('office-own');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.getElementById('modal').close());
  // The map
  await page.keyboard.press('m');
  await page.waitForTimeout(900);
  await shot('map');
  await page.evaluate(() => document.getElementById('modal').close());
  assert.deepEqual(errors, []);
  await page.close();
  return lang + ' fuel page passed';
}
try {
  for (const line of await Promise.all(cases.filter(([l]) => !process.env.HC_LANG || l === process.env.HC_LANG).map(run))) console.log(line);
} finally {
  await browser.close();
}
