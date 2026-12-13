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
      const streets = Tokyo.streets;
      Tokyo.streets = (scene, ...args) => {
        window.city = scene;
        window.stream = streets(scene, ...args);
        return window.stream;
      };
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
  assert.equal(await page.locator('#ramps button').count(), 8);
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
      // A slip road and its own deck intentionally share the taper.
      // All other overlaps require clearance for a vehicle and the girders.
      for (let s = 0; s < track.length; s += 1) {
        const point = r.sample(track, s);
        for (const other of r.tracks) {
          if (other.id >= track.id) break;
          const at = r.sample(other, r.nearest(other, point));
          const taper = track.entry ? s >= track.seam - 4 : s <= track.seam + 4;
          if (other === track.road && taper) continue;
          if (Tokyo.distance(point, at) < track.half + other.half && Math.abs(point.y - at.y) < 4.9)
            throw Error('Tracks overlap ' + track.id + '/' + other.id + ' at ' + s);
        }
        for (const u of [-1, -0.5, 0, 0.5, 1]) {
          const roof = Tokyo.roof(r.sample(track, s, u * track.half));
          if (roof > 5 && roof > point.y - 0.65) throw Error('Obstruction on track ' + track.id + ' at ' + s);
        }
      }
      if (!track.ramp) continue;
      const lane = r.sample(track.road, track.join, r.leftLane);
      const head = r.sample(track, track.entry ? track.length : 0);
      const outer = r.sample(track.road, track.split, -track.road.half - track.half);
      const seam = r.sample(track, track.seam);
      if (r.leftLane >= 0 || Tokyo.distance(head, lane) > 0.01 || Tokyo.distance(seam, outer) > 0.02 ||
          Math.cos(head.angle - lane.angle) < 0.99 || Math.cos(seam.angle - outer.angle) < 0.99 ||
          Math.abs(seam.y - outer.y) > 0.01)
        throw Error('Disconnected side lane ' + track.id);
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
  // Start on the street with a normal car. No ramp flag, map, X or pilot.
  await page.evaluate(() => {
    const { express, distance } = Tokyo;
    function driveIn(entry, start, id) {
      const { x, z, angle } = start;
      life.reset({ x, z, angle, driving: true, vehicle: { x, z, angle, id } });
      const p = life.player;
      if (p.express) throw Error('Expected surface start');
      const controls = { drive: 1, turn: 0, look: 0, strafe: 0 };
      for (let i = 1; i <= 1800; i++) {
        life.step(1 / 30, i / 30, controls);
        const e = p.express;
        if (!e) {
          if (i > 90) throw Error('Missed ramp ' + entry.id);
          continue;
        }
        if (e.id === entry.road.id && p.car.g.position.y > 11 && !p.car.damage) return;
        if (e.id !== entry.id || distance(p, start) > 5 && i === 1) throw Error('Incorrect ramp transition');
        const deck = express.sample(entry, e.s, e.side);
        if (Math.abs(p.car.g.position.y - deck.y) > 0.05) throw Error('Car below ramp ' + entry.id);
        if (life.people.some((a) => a.root.visible && express.underRamp(a.root.position)))
          throw Error('Pedestrian in ramp');
      }
      throw Error('Could not merge from ramp ' + entry.id);
    }
    for (const entry of express.entries) {
      driveIn(entry, express.sample(entry, -3, 0.35), 2);
      const q = express.sample(entry, 1);
      express.enter(q, q.angle + Math.PI, false);
      if (q.express) throw Error('Captured opposing driver');
      express.enter(q, q.angle + Math.PI / 2, false);
      if (q.express) throw Error('Captured crossing driver');
      const below = express.sample(entry, entry.length * 0.8);
      express.enter(below, below.angle, false);
      if (below.express) throw Error('Captured street below elevated road');
    }
    // Take every exit from the passing lane, including the compulsory
    // exits that are not on the shortest Tesla itineraries above.
    for (const exit of express.tracks.filter((r) => r.ramp && !r.entry)) {
      const start = express.pose(exit.road, exit.join - 75, -express.leftLane, !exit.extra);
      const p = { ...start, speed: 24, car: { type: 'scooter' } };
      for (let step = 0; step < 600 && p.express; step++) {
        const q = Tokyo.offset(p, p.angle, 0.8);
        const angle = express.move(p, q, p.angle, 1 / 30);
        if (distance(p, q) > 1 || (q.express && Math.abs(q.express.y - p.express.y) > 0.35))
          throw Error('Jump on exit ' + exit.id);
        if (q.express?.id === exit.id && p.express.id === exit.road.id && p.express.side > -1.5)
          throw Error('Exited from passing lane ' + exit.id);
        Object.assign(p, q, { angle });
      }
      if (p.express || distance(p, exit.mouth) > 0.1) throw Error('Missed exit ' + exit.id);
    }
    const canal = express.entries.find((r) => r.name === '向島南');
    const old = Tokyo.position.fromLink('-7,-947,-1.7,0,0,0,2,-1.7', life, () => {});
    if (old?.express?.id !== canal.id || old.vehicle.express.s < 35) throw Error('Lost submerged car');
    const exit = Tokyo.position.fromLink('18.6,-928.8,-2.8,0,0,0,2,-2.8,13,261,0,0', life, () => {});
    if (exit?.express?.id !== 13 || distance(exit, express.tracks[13].mouth) > 3) throw Error('Lost old exit');
    driveIn(canal, { x: -7, z: -947, angle: -1.7 }, 2);
    driveIn(canal, express.sample(canal, -3), life.cars.indexOf(life.scooters[0]));
    for (let s = 0; s < canal.length; s++) {
      const p = express.sample(canal, s);
      for (const r of express.tracks) {
        if (r === canal || r === canal.road) continue;
        const other = express.sample(r, express.nearest(r, p));
        if (distance(p, other) < r.half + 1 && Math.abs(other.y - p.y) < 4)
          throw Error('Insufficient ramp clearance at ' + s);
      }
    }
  });
  // Stream the actual street meshes along every lane, including the upper
  // ends of ramps. Check leaf vertices after terrain deformation.
  const foliage = await page.evaluate(() => {
    const { express } = Tokyo;
    const seen = new Set();
    let vertices = 0;
    for (const track of express.tracks) {
      const steps = Math.ceil(track.length / 160);
      for (let i = 0; i <= steps; i++) {
        stream(express.sample(track, (track.length * i) / steps));
        city.traverseVisible((mesh) => {
          if (mesh.name !== 'Street foliage' || seen.has(mesh.id)) return;
          seen.add(mesh.id);
          const pos = mesh.geometry.attributes.position;
          for (let j = 0; j < pos.count; j++) {
            const point = { x: pos.getX(j), z: pos.getZ(j) };
            if (express.intersectsDeck(point, 0, pos.getY(j))) {
              throw Error('Leaves through deck at ' + JSON.stringify(point));
            }
          }
          vertices += pos.count;
        });
      }
    }
    // A tall crown just off the kerb must still be tested. A small tree
    // beneath the same road is fine when it fits below the girders.
    for (const road of express.roads) {
      const edge = express.sample(road, road.length / 2, road.half + 2);
      if (!express.intersectsDeck(edge, 3, 12)) throw Error('Missed overhanging crown');
      if (express.intersectsDeck(edge, 3, 4)) throw Error('Lost low tree under viaduct');
    }
    return vertices;
  });
  assert(foliage > 1000);
  assert.deepEqual(issues, []);
  console.log('PASS stops, traffic, Tesla modes, map, reload, elevated traffic and ramps.', { stops, routes, foliage });
} finally {
  await browser.close();
}
