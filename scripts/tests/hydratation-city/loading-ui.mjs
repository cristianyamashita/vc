// The opening screen in a browser: a first visit, a return, a slow or missing
// pack of residents, a game that can't start, and phones and tablets turned away.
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
// Phones and tablets get a notice in place of the game, and none of its files.
async function turnedAway({ name, ua, model, locale, theme, size, text, why }) {
  const context = await browser.newContext({ locale, viewport: { width: size[0], height: size[1] }, hasTouch: true, isMobile: true });
  const page = await context.newPage(), asked = [], errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => asked.push(r.url()));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp.send('Emulation.setUserAgentOverride', {
    userAgent: ua,
    ...(model && { userAgentMetadata: { platform: 'Android', platformVersion: '15', architecture: '', model, mobile: true } }),
  });
  await page.addInitScript((theme) => localStorage.setItem('app_theme', theme), theme);
  await page.goto(url);
  await page.locator('#loading.refused #loading-step', { hasText: text }).waitFor({ timeout: 10000 });
  assert.equal(await page.textContent('#loading-step'), text, name);
  assert.equal(await page.textContent('#loading-first'), why, name);
  assert(await fits(page), name + ' fits');
  await page.keyboard.press('m');
  await page.keyboard.press('Enter');
  await page.touchscreen.tap(size[0] / 2, size[1] / 2);
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('#loading.refused').count(), 1, name + ' stays');
  assert.equal(await page.locator('#loading button:visible, #loading-bar:visible, #modal[open]').count(), 0, name);
  assert.equal(await page.evaluate(() => document.querySelectorAll(':is(header, main)[inert]').length), 2);
  assert.deepEqual(asked.filter((u) => /app\.js|three|\.glb|\.mp3|standalone/.test(u)), [], name + ' downloads no game');
  assert.deepEqual(errors, []);
  if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/refused-${name}.png` });
  await context.close();
}
const devices = [
  {
    name: 'android', model: 'SM-S918B', locale: 'pt-BR', theme: 'dark', size: [390, 780],
    ua: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    text: 'Este jogo foi feito para computador. O seu celular Samsung SM-S918B não é apto para jogar.',
    why: 'Celulares e tablets não têm capacidade gráfica para mostrar a cidade. Para jogar, abra esta página em um computador.',
  },
  {
    name: 'iphone', locale: 'ja-JP', theme: 'light', size: [844, 390],
    ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
    text: 'このゲームはパソコン用です。お使いのiPhoneでは遊べません。',
    why: 'スマートフォンやタブレットの描画性能では、街を表示できません。遊ぶには、パソコンでこのページを開いてください。',
  },
  {
    name: 'ipad', locale: 'en-US', theme: 'light', size: [820, 1180],
    ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
    text: 'This game was made for computers. Your iPad cannot run it.',
    why: 'Phones and tablets do not have the graphics power to show the city. Open this page on a computer to play.',
  },
];
try {
  await Promise.all(devices.map(turnedAway));
  await Promise.all([firstVisit(), failure()]);
  await Promise.all([back(), noResidents(), slowResidents()]);
  console.log('PASS opening screen: first visit, return, keys, missing and slow residents, failure and retry, phones and tablets turned away');
} finally {
  await browser.close();
}
