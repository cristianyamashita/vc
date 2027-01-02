import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    serviceWorkers: 'block',
  });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,settings});' });
  });
  const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
  const snap = async (name) => {
    if (process.env.HC_SHOTS) await page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  };
  const key = (k) => page.keyboard.press(k);
  const wait = async (selector, hasText) =>
    page.locator(selector).filter({ hasText }).first().waitFor({ timeout: 12000 });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  await page.selectOption('#lang-switcher', 'pt');
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { armory } = await import('./world.js');
    Object.assign(game().p, pose(armory.x, armory.z, Math.PI / 2), { cash: 15000 });
  });
  await wait('#use', 'Loja de armas');
  await key('f');
  await wait('.weapon-option', 'Revólver');
  assert.equal(await page.locator('.weapon-option:not(.rounds)').count(), 2);
  await snap('light-arms');
  await key('1');
  await page.waitForSelector('#combat:visible');
  await page.reload();
  await wait('#backpack', 'Pistola');
  // Dragging and clicking as without a free mouse. combat-ui has that one.
  await page.evaluate(() => (game().settings.mouseAim = false));
  await key('h');
  await page.waitForSelector('#combat[hidden]', { state: 'attached' });
  await key('m');
  await page.getByRole('button', { name: /Loja clandestina/ }).click();
  await wait('#goal', 'Delta');
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { blackMarket } = await import('./world.js');
    Object.assign(game().p, pose(blackMarket.x, blackMarket.z - 4, Math.PI / 2));
  });
  await page.waitForTimeout(500);
  await snap('delta-entrance');
  // In through the door, and up to the workbench
  await page.keyboard.down('w');
  await wait('#use', 'Entrar');
  await page.keyboard.up('w');
  await page.click('#use');
  await wait('#use', 'Sair');
  await page.keyboard.down('w');
  await wait('#use', 'Loja clandestina');
  await page.keyboard.up('w');
  await page.click('#use');
  await wait('.weapon-option', 'Lança-foguetes');
  assert.equal(await page.locator('.weapon-option:not(.rounds)').count(), 3);
  await snap('delta-stock');
  await page.locator('.weapon-option:not(.rounds)').first().click();
  await wait('#backpack', 'Metralhadora');
  await page.click('#use');
  await page.locator('.weapon-option:not(.rounds)').nth(2).click();
  await wait('#backpack', 'Lança-foguetes');
  await snap('launcher');
  await page.click('#use');
  await page.locator('.weapon-option:not(.rounds)').nth(1).click();
  await wait('#backpack', 'Rifle de precisão');
  // The scope belongs to the aim button. The camera button switches the view.
  const view = () => page.evaluate(() => [game().cam.first, !!game().cam.zoom]);
  assert.deepEqual(await view(), [false, false]);
  await page.click('#aim');
  await page.waitForSelector('#reticle.scope');
  await snap('scope');
  await page.click('#view');
  await page.waitForSelector('#reticle:not(.scope)');
  assert.deepEqual(await view(), [true, false]);
  await page.waitForTimeout(400);
  await snap('sniper-first-person');
  await page.click('#view');
  assert.deepEqual(await view(), [false, false]);
  await page.click('#holster');
  await page.click('#backpack');
  await page.locator('#bag-options button').filter({ hasText: 'Pistola' }).click();
  await wait('#backpack', 'Pistola');
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    const { w, p } = game();
    Object.assign(p, pose(-250, 14, 0));
    w.people = [{ ...pose(-247, 14, Math.PI), id: 101, route: 'bar' }];
  });
  await wait('#use', 'Assaltar');
  await page.click('#use');
  await wait('#notice', 'Assalto');
  await page.waitForFunction(() => !document.querySelector('#use').textContent.includes('Assaltar'));
  await snap('aim-robbery');
  await page.click('#fire');
  // The first hit wounds or kills. The next weapon gets somebody unhurt.
  await page.waitForFunction(() => game().w.people[0].damage > 0 || game().w.people[0].fall?.fatal);
  await page.evaluate(async () => {
    const { pose } = await import('./core.js');
    game().w.people = [{ ...pose(-247, 14, Math.PI), id: 102, route: 'bar' }];
  });
  await page.selectOption('#lang-switcher', 'ja');
  await page.click('#theme-switcher');
  await key('i');
  await wait('#bag-options', '機関銃');
  await page.locator('#bag-options button').filter({ hasText: '機関銃' }).click();
  await page.selectOption('#lang-switcher', 'en');
  await wait('#backpack', 'Machine gun');
  await snap('aim-desktop');
  await key('z');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => game().w.people[0].fall?.fatal);
  await page.keyboard.up('Space');
  await snap('fire');
  await key('z');
  // Low, the weapon leaves the camera, the space bar and the skates as they are.
  await page.evaluate(() => {
    const { w, p } = game();
    p.owned.push('skate');
    w.people = [];
    delete p.pursuit;
  });
  await page.waitForFunction(() => !game().p.raised);
  await page.waitForSelector('#reticle.low');
  assert(await page.evaluate(() => !game().cam.zoom && !game().p.raised));
  await key('Space');
  await page.waitForFunction(() => Object.keys(game().w.jumps).length > 0);
  await page.waitForFunction(() => !Object.keys(game().w.jumps).length);
  // A long one can't be fired from a board. A pistol can, with a click.
  await page.evaluate(async () => (await import('./core.js')).command(game().w, game().p, 'skate'));
  await page.waitForFunction(() => document.querySelector('#reticle').hidden && !document.querySelector('#combat').hidden);
  await page.mouse.move(480, 300);
  await page.mouse.down();
  await page.mouse.up();
  await wait('#notice', 'Put away the board');
  assert.equal(await page.evaluate(() => game().p.weapon), 'machineGun');
  await page.evaluate(async () => {
    const { command } = await import('./core.js'), { w, p } = game();
    command(w, p, 'draw-pistol');
    p.readyAt = 0;
  });
  await page.waitForSelector('#reticle.low:not([hidden])');
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction(() => game().p.readyAt > 0 && game().p.raised);
  await snap('skate-shot');
  assert.equal(await page.evaluate(() => game().w.skating[game().p.lot]), 'skate');
  await page.evaluate(async () => {
    const { command } = await import('./core.js'), { w, p } = game();
    command(w, p, 'skate');
    command(w, p, 'draw-machineGun');
    delete p.pursuit;
  });
  // The same keys as on foot, with the view and the sights apart.
  await key('c');
  await key('z');
  assert.deepEqual(await view(), [true, true]);
  // The button follows with the next frame.
  await page.waitForSelector('#aim[aria-pressed=true]', { timeout: 1500 });
  await key('c');
  assert.deepEqual(await view(), [false, false]);
  await page.mouse.move(480, 300);
  await page.mouse.down({ button: 'right' });
  assert.deepEqual(await view(), [false, true]);
  await page.evaluate(() => (game().w.shots = []));
  await page.mouse.down({ button: 'left' });
  await page.waitForFunction(() => game().w.shots.length > 0);
  await page.mouse.up({ button: 'left' });
  await page.mouse.up({ button: 'right' });
  assert.deepEqual(await view(), [false, false]);
  // Seen over the shoulder, the reticle moves onto whatever the shot would hit.
  const reticle = () =>
    page.evaluate(() => {
      const r = document.querySelector('#reticle').getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2].map((v) => Math.round(v));
    });
  const stand = async (gap) => {
    await page.evaluate(async (gap) => {
      const { pose } = await import('./core.js');
      const { w, p, cam } = game();
      Object.assign(p, pose(-250, 14, 0));
      cam.pitch = 0;
      cam.zoom = true;
      w.people = [{ ...pose(-250 + gap, 14, Math.PI), id: 102, route: 'bar' }];
    }, gap);
    await page.waitForTimeout(500);
    return reticle();
  };
  const near = await stand(2.5), far = await stand(30);
  assert.ok(near[0] < far[0] - 30, `near ${near} far ${far}`);
  await stand(2.5);
  await snap('over-the-shoulder');
  await key('c');
  await page.waitForTimeout(300);
  const box = await page.locator('#city').boundingBox();
  assert.deepEqual(await reticle(), [box.x + box.width / 2, box.y + box.height / 2].map((v) => Math.round(v)));
  assert.deepEqual(errors, []);

  // A host without the weapon models still lets people draw and fire.
  const plain = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const failures = [];
  plain.on('pageerror', (e) => failures.push(e.message));
  await plain.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam,settings});' });
  });
  await plain.route('**/models/weapons.glb', (route) => route.fulfill({ status: 404 }));
  await plain.goto(base);
  await plain.waitForSelector('#time:not(:empty)');
  const missing = plain.waitForEvent('console', { predicate: (m) => m.text().includes('weapons.glb 404') });
  await plain.evaluate(() => Object.assign(game().p, { owned: ['launcher'], weapon: 'launcher' }));
  await missing;
  for (const first of [false, true]) {
    await plain.evaluate((first) => (game().cam.first = first), first);
    await plain.waitForTimeout(300);
  }
  await plain.evaluate(() => (game().cam.zoom = true));
  await plain.keyboard.press('Space');
  await plain.waitForFunction(() => game().w.shots?.length > 0);
  assert.deepEqual(failures, []);
  console.log('PASS shops, map, purchase, reload, backpack, robbery, jump and board with a weapon, automatic fire, both views and plain shapes');
} finally {
  await browser.close();
}
