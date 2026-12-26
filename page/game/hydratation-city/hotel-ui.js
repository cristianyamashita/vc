// The reception of a resort: the kinds of rooms, how many nights and the stay.
import { addresses, visit } from './addresses.js';
import { atDesk, mostNights, nightly, resortOf, vacancies } from './hotel.js';
import { floorName } from './elevator-panel.js';

const money = (n) => '$' + n.toLocaleString(document.documentElement.lang);
export const nightsLeft = (n, t) => n + ' ' + t(n === 1 ? 'stayNight' : 'stayNights');
// Where the room of the player is: number, floor and building
export function ownRoom(p, t) {
  const a = addresses[p.stay.at];
  return [p.stay.number, t('stayFloor').replace('#', p.stay.level + 1), a.b.index && floorName(a, 0, t)].filter(Boolean).join(' · ');
}

let nights = 3;
export function hotelDesk({ w, p, t, dialog, title, element, button, option, content, choose }) {
  const room = visit(p.floor);
  if (!atDesk(room, p)) return;
  const { resort } = room.a.b, here = p.stay && resortOf(p.stay) === resort;
  dialog('hotelDesk');
  title.textContent = t('hotelDesk') + ' · ' + t(resort.name);
  const caption = element('div', t('balance') + ' · ' + money(p.cash));
  caption.className = 'stock';
  if (here) {
    element('b', nightsLeft(p.stay.nights, t), caption);
    element('p', `${t('stayYours')} ${ownRoom(p, t)}. ${t('stayUntil')}`);
    const { grade } = p.stay;
    for (const n of [1, 3]) {
      const row = line(option(`stay:${grade}:${n}`, ''), '+ ' + nightsLeft(n, t), t('stay_' + grade), money(n * nightly[grade]));
      row.disabled = p.cash < n * nightly[grade] || p.stay.nights + n > mostNights;
    }
    const back = (p.stay.nights - 1) * nightly[grade];
    line(option('stay:out', ''), t('stayLeave'), t('stayRefund'), money(back));
    return;
  }
  if (p.stay) {
    element('p', `${t('stayAlready')} ${t(resortOf(p.stay).name)} · ${ownRoom(p, t)}`);
    return;
  }
  const picker = element('div', '');
  picker.className = 'stay-nights';
  const less = button('−', () => set(nights - 1), picker, '-'), count = element('output', '', picker), more = button('+', () => set(nights + 1), picker, '+');
  less.setAttribute('aria-label', t('stayFewer'));
  more.setAttribute('aria-label', t('stayMore'));
  const rows = Object.keys(nightly).map((grade) => {
    const free = vacancies(w, resort, grade).length;
    const about = t(`stay_${grade}_${resort.view}`) + ' · ' + money(nightly[grade]) + ' ' + t('stayPerNight') + ' · ' + (free ? free + ' ' + t(free === 1 ? 'stayFree1' : 'stayFree') : t('hotelFull'));
    return { grade, free, row: line(button('', () => choose(`stay:${grade}:${nights}`), content), t('stay_' + grade), about, ' ') };
  });
  element('p', t('stayRules'));
  set(nights);
  function set(n) {
    nights = Math.max(1, Math.min(mostNights, n));
    count.textContent = nightsLeft(nights, t);
    less.disabled = nights === 1;
    more.disabled = nights === mostNights;
    for (const { grade, free, row } of rows) {
      const cost = nights * nightly[grade];
      row.querySelector('b').textContent = money(cost);
      row.disabled = !free || p.cash < cost;
    }
  }
  function line(row, name, about, price) {
    row.className = 'weapon-option';
    const info = element('div', '', row);
    element('strong', name, info);
    element('small', about, info);
    element('b', price, row);
    return row;
  }
}
