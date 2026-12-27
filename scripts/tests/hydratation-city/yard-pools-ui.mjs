// On the page: over the edge of a pool behind a villa, into the water, out of
// it again and onto a sun lounger.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { sit: 'Sentar', up: 'Levantar', help: 'Nas piscinas das casas de Sora e Laguna' },
  en: { sit: 'Sit down', up: /Stand up|Get up/, help: 'The pools behind the villas of Sora and Laguna' },
  ja: { sit: '座る', up: /立ち上がる|起き上がる/, help: 'ソラとラグーナの邸宅のプール' },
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
  // The scene, to know what is drawn and from where
  await patch('wade-view.js', (s) => s.replace('export function waterRings(scene) {', 'export function waterRings(scene) {\n  window.rings = scene;'));
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(async () => {
    const W = await import('./world.js'), Y = await import('./yard-pools.js');
    window.hold = true;
    const { w, p, cam } = game();
    Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: [] });
    Object.assign(window, { W, q: Y.yardPools.find((o) => !o.steps.length), tall: Y.yardPools.find((o) => o.steps.length > 8) });
    window.put = (o, dx, dz, a) => { Object.assign(p, { x: o.x + dx, z: o.z + o.facing * dz, floor: 'G', a, v: 0 }); p.y = W.groundBelow(p); cam.dir = a; cam.yaw = 0; turn(1); };
  });
  return { page, errors };
}
const { PI } = Math;
const says = (page, text) => page.locator('#use').filter({ hasText: text }).waitFor();
const press = async (page) => (await page.locator('#use').click(), page.evaluate(() => turn(3)));
try {
  await Promise.all([['pt', 960, 640, false], ['en', 844, 390, true], ['ja', 390, 780, true]].map(async ([lang, width, height, touch]) => {
    const say = texts[lang], { page, errors } = await open(lang, width, height, touch);
    const snap = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(700), page.screenshot({ path: `${process.env.HC_SHOTS}/yard-pools-${lang}-${name}.png` }));
    const rings = () => page.evaluate(() => rings.children.filter((o) => o.visible && o.geometry?.type === 'RingGeometry' && o.material.opacity < 0.35 && Math.abs(o.position.y - q.level) < 0.06).length);

    // On the stone, dry
    const dry = await page.evaluate((PI) => { put(q, -3, 6.4, (-q.facing * PI) / 2); turn(23, { go: 1 }); const { p } = game(); return { y: p.y - q.top, d: W.depthOf(p), z: Math.abs(p.z - q.z) }; }, PI);
    assert(Math.abs(dry.y) < 0.001 && dry.d === 0 && dry.z > 3.9 && dry.z < 5, JSON.stringify(dry));
    await snap('edge');
    assert.equal(await rings(), 0);
    // In the water up to the chest, with rings around
    const wet = await page.evaluate(() => { turn(90, { go: 1 }); return W.depthOf(game().p); });
    assert(wet > 1.1 && wet < 1.3, String(wet));
    await page.waitForFunction(() => rings.children.some((o) => o.visible && o.geometry?.type === 'RingGeometry' && Math.abs(o.position.y - q.level) < 0.06));
    await snap('water');
    await page.evaluate(() => { game().cam.first = true; });
    await snap('eyes');
    await page.evaluate(() => { game().cam.first = false; });
    // Out of it on the other side
    assert.deepEqual(await page.evaluate(() => { for (let i = 0; i < 300 && W.depthOf(game().p) > 0; i++) turn(1, { go: 1 }); turn(8); const { p } = game(); return [W.depthOf(p), p.y - q.top]; }), [0, 0]);
    // On the lounger
    await page.evaluate(() => put(q, 8, 0, 0));
    await says(page, say.sit);
    await press(page);
    await says(page, say.up);
    assert(await page.evaluate(() => { const { p } = game(), o = q.loungers[1]; return Math.hypot(p.x - o.x, p.z - o.z) < 0.8 && Math.abs(p.y - q.top) < 0.05; }));
    await snap('lounger');
    await press(page);
    // The steps, where the land falls away
    await page.evaluate((PI) => { const o = tall.steps.at(-1); put(tall, o.x - tall.x, (o.z - tall.z) * tall.facing + 1.3, (-tall.facing * PI) / 2); turn(38, { go: 1 }); }, PI);
    assert(await page.evaluate(() => { const { p } = game(); return p.y > tall.steps.at(-1).top + 0.3; }));
    await snap('steps');
    assert(await page.evaluate(async (text) => { const { strings } = await import('./strings.js'); return JSON.stringify(strings).includes(text); }, say.help));
    assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`PASS ${lang} ${width}x${height}: the edge, the water, the lounger and the steps`);
  }));
} finally {
  await browser.close();
}
