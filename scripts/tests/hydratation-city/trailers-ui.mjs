// On the page: up the steps of a trailer, in through its door, the real street
// behind the windows, the bedroom with its bed, and out again.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { enter: 'Entrar', leave: 'Sair do prédio', open: 'Abrir porta', close: 'Fechar porta', lie: 'Deitar', sit: 'Sentar', up: 'Levantar', place: 'Trailer', help: 'Os trailers de Porto' },
  en: { enter: 'Enter building', leave: 'Go outside', open: 'Open door', close: 'Close door', lie: 'Lie down', sit: 'Sit down', up: /Stand up|Get up/, place: 'Trailer', help: 'The trailers of Porto' },
  ja: { enter: '建物に入る', leave: '外に出る', open: 'ドアを開ける', close: 'ドアを閉める', lie: /横になる|寝転|ベッド/, sit: '座る', up: /立ち上がる|起き上がる/, place: 'トレーラーハウス', help: 'ポルト、ノリ、デルタ、ノヴァのトレーラーハウス' },
};
const { PI } = Math;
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
  await patch('resort-view.js', (s) => s.replace('  function leave() {', '  window.outside = { panorama, sides: sides.slice(0, 2), corners };\n  function leave() {'));
  await patch('visit-view.js', (s) => s.replace('const looks = vans.build(group, room);', 'const looks = vans.build(group, room);\n      window.inside = group;'));
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(async (facing) => {
    const W = await import('./world.js'), A = await import('./addresses.js');
    window.hold = true;
    const { w, p, cam } = game();
    Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: [] });
    const list = W.buildings.filter((o) => o.trailer && o.facing === facing), b = list.reduce((q, o) => (o.trailer.steps.length > q.trailer.steps.length ? o : q)), a = A.addresses.find((o) => o.b === b);
    Object.assign(window, { W, A, a, b });
    const go = (x, z, n) => {
      for (let i = 0; i < n; i++) {
        const u = x - p.x, v = z - p.z;
        if (Math.hypot(u, v) < 0.12) return true;
        p.a = Math.atan2(v, u);
        turn(1, { go: 1 });
      }
      return false;
    };
    const look = (angle) => { p.a = angle; cam.dir = angle; cam.yaw = 0; turn(1); return true; };
    // On the lot, `v` metres in front of the middle, and in the room
    window.walkOut = (u, v, angle) => go(b.x + b.facing * u, b.z + b.facing * v, 500) && look(b.facing * angle);
    window.walk = (x, z, angle) => go(a.cx + a.nz * x + a.nx * z, a.cz - a.nx * x + a.nz * z, 300) && (angle === undefined || look(Math.atan2(a.nz * Math.sin(angle), a.nz * Math.cos(angle))));
    const start = Math.abs(b.trailer.steps.at(-1).z - b.z) + 2;
    Object.assign(p, { x: b.x, z: b.z + b.facing * start, floor: 'G', a: (-b.facing * Math.PI) / 2, v: 0, vy: 0 });
    p.y = W.groundBelow(p);
    look(p.a);
  }, lang === 'en' ? -1 : 1);
  return { page, errors };
}
const use = (page) => page.locator('#use');
const says = (page, text) => use(page).filter({ hasText: text }).waitFor();
const press = async (page) => (await use(page).click(), page.evaluate(() => turn(3)));
const walk = async (page, ...to) => assert(await page.evaluate((to) => walk(...to), to), `${JSON.stringify(await page.evaluate(() => A.local(a, game().p.x, game().p.z)))}: stuck on the way to ${to}`);
try {
  await Promise.all([['pt', 960, 640, false], ['en', 844, 390, true], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const say = texts[lang], { page, errors } = await open(lang, width, height, touch);
    const snap = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(700), page.screenshot({ path: `${process.env.HC_SHOTS}/trailers-${lang}-${name}.png` }));
    const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));
    await snap('front');
    // Up to the door
    assert(await page.evaluate((PI) => walkOut(0, b.d / 2 + 0.55, -PI / 2), PI));
    assert(await page.evaluate(() => Math.abs(game().p.y - b.trailer.steps[0].top) < 0.02), 'on the landing');
    await says(page, say.enter);
    await press(page);
    await page.locator('#goal').filter({ hasText: say.place }).waitFor();
    // The room of this trailer, and the city from two of its corners
    await page.waitForFunction(() => window.inside?.visible && Math.abs(inside.position.x - a.cx) < 0.01 && outside.panorama.visible && outside.sides.every((o) => o.ready >= 0 && o.face === 6));
    const seen = await page.evaluate(() => ({ corners: outside.corners.value, at: outside.sides.map((o) => [o.next.x - b.x, o.next.y - b.trailer.level, o.next.z - b.z]), box: outside.panorama.geometry.parameters.width, half: [b.w / 2, b.d / 2], facing: b.facing }));
    assert.equal(seen.corners, 1);
    for (const [i, [x, y, z]] of seen.at.entries()) {
      const s = (i ? -1 : 1) * seen.facing;
      assert(x * s > seen.half[0] + 0.5 && z * s > seen.half[1] + 0.5 && Math.abs(y - 1.6) < 1e-6, JSON.stringify(seen));
    }
    // All of the picture is nearer than the end of the view.
    assert(seen.box * Math.sqrt(3) / 2 < 36, 'the corners of the picture are cut off');
    await says(page, say.leave);
    await snap('living');
    // The sofa
    await walk(page, 0.95, -1.45, PI / 2);
    await says(page, say.sit);
    await press(page);
    await says(page, say.up);
    await snap('sofa');
    await press(page);
    // Through the bedroom door to the bed
    const bed = await page.evaluate(() => A.visit(game().p.floor).doors[0].x);
    await walk(page, bed + 0.7, -2, PI);
    await says(page, say.open);
    await press(page);
    await says(page, say.close);
    await walk(page, bed - 0.6, -2);
    await walk(page, await page.evaluate(() => { const o = A.visit(game().p.floor).items.find((q) => q.kind === 'kingbed'); return o.x + o.w / 2 + 0.4; }), -2.2, PI);
    await says(page, say.lie);
    await press(page);
    await says(page, say.up);
    await snap('bed');
    await press(page);
    await walk(page, bed - 0.55, -2);
    await walk(page, bed + 0.7, -2);
    // Out again, down the steps, and the pictures of the city are released
    await walk(page, 0, -1.4, PI / 2);
    await says(page, say.leave);
    await press(page);
    assert(await page.evaluate(() => game().p.floor === 'G' && Math.abs(game().p.y - b.trailer.steps[0].top) < 0.02), 'outside on the landing');
    await page.waitForFunction(() => !outside.panorama.visible && outside.sides.every((o) => !o.targets.length));
    assert(await page.evaluate((PI) => walkOut(0, Math.abs(b.trailer.steps.at(-1).z - b.z) + 1.5, PI / 2), PI));
    assert(await page.evaluate(() => !game().p.damage && Math.abs(game().p.y - W.height(game().p.x, game().p.z)) < 0.05), 'down on the lawn');
    await snap('lawn');
    // In the help as well
    await page.keyboard.press('?');
    await page.locator('dialog[open]').filter({ hasText: say.help }).waitFor();
    await fits();
    assert.deepEqual(errors, [], lang);
    console.log(`PASS trailers ${lang}`);
    await page.close();
  }));
} finally {
  await browser.close();
}
