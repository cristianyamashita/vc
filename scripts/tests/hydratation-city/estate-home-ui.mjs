// The homes of the real estate office in the streets: the signs of what is for sale, the
// place of the car at the new home and the tenant one finds inside.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const shots = process.env.HC_SHOTS;
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load|net::/.test(m.text()) && errors.push(m.text()));
  await page.route('**/app.js', async (route) => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: (await r.text()) + '\nwindow.game=()=>({p,w,cam,pin,act,listing});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'medium', shadows: false, bloom: false, sound: false }));
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  const shot = async (name) => shots && (await page.waitForTimeout(600), await page.screenshot({ path: `${shots}/home-${name}.png` }));
  const goal = (text) => page.waitForFunction((s) => new RegExp(s).test(document.getElementById('goal').textContent), text);
  const use = (text) => page.waitForFunction((s) => new RegExp(s).test(document.getElementById('use').textContent), text);
  await page.evaluate(() => {
    const { w } = window.game();
    w.hour = 12, w.hourPaused = true, w.people = [], w.cars = [];
  });

  // A sign for each home of the showcase, clear of walls and of the street, near its door
  const signs = await page.evaluate(async () => {
    const { w } = window.game(), E = await import('./estate.js'), { signPlace } = await import('./estate-signs.js'), { solid } = await import('./world.js'), { place: onLand, plot } = await import('./lake.js');
    const list = [];
    return E.showcase(w).map((o) => {
      const s = signPlace(o.id, list), door = o.b.mansion ? onLand(o.b.mansion, -1, plot.front) : E.doorOf(o.id);
      if (s) list.push(s);
      return { kind: o.kind, ok: !!s && !solid(s.x, s.z, 0.3) && Math.hypot(s.x - door.x, s.z - door.z) < 14, ...s };
    });
  });
  assert(signs.length >= 18 && signs.every((s) => s.ok), JSON.stringify(signs.filter((s) => !s.ok)));
  const stand = (s) => page.evaluate(async (s) => {
    const { p, w } = window.game(), { pose } = await import('./core.js'), nx = Math.sin(s.turn), nz = Math.cos(s.turn);
    w.people = [];
    Object.assign(p, pose(s.x + nx * 4.4 + nz * 1.2, s.z + nz * 4.4 - nx * 1.2, Math.atan2(-nz, -nx)));
  }, s);
  const compact = signs.find((s) => s.kind === 'compact');
  await stand(compact);
  await goal('Vende-se · Casa.* · \\$');
  await shot('sign-pt');
  for (const [lang, word] of [['en', 'For sale · '], ['ja', '売物件 · ']]) {
    await page.selectOption('#lang-switcher', lang);
    await page.evaluate(() => document.body.classList.add('light'));
    await goal(word);
    await shot('sign-' + lang);
  }
  await page.selectOption('#lang-switcher', 'pt');
  await page.evaluate(() => document.body.classList.remove('light'));

  // The new home has its own place for the cars, and the map leads to it by car.
  const bay = await page.evaluate(async (id) => {
    const { p, w } = window.game(), E = await import('./estate.js'), { vehicle, pose, garage } = await import('./core.js');
    const old = garage(p), o = E.property(id), c = vehicle('mine', 'suv', old.x, old.z, old.a);
    Object.assign(c, { stored: true, owner: p.id }), w.cars.push(c);
    p.deeds = [{ id, kind: o.kind, paid: o.price, since: w.tick, level: 0, works: [] }], w.estate.held[id] = p.lot, p.primary = id;
    const g = garage(p);
    Object.assign(p, pose(g.x - Math.cos(g.a) * 7 + Math.sin(g.a) * 1.5, g.z - Math.sin(g.a) * 7 - Math.cos(g.a) * 1.5, g.a));
    return g;
  }, compact.id);
  assert.equal(bay.stall, 'kerb');
  await page.waitForFunction((g) => { const c = window.game().w.cars.find((o) => o.id === 'mine'); return Math.hypot(c.x - g.x, c.z - g.z) < 0.1; }, bay);
  await shot('kerb');
  assert(!/Vende-se/.test(await page.locator('#goal').innerText()));
  await page.evaluate((g) => {
    const { p, w } = window.game(), c = w.cars.find((o) => o.id === 'mine');
    delete c.stored;
    c.driver = p.id, p.car = c.id;
    Object.assign(p, { x: g.x, z: g.z });
  }, bay);
  await use('Guardar na vaga de casa');
  await page.keyboard.press('m');
  await page.waitForSelector('.map-places');
  await page.locator('.map-places button').filter({ hasText: 'Minha casa' }).click();
  await page.waitForTimeout(300);
  await page.keyboard.press('f');
  await page.waitForTimeout(300);
  if (await page.locator('#modal[open]').count()) await page.keyboard.press('Escape');
  const pin = await page.evaluate(() => window.game().pin && { x: window.game().pin.x, z: window.game().pin.z });
  // Already there, so the mark may be gone.
  assert(!pin || Math.hypot(pin.x - bay.x, pin.z - bay.z) < 1, JSON.stringify(pin));
  await page.evaluate(() => {
    const { p, w } = window.game();
    w.cars = [], delete p.car;
  });

  // The sheet of a home says where the car stays.
  await page.evaluate(async () => {
    const { p, w } = window.game(), { pose } = await import('./core.js');
    w.people = [];
    p.cash = 1000000;
    Object.assign(p, pose(-566, 26.8, Math.PI / 2));
  });
  await use('Imobiliária');
  await page.keyboard.press('f');
  for (const [kind, words] of [['Trailer', /Vaga na rua/], ['Mansão', /Garagem/]]) {
    await page.locator('.estate-kinds button').filter({ hasText: kind }).click();
    await page.locator('.estate-card').first().click();
    await page.waitForSelector('.estate-sheet');
    assert.match(await page.locator('#content').innerText(), words);
    // A photo of the place from outside and inside, and the world as it was
    const was = await page.evaluate(() => { const { p, w } = window.game(); return [p.x, p.z, p.floor, w.hour, Object.keys(w.players).length]; });
    const photos = [];
    for (const key of ['[', ']']) {
      await page.keyboard.press(key);
      await page.waitForFunction(() => !window.game().listing.busy, null, { timeout: 30000 });
      const seen = await page.evaluate(() => {
        const c = document.querySelector('.estate-photo canvas'), { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height), tones = new Set();
        for (let i = 0; i < data.length; i += 404) tones.add((data[i] >> 4) * 256 + (data[i + 1] >> 4) * 16 + (data[i + 2] >> 4));
        return { tones: tones.size, look: c.toDataURL('image/jpeg', 0.2) };
      });
      assert(seen.tones > 60, `${kind} ${key} ${seen.tones}`);
      photos.push(seen.look);
      await shot('sheet-' + kind.slice(0, 3) + (key === '[' ? 'out' : 'in'));
    }
    assert.notEqual(photos[0], photos[1]);
    assert.deepEqual(await page.evaluate(() => { const { p, w } = window.game(); return [p.x, p.z, p.floor, w.hour, Object.keys(w.players).length]; }), was);
    assert(await page.evaluate(() => document.querySelector('#modal').scrollHeight <= innerHeight));
    // The map with the home chosen, zoom, and back to the listing
    const about = await page.locator('#title').innerText();
    await page.locator('.estate-orders button').filter({ hasText: 'Ver no mapa' }).click();
    await page.waitForSelector('.map-layout');
    assert(!(await page.locator('#map-mark').isDisabled()));
    const zoom = page.locator('.map-zoom input'), level = +(await zoom.inputValue());
    await page.keyboard.press('+');
    assert(+(await zoom.inputValue()) > level);
    await shot('map-' + kind.slice(0, 3));
    // By the button and by the key
    if (kind === 'Trailer') await page.locator('#back').click();
    else await page.keyboard.press('Escape');
    await page.waitForSelector('.estate-sheet');
    assert.equal(await page.locator('#title').innerText(), about);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.estate-kinds');
  }
  await page.keyboard.press('Escape');

  // The tenant, in a building and in a house on the map
  for (const kind of ['flat', 'mansion', 'lake']) {
    await page.evaluate(async (kind) => {
      const { p, w } = window.game(), E = await import('./estate.js'), { visitPose } = await import('./addresses.js'), { pose } = await import('./core.js');
      delete p.primary;
      w.people = [];
      const o = E.showcase(w).find((h) => h.kind === kind);
      p.deeds = [{ id: o.id, kind, paid: o.price, since: w.tick, level: 0, works: [], let: { next: w.tick + 90000, who: 4, left: 6 } }];
      w.estate.held = { [o.id]: p.lot };
      Object.assign(p, kind !== 'flat' ? { ...pose(o.b.x, o.b.z), floor: 'H0' } : visitPose(o.a, o.level));
      // A tenant shows on the line above only inside the apartment itself.
      if (kind === 'flat') {
        const { seatsIn } = await import('./places.js'), { visit } = await import('./addresses.js'), { x, y, z } = seatsIn(visit(p.floor)).find((q) => !q.other && !q.pose);
        Object.assign(p, { x, y, z });
      }
    }, kind);
    await page.waitForFunction(() => window.game().w.people.some((n) => n.guest?.role === 'tenant'));
    await goal('Alugado para Elisa');
    await page.evaluate(() => {
      const { p, w } = window.game(), n = w.people.find((q) => q.guest?.role === 'tenant'), a = n.a + 0.5;
      Object.assign(p, { x: n.x + Math.cos(a) * 1.4, z: n.z + Math.sin(a) * 1.4, y: n.y, floor: n.floor, a: a + Math.PI });
    });
    await use('Conversar');
    await page.keyboard.press('f');
    await page.waitForFunction(() => /^tenant\d$/.test(window.game().w.people.find((n) => n.guest?.role === 'tenant')?.says?.line ?? ''));
    await shot('tenant-' + kind);
  }
  assert.deepEqual(errors, []);
  console.log('PASS signs of the homes for sale, parking at the new home and tenants at home');
} finally {
  await browser.close();
}
