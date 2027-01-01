// On the page, in a villa: the piano with its letters and its pieces, the stereo that
// stays on around the house, and a game at the pool table.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }));
const base = (process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/';
const texts = {
  pt: { play: 'Tocar piano', stereo: 'Aparelho de som', pool: 'Jogar sinuca', mate: 'Contra', piece: 'Tocar música' },
  en: { play: 'Play the piano', stereo: 'Stereo', pool: 'Play pool', mate: 'Against', piece: 'Play piece' },
  ja: { play: 'ピアノを弾く', stereo: 'オーディオ', pool: 'ビリヤードをする', mate: 'と対戦', piece: '曲を弾く' },
};
async function open(lang, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((l) => {
    localStorage.setItem('app_lang', l);
    localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'balanced', sound: true, music: false, voices: false, welcomed: true, tour: { hidden: true, met: true } }));
  }, lang);
  await page.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace('const paused = opening || ', 'const paused = opening || window.hold || ') +
      '\nwindow.game=()=>({w,p,cam,pool,piano,onAir,station,audio});window.turn=(n,input={})=>{for(let i=0;i<n;i++)step(w,{local:input});};' });
  });
  await page.goto(base);
  await page.waitForSelector('#time:not(:empty)', { timeout: 40000 });
  await page.evaluate(async () => {
    const M = await import('./manor-plan.js');
    document.querySelector('#modal[open]')?.close();
    window.hold = true;
    const { w, p, cam } = game(), b = M.manors.find((o) => o.pool && o.turn === 1);
    Object.assign(w, { hour: 11, hourPaused: true, weather: 'clear', people: [], cars: [] });
    window.put = (x, z, a, level = 0) => {
      const q = M.place(b, x, z);
      Object.assign(p, { x: q.x, z: q.z, y: b.y + level * M.high, floor: 'H' + level, a, v: 0, vy: 0 });
      cam.dir = a;
      cam.yaw = 0;
      turn(1);
    };
  });
  return { page, errors };
}
try {
  await Promise.all([['pt', 960, 640], ['en', 1280, 800], ['ja', 900, 600]].map(async ([lang, width, height]) => {
    const say = texts[lang], { page, errors } = await open(lang, width, height), key = (k) => page.keyboard.press(k);
    const snap = async (name) => process.env.HC_SHOTS && (await page.waitForTimeout(900), page.screenshot({ path: `${process.env.HC_SHOTS}/leisure-${lang}-${name}.png` }));
    const more = page.locator('#passenger'), fits = async () => assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth));

    // ---------------------------------------------------------------- Piano
    await page.evaluate(() => put(-0.4, 8.6, Math.PI + 0.35));
    await snap('legs');
    await page.evaluate(() => put(-2.3, 7.2, Math.PI));
    await key('f');
    await page.evaluate(() => turn(2));
    await more.filter({ hasText: say.play }).waitFor();
    await key('g');
    await page.locator('#piano').waitFor();
    await fits();
    await page.keyboard.down('KeyC');
    await page.keyboard.down('KeyE');
    assert.deepEqual(await page.locator('.piano-keys .on').evaluateAll((l) => l.map((o) => +o.dataset.note)), [52, 64]);
    await page.keyboard.up('KeyC');
    await page.keyboard.up('KeyE');
    assert.equal(await page.locator('.piano-keys .on').count(), 0);
    const box = await page.locator('.piano-keys [data-note="60"]').boundingBox();
    await page.mouse.move(box.x + 4, box.y + box.height - 8);
    await page.mouse.down();
    await page.locator('.piano-keys [data-note="60"].on').waitFor();
    await page.mouse.up();
    await key('Space');
    await page.locator('.piano-keys .on').first().waitFor();
    await page.waitForFunction(() => game().cam.pianist);
    await snap('piano');
    // The notes are the recordings, all of them decoded.
    await page.waitForFunction(async () => {
      const { sound } = await import('./sound-bank.js'), ctx = game().audio.context();
      return Array.from({ length: 18 }, (_, i) => String(28 + 4 * i)).every((id) => sound(ctx, 'piano', id)?.numberOfChannels === 2);
    });
    await key('ArrowDown');
    assert.equal(await page.locator('.piano-bar select').inputValue(), 'elise');
    await key('Escape');
    assert(await page.locator('#piano').isHidden());
    await key('g');
    await page.locator('#piano').waitFor();
    // Getting up closes it.
    await key('f');
    await page.evaluate(() => turn(2));
    await page.locator('#piano').waitFor({ state: 'hidden' });

    // --------------------------------------------------------------- Stereo
    await page.evaluate(() => put(-6.3, -1, -Math.PI / 2));
    await more.filter({ hasText: say.stereo }).waitFor();
    await snap('stereo');
    await key('g');
    await page.locator('#modal[open]').waitFor();
    await key('2');
    await page.waitForFunction(() => game().onAir.title);
    const heard = () => page.evaluate(async () => (await import('./hifi.js')).hifiHeard(game().w, game().p));
    const close = await heard();
    assert.equal(close.fm, 2);
    await page.evaluate(() => put(0, 6, 0, 1));
    const above = await heard();
    assert(above.level < close.level && above.level > 0.05);
    assert(await page.evaluate(() => game().onAir.title), 'still on upstairs');

    // ----------------------------------------------------------------- Pool
    await page.evaluate(() => put(-4.3, 4.2, -Math.PI / 2));
    await more.filter({ hasText: say.pool }).waitFor();
    await snap('table');
    await key('g');
    await page.locator('.pool-menu').waitFor();
    await fits();
    await snap('pool-menu');
    await page.locator('.pool-menu button').filter({ hasText: say.mate }).waitFor();
    await key('1');
    const state = () => page.evaluate(() => { const s = game().pool.state; return { stage: s.stage, turn: s.game.turn, shots: s.game.shots, angle: s.angle, pull: s.pull, up: s.tip.up, over: s.overhead }; });
    assert.equal((await state()).stage, 'place');
    await snap('pool-place');
    await key('Enter');
    assert.equal((await state()).stage, 'aim');
    const was = (await state()).angle;
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(250);
    await page.keyboard.up('ArrowRight');
    assert((await state()).angle > was);
    await page.keyboard.down('KeyS');
    await page.waitForFunction(() => game().pool.state.tip.up < -0.1);
    await page.keyboard.up('KeyS');
    await page.evaluate(() => game().pool.aim(0.01));
    await snap('pool-aim');
    // The blows are recordings, decoded before the first one.
    await page.waitForFunction(async () => {
      const { sound } = await import('./sound-bank.js'), ctx = game().audio.context();
      return ['ball1', 'ball5', 'rail1', 'rail3', 'cue1', 'cue4', 'pot1'].every((id) => sound(ctx, 'pool', id)?.duration > 0.1);
    });
    await page.evaluate(() => {
      window.blows = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...a) { if (!this.loop) blows.push(this.buffer.duration); return start.apply(this, a); };
    });
    await page.keyboard.down('Space');
    await page.waitForFunction(() => game().pool.state.pull > 0.75);
    await page.keyboard.up('Space');
    assert.equal((await state()).stage, 'roll');
    await page.waitForTimeout(700);
    await snap('pool-roll');
    await page.waitForFunction(() => game().pool.state.game.shots === 1 && game().pool.state.stage !== 'roll', undefined, { timeout: 40000 });
    // The short sounds without files last a quarter of a second exactly.
    assert(await page.evaluate(() => blows.length > 2 && blows.every((s) => s !== 0.25)), 'recorded blows');
    await key('c');
    await snap('pool-above');
    // The partner plays by themselves when it is their turn.
    await page.evaluate(() => { const { game: g } = game().pool.state; g.turn = 1; g.inHand = false; });
    if ((await state()).stage === 'aim') await page.waitForFunction(() => game().pool.state.game.shots >= 2, undefined, { timeout: 40000 });
    await key('Escape');
    await page.waitForFunction(() => !game().pool);
    assert(await page.locator('#pool').isHidden());
    await more.filter({ hasText: say.pool }).waitFor();
    await fits();
    assert.deepEqual(errors, []);
    await page.close();
  }));
  console.log('Leisure ok: piano, stereo and pool table in three languages.');
} finally {
  await browser.close();
}
