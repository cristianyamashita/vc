// Each unordered pair has exactly one shared treaty. Realm zero uses the
// existing settlement directly, so neither money nor land is duplicated.
import { itinerary } from './journey.js';
import { clamp, distance, hash, neighbors, relief, RINGS } from './world.js';

export const banners = [
  { color: '#ffcb63', silk: 0x096575, mark: 'sun' },
  {
    color: '#ff8734',
    silk: 0xd5600f,
    mark: 'scales',
    home: [-2, -4],
    exports: 'gold',
    wants: 'wood',
    trait: 'merchant',
  },
  {
    color: '#69e397',
    silk: 0x127b43,
    mark: 'spring',
    home: [6, -5],
    exports: 'wood',
    wants: 'ore',
    trait: 'warden',
  },
  {
    color: '#ff6371',
    silk: 0xb62637,
    mark: 'swords',
    home: [2, 4],
    exports: 'ore',
    wants: 'food',
    trait: 'marshal',
  },
  {
    color: '#c3a0ff',
    silk: 0x6737ae,
    mark: 'star',
    home: [-6, 5],
    exports: 'water',
    wants: 'gold',
    trait: 'astronomer',
  },
];
export const cargo = ['wood', 'food', 'water', 'ore', 'gold'];
export const ids = [1, 2, 3, 4];
export const all = [0, ...ids];
export const allianceTrust = 40;
export const hireCost = { food: 3, ore: 2, gold: 3 },
  fortCost = { wood: 4, ore: 2 },
  giftCost = { gold: 6 },
  mediationCost = { gold: 10 };
export const army = (g, i) => g.politics.realms[i];
export const town = (g, i) => (i ? army(g, i) : g);
// Keep the five ruler IDs stable for flags, historical reports and replays.
// Only a realm with a seat of government can act in the current world.
export const alive = (g, i) => all.includes(i) && !!army(g, i).capital;
export const living = (g) => all.filter((i) => alive(g, i));
export const rivals = (g) => ids.filter((i) => alive(g, i));
export const seats = (g, i) =>
  Object.keys(g.politics.cities).filter((k) => town(g, i).buildings[k]?.kind === 'hall');
export const isCity = (g, key) => Object.hasOwn(g.politics.cities, key);
export const foreign = (g, key) => ids.find((i) => army(g, i).owned.includes(key)) || 0;
export const pair = (g, i, j) => g.politics.pairs.find((p) => p.a === Math.min(i, j) && p.b === Math.max(i, j));
export const other = (p, i) => (p.a === i ? p.b : p.a);
export const contacts = (g, i) => g.politics.pairs.filter((p) => p.a === i || p.b === i);
export const relations = (g, i, pact) =>
  contacts(g, i)
    .filter((p) => p.pact === pact)
    .map((p) => other(p, i));
export const ageOfWorld = (g) => g.turn - g.politics.start;
export const steps = (a, b) => distance(a.q - b.q, a.r - b.r);
export const pays = (city, cost) => Object.entries(cost).every(([k, n]) => city.stock[k] >= n);
export function transfer(city, amount, factor = 1) {
  for (const [key, n] of Object.entries(amount)) city.stock[key] += n * factor;
}
export function goodwill(p, n) {
  p.trust = clamp(p.trust + n, -100, 100);
}
export function dispatch(g, key, a, b, extra = {}) {
  const log = g.politics.news;
  log.unshift({ turn: g.turn, key, a, b, ...extra });
  if (log.length > 72) log.pop();
}
export const marchOf = (g, i) => g.politics.marches.find((m) => m.from === i);
export const atRisk = (g, i) => g.politics.marches.filter((m) => m.to === i);
export function canAnswerCall(g, ally, enemy) {
  if (!alive(g, 0) || !rivals(g).includes(ally) || !rivals(g).includes(enemy) || ally === enemy) return false;
  const opponent = pair(g, 0, enemy);
  return (
    pair(g, 0, ally).pact === 'alliance' &&
    pair(g, ally, enemy).pact === 'war' &&
    opponent.pact === 'peace' &&
    opponent.truce <= g.turn
  );
}
export const sizeLimit = (g, i) =>
  6 + town(g, i).age * 2 + Number(Object.values(town(g, i).buildings).some((b) => b.kind === 'forge')) * 2;
export const recruits = (g, i) =>
  Math.max(0, Math.min(3, sizeLimit(g, i) - army(g, i).army - (marchOf(g, i)?.size || 0)));
export const power = (g, i) => army(g, i).army + town(g, i).age;
export const fort = (g, i) => (army(g, i).fortUntil > g.turn ? 4 : 0);
export const ownedBy = (g, key) => (g.owned.includes(key) ? 0 : foreign(g, key) || null);
export const capital = (g, i) => army(g, i).capital;
export function isFrontier(g, w, i, key) {
  const c = w.get(key);
  if (!c || !town(g, i).owned.includes(key)) return false;
  if (isCity(g, key)) return true;
  return c.ring > 2 && c.type !== 'river' && c.neighbors.some((k) => w.has(k) && !town(g, i).owned.includes(k));
}
// Supply lines from up to three adjacent holdings support a city siege.
export function siegeAid(g, w, from, to, key) {
  if (town(g, to).buildings[key]?.kind !== 'hall') return 0;
  return 2 * Math.min(3, w.get(key).neighbors.filter((k) => town(g, from).owned.includes(k)).length);
}
export function offense(g, w, from, to, key, n) {
  return n + town(g, from).age + siegeAid(g, w, from, to, key);
}
export function baseDefense(g, w, to, key) {
  const core = isCity(g, key),
    defenders = army(g, to).army;
  const bonus = core
    ? key === capital(g, to)
      ? 3
      : 1
    : Number(w.get(key).type === 'forest' && !town(g, to).cleared.includes(key));
  return (core ? defenders : Math.ceil(defenders / 2)) + town(g, to).age + bonus + fort(g, to);
}
export function defense(g, w, to, from, key) {
  const core = isCity(g, key);
  const allies = relations(g, to, 'alliance').filter(
    (j) => j !== from && army(g, j).army >= 2 && pair(g, j, from).pact !== 'alliance',
  );
  return { strength: baseDefense(g, w, to, key) + 2 * allies.length, allies, core };
}
export const provisions = (n) => ({ food: Math.ceil(n / 2) });
export const travel = (w, start, end) => Math.max(2, Math.ceil(steps(w.get(start), w.get(end)) / 4));
// Depart from the nearest city. An existing column keeps its original
// road if a new town is founded while the army is marching.
export function baseFor(g, w, i, key) {
  const target = w.get(key);
  return seats(g, i).reduce(
    (best, k) => (steps(w.get(k), target) < steps(w.get(best), target) ? k : best),
    capital(g, i),
  );
}
export function campaignProgress(g, m) {
  return (g.turn - m.start + 0.65) / (m.due - m.start);
}
export function campaignPosition(g, w, m) {
  return itinerary(w, m.origin, m.site).sample(campaignProgress(g, m));
}
export function routeIncome(g, i) {
  const income = {};
  for (const p of contacts(g, i)) {
    if (p.pact === 'alliance') income.science = (income.science || 0) + 1;
    if (!p.route) continue;
    const { get, take } = freight(p, i);
    income[get] = (income[get] || 0) + take;
    income.gold = (income.gold || 0) + 1;
  }
  return income;
}
export function freight(p, i) {
  const { give, get, pay, take, left } = p.route;
  return i === p.a ? p.route : { give: get, get: give, take: pay, pay: take, left };
}

// One lot has roughly equal value. A buyer's shortage, the seller's surplus
// and mutual trust determine the quoted price for the lot.
const lots = { wood: 4, food: 5, water: 6, ore: 3, gold: 3 };
export function quote(g, a, b, give, get) {
  const p = pair(g, a, b),
    partner = town(g, b),
    trait = banners[b];
  const premium =
    Number(trait.wants === give || partner.stock[give] < lots[give] * 2) +
    Number(trait.exports === get || partner.stock[get] >= lots[get] * 6) +
    Number(p.pact === 'alliance') -
    Number(p.trust < 0) -
    Number(partner.stock[get] < lots[get] * 2);
  const pay = lots[give] + Number(premium < 0);
  const take = Math.max(1, lots[get] - 1 + clamp(premium, -1, 2));
  return { give, get, pay, take };
}

// Use the best dry, gently sloping sites near each compass point, always
// reserving all capitals before anyone expands. Old saves keep every plot.
const developable = (c) => ['meadow', 'ruin', 'forest'].includes(c.type);
const flatness = (c) =>
  Math.max(
    ...[
      [3, 0],
      [-3, 0],
      [0, 3],
      [0, -3],
    ].map(([x, z]) => Math.abs(relief(c.x + x, c.z + z) - c.y)),
  );
export function settleSite(r, c, kind, level = 1) {
  if (developable(c) && c.type !== 'meadow' && kind !== 'camp' && !r.cleared.includes(c.key))
    r.cleared.push(c.key);
  r.buildings[c.key] = { kind, level };
}
export function plantable(r, c) {
  return developable(c) && c.shore > 3.15 && !r.buildings[c.key];
}
export function initPolitics(g, w) {
  const used = new Set(g.owned);
  const realms = [{ id: 0, capital: '0,0', army: 3, fortUntil: 0 }];
  const candidates = [...w.values()].filter(
    (c) => c.ring >= 4 && !used.has(c.key) && c.shore > 4.5 && developable(c),
  );
  const flat = new Map(candidates.map((c) => [c, flatness(c)]));
  for (const i of ids) {
    const [q, r] = banners[i].home;
    const weight = (c) =>
      distance(c.q - q, c.r - r) * 1.6 +
      flat.get(c) * 1.75 +
      (c.type === 'meadow' ? 0 : 1.4) +
      Math.abs(c.ring - 6) * 0.64 -
      neighbors(c, w).filter((x) => x.type === 'meadow' && !used.has(x.key)).length * 0.38 +
      Math.max(0, 5 - Math.min(...realms.map((n) => steps(c, w.get(n.capital))))) * 4;
    const c = candidates
      .filter((c) => !used.has(c.key))
      .map((c) => [c, weight(c)])
      .sort((a, b) => a[1] - b[1])[0]?.[0];
    if (!c) throw new Error('No free capital site');
    const age = g.age;
    const realm = {
      id: i,
      capital: c.key,
      owned: [c.key],
      buildings: {},
      cleared: [],
      pop: 4 + 2 * age,
      age,
      army: (i === 3 ? 5 : 3) + age * 2,
      fortUntil: 0,
      stock: { wood: 16, food: 16, water: 16, ore: 10, gold: 14, science: 0 },
    };
    realm.stock[banners[i].exports] += 16;
    settleSite(realm, c, 'hall', age + 1);
    realms.push(realm);
    used.add(c.key);
  }
  for (const r of realms.slice(1)) {
    const c = w.get(r.capital);
    const free = neighbors(c, w).filter((n) => n.ring >= 4 && !used.has(n.key));
    for (const n of free) {
      r.owned.push(n.key);
      used.add(n.key);
    }
    const lots = free.filter((n) => plantable(r, n)).sort((a, b) => flatness(a) - flatness(b));
    for (const [j, kind] of ['house', 'farm'].entries())
      if (lots[j]) settleSite(r, lots[j], kind, Math.min(3, 1 + r.age));
  }
  // Sparse legacy maps may leave a new capital without a house.
  for (const r of realms.slice(1)) if (!Object.values(r.buildings).some((b) => b.kind === 'house')) r.pop = 2;
  const rival = [1, 4, 2][Math.floor(hash(g.seed, 43, 73) * 3)];
  const friend = rival === 2 ? 4 : rival === 1 ? 2 : 1;
  const pairs = [],
    trust = [18, 10, -10, 15, 18, 4, 28, -6, 17, -5];
  for (const a of all)
    for (const b of ids)
      if (a < b) {
        const feud = (a === 3 && b === rival) || (a === rival && b === 3);
        const affinity = (a === 3 && b === friend) || (a === friend && b === 3);
        const tension = (a === rival && b === friend) || (a === friend && b === rival);
        const variation = a === 0 ? 0 : Math.floor(hash(g.seed, a, b) * 13) - 6;
        pairs.push({
          a,
          b,
          trust: feud ? -42 : tension ? -33 : (affinity ? 28 : trust[pairs.length]) + variation,
          pact: 'peace',
          since: g.turn,
          truce: 0,
          traded: 0,
          gift: 0,
          score: 0,
          route: null,
        });
      }
  g.politics = {
    start: g.turn,
    extended: w.size > 1 + 3 * RINGS * (RINGS + 1),
    realms,
    pairs,
    news: [],
    letters: [],
    marches: [],
  };
  registerCapitals(g);
  return g;
}
// A city's identity survives conquest, recapture and a change of capital.
export function registerCapitals(g) {
  const s = g.politics;
  s.cities = Object.fromEntries(
    s.realms.map(({ id, capital }) => {
      const turn = id ? s.start : 1;
      return [capital, { founder: id, serial: 1, founded: turn, since: turn }];
    }),
  );
}
export function needsFrontier(g, w) {
  // An unusually full pre-diplomacy valley can use the outer foothills.
  return (
    [...w.values()].filter((c) => c.ring >= 4 && developable(c) && c.shore > 4.5 && !g.owned.includes(c.key))
      .length < 12
  );
}
