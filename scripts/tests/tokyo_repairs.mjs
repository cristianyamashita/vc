// Serve page/ at VC_URL. Use an existing cash balance to exercise both
// sides of zero, including a reload while the player owes money.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
const issues = [];
page.on('pageerror', (e) => issues.push(e.message));
await page.addInitScript(() => {
  const wallet = 'vc.tokyoStroll.fares.v1';
  if (localStorage.getItem(wallet) === null) localStorage.setItem(wallet, '3850');
  document.addEventListener('DOMContentLoaded', () => {
    const create = Tokyo.life;
    Tokyo.life = (...args) => (window.life = create(...args));
  });
});
const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached', timeout: 20000 });
const key = (k) => page.keyboard.press(k);
const balance = () => page.evaluate(() => life.fares.balance);
const damage = (fraction) => page.evaluate((n) => Tokyo.damage.reset(life.player.car, [n, 0, 0, 0]), fraction);
const park = () =>
  page.evaluate(() => {
    const { parking, angle } = life.fares.target;
    Object.assign(life.player, parking, { angle, view: angle, upper: false, speed: 0 });
  });
try {
  await page.goto(base + '/game/tokyo-stroll/index.html#towerView');
  await ready();
  await key('f');
  await page.waitForSelector('#condition:visible');
  await damage(0.8);
  await page.waitForFunction(() => life.player.car.smoke?.some((s) => s.visible));
  await page.click('#health');
  assert.equal(await page.textContent('#repair-price dd'), '¥4,000');
  assert.equal(await page.textContent('#repair-cash'), '¥3,850');
  assert.equal(await page.textContent('#repair-loan dd'), '¥150');
  await key('f');
  await page.click('#repair-cancel');
  assert.equal(await balance(), 3850);
  assert(await page.evaluate(() => life.player.car.damage === 0.8));

  // Click the car itself in chase view and the bonnet in first person.
  await page.mouse.click(480, 445);
  await page.waitForSelector('#repair:visible', { timeout: 3000 });
  await page.click('#repair-confirm');
  assert.equal(await balance(), -150);
  assert.equal(await page.textContent('#percent'), '100%');
  assert(
    await page.evaluate(() => {
      const car = life.player.car;
      return (
        !car.panels &&
        car.dents.every((n) => !n) &&
        car.smoke.every((s) => !s.visible) &&
        Tokyo.damage.power(car) === 1
      );
    }),
  );
  await page.reload();
  await ready();
  assert.equal(await balance(), -150);
  assert(await page.evaluate(() => life.player.car.damage === 0));
  await key('c');
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  await page.mouse.click(480, 565);
  await page.waitForSelector('#repair-ready:visible', { timeout: 3000 });
  assert(await page.isHidden('#repair-confirm'));
  await key('Escape');
  await damage(0.05);
  await page.click('#percent');
  assert.equal(await page.textContent('#repair-debt dd'), '¥150');
  assert.equal(await page.textContent('#repair-loan dd'), '¥250');
  assert.equal(await page.textContent('#repair-total dd'), '¥400');
  await page.click('#repair-confirm');
  assert.equal(await balance(), -400);

  await key('m');
  await page.click('#rank');
  await key('f');
  await page.waitForFunction(() => life.fares.phase === 'pickup');
  assert.equal(await page.textContent('#debt b'), '¥400');
  await park();
  await page.waitForFunction(() => life.fares.phase === 'dropoff');
  const fare = await page.evaluate(() => life.fares.fare);
  await park();
  await page.waitForFunction(() => life.fares.phase === 'pickup');
  const cash = fare + 150 - 400;
  assert.equal(await balance(), cash);
  await page.waitForSelector('#debt', { state: 'hidden' });
  // Repair a taxi with a passenger on board without losing the ride.
  await park();
  await page.waitForFunction(() => life.fares.phase === 'dropoff');
  const trip = await page.evaluate(() => life.fares.snapshot());
  await damage(0.02);
  await page.focus('#condition');
  await key('Space');
  await page.waitForSelector('#repair:visible');
  assert(await page.isHidden('#repair-loan'));
  assert.equal(await page.textContent('#repair-price dd'), '¥100');
  await page.click('#repair-confirm');
  assert.equal(await balance(), cash - 100);
  assert(await page.evaluate(() => life.fares.phase === 'dropoff' && !life.player.car.damage));
  assert.deepEqual(await page.evaluate(() => life.fares.snapshot()), trip);
  assert.deepEqual(issues, []);
  console.log('PASS workshop, car and bonnet clicks, cancel, repairs, loans, reload, repayment and cash payment.');
} finally {
  await browser.close();
}
