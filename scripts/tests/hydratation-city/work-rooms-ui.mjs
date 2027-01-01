// Offices, the hospital and the garages in the browser: the city on all four sides of
// the building, made on the way in and given back on the way out.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
page.setDefaultTimeout(15000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const hook = (file, change) =>
  page.route('**/' + file, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: change(await response.text()) });
  });
await hook('app.js', (body) => body + '\nwindow.game=()=>({w,p,cam,settings});');
await hook('view.js', (body) => body.replace('retail.finish(scene);', 'retail.finish(scene);window.city={retail,gpu,scene};'));
await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
await page.waitForSelector('#time:not(:empty)');
const go = (type, level, used = '', ready = '0,0', hold = 400) =>
  page.evaluate(async ([type, level, used, ready, hold]) => {
    const { addresses, visitPose, workKind } = await import('./addresses.js'), { p } = game();
    const a = type && addresses.find((a) => workKind(a, level) === type && a.levels > level);
    Object.assign(p, type ? visitPose(a, level) : visitPose(addresses.find((a) => a.type === 'office'), -1));
    await new Promise((r) => setTimeout(r, hold));
    const sky = city.scene.children.find((o) => o.material?.uniforms?.ahead), { uniforms: u } = sky.material;
    const sides = () => ['ahead', 'behind', 'lhs', 'rhs'].filter((k) => u[k].value).join();
    // The pictures of the left and the right side take a few frames more.
    for (let i = 0; i < 60 && (sides() !== used || u.ready.value.toArray().join() !== ready); i++) await new Promise((r) => setTimeout(r, 100));
    return { shown: sky.visible, sides: sides(), ready: u.ready.value.toArray().join(), cubes: city.gpu.info.memory.textures };
  }, [type, level, used, ready, hold]);
const outside = await go(null, 0);
assert.equal(outside.shown, false);
assert.equal(outside.sides, '');
for (const [type, level, sides, ready] of [['office', 3, 'ahead,behind,lhs,rhs', '1,1'], ['office', 0, 'ahead,behind,lhs,rhs', '1,1'], ['clinic', 4, 'ahead,behind,lhs,rhs', '1,1'], ['precinct', 2, 'ahead,behind,lhs,rhs', '1,1'], ['terminal', 0, 'ahead', '0,0'], ['rental', 0, 'ahead', '0,0'], ['racing', 0, 'ahead', '0,0'], ['mechanic', 0, 'ahead', '0,0'], ['cargo', 0, 'ahead', '0,0'], ['contraband', 0, 'ahead', '0,0']]) {
  const o = await go(type, level, sides, ready);
  assert.deepEqual([o.shown, o.sides, o.ready], [true, sides, ready], type);
}
// Once everything has been made, going in and out again keeps nothing more.
const around = async () => {
  for (const [type, level, sides, ready] of [['office', 3, 'ahead,behind,lhs,rhs', '1,1'], ['clinic', 4, 'ahead,behind,lhs,rhs', '1,1'], ['terminal', 0, 'ahead', '0,0']]) await go(type, level, sides, ready);
  return go(null, 0, '', '0,0', 1500);
};
const [first, second, third] = [await around(), await around(), await around()];
assert.equal(third.sides, '');
assert.ok(third.cubes <= Math.max(first.cubes, second.cubes) + 12, [first, second, third].map((o) => o.cubes).join());
assert.deepEqual(errors, []);
await browser.close();
console.log('work-rooms-ui ok', [outside, first, second, third].map((o) => o.cubes).join());
