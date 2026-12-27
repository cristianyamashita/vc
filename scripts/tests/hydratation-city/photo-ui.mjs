// Photo mode with keyboard and mouse, and with touch: the scene stops, the
// camera flies, the picture is saved and the game goes on.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
// Width and height written in the header of a JPEG.
function size(data) {
  for (let i = 2; i < data.length; i += 2 + data.readUInt16BE(i + 2))
    if (data[i + 1] >= 0xc0 && data[i + 1] <= 0xc2) return [data.readUInt16BE(i + 7), data.readUInt16BE(i + 5)];
}
async function visit(phone) {
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 960, height: 640 },
    hasTouch: phone, isMobile: phone, serviceWorkers: 'block', acceptDownloads: true,
  });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  // The share sheet of the system would wait for a person.
  await page.addInitScript(() => {
    window.shared = [];
    navigator.canShare = () => true;
    navigator.share = async ({ files }) => {
      const picture = await createImageBitmap(files[0]);
      shared.push([files[0].name, files[0].type, picture.width, picture.height]);
    };
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,photo});' });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch(), body = await response.text();
    const hook = '    dome.position.copy(camera.position);';
    assert.equal(body.split(hook).length, 2);
    await route.fulfill({ response, body: body.replace(hook, hook + '\n    window.lens = camera; window.actors = actors;') });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  await page.evaluate(async () => {
    const { height } = await import('./world.js'), { w, p } = game();
    w.cars = []; delete w.market;
    w.people = [];
    Object.assign(p, { x: 640, z: 813, y: height(640, 813), a: 0, v: 0, floor: 'G' });
  });
  const eye = () =>
    page.evaluate(() => {
      const { p, w } = game(), { x, y, z } = lens.position;
      const d = lens.getWorldDirection(lens.position.clone());
      const to = { x: p.x - x, y: p.y + 1.15 - y, z: p.z - z }, far = Math.hypot(to.x, to.y, to.z);
      const side = Math.atan2(z - p.z, x - p.x) - p.a;
      return { x, y: y - p.y, z, far, fov: lens.fov, tick: w.tick, front: Math.cos(side), right: Math.sin(side), at: (d.x * to.x + d.y * to.y + d.z * to.z) / far };
    });
  const settle = () => page.waitForTimeout(350);
  const shot = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/photo-${name}${phone ? '-phone' : ''}.png` });
  };
  await settle();
  // From first person, so the player has to appear.
  await page.evaluate(() => (game().cam.first = true));
  await settle();
  if (phone) {
    await page.tap('#menu');
    await page.tap('#action-options button[data-shortcut="F4"]');
  } else await page.keyboard.press('F4');
  await page.waitForFunction(() => game().photo.on);
  await settle();
  assert.ok(await page.evaluate(() => [...actors].find(([k]) => k.startsWith('p' + game().p.id))[1].visible));
  const opened = await eye();
  assert.ok(opened.far > 2, 'behind the player');
  await shot('open');
  // The bar turns the camera around the player and tells the side on view.
  const said = () => page.locator('#photo-orbit').getAttribute('aria-valuetext');
  assert.equal(await said(), await page.locator('[data-orbit="0"]').textContent());
  const track = await page.locator('#photo-orbit').boundingBox();
  const slide = async (share) => {
    const x = track.x + 8 + (track.width - 16) * share, y = track.y + track.height / 2;
    if (phone) await page.touchscreen.tap(x, y);
    else {
      await page.mouse.move(track.x + track.width / 2, y);
      await page.mouse.down();
      await page.mouse.move(x, y, { steps: 6 });
      await page.mouse.up();
    }
    await settle();
    return eye();
  };
  for (const [share, front, right, name] of [[0.75, 0, 1, 'side'], [1, 1, 0, 'front'], [0.25, 0, -1, 'left']]) {
    const e = await slide(share);
    assert.ok(Math.abs(e.front - front) < 0.12 && Math.abs(e.right - right) < 0.12, name + ' ' + JSON.stringify(e));
    assert.ok(e.at > 0.999 && Math.abs(e.far - opened.far) < 0.3, name + ' keeps looking at the player');
    await shot('around-' + name);
  }
  if (phone) await page.tap('[data-orbit="180"]');
  else await page.keyboard.press('1');
  await page.waitForTimeout(1200);
  assert.ok((await eye()).front > 0.999, 'the front with one press');
  if (phone) await page.tap('[data-orbit="0"]');
  else await page.keyboard.press('3');
  await page.waitForTimeout(1200);
  assert.ok((await eye()).front < -0.999, 'and the back');
  // Only the picture and its controls remain, inside the window.
  for (const id of ['status', 'panels', 'radar', 'use', 'help']) assert.ok(await page.locator('#' + id).isHidden(), id);
  assert.equal(await page.locator('header').isHidden(), true);
  const bar = await page.locator('#photo').boundingBox();
  const { width, height } = page.viewportSize();
  assert.ok(bar.x >= 0 && bar.x + bar.width <= width && bar.y >= 0 && bar.y + bar.height <= height);
  assert.deepEqual(await page.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]), [width, height]);
  for (const lang of ['en', 'pt', 'ja'])
    assert.ok(await page.evaluate(async (lang) => {
      const { strings } = await import('./strings.js');
      return ['photo', 'photoFrame', 'photoSave', 'photoClose', 'photoHelp', 'photoSaved', 'photoFailed', 'photoHint', 'photoZoom', 'photoOrbit', 'photoFront', 'photoSide', 'photoBack', 'photoLeft', 'photoRight']
        .every((k) => strings[k]?.[['en', 'pt', 'ja'].indexOf(lang)]);
    }, lang), lang);
  let file;
  if (phone) {
    const cdp = await context.newCDPSession(page);
    const touch = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    const stick = await page.locator('#stick').boundingBox();
    const x = stick.x + stick.width / 2, y = stick.y + stick.height / 2;
    await touch('touchStart', [x, y]);
    await touch('touchMove', [x + 38, y]);
    await page.waitForTimeout(700);
    await touch('touchEnd');
    await settle();
    const moved = await eye();
    assert.ok(Math.hypot(moved.x - opened.x, moved.z - opened.z) > 0.8, 'the stick moves the camera');
    await touch('touchStart', [150, 400], [230, 400]);
    await touch('touchMove', [110, 400], [270, 400]);
    await touch('touchMove', [100, 400], [280, 400]);
    await touch('touchEnd');
    await settle();
    assert.ok((await eye()).fov < 40, 'a pinch zooms in');
    const up = await page.locator('#touch [data-key="KeyE"]').boundingBox(), low = (await eye()).y;
    await touch('touchStart', [up.x + up.width / 2, up.y + up.height / 2]);
    await page.waitForTimeout(500);
    await touch('touchEnd');
    await settle();
    assert.ok((await eye()).y > low + 0.4, 'the arrow raises the camera');
    await page.tap('#photo-frame');
    await settle();
    assert.ok((await eye()).at > 0.999, 'the player in the middle');
    await page.tap('#photo-save');
    await page.waitForFunction(() => shared.length);
    const [name, type, w, h] = await page.evaluate(() => shared[0]);
    assert.match(name, /^hydratation-city-\d{4}-\d\d-\d\d-\d{6}\.jpg$/);
    assert.deepEqual([type, h], ['image/jpeg', 2560]);
    assert.ok(w > 1000 && w < h);
  } else {
    await page.keyboard.down('d');
    await page.waitForTimeout(600);
    await page.keyboard.up('d');
    await page.keyboard.down('e');
    await page.waitForTimeout(600);
    await page.keyboard.up('e');
    await settle();
    const moved = await eye();
    assert.ok(Math.hypot(moved.x - opened.x, moved.z - opened.z) > 0.8 && moved.y > opened.y + 0.4);
    await page.mouse.move(480, 300);
    await page.mouse.down();
    await page.mouse.move(640, 300, { steps: 4 });
    await page.mouse.up();
    await page.mouse.wheel(0, -500);
    await settle();
    const turned = await eye();
    assert.ok(turned.at < 0.99 && turned.fov < moved.fov - 3);
    await page.keyboard.press('r');
    await settle();
    assert.ok((await eye()).at > 0.999);
    await shot('framed');
    // The help opens over the picture and gives the keys back afterwards.
    await page.keyboard.press('F1');
    await page.waitForSelector('#modal[open]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#modal:not([open])', { state: 'attached' });
    assert.ok(await page.evaluate(() => game().photo.on));
    const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
    file = await readFile(await download.path());
    assert.match(download.suggestedFilename(), /^hydratation-city-\d{4}-\d\d-\d\d-\d{6}\.jpg$/);
    assert.deepEqual(size(file), [3840, 2560]);
    assert.ok(file.length > 300000, 'a real picture, not a blank one');
    await settle();
    assert.ok(await page.evaluate(() => document.getElementById('city').width < 3000), 'the screen is back to its size');
  }
  assert.equal((await eye()).tick, opened.tick, 'the scene stood still');
  if (phone) await page.tap('#photo-close');
  else await page.keyboard.press('Escape');
  await page.waitForFunction((tick) => game().w.tick > tick + 5, opened.tick);
  await settle();
  assert.ok(await page.locator('#photo').isHidden());
  assert.ok(await page.locator('header').isVisible());
  assert.ok(await page.evaluate(() => game().cam.first), 'first person is back');
  // No key of the camera was left pressed.
  const at = await page.evaluate(() => [game().p.x, game().p.z]);
  await settle();
  assert.deepEqual(await page.evaluate(() => [game().p.x, game().p.z]), at);
  await shot('closed');
  assert.deepEqual(errors, []);
  await context.close();
}
await Promise.all([visit(false), visit(true)]);
await browser.close();
console.log('photo-ui ok');
