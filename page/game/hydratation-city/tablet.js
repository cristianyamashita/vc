// The tablet of the player: a home screen with apps, and the investments with the prices,
// the orders and the news. The counter of the bank shows the investments without the
// frame of the tablet. The rules are in invest.js and the homes in estate-ui.js.
import {
  affordable, asset, assetKinds, assets, atTeller, brokerage, buyCost, change, held, history, news, perDay, portfolio, price, saleSum, since, trendOf,
} from './invest.js';
import { dayTicks, income, tenanted, worth } from './estate.js';
import { profit, stationWorth, usualLitres } from './fuel.js';
import { stationById } from './fuel-stations.js';
import { bankOffice } from './world.js';

const { abs, ceil, floor, max, min, round } = Math;
const locale = () => document.documentElement.lang;
const cash = (n) => (n < 0 ? '−$' : '$') + abs(floor(abs(n)) * Math.sign(n)).toLocaleString(locale());
const cents = (n) => '$' + n.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = (share) => abs(share * 100).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
const arrow = (share) => ['▼', '•', '▲'][trendOf(share) + 1];
const tone = (share) => ['down', 'even', 'up'][trendOf(share) + 1];
const minutes = (ticks) => max(1, ceil((ticks * 60) / dayTicks)) + ' min';
export const assetName = (o, t) => (o.label ? t(o.label) : o.name);
export const investNotice = ({ sum }, t) => t('investPaid') + ' · +' + cash(sum);
export const dealText = (key, { id, n, sum }, t) => `${t(key)} · ${n.toLocaleString(locale())} ${assetName(asset(id), t)} · ${cash(sum)}`;
const headline = (o, t) => t(`news_${asset(o.id).kind}_${o.up ? 'up' : 'down'}${o.line}`).replace('#', assetName(asset(o.id), t));

const colors = { stock: '#008f7d', fund: '#3c6fb0', metal: '#a8761a', bond: '#6b5a9c' };
const icons = {
  invest: '<path d="M4 20h16M6 16v-4m4 4V8m4 8v-6m4 6V5"/>',
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/>',
  homes: '<path d="m4 11 8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
  worth: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm0 0 11-3v3M15 13h5"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14m6-12v14"/>',
  missions: '<path d="M6 21V4c4-3 8 3 13 0v9c-5 3-9-3-13 0"/>',
  explore: '<path d="M4 20V9h6v11m0 0V4h10v16M3 20h18M13 8h1m3 0h1m-5 4h1m3 0h1m-5 4h1m3 0h1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 .9-1 1.7M12 16.5v.1"/>',
};
const svg = (path) => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

// Which hours the chart shows: a day of the market is an hour of play.
const spans = [0.5, 2, 6];
let span = spans[1];
// How many units each asset is set to
const amounts = {};

// `page` is 'home', 'wallet', 'market', 'news', 'worth' or the id of an asset. Without
// `ui.framed` this is the counter of the bank.
export function tabletMenu(ui, page = 'home') {
  const { w, p, t, title, element, button, option, modal, framed } = ui;
  const tick = w.tick, teller = atTeller(w, p), account = !!p.invest;
  const open = (to) => (ui.open(to), (modal.scrollTop = 0));
  ui.dialog(framed ? 'tablet' : 'bankOffice');
  ui.shown(page);
  const box = (name, parent, tag = 'div') => Object.assign(element(tag, '', parent), { className: name });
  const tag = (share, parent, suffix = '') => Object.assign(element('span', `${arrow(share)} ${percent(share)}${suffix}`, parent), { className: 'tone ' + tone(share) });
  const badge = (o, parent) => {
    const b = Object.assign(element('i', o.id, parent), { className: 'ticker' });
    b.style.background = colors[o.kind];
  };
  const sums = (entries, parent) => {
    const list = box('estate-sums', parent, 'dl');
    for (const [label, value, share] of entries) {
      const cell = element('div', '', list);
      element('dt', t(label), cell);
      const dd = element('dd', value, cell);
      if (share !== undefined) dd.append(' '), tag(share, dd);
    }
  };
  if (framed && page === 'home') return home();
  ui.backTo(asset(page) ? () => open('market') : framed ? () => open('home') : undefined);
  if (asset(page)) return detail(asset(page));
  if (page === 'worth') return money();
  title.textContent = t(framed ? (page === 'news' ? 'appNews' : 'appInvest') : 'bankOffice');
  const caption = box('stock');
  element('span', t('balance') + ' · ' + cash(p.cash), caption);
  const tabs = box('estate-tabs', caption);
  for (const [to, label] of [['wallet', 'investWallet'], ['market', 'investMarket'], ['news', 'appNews']])
    button(t(label), () => open(to), tabs).setAttribute('aria-pressed', String(page === to));
  if (!account) invitation();
  ({ wallet, market, news: papers })[page]?.();

  function home() {
    const own = portfolio(p, tick), day = own.list.reduce((sum, o) => sum + o.worth - o.worth / (1 + change(o.id, tick)), 0);
    const top = box('tablet-hello');
    const clock = element('div', '', top);
    element('strong', ui.time, clock);
    element('small', t('balance') + ' · ' + cash(p.cash), clock);
    const sum = element('div', '', top);
    element('small', t('investWorth'), sum);
    element('strong', cash(own.worth), sum);
    if (own.list.length) tag(own.worth ? day / max(1, own.worth - day) : 0, sum, ' · ' + t('investDay').toLowerCase());
    const grid = box('tablet-apps');
    const app = (key, label, run) => {
      const b = button('', run, grid);
      b.className = 'tablet-app', b.dataset.app = key;
      b.insertAdjacentHTML('beforeend', svg(icons[key]));
      element('span', t(label), b);
    };
    app('invest', 'appInvest', () => open(own.list.length || !account ? 'wallet' : 'market'));
    app('homes', 'appHomes', ui.homes);
    app('news', 'appNews', () => open('news'));
    app('worth', 'appWorth', () => open('worth'));
    app('map', 'map', ui.map);
    app('missions', 'missions', ui.missions);
    app('explore', 'explore', ui.explore);
    app('help', 'help', ui.help);
    const latest = box('tablet-news');
    for (const o of news(tick, 2)) paper(o, latest);
  }
  function invitation() {
    const card = box('invest-invite');
    element('p', t(teller ? 'investWelcome' : 'investNoAccount'), card);
    if (teller) option('iv:open', t('investOpen'), card);
    else button(t('investGps'), () => ui.mark(bankOffice), card);
  }
  function row(o, parent, note) {
    const b = button('', () => open(o.id), parent);
    b.className = 'invest-row', b.dataset.asset = o.id;
    badge(o, b);
    const name = element('div', '', b);
    element('strong', assetName(o, t), name);
    element('small', note, name);
    spark(o, b);
    const cost = element('div', '', b);
    element('b', o.worth === undefined ? cents(price(o.id, tick)) : cash(o.worth), cost);
    tag(change(o.id, tick), cost);
  }
  function market() {
    const list = box('invest-list');
    for (const kind of assetKinds)
      for (const o of assets.filter((a) => a.kind === kind)) row(o, list, t('invest_' + kind) + (o.pays ? ' · ' + percent(o.pays) + t('estatePerDay') : ''));
  }
  function wallet() {
    const own = portfolio(p, tick);
    if (!own.list.length) return account && element('p', t('investEmpty'));
    sums([
      ['investWorth', cash(own.worth)],
      [own.gain < 0 ? 'investLoss' : 'investGain', cash(abs(own.gain)), own.gain / own.paid],
      ['investIncome', cash(round(own.income)) + t('estatePerDay')],
      ['investEarned', cash(own.earned)],
      ['investNext', minutes(p.invest.next - tick)],
    ]);
    const list = box('invest-list');
    for (const o of own.list) row(o, list, o.n.toLocaleString(locale()) + ' × ' + cents(price(o.id, tick)));
    element('p', t('investSafe')).className = 'invest-safe';
  }
  function paper(o, parent) {
    const b = button('', () => open(o.id), parent);
    b.className = 'invest-paper';
    badge(asset(o.id), b);
    const text = element('div', '', b);
    element('strong', headline(o, t), text);
    element('small', t('investAgo').replace('#', max(1, round(((tick - o.tick) * 60) / dayTicks))), text);
    tag(since(o, tick), b, ' · ' + t('investSince'));
  }
  function papers() {
    const list = box('invest-papers');
    for (const o of news(tick, 9)) paper(o, list);
  }
  function money() {
    title.textContent = t('appWorth');
    const own = portfolio(p, tick), deeds = p.deeds ?? [], homes = deeds.reduce((sum, d) => sum + worth(w, d), 0);
    const rent = deeds.reduce((sum, d) => sum + (tenanted(d) ? income(d) : 0), 0), held = p.stations ?? [], pumps = held.reduce((sum, d) => sum + stationWorth(w, d, dayTicks), 0), sales = held.reduce((sum, d) => sum + profit(usualLitres(stationById(d.id))), 0), total = p.cash + own.worth + homes + pumps;
    const big = box('worth-total');
    element('small', t('worthTotal'), big);
    element('strong', cash(total), big);
    const list = box('worth-list'), most = max(1, p.cash, own.worth, homes, pumps);
    for (const [label, value, run] of [['worthCash', p.cash], ['worthInvest', own.worth, () => open('wallet')], ['worthHomes', homes, ui.homes], ...(pumps ? [['worthStations', pumps, ui.stations]] : [])]) {
      const line = run ? button('', run, list) : element('div', '', list);
      line.className = 'worth-row';
      element('span', t(label), line);
      const bar = box('worth-bar', line);
      element('i', '', bar).style.width = (100 * max(0, value)) / most + '%';
      element('b', cash(value), line);
    }
    sums([['worthDaily', cash(round(own.income + rent + sales))], ['investIncome', cash(round(own.income))], ['worthRent', cash(rent)], ...(sales ? [['stationsIncome', cash(sales)]] : [])]);
    element('p', t('worthRisk')).className = 'invest-safe';
  }

  // ------------------------------------------------------------------ One asset
  function detail(o) {
    title.textContent = assetName(o, t) + ' · ' + o.id;
    const sheet = box('invest-sheet'), left = element('div', '', sheet), right = element('div', '', sheet);
    const head = box('invest-price', left);
    element('strong', cents(price(o.id, tick)), head);
    tag(change(o.id, tick), head, ' · ' + t('investDay').toLowerCase());
    const frame = box('invest-chart', left), ranges = box('estate-tabs', left);
    const label = (days) => t('investHours').replace('#', days.toLocaleString(locale()));
    const show = (days) => {
      span = days;
      for (const b of ranges.children) b.setAttribute('aria-pressed', String(+b.dataset.span === days));
      chart(o, frame, days, t('investChart').replace('#', label(days)));
    };
    for (const days of spans) button(label(days), () => show(days), ranges).dataset.span = days;
    show(span);
    const n = held(p, o.id), facts = element('dl', '', left);
    facts.className = 'invest-facts';
    const fact = (key, value, share) => {
      element('dt', t(key), facts);
      const dd = element('dd', value, facts);
      if (share !== undefined) dd.append(' '), tag(share, dd);
    };
    fact('investPays', o.pays ? percent(o.pays) : t('investNone'));
    if (n) {
      const own = portfolio(p, tick).list.find((a) => a.id === o.id);
      fact('investHeld', n.toLocaleString(locale()));
      fact('investAverage', cents(own.paid / n));
      fact('investValue', cash(own.worth));
      fact(own.gain < 0 ? 'investLoss' : 'investGain', cash(abs(own.gain)), own.gain / own.paid);
      if (o.pays) fact('investEarned', cash(own.got));
    }
    element('small', t('invest_' + o.kind), right).className = 'invest-kind';
    if (!account) {
      const card = box('invest-invite', right);
      element('p', t(teller ? 'investWelcome' : 'investNoAccount'), card);
      if (teller) option('iv:open', t('investOpen'), card);
      else button(t('investGps'), () => ui.mark(bankOffice), card);
      return;
    }
    const most = affordable(p, o.id, tick);
    const set = element('label', t('investUnits'), right), input = element('input', '', set);
    Object.assign(input, { type: 'number', min: 1, max: 1000000, step: 1, inputMode: 'numeric', value: amounts[o.id] ?? max(1, min(10, most || n)) });
    input.id = 'invest-units';
    const quick = box('invest-quick', right);
    const change10 = (by) => () => ((input.value = max(1, (floor(+input.value) || 0) + by)), update());
    for (const by of [1, 10, 100]) button('+' + by, change10(by), quick);
    button(t('investMost'), () => ((input.value = max(1, most)), update()), quick);
    if (n) button(t('investAll'), () => ((input.value = n), update()), quick);
    const order = (key) => {
      const b = button('', () => (ui.close(), ui.act(`iv:${key}:${o.id}:${floor(+input.value)}`)), right, key === 'buy' ? 'C' : 'V');
      b.className = 'invest-order ' + key;
      return { b, label: element('span', '', b), note: element('small', '', b) };
    };
    const buy = order('buy'), sell = n ? order('sell') : undefined, pays = element('p', '', right);
    function update() {
      const units = floor(+input.value), fine = units >= 1 && units <= 1e6;
      if (fine) amounts[o.id] = units;
      const cost = fine ? buyCost(o.id, units, tick) : 0;
      buy.b.disabled = !fine || cost > p.cash || units + n > 1e6;
      buy.label.textContent = t('investBuy') + ' · ' + cash(cost);
      buy.note.textContent = fine && cost > p.cash ? t('estateShort').replace('#', cash(cost - p.cash)) : '';
      pays.textContent = o.pays && fine ? t('investIncome') + ' · +' + cents(perDay(o.id, units, tick)) + t('estatePerDay') : '';
      if (!sell) return;
      sell.b.disabled = !fine || units > n;
      sell.label.textContent = t('investSell') + ' · ' + cash(fine && units <= n ? saleSum(o.id, units, tick) : 0);
      sell.note.textContent = fine && units > n ? t('investHeld') + ' ' + n.toLocaleString(locale()) : '';
    }
    input.oninput = update;
    update();
    element('p', t('investFee').replace('#', round(brokerage * 100)), right).className = 'invest-safe';
    for (const entry of news(tick, 9).filter((a) => a.id === o.id).slice(0, 1)) paper(entry, left);
  }
  function spark(o, parent) {
    const list = history(o.id, tick, 1, 32), low = min(...list.map((a) => a.price)), high = max(...list.map((a) => a.price));
    const line = list.map((a, i) => `${((i * 72) / 31 + 1).toFixed(1)} ${(high > low ? 23 - (20 * (a.price - low)) / (high - low) : 13).toFixed(1)}`).join(' ');
    parent.insertAdjacentHTML('beforeend', `<svg class="invest-spark" viewBox="0 0 74 26" aria-hidden="true"><polyline points="${line}"/></svg>`);
  }
  // The line of the price, with the value under the pointer
  function chart(o, frame, days, label) {
    const W = 440, H = 190, edge = { left: 6, right: 62, top: 12, bottom: 22 };
    const list = history(o.id, tick, days, 121), values = list.map((a) => a.price);
    let low = min(...values), high = max(...values);
    const extremes = [low, high];
    const room = max((high - low) * 0.12, high * 0.004);
    low -= room, high += room;
    const X = (i) => edge.left + (i * (W - edge.left - edge.right)) / 120, Y = (v) => H - edge.bottom - ((v - low) * (H - edge.top - edge.bottom)) / (high - low);
    const ago = (i) => round(((tick - list[i].tick) * 60) / dayTicks);
    const when = (i) => (i === 120 ? t('investNow') : t('investAgo').replace('#', ago(i)));
    const grid = [0.15, 0.5, 0.85].map((s) => low + (high - low) * s);
    const points = values.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`);
    frame.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" tabindex="0">
      ${grid.map((v) => `<path class="grid" d="M${edge.left} ${Y(v).toFixed(1)}H${W - edge.right}"/><text x="${W - edge.right + 7}" y="${(Y(v) + 4).toFixed(1)}">${cents(v)}</text>`).join('')}
      <text x="${edge.left}" y="${H - 5}">${when(0)}</text><text x="${X(60)}" y="${H - 5}" text-anchor="middle">${when(60)}</text><text x="${X(120)}" y="${H - 5}" text-anchor="end">${when(120)}</text>
      <path class="area" d="M${X(0)} ${H - edge.bottom}L${points.join('L')}V${H - edge.bottom}Z"/><polyline points="${points.join(' ')}"/>
      <g class="here"><path d="M0 ${edge.top}V${H - edge.bottom}"/><circle r="4.5"/></g></svg><output></output>`;
    const plot = frame.firstElementChild, here = plot.querySelector('.here'), tip = frame.lastElementChild;
    plot.setAttribute('aria-label', `${label}. ${t('investLow')} ${cents(extremes[0])}. ${t('investHigh')} ${cents(extremes[1])}. ${t('investNow')} ${cents(values[120])}`);
    let at = 120;
    const point = (i) => {
      at = i = max(0, min(120, i));
      here.firstElementChild.setAttribute('transform', `translate(${X(i)} 0)`);
      here.lastElementChild.setAttribute('cx', X(i)), here.lastElementChild.setAttribute('cy', Y(values[i]));
      tip.textContent = `${cents(values[i])} · ${when(i)}`;
      tip.style.left = (100 * min(max(X(i), 70), W - 90)) / W + '%';
      frame.classList.add('pointed');
    };
    const rest = () => {
      point(120);
      frame.classList.remove('pointed');
    };
    plot.onpointermove = (e) => {
      const r = plot.getBoundingClientRect();
      point(round((((e.clientX - r.left) * W) / r.width - edge.left) / ((W - edge.left - edge.right) / 120)));
    };
    plot.onpointerleave = plot.onblur = rest;
    plot.onkeydown = (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (by) e.preventDefault(), e.stopPropagation(), point(at + by * (e.shiftKey ? 10 : 1));
    };
    rest();
  }
}
