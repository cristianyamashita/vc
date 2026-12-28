// What the player of this screen sees and holds while armed: the mouse that aims by
// itself and the panel with the rounds. The rules of the weapons are in weapons.js.
import { magazine, weapons, wheelGun } from './weapons.js';

// Radians for every pixel the mouse moves, at the normal speed of the aim.
export const perPixel = 0.0022;
export const aimDefaults = { mouseAim: true, aimSpeed: 1, invertAim: false, shake: 60 };

// As in a shooter for computers: with a weapon in the hand the mouse turns the view
// without a button held down and can't leave the window. The cursor comes back with
// Esc, with every menu and as soon as the weapon is away. `wanted` tells whether the
// player aims now, `look` receives the pixels, and `release` lets go of the buttons.
export function mouseAim(city, { wanted, look, release }) {
  let raw = true, refused = 0;
  const able = () => refused < 3 && !!city.requestPointerLock && matchMedia('(any-pointer: fine)').matches;
  const on = () => document.pointerLockElement === city;
  async function capture() {
    if (on() || !able() || !wanted()) return on();
    try {
      // Straight from the mouse, without the acceleration of the system.
      await city.requestPointerLock(raw ? { unadjustedMovement: true } : undefined);
      refused = 0;
    } catch (error) {
      if (raw && error.name === 'NotSupportedError') {
        raw = false;
        return capture();
      }
      // For about a second after Esc every browser refuses. A page that may never
      // hold the mouse goes back to dragging.
      if (error.name !== 'SecurityError' && error.name !== 'InvalidStateError') refused++;
    }
    // A menu may have opened in the meantime.
    if (on() && !wanted()) document.exitPointerLock();
    return on();
  }
  document.addEventListener('pointerlockchange', () => {
    if (!on()) release();
  });
  return {
    capture,
    get on() { return on(); },
    // Ready for a click that brings the mouse back.
    get waits() { return !on() && able() && wanted(); },
    move(e) {
      // Some systems report a jump when the mouse is taken.
      if (Math.abs(e.movementX) < 600 && Math.abs(e.movementY) < 600) look(e.movementX, e.movementY);
    },
    check() {
      if (on() && !wanted()) document.exitPointerLock();
    },
  };
}

// The name of the weapon, the rounds in it and in the bag, and a bar that turns into
// the progress of a reload. Nothing is written while nothing changes.
export function roundsPanel(box, t) {
  const [name, count, bar] = box.children, [now, rest] = count.children;
  let last = '';
  return (w, p, { gunner, waits }) => {
    const mag = magazine(w, p, gunner), change = p.reload, item = mag?.item ?? (gunner === 'wheel' ? wheelGun(p) : p.weapon);
    const share = change ? Math.min(1, Math.max(0, (w.tick - change.from) / (change.until - change.from))) : 0;
    const percent = Math.round(share * 20) * 5;
    const partner = mag?.shared ? t('partnerName') : '';
    const key = [item, partner, mag?.clip, mag?.spare, change ? percent : '', waits, document.documentElement.lang].join();
    if (key === last || !item) return;
    last = key;
    name.textContent = change ? t('reloadingGun') : t(item) + (partner ? ' · ' + partner : '');
    now.textContent = !mag ? '∞' : change ? percent + '%' : mag.clip;
    rest.textContent = !mag || change ? '' : ' / ' + (mag.spare === Infinity ? '∞' : mag.spare);
    box.lastElementChild.hidden = !waits;
    box.classList.toggle('changing', !!change);
    box.classList.toggle('few', !!mag && !change && mag.clip <= mag.size / 4);
    bar.hidden = !mag;
    if (!mag) return;
    bar.style.setProperty('--size', change ? 1 : Math.min(mag.size, 30));
    bar.style.setProperty('--left', (change ? percent : (100 * mag.clip) / mag.size) + '%');
  };
}

// The next weapon of the bag in either direction.
export function nextWeapon(list, current, by) {
  if (list.length < 2) return;
  const i = list.indexOf(current);
  return list[(i + (i < 0 && by < 0 ? 0 : by) + list.length) % list.length];
}
export const carried = (p) => Object.keys(weapons).filter((item) => p.owned.includes(item));
