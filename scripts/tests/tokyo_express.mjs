// Serve page/ at VC_URL. Check the actual street graph, Tesla controls,
// ramp joins, traffic separation and the shared / saved elevated pose.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
  const issues = [];
  page.on('pageerror', (e) => issues.push(e.message));
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      const init = Tokyo.life;
      Tokyo.life = (...args) => (window.life = init(...args));
    }),
  );
  const key = (k) => page.keyboard.press(k);
  const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
  await page.goto(base + '/game/tokyo-stroll/index.html#towerView');
  await ready();
  const stops = await page.evaluate(() => {
    const { signals, cos, offset, bearing } = Tokyo;
    for (const { edge, node, angle, center } of signals.stops) {
      if ((edge.one && edge.b !== node) || cos(angle - bearing(center, node)) < 0)
        throw Error('Backwards stop');
    }
    // Check both textured sides of each arrow, not only the post's yaw.
    const posts = [];
    const render = Tokyo.signposts({ quad() {} }, (p) => posts.push(p), new Tokyo.Grid(16), signals.crossings);
    for (const kind of ['entry', 'exit']) {
      const post = posts.find((p) => p.kind === kind);
      const group = new Tokyo.T.Group();
      render(group, new Tokyo.Batch(), [post]);
      const { position, uv } = group.children[0].geometry.attributes;
      for (let i = position.count - 8; i < position.count; i += 4) {
        let projection = 0;
        for (let j = i; j < i + 4; j++) {
          const forward =
            (position.getX(j) - post.x) * Math.sin(post.angle) -
            (position.getZ(j) - post.z) * Math.cos(post.angle);
          projection += forward * (uv.getY(j) - 0.5);
        }
        if (projection * (kind === 'entry' ? 1 : -1) < 0.8) throw Error('Wrong arrow on ' + kind);
      }
    }
    const sign = signals.stops.find((s) => s.edge.len > 50);
    const car = { ...offset(sign.center, sign.angle, -2.4), angle: sign.angle, nose: 2 };
    const gap = (t) => signals.mandatory(car, t, 0);
    if (gap(0) > 0.01 || gap(0.8) > 0.01 || gap(0.9) < 1) throw Error('Incorrect stop duration');
    const streams = life.cars.filter((c) => c.flow && c.g.visible);
    if (streams.some((c) => c.path.one && c.dir < 0)) throw Error('One-way violation');
    if (
      !streams.some((c) => c.flow === 'opposing' && cos(c.angle - life.player.view) < -0.85) ||
      !streams.some((c) => c.flow === 'cross' && Math.abs(cos(c.angle - life.player.view)) < 0.55)
    )
      throw Error('Missing opposing / crossing traffic');
    return signals.stops.length;
  });
  assert(stops > 1000);
  await key('m');
  await page.click('#tesla');
  await ready();
  await key('f');
  await page.click('#hacked');
  assert(await page.evaluate(() => life.pilot.hacked && !life.player.slow));
  await key('1');
  assert(await page.evaluate(() => !life.pilot.hacked && life.player.slow));
  await key('2');
  await page.evaluate(() => {
    const { player, fares } = life;
    const pilot = Tokyo.pilot(player, [], [], () => true, { grip: () => 1 }, []);
    if (!pilot.start(fares.target)) throw Error('No street route');
    const s = Tokyo.signals;
    for (const key of ['stopDistance', 'mandatory']) {
      const saved = s[key];
      try {
        s[key] = () => 0;
        pilot.hacked = false;
        if (!pilot.controls({}, 0.05, 0).brake) throw Error('Missed ' + key);
        pilot.hacked = true;
        if (pilot.controls({}, 0.05, 0).drive !== 1) throw Error('Hacked mode stopped at ' + key);
      } finally {
        s[key] = saved;
      }
    }
  });
  await key('m');
  await page.click('#motorways');
  assert.equal(await page.locator('#ramps button').count(), 7);
  await page.locator('#ramps button').nth(3).click();
  await ready();
  await page.waitForFunction(() => life.player.express && life.player.car.type === 'tesla');
  // Also enter from the surface without using the map.
  await page.evaluate(() => {
    life.player.express = life.player.car.express = null;
  });
  await key('x');
  assert(await page.evaluate(() => !!life.player.express));
  await key('x');
  assert(await page.evaluate(() => life.player.express.take));
  await page.reload();
  await ready();
  assert(await page.evaluate(() => life.player.express?.take && life.player.car.type === 'tesla'));
  const routes = await page.evaluate(() => {
    const { player: p, pilot } = life,
      r = Tokyo.express,
      car = p.car;
    const input = { drive: 0, turn: 0, look: 0, strafe: 0 };
    let t = 0;
    const step = () => life.step(1 / 30, (t += 1 / 30), input);
    for (const track of r.tracks) {
      if (!track.ramp) continue;
      const mouth = r.pose(track, track.entry ? 0 : track.length);
      const { edge } = Tokyo.network.snap(mouth);
      if (edge.one && Math.cos(edge.angle - mouth.angle) < 0) throw Error('Ramp against traffic ' + track.id);
      if (!track.entry) {
        const test = Tokyo.pilot({ ...mouth, express: null, car }, [], [], () => true, { grip: () => 1 }, []);
        if (!test.start({ parking: { x: 880, z: 265 }, key: 'custom' }))
          throw Error('No onward route ' + track.id);
      }
      for (let s = 0; s < track.length; s += 3) {
        const point = r.sample(track, s);
        if (Tokyo.roof(point) > point.y + 0.5) throw Error('Building on ramp ' + track.id);
      }
    }
    const results = [];
    for (const entry of r.entries) {
      const q = r.pose(entry, 0, 0, true);
      Object.assign(p, q, { speed: 0, view: q.angle });
      Object.assign(car, q, { steer: 0, shift: 0, throttle: 0 });
      Tokyo.damage.reset(car);
      if (r.gate(q) !== entry || r.gate({ ...q, angle: q.angle + Math.PI }) === entry)
        throw Error('Bad entrance heading');
      const exit = r.itinerary(p.express).off;
      pilot.start({ parking: exit.mouth, key: 'custom' });
      let peak = 0,
        seen = false;
      for (let i = 0; i < 7000 && p.express; i++) {
        step();
        peak = Math.max(peak, car.g.position.y);
        if (!seen && p.express?.id === entry.road.id) {
          const link = new URL(Tokyo.position.link(life, false));
          const restored = Tokyo.position.fromLink(link.hash.slice(6), life, () => {});
          if (restored?.express?.id !== entry.road.id || Tokyo.distance(restored, p) > 0.01)
            throw Error('Deck link');
          seen = life.motorists.some((c) => c.g.visible && c.express.id === entry.road.id && c.velocity > 0);
        }
      }
      if (
        !seen ||
        car.damage ||
        peak < 10 ||
        p.express ||
        Tokyo.distance(p, exit.mouth) > 1 ||
        !Tokyo.walkable(p, 0.87)
      )
        throw Error(
          JSON.stringify({ entry: entry.id, exit: exit.id, peak, seen, damage: car.damage, state: p.express }),
        );
      pilot.cancel();
      results.push([entry.id, exit.id]);
    }
    return results;
  });
  assert.deepEqual(issues, []);
  console.log('PASS stops, traffic, Tesla modes, map, reload, elevated traffic and ramps.', { stops, routes });
} finally {
  await browser.close();
}
