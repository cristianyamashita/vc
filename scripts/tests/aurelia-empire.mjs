// node scripts/tests/aurelia-empire.mjs [--browser]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { makeWorld } from '../../page/game/aurelia/world.js';
import { keys, restoreGame } from '../../page/game/aurelia/storage.js';
import * as R from '../../page/game/aurelia/rules.js';
import * as D from '../../page/game/aurelia/realms.js';
import * as C from '../../page/game/aurelia/cities.js';
import * as T from '../../page/game/aurelia/treaties.js';
import { translator } from '../../page/game/aurelia/i18n.js';
import { cityName } from '../../page/game/aurelia/empire-i18n.js';

const w = makeWorld();
const fresh = () => R.newGame(w);
const roundtrip = (g) => restoreGame(JSON.stringify(g))?.g;
const clone = (g) => structuredClone(g);
const residents = (g) => D.all.reduce((n, i) => n + D.town(g, i).pop, 0);
const parcels = (g) => D.all.flatMap((i) => D.town(g, i).owned).sort();
const assets = (g) =>
  D.all.flatMap((i) => Object.entries(D.town(g, i).buildings).map(([k, b]) => k + ':' + b.kind)).sort();
const nameAt = (g, k) => cityName(translator('pt'), g.politics.cities[k]);
function verify(g) {
  assert(R.validGame(g, w), 'Invalid save after turn ' + g.turn);
  assert.deepEqual(roundtrip(g), g);
  const land = parcels(g);
  assert.equal(land.length, new Set(land).size);
  let total = 0;
  for (const i of D.all) {
    const r = D.town(g, i),
      cities = C.districts(g, w, i);
    total += cities.length;
    assert.equal(D.alive(g, i), !!cities.length);
    assert.equal(cities.filter((d) => d.main).length, Number(D.alive(g, i)));
    assert.deepEqual(cities.flatMap((d) => d.plots).sort(), [...r.owned].sort());
    assert.equal(
      cities.reduce((n, d) => n + d.people, 0),
      r.pop,
    );
    assert.equal(
      cities.reduce((n, d) => n + d.beds, 0),
      R.capacity(r),
    );
    for (const city of cities) {
      assert(city.plots.includes(city.key));
      assert(city.people >= 2 && city.people <= city.beds);
      assert.equal(D.ownedBy(g, city.key), i);
      assert(D.isFrontier(g, w, i, city.key));
    }
    if (!D.alive(g, i)) {
      assert.equal(D.capital(g, i), null);
      assert.equal(D.contacts(g, i).length, 0);
      assert(!D.atRisk(g, i).length && !D.marchOf(g, i));
      assert(!g.politics.letters.some((l) => l.from === i || l.enemy === i));
    }
  }
  assert.equal(total, Object.keys(g.politics.cities).length);
}
function order(g, op, fields = {}) {
  const r = R.act(g, w, { op, ...fields });
  assert(!r.error, JSON.stringify({ op, fields, error: r.error, turn: g.turn }));
  verify(g);
  return r.events;
}
function reject(g, cmd, error) {
  const before = clone(g);
  assert.equal(R.act(g, w, cmd).error, error);
  assert.deepEqual(g, before);
}
function turn(g) {
  const events = order(g, 'turn');
  if (g.council) order(g, 'choose', { kind: R.councilCards(g)[0] });
  return events;
}
// Direct resolution isolates the transfer from the next harvest, governor
// spending and natural growth, so the conservation checks are exact.
function finish(g, from) {
  const people = residents(g),
    buildings = assets(g),
    land = parcels(g);
  g.turn = D.marchOf(g, from).due;
  T.resolveCampaigns(g, w);
  const e = g.politics.news.find((e) => e.key === 'cityTaken' && e.a === from && e.turn === g.turn);
  assert(e, 'Expected to take a city');
  assert.equal(residents(g), people);
  assert.deepEqual(assets(g), buildings);
  assert.deepEqual(parcels(g), land);
  verify(g);
  return e;
}

const opening = fresh();
const build = { op: 'foundCity', key: '3,0' };
reject(opening, build, 'needSettlers');
turn(opening);
for (const key of ['0,0', '1,1', '1,-2', '8,0', '6,-4']) reject(opening, { ...build, key }, 'badCitySite');
const initial = clone(opening);
const plots = opening.owned.length;
order(opening, 'foundCity', build);
assert.equal(opening.actions, initial.actions - 1);
assert.equal(opening.owned.length, plots + 3);
assert.equal(opening.pop, initial.pop);
assert.equal(opening.stock.ore, initial.stock.ore - C.charterCost.ore);
assert.equal(R.balance(opening, w).net.science, R.balance(initial, w).net.science + 1);
assert.deepEqual(D.seats(opening, 0), ['0,0', '3,0']);
assert.equal(nameAt(opening, '3,0'), 'Porto da Luz');
assert.equal(D.baseFor(opening, w, 0, '6,-4'), '3,0');
assert.equal(D.baseFor(opening, w, 0, '-6,5'), '0,0');
reject(opening, { op: 'demolish', key: '3,0' }, 'protected');
reject(opening, build, 'badCitySite');
const far = [...w.values()].find((c) => C.citySite(opening, c));
reject(opening, { op: 'foundCity', key: far.key }, 'needSettlers');
{
  const hungry = clone(opening);
  hungry.stock.food = 0;
  hungry.hungry = 1;
  delete hungry.buildings['1,0'];
  turn(hungry);
  assert.equal(hungry.pop, 4, 'No occupied city can starve to zero');
}
{
  // The Renaissance victor takes an Electric Age city. Its buildings
  // keep their levels even though the local technologies differ.
  const g = fresh(),
    r = D.town(g, 2);
  r.age = 3;
  r.buildings[r.capital].level = 4;
  r.buildings['5,-3'].level = 4;
  r.buildings['7,-5'].level = 3;
  D.settleSite(r, w.get('7,-4'), 'library', 4);
  D.settleSite(r, w.get('5,-4'), 'forge', 3);
  D.settleSite(r, w.get('6,-5'), 'market', 3);
  r.pop = R.capacity(r);
  r.army = 0;
  g.age = 1;
  C.advanceHalls(g);
  D.army(g, 0).army = 8;
  const site = r.capital,
    count = r.pop;
  order(g, 'war', { target: 2 });
  order(g, 'march', { target: 2, key: site, size: 8 });
  const e = finish(g, 0);
  assert(e.eliminated && e.main && !e.successor);
  assert.equal(e.people, count);
  assert.equal(D.foreign(g, site), 0);
  assert.equal(g.buildings[site].level, 4);
  assert.equal(g.buildings['7,-4'].level, 4);
  assert.equal(g.buildings['5,-4'].kind, 'forge');
  assert(g.cleared.includes('6,-5'));
  assert.equal(R.housing(g, g.buildings['5,-3']), 16);
  assert(!R.has(g, 'engines') && !R.has(g, 'writing'));
  assert.equal(R.unlock(g, 'library'), 'writing');
  assert(R.balance(g, w).produced.science >= 14);
  assert.equal(g.pop, 3 + count);
  assert.equal(D.town(g, 2).pop, 0);
  for (const op of ['exchange', 'route', 'gift', 'ally', 'peace', 'war', 'march', 'summon', 'accept'])
    reject(g, { op, target: 2 }, 'locked');
  reject(g, { op: 'mediate', target: 1, enemy: 2 }, 'locked');
  const old = clone(r);
  turn(g);
  assert.deepEqual(D.town(g, 2), old);
}

// One surviving city is enough for the player to move the capital, retain
// a garrison and treaties and later retake the original seat.
const contested = clone(opening);
{
  const g = contested;
  T.pact(g, 0, 1, 'war');
  T.exchange(g, 0, 4, 'wood', 'water', true);
  T.send(g, w, 0, 1, D.capital(g, 1), 3);
  assert.equal(D.marchOf(g, 0).origin, '0,0');
  D.army(g, 1).army = 6;
  T.send(g, w, 1, 0, '0,0', 6);
  // The expedition at the old seat is withdrawn when the city falls.
  g.politics.marches.reverse();
  const e = finish(g, 1);
  assert(!e.eliminated && e.main);
  assert.equal(e.successor, '3,0');
  assert.equal(D.capital(g, 0), '3,0');
  assert.equal(D.ownedBy(g, '0,0'), 1);
  assert.equal(D.army(g, 0).army, 3);
  assert(!D.marchOf(g, 0));
  assert.equal(D.pair(g, 0, 1).pact, 'war');
  assert(D.pair(g, 0, 4).route);
  assert.equal(D.army(g, 1).buildings['-2,0'].kind, 'bridge');
  assert.equal(g.pop, 2);
  assert.equal(g.buildings['3,0'].kind, 'hall');
}
{
  const g = clone(contested);
  D.army(g, 1).army = 0;
  D.army(g, 0).army = 6;
  order(g, 'march', { target: 1, key: '0,0', size: 6 });
  assert.equal(D.marchOf(g, 0).origin, '3,0');
  const e = finish(g, 0);
  assert(!e.main && !e.eliminated);
  assert.equal(nameAt(g, '0,0'), 'Aurélia');
  assert.equal(D.capital(g, 0), '3,0');
  assert.equal(g.buildings['-2,0'].kind, 'bridge');
  assert.equal(D.seats(g, 0).length, 2);
  assert(g.politics.news.some((e) => e.key === 'cityTaken' && e.successor === '3,0'));
  // Advance every hall, including former capitals and annexed provinces.
  g.pop = 6;
  g.buildings['-1,0'].level = 2;
  g.discoveries.push('carpentry', 'irrigation');
  Object.assign(g.stock, { gold: 30, ore: 30 });
  order(g, 'advance');
  for (const k of D.seats(g, 0)) assert.equal(g.buildings[k].level, 2);
}
let occupiedObservatory;
{
  // The observatory is unique even after an enemy captures the city
  // containing it. Recapturing the district brings its science back.
  const g = clone(opening);
  g.age = 3;
  g.discoveries = R.sciences.flat();
  C.advanceHalls(g);
  Object.assign(g.stock, R.prices.dome);
  assert.equal(R.observatoryOwner(g), undefined);
  order(g, 'build', { key: '0,1', kind: 'dome' });
  assert.equal(g.victory, 'stars');
  D.army(g, 0).army = 0;
  const enemy = D.army(g, 1);
  enemy.age = 1;
  C.advanceHalls(enemy);
  enemy.army = D.sizeLimit(g, 1);
  T.pact(g, 0, 1, 'war');
  T.send(g, w, 1, 0, '0,0', enemy.army);
  finish(g, 1);
  assert.equal(R.observatoryOwner(g), 1);
  g.actions = 2;
  occupiedObservatory = clone(g);
  reject(g, { op: 'build', kind: 'dome', key: '4,-1' }, 'unique');
  D.army(g, 0).army = 10;
  order(g, 'march', { target: 1, key: '0,0', size: 10 });
  finish(g, 0);
  assert.equal(R.observatoryOwner(g), 0);
  assert.equal(g.victory, 'stars');
  assert.equal(g.buildings['0,1'].kind, 'dome');
}

// Three wars, an active alliance, a caravan, a request for help and
// converging armies. A fallen court cannot collect twice, return a dead
// army, leave a ghost ally or give the next attacker a new enemy.
const caravan = fresh();
{
  const g = caravan;
  const victim = D.army(g, 1),
    site = victim.capital;
  order(g, 'route', { target: 1, give: 'wood', get: 'gold' });
  const reserved = { ...D.pair(g, 0, 1).route };
  T.pact(g, 0, 1, 'alliance');
  T.pact(g, 1, 2, 'war');
  T.pact(g, 3, 1, 'war');
  T.pact(g, 4, 1, 'war');
  D.army(g, 3).army = 6;
  T.send(g, w, 3, 1, site, 6);
  g.turn++;
  T.send(g, w, 1, 2, D.capital(g, 2), victim.army);
  T.send(g, w, 4, 1, victim.owned[1], 2);
  g.turn = D.marchOf(g, 3).due - 1;
  g.politics.letters = [{ kind: 'arms', from: 1, enemy: 2, until: g.turn + 1 }];
  verify(g);
  const { net } = R.balance(g, w),
    prior = clone(g.stock);
  order(g, 'turn');
  assert.equal(g.stock.gold, prior.gold + net.gold);
  assert.equal(g.stock.wood, prior.wood + net.wood + reserved.pay * (reserved.left - 1));
  assert.equal(g.stock.science, prior.science + net.science);
  assert.equal(D.ownedBy(g, site), 3);
  assert.equal(D.seats(g, 3).length, 2);
  assert.equal(D.pair(g, 0, 1), undefined);
  assert.equal(D.pair(g, 3, 4).pact, 'peace');
  assert.equal(D.army(g, 4).army, 3);
  assert.equal(D.army(g, 1).army, 0);
  assert.equal(g.politics.pairs.length, 6);
  assert.equal(g.politics.letters.length, 0);
  assert.deepEqual(D.routeIncome(g, 0), {});
  assert(g.politics.news.some((e) => e.key === 'recalled' && e.a === 4));
}

function campaignBeforeFall(g = fresh()) {
  // No campaigning or policy changes on behalf of the idle player.
  for (let i = 0; i < 60; i++) {
    const before = clone(g);
    const events = turn(g);
    if (events.some((e) => e.key === 'defeat')) return before;
  }
  assert.fail('Expected the undefended capital to fall');
}
const lastDefense = campaignBeforeFall();
const fallen = clone(lastDefense);
{
  assert(lastDefense.politics.news.some((e) => e.key === 'cityFounded' && e.a > 0));
  assert(lastDefense.politics.news.some((e) => e.key === 'cityTaken' && e.a && e.b && e.eliminated));
  turn(fallen);
  const g = fallen,
    over = D.army(g, 0).fallen;
  assert.equal(over.by, 3);
  assert.equal(over.turn, g.turn);
  assert.equal(D.ownedBy(g, '0,0'), 3);
  assert.equal(g.owned.length + g.pop + g.actions, 0);
  assert.equal(g.council, false);
  assert.equal(g.victory, null);
  assert.equal(R.balance(g, w).growth, 0);
  assert.deepEqual(g.politics.letters, []);
  for (const op of [
    'turn',
    'research',
    'hire',
    'choose',
    'foundCity',
    'war',
    'gather',
    'build',
    'trade',
    'march',
    'accept',
  ]) {
    reject(g, { op, key: '0,0', target: 1 }, 'defeat');
  }
  // If a siege lands on the first turn of spring there is no ballot
  // for a defeated player.
  const spring = fresh();
  spring.turn = 3;
  D.army(spring, 0).army = 0;
  T.pact(spring, 1, 0, 'war');
  D.army(spring, 1).army = 6;
  T.send(spring, w, 1, 0, '0,0', 6);
  const arrival = D.marchOf(spring, 1).due;
  assert.equal(arrival, 5);
  spring.turn = arrival - 1;
  order(spring, 'turn');
  assert(!spring.council && !D.alive(spring, 0));
}

// Earn dominion before the last era. Every realm has exactly one seat
// in this fixture. A tie never transfers a city.
const finalCampaign = fresh();
let finalEve, firstEve;
{
  const g = finalCampaign;
  for (const [j, i] of D.ids.entries()) {
    g.actions = 2;
    g.stock.food = 32;
    const target = D.army(g, i);
    target.army = 0;
    D.army(g, 0).army = 6;
    order(g, 'war', { target: i });
    const key = target.capital;
    order(g, 'march', { target: i, key, size: 6 });
    g.turn = D.marchOf(g, 0).due - 1;
    if (!j) firstEve = clone(g);
    if (j === 3) finalEve = clone(g);
    const result = order(g, 'turn');
    assert.equal(D.rivals(g).length, 3 - j);
    assert.equal(D.seats(g, 0).length, j + 2);
    assert.equal(g.victory, j === 3 ? 'dominion' : null);
    assert.equal(
      result.some((e) => e.key === 'win'),
      j === 3,
    );
    if (g.council) order(g, 'choose', { kind: R.councilCards(g)[0] });
  }
  assert.equal(g.age, 0);
  assert.equal(g.politics.pairs.length, 0);
  assert.equal(g.politics.marches.length, 0);
  assert.equal(g.politics.letters.length, 0);
  assert(R.goals(g).dominion.every(([n, goal]) => n >= goal));
  turn(g);
  const draw = clone(firstEve);
  D.army(draw, 1).army = 3;
  T.resolveCampaigns(draw, w);
  order(draw, 'turn');
  assert(draw.politics.news.some((e) => e.key === 'repelled' && e.attack === e.strength));
  assert(D.alive(draw, 1));
  assert.equal(D.seats(draw, 0).length, 1);
}

// Migration of a prior diplomacy save with a live expedition and a tribute.
// Old spoils must not be silently reinterpreted as a change of ownership.
const legacy = clone(firstEve);
legacy.politics.crowns = [3];
delete legacy.politics.cities;
for (const m of legacy.politics.marches) delete m.origin;
legacy.politics.news.unshift({
  key: 'siegeWon',
  turn: 1,
  a: 0,
  b: 3,
  site: '2,4',
  lost: 1,
  killed: 0,
  allies: [],
  attack: 6,
  strength: 3,
  gold: 8,
  ore: 5,
});
{
  const historic = clone(legacy);
  historic.politics.realms[2].pop = 7;
  const restored = roundtrip(historic);
  assert.equal(restored.politics.realms[2].pop, 7);
  assert.equal(R.capacity(D.town(restored, 2)), 7);
  verify(restored);
  const upgraded = roundtrip(legacy);
  assert.equal(D.marchOf(upgraded, 0).origin, '0,0');
  assert.equal(D.ownedBy(upgraded, '2,4'), 3);
  assert(upgraded.politics.news.some((e) => e.key === 'siegeWon'));
  assert.deepEqual(upgraded.owned, legacy.owned);
  verify(upgraded);
  turn(upgraded);
  assert(!D.alive(upgraded, 1));
}
for (const [base, invalid] of [
  [opening, (s) => delete s.cities['3,0']],
  [opening, (s) => (s.cities['3,0'].serial = 1)],
  [opening, (s) => (s.realms[2].buildings['6,-4'].legacyBeds = -2)],
  [opening, (s) => (s.cities['3,0'].founder = 'player')],
  [opening, (s) => (s.cities['3,0'].since = 9999)],
  [opening, (s) => (s.realms[0].capital = '-1,0')],
  [opening, (s) => (s.realms[0].capital = null)],
  [contested, (s) => (s.realms[0].capital = '0,0')],
  [contested, (s) => s.realms[1].owned.push('3,0')],
  [firstEve, (s) => (s.marches[0].origin = '-6,5')],
  [firstEve, (s) => (s.marches[0].to = 2)],
  [fallen, (s) => (s.realms[0].army = 1)],
  [fallen, (s) => (s.realms[0].fallen.by = 0)],
  [fallen, (s) => (s.realms[0].fallen = null)],
  [finalCampaign, (s) => (s.realms[1].capital = '-2,-3')],
  [finalCampaign, (s) => s.pairs.push(fresh().politics.pairs[0])],
  [finalCampaign, (s) => (s.news.find((e) => e.key === 'cityTaken').people = -1)],
  [finalCampaign, (s) => (s.news.find((e) => e.key === 'cityTaken').successor = '<x>')],
]) {
  const corrupt = clone(base);
  invalid(corrupt.politics);
  assert.equal(roundtrip(corrupt), undefined, String(invalid));
}
console.log(
  'Empire: cities, income, capture, succession, recapture, defense, AI, refunds, elimination, early victory, save migration and invalid saves passed.',
);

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
    const base = (process.env.VC_URL || 'http://127.0.0.1:8779').replace(/\/$/, '');
    const page = await client.newPage({ locale: 'pt-BR', viewport: { width: 960, height: 640 } });
    page.setDefaultTimeout(18000);
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('Missing translation')) errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.stack));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const click = (s) => page.locator(s).first().click();
    const hit = (k) => page.keyboard.press(k);
    const esc = () => hit('Escape');
    const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' });
    const panel = (p) => page.waitForSelector('#modal[open][data-panel="' + p + '"]');
    const op = (k) => click('#content [data-op="' + k + '"]');
    const action = (k) => click('#content [data-action="' + k + '"]');
    const tab = (n) => click('#content [data-tab="' + n + '"]');
    const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), keys.game);
    const reload = async (g) => {
      if (g) await page.evaluate(({ k, g }) => localStorage.setItem(k, JSON.stringify(g)), { k: keys.game, g });
      await page.reload();
      await ready();
    };
    const verifyLayout = async (tag) => {
      const overflow = await page.evaluate(() =>
        [
          document.body,
          ...document.querySelectorAll(
            '#content,#content button,#content .city-focus,.city-row,.siege-stakes,.siege-record,.review-title,.review-end,#details .inspect-body,#actions button',
          ),
        ]
          .filter((e) => e.offsetWidth && e.scrollWidth > e.clientWidth + 3)
          .map((e) => [e.id || e.className, e.scrollWidth - e.clientWidth, e.textContent.slice(0, 42)]),
      );
      assert.deepEqual(overflow, [], JSON.stringify({ tag, overflow }));
      assert.deepEqual(errors, []);
    };
    const sizes = [
      [960, 640],
      [320, 568],
      [390, 844],
      [568, 320],
      [720, 480],
    ];
    const resize = async (tag) => {
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await verifyLayout([tag, width, height]);
      }
      await page.setViewportSize({ width: 960, height: 640 });
    };
    await page.goto(base + '/game/aurelia/index.html');
    await ready();
    await click('#audio');
    await hit('i');
    await panel('empire');
    assert(await page.locator('#content [data-kind=foundCity]').isDisabled());
    await tab(1);
    assert.equal(await page.locator('.city-row').count(), 5);
    await click('[data-action=dipHelp]');
    await panel('help');
    await esc();
    await panel('empire');
    await esc();
    await click('#end');
    await click('#empire');
    await click('#content [data-kind=foundCity]');
    await click('#points [data-plot="3,0"]');
    assert.deepEqual(await saved(), opening);
    await esc();
    await click('[data-action=undo]');
    assert.deepEqual(await saved(), initial);
    await reload(opening);
    await hit('i');
    await click('.city-row[data-key="3,0"]');
    await action('cityBuildings');
    await panel('income');
    assert.equal(await page.locator('#content .building-line').count(), 1);
    await click('.building-line[data-key="3,0"]');
    assert.match(await page.locator('#details').innerText(), /Porto da Luz/);
    await esc();
    console.log(
      'Chrome: founding a second city, filtering its buildings, undo, localization and reload passed.',
    );

    // Nothing is edited in this opening. Start with the default map and
    // secure a supply line before marching on the capital in the next season.
    await reload(fresh());
    await hit('i');
    await tab(1);
    await click('.city-row[data-key="-2,-3"]');
    await action('embassy');
    await op('war');
    await action('confirmOrder');
    await action('military');
    await op('hire');
    assert.equal(await page.inputValue('#war-site'), '-2,-3');
    assert.match(await page.locator('.siege-stakes').innerText(), /Última cidade/);
    await page.selectOption('#war-site', '-1,-3');
    await op('march');
    await esc();
    await click('#end');
    await click('#end');
    assert.equal(D.ownedBy(await saved(), '-1,-3'), 0);
    await click('#courts .muster');
    await op('hire');
    assert.equal(await page.inputValue('#war-site'), '-2,-3');
    await op('march');
    await esc();
    await click('#end');
    await click('#end');
    await panel('council');
    await reload();
    await panel('council');
    await action('choose');
    await panel('conquest');
    const annexed = await saved();
    verify(annexed);
    assert.equal(annexed.turn, 5);
    assert.equal(D.ownedBy(annexed, '-2,-3'), 0);
    assert(!D.alive(annexed, 1));
    assert.equal(await page.locator('#courts [data-realm="1"]').count(), 0);
    await resize('annexation');
    await action('replayBattle');
    await page.waitForFunction(
      () => document.getElementById('review-time').style.transform === 'scaleX(1)',
      undefined,
      { timeout: 50000 },
    );
    assert(await page.locator('#review.resolved .review-copy').isVisible());
    assert.match(await page.locator('#review').innerText(), /Solário/);
    await click('#review [data-action=replayAgain]');
    await click('#review [data-action=stopReview]');
    await panel('conquest');
    assert.deepEqual(await saved(), annexed);
    await action('locate');
    assert.match(await page.locator('#details').innerText(), /Solário/);
    await esc();
    await hit('i');
    await tab(1);
    assert.match(await page.locator('.fallen-nations').innerText(), /Solara/);
    await esc();
    await hit('v');
    assert.equal(await page.locator('#content .dip-leader[data-realm="1"]').count(), 0);
    await tab(3);
    await page.selectOption('[data-dip=topic]', 'cities');
    assert.match(await page.locator('.dispatches').innerText(), /Solara/);
    assert.equal(await page.locator('.dispatches button[data-realm="1"]').count(), 0);
    await esc();
    console.log(
      'Chrome: real five-turn conquest, final city, council, siege animation, inspection and history passed.',
    );
    await reload(legacy);
    assert.deepEqual(await saved(), legacy);
    await click('#end');
    await panel('conquest');
    assert(!D.alive(await saved(), 1));
    await reload(contested);
    await hit('Home');
    await hit('i');
    assert.equal(await page.locator('.city-row[aria-pressed=true]').getAttribute('data-key'), '3,0');
    await tab(1);
    await click('.city-row[data-key="0,0"]');
    await action('military');
    assert.equal(await page.inputValue('#war-site'), '0,0');
    await resize('recapture');
    await page.selectOption('#war-site', D.capital(contested, 1));
    assert.match(await page.locator('.siege-stakes').innerText(), /capital inimiga passa para Aurélia/);
    await esc();
    await reload(occupiedObservatory);
    await click('#dock [data-action=more]');
    await click('#dock [data-kind=dome]');
    assert.match(await page.locator('#toast').innerText(), /Solara controla o único observatório/);
    assert(await page.locator('#blueprint').isHidden());
    assert.deepEqual(await saved(), occupiedObservatory);
    await reload(lastDefense);
    await click('#end');
    await panel('defeat');
    assert.deepEqual(await saved(), fallen);
    await resize('defeat');
    await reload();
    await panel('defeat');
    await action('map');
    await panel('map');
    await esc();
    await hit('Enter');
    await panel('defeat');
    await esc();
    assert(await page.locator('#dock').isHidden());
    await hit('v');
    assert.equal(await page.locator('#content [data-tab="0"]').count(), 0);
    assert.equal(await page.locator('#content [data-op]').count(), 0);
    await tab(3);
    await action('replayBattle');
    await esc();
    await panel('diplomacy');
    await esc();
    assert.deepEqual(await saved(), fallen);
    await click('#end');
    await panel('newGame');
    await action('restart');
    assert.equal((await saved()).turn, 1);
    assert.equal(D.living(await saved()).length, 5);
    await reload(finalEve);
    await click('#end');
    await panel('win');
    assert.equal((await saved()).victory, 'dominion');
    // A final siege can coincide with a spring ballot. Watching the
    // battle should return to the victory report before the vote.
    const victory = await saved();
    assert(victory.council);
    await action('replayBattle');
    await page.waitForSelector('#review:not([hidden])');
    await esc();
    await panel('win');
    assert.deepEqual(await saved(), victory);
    await esc();
    await panel('council');
    await action('choose');
    assert(!(await saved()).council);
    await hit('v');
    await panel('diplomacy');
    assert.equal(await page.locator('#content [data-op]').count(), 0);
    await tab(3);
    await esc();
    console.log(
      'Chrome: old diplomacy saves, new capitals, defeat, final map, restart and last survivor passed.',
    );
    for (const g of [opening, contested, annexed, fallen, finalCampaign]) {
      await reload(g);
      if (!D.alive(g, 0)) await esc();
      for (const lang of ['pt', 'ja', 'en']) {
        await page.selectOption('#lang-switcher', lang);
        await click('#theme-switcher');
        await hit('i');
        await resize([lang, g.turn, 'empire']);
        if (D.alive(g, 0)) {
          await tab(1);
          await resize([lang, g.turn, 'world']);
        }
        await esc();
      }
      assert.deepEqual(await saved(), g);
    }
    assert.deepEqual(errors, []);
    console.log(
      'Chrome: empire and world directories in EN/PT/JA, both themes, compact windows and phone sizes passed.',
    );
  } finally {
    await client.close();
  }
}
