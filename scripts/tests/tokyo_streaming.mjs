// Serve page/ at VC_URL and run with the same Chrome channel and viewport
// for each comparison. The frame timings are observations, not CI thresholds.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.VC_URL || 'http://127.0.0.1:8777';
const local = new URL('../../page/game/tokyo-stroll/index.html', import.meta.url).href;
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const issues = [];

async function open(url) {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('console', (m) => {
    if (/shader error|context lost|INVALID_OPERATION|CORS policy/i.test(m.text())) issues.push(m.text());
  });
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const lighting = Tokyo.lighting,
        streets = Tokyo.streets;
      const probe = (window.probe = { times: [], loads: [], triangles: [] });
      const overlay = document.getElementById('loading');
      const progress = document.getElementById('load-progress');
      probe.progress = [];
      function sample() {
        if (overlay.hidden) return;
        probe.progress.push(progress.value);
        requestAnimationFrame(sample);
      }
      sample();
      Tokyo.lighting = (gpu, scene, ...args) => {
        const lights = lighting(gpu, scene, ...args);
        probe.scene = scene;
        gpu.info.autoReset = false;
        const render = lights.render;
        lights.render = (t, life) => {
          gpu.info.reset();
          render(t, life);
          probe.player = life.player;
          probe.times.push(performance.now());
          probe.triangles.push(gpu.info.render.triangles);
        };
        return lights;
      };
      Tokyo.streets = (...args) => {
        const stream = streets(...args);
        function measured(p) {
          const start = performance.now();
          stream(p);
          probe.loads.push(performance.now() - start);
        }
        return Object.assign(measured, stream);
      };
      // Count unique, live geometry arrays, including the instance data
      // on each object. This excludes textures, JS objects and GPU padding.
      probe.bytes = () => {
        const buffers = new Set();
        probe.scene.traverse((o) => {
          if (!o.geometry) return;
          for (const attr of [
            o.geometry.index,
            ...Object.values(o.geometry.attributes),
            o.instanceMatrix,
            o.instanceColor,
          ])
            if (attr?.array) buffers.add(attr.array.buffer);
        });
        return [...buffers].reduce((size, b) => size + b.byteLength, 0);
      };
    });
  });
  await page.goto(url + '#towerView');
  await page.waitForFunction(() => window.probe?.times.length > 15, null, { timeout: 45000 });
  const values = await page.evaluate(() => probe.progress);
  assert(values.every((v, i) => !i || v >= values[i - 1]));
  assert(new Set(values.filter((v) => v > 0 && v < 100)).size >= 3);
  assert.equal(values.at(-1), 100);
  assert(await page.locator('#loading').isHidden());
  return page;
}

async function route(page) {
  const metrics = await page.evaluate(async () => {
    const { player, times, loads, triangles, bytes } = probe;
    const origin = { x: player.x, z: player.z, angle: player.angle };
    const start = times.length,
      firstLoad = loads.length;
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    for (let i = 1; i <= 570; i++) {
      Object.assign(player, Tokyo.offset(origin, origin.angle, i * 0.4));
      await frame();
    }
    const intervals = times.slice(start).map((t, i) => t - times[start + i - 1]);
    const elapsed = times.at(-1) - times[start - 1];
    const pct = (a, f) => a.sort((a, b) => a - b)[Math.floor((a.length - 1) * f)];
    const round = (n) => Math.round(n * 10) / 10;
    return {
      firstFrameMs: Math.round(times[0]),
      fps: round((1000 * intervals.length) / elapsed),
      p95FrameMs: round(pct(intervals, 0.95)),
      peakStreamMs: round(Math.max(...loads.slice(firstLoad))),
      streamMs: round(loads.slice(firstLoad).reduce((a, b) => a + b, 0)),
      trianglesPerFrame: Math.round(triangles.slice(start).reduce((a, b) => a + b, 0) / intervals.length),
      geometryMiB: round(bytes() / 1048576),
    };
  });
  console.log('Tower View, 228 m', metrics);
}

async function visit(page, key, name) {
  await page.evaluate((id) => {
    location.hash = id;
  }, key);
  await page.waitForFunction(
    (n) => probe.scene.getObjectByName(n)?.visible && document.querySelector('#loading').hidden,
    name,
  );
  assert(await page.evaluate(() => Tokyo.shopSigns.every((m) => probe.scene.getObjectById(m.id) === m)));
}

try {
  const page = await open(base + '/game/tokyo-stroll/index.html');
  if (process.env.BENCHMARK_ONLY) await route(page);
  else {
    const requested = () =>
      page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name.split('/').at(-1)));
    assert(
      !(await requested()).some((n) =>
        ['basudev.js', 'basudev.webp', 'brastel.js', 'addresses.js', 'docomo.js', 'ryogoku.js', 'sobu.js', 'kojiro.js', 'doai.js', 'sensoji.js'].includes(n),
      ),
    );
    assert(await page.evaluate(() => !!probe.scene.getObjectByName('Olinas')));
    await route(page);
    // An older, slow download must not move the player back or attach
    // stale buildings after a second jump, even on an empty cache.
    let resume;
    const gate = new Promise((resolve) => (resume = resolve));
    await page.route('**/addresses.js', async (req) => {
      await gate;
      await req.continue();
    });
    const requestedHonjo = page.waitForRequest('**/addresses.js');
    await page.evaluate(() => {
      location.hash = 'castalia';
    });
    await requestedHonjo;
    assert(await page.locator('#load-progress').isHidden());
    await visit(page, 'basudev', 'BasuDev');
    resume();
    await page.waitForFunction(() => !!Tokyo.castalia);
    assert(
      await page.evaluate(
        () => !probe.scene.getObjectByName('Castalia') && Tokyo.distance(probe.player, { x: -382, z: 898 }) < 20,
      ),
    );
    const counts = [];
    for (let pass = 0; pass < 2; pass++) {
      await visit(page, 'basudev', 'BasuDev');
      await page.waitForFunction(() => Tokyo.shopSigns.some((o) => o.material.map?.image?.naturalWidth === 1536));
      await page.waitForFunction(() => probe.scene.getObjectByName('NTT DoCoMo Sumida')?.visible);
      assert(await page.evaluate(() => !probe.scene.getObjectByName('Olinas')));
      counts.push(await page.evaluate(() => [Tokyo.shopSigns.length, probe.bytes()]));
      await visit(page, 'brastel', 'Brastel');
      await page.waitForFunction(() => probe.scene.getObjectByName('Doai Memorial Hospital')?.visible);
      assert(await page.evaluate(() => !probe.scene.getObjectByName('BasuDev')));
      await visit(page, 'castalia', 'Castalia');
      await visit(page, 'olinas', 'Olinas');
      assert(await page.evaluate(() => !probe.scene.getObjectByName('NTT DoCoMo Sumida')));
      assert(await page.evaluate(() => !probe.scene.getObjectByName('Doai Memorial Hospital')));
    }
    assert.equal(counts[0][0], counts[1][0]);
    assert(Math.abs(counts[0][1] - counts[1][1]) < 1024 * 1024);
    await visit(page, 'asakusa', 'Kaminarimon');
    await visit(page, 'olinas', 'Olinas');
    assert(await page.evaluate(() => !probe.scene.getObjectByName('Kaminarimon')));
    await visit(page, 'sensoji', 'Kaminarimon');
    await visit(page, 'ryogoku', 'Ryogoku West');
    await page.waitForFunction(() => probe.scene.getObjectByName('Ryogoku South')?.visible);
    const resources = await requested();
    for (const file of ['basudev.js', 'brastel.js', 'olinas.js', 'addresses.js', 'docomo.js', 'ryogoku.js', 'sobu.js', 'kojiro.js', 'doai.js', 'sensoji.js'])
      assert.equal(resources.filter((n) => n === file).length, 1);
    assert(!resources.some((n) => n.startsWith('local-')));
    assert(!resources.includes('brastel-sim.webp'));
    await page.close();
    const file = await open(local);
    assert(await file.evaluate(() => !Tokyo.fileTextures['./assets/basudev.webp']));
    await visit(file, 'basudev', 'BasuDev');
    assert(await file.evaluate(() => Tokyo.fileTextures['./assets/basudev.webp'].startsWith('data:image/webp')));
    await visit(file, 'brastel', 'Brastel');
    assert(await file.evaluate(() => !Tokyo.fileTextures['./assets/brastel-sim.webp']));
    assert.deepEqual(issues, []);
    console.log('PASS neighbourhood scripts, textures, repeat visits, geometry cleanup and file: launch.');
  }
} finally {
  await browser.close();
}
