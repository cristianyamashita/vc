// The first visit: language, character and whether a guide comes along, with the
// mouse, a finger and only the keyboard. Nobody else sees the questions.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: 'chrome' });
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const pref = 'vc.hydratationCity.prefs.v1';
const asks = { pt: 'Com qual personagem você quer jogar?', en: 'Who do you want to play as?', ja: 'どちらのキャラクターで遊びますか？' };
async function visit(options, prepare) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 960, height: 640 }, ...options });
  if (prepare) await context.addInitScript(prepare);
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(25000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route('**/hydratation-city/app.js', async (r) => {
    const x = await r.fetch();
    r.fulfill({ response: x, body: (await x.text()) + '\nwindow.game = () => ({ w, p, cam, settings });' });
  });
  const open = async () => {
    await page.goto(url);
    await page.waitForFunction(() => window.game && document.querySelector('#time').textContent);
  };
  await open();
  const look = () => page.evaluate(() => ({
    open: document.querySelector('#modal').open, me: game().p.hair.me, style: game().p.hair.style, lang: localStorage.app_lang,
    welcomed: game().settings.welcomed, tutor: !document.querySelector('#tutor').hidden, task: game().settings.tour.task,
  }));
  const fits = () => page.evaluate(() => {
    const box = document.querySelector('#modal').getBoundingClientRect();
    const inner = [...document.querySelectorAll('#content button, #content canvas')].every((e) => {
      const r = e.getBoundingClientRect();
      return r.left >= box.left && r.right <= box.right + 0.5 && r.bottom <= innerHeight + 0.5;
    });
    return inner && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight && document.documentElement.scrollHeight <= innerHeight;
  });
  return { context, page, errors, open, look, fits };
}

async function mouse(lang, body, help, options) {
  const { context, page, errors, open, look, fits } = await visit(options);
  await page.waitForSelector('.welcome-languages');
  assert.deepEqual(await page.locator('.welcome-languages strong').allTextContents(), ['日本語', 'Português', 'English']);
  assert.ok(await fits(), 'languages fit');
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#tutor')).visibility), 'hidden');
  await page.click(`[data-lang=${lang}]`);
  assert.equal(await page.textContent('#title'), asks[lang]);
  assert.ok(await fits(), 'characters fit');
  // Both portraits are drawn, and they are different people.
  await page.waitForFunction(() => {
    const [a, b] = [...document.querySelectorAll('.welcome-characters canvas')].map((c) => {
      const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
      let sum = 0, n = 0;
      for (let i = 0; i < data.length; i += 4000) if (data[i + 3]) (sum += data[i] * (i % 7919)), n++;
      return n > 100 && sum;
    });
    return a && b && a !== b;
  });
  await page.click(`[data-body=${body}]`);
  assert.equal(await page.getAttribute(`[data-body=${body}]`, 'aria-pressed'), 'true');
  await page.click('#welcome-next');
  await page.waitForSelector('#welcome-yes');
  assert.equal(await page.evaluate(() => game().cam.tutor.who), body === 'f' ? 'leo' : 'noa');
  assert.ok(await fits(), 'guide fits');
  // It says where to ask later, and nobody comes along before the answer.
  const later = { pt: 'Guia do jogo', en: 'Game guide', ja: 'ゲームガイド' }[lang];
  assert.ok((await page.locator('.welcome-guide .welcome-note').innerText()).includes(later));
  assert.ok(await page.locator('.welcome-guide .welcome-note').isVisible());
  assert.equal(await page.evaluate(() => game().cam.tutor.way), 'away');
  await page.click(help ? '#welcome-yes' : '#welcome-no');
  await page.waitForFunction((b) => game().p.hair.me?.[0] === b && !document.querySelector('#modal').open, body);
  await page.waitForFunction((help) => (game().cam.tutor.way === 'foot') === help && !document.querySelector('#tutor').hidden, help);
  const now = await look();
  assert.deepEqual([now.lang, now.welcomed, now.tutor, now.task], [lang, true, true, help ? 'walk' : null]);
  if (!help) {
    await page.locator('#notice').filter({ hasText: later }).waitFor();
    await page.click('#tutor-menu');
    await page.click('#duoGuide');
    await page.waitForSelector('.tour-list');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => game().cam.tutor.way === 'foot' && !document.querySelector('#tutor').hidden);
  }
  assert.equal(now.style, body === 'm' ? 'crop' : 'wavy');
  // Not again, and the answers stay.
  await page.waitForTimeout(300);
  await open();
  await page.waitForTimeout(500);
  const again = await look();
  assert.deepEqual([again.open, again.me, again.lang], [false, now.me, lang]);
  assert.deepEqual(errors, []);
  await context.close();
  console.log('PASS', lang, body, help ? 'with a guide' : 'alone, then asks', JSON.stringify(options?.viewport || {}));
}

async function keyboard() {
  const { context, page, errors, open, look } = await visit({ locale: 'ja-JP' });
  await page.waitForSelector('.welcome-languages');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.lang), 'ja', 'the language of the browser first');
  // Leaving in the middle asks again.
  await open();
  await page.keyboard.press('2');
  assert.equal(await page.textContent('#title'), asks.pt);
  await page.keyboard.press('0');
  await page.keyboard.press('3');
  assert.equal(await page.textContent('#title'), asks.en);
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#welcome-yes');
  await page.keyboard.press('n');
  await page.waitForFunction(() => game().p.hair.me === 'f2000' && game().settings.tour.hidden && !document.querySelector('#modal').open);
  assert.equal((await look()).lang, 'en');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('PASS keyboard');
}

async function details() {
  const { context, page, errors, look } = await visit({ locale: 'pt-BR' });
  await page.waitForSelector('.welcome-languages');
  await page.click('[data-lang=pt]');
  await page.click('[data-body=f]');
  await page.click('#welcome-custom');
  await page.waitForSelector('.character-editor');
  // Closing the editor keeps who was chosen.
  await page.keyboard.press('Escape');
  await page.waitForSelector('#welcome-yes');
  assert.equal(await page.evaluate(() => game().p.hair.me), 'f2000');
  // Leaving the last question means no guide.
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => game().settings.tour.hidden && !document.querySelector('#modal').open);
  assert.equal((await look()).welcomed, true);
  await context.close();
  // Esc keeps the usual character, and the editor stays on offer.
  const other = await visit({ locale: 'pt-BR' });
  await other.page.waitForSelector('.welcome-languages');
  await other.page.keyboard.press('Escape');
  await other.page.waitForFunction(() => !document.querySelector('#modal').open && game().settings.welcomed && !document.querySelector('#create').hidden);
  assert.deepEqual([(await other.look()).me, (await other.look()).welcomed], [undefined, true]);
  assert.deepEqual([...errors, ...other.errors], []);
  await other.context.close();
  // Somebody who already played keeps the language and the character.
  const known = await visit({}, () => localStorage.setItem('vc.hydratationCity.prefs.v1', localStorage['vc.hydratationCity.prefs.v1'] || '{"sound":false}'));
  await known.page.waitForTimeout(500);
  assert.deepEqual([(await known.look()).open, (await known.look()).welcomed], [false, undefined]);
  await known.context.close();
  console.log('PASS editor, Esc and returning players', pref);
}
try {
  await Promise.all([
    mouse('pt', 'f', true).then(() => mouse('ja', 'm', false, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })),
    mouse('en', 'f', false, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }).then(keyboard),
    details(),
  ]);
} finally {
  await browser.close();
}
