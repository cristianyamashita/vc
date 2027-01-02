// What somebody owes the city: every crime and everything they break goes on
// their account (`p.charges`), and the hospital or the police station presents it
// all as one bill (`p.bill`) on the way out. Paying it may leave a debt. No DOM
// here, the room server runs it too.
import { propOf } from './upkeep.js';

export const hospitalFee = 1000,
  stationFee = 150,
  bail = { people: 1500, officers: 3000, robbery: 300, assault: 200, theft: 500, trespass: 400 },
  policeCar = 5000,
  // No bill leaves anybody owing more than this. The rest is forgiven.
  debtLimit = 10000,
  // The lawyer: for the consultation, and the share of what the charges add up to
  consultation = 300,
  lawyerShare = 0.3;
// In the order of the bill.
export const billOrder = ['hospital', 'station', 'people', 'officers', 'robbery', 'assault', 'theft', 'trespass', 'policeCars', 'cars', 'dents', 'city', 'red', 'speeding', 'crash'];

// What the maintenance crew charges for one piece. Signs are the rest.
const repairs = {
  tree: 300, signal: 1200, crossing: 700, direction: 2500, exit: 2500, destination: 250,
  avenue: 500, quay: 500, lamp: 500, parkLamp: 400, highway: 600,
  bollard: 80, marker: 80, rail: 120, timber: 120, bridge: 150, riverfront: 150,
};
export const mendCost = (o) => repairs[o?.kind] ?? 150;

// `id` counts a thing once, however many times it is hit.
export function charge(p, kind, sum, id) {
  const entry = ((p.charges ??= {})[kind] ??= { n: 0, sum: 0 });
  entry.sum = Math.round((entry.sum + sum) * 10) / 10;
  if (id !== undefined) {
    if (entry.ids?.includes(id)) return;
    entry.ids = [...(entry.ids ?? []), id].slice(-12);
  }
  entry.n++;
}
export const sentence = (p, crime) => charge(p, crime, bail[crime]);

// Runs `act`, a move or a shot of this player, and charges whatever it damaged.
// Their own vehicles are their own business.
export function holdToAccount(w, p, { things, driven, value }, act) {
  const before = things.filter((o) => o !== driven && o.owner !== p.id).map((o) => [o, o.damage || 0]);
  const broken = new Set(Object.keys(w.broken ?? {})), wrecked = driven?.wreck;
  act();
  for (const [o, was] of before) {
    const now = o.damage || 0, share = Math.min(1, now) - was;
    if (share <= 0) continue;
    const price = o.police ? policeCar : value(o);
    if (now < 1) charge(p, 'dents', price * share, o.id);
    else charge(p, o.police ? 'policeCars' : 'cars', price * share);
  }
  // Somebody else's car, wrecked at the wheel.
  if (driven?.wreck && !wrecked && !driven.wreck.dropped && driven.owner !== p.id) charge(p, 'cars', value(driven));
  for (const id in w.broken) if (!broken.has(id)) charge(p, 'city', mendCost(propOf(id)));
}
export function chargeDeaths(w, people) {
  for (const n of people) {
    if (!n.fall?.fatal || n.fall.tick !== w.tick) continue;
    const by = w.players[n.fall.by];
    if (by && by !== n) sentence(by, n.officer ? 'officers' : 'people');
  }
}

// What is on the account of a player, in the order of the bill
const listed = (p) => billOrder.filter((kind) => p.charges?.[kind]).map((kind) => {
  const { n, sum } = p.charges[kind];
  return { kind, n, sum: Math.round(sum) };
});
// What the lawyer finds there and asks for to make it go away
export function defence(p) {
  const items = listed(p).filter(({ sum }) => sum), total = items.reduce((all, { sum }) => all + sum, 0);
  return { items, total, fee: total && consultation + Math.round(total * lawyerShare) };
}
// Paid in advance and never on credit. Nobody is received with the police at the door.
export function acquit(w, p) {
  const { total, fee } = defence(p);
  if (!total) return 'lawyerClean';
  if (p.pursuit || p.wanted > 0) return 'lawyerChased';
  if (p.cash < fee) return 'poor';
  p.cash -= fee;
  delete p.charges;
  p.acquittal = { at: w.tick, total, fee };
  return 'acquitted';
}

// One bill at a time: whatever was still unpaid goes on the new one.
export function present(w, p, place, fee) {
  for (const { kind, n, sum } of p.bill?.items ?? []) {
    charge(p, kind, sum);
    p.charges[kind].n += n - 1;
  }
  delete p.bill;
  if (!fee && !p.charges) return;
  charge(p, place, fee);
  const items = listed(p).filter(({ kind, sum }) => sum || kind === place);
  delete p.charges;
  p.bill = { at: w.tick, place, items, total: items.reduce((total, { sum }) => total + sum, 0) };
}
// What a bill does to a balance: all the money there is, and then a debt up to the limit.
export function settlement(cash, total) {
  const left = Math.max(cash - total, -debtLimit);
  return { left, forgiven: left - (cash - total) };
}
export function payBill(p) {
  if (!p.bill) return '';
  p.cash = settlement(p.cash, p.bill.total).left;
  delete p.bill;
  return p.cash < 0 ? 'billOwed' : 'billPaid';
}
