// The arrest on the page: warning, red flash, handcuffs, ride, skip and texts.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { callOnPage } from './on-call.mjs';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { gun: 'Guarde a arma', hands: 'Mãos para cima', cuff: 'Colocando as algemas', walk: 'Indo para a viatura', drive: 'A caminho da delegacia', skip: 'Pular', done: 'liberado na delegacia' },
  en: { gun: 'Put the weapon away', hands: 'Hands up', cuff: 'Putting on the handcuffs', walk: 'To the patrol car', drive: 'On the way to the police station', skip: 'Skip', done: 'Released at the police station' },
  ja: { gun: '武器をしまえ', hands: '両手を上げろ', cuff: '手錠をかけられています', walk: 'パトカーへ連行中', drive: '警察署へ移送中', skip: 'スキップ', done: '警察署で釈放' },
};
async function open(lang, width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((l) => localStorage.setItem('app_lang', l), lang);
  // The test turns the clock by hand, so a slow computer gives the same result.
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch(), code = await response.text();
    const held = code.replace('const paused = opening || ', 'const paused = opening || window.hold || ');
    assert.notEqual(held, code);
    await route.fulfill({ response, body: held + '\nwindow.game=()=>({w,p,cam});window.turn=(n,until)=>{for(let i=0;i<n;i++){step(w,{local:{}});if(until?.())return true;}return !until;};' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  await page.evaluate(async () => {
    window.hold = true;
    const { w, p } = game();
    const { height, dist } = await import('./world.js');
    const { command } = await import('./core.js');
    w.hour = 11;
    w.hourPaused = true;
    Object.assign(p, { x: -262, z: -14.6, y: height(-262, -14.6), a: 0, floor: 'G', v: 0, cash: 500 });
    w.cars = w.cars.filter((c) => dist(c, p) < 90); delete w.market;
    w.people = w.people.filter((c) => dist(c, p) < 70);
    p.owned.push('pistol');
    command(w, p, 'draw-pistol');
    window.order = (key) => command(w, p, key);
  });
  await page.evaluate(callOnPage, {});
  return { page, errors };
}
const turn = (page, code) => page.evaluate((c) => turn(1500, eval(c)), code);
const goal = (page, text) => page.locator('#goal').filter({ hasText: text }).waitFor({ timeout: 15000 });
async function fits(page) {
  assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));
}
try {
  await Promise.all([['pt', 960, 640, false], ['en', 844, 390, true], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const say = texts[lang], { page, errors } = await open(lang, width, height, touch);
    const snap = async (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/arrest-${lang}-${name}.png` });
    // An officer in front of a drawn weapon: the warning, then the first hit.
    assert(await turn(page, '()=>game().w.people.some((n)=>n.unit&&n.weapon)'));
    await goal(page, say.gun);
    assert(await turn(page, '()=>game().w.tick===game().p.hitAt'));
    await page.waitForFunction(() => +document.querySelector('#struck').style.opacity > 0.8, null, { timeout: 15000 });
    await snap('hit');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#struck')).pointerEvents), 'none');
    assert.equal(await page.evaluate(() => (order('holster'), !!game().p.weapon)), false);
    for (const stage of ['hands', 'cuff', 'walk', 'drive']) {
      assert(await turn(page, `()=>game().p.arrest?.stage==='${stage}'`), stage);
      await page.evaluate(() => turn(20));
      await goal(page, say[stage]);
      await page.locator('#use').filter({ hasText: say.skip }).waitFor();
      // The weapon, the stick and the cabin have no place in the scene.
      assert(await page.locator('#combat').isHidden());
      assert.equal(await page.evaluate(() => game().cam.first), false);
      await fits(page);
      await snap(stage);
    }
    // F, or a tap, leaves the ride out: the picture fades, and the station follows.
    if (touch) await page.tap('#use');
    else await page.keyboard.press('f');
    assert.equal(await page.evaluate(() => !!game().p.arrest.skip), true);
    await page.evaluate(() => turn(8));
    await page.waitForSelector('#city.transfer-cut', { timeout: 15000 });
    assert(await turn(page, '()=>!game().p.arrest.stage'));
    await goal(page, say.done);
    await page.evaluate(() => turn(150));
    await page.waitForFunction(() => !document.querySelector('#city').classList.contains('transfer-cut') && !document.querySelector('#struck').matches('[style*="0.3"]'), null, { timeout: 15000 });
    // The bill of the station opens by itself, and OK takes it from the balance.
    await page.locator('#bill .station').waitFor();
    const { cash, bill } = await page.evaluate(() => game().p);
    assert(cash === 500 && bill.place === 'station' && bill.items[0].sum === 150);
    if (touch) await page.tap('#bill-ok');
    else await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => game().p.cash), 500 - bill.total);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS arrest on the page', lang, width + '×' + height);
  }));
} finally {
  await browser.close();
}
