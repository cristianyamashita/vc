// On the page: the order to stop, the officer on top of the suspect, and the
// driver who was shot. The seat a bullet looks for is where the driver is drawn.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { callOnPage } from './on-call.mjs';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { stop: 'Pare e levante as mãos', still: 'Não se mexa', tackle: 'derrubar você', ground: 'No chão', fire: 'eles atiram', hands: 'Mãos para cima', dead: 'Motorista morto', help: 'derrubam você no chão', gun: 'Um tiro no motorista' },
  en: { stop: 'Stop and put your hands up', still: 'Do not move', tackle: 'bring you down', ground: 'On the ground', fire: 'they shoot', hands: 'Hands up', dead: 'Driver down', help: 'throw you to the ground', gun: 'One shot at the driver' },
  ja: { stop: '止まって手を上げろ', still: '動くな', tackle: '取り押さえ', ground: '伏せていろ', fire: '撃つぞ', hands: '両手を上げろ', dead: '運転手死亡', help: '地面に倒して', gun: '1発で十分' },
};
async function open(lang, width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((l) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: false }));
  }, lang);
  const patch = (file, change) => page.route(`**/hydratation-city/${file}`, async (route) => {
    const response = await route.fetch(), code = await response.text(), next = change(code);
    assert.notEqual(next, code, file);
    await route.fulfill({ response, body: next });
  });
  // The test turns the clock by hand, so a slow computer gives the same result.
  await patch('app.js', (s) => s.replace('const paused = opening || ', 'const paused = opening || window.hold || ') +
    '\nwindow.game=()=>({w,p,cam});window.turn=(n,input={},until)=>{for(let i=0;i<n;i++){step(w,{local:input});if(until?.())return true;}return !until;};');
  await patch('models.js', (s) => s.replace('export function slump(g, amount) {', 'export function slump(g, amount) {\n  (window.drivers ??= new Map()).set(g.parent, { g, amount });'));
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)');
  await page.evaluate(async () => {
    window.hold = true;
    const { w, p, cam } = game(), { height } = await import('./world.js');
    Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [] });
    w.cars = []; delete w.market;
    w.force.lost = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    Object.assign(p, { x: -600, z: 14.5, y: height(-600, 14.5), a: 0, floor: 'G', v: 0, cash: 500 });
    Object.assign(cam, { yaw: 0, pitch: 0, first: false });
  });
  return { page, errors };
}
const goal = (page, text) => page.locator('#goal').filter({ hasText: text }).waitFor();
const turn = (page, n, input, code) => page.evaluate(([n, input, c]) => turn(n, input, c && eval(c)), [n, input, code]);
try {
  await Promise.all([['pt', 960, 640, false], ['en', 844, 390, true], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const say = texts[lang], { page, errors } = await open(lang, width, height, touch);
    const snap = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(250), page.screenshot({ path: `${process.env.HC_SHOTS}/takedown-${lang}-${name}.png` }));
    const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));
    await page.evaluate(callOnPage, { away: 45 });
    // Standing still, and then walking on in front of the officers.
    assert(await turn(page, 1500, {}, "()=>game().p.pursuit?.order==='stop'"));
    await goal(page, say.still);
    await turn(page, 25, { go: 1 });
    await goal(page, say.stop);
    assert(await page.evaluate(() => game().w.people.some((n) => n.duty === game().p.id && n.weapon)));
    await fits();
    await snap('order');
    assert(await turn(page, 200, { go: 1 }, "()=>game().p.pursuit?.order==='tackle'"));
    await goal(page, say.tackle);
    assert(await turn(page, 300, { go: 1 }, '()=>!!game().p.fall'));
    await turn(page, 5, { go: 1 });
    await snap('tackle');
    assert(await turn(page, 60, { go: 1 }, "()=>game().p.arrest?.stage==='floor'"));
    await turn(page, 34);
    await goal(page, say.ground);
    assert(await page.evaluate(() => { const { w, p } = game(); return p.fall && w.people.some((n) => n.escort === p.id && n.task === 'floor'); }));
    await fits();
    await snap('floor');
    assert(await turn(page, 120, {}, "()=>game().p.arrest?.stage==='hands'"));
    await goal(page, say.hands);
    await turn(page, 20);
    await snap('hands');
    // A runner who got away once more.
    await page.evaluate(() => {
      const { w, p } = game();
      delete p.arrest;
      delete p.fall;
      w.people = [];
      w.cars = []; delete w.market;
    });
    await page.evaluate(callOnPage, { away: 45 });
    assert(await turn(page, 1500, {}, "()=>game().p.pursuit?.order==='stop'"));
    await page.evaluate(() => (game().p.pursuit.defied = 400));
    await turn(page, 14, { go: 1, run: 1 });
    await goal(page, say.fire);
    await snap('fire');

    // The driver of a car, through the window.
    await page.evaluate(async () => {
      const { w, p, cam } = game(), { vehicle } = await import('./core.js'), { height } = await import('./world.js'), { standDown } = await import('./police.js');
      standDown(w, p);
      for (const key of ['pursuit', 'fall', 'arrest', 'damage']) delete p[key];
      const at = (x, z) => ({ x, z, y: height(x, z) });
      w.people = [];
      w.cars = [{ ...vehicle('test', 'sport', -600, 3.4, 0), ...at(-600, 3.4), ai: true, v: 6, damage: 0 }]; delete w.market;
      p.owned.push('pistol');
      Object.assign(p, { ...at(-600, 12), a: -Math.PI / 2, v: 0, floor: 'G', weapon: 'pistol', readyAt: 0 });
      Object.assign(cam, { yaw: 0, pitch: 0 });
      const [c] = w.cars;
      window.aim = () => (p.a = Math.atan2(c.z + 0.39 - p.z, c.x - p.x), Math.atan2(c.y + 1.15 - p.y - 1.58, Math.hypot(c.x - p.x, c.z + 0.39 - p.z)));
      cam.pitch = aim();
    });
    await page.waitForFunction(() => window.drivers?.size);
    await page.evaluate(() => turn(1, { brake: -1, lift: aim() / 1.48 }));
    assert(await page.evaluate(() => { const { w } = game(); return w.cars[0].slain === w.tick && w.shots.at(-1).driver && !w.cars[0].wreck; }));
    await page.locator('#reticle').filter({ hasText: say.dead }).waitFor();
    await fits();
    await page.evaluate(() => {
      const { w, p, cam } = game();
      turn(120);
      const [c] = w.cars;
      delete p.weapon;
      Object.assign(p, { x: c.x + 1.6, z: c.z + 3.6, a: Math.atan2(-3.2, -1.6) });
      Object.assign(cam, { yaw: 0, pitch: -0.05, first: true });
    });
    await page.waitForFunction(() => [...window.drivers.values()].some((d) => d.amount === 1));
    await snap('driver');
    // Taking it leaves the body beside the car.
    await page.evaluate(async () => {
      const { w, p, cam } = game(), { command } = await import('./core.js');
      delete p.pursuit;
      cam.first = false;
      if (command(w, p, 'use') !== 'ok') throw Error('cannot take it');
      turn(40);
      if (w.cars[0].slain !== undefined || !w.people.some((n) => n.once && n.fall.fatal)) throw Error('no body');
    });
    await snap('taken');
    // The help knows the new rules.
    const help = await page.evaluate(async (l) => { const { strings } = await import('./strings.js'), i = ['en', 'pt', 'ja'].indexOf(l); return [strings.pursuits[i], strings.gunHelp[i]]; }, lang);
    assert(help[0].includes(say.help) && help[1].includes(say.gun), lang);

    // Every model has its driver where the simulation expects them.
    if (lang === 'pt') {
      const seats = await page.evaluate(async () => {
        const { w, p, cam } = game(), { vehicle, command } = await import('./core.js'), { height } = await import('./world.js'), { seatOf } = await import('./drivers.js');
        const { neighborhoodModels, premiumModels } = await import('./drivetrain.js');
        const three = await import('three');
        const types = [...new Set(['car', 'taxi', 'suv', 'vezel', 'sport', 'tesla', 'model3', 'modely', 'cybertruck', 'lancer', 'supra', 'gtr', 'rx7', 'lamborghini', 'ferrari', 'hilux', 'boxTruck', ...Object.keys(neighborhoodModels), ...Object.keys(premiumModels)])];
        const out = [];
        delete p.pursuit;
        w.people = [];
        Object.assign(p, { x: -600, z: 14.5, y: height(-600, 14.5), v: 0 });
        for (const type of types) {
          const c = { ...vehicle('seat-' + type, type, -600, 8, 0), y: height(-600, 8), floor: 'G', ai: true, v: 0, damage: 0 };
          for (const o of w.cars) if (o.driver) delete o.driver;
          w.cars = [c]; delete w.market;
          window.drivers.clear();
          for (let i = 0; i < 60 && !window.drivers.size; i++) await new Promise((r) => setTimeout(r, 50));
          const [[body, d] = []] = window.drivers;
          if (!d) { out.push({ type, none: true }); continue; }
          // The size of the body as it is drawn, in the frame of the car.
          const box = new three.Box3();
          body.updateMatrixWorld(true);
          const back = body.matrixWorld.clone().invert();
          d.g.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(back)); } });
          const s = seatOf(c), mid = box.getCenter(new three.Vector3());
          out.push({ type, z: +(mid.z - s.z).toFixed(2), rear: +(s.x - s.long - box.min.x).toFixed(2), head: +(s.high - box.max.y).toFixed(2), top: +box.max.y.toFixed(2), chest: +(box.min.x + 0.2 - s.x).toFixed(2) });
        }
        return out;
      });
      for (const s of seats) assert(!s.none && Math.abs(s.z) < 0.16 && s.head > -0.12 && Math.abs(s.chest) < 0.45, JSON.stringify(s));
      console.log('PASS', seats.length, 'models have the driver where a bullet looks for them');
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS the approach and the driver on the page', lang, width + '×' + height);
  }));
} finally {
  await browser.close();
}
