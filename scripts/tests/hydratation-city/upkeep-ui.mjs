// The crews in the game itself: the choice of speed, a post that is raised
// again, a car that is lifted onto the truck, and the notice for its owner.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/upkeep-' + name + '.png' });
  };
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, cam, act, save });' });
  });
  await page.route('**/view.js', async (route) => {
    const response = await route.fetch();
    const body = await response.text(), hook = 'const debris = breakage()';
    assert(body.includes(hook));
    await route.fulfill({ response, body: body.replace(hook, 'window.stage = scene;\n  ' + hook) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'low', sound: false }));
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.locator('#backpack').filter({ hasText: 'Mochila' }).waitFor({ timeout: 25000 });

  // The clock offers the choice, in the language of the page.
  await page.click('#time');
  const choice = page.locator('#environment [name=repairs]');
  assert.equal(await choice.inputValue(), 'normal');
  assert.deepEqual(await choice.locator('option').allTextContents(), ['Depois de 10 a 30 min', 'Depois de 1 a 3 min']);
  const [panel, button] = [await page.locator('#modal').boundingBox(), await page.locator('#environment button').boundingBox()];
  assert(panel.y >= 0 && button.y + button.height <= 640, 'the panel fits the window');
  await snap('panel');
  await choice.selectOption('quick');
  await page.click('#environment button');
  await page.waitForFunction(() => game().w.soloRepairs === 'quick');

  // Plays without drawing until something happens.
  await page.evaluate(async () => {
    const core = await import('./core.js'), upkeep = await import('./upkeep.js');
    const { height } = await import('./world.js'), { visitProps } = await import('./roadside.js');
    window.city = { ...core, ...upkeep, height, visitProps };
    window.play = (seconds, ready) => {
      const { w } = game();
      for (let i = 0; i < seconds * 30; i++) {
        core.step(w, {});
        if (ready(w)) return true;
      }
      return false;
    };
    window.stand = (x, z, a = 0) => Object.assign(game().p, { x, z, y: height(x, z), a, floor: 'G', v: 0 });
    window.crowd = () => {
      let workers = 0, trucks = 0;
      stage.traverseVisible((o) => {
        if (/^crew\d+-[01]$/.test(o.userData.id)) workers++;
        if (/^crew:/.test(o.userData.id)) trucks++;
      });
      return { workers, trucks };
    };
  });
  const post = await page.evaluate(() => {
    const { w } = game();
    let o;
    city.visitProps(-424, -10.65, (q) => q.kind === 'avenue' && !!(o = q));
    w.cars = w.cars.filter((c) => Math.hypot(c.x - o.x, c.z - o.z) > 40); delete w.market;
    stand(o.x - 9, o.z - 5, 0.5);
    w.broken[o.id] = { tick: w.tick, a: 0.4 };
    play(2, () => false);
    w.tick = Math.floor(city.mendAt(w, o.id, w.broken[o.id]) / 30) * 30 - 2;
    return play(60, () => w.crews[0]?.phase === 'open') && o.id;
  });
  assert(post, 'a crew arrives');
  await page.waitForFunction(() => crowd().workers === 2 && crowd().trucks === 1);
  assert(await page.evaluate((id) => play(20, (w) => w.tick - w.broken[id]?.up > 60), post));
  await page.waitForTimeout(400);
  await snap('post');
  // Upright again, and nothing of the crew stays behind.
  assert(await page.evaluate((id) => play(30, (w) => !w.broken[id]), post), 'the post stands again');
  const hooks = () => page.evaluate(() => stage.children.filter((o) => o.name === 'crane-hook').length);
  assert.equal(await hooks(), 1);
  assert(await page.evaluate(() => play(60, (w) => !w.crews.length)), 'and the crew drives off');
  await page.waitForFunction(() => crowd().trucks === 0 && crowd().workers === 0);
  assert.equal(await hooks(), 0, 'the cable goes with the truck');

  // A car of the player, given up in the street.
  assert(await page.evaluate(() => {
    const { w, p } = game(), c = city.vehicle('hulk', 'mustang', -422, 197.4, 0);
    w.cars = w.cars.filter((q) => Math.hypot(q.x - c.x, q.z - c.z) > 40); delete w.market;
    w.cars.push(Object.assign(c, { damage: 0.96, owner: p.id, y: city.height(c.x, c.z) }));
    stand(-410, 209, -2.4);
    play(2, () => false);
    w.tick = Math.floor(city.towAt(w, c) / 30) * 30 - 2;
    return play(80, () => c.carrier && c.y - w.crews[0].y > 1.5);
  }), 'the crane lifts it');
  await page.waitForTimeout(400);
  await snap('lift');
  const drawn = await page.evaluate(() => {
    let car, truck;
    stage.traverse((o) => {
      if (/^vehicle:hulk/.test(o.userData.id)) car = o;
      if (/^crew:/.test(o.userData.id)) truck = o;
    });
    return { up: car.position.y - truck.position.y, gap: Math.hypot(car.position.x - truck.position.x, car.position.z - truck.position.z) };
  });
  assert(drawn.up > 1 && drawn.up < 4 && drawn.gap < 9, JSON.stringify(drawn));
  // A save in the middle of it survives a reload.
  await page.evaluate(() => game().save());
  await page.reload();
  await page.waitForFunction(() => window.game?.().w.crews?.[0]?.cargo === 'hulk', null, { timeout: 25000 });
  // The notice lasts nine seconds, so the page must be open before it comes.
  await page.waitForSelector('#loading', { state: 'detached', timeout: 40000 });
  await page.evaluate(async () => {
    const { step } = await import('./core.js'), { w, p } = game();
    for (let i = 0; i < 30 * 90 && !p.towed; i++) step(w, {});
  });
  await page.locator('#goal').filter({ hasText: 'Rebocado para a oficina' }).waitFor({ timeout: 6000 });
  await snap('notice');
  const kept = await page.evaluate(() => {
    const { w, p } = game(), c = w.cars.find((q) => q.id === 'hulk');
    return { x: c.x, z: c.z, damage: c.damage, mine: c.owner === p.id };
  });
  assert(Math.hypot(kept.x - 720, kept.z - 406.4) < 45 && kept.damage === 0.96 && kept.mine, JSON.stringify(kept));
  assert.deepEqual(errors, []);
  console.log('upkeep-ui ok');
} finally {
  await browser.close();
}
