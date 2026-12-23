// Exercise a real outage without stopping or joining a user's room.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = 'http://127.0.0.1:19887';
const data = await mkdtemp(resolve(tmpdir(), 'hc-solo-'));
let server, browser;
async function start() {
  server = spawn(process.execPath, ['server.mjs'], {
    cwd: resolve('../game-server/hydratation-city'),
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '19887',
      ADMIN_PORT: '19888',
      DATA: data,
      VC: process.cwd(),
    },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  for (let i = 0; i < 50; i++) {
    await delay(100);
    assert.equal(server.exitCode, null);
    if (
      await fetch(base + '/api/rooms').then(
        (r) => r.ok,
        () => false,
      )
    )
      return;
  }
  throw Error('Test server unavailable');
}
async function stop() {
  if (server?.exitCode === null && server.signalCode === null) {
    const done = once(server, 'exit');
    server.kill('SIGKILL');
    await done;
  }
}
try {
  await start();
  browser = returning(await chromium.launch({ channel: 'chrome' }));
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '/game/hydratation-city/');
  await page.waitForSelector('#time:not(:empty)');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 });
  const token = () => page.evaluate(() => sessionStorage.getItem('vc.hydratationCity.room.v1'));
  const drone = page.locator('#use').filter({ hasText: 'Recall' });
  async function solo() {
    await page.waitForSelector('#chat', { state: 'hidden', timeout: 14000 });
    await drone.waitFor();
    assert.equal(await token(), null);
    assert(await page.locator('#latency').isHidden());
    assert(!(await page.locator('#modal').isVisible()));
  }
  async function join() {
    await page.click('#lan');
    await page.fill('input[placeholder="Nickname"]', 'Sol');
    await page.locator('#content button').first().click();
    await page.waitForSelector('#chat:visible');
    await page
      .locator('#latency')
      .filter({ hasText: /^\d+ ms$/ })
      .waitFor();
    assert(await token());
    assert(!(await drone.isVisible()));
  }
  await page.click('#fly');
  await drone.waitFor();
  await page.keyboard.press('2');
  await page.waitForSelector('#cruise[aria-pressed=true]');
  await join();
  await stop();
  await solo();
  await page.reload();
  await page.waitForSelector('#time:not(:empty)');
  await solo();
  console.log('PASS lost socket restores local drone and clears multiplayer UI');
  await start();
  await join();
  // Persist a valid room token at reload, then lose the entire origin.
  await page.click('#fly');
  await page.waitForSelector('#precision[aria-pressed=true]');
  await page.keyboard.press('2');
  await page.waitForSelector('#cruise[aria-pressed=true]');
  await page.context().setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#time:not(:empty)');
  await solo();
  await page.waitForSelector('#cruise[aria-pressed=true]');
  await page.click('#lan');
  await page.waitForSelector('#modal', { state: 'hidden' });
  await page.click('#use');
  await drone.waitFor({ state: 'hidden' });
  await page.reload();
  await page.waitForSelector('#time:not(:empty)');
  assert(!(await drone.isVisible()));
  assert(!(await page.locator('#modal').isVisible()));
  console.log('PASS full offline reload, local actions and persistence');
  await page.context().setOffline(false);
  // The server reserves the last socket's seat for 15 s, even after an offline reload.
  for (let i = 0; i < 80; i++) {
    if (!(await (await fetch(base + '/api/rooms')).json())[0].count) break;
    await delay(250);
  }
  // A slow identity challenge must not switch worlds after the timeout.
  await page.route(
    '**/api/challenge/*',
    async (route) => {
      await delay(6000);
      await route.continue();
    },
    { times: 1 },
  );
  await page.click('#lan');
  await page.fill('input[placeholder="Nickname"]', 'Sol');
  await page.locator('#content button').first().click();
  await page.waitForSelector('#modal', { state: 'hidden', timeout: 9000 });
  await delay(1800);
  assert.equal(await token(), null);
  assert(await page.locator('#chat').isHidden());
  assert.equal((await (await fetch(base + '/api/rooms')).json())[0].count, 0);
  console.log('PASS stalled handshake falls back and late response cannot join');
  await join();
  await page.click('#lan');
  await page.locator('#content button').first().click();
  await page.waitForSelector('#chat', { state: 'hidden' });
  assert.equal(await token(), null);
  assert.deepEqual(errors, []);
  console.log('PASS manual multiplayer return after recovery');
} finally {
  await browser?.close();
  await stop();
  await rm(data, { recursive: true });
}
