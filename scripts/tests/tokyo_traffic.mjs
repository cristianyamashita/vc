// Serve page/ at VC_URL. Step the actual street network and signal clock
// independently of rendering speed, with deterministic simultaneous arrivals.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  page.on('pageerror', (e) => console.error(e));
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text());
  });
  await page.goto(base + '/game/tokyo-stroll/index.html#towerView');
  await page.waitForSelector('#loading[hidden]', { state: 'attached', timeout: 20000 });
  const stats = await page.evaluate(() => {
    const { along, cos, distance, offset, network, signals, sin, PI } = Tokyo;
    const cars = [];
    let grip = 1;
    const ai = Tokyo.drivers(
      { grip: () => grip, animate() {} },
      cars,
      { x: -3000, z: -3000 },
      () => true,
      Tokyo.random(931),
    );
    function add(edge, dir, fromEnd) {
      const lane = ai.block(edge, dir, dir === 1 ? edge.len - fromEnd : fromEnd);
      if (!ai.canStart(lane)) return;
      const p = along(lane.path, lane.s, lane.lateral);
      if (!signals.canSpawn(p) || Tokyo.floor(p) || Tokyo.blocked(p, 0.88)) return;
      const car = {
        ...lane,
        ...p,
        angle: p.angle + (dir < 0 ? PI : 0),
        g: { visible: true },
        wheelbase: 2.83,
        nose: 2.31,
        pace: 8.7,
        wait: 0,
      };
      cars.push(car);
      return car;
    }
    const result = { crossings: 0, cars: 0, left: 0, right: 0, oneWay: 0, recycled: 0 };
    for (const node of network.nodes) {
      if (node.edges.length < 3) continue;
      cars.length = 0;
      for (const e of node.edges) {
        if (e.one && ai.block(e, -1, 10)) throw Error('Reverse one-way start');
        if (e.len < 27 || (e.one && e.b !== node)) continue;
        add(e, e.b === node ? 1 : -1, 19);
      }
      if (cars.length < 2) continue;
      result.crossings++;
      result.cars += cars.length;
      for (let i = 0; i < 32 * 20 && cars.some((c) => c.g.visible); i++) {
        for (const c of cars) {
          if (!c.g.visible) continue;
          const prev = c.path;
          const incoming = prev.edge.angle + (c.dir < 0 ? PI : 0);
          const q = ai.advance(c, 0.05, i / 20);
          if (!q || distance(q, node) > 32) {
            if (!q) result.recycled++;
            c.g.visible = false;
            continue;
          }
          if (distance(c, q) > c.velocity * 0.05 + 0.001) throw Error('Lane jump at ' + node.id);
          Object.assign(c, q);
          if (cars.some((other) => other !== c && other.g.visible && distance(c, other) < 2))
            throw Error('Overlapping cars at ' + node.id);
          c.wait = c.velocity < 0.1 ? c.wait + 1 : 0;
          if (c.wait > 20 * 20) throw Error('Blocked junction ' + node.id);
          if (c.path === prev) continue;
          const e = c.path.edge;
          const a = e.angle + (c.dir < 0 ? PI : 0);
          const side = (q.x - e.a.x) * cos(a) + (q.z - e.a.z) * sin(a);
          if (e.one && c.dir < 0) throw Error('Wrong way at ' + node.id);
          if (!e.one && side >= 0) throw Error('Wrong lane at ' + node.id);
          if (cos(a - q.angle) < 0.99) throw Error('Wrong exit heading at ' + node.id);
          if (e.one) result.oneWay++;
          const turn = sin(a - incoming);
          if (turn < -0.65) result.left++;
          if (turn > 0.65) result.right++;
        }
      }
    }
    // Three cars queue behind the Tower View light, then all resume.
    const approach = network.snap({ x: 831, z: 217 }).edge;
    for (grip of [1, 0.77, 0.57]) {
      cars.length = 0;
      for (const d of [26, 38, 50]) if (!add(approach, 1, d)) throw Error('Missing approach');
      for (let i = 0; i < 20 * 60; i++) {
        for (const c of cars) {
          const q = ai.advance(c, 1 / 60, 14 + i / 60);
          if (!q) throw Error('Lost vehicle at signal');
          Object.assign(c, q);
        }
        if (i === 13 * 60 && cars.some((c) => c.velocity > 0)) throw Error('Rolling on red');
        if (cars.slice(1).some((c, j) => distance(c, cars[j]) < 4.94)) throw Error('Rear-end collision');
      }
      if (cars.some((c) => c.velocity < 1)) throw Error('Queue did not restart');
    }
    // One westbound lane at Ryogoku, with room to pass a taxi stopped at the kerb.
    grip = 1;
    cars.length = 0;
    const station = network.snap({ x: -824, z: 814 }).edge;
    if (!station.one || station.dx >= 0 || Tokyo.trafficLane(station, 1) !== 0)
      throw Error('Incorrect lane at Ryogoku');
    const upstream = station.a.edges.find((e) => e.b === station.a && e.w === station.w);
    const cab = offset(station.a, station.angle, 25, -1.52);
    cars.push({ ...cab, g: { visible: true }, parked: true, angle: station.angle });
    const passing = add(upstream, 1, 19);
    for (let i = 0; i < 8 * 20; i++) {
      const q = ai.advance(passing, 0.05, i / 20);
      if (!q || distance(q, cab) < 2) throw Error('Failed to pass taxi');
      Object.assign(passing, q);
    }
    if (passing.path.edge !== station || passing.s < 30) throw Error('Queued behind parked taxi');
    return result;
  });
  assert(stats.crossings > 800 && stats.cars > 1800);
  // Some lanes reach the map boundary or an obstacle. Lost vehicles
  // must not account for an apparent improvement in traffic flow.
  assert(stats.recycled < stats.cars * 0.04);
  assert(stats.left > 100 && stats.right > 100 && stats.oneWay > 500);
  console.log('PASS signed streets, lane changes, junctions, queues and parked taxis.', stats);
} finally {
  await browser.close();
}
