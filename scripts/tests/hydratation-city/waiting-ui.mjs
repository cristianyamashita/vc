// On the page: the bar before the first room and the first cabin, the city that
// waits for it, the picture afterwards, and no bar the second time.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: ['Carregando o interior…', 'Carregando a cabine…', 'Carregando a casa…'],
  en: ['Loading the interior…', 'Loading the cabin…', 'Loading the house…'],
  ja: ['室内を読み込み中…', '車内を読み込み中…', '家を読み込み中…'],
};
async function visit(lang, quality) {
  const [room, cabin, house] = texts[lang];
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && /WebGL|THREE|shader/i.test(m.text()) && errors.push(m.text()));
  await page.addInitScript(([l, quality]) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality, sound: false, tour: { hidden: true, met: true } }));
  }, [lang, quality]);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});' });
  });
  // `held` keeps the shaders from being ready for as long as the test looks.
  await page.route('**/hydratation-city/waiting.js', async (route) => {
    const response = await route.fetch(), code = await response.text(), next = code.replace('const done = part &&', 'const done = window.held ? 0.5 : part &&');
    assert.notEqual(next, code);
    await route.fulfill({ response, body: next });
  });
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  const card = page.locator('#waiting'), bar = card.locator('[role=progressbar]');
  assert(await card.isHidden(), 'nothing after the opening screen');
  await page.evaluate(async () => {
    const A = await import('./addresses.js'), C = await import('./core.js'), { height } = await import('./world.js'), { w } = game();
    Object.assign(w, { hour: 11, people: [], cars: [] });
    window.enter = (type, n = 0) => { const a = A.addresses.filter((q) => q.type === type)[n]; Object.assign(game().p, A.visitPose(a, 0), { v: 0 }); };
    window.walk = (type) => { const a = A.addresses.find((q) => q.type === type), x = a.x ?? a.cx, z = a.z ?? a.cz; Object.assign(game().p, { x, z, y: height(x, z), floor: 'G' }); };
    window.leave = () => Object.assign(game().p, { x: -380, z: -8, y: height(-380, -8), floor: 'G' });
    window.sit = (type) => {
      const { w, p } = game(), c = Object.assign(C.vehicle('mine', type, -380, -1.7, 0), { driver: p.id, owner: p.id, floor: 'G', y: height(-380, -1.7), v: 0 });
      w.cars = [c]; delete w.market;
      Object.assign(p, { x: c.x, z: c.z, y: c.y, a: 0, floor: 'G' });
    };
    // Whether the bar was ever there, and the light of the middle of the picture.
    window.seen = 0;
    new MutationObserver(() => (window.seen += !document.getElementById('waiting').hidden)).observe(document.getElementById('waiting'), { attributes: true, attributeFilter: ['hidden'] });
  });
  const shots = process.env.HC_SHOTS;
  async function long(text, name, go) {
    await page.evaluate(() => { window.held = true; });
    await go();
    await card.waitFor();
    assert.equal(await card.locator('p').innerText(), text);
    await page.waitForFunction(() => +document.querySelector('#waiting [role=progressbar]').getAttribute('aria-valuenow') > 50);
    const { width: full } = await bar.boundingBox(), { x, width } = await card.boundingBox();
    assert(full > 150 && Math.abs(x + width / 2 - 480) < 3, 'in the middle');
    // The city waits, so that nobody drives blind.
    const tick = await page.evaluate(() => game().w.tick);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => game().w.tick), tick);
    if (shots) await page.screenshot({ path: `${shots}/waiting-${lang}-${name}.png` });
    await page.evaluate(() => { window.held = false; });
    await card.waitFor({ state: 'hidden' });
    await page.waitForFunction((t) => game().w.tick > t, tick);
  }
  // Out again. It may take a moment as well.
  const back = async () => {
    await page.evaluate(() => leave());
    await page.waitForTimeout(400);
    await card.waitFor({ state: 'hidden' });
  };
  await long(room, 'room', () => page.evaluate(() => enter('office')));
  if (shots) await page.screenshot({ path: `${shots}/waiting-${lang}-inside.png` });
  // The windows of a trailer show the street, not a black picture.
  await back();
  await long(room, 'trailer', () => page.evaluate(() => enter('trailer')));
  await back();
  await long(house, 'house', () => page.evaluate(() => walk('villa')));
  await back();
  await page.evaluate(() => sit('car'));
  await page.waitForTimeout(500);
  await long(cabin, 'cabin', () => page.keyboard.press('c'));
  if (shots) await page.screenshot({ path: `${shots}/waiting-${lang}-wheel.png` });

  // The next time all of it is there. On a busy computer a bar is no mistake,
  // so one quiet round out of a few is enough.
  let quiet = false;
  for (let i = 0; i < 4 && !quiet; i++) {
    await page.evaluate(() => { game().cam.first = false; window.seen = 0; sit('car'); });
    await page.waitForTimeout(300);
    await page.keyboard.press('c');
    await page.waitForFunction(() => game().cam.first);
    await page.waitForTimeout(300);
    await page.evaluate(() => { game().w.cars = []; delete game().w.market; enter('office'); });
    await page.waitForTimeout(400);
    quiet = !(await page.evaluate(() => window.seen));
  }
  assert(quiet, 'no bar for what is there');
  await page.waitForFunction(() => document.getElementById('waiting').hidden);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`PASS waiting ${lang} ${quality}`);
}
await visit('pt', 'high');
await visit('en', 'low');
await visit('ja', 'balanced');
await browser.close();
