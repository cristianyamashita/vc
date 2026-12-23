import { resources, kinds } from './rules.js';
const paths = {
  castle: 'M3 20V5h3v3h3V3h6v5h3V5h3v15H3Zm7 0v-5a2 2 0 0 1 4 0v5M6 12h1m10 0h1m-6-5v2',
  play: 'M6 3v18l14-9Z',
  follow: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m9-11v5m0 12v5M1 12h5m12 0h5m-11-2a2 2 0 1 1 0 4 2 2 0 1 1 0-4',
  shield: 'M12 2Q8 5 3 5v6q0 6 9 11 9-5 9-11V5q-5 0-9-3ZM12 3v18',
  swords:
    'm3 3 5 1 12 13-3 3L4 8ZM14 19l5-5m-2 3 4 4m0-18-5 1-3 4m3 3 4-3ZM8 13l-4 4 3 3 4-4m-6-2 5 5m-3-2-4 4',
  star: 'm12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8ZM4 4l2 2m12 0 2-2M4 20l2-2m12 0 2 2',
  treaty: 'M3 20h18M5 17h14M6 16V10m4 6V10m4 6V10m4 6V10M2 8h20L12 2Z',
  letter: 'M2 5h20v14H2Zm0 0 10 8L22 5M2 19l7-8m13 8-7-8',
  route: 'M3 7h17m-5-4 5 4-5 4M21 17H4m5-4-5 4 5 4',
  gift: 'M4 11h16v10H4Zm-2-4h20v4H2Zm10 0v14M12 7Q10 0 6 3 3 8 12 7Zm0 0q2-7 6-4 3 5-6 4Z',
  handshake: 'M2 6l4-2 3 2h5l4-2 4 2-2 9-3 1-4 4H9l-5-5Zm7 0-3 5q2 2 5-1l2-1 5 6m-7 4-2-2m6 1-3-3',
  quill: 'M4 20 17 7M7 17c0-6 1-9 6-12 3-2 6-2 9-2-1 4-1 7-5 10l-4 0 1 2q-2 2-7 2M3 21h12',
  scales: 'M4 7h16M12 3V21M8 21h8M5 7l-4 8h8L5 7m14 0-4 8h8l-4-8M1 15q4 5 8 0m6 0q4 5 8 0M10 5l2-2 2 2',
  scroll:
    'M6 21c-3 0-4-1-4-4h12c0 3 1 4 3 4H6Zm11 0q3 0 3-4V6q0-3-3-3H6Q4 3 4 5v12M9 7h6M9 11h6M20 8h3V6q0-3-3-3h-3',
  settings:
    'M9 3l.5-1h5l.5 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-.5 3h-5L9 19l-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1 2-1V3ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v3M12 20v3M1 12h3m16 0h3M4 4l2.1 2.1M18 18l2 2M4 20l2-2M18 6l2-2',
  moon: 'M21 13A9.2 9.2 0 1 1 11 3c-3 6 1 12 10 10Z',
  sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'm5 5 14 14M19 5 5 19',
  home: 'M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10',
  expand: 'M14 4h6v6m-6 0 6-6M4 14v6h6m-6 0 6-6',
  rotateL: 'M4 5v6h6M4 11a8 8 0 1 1 1 5',
  rotateR: 'M20 5v6h-6m6 0a8 8 0 1 0-1 5',
  undo: 'm8 4-6 6 6 6m-6-6h11q8 0 8 9',
  forward: 'm6 6 6 6-6 6m7-12 6 6-6 6',
  right: 'm8 5 7 7-7 7',
  left: 'm16 5-7 7 7 7',
  camera: 'M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2Zm13 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  grid: 'm12 2 8.7 5v10L12 22l-8.7-5V7Zm0 0v5.7L8.3 10v4l3.7 2.3 3.7-2.3v-4L12 7.7m-8.7 9.3 5-3m7.4 0 5 3',
  lock: 'M5 10h14v11H5Zm3 0V7a4 4 0 0 1 8 0v3m-4 4v3',
  check: 'm4 13 5 5L20 6',
  task: 'M5 22V3m0 1c5-4 10 4 15 0v10c-5 4-10-4-15 0',
  crown: 'M4 16 2 6l6 5 4-8 4 8 6-5-2 10ZM5 20h14',
  hammer: 'm10 9 3 3L5 21H2v-3l8-9Zm-3-3 4-4 3 3h2l6 6-5 5-5-5v-2Z',
  upgrade: 'm5 12 7-7 7 7m-14 6 7-7 7 7',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  spring: 'M12 22V10M12 17C5 17 3 14 3 9c6 0 9 3 9 8Zm0-5q0-10 9-10 0 10-9 10Z',
  autumn: 'M4 20 16 8m-10 9C0 7 14 4 21 3c-1 12-5 20-15 14Zm5-4h5',
  snow: 'M12 2v20M3 7l18 10M3 17 21 7M9 3l3 3 3-3M9 21l3-3 3 3M3 11l4-2-1-4m12 14-1-4 4-2M6 19l1-4-4-2M18 5l-1 4 4 2',
  map: 'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3Zm6-3v17m6-14v17',
  book: 'M12 6C9 3 5 3 2 4v15q6-2 10 1 4-3 10-1V4q-6-2-10 2v14',
  pick: 'M4 3c7 0 12 5 16 13l-8-6L4 21l-2-2L11 9Z',
  cart: 'M2 4h3l3 12h12l2-9H6m2 14h1m9 0h1',
};
export function icon(key, size = 18) {
  return `<svg aria-hidden="true" class="glyph" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key] || paths.right}"/></svg>`;
}
export const asset = (name, size = 22) => {
  const i = [...resources, 'people', 'seal'].indexOf(name),
    idx = i === -1 ? kinds.indexOf(name) : i;
  const x = ((idx % 4) * 100) / 3,
    y = (i < 0 ? 50 : 100) * Math.floor(idx / 4);
  return `<i aria-hidden="true" class="asset ${i < 0 ? 'structure' : 'item'}" style="--dim:${size}px;background-position:${x}% ${y}%"></i>`;
};
export const escapeText = (v) =>
  String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const $ = (id) => document.getElementById(id);
export const signed = (n) => (n > 0 ? '+' + n : String(n));
export const terrainIcon = (type) =>
  ({ meadow: 'food', river: 'water', forest: 'wood', goldVein: 'gold', oreVein: 'ore', ruin: 'science' })[type];
export const terrainFor = (kind) => ({ camp: 'forest', mine: 'mineBuild', dock: 'river' })[kind] || 'meadow';
export const seasonIcon = ['spring', 'sun', 'autumn', 'snow'];
export function art(age) {
  return `<div class="age-picture" style="background-position:${(age % 2) * 100}% ${age > 1 ? 100 : 0}%"></div>`;
}
export function format(t) {
  const amount = (delta = {}, compare = null, plus = false) =>
    `<span class="amount">${Object.entries(delta)
      .filter(([, n]) => n !== 0)
      .map(
        ([k, n]) =>
          `<span class="${(compare && compare[k] < n) || n < 0 ? 'negative' : ''}" aria-label="${t(k)} ${n}" title="${t(k)}">${asset(k, 18)}${plus ? signed(n) : n}</span>`,
      )
      .join('')}</span>`;
  const btn = (action, body, classes = '', attrs = '') =>
    `<button data-action="${action}" class="${classes}" ${attrs}>${body}</button>`;
  const label = (action, key, ico, classes = '', attrs = '') => btn(action, icon(ico) + t(key), classes, attrs);
  const bar = (value, max) =>
    `<div class="bar"><i style="width:${Math.min(100, (value / max) * 100)}%"></i></div>`;
  const progress = (value, max, name) =>
    `<div class="row meter ${value >= max ? 'done' : ''}"><span>${name}</span><b>${value >= max ? icon('check', 15) : ''}${value}/${max}</b></div>${bar(value, max)}`;
  return { amount, btn, label, bar, progress };
}
