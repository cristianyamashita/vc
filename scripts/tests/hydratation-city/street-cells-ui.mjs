// What stands on the pavement is drawn block by block around the player. Every
// block has to hold its own trees, lamps and railings, also after driving away
// and coming back, or cars hit things that nobody sees.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p });' });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch();
    const body = await response.text(), hook = 'const cells = new Map();';
    assert.equal(body.split(hook).length, 2);
    await route.fulfill({ response, body: body.replace(hook, 'const cells = (window.blocks = new Map());') });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'low', sound: false }));
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.locator('#backpack').filter({ hasText: 'Mochila' }).waitFor({ timeout: 40000 });
  await page.evaluate(async () => {
    const { height } = await import('./world.js'), { blockProps } = await import('./roadside.js');
    window.stand = (x, z) => Object.assign(game().p, { x, z, y: height(x, z), a: -Math.PI / 2, floor: 'G', v: 0 });
    // Things of a block without a piece drawn at their place, in the group of that block.
    window.unseen = () => {
      const missing = [];
      let checked = 0;
      for (const { u, v, obj } of blocks.values()) {
        if (Math.abs(u) > 16 || Math.abs(v) > 16) continue;
        const at = [];
        for (const { isInstancedMesh, count, instanceMatrix } of obj.children)
          for (let i = 0; isInstancedMesh && i < count; i++) at.push([instanceMatrix.array[i * 16 + 12], instanceMatrix.array[i * 16 + 14]]);
        for (const o of blockProps(u, v)) {
          checked++;
          if (!obj.parent || !at.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < 3)) missing.push(o.id ?? o.kind);
        }
      }
      return { checked, missing };
    };
  });
  for (const [i, [x, z]] of [[-197, -330], [-197, -720], [803, 500], [-197, -330]].entries()) {
    await page.evaluate(([x, z]) => stand(x, z), [x, z]);
    await page.waitForFunction(([u, v]) => blocks.has(u + ',' + v), [Math.floor(x / 100), Math.floor(z / 100)]);
    await page.waitForTimeout(900);
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/street-cells-' + i + '.png' });
    const { checked, missing } = await page.evaluate(() => unseen());
    assert(checked > 300, 'the blocks around ' + [x, z] + ' have things on the pavement');
    assert.deepEqual(missing, [], 'not drawn around ' + [x, z]);
  }
  assert.deepEqual(errors, []);
  console.log('Street cells: every tree, lamp and railing is drawn in its own block.');
} finally {
  await browser.close();
}
