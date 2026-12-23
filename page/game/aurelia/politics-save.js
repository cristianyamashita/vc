import {
  all,
  ids,
  cargo,
  town,
  pair,
  travel,
  banners,
  canAnswerCall,
  alive,
  living,
  seats,
  ownedBy,
} from './realms.js';
import { capacity } from './cities.js';
import { RINGS } from './world.js';

const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const list = (a, max) => Array.isArray(a) && a.length <= max;
const unique = (a, max) => list(a, max) && new Set(a).size === a.length;
const int = (n, max = Number.MAX_SAFE_INTEGER, min = 0) => Number.isSafeInteger(n) && n >= min && n <= max;
const shipment = (s) =>
  cargo.includes(s.give) && cargo.includes(s.get) && s.give !== s.get && int(s.pay, 7, 1) && int(s.take, 7, 1);
const proposals = ['exchange', 'ally', 'peace', 'arms'];
const events = [
  'newRoute',
  'bartered',
  'delivered',
  'bestowed',
  'allied',
  'renounced',
  'declaration',
  'departed',
  'repelled',
  'siegeWon',
  'cityFounded',
  'cityTaken',
  'captured',
  'peaceSigned',
  'mediated',
  'mustered',
  'fortified',
  'recalled',
  'declined',
  'envoy',
  'foreignAge',
];
function validEvent(e, g, w) {
  if (
    !record(e) ||
    !events.includes(e.key) ||
    !int(e.turn, g.turn, g.politics.start) ||
    !all.includes(e.a) ||
    !all.includes(e.b)
  )
    return false;
  if (e.key === 'cityFounded' || e.key === 'cityTaken') {
    const city = g.politics.cities[e.site];
    if (
      !w.has(e.site) ||
      !city ||
      e.founder !== city.founder ||
      e.serial !== city.serial ||
      e.turn < city.founded
    )
      return false;
    if (e.key === 'cityFounded') return e.a === e.b && e.a === e.founder && e.turn === city.founded;
    if (
      (e.tier !== undefined && !int(e.tier, 4, 1)) ||
      !int(e.land, w.size, 1) ||
      !int(e.people, 16 * e.land + 26, 2) ||
      !int(e.buildings, e.land, 1) ||
      typeof e.eliminated !== 'boolean' ||
      typeof e.main !== 'boolean' ||
      (e.eliminated && !e.main) ||
      (e.main && !e.eliminated
        ? !Object.hasOwn(g.politics.cities, e.successor) || e.successor === e.site
        : e.successor !== null)
    )
      return false;
    if (e.eliminated) {
      const loss = g.politics.realms[e.b]?.fallen;
      if (loss?.turn !== e.turn || loss.by !== e.a || loss.site !== e.site) return false;
    }
  }
  switch (e.key) {
    case 'newRoute':
    case 'bartered':
      return shipment(e);
    case 'foreignAge':
      return int(e.age, 3, 1);
    case 'envoy':
      return proposals.includes(e.kind) && (e.kind !== 'arms' || (ids.includes(e.enemy) && e.enemy !== e.a));
    case 'departed':
      return w.has(e.site) && int(e.size, 14, 1) && int(e.due, e.turn + 6, e.turn + 1);
    case 'mustered':
    case 'recalled':
      return int(e.size, 14, 1);
    case 'repelled':
    case 'cityTaken':
    case 'siegeWon':
    case 'captured':
      return (
        w.has(e.site) &&
        e.a !== e.b &&
        int(e.attack, 50, 1) &&
        int(e.strength, 50) &&
        int(e.lost, 14) &&
        int(e.killed, 14) &&
        (e.key === 'repelled' ? e.attack <= e.strength : e.attack > e.strength) &&
        unique(e.allies, 3) &&
        e.allies.every((i) => all.includes(i) && i !== e.a && i !== e.b) &&
        (e.key === 'repelled' ? e.gold === undefined && e.ore === undefined : int(e.gold, 16) && int(e.ore, 8))
      );
    default:
      return true;
  }
}

export function validPolitics(g, w, visualFit, resources) {
  const s = g.politics;
  if (
    !record(s) ||
    !int(s.start, g.turn, 1) ||
    s.extended !== w.size > 1 + 3 * RINGS * (RINGS + 1) ||
    !list(s.realms, 5) ||
    s.realms.length !== 5 ||
    !list(s.pairs, 10) ||
    !record(s.cities) ||
    !Object.hasOwn(s.cities, '0,0') ||
    !list(s.marches, 5) ||
    !list(s.letters, 2) ||
    !list(s.news, 72) ||
    !s.news.every((e) => validEvent(e, g, w))
  )
    return false;
  const settled = new Set();
  const founders = all.map(() => new Set());
  let domes = 0;
  for (const i of all) {
    const r = s.realms[i];
    if (!record(r) || r.id !== i || !int(r.army, 14) || !int(r.fortUntil, g.turn + 4)) return false;
    const realm = town(g, i);
    if (
      !int(realm.pop, w.size * 16) ||
      !int(realm.age, 3) ||
      !record(realm.stock) ||
      !resources.every((k) => int(realm.stock[k])) ||
      !unique(realm.owned, w.size) ||
      !unique(realm.cleared, w.size) ||
      !record(realm.buildings)
    )
      return false;
    if (r.capital === null) {
      const f = r.fallen;
      if (
        !record(f) ||
        !all.includes(f.by) ||
        i === f.by ||
        !int(f.turn, g.turn, s.start) ||
        !Object.hasOwn(s.cities, f.site) ||
        realm.pop ||
        realm.owned.length ||
        realm.cleared.length ||
        Object.keys(realm.buildings).length ||
        r.army ||
        r.fortUntil ||
        (!i && (g.actions || g.council || g.charter || g.hungry || f.turn !== g.turn))
      )
        return false;
      continue;
    }
    if (!w.has(r.capital) || r.fallen !== undefined || realm.buildings[r.capital]?.kind !== 'hall')
      return false;
    for (const k of realm.owned) {
      if (!w.has(k) || settled.has(k)) return false;
      settled.add(k);
    }
    if (!realm.cleared.every((k) => realm.owned.includes(k) && ['ruin', 'forest'].includes(w.get(k).type)))
      return false;
    for (const [k, b] of Object.entries(realm.buildings)) {
      if (
        !realm.owned.includes(k) ||
        !record(b) ||
        !int(b.level, 4, 1) ||
        (b.stone !== undefined && (b.stone !== true || b.kind !== 'house')) ||
        (b.inherited !== undefined && b.inherited !== true)
      )
        return false;
      if (
        b.legacyBeds !== undefined &&
        (b.kind !== 'hall' || !s.cities[k]?.founder || s.cities[k].serial !== 1 || !int(b.legacyBeds, 26, 1))
      )
        return false;
      if (b.kind === 'hall') {
        if (
          !Object.hasOwn(s.cities, k) ||
          b.level < realm.age + 1 ||
          !visualFit(realm, w.get(k)).includes('house')
        )
          return false;
      } else if (b.kind === 'bridge') {
        if (k !== '-2,0' || b.level !== 1) return false;
      } else if (
        !visualFit(realm, w.get(k)).includes(b.kind) ||
        (b.kind === 'dome' && (++domes > 1 || b.level !== 1))
      )
        return false;
    }
    if (realm.pop < 2 * seats(g, i).length || realm.pop > capacity(realm)) return false;
  }
  for (const c of w.values()) if (c.ring <= 2 && !settled.has(c.key)) return false;
  if (town(g, ownedBy(g, '-2,0')).buildings['-2,0']?.kind !== 'bridge') return false;
  for (const [k, city] of Object.entries(s.cities)) {
    if (
      !settled.has(k) ||
      !record(city) ||
      !all.includes(city.founder) ||
      !int(city.serial, w.size, 1) ||
      founders[city.founder].has(city.serial) ||
      !int(city.founded, g.turn, city.founder ? s.start : 1) ||
      !int(city.since, g.turn, city.founded)
    )
      return false;
    const owner = ownedBy(g, k);
    if (
      town(g, owner).buildings[k]?.kind !== 'hall' ||
      (city.founder !== owner && city.since < s.start) ||
      (k === '0,0' && (city.founder !== 0 || city.serial !== 1))
    )
      return false;
    founders[city.founder].add(city.serial);
  }
  if (founders.some((nums) => !nums.size || Math.max(...nums) !== nums.size)) return false;
  for (const r of s.realms) {
    if (!r.fallen) continue;
    const { by, turn, site } = r.fallen;
    if (!w.has(site) || s.cities[site].since < turn || s.realms[by].fallen?.turn < turn) return false;
  }
  const n = living(g).length;
  if (
    !n ||
    s.pairs.length !== (n * (n - 1)) / 2 ||
    (g.victory === 'dominion' && g.age < 3 && (n !== 1 || !alive(g, 0)))
  )
    return false;
  const known = new Set();
  for (const p of s.pairs) {
    if (
      !record(p) ||
      !alive(g, p.a) ||
      !alive(g, p.b) ||
      p.a >= p.b ||
      known.has(p.a * 5 + p.b) ||
      !['peace', 'war', 'alliance'].includes(p.pact) ||
      !int(p.trust, 100, -100) ||
      !int(p.score, 40, -40) ||
      !int(p.since, g.turn, s.start) ||
      !int(p.truce, g.turn + 6) ||
      !int(p.traded, g.turn) ||
      !int(p.gift, g.turn)
    )
      return false;
    known.add(p.a * 5 + p.b);
    if (
      p.route !== null &&
      (p.pact === 'war' || !record(p.route) || !shipment(p.route) || !int(p.route.left, 4, 1))
    )
      return false;
  }
  const envoys = new Set();
  for (const l of s.letters) {
    if (
      !record(l) ||
      !alive(g, 0) ||
      !ids.includes(l.from) ||
      !alive(g, l.from) ||
      envoys.has(l.from) ||
      !int(l.until, g.turn + 2, g.turn) ||
      !proposals.includes(l.kind)
    )
      return false;
    envoys.add(l.from);
    if (l.kind === 'arms' && !canAnswerCall(g, l.from, l.enemy)) return false;
    if (l.kind === 'exchange' && (l.give !== banners[l.from].wants || l.get !== banners[l.from].exports))
      return false;
    if ((pair(g, 0, l.from).pact === 'war') !== (l.kind === 'peace')) return false;
  }
  const marching = new Set();
  for (const m of s.marches) {
    if (
      !record(m) ||
      !alive(g, m.from) ||
      !alive(g, m.to) ||
      m.from === m.to ||
      marching.has(m.from) ||
      pair(g, m.from, m.to).pact !== 'war' ||
      !w.has(m.site) ||
      !w.has(m.origin) ||
      town(g, m.from).buildings[m.origin]?.kind !== 'hall' ||
      !town(g, m.to).owned.includes(m.site) ||
      (w.get(m.site).ring <= 2 && !Object.hasOwn(s.cities, m.site)) ||
      !int(m.size, 14, 1) ||
      !int(m.start, g.turn, s.start) ||
      !int(m.due, g.turn + 6, g.turn + 1) ||
      m.due - m.start !== travel(w, m.origin, m.site) ||
      m.size + s.realms[m.from].army > 14
    )
      return false;
    marching.add(m.from);
  }
  return true;
}
