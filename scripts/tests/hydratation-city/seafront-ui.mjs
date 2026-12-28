// The avenue at the beach and the two resorts on the page: found in City life,
// on the map, entered by the door, up with the elevator, and a rented boat, in
// the three languages, in the desktop window and on phones.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
import { resorts } from '../../../page/game/hydratation-city/seafront.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const cases = [
  { lang: 'pt', width: 960, height: 640, resort: 0, say: { list: 'Resorts', name: 'Costa Dourada Resort', enter: 'Entrar', ground: 'Recepção', top: 'Cobertura', suites: 'Suítes', marina: 'Marina Rio Sereno' } },
  { lang: 'en', width: 844, height: 390, touch: true, resort: 1, say: { list: 'Resorts', name: 'Rio Sereno Resort', enter: 'Enter', ground: 'Reception', top: 'Penthouse', suites: 'Suites', marina: 'Rio Sereno Marina' } },
  { lang: 'ja', width: 390, height: 780, touch: true, resort: 1, say: { list: 'リゾートホテル', name: 'リオ・セレーノ', enter: '入', ground: 'フロント', top: '最上階', suites: '客室', marina: 'リオ・セレーノ・マリーナ' } },
];
const errors = [];
async function visit({ lang, width, height, touch = false, resort, say }) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((l) => localStorage.setItem('app_lang', l), lang);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,pin});' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(() => { const { w } = game(); w.hour = 11; w.hourPaused = true; w.cars = w.cars.filter((c) => !c.ai); w.people = []; });
  const snap = (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/seafront-${lang}-${name}.png` });
  const press = (selector) => (touch ? page.locator(selector).tap() : page.locator(selector).click());
  const use = async () => { await page.waitForTimeout(250); await (touch ? page.locator('#use').tap() : page.keyboard.press('f')); };
  const fits = async () => assert(await page.evaluate(() => {
    const m = document.querySelector('#modal'), b = m.getBoundingClientRect();
    return document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth && (!m.open || (m.scrollWidth <= m.clientWidth && b.right <= innerWidth && b.bottom <= innerHeight));
  }), lang + ' fits');
  const { id, name } = resorts[resort];
  // The guide offers to come along; this time she stays at home.
  await press('#tutor-later');
  await page.locator('#tutor .tutor-body').waitFor({ state: 'hidden' });

  // City life has a list of both, and shows the chosen one on the map.
  if (touch) await page.evaluate(() => document.querySelector('#modal').open && document.querySelector('#modal').close());
  await page.keyboard.press(',');
  await page.locator('#modal[open]').waitFor();
  await page.locator('#content .city-list button').filter({ hasText: say.list }).first().click();
  const rows = page.locator('#content .city-list button').filter({ hasText: '☂' });
  await rows.first().waitFor();
  assert.equal(await rows.count(), 2);
  assert(await page.locator('#content').filter({ hasText: say.marina }).count(), 'the marina is there too');
  await fits();
  await snap('list');
  await rows.filter({ hasText: say.name }).click();
  await page.waitForFunction((name) => game().pin?.place === name, name);
  await page.waitForFunction(() => [...document.querySelectorAll('#modal[open] canvas')].some((c) => c.width > 300 && c.getBoundingClientRect().width));
  await page.waitForTimeout(400);
  await fits();
  await snap('map');
  await page.evaluate(() => document.querySelector('#modal').close());

  // In front of the door under the canopy
  await page.evaluate(async (id) => {
    const { addresses, visitPose } = await import('./addresses.js');
    const a = addresses.find((o) => o.b.resort?.id === id && o.rear), q = visitPose(a.rear, -1), { p, cam } = game();
    Object.assign(p, q, { a: q.a + Math.PI, v: 0, floor: 'G' });
    cam.yaw = cam.pitch = 0;
  }, id);
  await page.locator('#use').filter({ hasText: say.name }).waitFor();
  assert((await page.locator('#use').textContent()).includes(say.enter));
  await page.waitForTimeout(900);
  assert.equal(await page.evaluate(() => game().pin), null, 'the mark goes away on arrival');
  await snap('door');
  await use();
  await page.waitForFunction(() => game().p.floor.startsWith('I:'));
  await page.waitForTimeout(700);
  await snap('lobby');

  // Up to the top floor
  await page.evaluate(async () => {
    const { visit, liftPose } = await import('./addresses.js'), { p } = game();
    Object.assign(p, liftPose(visit(p.floor).a, 0), { v: 0 });
  });
  const panel = page.locator('#modal[open] .lift-panel');
  await panel.waitFor({ timeout: 6000 }).catch(async () => { await use(); await panel.waitFor(); });
  assert((await page.locator('#title').textContent()).includes(say.name));
  assert.deepEqual(await panel.locator('small').allTextContents(), [say.top, say.suites, say.suites, say.suites, say.ground]);
  await fits();
  await snap('panel');
  await press('#modal[open] .lift-panel [data-floor="4"]');
  await page.waitForFunction(() => game().p.floor.endsWith(':4'), null, { timeout: 25000 });
  await page.evaluate(() => document.querySelector('#modal').open && document.querySelector('#modal').close());
  // On the balcony one sees the sky, painted by the city outside.
  await page.evaluate(async () => {
    const { visit } = await import('./addresses.js'), { p, cam } = game(), { a } = visit(p.floor);
    const x = 1.5, z = -1.2;
    Object.assign(p, { x: a.cx + a.nz * x + a.nx * z, z: a.cz - a.nx * x + a.nz * z, a: Math.atan2(a.nz, a.nx), v: 0 });
    cam.yaw = cam.pitch = 0;
  });
  await page.waitForTimeout(1500);
  await snap('balcony');
  const picture = (await page.screenshot({ clip: { x: width * 0.45, y: height * 0.36, width: 8, height: 8 } })).toString('base64');
  const sky = await page.evaluate(async (data) => {
    const image = new Image(), g = document.createElement('canvas').getContext('2d');
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    g.drawImage(image, 0, 0);
    return [...g.getImageData(4, 4, 1, 1).data];
  }, picture);
  assert(sky[2] > 120 && sky[2] >= sky[0], 'the sky over the sea: ' + sky);

  // A boat from the marina
  await page.evaluate(async () => {
    const { marinas } = await import('./harbor.js'), { p } = game(), m = marinas.find((o) => o.resort);
    Object.assign(p, { x: m.x, z: m.z, y: 0, floor: 'G', a: 0, v: 0, cash: 2000 });
  });
  await page.waitForTimeout(500);
  await use();
  const rent = page.locator('#content button').filter({ hasText: '350' });
  await rent.waitFor();
  await fits();
  await snap('marina');
  await (touch ? rent.tap() : rent.click());
  await page.waitForFunction(() => game().p.boat);
  assert.equal(await page.evaluate(() => game().p.cash), 1650);
  await page.waitForTimeout(900);
  await snap('boat');
  await page.close();
  console.log('PASS', lang, width, 'x', height, say.name);
}
try {
  await Promise.all(cases.map(visit));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
