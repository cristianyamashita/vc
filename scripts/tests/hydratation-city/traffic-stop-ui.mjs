// A traffic fine on the page, in three languages: the status while a patrol follows,
// the officer at the window, and the fine paid with OK.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: ['Encoste e pague a multa', 'Fique parado', 'Multa de trânsito', 'Multa: batida em outro carro', 'Conta paga'],
  en: ['Pull over and pay the fine', 'Stay there', 'Traffic fine', 'Fine: hitting another car', 'Bill paid'],
  ja: ['車を止めて罰金を払う', 'そのまま待とう', '交通違反の罰金', '罰金：車への衝突', '支払いが完了しました'],
};
async function visit(lang, theme) {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' }), errors = [];
  const [pull, wait, title, row, paid] = texts[lang];
  page.setDefaultTimeout(40000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([l, dark]) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('app_theme', dark);
  }, [lang, theme]);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  const snap = (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/fine-${lang}-${name}.png` });
  await page.evaluate(async () => {
    const { w, p } = game(), { vehicle, pose } = await import('./core.js');
    Object.assign(w, { hour: 11, hourPaused: true });
    const c = Object.assign(vehicle('mine', 'sport', -900, 2.9), { owner: p.id, driver: p.id, v: 9 }), unit = w.cars.find((o) => o.police === 'beat');
    Object.assign(unit, pose(-925, 2.9), { v: 0, police: 'home' });
    w.cars = [c, unit, vehicle('parked', 'car', -893, 2.9)];
    w.people = [];
    Object.assign(p, pose(-900, 2.9), { cash: 5000 });
  });
  await page.waitForFunction((s) => document.querySelector('#goal').textContent.includes(s), pull);
  assert(/\$250/.test(await page.locator('#goal').textContent()));
  await snap('chase');
  await page.keyboard.down('Space');
  await page.waitForFunction((s) => document.querySelector('#goal').textContent.includes(s), wait);
  await page.waitForFunction(() => game().w.people.some((n) => n.unit));
  await snap('officer');
  await page.locator('#bill').waitFor();
  await page.keyboard.up('Space');
  assert.equal(await page.locator('#title').textContent(), title);
  assert((await page.locator('#bill').textContent()).includes(row));
  await snap('bill');
  await page.locator('#bill-ok').click();
  await page.waitForFunction(() => game().p.cash === 4750 && !game().p.bill && !game().p.pursuit);
  await page.waitForFunction((s) => document.body.textContent.includes(s), paid);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', lang, theme);
}
try {
  await Promise.all([visit('pt', 'dark'), visit('en', 'light'), visit('ja', 'dark')]);
} finally {
  await browser.close();
}
