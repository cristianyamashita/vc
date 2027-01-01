// The market of the bank: what there is to invest in, what each thing costs at any moment,
// what the city reads about it in the news, and what a player holds (`p.invest`). Money that
// is invested is not cash: no bill, fine or bail ever takes it. No Three.js and no DOM here,
// the room server runs it too.
//
// A price only depends on the asset and the tick, so nothing of the market is saved, the
// past can be drawn at any time and a whole room sees the same prices. It follows the time
// that is played (`w.tick`), like the real estate office, and never the clock of the city.
import { dayTicks } from './estate.js';
import { bankShop, dealerOpen } from './world.js';

const { abs, ceil, exp, floor, imul, max, min, round, sign } = Math;
// `growth` is the trend per day, `swing` how far the price strays from it, `pays` the share
// of the value that comes in as dividends per day. Names without a `label` are brands of the
// city and the same in every language.
export const assets = [
  { id: 'AURA', kind: 'stock', name: 'Aura Auto', base: 120, growth: 0.008, swing: 0.08, pays: 0.008 },
  { id: 'HYDR', kind: 'stock', name: 'Hydratation Group', base: 48, growth: 0.005, swing: 0.05, pays: 0.015 },
  { id: 'NOVA', kind: 'stock', name: 'Nova Cargo', base: 32, growth: 0.004, swing: 0.055, pays: 0.02 },
  { id: 'SOLE', kind: 'stock', name: 'Sol Energy', base: 64, growth: 0.006, swing: 0.065, pays: 0.016 },
  { id: 'NORI', kind: 'stock', name: 'Nori Tech', base: 210, growth: 0.014, swing: 0.13, pays: 0 },
  { id: 'CNTR', kind: 'fund', name: 'Central Towers', base: 140, growth: 0.003, swing: 0.025, pays: 0.022 },
  { id: 'LAGN', kind: 'fund', name: 'Laguna Homes', base: 100, growth: 0.003, swing: 0.03, pays: 0.026 },
  { id: 'GOLD', kind: 'metal', label: 'investGold', base: 250, growth: 0.006, swing: 0.03, pays: 0 },
  { id: 'SILV', kind: 'metal', label: 'investSilver', base: 30, growth: 0.004, swing: 0.06, pays: 0 },
  { id: 'CITY', kind: 'bond', label: 'investCity', base: 100, growth: 0, swing: 0, pays: 0.012 },
];
export const assetKinds = ['stock', 'fund', 'metal', 'bond'];
const byId = new Map(assets.map((o) => [o.id, o]));
export const asset = (id) => byId.get(id);
export const brokerage = 0.01; // of a sale
export const quoteTicks = 300; // a new price every 10 seconds
export const payTicks = dayTicks / 4; // the dividends come in every 15 minutes
const mostUnits = 1e6, oldest = 400;

// ------------------------------------------------------------------------ Prices
const dice = (text) => {
  let n = 2166136261;
  for (let i = 0; i < text.length; i++) n = imul(n ^ text.charCodeAt(i), 16777619);
  n = imul(n ^ (n >>> 15), 2654435761);
  n = imul(n ^ (n >>> 13), 3266489909);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
// A smooth line through one random value, from -1 to 1, at every `days`
function wave(id, days, day) {
  const at = day / days, i = floor(at), u = at - i, from = dice(`${id}:${days}:${i}`), to = dice(`${id}:${days}:${i + 1}`);
  return 2 * (from + (to - from) * u * u * (3 - 2 * u)) - 1;
}

// One piece of news in every third of a day. Most of its effect is there when it comes out,
// the rest within five minutes, and then the price slowly forgets it.
const newsDays = 1 / 3, rise = 1 / 12, memory = 0.6, remembered = 12;
const listed = assets.filter((o) => o.swing);
export const newsLines = 4; // for each kind and direction, see invest-strings.js
const papers = new Map();
function paper(i) {
  if (!papers.has(i)) {
    // Steps of four or five: never the same one twice in a row
    const many = listed.length, who = i * 5 - floor(dice(`news:${floor(i / 2)}:who`) * 2);
    const o = listed[((who % many) + many) % many], up = dice(`news:${i}:up`) < 0.55;
    if (papers.size > 400) papers.clear();
    papers.set(i, {
      id: o.id, up, line: floor(dice(`news:${i}:line`) * newsLines), day: (i + 0.8 * dice(`news:${i}:when`)) * newsDays,
      size: (up ? 1 : -1) * o.swing * (0.7 + 0.8 * dice(`news:${i}:size`)),
    });
  }
  return papers.get(i);
}
function told(id, day) {
  let sum = 0;
  for (let i = floor(day / newsDays), last = i - remembered; i > last; i--) {
    const o = paper(i), age = day - o.day;
    if (o.id !== id || age < 0) continue;
    sum += o.size * (age < rise ? 0.6 + (0.4 * age) / rise : exp((rise - age) / memory));
  }
  return sum;
}
// The latest first. `tick` is when it came out.
export function news(tick, count = 8) {
  const list = [], day = tick / dayTicks;
  for (let i = floor(day / newsDays); list.length < count; i--) if (paper(i).day <= day) list.push({ ...paper(i), tick: round(paper(i).day * dayTicks) });
  return list;
}

const quoted = (tick) => floor(tick / quoteTicks) * quoteTicks;
function value(o, tick) {
  const day = tick / dayTicks, trend = o.growth * min(day, oldest);
  if (!o.swing) return o.base * exp(trend);
  const stray = 0.85 * wave(o.id, 2.6, day) + 0.45 * wave(o.id, 0.7, day) + 0.2 * wave(o.id, 0.17, day) + 0.08 * wave(o.id, 0.03, day);
  return round(100 * o.base * exp(trend + o.swing * stray + told(o.id, day))) / 100;
}
let now = { tick: NaN, prices: new Map() };
// What one unit costs, in cents
export function price(id, tick) {
  const at = quoted(tick);
  if (at !== now.tick) now = { tick: at, prices: new Map() };
  if (!now.prices.has(id)) now.prices.set(id, value(byId.get(id), at));
  return now.prices.get(id);
}
// `count` prices from `days` ago until now
export function history(id, tick, days, count) {
  const end = quoted(tick), from = end - days * dayTicks;
  return Array.from({ length: count }, (_, i) => {
    const at = from + ((end - from) * i) / (count - 1);
    return { tick: at, price: i === count - 1 ? price(id, tick) : value(byId.get(id), quoted(at)) };
  });
}
// How far the price moved since a piece of news came out
export const since = (o, tick) => price(o.id, tick) / value(byId.get(o.id), quoted(o.tick)) - 1;
// The change in the last day, as a share
export const change = (id, tick) => price(id, tick) / value(byId.get(id), quoted(tick) - dayTicks) - 1;

// ------------------------------------------------------------------- What one holds
// The cash of the game has no cents: a purchase is rounded up and a sale down.
export const buyCost = (id, n, tick) => ceil(n * price(id, tick) - 1e-6);
export const saleSum = (id, n, tick) => floor(n * price(id, tick) * (1 - brokerage) + 1e-6);
export const held = (p, id) => p.invest?.own[id]?.n ?? 0;
export const affordable = (p, id, tick) => {
  let n = min(mostUnits - held(p, id), floor(max(0, p.cash) / price(id, tick)));
  while (n > 0 && buyCost(id, n, tick) > p.cash) n--;
  return max(0, n);
};
export const perDay = (id, n, tick) => n * price(id, tick) * byId.get(id).pays;
export function portfolio(p, tick) {
  const list = assets.filter((o) => held(p, o.id)).map((o) => {
    const { n, paid, got = 0 } = p.invest.own[o.id], worth = floor(n * price(o.id, tick));
    return { ...o, n, paid, got, worth, gain: worth - paid, income: perDay(o.id, n, tick) };
  });
  const sum = (of) => list.reduce((total, o) => total + of(o), 0);
  return { list, worth: sum((o) => o.worth), paid: sum((o) => o.paid), gain: sum((o) => o.gain), income: sum((o) => o.income), earned: p.invest?.earned ?? 0 };
}

// ------------------------------------------------------------------------ Orders
export const inBank = (p) =>
  p.floor === 'G' && !(p.y > 4.7) && abs(p.x - bankShop.x) < bankShop.w / 2 && abs(p.z - bankShop.z) < bankShop.d / 2;
export const atTeller = (w, p) => inBank(p) && dealerOpen(w.hour);
// `iv:open` at the counter, then from anywhere, day and night: `iv:buy:GOLD:10` and
// `iv:sell:GOLD:10`
export function investCommand(w, p, key) {
  const [, order, id, count] = key.split(':');
  if (order === 'open') {
    if (p.invest || !atTeller(w, p)) return 'busy';
    p.invest = { next: w.tick + payTicks, due: 0, earned: 0, own: {} };
    return 'investOpened';
  }
  const n = Number(count), { invest } = p;
  if (!invest || !byId.has(id) || !Number.isInteger(n) || n < 1) return 'busy';
  const own = Object.hasOwn(invest.own, id) ? invest.own[id] : undefined;
  if (order === 'buy') {
    if ((own?.n ?? 0) + n > mostUnits) return 'busy';
    const sum = buyCost(id, n, w.tick);
    if (p.cash < sum) return 'poor';
    p.cash -= sum;
    invest.own[id] = { ...own, n: (own?.n ?? 0) + n, paid: (own?.paid ?? 0) + sum };
    p.investDeal = { id, n, sum };
    return 'investBought';
  }
  if (order !== 'sell' || !own || own.n < n) return 'busy';
  const sum = saleSum(id, n, w.tick), part = round((own.paid * n) / own.n);
  p.cash += sum;
  p.investDeal = { id, n, sum, gain: sum - part };
  own.n -= n, own.paid -= part;
  if (!own.n) delete invest.own[id];
  return 'investSold';
}
// The dividends add up second by second while somebody plays, so buying just before they
// are paid brings nothing.
export function updateInvest(w) {
  if (w.tick % 30 !== 13) return;
  for (const p of Object.values(w.players)) {
    const { invest } = p;
    if (!p.online || !invest) continue;
    for (const [id, own] of Object.entries(invest.own)) {
      const sum = (perDay(id, own.n, w.tick) * 30) / dayTicks;
      if (!sum) continue;
      invest.due += sum;
      own.got = (own.got ?? 0) + sum;
    }
    if (w.tick < invest.next) continue;
    invest.next = w.tick + payTicks;
    const sum = floor(invest.due);
    if (!sum) continue;
    invest.due -= sum;
    invest.earned += sum;
    p.cash += sum;
    p.investNote = { at: w.tick, sum };
  }
}
export const trendOf = (share) => (abs(share) < 0.00005 ? 0 : sign(share));
