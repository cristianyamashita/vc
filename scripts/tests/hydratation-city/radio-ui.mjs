// The radio button of the top bar: its key, the list of stations under it, the
// car that goes on meanwhile, the volume, and who may choose.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { name: 'Rádio', off: 'Desligado', first: '89,7 Maré FM', driver: 'Quem dirige escolhe a estação.', sound: 'Ligar o som', help: 'Em qualquer carro, pressione 4' },
  en: { name: 'Radio', off: 'Off', first: '89.7 Maré FM', driver: 'The driver chooses the station.', sound: 'Turn the sound on', help: 'In any car, press 4' },
  ja: { name: 'ラジオ', off: 'オフ', first: '89.7 マレFM', driver: '放送局は運転者が選びます。', sound: 'サウンドをオンにする', help: 'どの車でも、4キー' },
};
async function open(lang, width, height, touch = false) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((l) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'performance', sound: false, tour: { hidden: true, met: true } }));
  }, lang);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,settings});' });
  });
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  if (touch) await page.evaluate(() => document.querySelector('#modal[open]')?.close());
  return { page, errors };
}
// A Tesla has every other button of the bar as well.
const board = (page) => page.evaluate(async () => {
  const { vehicle } = await import('./core.js'), { height } = await import('./world.js'), { w, p } = game();
  const c = Object.assign(vehicle('mine', 'model3', -380, -1.7, 0), { driver: p.id, owner: p.id, floor: 'G', y: height(-380, -1.7), v: 0 });
  Object.assign(w, { hour: 11, hourPaused: true, people: [], cars: [c] });
  Object.assign(p, { x: c.x, z: c.z, y: c.y, a: 0, floor: 'G' });
});
const station = (page) => page.evaluate(() => game().w.cars[0].fm || 0);
const shots = process.env.HC_SHOTS;

async function desktop(lang) {
  const say = texts[lang], { page, errors } = await open(lang, 960, 640);
  const radio = page.locator('#radio'), list = page.locator('#stations');
  assert(await radio.isHidden(), 'nothing on foot');
  await page.keyboard.press('4');
  assert(await list.isHidden());
  await board(page);
  await radio.waitFor();
  assert.equal((await radio.innerText()).replace(/\s+/g, ' ').trim(), '4 ' + say.name);
  // Beside the settings, and the whole bar fits.
  const box = async (id) => page.locator(id).boundingBox();
  const k = await box('#config'), r = await box('#radio'), help = await box('#help');
  assert(r.x >= k.x + k.width && r.x - k.x - k.width < 12, 'next to K');
  assert(r.x + r.width <= help.x, `covered: ${r.x + r.width} of ${help.x}`);
  assert(await page.evaluate(() => { const n = document.querySelector('nav'); return n.scrollWidth <= n.clientWidth; }), 'the bar does not scroll');

  await page.keyboard.press('4');
  await list.waitFor();
  const rows = (await list.locator('button').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
  assert.equal(rows[0], 'V ' + say.sound);
  assert.equal(rows[1], '1 ' + say.first);
  assert.equal(rows.at(-1), '0 ' + say.off);
  assert.equal(rows.length, 5);
  const below = await box('#stations');
  assert(Math.abs(below.x - r.x) < 3 && below.y >= r.y + r.height, 'under the button');
  await page.keyboard.press('v');
  await page.waitForFunction(() => game().settings.sound && document.querySelectorAll('#stations button').length === 4);
  if (shots) await page.screenshot({ path: `${shots}/radio-${lang}.png` });

  // The car goes on, and the digits do not shift gears.
  const from = await page.evaluate(() => { const c = game().w.cars[0]; return [c.x, c.z, c.fast]; });
  await page.keyboard.down('w');
  await page.waitForFunction(([x, z]) => Math.hypot(game().w.cars[0].x - x, game().w.cars[0].z - z) > 1.5, from);
  await page.keyboard.press('2');
  await page.keyboard.up('w');
  await page.waitForFunction(() => game().w.cars[0].fm === 2);
  assert(await list.isHidden(), 'closed by the choice');
  assert.equal(await page.evaluate(() => game().w.cars[0].fast), from[2]);
  assert(await radio.evaluate((b) => b.classList.contains('playing') && b.title.includes('96')));

  // The same with the mouse, and every way to close it.
  await radio.click();
  assert.equal(await list.locator('[aria-pressed=true]').getAttribute('data-shortcut'), '2');
  await list.locator('button', { hasText: say.first }).click();
  await page.waitForFunction(() => game().w.cars[0].fm === 1);
  for (const shut of [() => page.keyboard.press('Escape'), () => page.keyboard.press('4'), () => radio.click(), () => page.mouse.click(600, 400)]) {
    await page.keyboard.press('4');
    await list.waitFor();
    await shut();
    await list.waitFor({ state: 'hidden' });
  }
  assert.equal(await station(page), 1);

  // Its own volume, kept for the next visit.
  await page.keyboard.press('4');
  const slider = await list.locator('input').boundingBox();
  await page.mouse.click(slider.x + slider.width * 0.8, slider.y + slider.height / 2);
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('vc.hydratationCity.prefs.v1')).radioVolume);
  assert(kept > 70 && kept < 90, `volume ${kept}`);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'city');
  await page.keyboard.press('0');
  await page.waitForFunction(() => !game().w.cars[0].fm);
  assert(await radio.evaluate((b) => !b.classList.contains('playing')));

  // Out of the car, the list goes with the button.
  await page.keyboard.press('4');
  await list.waitFor();
  await page.evaluate(() => { game().w.cars[0].driver = undefined; });
  await list.waitFor({ state: 'hidden' });
  assert(await radio.isHidden());

  // A passenger hears it and only sets the volume.
  await page.evaluate(() => { const { w, p } = game(); Object.assign(w.cars[0], { passenger: p.id, fm: 2 }); });
  await radio.waitFor();
  await page.keyboard.press('4');
  assert((await list.innerText()).includes(say.driver));
  assert.equal(await list.locator('button:enabled').count(), 0);
  await page.keyboard.press('1');
  assert.equal(await station(page), 2);
  await page.keyboard.press('Escape');

  await page.keyboard.press('F1');
  assert((await page.locator('#content').innerText()).includes(say.help));
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS radio ' + lang);
}
async function small(width, height) {
  const { page, errors } = await open('pt', width, height, true);
  await board(page);
  await page.locator('#radio').waitFor();
  await page.locator('#radio').scrollIntoViewIfNeeded();
  await page.locator('#radio').tap();
  const box = await page.locator('#stations').boundingBox();
  assert(box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height, JSON.stringify(box));
  if (shots) await page.screenshot({ path: `${shots}/radio-${width}.png` });
  await page.locator('#stations button', { hasText: '103,2' }).tap();
  await page.waitForFunction(() => game().w.cars[0].fm === 3);
  assert(await page.locator('#stations').isHidden());
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`PASS radio by touch at ${width}×${height}`);
}
await Promise.all(['pt', 'en', 'ja'].map(desktop));
await Promise.all([small(390, 780), small(844, 390)]);
await browser.close();
