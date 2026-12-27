// The voices in the page: nothing is downloaded before it is needed, a line has
// its subtitle, the radio plays and every option turns its part off.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { callOnPage } from './on-call.mjs';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=user-gesture-required'] }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [], asked = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    const [, name] = r.url().match(/hydratation-city\/audio\/([\w-]+\.(?:pack|ogg))/) || [];
    if (name) asked.push(name);
  });
  const snap = async (name) => process.env.HC_SHOTS && page.screenshot({ path: process.env.HC_SHOTS + '/' + name + '.png' });
  // Counts what each output really plays, and gives the test the world.
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game = () => ({w,p,cam,settings,room});' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    if (!localStorage.getItem('test')) {
      localStorage.setItem('test', 1);
      localStorage.setItem('vc.hydratationCity.prefs.v1', JSON.stringify({ quality: 'low', tour: { met: true, hidden: true, done: [], who: 'noa' } }));
    }
    window.sounds = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.sounds.push({ seconds: +this.buffer?.duration.toFixed(2), loop: this.loop });
      return start.apply(this, a);
    };
    const connect = AudioNode.prototype.connect;
    window.meters = [];
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to === this.context.destination) {
        const meter = this.context.createAnalyser();
        window.meters.push(meter);
        connect.call(this, meter);
      }
      return connect.call(this, to, ...rest);
    };
    window.loudest = () => Math.max(...window.meters.map((m) => {
      const x = new Float32Array(2048);
      m.getFloatTimeDomainData(x);
      return Math.max(...x.map(Math.abs));
    }));
    const PlainAudio = window.Audio;
    window.players = [];
    window.Audio = function (...a) {
      const player = new PlainAudio(...a);
      window.players.push(player);
      return player;
    };
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForFunction(() => window.game && !document.getElementById('loading'), null, { timeout: 60000 });
  // Every line that was written, because the shortest take less than a second.
  await page.evaluate(() => {
    window.written = [];
    new MutationObserver(() => {
      for (const row of document.querySelectorAll('#subtitle p')) {
        const last = window.written.findLast((x) => x.from === row.dataset.from);
        if (!row.hidden && last?.text !== row.textContent) window.written.push({ from: row.dataset.from, who: row.querySelector('b')?.textContent ?? '', text: row.textContent });
        else if (row.hidden && last?.text) window.written.push({ from: row.dataset.from, text: '' });
      }
    }).observe(document.getElementById('subtitle'), { subtree: true, childList: true, attributes: true });
  });
  await page.waitForTimeout(800);
  assert.deepEqual(asked, [], 'no recording is part of the opening');
  const until = (what, arg, time = 12000) => page.waitForFunction(what, arg, { timeout: time });
  const heard = async (from, start, time = 8000) => {
    await until(([from, start]) => window.written.slice(start).some((x) => x.from === from && x.text), [from, start], time);
    return page.evaluate(([from, start]) => window.written.slice(start).find((x) => x.from === from && x.text), [from, start]);
  };
  const lines = () => page.evaluate(() => window.written.length);
  const row = (from) => page.locator(`#subtitle [data-from="${from}"]`);

  // ------------------------------------------------- Only who is around
  await page.keyboard.press('w');
  for (let i = 0; i < 40 && !asked.some((n) => n.startsWith('player-')); i++) await page.waitForTimeout(100);
  await page.waitForTimeout(700);
  assert(asked.some((n) => n.startsWith('player-')), 'the voice of the player');
  for (const name of ['police-m.pack', 'police-f.pack', 'dispatch.pack', 'patient-m.pack', 'resort.pack', 'noa.pack', 'fm1.pack', 'sunday-tide.ogg', 'pursuit.ogg', 'guns.pack', 'speedboat.pack', 'coaster.pack'])
    assert(!asked.includes(name), name + ' waits until it is needed: ' + asked);
  console.log('PASS nothing at the opening, then', asked.length, 'files around the player:', asked.join(' '));

  // ------------------------------------------------- A line and its text
  await page.evaluate(() => {
    const { w, p } = window.game();
    w.hourPaused = true;
    w.hour = 14;
    Object.assign(p, { hitAt: w.tick + 1, damage: 0.2 });
  });
  let line = await heard('talk', 0);
  assert.equal(line.who, '', 'the player needs no name');
  assert(line.text.length > 2, line.text);
  assert(await until(() => window.loudest() > 0.02), 'it can be heard');
  await snap('voices-player');
  await row('talk').waitFor({ state: 'hidden', timeout: 8000 });

  // A chase brings the police, the dispatcher and the music. A resident of the
  // street is made to run, and the text says who is talking.
  await page.evaluate(() => {
    const { w, p } = window.game();
    const n = w.people.filter((q) => !q.officer && !q.guest && q.id && !q.fall).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    window.someone = n.id;
    Object.assign(p, { floor: 'G', x: n.x + 3, z: n.z, y: n.y });
  });
  await page.waitForTimeout(1200);
  let from = await lines();
  await page.evaluate(async () => {
    const { w, p } = window.game(), { startle } = await import('/game/hydratation-city/alarm.js');
    startle(w, w.people.find((q) => q.id === window.someone), p);
  });
  line = await heard('talk', from);
  assert.equal(line.who, 'Pedestre');
  await snap('voices-passerby');

  // --------------------------------------------------------- The radio
  from = await lines();
  await page.evaluate(() => {
    const { w, p } = window.game(), c = w.cars.filter((q) => q.type === 'car' && !q.driver && !q.police)[0];
    Object.assign(c, { ai: false, driver: p.id, v: 0, y: 0, fm: 1 });
    Object.assign(p, { x: c.x, z: c.z, y: c.y, floor: 'G' });
  });
  await until(() => window.players[0]?.currentTime > 0.5 && !window.players[0].paused).catch(async (error) => {
    console.log(await page.evaluate(() => {
      const { w, p } = window.game(), { src, paused, readyState, currentTime } = window.players[0] ?? {};
      return { tick: w.tick, floor: p.floor, car: w.cars.find((c) => c.driver === p.id)?.fm, src, paused, readyState, currentTime, modal: document.getElementById('modal').open };
    }), asked, errors);
    throw error;
  });
  assert(asked.includes('fm1.pack') && asked.filter((n) => ['sunday-tide.ogg', 'windows-down.ogg'].includes(n)).length === 1, 'one song at a time');
  assert(!asked.includes('fm2.pack') && !asked.includes('rev-limit.ogg'), 'only the station that is on');
  assert.equal((await heard('radio', from)).who, 'Nina');
  assert.match(await page.locator('#goal').innerText(), /89,7 Maré FM · (Sunday Tide|Windows Down)/);
  await snap('voices-radio');
  assert(await until(() => window.loudest() > 0.02));
  await page.evaluate(() => (window.game().w.cars.find((c) => c.driver === window.game().p.id).fm = 0));
  await until(() => window.players[0].paused);
  assert(await row('radio').isHidden());
  console.log('PASS subtitles with the speaker, one station and one song');

  // ------------------------------------------------ The police on the way
  from = await lines();
  assert(!asked.some((n) => ['pursuit.ogg', 'dispatch.pack'].includes(n)) || asked.includes('police-m.pack'));
  await page.evaluate(() => {
    const { w, p } = window.game(), c = w.cars.find((q) => q.driver === p.id);
    delete c.driver;
    Object.assign(p, { z: c.z + 3, v: 0 });
  });
  await page.evaluate(callOnPage, { away: 40 });
  await until((from) => window.written.slice(from).some((x) => x.who === 'Central'), from, 15000);
  const chase = () => ['dispatch.pack', 'police-m.pack', 'police-f.pack', 'pursuit.ogg'].every((n) => asked.includes(n));
  for (let i = 0; i < 80 && !chase(); i++) await page.waitForTimeout(100);
  assert(chase(), 'the voices and the music of a chase: ' + asked);
  await until(() => window.sounds.some((s) => s.loop && s.seconds > 50 && s.seconds < 60));
  await snap('voices-chase');
  await page.evaluate(() => {
    const { w, p } = window.game();
    delete p.pursuit;
    w.cars = w.cars.filter((c) => !c.police);
  });
  console.log('PASS the dispatcher, the police and the music of a chase');

  // -------------------------------------------------------- The options
  await page.locator('#config').click();
  for (const id of ['hc-voices', 'hc-subtitles', 'hc-music']) assert(await page.locator('#' + id).isChecked(), id);
  const keys = await page.locator('#content [aria-keyshortcuts]').evaluateAll((all) => all.map((e) => e.getAttribute('aria-keyshortcuts')));
  assert.equal(new Set(keys).size, keys.length, 'every option has its own key: ' + keys);
  await page.locator('#hc-music').scrollIntoViewIfNeeded();
  await snap('voices-options');
  await page.locator('#hc-subtitles').click();
  await page.keyboard.press('Escape');
  const played = () => page.evaluate(() => window.sounds.length);
  const hurt = () => page.evaluate(() => {
    const { w, p } = window.game();
    Object.assign(p, { hitAt: w.tick + 1, damage: 0.1 });
  });
  await page.waitForTimeout(3200);
  let before = await played();
  await hurt();
  await until((n) => window.sounds.slice(n).some((s) => !s.loop && s.seconds > 0.4), before);
  assert(await row('talk').isHidden(), 'a voice without a text');
  await page.evaluate(() => {
    const { settings } = window.game();
    settings.voices = false;
    settings.subtitles = true;
  });
  await page.waitForTimeout(3200);
  await hurt();
  await page.waitForTimeout(900);
  assert(await row('talk').isHidden(), 'no voices, no text');
  assert.deepEqual(errors, []);
  console.log('PASS options for the voices, the subtitles and the music');
} finally {
  await browser.close();
}
