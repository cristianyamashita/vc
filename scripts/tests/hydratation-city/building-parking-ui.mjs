// The garages of the buildings on the page: down the ramp, the room below the house,
// its door and the way back from the elevator, and the covered places in front of the
// small blocks. HC_SHOTS is a directory for pictures, HC_LANG picks one language.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const url = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const cases = [['pt', 1280, 800, 'Garagem'], ['en', 960, 640, 'Garage'], ['ja', 960, 640, '駐車場']];
for (const [lang, width, height, word] of cases.filter(([l]) => !process.env.HC_LANG || l === process.env.HC_LANG)) {
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && /WebGL|THREE|shader|Error/i.test(m.text()) && errors.push(m.text()));
  await page.addInitScript(([l, quality]) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality, sound: false, tour: { hidden: true, met: true } }));
  }, [lang, lang === 'pt' ? 'high' : 'low']);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});window.tell=(k)=>act(k);' });
  });
  await page.goto(url);
  await page.waitForSelector('#time:not(:empty)', { timeout: 90000 });
  const shot = async (name) => { await page.waitForTimeout(1500); if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/${name}-${lang}.png` }); };
  await page.evaluate(async () => {
    const { height } = await import('./world.js'), { pits } = await import('./garage-pits.js'), { carports } = await import('./building-parking.js'), { addresses } = await import('./addresses.js');
    Object.assign(game().w, { hour: 12, hourPaused: true, rain: 0, people: [] });
    window.pits = pits, window.ports = carports;
    window.pit = pits.find((q) => q.gap < 1 && addresses.find((a) => a.b === q.b).levels > 4);
    window.avenue = pits.find((q) => q.gap > 1);
    window.stand = (x, z, a = 0) => { const { p, cam } = game(); Object.assign(p, { x, z, a, y: height(x, z), floor: 'G', v: 0, wanted: 0 }); cam.dir = a; cam.yaw = cam.pitch = 0; };
    window.on = (q, n, t, a) => { const o = q.box(n, n, t, t); stand(o.x, o.z, a); };
    window.down = (q) => Math.atan2(q.tz, q.tx), window.inward = (q) => Math.atan2(-q.nz, -q.nx);
  });
  await page.evaluate(() => on(pit, pit.mid, pit.from - 4, down(pit)));
  await shot('ramp');
  await page.evaluate(() => on(pit, pit.mid, pit.middle, inward(pit)));
  await shot('gate');
  await page.evaluate(() => on(pit, pit.deep - 4, pit.middle, inward(pit)));
  await page.waitForFunction(() => game().w.cars.filter((c) => c.home !== undefined && Math.abs(c.y - pit.floor) < 0.1 && Math.hypot(c.x - pit.room.x, c.z - pit.room.z) < 24).length > 2);
  await shot('room');
  const here = await page.evaluate(() => ({ y: game().p.y, floor: pit.floor }));
  assert(Math.abs(here.y - here.floor) < 0.05, 'the player stands on the floor of the garage');
  // In a car
  await page.evaluate(async () => {
    const { w, p } = game(), { vehicle } = await import('./core.js'), q = pit.box(pit.mid, pit.mid, pit.to - 6, pit.to - 6), c = vehicle('shown', 'suv', q.x, q.z, down(pit));
    w.cars.push(c), (c.driver = p.id), stand(q.x, q.z, down(pit));
  });
  await shot('car-ramp');
  await page.evaluate(() => { const c = game().w.cars.find((o) => o.id === 'shown'), q = pit.box(pit.deep - 9, pit.deep - 9, pit.middle, pit.middle); Object.assign(c, { x: q.x, z: q.z, y: pit.floor, a: inward(pit), v: 0 }), stand(q.x, q.z, c.a); });
  await shot('car-room');
  await page.evaluate(() => { const { w } = game(); w.cars = w.cars.filter((c) => c.id !== 'shown'); });
  // Up to the lobby through the door, and down again with the elevator
  await page.evaluate(() => stand(pit.door.x + pit.nx * 1.1, pit.door.z + pit.nz * 1.1, inward(pit)));
  await shot('door');
  await page.keyboard.press('f');
  await page.waitForFunction(() => game().p.floor.startsWith('I:'));
  await page.evaluate(async () => { const { addresses, liftPose } = await import('./addresses.js'); Object.assign(game().p, liftPose(addresses.find((a) => a.b === pit.b), 0, 0, 2)); });
  await page.waitForTimeout(400);
  await page.keyboard.press('f');
  const button = page.locator('[data-floor="garage"]');
  await button.waitFor();
  assert.equal(await button.locator('small').textContent(), word);
  assert(await button.evaluate((b) => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.width > 30; }), 'the button is in the window');
  await shot('panel');
  await button.click();
  await page.waitForFunction(() => game().p.floor === 'G' && Math.abs(game().p.y - pit.floor) < 0.1);
  // The other kinds
  await page.evaluate(() => on(avenue, avenue.mid, avenue.from - 7, down(avenue)));
  await shot('avenue');
  await page.evaluate(() => on(avenue, avenue.mid + 9, avenue.middle, inward(avenue)));
  await shot('bed');
  for (const i of [0, 60]) {
    await page.evaluate((i) => { const c = ports[i]; stand(c.x + 3, c.z + c.facing * 13, (-c.facing * Math.PI) / 2); }, i);
    await shot('carport' + i);
  }
  await page.evaluate(() => { game().w.hour = 23; on(pit, pit.mid, pit.from - 6, down(pit)); });
  await shot('night');
  assert.deepEqual(errors, []);
  await page.close();
}
await browser.close();
console.log('building parking ui ok');
