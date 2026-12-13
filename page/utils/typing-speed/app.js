'use strict';

const $ = id => document.getElementById(id);
const editor = $('editor');
const text = $('text');
const rows = $('rows');
const rowTemplate = $('line-template').content.firstElementChild;
const limit = $('limit');
const help = document.querySelector('dialog');
const modes = document.querySelectorAll('button[data-mode]');
const prefsKey = 'vc.typingSpeed.v1';

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function save(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Storage may be disabled. */ }
}

let saved;
try { saved = JSON.parse(read(prefsKey)); } catch { /* Use defaults. */ }
const prefs = {
  mode: ['line', 'recent', 'total'].includes(saved?.mode) ? saved.mode : 'line',
  limit: Number.isSafeInteger(saved?.limit) && saved.limit >= 2 ? saved.limit : 10,
  wrap: saved?.wrap !== false
};
let lang = read('app_lang') || navigator.language.split('-')[0];
if (!Object.hasOwn(translations, lang)) lang = 'en';
let decimal;

// Time order drives Total and Recent. Text order keeps the same timestamps
// attached to their lines when an edit moves part of a line to another one.
const times = [];
const marks = [];
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
let previous = '';
let beforeStart;
let composing = false;
let lines = [];
let activeLine = -1;

function editRange(value, caret) {
  // Bound the common prefix/suffix by the selection. Matching text on either
  // side (such as two adjacent blank lines) must not move the edit point.
  let start = Math.min(beforeStart ?? caret, caret, previous.length);
  if (!value.startsWith(previous.slice(0, start))) {
    start = 0;
    while (previous[start] === value[start]) start++;
  }
  let oldEnd = previous.length;
  let end = value.length;
  while (oldEnd > start && end > caret && previous[oldEnd - 1] === value[end - 1]) {
    oldEnd--;
    end--;
  }
  return { start, end, oldEnd };
}

function recordEdit(type) {
  const now = performance.now();
  const value = text.value;
  const { start, end, oldEnd } = editRange(value, text.selectionStart);
  beforeStart = undefined;
  // An erasure keeps the keystrokes already measured at the edit point.
  let split = marks.length;
  while (split && marks[split - 1].offset > start) split--;
  while (split < marks.length && marks[split].offset <= oldEnd) {
    marks[split].offset = start;
    split++;
  }
  const tail = marks.splice(split);
  const add = offset => {
    times.push(now);
    marks.push({ offset, time: now });
  };
  const inserted = value.slice(start, end);
  if (type.startsWith('insertFromPaste') && inserted) {
    const newline = inserted.indexOf('\n');
    add(newline < 0 ? end : start + newline);
  } else if (type.startsWith('insert') && inserted) {
    if (inserted.length === 1) {
      if (inserted !== '\n') add(end);
    } else {
      for (const { segment, index } of graphemes.segment(inserted)) {
        if (segment !== '\n') add(start + index + segment.length);
      }
    }
  }
  for (const mark of tail) {
    mark.offset += end - oldEnd;
    marks.push(mark);
  }
  const changedLines = inserted.includes('\n') || previous.slice(start, oldEnd).includes('\n');
  previous = value;
  if (changedLines) renderLines();
  else renderEditedLine(start, split);
}

function sample(count, first, last) {
  const seconds = count > 1 ? (last - first) / 1000 : 0;
  // The first keystroke starts the clock. N keystrokes span N - 1 intervals.
  const speed = seconds > 0 ? (count - 1) / seconds : 0;
  return { count, seconds, speed };
}

function duration(seconds) {
  const tenths = Math.round(seconds * 10);
  const pad = n => String(n).padStart(2, '0');
  return pad(Math.floor(tenths / 600)) + ':' + pad(Math.floor(tenths / 10) % 60)
    + (lang === 'pt' ? ',' : '.') + tenths % 10;
}

function showMetrics() {
  const start = prefs.mode === 'recent' ? Math.max(0, times.length - prefs.limit) : 0;
  const stats = prefs.mode === 'line' ? lines[activeLine]
    : sample(times.length - start, times[start], times.at(-1));
  const perMinute = stats.speed * 60;
  $('per-minute').textContent = Math.round(perMinute);
  $('per-second').textContent = decimal.format(stats.speed);
  $('count').textContent = stats.count;
  $('duration').textContent = duration(stats.seconds);
  const dial = Math.min(600, perMinute);
  $('arc').setAttribute('stroke-dasharray', dial + ' 600');
  $('needle').style.transform = 'rotate(' + (dial * 0.4 - 120) + 'deg)';
}

function followCursor(force = false) {
  if (composing || text.value !== previous) return;
  const cursor = text.selectionDirection === 'backward' ? text.selectionStart : text.selectionEnd;
  const index = previous.slice(0, cursor).split('\n').length - 1;
  if (index === activeLine && !force) return;
  if (index !== activeLine) {
    rows.children[activeLine]?.classList.remove('active');
    activeLine = index;
    rows.children[index].classList.add('active');
  }
  $('current-line').textContent = translations[lang].currentLine.replace('{n}', index + 1);
  showMetrics();
}

function syncScroll() {
  rows.style.transform = 'translateY(' + -text.scrollTop + 'px)';
}

function syncWidth() {
  rows.style.setProperty('--scrollbar', (text.offsetWidth - text.clientWidth) + 'px');
  syncScroll();
}

function createRow(index) {
  const row = rowTemplate.cloneNode(true);
  row.firstElementChild.textContent = index + 1;
  rows.append(row);
  return row;
}

function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function renderLine(index, content, offset, from) {
  const end = offset + content.length;
  let next = from;
  let first = Infinity;
  let last = -Infinity;
  while (next < marks.length && marks[next].offset <= end) {
    const time = marks[next++].time;
    first = Math.min(first, time);
    last = Math.max(last, time);
  }
  const stats = sample(next - from, first, last);
  lines[index] = stats;
  const row = rows.children[index] || createRow(index);
  setText(row.children[1], prefs.wrap ? content : '');
  if (prefs.mode === 'line') {
    const cells = row.lastElementChild.children;
    setText(cells[0], String(stats.count));
    setText(cells[1], stats.seconds ? String(Math.round(stats.speed * 60)) : '—');
    setText(cells[2], stats.seconds ? decimal.format(stats.speed) : '—');
  }
  return next;
}

// Ordinary typing only changes one row, even after a large paste.
function renderEditedLine(start, split) {
  const prefix = previous.slice(0, start);
  const index = prefix.split('\n').length - 1;
  const lineStart = prefix.lastIndexOf('\n') + 1;
  const nextBreak = previous.indexOf('\n', start);
  const content = previous.slice(lineStart, nextBreak < 0 ? previous.length : nextBreak);
  while (split && marks[split - 1].offset >= lineStart) split--;
  renderLine(index, content, lineStart, split);
  followCursor(true);
}

function renderLines() {
  let offset = 0;
  let next = 0;
  lines = [];
  previous.split('\n').forEach((content, index) => {
    next = renderLine(index, content, offset, next);
    offset += content.length + 1;
  });
  while (rows.childElementCount > lines.length) rows.lastChild.remove();
  followCursor(true);
  syncWidth();
}

function applyPreferences() {
  editor.dataset.mode = prefs.mode;
  modes.forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === prefs.mode));
  $('window-size').hidden = prefs.mode !== 'recent';
  limit.value = prefs.limit;
  $('wrap').checked = prefs.wrap;
  text.wrap = prefs.wrap ? 'soft' : 'off';
  renderLines();
}

function translate() {
  const t = translations[lang];
  document.documentElement.lang = lang;
  document.title = t.title;
  $('lang-switcher').value = lang;
  text.placeholder = t.placeholder;
  text.setAttribute('aria-label', t.text);
  decimal = new Intl.NumberFormat(lang === 'pt' ? 'pt-BR' : lang,
    { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
  document.querySelectorAll('[data-text]').forEach(el => el.textContent = t[el.dataset.text]);
  document.querySelectorAll('[data-label]').forEach(el => {
    el.setAttribute('aria-label', t[el.dataset.label]);
    el.title = t[el.dataset.label];
  });
}

text.addEventListener('beforeinput', () => {
  if (!composing) beforeStart = text.selectionStart;
});
text.addEventListener('input', event => {
  if (!composing && !event.isComposing) recordEdit(event.inputType || 'insertText');
});
text.addEventListener('compositionstart', () => {
  composing = true;
  beforeStart = text.selectionStart;
});
text.addEventListener('compositionend', event => {
  composing = false;
  recordEdit(event.data ? 'insertCompositionText' : 'deleteCompositionText');
});
text.addEventListener('scroll', syncScroll);
new ResizeObserver(syncWidth).observe(text);
document.addEventListener('selectionchange', () => followCursor());
rows.parentElement.addEventListener('wheel', event => {
  if (event.target === text || event.ctrlKey) return;
  event.preventDefault();
  text.scrollTop += event.deltaY * (event.deltaMode === 1 ? 32 : 1);
}, { passive: false });

modes.forEach(button => button.addEventListener('click', () => {
  prefs.mode = button.dataset.mode;
  save(prefsKey, JSON.stringify(prefs));
  applyPreferences();
}));
limit.addEventListener('input', () => {
  if (!limit.validity.valid || !Number.isSafeInteger(limit.valueAsNumber)) return;
  prefs.limit = limit.valueAsNumber;
  save(prefsKey, JSON.stringify(prefs));
  showMetrics();
});
limit.addEventListener('blur', () => { limit.value = prefs.limit; });
$('wrap').addEventListener('change', event => {
  prefs.wrap = event.target.checked;
  save(prefsKey, JSON.stringify(prefs));
  applyPreferences();
});
$('clear').addEventListener('click', () => {
  previous = text.value = '';
  times.length = marks.length = 0;
  renderLines();
  text.focus();
});
$('lang-switcher').addEventListener('change', event => {
  lang = event.target.value;
  save('app_lang', lang);
  translate();
  renderLines();
});
$('theme-switcher').addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  save('app_theme', root.dataset.theme);
});
$('help').addEventListener('click', () => help.showModal());
document.addEventListener('keydown', event => {
  if (event.key !== '?' || event.isComposing || help.open || event.target.matches('textarea, input, select')) return;
  event.preventDefault();
  help.showModal();
});

document.documentElement.dataset.theme = read('app_theme') === 'light' ? 'light' : 'dark';
translate();
applyPreferences();
