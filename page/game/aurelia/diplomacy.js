import * as R from './rules.js';
import { cityName } from './empire-i18n.js';
import { cityStats, cityEvent, succession, siegePreview } from './empire.js';
import { districts } from './cities.js';
import * as D from './realms.js';
import * as treaties from './treaties.js';
import { $, asset, icon, format, signed, escapeText, terrainIcon } from './ui.js';

const name = (t, i) => t('realm' + i);
const banner = (i) => `style="--flag:${D.banners[i].color}"`;
const buttonId = (i) => `data-realm="${i}"`;
const portrait = (i) => `<i aria-hidden="true" class="portrait portrait-${i}" ${banner(i)}></i>`;
const flag = (t, i) =>
  `<span class="flag-name" ${banner(i)}>${icon(D.banners[i].mark, 15)}${name(t, i)}</span>`;
const stateIcon = { alliance: 'handshake', war: 'swords', peace: 'spring' };
const pactName = (g, p, t) => (p.truce > g.turn ? t('truce', p.truce) : t(p.pact));
const badge = (g, p, t) =>
  `<span class="pact pact-${p.pact}">${icon(stateIcon[p.pact], 15)}${pactName(g, p, t)}</span>`;
const trust = (n) => `<b class="${n < 0 ? 'negative' : 'positive'}">${signed(n)}</b>`;
const militaryIcon = (value) => `<span class="strength">${icon('shield', 15)}${value}</span>`;
const siteLabel = (t, g, w, i, key) => {
  const c = w.get(key),
    r = D.town(g, i),
    building = r.buildings[key];
  const label =
    building?.kind === 'hall'
      ? cityName(t, g.politics.cities[key]) + ' · ' + t(key === D.capital(g, i) ? 'capital' : 'city')
      : t(building?.kind || R.ground(r, c));
  return `${label} (${c.q}, ${c.r})`;
};
const opIcons = {
  exchange: 'route',
  route: 'cart',
  gift: 'gift',
  ally: 'handshake',
  renounce: 'close',
  war: 'swords',
  peace: 'spring',
  hire: 'plus',
  fortify: 'shield',
  march: 'swords',
  recall: 'undo',
  mediate: 'scales',
  summon: 'task',
  accept: 'check',
  decline: 'close',
};
const battles = ['repelled', 'captured', 'siegeWon', 'cityTaken'];
const conflict = ['war', 'renounce', 'summon'];
export const confirmOps = conflict;
export function firstContact(g) {
  return (
    D.atRisk(g, 0)[0]?.from || g.politics.letters[0]?.from || D.relations(g, 0, 'war')[0] || D.rivals(g)[0] || 0
  );
}
export function embassy(g, i) {
  const trade = D.banners[i];
  return { i, give: trade.wants, get: trade.exports, size: D.army(g, 0).army, site: null };
}
export function newsText(t, e) {
  if (e.key === 'cityTaken' || e.key === 'cityFounded') return cityEvent(t, e);
  if (e.key === 'envoy' && e.kind === 'arms') return t('callToArms', name(t, e.a), name(t, e.enemy));
  return t(e.key, name(t, e.a), e.key === 'foreignAge' ? t('age' + e.age) : name(t, e.b));
}

export function foreignHUD({ g, t, preview, selected }) {
  const { btn } = format(t);
  const letters = g.politics.letters;
  $('letter-count').hidden = !letters.length;
  $('letter-count').textContent = letters.length;
  $('diplomacy').setAttribute(
    'aria-label',
    t('diplomacy') + (letters.length ? ' · ' + t('invitation') + ' ' + letters.length : ''),
  );
  $('courts').innerHTML =
    !D.alive(g, 0) || !D.rivals(g).length
      ? ''
      : idsRow() +
        btn(
          'military',
          militaryIcon(D.army(g, 0).army),
          'muster plaque',
          `aria-label="${t('military')}" data-label="military"`,
        );
  function idsRow() {
    return D.rivals(g)
      .map((i) => {
        const p = D.pair(g, 0, i),
          offer = treaties.letter(g, i);
        const sign = offer ? 'letter' : p.pact !== 'peace' ? stateIcon[p.pact] : p.route ? 'cart' : null;
        return btn(
          'embassy',
          portrait(i) + (sign ? `<i class="edict ${offer ? 'new' : p.pact}">${icon(sign, 12)}</i>` : ''),
          'ruler',
          `${buttonId(i)} aria-label="${name(t, i)} · ${offer ? t('invitation') : pactName(g, p, t)}"`,
        );
      })
      .join('');
  }
  const headline = $('front');
  if (!D.alive(g, 0)) {
    headline.hidden = true;
    return;
  }
  const danger = D.atRisk(g, 0).sort((a, b) => a.due - b.due)[0];
  const event = g.politics.news.find((e) => e.turn === g.turn && (!e.a || !e.b) && battles.includes(e.key));
  const war = D.relations(g, 0, 'war')[0],
    pending = letters[0],
    expedition = D.marchOf(g, 0);
  const conquest = g.politics.news.find((e) => e.turn === g.turn && e.key === 'cityTaken' && e.a && e.b);
  const important =
    conquest ||
    g.politics.news.find(
      (e) =>
        e.turn === g.turn &&
        e.a &&
        e.b &&
        ['declaration', 'siegeWon', 'allied', 'peaceSigned', 'cityFounded'].includes(e.key),
    );
  headline.hidden = !!(preview || selected) || !(danger || event || war || pending || important);
  if (!headline.hidden) {
    const id = danger?.from || expedition?.to || war || pending?.from;
    const text = danger
      ? D.isCity(g, danger.site)
        ? t('cityInDanger', cityName(t, g.politics.cities[danger.site]), danger.due)
        : t('incoming', name(t, danger.from), danger.due)
      : event
        ? newsText(t, event)
        : expedition
          ? t('destination', name(t, expedition.to)) + ' · ' + t('turn', expedition.due)
          : war
            ? t('war') + ' · ' + name(t, war)
            : conquest?.eliminated
              ? succession(g, t, conquest)
              : pending?.kind === 'arms'
                ? t('callToArms', name(t, pending.from), name(t, pending.enemy))
                : pending
                  ? t('envoy', name(t, pending.from))
                  : newsText(t, important);
    headline.dataset.action = danger
      ? 'military'
      : event
        ? 'dispatches'
        : war
          ? 'military'
          : pending && !conquest?.eliminated
            ? 'embassy'
            : 'dispatches';
    headline.dataset.realm = String(id || firstContact(g));
    headline.classList.toggle('alarm', !!danger);
    headline.innerHTML =
      icon(danger || war ? 'swords' : pending ? 'letter' : 'scroll', 15) +
      `<span>${text}</span>` +
      icon('right', 14);
  }
}
export function citySigns({ g, t, preview }) {
  if (preview) return '';
  const { btn } = format(t);
  const signs = [];
  for (const i of D.living(g)) {
    const r = D.army(g, i),
      p = i ? D.pair(g, 0, i) : null;
    const keys = D.seats(g, i);
    for (const key of keys) {
      if (!i && keys.length === 1 && key === '0,0') continue;
      const main = key === r.capital;
      const city = cityName(t, g.politics.cities[key]);
      signs.push(
        btn(
          'inspect',
          icon(main ? 'crown' : 'castle', 15) + `<b>${city}</b>` + (main ? militaryIcon(r.army) : ''),
          'badge city-sign ' + (p?.pact || '') + (i ? '' : ' own-city'),
          `data-plot="${key}" data-lift="${10.35 + D.town(g, i).buildings[key].level * 0.6}" ${banner(i)} aria-label="${city} · ${name(t, i)} · ${t(main ? 'capital' : 'city')}"`,
        ),
      );
    }
  }
  for (const m of g.politics.marches) {
    signs.push(
      btn(
        m.from && m.to ? 'worldAffairs' : 'military',
        icon('swords', 14) + m.size + ' · ' + t('turn', m.due),
        'badge battle-sign',
        `data-plot="${m.site}" data-source="${m.from}" ${buttonId(m.from || m.to)} ${banner(m.from)} aria-label="${t('incoming', name(t, m.from), m.due)}"`,
      ),
    );
  }
  return signs.join('');
}

export function rulerTip({ g, t }, i) {
  const p = D.pair(g, 0, i),
    r = D.army(g, i);
  return `<div class="row">${flag(t, i)} ${badge(g, p, t)}</div>
    <small>${t('leader' + i)} · ${t('age' + r.age)} · ${militaryIcon(r.army)}</small>
    <small>${t('trust')} ${trust(p.trust)} ${treaties.letter(g, i) ? ' · ' + t('invitation') : ''}</small>`;
}
export function foreignTile({ g, t, world }, c, i) {
  const { btn } = format(t),
    r = D.army(g, i),
    p = D.pair(g, 0, i);
  const b = r.buildings[c.key],
    core = c.key === r.capital,
    war = p?.pact === 'war';
  const info = b ? asset(b.kind, 29) + t('level', b.level) : asset(terrainIcon(R.ground(r, c)), 26);
  const canAttack = war && D.isFrontier(g, world, i, c.key);
  const strength = p ? D.defense(g, world, i, 0, c.key).strength : null;
  const city = b?.kind === 'hall' ? districts(g, world, i).find((d) => d.key === c.key) : null;
  return `<div class="inspect-title">${portrait(i)}<div><h2>${name(t, i)}</h2><small>${t('leader' + i)} · ${t('age' + r.age)}</small></div>
    ${btn('cancel', icon('close', 17), 'icon-only', `aria-label="${t('close')}"`)}</div>
    <div class="inspect-body">
      ${p ? `<div class="row">${badge(g, p, t)}<span>${t('trust')} ${trust(p.trust)}</span></div>` : ''}
      <div class="row"><strong>${siteLabel(t, g, world, i, c.key)}</strong><small>${info}</small></div>
      ${city ? `<div class="row">${t('city')}${cityStats(t, city)}</div>` : ''}
      ${p ? `<div class="row">${t('defense')}${militaryIcon(strength)}</div>` : ''}
      ${canAttack ? btn('military', icon('swords', 16) + t('campaign'), 'primary', `${buttonId(i)} data-key="${c.key}"`) : ''}
      ${p ? btn('embassy', icon('treaty', 16) + t(war ? 'diplomacy' : 'approach'), war ? 'secondary' : 'primary', buttonId(i) + ` data-key="${c.key}"`) : ''}
      ${btn('empire', icon('castle', 16) + t('listCities'), 'secondary', `data-key="${city ? c.key : r.capital}"`)}
      ${core ? '' : btn('locate', icon('map', 16) + t('locateCapital'), 'secondary', `data-key="${r.capital}"`)}
    </div>`;
}

export function mapLegend({ g, t }) {
  return `<div class="realm-legend">${D.living(g)
    .map((i) => format(t).btn('locate', flag(t, i), '', `data-key="${D.capital(g, i)}"`))
    .join('')}</div><small>${t('mapKey')}</small>`;
}
export function commandOf(el) {
  return JSON.parse(el.dataset.command);
}
export function dipPanel(state, sub) {
  const { t, g, world: w, dip } = state;
  const { btn, amount } = format(t);
  const { i, give, get } = dip;
  const r = D.army(g, i),
    p = D.pair(g, 0, i),
    home = D.army(g, 0);
  const check = (cmd) => R.check(g, w, cmd);
  const act = (op, body, cls = 'secondary', fields = {}) => {
    const cmd = { op, target: i, ...fields };
    const error = check(cmd);
    return btn(
      'foreign',
      icon(opIcons[op], 16) + body,
      cls,
      `data-op="${op}" data-command="${escapeText(JSON.stringify(cmd))}" ${error ? 'disabled title="' + t(error) + '"' : ''}`,
    );
  };
  const feedback = dip.notice
    ? `<div role="status" id="dip-status" class="${dip.error ? 'negative' : 'positive'}">${icon(dip.error ? 'lock' : 'check', 14)}${dip.notice}</div>`
    : '';
  function confirmation(cmd) {
    const request = cmd.op === 'accept',
      war = request || cmd.op === 'war';
    const target = request ? cmd.enemy : cmd.target;
    const title = request
      ? 'helpAlly'
      : war
        ? 'confirmWar'
        : cmd.op === 'renounce'
          ? 'confirmBreak'
          : 'confirmCall';
    const detail = war ? 'warRisk' : cmd.op === 'renounce' ? 'breakRisk' : 'callRisk';
    const notes = [];
    if (war) {
      const guard = D.defense(g, w, target, 0, D.capital(g, target));
      notes.push(
        t('capitalGuard') +
          ' ' +
          militaryIcon(guard.strength) +
          ' · ' +
          t('cities') +
          ' ' +
          D.seats(g, target).length,
      );
      if (guard.allies.length) notes.push(t('aid') + ' ' + guard.allies.map((j) => flag(t, j)).join(' '));
      const route = D.pair(g, 0, target).route;
      if (route) notes.push(t('returnedGoods') + ' ' + amount({ [route.give]: route.left * route.pay }));
      if (request) notes.push(t('helpBonus', name(t, cmd.target)));
    }
    return `<div class="dip-confirm">${portrait(target)}
      <h3>${t(title, name(t, target), request ? name(t, cmd.target) : cmd.enemy ? name(t, cmd.enemy) : '')}</h3><p>${t(detail)}</p>
      ${notes.map((n) => '<small class="dip-flex">' + n + '</small>').join('')}
      <div class="confirm">${btn('cancelOrder', t('cancel'), 'secondary')}${btn('confirmOrder', icon(opIcons[war ? 'war' : cmd.op], 17) + t('yesConfirm'), 'primary')}</div></div>`;
  }
  function proposal() {
    const offer = treaties.letter(g, i);
    if (!offer) return '';
    const trade = offer.kind === 'exchange',
      arms = offer.kind === 'arms';
    const { pay, take } = trade ? D.quote(g, 0, i, offer.give, offer.get) : {};
    const text = trade
      ? `${t('youGive')} ${amount({ [offer.give]: pay }, g.stock)} ${icon('right', 14)} ${t('youGet')} ${amount({ [offer.get]: take })}`
      : arms
        ? t('callToArms', name(t, i), name(t, offer.enemy))
        : t(offer.kind === 'ally' ? 'allyOffer' : 'peaceOffer');
    const error = check({ op: 'accept', target: i });
    return `<section class="dip-block offer">
      <div class="row"><h3>${icon('letter', 16)} ${t('invitation')}</h3><small>${t('replyBy', offer.until)}</small></div>
      <div class="dip-row"><div class="dip-flex">${text}</div><div class="dip-flex">${act('accept', t(arms ? 'joinWar' : 'accept'), arms ? 'danger' : 'primary', arms ? { enemy: offer.enemy } : {})}${act('decline', t('decline'))}</div></div>
      ${error ? '<small class="negative">' + t(error) + '</small>' : ''}</section>`;
  }

  function diplomacy() {
    const row = D.rivals(g)
      .map((j) => {
        const relation = D.pair(g, 0, j),
          invite = treaties.letter(g, j);
        return btn(
          'embassy',
          portrait(j) +
            `<span><strong>${name(t, j)}</strong><small>${invite ? icon('letter', 14) + t('invitation') : t(relation.pact) + ' ' + signed(relation.trust)}</small></span>`,
          'dip-leader',
          `${buttonId(j)} ${banner(j)} aria-pressed="${i === j}"`,
        );
      })
      .join('');
    return `<div class="leader-row">${row}</div><div class="embassy-layout">
      <section class="profile" ${banner(i)}>
        ${portrait(i)}<div class="profile-copy">
          <h3>${t('leader' + i)} · ${name(t, i)}</h3><small>${t(D.banners[i].trait)}</small>
          <p>“${t(p.pact === 'war' ? 'warMotto' : 'motto' + i)}”</p>
          <div class="dip-flex census">${asset('people', 20)}${r.pop} ${militaryIcon(r.army)} ${icon('map', 16)}${r.owned.length} ${icon('castle', 16)}${D.seats(g, i).length}</div>
          <small>${t('age' + r.age)}</small>
        </div>
        ${btn('empire', icon('castle', 15) + t('listCities'), 'secondary', `data-key="${r.capital}"`)}
        ${btn('locate', icon('map', 15) + t('locateCapital'), 'secondary', `data-key="${r.capital}"`)}
      </section>
      <div class="dip-stack">${proposal()}${relations()}${p.pact === 'war' ? conflictOptions() : commerce()}</div>
    </div>`;
  }
  function relations() {
    const allied = p.pact === 'alliance',
      war = p.pact === 'war';
    const cost = treaties.terms(g, i);
    const hint = war
      ? cost.gold
        ? t('cost') + ' ' + amount(cost, g.stock)
        : t('freePeace')
      : allied
        ? t('allianceBonus')
        : t('allianceGoal', D.allianceTrust);
    const needed = R.shortage(g, D.giftCost);
    return `<section class="dip-block">
      <div class="row"><h3>${t('diplomaticState', name(t, i))}</h3>${badge(g, p, t)}</div>
      <div class="trust-line"><span>${t('trust')} ${trust(p.trust)}</span>
      <div class="trust-bar"><i style="left:${50 + Math.min(0, p.trust / 2)}%;width:${Math.abs(p.trust / 2)}%;background:var(${p.trust < 0 ? '--negative' : '--positive'})"></i></div><small>${hint}</small></div>
      <div class="dip-row">
      ${
        war
          ? act('peace', t('offerPeace') + amount(cost, g.stock), 'primary') +
            btn(
              'military',
              icon('swords', 16) + t('campaign'),
              'secondary',
              buttonId(i) + (dip.site ? ` data-key="${dip.site}"` : ''),
            )
          : act('gift', t('gift') + amount(D.giftCost, g.stock) + ' <small>+16</small>') +
            (allied
              ? act('renounce', t('renounce'), 'secondary danger')
              : act('ally', t('ally'), p.trust >= D.allianceTrust ? 'primary' : 'secondary') +
                act('war', t('declareWar'), 'danger'))
      }
      </div>
      ${!war && (p.gift === g.turn || needed.gold) ? `<small>${p.gift === g.turn ? t('giftLimit') : t('missing') + ' ' + amount(needed)}</small>` : ''}
    </section>`;
  }
  function conflictOptions() {
    const allies = D.relations(g, 0, 'alliance');
    const threats = g.politics.marches.filter(
      (m) => (m.to === 0 && m.from === i) || (m.to === i && m.from === 0),
    );
    return `<section class="dip-block"><h3>${icon('swords')}${t('war')}</h3><p>${t('embargo')}</p>
      ${threats.map((m) => movement(m)).join('')}
      ${allies
        .map((ally) => {
          const cmd = { target: ally, enemy: i },
            reason = check({ op: 'summon', ...cmd });
          return `<div class="dip-row">${act('summon', t('callAlly', name(t, ally)), 'secondary', cmd)}${reason ? '<small>' + t(reason) + '</small>' : ''}</div>`;
        })
        .join('')}
      ${!threats.length && !allies.length ? '<small>' + t('siegePrize') + '</small>' : ''}
      </section>`;
  }
  function commerce() {
    if (p.route) {
      const { give, get, pay, take, left } = D.freight(p, 0);
      return `<section class="dip-block route-block"><div class="row"><h3>${icon('cart', 17)}${t('activeRoute')}</h3><b class="positive">${t('deliveryLeft', left)}</b></div>
        <div class="dip-row">${t('reserved')} ${amount({ [give]: pay * left })}</div>
        <div class="dip-row">${t('incomeTurn')} ${amount(R.add({ [get]: take }, { gold: 1 }), null, true)}</div>
        <div class="dip-flex">${btn('followCart', icon('follow', 16) + t('watchCart'), 'secondary', `data-from="0" data-to="${i}"`)}${btn('map', icon('map', 16) + t('locateSite'), 'secondary')}</div></section>`;
    }
    const { pay, take } = D.quote(g, 0, i, give, get);
    const error = check({ op: 'exchange', target: i, give, get }),
      routeError = check({ op: 'route', target: i, give, get });
    const requires = { [give]: pay * treaties.duration };
    function selector(k, field, label, n, total) {
      return `<div class="commodity">
        <label for="${field}">${t(label)} <small>${t('stock')} · ${total}</small></label>
        <div class="dip-flex">${asset(k, 28)}<strong class="${total < n ? 'negative' : ''}">${n}</strong>
        <select id="${field}" data-dip="${field}">${D.cargo.map((x) => `<option value="${x}" ${k === x ? 'selected' : ''}>${t(x)}</option>`).join('')}</select></div></div>`;
    }
    return `<section class="dip-block commerce">
      <div class="row"><h3>${icon('scales', 17)}${t('deal')}</h3><small>${error ? t(error) : t('trust') + ' +8'}</small></div>
      <div class="barter">${selector(give, 'give', 'youGive', pay, g.stock[give])}
        ${btn('flip', icon('route', 18), 'secondary', `aria-label="${t('exchange')}"`)}
        ${selector(get, 'get', 'youGet', take, r.stock[get])}</div>
      ${act('exchange', t('priceNow'), 'primary wide', { give, get })}
      <div class="long-trade">
        <div><small>${t('routeTerms', treaties.duration)}</small>
        <strong>${t('cost')} ${amount(requires, g.stock)} · ${t('trust')} +12</strong>
        ${routeError && routeError !== error ? `<small class="negative">${t(routeError)}</small>` : ''}</div>
        ${act('route', t('route'), 'secondary', { give, get })}
      </div>
    </section>`;
  }
  function movement(m) {
    const incoming = m.to === 0,
      own = m.from === 0;
    const text = incoming ? t('incoming', name(t, m.from), m.due) : t('destination', name(t, m.to));
    const guard = D.defense(g, w, m.to, m.from, m.site);
    const defense = guard.strength;
    return `<div class="dip-row movement">
      <div><strong class="${incoming ? 'negative' : ''}">${text}</strong>
        <small>${siteLabel(t, g, w, m.to, m.site)} · ${t('turn', m.due)}</small>
        ${incoming && guard.core && D.seats(g, 0).length === 1 ? `<small class="negative">${t('siegeWarning')}</small>` : ''}
        <div class="dip-flex">${icon('swords', 15)} ${D.offense(g, w, m.from, m.to, m.site, m.size)} ${icon('right', 12)} ${militaryIcon(defense)}</div>
      </div>
      <div class="dip-flex">${btn('followArmy', icon('follow', 16) + t('watchArmy'), 'secondary', `data-army="${m.from}"`)}
      ${own ? act('recall', t('recall')) : btn('embassy', t('diplomacy'), 'secondary', buttonId(m.from))}</div></div>`;
  }
  function military() {
    const danger = D.atRisk(g, 0),
      away = D.marchOf(g, 0);
    const n = D.recruits(g, 0),
      guard = D.fort(g, 0);
    const wars = D.relations(g, 0, 'war');
    const levy = act(
      'hire',
      t('hire') + (n ? ' +' + n : '') + amount(D.hireCost, g.stock),
      n ? 'primary' : 'secondary',
    );
    const fortify = act(
      'fortify',
      t(guard ? 'guarded' : 'fortify') + (guard ? '' : ' +4') + amount(D.fortCost, g.stock),
    );
    const notes = [];
    if (!g.actions) notes.push(t('noActions'));
    else if (!n) notes.push(t('armyFull'));
    if (guard) notes.push(t('fortLeft', home.fortUntil - 1));
    return `<section class="dip-block army-actions">
      <div class="row"><h3>${icon('shield')}${t('guards')} ${home.army}/${D.sizeLimit(g, 0)}</h3>
      <small>${t('actions')} · ${icon('hammer', 14)} ${g.actions}</small></div>
      <div class="enlist">${levy}${fortify}</div>
      ${notes.length ? `<small>${notes.join(' · ')}</small>` : ''}
      </section>
      ${danger.length ? '<section class="dip-block danger-block">' + danger.map(movement).join('') + '</section>' : ''}
      ${away ? '<section class="dip-block">' + movement(away) + '</section>' : wars.length ? campaign(wars) : peaceful()}
    `;
  }
  function peaceful() {
    return `<section class="dip-block"><h3>${icon('spring', 17)} ${t('noWar')}</h3>
      <div class="army-directory">${D.rivals(g)
        .map((j) => {
          const r = D.town(g, j);
          return btn(
            'embassy',
            portrait(j) +
              `<strong>${name(t, j)}</strong>${militaryIcon(r.army)}${badge(g, D.pair(g, 0, j), t)}${icon('right', 14)}`,
            'secondary',
            buttonId(j),
          );
        })
        .join('')}</div></section>`;
  }
  function campaign(wars) {
    const enemy = wars.includes(i) ? i : wars[0],
      opponent = D.army(g, enemy);
    const targets = opponent.owned
      .filter((k) => D.isFrontier(g, w, enemy, k))
      .sort((a, b) => Number(D.isCity(g, b)) - Number(D.isCity(g, a)));
    const key = targets.includes(dip.site) ? dip.site : opponent.capital;
    const size = Math.min(home.army, dip.size || home.army);
    const { strength, allies, core } = D.defense(g, w, enemy, 0, key);
    const attack = D.offense(g, w, 0, enemy, key, size);
    const support = D.siegeAid(g, w, 0, enemy, key);
    const cost = D.provisions(size),
      cmd = { target: enemy, key, size };
    const reason = check({ op: 'march', ...cmd });
    const origin = D.baseFor(g, w, 0, key);
    const arrival = g.turn + D.travel(w, origin, key);
    return `<div class="campaign-layout">
     <div class="war-map"><canvas width="800" height="800" id="war-map" data-site="${key}" data-enemy="${enemy}" aria-label="${t('target')} · ${siteLabel(t, g, w, enemy, key)}"></canvas><small>${t('originCity', cityName(t, g.politics.cities[origin]))} · ${t('targetKey')}</small></div>
     <section class="dip-block">
       <div class="dip-row"><h3>${icon('swords', 17)} ${t('campaign')}</h3><select data-dip="enemy" aria-label="${t('activeWars')}">${wars.map((j) => `<option value="${j}" ${j === enemy ? 'selected' : ''}>${name(t, j)}</option>`).join('')}</select>
       ${btn('embassy', icon('treaty', 16) + t('diplomacy'), 'secondary', buttonId(enemy))}</div>
       <div class="row"><label for="war-site">${t('target')}</label><select id="war-site" data-dip="site">${targets.map((k) => `<option value="${k}" ${k === key ? 'selected' : ''}>${siteLabel(t, g, w, enemy, k)} · ${D.defense(g, w, enemy, 0, k).strength}</option>`).join('')}</select></div>
       <div class="row"><label for="army-size">${t('troops')}</label><select id="army-size" data-dip="size" ${!home.army ? 'disabled' : ''}>${Array.from(
         { length: home.army },
         (_, idx) => home.army - idx,
       )
         .map((n) => `<option value="${n}" ${n === size ? 'selected' : ''}>${n} / ${home.army}</option>`)
         .join('')}</select>
       <small>${t('arrival', arrival)}</small></div>
       <div class="duel"><strong>${t('attack')} ${icon('swords', 17)} ${attack}</strong>${icon('right', 14)}<strong>${militaryIcon(strength)} ${t('defense')}</strong></div>
       <small><b class="${attack > strength ? 'positive' : 'negative'}">${t(attack > strength ? 'stronger' : 'weaker')}.</b> ${t('tiesDefend')}</small>
       ${core ? `<small>${t('supplyBonus', support)}</small>` : ''}
       ${allies.length ? `<small>${t('aid')} · ${allies.map((a) => name(t, a)).join(', ')}</small>` : ''}
       ${core ? siegePreview(t, g, w, enemy, key) : `<small>${t('frontierPrize')}</small>`}
       <small class="${size === home.army ? 'negative' : ''}">${t('guardRemaining', home.army - size)}</small>
       ${act('march', t('march') + amount(cost, g.stock), 'primary wide', cmd)}
       ${reason ? `<small class="negative">${t(reason)}</small>` : ''}
     </section>
    </div>`;
  }

  function politics() {
    const others = g.politics.pairs.filter((p) => p.a !== 0);
    const order = { war: 0, alliance: 1, peace: 2 };
    return `<div class="world-layout">
      <div class="war-map"><canvas id="treaty-map" width="800" height="800" aria-label="${t('map')}"></canvas>${mapLegend(state)}</div>
      <div class="dip-stack">
        ${g.politics.marches.length ? `<h3>${t('campaigns')}</h3>` : ''}
        ${g.politics.marches
          .map((m) =>
            btn(
              'followArmy',
              flag(t, m.from) +
                icon('swords', 14) +
                flag(t, m.to) +
                '<small>' +
                t('turn', m.due) +
                '</small>' +
                icon('follow', 16),
              'secondary watch-army',
              `data-army="${m.from}" title="${t('watchArmy')}"`,
            ),
          )
          .join('')}
        <div class="row"><h3>${t('treaties')}</h3>${btn('empire', icon('castle', 15) + t('listCities'), 'secondary', 'data-all')}</div>
        ${!others.length ? `<small>${t(D.rivals(g).length ? 'noPacts' : 'united')}</small>` : ''}
        ${others
          .sort((a, b) => order[a.pact] - order[b.pact])
          .map((p) => {
            const { a, b } = p,
              fields = { target: a, enemy: b };
            const error = check({ op: 'mediate', ...fields });
            const action =
              D.alive(g, 0) && p.pact === 'war'
                ? `<div class="dip-row">${act('mediate', t('mediate') + amount(D.mediationCost, g.stock), 'secondary', fields)}<small>${t(error || 'mediateHint')}</small></div>`
                : '';
            const members = [a, b].map((j) =>
              D.alive(g, 0) ? btn('embassy', flag(t, j), '', buttonId(j)) : flag(t, j),
            );
            return `<section class="treaty"><div class="row">
            <div class="dip-flex">${members.join(icon('route', 13))}</div>
            <div class="dip-flex">${p.route ? btn('followCart', icon('cart', 17) + icon('follow', 14), 'secondary', `data-from="${a}" data-to="${b}" title="${t('watchCart')}" aria-label="${t('watchCart')} · ${name(t, a)} · ${name(t, b)}"`) : ''}${badge(g, p, t)} ${trust(p.trust)}</div></div>${action}</section>`;
          })
          .join('')}
      </div>
    </div>`;
  }
  function news() {
    const topics = {
      allTopics: () => true,
      cities: (e) => ['cityTaken', 'cityFounded'].includes(e.key),
      engagements: (e) => battles.includes(e.key),
      trade: (e) => ['newRoute', 'delivered', 'bartered', 'bestowed'].includes(e.key) || e.kind === 'exchange',
      treaties: (e) =>
        ['allied', 'renounced', 'peaceSigned', 'declaration', 'mediated', 'declined', 'envoy'].includes(e.key),
      military: (e) =>
        battles.includes(e.key) ||
        ['declaration', 'departed', 'recalled', 'fortified', 'mustered'].includes(e.key) ||
        e.kind === 'arms',
    };
    const options = (keys, selected) =>
      keys.map((k) => `<option value="${k}" ${k === selected ? 'selected' : ''}>${t(k)}</option>`).join('');
    const filter = `<div class="news-filter">
      <select data-dip="nation" aria-label="${t('allCourts')}">${options(['allCourts', ...D.all.map((j) => 'realm' + j)], dip.nation)}</select>
      <select data-dip="topic" aria-label="${t('allTopics')}">${options(Object.keys(topics), dip.topic)}</select>
    </div>`;
    return (
      filter +
      `<div class="dispatches">${
        g.politics.news
          .map((e, index) => {
            if (!topics[dip.topic || 'allTopics'](e)) return '';
            if (dip.nation && dip.nation !== 'allCourts') {
              const nation = Number(dip.nation.slice(5));
              if (
                ![e.a, e.b, e.enemy].includes(nation) &&
                !(battles.includes(e.key) && e.allies.includes(nation))
              )
                return '';
            }
            const item = e.a || e.b;
            const tile = w.get(e.site),
              location = tile ? `(${tile.q}, ${tile.r})` : '';
            const details = [];
            if (e.key === 'bartered' || e.key === 'newRoute')
              details.push(amount({ [e.give]: e.pay }) + icon('route', 14) + amount({ [e.get]: e.take }));
            if (e.key === 'departed') details.push(icon('swords', 14) + e.size + ' · ' + t('arrival', e.due));
            if (e.key === 'cityTaken') {
              const impact = succession(g, t, e);
              if (impact) details.push(impact);
              details.push(cityStats(t, e));
            }
            if (battles.includes(e.key)) {
              details.push(icon('swords', 14) + e.attack + ' ' + icon('right', 12) + militaryIcon(e.strength));
              details.push(t('casualties', e.lost, e.killed));
              if (e.gold || e.ore) details.push(t('spoil') + ' ' + amount({ gold: e.gold, ore: e.ore }));
              if (e.allies.length) details.push(t('aid') + ' · ' + e.allies.map((j) => name(t, j)).join(', '));
            }
            return `<div class="dispatch ${!e.a || !e.b ? 'personal' : ''}">
        <small>${t('turn', e.turn)}</small>
        ${item ? portrait(item) : asset('seal', 33)}
        <div><b>${newsText(t, e)}</b>${details.length ? `<small>${details.join(' · ')}</small>` : ''}</div>
        ${
          battles.includes(e.key)
            ? btn(
                'replayBattle',
                icon('play', 14) + t('replayBattle'),
                'secondary watch-battle',
                `data-event="${index}"`,
              )
            : tile
              ? btn('locate', icon('map', 14) + location, 'secondary', `data-key="${e.site}"`)
              : item && D.alive(g, 0) && D.alive(g, item)
                ? btn(
                    'embassy',
                    icon('right', 16),
                    'secondary',
                    `${buttonId(item)} aria-label="${name(t, item)}"`,
                  )
                : ''
        }</div>`;
          })
          .join('') || `<p>${t(g.politics.news.length ? 'noReports' : 'waitingNews')}</p>`
      }</div>`
    );
  }
  if (dip.confirm) return confirmation(dip.confirm);
  const observer = !D.alive(g, 0) || !D.rivals(g).length;
  if (observer && sub < 2) sub = 2;
  return `<div class="tabs foreign-tabs">${['embassies', 'military', 'worldAffairs', 'dispatches']
    .map((k, j) =>
      observer && j < 2
        ? ''
        : btn(
            'tab',
            icon(['treaty', 'swords', 'map', 'scroll'][j], 16) + t(k),
            '',
            `data-tab="${j}" aria-pressed="${sub === j}"`,
          ),
    )
    .join('')}</div>${feedback}${[diplomacy, military, politics, news][sub]()}`;
}

export function reviewHUD(e, t, g) {
  const status = e.key === 'cityTaken' ? succession(g, t, e) : '';
  const { btn, amount } = format(t);
  const head = (i) => (i ? portrait(i) : asset('seal', 41));
  return `<section class="plaque review-title">
    <div>${t('reenactment')} · ${t('turn', e.turn)} · ${e.key === 'cityTaken' ? cityName(t, e) : '(' + e.site.replace(',', ', ') + ')'}</div>
    <div class="duel-score">${head(e.a)}${flag(t, e.a)}<b>${e.attack}</b>${icon('swords', 21)}<b>${e.strength}</b>${flag(t, e.b)}${head(e.b)}</div>
    <div id="review-time"></div>
  </section>
  <section class="plaque review-end">
    <div class="review-copy" aria-live="polite">
      <strong>${newsText(t, e)}${status ? ' ' + status : ''}</strong>
      <small>${t('casualties', e.lost, e.killed)}${e.gold || e.ore ? ' · ' + t('spoil') + amount({ gold: e.gold, ore: e.ore }) : ''}</small>
    </div>
    <div class="dip-flex">${btn('replayAgain', icon('rotateR', 15) + t('replayAgain'), 'secondary')}${btn('stopReview', t('back') + icon('right', 15), 'primary')}</div>
  </section>`;
}

export function travelHUD({ from, to, trade }, t, g) {
  const { btn, amount } = format(t);
  const route = trade ? D.pair(g, from, to).route : null;
  const march = trade ? null : D.marchOf(g, from);
  const info = trade
    ? amount({ [route.give]: route.pay }) +
      icon('route', 14) +
      amount({ [route.get]: route.take }) +
      ' · ' +
      t('deliveryLeft', route.left)
    : icon('swords', 16) + ' ' + march.size + ' · ' + t('arrival', march.due);
  return `<section class="plaque review-title">
    <div class="duel-score">${flag(t, from)}${icon(trade ? 'cart' : 'swords', 19)}${flag(t, to)}</div>
    <div class="dip-flex">${info}</div>
  </section>
  <section class="plaque">
    ${btn('leaveCamera', icon('map', 15) + t('leaveCamera'), 'secondary')}
    ${btn('stopWatching', t('back') + icon('right', 15), 'primary')}
  </section>`;
}
