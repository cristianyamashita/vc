// On the page: lying on a bed and sitting on a sofa of somebody else, a bench in
// the street, the doors between rooms, and the holes of the bullets, which go
// along with the door or the car they are in and are gone after some minutes.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { lie: 'Deitar', up: 'Levantar', cover: 'Cobrir com o edredom', bare: 'Tirar o edredom', sit: 'Sentar', open: 'Abrir porta', close: 'Fechar porta', help: ['junto a qualquer cama', 'As balas deixam furos', 'de um bloco para o outro'] },
  en: { lie: 'Lie down', up: 'Get up', cover: 'Get under the quilt', bare: 'Push the quilt off', sit: 'Sit down', stand: 'Stand up', open: 'Open door', close: 'Close door', help: ['by any bed', 'Bullets leave holes', 'from one block to the next'] },
  ja: { lie: '横になる', up: '起き上がる', cover: '布団をかける', bare: '布団をはぐ', sit: '座る', stand: '立ち上がる', open: 'ドアを開ける', close: 'ドアを閉める', help: ['ベッドのそばで', '弾の穴が残り', '隣の棟へ'] },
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
  await patch('app.js', (s) => s.replace('const paused = opening || ', 'const paused = opening || window.hold || ') +
    '\nwindow.game=()=>({w,p,cam});window.turn=(n,input={})=>{for(let i=0;i<n;i++)step(w,{local:input});};');
  await patch('weapon-view.js', (s) => s.replace('const marks = bulletMarks(scene)', 'const marks = window.marks = bulletMarks(scene)'));
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(async () => {
    const A = await import('./addresses.js');
    window.hold = true;
    const { w, p } = game();
    Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: [] });
    p.owned.push('pistol');
    window.enter = (type, level, kind, nth = 0) => {
      for (const a of A.addresses) {
        if (a.type !== type || a.levels <= level) continue;
        const r = A.visit('I:' + a.id + ':' + level), o = (kind === 'leaf' ? r.doors : r.items.filter((o) => o.kind === kind))[nth];
        if (o) return { r, o };
      }
    };
    // The same, seen from its front, or from a free side of a door
    window.face = (e, far) => {
      const { r, o } = e, { cx, cz, nx, nz } = r.a, [u, v] = o.swing ?? [-o.fx, -o.fz];
      const free = (s) => { const x = o.x - s * u * far, z = o.z - s * v * far; return !A.blocked(r, cx + nz * x + nx * z, cz - nx * x + nz * z, 0.3, false, A.floorY(r.level)); };
      const s = o.swing && !free(1) ? -1 : 1;
      stand(e, Math.atan2(s * v, s * u), far);
    };
    // In front of something, `far` metres away and looking at it
    window.stand = ({ r, o }, a, far) => {
      const { cx, cz, nx, nz } = r.a, x = o.x - Math.cos(a) * far, z = o.z - Math.sin(a) * far;
      Object.assign(p, { x: cx + nz * x + nx * z, z: cz - nx * x + nz * z, y: A.floorY(r.level), floor: r.floor, v: 0, vy: 0 });
      p.a = Math.atan2(-nx * Math.cos(a) + nz * Math.sin(a), nz * Math.cos(a) + nx * Math.sin(a));
      turn(1);
    };
  });
  return { page, errors };
}
const use = (page) => page.locator('#use');
const says = (page, text) => use(page).filter({ hasText: text }).waitFor();
const press = async (page) => (await use(page).click(), page.evaluate(() => turn(3)));
const marks = (page) => page.evaluate(() => window.marks.marks().map((m) => ({ kind: m.kind, on: !!m.on, moves: !!m.piece?.moves, floor: m.floor })));
// One shot every few frames, so that each one is drawn.
async function fire(page, turns) {
  for (const [a, lift] of turns) {
    await page.evaluate(([a, lift]) => {
      const { p } = game(), was = p.a;
      Object.assign(p, { weapon: 'pistol', readyAt: 0, a: p.a + a });
      turn(1, { brake: -1, lift });
      p.a = was;
    }, [a, lift]);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }
  await page.waitForTimeout(150);
}
try {
  await Promise.all([['pt', 960, 640, false], ['en', 844, 390, true], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const say = { stand: texts[lang].up, ...texts[lang] }, { page, errors } = await open(lang, width, height, touch);
    const snap = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(500), page.screenshot({ path: `${process.env.HC_SHOTS}/furniture-${lang}-${name}.png` }));
    const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));
    const at = () => page.evaluate(() => { const { w, p } = game(), act = w.gestures?.[p.lot]; return { pose: act?.pose, seated: !!act || !!p.rest }; });

    // The bed and the sofa of somebody else
    await page.evaluate(() => face(enter('town', 1, 'kingbed'), 1.45));
    await says(page, say.lie);
    await press(page);
    await says(page, say.up);
    assert.equal((await at()).pose, 'sleep');
    await fits();
    await snap('bed');
    // Under the quilt with G, and out of it
    const second = (text) => page.locator('#passenger').filter({ hasText: text }).waitFor(), covered = () => page.evaluate(() => { const { w, p } = game(); return !!w.gestures[p.lot].covered; });
    await second(say.cover);
    await page.keyboard.press('g');
    await second(say.bare);
    assert(await covered());
    await fits();
    await snap('quilt');
    await page.locator('#passenger').click();
    await second(say.cover);
    assert(!(await covered()));
    await press(page);
    assert(!(await at()).seated);
    await page.evaluate(() => face(enter('town', 0, 'sofa3'), 0.85));
    await says(page, say.sit);
    await press(page);
    await says(page, say.stand);
    await snap('sofa');
    await press(page);
    assert(!(await at()).seated);

    // A door: open, close, and shut again behind the person
    const door = () => page.evaluate(() => { const { w, p } = game(); return w.roomDoors[p.floor] ?? []; });
    await page.evaluate(() => face(enter('town', 1, 'leaf', 0), 0.95));
    await says(page, say.open);
    assert.deepEqual(await door(), []);
    // Three shots go into the closed door and stay in it when it swings.
    await fire(page, [[0, 0.05], [0.12, 0], [-0.12, -0.05]]);
    await page.evaluate(() => { const { w, p } = game(); delete p.weapon; Object.assign(w, { people: [], cars: [] }); delete p.wanted; turn(1); });
    let list = await marks(page);
    assert.equal(list.length, 3, JSON.stringify(list));
    assert(list.every((m) => m.kind === 'wood' && m.moves), JSON.stringify(list));
    await snap('door-shut');
    await says(page, say.open);
    await press(page);
    await says(page, say.close);
    assert.deepEqual(await door(), [0]);
    await page.waitForTimeout(700);
    assert.equal((await marks(page)).length, 3);
    await snap('door-open');
    // Walking through it, and closing it from the other side
    const side = () => page.evaluate(() => { const { p } = game(); return [p.x, p.z]; });
    const from = await side();
    await page.evaluate(() => turn(40, { go: 1 }));
    const to = await side();
    assert(Math.hypot(to[0] - from[0], to[1] - from[1]) > 1.5, 'the open door lets through');

    // The wall of the same room
    await page.evaluate(() => { face(enter('town', 0, 'sofa3'), 0); const { p } = game(); p.a += 0.3; });
    const before = (await marks(page)).length;
    await fire(page, [[0, 0.2], [0.05, 0.25]]);
    list = await marks(page);
    assert(list.length >= 1 && list.length - before <= 2 && list.slice(before).every((m) => m.kind), JSON.stringify(list));

    // A bench in the street, and a parked car
    await page.evaluate(async () => {
      const { benches } = await import('./places.js'), { height } = await import('./world.js'), { vehicle } = await import('./core.js');
      const { w, p } = game(), b = benches.find((b) => Math.abs(b.x) < 700) ?? benches[0];
      delete p.weapon;
      Object.assign(p, { floor: 'G', x: b.x + Math.cos(b.a) * 0.9, z: b.z + Math.sin(b.a) * 0.9, a: b.a + Math.PI, v: 0 });
      p.y = height(p.x, p.z);
      window.car = { ...vehicle('test', 'sport', -600, 9, 0), y: height(-600, 9), a: 0 };
      turn(1);
    });
    await says(page, say.sit);
    await press(page);
    await says(page, say.stand);
    await snap('bench');
    await press(page);
    await page.evaluate(async () => {
      const { w, p, cam } = game(), { height } = await import('./world.js');
      w.people = [];
      w.cars = [car]; delete w.market;
      Object.assign(p, { x: -600, z: 14.5, y: height(-600, 14.5), a: -Math.PI / 2, floor: 'G', v: 0 });
      Object.assign(cam, { yaw: 0, pitch: 0 });
      turn(1);
    });
    await page.waitForTimeout(1500);
    await fire(page, [[-0.15, -0.13], [0.15, -0.13]]);
    list = (await marks(page)).filter((m) => m.on);
    assert(list.length >= 2, JSON.stringify(list));
    await snap('car');

    // A shot into the river leaves nothing on the water.
    const still = async () => (await marks(page)).filter((m) => !m.on).length, count = await still();
    await page.evaluate(async () => {
      const { p } = game(), { height } = await import('./world.js');
      Object.assign(p, { x: 0, z: 14, y: height(0, 14), a: Math.PI / 2, floor: 'G' });
      turn(1);
    });
    await page.waitForTimeout(600);
    await fire(page, [[0, -0.12]]);
    assert.equal(await still(), count);

    // After three minutes they are forgotten.
    await page.evaluate(() => { const { w, p } = game(); delete p.weapon; delete p.wanted; w.people = []; w.tick += 5500; w.shots = []; });
    await page.waitForFunction(() => window.marks.marks().length === 0);

    const help = await page.evaluate(async (l) => { const { strings } = await import('./strings.js'), i = ['en', 'pt', 'ja'].indexOf(l); return [strings.furnitureHelp[i], strings.gunHelp[i], strings.resortHelp[i]]; }, lang);
    help.forEach((text, i) => assert(text.includes(say.help[i]), text));
    await page.evaluate(() => (window.hold = false));
    await page.keyboard.press('?');
    await page.locator('dialog[open]').filter({ hasText: say.help[0] }).waitFor();
    await fits();
    assert.deepEqual(errors, []);
    console.log('PASS', lang, `${width}x${height}`, 'bed, sofa, bench, door and bullet marks');
    await page.close();
  }));
} finally {
  await browser.close();
}
