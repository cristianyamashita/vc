// node scripts/tests/aurelia-diplomacy.mjs
// --browser exercises the same orders with real controls in an isolated
// Chrome profile. See aurelia.mjs for complete five-victory playthroughs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { makeWorld } from '../../page/game/aurelia/world.js';
import * as R from '../../page/game/aurelia/rules.js';
import * as D from '../../page/game/aurelia/realms.js';
import * as T from '../../page/game/aurelia/treaties.js';
import { restoreGame, keys } from '../../page/game/aurelia/storage.js';
import { itinerary } from '../../page/game/aurelia/journey.js';

const world = makeWorld();
const fresh = () => R.newGame(world);
const roundtrip = (g) => restoreGame(JSON.stringify(g))?.g;
function order(g, op, target, fields = {}) {
  const cmd = { op, target, ...fields };
  const result = R.act(g, world, cmd);
  assert.equal(result.error, undefined, JSON.stringify({ cmd, turn: g.turn, result }));
  assert.deepEqual(roundtrip(g), g);
}
function reject(g, error, op, target, fields = {}) {
  const before = structuredClone(g);
  assert.equal(R.act(g, world, { op, target, ...fields }).error, error);
  assert.deepEqual(before, g);
}
function turn(g) {
  order(g, 'turn');
  if (g.council) order(g, 'choose', undefined, { kind: R.councilCards(g)[0] });
}
function migration() {
  const old = fresh();
  delete old.politics;
  old.turn = 1000;
  old.stock.wood = 612;
  for (const land of [old.owned, [...world.keys()]]) {
    old.owned = land;
    const current = roundtrip(old);
    assert.equal(current.politics.start, old.turn);
    const original = structuredClone(current);
    delete original.politics;
    assert.deepEqual(original, old);
    assert.deepEqual(roundtrip(current), current);
    const occupied = new Set(land);
    for (const r of current.politics.realms.slice(1)) {
      assert.equal(r.buildings[r.capital].kind, 'hall');
      for (const k of r.owned) {
        assert(!occupied.has(k));
        occupied.add(k);
      }
    }
  }
  assert.equal(restoreGame('invalid'), null);
  const ready = fresh();
  for (const invalidate of [
    (s) => s.pairs.pop(),
    (s) => s.realms[2].owned.push('0,0'),
    (s) => s.realms[4].owned.push(s.realms[1].capital),
    (s) => (s.realms[1].army = -1),
    (s) => (s.realms[3].stock.wood = -3),
    (s) => (s.pairs[1].trust = 101),
    (s) => (s.pairs[2].route = { give: 'gold', get: 'wood', pay: 2, take: 9, left: 10 }),
    (s) => s.marches.push({ from: 0, to: 1, site: '0,0', due: 2, start: 1, size: 900 }),
    (s) => s.news.push({ key: '<invalid>', a: 1, b: 0, turn: 1 }),
    (s) => s.letters.push({ kind: 'exchange', from: 1, until: 2, get: 'science', give: 'food' }),
  ]) {
    const corrupt = structuredClone(ready);
    invalidate(corrupt.politics);
    assert.equal(roundtrip(corrupt), undefined);
  }
}
function commerce() {
  const g = fresh(),
    ally = D.town(g, 1),
    rel = D.pair(g, 0, 1);
  const deal = { give: 'wood', get: 'gold' };
  const terms = D.quote(g, 0, 1, deal.give, deal.get);
  const stocks = () => [g.stock.wood + ally.stock.wood, g.stock.gold + ally.stock.gold];
  const before = stocks();
  reject(g, 'differentGoods', 'exchange', 1, { give: 'gold', get: 'gold' });
  reject(g, 'differentGoods', 'exchange', 1, { give: 'science', get: 'gold' });
  reject(g, 'moreTrust', 'ally', 1);
  order(g, 'exchange', 1, deal);
  assert.deepEqual(stocks(), before);
  assert.equal(g.stock.wood, 18 - terms.pay);
  assert.equal(g.stock.gold, 10 + terms.take);
  reject(g, 'dealLimit', 'route', 1, deal);
  order(g, 'gift', 1);
  assert.deepEqual(stocks(), before);
  reject(g, 'giftLimit', 'gift', 1);
  order(g, 'ally', 1);
  assert.equal(rel.pact, 'alliance');
  assert.equal(D.pair(g, 1, 0), rel);
  assert.deepEqual(D.routeIncome(g, 0), { science: 1 });
  assert.equal(D.defense(g, world, 0, 3, '0,0').strength, 8);
  assert.equal(D.defense(g, world, 1, 3, ally.capital).strength, 8);
  reject(g, 'locked', 'war', 1);
  order(g, 'war', 3);
  order(g, 'summon', 1, { enemy: 3 });
  assert.equal(D.pair(g, 1, 3).pact, 'war');
  reject(g, 'refuseWar', 'summon', 1, { enemy: 3 });
  order(g, 'renounce', 1);
  reject(g, 'truceActive', 'war', 1);

  const route = fresh();
  order(route, 'route', 1, deal);
  const freight = D.pair(route, 0, 1);
  assert.equal(route.stock.wood, 18 - 4 * terms.pay);
  assert.equal(route.stock.gold, 10);
  assert.deepEqual(D.routeIncome(route, 0), { gold: terms.take + 1 });
  assert.deepEqual(D.routeIncome(route, 1), { wood: terms.pay, gold: 1 });
  reject(route, 'alreadyShipping', 'exchange', 1, deal);
  for (let i = 1; i <= 4; i++) {
    const start = route.stock.gold;
    const projection = R.balance(route, world);
    turn(route);
    assert.equal(route.stock.gold, start + projection.net.gold);
    assert.equal(freight.route?.left || 0, 4 - i);
  }
  assert.deepEqual(D.routeIncome(route, 0), {});
  assert(route.politics.news.some((e) => !e.a && e.key === 'delivered'));
  const broken = fresh();
  order(broken, 'route', 1, deal);
  turn(broken);
  const holding = D.town(broken, 1).stock.gold,
    wood = broken.stock.wood;
  order(broken, 'war', 1);
  assert.equal(broken.stock.wood, wood + terms.pay * 3);
  assert.equal(D.town(broken, 1).stock.gold, holding + terms.take * 3);
  reject(broken, 'embargo', 'exchange', 1, deal);
  assert.equal(D.pair(broken, 0, 1).route, null);

  const invitation = fresh();
  turn(invitation);
  assert.equal(invitation.politics.letters[0].kind, 'exchange');
  const declined = structuredClone(invitation);
  order(declined, 'decline', 1);
  assert.equal(declined.politics.letters.length, 0);
  order(invitation, 'accept', 1);
  reject(invitation, 'locked', 'accept', 1);
  order(invitation, 'gift', 1);
  turn(invitation);
  assert.equal(invitation.politics.letters.find((l) => l.from === 1)?.kind, 'ally');
  order(invitation, 'accept', 1);
  assert.equal(D.pair(invitation, 0, 1).pact, 'alliance');
}

// Two trades and one gift secure an alliance with Verdania before the
// high marshal begins her first war. No direct edits to the treaty table.
function requestForAid() {
  const g = fresh();
  order(g, 'exchange', 2, { give: 'ore', get: 'wood' });
  order(g, 'gift', 2);
  turn(g);
  order(g, 'exchange', 2, { give: 'wood', get: 'gold' });
  order(g, 'ally', 2);
  turn(g);
  turn(g);
  const call = g.politics.letters[0];
  assert.deepEqual(call, { kind: 'arms', from: 2, enemy: 3, until: 6 });
  return g;
}
function cooperation() {
  const g = requestForAid(),
    declined = structuredClone(g),
    broken = structuredClone(g);
  const invalid = structuredClone(g);
  invalid.politics.letters[0].enemy = 1;
  assert.equal(roundtrip(invalid), undefined);
  order(declined, 'decline', 2);
  assert.equal(D.pair(declined, 0, 3).pact, 'peace');
  assert.equal(D.pair(declined, 0, 2).pact, 'alliance');
  order(broken, 'renounce', 2);
  reject(broken, 'locked', 'accept', 2);
  const trust = D.pair(g, 0, 2).trust;
  order(g, 'accept', 2);
  assert.equal(D.pair(g, 0, 3).pact, 'war');
  assert.equal(D.pair(g, 0, 2).pact, 'alliance');
  assert.equal(D.pair(g, 0, 2).trust, trust + 12);
  assert(!D.marchOf(g, 0));
  reject(g, 'locked', 'accept', 2);
}
function warfare() {
  const g = fresh();
  const site = D.army(g, 2).owned[1];
  const send = { key: site, size: 6 };
  reject(g, 'needWar', 'march', 2, send);
  order(g, 'hire');
  reject(g, 'armyFull', 'hire');
  order(g, 'war', 2);
  reject(g, 'notFrontier', 'march', 2, { key: '0,0', size: 3 });
  reject(g, 'noTroops', 'march', 2, { key: site, size: -1 });
  reject(g, 'noTroops', 'march', 2, { key: site, size: 1.5 });
  reject(g, 'noTroops', 'march', 2, { key: site, size: 7 });
  order(g, 'march', 2, send);
  assert.equal(g.actions, 0);
  assert.equal(D.army(g, 0).army, 0);
  const contested = structuredClone(g);
  T.pact(contested, 4, 2, 'war');
  T.send(contested, world, 4, 2, site, 2);
  const other = D.marchOf(contested, 4);
  assert(other.due > D.marchOf(contested, 0).due);
  contested.turn = D.marchOf(contested, 0).due;
  T.resolveCampaigns(contested, world, R.capacity);
  assert(contested.owned.includes(site));
  assert(!D.marchOf(contested, 4));
  assert.equal(D.army(contested, 4).army, 3);
  assert.equal(contested.politics.news[0].key, 'recalled');
  assert.deepEqual(roundtrip(contested), contested);
  const back = structuredClone(g);
  order(back, 'recall');
  assert.equal(D.army(back, 0).army, 6);
  assert(!D.marchOf(back, 0));
  assert.equal(back.actions, 0);
  turn(g);
  const loaded = roundtrip(g);
  const expedition = D.marchOf(loaded, 0);
  assert(expedition.due === 3);
  assert(Number.isFinite(D.campaignPosition(loaded, world, expedition).z));
  reject(loaded, 'onCampaign', 'march', 2, send);
  turn(loaded);
  turn(g);
  assert.deepEqual(loaded, g);
  assert(g.owned.includes(site));
  assert(!D.town(g, 2).owned.includes(site));
  assert.equal(D.siegeAid(g, world, 0, 2, D.capital(g, 2)), 2);
  assert(!D.marchOf(g, 0));
  assert(D.army(g, 0).army < 6);
  assert(g.politics.news.some((e) => e.key === 'captured' && !e.a && e.site === site));
  const peace = fresh();
  order(peace, 'war', 1);
  order(peace, 'march', 1, { size: 2, key: D.capital(peace, 1) });
  order(peace, 'peace', 1);
  assert.equal(D.army(peace, 0).army, 3);
  assert(!D.marchOf(peace, 0));
  reject(peace, 'truceActive', 'war', 1);
  const wall = fresh();
  const wordsBefore = D.defense(wall, world, 0, 3, '0,0').strength;
  order(wall, 'fortify');
  assert.equal(D.defense(wall, world, 0, 3, '0,0').strength, wordsBefore + 4);
  reject(wall, 'guarded', 'fortify');
  for (let j = 0; j < 4; j++) turn(wall);
  assert.equal(D.fort(wall, 0), 0);
  const mediator = fresh();
  order(mediator, 'gather', undefined, { key: '2,-1' });
  order(mediator, 'gift', 3);
  for (let i = 0; i < 3; i++) turn(mediator);
  assert.equal(D.pair(mediator, 2, 3).pact, 'war');
  const cost = mediator.stock.gold;
  order(mediator, 'mediate', 2, { enemy: 3 });
  assert.equal(D.pair(mediator, 2, 3).pact, 'peace');
  assert.equal(mediator.stock.gold, cost - 10);
  assert(!mediator.politics.marches.some((m) => [2, 3].includes(m.from) && [2, 3].includes(m.to)));
}
migration();
commerce();
cooperation();
warfare();
console.log(
  'Diplomacy: migration, validation, real shipments, letters, pacts, defense, campaigns and mediation passed.',
);

function rivals() {
  const outcomes = new Set(),
    playerNews = new Set(),
    uniqueWars = new Set();
  for (let i = 0; i < 18; i++) {
    const seed = i ? i * 103 : 316,
      w = makeWorld(seed),
      g = R.newGame(w, seed);
    const signature = JSON.stringify(g);
    assert.equal(signature, JSON.stringify(R.newGame(w, seed)));
    for (let t = 1; t <= 90 && D.alive(g, 0); t++) {
      if (g.council) R.act(g, w, { op: 'choose', kind: R.councilCards(g)[0] });
      const forecast = R.balance(g, w);
      const expected = g.stock.gold + forecast.net.gold;
      assert(!R.act(g, w, { op: 'turn' }).error);
      assert(R.validGame(g, w), JSON.stringify([seed, t]));
      const events = g.politics.news.filter((e) => e.turn === g.turn);
      for (const e of events) {
        if (e.a && e.b) {
          outcomes.add(e.key);
          if (e.key === 'declaration') uniqueWars.add([e.a, e.b].sort().join('/'));
        } else playerNews.add(e.key);
      }
      const loot = events.filter((e) => e.b === 0).reduce((sum, e) => sum + (e.gold || 0), 0);
      assert.equal(g.stock.gold, expected - loot);
      for (const m of g.politics.marches) {
        const path = itinerary(w, m.origin, m.site);
        assert(path.length > 0 && Number.isFinite(path.sample(0.72).x));
      }
      if (t % 30 === 0) assert.deepEqual(roundtrip(g), g);
    }
    assert(
      g.politics.realms
        .slice(1)
        .some((r) => r.age > 0 && r.owned.length > 7 && Object.keys(r.buildings).length > 3),
    );
  }
  for (const key of [
    'bartered',
    'newRoute',
    'delivered',
    'allied',
    'declaration',
    'departed',
    'captured',
    'repelled',
    'cityTaken',
    'peaceSigned',
  ])
    assert(outcomes.has(key), key);
  for (const key of ['envoy', 'declaration', 'departed', 'cityTaken']) assert(playerNews.has(key), key);
  assert(uniqueWars.size >= 4);
  console.log(
    'Autonomous simulation: 18 maps up to 90 turns or defeat, bilateral trade, alliances, wars, peace and player attacks passed.',
  );
}
rivals();
if (process.argv.includes('--browser')) await browser();
async function browser() {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const client = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist'],
  });
  const errors = [];
  try {
    const url = (process.env.VC_URL || 'http://127.0.0.1:8779').replace(/\/$/, '') + '/game/aurelia/index.html';
    const page = await client.newPage({ locale: 'pt-BR', viewport: { width: 960, height: 640 } });
    // Verify actual playback across page reloads, including the two timed hits.
    await page.addInitScript(() => {
      const NativeAudio = window.Audio;
      window.Audio = class extends NativeAudio {
        constructor(...args) {
          super(...args);
          this.addEventListener('timeupdate', () => {
            if (this.currentTime > 0.01 && this.volume > 0)
              sessionStorage.setItem('played:' + this.src.split('/').pop(), 'yes');
          });
        }
      };
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.text().includes('Missing translation')) errors.push(msg.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    page.setDefaultTimeout(16000);
    const click = (s) => page.locator(s).first().click();
    const button = (op) => click('#content [data-op="' + op + '"]');
    const tab = (n) => click('#content [data-tab="' + n + '"]');
    const visit = (i) => click('#courts [data-realm="' + i + '"]');
    const key = (k) => page.keyboard.press(k);
    const close = () => key('Escape');
    const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
    const heard = (name) =>
      page.waitForFunction((name) => sessionStorage.getItem('played:' + name + '.mp3') === 'yes', name);
    const saved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), keys.game);
    async function replace(g) {
      await page.evaluate(({ key, g }) => localStorage.setItem(key, JSON.stringify(g)), { key: keys.game, g });
      await page.reload();
      await ready();
    }
    await page.goto(url);
    await ready();
    const seed = await saved();
    assert.deepEqual(seed, fresh());
    await key('v');
    await button('route');
    await button('gift');
    await button('ally');
    await heard('pact');
    const alliance = await saved();
    assert.equal(D.pair(alliance, 0, 1).pact, 'alliance');
    assert.equal(D.pair(alliance, 0, 1).route.left, 4);
    await click('#content [data-action=followCart]');
    assert(await page.locator('#review').isVisible());
    await key('Enter');
    await close();
    assert(await page.locator('#content [data-action=followCart]').isVisible());
    assert.deepEqual(await saved(), alliance);
    await close();
    await key('Control+z');
    assert.equal(D.pair(await saved(), 0, 1).pact, 'peace');
    await visit(1);
    await button('ally');
    await close();
    await page.reload();
    await ready();
    assert.deepEqual(await saved(), alliance);
    await visit(3);
    await button('war');
    await close();
    assert.deepEqual(await saved(), alliance);
    await button('war');
    await click('[data-action=confirmOrder]');
    await button('summon');
    await click('[data-action=confirmOrder]');
    assert.equal(D.pair(await saved(), 1, 3).pact, 'war');
    await tab(1);
    await button('hire');
    await click('[data-action=dipHelp]');
    assert(await page.locator('#modal[data-panel=help] [data-tab="3"][aria-pressed=true]').isVisible());
    await close();
    assert(await page.locator('#war-map').isVisible());
    const target = await page.locator('#war-map').boundingBox();
    // Select a numbered hex in the default southeastern rival's territory.
    await page.mouse.click(target.x + target.width * 0.63, target.y + target.height * 0.676);
    assert.notEqual(await page.inputValue('#war-site'), D.capital(alliance, 3));
    await page.selectOption('#army-size', '4');
    await button('march');
    await heard('march');
    assert.equal(D.marchOf(await saved(), 0).size, 4);
    await button('recall');
    assert.equal(D.army(await saved(), 0).army, 6);
    await close();
    await click('#end');
    const round2 = await saved();
    assert.equal(D.pair(round2, 0, 1).route.left, 3);
    assert(round2.politics.marches.length);
    await page.reload();
    await ready();
    assert.deepEqual(await saved(), round2);
    await key('v');
    await tab(2);
    await click('#content [data-action=followArmy]');
    assert(!(await page.locator('#modal').isVisible()));
    await click('[data-action=leaveCamera]');
    assert(!(await page.locator('#review').isVisible()));
    assert.deepEqual(await saved(), round2);

    const legacy = structuredClone(seed);
    delete legacy.politics;
    await replace(legacy);
    assert.deepEqual(await saved(), legacy);
    await visit(2);
    await click('#content [data-action=locate]');
    assert(await page.locator('#details [data-action=embassy]').isVisible());
    assert.equal(await page.locator('#details [data-action=annex]').count(), 0);
    await click('#details [data-action=embassy]');
    await button('war');
    await click('[data-action=confirmOrder]');
    await tab(1);
    await button('hire');
    const site = D.army(seed, 2).owned[1];
    await page.selectOption('#war-site', site);
    await button('march');
    await close();
    await click('#end');
    await page.reload();
    await ready();
    await click('#end');
    const conquest = await saved();
    assert(conquest.owned.includes(site));
    assert(D.pair(conquest, 0, 2).pact === 'war');
    await key('v');
    await tab(3);
    await page.selectOption('[data-dip=topic]', 'engagements');
    await page.selectOption('[data-dip=nation]', 'realm3');
    assert.equal(await page.locator('#content .dispatch').count(), 0);
    await page.selectOption('[data-dip=nation]', 'realm0');
    assert.equal(await page.locator('#content .dispatch').count(), 1);
    await click('#content [data-action=replayBattle]');
    await page.waitForSelector('#review.resolved');
    await key('Enter');
    assert.deepEqual(await saved(), conquest);
    await click('[data-action=replayAgain]');
    assert(!(await page.locator('#review.resolved').count()));
    await click('[data-action=stopReview]');
    assert(await page.locator('#content [data-action=replayBattle]').first().isVisible());
    assert.equal(await page.inputValue('[data-dip=topic]'), 'engagements');
    assert.equal(await page.inputValue('[data-dip=nation]'), 'realm0');
    await close();
    assert.deepEqual(await saved(), conquest);
    await visit(2);
    await button('peace');
    await close();
    assert(D.pair(await saved(), 0, 2).truce > 3);

    const request = requestForAid();
    await replace(request);
    await key('v');
    await button('accept');
    assert((await page.locator('#content h3').innerText()).includes('Ferralta'));
    await click('[data-action=cancelOrder]');
    assert.deepEqual(await saved(), request);
    await button('accept');
    await click('[data-action=confirmOrder]');
    const response = await saved();
    assert.equal(D.pair(response, 0, 3).pact, 'war');
    assert.equal(D.pair(response, 0, 2).pact, 'alliance');
    assert(!D.marchOf(response, 0));
    await close();

    await replace(seed);
    await click('#end');
    await heard('envoy');
    await click('#front');
    await button('accept');
    assert.equal(D.pair(await saved(), 0, 1).traded, 2);
    await close();
    const med = fresh();
    order(med, 'gather', undefined, { key: '2,-1' });
    order(med, 'gift', 3);
    for (let t = 0; t < 3; t++) turn(med);
    await replace(med);
    await key('v');
    await tab(2);
    await button('mediate');
    assert.equal(D.pair(await saved(), 2, 3).pact, 'peace');
    await tab(3);
    assert((await page.locator('#content .dispatch').count()) >= 5);
    await close();
    const missed = await page.evaluate(() =>
      ['pact', 'horn', 'march', 'strike', 'parry', 'envoy'].filter(
        (name) => sessionStorage.getItem('played:' + name + '.mp3') !== 'yes',
      ),
    );
    assert.deepEqual(missed, []);

    // All diplomacy views stay usable in the desktop shell, in portrait,
    // and in narrow landscape. Dialogs may scroll vertically.
    for (const language of ['en', 'pt', 'ja']) {
      await page.selectOption('#lang-switcher', language);
      await click('#theme-switcher');
      await key('v');
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [568, 320],
        [720, 480],
        [960, 640],
      ]) {
        await page.setViewportSize({ width, height });
        for (const n of [0, 1, 2, 3]) {
          await tab(n);
          const issues = await page.evaluate(() => {
            const nodes = [
              document.body,
              ...document.querySelectorAll('#content,#content button,#content .dip-block'),
            ];
            return nodes
              .filter((el) => el.offsetWidth && el.scrollWidth - el.clientWidth > 3)
              .map((el) => [
                el.id || el.className,
                el.textContent.slice(0, 40),
                el.scrollWidth - el.clientWidth,
              ]);
          });
          assert.deepEqual(issues, [], JSON.stringify({ language, width, height, n, issues }));
        }
      }
      await close();
    }
    assert.deepEqual(errors, []);
    console.log(
      'Chrome: migration, deals, undo, recall, war, captured land, peace, mediation, replays, audio and responsive diplomacy passed.',
    );
  } finally {
    await client.close();
  }
}
