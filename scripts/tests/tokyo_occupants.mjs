// Serve page/ at VC_URL. Use the actual controls, scene and saved position.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const create = Tokyo.life;
      Tokyo.life = (...args) => (window.life = create(...args));
    });
  });
  const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached', timeout: 20000 });
  const action = () => page.keyboard.press('f');
  async function empty(id) {
    assert(
      await page.evaluate((id) => {
        const c = life.cars[id];
        return (
          !life.player.car &&
          c.parked &&
          c.g.visible &&
          !c.hasDriver &&
          !c.driver?.visible &&
          !c.body.getObjectByName('player at wheel') &&
          !c.rider?.visible &&
          !c.hands?.visible &&
          (!c.stand || c.stand.visible)
        );
      }, id),
    );
  }
  for (const [place, type, role, mission] of [
    ['towerView', 'sport', 'driver', 'deliver'],
    ['taxi', 'taxi', 'taxi', 'pickup'],
    ['eats', 'scooter', 'courier', 'collect'],
  ]) {
    await page.goto(base + '/game/tokyo-stroll/index.html#' + place);
    await ready();
    await page.waitForFunction(
      (type) =>
        life.cars.some(
          (c) =>
            c.type === type &&
            c.hasDriver &&
            c.g.visible &&
            Tokyo.distance(c, life.player) < 5.6 &&
            (c.driver?.visible || (c.rider?.visible && c.hands.visible && !c.stand.visible)),
        ),
      type,
    );
    await action();
    await page.waitForFunction(() => life.displaced.some((a) => a.fall && a.root.visible));
    const id = await page.evaluate(
      ([type, role, mission]) => {
        const { player, displaced, cars, fares } = life;
        const c = player.car,
          a = displaced.find((a) => a.root.visible);
        if (c.type !== type || c.hasDriver || c.driver?.visible || a.role !== role || fares.phase !== mission)
          throw Error('Incorrect takeover for ' + type);
        if (c.rider) {
          if (
            a.face.getObjectByName('helmet')?.material !== c.courierLid ||
            c.helmet.material !== c.playerLid
          )
            throw Error('Courier and player must keep their own helmets');
        } else if (!c.body.getObjectByName('player at wheel')) throw Error('Missing player at the wheel');
        if (!Tokyo.walkable(a.fall.end) || Tokyo.distance(a.fall.end, c) < (c.rider ? 0.6 : 1.2))
          throw Error('No safe landing');
        return cars.indexOf(c);
      },
      [type, role, mission],
    );
    await page.waitForFunction(() => life.displaced.some((a) => a.root.visible && !a.fall && a.travel > 0));
    assert(await page.evaluate(() => life.pursuit.wanted === 0));
    await action();
    await empty(id);
    await action();
    assert(
      await page.evaluate(
        (id) =>
          life.player.car === life.cars[id] &&
          life.displaced.filter((a) => a.root.visible).length === 1 &&
          !life.displaced.some((a) => a.fall),
        id,
      ),
    );
    await page.reload();
    await ready();
    assert(await page.evaluate((id) => life.player.car === life.cars[id] && !life.displaced.length, id));
    await action();
    await empty(id);
    await page.reload();
    await ready();
    await empty(id);
    await action();
    assert(await page.evaluate((id) => life.player.car === life.cars[id] && !life.displaced.length, id));
  }
  assert.deepEqual(errors, []);
  console.log('PASS driver, taxi and courier ejection, recovery, empty seats, re-entry and reload.');
} finally {
  await browser.close();
}
