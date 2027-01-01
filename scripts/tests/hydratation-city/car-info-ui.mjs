// The name of the car in the corner opens its details: full name, plate, upgrades and
// whose it is. Only in a car. HC_SHOTS=<dir> keeps pictures.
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
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({ w, p, cam });' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  const snap = (name) => shots && page.screenshot({ path: `${shots}/car-info-${name}.png` });
  const opened = () => page.waitForSelector('#modal[open] #car-info');
  const closed = () => page.waitForFunction(() => !document.querySelector('dialog[open]'));
  const sheet = () => page.locator('#car-info').innerText();

  // On foot there is no button, and the key does nothing.
  assert(await page.locator('#car-name').isHidden());
  await page.keyboard.press('/');
  await page.waitForTimeout(200);
  await closed();

  // Somebody else's car, then a stolen, lent, rented, other player's and own one.
  const plate = await page.evaluate(async () => {
    const { w, p } = window.game(), { numberPlate } = await import('./car-market.js'), { vehicle } = await import('./core.js');
    const car = vehicle('v987654', 'vezel', p.x + 4, p.z, 0);
    w.cars.push(car);
    car.driver = p.id;
    window.car = () => window.game().w.cars.find((c) => c.id === 'v987654');
    return numberPlate(car);
  });
  await page.locator('#car-name').filter({ hasText: 'Honda Vezel 2026' }).waitFor();
  await snap('button');
  const overlap = await page.evaluate(() => {
    const box = (q) => document.querySelector(q).getBoundingClientRect(), a = box('#car-name');
    return ['#goal', '#status'].filter((q) => { const b = box(q); return b.width && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom; });
  });
  assert.deepEqual(overlap, []);
  for (const [fields, whose] of [
    [{}, 'Não\nNão pertence a você'],
    [{ stolen: 'local' }, 'Não\nCarro roubado'],
    [{ loan: 'local' }, 'Não\nEmprestado para um serviço'],
    [{ loan: 'local', rental: 'speedway' }, 'Não\nCarro alugado'],
    [{ owner: 'another' }, 'Não\nPertence a outro jogador'],
    [{ owner: 'local' }, 'Sim\nPertence a você'],
  ]) {
    await page.evaluate((fields) => Object.assign(window.car(), { owner: undefined, stolen: undefined, loan: undefined, rental: undefined }, fields), fields);
    await page.click('#car-name');
    await opened();
    const text = await sheet();
    assert(text.includes(whose), JSON.stringify([fields, text]));
    assert(text.includes('Honda Vezel 2026') && text.includes(plate) && text.includes('Nenhum upgrade'), text);
    await page.keyboard.press('Escape');
    await closed();
  }
  // For a car that is not theirs, whether the player owns another of the brand.
  const look = async (fields, garage) => {
    await page.evaluate(([fields, garage]) => {
      Object.assign(window.car(), { owner: undefined, sedan: undefined }, fields);
      window.game().p.storage = garage.map((type, i) => ({ id: 'stored' + i, type, owner: 'local' }));
    }, [fields, garage]);
    await page.locator('#city').focus();
    await page.keyboard.press('/');
    await opened();
    const text = await sheet();
    await snap('brand-' + (fields.type ?? 'own') + garage.length);
    await page.keyboard.press('/');
    await closed();
    return text;
  };
  assert((await look({ type: 'vezel' }, ['hilux'])).includes('Mesma marca\nNão\nVocê não tem nenhum carro da Honda'));
  assert((await look({ type: 'vezel' }, ['vezel'])).includes('Mesma marca\nSim\nVocê tem: Honda Vezel 2026'));
  assert((await look({ type: 'supra' }, ['hilux', 'vezel'])).includes('Sim\nVocê tem: Toyota Hilux\n'));
  assert((await look({ type: 'cybertruck' }, ['model3', 'modely'])).includes('Sim\nVocê tem: Tesla Model 3, Tesla Model Y'));
  assert((await look({ type: 'mustang' }, ['boss429'])).includes('Sim\nVocê tem: Ford Mustang Boss 429 1969'));
  assert((await look({ type: 'car', sedan: true }, ['hilux'])).includes('Este modelo não tem marca'));
  assert(!(await look({ type: 'vezel', owner: 'local' }, ['vezel'])).includes('Mesma marca'));
  await page.evaluate(() => (window.car().mods = { turbo: true, turbo2: true, nitro: true, armor: true, wing: true, autopilot: true, tires: true, brakes: true, neon: { color: '#00e5ff', on: true }, vinyl: { pattern: 1, ink: '#ffffff' } }));
  const seen = { pt: /Blindagem[^]*Pneus esportivos/, en: /Armor[^]*Sport tires/, ja: /装甲[^]*スポーツタイヤ/ };
  for (const [lang, words] of Object.entries(seen)) {
    await page.selectOption('#lang-switcher', lang);
    for (const theme of ['light', 'dark']) {
      await page.evaluate((theme) => document.documentElement.dataset.theme !== theme && document.getElementById('theme-switcher').click(), theme);
      await page.locator('#city').focus();
      await page.keyboard.press('/');
      await opened();
      assert.match(await sheet(), words);
      assert.equal(await page.locator('#car-info li').count(), 10);
      assert(await page.evaluate(() => { const m = document.getElementById('modal').getBoundingClientRect(); return m.top >= 0 && m.bottom <= innerHeight && document.documentElement.scrollHeight <= innerHeight; }));
      await snap(lang + '-' + theme);
      // The same key closes it.
      await page.keyboard.press('/');
      await closed();
    }
  }
  // A Tesla drives itself from the factory.
  await page.evaluate(() => Object.assign(window.car(), { type: 'model3', mods: { turbo: true } }));
  await page.locator('#car-name').filter({ hasText: 'モデル3' }).waitFor();
  await page.keyboard.press('/');
  await opened();
  assert.equal(await page.locator('#car-info em').count(), 1);
  await page.keyboard.press('Enter');
  await closed();
  // Out of the car the button goes away.
  await page.evaluate(() => (window.car().driver = null));
  await page.waitForSelector('#car-name', { state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log('PASS car details: button and key only in a car, owner, plate, upgrades, EN/PT/JA, both themes');
} finally {
  await browser.close();
}
