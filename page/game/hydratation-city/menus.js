// The same control owns its visible key, keyboard action and pointer action.
export function shortcut(control, key, label = control, showKey = true) {
  control.dataset.shortcut = key;
  control.setAttribute('aria-keyshortcuts', key);
  if (showKey) {
    const badge = document.createElement('kbd');
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = key;
    label.prepend(badge);
  }
  return control;
}

export function keyName(event) {
  if (event.key === '?') return '?';
  if (/^(Digit|Numpad)[0-9]$/.test(event.code)) return event.code.at(-1);
  if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(3);
  if (event.code === 'Equal' || event.code === 'NumpadAdd') return '+';
  if (event.code === 'Minus' || event.code === 'NumpadSubtract') return '-';
  return event.key;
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

// The native select remains accessible. Show the same numbered options
// whether the player uses a pointer or a menu shortcut.
export function showChoices(select, closeLabel) {
  // The close event is queued. Reuse the element if another menu opens
  // before that event, so two dialogs can never own the same keys.
  const picker = document.getElementById('choices') || document.createElement('dialog');
  picker.id = 'choices';
  delete picker.dataset.prefix;
  const bar = document.createElement('div');
  bar.className = 'bar';
  const title = document.createElement('b');
  title.id = 'choice-title';
  title.textContent = select.getAttribute('aria-label');
  picker.setAttribute('aria-labelledby', title.id);
  const close = document.createElement('button');
  close.textContent = 'Esc  ×';
  close.setAttribute('aria-label', closeLabel);
  close.onclick = () => picker.close();
  bar.append(title, close);
  const list = document.createElement('div');
  list.className = 'choice-list';
  picker.replaceChildren(bar, list);
  let index = 0;
  for (const option of select.options) {
    if (option.disabled) continue;
    const row = document.createElement('button');
    row.textContent = option.textContent;
    shortcut(row, choiceKey(index++));
    row.setAttribute('aria-pressed', String(option.selected));
    row.onclick = () => {
      picker.close();
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    };
    list.append(row);
  }
  picker.onclose = () => {
    if (!picker.open) picker.remove();
  };
  if (!picker.isConnected) document.body.append(picker);
  picker.showModal();
}

export function activate(scope, key, closeLabel) {
  if (!/^[A-Z0-9]$|^(Enter|F1|F2|F3|\+|-)$/.test(key)) return false;
  const code = (scope.dataset.prefix || '') + key;
  delete scope.dataset.prefix;
  const controls = scope.querySelectorAll('[data-shortcut]');
  for (const control of controls) {
    const binding = control.dataset.shortcut;
    if (!binding.startsWith(code) || control.closest('[hidden]') || !control.getClientRects().length)
      continue;
    if (binding === code) {
      if (!control.disabled) {
        if (control.matches('select')) showChoices(control, closeLabel);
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
