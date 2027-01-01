// The rules of the bank: the building, prices, news, the account, buying, selling,
// dividends, and that an arrest never takes what is invested.
import assert from 'node:assert/strict';
const page = '../../../page/game/hydratation-city/';
const { world, join, step, command, action, pose, restoreCrowd } = await import(page + 'core.js');
const I = await import(page + 'invest.js');
const { dayTicks: day, worth } = await import(page + 'estate.js');
const { bankOffice, bankCounter, bankShop, height, solid, route, agency } = await import(page + 'world.js');
const { strings } = await import(page + 'strings.js');
const { present, payBill, sentence } = await import(page + 'billing.js');

function setup(cash = 100000) {
  const w = world(), p = join(w, 'local', 'Sol');
  Object.assign(w, { cars: [], people: [], hour: 12, hourPaused: true });
  delete w.market;
  p.cash = cash;
  Object.assign(p, pose(bankOffice.x, -26.8, -Math.PI / 2));
  return { w, p };
}
function later(w, ticks) {
  const until = w.tick + Math.round(ticks);
  w.tick = until - 40;
  while (w.tick < until + 32) step(w, {});
}
{ // The bank: level ground, a way in from the avenue and a counter, across from the office
  for (const x of [-8, 0, 8]) for (const z of [-21, -27, -32]) assert.equal(height(bankOffice.x + x, z), 0);
  for (let z = -14; z > bankCounter.z + 1; z -= 0.5) assert(!solid(bankOffice.x, z, 0.35), `way in ${z}`);
  assert(solid(bankOffice.x, bankCounter.z, 0.35) && solid(bankOffice.x + 6, bankShop.z + 6, 0.35) && solid(bankOffice.x, bankShop.z - 6, 0.35));
  assert(Math.abs(bankOffice.x - agency.x) < 1);
  const way = route({ x: -400, z: 0, y: 0, floor: 'G' }, bankOffice, false);
  assert.equal(way.at(-1), bankOffice);
  const { w, p } = setup();
  assert.equal(action(w, p), 'bankOffice');
  assert.equal(command(w, p, 'use'), 'bankOffice');
  w.hour = 21;
  assert.notEqual(action(w, p), 'bankOffice');
  assert.equal(command(w, p, 'iv:open'), 'busy');
}
{ // Prices only depend on the tick, stay positive and near their trend, and the bond never moves.
  assert.equal(new Set(I.assets.map((o) => o.id)).size, I.assets.length);
  for (const o of I.assets) {
    assert(I.assetKinds.includes(o.kind));
    let low = Infinity, high = 0;
    for (let t = 0; t < 40 * day; t += 9000) {
      const share = I.price(o.id, t) / (o.base * Math.exp((o.growth * t) / day));
      low = Math.min(low, share), high = Math.max(high, share);
    }
    assert(low > 0.6 && high < 1.6, `${o.id} ${low} ${high}`);
    const now = I.price(o.id, 123456);
    I.price(o.id, 9999999);
    assert.equal(I.price(o.id, 123456), now);
    const past = I.history(o.id, 123456, 6, 50);
    assert(past.length === 50 && past.at(-1).price === now && past.every((a) => a.price > 0));
  }
  assert.equal(I.price('CITY', 77 * day), 100);
  // Over a long time the stocks grow.
  for (const id of ['AURA', 'NORI', 'GOLD']) assert(I.price(id, 200 * day) > I.price(id, 0) * 1.5, id);
}
{ // News come out in order, never early, and every text exists in three languages.
  const list = I.news(5 * day, 9);
  assert.equal(list.length, 9);
  assert(list.every((o, i) => o.tick <= 5 * day && (!i || o.tick <= list[i - 1].tick)));
  for (const kind of ['stock', 'fund', 'metal']) for (const way of ['up', 'down']) for (let i = 0; i < I.newsLines; i++) {
    const line = strings[`news_${kind}_${way}${i}`];
    assert(line?.length === 3 && line.every((s) => s.includes('#')), `${kind} ${way} ${i}`);
  }
  for (const [key, line] of Object.entries(strings)) if (/^(invest|news_|worth|app[A-Z]|bankO|bankC|tablet)/.test(key)) assert(line.length === 3 && line.every(Boolean), key);
}
{ // The account, then orders from anywhere and at any hour
  const { w, p } = setup();
  assert.equal(command(w, p, 'iv:buy:GOLD:1'), 'busy');
  assert.equal(command(w, p, 'iv:open'), 'investOpened');
  assert.equal(command(w, p, 'iv:open'), 'busy');
  Object.assign(p, pose(0, -8, 0)), w.hour = 2;
  const cost = I.buyCost('GOLD', 10, w.tick);
  assert.equal(command(w, p, 'iv:buy:GOLD:10'), 'investBought');
  assert.equal(p.cash, 100000 - cost);
  for (const bad of ['iv:buy:GOLD:0', 'iv:buy:GOLD:-5', 'iv:buy:GOLD:1.5', 'iv:buy:GOLD:x', 'iv:buy:NONE:1', 'iv:sell:GOLD:11', 'iv:sell:AURA:1', 'iv:sell:__proto__:1', 'iv:buy:constructor:1', 'iv:x:GOLD:1', 'iv:buy:GOLD'])
    assert.equal(command(w, p, bad), 'busy', bad);
  assert.equal(p.cash, 100000 - cost);
  assert.equal(command(w, p, 'iv:buy:GOLD:100000'), 'poor');
  const most = I.affordable(p, 'AURA', w.tick);
  assert(I.buyCost('AURA', most, w.tick) <= p.cash && I.buyCost('AURA', most + 1, w.tick) > p.cash);
  // Selling part of it keeps the average price, and buying and selling at once only costs.
  const sum = I.saleSum('GOLD', 4, w.tick);
  assert.equal(command(w, p, 'iv:sell:GOLD:4'), 'investSold');
  assert.equal(p.cash, 100000 - cost + sum);
  assert(Math.abs(p.invest.own.GOLD.paid - cost * 0.6) <= 1 && p.investDeal.gain < 0);
  assert.equal(command(w, p, 'iv:sell:GOLD:6'), 'investSold');
  assert.deepEqual(p.invest.own, {});
  assert(p.cash < 100000 && p.cash > 98900);
  assert(Number.isInteger(p.cash));
}
{ // Dividends: every quarter of a day, only for the time one held it, and nothing while away
  const { w, p } = setup();
  command(w, p, 'iv:open');
  command(w, p, 'iv:buy:CITY:500');
  const cash = p.cash;
  let got = 0;
  for (let i = 0; i < I.payTicks + 60 && !p.investNote; i += 30) {
    w.tick = Math.floor(w.tick / 30) * 30 + 43;
    I.updateInvest(w);
  }
  got = p.cash - cash;
  // 1.2% of $50,000 per day
  assert(Math.abs(got - 150) <= 2, got);
  assert.equal(p.invest.earned, got);
  assert(Math.abs(p.invest.own.CITY.got - got) < 1.5);
  // Bought right before the payment: next to nothing
  command(w, p, 'iv:buy:LAGN:200');
  const before = p.cash;
  w.tick = p.invest.next - 30, later(w, 60);
  assert(p.cash - before < 10, p.cash - before);
  p.online = false;
  const due = p.invest.due, away = p.cash;
  w.tick = Math.floor(w.tick / 30) * 30 + 43 + 30 * 1000;
  I.updateInvest(w);
  assert(p.invest.due === due && p.cash === away);
}
{ // An arrest takes the balance, even into debt, and never what is invested.
  const { w, p } = setup(20000);
  command(w, p, 'iv:open');
  command(w, p, 'iv:buy:CITY:190');
  const own = structuredClone(p.invest.own);
  for (let i = 0; i < 3; i++) sentence(p, 'officers');
  present(w, p, 'station', 150);
  assert.equal(payBill(p), 'billOwed');
  assert(p.cash < 0);
  assert.deepEqual(p.invest.own, own);
  assert.equal(I.portfolio(p, w.tick).worth, 19000);
  assert.equal(command(w, p, 'iv:buy:CITY:1'), 'poor');
  assert.equal(command(w, p, 'iv:sell:CITY:190'), 'investSold');
  // No orders in a hospital bed
  p.hospitalUntil = w.tick + 99;
  const rest = p.cash;
  assert.notEqual(command(w, p, 'iv:buy:CITY:1'), 'investBought');
  assert.equal(p.cash, rest);
}
{ // A saved game keeps it, and an older one has no account.
  const { w, p } = setup();
  command(w, p, 'iv:open'), command(w, p, 'iv:buy:NOVA:30');
  const saved = JSON.parse(JSON.stringify(w));
  restoreCrowd(saved);
  assert.deepEqual(saved.players.local.invest, JSON.parse(JSON.stringify(p.invest)));
  assert.deepEqual(I.portfolio(setup().p, 0), { list: [], worth: 0, paid: 0, gain: 0, income: 0, earned: 0 });
}
console.log('PASS bank, prices, news, account, orders, dividends, arrest and saves');
