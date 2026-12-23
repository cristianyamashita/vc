// City borders follow the nearest town hall within the same realm. The
// charter is permanent, so a city keeps its name even after several sieges.
import { distance, neighbors } from './world.js';
import { army, town, seats, capital, steps, ownedBy, alive, pays, transfer, dispatch } from './realms.js';

export const charterCost = { wood: 10, food: 4, ore: 4, gold: 8 };
export const citySpacing = 3;
const masonry = (r) => (r.discoveries ? r.discoveries.includes('masonry') : r.age >= 2);

export function housing(r, b) {
  if (b.kind === 'hall') return 2 + (b.legacyBeds || 0);
  return b.kind === 'house' ? [0, 3, 6, 10, 15][b.level] + Number(b.stone || masonry(r)) : 0;
}
export const capacity = (r) => Object.values(r.buildings).reduce((v, b) => v + housing(r, b), 0);
export function advanceHalls(r) {
  for (const b of Object.values(r.buildings)) if (b.kind === 'hall') b.level = Math.max(b.level, r.age + 1);
}
export function citySite(g, c, i = 0) {
  if (!c || c.shore <= 3.15 || !alive(g, i)) return false;
  const r = town(g, i);
  if (r.buildings[c.key] || (c.type !== 'meadow' && !r.cleared.includes(c.key))) return false;
  if (!r.owned.includes(c.key) && (ownedBy(g, c.key) !== null || !c.neighbors.some((k) => r.owned.includes(k))))
    return false;
  return Object.keys(g.politics.cities).every((k) => {
    const [q, s] = k.split(',').map(Number);
    return distance(c.q - q, c.r - s) >= citySpacing;
  });
}
export function foundingIssue(g, i) {
  if (town(g, i).pop < 2 * (seats(g, i).length + 1)) return 'needSettlers';
  return pays(town(g, i), charterCost) ? null : 'insufficient';
}
// The new town may settle two free neighboring plots as part of its
// charter. Existing borders, including other civilizations, are respected.
export function hinterland(g, w, c) {
  return neighbors(c, w)
    .filter((n) => ownedBy(g, n.key) === null && n.type !== 'river')
    .sort((a, b) => Number(b.type === 'meadow') - Number(a.type === 'meadow') || a.seed - b.seed)
    .slice(0, 2);
}
export function foundCity(g, w, c, i) {
  const r = town(g, i),
    cities = g.politics.cities;
  transfer(r, charterCost, -1);
  const serial = 1 + Object.values(cities).filter((x) => x.founder === i).length;
  cities[c.key] = { founder: i, serial, founded: g.turn, since: g.turn };
  if (!r.owned.includes(c.key)) r.owned.push(c.key);
  for (const n of hinterland(g, w, c)) r.owned.push(n.key);
  r.buildings[c.key] = { kind: 'hall', level: r.age + 1 };
  if (!i) delete g.cooldowns[c.key];
  dispatch(g, 'cityFounded', i, i, { site: c.key, founder: i, serial });
}

export function districts(g, w, i) {
  const r = town(g, i),
    s = g.politics,
    main = capital(g, i);
  const list = seats(g, i)
    .map((key) => ({
      key,
      ...s.cities[key],
      main: key === main,
      plots: [],
      buildings: 0,
      beds: 0,
      people: 2,
    }))
    .sort(
      (a, b) =>
        Number(b.main) - Number(a.main) ||
        a.founded - b.founded ||
        a.founder - b.founder ||
        a.serial - b.serial,
    );
  if (!list.length) return list;
  for (const k of r.owned) {
    const c = w.get(k);
    let best,
      range = Infinity;
    for (const city of list) {
      const d = steps(c, w.get(city.key));
      if (d < range) {
        best = city;
        range = d;
      }
    }
    best.plots.push(k);
    const b = r.buildings[k];
    if (b) {
      best.buildings++;
      best.beds += housing(r, b);
    }
  }
  // The two seats in each hall are occupied first. Allocate the rest
  // proportionally to housing, with exact integer totals for every siege.
  const remaining = r.pop - list.length * 2;
  if (remaining > 0) {
    const spaces = capacity(r) - list.length * 2;
    const weight = (city) => remaining * (city.beds - 2);
    let spare = remaining;
    for (const city of list) {
      const n = Math.floor(weight(city) / spaces);
      city.people += n;
      spare -= n;
    }
    for (const city of [...list].sort((a, b) => (weight(b) % spaces) - (weight(a) % spaces)).slice(0, spare))
      city.people++;
  }
  return list;
}

export function capturePlan(g, w, i, key) {
  const list = districts(g, w, i);
  const city = list.find((d) => d.key === key);
  const next = list
    .filter((d) => d !== city)
    .sort((a, b) => b.people - a.people || b.buildings - a.buildings || b.plots.length - a.plots.length)[0];
  return { city, eliminated: !next, successor: city.main ? next?.key || null : null };
}

// Move a district as one unit. Its stores enter the national economy on
// the next production cycle. Research and the national army stay separate.
export function incorporate(g, w, a, b, key) {
  const winner = town(g, a),
    loser = town(g, b),
    guard = army(g, b);
  const { city, eliminated, successor } = capturePlan(g, w, b, key);
  const land = new Set(city.plots),
    tier = loser.buildings[key].level;
  loser.owned = loser.owned.filter((k) => !land.has(k));
  winner.owned.push(...land);
  winner.cleared.push(...loser.cleared.filter((k) => land.has(k)));
  loser.cleared = loser.cleared.filter((k) => !land.has(k));
  for (const k of land) {
    if (!b) delete g.cooldowns[k];
    const building = loser.buildings[k];
    if (!building) continue;
    // Preserve both advanced structures and any extra housing from
    // masonry without unlocking that technology for the entire empire.
    if (building.kind === 'house' && masonry(loser)) building.stone = true;
    if (
      !a &&
      ((building.kind === 'hall' && building.level > winner.age + 1) ||
        building.level > Math.min(4, winner.age + 2) ||
        ['library', 'dock', 'forge', 'dome'].includes(building.kind))
    )
      building.inherited = true;
    if (building.kind === 'hall') building.level = Math.max(building.level, winner.age + 1);
    winner.buildings[k] = building;
    delete loser.buildings[k];
  }
  winner.pop += city.people;
  loser.pop -= city.people;
  g.politics.cities[key].since = g.turn;
  if (city.main) {
    guard.capital = successor;
    guard.fortUntil = 0;
  }
  if (eliminated) {
    guard.fallen = { by: a, turn: g.turn, site: key };
    guard.army = 0;
    if (!b) {
      g.actions = 0;
      g.council = false;
      g.charter = null;
      g.hungry = 0;
    }
  }
  return {
    founder: city.founder,
    serial: city.serial,
    tier,
    main: city.main,
    people: city.people,
    land: land.size,
    buildings: city.buildings,
    eliminated,
    successor,
  };
}
