import { firstContact, embassy, commandOf, newsText, confirmOps, reviewHUD, travelHUD } from './diplomacy.js';
import { conquests } from './empire.js';
import { districts, charterCost } from './cities.js';
import {
  isFrontier,
  foreign,
  army,
  relations,
  capital,
  marchOf,
  alive,
  ownedBy,
  isCity,
  rivals,
} from './realms.js';
import * as R from './rules.js';
import { makeWorld, clamp } from './world.js';
import { read, save, loadGame, preferences, keys } from './storage.js';
import { acoustics } from './audio.js';
import { translator } from './i18n.js';
import { $, icon, format } from './ui.js';
import { available, drawMap, mapTarget } from './map.js';
import { renderHUD, positionHUD, translateChrome, tooltip, tileTip } from './hud.js';
import { panelContent } from './panels.js';

const settings = preferences(),
  audio = acoustics(settings),
  dialog = $('modal');
const state = {
  ...loadGame(),
  settings,
  history: [],
  selected: null,
  preview: null,
  more: false,
  photo: false,
  panel: null,
  sub: 0,
  dip: null,
  review: null,
  tour: null,
  city: null,
  cityFilter: null,
  helpBack: null,
  conquestPending: false,
};
let t,
  lang,
  theme,
  view,
  toastTimer,
  tipTimer,
  tipTarget,
  pointer = { x: 0, y: 0 },
  hoverKey = null,
  ready = false;
function translate() {
  const current = read('lang') || navigator.language.slice(0, 2);
  lang = ['en', 'pt', 'ja'].includes(current) ? current : 'en';
  theme = read('theme') === 'light' ? 'light' : 'dark';
  t = state.t = translator(lang);
  translateChrome(t, lang, theme, settings);
}
translate();

function notice(html, ms = 2400) {
  clearTimeout(toastTimer);
  $('toast').innerHTML = html;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => ($('toast').hidden = true), ms);
}
function pricedError(cost) {
  const missing = R.shortage(state.g, cost);
  notice(`<div>${t('missing')} ${format(t).amount(missing)}</div>`);
}
function fail(message, err) {
  if (err) console.error(err);
  ready = false;
  $('loading').hidden = false;
  const status = $('loading').querySelector('strong');
  status.dataset.t = message;
  status.textContent = t(message);
  $('loading').querySelector('span').hidden = true;
  $('loading').querySelector('button').hidden = false;
}
function hideTip() {
  clearTimeout(tipTimer);
  tipTarget = null;
  $('tip').hidden = true;
}
function showTip(el, html) {
  if (!html || dialog.open || state.photo || state.review || state.tour) return;
  const target = $('tip');
  target.innerHTML = html;
  target.hidden = false;
  const rect = el?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width * 0.5 : pointer.x;
  let y = (rect ? rect.top : pointer.y) - target.offsetHeight - 12;
  if (y < 6) y = (rect ? rect.bottom : pointer.y) + 14;
  target.style.left = clamp(x - target.offsetWidth / 2, 6, innerWidth - target.offsetWidth - 6) + 'px';
  target.style.top = clamp(y, 6, innerHeight - target.offsetHeight - 6) + 'px';
}
function onHover(key) {
  hideTip();
  hoverKey = key;
  if (key) tipTimer = setTimeout(() => showTip(null, tileTip(state, key)), 250);
}
document.addEventListener('pointermove', (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  if (e.pointerType === 'touch' || e.buttons || dialog.open) return;
  if (e.target === $('world')) {
    if (hoverKey && !$('tip').hidden) showTip(null, tileTip(state, hoverKey));
    return;
  }
  const el = e.target.closest('button,select');
  if (tipTarget === el) return;
  hideTip();
  tipTarget = el;
  if (el) tipTimer = setTimeout(() => showTip(el, tooltip(state, el)), 350);
});
document.addEventListener('pointerdown', hideTip);
document.documentElement.addEventListener('pointerleave', hideTip);
document.addEventListener('wheel', hideTip, { passive: true });

function saveGame() {
  if (state.saveStatus === 'invalidSave') return;
  state.saveStatus = save('game', state.g) ? 'saved' : 'noSave';
  if (state.saveStatus !== 'saved') notice(t('noSave'), 5000);
}
function refresh(spark) {
  hideTip();
  hoverKey = null;
  audio.season(R.season(state.g));
  renderHUD(state);
  if (state.review) $('review').innerHTML = reviewHUD(state.review, t, state.g);
  if (state.tour) $('review').innerHTML = travelHUD(state.tour, t, state.g);
  $('game').classList.toggle('placing', !!state.preview);
  view?.sync(state.world, state.g, state.selected, state.preview, spark);
  if (view) positionHUD(state, view.controls, view.project);
  if (dialog.open) fillDialog(true);
}
function fillDialog(preserve = false) {
  const content = $('content'),
    scroll = preserve ? content.scrollTop : 0;
  content.innerHTML = panelContent(state, state.panel, state.sub);
  const c = $('atlas') || $('large-map') || $('war-map') || $('treaty-map');
  if (c) {
    const a = view.controls;
    drawMap(c, state.g, state.world, a.look, a.distance, a.yaw, c.dataset.site || state.selected, true);
    c.addEventListener('click', (e) => {
      const tile = mapTarget(c, e, state.world);
      if (c.id === 'atlas') {
        const owner = ownedBy(state.g, tile.key);
        if (owner === null) return;
        const district = districts(state.g, state.world, owner).find((d) => d.plots.includes(tile.key));
        if (owner) state.sub = 1;
        focusCity(district.key);
        return;
      }
      if (c.id === 'war-map') {
        const id = foreign(state.g, tile.key);
        if (id && relations(state.g, 0, 'war').includes(id) && isFrontier(state.g, state.world, id, tile.key)) {
          state.dip.i = id;
          state.dip.site = tile.key;
          state.dip.notice = null;
        } else {
          state.dip.notice = t('notFrontier');
          state.dip.error = true;
        }
        fillDialog(true);
        return;
      }
      close();
      view.go(tile.key);
      select(tile.key, true);
    });
  }
  content.scrollTop = scroll;
}
function focusCity(key) {
  state.city = key;
  const list = $('content').querySelector('.city-rows'),
    offset = list.scrollTop;
  fillDialog(true);
  const next = $('content').querySelector('.city-rows');
  next.scrollTop = offset;
  const active = next.querySelector('[aria-pressed=true]');
  if (active) {
    if (active.offsetTop < offset) next.scrollTop = active.offsetTop;
    if (active.offsetTop + active.offsetHeight > offset + next.clientHeight)
      next.scrollTop = active.offsetTop + active.offsetHeight - next.clientHeight;
    active.focus({ preventScroll: true });
  }
}
function open(panel, tab = 0) {
  hideTip();
  if (state.g.council && !['win', 'council'].includes(panel)) panel = 'council';
  if (panel === 'diplomacy') {
    if (!state.dip) state.dip = embassy(state.g, firstContact(state.g));
    if (tab < 2 && (!alive(state.g, 0) || !rivals(state.g).length)) tab = 2;
  }
  if (panel !== 'income') state.cityFilter = null;
  state.panel = panel;
  state.sub = tab;
  fillDialog();
  if (!dialog.open) dialog.showModal();
  $('content').scrollTop = 0;
}
function close() {
  if (state.panel === 'help' && state.helpBack) {
    const { panel, tab, scroll } = state.helpBack;
    state.helpBack = null;
    open(panel, tab);
    $('content').scrollTop = scroll;
    return;
  }
  // A victory reached on the first day of spring still has a pending ballot.
  if (state.g.council) {
    if (state.panel === 'win') open('council');
    return;
  }
  dialog.close();
  state.dip = null;
  state.helpBack = null;
  state.cityFilter = null;
  state.panel = null;
  state.sub = 0;
  $('world').focus({ preventScroll: true });
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (state.dip?.confirm) {
    state.dip.confirm = null;
    fillDialog();
  } else close();
});
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
});

function clearChoice() {
  state.preview = null;
  state.selected = null;
}
function cancel() {
  if (dialog.open) {
    close();
    return;
  }
  if (state.photo) {
    togglePhoto();
    return;
  }
  if (!state.preview && !state.selected) state.more = false;
  clearChoice();
  refresh();
}
function select(key, inspectOnly = false) {
  if (state.photo || state.review || state.tour || !ready || dialog.open) return;
  const { g, world, preview } = state,
    c = world.get(key);
  if (!c) {
    cancel();
    return;
  }
  if (!inspectOnly && preview && available(c, g, preview)) {
    if (preview === 'annex' || preview === 'foundCity') order({ op: preview, key });
    else if (preview === 'upgradeHome') order({ op: 'upgrade', key });
    else order({ op: 'build', key, kind: preview });
    return;
  }
  if (!inspectOnly && preview) {
    if (preview === 'foundCity') {
      notice(t('badCitySite'));
      return;
    }
    if (R.owns(g, c) && !g.buildings[key]) {
      notice(t('wrongTerrain'));
      return;
    }
    if (!R.owns(g, c) && preview === 'annex') {
      notice(t(foreign(g, key) ? 'foreignLand' : 'border'));
      return;
    }
  }
  state.selected = state.selected === key && !preview && !inspectOnly ? null : key;
  state.preview = null;
  audio.play('select');
  refresh();
  if (state.selected) {
    const p = view.project(key),
      r = $('details').getBoundingClientRect();
    const covered = p.x < r.right + 12 && p.y + $('world').getBoundingClientRect().top > r.top - 14;
    if (covered || p.y > canvasHeight() * 0.85 || p.x > innerWidth - 72) view.go(key);
  }
}
const canvasHeight = () => $('world').clientHeight;
function plan(kind) {
  const { g, world } = state;
  if (dialog.open) close();
  if (!alive(g, 0)) {
    open('defeat');
    return;
  }
  if (state.preview === kind) {
    cancel();
    return;
  }
  if (R.buildable.includes(kind)) {
    const locked = R.unlock(g, kind);
    if (locked) {
      open('research');
      const card =
        $('content').querySelector('[data-kind="' + locked + '"]') || $('content').querySelector('.advance');
      if (card) {
        card.classList.add('required');
        card.scrollIntoView({ block: 'center' });
      }
      return;
    }
    if (kind === 'dome') {
      const owner = R.observatoryOwner(g);
      if (owner !== undefined) {
        notice(owner ? t('foreignObservatory', t('realm' + owner)) : t('unique'));
        return;
      }
    }
  }
  if (!g.actions) {
    notice(t('noActions'));
    return;
  }
  clearChoice();
  state.preview = kind;
  if (R.buildable.includes(kind)) state.more = R.buildable.indexOf(kind) >= 6;
  audio.play('select');
  refresh();
  const options = [...world.values()].filter((c) => available(c, g, kind)).sort((a, b) => a.ring - b.ring);
  const visible = options.some((c) => {
    const p = view.project(c.key);
    return p.visible && p.x > 95 && p.x < innerWidth - 62 && p.y > 104 && p.y < canvasHeight() - 112;
  });
  if (options.length && !visible) view.go(options[0].key);
  if (kind === 'foundCity' && !R.canPay(g, charterCost)) pricedError(charterCost);
  if (R.buildable.includes(kind) && !R.canPay(g, R.costOf(g, kind))) pricedError(R.costOf(g, kind));
}
function task(kind) {
  if (!kind && state.g.victory) {
    open('goals', 1);
    return;
  }
  const key = kind || R.progress(state.g).find((o) => !state.g.claims.includes(o.key))?.key;
  const tools = {
    secondHome: 'house',
    timber: 'camp',
    source: 'well',
    dig: 'mine',
    tradeHub: 'market',
    explore: 'annex',
    upgradeHome: 'upgradeHome',
  };
  if (tools[key]) plan(tools[key]);
  else if (!key || key === 'legacy') open('goals', 1);
  else open('research');
}
function report(cmd, events) {
  const { amount } = format(t),
    { g } = state;
  const { op, kind } = cmd;
  const results = [],
    first = events[0];
  if (op === 'turn') {
    results.push(
      `<b>${t('turn', g.turn)} · ${t('season' + R.season(g))}</b>` +
        amount({ ...first.amount, people: first.growth }, null, true),
    );
    if (g.hungry) results.push(t(first.key));
    const conflict = g.politics.news.find(
      (e) =>
        e.turn === g.turn &&
        (!e.a || !e.b) &&
        ['declaration', 'repelled', 'siegeWon', 'captured', 'cityTaken', 'peaceSigned'].includes(e.key),
    );
    if (conflict) results.push(icon('swords', 15) + newsText(t, conflict));
  } else if (op === 'foundCity') results.push(icon('castle', 17) + newsText(t, g.politics.news[0]));
  else if (op === 'upgrade' || op === 'build') {
    const b = g.buildings[cmd.key];
    results.push(icon('check', 15) + t(b.kind) + ' · ' + t('level', b.level));
  } else if (op === 'research') results.push(icon('quill', 16) + t('learned') + ' · ' + t(kind));
  else if (op === 'annex') results.push(t('annexed'));
  else if (op === 'choose') results.push(t('decree') + ' · ' + t(kind));
  else if (first.amount) results.push(amount(first.amount, null, true));
  for (const e of events)
    if (e.key === 'milestone') results.push(icon('task', 15) + t(e.detail) + amount(e.amount, null, true));
  if (results.length && !dialog.open) notice(results.map((h) => '<div>' + h + '</div>').join(''));
}
function order(cmd) {
  const { g, world } = state;
  const before = JSON.stringify(g);
  const terrain = cmd.key && world.has(cmd.key) ? R.ground(g, world.get(cmd.key)) : null;
  const { events, error } = R.act(g, world, cmd);
  if (error) {
    if (state.panel === 'diplomacy') {
      state.dip.notice = t(error);
      state.dip.error = true;
      fillDialog(true);
    } else if (error === 'insufficient' && cmd.op === 'build') pricedError(R.costOf(g, cmd.kind));
    else notice(t(error));
    return;
  }
  if (cmd.op === 'turn' || cmd.op === 'choose') state.history = [];
  else {
    state.history.push(before);
    if (state.history.length > 16) state.history.shift();
  }
  if (['choose', 'advance', 'demolish'].includes(cmd.op)) close();
  state.preview = null;
  if (cmd.key) state.selected = cmd.key;
  if (events[0].foreign) {
    state.dip.notice = newsText(t, g.politics.news[0]);
    state.dip.error = false;
    state.dip.confirm = null;
    state.dip.size = army(g, 0).army;
    state.selected = null;
  }
  if (['build', 'annex', 'demolish', 'gather', 'turn', 'clear'].includes(cmd.op)) state.selected = null;
  if (cmd.op === 'turn') state.more = false;
  const win = events.some((e) => e.key === 'win');
  const taken = cmd.op === 'turn' && conquests(g)[0];
  const defeated = !alive(g, 0);
  if (taken && !defeated && !win) state.conquestPending = true;
  const battle =
    taken ||
    (cmd.op === 'turn' &&
      g.politics.news.find(
        (e) => e.turn === g.turn && (!e.a || !e.b) && ['repelled', 'captured', 'siegeWon'].includes(e.key),
      ));
  const alert = cmd.op === 'turn' && g.politics.news.filter((e) => e.turn === g.turn && !e.b);
  let sound = events[0].foreign ? events[0].key : cmd.op;
  if (cmd.op === 'gather') sound = terrain;
  if (alert?.length && alert.some((e) => e.key === 'envoy')) sound = 'envoy';
  if (battle) sound = 'battle';
  if (alert?.length && alert.some((e) => e.key === 'declaration')) sound = 'war';
  audio.play(defeated ? 'defeat' : win ? 'win' : taken ? 'conquest' : sound);
  saveGame();
  refresh(cmd.op === 'advance' ? capital(g, 0) : battle ? battle.site : cmd.op === 'march' ? null : cmd.key);
  if (cmd.op === 'march') view.go(marchOf(g, 0).origin);
  if (taken) view.go(taken.site, true);
  if (cmd.op === 'foundCity') view.go(cmd.key, true);
  if (cmd.op === 'fortify' || cmd.op === 'hire') view.controls.home();
  if (defeated) open('defeat');
  else if (win) open('win');
  else if (g.council) open('council');
  else if (state.conquestPending) {
    state.conquestPending = false;
    open('conquest');
  } else if (cmd.op === 'advance') {
    view.controls.home();
    open('age');
  }
  report(cmd, events);
}
function undo() {
  if (!state.history.length || dialog.open || state.photo) return;
  state.g = JSON.parse(state.history.pop());
  clearChoice();
  saveGame();
  refresh();
  audio.play('undo');
}
function restart() {
  if (state.panel !== 'newGame') return;
  close();
  const seed = Math.floor(Math.random() * 10000000);
  state.world = makeWorld(seed);
  state.g = R.newGame(state.world, seed);
  state.saveStatus = 'saved';
  state.history = [];
  state.conquestPending = false;
  state.city = null;
  clearChoice();
  state.more = false;
  saveGame();
  refresh();
  notice(t('founded'));
}
function togglePhoto() {
  state.photo = !state.photo;
  hideTip();
  $('photo-tools').hidden = !state.photo;
  $('hud').hidden = $('points').hidden = state.photo;
  $('toast').hidden = true;
  view.visible(!state.photo);
}
function persistSettings() {
  save('prefs', settings);
  audio.sync();
  translateChrome(t, lang, theme, settings);
}
function updatePreference(k, v) {
  settings[k] = v;
  persistSettings();
  if (!['music', 'ambience', 'effects', 'sound'].includes(k)) refresh();
  if (k === 'sound' && v) audio.play('select');
}
function beginView() {
  state.returnPanel = { panel: state.panel, tab: state.sub, dip: state.dip, scroll: $('content').scrollTop };
  // Replays from a spring victory return to that report first. Closing
  // the report normally will then open the pending council ballot.
  if (state.panel === 'win' && state.g.council) {
    dialog.close();
    state.panel = null;
  } else close();
  $('hud').hidden = $('points').hidden = $('toast').hidden = true;
  $('review').hidden = false;
  $('review').classList.remove('resolved');
  $('world').focus({ preventScroll: true });
}
function replay(e) {
  if (!state.review) beginView();
  state.review = e;
  $('review').innerHTML = reviewHUD(e, t, state.g);
  $('review').classList.remove('resolved');
  view.replay(e);
}
function endView(back = true) {
  if (state.review) view.stopReplay();
  if (state.tour) view.stopFollowing(back);
  state.review = null;
  state.tour = null;
  $('review').hidden = true;
  $('hud').hidden = $('points').hidden = false;
  if (back) {
    state.dip = state.returnPanel.dip;
    open(state.returnPanel.panel, state.returnPanel.tab);
    $('content').scrollTop = state.returnPanel.scroll;
  } else {
    clearChoice();
    refresh();
    $('world').focus({ preventScroll: true });
  }
  state.returnPanel = null;
}
function activate(key, el) {
  if (key === 'reload') {
    location.reload();
    return;
  }
  if (!ready) return;
  if ((state.review || state.tour) && ['settings', 'help'].includes(key)) endView(false);
  if ((state.review || state.tour) && !['audio', 'theme'].includes(key)) {
    if (key === 'replayAgain') replay(state.review);
    if (key === 'stopReview' || key === 'stopWatching') endView();
    if (key === 'leaveCamera') endView(false);
    return;
  }
  if (key === 'close') {
    close();
    return;
  }
  if (key === 'tab') {
    if (state.dip) state.dip.notice = null;
    state.sub = Number(el.dataset.tab);
    fillDialog();
    return;
  }
  const selected = state.selected,
    kind = el?.dataset.kind;
  switch (key) {
    case 'dipHelp':
      state.helpBack = { panel: state.panel, tab: state.sub, scroll: $('content').scrollTop };
      open('help', 3);
      break;
    case 'empire':
      state.city = el?.dataset.key || (isCity(state.g, state.selected) ? state.selected : null);
      open('empire', Number(el?.hasAttribute('data-all') || (!!state.city && !!foreign(state.g, state.city))));
      if (state.city) focusCity(state.city);
      break;
    case 'cityInfo':
      focusCity(el.dataset.key);
      break;
    case 'cityBuildings':
      state.cityFilter = el.dataset.key;
      open('income', 1);
      break;
    case 'replayBattle':
      replay(state.g.politics.news[+el.dataset.event]);
      break;
    case 'followCart':
    case 'followArmy': {
      const trade = key === 'followCart';
      const { from, to } = trade ? el.dataset : marchOf(state.g, +el.dataset.army);
      const tour = { from: +from, to: +to, trade };
      if (!view.follow(tour)) break;
      beginView();
      state.tour = tour;
      $('review').innerHTML = travelHUD(tour, t, state.g);
      break;
    }
    case 'worldAffairs':
    case 'diplomacy':
    case 'embassy':
    case 'military':
    case 'dispatches': {
      const target = Number(el?.dataset.realm);
      const id = target && alive(state.g, target) ? target : firstContact(state.g);
      state.dip = embassy(state.g, id);
      state.dip.site = el?.dataset.key || null;
      open('diplomacy', key === 'military' ? 1 : key === 'dispatches' ? 3 : key === 'worldAffairs' ? 2 : 0);
      audio.play('select');
      break;
    }
    case 'flip': {
      const d = state.dip;
      [d.give, d.get] = [d.get, d.give];
      d.notice = null;
      fillDialog(true);
      break;
    }
    case 'foreign': {
      const cmd = commandOf(el);
      if (confirmOps.includes(cmd.op) || (cmd.op === 'accept' && cmd.enemy)) {
        state.dip.confirm = cmd;
        fillDialog();
        $('content').querySelector('[data-action=cancelOrder]').focus();
      } else order(cmd);
      break;
    }
    case 'confirmOrder':
      if (state.dip.confirm) order(state.dip.confirm);
      break;
    case 'cancelOrder':
      state.dip.confirm = null;
      fillDialog();
      break;
    case 'plot':
      select(el.dataset.plot);
      break;
    case 'inspect':
      select(el.dataset.plot, true);
      break;
    case 'locate': {
      const id = el.dataset.key;
      close();
      select(id, true);
      view.go(id, true);
      break;
    }
    case 'plan':
      plan(kind);
      break;
    case 'cancel':
      cancel();
      break;
    case 'task':
      task(kind);
      break;
    case 'expandLand':
      plan('annex');
      break;
    case 'turn':
      if (!alive(state.g, 0)) {
        open('defeat');
        break;
      }
      order({ op: 'turn' });
      break;
    case 'gather':
    case 'foundCity':
    case 'annex':
    case 'upgrade':
    case 'clear':
    case 'demolish':
    case 'build':
      order({ op: key, key: selected, kind });
      break;
    case 'learn':
      order({ op: 'research', kind });
      break;
    case 'choose':
      order({ op: 'choose', kind });
      break;
    case 'advance':
      order({ op: 'advance' });
      break;
    case 'buy':
    case 'sell':
      order({ op: 'trade', kind, sell: key === 'sell' });
      break;
    case 'more':
      state.more = !state.more;
      clearChoice();
      refresh();
      break;
    case 'undo':
      undo();
      break;
    case 'restart':
      restart();
      break;
    case 'grid':
      updatePreference('grid', !settings.grid);
      break;
    case 'theme':
      theme = theme === 'light' ? 'dark' : 'light';
      save('theme', theme);
      translateChrome(t, lang, theme, settings);
      break;
    case 'audio':
      updatePreference('sound', !settings.sound);
      break;
    case 'home':
      view.controls.home();
      break;
    case 'rotateLeft':
      view.controls.rotate(-Math.PI / 6);
      break;
    case 'rotateRight':
      view.controls.rotate(Math.PI / 6);
      break;
    case 'in':
      view.controls.zoom(0.818);
      break;
    case 'out':
      view.controls.zoom(1.223);
      break;
    case 'photo':
      togglePhoto();
      break;
    case 'saveImage':
      view.photo();
      break;
    case 'lighting':
      updatePreference('light', { day: 'dusk', dusk: 'night', night: 'day' }[settings.light]);
      break;
    case 'victory':
      open('goals', 1);
      break;
    case 'fullscreen': {
      const result = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen();
      result.then(() => fillDialog(true)).catch(() => {});
      break;
    }
    default:
      open(key);
      break;
  }
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button[data-action]');
  if (!el || el.disabled) return;
  hideTip();
  activate(el.dataset.action, el);
});
$('map').addEventListener('click', (e) => {
  if (!ready) return;
  if (!e.detail) {
    open('map');
    return;
  }
  const tile = mapTarget($('map-surface'), e, state.world);
  view.go(tile.key);
});
$('lang-switcher').addEventListener('change', (e) => {
  lang = e.target.value;
  t = state.t = translator(lang);
  save('lang', lang);
  translateChrome(t, lang, theme, settings);
  e.target.blur();
  $('toast').hidden = true;
  if (ready) refresh();
});
$('content').addEventListener('input', (e) => {
  const el = e.target,
    k = el.dataset.pref;
  if (!k) return;
  updatePreference(k, el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value);
});
$('content').addEventListener('change', (e) => {
  if (e.target.dataset.pref === 'effects') audio.play('select');
  const k = e.target.dataset.dip;
  if (k && state.dip) {
    const d = state.dip,
      value = e.target.value;
    if (k === 'give' || k === 'get') {
      const other = k === 'give' ? 'get' : 'give';
      if (d[other] === value) d[other] = d[k];
      d[k] = value;
    } else if (k === 'enemy') {
      state.dip = embassy(state.g, Number(value));
    } else if (k === 'site') d.site = value;
    else if (k === 'size') d.size = Number(value);
    else if (k === 'nation' || k === 'topic') d[k] = value;
    d.notice = null;
    fillDialog(true);
    $('content')
      .querySelector('[data-dip="' + k + '"]')
      ?.focus({ preventScroll: true });
  }
});
window.addEventListener('storage', (e) => {
  if (e.key === keys.lang || e.key === keys.theme) {
    translate();
    if (ready) refresh();
  }
});
window.addEventListener('message', (e) => {
  if (e.origin === location.origin && e.data?.type === 'os-host-sync') {
    translate();
    if (ready) refresh();
  }
});
window.addEventListener('keydown', (e) => {
  if (e.key === '?' && ['empire', 'diplomacy'].includes(state.panel) && !state.dip?.confirm && !e.repeat) {
    e.preventDefault();
    activate('dipHelp');
    return;
  }
  if (
    !ready ||
    e.defaultPrevented ||
    dialog.open ||
    e.repeat ||
    e.altKey ||
    /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
  )
    return;
  if (state.review || state.tour) {
    if (e.key === 'Escape') {
      e.preventDefault();
      endView();
    }
    return;
  }
  if (e.metaKey || e.ctrlKey) {
    if (e.code === 'KeyZ' && !e.shiftKey) {
      e.preventDefault();
      undo();
    }
    return;
  }
  if (e.code === 'KeyL' && !state.photo) {
    e.preventDefault();
    open('income', 1);
    return;
  }
  const digit = /^Digit[1-6]$/.test(e.code) ? Number(e.code.slice(-1)) - 1 : -1;
  if (digit >= 0 && !state.photo) {
    const k = R.buildable[digit + (state.more ? 6 : 0)];
    if (k) {
      e.preventDefault();
      plan(k);
    }
    return;
  }
  if (e.key === 'Enter' && e.target.closest('button')) return;
  const action =
    e.key === '?'
      ? 'help'
      : {
          KeyG: 'grid',
          Home: 'home',
          KeyC: 'photo',
          KeyM: 'map',
          KeyT: 'research',
          KeyV: 'diplomacy',
          KeyI: 'empire',
          Escape: 'cancel',
          Enter: 'turn',
        }[e.code];
  if (!action || (state.photo && !['photo', 'home', 'cancel'].includes(action))) return;
  e.preventDefault();
  activate(action);
});

async function start() {
  try {
    const { valley } = await import('./view.js');
    view = valley($('world'), settings, {
      select,
      hover: onHover,
      active: () => !dialog.open,
      camera: (...args) => positionHUD(state, ...args),
      hoist: () => audio.play('ally'),
      strike: (n) => audio.play(n % 2 ? 'strike' : 'parry'),
      playback: (progress) => {
        if (!state.review) return;
        $('review-time').style.transform = 'scaleX(' + progress + ')';
        $('review').classList.toggle('resolved', progress > 0.675);
      },
      lost: () => fail('lostContext'),
    });
    refresh();
    view.render();
    $('loading').hidden = true;
    ready = true;
    if (!alive(state.g, 0)) open('defeat');
    else if (state.g.council) {
      state.conquestPending = !!conquests(state.g).length;
      open('council');
    }
    if (state.saveStatus !== 'saved') notice(t(state.saveStatus), 7000);
  } catch (e) {
    fail('unavailable', e);
  }
}
start();
