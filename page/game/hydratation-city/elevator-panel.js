import { atLift, brands, visit } from './addresses.js';

// What a floor is called, on the panel and on the status line.
export const floorName = (a, level, t) =>
  a.type === 'resort' ? t(level ? (level === a.levels - 1 ? 'penthouse' : 'resortSuites') : { lobby: 'resortReception', spa: 'resortSpa', dining: 'resortDining' }[a.b.use])
    : a.penthouse && level === a.levels - 1 ? t('penthouse')
    : (!level || a.type !== 'office' ? brands[a.brand] : '') || t('place_' + (a.type === 'office' && a.b.homes ? (level ? 'flats' : 'lobby') : a.type));

// The buttons of the elevator, one for each floor of this building, with the
// highest ones on top. Typing the number of a floor finds its button.
export function elevatorPanel({ dialog, title, element, t, go }, p) {
  const room = visit(p.floor);
  if (!room || !atLift(room, p)) return;
  const { a, level } = room, { levels } = a;
  dialog('elevator');
  title.textContent = t('elevator') + ' · ' + (a.b.resort ? t(a.b.resort.name) : floorName(a, 0, t));
  element('p', t('elevatorFloor') + ' ' + (level + 1) + ' / ' + levels).className = 'lift-here';
  const list = element('div');
  list.dataset.floors = levels;
  const columns = levels > 30 ? 7 : levels > 12 ? 5 : levels > 6 ? 3 : 1;
  list.className = columns === 1 ? 'lift-panel named' : 'lift-panel';
  list.style.setProperty('--columns', columns);
  for (let row = Math.ceil(levels / columns) - 1; row >= 0; row--)
    for (let i = row * columns; i < (row + 1) * columns; i++) {
      if (i >= levels) {
        element('i', '', list);
        continue;
      }
      const b = element('button', '', list), special = columns === 1 || !i || (a.penthouse && i === levels - 1);
      b.type = 'button';
      b.dataset.floor = i;
      element('b', String(i + 1), b);
      if (special) element('small', columns === 1 ? floorName(a, i, t) : t(i ? 'penthouse' : 'groundFloor'), b);
      b.title = t('elevatorTo') + ' ' + (i + 1) + ' · ' + floorName(a, i, t);
      b.setAttribute('aria-label', b.title);
      if (i === level) {
        b.disabled = true;
        b.setAttribute('aria-current', 'true');
      } else b.onclick = () => go(i);
    }
  if (a.cellar) {
    const b = element('button');
    b.type = 'button';
    b.className = 'lift-garage';
    b.dataset.floor = 'garage';
    element('b', 'P', b);
    element('small', t('buildingGarage'), b);
    b.onclick = () => go('garage');
  }
  let typed = '', last = 0;
  // Two digits in a row make one number. Enter presses the button.
  list.digit = (key) => {
    if (!/^\d$/.test(key)) return false;
    const now = performance.now();
    typed = now - last < 1100 ? typed + key : key;
    last = now;
    let b = list.querySelector(`[data-floor="${typed - 1}"]`);
    if (!b) b = list.querySelector(`[data-floor="${(typed = key) - 1}"]`);
    if (b && !b.disabled) b.focus();
    return true;
  };
}
