// Serve page/ at VC_URL. Test real map controls with two views at the same XZ.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      const create = Tokyo.life;
      Tokyo.life = (...args) => (window.life = create(...args));
    }),
  );
  const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
  const pose = () =>
    page.evaluate(() => {
      const { x, z, view, pitch, upper } = life.player;
      return {
        x,
        z,
        view,
        pitch,
        upper,
        first: document.querySelector('#camera').getAttribute('aria-pressed'),
      };
    });
  const labels = () => page.locator('#saved-places span').allTextContents();
  const enter = async (name) => {
    await page.fill('#place-name', name);
    await page.press('#place-name', 'Enter');
    assert(await page.isVisible('#atlas'));
  };
  await page.goto(base + '/game/tokyo-stroll/index.html#view=-697.05,263.77,2.1,0.23,1,1');
  await ready();
  const upper = await pose();
  assert.equal(upper.upper, true);
  await page.click('#locator');
  await page.fill('#place-name', '  ');
  assert(await page.isDisabled('#save-place button'));
  await page.fill('#place-name', '');
  await page.type('#place-name', 'Minha ponte');
  await page.press('#place-name', 'Enter');
  assert.deepEqual(await labels(), ['Minha ponte']);
  await enter('  minha ponte ');
  assert(await page.isVisible('#place-status'));
  assert.deepEqual(await labels(), ['Minha ponte']);
  await page.keyboard.press('Escape');
  await page.evaluate(() => (location.hash = 'view=-697.05,263.77,-0.71,-0.12,0,0'));
  await page.waitForFunction(() => !life.player.upper);
  const lower = await pose();
  assert.equal(lower.first, 'false');
  await page.keyboard.press('m');
  const name = '橋の下 <b>Rua</b>';
  await enter(name);
  assert.deepEqual(await labels(), [name, 'Minha ponte']);
  await page.click('#directory');
  assert(await page.isHidden('#save-place'));
  await page.click('#destinations');
  await page.locator('#places button').first().click();
  await ready();
  await page.reload();
  await ready();
  await page.click('#map');
  assert.deepEqual(await labels(), [name, 'Minha ponte']);
  await page.check('#trace');
  await page.locator('#saved-places').getByText('Minha ponte', { exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#goal span').textContent === 'Minha ponte');
  assert.notDeepEqual(await pose(), upper);
  await page.click('#map');
  await page.locator('#saved-places').getByText('Minha ponte', { exact: true }).click();
  await ready();
  assert.deepEqual(await pose(), upper);
  await page.click('#map');
  // Two bookmarks share the same ground coordinates. Pick the lower view
  // via its gold marker and verify that its name is treated as plain text.
  const box = await page.locator('#plan').boundingBox();
  const x = box.x + (box.width * (lower.x + 1670)) / 3200;
  const y = box.y + (box.height * (lower.z + 1465)) / 3200;
  const offset = (box.width * 65) / 1080;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    await page.mouse.move(x + offset * Math.sin(a), y - offset * Math.cos(a));
    if (await page.isVisible('#bookmark-tip') && (await page.textContent('#bookmark-tip')) === name) break;
  }
  assert(await page.isVisible('#bookmark-tip'));
  assert.equal(await page.textContent('#bookmark-tip'), name);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForSelector('#atlas', { state: 'hidden' });
  assert.deepEqual(await pose(), lower);
  await page.selectOption('#lang-switcher', 'ja');
  await page.setViewportSize({ width: 375, height: 760 });
  await page.click('#map');
  assert.equal(await page.getAttribute('#place-name', 'placeholder'), '場所の名前');
  assert(
    await page.evaluate(
      () => document.querySelector('#atlas').scrollWidth <= document.querySelector('#atlas').clientWidth,
    ),
  );
  const remove = page.locator('#saved-places div button:last-child').first();
  page.once('dialog', (d) => d.dismiss());
  await remove.click();
  assert.equal((await labels()).length, 2);
  page.once('dialog', (d) => d.accept());
  await remove.click();
  assert.deepEqual(await labels(), ['Minha ponte']);
  await page.click('#rank');
  await ready();
  await page.keyboard.press('f');
  await page.waitForFunction(() => !!life.player.car);
  await page.click('#map');
  assert(await page.isHidden('#save-place'));
  assert.deepEqual(await labels(), ['Minha ponte']);
  await page.locator('#saved-places').getByText('Minha ponte', { exact: true }).click();
  assert.deepEqual(await pose(), upper);
  assert(await page.evaluate(() => !life.player.car));
  assert.deepEqual(errors, []);
  console.log(
    'PASS saved views, bridge levels, camera, reload, directions, names, removal, mobile and vehicle mode.',
  );
} finally {
  await browser.close();
}
