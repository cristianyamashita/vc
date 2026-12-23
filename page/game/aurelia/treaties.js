import {
  army,
  town,
  pair,
  other,
  contacts,
  relations,
  allianceTrust,
  goodwill,
  dispatch,
  quote,
  freight,
  transfer,
  pays,
  cargo,
  ids,
  alive,
  baseFor,
  defense,
  offense,
  travel,
  provisions,
  recruits,
  isFrontier,
  marchOf,
  hireCost,
  fortCost,
  giftCost,
  mediationCost,
  fort,
  canAnswerCall,
} from './realms.js';
import { incorporate, capacity } from './cities.js';

export const orders = [
  'exchange',
  'route',
  'gift',
  'ally',
  'renounce',
  'war',
  'peace',
  'hire',
  'fortify',
  'march',
  'recall',
  'mediate',
  'summon',
  'accept',
  'decline',
];
export const duration = 4;

function dismiss(g, i) {
  g.politics.letters = g.politics.letters.filter((l) => l.from !== i);
}
export const letter = (g, i) => g.politics.letters.find((l) => l.from === i);
export function response(g, i) {
  const offer = letter(g, i);
  if (!offer) return null;
  if (offer.kind === 'arms')
    return canAnswerCall(g, i, offer.enemy) ? { op: 'war', target: offer.enemy } : null;
  return { op: offer.kind, target: i, give: offer.give, get: offer.get };
}
export function terms(g, i) {
  const p = pair(g, 0, i);
  const fee =
    p.score > 0 || g.turn >= p.since + 5 || letter(g, i)?.kind === 'peace'
      ? 0
      : Math.max(0, 8 - 2 * (g.turn - p.since) - 2 * p.score);
  return fee ? { gold: fee } : {};
}
export function cancelRoute(g, p) {
  if (!p.route) return;
  for (const i of [p.a, p.b]) {
    const { give, pay, left } = freight(p, i);
    transfer(town(g, i), { [give]: pay * left });
  }
  p.route = null;
}
export function exchange(g, a, b, give, get, route) {
  const p = pair(g, a, b),
    deal = quote(g, a, b, give, get);
  const loads = route ? duration : 1,
    { pay, take } = deal;
  const buyer = town(g, a),
    seller = town(g, b);
  transfer(buyer, { [give]: -pay * loads });
  transfer(seller, { [get]: -take * loads });
  if (route) {
    p.route = { ...(a === p.a ? deal : { give: get, get: give, pay: take, take: pay }), left: loads };
  } else {
    transfer(seller, { [give]: pay });
    transfer(buyer, { [get]: take });
  }
  p.traded = g.turn;
  goodwill(p, route ? 12 : 8);
  if (!a && letter(g, b)?.kind === 'exchange') dismiss(g, b);
  dispatch(g, route ? 'newRoute' : 'bartered', a, b, deal);
}
export function canExchange(g, a, b, give, get, route) {
  if (!alive(g, a) || !alive(g, b) || a === b) return 'locked';
  if (!cargo.includes(give) || !cargo.includes(get) || give === get) return 'differentGoods';
  const p = pair(g, a, b);
  if (p.pact === 'war') return 'embargo';
  if (p.route) return 'alreadyShipping';
  if (p.traded === g.turn) return 'dealLimit';
  const { pay, take } = quote(g, a, b, give, get);
  const loads = route ? duration : 1;
  if (town(g, b).stock[get] < take * loads) return 'theirShortage';
  return town(g, a).stock[give] < pay * loads ? 'insufficient' : null;
}

function returnMarch(g, m) {
  army(g, m.from).army += m.size;
  g.politics.marches = g.politics.marches.filter((order) => order !== m);
}
export function pact(g, a, b, next, caller = null) {
  const p = pair(g, a, b),
    previous = p.pact;
  p.pact = next;
  p.since = g.turn;
  p.score = 0;
  if (!p.a) dismiss(g, p.b);
  // A joint war request lapses if the ally makes peace, changes sides,
  // or the player negotiates another agreement with the adversary.
  g.politics.letters = g.politics.letters.filter((l) => l.kind !== 'arms' || canAnswerCall(g, l.from, l.enemy));
  if (next === 'war') {
    cancelRoute(g, p);
    p.truce = 0;
    p.trust = Math.max(-100, Math.min(-45, p.trust - 45));
    // Allies of the victim remember an attack. Even neutral courts notice it.
    for (const rel of contacts(g, a)) {
      const third = other(rel, a);
      if (third !== b && third !== caller) goodwill(rel, pair(g, third, b).pact === 'alliance' ? -20 : -4);
    }
    dispatch(g, 'declaration', a, b);
  } else if (next === 'alliance') {
    goodwill(p, 8);
    dispatch(g, 'allied', a, b);
  } else if (previous === 'war') {
    for (const m of g.politics.marches) if (pair(g, m.from, m.to) === p) returnMarch(g, m);
    p.trust = -16;
    p.truce = g.turn + 6;
    dispatch(g, 'peaceSigned', a, b);
  } else {
    goodwill(p, -32);
    p.truce = g.turn + 2;
    dispatch(g, 'renounced', a, b);
  }
}
export function raise(g, i) {
  const n = recruits(g, i);
  transfer(town(g, i), hireCost, -1);
  army(g, i).army += n;
  return n;
}
export function fortify(g, i) {
  transfer(town(g, i), fortCost, -1);
  army(g, i).fortUntil = g.turn + 4;
}
export function send(g, w, from, to, site, size) {
  const origin = baseFor(g, w, from, site);
  const due = g.turn + travel(w, origin, site);
  transfer(town(g, from), provisions(size), -1);
  army(g, from).army -= size;
  g.politics.marches.push({ from, to, origin, site, size, start: g.turn, due });
  dispatch(g, 'departed', from, to, { site, size, due });
}

export function check(g, w, cmd) {
  const { op, target: i, enemy, key, size } = cmd;
  const troop = army(g, 0);
  if (op === 'recall') return marchOf(g, 0) ? null : 'locked';
  if (op === 'hire' || op === 'fortify') {
    if (!g.actions) return 'noActions';
    if (op === 'hire' && !recruits(g, 0)) return 'armyFull';
    if (op === 'fortify' && fort(g, 0)) return 'guarded';
    return pays(g, op === 'hire' ? hireCost : fortCost) ? null : 'insufficient';
  }
  if (!ids.includes(i) || !alive(g, i)) return 'locked';
  if ((op === 'mediate' || op === 'summon') && !alive(g, enemy)) return 'locked';
  const p = pair(g, 0, i);
  const war = p.pact === 'war';
  switch (op) {
    case 'accept': {
      const reply = response(g, i);
      return reply ? check(g, w, reply) : 'locked';
    }
    case 'decline':
      return letter(g, i) ? null : 'locked';
    case 'exchange':
    case 'route':
      return canExchange(g, 0, i, cmd.give, cmd.get, op === 'route');
    case 'gift':
      if (war) return 'embargo';
      if (p.gift === g.turn) return 'giftLimit';
      return pays(g, giftCost) ? null : 'insufficient';
    case 'ally':
      if (p.pact !== 'peace') return 'locked';
      return p.trust >= allianceTrust ? null : 'moreTrust';
    case 'renounce':
      return p.pact === 'alliance' ? null : 'locked';
    case 'war':
      if (p.pact !== 'peace') return 'locked';
      return p.truce > g.turn ? 'truceActive' : null;
    case 'peace':
      if (!war) return 'locked';
      return pays(g, terms(g, i)) ? null : 'insufficient';
    case 'march':
      if (!war) return 'needWar';
      if (!g.actions) return 'noActions';
      if (marchOf(g, 0)) return 'onCampaign';
      if (!isFrontier(g, w, i, key)) return 'notFrontier';
      if (!Number.isInteger(size) || size < 1 || size > troop.army) return 'noTroops';
      return pays(g, provisions(size)) ? null : 'insufficient';
    case 'mediate':
      if (!ids.includes(enemy) || enemy === i || pair(g, i, enemy).pact !== 'war') return 'locked';
      if (war || pair(g, 0, enemy).pact === 'war' || Math.min(p.trust, pair(g, 0, enemy).trust) < 0)
        return 'needNeutral';
      return pays(g, mediationCost) ? null : 'insufficient';
    case 'summon': {
      if (!ids.includes(enemy) || enemy === i || p.pact !== 'alliance' || pair(g, 0, enemy).pact !== 'war')
        return 'locked';
      const opponent = pair(g, i, enemy);
      if (opponent.pact !== 'peace' || opponent.truce > g.turn || opponent.trust >= allianceTrust)
        return 'refuseWar';
      if (relations(g, i, 'war').length || army(g, i).army < 3) return 'overstretched';
      return null;
    }
    default:
      return 'locked';
  }
}

export function apply(g, w, command) {
  const cmd = command.op === 'accept' ? response(g, command.target) : command;
  const { op, target: i, enemy } = cmd;
  const p = i ? pair(g, 0, i) : null;
  switch (op) {
    case 'decline':
      dismiss(g, i);
      dispatch(g, 'declined', 0, i);
      break;
    case 'exchange':
    case 'route':
      exchange(g, 0, i, cmd.give, cmd.get, op === 'route');
      break;
    case 'gift':
      transfer(g, giftCost, -1);
      transfer(town(g, i), giftCost);
      goodwill(p, 16);
      p.gift = g.turn;
      dispatch(g, 'bestowed', 0, i);
      break;
    case 'ally':
      pact(g, 0, i, 'alliance');
      break;
    case 'renounce':
      pact(g, 0, i, 'peace');
      break;
    case 'war': {
      const caller = command.op === 'accept' ? command.target : null;
      pact(g, 0, i, 'war', caller);
      if (caller) goodwill(pair(g, 0, caller), 12);
      break;
    }
    case 'peace': {
      const cost = terms(g, i);
      transfer(g, cost, -1);
      transfer(town(g, i), cost);
      pact(g, 0, i, 'peace');
      break;
    }
    case 'mediate':
      transfer(g, mediationCost, -1);
      for (const j of [i, enemy]) {
        transfer(town(g, j), mediationCost, 0.5);
        goodwill(pair(g, 0, j), 12);
      }
      pact(g, i, enemy, 'peace');
      dispatch(g, 'mediated', i, enemy);
      break;
    case 'summon':
      pact(g, i, enemy, 'war', 0);
      break;
    case 'hire':
      g.actions--;
      dispatch(g, 'mustered', 0, 0, { size: raise(g, 0) });
      break;
    case 'fortify':
      g.actions--;
      fortify(g, 0);
      dispatch(g, 'fortified', 0, 0);
      break;
    case 'march':
      g.actions--;
      send(g, w, 0, i, cmd.key, cmd.size);
      break;
    case 'recall': {
      const m = marchOf(g, 0);
      returnMarch(g, m);
      dispatch(g, 'recalled', 0, m.to, { size: m.size });
      break;
    }
  }
  return op;
}

// End the defeated court's agreements immediately. All shipments already
// received this turn have been accounted for before a refund is issued.
function disband(g, defeated) {
  const s = g.politics;
  for (const p of contacts(g, defeated)) cancelRoute(g, p);
  s.pairs = s.pairs.filter((p) => p.a !== defeated && p.b !== defeated);
  s.letters = s.letters.filter((l) => defeated !== 0 && l.from !== defeated && l.enemy !== defeated);
  s.marches = s.marches.filter((m) => m.from !== defeated);
}
function recallDisplaced(g) {
  // This also catches a third army targeting a plot inside the conquered
  // district, or a surviving force whose home city has just fallen.
  for (const m of g.politics.marches) {
    if (town(g, m.to).owned.includes(m.site) && town(g, m.from).owned.includes(m.origin)) continue;
    returnMarch(g, m);
    dispatch(g, 'recalled', m.from, m.to, { size: m.size });
  }
}

// The target is checked again on arrival. A third army may already have
// taken it, or a peace agreement may have recalled both expeditions.
export function resolveCampaigns(g, w) {
  for (const m of [...g.politics.marches]) {
    if (m.due > g.turn || !g.politics.marches.includes(m)) continue;
    const { from: a, to: b, size, site } = m;
    const p = pair(g, a, b),
      victor = town(g, a),
      target = town(g, b);
    if (p.pact !== 'war' || !target.owned.includes(site)) {
      returnMarch(g, m);
      dispatch(g, 'recalled', a, b, { size });
      continue;
    }
    const guard = army(g, b),
      { strength, core, allies } = defense(g, w, b, a, site);
    const attack = offense(g, w, a, b, site, size);
    const won = attack > strength;
    const lost = Math.min(size, won ? Math.ceil(strength / 3) : Math.max(1, Math.ceil(size * 0.58)));
    const killed = Math.min(guard.army, won ? Math.ceil(attack / 2) : Math.ceil(size / 3));
    guard.army -= killed;
    m.size -= lost;
    returnMarch(g, m);
    p.score += (p.a === a ? 1 : -1) * (won ? 2 : -1);
    const result = { site, attack, strength, lost, killed, allies };
    if (!won) {
      dispatch(g, 'repelled', a, b, result);
      continue;
    }
    const loot = {
      gold: Math.min(target.stock.gold, core ? 16 : 4),
      ore: Math.min(target.stock.ore, core ? 8 : 2),
    };
    transfer(target, loot, -1);
    transfer(victor, loot);
    if (core) {
      const outcome = incorporate(g, w, a, b, site);
      if (outcome.eliminated) disband(g, b);
      recallDisplaced(g);
      dispatch(g, 'cityTaken', a, b, { ...result, ...loot, ...outcome });
      continue;
    }
    target.owned = target.owned.filter((k) => k !== site);
    victor.owned.push(site);
    if (target.cleared.includes(site)) {
      target.cleared = target.cleared.filter((k) => k !== site);
      victor.cleared.push(site);
    }
    // Outlying improvements are razed. Do not transfer technologies or
    // unsupported building levels to a younger civilization.
    delete target.buildings[site];
    if (!b) delete g.cooldowns[site];
    target.pop = Math.min(target.pop, capacity(target));
    dispatch(g, 'captured', a, b, { ...result, ...loot });
    recallDisplaced(g);
  }
}
