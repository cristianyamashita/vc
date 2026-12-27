// The road stays above the lawn and the slab on every bridge over the river,
// and slow or missing photos never turn the streets black.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const origin = process.env.VC_URL || 'http://127.0.0.1:8914';
const path = '/game/hydratation-city/';
const browser = returning(await chromium.launch({ channel: 'chrome' }));
const errors = [];
async function open(context, base) {
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + path);
  await page.waitForSelector('#time:not(:empty)');
  return page;
}
async function expose(context) {
  await context.route('**/hydratation-city/view.js', async (route) => {
    const response = await route.fetch();
    const body = await response.text(), call = 'cityStreets(scene, asphalt,';
    assert.equal(body.split(call).length, 2);
    await route.fulfill({ response, body: body.replace(call, 'Object.assign(window, { scene, asphalt }), ' + call) });
  });
}

const geometry = await browser.newContext({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
await expose(geometry);
let page = await open(geometry, origin);
const { bridges, slabs, wrong, samples } = await page.evaluate(async () => {
  const { bank, height } = await import('./world.js');
  const side = 12.5, cells = new Map(), road = [], slabs = [];
  const key = (x, z) => Math.floor(x / side) * 10000 + Math.floor(z / side);
  // Every triangle of a mesh near the river, as three corners
  function triangles(mesh, visit) {
    const { position } = mesh.geometry.attributes, index = mesh.geometry.index?.array;
    const count = index?.length ?? position.count;
    for (let i = 0; i < count; i += 3) {
      const t = [0, 1, 2].map((k) => {
        const n = index ? index[i + k] : i + k;
        return [position.getX(n), position.getY(n), position.getZ(n)];
      });
      if (t.every(([x]) => Math.abs(x) < 130)) visit(t);
    }
  }
  function weights([a, b, c], x, z) {
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(area) < 1e-6) return;
    const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area;
    const v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
    if (u > -1e-4 && v > -1e-4 && u + v < 1.0001) return a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]);
  }
  const bin = (cells, t) => {
    const x = t.map((p) => p[0]), z = t.map((p) => p[2]);
    for (let i = Math.floor(Math.min(...x) / side); i <= Math.floor(Math.max(...x) / side); i++)
      for (let j = Math.floor(Math.min(...z) / side); j <= Math.floor(Math.max(...z) / side); j++) {
        const k = key(i * side + 1, j * side + 1);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(t);
      }
  };
  const roads = new Map();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o.isInstancedMesh) {
      // The slab is the only box as wide as a bridge.
      for (let i = 0; i < o.count; i++) {
        const e = o.instanceMatrix.array.subarray(i * 16, i * 16 + 16);
        if (Math.abs(Math.hypot(e[8], e[9], e[10]) - 25.18) < 0.001) slabs.push([...e]);
      }
    } else if (o.isMesh && o.geometry.attributes.snow) triangles(o, (t) => bin(cells, t));
    else if (o.isMesh && o.material === asphalt)
      triangles(o, (t) => {
        road.push(t);
        bin(roads, t);
      });
  });
  const top = (cells, x, z) =>
    Math.max(...(cells.get(key(x, z)) ?? []).map((t) => weights(t, x, z) ?? -Infinity), -Infinity);
  const wrong = [], bridges = new Set();
  let samples = 0;
  for (const [a, b, c] of road)
    for (let i = 0; i <= 8; i++)
      for (let j = 0; j <= 8 - i; j++) {
        const at = (k) => a[k] + ((b[k] - a[k]) * i + (c[k] - a[k]) * j) / 8;
        const [x, y, z] = [at(0), at(1), at(2)];
        const ground = top(cells, x, z);
        samples++;
        if (x > bank(z, -1) && x < bank(z, 1)) bridges.add(Math.round(z / 200) * 200);
        if (ground > y - 0.025) wrong.push(['lawn', +x.toFixed(1), +z.toFixed(1), +(ground - y).toFixed(3)]);
      }
  for (const e of slabs)
    for (const u of [-0.5, 0, 0.5])
      for (const v of [-0.3, 0.1, 0.3]) {
        const at = (k) => e[12 + k] + u * e[k] + 0.5 * e[4 + k] + v * e[8 + k];
        const over = at(1) - top(roads, at(0), at(2));
        if (over > -0.02) wrong.push(['slab', +at(0).toFixed(1), +at(2).toFixed(1), +over.toFixed(3)]);
      }
  // People walk on the slope beside an approach, neither buried nor in the air.
  for (let line = -1600; line <= 1600; line += 200)
    for (const side of [-1, 1])
      for (const s of [-1, 1])
        for (let x = Math.ceil(Math.abs(bank(line + 14 * s, side))) + 3; x < 98; x += 3)
          for (const dz of [12.8, 13.6, 14.5, 15.6, 18, 23]) {
            const [X, Z] = [side * x, line + s * dz], gap = height(X, Z) - top(cells, X, Z);
            if (gap < -0.02 || gap > 0.32) wrong.push(['slope', X, Z, +gap.toFixed(3)]);
          }
  return { bridges: bridges.size, slabs: slabs.length, wrong, samples };
});
assert.ok(bridges >= 17 && slabs > 500 && samples > 20000, JSON.stringify({ bridges, slabs, samples }));
assert.equal(wrong.length, 0, wrong.length + ' points through the road: ' + JSON.stringify(wrong.slice(0, 8)));
await geometry.close();

// The mean colour of an area of the street, in the middle of the picture
const street = () =>
  page.evaluate(async () => {
    const { w, p, cam } = window.game();
    w.hour = 11;
    w.soloWeather = 'clear';
    w.rain = w.cloud = 0;
    w.cars = []; delete w.market;
    w.people = [];
    Object.assign(p, { x: 118, z: 200, a: Math.PI, floor: 'G', v: 0 });
    Object.assign(cam, { first: true, yaw: 0, pitch: -0.6 });
  });
async function tone() {
  await street();
  await page.waitForTimeout(700);
  const shot = (await page.screenshot({ clip: { x: 250, y: 400, width: 460, height: 160 } })).toString('base64');
  return page.evaluate(async (shot) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + shot;
    await image.decode();
    const c = document.createElement('canvas').getContext('2d');
    c.canvas.width = 460;
    c.canvas.height = 160;
    c.drawImage(image, 0, 0);
    const { data } = c.getImageData(0, 0, 460, 160), sum = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      // Leave out the paint.
      if (data[i] > 205 || data[i] - data[i + 2] > 60) continue;
      n++;
      for (let k = 0; k < 3; k++) sum[k] += data[i + k];
    }
    return sum.map((v) => Math.round(v / n));
  }, shot);
}
const grey = ([r, g, b], where) => {
  assert.ok(Math.min(r, g, b) > 95 && Math.max(r, g, b) < 190, where + ': ' + [r, g, b]);
  assert.ok(Math.max(r, g, b) - Math.min(r, g, b) < 26, where + ' is tinted: ' + [r, g, b]);
};
async function drive(context) {
  await context.route('**/hydratation-city/app.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.game=()=>({w,p,cam});' });
  });
}

// No photo at all: the streets keep their mean colour.
const missing = await browser.newContext({ viewport: { width: 960, height: 640 }, serviceWorkers: 'block' });
await drive(missing);
await missing.route('**/textures/**', (route) => route.abort());
page = await open(missing, origin);
const without = await tone();
grey(without, 'Without photos');
// They come back on their own once the network does.
await missing.unroute('**/textures/**');
await page.waitForResponse((r) => r.url().endsWith('asphalt/color.jpg') && r.ok(), { timeout: 12000 });
await page.waitForTimeout(400);
const later = await tone();
grey(later, 'After another try');
await missing.close();

// A body that stalls after its headers: the offline copy must replace all of it.
let stall = false;
const proxy = createServer(async (request, response) => {
  const reply = await fetch(origin + request.url).catch(() => null);
  if (!reply) return response.writeHead(502).end();
  let body = Buffer.from(await reply.arrayBuffer());
  if (request.url.endsWith(path + 'app.js')) body = Buffer.from(body + '\nwindow.game=()=>({w,p,cam});');
  response.writeHead(reply.status, {
    'content-type': reply.headers.get('content-type') ?? 'application/octet-stream',
    'content-length': body.length,
    'cache-control': 'no-store',
  });
  if (!stall || !request.url.includes('/textures/')) return response.end(body);
  response.write(body.subarray(0, 3000));
  setTimeout(() => response.end(body.subarray(3000)), 5000);
});
await new Promise((ready) => proxy.listen(0, '127.0.0.1', ready));
const base = 'http://127.0.0.1:' + proxy.address().port;
const offline = await browser.newContext({ viewport: { width: 960, height: 640 } });
page = await open(offline, base);
await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 });
await page.waitForFunction(async () => (await (await caches.open('vc-hydratation-city-static-v1')).keys()).length > 150);
await page.close();
stall = true;
page = await open(offline, base);
const photos = await page.evaluate(async () => {
  const load = (name) =>
    new Promise((done) => {
      const image = new Image();
      image.onload = () => done(image.naturalWidth);
      image.onerror = () => done(0);
      image.src = '../../assets/house-planner/textures/' + name + '.jpg';
    });
  return Promise.all(['asphalt/color', 'asphalt/normal', 'grass/color'].map(load));
});
assert.deepEqual(photos, [1024, 1024, 1024]);
grey(await tone(), 'With the saved copy');
await browser.close();
proxy.closeAllConnections();
proxy.close();
assert.deepEqual(errors, []);
console.log(`PASS ${bridges} bridges above the ground, ${slabs} slabs, grey streets without photos ${without} and with them ${later}`);
