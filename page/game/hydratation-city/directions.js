import { dist } from './world.js';

// The street graph starts at the closest junction, sometimes behind the car.
// Start on the lane already under the car instead of announcing a detour back
// to that junction. Never snap to another street further along the itinerary.
function firstLeg(path) {
  const [car, a, b] = path;
  if (!b) return 1;
  const dx = b.x - a.x, dz = b.z - a.z;
  const length = Math.hypot(dx, dz);
  if (!length) return 1;
  const along = ((car.x - a.x) * dx + (car.z - a.z) * dz) / length;
  const across = ((car.x - a.x) * dz - (car.z - a.z) * dx) / length;
  return along >= 0 && along < length && Math.abs(across) < 10 ? 2 : 1;
}

// Positive heading changes turn right in world coordinates (+z points south).
// Distances are per leg, so only the first countdown changes on a straight.
export function directions(path, heading) {
  if (!path || path.length < 2) return [];
  const steps = [];
  let from = path[0], metres = 0;
  for (let i = firstLeg(path); i < path.length; i++) {
    const to = path[i], length = dist(from, to);
    // Repeated junctions, lane offsets and small samples on smooth bends
    // shouldn't produce their own instructions.
    if (length < 10 && i < path.length - 1) continue;
    const angle = Math.atan2(to.z - from.z, to.x - from.x);
    const bend = Math.atan2(Math.sin(angle - heading), Math.cos(angle - heading));
    if (length >= 6 && Math.abs(bend) > Math.PI / 4) {
      const turn = Math.abs(bend) > 2.55 ? 'navBack' : bend > 0 ? 'navRight' : 'navLeft';
      steps.push({ turn, metres });
      if (steps.length === 2) return steps;
      metres = 0;
    }
    metres += length;
    heading = angle;
    from = to;
  }
  if (metres > 4) steps.push({ turn: 'navEnd', metres });
  return steps;
}

const arrows = {
  navRight: 'M6 20V12Q6 7 11 7H20M15 2L20 7L15 12',
  navLeft: 'M18 20V12Q18 7 13 7H4M9 2L4 7L9 12',
  navBack: 'M18 20V9A6 6 0 0 0 6 9V16M2 12L6 16L10 12',
  navEnd: 'M5 21V3H19L16 8L19 13H5',
};

export function navigationCards(panel, t) {
  const cards = Array.from({ length: 2 }, () => {
    const card = document.createElement('div');
    card.hidden = true;
    card.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span></span><b></b>';
    panel.append(card);
    return { card, arrow: card.querySelector('path'), distance: card.querySelector('span'), action: card.querySelector('b') };
  });
  let locale, format;
  return (path, heading) => {
    const steps = directions(path, heading);
    cards.forEach(({ card, arrow, distance, action }, i) => {
      const step = steps[i];
      if (card.hidden !== !step) card.hidden = !step;
      if (!step) return;
      const { turn, metres } = step;
      const m = Math.round(metres);
      if (locale !== document.documentElement.lang) {
        locale = document.documentElement.lang;
        format = new Intl.NumberFormat(locale || 'en', { maximumFractionDigits: 2 });
      }
      const value = m < 1000 ? m + ' m' : format.format(m / 1000) + ' km';
      const label = m < 5 ? t('navNow') : t(i ? 'navAfter' : 'navGo').replace('#', value);
      if (distance.textContent !== label) distance.textContent = label;
      if (action.textContent !== t(turn)) {
        action.textContent = t(turn);
        arrow.setAttribute('d', arrows[turn]);
      }
    });
  };
}
