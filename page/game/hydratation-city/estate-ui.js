// The menu of the real estate office: the homes for sale today, those of the player and
// one of them in detail. The player's homes, with their tenants and what they bring in,
// also open away from the office, from the city menu.
import {
  atCounter, daysOwned, dayTicks, deedOf, doorOf, holds, homeAt, income, kinds, property, saleOffer, sellingFee, showcase, tenanted, worth,
} from './estate.js';
import { paintHome } from './estate-view.js';
import { stationPages } from './fuel-ui.js';
import { dist } from './world.js';

const money = (n) => '$' + n.toLocaleString(document.documentElement.lang);
// The mansions at the lake have names.
const kindName = (o, t) => t(o.b.mansion?.name ?? kinds[o.kind].label);
const area = (o, t) => o.district ?? t(o.b.mansion ? 'lake' : 'beach');
// The number is the one that the list of addresses on the map shows.
const place = (o, t) => [area(o, t), o.a ? '#' + (o.a.id + 1) : !o.b.mansion && '#' + (o.b.lot - 199), o.level && o.kind === 'flat' && floorText(o.level + 1, t)].filter(Boolean).join(' · ');
const floorText = (n, t) => t('stayFloor').replace('#', n);
export const homeName = (id, t) => {
  const o = property(id);
  return id === 'home' || !o ? t('estateNova') : kindName(o, t) + ' · ' + place(o, t);
};
const perDay = (n, t) => money(n) + t('estatePerDay');
// The rules only keep a number for each tenant.
const people = [
  ['Ana', 'アナ'], ['Bruno', 'ブルーノ'], ['Clara', 'クララ'], ['Davi', 'ダヴィ'], ['Elisa', 'エリーザ'], ['Fábio', 'ファビオ'],
  ['Helena', 'エレナ'], ['Igor', 'イゴール'], ['Kenji', 'ケンジ'], ['Lívia', 'リヴィア'], ['Marcos', 'マルコス'], ['Naomi', 'ナオミ'],
  ['Otávio', 'オタヴィオ'], ['Paula', 'パウラ'], ['Rafael', 'ラファエル'], ['Sofia', 'ソフィア'], ['Tiago', 'チアゴ'], ['Vera', 'ヴェラ'],
];
const tenantName = (who) => people[who % people.length][document.documentElement.lang.startsWith('ja') ? 1 : 0];
export const letTo = (who, t) => t('estateLetTo').replace('#', tenantName(who));
const daysLeft = (n, t) => t(n === 1 ? 'estateLastDay' : 'estateDaysLeft').replace('#', n);
const minutes = (ticks) => Math.max(1, Math.ceil((ticks * 60) / dayTicks)) + ' min';
export const estateNotice = ({ key, sum, id, who }, t) =>
  [t(key).replace('#', who === undefined ? '' : tenantName(who)), id && kindName(property(id), t), key === 'tenantLeft' && t('tenantPaid'), sum && (key === 'tenantCame' ? perDay(sum, t) : money(sum))].filter(Boolean).join(' · ');

let filter = '', side = 'out';
// Where the list was when a home was opened from it
let scrolled = 0;
// `page` is nothing for the list, 'mine' for the player's homes, or the id of a home.
export function estateMenu(ui, page) {
  const { w, p, t, title, element, button, option, modal, mark } = ui;
  // On the tablet one sees all of it, and the orders are for the office.
  const counter = atCounter(w, p), browse = counter || !!ui.framed;
  const open = (to) => (estateMenu(ui, to), (modal.scrollTop = 0));
  const list = (to) => (estateMenu(ui, to), (modal.scrollTop = scrolled));
  const own = [...(p.deeds ?? []), ...(p.lease ? [p.lease] : [])].map((d) => property(d.id));
  const tabs = (now) => {
    const row = element('div', '', caption);
    row.className = 'estate-tabs';
    for (const [to, label, count] of [[undefined, 'estateToday'], ['mine', 'estateMine', own.length], ...(w.fuel ? [['stations', 'stationsSale', p.stations?.length]] : [])]) {
      const tab = button(t(label) + (count === undefined ? '' : ' · ' + count), () => open(to), row);
      tab.setAttribute('aria-pressed', String(now === to));
    }
  };
  ui.dialog('agency');
  const caption = element('div', t('balance') + ' · ' + money(p.cash));
  caption.className = 'stock';
  if (property(page)) return detail(property(page));
  if (/^station/.test(page)) return stationPages({ ...ui, open }, page, () => (ui.backTo(ui.from), tabs(page)));
  if (!browse) page = 'mine';
  ui.backTo(ui.from);
  title.textContent = t(page === 'mine' ? 'estateMine' : 'agency');
  if (browse) tabs(page);
  if (page === 'mine') return mine();
  const offers = showcase(w), bar = element('div', '');
  bar.className = 'estate-tabs estate-kinds';
  if (!offers.some((o) => o.kind === filter)) filter = '';
  for (const kind of ['', ...Object.keys(kinds)]) {
    if (kind && !offers.some((o) => o.kind === kind)) continue;
    const chip = button(t(kind ? kinds[kind].label : 'estateAll'), () => ((filter = kind), open()), bar);
    chip.setAttribute('aria-pressed', String(filter === kind));
  }
  const grid = element('div', '');
  grid.className = 'estate-grid';
  for (const o of offers) if (!filter || o.kind === filter) card(o, grid, money(o.price), perDay(o.rent, t));
  element('p', t('estateRules'));

  // What a home of the player is used for
  function use(o, deed) {
    if (p.primary === o.id) return t('home');
    if (!deed) return t('estateLeased');
    if (tenanted(deed)) return letTo(deed.let.who, t);
    return t(deed.let ? 'estateSeeking' : 'estateEmpty');
  }
  function mine() {
    if (p.deeds?.length) {
      const sums = element('dl', '');
      sums.className = 'estate-sums';
      const total = (of) => p.deeds.reduce((sum, d) => sum + of(d), 0);
      for (const [label, value] of [
        ['estateTotal', money(total((d) => worth(w, d)))],
        ['estateIncome', perDay(total((d) => (tenanted(d) ? income(d) : 0)), t)],
        ['estateEarned', money(total((d) => d.earned || 0))],
      ]) {
        const box = element('div', '', sums);
        element('dt', t(label), box);
        element('dd', value, box);
      }
    }
    const grid = element('div', '');
    grid.className = 'estate-grid';
    for (const o of own) {
      const deed = deedOf(p, o.id);
      const row = card(o, grid, deed ? money(worth(w, deed)) : perDay(p.lease.rent, t), use(o, deed));
      if (tenanted(deed)) row.querySelector('b').after(Object.assign(element('small', '+' + perDay(income(deed), t), row), { className: 'estate-in' }));
    }
    if (!own.length) element('p', t('estateNone'));
    if (p.primary && (counter || homeAt(p) === 'home')) option('re:live:home', t('estateBackHome'));
    if (!counter) element('p', t('estateOfficeOnly'));
  }
  function card(o, parent, price, note) {
    const row = button('', () => ((scrolled = modal.scrollTop), open(o.id)), parent);
    row.className = 'estate-card';
    row.dataset.home = o.id;
    picture(o, row, 156, 100);
    const info = element('div', '', row);
    element('strong', kindName(o, t), info);
    element('small', place(o, t), info);
    const cost = element('div', '', row);
    element('b', price, cost);
    element('small', note, cost);
    return row;
  }
  function picture(o, parent, width, height) {
    const c = element('canvas', '', parent);
    c.width = width, c.height = height;
    paintHome(c.getContext('2d'), o.kind, 0, 0, width, height);
  }
  function detail(o) {
    ui.backTo(() => list(holds(p, o.id) ? 'mine' : undefined));
    title.textContent = kindName(o, t) + ' · ' + area(o, t);
    const deed = deedOf(p, o.id), leased = p.lease?.id === o.id, sheet = element('div', '');
    sheet.className = 'estate-sheet';
    const frame = element('div', '', sheet);
    frame.className = 'estate-photo';
    picture(o, frame, 640, 410);
    const shot = frame.firstElementChild, sides = element('div', '', frame);
    sides.className = 'estate-tabs';
    const label = () => shot.setAttribute('aria-label', homeName(o.id, t) + ' · ' + t(side === 'in' ? 'estateInside' : 'estateOutside'));
    const show = (to) => {
      side = to;
      for (const b of sides.children) b.setAttribute('aria-pressed', String(b.dataset.side === to));
      label();
      frame.classList.add('waiting');
      if (ui.photo(o.id, to, shot, () => frame.classList.remove('waiting'), holds(p, o.id)) === false) frame.classList.remove('waiting');
    };
    shot.setAttribute('role', 'img');
    for (const [to, name, key] of [['out', 'estateOutside', '['], ['in', 'estateInside', ']']]) button(t(name), () => show(to), sides, key).dataset.side = to;
    show(side);
    const facts = element('dl', '', sheet);
    const fact = (label, value) => (element('dt', t(label), facts), element('dd', value, facts));
    fact('estateAddress', place(o, t));
    if (o.kind === 'penthouse') fact('estateHeight', String(o.level + 1));
    else if (o.a?.levels > 1 && o.kind !== 'flat') fact('estateFloors', String(o.a.levels));
    const extras = [t({ garage: 'garage', pad: 'estatePad' }[o.parking] ?? 'estateKerb'), o.pool && t('estatePool'), o.b.mansion && t('lakeExtras'), o.b.mansion && t('lake_' + o.b.mansion.extra)].filter(Boolean);
    if (extras.length) fact('estateExtras', extras.join(' · '));
    if (deed) {
      const days = daysOwned(w, deed), offer = saleOffer(w, deed), gain = offer - deed.paid;
      fact('estatePaid', money(deed.paid));
      fact('estateSince', String(days));
      fact('estateWorth', money(worth(w, deed)));
      fact(gain < 0 ? 'estateLoss' : 'estateGain', money(Math.abs(gain)));
      if (tenanted(deed)) {
        fact('estateTenant', tenantName(deed.let.who) + ' · ' + daysLeft(deed.let.left, t));
        fact('estateRentPrice', perDay(income(deed), t));
        fact('estateNextPay', minutes(deed.let.next - w.tick));
      } else {
        fact('estateUse', use(o, deed));
        if (deed.let) fact('estateArrives', minutes(deed.let.next - w.tick));
      }
      if (deed.earned) fact('estateEarned', money(deed.earned));
    } else {
      fact('estatePrice', money(o.price));
      fact('estateRentPrice', perDay(leased ? p.lease.rent : o.rent, t));
      if (leased) fact('estateDue', minutes(p.lease.due - w.tick));
      if (leased && p.lease.owed) fact('estateOwed', money(p.lease.owed));
    }
    const orders = element('div', '');
    orders.className = 'estate-orders';
    if (counter && !deed && (leased || showcase(w).includes(o))) {
      priced(option('re:buy:' + o.id, `${t('estateBuy')} · ${money(o.price)}`, orders), o.price);
      if (!leased) priced(option('re:rent:' + o.id, `${t('estateRent')} · ${perDay(o.rent, t)}`, orders), o.rent);
    }
    const here = counter || homeAt(p) === o.id;
    if (here && holds(p, o.id) && p.primary !== o.id && !tenanted(deed)) option('re:live:' + o.id, t('estateLive'), orders);
    if (here && deed && !deed.let) option('re:let:' + o.id, `${t('estateLet')} · +${perDay(income(deed), t)}`, orders);
    if (here && tenanted(deed)) button(t('estateEnd'), () => sure('re:free:' + o.id, t('estateEndInfo'), t('estateEnd')), orders);
    else if (here && deed?.let) option('re:free:' + o.id, t('estateFreeUp'), orders);
    button(t('estateMap'), () => ui.look(o.id), orders);
    button(t('estateGps'), () => mark(doorOf(o.id)), orders);
    if (counter && deed) button(`${t('estateSell')} · ${money(saleOffer(w, deed))}`, () => sure('re:sell:' + o.id, [t('estateSellInfo').replace('#', Math.round(sellingFee * 100)), tenanted(deed) && t('estateSellLet')].filter(Boolean).join(' '), `${t('estateSell')} · ${money(saleOffer(w, deed))}`), orders);
    if (counter && leased) button(t('estateQuit'), () => sure('re:quit', t('estateQuitInfo'), t('estateQuit')), orders);
    if (!holds(p, o.id)) element('p', t(!counter ? 'estateOfficeOnly' : p.lease ? 'estateMoveInfo' : 'estateRentInfo'));
    else if (!here) element('p', t('estateOfficeOnly'));
    else if (deed && !tenanted(deed)) element('p', t('estateLetInfo') + (p.primary === o.id ? ' ' + t('estateLetHome') : ''));

    function sure(key, about, label) {
      ui.dialog('agency');
      ui.backTo(() => open(o.id));
      title.textContent = homeName(o.id, t);
      element('p', about);
      option(key, label);
    }
  }
  function priced(row, cost) {
    row.disabled = p.cash < cost;
    if (row.disabled) element('small', t('estateShort').replace('#', money(cost - p.cash)), row);
  }
}
// For the city menu: the player's homes, the nearest one first
export const ownHomes = (p) => [...(p.deeds ?? []), ...(p.lease ? [p.lease] : [])].map((d) => doorOf(d.id)).sort((a, b) => dist(p, a) - dist(p, b));
