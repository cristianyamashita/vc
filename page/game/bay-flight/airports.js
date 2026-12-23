import * as T from 'three';
import { airports, clamp, destinations, distance, runway } from './geography.js';
import { fleet } from './flight.js';
import { nm } from './instruments.js';

const $ = (id) => document.getElementById(id);
const byCode = (code) => airports.find((a) => a.code === code);
export function airportName(a, t) {
  const key = { HND: 'haneda', NRT: 'narita', RJTF: 'chofu', SFO: 'sf', OAK: 'oakland', SJC: 'sanJose' }[
    a.code
  ];
  return key ? t(key) : a.name;
}
export const otherField = (code) => airports.find((a) => a.code !== code).strips[0];

// The directory has its own draft. Closing it must leave the current flight intact.
export function airportDirectory({ show, t, saveTags, launch, navigate }) {
  let editing = 'from',
    from,
    to,
    labels;
  const list = $('airfieldList');
  const rows = airports.map((a) => {
    const b = document.createElement('button');
    b.innerHTML =
      '<b>' +
      a.code +
      '</b><span>' +
      a.name +
      '</span><small>' +
      Math.round(a.strips[0].length) +
      ' m</small>';
    b.dataset.code = a.code;
    b.onclick = () => {
      const r = a.strips[0];
      if (editing === 'from') {
        if (to.code === r.code) to = from;
        from = r;
        editing = 'to';
      } else {
        if (from.code === r.code) from = to;
        to = r;
      }
      update();
    };
    list.append(b);
    return b;
  });
  $('routePlane').replaceChildren(...fleet.map((a, i) => new Option(a.name, i)));
  const runway = (id, current) => {
    const el = $(id);
    const choices = destinations.filter((r) => r.code === current.code);
    el.replaceChildren(...choices.map((r) => new Option(r.id + ' · ' + Math.round(r.length) + ' m', r.id)));
    el.value = current.id;
    el.onchange = () => {
      const selected = choices.find((r) => r.id === el.value);
      if (id === 'departRunway') from = selected;
      else to = selected;
      update();
    };
  };
  function update() {
    for (const [side, r] of [
      ['from', from],
      ['to', to],
    ]) {
      const b = $(side + 'Airport');
      b.querySelector('strong').textContent = r.code + ' · ' + airportName(byCode(r.code), t);
      b.setAttribute('aria-pressed', editing === side);
    }
    for (const b of rows) {
      b.querySelector('span').textContent = airportName(byCode(b.dataset.code), t);
      b.classList.toggle('origin', b.dataset.code === from.code);
      b.classList.toggle('arrival', b.dataset.code === to.code);
      b.setAttribute('aria-pressed', b.dataset.code === (editing === 'from' ? from.code : to.code));
    }
    runway('departRunway', from);
    runway('arriveRunway', to);
    $('distance').textContent = from.code + ' → ' + to.code + ' · ' + nm(from, to) + ' NM';
    $('tags').setAttribute('aria-pressed', labels);
    const a = fleet[+$('routePlane').value];
    const short =
      Math.min(from.length, to.length) <
      { wide: 2250, airliner: 1500, regional: 1300, business: 1000, turboprop: 850, piston: 0 }[a.type];
    $('shortStrip').hidden = !short;
    $('practice').textContent = t('practice') + ' · ' + to.code;
    $('depart').textContent = t('depart') + ' · ' + from.code;
  }
  $('routePlane').onchange = update;
  $('lightPlane').onclick = () => {
    $('routePlane').value = fleet.findIndex((a) => a.name === 'Cessna 172');
    update();
  };
  $('fromAirport').onclick = () => {
    editing = 'from';
    update();
  };
  $('toAirport').onclick = () => {
    editing = 'to';
    update();
  };
  $('reverse').onclick = () => {
    [to, from] = [from, to];
    update();
  };
  $('tags').onclick = () => {
    labels = !labels;
    saveTags(labels);
    update();
  };
  $('depart').onclick = () => launch(from, to, fleet[+$('routePlane').value], 'runway');
  $('practice').onclick = () => launch(to, to, fleet[+$('routePlane').value], 'final');
  $('toGPS').onclick = () => navigate(to);
  return (origin, target, a, visible) => {
    from = origin;
    to = origin.code === target.code ? otherField(origin.code) : target;
    labels = visible;
    $('routePlane').value = fleet.indexOf(a);
    editing = 'from';
    update();
    show('directory', 'airports');
  };
}

// Place the closest visible airfields above the actual strip, prioritising the GPS target.
export function airportMarkers() {
  const point = new T.Vector3();
  const labels = airports.map((a) => {
    const el = document.createElement('div');
    el.innerHTML = '<b>' + a.code + '</b> <span></span>';
    $('markers').append(el);
    return { a, el };
  });
  return (s, cam, target, visible, cabin = false) => {
    const root = $('markers');
    root.hidden = !visible;
    if (!visible) return;
    const w = root.clientWidth,
      h = root.clientHeight,
      edge = w < 600 ? 91 : 108,
      current = s.ground && runway(s)?.code,
      used = [];
    for (const item of labels) {
      item.el.hidden = true;
      item.target = target.code === item.a.code;
      item.range = distance(s, item.target ? target : item.a);
    }
    labels.sort((a, b) => Number(b.target) - Number(a.target) || a.range - b.range);
    for (const { a, el, target: active, range } of labels) {
      if (a.code === current || (active && s.final) || range < 1000 || range > (active ? 40000 : 25000))
        continue;
      const location = active ? target : a;
      point.set(location.x, location.y + 8, location.z).project(cam);
      const x = ((point.x + 1) * w) / 2,
        y = ((1 - point.y) * h) / 2;
      if (point.z > 1 || point.z < -1 || x < edge || x > w - edge || y < 125 || y > h * (cabin ? 0.5 : 0.69))
        continue;
      // Keep the caption clear of the airspeed and altitude scales. Only
      // the pointer tracks the precise projection at the edges of the HUD.
      const center = clamp(x, edge + 33, w - edge - 33);
      if (used.some((p) => Math.abs(p.x - center) < 122 && Math.abs(p.y - y) < 54)) continue;
      used.push({ x: center, y });
      el.classList.toggle('target', active);
      el.style.left = Math.round(center) + 'px';
      el.style.setProperty('--offset', Math.round(x - center) + 'px');
      el.style.top = Math.round(y) + 'px';
      el.querySelector('span').textContent = (range / 1852).toFixed(1) + ' NM';
      el.hidden = false;
      if (used.length >= (w < 740 ? 1 : 3)) break;
    }
  };
}
