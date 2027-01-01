import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { flightFields, branches } from '../../../page/game/hydratation-city/airfields.js';
import { clothingOrder } from '../../../page/game/hydratation-city/clothing.js';
import { clothingStore } from '../../../page/game/hydratation-city/world.js';
import { command, pose, rentalCar, rentalQuote } from '../../../page/game/hydratation-city/core.js';
import { readFile } from 'node:fs/promises';
import { returning } from './returning.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
let b = returning(await chromium.launch({ channel: 'chrome' }));
try {
  const base = process.env.VC_URL || 'http://127.0.0.1:8914';
  let p = await b.newPage();
  p.on('dialog', (d) => d.accept());
  await p.goto(base + '/game/hydratation-city/');
  await p.waitForSelector('#time:not(:empty)');
  await p.click('#config');
  await p.check('#hc-showKeys');
  await p.keyboard.press('Escape');
  await p.click('#time');
  await p.fill('#environment [name=hour]', '21:15');
  await p.check('#environment [name=paused]');
  await p.selectOption('#environment [name=weather]', 'rain');
  await p.click('#environment button');
  await p.evaluate(async () => {
    await (await import('./identity.js')).exportKey('sample');
  });
  await p.keyboard.press('1');
  await p.waitForSelector('main.skating');
  await p.keyboard.press('2');
  await p.waitForSelector('#skate-fast[aria-pressed=true]');
  await p.click('#map');
  await p.click('#map-layer');
  await p.getByRole('slider').fill('64');
  const prefs = 'vc.hydratationCity.prefs.v1';
  const key = 'vc.hydratationCity.places.v1';
  const saved = JSON.stringify([{ savedName: 'Park', x: 3, z: 6, y: 0, floor: 'G' }]);
  await p.evaluate(([key, saved]) => localStorage.setItem(key, saved), [key, saved]);
  // What the newspaper wrote about the player.
  const newsKey = 'vc.hydratationCity.news.v1';
  const news = JSON.stringify({ days: { '2027-01-01': { people: { n: 3, district: 'Nova', street: 'V5' } } }, read: '' });
  await p.evaluate(([key, saved]) => localStorage.setItem(key, saved), [newsKey, news]);
  // A replay with a name belongs in the backup; the recording of the last minutes does not.
  const replayId = await p.evaluate(async () => {
    const { recentReels, replays } = await import('./replay-store.js');
    const reel = { take: 1, when: Date.now(), ticks: 30, marks: [], text: '{"ticks":30}' };
    await recentReels.keep(reel);
    return replays.save({ name: 'Volta 日本', when: 7, from: 0, to: 30, reels: [reel] });
  });
  await p.goto(base + '/utils/backup.html');
  let [download] = await Promise.all([p.waitForEvent('download'), p.click('#btn-export')]);
  let data = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.ok(!('HydratationCityIdentityDB' in data.indexedDB));
  assert.ok(!('HydratationCityRecorderDB' in data.indexedDB));
  const recordings = data.indexedDB.HydratationCityReplaysDB;
  assert.deepEqual(
    [recordings.stores.saved.length, recordings.stores.saved[0].value.name, recordings.stores.tapes[0].value.reels[0].text],
    [1, 'Volta 日本', '{"ticks":30}'],
  );
  assert.equal(data.localStorage[key], saved);
  assert.equal(data.localStorage[newsKey], news);
  assert.equal(JSON.parse(data.localStorage[prefs]).mapZoom, 64);
  assert.equal(JSON.parse(data.localStorage[prefs]).satellite, true);
  assert.equal(JSON.parse(data.localStorage[prefs]).showKeys, true);
  let orig = data.indexedDB.HydratationCityDB;
  assert.ok(orig.stores.saves.length === 1);
  assert.deepEqual(orig.stores.saves[0].value.world.houseDoors, {});
  const { skating, boards, aircraft } = orig.stores.saves[0].value.world;
  assert.deepEqual(
    aircraft.map((v) => v.type),
    flightFields.flatMap((f) => Object.keys(f.stands)),
  );
  // Exercise nested in-flight targets in both restore modes.
  aircraft[0].autopilot = { altitude: 120, airspeed: 150 };
  aircraft[1].autopilot = { home: true, final: true };
  aircraft[2].ticket = { from: 'bruma', to: 'kiri', departAt: 1234, taxi: 5 };
  const world = orig.stores.saves[0].value.world;
  world.dealerReturns = [
    { rescue: 'ems42', car: { id: 'tow', type: 'gtr', paint: 'blue', mods: { wing: true } }, retryAt: world.tick + 30 },
  ];
  assert.deepEqual([world.hour, world.hourPaused, world.soloWeather], [21.25, true, 'rain']);
  const player = world.players.local,
    desk = branches.at(-1).desk;
  assert.deepEqual(player.hair, { style: 'crop', color: '#251c1a' });
  player.hair = { style: 'waves', color: '#9755eb' };
  Object.assign(player, pose(clothingStore.x, clothingStore.z), { cash: 1735 });
  const outfit = {
    top: { style: 'hoodie', color: '#1c9073' }, bottom: { style: 'cargo', color: '#213242' },
    backpack: { style: 'trek', color: '#123456' }, shoes: { style: 'boots', color: '#804030' },
    swim: { style: 'trunks', color: '#2264d1' },
  };
  assert.equal(command(world, player, clothingOrder(outfit)), 'clothingDone');
  assert.equal(player.cash, 920);
  Object.assign(player, pose(desk.x, desk.z));
  assert.equal(command(world, player, rentalQuote('sedan', 3).key), 'carRented');
  player.found = ['farol', 'bruma'];
  player.homes = ['flat'];
  world.decor = { h0: { couch: 123 } };
  player.missionReady = { theft: Date.now() + 3600000 };
  assert.equal(command(world, player, 'mission:haul'), 'missionStarted');
  const rental = rentalCar(world, player);
  assert.deepEqual(rental.mods, { turbo: true, nitro: true });
  const tuned = world.cars.find(c => c.type === 'mustang');
  Object.assign(tuned, {
    bodyColor: 0x1747ee,
    mods: {
      turbo: true, turbo2: true, tires: true, brakes: true, autopilot: true,
      vinyl: { pattern: 1, ink: '#ffffff' }, neon: { mode: 'neonWings', color: '#9862ff', on: false },
    },
    bestLap: 3500, nitroReady: 480,
  });
  player.owned.push('pistol','sniper');
  player.offer = { id: 's420', car: 'classic-opala', base: 11000, price: 7700, accepted: true };
  const buses = orig.stores.saves[0].value.world.cars.filter((c) => c.type === 'bus');
  const trucks = orig.stores.saves[0].value.world.cars.filter((c) =>
    ['boxTruck', 'flatbed'].includes(c.type),
  );
  assert.equal(new Set(trucks.map((c) => c.type)).size, 2);
  assert.equal(new Set(buses.map((c) => c.line)).size, 4);
  assert.deepEqual(skating, { 0: 'roller' });
  assert.equal(orig.stores.saves[0].value.world.players.local.skateFast, true);
  assert.ok(boards.length > 1);
  const pub = () =>
    p.evaluate(async () => {
      let value = await (await import('../game/hydratation-city/identity.js')).exportKey('sample');
      return JSON.parse(value).pub;
    });
  let before = await pub();
  data.indexedDB = {
    HydratationCityDB: orig,
    HydratationCityReplaysDB: recordings,
    HydratationCityIdentityDB: orig,
    HydratationCityRecorderDB: orig,
  };
  const recentCount = () =>
    p.evaluate(async () => (await (await import('../game/hydratation-city/replay-store.js')).recentReels.all()).length);
  const recentBefore = await recentCount();
  for (let mode of ['merge', 'replace']) {
    await p.evaluate((keys) => keys.forEach((key) => localStorage.removeItem(key)), [key, prefs, newsKey]);
    await p.evaluate(async (id) => (await import('../game/hydratation-city/replay-store.js')).replays.remove(id), replayId);
    const doors = { 0: mode === 'merge' ? 1 : 33, 41: 4 };
    orig.stores.saves[0].value.world.houseDoors = doors;
    await p.locator('#file-input').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await p.click('#btn-import-' + mode);
    await p.waitForFunction(() => !document.querySelector('#btn-import-replace').disabled);
    const restored = await p.evaluate(async () => {
      const db = await openIDB('HydratationCityDB', 1);
      const [solo] = await readAllFromStore(db, 'saves');
      db.close();
      const { houseDoors, skating, boards, players, transit, cars } = solo.value.world;
      return {
        houseDoors,
        environment: [solo.value.world.hour, solo.value.world.hourPaused, solo.value.world.soloWeather],
        aircraft: solo.value.world.aircraft,
        dealerReturns: solo.value.world.dealerReturns,
        tuned: cars.find((c) => c.type === 'mustang'),
        rental: cars.find((c) => c.rental),
        skating,
        boards,
        job: players.local.job,
        offer: players.local.offer,
        missionReady: players.local.missionReady,
        found: players.local.found,
        homes: players.local.homes,
        decor: solo.value.world.decor,
        owned: players.local.owned,
        hair: players.local.hair,
        clothes: players.local.clothes,
        wardrobe: players.local.wardrobe,
        skateFast: players.local.skateFast,
        transit,
        buses: cars.filter((c) => c.type === 'bus'),
        trucks: cars.filter((c) => ['boxTruck', 'flatbed'].includes(c.type)),
      };
    });
    assert.deepEqual(restored, {
      houseDoors: doors,
      environment: [21.25, true, 'rain'],
      aircraft,
      dealerReturns: world.dealerReturns,
      rental,
      tuned,
      skating,
      boards,
      job: player.job,
      offer: player.offer,
      missionReady: player.missionReady,
      found: player.found,
      homes: player.homes,
      decor: world.decor,
      owned: player.owned,
      hair: player.hair,
      clothes: outfit,
      wardrobe: player.wardrobe,
      skateFast: true,
      transit: true,
      buses,
      trucks,
    });
    assert.equal(await pub(), before);
    assert.equal(await recentCount(), recentBefore);
    const { list, tape } = await p.evaluate(async (id) => {
      const { replays } = await import('../game/hydratation-city/replay-store.js');
      return { list: await replays.list(), tape: await replays.load(id) };
    }, replayId);
    assert.deepEqual(list.map((o) => [o.id, o.name, o.ticks]), [[replayId, 'Volta 日本', 30]]);
    assert.equal(tape.reels[0].text, '{"ticks":30}');
    assert.equal(await p.evaluate((key) => localStorage.getItem(key), prefs), data.localStorage[prefs]);
    assert.equal(await p.evaluate((key) => localStorage.getItem(key), key), saved);
    assert.equal(await p.evaluate((key) => localStorage.getItem(key), newsKey), news);
  }
  console.log(
    'PASS export, merge and replace preserved doors, skates, boards, buses, trucks, saved replays and private identity',
  );
} finally {
  await b.close();
}
