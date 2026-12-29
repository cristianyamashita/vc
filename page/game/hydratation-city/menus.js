// A comma as small as a letter could be anything, so its badge draws it larger.
export const signOf = (key) => (/^[,.;]$/.test(key) ? 'sign' : '');

// The same control owns its visible key, keyboard action and pointer action.
export function shortcut(control, key, label = control, showKey = true) {
  control.dataset.shortcut = key;
  control.setAttribute('aria-keyshortcuts', key);
  if (showKey) {
    const badge = document.createElement('kbd');
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = key;
    badge.className = signOf(key);
    label.prepend(badge);
  }
  return control;
}

// No function keys: on a Mac they belong to the system. Every letter and digit has a use
// somewhere, so the menus of the page are on these signs, which need no Shift on
// American, Brazilian and Japanese keyboards. Whoever runs holds Shift, and it counts too.
const shifted = { '<': ',', '>': '.', ':': ';', '{': '[', '}': ']' };
export function keyName(event) {
  if (event.key === '?') return '?';
  if (/^(Digit|Numpad)[0-9]$/.test(event.code)) return event.code.at(-1);
  if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(3);
  if (event.code === 'Equal' || event.code === 'NumpadAdd') return '+';
  if (event.code === 'Minus' || event.code === 'NumpadSubtract') return '-';
  return shifted[event.key] ?? event.key;
}

// 0 is a prefix for overflow, e.g. after 1–9 and A–Z in a long list of saved places.
const keys = '123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const choiceKey = (i) => '0'.repeat(Math.floor(i / keys.length)) + keys[i % keys.length];

export function selectKey(select, key) {
  const label = document.createElement('label');
  label.className = 'select-key';
  select.before(label);
  label.append(select);
  shortcut(select, key, label);
}

// Ignore Latin accents and punctuation without losing Japanese voicing marks.
const searchText = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');

// Keep each model's original action and disabled state when the list changes.
export function carList(list, t, map = false) {
  const rows = Array.from(list.children, (row) => {
    const name = row.querySelector('strong').textContent;
    return { row, name, match: searchText(name), price: Number(row.dataset.price) };
  });
  const tools = document.createElement('div');
  tools.className = 'car-tools';
  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = t('searchCars');
  search.setAttribute('aria-label', search.placeholder);
  search.autocomplete = 'off';
  const sort = document.createElement('select');
  sort.setAttribute('aria-label', t('sortCars'));
  const orders = ['nameAsc', 'nameDesc', 'priceAsc', 'priceDesc'];
  if (!map) orders.unshift('catalogOrder');
  for (const key of orders) sort.add(new Option(t(key), key));
  tools.append(search, sort);
  list.before(tools);
  list.classList.add('car-list');
  if (map) {
    const headings = document.createElement('div');
    headings.className = 'car-columns';
    for (const key of ['carModel', 'carDistance', 'resale']) {
      const label = document.createElement('span');
      label.textContent = t(key);
      headings.append(label);
    }
    tools.append(headings);
  }
  const empty = document.createElement('div');
  empty.className = 'car-empty';
  empty.setAttribute('role', 'status');
  empty.textContent = t('noCarsFound');
  const collator = new Intl.Collator(document.documentElement.lang, { numeric: true, sensitivity: 'base' });
  const byName = (a, b) => collator.compare(a.name, b.name);
  const compare = {
    nameAsc: byName,
    nameDesc: (a, b) => byName(b, a),
    priceAsc: (a, b) => a.price - b.price || byName(a, b),
    priceDesc: (a, b) => b.price - a.price || byName(a, b),
  };
  function render() {
    const terms = search.value.split(/\s+/).map(searchText);
    const matches = rows.filter(({ match }) => terms.every((term) => match.includes(term)));
    if (compare[sort.value]) matches.sort(compare[sort.value]);
    delete list.closest('dialog').dataset.prefix;
    const buttons = matches.map(({ row }, i) => {
      const key = choiceKey(i);
      shortcut(row, key, row, false);
      row.querySelector('kbd').textContent = key;
      return row;
    });
    list.replaceChildren(...(buttons.length ? buttons : [empty]));
    list.scrollTop = 0;
  }
  search.oninput = sort.onchange = render;
  search.onkeydown = (event) => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'Enter') {
      event.preventDefault();
      const first = list.querySelector('button:enabled');
      if (map && event.key === 'Enter') first?.click();
      else first?.focus();
    }
  };
  render();
}

function choiceDialog(label, t) {
  // The close event is queued. Reuse the element if another menu opens
  // before that event, so two dialogs can never own the same keys.
  const picker = document.getElementById('choices') || document.createElement('dialog');
  picker.id = 'choices';
  delete picker.dataset.prefix;
  const bar = document.createElement('div');
  bar.className = 'bar';
  const title = document.createElement('b');
  title.id = 'choice-title';
  title.textContent = label;
  picker.setAttribute('aria-labelledby', title.id);
  const close = document.createElement('button');
  close.textContent = 'Esc  ×';
  close.setAttribute('aria-label', t('closeMenu'));
  close.onclick = () => picker.close();
  bar.append(title, close);
  const list = document.createElement('div');
  list.className = 'choice-list';
  picker.replaceChildren(bar, list);
  picker.onclose = () => {
    if (!picker.open) picker.remove();
  };
  if (!picker.isConnected) document.body.append(picker);
  return { picker, list };
}

export function showAddresses(entries, t) {
  const { picker, list } = choiceDialog(t('allAddresses'), t);
  list.classList.add('address-list');
  const tools = document.createElement('div');
  tools.className = 'car-tools';
  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = t('searchAddress');
  search.setAttribute('aria-label', search.placeholder);
  search.autocomplete = 'off';
  search.autofocus = true;
  const count = document.createElement('output');
  tools.append(search, count);
  list.before(tools);
  const rows = entries.map(entry => ({ ...entry, match: searchText(entry.label + ' ' + entry.alias) }));
  let matches, next;
  // Build long neighbourhood lists a screenful at a time.
  function more() {
    const end = Math.min(next + 60, matches.length);
    while (next < end) {
      const entry = matches[next++];
      const row = document.createElement('button');
      row.textContent = entry.label;
      const distance = document.createElement('span');
      distance.textContent = entry.distance;
      row.append(distance);
      if (entry.selected) row.setAttribute('aria-pressed', 'true');
      row.onclick = () => {
        picker.close();
        entry.choose();
      };
      list.append(row);
    }
  }
  function render() {
    const terms = search.value.split(/\s+/).map(searchText).filter(Boolean);
    matches = rows.filter(({ match }) => terms.every(term => match.includes(term)));
    // Put an exact route code (I-3, NE...) before partial matches.
    const query = searchText(search.value);
    const exact = query && matches.findIndex(row => searchText(row.label.split(' · ', 1)[0]) === query);
    if (exact > 0) matches.unshift(...matches.splice(exact, 1));
    count.value = matches.length;
    next = 0;
    list.replaceChildren();
    list.scrollTop = 0;
    if (!matches.length) list.textContent = t('noAddresses');
    more();
  }
  list.onscroll = () => {
    if (list.scrollHeight - list.scrollTop - list.clientHeight < 200) more();
  };
  search.oninput = render;
  search.onkeydown = event => {
    if (event.isComposing) return;
    if (event.key === 'Enter') list.firstElementChild?.click();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      list.firstElementChild?.focus();
    }
  };
  list.onkeydown = event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (event.key === 'ArrowDown') event.target.nextElementSibling?.focus();
      else (event.target.previousElementSibling || search).focus();
    }
  };
  render();
  picker.showModal();
}

// The native select remains accessible. Show the same numbered options
// whether the player uses a pointer or a menu shortcut.
export function showChoices(select, t) {
  const { picker, list } = choiceDialog(select.getAttribute('aria-label'), t);
  const cars = select.classList.contains('map-cars');
  let index = 0;
  for (const option of select.options) {
    if (option.disabled) continue;
    const row = document.createElement('button');
    if (cars) {
      const { name, distance, price, amount } = option.dataset;
      row.dataset.price = price;
      const model = document.createElement('strong');
      model.textContent = name;
      const metres = document.createElement('span');
      metres.textContent = distance;
      const value = document.createElement('b');
      value.textContent = amount;
      row.append(model, metres, value);
    } else row.textContent = option.textContent;
    shortcut(row, choiceKey(index++));
    row.setAttribute('aria-pressed', String(option.selected));
    row.onclick = () => {
      picker.close();
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    };
    list.append(row);
  }
  if (cars) carList(list, t, true);
  picker.showModal();
}

export function activate(scope, key, t) {
  if (!/^[A-Z0-9,.;/[\]+-]$|^Enter$/.test(key)) return false;
  const code = (scope.dataset.prefix || '') + key;
  delete scope.dataset.prefix;
  const controls = scope.querySelectorAll('[data-shortcut]');
  for (const control of controls) {
    const binding = control.dataset.shortcut;
    if (!binding.startsWith(code) || control.closest('[hidden]') || !control.getClientRects().length)
      continue;
    if (binding === code) {
      if (!control.disabled) {
        if (control.matches('select')) showChoices(control, t);
        else if (control.type === 'range') control.focus();
        else control.click();
      }
      return true;
    }
    if (key === '0') {
      scope.dataset.prefix = code;
      return true;
    }
  }
  return false;
}
