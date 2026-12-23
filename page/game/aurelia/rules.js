// The simulation is independent of the renderer and of real time.
// All actions, including their previews, use the same cost and yield functions.
import { hash } from './world.js';
import { initPolitics, foreign, contacts, relations, routeIncome, alive, rivals, ids, town } from './realms.js';
import { capacity, housing, advanceHalls, citySite, foundCity, foundingIssue } from './cities.js';
export { capacity, housing };
import * as diplomacy from './treaties.js';
import { advanceCourts } from './rivals.js';
import { validPolitics } from './politics-save.js';

export const resources = ['wood', 'food', 'water', 'ore', 'gold', 'science'];
export const kinds = [
  'house',
  'farm',
  'camp',
  'well',
  'mine',
  'market',
  'library',
  'dock',
  'forge',
  'dome',
  'hall',
  'bridge',
];
export const buildable = kinds.slice(0, 10);
export const prices = {
  house: { wood: 7, food: 2 },
  farm: { wood: 6, water: 3 },
  camp: { wood: 3, gold: 2 },
  well: { wood: 4, ore: 2 },
  mine: { wood: 7, gold: 3 },
  market: { wood: 9, ore: 3 },
  library: { wood: 10, ore: 4, gold: 7 },
  dock: { wood: 12, ore: 6, gold: 7 },
  forge: { wood: 14, ore: 8, gold: 12 },
  dome: { wood: 38, ore: 55, gold: 90, science: 72 },
};
export const needs = { library: 'writing', dock: 'navigation', forge: 'engines', dome: 'astronomy' };
export const sciences = [
  ['carpentry', 'irrigation', 'writing'],
  ['masonry', 'navigation', 'printing'],
  ['engines', 'hydraulics', 'astronomy'],
  ['electricity', 'botany', 'academies'],
];
export const researchCost = [5, 12, 22, 36];
export const advances = [
  { pop: 6, homes: 1, level: 2, cost: { ore: 5, gold: 8 } },
  { pop: 12, homes: 1, level: 3, cost: { wood: 14, ore: 12, gold: 18 } },
  { pop: 20, homes: 2, level: 3, cost: { wood: 24, ore: 22, gold: 32 } },
];
export const charters = ['orchards', 'builders', 'scholars', 'prospectors', 'merchants', 'families'];
export const objectives = [
  'secondHome',
  'timber',
  'source',
  'dig',
  'upgradeHome',
  'firstStudy',
  'nextAge',
  'tradeHub',
  'explore',
  'steamAge',
  'litCity',
  'legacy',
];
export const prizes = [
  { wood: 5 },
  { ore: 3 },
  { gold: 5 },
  { wood: 8 },
  { science: 4 },
  { ore: 5 },
  { gold: 12 },
  { science: 8 },
  { wood: 15 },
  { ore: 18 },
  { gold: 24 },
  {},
];
export const goods = ['wood', 'food', 'water', 'ore'];
const tradePrices = [4, 3, 2, 6];
const initial = { '0,0': 'hall', '-1,0': 'house', '1,0': 'farm', '-2,0': 'bridge' };
const terrain = {
  meadow: ['house', 'farm', 'well', 'market', 'library', 'forge', 'dome'],
  forest: ['camp'],
  oreVein: ['mine'],
  goldVein: ['mine'],
  river: ['dock'],
};

export function newGame(world, seed = 316) {
  return initPolitics(
    {
      version: 1,
      seed,
      turn: 1,
      age: 0,
      actions: 2,
      pop: 3,
      hungry: 0,
      stock: { wood: 18, food: 12, water: 12, ore: 5, gold: 10, science: 0 },
      buildings: Object.fromEntries(Object.entries(initial).map(([key, kind]) => [key, { kind, level: 1 }])),
      owned: [...world.values()].filter((c) => c.ring <= 2).map((c) => c.key),
      cleared: [],
      cooldowns: {},
      discoveries: [],
      claims: [],
      charter: null,
      council: false,
      victory: null,
      log: [{ turn: 1, key: 'founded' }],
    },
    world,
  );
}

const victories = ['stars', 'prosperity', 'metropolis', 'concord', 'dominion'];
const eventDetails = {
  founded: [''],
  lost: [''],
  hungry: [''],
  annexed: [''],
  settled: [''],
  relic: [''],
  built: buildable,
  improved: buildable,
  removed: buildable,
  win: victories,
  milestone: objectives,
  decree: charters,
  learned: sciences.flat(),
  entered: ['age1', 'age2', 'age3'],
};

// Saved games can also arrive from a user-imported backup. Validate the
// settlement and journal before displaying any part of either.
export function validSettlement(g, world) {
  const empire = !!g?.politics?.cities;
  const whole = (n) => Number.isSafeInteger(n) && n >= 0;
  const unique = (a) => Array.isArray(a) && new Set(a).size === a.length;
  const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (
    !record(g) ||
    g.version !== 1 ||
    !whole(g.seed) ||
    ![0, 1, 2, 3].includes(g.age) ||
    ![g.turn, g.actions, g.pop, g.hungry].every(whole) ||
    !g.turn ||
    (g.pop < 2 && (!empire || g.pop !== 0)) ||
    typeof g.council !== 'boolean' ||
    (g.charter !== null && !charters.includes(g.charter)) ||
    (g.council && (g.charter !== null || season(g) !== 0)) ||
    g.actions > actionsPerTurn(g) ||
    (g.victory !== null &&
      (!victories.includes(g.victory) || (g.age !== 3 && !(empire && g.victory === 'dominion'))))
  )
    return false;
  if (
    !record(g.stock) ||
    !resources.every((k) => whole(g.stock[k])) ||
    !record(g.buildings) ||
    !record(g.cooldowns) ||
    ![g.owned, g.cleared, g.discoveries, g.claims].every(unique) ||
    !g.discoveries.every((x) =>
      sciences
        .slice(0, g.age + 1)
        .flat()
        .includes(x),
    ) ||
    !g.claims.every((x) => objectives.includes(x)) ||
    !g.owned.every((k) => world.has(k)) ||
    !g.cleared.every((k) => g.owned.includes(k) && ['ruin', 'forest'].includes(world.get(k).type))
  )
    return false;
  if (!empire) for (const c of world.values()) if (c.ring <= 2 && !owns(g, c)) return false;
  if (
    !Array.isArray(g.log) ||
    g.log.length > 76 ||
    !g.log.every(
      (e) =>
        record(e) &&
        whole(e.turn) &&
        e.turn >= 1 &&
        e.turn <= g.turn &&
        typeof e.key === 'string' &&
        Object.hasOwn(eventDetails, e.key) &&
        eventDetails[e.key].includes(e.detail ?? ''),
    )
  )
    return false;
  if (
    !Object.entries(g.cooldowns).every(
      ([k, n]) => g.owned.includes(k) && !g.buildings[k] && whole(n) && n > g.turn && n <= g.turn + 4,
    )
  )
    return false;
  if (!empire && (g.buildings['0,0']?.kind !== 'hall' || g.buildings['-2,0']?.kind !== 'bridge')) return false;
  for (const [key, b] of Object.entries(g.buildings)) {
    if (
      !g.owned.includes(key) ||
      !record(b) ||
      !kinds.includes(b.kind) ||
      !Number.isInteger(b.level) ||
      b.level < 1 ||
      b.level > 4 ||
      (b.level > ageLimit(g) && !b.inherited) ||
      (b.legacyBeds !== undefined && (!empire || b.kind !== 'hall' || !whole(b.legacyBeds))) ||
      (b.inherited !== undefined && (!empire || b.inherited !== true)) ||
      (b.stone !== undefined && (!empire || b.stone !== true || b.kind !== 'house'))
    )
      return false;
    if (b.kind === 'hall' || b.kind === 'bridge') {
      if (b.kind === 'bridge') {
        if (initial[key] !== 'bridge' || b.level !== 1) return false;
      } else if (
        !empire
          ? initial[key] !== 'hall' || b.level !== g.age + 1
          : !Object.hasOwn(g.politics.cities, key) ||
            b.level < g.age + 1 ||
            (b.level > g.age + 1 && !b.inherited) ||
            !fits(g, world.get(key)).includes('house')
      )
        return false;
    } else if (
      !fits(g, world.get(key)).includes(b.kind) ||
      (!b.inherited && unlock(g, b.kind)) ||
      (b.kind === 'dome' && b.level !== 1)
    )
      return false;
  }
  return g.pop <= capacity(g) && count(g, 'dome') <= 1;
}

export function validGame(g, world) {
  return validSettlement(g, world) && validPolitics(g, world, fits, resources);
}

export const generation = (g) => Math.floor((g.turn - 1) / 4) + 1;
export const season = (g) => (g.turn - 1) % 4;
export const actionsPerTurn = (g) => 2 + Number(g.age >= 2) + Number(g.charter === 'builders');
export const ageLimit = (g) => Math.min(4, g.age + 2);
export const has = (g, t) => g.discoveries.includes(t);
export const count = (g, kind, level = 1) =>
  Object.values(g.buildings).filter((b) => b.kind === kind && b.level >= level).length;
export const observatoryOwner = (g) => [0, ...rivals(g)].find((i) => count(town(g, i), 'dome'));
export const ground = (g, c) => (g.cleared.includes(c.key) ? 'meadow' : c.type);
export const fits = (g, c) => terrain[ground(g, c)] || [];
export const owns = (g, c) => g.owned.includes(c.key);
export const near = (g, c, kind) => c.neighbors.some((k) => g.buildings[k]?.kind === kind);
export const adjacent = (g, c) => c.neighbors.some((k) => g.owned.includes(k));
export const canPay = (g, cost) => Object.entries(cost).every(([k, n]) => g.stock[k] >= n);
export const shortage = (g, cost) =>
  Object.fromEntries(
    Object.entries(cost)
      .filter(([k, n]) => n > g.stock[k])
      .map(([k, n]) => [k, n - g.stock[k]]),
  );
export const empty = () => Object.fromEntries(resources.map((k) => [k, 0]));

export function add(stock, delta, factor = 1) {
  for (const [k, n] of Object.entries(delta)) stock[k] = (stock[k] || 0) + n * factor;
  return stock;
}
export function unlock(g, kind) {
  if (kind === 'dome' && g.age < 3) return 'age3';
  return needs[kind] && !has(g, needs[kind]) ? needs[kind] : null;
}
export function costOf(g, kind) {
  const price = { ...prices[kind] };
  if (has(g, 'carpentry') && price.wood) price.wood = Math.max(1, price.wood - 2);
  return price;
}
export function upgradeCost(g, b) {
  const n = b.level,
    factor = b.kind === 'house' ? 1 : 1.25;
  return { wood: Math.ceil(n * 5 * factor), ore: Math.ceil((n * 3 - 1) * factor), gold: n * n + 1 };
}
export const claimCost = (c) => ({ gold: Math.max(4, c.ring * 2 - 2) });
export function rates(g, c, b) {
  const l = b.level;
  switch (b.kind) {
    case 'hall':
      return { wood: 1, water: 2, gold: 1 + g.age, science: 1 + g.age + Number(has(g, 'writing')) };
    case 'house':
      return { gold: Math.max(0, l - 1), science: Number(l >= 3) };
    case 'farm': {
      const irrigated = c.wet || near(g, c, 'well');
      return {
        food:
          3 * l +
          Number(irrigated) * (has(g, 'irrigation') ? 3 : 1) +
          Number(has(g, 'botany')) * 4 +
          [0, 0, 2, -2][season(g)],
      };
    }
    case 'camp':
      return { wood: 3 * l + Number(has(g, 'carpentry')) * 2 + Number(has(g, 'engines')) * 2 };
    case 'well':
      return {
        water: 3 * l + Number(c.wet) * 2 + Number(has(g, 'irrigation')) * 2 + Number(has(g, 'hydraulics')) * 4,
      };
    case 'mine': {
      const gold = c.type === 'goldVein';
      return {
        ore: (gold ? 1 : 3) * l + Number(has(g, 'masonry')) * 2 + Number(near(g, c, 'forge')) * 3,
        gold: (gold ? 3 : 1) * l,
      };
    }
    case 'market':
      return {
        gold:
          3 * l +
          c.neighbors.filter((k) => g.buildings[k]?.kind === 'house').length +
          Number(has(g, 'navigation')) * 2,
      };
    case 'library':
      return {
        science:
          3 * l +
          Number(has(g, 'printing')) * 3 +
          Number(has(g, 'academies')) * 6 +
          Number(near(g, c, 'hall')) * 2,
      };
    case 'dock':
      return { gold: 4 * l, food: 2 * l };
    case 'forge':
      return { ore: 4 * l + Number(has(g, 'electricity')) * 4, wood: 2 * l, gold: 2 * l };
    case 'dome':
      return { science: 15 };
    default:
      return {};
  }
}
export const bonus = {
  orchards: { food: 4, water: 4 },
  builders: {},
  scholars: { science: 5 },
  prospectors: { ore: 3, wood: 3 },
  merchants: { gold: 6 },
  families: {},
};
export function balance(g, world) {
  const produced = empty();
  for (const [key, b] of Object.entries(g.buildings)) add(produced, rates(g, world.get(key), b));
  if (g.charter) add(produced, bonus[g.charter]);
  add(produced, routeIncome(g, 0));
  if (!alive(g, 0)) return { produced, upkeep: {}, net: empty(), low: false, cap: 0, growth: 0 };
  const drain = Math.ceil(g.pop / 3);
  const upkeep = { food: drain, water: drain + Number(season(g) === 1) };
  const net = add({ ...produced }, upkeep, -1);
  const low = g.stock.water + net.water < 0 || g.stock.food + net.food < 0;
  const cap = capacity(g);
  const growth = low
    ? g.hungry
      ? Math.max(2 * count(g, 'hall') - g.pop, -1)
      : 0
    : Math.min(cap - g.pop, 1 + Number(g.charter === 'families') + Number(has(g, 'botany')));
  return { produced, upkeep, net, low, cap, growth };
}

export function harvest(g, c) {
  switch (ground(g, c)) {
    case 'forest':
      return { wood: 7 };
    case 'meadow':
      return { food: 4 };
    case 'river':
      return { water: 8 };
    case 'goldVein':
      return { gold: 6, ore: 2 };
    case 'oreVein':
      return { ore: 6 };
    case 'ruin':
      return { science: 9, gold: 12, ore: 4 };
  }
}
export function councilCards(g) {
  // Draw three distinct policies. A given generation keeps its ballot on reload.
  const options = charters.slice();
  for (let i = 0; i < 3; i++) {
    const j = i + Math.floor(hash(g.seed, generation(g), 1802 + i) * (options.length - i));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options.slice(0, 3);
}
export function ageProgress(g) {
  const rule = advances[g.age];
  if (!rule) return null;
  const tech = sciences[g.age].filter((k) => has(g, k)).length;
  const homes = count(g, 'house', rule.level);
  const ready = tech >= 2 && g.pop >= rule.pop && homes >= rule.homes && canPay(g, rule.cost);
  return { rule, tech, homes, ready };
}
export function progress(g) {
  const m = {
    secondHome: [count(g, 'house'), 2],
    timber: [count(g, 'camp'), 1],
    source: [count(g, 'well'), 1],
    dig: [count(g, 'mine'), 1],
    upgradeHome: [count(g, 'house', 2), 1],
    firstStudy: [g.discoveries.length, 2],
    nextAge: [g.age, 1],
    tradeHub: [count(g, 'market'), 1],
    explore: [Math.max(0, g.owned.length - 19), 3],
    steamAge: [g.age, 2],
    litCity: [g.age, 3],
    legacy: [Number(!!g.victory), 1],
  };
  return objectives.map((key, i) => ({ key, now: m[key][0], target: m[key][1], reward: prizes[i] }));
}
export function goals(g) {
  const opponents = rivals(g).length,
    league = Math.max(1, Math.min(3, opponents));
  return {
    stars: [[count(g, 'dome'), 1, 'dome']],
    prosperity: [
      [g.stock.gold, 220, 'gold'],
      [count(g, 'market', 3), 2, 'market3'],
      [count(g, 'dock'), 1, 'dock'],
    ],
    metropolis: [
      [g.pop, 36, 'people'],
      [count(g, 'house', 4), 3, 'house4s'],
      [g.owned.length, 30, 'land'],
    ],
    concord: [
      [relations(g, 0, 'alliance').length, league, 'alliedCount'],
      [contacts(g, 0).filter((p) => p.route).length, league, 'routeCount'],
      [Number(!relations(g, 0, 'war').length), 1, 'atPeace'],
    ],
    dominion: [[ids.length - opponents, ids.length, 'fallenSeats']],
  };
}
export function trade(g, resource, sell) {
  const i = goods.indexOf(resource),
    discount = count(g, 'market', 2) > 0 ? 1 : 0;
  return sell
    ? { cost: { [resource]: 6 }, gain: { gold: tradePrices[i] + discount } }
    : { cost: { gold: tradePrices[i] + 3 - discount }, gain: { [resource]: 6 } };
}

function record(g, key, detail = '') {
  g.log.unshift({ turn: g.turn, key, detail });
  g.log.length = Math.min(g.log.length, 76);
}
function settle(g, events) {
  if (!alive(g, 0)) return;
  const soleSurvivor = !rivals(g).length;
  if (!g.victory && (soleSurvivor || g.age === 3)) {
    for (const [key, criteria] of Object.entries(goals(g))) {
      if (soleSurvivor && key !== 'dominion') continue;
      if (!criteria.every(([now, goal]) => now >= goal)) continue;
      g.victory = key;
      events.push({ key: 'win', detail: key });
      record(g, 'win', key);
      break;
    }
  }
  for (const item of progress(g)) {
    if (item.now < item.target || g.claims.includes(item.key)) continue;
    g.claims.push(item.key);
    add(g.stock, item.reward);
    if (item.key !== 'legacy') {
      events.push({ key: 'milestone', detail: item.key, amount: item.reward });
      record(g, 'milestone', item.key);
    }
  }
}

function endTurn(g, world, events) {
  const { net, growth, low } = balance(g, world);
  add(g.stock, net);
  for (const k of resources) g.stock[k] = Math.max(0, g.stock[k]);
  g.pop += growth;
  g.hungry = low ? g.hungry + 1 : 0;
  if (low) record(g, growth < 0 ? 'lost' : 'hungry');
  advanceCourts(g, world, { rates, prices, upgradeCost, sciences });
  for (const [key, t] of Object.entries(g.cooldowns)) if (t <= g.turn) delete g.cooldowns[key];
  events.push({ key: low ? (growth < 0 ? 'lost' : 'hungry') : 'income', amount: net, growth });
  if (!alive(g, 0)) {
    events.push({ key: 'defeat' });
    return;
  }
  if (season(g) === 0) {
    g.charter = null;
    g.council = true;
  }
  g.actions = actionsPerTurn(g);
}

const jobs = ['foundCity', 'build', 'upgrade', 'annex', 'gather', 'clear', 'demolish'];
const tileJobs = new Set(jobs);
export function check(g, w, cmd) {
  const { op, key, kind } = cmd;
  const c = w.get(key),
    b = g.buildings[key];
  if (!alive(g, 0)) return 'defeat';
  if (g.council && op !== 'choose') return 'choose';
  if (diplomacy.orders.includes(op)) return diplomacy.check(g, w, cmd);
  if (tileJobs.has(op)) {
    if (!c) return 'pick';
    if (op !== 'annex' && op !== 'foundCity' && !owns(g, c)) return 'outside';
    if (g.actions <= 0) return 'noActions';
  }
  switch (op) {
    case 'foundCity':
      if (!citySite(g, c)) return 'badCitySite';
      return foundingIssue(g, 0);
    case 'build':
      if (!buildable.includes(kind) || b || !fits(g, c).includes(kind)) return 'wrongTerrain';
      if (unlock(g, kind)) return 'locked';
      if (kind === 'dome' && observatoryOwner(g) !== undefined) return 'unique';
      return canPay(g, costOf(g, kind)) ? null : 'insufficient';
    case 'gather':
      if (b) return 'occupied';
      return g.cooldowns[key] ? 'resting' : null;
    case 'clear':
      if (b || ground(g, c) !== 'forest') return 'wrongTerrain';
      return null;
    case 'annex':
      if (owns(g, c) || !adjacent(g, c)) return 'border';
      if (foreign(g, key)) return 'foreignLand';
      return canPay(g, claimCost(c)) ? null : 'insufficient';
    case 'upgrade':
      if (!b || ['hall', 'bridge', 'dome'].includes(b.kind) || b.level >= ageLimit(g)) return 'limit';
      return canPay(g, upgradeCost(g, b)) ? null : 'insufficient';
    case 'demolish':
      if (!b || ['hall', 'bridge', 'dome'].includes(b.kind)) return 'protected';
      return capacity(g) - housing(g, b) < g.pop ? 'full' : null;
    case 'research': {
      const tier = sciences.findIndex((row) => row.includes(kind));
      if (has(g, kind) || tier < 0 || tier > g.age) return 'locked';
      return g.stock.science >= researchCost[tier] ? null : 'insufficient';
    }
    case 'advance':
      return ageProgress(g)?.ready ? null : 'locked';
    case 'choose':
      return g.council && councilCards(g).includes(kind) ? null : 'locked';
    case 'trade':
      if (!goods.includes(kind) || !count(g, 'market')) return 'locked';
      return canPay(g, trade(g, kind, cmd.sell).cost) ? null : 'insufficient';
    case 'turn':
      return null;
    default:
      return 'locked';
  }
}
// No partial state mutations on rejected orders.
export function act(g, w, cmd) {
  const error = check(g, w, cmd);
  if (error) return { error, events: [] };
  const { op, key, kind } = cmd,
    c = w.get(key),
    b = g.buildings[key];
  const events = [];
  let gain;
  if (tileJobs.has(op)) g.actions--;
  if (diplomacy.orders.includes(op)) {
    const result = diplomacy.apply(g, w, cmd);
    events.push({ key: result, foreign: true });
    settle(g, events);
    return { events };
  }
  switch (op) {
    case 'turn':
      endTurn(g, w, events);
      break;
    case 'choose':
      g.charter = kind;
      g.council = false;
      g.actions = actionsPerTurn(g);
      record(g, 'decree', kind);
      break;
    case 'research':
      g.stock.science -= researchCost[sciences.findIndex((row) => row.includes(kind))];
      g.discoveries.push(kind);
      record(g, 'learned', kind);
      break;
    case 'advance':
      add(g.stock, advances[g.age].cost, -1);
      g.age++;
      advanceHalls(g);
      if (g.age === 2) g.actions++;
      record(g, 'entered', 'age' + g.age);
      break;
    case 'trade': {
      const t = trade(g, kind, cmd.sell);
      add(g.stock, t.cost, -1);
      gain = t.gain;
      break;
    }
    case 'foundCity':
      foundCity(g, w, c, 0);
      record(g, 'settled');
      break;
    case 'annex':
      add(g.stock, claimCost(c), -1);
      g.owned.push(key);
      record(g, 'annexed');
      break;
    case 'gather':
      gain = harvest(g, c);
      if (ground(g, c) === 'ruin') {
        g.cleared.push(key);
        record(g, 'relic');
      } else
        g.cooldowns[key] = g.turn + { river: 1, meadow: 2, forest: 3, oreVein: 3, goldVein: 4 }[ground(g, c)];
      break;
    case 'clear':
      gain = { wood: g.cooldowns[key] ? 2 : 9 };
      delete g.cooldowns[key];
      g.cleared.push(key);
      break;
    case 'build':
      add(g.stock, costOf(g, kind), -1);
      delete g.cooldowns[key];
      g.buildings[key] = { kind, level: 1 };
      record(g, 'built', kind);
      break;
    case 'upgrade':
      add(g.stock, upgradeCost(g, b), -1);
      b.level++;
      record(g, 'improved', b.kind);
      break;
    case 'demolish':
      gain = { wood: Math.floor(costOf(g, b.kind).wood / 2) };
      delete g.buildings[key];
      record(g, 'removed', b.kind);
      break;
  }
  if (gain) add(g.stock, gain);
  if (op !== 'turn') events.push({ key: op, detail: kind || b?.kind, amount: gain });
  settle(g, events);
  return { events };
}
