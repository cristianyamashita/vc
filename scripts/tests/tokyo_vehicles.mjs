// Serve page/ at VC_URL. Optionally set VC_BASELINE to a second page/ origin.
// Alternate the order, with a fresh context at the same taxi stand every time.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const urls = { current: process.env.VC_URL || 'http://127.0.0.1:8777' };
if (process.env.VC_BASELINE) urls.previous = process.env.VC_BASELINE;
const trials = Number(process.env.VC_TRIALS || 3);
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });

async function measure(base) {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url());
  });
  try {
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const start = Tokyo.life;
        Tokyo.life = (...args) => {
          const t = performance.now();
          window.fleet = start(...args);
          window.lifeMs = performance.now() - t;
          return fleet;
        };
        const loading = document.querySelector('#loading');
        const observer = new MutationObserver(() => {
          if (!loading.hidden) return;
          observer.disconnect();
          window.readyMs = performance.now();
          requestAnimationFrame(() => (window.frameMs = performance.now()));
        });
        observer.observe(loading, { attributes: true, attributeFilter: ['hidden'] });
      });
    });
    await page.goto(base + '/game/tokyo-stroll/index.html#taxi');
    await page.waitForFunction(() => window.frameMs);
    const result = await page.evaluate(() => {
      const meshes = {};
      const bodies = new Set();
      for (const c of fleet.cars) {
        let triangles = 0,
          parts = 0;
        c.g.traverse((node) => {
          if (!node.isMesh) return;
          const g = node.geometry;
          parts++;
          triangles += (g.index?.count ?? g.attributes.position.count) / 3;
          if (c.type !== 'bicycle' && node.parent === c.body && (c.type !== 'scooter' || node.name === 'fairing')) {
            if (bodies.has(g)) throw Error('Shared deformable panel on ' + c.type);
            bodies.add(g);
          }
        });
        meshes[c.type] ??= { triangles, parts };
        if (c.wheels.some((w) => !w.parent)) throw Error('Missing wheel on ' + c.type);
      }
      const bytes = performance
        .getEntriesByType('resource')
        .filter((r) => r.initiatorType === 'script' && r.name.startsWith(location.origin))
        .reduce((sum, r) => sum + r.encodedBodySize, 0);
      return { readyMs, frameMs, lifeMs, bytes, meshes };
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(Object.keys(result.meshes).sort(), ['bicycle', 'cybertruck', 'scooter', 'sedan', 'sport', 'suv', 'taxi', 'tesla']);
    return result;
  } finally {
    await page.close();
  }
}

try {
  const runs = {};
  for (let i = 0; i < trials; i++) {
    const order = Object.keys(urls);
    if (i % 2) order.reverse();
    for (const label of order) (runs[label] ??= []).push(await measure(urls[label]));
  }
  for (const [label, results] of Object.entries(runs)) {
    const median = (key) => {
      const values = results.map((r) => r[key]).sort((a, b) => a - b);
      const half = (values.length - 1) / 2;
      return +((values[Math.floor(half)] + values[Math.ceil(half)]) / 2).toFixed(1);
    };
    console.log(
      JSON.stringify({
        label,
        trials,
        readyMs: median('readyMs'),
        frameMs: median('frameMs'),
        lifeMs: median('lifeMs'),
        scriptBytes: median('bytes'),
        meshes: results[0].meshes,
        samples: results.map((r) => Math.round(r.readyMs)),
      }),
    );
  }
} finally {
  await browser.close();
}
