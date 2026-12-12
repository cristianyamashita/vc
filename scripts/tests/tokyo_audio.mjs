// Serve page/ at VC_URL. Measure the live Web Audio mix, even with Chrome's
// headless system audio muted. No microphone or external sound input.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
const issues = [];
page.on('pageerror', (e) => issues.push(e.message));
await page.addInitScript(() => {
  window.clips = [];
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...args) {
    if (target === this.context.destination) {
      window.meter = this.context.createAnalyser();
      connect.call(this, meter);
    }
    return connect.call(this, target, ...args);
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when, offset, ...args) {
    const match = Object.entries(Tokyo.soundBank.cues).find(
      ([, [at, length]]) => offset >= at / 24000 - 0.005 && offset <= (at + length) / 24000 + 0.005,
    );
    clips.push(match?.[0]);
    return start.call(this, when, offset, ...args);
  };
  window.peak = () => {
    if (!window.meter) return 0;
    const samples = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(samples);
    return Math.max(...samples.map(Math.abs));
  };
  document.addEventListener('DOMContentLoaded', () => {
    const create = Tokyo.life;
    Tokyo.life = (...args) => (window.life = create(...args));
  });
});
const key = (k) => page.keyboard.press(k);
const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached', timeout: 20000 });
const hear = (name) => page.waitForFunction((name) => clips.includes(name), name, { timeout: 6500 });
const audible = () => page.waitForFunction(() => peak() > 0.002);
try {
  await page.goto(base + '/game/tokyo-stroll/index.html#towerView');
  await ready();
  assert.equal(await page.evaluate(() => !!window.meter), false);
  await page.keyboard.down('w');
  await hear('city');
  await hear('step0');
  await page.keyboard.up('w');
  await audible();
  await page.waitForFunction(() => clips.some((c) => c?.startsWith('voice')));
  await key('r');
  await key('e');
  await hear('door');
  await hear('start');
  await hear('exhaust');
  await key('h');
  await hear('horn');
  await page.keyboard.down('w');
  await page.waitForFunction(() => life.player.speed > 6);
  await page.keyboard.up('w');
  await page.keyboard.down('s');
  await hear('skid');
  await page.keyboard.up('s');
  await page.evaluate(() => {
    const p = life.player;
    Tokyo.obstacle(Tokyo.offset(p, p.angle, 3), 0.24);
    p.speed = 12;
    life.pursuit.report();
  });
  await hear('crash');
  await hear('siren');
  await key('e');
  await hear('voice25');
  await page.selectOption('#weather', 'heavy');
  await hear('rain');
  await key('v');
  await page.waitForFunction(() => peak() < 0.0001);
  await key('v');
  await audible();
  await key('m');
  await page.waitForFunction(() => meter.context.state === 'suspended');
  await key('Escape');
  await audible();
  await page.click('#sound');
  await page.locator('#voices').evaluate((el) => {
    el.value = '42';
    el.dispatchEvent(new Event('input'));
  });
  await page.click('#mute');
  await page.waitForFunction(() => peak() < 0.0001);
  await page.reload();
  await ready();
  await page.click('#sound');
  assert.equal(await page.inputValue('#voices'), '42');
  assert.equal(await page.textContent('#mute span'), 'Ativar som');
  await page.click('#mute');
  await audible();
  await page.goto(new URL('../../page/game/tokyo-stroll/index.html#taxi', import.meta.url).href);
  await ready();
  await key('e');
  await hear('engine');
  await audible();
  await page.evaluate(() => {
    const { player: p, fares } = life;
    const { parking, angle } = fares.target;
    Object.assign(p, parking, { angle, view: angle, upper: false, speed: 0 });
  });
  await page.waitForFunction(() => ['voice18', 'voice20', 'voice22'].some((c) => clips.includes(c)));
  await page.setViewportSize({ width: 320, height: 600 });
  await page.click('#sound');
  assert(
    await page.evaluate(() => {
      const bounds = document.querySelector('#mixer').getBoundingClientRect();
      return bounds.left >= 0 && bounds.right <= innerWidth && document.body.scrollWidth <= innerWidth;
    }),
  );
  assert.deepEqual(issues, []);
  console.log(
    'PASS audio output, footsteps, voices, vehicles, police, weather, pause, volume, reload and local taxi.',
  );
} finally {
  await browser.close();
}
