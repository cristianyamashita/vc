import { relief } from './world.js';
import { cityName } from './empire-i18n.js';
import { cityStats } from './empire.js';
import { citySite, districts, charterCost, foundingIssue } from './cities.js';
import { foreign, town, pair, campaignPosition, marchOf, alive, capital, seats } from './realms.js';
import { foreignHUD, citySigns, foreignTile, rulerTip } from './diplomacy.js';
import * as R from './rules.js';
import { available, drawMap } from './map.js';
import { $, icon, asset, format, signed, terrainIcon, terrainFor, seasonIcon } from './ui.js';

export function translateChrome(t, lang, theme, settings) {
  document.documentElement.lang = lang;
  document.documentElement.dataset.theme = theme;
  document.title = t('title');
  $('lang-switcher').value = lang;
  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-label]')) {
    const key = el.dataset.label;
    el.setAttribute('aria-label', t(key));
  }
  $('theme-switcher').innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
  $('audio').innerHTML = icon(settings.sound ? 'sound' : 'mute');
  $('audio').dataset.label = settings.sound ? 'soundOff' : 'soundOn';
  $('audio').setAttribute('aria-label', t($('audio').dataset.label));
}
export function renderHUD(state) {
  const { g, world, t, settings, selected, preview, more, history } = state;
  const { btn, amount } = format(t),
    balance = R.balance(g, world);
  const { net, cap, growth } = balance;
  const defeated = !alive(g, 0);
  $('game').classList.toggle('defeated', defeated);
  const count = seats(g, 0).length;
  $('city-count').textContent = count;
  $('empire').setAttribute('aria-label', t('empire') + ' · ' + count);
  $('end').dataset.action = defeated ? 'newGame' : 'turn';
  $('end').querySelector('span').textContent = t(defeated ? 'newGame' : 'end');
  $('polity').dataset.action = defeated ? 'defeat' : 'research';
  $('task').dataset.action = defeated ? 'defeat' : 'task';
  const stocks = R.resources.concat('people');
  const crowded = R.resources.some((k) => g.stock[k] >= 1000 || Math.abs(net[k]) >= 100) || cap >= 100;
  $('stocks').classList.toggle('dense', crowded);
  $('next').classList.toggle('long', g.turn >= 100);
  const abbreviated = new Intl.NumberFormat(document.documentElement.lang, {
    notation: 'compact',
    maximumFractionDigits: 0,
  });
  const short = (n) => (n < 10000 ? String(n) : abbreviated.format(n).replaceAll(/\s/g, ''));
  $('stocks').innerHTML = stocks
    .map((k) => {
      const people = k === 'people',
        n = people ? growth : net[k];
      const value = people ? g.pop + '/' + cap : g.stock[k];
      const display = people ? g.pop + '/' + cap : short(g.stock[k]);
      return btn(
        'income',
        asset(k, 25) +
          `<strong>${display}</strong><small class="${n < 0 ? 'negative' : n === 0 ? 'muted' : ''}">${signed(n)}</small>`,
        'stock',
        `data-resource="${k}" aria-label="${t(k)} ${value} (${signed(n)})"`,
      );
    })
    .join('');
  const age = R.ageProgress(g),
    s = R.season(g);
  const ready = age?.ready;
  const science = R.sciences
    .slice(0, g.age + 1)
    .some((row, i) => row.some((k) => !R.has(g, k) && g.stock.science >= R.researchCost[i]));
  $('polity').innerHTML =
    asset('seal', 49) +
    `<span><strong>${t('age' + g.age)}${ready ? icon('upgrade', 17) : ''}</strong>
    <small>${t('gen', R.generation(g))}<em></em>${icon(seasonIcon[s], 14)}${t('season' + s)}</small></span>`;
  $('research-dot').hidden = !science && !ready;
  $('research').setAttribute('aria-label', science ? t('canStudy') : t('research'));
  const goal = !g.victory && R.progress(g).find((obj) => !g.claims.includes(obj.key));
  $('task').innerHTML = goal
    ? `${icon('task', 16)}<span>${t(goal.key)}</span><b>${goal.now}/${goal.target}</b>${icon('right', 14)}`
    : `${icon('crown')}<span>${t('free')}</span>${icon('right', 14)}`;
  if (defeated) $('task').innerHTML = icon('swords', 15) + t('reviewEnd') + icon('right', 15);
  $('turn').textContent = t('turn', short(g.turn));
  $('orders').innerHTML = icon('hammer', 16) + `<b>${g.actions}/${R.actionsPerTurn(g)}</b>`;
  $('orders').classList.toggle('empty', !g.actions);
  $('end').classList.toggle('glowing', !g.actions);
  $('grid').setAttribute('aria-pressed', String(settings.grid));
  $('next').querySelector('.undo').disabled = !history.length;
  $('warning').hidden = defeated || (!balance.low && cap !== g.pop);
  $('warning').innerHTML = balance.low
    ? asset(g.stock.water + net.water < 0 ? 'water' : 'food', 19) + t('hungry')
    : icon('home', 15) + t('housingFull');
  foreignHUD(state);
  const selectedCell = world.get(selected);
  const page = more ? R.buildable.slice(6) : R.buildable.slice(0, 6);
  const next = more ? 'back' : 'more';
  $('dock').innerHTML =
    (more ? btn('more', icon('left') + `<small>${t('back')}</small>`, 'page') : '') +
    page
      .map((kind) => {
        const locked = R.unlock(g, kind),
          poor = !R.canPay(g, R.costOf(g, kind));
        return btn(
          'plan',
          asset(kind, 57) + `<span>${t(kind)}</span>${locked ? icon('lock', 14) : ''}`,
          `tile ${locked ? 'locked' : poor ? 'poor' : ''}`,
          `data-kind="${kind}" aria-pressed="${preview === kind}" aria-label="${t(kind)}"`,
        );
      })
      .join('') +
    (more
      ? btn(
          'expandLand',
          icon('map', 34) + `<span>${t('annex')}</span>`,
          'tile annex',
          `aria-pressed="${preview === 'annex'}"`,
        )
      : btn('more', icon('right') + `<small>${t(next)}</small>`, 'page'));
  const hint = $('blueprint');
  hint.hidden = !preview;
  const onMap = [...world.values()].filter((c) => available(c, g, preview));
  if (preview) {
    const building = R.buildable.includes(preview);
    const cost =
      preview === 'foundCity'
        ? charterCost
        : building
          ? R.costOf(g, preview)
          : preview === 'upgradeHome'
            ? R.upgradeCost(g, { kind: 'house', level: 1 })
            : null;
    hint.innerHTML = `<div><strong>${t(preview)}</strong>${cost ? amount(cost, g.stock) : ''}</div>
      <small>${onMap.length ? (preview === 'foundCity' ? t('meadow') + ' · ' : building ? t(terrainFor(preview)) + ' · ' : '') + t('place') : t('noPlace')}</small>
      ${btn('cancel', icon('close', 17), 'icon-only', 'aria-label="' + t('cancel') + '"')}`;
  }
  $('details').hidden = !selectedCell;
  if (selectedCell) $('details').innerHTML = inspection(state, selectedCell);
  $('points').innerHTML = onMap
    .map(
      (c) =>
        `<button data-action="plot" data-plot="${c.key}" aria-label="${t(preview)} · ${t(R.ground(g, c))} (${c.q}, ${c.r})">${icon(preview === 'upgradeHome' ? 'upgrade' : 'plus', 19)}</button>`,
    )
    .join('');
  if (settings.grid && !preview) {
    // Indicators are inspection shortcuts. A separate, labelled action is
    // still required to spend resources or harvest the selected plot.
    $('points').innerHTML = g.owned
      .map((key) => {
        const c = world.get(key),
          type = R.ground(g, c),
          b = g.buildings[key];
        const id = `data-plot="${key}"`;
        if (b) {
          if (R.check(g, world, { op: 'upgrade', key })) return '';
          return btn(
            'inspect',
            icon('upgrade', 17),
            'badge ready',
            `${id} aria-label="${t('canImprove')} · ${t(b.kind)}"`,
          );
        }
        const res = terrainIcon(type),
          wait = g.cooldowns[key] - g.turn;
        const caption = wait ? t('readyIn', wait) : t(type) + ' · ' + t('gather');
        const label = wait ? icon('moon', 15) + wait : asset(res, 21) + '+' + R.harvest(g, c)[res];
        return btn(
          'inspect',
          label,
          wait ? 'badge resting' : 'badge',
          `${id} aria-label="${caption} (${c.q}, ${c.r})"`,
        );
      })
      .join('');
  }
  $('points').insertAdjacentHTML('beforeend', citySigns(state));
}

function inspection({ g, world, t }, c) {
  const realm = foreign(g, c.key);
  if (realm) return foreignTile({ g, world, t }, c, realm);
  const { btn, amount, label } = format(t);
  const k = c.key,
    type = R.ground(g, c),
    b = g.buildings[k],
    owned = R.owns(g, c);
  const city = b?.kind === 'hall' ? districts(g, world, 0).find((d) => d.key === k) : null;
  const name = city ? cityName(t, city) : b?.kind === 'house' ? t('house' + b.level) : t(b?.kind || type);
  const img = b?.kind || terrainIcon(type);
  const sub = b
    ? (city ? t(capital(g, 0) === k ? 'capital' : 'province') : t(type)) + ' · ' + t('level', b.level)
    : !owned
      ? t('outside')
      : c.wet
        ? t('riverside')
        : t('territory');
  const heading = `<div class="inspect-title">${asset(img, 47)}<div><h2>${name}</h2><small>${sub}</small></div>
    ${btn('cancel', icon('close', 17), 'icon-only', 'aria-label="' + t('close') + '"')}</div>`;
  const row = (text, body) => `<div class="row"><span>${text}</span>${body}</div>`;
  const yieldOf = (b) => {
    const cap = R.housing(g, b);
    return amount({ ...R.rates(g, c, b), ...(cap ? { people: cap } : {}) }, null, true);
  };
  function job(op, title, ico, cost, cls = 'primary', note = '') {
    const pay = cost && R.canPay(g, cost);
    const disabled = R.check(g, world, { op, key: k });
    return (
      btn(
        op,
        `<span>${icon(ico, 16)}${t(title)}</span>${cost ? amount(cost, g.stock) : note}`,
        'job ' + cls,
        disabled ? 'disabled' : '',
      ) + (cost && !pay ? row(t('missing'), amount(R.shortage(g, cost))) : '')
    );
  }
  let body = '';
  if (!alive(g, 0))
    return heading + `<div class="inspect-body">${label('defeat', 'reviewEnd', 'scroll', 'secondary')}</div>`;
  if (!owned) {
    body = row(t('gather'), amount(R.harvest(g, c), null, true));
    if (R.adjacent(g, c)) body += job('annex', 'annex', 'map', R.claimCost(c));
    else body += `<p>${t('border')}</p>${label('expandLand', 'annex', 'map', 'secondary')}`;
  } else if (b) {
    const possible = !['hall', 'bridge', 'dome'].includes(b.kind);
    body = city
      ? row(t('city'), cityStats(t, city)) + label('empire', 'empire', 'castle', 'primary', `data-key="${k}"`)
      : `<p>${t(b.kind + 'Desc')}</p>`;
    const yields = R.rates(g, c, b);
    if (Object.values(yields).some(Boolean)) body += row(t('incomeTurn'), amount(yields, null, true));
    if (R.housing(g, b)) body += row(t('housing'), amount({ people: R.housing(g, b) }));
    if (b.kind === 'hall' || b.kind === 'library') body += label('research', 'research', 'quill', 'secondary');
    if (b.kind === 'market' || b.kind === 'dock') body += label('trade', 'trade', 'scales', 'secondary');
    if (possible) {
      if (b.level < R.ageLimit(g)) {
        body += `<div class="upgrade-preview">${row(t('nextLevel'), yieldOf({ ...b, level: b.level + 1 }))}</div>`;
        body += job('upgrade', 'upgrade', 'upgrade', R.upgradeCost(g, b));
      } else
        body +=
          b.level === 4
            ? `<p>${t('maxLevel')}</p>`
            : btn('research', t('limit') + icon('right', 15), 'secondary');
      if (R.capacity(g) - R.housing(g, b) < g.pop) body += `<small>${t('full')}</small>`;
      else body += label('remove', 'demolish', 'trash', 'danger');
    }
  } else {
    const rest = g.cooldowns[k];
    if (rest) body += `<p>${t('readyIn', rest - g.turn)}</p>`;
    else
      body += job(
        'gather',
        type === 'ruin' ? 'excavate' : 'gather',
        'pick',
        null,
        'secondary',
        amount(R.harvest(g, c), null, true),
      );
    if (type === 'forest')
      body +=
        job('clear', 'clear', 'hammer', null, 'secondary', amount({ wood: rest ? 2 : 9 }, null, true)) +
        `<small>${t('clearHint')}</small>`;
    if (R.fits(g, c).length) {
      body += `<h3>${t('build')}</h3><div class="choices">`;
      for (const kind of R.fits(g, c)) {
        const need = R.unlock(g, kind),
          price = R.costOf(g, kind);
        body += btn(
          need ? 'research' : 'build',
          `${asset(kind, 34)}<div><b>${t(kind)}</b>${need ? `<small>${icon('lock', 11)} ${t(need)}</small>` : amount(price, g.stock)}</div>${icon('right', 15)}`,
          'choice' + (!need && !R.canPay(g, price) ? ' poor' : ''),
          `data-kind="${kind}"`,
        );
      }
      body += '</div>';
    }
  }
  if (citySite(g, c)) {
    const hint = foundingIssue(g, 0);
    body =
      job('foundCity', 'foundCity', 'castle', charterCost, 'secondary') +
      (hint === 'needSettlers' ? `<small>${t(hint)}</small>` : '') +
      body;
  }
  return (
    heading +
    `<div class="inspect-body">${!g.actions ? `<small class="negative">${t('noActions')}</small>` : ''}${body}</div>`
  );
}

export function positionHUD(state, controls, project, columns, onlyMarch = false) {
  const { world, g, selected } = state;
  for (const elem of $('points').children) {
    if (onlyMarch && elem.dataset.source === undefined) continue;
    const key = elem.dataset.plot,
      c = world.get(key),
      b = g.buildings[key];
    const type = R.ground(g, c);
    const march = elem.dataset.source !== undefined ? marchOf(g, +elem.dataset.source) : null;
    const lift = elem.dataset.lift;
    const location = march ? (columns?.get(march.from) ?? campaignPosition(g, world, march)) : null;
    const p = location
      ? controls.project(location.x, Math.max(0.1, relief(location.x, location.z)) + 4.2, location.z)
      : project(key, lift ? +lift : b ? 4.6 : type === 'forest' ? 3.2 : type.endsWith('Vein') ? 2.77 : 0.79);
    elem.hidden = !p?.visible || !!(lift && (p.y < 25 || p.x < 48 || p.x > innerWidth - 48));
    if (p?.visible) elem.style.transform = `translate(${p.x}px,${p.y}px)`;
  }
  if (!onlyMarch) drawMap($('map-surface'), g, world, controls.look, controls.distance, controls.yaw, selected);
}

export function tooltip(state, el) {
  const { t, g, world, preview } = state,
    { amount } = format(t),
    d = el.dataset;
  if (d.action === 'empire') return t('empireHint');
  if (d.action === 'diplomacy') return t('embassyHint');
  if (d.action === 'embassy' && d.realm) return rulerTip(state, +d.realm);
  if (d.action === 'military') return t('military');
  if (d.kind && R.buildable.includes(d.kind) && ['plan', 'build', 'research'].includes(d.action)) {
    const kind = d.kind,
      req = R.unlock(g, kind);
    const c = world.get(state.selected);
    const exact = c && R.fits(g, c).includes(kind);
    const b = { kind, level: 1 },
      cost = R.costOf(g, kind);
    return `<strong>${t(kind)} · ${t(terrainFor(kind))}</strong><p>${t(kind + 'Desc')}</p>
      ${exact ? amount({ ...R.rates(g, c, b), people: R.housing(g, b) }, null, true) : ''}
      <div class="row">${t('cost')}${amount(cost, g.stock)}</div>
      ${req ? `<small>${icon('lock', 12)} ${t('needs')} ${t(req)}</small>` : ''}`;
  }
  if (d.resource) {
    const k = d.resource;
    return `<b>${t(k)} · ${k === 'people' ? g.pop + '/' + R.capacity(g) : g.stock[k]}</b><p>${t(k + 'Info')}</p>`;
  }
  if (d.plot && d.lift) return el.getAttribute('aria-label');
  if (d.plot && d.action === 'inspect' && g.buildings[d.plot])
    return t('canImprove') + ' · ' + t(g.buildings[d.plot].kind);
  if (d.plot) return tileTip(state, d.plot);
  if (d.action === 'turn') return t('turnHint');
  if (d.action === 'task') {
    const next = !g.victory && R.progress(g).find((obj) => !g.claims.includes(obj.key));
    if (next && next.target && Object.keys(next.reward).length)
      return `<div class="row">${t('reward')}${amount(next.reward, null, true)}</div>`;
    return t('winPaths');
  }
  if (d.action === 'plan' && preview) return t('place');
  return d.label ? t(d.label) : '';
}
export function tileTip(state, key) {
  const { g, world, t, preview } = state,
    c = world.get(key);
  if (!c) return '';
  const i = foreign(g, key);
  if (Object.hasOwn(g.politics.cities, key)) {
    const city = districts(g, world, i).find((c) => c.key === key);
    return `<strong>${cityName(t, city)} · ${t(city.main ? 'capital' : 'city')}</strong><small>${t('realm' + i)} · ${cityStats(t, city)}</small>`;
  }
  if (i) {
    const r = town(g, i),
      p = pair(g, 0, i),
      b = r.buildings[key];
    return `<strong>${t('realm' + i)}${p ? ' · ' + t(p.pact) : ''}</strong><small>${t(b?.kind || R.ground(r, c))} ${b ? t('lv', b.level) : ''}</small>`;
  }
  const b = g.buildings[key],
    type = R.ground(g, c),
    { amount } = format(t);
  let title = t(b?.kind || type);
  let extra = b ? t('lv', b.level) : c.wet ? t('riverside') : '';
  let yields = b ? R.rates(g, c, b) : R.harvest(g, c);
  if (preview === 'foundCity' && citySite(g, c))
    return `<strong>${t('foundCity')}</strong><small>${t('newLand')}</small>${amount(charterCost, g.stock)}`;
  if (preview === 'annex' && available(c, g, preview)) {
    extra = t('cost');
    yields = R.claimCost(c);
    return `<div class="tile-tip"><strong>${title}</strong><small>${extra}</small>${amount(yields, g.stock)}</div>`;
  }
  if (preview && available(c, g, preview) && R.buildable.includes(preview)) {
    const plan = { kind: preview, level: 1 };
    title = t(preview);
    extra = t(type);
    yields = { ...R.rates(g, c, plan), people: R.housing(g, plan) };
  } else if (!R.owns(g, c)) {
    extra = t('outside');
    yields = {};
  } else if (g.cooldowns[key]) {
    extra = t('restShort');
    yields = {};
  }
  return `<div class="tile-tip"><strong>${title}</strong>${extra ? `<small>${extra}</small>` : ''}${amount(yields, null, true)}</div>`;
}
