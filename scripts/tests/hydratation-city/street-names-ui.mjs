// The name plates in the game itself: they are drawn on the posts, in every
// quality, and they fall and stand up again together with the post.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
// Beside a post of each kind: where to stand and what the post says.
const places = [
  ['signal', 400, 0, 4, ['H9', 'V10']],
  ['pedestrian', 400, 200, 4, ['H10', 'V10']],
  ['lamp', -1472, -1600, 1, ['H1', 'V17']],
  ['corner', 800, 673, 1, ['H53', 'H54', 'V12']],
  ['corner', -3900, 0, 1, ['C', 'H9']],
  ['exit', -3296, -3412, 1, ['C']],
];
try {
  await Promise.all([[960, 640, 'balanced', 'pt'], [390, 780, 'low', 'ja']].map(async ([width, height, quality, lang]) => {
    const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript(([quality, lang]) => {
      localStorage.setItem('app_lang', lang);
      localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality, sound: false }));
    }, [quality, lang]);
    const patch = (file, change) => page.route(`**/hydratation-city/${file}`, async (route) => {
      const response = await route.fetch(), code = await response.text(), next = change(code);
      assert.notEqual(next, code, file);
      await route.fulfill({ response, body: next });
    });
    await patch('app.js', (s) => s + '\nwindow.game=()=>({w,p,cam});');
    await patch('view.js', (s) => s.replace('  const arsenal = weaponView(', '  window.stage = scene;\n  const arsenal = weaponView('));
    // Keep the words of each geometry, to read them back from the scene.
    await patch('street-plates.js', (s) => s.replace('      made.set(key, geometry);', '      geometry.userData.words = list.map((item) => item[0]);\n      made.set(key, geometry);'));
    await page.goto(base);
    await page.waitForSelector('#time:not(:empty)');
    await page.evaluate(() => {
      Object.assign(game().w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: [] });
      // Every set of plates within `r` metres: its words, its foot and which way is up.
      window.plates = (x, z, r) => {
        const list = [];
        stage.traverse((o) => {
          if (!o.geometry?.userData.words) return;
          const m = o.instanceMatrix.array;
          for (let i = 0; i < o.count; i++) {
            const at = m.subarray(i * 16, i * 16 + 16);
            if (Math.hypot(at[12] - x, at[14] - z) < r) list.push({ words: [...o.geometry.userData.words].sort(), x: at[12], y: at[13], z: at[14], up: at[5], shadow: o.castShadow });
          }
        });
        return list;
      };
    });
    for (const [kind, x, z, many, words] of places) {
      const o = await page.evaluate(async ([kind, x, z]) => {
        const { height } = await import('./world.js'), { visitProps } = await import('./roadside.js'), { p } = game();
        Object.assign(p, { x: x + 6, z: z + 3, y: height(x + 6, z + 3), a: 0, v: 0, floor: 'G' });
        let found;
        for (let u = -30; u <= 30; u += 5) for (let v = -30; v <= 30; v += 5)
          visitProps(x + u, z + v, (o) => { if (o.kind === kind && (!found || Math.hypot(o.x - x, o.z - z) < Math.hypot(found.x - x, found.z - z))) found = o; });
        return { id: found.id, x: found.x, y: found.y, z: found.z };
      }, [kind, x, z]);
      await page.waitForFunction(([x, z]) => plates(x, z, 0.1).length, [o.x, o.z]);
      const all = await page.evaluate(([x, z]) => plates(x, z, 26), [x, z]);
      const own = all.filter((s) => s.words.join() === words.join());
      assert(own.length >= many, `${kind}: ${JSON.stringify(all)}`);
      const [here] = await page.evaluate(([x, z]) => plates(x, z, 0.1), [o.x, o.z]);
      assert.deepEqual(here.words, words, kind);
      assert(Math.abs(here.y - o.y) < 0.01 && here.up === 1 && !here.shadow, JSON.stringify(here));
      if (process.env.HC_SHOTS) await page.screenshot({ path: `${process.env.HC_SHOTS}/street-names-${width}-${words.join('-')}.png` });
      // Down with the post, and back once it is repaired.
      await page.evaluate((id) => ((game().w.broken ??= {})[id] = { tick: game().w.tick - 200, a: 0.7 }), o.id);
      await page.waitForFunction(([x, z]) => { const [s] = plates(x, z, 1); return s && Math.abs(s.up) < 0.1; }, [o.x, o.z]);
      await page.evaluate((id) => delete game().w.broken[id], o.id);
      await page.waitForFunction(([x, z]) => plates(x, z, 0.1)[0]?.up === 1, [o.x, o.z]);
    }
    assert.deepEqual(errors, []);
    console.log('PASS', width + '×' + height, quality, lang, 'the plates name both streets and follow their post');
    await page.close();
  }));
} finally {
  await browser.close();
}
