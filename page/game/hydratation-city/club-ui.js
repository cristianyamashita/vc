// What a player sees of a shooting club on the screen: the choice of the weapon,
// the desk with the records and the card with the target of the running series.
import { clubById, clubs, deskAt, laneAt } from './clubs.js';
import { paintTarget } from './club-view.js';
import { armsFor, medalOf, plateAt, roundsOf, trainingOf } from './training.js';
import { weapons } from './weapons.js';

const kinds = { paper: 'rangePaper', plates: 'rangePlates', mover: 'rangeMover' };
const medalKeys = { gold: 'rangeGold', silver: 'rangeSilver', bronze: 'rangeBronze' };
const medalInk = { gold: '#e9b93a', silver: '#c4ccd1', bronze: '#c98a55' };

export function rangeMenu({ w, p, t, dialog, element, option }) {
  const spot = laneAt(p);
  if (!spot) return;
  const { club, lane } = spot, last = trainingOf(w, p);
  dialog(club.name);
  const caption = element('div', `${t('rangeLane')} ${lane.index + 1} · ${lane.at} m · ${t(kinds[lane.kind])}`);
  caption.className = 'stock';
  element('b', `${t('rangeBest')} · ${p.scores?.[club.id] ?? '—'}`, caption);
  if (last?.over) result(element('p', ''), last, t);
  element('p', t('rangePick'));
  for (const gun of armsFor(weapons, lane)) {
    const row = option('range-' + gun, '');
    row.className = 'weapon-option';
    const info = element('div', '', row);
    element('strong', t(gun), info);
    element('small', `${roundsOf(gun)} ${t('rangeRounds')}`, info);
    element('b', t(p.owned.includes(gun) ? 'rangeOwn' : 'rangeLent'), row);
  }
}
function result(box, s, t) {
  const medal = medalOf(s.total);
  box.className = 'range-result';
  box.textContent = [`${t('rangeResult')} · ${s.total} ${t('rangePoints')}`, medal && t(medalKeys[medal]), s.record && t('rangeRecord')].filter(Boolean).join(' · ');
  if (medal) box.style.setProperty('--medal', medalInk[medal]);
}

export function rangeDesk({ p, t, dialog, element, button, content, pick }) {
  const here = deskAt(p);
  if (!here) return;
  dialog(here.name);
  element('p', t('rangeAdvice'));
  element('p', t('rangeMedals'));
  const lanes = element('p', here.lanes.map((l) => `${l.index + 1} · ${l.at} m · ${t(kinds[l.kind])}`).join('\n'));
  lanes.className = 'range-lanes';
  for (const c of clubs) {
    const best = p.scores?.[c.id], medal = best !== undefined && medalOf(best);
    const row = button('', () => pick(c.door), content);
    row.className = 'weapon-option';
    const info = element('div', '', row);
    element('strong', t(c.name), info);
    element('small', best === undefined ? t('rangeNone') : `${t('rangeBest')} · ${best} ${t('rangePoints')}${medal ? ' · ' + t(medalKeys[medal]) : ''}`, info);
    element('b', c === here ? '◎' : t('rangeRoute'), row);
    row.disabled = c === here;
  }
}

// The card in the corner. Bullet holes are too small to be seen from the lane.
export function rangeCard(root, t) {
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  const [lane, score, last] = ['b', 'span', 'strong'].map((tag) => root.querySelector(tag));
  let drawn = '';
  return (w, p, language) => {
    const s = p && trainingOf(w, p);
    root.hidden = !s;
    if (!s) return (drawn = '');
    const key = [language, s.club, s.lane, s.from, s.shots, s.down, s.over].join();
    if (key === drawn) return;
    drawn = key;
    const spec = clubById(s.club).lanes[s.lane], size = canvas.width;
    if (spec.kind === 'plates') plates(ctx, size, spec, s);
    else
      paintTarget(ctx, size, s.marks.map(([x, y], i) => ({
        x: x / spec.radius, y: y / spec.radius, r: size * 0.022,
        color: i === s.marks.length - 1 && s.last ? '#16c79a' : '#2d6cdf',
      })));
    lane.textContent = `${t('rangeLane')} ${s.lane + 1} · ${spec.at} m`;
    if (s.over) {
      const medal = medalOf(s.total);
      score.textContent = [medal && t(medalKeys[medal]), s.record && t('rangeRecord')].filter(Boolean).join(' · ') || t('rangeResult');
      last.textContent = s.total + ' ' + t('rangePoints');
      last.style.color = medal ? medalInk[medal] : '';
      return;
    }
    score.textContent = `${s.shots}/${s.rounds} · ${s.points} ${t('rangePoints')}`;
    last.textContent = !s.shots ? t(s.gun) : s.last ? '+' + s.last : t('rangeMiss');
    last.style.color = !s.shots ? '' : s.last >= 9 ? '#16c79a' : s.last ? '#ffd06a' : '#ff8d7c';
  };
}
function plates(ctx, size, lane, s) {
  const span = lane.gap * lane.count, scale = size / span;
  ctx.fillStyle = '#26343b';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#c8452f';
  ctx.fillRect(size * 0.04, size * 0.5 + lane.radius * scale + 4, size * 0.92, 5);
  for (let i = 0; i < lane.count; i++) {
    const x = size / 2 + plateAt(lane, i) * scale;
    ctx.beginPath();
    if ((s.down >> i) & 1) ctx.ellipse(x, size * 0.5 + lane.radius * scale + 1, lane.radius * scale, 4, 0, 0, Math.PI * 2);
    else ctx.arc(x, size * 0.5, lane.radius * scale, 0, Math.PI * 2);
    ctx.fillStyle = (s.down >> i) & 1 ? '#7f8d93' : '#f4f1e6';
    ctx.fill();
  }
  // One mark for each plate that fell.
  for (let i = 0; i < s.rounds; i++) {
    ctx.beginPath();
    ctx.arc((size * (i + 1)) / (s.rounds + 1), size * 0.84, Math.min(7, size / s.rounds / 3), 0, Math.PI * 2);
    ctx.fillStyle = i < s.marks.length ? '#16c79a' : i < s.shots ? '#ff8d7c' : '#54646c';
    ctx.fill();
  }
}
