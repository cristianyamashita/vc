// The bill on the page: after the hospital and after the station, in three
// languages and sizes, paid with the button, with Enter and by closing it.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { hospital: 'Conta do hospital', station: 'Conta da delegacia', people: 'Fiança: pessoas mortas × 2', debt: 'vira dívida', owed: 'Você ficou devendo', paid: 'Conta paga', debtLine: '$1.200 → −$10.000' },
  en: { hospital: 'Hospital bill', station: 'Police station bill', people: 'Bail: people killed × 2', debt: 'becomes a debt', owed: 'You are in debt', paid: 'Bill paid', debtLine: '$1,200 → −$10,000' },
  ja: { hospital: '病院の請求書', station: '警察署の請求書', people: '保釈金：死亡させた人 × 2', debt: '借金になります', owed: '借金があります', paid: '支払いが完了しました', debtLine: '$1,200 → −$10,000' },
};
async function visit(lang, theme, width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  const errors = [], say = texts[lang];
  page.setDefaultTimeout(25000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(([l, dark]) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('app_theme', dark);
  }, [lang, theme]);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});window.turn=(n,until)=>{for(let i=0;i<n;i++){step(w,{local:{}});if(until?.())return true;}return !until;};' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  const snap = (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/bill-${lang}-${name}.png` });
  // Everything at once: the longest list there is, on the way out of the hospital.
  await page.evaluate(() => {
    const { w, p } = game();
    Object.assign(w, { hour: 11, hourPaused: true });
    w.cars = w.cars.filter((c) => c.owner); delete w.market;
    Object.assign(p, { cash: 1200, charges: {
      people: { n: 2, sum: 3000 }, officers: { n: 1, sum: 3000 }, robbery: { n: 1, sum: 300 }, theft: { n: 1, sum: 500 }, policeCars: { n: 1, sum: 5000 },
      cars: { n: 1, sum: 1850 }, dents: { n: 4, sum: 740.4 }, city: { n: 3, sum: 600 } } });
    p.hospitalDue = 1000;
    p.hospitalUntil = w.tick + 2;
  });
  const modal = page.locator('#modal'), bill = page.locator('#bill');
  await bill.waitFor();
  assert.equal(await page.locator('#title').textContent(), say.hospital);
  assert.equal(await bill.locator('tr').count(), 12);
  assert.equal(await bill.locator('.people th').textContent(), say.people);
  assert.equal(await bill.locator('.left td').textContent(), say.debtLine);
  assert.match(await bill.locator('.forgiven td').textContent(), /^−\$4[.,]790$/);
  assert((await modal.textContent()).includes(say.debt));
  assert.equal(await page.evaluate(() => game().p.cash), 1200, 'nothing is taken before OK');
  // Nothing is cut off, and OK can be reached.
  const fit = await page.evaluate(() => {
    const m = document.querySelector('#modal'), r = m.getBoundingClientRect(), wide = [...document.querySelectorAll('#bill, #bill td, #bill th')].every((e) => e.getBoundingClientRect().right <= r.right && e.scrollWidth <= e.clientWidth + 1);
    const ok = document.querySelector('#bill-ok').getBoundingClientRect();
    return { ok: ok.bottom <= r.bottom && document.querySelector('#bill tr').getBoundingClientRect().top >= r.top, inside: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, wide, scroll: m.scrollHeight - m.clientHeight };
  });
  assert(fit.inside && fit.wide && fit.ok, JSON.stringify(fit));
  if (height >= 600) assert(fit.scroll <= 1, 'the whole bill at a glance ' + fit.scroll);
  await snap('hospital');
  // The city waits while somebody reads.
  const tick = await page.evaluate(() => game().w.tick);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => game().w.tick), tick);
  if (touch) await page.locator('#bill-ok').tap();
  else await page.keyboard.press('Enter');
  await page.locator('#notice').filter({ hasText: say.owed }).waitFor();
  assert.deepEqual(await page.evaluate(() => [game().p.cash, !!game().p.bill, document.querySelector('#modal').open]), [-10000, false, false]);
  await page.locator('#cash.debt').filter({ hasText: '-10000' }).waitFor();
  await page.waitForTimeout(400);
  assert(!(await modal.isVisible()), 'only once');
  // The station, with enough money, after a reload. The x pays as well.
  await page.evaluate(() => {
    const { w, p } = game();
    p.cash = 900;
    p.bill = { at: w.tick - 30, place: 'station', items: [{ kind: 'station', n: 1, sum: 150 }, { kind: 'theft', n: 1, sum: 500 }], total: 650 };
    dispatchEvent(new Event('pagehide'));
  });
  await page.waitForTimeout(400);
  await page.reload();
  await bill.waitFor();
  assert.equal(await page.locator('#title').textContent(), say.station);
  assert(!(await modal.textContent()).includes(say.debt));
  await snap('station');
  await page.locator('#close').click();
  await page.locator('#notice').filter({ hasText: say.paid }).waitFor();
  assert.deepEqual(await page.evaluate(() => [game().p.cash, !!game().p.bill]), [250, false]);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS bill on the page', lang, theme, width + '×' + height);
}
try {
  await Promise.all([['pt', 'dark', 960, 640, false], ['en', 'light', 844, 390, true], ['ja', 'light', 390, 780, true]].map((o) => visit(...o)));
} finally {
  await browser.close();
}
