// Indoors the text in the corner opens the address of the place, by click and with the
// / key, and the map names the streets at the edges. HC_SHOTS=<dir> keeps pictures.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.HC_URL ?? 'http://127.0.0.1:8914/game/hydratation-city/', shots = process.env.HC_SHOTS;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({
      welcomed: true, sound: false, music: false, quality: 'low', characterSeen: true, tour: { met: true, small: true },
    }));
    // The words written on the map, with their place on it
    window.words = [];
    const write = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
      if (this.canvas.closest?.('.map-pane') && /^[VH]\d+$/.test(text)) window.words.push([text, Math.round(x), Math.round(y)]);
      return write.apply(this, arguments);
    };
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, cam });' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  const snap = (name) => shots && page.screenshot({ path: `${shots}/place-info-${name}.png` });
  const opened = () => page.waitForSelector('#modal[open] #place-info');
  const closed = () => page.waitForFunction(() => !document.querySelector('dialog[open]'));
  const look = async (name) => {
    await page.waitForSelector('#goal.place');
    await page.locator('#city').focus();
    await page.keyboard.press('/');
    await opened();
    const text = await page.locator('#place-info').innerText();
    assert(!/undefined|[{}]|NaN/.test(text), text);
    assert(await page.evaluate(() => { const m = document.getElementById('modal').getBoundingClientRect(); return m.top >= 0 && m.bottom <= innerHeight; }));
    await snap(name);
    await page.keyboard.press('/');
    await closed();
    return text;
  };

  // Outdoors the key does nothing.
  await page.keyboard.press('/');
  await page.waitForTimeout(200);
  await closed();

  // At home, which stands at a crossing
  await page.evaluate(async () => {
    const { p } = game(), { home, height } = await import('./world.js'), { groundLevel } = await import('./house-plan.js'), h = home(p.lot);
    Object.assign(p, { x: h.x - 3, z: h.z + 3, y: height(h.x, h.z) + groundLevel, floor: 'H0', v: 0 });
  });
  await page.locator('#goal.place').filter({ hasText: 'Minha casa · Sala de estar' }).waitFor();
  await snap('label');
  await page.click('#goal');
  await opened();
  await page.keyboard.press('Escape');
  await closed();
  const own = await look('home');
  for (const words of ['Minha casa', 'Rua H13, #1', 'Bairro\nNova', 'Cruzamento\nH13 × V11', 'Sim\nImóvel seu']) assert(own.includes(words), own);

  // Inside other kinds of places
  const enter = (type, level = 0) => page.evaluate(async ([type, level]) => {
    const { p } = game(), { addresses, visitPose } = await import('./addresses.js');
    Object.assign(p, visitPose(addresses.find((a) => a.type === type && a.levels > level), level), { v: 0 });
  }, [type, level]);
  await enter('town', 1);
  const town = await look('town');
  assert(/Bairro\nLima/.test(town) && /Andar\n2 \/ /.test(town) && town.includes('Não pertence a você'), town);
  await enter('office');
  assert(!(await look('office')).includes('É seu?'));
  await enter('resort');
  const resort = await look('resort');
  assert(resort.includes('Praia do Sul') && resort.includes('Avenida Beira-Mar'), resort);
  await enter('town');
  for (const [lang, words] of [['en', /Neighborhood\nLima/], ['ja', /地区\nLima/]]) {
    await page.selectOption('#lang-switcher', lang);
    for (const theme of ['light', 'dark']) {
      await page.evaluate((theme) => document.documentElement.dataset.theme !== theme && document.getElementById('theme-switcher').click(), theme);
      assert.match(await look(lang + '-' + theme), words);
    }
  }

  // Out again the text is not a button any more.
  await page.evaluate(async () => {
    const { p } = game(), { home, height } = await import('./world.js'), h = home(p.lot);
    Object.assign(p, { x: h.x + 4, z: h.z + 14, y: height(h.x + 4, h.z + 14), floor: 'G', v: 0 });
  });
  await page.waitForFunction(() => !document.querySelector('#goal.place') && !document.querySelector('#goal[data-shortcut]'));

  // The map
  const names = async (zoom, name) => {
    await page.evaluate((zoom) => {
      const z = document.querySelector('.map-zoom input');
      window.words = [];
      z.value = zoom;
      z.oninput();
    }, zoom);
    await snap('map-' + name);
    return page.evaluate(() => window.words);
  };
  await page.locator('#city').focus();
  await page.keyboard.press('m');
  await page.waitForSelector('.map-pane canvas');
  const count = (list, name) => list.filter(([n]) => n === name).length;
  const city = await names(30, 'city');
  for (let i = 1; i <= 16; i++) assert.equal(count(city, 'V' + i), 2, 'V' + i);
  for (let i = 1; i <= 17; i++) assert.equal(count(city, 'H' + i), 2, 'H' + i);
  const near = await names(70, 'near');
  assert(near.length >= 8 && count(near, 'H13') === 2 && count(near, 'V11') === 2, JSON.stringify(near));
  const far = await names(0, 'far');
  assert(far.length && far.length < city.length);
  for (const list of [city, near, far]) for (const [i, a] of list.entries()) {
    assert(a[1] >= 22 && a[1] <= 978 && a[2] >= 13 && a[2] <= 987, a.join());
    for (const b of list.slice(i + 1)) assert(Math.abs(a[1] - b[1]) >= 44 || Math.abs(a[2] - b[2]) >= 26, a + ' over ' + b);
  }
  assert.deepEqual(errors, []);
  console.log('PASS place details: click and key, address, neighborhood, crossing, EN/PT/JA, both themes, and street names on the map');
} finally {
  await browser.close();
}
