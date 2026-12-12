// Serve page/ at VC_POSTCARDS_URL. Use Playwright with Chrome in an isolated profile.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_POSTCARDS_URL || 'http://127.0.0.1:8873';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR', hasTouch: true });
page.setDefaultTimeout(5000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error' && /webgl|shader|texture/i.test(m.text())) errors.push(m.text());
});
const click = (s) => page.click(s);
const ready = () => page.waitForSelector('#start:enabled');
const checkBounds = async () => {
  assert(
    await page.evaluate(() => {
      const within = (el) => {
        const r = el.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
      };
      return (
        [...document.querySelectorAll('header,header button, .dock, #photos')].every(within) &&
        document.body.scrollHeight === innerHeight &&
        document.body.scrollWidth === innerWidth
      );
    }),
  );
};
// Map each piece's current center and its correct center through the table's perspective.
const points = (id, x = 0, y = 0) =>
  page.evaluate(
    ([id, dx, dy]) => {
      const b = puzzle.studio.renderer.domElement.getBoundingClientRect();
      const g = puzzle.groups.find((g) => g.ids.includes(id));
      const project = (p) => {
        const stage = puzzle.studio;
        const point = new THREE.Vector3(p.x, stage.base + stage.thickness, p.y).project(stage.camera);
        return [b.x + (b.width * (point.x + 1)) / 2, b.y + (b.height * (1 - point.y)) / 2];
      };
      return [
        project(puzzle.center(g, id)),
        project({ x: puzzle.pieces[id].x + dx, y: puzzle.pieces[id].y + dy }),
      ];
    },
    [id, x, y],
  );
async function drag(id, x, y) {
  const [start, end] = await points(id, x, y);
  await page.mouse.move(...start);
  await page.mouse.down();
  await page.mouse.move(...end, { steps: 4 });
  await page.mouse.up();
}
const count = () => page.textContent('#count');
try {
  await page.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
  const card = page.locator('#games article[data-card-id="postcards"]');
  assert.equal(await card.locator('.row').getAttribute('data-seq'), '#143');
  const url = base + '/' + (await card.locator('a.link').getAttribute('href'));
  await page.goto(url);
  await ready();
  await page.waitForFunction(() => puzzle.studio?.renderer.info.render.triangles > 10000);
  assert(
    await page.evaluate(() =>
      puzzle.studio.meshes.every((m) => {
        m.geometry.computeBoundingBox();
        return m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y > 0.025;
      }),
    ),
  );
  const orbit = async (dx, dy) => {
    await page.mouse.move(480, 300);
    await page.mouse.down();
    await page.mouse.move(480 + dx, 300 + dy, { steps: 8 });
    await page.mouse.up();
  };
  await orbit(105, -78);
  assert(await page.evaluate(() => Math.abs(puzzle.view.yaw) > 0.3 && puzzle.view.pitch > 1));
  await page.mouse.wheel(0, -125);
  await page.waitForFunction(() => puzzle.view.zoom > 1);
  await click('#recenter');
  assert(await page.evaluate(() => puzzle.view.yaw === 0 && puzzle.view.zoom === 1));
  assert.equal(await page.textContent('#start span'), 'Jogar');
  await checkBounds();
  await page.keyboard.press('?');
  assert(await page.isVisible('#manual'));
  await page.keyboard.press('Escape');
  await click('#album');
  assert.equal(await page.locator('#grid button').count(), 6);
  await click('#grid button:nth-child(2)');
  await ready();
  assert.equal(await page.textContent('#destination'), 'Rio de Janeiro');
  await page.selectOption('#size', '12');
  await ready();
  await drag(4);
  assert.equal(await page.evaluate(() => puzzle.locked.length), 10);
  await click('#start');
  await checkBounds();
  await drag(0, 1, 1);
  await drag(1, 1, 1);
  assert.equal(await page.evaluate(() => puzzle.groups.filter((g) => g.ids.length === 2).length), 1);
  await click('#shuffle');
  await page.reload();
  await ready();
  assert.equal(await page.textContent('#start span'), 'Continuar');
  await click('#start');
  await drag(0);
  assert.equal(await count(), '2 / 12');
  await click('#tilt');
  await orbit(110, -65);
  assert(await page.evaluate(() => Math.abs(puzzle.view.yaw) > 0.3));
  await drag(2);
  assert.equal(await count(), '3 / 12');
  await click('#edges');
  await click('#guide');
  await click('#plus');
  assert(await page.evaluate(() => puzzle.view.zoom > 1 && !puzzle.guide && puzzle.edges));
  await click('#fit');
  await click('#pause');
  assert(await page.isVisible('#paused'));
  await page.keyboard.press('Space');
  await click('#view');
  assert(await page.isVisible('#reference'));
  await page.keyboard.press('Escape');
  for (let n = 0; n < 9; n++) await click('#hint');
  assert(await page.isVisible('#success'));
  await click('#again');
  assert.equal(await count(), '0 / 12');
  await click('#hint');
  await click('#restart');
  await click('#yes');
  assert.equal(await count(), '0 / 12');
  await click('#back');
  await ready();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.selectOption('#lang-switcher', 'ja');
  await click('#theme-switcher');
  await page.selectOption('#level', 'expert');
  await ready();
  await checkBounds();
  assert.equal(await page.textContent('#start span'), 'スタート');
  await click('#start');
  await checkBounds();
  const angle = () => page.evaluate(() => puzzle.groups.find((g) => g.ids.includes(0)).angle);
  const initial = await angle();
  const [point] = await points(0);
  await page.touchscreen.tap(...point);
  assert.notEqual(await angle(), initial);
  for (let i = 0; i < 3 && (await angle()); i++) await click('#rotate');
  assert.equal(await angle(), 0);
  await drag(0);
  assert.equal(await count(), '1 / 12');
  await click('#back');
  await ready();
  await page.setInputFiles(
    '#file',
    fileURLToPath(new URL('../../page/game/postcards/art/lisbon.webp', import.meta.url)),
  );
  await page.waitForFunction(() => document.querySelector('#destination').textContent === '自分の写真');
  await ready();
  await click('#start');
  await click('#hint');
  await click('#back');
  await ready();
  await page.goto(base + '/utils/backup.html', { waitUntil: 'domcontentloaded' });
  const [download] = await Promise.all([page.waitForEvent('download'), click('#btn-export')]);
  const path = await download.path();
  const data = JSON.parse(await readFile(path, 'utf8'));
  assert(data.localStorage['vc.postcards.v1']);
  assert.equal(data.indexedDB.PostcardsDB.stores.photos.length, 1);
  // Restore into a fresh browser context, independent of the data used to export.
  const fresh = await browser.newPage();
  fresh.setDefaultTimeout(5000);
  await fresh.goto(base + '/utils/backup.html', { waitUntil: 'domcontentloaded' });
  await fresh.setInputFiles('#file-input', {
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: await readFile(path),
  });
  await fresh.click('#btn-import-merge');
  await fresh.waitForSelector('#btn-import-merge', { state: 'hidden' });
  await fresh.goto(url);
  await fresh.waitForSelector('#start:enabled');
  assert.equal(await fresh.textContent('#destination'), '自分の写真');
  await fresh.click('#start');
  assert.equal(await fresh.textContent('#count'), '1 / 12');
  await page.goto(new URL('../../page/game/postcards/index.html', import.meta.url).href);
  await ready();
  await page.waitForFunction(() => puzzle.studio?.renderer.info.render.triangles > 10000);
  assert(await page.evaluate(() => puzzle.image.src.startsWith('data:image/webp')));
  await checkBounds();
  assert.deepEqual(errors, []);
  console.log(
    'Postcards passed: gallery, perspective, groups, progress, tools, replay, mobile, photo backup and restore.',
  );
} finally {
  await browser.close();
}
