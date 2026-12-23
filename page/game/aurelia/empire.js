import * as D from './realms.js';
import * as R from './rules.js';
import { charterCost, citySite, districts, foundingIssue, capturePlan } from './cities.js';
import { asset, icon, format, art } from './ui.js';
import { cityName } from './empire-i18n.js';

const name = (t, i) => t('realm' + i);
const crest = (i, size = 38) =>
  i
    ? `<i aria-hidden="true" class="portrait portrait-${i}" style="--flag:${D.banners[i].color};width:${size}px"></i>`
    : asset('seal', size);
const stat = (glyph, t, k, n) =>
  `<span class="city-stat" title="${t(k)}" aria-label="${t(k)} ${n}">${glyph}${n}</span>`;

export function cityStats(t, city) {
  return `<span class="city-stats">${stat(asset('people', 19), t, 'peopleHere', city.people)}${stat(icon('map', 16), t, 'provinceLand', city.land ?? city.plots.length)}${stat(icon('castle', 16), t, 'structures', city.buildings)}</span>`;
}
export function cityEvent(t, e) {
  const city = cityName(t, e);
  if (e.key === 'cityFounded') return t('cityFounded', name(t, e.a), city);
  if (e.a === 0) return t('cityGained', city);
  if (e.b === 0) return t('cityLost', city, name(t, e.a));
  return t('cityTaken', name(t, e.a), city, name(t, e.b));
}
export function succession(g, t, e) {
  if (e.eliminated) return t('elimination', name(t, e.a), name(t, e.b));
  if (e.successor) return t('capitalMoved', name(t, e.b), cityName(t, g.politics.cities[e.successor]));
  return '';
}
export function siegePreview(t, g, world, owner, key) {
  const { city, eliminated, successor } = capturePlan(g, world, owner, key);
  const stakes = eliminated
    ? t('lastCity', name(t, owner))
    : successor
      ? t('capitalFalls', cityName(t, g.politics.cities[successor]))
      : t('spoilsKept');
  return `<div class="siege-stakes"><div class="row"><b>${t('transfer')}</b>${cityStats(t, city)}</div>
    <small class="${eliminated ? 'negative' : ''}">${stakes}</small></div>`;
}

export function conquests(g) {
  return g.politics.news.filter((e) => e.turn === g.turn && e.key === 'cityTaken' && (!e.a || !e.b));
}
export function aftermath(state, panel) {
  const { t, g } = state,
    { btn, amount, label } = format(t);
  const defeat = panel === 'defeat';
  const entries = conquests(g);
  const last = D.army(g, 0).fallen;
  const overview = defeat
    ? `<div class="last-stand"><div class="last-art">${art(g.age)}</div><div>${crest(last.by, 59)}
    <div><h3>${t('gen', R.generation(g))} · ${t('age' + g.age)}</h3><p>${t('defeatText', name(t, last.by), cityName(t, g.politics.cities[last.site]), last.turn)}</p></div></div></div>`
    : '';
  const reports = entries
    .map((e) => {
      const result = succession(g, t, e);
      const stats = [
        ['peopleHere', e.people],
        ['provinceLand', e.land],
        ['structures', e.buildings],
      ];
      const current = D.ownedBy(g, e.site) === e.a;
      return `<section class="siege-record ${e.a ? 'loss' : 'gain'}">
      ${
        defeat && e.eliminated && !e.b
          ? ''
          : `<div class="siege-title">${crest(e.b, 35)}${icon('right', 16)}${crest(e.a, 35)}
        <div><h3>${cityEvent(t, e)}</h3>${result ? `<small>${result}</small>` : ''}</div>
      </div>`
      }
      <div class="province-stats">${stats.map(([k, n]) => `<div><small>${t(k)}</small><strong>${n}</strong></div>`).join('')}</div>
      <div class="row"><span class="dip-flex">${icon('swords', 16)}${e.attack} ${icon('right', 13)} ${icon('shield', 16)}${e.strength}</span>
      ${e.gold || e.ore ? `<span>${t('spoil')} ${amount({ gold: e.gold, ore: e.ore })}</span>` : ''}</div>
      <div class="siege-buttons">
      ${btn('replayBattle', icon('play', 15) + t('replayBattle'), 'secondary', `data-event="${g.politics.news.indexOf(e)}"`)}
      ${current && !defeat && !g.council ? label('locate', 'locateCity', 'map', 'secondary', `data-key="${e.site}"`) : ''}
      </div>
    </section>`;
    })
    .join('');
  if (defeat)
    return (
      overview +
      reports +
      `<div class="siege-buttons">${label('map', 'lastMap', 'map', 'secondary')}${label('newGame', 'newGame', 'sun', 'primary')}</div>`
    );
  if (panel === 'win') return reports;
  return (
    reports +
    `<div class="siege-buttons">${label('empire', 'empire', 'castle', 'secondary')}${btn('close', t('continue') + icon('right', 16), 'primary')}</div>`
  );
}

function focusCity(state, d) {
  const { t, g, world } = state,
    { btn, label, amount } = format(t);
  const i = d.owner,
    r = D.town(g, i);
  const active = D.alive(g, 0);
  const stock = {};
  const snapshot = i ? { ...r, turn: g.turn, discoveries: R.sciences.slice(0, r.age).flat() } : g;
  for (const k of d.plots) if (r.buildings[k]) R.add(stock, R.rates(snapshot, world.get(k), r.buildings[k]));
  const warning = D.atRisk(g, i).find((m) => m.site === d.key);
  const status = i && active ? D.pair(g, 0, i).pact : null;
  const target = `data-key="${d.key}" data-realm="${i}"`;
  return `<section class="city-focus">
    <div class="row">
    <h3>${icon(d.main ? 'crown' : 'castle', 17)}${cityName(t, d)}</h3><span>${name(t, i)} · ${t(d.main ? 'capital' : 'province')}</span></div>
    <small>${t('foundedBy', name(t, d.founder), d.founded)}${d.since !== d.founded || d.founder !== i ? `<br>${t('heldSince', name(t, i), d.since)}` : ''}</small>
    <div class="local-totals"><span>${asset('people', 18)}${t('housing')} <b>${d.people}/${d.beds}</b></span><span>${icon('shield', 15)} ${t('cityGuard')} <b>${D.baseDefense(g, world, i, d.key)}</b></span></div>
    <div class="city-production"><small>${t('localProduction')}</small>${amount(stock, null, true)}</div>
    ${warning ? `<small class="negative">${icon('swords', 14)}${t('incoming', name(t, warning.from), warning.due)}</small>` : ''}
    <div class="siege-buttons">${label('locate', 'locateCity', 'follow', 'secondary', target)}
    ${
      status
        ? status === 'war'
          ? label('military', 'campaign', 'swords', 'danger', target)
          : label('embassy', 'diplomacy', 'treaty', 'secondary', target)
        : !i
          ? btn('cityBuildings', icon('hammer', 16) + t('structures'), 'secondary', target)
          : ''
    }</div>
  </section>`;
}

export function empirePanel(state, tab) {
  const { g, t, world } = state,
    { btn, amount } = format(t);
  const active = D.alive(g, 0);
  const all = tab === 1 || !active;
  const cities = (all ? D.living(g) : [0]).flatMap((owner) =>
    districts(g, world, owner).map((d) => ({ ...d, owner })),
  );
  const focus = cities.find((d) => d.key === state.city) || cities[0];
  const own = D.seats(g, 0).length;
  const options = active
    ? `<div class="tabs">${[t('myCities') + ' · ' + own, t('allCities') + ' · ' + Object.keys(g.politics.cities).length].map((text, n) => btn('tab', text, '', `data-tab="${n}" aria-pressed="${tab === n}"`)).join('')}</div>`
    : '';
  const list = cities
    .map((d) => {
      const owner = d.owner,
        warning = D.atRisk(g, owner).some((m) => m.site === d.key);
      const sub = all
        ? name(t, owner)
        : d.main
          ? t('capital')
          : d.founder
            ? name(t, d.founder) + ' · ' + t('turn', d.since)
            : t('turn', d.founded);
      return btn(
        'cityInfo',
        `${all ? crest(owner, 34) : asset('hall', 43)}
      <div><strong>${d.main ? icon('crown', 14) : ''}${cityName(t, d)}${warning ? icon('swords', 14) : ''}</strong><small>${sub}</small></div>${cityStats(t, d)}`,
        'city-row',
        `data-key="${d.key}" aria-pressed="${focus === d}" style="--flag:${D.banners[owner].color}"`,
      );
    })
    .join('');
  let footer = '';
  if (all) {
    const lost = g.politics.realms.filter((r) => r.fallen).sort((a, b) => b.fallen.turn - a.fallen.turn);
    footer = `<div class="row"><b>${t('remaining')}</b>${D.living(g).length} / 5</div>
      ${
        lost.length
          ? `<div class="fallen-nations"><h3>${t('fallen')}</h3>${lost
              .map(
                ({ id, fallen }) =>
                  `<div class="row">${crest(id, 24)}<span>${t('elimination', name(t, fallen.by), name(t, id))}</span><small>${t('turn', fallen.turn)}</small></div>`,
              )
              .join('')}</div>`
          : ''
      }`;
  } else {
    const haveSite = [...world.values()].some((c) => citySite(g, c));
    const issue = !g.actions ? 'noActions' : !haveSite ? 'badCitySite' : foundingIssue(g, 0);
    footer = `<div class="found-bar"><div>${amount(charterCost, g.stock)}
      <small>${t(issue || 'newLand')}</small></div>
      ${btn('plan', icon('castle', 17) + t('foundCity'), 'primary', `data-kind="foundCity" ${issue ? 'disabled' : ''}`)}</div>`;
  }
  return `${options}<div class="empire-layout">
     <div class="atlas-wrap"><canvas width="800" height="800" id="atlas" data-site="${focus.key}" aria-label="${t('empire')} · ${cityName(t, focus)}"></canvas></div>
     <div class="atlas-info"><div class="city-rows">${list}</div>${focusCity(state, focus)}</div>
    </div>${footer}`;
}
