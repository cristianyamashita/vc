// The newspaper on the screen: the button, its dot, the sheet, the older editions, three
// languages and both themes. HC_SHOTS=<dir> keeps pictures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/', shots = process.env.HC_SHOTS;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', localStorage.getItem('app_lang') ?? 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      welcomed: true, sound: false, music: false, quality: 'low', characterSeen: true, tour: { met: true, small: true },
    }));
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p });' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 60000 });
  await page.waitForTimeout(600);
  const snap = (name) => shots && page.screenshot({ path: `${shots}/news-${name}.png` });
  const opened = () => page.waitForSelector('#modal[open] .news-paper');
  const closed = () => page.waitForFunction(() => !document.querySelector('dialog[open]'));
  const unread = () => page.locator('#newspaper.unread').count();
  const fits = () => page.evaluate(() => document.body.scrollHeight <= innerHeight && document.querySelector('.news-paper').scrollWidth <= document.querySelector('.news-paper').clientWidth);

  assert.equal(await unread(), 1);
  const clash = await page.evaluate(() => {
    const box = (q) => document.querySelector(q).getBoundingClientRect(), a = box('#newspaper');
    return ['#backpack', '#status', '#menu'].filter((q) => { const b = box(q); return b.width && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom; });
  });
  assert.deepEqual(clash, []);
  await snap('button');

  // Today's crimes join the news of the game and take the front page.
  await page.evaluate(async () => {
    const { p } = window.game(), { sentence } = await import('./billing.js');
    for (let i = 0; i < 3; i++) sentence(p, 'people');
    for (let i = 0; i < 4; i++) sentence(p, 'theft');
  });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('vc.hydratationCity.news.v1') ?? '{}').days);
  await page.locator('#city').focus();
  await page.keyboard.press('-');
  await opened();
  assert.match(await page.locator('.news-lead h2').innerText(), /^3 mortos em um só dia/);
  assert((await page.locator('.news-columns').innerText()).includes('4 veículos são roubados'));
  assert(await fits());
  assert(await page.evaluate(() => document.querySelector('#modal').scrollHeight > document.querySelector('#modal').clientHeight), 'the sheet scrolls');
  await snap('pt');
  await page.keyboard.press('-');
  await closed();
  assert.equal(await unread(), 0);

  // The older ones, with the arrows, the list and the button at the end.
  await page.click('#newspaper');
  await opened();
  const date = () => page.locator('.news-line span').nth(1).innerText(), first = await date();
  assert(await page.locator('#newsNewer').isDisabled());
  await page.keyboard.press('ArrowLeft');
  const second = await date();
  assert.notEqual(second, first);
  await page.keyboard.press('ArrowRight');
  assert.equal(await date(), first);
  await page.locator('.news-end button').click();
  assert.equal(await date(), second);
  assert.equal(await page.evaluate(() => document.querySelector('#modal').scrollTop), 0);
  const last = (await page.locator('#news-date option').count()) - 1;
  await page.selectOption('#news-date', String(last));
  assert(await page.locator('#newsOlder').isDisabled());
  await snap('oldest');
  await page.keyboard.press('Escape');
  await closed();

  for (const [lang, name] of [['en', 'The Hydratation Gazette'], ['ja', 'ハイドラテーション新報']]) {
    await page.selectOption('#lang-switcher', lang);
    await page.click('#theme-switcher');
    await page.click('#newspaper');
    await opened();
    assert.equal(await page.locator('.news-name').innerText(), name);
    assert(!/[{}]|undefined/.test(await page.locator('.news-paper').innerText()));
    assert(await fits());
    await snap(lang);
    await page.evaluate(() => (document.querySelector('#modal').scrollTop = 420));
    await snap(lang + '-below');
    await page.keyboard.press('Escape');
    await closed();
  }
  // What was written stays after a reload.
  await page.reload();
  await page.waitForSelector('#time:not(:empty)', { timeout: 60000 });
  await page.click('#newspaper');
  await opened();
  assert.match(await page.locator('.news-lead h2').innerText(), /3/);
  assert.deepEqual(errors, []);
  console.log('PASS newspaper on the screen');
} finally {
  await browser.close();
}
