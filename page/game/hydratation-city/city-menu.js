import { boatOf, marinaAt, docks, marinas, pierDock, secrets, cup } from './harbor.js';
import { pier, rideKinds, rides } from './pier.js';
import { islands } from './shore.js';
import { agency, dist } from './world.js';
import { visit } from './addresses.js';
import { forSale } from './car-market.js';
import { usedLots } from './car-lots.js';
import { stations } from './fuel-stations.js';
import { stationName } from './fuel-ui.js';
import { clubs } from './clubs.js';
import { mansions, shorefront } from './lake.js';
import { resorts } from './seafront.js';
import { team, member, bases, bankFront, meet, night, eventTarget } from './events.js';
import {
  decorated,
  islandPrice,
  interiorKey,
  furnishings,
  palettes,
  wallUnits,
} from './properties.js';
import { deedOf, homeAt, tenanted } from './estate.js';
import { homeName, ownHomes } from './estate-ui.js';
import { garage, occupiedCar } from './core.js';
import { complaints, stretcherReady, treated, treatments, unitOf } from './medic.js';
export function objective(w, p) {
  const b = boatOf(w, p);
  return b?.trial ? cup[b.trial.index] : eventTarget(w, p);
}
const signs = ['◆', '●', '▲'];
export function activityText(w, p, t) {
  const b = boatOf(w, p),
    h = team(w),
    m = member(w, p),
    j = p.activity;
  if (b && b.z > 4950) {
    const nearest = islands
      .filter((i) => !p.found?.includes(i.place))
      .sort((a, c) => dist(a, b) - a.r - dist(c, b) + c.r)[0];
    if (nearest && dist(b, nearest) - nearest.r < 1550) {
      const direction = Math.atan2(nearest.z - b.z, nearest.x - b.x) - b.a;
      const arrow = '↑↗→↘↓↙←↖'[(Math.round((direction * 4) / Math.PI) + 8) % 8];
      return Math.round(Math.abs(b.v) * 3.6) + ' km/h · ' + t('landAhead') + ' ' + arrow;
    }
  }
  if (b)
    return (
      t(b.jet ? 'jet' : 'speedboat') +
      ' · ' +
      Math.round(Math.abs(b.v) * 3.6) +
      ' km/h' +
      (b.trial ? ' · ' + (b.trial.index + 1) + '/8 · ' + ((w.tick - b.trial.at) / 30).toFixed(1) + 's' : '')
    );
  if (m)
    return (
      t('role' + m.role) +
      ' · ' +
      t(h.phase === 'escape' ? 'crewEscape' : h.phase) +
      (h.phase === 'puzzle'
        ? ' · ' + (m.role === 1 ? h.progress + '/3' : h.code?.map((k) => signs[k]).join(' '))
        : '')
    );
  if (j?.role === 0 && j.patient) return '✚ ' + Math.ceil(j.patient.state) + '% · ' + medicText(w, p, t, j);
  if (j?.kind === 'nightRace')
    return (
      t('nightRace') +
      ' · ' +
      (w.tick < j.start ? Math.ceil((j.start - w.tick) / 30) : ((w.tick - j.start) / 30).toFixed(1) + ' s')
    );
  return '';
}
// The next thing to do for the patient, in a few words.
function medicText(w, p, t, j) {
  const { patient: s, care, load, wrong } = j, unit = unitOf(w, j);
  if (j.stage) return unit?.driver === p.id ? t('transport') : t('medicBoard');
  if (care) return t(care.kind === 'check' ? 'medicCheck' : care.kind);
  if (load) return t('stretcher');
  if (treated(s)) return t(stretcherReady(unit, s) ? 'medicLoad' : 'medicBring');
  if (!s.known) return t(w.tick - j.urgent < 150 ? 'medicUrgent' : 'medicGo');
  const left = treatments.flatMap((k, i) => (s.needs.includes(k) && !s.given.includes(k) ? t(complaints[i]) : []));
  return (w.tick - wrong < 90 ? t('medicWrong') + ' · ' : '') + left.join(' + ');
}
export function cityMenu(
  w,
  p,
  cam,
  { dialog, element, button, option, close, t, estate, setPin, locate, settings, savePrefs, room },
  page = 'explore',
) {
  const b = boatOf(w, p),
    m = marinaAt(p),
    car = occupiedCar(w, p),
    own = homeAt(p),
    // Somebody else lives in a home with a tenant.
    movable = own && own !== (p.primary || 'home') && !tenanted(deedOf(p, own)),
    r = visit(p.floor);
  const h = team(w),
    me = member(w, p);
  const open = (k) =>
    cityMenu(w, p, cam, { dialog, element, button, option, close, t, estate, setPin, locate, settings, savePrefs, room }, k);
  dialog(page);
  const list = element('div');
  list.className = 'city-list';
  const info = (s) => element('p', s, list);
  const link = (k, to = k) => button(t(k), () => open(to), list);
  const action = (key, txt = t(key)) => option(key, txt, list);
  const gps = (d, name = t(d.place)) =>
    button(
      '◎ ' + name + ' · ' + Math.round(dist(p, d)) + ' m',
      () => {
        close();
        setPin(d);
      },
      list,
    );
  const cost = (label, n) => label + ' · $' + n;
  if (page === 'portMenu') {
    info(t('lifeHelp'));
    if (b) {
      if (!b.trial && b.crew[0] === p.id && dist(b, marinas[1].berth) < 35)
        action('cup', cost(t('cup'), 1200));
      if (marinas.some((o) => dist(o.berth, b) < 24) || docks.some((o) => dist(o.berth, b) < 24))
        action('landBoat');
    } else if (m && !car) {
      const free = !marinas.includes(m);
      action('speedboat', cost(t('speedboat'), free ? 0 : 350));
      action('jet', cost(t('jet'), free ? 0 : 150));
      if (w.boats?.some((v) => dist(m.berth, v) < 23)) action('boardBoat');
      if (m.moors) info(t('mooringHelp'));
    }
    for (const d of docks)
      if (marinas.includes(d) || p.found?.includes(d.place)) gps(b ? { ...d.berth, place: d.place } : d);
    if (p.loot?.length && !p.owned.includes('coralGT'))
      info(t('coralGT') + ' · ' + Math.min(4, p.loot.length) + '/4');
    for (const i of secrets.slice(islands.length)) if (p.found?.includes(i.place)) gps(i);
    for (const [k, n] of Object.entries(p.records ?? {})) info(t(k) + ' · ' + (n / 30).toFixed(2) + ' s');
  } else if (page === 'onlineStore') {
    gps({ ...garage(p), place: 'garage', floor: 'G' });
    if (p.loot?.length && !p.owned.includes('coralGT')) {
      if (!car && dist(p, garage(p)) < 8 && p.loot.length >= 4) action('coralGT');
      else info(t('coralGT') + ' · ' + Math.min(4, p.loot.length) + '/4');
    }
    if (r?.a.penthouse) action('lift');
    if (own) {
      info(homeName(own, t) + ' · $' + p.cash);
      if (movable) action('re:live:' + own, t('estateLive'));
      if (decorated(p)) for (const key of furnishings) link(key);
      const slots = p.slots || 1;
      if (slots < 4) action('expand.' + slots, cost(t('expand') + ' × ' + slots * 2, 1500));
      if (p.found?.includes('sol') && !p.homes?.includes('sol')) action('buy.sol', cost(t('sol') + ' (+$160/min)', islandPrice));
    } else info(t('jobsHelp'));
    for (const door of ownHomes(p)) gps(door, homeName(door.estate, t));
    gps(agency);
    if (dist(p, garage(p)) < 8)
      for (const [i, item] of (p.storage ?? []).entries())
        action('retrieve' + i, t('retrieve') + ' · ' + t(item.type));
  } else if (furnishings.includes(page)) {
    const id = interiorKey(p);
    palettes.forEach((color, i) => {
      const key = '' + furnishings.indexOf(page) + i,
        price = p.styles?.includes(key) ? 0 : 250;
      const btn = button(
        cost(t(page === 'wallUnit' ? wallUnits[i] : page), price),
        () => {
          cam.previewSlot = page;
          cam.preview = { ...w.decor, [id]: { ...w.decor?.[id], [page]: color } };
          document.getElementById('modal').classList.add('previewing');
          dialog(page);
          option('style.' + key, cost(t('installNow'), price));
          button(t('no'), () => {
            delete cam.preview;
            delete cam.previewSlot;
            document.getElementById('modal').classList.remove('previewing');
            open(page);
          });
        },
        list,
      );
      btn.style.borderLeft = '18px solid #' + color.toString(16).padStart(6, '0');
    });
  } else if (page === 'radio') {
    if (!settings.sound) info(t('radioMuted'));
    for (let i = 0; i < 4; i++) {
      const control = action('fm' + i);
      control.disabled = car?.driver !== p.id;
      control.classList.toggle('active', i === (car?.fm || 0));
    }
    const input = element('input', '', list);
    input.type = 'range';
    input.min = 0;
    input.max = 100;
    input.value = settings.radioVolume ?? 48;
    input.setAttribute('aria-label', t('radio'));
    input.oninput = () => {
      settings.radioVolume = +input.value;
      savePrefs();
    };
  } else if (page === 'shift') {
    info(t('jobsHelp'));
    bases.forEach((base, i) => {
      if (!car && dist(p, base) < 20) action('shift' + i, t('shift') + ' · ' + t(base.place));
      else gps(base);
    });
  } else if (page === 'shootingClubs') {
    // The map opens with the club and the player in it.
    for (const c of [...clubs].sort((a, b) => dist(p, a.door) - dist(p, b.door))) {
      const best = p.scores?.[c.id];
      button(
        `◎ ${t(c.name)} · ${Math.round(dist(p, c.door))} m` + (best === undefined ? '' : ` · ${t('rangeBest')} ${best}`),
        () => locate(c.door),
        list,
      );
    }
    info(t('rangeAdvice'));
  } else if (page === 'fuelStations') {
    for (const s of [...stations].sort((a, b) => dist(p, a) - dist(p, b)))
      button(`⛽ ${stationName(s.id, t)} · ${Math.round(dist(p, s))} m` + (p.stations?.some((d) => d.id === s.id) ? ' · ' + t('stationYours') : ''), () => locate(s.arrival), list);
    info(t('fuelAdvice'));
    info(t('fuelGuide'));
  } else if (page === 'usedCars') {
    for (const { id, desk } of [...usedLots].sort((a, b) => dist(p, a.desk) - dist(p, b.desk)))
      button(
        `$ ${t(id)} · ${Math.round(dist(p, desk))} m` + (w.market ? ` · ${forSale(w, id).length} ${t('usedStock')}` : ''),
        () => locate(desk),
        list,
      );
    info(t('usedAdvice'));
    info(t('usedCycle'));
    info(t('extraHelp'));
  } else if (page === 'resorts') {
    for (const { arrival } of [...resorts].sort((a, b) => dist(p, a.arrival) - dist(p, b.arrival)))
      button(`☂ ${t(arrival.place)} · ${Math.round(dist(p, arrival))} m`, () => locate(arrival), list);
    gps(marinas.find((m) => m.resort));
    info(t('resortAdvice'));
  } else if (page === 'lake') {
    button(`≈ ${t('lakeDrive')} · ${Math.round(dist(p, shorefront.arrival))} m`, () => locate(shorefront.arrival), list);
    for (const { arrival } of [...mansions].sort((a, b) => dist(p, a.arrival) - dist(p, b.arrival)))
      button(`⌂ ${t(arrival.place)} · ${Math.round(dist(p, arrival))} m`, () => locate(arrival), list);
    info(t('lakeAdvice'));
  } else if (page === 'pierPark') {
    button(`★ ${t(pier.name)} · ${Math.round(dist(p, pier.arrival))} m`, () => locate(pier.arrival), list);
    gps(pierDock);
    for (const kind of rideKinds) info(t('ride_' + kind) + ' · $' + rides[kind].price);
    info(t('pierAdvice'));
  } else if (page === 'nightRace') {
    gps(meet);
    info('22:00 – 04:00 · ' + t('gateRun'));
    if (night(w) && car && dist(car, meet) < 32)
      for (let k = 0; k < 2; k++)
        for (const [i, n] of [0, 200, 500].entries())
          action('race' + k + i, t(k ? 'longRun' : 'shortRun') + ' · $' + n + ' → $' + (n * 4 + 300));
  } else if (page === 'vault') {
    info(t('bankHelp'));
    gps(bankFront);
    if (!me && room && car) action('crewJoin');
    if (!room) info(t('roomOnly'));
    if (me) {
      for (const m of h.members)
        info(
          [
            m.ready ? '✓' : '○',
            m.name,
            t('role' + m.role),
            t(m.model),
            m.share + '%',
            '$' + 120 * m.share,
          ].join(' · '),
        );
      if (h.phase === 'plan') {
        if (me === h.members[0]) {
          action('crewSwap');
          action('crewShare');
        }
        if (h.members.length > 1 && !me.ready) action('crewReady');
      } else if (h.phase === 'puzzle' && me.role === 1) signs.forEach((s, i) => action('crew' + i, s));
    }
  } else {
    if (p.rescue && w.soloControls) action('hurry');
    if (p.activity?.role === 0) {
      const { done = 0, earned = 0 } = p.activity;
      info(t('medic') + ' · ' + t('medicCalls') + ' ' + done + ' · $' + earned);
      action('abortEvent', t('endShift'));
    } else if (p.activity) action('abortEvent');
    if (car) link('radio');
    // From inside a home that is not the main one yet
    if (movable) action('re:live:' + own, t('estateLive'));
    link('portMenu');
    link('onlineStore');
    link('shift');
    link('nightRace');
    link('vault');
    link('usedCars');
    link('fuelStations');
    link('shootingClubs');
    link('resorts');
    link('lake');
    link('pierPark');
    if (r?.a.penthouse) action('lift');
    if (b && dist(b, marinas[1].berth) < 35 && !b.trial) action('cup');
    // Last, so that the others keep their numbers
    if (p.deeds?.length || p.lease) button(t('estateMine'), () => estate('mine', () => open(page)), list);
  }
  if (page !== 'explore') link('explore');
}
