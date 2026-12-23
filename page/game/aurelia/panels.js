import { dipPanel, mapLegend } from './diplomacy.js';
import { empirePanel, aftermath } from './empire.js';
import { districts } from './cities.js';
import { cityName } from './empire-i18n.js';
import { routeIncome } from './realms.js';
import * as R from './rules.js';
import { $, asset, art, icon, format, signed, escapeText } from './ui.js';

export function panelContent(state, panel, sub) {
  const { g, t, settings } = state;
  const { amount, label, btn, progress } = format(t);
  const row = (a, b) => `<div class="row"><span>${a}</span>${b}</div>`;
  const headings = {
    diplomacy: 'diplomacy',
    empire: 'empire',
    defeat: 'defeat',
    conquest: 'conquest',
    council: 'council',
    age: 'entered',
    win: 'win',
    settings: 'settings',
    income: 'income',
    trade: 'trade',
    map: 'mapWide',
    research: 'research',
    goals: 'goals',
    newGame: 'newGame',
    remove: 'demolish',
    help: 'help',
  };
  $('dialog-title').textContent = t(headings[panel]);
  $('modal').dataset.panel = panel;
  $('modal').querySelector('.dialog-head [data-action="close"]').hidden = panel === 'council';
  $('modal').querySelector('.dialog-head [data-action="dipHelp"]').hidden =
    !['diplomacy', 'empire'].includes(panel) || !!state.dip?.confirm;
  const tabs = (keys, now) =>
    `<div class="tabs">${keys.map((key, index) => btn('tab', t(key), '', `data-tab="${index}" aria-pressed="${index === now}"`)).join('')}</div>`;
  const achievement = () => {
    const v = g.victory;
    return (
      art(g.age) +
      `<div class="achievement">${asset('seal', 56)}<div><h3>${t(panel === 'win' ? v : 'age' + g.age)}</h3>
      ${t('gen', R.generation(g))} · ${t('turn', g.turn)} · ${g.pop} ${t('people')}</div></div>
      ${
        panel === 'age'
          ? `<p>${t('building')} · ${R.buildable
              .filter((k) => !R.unlock(g, k))
              .map((k) => t(k))
              .join(' · ')}</p>`
          : ''
      }
      ${panel === 'win' ? aftermath(state, panel) : ''}
      ${btn('close', t('continue') + icon('right'), 'primary wide')}`
    );
  };
  function buildings() {
    const district = state.cityFilter && districts(g, state.world, 0).find((d) => d.key === state.cityFilter);
    const items = Object.entries(g.buildings)
      .filter(([key]) => !district || district.plots.includes(key))
      .map(([key, b]) => {
        const c = state.world.get(key);
        const ready = !R.check(g, state.world, { op: 'upgrade', key });
        const gains = R.rates(g, c, b),
          capacity = R.housing(g, b);
        const name =
          b.kind === 'hall'
            ? cityName(t, g.politics.cities[key])
            : b.kind === 'house'
              ? t('house' + b.level)
              : t(b.kind);
        const label = `<span><strong>${name}</strong>${ready ? '<span class="positive" title="' + t('canImprove') + '">' + icon('upgrade', 15) + '</span>' : ''}</span>`;
        const detail = `<small>${t('level', b.level)} · (${c.q}, ${c.r})</small>`;
        const returns = amount({ ...gains, people: capacity }, null, true);
        return {
          key,
          b,
          ready,
          html: btn(
            'locate',
            `${asset(b.kind, 38)}<div>${label}${detail}</div>${returns}${icon('right', 16)}`,
            'building-line',
            `data-key="${key}"`,
          ),
        };
      });
    items.sort(
      (a, b) => Number(b.ready) - Number(a.ready) || R.kinds.indexOf(a.b.kind) - R.kinds.indexOf(b.b.kind),
    );
    return `${district ? btn('empire', icon('left', 16) + cityName(t, district) + ' · ' + t('empire'), 'secondary', `data-key="${district.key}"`) : ''}<div class="row directory-top"><small>${icon('upgrade', 15)} ${t('canImprove')} · ${items.filter((v) => v.ready).length}</small><small>${t('incomeTurn')} / ${t('housing')}</small></div>
      <div class="directory">${items.map((v) => v.html).join('')}</div>`;
  }
  function income() {
    const { produced, upkeep, net, growth, cap, low } = R.balance(g, state.world);
    return `<div class="ledger"><table>
      <thead><tr>${['stock', 'production', 'use', 'net', 'ecoReport'].map((k) => `<th>${t(k)}</th>`).join('')}</tr></thead>
      <tbody>${R.resources
        .map(
          (k) => `<tr><td>${asset(k, 27)}${t(k)} <b>${g.stock[k]}</b></td>
        <td>${signed(produced[k])}</td><td>${upkeep[k] ? '-' + upkeep[k] : '–'}</td>
        <td class="${net[k] < 0 ? 'negative' : 'positive'}">${signed(net[k])}</td><td>${Math.max(0, g.stock[k] + net[k])}</td></tr>`,
        )
        .join('')}
        <tr><td>${asset('people', 27)}${t('people')} <b>${g.pop}/${cap}</b></td><td colspan="2">${t('growth')}</td><td>${signed(growth)}</td><td>${g.pop + growth}</td></tr>
      </tbody></table></div>
      ${low ? `<p class="negative">${t('hungry')}</p>` : ''}
      ${row(t('actions'), `<b>${g.actions}/${R.actionsPerTurn(g)}</b>`)}
      ${Object.keys(routeIncome(g, 0)).length ? row(t('diplomacy'), amount(routeIncome(g, 0), null, true)) : ''}
      ${row(t('territory'), `<b>${g.owned.length} / ${state.world.size}</b>`)}
      ${g.charter ? row(t('decree'), `<b>${t(g.charter)}</b>`) : ''}
      ${label('research', 'research', 'quill', 'secondary wide')}`;
  }
  function research() {
    const age = R.ageProgress(g),
      { rule, tech, homes, ready } = age || {};
    const ageBox = age
      ? `<section class="advance">
      <div>${progress(tech, 2, t('discoveries'))}${progress(g.pop, rule.pop, t('people'))}${progress(homes, rule.homes, t('ageHomes', rule.level))}</div>
      <div>${row(t('cost'), amount(rule.cost, g.stock))}
        ${btn('advance', icon('upgrade') + t('advance'), 'primary wide', ready ? '' : 'disabled')}
      </div></section>`
      : label('victory', 'winPaths', 'crown', 'primary wide');
    return `<div class="research-heading">${art(g.age)}<div><h3>${t('age' + g.age)}</h3>
        ${age ? `<small>${t('eraGoal')} · ${t('age' + (g.age + 1))}</small>` : ''}</div><span class="amount" title="${t('science')}">${asset('science', 30)}${g.stock.science}</span></div>
      ${ageBox}<p>${t('eraInfo')}</p>
      ${R.sciences
        .map(
          (techs, i) => `<section class="tier ${i > g.age ? 'future' : ''}">
        <h3>${i > g.age ? icon('lock', 14) : icon('quill', 14)}${t('age' + i)} <small>${techs.filter((k) => R.has(g, k)).length}/3</small></h3>
        <div class="research-cards">${techs
          .map((k) => {
            const known = R.has(g, k),
              locked = i > g.age,
              cost = R.researchCost[i];
            return btn(
              'learn',
              `<div class="row"><strong>${t(k)}</strong>${known ? icon('check', 15) : amount({ science: cost }, g.stock)}</div>
            <small>${t(k + 'Desc')}</small>`,
              known ? 'known' : '',
              `data-kind="${k}" ${known || locked || g.stock.science < cost ? 'disabled' : ''}`,
            );
          })
          .join('')}</div></section>`,
        )
        .join('')}`;
  }
  function charter() {
    return (
      art(g.age) +
      `<div class="row"><h3>${t('gen', R.generation(g))} · ${t('age' + g.age)}</h3>${t('turn', g.turn)}</div>
      <p>${t('choose')}</p><div class="council">${R.councilCards(g)
        .map((k) => {
          const name = {
            orchards: 'farm',
            builders: 'house',
            scholars: 'library',
            prospectors: 'mine',
            merchants: 'market',
            families: 'people',
          }[k];
          return btn(
            'choose',
            `${asset(name, 56)}<div><strong>${t(k)}</strong>${
              Object.keys(R.bonus[k]).length
                ? `<small>${t('incomeTurn')} ${amount(R.bonus[k], null, true)}</small>`
                : `<small>${t(k + 'Desc')}</small>`
            }</div>${icon('right')}`,
            'choice',
            `data-kind="${k}"`,
          );
        })
        .join('')}</div>`
    );
  }
  function trade() {
    if (!R.count(g, 'market'))
      return `<div class="market-place">${asset('market', 89)}<p>${t('openMarket')}</p>
      ${btn('plan', icon('hammer') + t('market') + amount(R.costOf(g, 'market'), g.stock), 'primary', 'data-kind="market"')}</div>`;
    return `<div class="row">${asset('market', 54)} ${amount({ gold: g.stock.gold })}</div>
      <p>${t(R.count(g, 'market', 2) ? 'fairDeal' : 'marketDeal')}</p>
      <div class="tradeTable">${R.goods
        .map((k) => {
          const buy = R.trade(g, k, false),
            sell = R.trade(g, k, true);
          return `<div class="exchange"><strong>${asset(k, 25)}${t(k)} ${g.stock[k]}</strong>${[buy, sell]
            .map((deal, index) =>
              btn(
                index ? 'sell' : 'buy',
                t(index ? 'sell' : 'buy') +
                  `<span>${amount(deal.cost, g.stock)}${icon('right', 15)}${amount(deal.gain)}</span>`,
                'secondary',
                `data-kind="${k}" ${R.canPay(g, deal.cost) ? '' : 'disabled'}`,
              ),
            )
            .join('')}</div>`;
        })
        .join('')}</div>`;
  }
  function chronicle() {
    const nav = tabs(['goalsList', 'winPaths', 'history'], sub);
    if (sub === 1)
      return (
        nav +
        `<p>${t('winText')}</p>${Object.entries(R.goals(g))
          .map(
            ([key, items]) =>
              `<section class="win-card">${asset({ stars: 'dome', prosperity: 'dock', metropolis: 'hall', concord: 'seal', dominion: 'forge' }[key], 63)}
      <div><h3>${t(key)}${g.victory === key ? icon('crown') : ''}</h3>${items.map(([n, total, name]) => progress(n, total, t(name))).join('')}</div></section>`,
          )
          .join('')}`
      );
    if (sub === 2)
      return (
        nav +
        `${label('dispatches', 'dispatches', 'scroll', 'secondary wide')}<ol class="history">${g.log.map((item) => `<li><small>${t('turn', item.turn)}</small><span>${t(item.key)}${item.detail ? ' · ' + escapeText(t(item.detail)) : ''}</span></li>`).join('')}</ol>`
      );
    return (
      nav +
      R.progress(g)
        .map((o) => {
          const done = g.claims.includes(o.key);
          return btn(
            'task',
            `${icon(done ? 'check' : 'task', 17)}<b>${t(o.key)}</b>${amount(o.reward, null, true)}<small>${Math.min(o.target, o.now)}/${o.target}</small>
        ${icon('right', 13)}`,
            'objective ' + (done ? 'done' : ''),
            `data-kind="${o.key}" ${done ? 'disabled' : ''}`,
          );
        })
        .join('')
    );
  }
  function options() {
    const select = (title, k, choices) =>
      `<label class="row">${t(title)}<select data-pref="${k}">${choices.map((v) => `<option value="${v}" ${settings[k] === v ? 'selected' : ''}>${t(v)}</option>`).join('')}</select></label>`;
    const slider = (k) =>
      `<label class="row">${t(k)}<input type="range" min="0" max="100" value="${settings[k]}" data-pref="${k}"></label>`;
    return `<div class="options">
      ${select('quality', 'quality', ['auto', 'high', 'eco'])}${select('lighting', 'light', ['day', 'dusk', 'night'])}
      ${select('weather', 'weather', ['clearSky', 'rain'])}
      <label class="row">${t('grid')}<input type="checkbox" data-pref="grid" ${settings.grid ? 'checked' : ''}></label>
      <div class="line"></div>
      <label class="row">${t('sound')}<input type="checkbox" data-pref="sound" ${settings.sound ? 'checked' : ''}></label>
      ${slider('music')}${slider('ambience')}${slider('effects')}
      ${document.fullscreenEnabled ? label('fullscreen', document.fullscreenElement ? 'exitFull' : 'fullScreen', 'expand', 'secondary wide') : ''}
      <div class="line"></div>
      <div class="row"><small>${t(state.saveStatus)}</small>${btn('newGame', t('newGame'), 'danger')}</div>
    </div>`;
  }
  function help() {
    const keys = [
      ['W A S D', 'pan'],
      ['Q E', 'rotate'],
      ['R F', 'tilt'],
      ['1 – 6', 'shortBuild'],
      ['G', 'grid'],
      ['M', 'mapWide'],
      ['V', 'diplomacy'],
      ['I', 'empire'],
      ['L', 'building'],
      ['T', 'research'],
      ['C', 'photo'],
      ['Home', 'center'],
      ['Enter', 'end'],
      ['Esc', 'cancel'],
      ['Ctrl / ⌘ Z', 'undo'],
      ['?', 'help'],
    ];
    return (
      tabs(['start', 'controls', 'terrain', 'diplomacy'], sub) +
      `<section class="help-body">` +
      [
        `${art(0)}<p>${t('advice0')}</p><p>${t('advice1')}</p><h3>${t('people')}</h3><p>${t('advice2')}</p>
         <h3>${t('research')}</h3><p>${t('advice3')}</p><p>${t('advice4')}</p>`,
        `<p>${t('pan')} ${t('spin')} ${t('scroll')}</p>${keys.map(([key, name]) => row(t(name), `<kbd>${key}</kbd>`)).join('')}`,
        `<p>${t('landRules')}</p><p>${t('overlayInfo')}</p>${R.buildable.map((k) => `<div class="manual">${asset(k, 47)}<div><b>${t(k)}</b><p>${t(k + 'Desc')}</p></div></div>`).join('')}`,
        `<h3>${t('empire')}</h3><p>${t('cityAdvice')}</p><h3>${t('conquest')}</h3><p>${t('conquestAdvice')}</p><h3>${t('diplomacy')}</h3><p>${t('foreignAdvice')}</p><h3>${t('trade')}</h3><p>${t('tradeAdvice')}</p><h3>${t('treaties')}</h3><p>${t('allianceAdvice')}</p>
          <p>${t('envoyAdvice')}</p><h3>${t('military')}</h3><p>${t('militaryAdvice')}</p><p>${t('battleAdvice')}</p>
          <h3>${t('dispatches')}</h3><p>${t('cameraAdvice')}</p>
          ${state.helpBack ? label('close', 'back', 'left', 'secondary wide') : label('diplomacy', 'diplomacy', 'treaty', 'secondary wide')}`,
      ][sub] +
      '</section>'
    );
  }
  switch (panel) {
    case 'empire':
      return empirePanel(state, sub);
    case 'conquest':
    case 'defeat':
      return aftermath(state, panel);
    case 'income':
      return tabs(['net', 'building'], sub) + (sub ? buildings() : income());
    case 'research':
      return research();
    case 'diplomacy':
      return dipPanel(state, sub);
    case 'trade':
      return label('diplomacy', 'tradeBetween', 'treaty', 'secondary wide') + trade();
    case 'goals':
      return chronicle();
    case 'council':
      return charter();
    case 'age':
    case 'win':
      return achievement();
    case 'settings':
      return options();
    case 'help':
      return help();
    case 'map':
      return `<canvas width="800" height="800" id="large-map" aria-label="${t('map')}"></canvas>${mapLegend(state)}<div class="legend">${['forest', 'meadow', 'river', 'oreVein', 'goldVein', 'ruin'].map((k) => `<span data-terrain="${k}">${t(k)}</span>`).join('')}</div>`;
    case 'newGame':
      return `<p>${t('confirmNew')}</p><div class="confirm">${btn('close', t('cancel'), 'secondary')}${btn('restart', t('startOver'), 'primary')}</div>`;
    case 'remove': {
      const name = g.buildings[state.selected].kind;
      return `<p>${t('demolishCheck', t(name))}</p><div class="confirm">${btn('close', t('cancel'), 'secondary')}${btn('demolish', t('demolish') + amount({ wood: Math.floor(R.costOf(g, name).wood / 2) }, null, true), 'primary')}</div>`;
    }
  }
}
