// Shop fronts in the browser: the pictures behind the glass, walking in and out
// of one shop of each kind and the names in the three languages.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
page.setDefaultTimeout(15000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const hook = (file, change) =>
  page.route('**/' + file, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: change(await response.text()) });
  });
await hook('app.js', (body) => body + '\nwindow.game=()=>({w,p,cam,settings});');
await hook('view.js', (body) => {
  assert.equal(body.split('retail.finish(scene);').length, 2);
  return body.replace('retail.finish(scene);', 'retail.finish(scene);window.city={retail,gpu,scene};');
});
await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
await page.waitForSelector('#time:not(:empty)');
await page.waitForFunction(() => city.retail.glass.ready);

// Every shop, the lobby and the stockroom has something in each of its pictures.
const filled = await page.evaluate(() => {
  const { target } = city.retail.glass, wide = target.width / 4, tall = target.height / 9, share = [];
  const px = new Uint8Array(wide * tall * 4);
  for (let i = 0; i < 34; i++) {
    city.gpu.readRenderTargetPixels(target, (i % 4) * wide, Math.floor(i / 4) * tall, wide, tall, px);
    const parts = [0, 0];
    for (let j = 3; j < px.length; j += 4) parts[+(j / 4 >= px.length / 8)] += px[j] > 128;
    share.push(parts.map((n) => n / (px.length / 8)));
  }
  return share;
});
for (const [i, [back, near]] of filled.entries()) assert.ok(back > 0.05 && near > 0.02, `cell ${i}: ${back.toFixed(3)} ${near.toFixed(3)}`);

// Walk in through the door of one shop of each kind and out again.
const visits = await page.evaluate(async () => {
  const { bays } = await import('./addresses.js'), { kinds } = await import('./shops.js');
  return [...kinds, 'lobby', 'depot'].map((type) => bays.find((b) => b.address.type === type).address.id);
});
assert.equal(visits.length, 18);
await page.evaluate(() => Object.assign(game().w, { hour: 12, soloWeather: 'clear' }));
for (const id of visits) {
  await page.evaluate(async (id) => {
    const { addresses, visitPose } = await import('./addresses.js'), { p } = game();
    const pose = visitPose(addresses[id], -1);
    Object.assign(p, pose, { a: pose.a + Math.PI, v: 0 });
  }, id);
  await page.waitForTimeout(150);
  await page.keyboard.press('f');
  await page.waitForFunction((id) => game().p.floor === `I:${id}:0`, id);
  await page.waitForTimeout(150);
  await page.keyboard.press('f');
  await page.waitForFunction(() => game().p.floor === 'G');
}

// Inside, the building's own rooms are named in each language and shops keep their name.
const label = async (type) => {
  await page.evaluate(async (type) => {
    const { bays, visitPose } = await import('./addresses.js');
    Object.assign(game().p, visitPose(bays.find((b) => b.address.type === type).address, 0));
  }, type);
  await page.waitForTimeout(400);
  return page.evaluate(() => document.body.innerText);
};
for (const [lang, lobby, depot] of [['pt', 'Portaria', 'Depósito'], ['ja', 'マンション入口', '倉庫'], ['en', 'Residents’ entrance', 'Stockroom']]) {
  await page.selectOption('#lang-switcher', lang);
  const text = [await label('lobby'), await label('depot'), await label('ramen')];
  assert.ok(text[0].replaceAll("'", '’').includes(lobby), lang + ' ' + lobby);
  assert.ok(text[1].includes(depot), lang + ' ' + depot);
  assert.ok(/MENYA|TOKO/.test(text[2]), lang + ' ramen');
}

// Far away and in the Low preset the things on the pavement are left out.
const drawn = (quality, x) =>
  page.evaluate(async ([quality, x]) => {
    const { preset } = await import('./quality.js'), { height } = await import('./world.js'), { p, settings } = game();
    preset(settings, quality);
    Object.assign(p, { x, z: -14, y: height(x, -14), floor: 'G' });
    await new Promise((r) => setTimeout(r, 500));
    return city.retail.things.filter((o) => o.visible).length;
  }, [quality, x]);
const many = await drawn('ultra', -262), few = await drawn('low', -262), none = await drawn('ultra', 1500);
assert.ok(many > few && few > 0 && !none, [many, few, none].join());
assert.deepEqual(errors, []);
await browser.close();
console.log('shops-ui ok');
