// Rooms behind the windows, worn streets and iron covers, in every preset.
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
async function hook(file, ...changes) {
  await page.route('**/' + file, async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    for (const [from, to] of changes) {
      assert.equal(body.split(from).length, 2, file + ': ' + from);
      body = body.replace(from, to);
    }
    await route.fulfill({ response, body });
  });
}
await page.route('**/app.js', async (route) => {
  const response = await route.fetch();
  await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,settings});' });
});
await hook('photo.js', ['  const speed = [0, 0, 0]', '  window.eye = eye;\n  const speed = [0, 0, 0]']);
await hook('streets.js', ['    rect(iron, 0,', '    (window.covers ??= []).push({ kind, x, z });\n    rect(iron, 0,']);
await hook('architecture.js', [
  'return facade(map, mask, finish, {',
  '(window.fronts ??= []).push({ mask: mask.image, lamps, span });\n    return facade(map, mask, finish, {',
]);
await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
await page.waitForSelector('#time:not(:empty)');

// A room far away, drawn in the mask, has the light of the same room nearby.
const lights = await page.evaluate(() =>
  window.fronts.map(({ mask, lamps, span }) => {
    const c = mask.getContext('2d');
    let agree = 0, on = 0;
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 4; k++) {
        // The brightest point of the bay, away from bars and furniture
        let far = 0;
        const { data } = c.getImageData(k * 128 + 24, row * 128 + 34, 80, 26);
        for (let i = 0; i < data.length; i += 4) far = Math.max(far, data[i]);
        const near = lamps[((3 - row) * 4 + k) * 4];
        agree += far > 60 === near > 0;
        on += near > 0;
        if (span === 2 && k % 2 && near !== lamps[((3 - row) * 4 + k - 1) * 4]) agree = -99;
      }
    return { agree, on };
  }),
);
assert.equal(lights.length, 13);
for (const { agree, on } of lights) assert.ok(agree === 16 && on > 0 && on < 16, JSON.stringify(lights));

// Covers stay on their own surface and away from crossings and stop lines.
const { covers, nodes, wrong } = await page.evaluate(async () => {
  const { streets } = await import('./world.js'), { roadWidth } = await import('./districts.js');
  const count = {}, nodes = streets.flat(), wrong = [];
  for (const { kind, x, z } of window.covers) {
    count[kind] = (count[kind] || 0) + 1;
    const fits = streets.some(([a, b]) => {
      const east = a.z === b.z, u = east ? x : z, v = Math.abs(east ? z - a.z : x - a.x);
      const [start, end] = east ? [a.x, b.x] : [a.z, b.z], width = roadWidth(east, east ? a.z : a.x, (start + end) / 2);
      if (u < start + 20 || u > end - 14) return false;
      return kind === 'phone' ? v > width + 1.7 && v < width + 4 : kind === 'gully' ? Math.abs(v - width + 0.31) < 0.01 : v < width - 0.5;
    });
    if (!fits) wrong.push([kind, x, z]);
  }
  return { covers: count, nodes: nodes.length, wrong: wrong.slice(0, 5) };
});
assert.ok(nodes > 0);
assert.deepEqual(wrong, []);
for (const kind of ['sewer', 'gully', 'valve', 'phone']) assert.ok(covers[kind] > 200, kind + ' ' + covers[kind]);

// Every preset compiles and draws. Low keeps the plain windows and streets.
const place = (x, z, a, hour) =>
  page.evaluate(async ([x, z, a, hour]) => {
    const { height } = await import('./world.js'), { w, p } = game();
    w.hour = hour;
    w.soloWeather = 'clear';
    Object.assign(p, { x, z, y: height(x, z), a, v: 0, floor: 'G' });
  }, [x, z, a, hour]);
const pictures = {};
for (const quality of ['ultra', 'balanced', 'low']) {
  await page.evaluate(async (q) => (await import('./quality.js')).preset(game().settings, q), quality);
  await place(-298, 17, 0.8, 21);
  await page.waitForFunction(async (low) => (await import('./relief.js')).detail.value === +!low, quality === 'low');
  await page.waitForTimeout(700);
  pictures[quality] = await page.screenshot(process.env.HC_SHOTS ? { path: `${process.env.HC_SHOTS}/facades-${quality}.png` } : {});
  for (const at of [[-300, -6, 0, 11], [-986, 224, 0.8, 21]]) {
    await place(...at);
    await page.waitForTimeout(350);
  }
}
assert.ok(!pictures.ultra.equals(pictures.low));

// No shop, seen or reflected, may be brighter than its own light.
await page.evaluate(async () => (await import('./quality.js')).preset(game().settings, 'ultra'));
await place(-330, 8, 0, 11);
await page.waitForTimeout(1500);
await page.keyboard.press('F4');
await page.waitForFunction(() => window.eye);
await page.evaluate(() => {
  const { p } = game();
  Object.assign(eye, { x: p.x + 3, y: p.y + 1.7, z: p.z - 2, fov: 30, yaw: Math.atan2(-3, 10) + 0.62, pitch: 0.05 });
});
await page.waitForTimeout(500);
const sunny = await page.screenshot(process.env.HC_SHOTS ? { path: `${process.env.HC_SHOTS}/facades-sun.png` } : {});
const burnt = await page.evaluate(async (data) => {
  const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
  const c = new OffscreenCanvas(image.width, image.height).getContext('2d');
  c.drawImage(image, 0, 0);
  const px = c.getImageData(280, 130, 400, 300).data;
  let n = 0;
  for (let i = 0; i < px.length; i += 4) n += Math.min(px[i], px[i + 1], px[i + 2]) > 246;
  return n / (px.length / 4);
}, sunny.toString('base64'));
assert.ok(burnt < 0.004, 'burnt out share ' + burnt);
assert.deepEqual(errors, []);
await browser.close();
console.log('facades-ui ok');
