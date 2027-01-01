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
await page.evaluate(async () => {
  const { height } = await import('./world.js');
  Object.assign(game().p, { x: -262, z: -14, y: height(-262, -14), floor: 'G' });
});
await page.waitForFunction(() => city.retail.glass.ready);

// Only the shops that one can see from here were photographed, each with its own room.
const near = await page.evaluate(() => {
  const { target, bays, slots } = city.retail.glass, wide = target.width / 4, tall = target.height / 8, { p } = game();
  const px = new Uint8Array(wide * tall * 4), list = [];
  for (const [i, o] of slots.entries()) if (o) {
    city.gpu.readRenderTargetPixels(target, (i % 4) * wide, Math.floor(i / 4) * tall, wide, tall, px);
    const parts = [0, 0];
    for (let j = 3; j < px.length; j += 4) parts[+(j / 4 >= px.length / 8)] += px[j] > 128;
    list.push({ cell: o.cell, far: Math.hypot(o.bay.x - p.x, o.bay.z - p.z), parts: parts.map((n) => n / (px.length / 8)) });
  }
  return { list, all: bays.length };
});
assert.ok(near.list.length > 4 && near.list.length <= 32 && near.all > 200, [near.list.length, near.all].join());
for (const { cell, far, parts: [low, high] } of near.list) assert.ok(low > 0.05 && high > 0.02 && far < 135, `cell ${cell} at ${far}: ${low.toFixed(3)} ${high.toFixed(3)}`);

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
const label = async (type, words) => {
  await page.evaluate(async (type) => {
    const { bays, visitPose } = await import('./addresses.js');
    Object.assign(game().p, visitPose(bays.find((b) => b.address.type === type).address, 0));
  }, type);
  // The room is built on the way in, which takes a slow computer a moment.
  await page.waitForFunction((words) => new RegExp(words).test(document.body.innerText.replaceAll("'", '’')), words, { timeout: 8000 });
};
for (const [lang, lobby, depot] of [['pt', 'Portaria', 'Depósito'], ['ja', 'マンション入口', '倉庫'], ['en', 'Residents’ entrance', 'Stockroom']]) {
  await page.selectOption('#lang-switcher', lang);
  await label('lobby', lobby);
  await label('depot', depot);
  await label('ramen', 'MENYA|TOKO');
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

// Through the window of a shop one sees the street, from one picture of it, and the
// other sides are not photographed.
const pictures = await page.evaluate(async () => {
  const { bays, visitPose } = await import('./addresses.js');
  Object.assign(game().p, visitPose(bays.find((b) => b.address.type === 'laundry').address, 0));
  await new Promise((r) => setTimeout(r, 700));
  const sky = city.scene.children.find((o) => o.material?.uniforms?.ahead);
  return { shown: sky.visible, ...Object.fromEntries(['ahead', 'behind', 'lhs', 'rhs'].map((k) => [k, !!sky.material.uniforms[k].value])) };
});
assert.deepEqual(pictures, { shown: true, ahead: true, behind: false, lhs: false, rhs: false });
assert.deepEqual(errors, []);
await browser.close();
console.log('shops-ui ok');
