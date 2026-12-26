import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1.5 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.locator('#fps').filter({ hasText: 'FPS' }).waitFor();
  const inspected = await page.evaluate(async () => {
    const { buildings, height, street } = await import('./world.js');
    const { footing } = await import('./architecture.js');
    const { cityGround } = await import('./ground.js');
    const T = await import('three');
    const towers = buildings.filter((b) => b.style !== 'house');
    for (const b of towers) {
      const { sill, low, roof } = footing(b);
      if (low >= height(b.x - b.w / 2, b.z) || sill < height(b.x + b.w / 2, b.z) + 0.8 || roof <= sill)
        throw Error('Bad footing at ' + b.x + ',' + b.z);
    }
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera();
    const ground = cityGround(scene, null, null, [], () => null);
    function sample(x, z, quality) {
      camera.position.set(x, 1.65, z);
      ground.update(camera, quality, 0, 1, 0, false);
      let total = 0;
      for (const mesh of scene.children) {
        if (!mesh.isInstancedMesh) continue;
        total += mesh.count;
        const m = new T.Matrix4();
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, m);
          if (street(m.elements[12]) < 15 || street(m.elements[14]) < 15) throw Error('Grass on street');
        }
      }
      return total;
    }
    const dense = sample(-825, 85, 'ultra');
    if (!dense || scene.children.length > 25) throw Error('Incorrect grass tile budget');
    let disposed = 0;
    const initial = scene.children.length;
    for (const mesh of scene.children) mesh.addEventListener('dispose', () => disposed++);
    sample(-1160, 110, 'ultra');
    if (disposed !== initial || sample(-825, 85, 'ultra') !== dense) throw Error('Grass streaming failed');
    if (sample(-825, 85, 'balanced') >= dense || sample(-825, 85, 'low') || scene.children.length)
      throw Error('Incorrect grass LOD');
    return towers.length;
  });
  console.log('PASS foundations', inspected, 'and near-camera grass lifecycle');
  for (let level of ['ultra', 'balanced', 'low', 'high', 'auto']) {
    await page.click('#config');
    await page.selectOption('#quality', level);
    assert.equal(await page.locator('#hc-shadows').isChecked(), level !== 'low');
    assert.equal(await page.locator('#hc-bloom').isChecked(), !['low', 'balanced'].includes(level));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(3200);
    let details = await page.evaluate(() => [
      document.querySelector('#city').width,
      document.querySelector('#fps').textContent,
    ]);
    console.log(level, ...details);
    if (level === 'low') assert.equal(details[0], 960);
    if (level === 'ultra') assert.equal(details[0], 1920);
  }
  await page.click('#config');
  const overrides = {
    renderScale: '85', shadowPixels: '1024', reflectionPixels: '64',
    contactSamples: '6', bloomPower: '75', surfaceDetail: '0',
  };
  const panel = '#advanced-graphics';
  await page.click(panel + ' summary');
  for (const [key, value] of Object.entries(overrides)) await page.selectOption('#hc-' + key, value);
  await page.uncheck('#hc-bloom');
  assert(await page.isDisabled('#hc-bloomPower'));
  assert(await page.locator('#hc-reflections').isChecked());
  await page.uncheck('#hc-reflections');
  await page.reload();
  await page.locator('#fps').filter({ hasText: 'FPS' }).waitFor();
  await page.click('#config');
  assert.equal(await page.locator('#quality').inputValue(), 'auto');
  assert.equal(await page.locator('#hc-reflections').isChecked(), false);
  assert.equal(await page.locator('#hc-bloom').isChecked(), false);
  await page.click(panel + ' summary');
  for (const [key, value] of Object.entries(overrides))
    assert.equal(await page.inputValue('#hc-' + key), value);
  await page.click(panel + ' button');
  for (const key of Object.keys(overrides)) assert.equal(await page.inputValue('#hc-' + key), '');
  assert.equal(await page.isChecked('#hc-bloom'), false);
  assert.equal(await page.isChecked('#hc-reflections'), false);
  await page.selectOption('#hc-contactSamples', '20');
  await page.selectOption('#quality', 'high');
  assert.equal(await page.inputValue('#hc-contactSamples'), '');
  assert.equal(await page.isDisabled('#hc-bloomPower'), false);
  assert.deepEqual(errors, []);
  console.log('PASS presets and saved individual overrides');
} finally {
  await browser.close();
}
