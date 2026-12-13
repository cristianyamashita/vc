// Serve page/ at VC_URL, then run node scripts/tests/typing_speed.mjs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const page = await browser.newPage({
  viewport: { width: 960, height: 640 }, locale: 'en',
  permissions: ['clipboard-read', 'clipboard-write']
});
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const mode = name => page.click('button[data-mode="' + name + '"]');
const metrics = () => page.locator('.metrics dd').allTextContents();
const counts = () => page.locator('.row .stats span:first-child').allTextContents();
const typeAt = async (ms, key) => {
  await page.evaluate(time => { window.testTime = time; }, ms);
  await page.keyboard.press(key);
};

try {
  await page.addInitScript(() => {
    window.testTime = 0;
    performance.now = () => window.testTime;
  });
  await page.goto(base + '/utils/typing-speed/index.html');
  await page.focus('textarea');
  await typeAt(0, 'a');
  await typeAt(1000, 'Space');
  await typeAt(2000, 'b');
  await typeAt(2500, 'Backspace');
  assert.deepEqual(await metrics(), ['60', '1.00', '3', '00:02.0']);
  await typeAt(3000, 'Enter');
  await typeAt(4000, 'c');
  await typeAt(4500, 'd');
  assert.deepEqual(await counts(), ['3', '2']);
  assert.deepEqual(await metrics(), ['120', '2.00', '2', '00:00.5']);
  await page.evaluate(() => navigator.clipboard.writeText('several words\n\nmore text'));
  await typeAt(5000, 'ControlOrMeta+v');
  assert.deepEqual(await counts(), ['3', '3', '0', '0']);
  await mode('total');
  assert.deepEqual(await metrics(), ['60', '1.00', '6', '00:05.0']);
  await mode('recent');
  assert.equal(await page.inputValue('#limit'), '10');
  assert.deepEqual(await metrics(), ['60', '1.00', '6', '00:05.0']);
  await page.focus('textarea');
  for (let i = 1; i <= 10; i++) await typeAt(5000 + i * 250, 'x');
  assert.deepEqual(await metrics(), ['240', '4.00', '10', '00:02.3']);
  await page.fill('#limit', '3');
  assert.deepEqual(await metrics(), ['240', '4.00', '3', '00:00.5']);
  await page.focus('textarea');
  await typeAt(9250, 'e');
  assert.deepEqual(await metrics(), ['60', '1.00', '3', '00:02.0']);

  await mode('line');
  await page.click('#clear');
  await page.keyboard.type('abcd');
  await page.locator('textarea').evaluate(el => el.setSelectionRange(2, 2));
  await typeAt(10000, 'Enter');
  assert.deepEqual(await counts(), ['2', '2']);
  await typeAt(11000, 'Backspace');
  assert.deepEqual(await counts(), ['4']);
  await typeAt(12000, '?');
  assert.equal(await page.locator('dialog').isVisible(), false);
  assert.deepEqual(await counts(), ['5']);

  // Only the committed Japanese characters are counted, never the candidates.
  const session = await page.context().newCDPSession(page);
  for (const text of ['n', 'に', 'にほ', '日本']) {
    await session.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
  }
  await session.send('Input.insertText', { text: '日本' });
  assert.deepEqual(await counts(), ['7']);

  await page.click('#clear');
  await page.evaluate(() => navigator.clipboard.writeText(('long line '.repeat(25) + '\n').repeat(20) + 'last'));
  await typeAt(13000, 'ControlOrMeta+v');
  assert.equal((await counts()).length, 21);
  for (const width of [960, 390]) {
    await page.setViewportSize({ width, height: 640 });
    await page.locator('textarea').evaluate(el => { el.scrollTop = el.scrollHeight; });
    await page.waitForFunction(() => {
      const t = document.querySelector('textarea');
      const row = document.querySelector('.row:last-child');
      return Math.abs(row.getBoundingClientRect().bottom - t.getBoundingClientRect().bottom + 10) < 1;
    });
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight));
  }
  await page.uncheck('#wrap');
  assert.ok(await page.locator('textarea').evaluate(el => el.scrollWidth > el.clientWidth));
  assert.equal((await counts()).length, 21);
  await mode('recent');
  await page.selectOption('#lang-switcher', 'pt');
  await page.click('#theme-switcher');
  await page.keyboard.press('?');
  assert.equal(await page.locator('dialog').isVisible(), true);
  await page.keyboard.press('Escape');
  await page.reload();
  assert.equal(await page.title(), 'Ritmo de digitação');
  assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
  assert.equal(await page.getAttribute('#editor', 'data-mode'), 'recent');
  assert.equal(await page.getAttribute('textarea', 'wrap'), 'off');
  assert.equal(await page.inputValue('#limit'), '3');
  assert.equal(await page.inputValue('textarea'), '');
  assert.deepEqual(await metrics(), ['0', '0,00', '0', '00:00,0']);
  await page.selectOption('#lang-switcher', 'ja');
  assert.equal(await page.title(), 'タイピング速度');
  assert.deepEqual(errors, []);

  await page.setViewportSize({ width: 960, height: 640 });
  await page.goto(base + '/utils/backup.html');
  const download = page.waitForEvent('download');
  await page.click('#btn-export');
  const data = await readFile(await (await download).path());
  const prefs = JSON.parse(data).localStorage['vc.typingSpeed.v1'];
  assert.deepEqual(JSON.parse(prefs), { mode: 'recent', limit: 3, wrap: false });
  for (const restore of ['merge', 'replace']) {
    await page.evaluate(() => localStorage.clear());
    await page.setInputFiles('#file-input', { name: 'backup.json', mimeType: 'application/json', buffer: data });
    if (restore === 'replace') page.once('dialog', dialog => dialog.accept());
    await page.click('#btn-import-' + restore);
    await page.waitForFunction(() => !document.querySelector('#btn-import-merge').disabled);
    assert.equal(await page.evaluate(() => localStorage.getItem('vc.typingSpeed.v1')), prefs);
  }
  assert.deepEqual(errors, []);
  console.log('PASS typing rates, paste, edits, IME, line alignment, preferences, translations and backup');
} finally {
  await browser.close();
}
