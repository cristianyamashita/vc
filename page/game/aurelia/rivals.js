// The computer courts decide once per turn. Their budgets, buildings,
// treaties and troop movements are persisted, never inferred from a timer.
import { hash, neighbors } from './world.js';
import {
  living,
  alive,
  rivals,
  isCity,
  seats,
  baseFor,
  banners,
  capital,
  army,
  town,
  ownedBy,
  pair,
  relations,
  transfer,
  pays,
  atRisk,
  marchOf,
  steps,
  isFrontier,
  routeIncome,
  ageOfWorld,
  dispatch,
  goodwill,
  plantable,
  settleSite,
  sizeLimit,
  power,
  defense,
  offense,
  provisions,
  hireCost,
  fortCost,
  fort,
  allianceTrust,
  recruits,
  cargo,
  canAnswerCall,
} from './realms.js';
import { capacity, advanceHalls, citySite, foundingIssue, foundCity, hinterland } from './cities.js';
import { pact, raise, fortify, send, exchange, canExchange, letter, resolveCampaigns } from './treaties.js';

const dice = (g, i, salt) => hash(g.seed + g.turn * 47, i, salt);
const count = (r, kind) => Object.values(r.buildings).filter((b) => b.kind === kind).length;

function harvest(g, w, r, rules) {
  const snapshot = { ...r, turn: g.turn - 1, discoveries: rules.sciences.slice(0, r.age).flat() };
  // Local crafts and the export specialty supplement production on the map.
  transfer(r, { wood: 2, ore: 1, water: 2, food: 2 });
  transfer(r, { [banners[r.id].exports]: 3 });
  if (r.id === 4) r.stock.science += 2;
  for (const [key, b] of Object.entries(r.buildings)) transfer(r, rules.rates(snapshot, w.get(key), b));
  transfer(r, routeIncome(g, r.id));
  const need = Math.ceil(r.pop / 4);
  transfer(r, { food: -need, water: -need });
  const poor = r.stock.food < 0 || r.stock.water < 0;
  r.stock.food = Math.max(r.stock.food, 0);
  r.stock.water = Math.max(r.stock.water, 0);
  r.pop = Math.min(capacity(r), Math.max(2 * seats(g, r.id).length, r.pop + (poor ? -1 : 1)));
  const price = { science: [10, 28, 55][r.age], gold: 6 + r.age * 4, ore: 4 + 3 * r.age };
  if (r.age < 3 && r.pop >= 4 + r.age * 3 && pays(r, price)) {
    transfer(r, price, -1);
    r.age++;
    advanceHalls(r);
    dispatch(g, 'foreignAge', r.id, r.id, { age: r.age });
  }
}

function colonize(g, w, r) {
  const age = ageOfWorld(g),
    i = r.id,
    n = seats(g, i).length;
  const sponsored = Object.values(g.politics.cities).filter((c) => c.founder === i).length;
  if (age < 5 + i || Math.max(n, sponsored) >= (age < 28 ? 2 : 3) || foundingIssue(g, i)) return false;
  // Expand outwards from a safe frontier. Prioritize vacant farmland and
  // a fresh water supply over sites close to an enemy garrison.
  const enemies = relations(g, i, 'war')
    .flatMap((j) => seats(g, j))
    .map((k) => w.get(k));
  const sites = [...w.values()].filter((c) => c.ring >= 4 && citySite(g, c, i));
  const weight = (c) =>
    hinterland(g, w, c).length * 3 +
    Number(c.wet) * 1.5 +
    c.neighbors.filter((k) => r.owned.includes(k)).length +
    Math.min(6, ...enemies.map((other) => steps(c, other))) +
    dice(g, i, c.seed);
  const choice = sites.map((c) => [c, weight(c)]).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!choice) return false;
  foundCity(g, w, choice, i);
  return true;
}
function expand(g, w, r) {
  const cities = seats(g, r.id).map((k) => w.get(k));
  const plots = new Set(r.owned.flatMap((k) => w.get(k).neighbors));
  const score = (c) => {
    const connected = c.neighbors.filter((n) => r.owned.includes(n)).length;
    const land =
      c.type === 'meadow'
        ? 3
        : c.type === 'forest'
          ? 2
          : c.type === 'goldVein'
            ? 2.5
            : c.type === 'oreVein'
              ? 2
              : 0;
    const missing = Number(
      (c.type === 'forest' && !count(r, 'camp')) || (c.type.endsWith('Vein') && !count(r, 'mine')),
    );
    return (
      connected * 1.7 +
      land +
      missing * 3 -
      Math.min(...cities.map((city) => steps(c, city))) * 1.4 +
      dice(g, r.id, c.seed)
    );
  };
  const land = [...plots]
    .map((k) => w.get(k))
    .filter((c) => c && c.ring >= 4 && c.type !== 'river' && ownedBy(g, c.key) === null);
  const best = land.map((c) => [c, score(c)]).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (best && r.stock.gold >= 4) {
    r.stock.gold -= 4;
    r.owned.push(best.key);
  }
}

function develop(g, w, r, rules) {
  const total = seats(g, r.id).length;
  const sites = r.owned.map((k) => w.get(k)).filter((c) => !r.buildings[c.key]);
  const flat = sites
    .filter((c) => plantable(r, c))
    .sort(
      (a, b) =>
        Number(b.type === 'meadow') - Number(a.type === 'meadow') ||
        steps(w.get(r.capital), a) - steps(w.get(r.capital), b),
    );
  const mine = sites.find((c) => c.type.endsWith('Vein'));
  const forest = sites.find((c) => c.type === 'forest' && !r.cleared.includes(c.key) && c.shore > 2);
  const specialty = ['', 'market', 'camp', 'mine', 'library'][r.id];
  const targets = ['farm', 'house', specialty, 'well', 'mine', 'camp', 'market', 'library', 'house'];
  if (r.age >= 2) targets.push('forge');
  if (Object.keys(r.buildings).length < 10 + 4 * (total - 1))
    for (const [i, kind] of targets.entries()) {
      if (
        count(r, kind) >= (kind === 'house' && i > 6 ? total + 1 : ['well', 'farm'].includes(kind) ? total : 1)
      )
        continue;
      const c = kind === 'mine' ? mine : kind === 'camp' ? forest : flat[0];
      if (!c || !pays(r, rules.prices[kind])) continue;
      transfer(r, rules.prices[kind], -1);
      settleSite(r, c, kind);
      return;
    }
  const building = Object.values(r.buildings)
    .filter((b) => !['hall', 'bridge', 'dome'].includes(b.kind) && b.level < Math.min(4, r.age + 2))
    .sort((a, b) => a.level - b.level || Number(b.kind === 'house') - Number(a.kind === 'house'))[0];
  if (!building) return;
  const cost = rules.upgradeCost(r, building);
  if (pays(r, cost)) {
    transfer(r, cost, -1);
    building.level++;
  }
}

function conduct(g, w, r, rules) {
  const i = r.id,
    age = ageOfWorld(g),
    threatened = atRisk(g, i).length > 0;
  const hostile = relations(g, i, 'war').length > 0;
  const reserve = hostile ? sizeLimit(g, i) : Math.min(sizeLimit(g, i), (i === 3 ? 5 : 3) + r.age * 2);
  if (threatened && r.army > 3 && !fort(g, i) && pays(r, fortCost) && dice(g, i, 68) < (i === 2 ? 0.7 : 0.18))
    fortify(g, i);
  else if (
    r.army < reserve &&
    recruits(g, i) &&
    pays(r, hireCost) &&
    (hostile ? (age + i) % 3 === 0 : (age + i) % 4 === 0)
  )
    raise(g, i);
  if ((age + i) % 3 === 0 && !hostile && colonize(g, w, r)) return;
  if ((age + i) % 3 === 0 && r.owned.length < (i === 2 ? 16 : 14) + (seats(g, i).length - 1) * 5)
    expand(g, w, r);
  if ((age + i) % 3 === 1) develop(g, w, r, rules);
}

function bargain(g, a, b) {
  const buyer = town(g, a),
    seller = town(g, b),
    rel = pair(g, a, b);
  if (rel.route || (rel.traded > g.turn - 5 && rel.traded !== 0)) return false;
  // Score the partner's surplus against our own shortage, respecting each
  // court's stock. A bargain below the threshold can simply be declined.
  const desire = (i, city, k) =>
    12 / (city.stock[k] + 2) + Number(banners[i].wants === k) - Number(banners[i].exports === k) * 2;
  const goods = cargo.map((k) => [k, desire(a, buyer, k) - desire(b, seller, k)]).sort((x, y) => x[1] - y[1]);
  const give = goods[0][0],
    get = goods.at(-1)[0];
  if (canExchange(g, a, b, give, get, false)) return false;
  const route = rel.trust >= 20 && !canExchange(g, a, b, give, get, true);
  exchange(g, a, b, give, get, route);
  return true;
}

function ambitions(g, w) {
  const age = ageOfWorld(g);
  for (const p of g.politics.pairs) {
    const { a, b } = p;
    if (p.pact === 'war') {
      const duration = g.turn - p.since;
      if (duration >= 10 || (a && duration >= 5 && Math.abs(p.score) >= 3)) {
        pact(g, a, b, 'peace');
      }
      continue;
    }
    if (p.pact === 'alliance') {
      if (p.trust < 10) {
        pact(g, a, b, 'peace');
        continue;
      }
      goodwill(p, 1);
    }
    if (p.truce > g.turn) {
      if (a && p.trust < 0) goodwill(p, 2);
      continue;
    }
    const touching = town(g, a).owned.some((k) =>
      neighbors(w.get(k), w).some((c) => town(g, b).owned.includes(c.key)),
    );
    // Shifting rivalries between independent courts. A former enemy can
    // recover enough trust to deal, while competition for land is costly.
    const season = Math.floor(age / 14);
    const rivalry = a && hash(g.seed + season * 137, a, b) < 0.26;
    const rivalBorder = touching && a && p.trust < 25;
    if (rivalry && age > 12 && p.trust < 30) goodwill(p, -2);
    if (p.pact === 'peace' && !p.route && p.traded < g.turn - 1) {
      if (rivalBorder || (!a && touching && p.trust < 25)) goodwill(p, -2);
      if (a && !rivalry && !touching && p.trust < 0 && p.trust >= -20 && age > 5) goodwill(p, 1);
      if (!a && b === 3 && age >= 12 && p.trust <= 0 && age % 2 === 0) goodwill(p, -3);
    }
    if (!a) continue;
    if (
      p.pact === 'peace' &&
      p.trust >= allianceTrust &&
      age >= 4 &&
      [a, b].every((i) => relations(g, i, 'alliance').length < 2)
    )
      pact(g, a, b, 'alliance');
    const crowded = [a, b].some((i) => relations(g, i, 'alliance').length >= 2);
    if (p.trust >= -3 && (!crowded || p.pact === 'alliance') && (age + a * 2 + b) % 4 === 0) bargain(g, a, b);
  }
}

function seekWar(g, w, r) {
  const age = ageOfWorld(g),
    a = r.id;
  if (age < 3 || r.army < 3 || relations(g, a, 'war').length) return;
  let best = null,
    score = 0;
  for (const b of living(g)) {
    if (b === a || (!b && age < 10) || relations(g, b, 'war').length >= 2) continue;
    const p = pair(g, a, b);
    if (p.pact !== 'peace' || p.truce > g.turn || p.route || p.trust > (a === 3 ? -34 : -50)) continue;
    const advantage = power(g, a) - power(g, b);
    const distance = steps(w.get(capital(g, a)), w.get(capital(g, b)));
    const motivation = -p.trust + advantage * 4 - distance - (a === 3 ? 14 : 35) + dice(g, a, 105 + b) * 9;
    if (motivation > score) {
      score = motivation;
      best = b;
    }
  }
  if (best !== null) pact(g, a, best, 'war');
}

function strategy(g, w, r) {
  const a = r.id;
  if (marchOf(g, a) || r.army < 3) return;
  const enemies = relations(g, a, 'war');
  if (!enemies.length) return;
  // A bold ruler commits more soldiers, but will still leave a reserve.
  // If a siege is coming, keep enough troops to survive it when possible.
  let reserve = Math.max(1, Math.round(r.army * (a === 3 ? 0.19 : 0.32)));
  for (const m of atRisk(g, a)) {
    if (!isCity(g, m.site)) continue;
    const required = offense(g, w, m.from, a, m.site, m.size);
    const shield = defense(g, w, a, m.from, m.site).strength - r.army;
    reserve = Math.max(reserve, required - shield);
  }
  const size = r.army - reserve;
  if (size < 2 || !pays(r, provisions(size))) return;
  const options = [];
  for (const b of enemies) {
    for (const site of town(g, b).owned) {
      if (!isFrontier(g, w, b, site)) continue;
      const { strength, core } = defense(g, w, b, a, site);
      const margin = offense(g, w, a, b, site, size) - strength;
      const value =
        Number(!!town(g, b).buildings[site]) * 3 +
        Number(w.get(site).neighbors.some((k) => r.owned.includes(k))) * 4 +
        (core && margin > 0 ? 15 : 0);
      const priority =
        value +
        margin * 2 -
        steps(w.get(baseFor(g, w, a, site)), w.get(site)) * 0.6 +
        dice(g, a, w.get(site).seed);
      options.push({ b, site, priority, margin });
    }
  }
  const choice = options.sort((a, b) => b.priority - a.priority)[0];
  if (choice && (choice.margin >= 0 || g.turn - pair(g, a, choice.b).since >= 2))
    send(g, w, a, choice.b, choice.site, size);
}

function invite(g) {
  const box = g.politics.letters,
    age = ageOfWorld(g);
  if (box.length >= 2) return;
  const msgs = [];
  for (const i of rivals(g)) {
    if (letter(g, i)) continue;
    const p = pair(g, 0, i);
    const duration = g.turn - p.since;
    const last = g.politics.news.find((e) => e.a === i && e.b === 0 && e.key === 'envoy');
    if (last && g.turn - last.turn <= 5 && last.kind !== 'exchange') continue;
    const enemy = relations(g, i, 'war').find(
      (j) => canAnswerCall(g, i, j) && pair(g, 0, j).trust < allianceTrust,
    );
    if (enemy && army(g, 0).army >= 2 && relations(g, 0, 'war').length < 2) {
      msgs.push({ from: i, kind: 'arms', enemy });
      continue;
    }
    if (p.pact === 'war') {
      if (duration >= 4 && (p.score >= 1 || duration >= 7)) msgs.push({ from: i, kind: 'peace' });
    } else if (p.trust >= allianceTrust && p.pact === 'peace') msgs.push({ from: i, kind: 'ally' });
    else if (
      age % 3 === 1 &&
      !p.route &&
      p.trust >= 0 &&
      p.traded < g.turn - 1 &&
      (!last || g.turn - last.turn > 6)
    ) {
      const { wants: give, exports: get } = banners[i];
      if (!canExchange(g, 0, i, give, get, false)) msgs.push({ from: i, kind: 'exchange', give, get });
    }
  }
  if (!msgs.length) return;
  const importance = { peace: 4, arms: 3, ally: 2, exchange: 1 };
  const proposal = msgs.sort(
    (a, b) => importance[b.kind] - importance[a.kind] || pair(g, 0, b.from).trust - pair(g, 0, a.from).trust,
  )[0];
  box.push({ ...proposal, until: g.turn + 2 });
  box.sort((a, b) => importance[b.kind] - importance[a.kind]);
  dispatch(
    g,
    'envoy',
    proposal.from,
    0,
    proposal.kind === 'arms' ? { kind: 'arms', enemy: proposal.enemy } : { kind: proposal.kind },
  );
}

// The player's balance and the computer budgets receive freight at the
// same time, before countdowns, battles, planning and the next round of talks.
export function advanceCourts(g, w, rules) {
  g.turn++;
  for (const i of rivals(g)) harvest(g, w, army(g, i), rules);
  for (const p of g.politics.pairs) {
    if (!p.route) continue;
    goodwill(p, 2);
    if (--p.route.left === 0) {
      p.route = null;
      dispatch(g, 'delivered', p.a, p.b);
    }
  }
  g.politics.letters = g.politics.letters.filter((l) => l.until >= g.turn);
  resolveCampaigns(g, w);
  if (!alive(g, 0)) return;
  for (const i of rivals(g)) conduct(g, w, army(g, i), rules);
  ambitions(g, w);
  const sequence = rivals(g).sort((a, b) => dice(g, a, 4) - dice(g, b, 4));
  for (const i of sequence) seekWar(g, w, army(g, i));
  for (const i of sequence) strategy(g, w, army(g, i));
  invite(g);
}
