// The way up to a roof on the page: the button and its words in the three
// languages, with keys and by touch, a shot from up there, and the police that
// parks below and climbs after the player.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { callOnPage } from './on-call.mjs';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { up: 'Subir ao telhado', slide: 'Escorregar até o chão', down: 'Descer do telhado', left: 'Policiais restantes', help: 'calha ou escada' },
  en: { up: 'Climb to the roof', slide: 'Slide down', down: 'Climb down', left: 'Officers left', help: 'downpipe or a ladder' },
  ja: { up: '屋根に登る', slide: '滑り降りる', down: '下に降りる', left: '残りの警官', help: '雨どいかはしご' },
};
try {
  await Promise.all([['pt', 960, 640, false], ['en', 844, 390, true], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const say = texts[lang];
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const snap = async (name) => process.env.HC_SHOTS && page.screenshot({ path: `${process.env.HC_SHOTS}/roofs-${lang}-${name}.png` });
    await page.addInitScript((l) => {
      localStorage.setItem('app_lang', l);
      localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false }));
    }, lang);
    // For the pursuit the test turns the clock by hand.
    await page.route('**/hydratation-city/app.js', async (route) => {
      const response = await route.fetch(), code = await response.text();
      const held = code.replace('const paused = opening || ', 'const paused = opening || window.hold || ');
      assert.notEqual(held, code);
      await route.fulfill({ response, body: held + '\nwindow.game=()=>({w,p,cam});window.turn=(n,until)=>{for(let i=0;i<n;i++){step(w,{local:{}});if(until?.())return true;}return !until;};' });
    });
    await page.goto(base);
    await page.waitForSelector('#time:not(:empty)');
    // A house of the city whose downpipe leads up beside the street.
    await page.evaluate(async () => {
      const { w, p, cam } = game(), { buildings } = await import('./world.js'), { crown } = await import('./roofs.js');
      const b = buildings.filter((o) => o.kind === 'compact').sort((u, v) => Math.hypot(u.x, u.z) - Math.hypot(v.x, v.z))[0], [l] = crown(b).ladders;
      window.way = l;
      window.foot = () => {
        delete p.climb;
        Object.assign(p, { floor: 'G', x: l.x + l.nx * 0.6, z: l.z + l.nz * 0.6, y: l.foot, a: Math.atan2(-l.nz, -l.nx), v: 0 });
        Object.assign(cam, { yaw: 0, pitch: 0, first: false });
      };
      Object.assign(w, { hour: 11, hourPaused: true, people: [], cars: w.cars.filter((c) => c.police), jumps: {}, weather: 'clear' });
      p.owned.push('pistol');
      foot();
    });
    const use = page.locator('#use'), button = (text) => use.filter({ hasText: text }).waitFor();
    const press = () => (touch ? page.tap('#use') : page.keyboard.press('f'));
    const fits = async () => assert(await page.evaluate(() => {
      const u = document.querySelector('#use'), r = u.getBoundingClientRect();
      return document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && u.scrollWidth <= u.clientWidth + 1;
    }), 'the page and its button fit');
    // Up, with W or with the stick.
    const box = touch && (await page.locator('#stick').boundingBox());
    const cdp = touch && (await page.context().newCDPSession(page));
    const go = async (on) => {
      if (!touch) return on ? page.keyboard.down('w') : page.keyboard.up('w');
      const x = box.x + box.width / 2, y = box.y + box.height / 2, at = (dy) => [{ x, y: y - dy, id: 1 }];
      if (!on) return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
      return cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(box.height * 0.45) });
    };
    await button(say.up);
    await fits();
    await snap('foot');
    await press();
    await button(say.slide);
    await fits();
    await go(true);
    await page.waitForFunction(() => game().p.y > way.foot + 1.6);
    await snap('climb');
    await page.waitForFunction(() => !game().p.climb && Math.abs(game().p.y - way.top) < 0.4);
    await go(false);
    assert(await page.evaluate(() => game().p.damage || 0) === 0);
    // Something to shoot at from up there, and the way down again.
    await page.evaluate(async () => {
      const { w, p, cam } = game(), { command } = await import('./core.js');
      Object.assign(p, { ...way.land, y: way.top, v: 0, a: Math.atan2(way.nz, way.nx) });
      cam.pitch = -0.25;
      command(w, p, 'draw-pistol');
    });
    await page.locator('#combat').waitFor();
    await button(say.down);
    await fits();
    await snap('gun');
    // A shot is only listed for half a second, less than a frame on a busy computer.
    const ready = await page.evaluate(() => game().p.readyAt ?? 0);
    if (touch) {
      const box = (sel) => page.locator(sel).boundingBox(), jump = await box('#touch [data-key="Space"]');
      for (const sel of ['#combat', '#touch [data-key="KeyW"]', '#stick', '#use']) {
        const b = await box(sel);
        assert(jump.x >= b.x + b.width || b.x >= jump.x + jump.width || jump.y >= b.y + b.height || b.y >= jump.y + jump.height, `the jump button covers ${sel}`);
      }
      await page.tap('#fire');
    }
    else {
      await page.keyboard.press('z');
      await page.keyboard.press('Space');
    }
    await page.waitForFunction((n) => game().p.readyAt > n, ready);
    await page.evaluate(async () => (await import('./core.js')).command(game().w, game().p, 'holster'));
    await press();
    await button(say.slide);
    await page.waitForFunction(() => game().p.climb && game().p.climb.over === undefined && !game().p.climb.down);
    await press();
    await page.waitForFunction(() => !game().p.climb && game().p.y < way.foot + 0.5);
    assert(await page.evaluate(() => game().p.damage || 0) === 0, 'sliding down does not hurt');

    // The police: a car parks below, and an officer comes up.
    await page.evaluate(() => {
      window.hold = true;
      const { w, p, cam } = game();
      Object.assign(p, { ...way.land, y: way.top, v: 0, a: Math.atan2(way.nz, way.nx) });
      Object.assign(cam, { yaw: Math.PI, pitch: -0.35 });
      w.force.desk -= 3; // two are in the car, and one is gone
    });
    await page.evaluate(callOnPage, { away: 60 });
    assert(await page.evaluate(() => turn(2400, () => game().w.people.some((n) => n.officer && n.climb && n.y > way.foot + 1.2))), 'an officer on the downpipe');
    await page.locator('#goal').filter({ hasText: say.left + ' ' }).filter({ hasText: ' / 30' }).waitFor();
    await fits();
    await page.waitForTimeout(500);
    await snap('police');
    assert(await page.evaluate(() => turn(2400, () => game().p.arrest?.stage)), 'arrested on the roof');

    // The help explains it.
    await page.evaluate(() => (window.hold = false));
    await page.evaluate(() => document.querySelector('#help').click());
    await page.locator('dialog p, #content p').filter({ hasText: say.help }).first().waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS roofs on the page', lang, width + '×' + height);
  }));
} finally {
  await browser.close();
}
