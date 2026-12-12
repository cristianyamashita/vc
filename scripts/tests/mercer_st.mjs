// Serve page/ at VC_URL. Install Playwright locally or provide it via NODE_PATH.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8784';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, reducedMotion: 'reduce', locale: 'pt-BR' });
const issues = [];
page.on('pageerror', (e) => issues.push(e.message));
page.on('console', (m) => {
  if (/webgl|shader|<path>/i.test(m.text()) && m.type() === 'error') issues.push(m.text());
});
page.on('response', (r) => {
  if (r.status() >= 400 && r.url().startsWith(base)) issues.push(r.url());
});
const press = (key) => page.keyboard.press(key);
const click = (selector) => page.locator(selector).click();
const fits = () =>
  page.evaluate(
    () =>
      document.body.scrollHeight <= innerHeight &&
      document.body.scrollWidth <= innerWidth &&
      document.querySelector('header').clientHeight <= 44 &&
      [...document.querySelectorAll('header :is(button,select), main button')].every((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
      }),
  );
try {
  await page.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
  const card = page.locator('#games [data-card-id="mercer-st"].card');
  const href = await card.locator('a.link').getAttribute('href');
  assert.equal(href, 'game/mercer-st/index.html');
  assert.equal(await card.locator('.row').getAttribute('data-seq'), '#144');
  await page.goto(base + '/' + href);
  await page.locator('#loading').waitFor({ state: 'hidden' });
  assert.equal(await page.textContent('[data-shot="0"] span'), 'Quarteirão');
  assert(await fits());
  await press('?');
  assert(await page.locator('dialog').isVisible());
  await press('Escape');
  assert.equal(await page.getAttribute('#pause', 'aria-label'), 'Continuar');
  // With motion reduced, all five cats start in view. Click their
  // projected locations through the regular pointer and occlusion checks.
  const projectCats = () =>
    page.evaluate(() =>
      Mercer.cats.map(({ point }) => {
        const p = point.clone().project(Mercer.camera);
        const r = document.querySelector('canvas').getBoundingClientRect();
        return [r.left + (r.width * (p.x + 1)) / 2, r.top + (r.height * (1 - p.y)) / 2];
      }),
    );
  for (const [x, y] of await projectCats()) await page.mouse.click(x, y);
  assert.equal(await page.textContent('#cats span'), '5 / 5');
  assert.match(await page.textContent('#message'), /cinco gatos/);
  await click('#cats');
  assert.equal(await page.textContent('#cats span'), '0 / 5');
  await click('#cats');
  assert.match(await page.textContent('#message'), /lanchonete/);
  await press('2');
  await page.waitForFunction(() => Mercer.camera.top < 6.1);
  await press('3');
  await page.waitForFunction(() => Mercer.camera.top < 4.3);
  await click('#in');
  await page.waitForFunction(() => Mercer.camera.top < 3.5);
  await press('4');
  assert.equal(await page.textContent('[data-shot="3"] span'), 'Esquina');
  await page.waitForFunction(
    () =>
      Mercer.camera.isPerspectiveCamera &&
      Math.abs(Mercer.camera.top - 3.42) < 0.00001 &&
      new Mercer.V(9.35, 2.42, 4.41).project(Mercer.camera).setZ(0).length() < 1e-6,
  );
  const eye = await page.evaluate(() => Mercer.camera.position.toArray());
  await page.mouse.move(400, 255);
  await page.mouse.down();
  await page.mouse.move(600, 271, { steps: 8 });
  await page.mouse.up();
  await page.waitForFunction((z) => Math.abs(Mercer.camera.position.z - z) > 12, eye[2]);
  assert(
    Math.abs((await page.evaluate(() => Mercer.camera.position.y)) - eye[1]) < 0.001,
    'Horizontal orbit changed eye height',
  );
  await page.mouse.move(760, 254);
  await page.mouse.down();
  await page.mouse.move(190, 254, { steps: 12 });
  await page.mouse.up();
  await page.waitForFunction(
    () => Mercer.camera.position.z < -15 && !Mercer.buildings.visible && !Mercer.stationWall.visible,
  );
  // Rotate through all quadrants. Every pole must stay vertical and the
  // point of interest must stay centered with either type of projection.
  const drift = await page.evaluate(() => {
    const { V, setView } = Mercer;
    const focus = new V(9.35, 2.42, 4.41);
    let worst = 0;
    for (const [elevation, size] of [
      [0.335, 44.4],
      [0.144, 11.54],
      [0.076, 8.33],
      [0.057, 6.84],
    ]) {
      for (let i = 0; i <= 72; i++) {
        setView(focus, (i * Math.PI) / 36, elevation, size, 960 / 597);
        const center = focus.clone().project(Mercer.camera);
        const bottom = new V(1, 0, 1).add(focus).project(Mercer.camera);
        const top = new V(1, 3, 1).add(focus).project(Mercer.camera);
        if (top.y <= bottom.y) throw new Error('Inverted view');
        worst = Math.max(worst, Math.abs(center.x), Math.abs(center.y), Math.abs(top.x - bottom.x));
      }
    }
    return worst;
  });
  assert(drift < 1e-6, 'Camera drift ' + drift);
  await press('r');
  await page.waitForFunction(() => Mercer.camera.top > 21.9);
  assert(await page.evaluate(() => Mercer.buildings.visible && Mercer.stationWall.visible));
  const old = await page.evaluate(() => Mercer.camera.position.x);
  await page.mouse.move(410, 255);
  await page.mouse.down();
  await page.mouse.move(560, 280, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction((old) => Math.abs(old - Mercer.camera.position.x) > 9, old);
  await press('t');
  await press('w');
  assert(await page.evaluate(() => Mercer.uniforms.dusk.value === 1 && Mercer.uniforms.wet.value > 1));
  await press('Space');
  const x = await page.evaluate(() => Mercer.uniforms.headlights.value[0].x);
  await page.waitForFunction((x) => Mercer.uniforms.headlights.value[0].x !== x, x);
  await page.selectOption('#lang-switcher', 'ja');
  assert.equal(await page.textContent('[data-shot="2"] span'), '地下鉄');
  await click('#theme-switcher');
  await page.reload();
  await page.locator('#loading').waitFor({ state: 'hidden' });
  assert.equal(await page.getAttribute('html', 'lang'), 'ja');
  assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
  await page.selectOption('#lang-switcher', 'en');
  assert.equal(await page.textContent('[data-shot="2"] span'), 'Subway');
  await page.selectOption('#location', 'sumida');
  await page.waitForFunction(() => Mercer.tokyo && Mercer.uniforms.day.value === 1);
  assert(page.url().endsWith('#sumida'));
  assert.equal(await page.textContent('[data-shot="2"] span'), 'Viaduct');
  await press('?');
  assert.match(await page.innerText('dialog'), /Sumida, Tokyo/);
  assert.equal(await page.getAttribute('#credit a', 'href'), 'https://www.youtube.com/@matthew_berman');
  await press('Escape');
  for (const [x, y] of (await projectCats()).slice(0, 4)) await page.mouse.click(x, y);
  assert.equal(await page.textContent('#cats span'), '4 / 5');
  await press('3');
  await page.waitForFunction(() => Math.abs(Mercer.camera.top - 6.05) < 0.0001);
  const [x5, y5] = (await projectCats())[4];
  await page.mouse.click(x5, y5);
  assert.equal(await page.textContent('#cats span'), '5 / 5');
  await press('4');
  await page.waitForFunction(() => Mercer.camera.isPerspectiveCamera && Math.abs(Mercer.camera.top - 14.6) < 0.0001);
  assert(await page.evaluate(() => Mercer.camera.position.y > 1.5 && Mercer.camera.rotation.z === 0));
  await press('t');
  await press('w');
  assert(await page.evaluate(() => Mercer.uniforms.day.value === 0 && Mercer.uniforms.wet.value === 1));
  await page.selectOption('#location', 'mercer');
  await page.waitForFunction(() => !Mercer.tokyo);
  assert.equal(await page.textContent('#cats span'), '0 / 5');
  await page.goBack();
  await page.waitForFunction(() => Mercer.tokyo);
  assert.equal(await page.textContent('#cats span'), '5 / 5');
  await page.reload();
  await page.locator('#loading').waitFor({ state: 'hidden' });
  assert.equal(await page.inputValue('#location'), 'sumida');
  assert.equal(await page.textContent('#cats span'), '0 / 5');
  await page.selectOption('#lang-switcher', 'ja');
  assert.equal(await page.textContent('[data-shot="2"] span'), '高架橋');
  await page.selectOption('#lang-switcher', 'pt');
  assert.equal(await page.textContent('[data-shot="2"] span'), 'Viaduto');
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [425, 700],
    [580, 360],
    [720, 430],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    assert(await fits(), width + ' × ' + height);
  }
  assert.deepEqual(issues, []);
  console.log('Mercer St and Sumida passed catalog, 3D, camera, game, language, theme and layout checks.');
} finally {
  await browser.close();
}
