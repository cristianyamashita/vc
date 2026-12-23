// The opening screen in a browser: a first visit, a return, a slow or missing
// pack of residents and a game that can't start.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal'] });
// Notes how far the bar was asked to go, and what the page showed meanwhile.
const observe = () => {
  window.seen = [];
  const look = () => {
    const screen = document.getElementById('loading');
    if (screen && !screen.className) {
      const value = +document.getElementById('loading-bar').getAttribute('aria-valuenow');
      const step = document.getElementById('loading-step').textContent;
      if (seen.at(-1)?.value !== value || seen.at(-1).step !== step)
        seen.push({ value, step, time: document.getElementById('time')?.textContent, modal: !!document.getElementById('modal')?.open });
    }
    if (!window.over) requestAnimationFrame(look);
  };
  look();
};
async function open({ locale = 'en-US', size = [960, 640], touch = false, before, known } = {}) {
  const context = await browser.newContext({ locale, viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(observe);
  if (known) await page.addInitScript((lang) => {
    localStorage.setItem('app_lang', lang);
    localStorage.setItem('app_theme', 'light');
    localStorage.setItem('vc.hydratationCity.prefs.v1', '{}');
  }, known);
  await before?.(page);
  await page.goto(url, { waitUntil: 'commit' });
  return page;
}
const gone = (page) => page.waitForSelector('#loading', { state: 'detached', timeout: 60000 });
const fits = (page) => page.evaluate(() => {
  const { width, height } = document.documentElement.getBoundingClientRect();
  return [...document.querySelectorAll('#loading > *')].every((el) => {
    const r = el.getBoundingClientRect();
    return r.left >= 0 && r.right <= width && r.top >= 0 && r.bottom <= height;
  });
});

async function firstVisit() {
  const page = await open({ locale: 'pt-BR' });
  await page.waitForFunction(() => document.getElementById('loading-step')?.textContent);
  assert.equal(await page.textContent('#loading-first'), 'A primeira vez demora um pouco mais.');
  assert(await fits(page));
  // The map must not open in front of the bar.
  await page.keyboard.press('m');
  await gone(page);
  const seen = await page.evaluate(() => seen);
  const values = seen.map((s) => s.value);
  assert(values.length > 8, 'the bar moves in small steps: ' + values);
  assert.deepEqual(values, [...values].sort((a, b) => a - b), 'the bar never goes back');
  assert(seen.some((s) => s.step === 'Carregando a cidade…') && seen.some((s) => s.step === 'Montando as ruas…'));
  assert(seen.every((s) => !s.time && !s.modal), 'nothing starts behind the bar');
  // The questions of the first visit follow.
  await page.waitForSelector('#modal[data-welcome="1"]');
  assert.equal(await page.locator('header').evaluate((el) => el.inert), false);
  assert.deepEqual(page.errors, []);
  await page.context().close();
}
async function back() {
  const page = await open({ known: 'ja', size: [390, 780], touch: true });
  await page.waitForFunction(() => document.getElementById('loading-step')?.textContent);
  assert.equal(await page.textContent('#loading-first'), '');
  assert.equal(await page.evaluate(() => document.body.className), 'light');
  assert(await fits(page));
  await gone(page);
  await page.waitForSelector('#time:not(:empty)');
  assert.equal(await page.locator('#modal').evaluate((el) => el.open), false);
  assert((await page.evaluate(() => seen)).some((s) => s.step === '街を読み込み中…'));
  await page.keyboard.press('m');
  await page.waitForSelector('#modal[open]');
  assert.deepEqual(page.errors, []);
  await page.context().close();
}
async function noResidents() {
  const page = await open({ known: 'en', before: (page) => page.route('**/people.glb*', (route) => route.abort()) });
  await gone(page);
  await page.waitForSelector('#time:not(:empty)');
  assert.deepEqual(page.errors, []);
  await page.context().close();
}
async function slowResidents() {
  let release;
  const late = new Promise((ok) => (release = ok));
  const page = await open({ known: 'en', before: (page) => page.route('**/people.glb*', async (route) => {
    await late;
    await route.continue().catch(() => {});
  }) });
  await page.locator('#loading-step').filter({ hasText: 'Calling the residents' }).waitFor({ timeout: 60000 });
  const start = Date.now();
  await gone(page);
  const waited = Date.now() - start;
  assert(waited > 6000 && waited < 20000, 'opens without them after a while: ' + waited);
  await page.waitForSelector('#time:not(:empty)');
  release();
  await page.waitForTimeout(1500);
  assert.deepEqual(page.errors, []);
  await page.context().close();
}
async function failure() {
  let blocked = true;
  const page = await open({ locale: 'pt-BR', size: [844, 390], touch: true, before: (page) =>
    page.route(/three\.module\.js/, (route) => (blocked ? route.abort() : route.continue())) });
  await page.waitForSelector('#loading.failed');
  assert.match(await page.textContent('#loading-step'), /^Não foi possível abrir o jogo/);
  assert(await fits(page));
  assert.equal(await page.isVisible('#loading-bar'), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'loading-again');
  blocked = false;
  await page.keyboard.press('Enter');
  await page.waitForSelector('#loading:not(.failed)');
  await gone(page);
  await page.context().close();
}
try {
  await Promise.all([firstVisit(), failure()]);
  await Promise.all([back(), noResidents(), slowResidents()]);
  console.log('PASS opening screen: first visit, return, keys, missing and slow residents, failure and retry');
} finally {
  await browser.close();
}
