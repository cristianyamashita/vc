// node scripts/tests/aurelia.mjs
// For the real browser run, also pass --browser with Playwright on NODE_PATH
// and VC_URL set to the root of the served page/ directory. Add --all-wins
// to replay all five successful campaigns through the actual DOM.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { makeWorld, hexAt, relief, RINGS, W } from '../../page/game/aurelia/world.js';
import * as D from '../../page/game/aurelia/realms.js';
import * as R from '../../page/game/aurelia/rules.js';
import { words, translator } from '../../page/game/aurelia/i18n.js';

const w = makeWorld();
assert.equal(w.size, 1 + 3 * RINGS * (RINGS + 1));
for (const c of w.values()) {
  assert.equal(hexAt(c.x, c.z), c.key);
  assert.equal(relief(c.x, c.z), c.y);
  for (const k of c.neighbors) if (w.has(k)) assert(w.get(k).neighbors.includes(c.key));
}
for (const [key, langs] of Object.entries(words)) {
  assert.equal(langs.length, 3, key);
  assert(
    langs.every((s) => s.trim().length),
    key,
  );
  for (const other of langs.slice(1))
    assert.deepEqual(langs[0].match(/\{\d+\}/g)?.sort(), other.match(/\{\d+\}/g)?.sort(), key);
}
for (const k of [...R.kinds, ...R.resources, ...R.sciences.flat(), ...R.objectives, ...R.charters])
  assert(words[k], k);
for (const k of [...R.kinds, ...R.sciences.flat()]) assert(words[k + 'Desc'], k);
assert.equal(translator('pt')('gen', 2), 'Geração 2');
const copy = (g) => JSON.parse(JSON.stringify(g));
function take(g, op, key, kind, sell) {
  const cmd = { op, key, kind, sell };
  const result = R.act(g, w, cmd);
  assert.equal(result.error, undefined, JSON.stringify({ cmd, result, stock: g.stock, turn: g.turn }));
  assert(R.validGame(copy(g), w));
  assert(g.pop >= 2 && g.pop <= R.capacity(g));
  return result;
}
function reject(g, cmd, reason) {
  const old = copy(g);
  assert.equal(R.act(g, w, cmd).error, reason, JSON.stringify(cmd));
  assert.deepEqual(g, old);
}
const first = R.newGame(w);
assert(R.validGame(first, w));
assert(!R.validGame({}, w));
for (const corrupt of [
  { actions: 99 },
  { pop: 999 },
  { owned: [...first.owned, '0,0'] },
  { council: 'false' },
  { age: 2 },
  { cooldowns: { '0,1': 'x' } },
  { log: [{ turn: 1, key: '<h1>invalid</h1>' }] },
  { log: [{ turn: 1, key: 'built', detail: 'unknown' }] },
  { buildings: { ...first.buildings, '0,1': { kind: 'mine', level: 1 } } },
])
  assert.equal(R.validGame({ ...first, ...corrupt }, w), false);
assert.deepEqual(R.balance(first, w).net, { wood: 1, food: 2, water: 1, gold: 1, ore: 0, science: 1 });
assert.equal(R.capacity(first), 5);
reject(first, { op: 'build', key: '0,-1', kind: 'mine' }, 'wrongTerrain');
reject(first, { op: 'build', key: '1,1', kind: 'library' }, 'locked');
reject(first, { op: 'annex', key: '8,0' }, 'border');
reject(first, { op: 'demolish', key: '0,0' }, 'protected');
reject(first, { op: 'demolish', key: '-1,0' }, 'full');
reject(first, { op: 'trade', kind: 'food' }, 'locked');
reject(first, { op: 'advance' }, 'locked');
reject(first, { op: 'research', kind: 'printing' }, 'locked');
reject(first, { op: 'research', kind: 'writing' }, 'insufficient');
reject(first, { op: 'gather', key: '3,0' }, 'outside');
assert.equal(R.harvest(first, w.get('2,-1')).gold, 6);
assert.equal(R.harvest(first, w.get('1,-2')).ore, 6);
take(first, 'gather', '0,-1');
assert.equal(first.stock.wood, 25);
reject(first, { op: 'gather', key: '0,-1' }, 'resting');
take(first, 'gather', '-1,-1');
assert.equal(first.stock.water, 20);
reject(first, { op: 'build', key: '0,1', kind: 'well' }, 'noActions');
take(first, 'turn');
assert(!first.cooldowns['-1,-1']);
take(first, 'turn');
take(first, 'turn');
assert.equal(R.season(first), 3);
assert(!first.cooldowns['0,-1']);
take(first, 'clear', '0,-1');
assert.equal(R.ground(first, w.get('0,-1')), 'meadow');
take(first, 'build', '0,-1', 'house');
take(first, 'turn');
assert(first.council);
reject(first, { op: 'turn' }, 'choose');
reject(first, { op: 'choose', kind: 'missing' }, 'locked');
take(first, 'choose', null, R.councilCards(first)[0]);
assert.equal(R.generation(first), 2);
const ballots = new Set();
for (let i = 1; i <= 16; i++) {
  const snapshot = { ...first, turn: 4 * i + 1 };
  const cards = R.councilCards(snapshot);
  assert.deepEqual(cards, R.councilCards(copy(snapshot)));
  assert.equal(new Set(cards).size, 3);
  ballots.add(cards.sort().join('/'));
}
assert(ballots.size >= 5);
const survey = R.newGame(w);
take(survey, 'annex', '2,-3');
take(survey, 'gather', '2,-3');
assert.equal(R.ground(survey, w.get('2,-3')), 'meadow');
assert.equal(survey.stock.science, 9);
const crisis = R.newGame(w);
take(crisis, 'demolish', '1,0');
crisis.stock.food = 0;
take(crisis, 'turn');
assert.equal(crisis.pop, 3);
take(crisis, 'turn');
assert.equal(crisis.pop, 2);
take(crisis, 'gather', '1,0');
take(crisis, 'turn');
assert.equal(crisis.pop, 3);
assert.equal(crisis.hungry, 0);
const market = R.newGame(w);
take(market, 'build', '0,1', 'market');
const before = market.stock.gold;
take(market, 'trade', null, 'food', true);
assert(market.stock.gold > before);
take(market, 'trade', null, 'food', false);
assert(market.stock.gold < before);
reject(market, { op: 'trade', kind: 'science' }, 'locked');
const adjacent = R.newGame(w);
const wetFarm = R.rates(adjacent, w.get('0,1'), { kind: 'farm', level: 1 }).food;
const dryFarm = R.rates(adjacent, w.get('1,0'), { kind: 'farm', level: 1 }).food;
assert.equal(wetFarm, dryFarm + 1);
take(adjacent, 'build', '0,1', 'well');
assert.equal(R.rates(adjacent, w.get('1,0'), { kind: 'farm', level: 1 }).food, wetFarm);

function foreignStrategy(path, g, w, submit) {
  const council = (op, target = D.rivals(g)[0], fields = {}) => {
    const cmd = { op, target, ...fields };
    if (g.victory || R.check(g, w, cmd)) return false;
    submit(cmd);
    return true;
  };
  if (path !== 'dominion') for (const i of D.relations(g, 0, 'war')) council('peace', i);
  if (path === 'concord') {
    const partners = D.rivals(g)
      .sort((a, b) => D.pair(g, 0, b).trust - D.pair(g, 0, a).trust)
      .slice(0, 3);
    for (const i of partners) {
      const p = D.pair(g, 0, i);
      if (p.trust < D.allianceTrust) council('gift', i);
      council('ally', i);
      if (!p.route) council('route', i, { give: 'water', get: 'gold' });
    }
    return;
  }
  if (path !== 'dominion') return;
  const wars = D.relations(g, 0, 'war');
  for (const i of wars.slice(1)) council('peace', i);
  const home = D.army(g, 0);
  const size = () => home.army;
  const limit = () => D.sizeLimit(g, 0);
  while (size() < limit() && council('hire')) {}
  if (D.marchOf(g, 0) || size() < 8) return;
  if (D.atRisk(g, 0).some((m) => D.isCity(g, m.site))) {
    if (!D.fort(g, 0)) council('fortify');
    if (D.atRisk(g, 0).some((m) => D.offense(g, w, m.from, 0, m.site, m.size) >= g.age + D.fort(g, 0) + 2))
      return;
  }
  let target = D.relations(g, 0, 'war')[0];
  if (!target) {
    const opponents = D.rivals(g).filter((i) => !R.check(g, w, { op: 'war', target: i }));
    target = opponents.sort((a, b) => D.power(g, a) - D.power(g, b))[0];
    if (!target || !council('war', target)) return;
  }
  const r = D.army(g, target);
  const margin = (key) => D.offense(g, w, 0, target, key, size()) - D.defense(g, w, target, 0, key).strength;
  const sites = r.owned.filter((k) => D.isFrontier(g, w, target, k) && k !== r.capital);
  const rank = (k) => Number(w.get(k).neighbors.includes(r.capital)) * 20 + margin(k);
  const siege = D.seats(g, target).sort((a, b) => margin(b) - margin(a))[0];
  const dest = margin(siege) > 0 || !sites.length ? siege : sites.sort((a, b) => rank(b) - rank(a))[0];
  council('march', target, { key: dest, size: size() });
}

// Progress from the original cottage without altering the treasury or skipping
// an order. Replay the same opening in the browser via DOM controls below.
function play(path, seed = 316) {
  const world = makeWorld(seed),
    game = R.newGame(world, seed);
  const playbook = [];
  const go = (op, key, kind, sell) => submit({ op, key, kind, sell });
  const submit = (cmd) => {
    const { error } = R.act(game, world, cmd);
    assert(!error, JSON.stringify({ cmd, error, turn: game.turn, stock: game.stock, age: game.age }));
    assert(R.validGame(copy(game), world));
    playbook.push({ cmd, state: copy(game) });
  };
  function turn() {
    go('turn');
    if (game.council)
      go(
        'choose',
        null,
        ['prospectors', 'families', 'builders', 'merchants', 'orchards', 'scholars'].find((c) =>
          R.councilCards(game).includes(c),
        ),
      );
  }
  const can = (op, key, kind) => !R.check(game, world, { op, key, kind });
  const opening = [
    ['build', '0,1', 'house'],
    ['build', '0,-1', 'camp'],
    ['turn'],
    ['build', '-1,1', 'well'],
    ['build', '1,-2', 'mine'],
    ['turn'],
    ['upgrade', '-1,0'],
    ['research', null, 'writing'],
    ['build', '1,-1', 'library'],
    ['turn'],
    ['research', null, 'carpentry'],
    ['gather', '2,-1'],
    ['advance'],
    ['upgrade', '0,-1'],
  ];
  for (const command of opening) go(...command);
  turn();
  const jobs = [
    ['build', '2,-1', 'mine'],
    ['upgrade', '-1,0'],
    ['upgrade', '1,0'],
    ['upgrade', '0,-1'],
    ['upgrade', '0,1'],
    ['upgrade', '1,-2'],
    ['upgrade', '1,-1'],
    ['upgrade', '1,0'],
    ['upgrade', '-1,1'],
    ['upgrade', '0,1'],
    ['build', '1,1', 'market'],
    ['upgrade', '0,-1'],
    ['build', '-1,-1', 'dock'],
    ['upgrade', '1,0'],
    ['upgrade', '0,1'],
    ['upgrade', '-1,0'],
    ['upgrade', '1,1'],
    ['upgrade', '1,1'],
  ];
  if (path === 'dominion') jobs.push(['build', '0,2', 'forge']);
  if (path === 'prosperity') jobs.push(['build', '0,2', 'market'], ['upgrade', '0,2'], ['upgrade', '0,2']);
  if (path === 'metropolis')
    jobs.push(['build', '0,2', 'house'], ['upgrade', '0,2'], ['upgrade', '0,2'], ['upgrade', '0,2']);
  while (!game.victory && game.turn < 100) {
    for (const row of R.sciences.slice(0, game.age + 1))
      for (const tech of row) {
        if (game.age === 3 && path === 'stars') continue;
        if (can('research', null, tech)) go('research', null, tech);
      }
    if (R.ageProgress(game)?.ready) go('advance');
    for (let i = 0; i < (game.turn < 14 ? 10 : jobs.length); i++) {
      const cmd = jobs[i];
      if (cmd && can(...cmd)) {
        go(...cmd);
        jobs[i] = null;
      }
    }
    if (game.age === 3) {
      if (path === 'stars' && can('build', '0,2', 'dome')) go('build', '0,2', 'dome');
      if (path === 'metropolis') {
        for (const c of world.values()) {
          if (!game.actions || game.owned.length >= 30) break;
          if (c.ring === 3 && can('annex', c.key)) go('annex', c.key);
        }
      }
    }
    if (game.age === 3) foreignStrategy(path, game, world, submit);
    if (!game.victory) turn();
  }
  assert.equal(
    game.victory,
    path,
    JSON.stringify({
      seed,
      path,
      turn: game.turn,
      cities: D.seats(game, 0),
      rivals: D.rivals(game),
      treaties: game.politics.pairs.slice(0, 4),
    }),
  );
  return playbook;
}
const campaigns = ['stars', 'metropolis', 'prosperity', 'concord', 'dominion'];
for (const key of campaigns) {
  for (const seed of [316, 77, 81817, 52310]) {
    const run = play(key, seed);
    console.log(key, seed, run.at(-1).state.turn, 'turns', run.length, 'orders');
  }
}
if (process.argv.includes('--browser')) {
  const paths = process.argv.includes('--all-wins')
    ? campaigns
    : process.argv.includes('--foreign-wins')
      ? campaigns.slice(3)
      : ['stars'];
  for (const path of paths) await browserTest(play(path));
}

async function browserTest(run) {
  const goal = run.at(-1).state.victory;
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist'],
  });
  let page;
  try {
    page = await browser.newPage({ viewport: { width: 960, height: 640 }, locale: 'pt-BR' });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.text().includes('Missing translation')) errors.push(msg.text());
    });
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    // Track actual media element progress and transitions without changing
    // the computer's volume or the user's browser profile.
    await page.addInitScript(() => {
      window.gameMedia = [];
      const NativeAudio = window.Audio;
      window.Audio = class extends NativeAudio {
        constructor(...args) {
          super(...args);
          window.gameMedia.push(this);
        }
      };
    });
    page.setDefaultTimeout(12000);
    const click = async (locator) => page.locator(locator).first().click();
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('vc.aurelia.game.v1')));
    const live = async () => {
      await page.waitForSelector('#loading[hidden]', { state: 'attached' });
    };
    const content = (selector) => page.locator('#content ' + selector);
    const close = async () => {
      if (await page.locator('dialog[open]').count()) await page.keyboard.press('Escape');
    };
    await page.goto(
      (process.env.VC_URL || 'http://127.0.0.1:8779').replace(/\/$/, '') + '/game/aurelia/index.html',
    );
    await live();
    if (goal === 'stars') {
      const waitAudio = (path, playing = true) =>
        page.waitForFunction(
          ({ path, playing }) =>
            window.gameMedia.some(
              (a) =>
                a.src.endsWith(path + '.mp3') &&
                !a.error &&
                (playing ? !a.paused && a.volume > 0 && a.currentTime > 0 : a.paused),
            ),
          { path, playing },
        );
      await click('[data-action=settings]');
      await waitAudio('valley');
      await waitAudio('day');
      await content('[data-pref=light]').selectOption('night');
      await waitAudio('night');
      await waitAudio('day', false);
      await content('[data-pref=weather]').selectOption('rain');
      await waitAudio('rain');
      await waitAudio('night', false);
      await content('[data-pref=weather]').selectOption('clearSky');
      await content('[data-pref=light]').selectOption('day');
      await close();
      await click('#dock .tile');
      await page.waitForFunction(() =>
        window.gameMedia.some((a) => a.src.endsWith('/click_1.mp3') && !a.error && a.currentTime > 0),
      );
      await page.keyboard.press('Escape');
      await click('#audio');
      assert(await page.evaluate(() => window.gameMedia.every((a) => a.paused)));
      console.log('Sound: soundtrack, three ambient loops, selection effect and mute passed');

      assert.equal(await page.locator('#lang-switcher').inputValue(), 'pt');
      const original = await saved();
      await page.keyboard.press('g');
      await click('[data-action=inspect][data-plot="0,-1"]');
      assert.deepEqual(await saved(), original);
      await click('#details [data-action=gather]');
      assert.equal((await saved()).stock.wood, original.stock.wood + 7);
      await click('[data-action=undo]');
      await page.keyboard.press('g');
      await page.keyboard.press('l');
      await content('[data-action=locate][data-key="-1,0"]').click();
      await click('#details [data-action=upgrade]');
      assert.equal((await saved()).buildings['-1,0'].level, 2);
      await click('[data-action=undo]');
      await click('[data-action=home]');
      await page.waitForTimeout(440);
      await click('#task');
      await click('[data-plot="0,1"]');
      assert((await saved()).buildings['0,1']);
      await click('[data-action=undo]');
      assert.deepEqual(await saved(), original);
      await click('#world');
      await page.waitForSelector('#details:not([hidden])');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Shift+?');
      await page.waitForSelector('[data-panel=help][open]');
      await close();
    } else {
      await click('#audio');
    }
    for (const [i, { cmd, state }] of run.entries()) {
      const { op, key, kind } = cmd;
      if (i === 0 || i === 1 || i === 3 || i === 4) {
        await click('#task');
        await click('[data-plot="' + key + '"]');
      } else if (cmd.target) {
        const panel = op === 'hire' || op === 'fortify' || op === 'march' ? 1 : 0;
        await click('#courts [data-realm="' + cmd.target + '"]');
        if (panel) await content('[data-tab="1"]').click();
        if (op === 'route') {
          await content('#give').selectOption(cmd.give);
          await content('#get').selectOption(cmd.get);
        }
        if (op === 'march') {
          await content('[data-dip=enemy]').selectOption(String(cmd.target));
          await content('#war-site').selectOption(cmd.key);
          await content('#army-size').selectOption(String(cmd.size));
        }
        await content('[data-op="' + op + '"]').click();
        if (op === 'war') await content('[data-action=confirmOrder]').click();
        if (!state.victory) await close();
      } else if (op === 'turn') await click('#end');
      else if (op === 'choose') await content('[data-action=choose][data-kind="' + kind + '"]').click();
      else if (['advance', 'research'].includes(op)) {
        await click('#research');
        await content(
          op === 'advance' ? '[data-action=advance]' : '[data-action=learn][data-kind="' + kind + '"]',
        ).click();
        await close();
      } else {
        if (await page.locator('#details').isVisible()) await page.keyboard.press('Escape');
        await click('button[data-action=map]');
        const map = page.locator('#large-map'),
          cell = w.get(key);
        const pos = await map.boundingBox(),
          span = (RINGS * 2 + 2) * W;
        await map.click({
          position: { x: (0.5 + cell.x / span) * (pos.width - 2), y: (0.5 + cell.z / span) * (pos.height - 2) },
        });
        const button =
          op === 'build' ? '[data-action=build][data-kind="' + kind + '"]' : '[data-action=' + op + ']';
        await click('#details ' + button);
      }
      assert.deepEqual(await saved(), state, 'browser order ' + i + ' ' + JSON.stringify(cmd));
      if (await page.locator('#modal[data-panel=conquest][open]').count()) {
        assert(
          state.politics.news.some((e) => e.turn === state.turn && e.key === 'cityTaken' && (!e.a || !e.b)),
        );
        assert(await content('.siege-record').first().isVisible());
        await close();
      }
      if (i === 14 || i === 39) {
        await page.reload();
        await live();
        assert.deepEqual(await saved(), state);
        if (state.council) assert(await page.locator('#modal[data-panel=council][open]').count());
      }
      if (i % 9 === 0) console.log('browser', i, op);
    }
    await page.waitForSelector('#modal[data-panel=win][open]');
    await close();
    assert.equal((await saved()).victory, goal);
    console.log('Victory in Chrome:', goal, run.length, 'orders');
    if (goal !== 'stars') {
      assert.deepEqual(errors, []);
      return;
    }
    await click('[data-action=trade]');
    await content('[data-action=sell][data-kind=food]').click();
    assert((await saved()).stock.gold > run.at(-1).state.stock.gold);
    await close();
    await click('[data-action=undo]');
    assert.deepEqual(await saved(), run.at(-1).state);
    await page.locator('#lang-switcher').selectOption('ja');
    await click('#theme-switcher');
    await page.reload();
    await live();
    assert.equal(await page.locator('html').getAttribute('lang'), 'ja');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    for (const [width, height] of [
      [960, 640],
      [1440, 900],
      [390, 844],
      [844, 390],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      assert(
        await page.evaluate(
          () => document.body.scrollHeight <= innerHeight && document.body.scrollWidth <= innerWidth,
        ),
      );
    }
    await page.setViewportSize({ width: 960, height: 640 });
    await click('[data-action=settings]');
    const change = async (k, v) => content('[data-pref=' + k + ']').selectOption(v);
    await change('light', 'night');
    await change('weather', 'rain');
    await change('quality', 'eco');
    await change('quality', 'high');
    await close();
    await click('[data-action=photo]');
    const output = page.waitForEvent('download');
    await click('[data-action=saveImage]');
    assert((await output).suggestedFilename().endsWith('.png'));
    await page.keyboard.press('Escape');
    await integration(page, run.at(-1).state);
    await click('[data-action=settings]');
    await content('[data-action=newGame]').click();
    await content('[data-action=restart]').click();
    assert.equal((await saved()).turn, 1);
    assert.deepEqual(errors, []);
    await mobileTest(browser, page.url());
    await collectionTest(browser, page.url().replace(/game\/aurelia\/index.html$/, ''));
    console.log(
      'Chrome: controls, victory, undo, reload, Japanese, light theme, weather and PNG export passed',
    );
  } catch (e) {
    if (page)
      console.error(
        await page
          .locator('body')
          .innerText()
          .catch(() => ''),
      );
    throw e;
  } finally {
    await browser.close();
  }
}

// Only operates in a new, isolated Playwright context, never a user's profile.
async function integration(page, game) {
  const root = page.url().replace(/game\/aurelia\/index.html$/, '');
  const gameKey = 'vc.aurelia.game.v1',
    prefKey = 'vc.aurelia.prefs.v1';
  const read = (key) => page.evaluate((k) => localStorage.getItem(k), key);
  const prefs = await read(prefKey);
  assert.equal(JSON.parse(prefs).light, 'night');
  await page.goto(root + 'utils/backup.html');
  const exporting = page.waitForEvent('download');
  await page.locator('#btn-export').click();
  const file = await exporting;
  const buffer = await readFile(await file.path());
  const data = JSON.parse(buffer.toString());
  assert.deepEqual(JSON.parse(data.localStorage[gameKey]), game);
  assert.equal(data.localStorage[prefKey], prefs);
  for (const mode of ['merge', 'replace']) {
    await page.evaluate(
      ([gameKey, prefKey]) => {
        localStorage.removeItem(gameKey);
        localStorage.setItem(prefKey, '{}');
        localStorage.setItem('aurelia-backup-test', 'sentinel');
      },
      [gameKey, prefKey],
    );
    await page
      .locator('#file-input')
      .setInputFiles({ name: file.suggestedFilename(), mimeType: 'application/json', buffer });
    const button = page.locator('#btn-import-' + mode);
    if (mode === 'replace') page.once('dialog', (d) => d.accept());
    await button.click();
    await button.waitFor({ state: 'hidden' });
    assert.deepEqual(JSON.parse(await read(gameKey)), game);
    assert.equal(await read(prefKey), prefs);
    assert.equal(await read('aurelia-backup-test'), mode === 'merge' ? 'sentinel' : null);
  }
  console.log('Backup: export plus both merge and replace restored the exact game and preferences');
  await page.setContent(
    '<iframe width="960" height="640" style="border:0" src="../game/aurelia/index.html"></iframe>',
  );
  await page.addScriptTag({ url: root + 'os/js/embed.js' });
  await page.evaluate(() => window.OSEmbed.attach(document.querySelector('iframe')));
  const frame = page.frameLocator('iframe');
  await frame.locator('html[data-os-embed="1"] #loading[hidden]').waitFor({ state: 'attached' });
  assert(await frame.locator('#theme-switcher').isHidden());
  assert(await frame.locator('#lang-switcher').isHidden());
  assert(await frame.locator('#help').isVisible());
  assert(await frame.locator('body').evaluate((body) => body.scrollWidth === 960 && body.scrollHeight === 640));
  assert.equal(await frame.locator('#turn').textContent(), translator('ja')('turn', game.turn));
  await frame.locator('#research').click();
  await frame.locator('[data-panel=research][open]').waitFor();
  await page.goto(root + 'game/aurelia/index.html');
  await page.locator('#loading[hidden]').waitFor({ state: 'attached' });
  console.log('Desktop: verified controls and saved game in the 960 × 640 shell');
}

async function collectionTest(browser, base) {
  const page = await browser.newPage({ locale: 'pt-BR', viewport: { width: 960, height: 640 } });
  try {
    await page.goto(base + 'index.html', { waitUntil: 'domcontentloaded' });
    const card = page.locator('article.card[data-card-id=aurelia]');
    await card.locator('[data-seq]').waitFor({ state: 'attached' });
    const seq = await card.locator('.row').getAttribute('data-seq');
    const all = await page
      .locator('article.card .row[data-seq]')
      .evaluateAll((items) => items.map((x) => Number(x.dataset.seq.slice(1))).sort((a, b) => a - b));
    assert.deepEqual(
      all,
      Array.from({ length: all.length }, (_, i) => i + 1),
    );
    assert.equal(all.length, await page.locator('article.card').count());
    assert.match(seq, /^#\d{3}$/);
    const link = await card.locator('a.link').getAttribute('href');
    assert.equal(link, 'game/aurelia/index.html');
    await page.addScriptTag({ url: base + 'os/js/catalog.js' });
    const catalog = await page.evaluate(() => window.OSCatalog.byId('game-aurelia'));
    assert.equal(catalog.href, link);
    assert(
      await card.locator('.card-icon').evaluate(async (img) => {
        await img.decode();
        return img.naturalWidth > 0;
      }),
    );
    for (const lang of ['en', 'pt', 'ja']) {
      await page.locator('.lang-selector a[data-lang=' + lang + ']').click();
      assert.equal((await card.locator('.name').innerText()).trim(), catalog.name[lang]);
      assert.equal((await card.locator('.desc').innerText()).trim(), catalog.desc[lang]);
    }
    console.log('Collection: card ' + seq + ', numbering, icon, translated titles and desktop catalog passed');
    await page.route('**/three.module.js', (r) => r.abort());
    await page.goto(base + link);
    await page.locator('[data-action=reload]').waitFor();
    await page.locator('#lang-switcher').selectOption('pt');
    assert.equal(await page.locator('.load-status strong').innerText(), translator('pt')('unavailable'));
    await page.unroute('**/three.module.js');
    await page.locator('[data-action=reload]').click();
    await page.locator('#loading[hidden]').waitFor({ state: 'attached' });
    console.log('Graphics: localized connection failure and recovery passed');
  } finally {
    await page.close();
  }
}

async function mobileTest(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    locale: 'pt-BR',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('Missing translation')) errors.push(msg.text());
  });
  try {
    const tap = async (selector) => page.locator(selector).first().tap();
    const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('vc.aurelia.game.v1')));
    page.setDefaultTimeout(9500);
    await page.goto(url);
    await page.locator('#loading[hidden]').waitFor({ state: 'attached' });
    await tap('#audio');
    await tap('#task');
    await tap('#points [data-plot="0,1"]');
    const built = await save();
    assert.equal(built.buildings['0,1']?.kind, 'house');
    await tap('#grid');
    const marker = page.locator('#points [data-plot="0,1"]');
    await marker.waitFor();
    const before = await marker.getAttribute('style');
    const session = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    const fingers = (s) => [
      { x: 195 - s, y: 412, id: 1 },
      { x: 195 + s, y: 412, id: 2 },
    ];
    await touch('touchStart', fingers(36));
    for (const scale of [47, 57, 71, 79]) await touch('touchMove', fingers(scale));
    await touch('touchEnd', []);
    await page.waitForFunction(
      ([selector, initial]) => document.querySelector(selector)?.getAttribute('style') !== initial,
      ['#points [data-plot="0,1"]', before],
    );
    assert.deepEqual(await save(), built, 'pinching must not spend an order');
    assert(await page.locator('#details').isHidden());
    await tap('[data-action=home]');
    await tap('#grid');
    await tap('#end');
    assert.equal((await save()).turn, 2);
    await tap('#help');
    await tap('dialog [data-tab="2"]');
    assert.equal(await page.locator('.manual').count(), R.buildable.length);
    await tap('dialog [data-action=close]');
    await page.setViewportSize({ width: 844, height: 390 });
    await tap('[data-action=income]');
    await tap('dialog [data-tab="1"]');
    await tap('[data-action=locate][data-key="-1,0"]');
    await tap('#details [data-action=upgrade]');
    assert.equal((await save()).buildings['-1,0'].level, 2);
    assert.deepEqual(errors, []);
    console.log('Touch: construction, pinch, grid, help and landscape upgrade passed');
  } finally {
    await page.close();
  }
}
