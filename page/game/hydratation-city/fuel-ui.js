// The gauge in the corner and the menus of the pumps, of the empty tank and of the gas
// stations for sale. The rules are in fuel.js.
import { atCounter, dayTicks } from './estate.js';
import {
  daysHeld, few, fuelOf, helpCost, helpFor, isElectric, ownerOf, profit, prices, quote, range, soldSoFar,
  stationDeed, stationOffer, stationWorth, tankOf, usesFuel, usualLitres,
} from './fuel.js';
import { stationById, stations } from './fuel-stations.js';
import { dist } from './world.js';

const { abs, ceil, max, round } = Math;
const lang = () => document.documentElement.lang;
const money = (n) => '$' + n.toLocaleString(lang());
const cents = (n) => '$' + n.toLocaleString(lang(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const number = (n, digits = 1) => n.toLocaleString(lang(), { maximumFractionDigits: digits });
const perDay = (n, t) => money(n) + t('estatePerDay');
export const stationName = (id, t) => t('fuelStation') + ' · ' + t('fuelAt_' + id);

// -------------------------------------------------------------------- The gauge
const segments = 10;
export function fuelGauge(box, t) {
  const [name, amount, bar, rest] = box.children, [now, unit] = amount.children;
  for (let i = 0; i < segments; i++) bar.append(document.createElement('i'));
  let last = '', shown;
  return (w, c) => {
    const visible = !!w.fuel && !!c && usesFuel(c) && !c.wreck && !c.sinking;
    box.hidden = !visible;
    if (!visible) return void (shown = undefined);
    const left = fuelOf(c), { size, electric, hybrid } = tankOf(c);
    // The needle climbs while the tank fills up.
    shown = shown?.id === c.id ? { id: c.id, at: abs(left - shown.at) < 0.012 ? left : shown.at + (left - shown.at) * 0.07 } : { id: c.id, at: left };
    const km = range({ ...c, fuel: shown.at }) / 1000, low = left <= few;
    const key = [c.id, round(shown.at * 1000), low, lang()].join();
    if (key === last) return;
    last = key;
    name.textContent = (electric ? '⚡ ' : '⛽ ') + t(electric ? 'chargeGauge' : hybrid ? 'fuelHybrid' : 'fuelGauge');
    now.textContent = electric ? String(round(shown.at * 100)) : (shown.at * size).toLocaleString(lang(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    unit.textContent = electric ? ' %' : ' L';
    rest.textContent = number(km, km < 10 ? 1 : 0) + ' km';
    const on = shown.at <= 0 ? 0 : max(1, round(shown.at * segments));
    [...bar.children].forEach((o, i) => o.classList.toggle('on', i < on));
    box.classList.toggle('low', low);
    box.classList.toggle('electric', electric);
    box.setAttribute('aria-label', `${t(electric ? 'chargeGauge' : 'fuelGauge')} ${round(left * 100)}%, ${number(km, 0)} km`);
  };
}
// Once for every time a tank gets low
export function lowFuel(say) {
  let warned;
  return (w, c, t) => {
    if (!w.fuel || !usesFuel(c)) return;
    if (fuelOf(c) > few) { if (warned === c.id) warned = undefined; }
    else if (warned !== c.id && fuelOf(c) > 0) {
      warned = c.id;
      say(t(isElectric(c) ? 'chargeLow' : 'fuelLow'));
    }
  };
}

// -------------------------------------------------------- At a pump or a charger
function facts(element, parent = undefined) {
  const list = element('dl', '', parent);
  list.className = 'estate-sums fuel-facts';
  return (label, value) => {
    const box = element('div', '', list);
    element('dt', label, box), element('dd', value, box);
  };
}
const leave = ({ t, button, close, act }, usual) => {
  button(t(usual === 'park' ? 'fuelPark' : 'fuelLeave'), () => (close(), act(usual)), undefined, '0');
  // At the own garage one may also want to get out.
  if (usual === 'park') button(t('fuelLeave'), () => (close(), act('exit')), undefined, '9');
};
export function fuelMenu(ui, c, usual) {
  const { w, p, t, dialog, title, element, option } = ui, q = c && quote(w, p, c);
  if (!q) return;
  dialog(q.electric ? 'charge' : 'refuel');
  if (q.station) title.textContent = stationName(q.station, t);
  const fact = facts(element);
  fact(t(q.electric ? 'fuelBattery' : 'fuelTank'), round(q.left * 100) + '%');
  fact(t('fuelMissing'), number(q.missing) + ' ' + q.unit);
  fact(t('fuelPrice'), cents(q.price) + ' / ' + q.unit);
  fact(t('balance'), money(p.cash));
  if (q.own) element('p', t('fuelOwn'));
  const offer = (key, name, cost) => {
    const row = option(key, '');
    row.className = 'equipment service fuel-offer';
    element('strong', name, row), element('small', '+' + number(cost >= q.full ? q.missing : cost / q.price) + ' ' + q.unit, row), element('span', money(cost), row);
    row.disabled = p.cash < cost;
    return row;
  };
  const first = offer('fuel:full', t(q.electric ? 'chargeFull' : 'fuelFull'), q.full);
  for (const sum of q.electric ? [5, 10, 20] : [10, 20, 50]) if (sum < q.full) offer('fuel:' + sum, money(sum), sum);
  leave(ui, usual);
  (first.disabled ? first.nextElementSibling : first)?.focus({ focusVisible: false, preventScroll: true });
}
export function emptyMenu(ui, c, usual) {
  const { p, t, dialog, element, option } = ui;
  if (!c) return;
  const electric = isElectric(c), cost = helpCost(c);
  dialog(electric ? 'noCharge' : 'noFuel');
  element('p', t(electric ? 'chargeHelpInfo' : 'fuelHelpInfo').replace('#', helpFor(c).amount));
  element('b', t('balance') + ' · ' + money(p.cash));
  const row = option('fuel:help', t('fuelHelp') + ' · ' + money(cost));
  row.disabled = p.cash < cost;
  if (row.disabled) element('small', t('estateShort').replace('#', money(cost - p.cash)), row);
  leave(ui, usual);
}
export const dealText = ({ amount, unit, cost }, t, key) => `${t(key)} · +${number(amount)} ${unit} · −${money(cost)}`;
// The line with the other information of the trip
export function rescueText(w, c, t) {
  const u = w.crews?.find((o) => o.kind === 'fuel' && o.car === c.id && o.phase !== 'leave' && o.phase !== 'parked');
  return t(u && u.phase !== 'drive' ? 'fuelPouring' : 'fuelComing') + (u && u.phase === 'drive' ? ' · ' + round(dist(u, c)) + ' m' : '');
}

// ------------------------------------------------------------------ Car details
export function fuelFacts(c, t) {
  const { size, distance, unit, electric, hybrid } = tankOf(c);
  return [
    [t(electric ? 'fuelBattery' : 'fuelTank'), `${number(fuelOf(c) * size)} / ${size} ${unit}` + (hybrid ? ' · ' + t('fuelHybrid') : '')],
    [t('fuelUse'), `${number(distance)} km/${unit}`],
    [t('fuelRange'), number(range(c) / 1000, 0) + ' km'],
  ];
}

// --------------------------------------------------------- For sale at the office
// A station with its roof and pumps, for the cards
function paint(ctx, w, h, s) {
  const night = s.ring, k = w / 156;
  ctx.fillStyle = night ? '#27405a' : '#a9d3e6', ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = night ? '#e8c46a' : '#fff3c4', ctx.beginPath(), ctx.arc(w * 0.84, h * 0.2, 9 * k, 0, 7), ctx.fill();
  ctx.fillStyle = s.ring ? '#3f5f4f' : '#8fb58a', ctx.beginPath(), ctx.moveTo(0, h * 0.62);
  for (let i = 0; i <= 8; i++) ctx.lineTo((w * i) / 8, h * (0.55 - 0.1 * ((i * 5 + s.id.length) % 3)));
  ctx.lineTo(w, h * 0.7), ctx.lineTo(0, h * 0.7), ctx.fill();
  ctx.fillStyle = '#6b7172', ctx.fillRect(0, h * 0.68, w, h * 0.32);
  ctx.fillStyle = '#ece8dc', ctx.fillRect(w * 0.6, h * 0.42, w * 0.36, h * 0.28), ctx.fillStyle = '#f3d892', ctx.fillRect(w * 0.63, h * 0.5, w * 0.3, h * 0.17);
  ctx.fillStyle = '#f4f2ea';
  for (const x of [0.16, 0.5]) ctx.fillRect(w * x, h * 0.34, w * 0.025, h * 0.46);
  ctx.fillStyle = '#008f7d', ctx.fillRect(w * 0.06, h * 0.26, w * 0.56, h * 0.11), ctx.fillStyle = '#ffffff', ctx.fillRect(w * 0.06, h * 0.345, w * 0.56, h * 0.02);
  for (const x of [0.24, 0.4]) ctx.fillStyle = '#ffffff', ctx.fillRect(w * x, h * 0.55, w * 0.07, h * 0.25), ctx.fillStyle = '#008f7d', ctx.fillRect(w * x, h * 0.55, w * 0.07, h * 0.04), ctx.fillStyle = '#1d2b30', ctx.fillRect(w * (x + 0.015), h * 0.62, w * 0.04, h * 0.05);
}
// `page` is 'stations' for the list or 'station:nova' for one of them.
export function stationPages(ui, page, tabs) {
  const { w, p, t, title, element, button, option, mark } = ui, counter = atCounter(w, p), id = page.split(':')[1];
  const open = (to) => ui.open(to), picture = (s, parent, width, height) => {
    const c = element('canvas', '', parent);
    c.width = width, c.height = height;
    paint(c.getContext('2d'), width, height, s);
  };
  if (!id) {
    title.textContent = t('fuelStations');
    tabs();
    if (p.stations?.length) {
      const fact = facts(element), today = p.stations.reduce((sum, d) => { const o = soldSoFar(w, d, dayTicks); return sum + profit(o.litres) + o.extra; }, 0);
      fact(t('estateTotal'), money(p.stations.reduce((sum, d) => sum + stationWorth(w, d, dayTicks), 0)));
      fact(t('stationToday'), money(today));
      fact(t('stationEarned'), money(p.stations.reduce((sum, d) => sum + (d.earned || 0), 0)));
    }
    const grid = element('div', '');
    grid.className = 'estate-grid';
    const rank = (s) => (stationDeed(p, s.id) ? 0 : ownerOf(w, s.id) === undefined ? 1 : 2);
    for (const s of [...stations].sort((a, b) => rank(a) - rank(b) || a.price - b.price)) {
      const own = stationDeed(p, s.id), row = button('', () => open('station:' + s.id), grid);
      row.className = 'estate-card', row.dataset.station = s.id;
      picture(s, row, 156, 100);
      const info = element('div', '', row);
      element('strong', t('fuelAt_' + s.id), info), element('small', number(usualLitres(s), 0) + ' L' + t('estatePerDay'), info);
      const cost = element('div', '', row);
      element('b', money(own ? stationWorth(w, own, dayTicks) : s.price), cost);
      element('small', own ? t('stationYours') : rank(s) === 2 ? t('stationTaken') : '+' + perDay(profit(usualLitres(s)), t), cost).className = own ? 'estate-in' : '';
    }
    element('p', t('stationInfo'));
    if (!counter) element('p', t('estateOfficeOnly'));
    return;
  }
  const s = stationById(id), deed = stationDeed(p, id), taken = !deed && ownerOf(w, id) !== undefined;
  ui.backTo(() => open('stations'));
  title.textContent = stationName(id, t);
  const sheet = element('div', '');
  sheet.className = 'estate-sheet';
  const frame = element('div', '', sheet);
  frame.className = 'estate-photo', picture(s, frame, 640, 410);
  const list = element('dl', '', sheet), fact = (label, value) => (element('dt', t(label), list), element('dd', value, list));
  fact('stationSales', number(usualLitres(s), 0) + ' L' + t('estatePerDay'));
  fact('stationIncome', perDay(profit(usualLitres(s)), t));
  if (deed) {
    const now = soldSoFar(w, deed, dayTicks), offer = stationOffer(w, deed, dayTicks);
    fact('stationToday', number(now.litres, 0) + ' L · ' + money(profit(now.litres) + now.extra));
    if (deed.last) fact('stationLast', number(deed.last.litres, 0) + ' L · ' + money(deed.last.gain));
    fact('stationNext', max(1, ceil(((deed.next - w.tick) * 60) / dayTicks)) + ' min');
    if (deed.earned) fact('stationEarned', money(deed.earned));
    fact('estatePaid', money(deed.paid));
    fact('estateSince', String(daysHeld(w, deed, dayTicks)));
    fact('estateWorth', money(stationWorth(w, deed, dayTicks)));
    fact(offer < deed.paid ? 'estateLoss' : 'estateGain', money(abs(offer - deed.paid)));
  } else fact('estatePrice', money(s.price));
  fact('stationPump', `${cents(prices.petrol)} / L · ${cents(prices.station)} / kWh`);
  const orders = element('div', '');
  orders.className = 'estate-orders';
  if (counter && !deed && !taken) {
    const row = option('st:buy:' + id, t('stationBuy') + ' · ' + money(s.price), orders);
    row.disabled = p.cash < s.price;
    if (row.disabled) element('small', t('estateShort').replace('#', money(s.price - p.cash)), row);
  }
  button(t('estateGps'), () => mark(s.arrival), orders);
  if (counter && deed) {
    const label = t('stationSell') + ' · ' + money(stationOffer(w, deed, dayTicks));
    button(label, () => {
      ui.dialog('agency'), ui.backTo(() => open(page));
      title.textContent = stationName(id, t);
      element('p', t('stationSellInfo').replace('#', 5)), option('st:sell:' + id, label);
    }, orders);
  }
  element('p', t(taken ? 'stationTaken' : 'stationInfo'));
  if (!counter) element('p', t('estateOfficeOnly'));
}
