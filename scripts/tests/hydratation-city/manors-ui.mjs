// On the page: through a villa of Sora, from the front door to the veranda, a
// window, up the stairs and over the rail of the balcony.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { open: 'Abrir porta', close: 'Fechar porta', window: 'Abrir janela', shut: 'Fechar janela', sit: 'Sentar', up: 'Levantar', jump: 'Pular da varanda', house: 'Casa de luxo', living: 'Sala de estar', balcony: 'Varanda', help: 'As casas de luxo de Sora e Laguna também estão abertas' },
  en: { open: 'Open door', close: 'Close door', window: 'Open window', shut: 'Close window', sit: 'Sit down', up: /Stand up|Get up/, jump: 'Jump off the balcony', house: 'Villa', living: 'Living room', balcony: 'Balcony', help: 'The villas of Sora and Laguna are open too' },
  ja: { open: 'ドアを開ける', close: 'ドアを閉める', window: '窓を開ける', shut: '窓を閉める', sit: '座る', up: /立ち上がる|起き上がる/, jump: 'バルコニーから飛び降りる', house: '邸宅', living: 'リビング', balcony: 'バルコニー', help: 'ソラとラグーナの邸宅にも入れます' },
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
  // The model of the house, and the block that stands for it from afar
  await patch('manor-view.js', (s) => s.replace('return { root, leaves, walls };', 'window.model = { root, leaves };\n    return { root, leaves, walls };'));
  await patch('homes.js', (s) => s.replace('    if (hollow === b) return;', '    window.block = () => (bodies.get(b ?? hollow) ?? []).map((o) => { const m = new T.Matrix4(); o.mesh.getMatrixAt(o.index, m); return m.elements[0]; });\n    if (hollow === b) return;'));
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(async (turned) => {
    const W = await import('./world.js'), M = await import('./manor-plan.js');
    window.hold = true;
    const { w, p, cam } = game();
    Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: [] });
    const b = M.manors.find((o) => o.pool && o.turn === turned);
    Object.assign(window, { W, M, b });
    const face = (a) => a + (b.turn < 0 ? Math.PI : 0);
    window.put = (x, z, floor, a) => { const q = M.place(b, x, z); Object.assign(p, { x: q.x, z: q.z, floor, a: face(a), v: 0, vy: 0 }); p.y = floor === 'G' ? W.groundBelow(p) : b.y + (floor === 'H1' ? M.high : 0); cam.dir = p.a; cam.yaw = 0; turn(2); };
    window.walk = (x, z, a) => {
      const q = M.place(b, x, z);
      for (let i = 0; i < 400; i++) {
        const u = q.x - p.x, v = q.z - p.z;
        if (Math.hypot(u, v) < 0.14) { if (a !== undefined) p.a = face(a); cam.dir = p.a; cam.yaw = 0; turn(1); return true; }
        p.a = Math.atan2(v, u);
        turn(1, { go: 1 });
      }
      return false;
    };
  }, lang === 'en' ? -1 : 1);
  return { page, errors };
}
const { PI } = Math;
const use = (page) => page.locator('#use');
const says = (page, text) => use(page).filter({ hasText: text }).waitFor();
const press = async (page) => (await use(page).click(), page.evaluate(() => turn(3)));
const walk = async (page, ...to) => assert(await page.evaluate((to) => walk(...to), to), `stuck on the way to ${to}`);
try {
  await Promise.all([['pt', 960, 640, false], ['en', 844, 390, true], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const say = texts[lang], { page, errors } = await open(lang, width, height, touch);
    const snap = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(700), page.screenshot({ path: `${process.env.HC_SHOTS}/manors-${lang}-${name}.png` }));
    const place = (text) => page.locator('#goal').filter({ hasText: text }).waitFor();
    const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));

    // From afar a block, from nearby a hollow house
    await page.evaluate((PI) => put(0, -90, 'G', PI / 2), PI);
    await page.waitForFunction(() => Math.abs(model.root.position.x - b.x) > 1 || !model.root.visible);
    await page.evaluate((PI) => put(0, b.foot - 3, 'G', PI / 2), PI);
    await page.waitForFunction(() => model.root.visible && Math.abs(model.root.position.x - b.x) < 0.01 && Math.abs(model.root.position.z - b.z) < 0.01 && block().length > 10 && block().every((v) => v === 0));
    await snap('front');
    // Front door, hall and living room
    await walk(page, 0, -10.8, PI / 2);
    await says(page, say.open);
    await press(page);
    await says(page, say.close);
    await walk(page, 0, -7, PI / 2);
    await place(say.house);
    await snap('hall');
    // The camera over the shoulder, among the walls of the house
    await page.evaluate(async () => { const { w, p } = game(); p.owned.push('pistol'); (await import('./core.js')).command(w, p, 'draw-pistol'); });
    await page.locator('#combat').waitFor();
    const drawn = await page.evaluate(() => new Promise((done) => { let n = 0; const f = () => (++n < 5 ? requestAnimationFrame(f) : done(n)); requestAnimationFrame(f); }));
    assert.equal(drawn, 5);
    await snap('armed');
    await page.evaluate(async () => (await import('./core.js')).command(game().w, game().p, 'holster'));
    await walk(page, 0, 1);
    await walk(page, 0, 9, PI / 2);
    await place(say.living);
    // Out to the veranda, on the sofa and back
    await says(page, say.open);
    await press(page);
    await walk(page, 0, 11.4);
    assert.equal(await page.evaluate(() => game().p.floor), 'G');
    await walk(page, -3.2, 11.3, PI);
    await says(page, say.sit);
    await press(page);
    await says(page, say.up);
    await snap('veranda');
    await press(page);
    // A window of the office
    await page.evaluate((PI) => put(-10.75, -9.1, 'H0', -PI / 2), PI);
    await says(page, say.window);
    await press(page);
    await says(page, say.shut);
    await snap('window');
    // Up the stairs and out to the balcony
    await page.evaluate((PI) => put(-4.15, -9.2, 'H0', PI / 2), PI);
    await walk(page, -4.15, -1.6);
    assert.equal(await page.evaluate(() => game().p.floor), 'H1');
    await page.evaluate((PI) => put(0, 9, 'H1', PI / 2), PI);
    await says(page, say.open);
    await press(page);
    await walk(page, 0, 11.6);
    await walk(page, 0, 14.05, PI / 2);
    await place(say.balcony);
    await says(page, say.jump);
    await snap('balcony');
    await fits();
    await press(page);
    assert(await page.evaluate(() => { for (let i = 0; i < 200 && game().p.floor !== 'G'; i++) turn(1); turn(60); const { p } = game(); return p.floor === 'G' && p.y < b.y + 0.3; }));
    assert(await page.evaluate(async (text) => { const { strings } = await import('./strings.js'); return JSON.stringify(strings).includes(text); }, say.help));
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`PASS ${lang} ${width}x${height}: door, hall, veranda, window, stairs and balcony`);
  }));
} finally {
  await browser.close();
}
