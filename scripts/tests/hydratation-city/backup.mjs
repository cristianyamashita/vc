import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
let b = await chromium.launch({ channel: 'chrome' });
try {
  const base = process.env.VC_URL || 'http://127.0.0.1:8914';
  let p = await b.newPage();
  p.on('dialog', (d) => d.accept());
  await p.goto(base + '/game/hydratation-city/');
  await p.waitForSelector('#time:not(:empty)');
  await p.evaluate(async () => {
    await (await import('./identity.js')).exportKey('sample');
  });
  await p.goto(base + '/utils/backup.html');
  let [download] = await Promise.all([p.waitForEvent('download'), p.click('#btn-export')]);
  let data = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.ok(!('HydratationCityIdentityDB' in data.indexedDB));
  let orig = data.indexedDB.HydratationCityDB;
  assert.ok(orig.stores.saves.length === 1);
  const pub = () =>
    p.evaluate(async () => {
      let value = await (await import('../game/hydratation-city/identity.js')).exportKey('sample');
      return JSON.parse(value).pub;
    });
  let before = await pub();
  data.indexedDB = { HydratationCityDB: orig, HydratationCityIdentityDB: orig };
  for (let mode of ['merge', 'replace']) {
    await p
      .locator('#file-input')
      .setInputFiles({
        name: 'backup.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      });
    await p.click('#btn-import-' + mode);
    await p.waitForFunction(() => !document.querySelector('#btn-import-replace').disabled);
    assert.equal(await pub(), before);
  }
  console.log('PASS export, merge and replace preserved private identity');
} finally {
  await b.close();
}
