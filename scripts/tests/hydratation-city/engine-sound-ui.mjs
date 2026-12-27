import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = returning(await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }));
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
  const errors = [], files = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (/\/audio\/.*\.mp3$/.test(r.url())) files.push(r.url().split('/').pop() + ':' + r.status());
  });
  await page.route('**/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.game = () => ({w,p,cam,car:driver(w,p)});',
    });
  });
  // Count the engine loops that are playing and listen to the output.
  await page.addInitScript(() => {
    localStorage.setItem('app_lang', 'pt');
    localStorage.setItem(
      'vc.hydratationCity.prefs.v1',
      JSON.stringify({ quality: 'low', shadows: false, bloom: false, sound: true, voices: false }),
    );
    window.loops = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loopEnd > 0) {
        window.loops++;
        this.addEventListener('ended', () => window.loops--);
      }
      return start.apply(this, args);
    };
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...rest) {
      // The radio is silent on foot and has its own output.
      if (to === this.context.destination) {
        const meter = this.context.createAnalyser();
        meter.fftSize = 8192;
        connect.call(this, meter);
        window.meters = [...(window.meters ?? []), meter];
      }
      return connect.call(this, to, ...rest);
    };
    window.loudness = () => {
      return Math.max(
        ...window.meters.map((meter) => {
          const data = new Float32Array(8192);
          meter.getFloatTimeDomainData(data);
          return Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
        }),
      );
    };
  });
  await page.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await page.keyboard.press('Shift');

  // On foot next to a queue of cars, then with the street empty again.
  const place = (traffic) =>
    page.evaluate(async (traffic) => {
      const { w, p } = window.game();
      const { vehicle } = await import('./core.js');
      Object.assign(p, { x: -3200, z: 0, y: 0, a: 0, floor: 'G', v: 0 });
      w.cars = traffic.map(([type, x, z], i) =>
        Object.assign(vehicle('near' + i, type, -3200 + x, z), { driver: 'friend' + i, v: 0, y: 0 }),
      );
    }, traffic);
  await place([]);
  await page.waitForTimeout(900);
  const quiet = await page.evaluate(() => window.loudness());
  await place([['mustang', 5, 4], ['hilux', 8, -4], ['ferrari', 11, 4], ['model3', 4, -5]]);
  await page.waitForFunction(() => window.loops === 9, null, { timeout: 8000 });
  await page.waitForTimeout(600);
  const busy = await page.evaluate(() => window.loudness());
  assert(busy > quiet * 4, `traffic ${busy} over ${quiet}`);
  // Each recording comes once, and only the ones that are needed. The street at
  // the start may add one or two.
  for (const name of ['diesel', 'ferrari', 'v8']) assert(files.includes(name + '.mp3:200'), name);
  assert(files.length === new Set(files).size && files.length < 7, files.join());

  // Only the six nearest vehicles have a voice, and voices end with their cars.
  await place(Array.from({ length: 14 }, (_, i) => ['mustang', 4 + i * 4, i % 2 ? 4 : -4]));
  await page.waitForFunction(() => window.loops === 18, null, { timeout: 8000 });
  await place([]);
  await page.waitForFunction(() => window.loops === 0, null, { timeout: 8000 });

  // At the wheel the rev counter follows the engine that is heard.
  const revs = await page.evaluate(async () => {
    const { w, p } = window.game();
    const { vehicle } = await import('./core.js');
    const { tachometer, instruments } = await import('./drivetrain.js');
    const car = Object.assign(vehicle('mine', 'mustang', -3200, 0), { driver: p.id, stolen: p.id, fast: true, v: 0, y: 0, fuel: 100 });
    w.cars = [car]; delete w.market;
    const seen = [];
    for (let i = 0; i < 90; i++) {
      car.v = i * 0.7;
      car.x = p.x = -3200;
      await new Promise(requestAnimationFrame);
      if (tachometer.id === 'mine') seen.push([tachometer.rev, instruments(car).rpm]);
    }
    return seen;
  });
  // The speed only rises, so the revs can only drop at a gear change.
  const shifts = revs.filter(([rev], i) => i > 1 && rev < revs[i - 1][0] - 0.01 && revs[i - 1][0] >= revs[i - 2][0]).length;
  assert(revs.length > 60 && revs.every(([rev, rpm]) => Math.abs(rpm - 7900 * rev) < 1), 'needle');
  assert(shifts >= 3, `gear changes ${shifts} ${revs.map(([rev]) => rev.toFixed(2))}`);
  await page.waitForFunction(() => window.loops === 3);

  // The sound switch still silences everything.
  await page.evaluate(() => document.querySelector('#config').click());
  await page.waitForTimeout(500);
  assert((await page.evaluate(() => window.loudness())) < quiet, 'paused');
  assert.deepEqual(errors, []);
  console.log('PASS traffic voices, recordings on demand, rev counter and pause');
} finally {
  await browser.close();
}
