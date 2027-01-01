// The piano on the screen of whoever sits at one: its keys under the letters of the
// keyboard and the mouse, and pieces that play by themselves. The world goes on
// meanwhile. The sound is in piano-sound.js and the pieces in piano-songs.js.
import { pianoSound } from './piano-sound.js';
import { songs } from './piano-songs.js';

const first = 28, last = 96, black = new Set([1, 3, 6, 8, 10]);
const isBlack = (note) => black.has(note % 12);
// Two rows of letters, like the white and black keys under them
const rows = [
  'KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM Comma KeyL Period Semicolon Slash'.split(' '),
  'KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU KeyI Digit9 KeyO Digit0 KeyP'.split(' '),
];
const signs = { Comma: ',', Period: '.', Semicolon: ';', Slash: '/' };
const signOf = (code) => signs[code] ?? code.replace(/Key|Digit/, '');

export function pianoPanel({ panel, t, prefs, savePrefs, context, soundOn, turnSoundOn, closed }) {
  const sound = pianoSound(), keys = new Map(), pressed = new Map(), lit = new Map();
  const wanted = [...new Set([...rows.flatMap((_, r) => Array.from({ length: 41 }, (_, i) => 36 + r * 12 + i)), ...Object.values(songs).flatMap((s) => s.notes.map((n) => n.note))])];
  let open = false, octave = 0, playing = null, struck = -Infinity, touch = null, ui = {};
  const base = (row) => 48 + 12 * (row + octave);
  const noteAt = (code) => {
    for (const [row, codes] of rows.entries()) if (codes.includes(code)) return base(row) + codes.indexOf(code);
  };
  const el = (tag, name, text, parent) => {
    const e = document.createElement(tag);
    if (name) e.className = name;
    if (text) e.textContent = text;
    parent.append(e);
    return e;
  };
  function control(key, label, run, parent) {
    const b = el('button', '', '', parent);
    if (key) el('kbd', '', key, b).setAttribute('aria-hidden', 'true');
    b.append(Object.assign(document.createElement('span'), { textContent: label }));
    b.onclick = () => (run(), b.blur());
    return b;
  }
  function build() {
    panel.replaceChildren();
    panel.setAttribute('aria-label', t('piano'));
    keys.clear();
    const bar = el('div', 'piano-bar', '', panel);
    el('b', '', t('piano'), bar);
    const pick = (ui.pick = el('select', '', '', bar));
    pick.setAttribute('aria-label', t('pianoSong'));
    for (const id of Object.keys(songs)) el('option', '', t('song_' + id), pick).value = id;
    pick.value = songs[prefs.pianoSong] ? prefs.pianoSong : Object.keys(songs)[0];
    pick.onchange = () => (choose(pick.value), pick.blur());
    ui.play = control('␣', t('pianoPlay'), toggle, bar);
    control('←', t('pianoLower'), () => shift(-1), bar);
    control('→', t('pianoHigher'), () => shift(1), bar);
    ui.sound = control('', t('radioSound'), () => (turnSoundOn(), update()), bar);
    control('Esc', t('pianoClose'), close, bar);
    const board = (ui.board = el('div', 'piano-keys', '', panel));
    let white = 0;
    const count = Array.from({ length: last - first + 1 }, (_, i) => first + i).filter((n) => !isBlack(n)).length;
    for (let note = first; note <= last; note++) {
      const dark = isBlack(note), key = el('i', dark ? 'dark' : '', '', board);
      key.dataset.note = note;
      key.style.left = ((dark ? white - 0.3 : white) * 100) / count + '%';
      key.style.width = ((dark ? 0.6 : 1) * 100) / count + '%';
      if (!dark) white++;
      keys.set(note, key);
    }
    update();
  }
  function update() {
    ui.sound.hidden = soundOn();
    ui.play.lastElementChild.textContent = t(playing ? 'pianoStop' : 'pianoPlay');
    ui.play.setAttribute('aria-pressed', String(!!playing));
    for (const key of keys.values()) key.textContent = '';
    // The lower row comes last, where both rows have the same note.
    for (const row of [1, 0]) for (const [i, code] of rows[row].entries()) {
      const key = keys.get(base(row) + i);
      if (key) key.textContent = signOf(code);
    }
  }
  const light = (note, on) => keys.get(note)?.classList.toggle('on', on);
  function press(id, note, level = 0.62) {
    const ctx = context();
    if (note === undefined || note < first || note > last || pressed.has(id)) return;
    struck = performance.now();
    light(note, true);
    pressed.set(id, { note, lift: ctx && soundOn() ? sound.strike(ctx, note, level) : () => {} });
  }
  function release(id) {
    const held = pressed.get(id);
    if (!held) return;
    pressed.delete(id);
    held.lift();
    if (![...pressed.values()].some((o) => o.note === held.note)) light(held.note, false);
  }
  function shift(by) {
    for (const id of [...pressed.keys()]) release(id);
    octave = Math.max(-1, Math.min(1, octave + by));
    update();
  }
  function stop() {
    playing = null;
    sound.silence();
    for (const note of lit.keys()) light(note, false);
    lit.clear();
    if (open) update();
  }
  function toggle() {
    if (playing) return stop();
    const ctx = context();
    if (!ctx) return;
    playing = { song: songs[ui.pick.value], from: ctx.currentTime + 0.25, next: 0, shown: 0 };
    update();
  }
  function choose(id) {
    const again = !!playing;
    stop();
    ui.pick.value = prefs.pianoSong = id;
    savePrefs();
    if (again) toggle();
  }
  function close() {
    if (!open) return;
    for (const id of [...pressed.keys()]) release(id);
    stop();
    open = false;
    touch = null;
    panel.hidden = true;
    closed();
  }
  const under = (e) => {
    const note = document.elementFromPoint(e.clientX, e.clientY)?.dataset?.note;
    return note && +note;
  };
  panel.addEventListener('pointerdown', (e) => {
    const note = under(e);
    if (!note) return;
    e.preventDefault();
    touch = e.pointerId;
    press('mouse', note);
  });
  // Across the keys with the button down
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== touch) return;
    const note = under(e);
    if (note && note === pressed.get('mouse')?.note) return;
    release('mouse');
    if (note) press('mouse', note, 0.5);
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => {
    if (e.pointerId !== touch) return;
    touch = null;
    release('mouse');
  });
  addEventListener('keyup', (e) => release(e.code));
  addEventListener('blur', () => { for (const id of [...pressed.keys()]) release(id); });
  return {
    get on() { return open; },
    // The hands of the player move for a moment after every note.
    get playing() { return open && performance.now() - struck < 700; },
    open() {
      if (open) return;
      open = true;
      panel.hidden = false;
      build();
    },
    close, translate: () => open && build(),
    // Whether the key was for the piano. F still gets up.
    key(e) {
      const { code } = e, note = noteAt(code);
      if (e.target.matches?.('select') || code === 'KeyF' || code.startsWith('Shift')) return false;
      e.preventDefault();
      if (e.repeat) return true;
      if (code === 'Escape') close();
      else if (code === 'Space') toggle();
      else if (code === 'ArrowLeft' || code === 'ArrowRight') shift(code === 'ArrowLeft' ? -1 : 1);
      else if (code === 'ArrowUp' || code === 'ArrowDown') {
        const all = Object.keys(songs), at = all.indexOf(ui.pick.value) + (code === 'ArrowUp' ? -1 : 1);
        choose(all[(at + all.length) % all.length]);
      } else press(code, note);
      return true;
    },
    // Once per frame
    frame(volume) {
      const ctx = open && context();
      if (!ctx) return;
      sound.prepare(ctx, wanted);
      sound.volume(ctx, soundOn() ? volume : 0);
      if (!playing) return;
      const now = ctx.currentTime - playing.from, { notes, long } = playing.song;
      // A little ahead, so that a slow frame is not heard.
      for (; notes[playing.next]?.at < now + 0.3; playing.next++) {
        const o = notes[playing.next];
        if (o.at > now - 0.1) sound.strike(ctx, o.note, o.level * (0.94 + 0.12 * Math.random()), playing.from + o.at, o.long);
      }
      for (const [note, until] of lit) if (until < now) light(note, false), lit.delete(note);
      for (; notes[playing.shown]?.at <= now; playing.shown++) {
        const o = notes[playing.shown];
        light(o.note, true);
        lit.set(o.note, o.at + Math.max(0.12, Math.min(o.long * 0.85, 1.2)));
        struck = performance.now();
      }
      if (now > long + 2.5) stop();
    },
  };
}
