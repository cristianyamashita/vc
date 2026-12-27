// The strip under the picture during a fight: the keys, how much strength is left on
// both sides, how worn the guard is and how close one is to getting loose.
import { daze, stanceOf, worn } from './blows.js';
import { dist } from './world.js';

const { ceil, max } = Math;
const recent = 8 * 30; // ticks that it stays after the last blow

// Whoever fights with this player now, or was hit last.
export function rival(w, p) {
  let best, least = Infinity;
  for (const o of [...(w.people ?? []), ...Object.values(w.players)]) {
    if (o === p || (!o.fight && !o.brawl && o.struckAt === undefined && o.dazeAt === undefined)) continue;
    const mine = o.brawl?.with === p.id || p.grip?.by === o.id, hit = w.tick - max(o.struckAt ?? -Infinity, o.dazeAt ?? -Infinity) < recent;
    const gap = dist(o, p) + (o.fall ? 6 : 0) - (mine ? 4 : 0);
    if ((!mine && !hit) || gap > 12 || gap >= least) continue;
    best = o;
    least = gap;
  }
  return best;
}

// The hands of the police are close, so the keys are worth showing.
const grabbing = (w, p) => p.pursuit?.hands && p.pursuit.order === 'grab' && w.people.some((n) => n.duty === p.id && !n.fall && dist(n, p) < 7);

export function fightPanel(box, t) {
  const make = (tag, parent, name = '') => {
    const e = parent.appendChild(document.createElement(tag));
    e.className = name;
    return e;
  };
  const grip = make('div', box, 'grip'), told = make('b', grip), hold = make('i', grip);
  const side = (name) => {
    const cell = make('div', box, 'side ' + name);
    return { cell, label: make('b', cell), life: make('i', cell, 'life') };
  };
  const own = side('own');
  own.guard = make('i', own.cell, 'guard');
  const keys = make('div', box, 'keys');
  const caps = [['Q', 'punch'], ['E', 'kick'], ['X', 'guardUp']].map(([key, name]) => {
    const cap = make('span', keys);
    make('kbd', cap).textContent = key;
    return { name, cap, label: make('span', cap) };
  });
  const foe = side('foe');
  const write = (e, text) => e.textContent === text || (e.textContent = text);
  const fill = (e, share) => e.style.setProperty('--left', ceil(100 * share) + '%');
  return (w, p, able) => {
    const f = stanceOf(w, p), other = rival(w, p);
    const on = able && !!(f || other || w.tick - p.brawledAt < recent || daze(w, p) > 0.02 || p.grip || grabbing(w, p));
    box.hidden = !on;
    if (!on) return;
    grip.hidden = !p.grip;
    if (p.grip) {
      write(told, t('gripped'));
      fill(hold, p.grip.hold);
      hold.style.setProperty('--loose', ceil(100 * p.grip.loose) + '%');
    }
    write(own.label, t('fightYou'));
    fill(own.life, p.fall ? 0 : 1 - daze(w, p));
    fill(own.guard, max(0, 1 - worn(w, f)));
    own.cell.classList.toggle('low', daze(w, p) > 0.65);
    own.cell.classList.toggle('broken', worn(w, f) >= 1);
    for (const { name, cap, label } of caps) {
      write(label, t(name === 'punch' && p.weapon ? 'butt' : name));
      cap.classList.toggle('on', name === 'guardUp' ? !!f?.guard : !!f && w.tick - f.at < 8 && (f.kind === 'kick') === (name === 'kick'));
    }
    foe.cell.hidden = !other;
    if (!other) return;
    write(foe.label, t(other.fall ? 'fightOut' : other.officer ? 'fightCop' : 'fightRival'));
    fill(foe.life, other.fall ? 0 : 1 - daze(w, other));
  };
}
