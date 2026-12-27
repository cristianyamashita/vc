// On the page: into the sea, on the sand with wheels, and through a beach house
// up to its terrace.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { open: 'Abrir porta', sit: 'Sentar', up: 'Levantar', bed: /Dormir|Deitar/, board: 'travaram na areia', car: 'Areia fofa', house: 'Casa de praia', help: 'Dá para entrar no mar' },
  en: { open: 'Open door', sit: 'Sit down', up: /Stand up|Get up/, bed: /Sleep|Lie down/, board: 'stuck in the sand', car: 'Soft sand', house: 'Beach house', help: 'You can walk into the sea' },
  ja: { open: 'ドアを開ける', sit: '座る', up: /立ち上がる|起き上がる/, bed: /寝る|眠る|横になる/, board: '砂にはまりました', car: '柔らかい砂', house: 'ビーチハウス', help: '海に入れます' },
};
async function open(lang, width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((l) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false }));
  }, lang);
  const patch = (file, change) => page.route(`**/hydratation-city/${file}`, async (route) => {
    const response = await route.fetch(), code = await response.text(), next = change(code);
    assert.notEqual(next, code, file);
    await route.fulfill({ response, body: next });
  });
  await patch('app.js', (s) => s.replace('const paused = opening || ', 'const paused = opening || window.hold || ') +
    '\nwindow.game=()=>({w,p,cam});window.turn=(n,input={})=>{for(let i=0;i<n;i++)step(w,{local:input});};');
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(async () => {
    const W = await import('./world.js'), P = await import('./villa-plan.js'), S = await import('./shore.js');
    window.hold = true;
    const { w, p, cam } = game();
    Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: [] });
    Object.assign(window, { W, b: S.villas.find((v) => v.x === -1035) });
    window.beach = (x, z, a) => { Object.assign(p, { x, z, y: W.height(x, z), floor: 'G', a, v: 0, vy: 0 }); cam.dir = a; turn(1); };
    window.villa = (x, z, up, a) => { Object.assign(p, { x: b.x + x, z: b.z + z, y: b.y + (up ? P.high : P.low), floor: 'H' + up, a, v: 0, vy: 0 }); cam.dir = a; turn(2); };
    window.walk = (x, z) => {
      for (let i = 0; i < 300; i++) {
        const u = b.x + x - p.x, v = b.z + z - p.z;
        if (Math.hypot(u, v) < 0.12) return true;
        p.a = Math.atan2(v, u);
        turn(1, { go: 1 });
      }
      return false;
    };
  });
  return { page, errors };
}
const { PI } = Math;
const use = (page) => page.locator('#use');
const says = (page, text) => use(page).filter({ hasText: text }).waitFor();
const press = async (page) => (await use(page).click(), page.evaluate(() => turn(3)));
try {
  await Promise.all([['pt', 960, 640, false], ['en', 844, 390, true], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const say = texts[lang], { page, errors } = await open(lang, width, height, touch);
    const snap = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(700), page.screenshot({ path: `${process.env.HC_SHOTS}/beach-${lang}-${name}.png` }));
    const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));
    const status = (text) => page.locator('#goal').filter({ hasText: text }).waitFor();

    // Step by step into the sea, and swimming at the end
    const depths = await page.evaluate(() => {
      beach(-1000, 4985, Math.PI / 2);
      return Array.from({ length: 7 }, () => (turn(240, { go: 1 }), +W.depthOf(game().p).toFixed(2)));
    });
    assert(depths[0] < 0.4, depths.join());
    assert(depths.every((d, i) => !i || d >= depths[i - 1]), depths.join());
    assert(depths.at(-1) > 1.3, depths.join());
    await snap('sea');
    await fits();

    // Wheels on the sand
    await page.evaluate(() => { const { w, p } = game(); p.owned.push('skate'); beach(-1000, 4838.5, Math.PI / 2); w.skating[p.lot] = 'skate'; turn(150, { go: 1, run: 1 }); });
    await status(say.board);
    assert(await page.evaluate(() => { const { p } = game(); return p.v < 0.1 && p.z < 4853; }));
    await snap('skate');
    const tops = await page.evaluate(async () => {
      const { vehicle } = await import('./core.js'), { w, p } = game(), out = {};
      delete w.skating[p.lot];
      for (const type of ['ferrari', 'taxi', 'pajero']) {
        const c = { ...vehicle('sand-' + type, type, -4200, 4895, 0), y: W.height(-4200, 4895), a: 0, v: 0, floor: 'G', driver: p.id };
        w.cars = [c]; delete w.market;
        Object.assign(p, { x: c.x, z: c.z, y: c.y, floor: 'G', a: 0 });
        turn(240, { go: 1 });
        out[type] = Math.round(c.v * 3.6);
        if (type === 'pajero') break;
      }
      return out;
    });
    assert(tops.ferrari < 25 && tops.taxi > tops.ferrari && tops.taxi < 42 && tops.pajero > 70, JSON.stringify(tops));
    await page.evaluate(async () => {
      const { vehicle } = await import('./core.js'), { w, p } = game(), c = { ...vehicle('sand-car', 'ferrari', -4200, 4895, 0), y: W.height(-4200, 4895), a: 0, v: 0, floor: 'G', driver: p.id };
      w.cars = [c]; delete w.market;
      Object.assign(p, { x: c.x, z: c.z, y: c.y, floor: 'G', a: 0 });
      turn(60, { go: 1 });
    });
    await status(say.car);
    await snap('car');

    // The beach house: the front door, the living room and the stairs
    await page.evaluate(() => { const { w } = game(); w.cars = []; delete w.market; beach(b.x + 2.2, b.z - 8.5, Math.PI / 2); turn(110, { go: 1 }); });
    await says(page, say.open);
    await snap('front');
    await press(page);
    assert(await page.evaluate(() => walk(2.2, 0.4) && game().p.floor === 'H0'));
    await status(say.house);
    await page.evaluate(() => villa(-5.6, -0.6, 0, 0.9));
    await snap('living');
    await page.evaluate((PI) => { villa(-2.4, -0.3, 0, -PI / 2 - 0.6); }, PI);
    await says(page, say.sit);
    await press(page);
    await says(page, say.up);
    await press(page);
    assert(await page.evaluate(() => walk(-3, 1.6) && walk(-6.45, 1.5) && walk(-6.45, -2.97) && walk(1.1, -2.97) && game().p.floor === 'H1'));
    await page.evaluate((PI) => { villa(1, -1.29, 1, PI); }, PI);
    await says(page, say.open);
    await press(page);
    assert(await page.evaluate(() => walk(-0.7, -1.29) && walk(-1.6, 0.9) && walk(-2.4, -0.4)));
    await page.evaluate((PI) => { game().p.a = PI; turn(1); }, PI);
    await says(page, say.bed);
    await snap('bedroom');
    await page.evaluate((PI) => { villa(-3.6, 3, 1, PI / 2); }, PI);
    await says(page, say.open);
    await press(page);
    // Looking at the sea from the terrace: it is there, and nothing in front of it
    assert(await page.evaluate(() => walk(-3.6, 4.4)));
    await page.evaluate((PI) => { const { p, cam } = game(); p.a = PI / 2; cam.dir = PI / 2; cam.first = true; turn(2); }, PI);
    await snap('terrace');
    assert(await page.evaluate(() => { const { p } = game(); return p.floor === 'H1' && p.y > b.y + 3.9 && p.z > b.z + 4.2; }));
    await fits();
    const help = await page.evaluate(() => document.body.textContent);
    if (help.includes(say.help)) assert(help.includes(say.help));
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`PASS ${lang} ${width}x${height}: the sea, the sand and a beach house`);
  }));
} finally {
  await browser.close();
}
