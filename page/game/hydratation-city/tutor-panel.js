// The tutor on the screen: the card with the current step and the list of
// activities, which is ticked off as the player tries them.
import { aboard } from './aviation.js';
import { teleportKey } from './core.js';
import { signOf } from './menus.js';
import { companion, nameOf, tutors } from './tutor.js';
import { alreadyDone, available, costOf, groups, phaseOf, targetOf, taskById, tasks, watcher, working } from './tutor-tasks.js';
import { dist } from './world.js';

const rowKeys = '123456789ASDFGHJK', groupKeys = 'QWERTYUIOP';
const drawing = {
  noa: '<path fill="#73402e" d="M17 5c5 0 5 8 3 13-1-4-3-6-5-8zM4 13C3 5 8 2 12 2s9 3 8 11l-3-4H8z"/>',
  leo: '<path fill="#251c1a" d="M4 11c-1-6 3-9 8-9s9 3 8 9l-3-3H7z"/>',
};
const face = (who) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#008f7d"/><circle cx="12" cy="11.5" r="6.6" fill="${who === 'noa' ? '#cf9268' : '#94603e'}"/>${drawing[who]}<path d="M9.4 11.5v.8m5.2-.8v.8M9.6 14.6q2.4 1.9 4.8 0" fill="none" stroke="#30201a" stroke-width="1.2" stroke-linecap="round"/></svg>`;

export function tutorGuide({ $, t, notice, dialog, element, button, close, act, settings, savePrefs, content, game }) {
  const card = $('tutor'), watch = watcher(), seen = new Set();
  const touch = matchMedia('(pointer: coarse), (max-width: 700px)');
  let w, p, shared = false, cheer = null, then = null, page = null, drawn = '', target = null, gap;
  const first = !settings.tour;
  const tour = (settings.tour = { done: [], who: 'noa', hidden: false, small: false, met: false, task: null, ...settings.tour });
  tour.done = tour.done.filter((id) => taskById(id));
  if (!tutors[tour.who]) tour.who = 'noa';
  if (!taskById(tour.task)) tour.task = null;
  const tutor = companion(tour.who);
  let fresh = first, waiting = false;

  const list = () => available(shared);
  const left = () => list().filter((task) => !tour.done.includes(task.id));
  const count = () => list().filter((task) => tour.done.includes(task.id)).length + '/' + list().length;
  const title = (task) => t('do_' + task.id);
  // What comes next: the rest of the same subject before anything else, and
  // nothing that is closed at this hour or costs more than the player has.
  function suggestion(from = then ?? tour.task ?? cheer?.id) {
    const open = left().filter((task) => task.id !== tour.task && !task.closed?.(w) && costOf(task, p) <= p.cash);
    const at = tasks.findIndex((task) => task.id === from), group = tasks[at]?.group;
    if (then && !tour.done.includes(then)) return taskById(then);
    return open.find((task) => task.group === group && tasks.indexOf(task) > at) ??
      open.find((task) => task.group === group) ?? open[0] ?? left().find((task) => task.id !== tour.task) ?? null;
  }
  function choose(id) {
    if (then === id) then = null;
    Object.assign(tour, { task: id, met: true, hidden: false, small: false });
    cheer = null;
    watch.reset();
    savePrefs();
    refresh();
  }
  function finish(ids) {
    const news = ids.filter((id) => !tour.done.includes(id)), mine = ids.includes(tour.task);
    if (!news.length && !mine) return;
    tour.done.push(...news);
    const id = mine ? tour.task : news.at(-1);
    if (mine) tour.task = null;
    savePrefs();
    cheer = { id, until: performance.now() + (mine ? 25000 : 5000), mine };
    if (!tour.hidden) tutor.play('cheer', w);
  }
  // Whether the guide goes along. Nobody comes before the player said yes, and
  // the answer can change at any time.
  const absent = () => tour.hidden || !tour.met;
  const called = () => nameOf(tour.who);
  function invite(yes) {
    waiting = false;
    Object.assign(tour, { met: true, hidden: !yes });
    if (yes) {
      if (w) tutor.play('wave', w);
    } else {
      tour.task = null;
      notice(t('tour_gone'));
    }
    savePrefs();
    refresh();
  }
  const begin = () => {
    invite(true);
    choose((w && suggestion('')?.id) ?? 'walk');
  };
  // Asked for in Actions or with the / key.
  function open() {
    if (absent()) invite(true);
    menu();
  }

  // Replaces {map}, {use}, {=word} and numbers in a sentence.
  function speak(text, box, values = {}) {
    const key = (name) => (element('kbd', name, box).className = signOf(name));
    const named = (code, name) => {
      if (!touch.matches) key(code);
      element('b', (touch.matches ? '' : ' ') + t(name), box);
    };
    const plain = (codes, word) => {
      // The word opens a sentence when nothing comes before it.
      if (touch.matches) element('b', box.childNodes.length ? word : word[0].toUpperCase() + word.slice(1), box);
      else codes.forEach(key);
    };
    const buttonText = (code) => document.querySelector(`#touch [data-key="${code}"]`)?.textContent ?? code;
    const inside = (code, name) => {
      if (touch.matches) element('b', t('actions') + ' › ' + t(name), box);
      else named(code, name);
    };
    const controls = {
      move: () => plain(['W', 'A', 'S', 'D'], t('tourStick')),
      run: () => plain(['Shift'], t('tourStickFar')),
      use: () => plain(['F'], t('tourUse')),
      seat: () => plain(['G'], t('tourSeat')),
      jump: () => plain([t('spaceKey')], buttonText('Space')),
      up: () => plain(['E'], buttonText('KeyE')),
      down: () => plain(['Q'], buttonText('KeyQ')),
      map: () => named('M', 'map'),
      bag: () => named('I', 'backpack'),
      menu: () => named('O', 'actions'),
      city: () => named(',', 'explore'),
      jobs: () => named('.', 'missions'),
      drone: () => named('B', 'drone'),
      parking: () => named('B', 'parking'),
      radio: () => named('4', 'radio'),
      pilot: () => named('P', 'pilot'),
      rooms: () => named('L', 'rooms'),
      chat: () => named('Enter', 'chat'),
      photo: () => inside('[', 'photo'),
      replay: () => inside(']', 'replay'),
    };
    for (const part of text.split(/(\{=?\w+\})/)) {
      const name = part.match(/^\{(=?\w+)\}$/)?.[1];
      if (!name) part && box.append(part);
      else if (name[0] === '=') element('b', t(name.slice(1)), box);
      else if (controls[name]) controls[name]();
      else element('span', values[name] ?? '', box).dataset.value = name;
    }
  }

  const metres = (n) => Math.round(n).toLocaleString(document.documentElement.lang);
  const money = (n) => n.toLocaleString(document.documentElement.lang);
  const direct = () => target && w.soloControls && gap > 150 && !p.boat && !aboard(w, p) && !p.activity && !p.drone;
  const travel = () => act(teleportKey(target));
  // What the card has to say now, as a list of [text, values].
  function advice(task) {
    const lines = [], busy = working(task, p), phase = phaseOf(task, w, p), cost = costOf(task, p);
    if (!busy && cost > p.cash && phase === '') lines.push(['tour_money', { cost: money(cost), cash: money(p.cash) }]);
    if (target && !busy && gap > (task.near || 45)) {
      lines.push(['tour_go', { place: t(target.label), n: metres(gap) }]);
      if (gap > 400 && !p.boat && !aboard(w, p) && !game.driving() && !lines.some(([key]) => key === 'tour_money') && !direct()) lines.push(['tour_far']);
    }
    if (lines.length < 2 || phase !== '') {
      const key = 'how_' + task.id + phase;
      lines.push([t(key) !== key ? key : busy ? 'how_job' : 'how_' + task.id]);
    }
    return lines;
  }

  function refresh() {
    if (!w) return;
    const task = !tour.hidden && taskById(tour.task);
    target = null;
    if (task) {
      const at = !working(task, p) && targetOf(task, w, p);
      if (at) target = { ...at, savedName: t(at.label) };
    }
    gap = target ? dist(p, target) : 0;
    if (cheer && performance.now() > cheer.until) cheer = null;
    const greeting = !tour.met && !tour.hidden;
    const party = !greeting && !tour.hidden && cheer && (cheer.mine || !task) ? cheer : null;
    const tick = !greeting && !tour.hidden && cheer && !party ? cheer : null;
    const lines = greeting ? [['tour_hello', { name: called() }], ['tour_laterNote']] : task && !party ? advice(task) : [];
    const next = party?.mine || (party && !task) ? suggestion(party.id) : null;
    const poor = lines[0]?.[0] === 'tour_money' && task.id !== 'delivery';
    const state = JSON.stringify([
      document.documentElement.lang, touch.matches, tour.who, tour.hidden, settings.welcomed, tour.small, greeting, task?.id, party?.id, party?.mine, tick?.id, next?.id,
      count(), lines.map(([key, values]) => [key, key === 'tour_go' ? values.place : values]), direct(), poor,
    ]);
    if (state === drawn) {
      const value = card.querySelector('[data-value="n"]');
      if (value && value.textContent !== metres(gap)) value.textContent = metres(gap);
      return;
    }
    drawn = state;
    card.replaceChildren();
    // Whoever declined help sees nothing more of it. Actions and the / key remain.
    card.hidden = tour.hidden || settings.welcomed === false;
    if (card.hidden) return;
    const wide = !tour.small && (greeting || task || party);
    card.classList.toggle('open', !!wide);
    card.classList.toggle('party', !!party);
    const head = element('div', '', card);
    head.className = 'tutor-head';
    const main = button('', open, head, '/');
    main.id = 'tutor-menu';
    main.title = t('tour_open');
    main.insertAdjacentHTML('beforeend', face(tour.who));
    element('b', called(), main);
    element('span', count(), main);
    main.setAttribute('aria-label', t('tour_open') + ' · ' + count());
    if ((task || party) && !greeting) {
      const fold = element('button', tour.small ? '▴' : '▾', head);
      fold.type = 'button';
      fold.className = 'tutor-fold';
      fold.title = t(tour.small ? 'tour_open' : 'tour_small');
      fold.setAttribute('aria-label', fold.title);
      fold.onclick = () => {
        tour.small = !tour.small;
        savePrefs();
        refresh();
        game.focus();
      };
    }
    if (tick && wide) element('p', '✓ ' + title(taskById(tick.id)), card).className = 'tutor-tick';
    if (!wide) return;
    const body = element('div', '', card);
    body.className = 'tutor-body';
    body.setAttribute('role', 'status');
    if (party) element('strong', '✓ ' + t('tour_done') + ' ' + title(taskById(party.id)), body);
    else if (task) element('strong', title(task), body);
    if (party && party.mine && !next) element('p', t('tour_all'), body);
    for (const [key, values] of lines) speak(t(key), element('p', '', body), values);
    const row = element('div', '', card);
    row.className = 'tutor-row';
    const small = (text, run, main) => {
      const b = element('button', text, row);
      b.type = 'button';
      if (main) b.className = 'main';
      b.onclick = () => {
        run();
        game.focus();
      };
      return b;
    };
    if (greeting) {
      small(t('tour_yes'), begin, true).id = 'tutor-begin';
      small(t('tour_no'), () => invite(false)).id = 'tutor-later';
    } else if (party) {
      if (next) small(t('tour_next') + ' · ' + title(next), () => choose(next.id), true).id = 'tutor-next';
      small(t('tour_menu'), () => menu());
    } else {
      if (direct()) small(t('tour_direct'), travel, true).id = 'tutor-direct';
      if (poor) small(t('tour_earn'), () => {
        const later = task.id;
        choose('delivery');
        then = later;
      }, !direct()).id = 'tutor-earn';
      small(t('tour_stop'), () => {
        tour.task = null;
        savePrefs();
        refresh();
      });
    }
    if (!row.childElementCount) row.remove();
  }

  // The list of everything, one subject at a time.
  function menu(group = page) {
    const best = suggestion();
    page = groups.includes(group) && (shared || group !== 'friends') ? group : taskById(tour.task)?.group ?? best?.group ?? groups[0];
    dialog('tour_what');
    const top = element('div');
    top.className = 'tour-top';
    top.insertAdjacentHTML('beforeend', face(tour.who));
    const info = element('div', '', top);
    element('strong', absent() ? t('tour_ask') : called() + ' · ' + count(), info);
    const total = list().length, bar = element('progress', '', info);
    Object.assign(bar, { max: total, value: total - left().length });
    bar.setAttribute('aria-label', count());
    const tools = element('div', '', top);
    tools.className = 'tour-tools';
    if (best) {
      const go = button(t('tour_suggest') + ' · ' + title(best), () => {
        close();
        choose(best.id);
      }, tools, 'Enter');
      go.className = 'main';
      go.id = 'tour-suggest';
    } else element('p', t('tour_all'), tools);
    const other = tour.who === 'noa' ? 'leo' : 'noa';
    button(t('tour_swap') + ' ' + nameOf(other), () => {
      waiting = false;
      tour.who = other;
      tutor.choose(other);
      savePrefs();
      refresh();
      menu(page);
    }, tools, 'X').id = 'tour-swap';
    button(t(absent() ? 'tour_call' : 'tour_hide'), () => {
      close();
      invite(absent());
    }, tools, 'C').id = 'tour-call';
    if (tour.done.length) button(t('tour_reset'), confirmReset, tools, 'Z').id = 'tour-reset';
    const body = element('div');
    body.className = 'tour-body';
    const tabs = element('div', '', body);
    tabs.className = 'tour-groups';
    for (const [i, key] of groups.entries()) {
      const own = list().filter((task) => task.group === key);
      if (!own.length) continue;
      const tab = button('', () => menu(key), tabs, groupKeys[i]);
      tab.setAttribute('aria-pressed', String(key === page));
      element('span', t('tour_' + key), tab);
      const ready = own.filter((task) => tour.done.includes(task.id)).length;
      element('small', ready === own.length ? '✓' : ready + '/' + own.length, tab);
    }
    const rows = element('div', '', body);
    rows.className = 'tour-list';
    for (const [i, task] of list().filter((o) => o.group === page).entries()) {
      const ready = tour.done.includes(task.id), at = targetOf(task, w, p), cost = costOf(task, p);
      const row = button('', () => {
        close();
        choose(task.id);
      }, rows, rowKeys[i]);
      row.dataset.task = task.id;
      row.classList.toggle('ready', ready);
      if (task.id === tour.task) row.setAttribute('aria-current', 'true');
      element('i', ready ? '✓' : '', row).setAttribute('aria-hidden', 'true');
      element('strong', title(task), row);
      const far = at && dist(p, at) > (task.near || 45) ? dist(p, at) : 0;
      const notes = [
        cost && !ready ? '$' + money(cost) : '',
        far > 950 ? (far / 1000).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 }) + ' km' : far ? metres(far) + ' m' : '',
      ].filter(Boolean);
      element('small', notes.join(' · '), row);
      row.setAttribute('aria-label', title(task) + (ready ? ' · ' + t('tour_done') : '') + (notes.length ? ' · ' + notes.join(' · ') : ''));
    }
    tabs.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function confirmReset() {
    dialog('tour_reset');
    element('p', t('tour_resetAsk'));
    button(t('tour_reset'), () => {
      tour.done = [];
      cheer = then = null;
      watch.reset();
      savePrefs();
      refresh();
      menu(page);
    }, content, 'Enter').id = 'tour-reset-yes';
    button(t('rentalBack'), () => menu(page), content, '0');
  }

  return {
    tutor, menu, open, begin, invite, speak, called, refresh,
    callNoa() {
      tour.who = 'noa';
      tutor.choose('noa');
      tour.small = true;
      invite(true);
    },
    get waiting() { return waiting; },
    wait() {
      waiting = true;
      Object.assign(tutor, { v: 0, act: null, fresh: true });
      notice(t('duoWaiting'));
    },
    resume() { waiting = false; },
    get hidden() {
      return absent();
    },
    // Things only the page knows, such as a photo or a mark on the map.
    event: (name) => seen.add(name),
    aim: () => target && (gap > 3 || target.first ? target : null),
    tick(world, player, step, view) {
      if (absent()) tutor.way = 'away';
      else if (!waiting) tutor.step(world, player, step, view);
    },
    update(world, player, room) {
      const met = !w;
      [w, p, shared] = [world, player, room];
      if (fresh) {
        tour.done = alreadyDone(p);
        fresh = false;
      }
      finish(watch(w, p, seen, shared));
      seen.clear();
      if (met && !tour.hidden) tutor.play('wave', w);
      refresh();
    },
  };
}
