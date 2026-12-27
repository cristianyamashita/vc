// Gestures from the menu and the keyboard, the camera around them and a bench.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
// Once with the character pack and once with the plain shapes that stand in for it.
async function visit(plain) {
  const context = await browser.newContext({
    viewport: plain ? { width: 390, height: 844 } : { width: 960, height: 640 },
    hasTouch: plain, isMobile: plain, serviceWorkers: 'block',
  });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !(plain && /people\.glb|Failed to load resource/.test(m.text()))) errors.push(m.text());
  });
  if (plain) await page.route('**/people.glb*', (route) => route.abort());
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});' });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch(), body = await response.text();
    const hook = '    for (const [i, look] of [cam.appearancePreview,';
    assert.equal(body.split(hook).length, 2);
    await route.fulfill({ response, body: body.replace(hook, '    window.actors = actors; window.eye = camera.position;\n' + hook) });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  if (!plain) await page.waitForFunction(async () => (await import('./people.js')).peopleReady());
  // Always the same quiet place, in front of the first house.
  const place = (x, z, a) =>
    page.evaluate(async ([x, z, a]) => {
      const { height } = await import('./world.js'), { w, p } = game();
      w.cars = []; delete w.market;
      w.people = [];
      Object.assign(p, { x, z, y: height(x, z), a, v: 0, floor: 'G' });
    }, [x, z, a]);
  await place(640, 813, 0);
  const kind = () => page.evaluate(() => Object.values(game().w.gestures)[0]?.kind);
  const waitKind = (k) => page.waitForFunction((k) => Object.values(game().w.gestures)[0]?.kind === k, k);
  // How far in front of the player the camera is.
  const ahead = () =>
    page.evaluate(() => {
      const { p } = game();
      return (eye.x - p.x) * Math.cos(p.a) + (eye.z - p.z) * Math.sin(p.a);
    });
  const until = (sign) =>
    page.waitForFunction((s) => {
      const { p } = game();
      return s * ((eye.x - p.x) * Math.cos(p.a) + (eye.z - p.z) * Math.sin(p.a)) > 1.6;
    }, sign);
  const drawn = () => page.evaluate(() => [...actors].find(([k]) => k.startsWith('p' + game().p.id))[1].visible);
  const row = (code) => page.locator(`#action-options button[data-shortcut="${code}"]`);
  const shot = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/gestures-${name}${plain ? '-plain' : ''}.png` });
  };

  await until(-1);
  await page.locator('#menu').click();
  for (const code of ['5', '6', '7']) assert.ok(await row(code).isVisible());
  assert.ok(await page.evaluate(() => document.body.scrollHeight <= innerHeight));
  await row('5').click();
  await waitKind('wave');
  assert.ok((await ahead()) < 0, 'a wave is seen from behind');
  await page.waitForTimeout(500);
  await shot('wave');
  await waitKind(undefined);

  // The camera comes around, stays where it is dragged and returns with the first step.
  await row('6').click();
  await waitKind('dance');
  await until(1);
  await shot('dance');
  const heading = await page.evaluate(() => game().p.a);
  if (!plain) {
    await page.mouse.move(480, 330);
    await page.mouse.down();
    await page.mouse.move(600, 330, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    const { yaw, a } = await page.evaluate(() => ({ yaw: game().cam.yaw, a: game().p.a }));
    assert.ok(Math.abs(yaw - 0.48) < 0.06 && a === heading, 'the view turns, not the dancer');
  }
  assert.equal(await kind(), 'dance');
  await page.locator('#menu').click();
  await page.keyboard.down('w');
  await waitKind(undefined);
  await page.keyboard.up('w');
  await until(-1);

  // The keys work with the menu closed, also from the first person.
  await page.evaluate(() => (game().cam.first = true));
  await page.waitForTimeout(200);
  assert.equal(await drawn(), false);
  await page.keyboard.press('7');
  await waitKind('cheer');
  await until(1);
  assert.equal(await drawn(), true);
  await shot('cheer');
  await waitKind(undefined);
  await page.waitForTimeout(200);
  assert.equal(await drawn(), false, 'back to the first person');
  await page.evaluate(() => (game().cam.first = false));

  // A bench is offered with F, and F also stands up.
  const seat = await page.evaluate(async () => (await import('./gestures.js')).benches[2]);
  await place(seat.x + 0.95 * Math.cos(seat.a), seat.z + 0.95 * Math.sin(seat.a), seat.a + 2);
  await page.waitForFunction(() => /Sit down/.test(document.querySelector('#use').innerText));
  await page.locator('#use').click();
  await waitKind('bench');
  await until(1);
  await shot('bench');
  await page.waitForFunction(() => /Stand up/.test(document.querySelector('#use').innerText));
  await page.locator('#use').click();
  await waitKind(undefined);

  // A weapon in the hand waits in the pocket while they wave.
  await page.evaluate(() => {
    const { p } = game();
    p.owned.push('pistol');
    p.weapon = 'pistol';
  });
  await page.keyboard.press('5');
  await waitKind('wave');
  await page.waitForFunction(() => !game().p.weapon);
  await page.waitForFunction(() => game().p.weapon === 'pistol');
  await page.locator('#menu').click();
  await page.waitForTimeout(200);
  assert.equal(await row('5').count(), 1);

  // Every language names the gestures.
  await page.keyboard.press('h');
  for (const [language, name] of [['pt', 'Acenar'], ['ja', '手を振る'], ['en', 'Wave']]) {
    await page.selectOption('#lang-switcher', language);
    await page.waitForFunction((n) => document.querySelector('#action-options')?.innerText.includes(n), name);
  }
  assert.deepEqual(errors, []);
  await context.close();
}
try {
  await Promise.all([visit(false), visit(true)]);
  console.log('PASS gestures-ui');
} finally {
  await browser.close();
}
