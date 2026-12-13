// Run with page/ served at VC_URL. Use the real road graph, restaurant fronts,
// courier state machine and actor poses. Skip only the driving between stops.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      const init = Tokyo.life;
      Tokyo.life = (...args) => (window.life = init(...args));
    }),
  );
  const base = process.env.VC_URL || 'http://127.0.0.1:8777';
  await page.goto(base + '/game/tokyo-stroll/index.html#eats');
  await page.waitForFunction(() => window.life && life.interaction() === 'rideScooter');
  await page.keyboard.press('f');
  await page.waitForFunction(() => life.fares.phase === 'collect');
  const result = await page.evaluate(() => {
    const { player, fares } = life,
      { distance, stores } = Tokyo;
    const office = stores.find((s) => s.model === 'brastel');
    const customers = new Set(), servers = new Set();
    const actors = (name) => Mercer.street.children.filter((root) => root.name === name);
    const look = (actor) => {
      const shirt = actor.children[0].children.find((node) => node.geometry?.attributes.color);
      return [actor.scale.y, ...shirt.geometry.attributes.color.array.slice(0, 3)].join('/');
    };
    const nav = Tokyo.navigation(),
      jobs = [],
      paired = [];
    const first = fares.snapshot();
    let t = 0;
    function assert(ok, message) {
      if (!ok) throw Error('Order ' + (jobs.length + 1) + ': ' + message);
    }
    function arrive(stop) {
      nav.target(stop.parking);
      assert(nav.from(player)?.length === stop.metres, 'unreachable stop');
      assert(Tokyo.walkable(stop) && Tokyo.signals.canPullOver(stop.parking), 'unsafe stop');
      Object.assign(player, stop.parking, { speed: 0, upper: false, angle: stop.angle });
    }
    function advance(frames) {
      for (let i = 0; i < frames; i++) fares.step(1 / 30, (t += 1 / 30), 2);
    }
    for (let n = 1; n <= 105; n++) {
      const job = fares.snapshot();
      assert(job?.key === 'collect' && job.serial === n - 1, 'lost rotation');
      const shop = stores[job.restaurant];
      assert(shop.restaurant && shop.front && distance(job, shop.front) < 15, 'missing restaurant');
      assert((shop.model === 'basudev') === (n % 15 === 0), 'incorrect BasuDev interval');
      const end = job.customer;
      assert(!!end.office === (n % 30 === 0), 'incorrect Brastel interval');
      if (end.office) {
        assert(distance(end, office.front) < 10, 'wrong office');
        paired.push(n);
      }
      for (const last of jobs.slice(-49)) {
        if (shop.model !== 'basudev') assert(job.restaurant !== last.restaurant, 'repeat restaurant');
        assert(distance(end.parking, last.customer.parking) >= 9, 'repeat handoff');
      }
      const staff = actors('restaurant waiter');
      assert(staff.length === 1, 'stale waiter');
      const waiter = staff[0], bag = waiter.getObjectByName('takeaway');
      servers.add(look(waiter));
      assert(waiter.visible && bag.visible && distance(waiter.position, job) < 0.1, 'missing waiter');
      arrive(job);
      const balance = fares.balance;
      advance(14);
      assert(fares.phase === 'collect' && distance(waiter.position, job) > 0.05, 'instant pickup');
      if (n === 1) {
        player.speed = 2;
        advance(45);
        assert(fares.phase === 'collect' && distance(waiter.position, job) < 0.1, 'moving handoff');
        player.speed = 0;
      }
      advance(95);
      assert(fares.phase === 'serve' && !bag.visible && player.car.loaded.visible, 'missing handoff');
      const clients = actors('passenger');
      assert(clients.length === 1 && clients[0].visible, 'missing or duplicate customer');
      assert(clients[0].scale.y !== waiter.scale.y, 'identical customer and waiter');
      customers.add(look(clients[0]));
      assert(customers.size === n && servers.size === Math.min(7, n), 'repeated appearance');
      assert(fares.snapshot().appearance === job.appearance, 'appearance changed during order');
      assert(fares.balance === balance, 'early payment');
      arrive(end);
      advance(22);
      assert(fares.balance === balance + job.fare, 'incorrect payout');
      jobs.push(job);
    }
    const history = JSON.parse(localStorage.getItem('vc.tokyoStroll.peko.v1'));
    fares.end();
    fares.begin(first);
    assert(fares.snapshot()?.serial === jobs.length, 'resumed stale job');
    return { paired, serial: history.serial, size: history.recent.length, restored: Tokyo.peko().serial };
  });
  assert.deepEqual(result, { paired: [30, 60, 90], serial: 105, size: 49, restored: 105 });
  assert.deepEqual(errors, []);
  console.log(
    'PASS 105 Peko Eats jobs, restaurant and stop rotation, waiter, paired deliveries and saved history.',
  );
} finally {
  await browser.close();
}
