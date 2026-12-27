// A shooting on the page: whoever falls stays down, and the police car that
// explodes is drawn as the same car, burnt out, also after a reload.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const words = { pt: 'sucata queimada', en: 'burns out', ja: '残骸' };
try {
  await Promise.all([['pt', 960, 640, false], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const snap = async (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/aftermath-${lang}-${name}.png` });
    await page.addInitScript((l) => {
      localStorage.setItem('app_lang', l);
      localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false }));
    }, lang);
    const patch = (file, change) => page.route(`**/hydratation-city/${file}`, async (route) => {
      const response = await route.fetch(), code = await response.text(), next = change(code);
      assert.notEqual(next, code, file);
      await route.fulfill({ response, body: next });
    });
    await patch('app.js', (s) => s + '\nwindow.game=()=>({w,p,cam});window.turn=(n)=>{for(let i=0;i<n;i++)step(w,{local:{}});};');
    // What is drawn: the wrecks as they are made, and the flames and the smoke.
    await patch('burnt.js', (s) => s.replace('export function burn(g, car) {', 'export function burn(g, car) {\n  (window.made ??= []).push({ id: car.id, g });')
      .replace('return { update };', 'window.fire = () => [flame, smoke].map((l) => l.filter((s) => s.o.visible).length);\n  return { update };'));
    await page.goto(base);
    await page.waitForSelector('#time:not(:empty)');
    await page.evaluate(async () => {
      const { w, p, cam } = game(), { vehicle } = await import('./core.js'), { height } = await import('./world.js');
      const at = (x, z) => ({ x, z, y: height(x, z) });
      Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [{ id: 3, ...at(-421, 209), a: 0, v: 0, floor: 'G', route: 'bar' }] });
      w.cars = [{ ...vehicle('patrol3-0', 'car', -416, 197.4, 0), ...at(-416, 197.4), police: 'beat', cops: 2, round: 3, damage: 0.9 }]; delete w.market;
      // Without the rest of the force nobody interrupts the test.
      w.force.desk = 0;
      w.force.lost = [0, 1, 2, 4, 5, 6, 7, 8, 9];
      p.owned.push('sniper', 'launcher');
      Object.assign(p, { ...at(-428, 209), a: 0, v: 0, floor: 'G', weapon: 'sniper' });
      Object.assign(cam, { yaw: 0, pitch: 0, first: false });
    });
    await page.waitForTimeout(400);
    const cdp = touch && (await page.context().newCDPSession(page));
    const fire = async () => {
      if (!touch) {
        // The space bar is the trigger while they aim.
        await page.evaluate(() => (game().cam.zoom = true));
        return page.keyboard.down('Space');
      }
      const b = await page.locator('#fire').boundingBox();
      return cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }] });
    };
    const rest = () => (touch ? cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) : page.keyboard.up('Space'));
    await fire();
    await page.waitForFunction(() => game().w.people[0]?.fall?.fatal);
    await rest();
    await snap('fallen');
    // Now the car, with a rocket.
    await page.evaluate(() => {
      const { w, p, cam } = game(), [c] = w.cars;
      p.damage = 0;
      Object.assign(p, { weapon: 'launcher', readyAt: 0, a: Math.atan2(c.z - p.z, c.x - p.x) });
      cam.pitch = Math.atan2(-0.8, Math.hypot(c.x - p.x, c.z - p.z));
    });
    await fire();
    await page.waitForFunction(() => game().w.cars[0]?.wreck?.shot);
    await rest();
    await page.waitForFunction(() => window.made?.length && fire()[0] > 4 && fire()[1] > 1);
    await page.waitForTimeout(1200);
    await snap('fire');
    const look = () => page.evaluate(() => {
      const { g, id } = made.at(-1), shadow = new Set();
      let glass = 0, sign = 0;
      g.userData.contactShadow.traverse((o) => shadow.add(o));
      g.traverse((o) => {
        if (!o.isMesh || shadow.has(o) || !o.visible) return;
        if (o.material.transparent) glass++;
        else if (o.material.map) sign++;
      });
      const { w } = game();
      return { id, sign, glass, police: w.cars[0].police, cars: w.cars.length, wheels: g.userData.wheels.length, down: w.people.filter((n) => n.fall?.fatal).length };
    });
    const now = await look();
    assert(now.id === 'patrol3-0' && now.police === 'off' && now.cars === 1 && now.sign > 0 && !now.glass && now.wheels === 4 && now.down === 1, JSON.stringify(now));
    // Forty seconds later nobody got up, and the car is still what it was.
    await page.evaluate(() => (game().p.damage = 0, turn(40 * 30)));
    await page.waitForTimeout(700);
    const later = await look();
    assert(later.down === 1 && later.police === 'off' && later.cars === 1, JSON.stringify(later));
    await snap('later');
    // The help tells it, and a reload keeps it.
    assert(await page.evaluate(async (l) => (await import('./strings.js')).strings.gunHelp[['en', 'pt', 'ja'].indexOf(l)], lang).then((s) => s.includes(words[lang])));
    await page.evaluate(() => { const { p } = game(); delete p.weapon; delete p.pursuit; });
    await page.waitForTimeout(2600);
    await page.evaluate(() => (window.made = []));
    await page.reload();
    await page.waitForSelector('#time:not(:empty)');
    await page.waitForFunction(() => window.made?.some(({ id }) => id === 'patrol3-0'));
    assert(await page.evaluate(() => { const c = game().w.cars.find((o) => o.id === 'patrol3-0'); return c.wreck.shot && c.police === 'off'; }));
    assert.deepEqual(errors, []);
    console.log('PASS', lang, width + '×' + height, 'the dead stay down and the police car stays burnt out, also after a reload');
    await page.close();
  }));
} finally {
  await browser.close();
}
