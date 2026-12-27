// The keys of the menus of the page. None of them is a function key, which belong to the
// system on a Mac, and they work for somebody who runs with Shift held down too.
// HC_SHOTS=<dir> keeps pictures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.HC_URL ?? 'http://127.0.0.1:8914/game/hydratation-city/', snapTo = process.env.HC_SHOTS;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal'] });
const errors = [];
const modal = (title) => (page) => page.waitForFunction((title) => document.querySelector('#modal[open]')?.innerText.toLowerCase().includes(title), title);
const opens = {
  ',': modal('vida na cidade'),
  '.': modal('missões'),
  ';': modal('dupla com noa'),
  '/': (page) => page.waitForSelector('#modal[open] .tour-body'),
  '[': (page) => page.waitForSelector('#photo:not([hidden])'),
  ']': (page) => page.waitForFunction(() => document.querySelector('#replay:not([hidden])') || /replay/i.test(document.querySelector('#modal[open]')?.innerText)),
  '?': modal('ajuda'),
};
const shut = (page) => page.waitForFunction(() => !document.querySelector('dialog[open], #photo:not([hidden]), #replay:not([hidden])'));

async function open(lang) {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' })).newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((lang) => {
    localStorage.setItem('app_lang', lang);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ welcomed: true, sound: false, music: false, quality: 'low', characterSeen: true, tour: { met: true, small: true } }));
  }, lang);
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.waitForTimeout(800);
  await page.locator('#city').focus();
  return page;
}
try {
  const page = await open('pt');
  if (snapTo) await page.screenshot({ path: snapTo + '/keys.png' });
  for (const key of Object.keys(opens)) {
    await page.keyboard.press(key);
    await opens[key](page).catch(() => assert.fail('key ' + key));
    if (snapTo && key === ';') await page.screenshot({ path: snapTo + '/keys-noa.png' });
    await page.keyboard.press('Escape');
    await shut(page);
  }
  // Somebody who runs. With Shift, the key of the guide is the one of the help.
  for (const key of [',', '.', ';', '[', ']']) {
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    await page.waitForTimeout(150);
    await page.keyboard.press({ ',': 'Comma', '.': 'Period', ';': 'Semicolon', '[': 'BracketLeft', ']': 'BracketRight' }[key]);
    await opens[key](page).catch(() => assert.fail('Shift and ' + key));
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
    await page.keyboard.press('Escape');
    await shut(page);
  }
  // The function keys do nothing any more.
  for (let i = 1; i <= 12; i++) if (i !== 5 && i !== 11) await page.keyboard.press('F' + i);
  await page.waitForTimeout(400);
  await shut(page);
  // The same keys are in Actions, each one once, and nothing on the page names another.
  await page.keyboard.press('o');
  const rows = await page.locator('#action-options [data-shortcut]:visible').evaluateAll((all) => all.map((o) => o.dataset.shortcut));
  for (const key of [';', '/', '[', ']']) assert(rows.includes(key), 'Actions ' + key);
  assert.equal(rows.length, new Set(rows).size, rows.join(' '));
  if (snapTo) await page.screenshot({ path: snapTo + '/keys-actions.png' });
  const named = await page.evaluate(async () => {
    const { strings } = await import('./strings.js'), f = /(^|[^A-Za-z0-9#])F([1-9]|1[0-2])(?![0-9A-Za-z])/;
    return [
      ...Object.entries(strings).filter(([, all]) => [].concat(all).some((s) => f.test(s))).map(([key]) => key),
      ...[...document.querySelectorAll('[data-shortcut], [aria-keyshortcuts], kbd')].filter((o) => f.test((o.dataset.shortcut ?? '') + ' ' + (o.getAttribute('aria-keyshortcuts') ?? '') + (o.matches('kbd') ? ' ' + o.textContent : ''))).map((o) => o.id || o.outerHTML),
    ];
  });
  assert.deepEqual(named, []);
  assert.deepEqual(errors, []);
  console.log('PASS the seven keys, with Shift too, and no function key');
} finally {
  await browser.close();
}
