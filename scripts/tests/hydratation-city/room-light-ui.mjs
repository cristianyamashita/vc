// People indoors are lit by the lamps of the room, not by the hour outside, and
// people on the street still get dark at night.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
try {
  for (const quality of ['high', 'low']) {
    const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript((quality) => localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality, sound: false })), quality);
    await page.route('**/hydratation-city/app.js', async (route) => {
      const response = await route.fetch(), code = await response.text(), next = code.replace('const paused = opening || ', 'const paused = opening || window.hold || ');
      assert.notEqual(next, code);
      await route.fulfill({ response, body: next + '\nwindow.game=()=>({w,p,cam});' });
    });
    await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
    await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
    const places = await page.evaluate(async () => {
      const W = await import('./world.js'), M = await import('./manor-plan.js'), A = await import('./addresses.js'), { villas } = await import('./shore.js');
      window.hold = true;
      Object.assign(game().w, { hourPaused: true, weather: 'clear', cloud: 0, people: [], cars: [] });
      const m = M.manors[0], hall = M.place(m, 0, -5), yard = M.place(m, 0, -22), h = W.buildings.find((b) => b.style === 'house'), v = villas[0];
      const visit = (type, level) => {
        const a = A.addresses.find((o) => o.type === type && level < o.levels), o = A.visitPose(a, level);
        return level ? o : { ...o, x: o.x - a.nx * 2.2, z: o.z - a.nz * 2.2 };
      };
      window.spots = {
        street: { ...yard, y: W.height(yard.x, yard.z), floor: 'G', a: (Math.PI / 2) * m.turn },
        manor: { ...hall, y: m.y, floor: 'H0', a: (Math.PI / 2) * m.turn },
        nova: { x: h.x + 2, z: h.z + 2, y: h.y + 0.16, floor: 'H0', a: 0 },
        beach: { x: v.x + 1, z: v.z + 1, y: v.y + 0.41, floor: 'H0', a: 0 },
        shop: visit('bakery', 0), stock: visit('bakery', 1), office: visit('office', 1),
      };
      return Object.keys(spots);
    });
    for (const place of places) {
      const seen = [];
      for (const hour of [11, 4]) {
        await page.evaluate(([place, hour]) => {
          const { w, p, cam } = game();
          w.hour = hour;
          Object.assign(p, spots[place], { v: 0, vy: 0 });
          Object.assign(cam, { dir: p.a, yaw: 0, pitch: 0.1 });
        }, [place, hour]);
        await page.waitForTimeout(hour === 11 ? 2500 : 800);
        const shot = await page.locator('#city').screenshot(process.env.HC_SHOTS ? { path: `${process.env.HC_SHOTS}/light-${quality}-${place}-${hour}.png` } : {});
        // The back of the player, in the middle of the picture
        seen.push(await page.evaluate(async (data) => {
          const image = new Image();
          image.src = 'data:image/png;base64,' + data;
          await image.decode();
          const c = new OffscreenCanvas(image.width, image.height).getContext('2d');
          c.drawImage(image, 0, 0);
          const d = c.getImageData(image.width * 0.475, image.height * 0.66, image.width * 0.05, image.height * 0.3).data;
          let sum = 0;
          for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
          return sum / (d.length * 0.75);
        }, shot.toString('base64')));
      }
      const [day, night] = seen, share = night / day;
      console.log(`${quality} ${place}: ${day.toFixed(0)} by day, ${night.toFixed(0)} at night`);
      if (place === 'street') assert(share < 0.6, `the street at night has ${share} of the day`);
      else assert(share > (place === 'stock' ? 0.6 : 0.75) && share < 1.3, `${place} at night has ${share} of the day`);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('PASS the lamps of a room light the people in it');
} finally {
  await browser.close();
}
